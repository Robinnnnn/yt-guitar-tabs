import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Miniflare, convertV4MiniflareOptions} from 'miniflare';

// Exercise the actual Worker and DO admission code with an instrumented guest.
const harness = `
import {runnerFetch, TranscriptionRunner} from './runner.js';
import release from './runner-release.generated.js';
export default {async fetch(request) {
  const {kind, guest, registered, oldActor, snapshot} = await request.json();
  let actual = guest === 'current' ? release.RUNNER_SHA256 : 'old';
  const events = [];
  const container = {
    running:true, setInactivityTimeout() {}, images:{base:'base'},
    getTcpPort() {return {fetch:async address => {
      if (String(address).endsWith('/draft.json')) return new Response(null,{status:404});
      return new Response('OK');
    }};},
    async exec(args) {
      if (args[0] === 'python') {
        events.push('read-saved-draft');
        const data = {duration:1,events:[{id:0,time:0,notes:[{string:1,fret:0,pitch:64}]}],playbackAvailable:false};
        if (guest === 'seven' || guest === 'unlabeled') {
          data.events[0].notes = [{string:7,fret:0,pitch:35}];
          if (guest === 'seven') data.stringLabels = ['e','B','G','D','A','E','B'];
        }
        return {output:async () => ({stdout:new TextEncoder().encode(JSON.stringify(guest === 'pending' ? null : data)),exitCode:0})};
      }
      return {output:async () => ({stdout:new TextEncoder().encode(actual),exitCode:0})};
    },
    async destroy() {events.push('destroy');this.running=false;},
    start({env}) {events.push('start');this.running=true;actual=env.RUNNER_SHA256;},
  };
  const storage = {get:async key => ({job:registered && 'same-job',snapshot})[key]};
  const actor = new TranscriptionRunner({container,storage,blockConcurrencyWhile:fn=>fn()},{});
  if (kind === 'inspect-draft') {
    if (guest === 'stopped') container.running=false;
    const [first,second] = await Promise.all([actor.inspectRunningDraft(),actor.inspectRunningDraft()]);
    await actor.inspectRunningDraft();
    return Response.json({first,second,events});
  }
  const stub = {
    confirmFreshRelease:oldActor ? undefined : actor.confirmFreshRelease.bind(actor),
    fetch:async () => {events.push('forward');return new Response('served');},
  };
  const send = runnerFetch({RUNNERS:{getByName:() => stub}});
  const isPost = kind === 'new' || kind === 'resume';
  const addr = kind === 'metadata' ? '/video-duration/fixture0001' : isPost ? '/jobs' : '/jobs/same-job';
  const options = isPost ? {method:'POST',body:JSON.stringify({id:'same-job',resumeReviews:kind==='resume'})} : {};
  const response = await send('https://internal.example'+addr,options);
  return Response.json({status:response.status,events,verified:actual===release.RUNNER_SHA256});
}};
`;

test('release admission repairs metadata and protects paid or already-running jobs', async t => {
  const files = ['runner.js','runner-release.generated.js','launch-runner.py','verify-runner-job.py','../runner/draft.py'];
  const worker = new Miniflare(convertV4MiniflareOptions({
    modulesRoot:'.', compatibilityDate:'2026-12-09',
    modules:[
      {type:'ESModule',path:'worker/harness.js',contents:harness},
      {type:'ESModule',path:'worker/test-state.js',contents:'export class DurableObject { constructor(ctx,env){this.ctx=ctx;this.env=env;} }'},
      ...await Promise.all(files.map(async file => {
        const source = await readFile('worker/'+file,'utf8');
        const contents = file === 'runner.js' ? source.replace("'cloudflare:workers'", "'./test-state.js'") : source;
        return {type:file.endsWith('.py') ? 'Text' : 'ESModule', path:'worker/'+file, contents};
      })),
    ],
  }));
  t.after(() => worker.dispose());
  async function check(input,status,events,verified) {
    const result = await worker.dispatchFetch('https://test.example/',{method:'POST',body:JSON.stringify(input)});
    if (!result.ok) assert.fail((await result.text()).slice(0,1200));
    assert.deepEqual(await result.json(),{status,events,verified});
  }
  await check({kind:'metadata',guest:'old'},200,['destroy','start','forward'],true);
  await check({kind:'metadata',guest:'old',snapshot:true},503,[],false);
  await check({kind:'metadata',guest:'old',registered:true},503,[],false);
  await check({kind:'new',guest:'current'},200,['forward'],true);
  await check({kind:'new',guest:'old'},503,[],false);
  await check({kind:'new',guest:'old',oldActor:true},503,[],false);
  await check({kind:'new',guest:'old',registered:true},200,['forward'],false);
  await check({kind:'status',guest:'old',registered:true},200,['forward'],false);
  await check({kind:'resume',guest:'old',registered:true},200,['forward'],false);
  for (const [guest,expected,events] of [
    ['old',{available:true,running:true,groups:1,notes:1,valid:true,playbackAvailable:false},['read-saved-draft']],
    ['seven',{available:true,running:true,groups:1,notes:1,valid:true,playbackAvailable:false},['read-saved-draft']],
    ['unlabeled',{available:true,running:true,groups:1,notes:1,valid:false,playbackAvailable:false},['read-saved-draft']],
    ['stopped',{available:false,running:false},[]],
    ['pending',{available:false,running:true,status:404},['read-saved-draft']],
  ]) {
    const response = await worker.dispatchFetch('https://test.example/',{method:'POST',
      body:JSON.stringify({kind:'inspect-draft',registered:true,guest})});
    assert.deepEqual(await response.json(),{first:expected,second:expected,events});
  }
});
