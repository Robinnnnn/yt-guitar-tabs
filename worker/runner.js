import { DurableObject } from 'cloudflare:workers';
import runnerRelease from './runner-release.generated.js';
import launchRunner from './launch-runner.py';

const port = 4191;
const minute = 60_000;

// A single job always returns to the same isolated filesystem. Metadata lookups share a separate instance.
export function runnerFetch(env, fallback = fetch) {
  if (!env.RUNNERS) return fallback;
  return async (address, options) => {
    const path = new URL(address).pathname;
    const metadata = path.startsWith('/video-duration/');
    const id = metadata ? 'metadata-' + runnerRelease.RUNNER_SHA256.slice(0,12) : path === '/jobs' ? JSON.parse(options.body).id : path.split('/')[2];
    const response = await env.RUNNERS.getByName(id).fetch(address, options);
    if (response.headers.get('X-Unregistered-Runner') && env.LEGACY_RUNNER_ORIGIN && options.method !== 'POST') {
      await response.body?.cancel();
      return fallback(new URL(path, env.LEGACY_RUNNER_ORIGIN).href, options);
    }
    return response;
  };
}

export class TranscriptionRunner extends DurableObject {
  async ready() {
    const container = this.ctx.container;
    if (!container.running) {
      const snapshot = await this.ctx.storage.get('snapshot');
      container.start({
        ...(snapshot ? {containerSnapshot:snapshot} : {image:container.images.base}),
        instance:'standard-3', enableInternet:true, entrypoint:['python','-c',launchRunner],
        env:{RUNNER_SECRET:this.env.RUNNER_SECRET, ...(!snapshot && runnerRelease)},
      });
    }
    await container.setInactivityTimeout(4 * minute);
    const upstream = container.getTcpPort(port);
    for (let attempt = 0; attempt < 80; attempt++) {
      try {
        const response = await upstream.fetch('http://container/health', {
          headers:{Authorization:'Bearer ' + this.env.RUNNER_SECRET}, signal:AbortSignal.timeout(1000),
        });
        await response.body?.cancel();
        if (response.ok) return upstream;
      } catch { /* The VM is booting. Only the health probe is retried. */ }
      await scheduler.wait(350);
    }
    throw new Error('Runner startup timed out');
  }

  async fetch(request) {
    const path = new URL(request.url).pathname;
    const creating = path === '/jobs' && request.method === 'POST';
    if (!creating && !path.startsWith('/video-duration/') && !await this.ctx.storage.get('job')) {
      return new Response(null,{status:404,headers:{'X-Unregistered-Runner':'1'}});
    }
    this.starting ??= this.ready().finally(() => { this.starting = null; });
    const upstream = await this.starting;
    const headers = new Headers(request.headers);
    headers.delete('host');
    let body;
    if (creating) {
      body = await request.text();
      headers.set('Content-Length',String(new TextEncoder().encode(body).length));
    }
    const result = await upstream.fetch('http://container' + path, {
      method:request.method, headers, body, redirect:'manual',
    });
    if (creating && result.ok) {
      await this.ctx.storage.put('job', JSON.parse(body).id);
      await this.ctx.storage.setAlarm(Date.now() + 5000);
    }
    return result;
  }

  async alarm() {
    const id = await this.ctx.storage.get('job');
    if (!id || !this.ctx.container.running) return;
    const container = this.ctx.container;
    const response = await container.getTcpPort(port).fetch('http://container/jobs/' + id,{
      headers:{Authorization:'Bearer ' + this.env.RUNNER_SECRET},
    });
    if (!response.ok) { await response.body?.cancel(); throw new Error('Runner checkpoint unavailable'); }
    const {status,stage,reviewCoverage} = await response.json();
    const checkpoint = JSON.stringify([status,stage,reviewCoverage]);
    if (checkpoint !== await this.ctx.storage.get('checkpoint')) {
      const snapshot = await container.snapshotContainer({name:'tab-job-checkpoint'});
      await this.ctx.storage.put({snapshot,checkpoint});
    }
    if (status === 'queued' || status === 'processing') {
      await container.setInactivityTimeout(4 * minute);
      await this.ctx.storage.setAlarm(Date.now() + minute);
    }
  }
}
