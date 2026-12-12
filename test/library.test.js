import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {Miniflare, convertV4MiniflareOptions} from 'miniflare';
import {generation} from '../worker/generation.js';

test('private library survives a closed browser, runner loss and partial archive retries', async t => {
  const harness = `import * as lib from './library.js';
    export default {async fetch(req, env) {
      const {op,owner,id,spec,summary,options,file,method,range} = req.method === 'HEAD' ? JSON.parse(new URL(req.url).searchParams.get('input')) : await req.json();
      if (op === 'reserve') return Response.json(await lib.reserveJob(env,owner,id,spec));
      if (op === 'list') return Response.json(await lib.listJobs(env,owner));
      if (op === 'observe') await lib.observeJob(env,owner,id,summary,options);
      if (op === 'cron') await lib.archivePending(env);
      if (op === 'read') {
        const record = await lib.getJob(env,owner,id);
        if (!record) return new Response(null,{status:404});
        const request = new Request('https://site.example/',{method, headers:range ? {Range:range} : {}});
        return await lib.archivedResponse(env,record,request,{file}) || new Response(null,{status:503});
      }
      return Response.json({ok:true});
    }}`;
  let running = true;
  let version = 1;
  let missingFile = '';
  const reads = new Map();
  const worker = new Miniflare(convertV4MiniflareOptions({
    modules:[{type:'ESModule',path:'worker/harness.js',contents:harness},
      {type:'ESModule',path:'worker/library.js',contents:await readFile('worker/library.js','utf8')}],
    modulesRoot:'worker', compatibilityDate:'2026-12-09', d1Databases:['LIBRARY'], r2Buckets:['ARTIFACTS'],
    bindings:{RUNNER_ORIGIN:'https://runner.example',RUNNER_SECRET:'fixture'},
    outboundService:async req => {
      assert.equal(req.headers.get('Authorization'),'Bearer fixture');
      const file = new URL(req.url).pathname.split('/')[3];
      reads.set(file,(reads.get(file) || 0)+1);
      if (!running || file === missingFile) return new Response(null,{status:404});
      if (!file) return Response.json({status:'ready',title:'Opening',reviewCoverage:{reviewed:version,total:2},retryable:version === 1});
      return new Response(new Uint8Array([version,30,40,50,60]),{headers:{'content-length':'5'}});
    },
  }));
  t.after(() => worker.dispose());
  const db = await worker.getD1Database('LIBRARY');
  const migrations = (await readdir('migrations')).filter(path => path.endsWith('.sql')).sort();
  const schema = (await Promise.all(migrations.map(path => readFile('migrations/' + path, 'utf8')))).join('\n');
  const statements = schema.replace(/^--.*$/gm,'').split(';').filter(s=>s.trim());
  await db.batch(statements.map(s=>db.prepare(s)));
  const id = crypto.randomUUID();
  const call = (op, extra={}) => worker.dispatchFetch('https://site.example/',{method:'POST',
    body:JSON.stringify({op,id,owner:'alice',...extra})});
  const read = opts => opts?.method === 'HEAD'
    ? worker.dispatchFetch('https://site.example/?' + new URLSearchParams({input:JSON.stringify({op:'read',id,owner:'alice',...opts})}), {method:'HEAD'})
    : call('read',opts);
  const spec = {videoId:'practice003',mode:'preview',startSeconds:1,secondaryBudgetUsd:0.0123,secondaryReviewMode:'sampled'};
  const one = await (await call('reserve',{spec})).json();
  const repeat = await (await call('reserve',{spec})).json();
  assert.equal(one.runnerId,repeat.runnerId);
  assert.equal((await read({owner:'bob',file:'score.json'})).status,404);
  assert.deepEqual(await (await call('list',{owner:'bob'})).json(),[]);
  const dueNow = () => db.prepare('UPDATE library_jobs SET next_check=0').run();
  missingFile = 'tab.gp5';
  assert.equal((await call('cron')).status,500);
  assert.equal((await read({file:'score.json'})).status,503);
  missingFile = '';
  await dueNow();
  assert.equal((await call('cron')).status,200);
  const job = await (await read()).json();
  assert.equal(job.title,'Opening');
  assert.equal(job.secondaryBudgetUsd,0.0123);
  assert.equal(job.secondaryReviewMode,'sampled');
  assert.deepEqual(job.reviewCoverage,{reviewed:1,total:2});
  assert.equal(job.runnerId,undefined);
  assert.deepEqual(await (await call('list')).json(),[job]);
  running = false;
  // An ordinary HTTP retry reads the already published score without either
  // capacity on the original runner or a second paid submission.
  const published = await generation(new Request('https://site.example/api/generations', {
    method:'POST', body:JSON.stringify({requestId:id,videoId:spec.videoId,mode:spec.mode,startSeconds:spec.startSeconds}),
  }), {
    route:{method:'POST'}, reserve:async () => ({...one, status:'ready', archivePrefix:'archived'}),
    archived:(_record, req) => { assert.equal(req.method,'GET'); return read(); },
    openKey:() => assert.fail('must not spend again'), fetchImpl:() => assert.fail('runner unavailable'),
  });
  assert.equal(published.status,202);
  assert.deepEqual(await published.json(),job);
  const requests = [...reads];
  for (const [range,expected,bytes] of [['bytes=1-2','bytes 1-2/5',[30,40]],['bytes=-2','bytes 3-4/5',[50,60]],['bytes=3-99','bytes 3-4/5',[50,60]]]) {
    const response = await read({file:'performance.mp4',range});
    assert.equal(response.status,206);
    assert.equal(response.headers.get('content-range'),expected);
    assert.equal(response.headers.get('cache-control'),'private, no-store');
    assert.deepEqual([...new Uint8Array(await response.arrayBuffer())],bytes);
  }
  const head = await read({file:'performance.mp4',method:'HEAD'});
  assert.equal(head.headers.get('content-length'),'5');
  assert.equal(await head.text(),'');
  const unsatisfied = await read({file:'performance.mp4',range:'bytes=7-'});
  assert.equal(unsatisfied.status,416);
  assert.equal(unsatisfied.headers.get('content-range'),'bytes */5');
  assert.deepEqual([...reads],requests);
  await call('observe',{summary:{status:'processing'},options:{revision:0,resume:true}});
  await call('observe',{summary:{status:'failed'},options:{revision:0}});
  assert.equal((await read()).status,503);
  assert.equal((await read({file:'score.json'})).status,200);
  await call('observe',{summary:{status:'failed'},options:{revision:1}});
  assert.equal((await (await read()).json()).status,'ready');
  await call('observe',{summary:{status:'processing'},options:{revision:1,resume:true}});
  running = true; version = 2;
  await call('observe',{summary:{status:'ready'},options:{revision:2}});
  // A cache miss here routes the browser to the just-completed runner files.
  assert.equal((await read({file:'score.json'})).status,503);
  assert.equal((await read({file:'generation-cost.json'})).status,503);
  await call('cron');
  const changed = await (await read()).json();
  assert.equal(changed.secondaryBudgetUsd,0.0123);
  assert.equal(changed.secondaryReviewMode,'sampled');
  assert.deepEqual(changed.reviewCoverage,{reviewed:2,total:2});
  assert.equal((await read({file:'tab.gp5'})).status,200);
  assert.equal(new Uint8Array(await (await read({file:'score.json'})).arrayBuffer())[0],2);
  const collect = await worker.getR2Bucket('ARTIFACTS');
  assert((await collect.list()).objects.length>8);
  await db.prepare('UPDATE library_archive_gc SET collect_after=0').run();
  await call('cron');
  assert.equal((await collect.list()).objects.length,8);

  // A fresh request that reserved a library entry but never reached the runner
  // eventually reports an explicit failure rather than remaining queued.
  const orphan = crypto.randomUUID();
  const staleBudget = {...spec,secondaryBudgetUsd:0,requestedSecondaryBudgetUsd:0.5};
  await call('reserve',{id:orphan,spec:staleBudget});
  running = false;
  await db.prepare('UPDATE library_jobs SET created_at=0,next_check=0 WHERE id=?').bind(orphan).run();
  await call('cron');
  assert.equal((await (await read({id:orphan})).json()).status,'failed');
  // Retrying the same submission may now succeed for the first time.
  await call('observe',{id:orphan,summary:{status:'queued'},options:{revision:0}});
  const recovered = (await (await call('list')).json()).find(job=>job.id===orphan);
  assert.equal(recovered.status,'queued');
  assert.equal(recovered.error,undefined);
  assert.equal(recovered.requestedSecondaryBudgetUsd,undefined);
  assert.equal((await (await call('reserve',{id:orphan,spec})).json()).requestedSecondaryBudgetUsd,0.5);
  running = true;
  await call('cron');
  assert.equal((await (await call('reserve',{id:orphan,spec})).json()).requestedSecondaryBudgetUsd,0.5);

  const astraId = crypto.randomUUID();
  const astraSpec = {...spec, runnerId:crypto.randomUUID(), secondaryBudgetUsd:0,
    requestedSecondaryBudgetUsd:0, primaryReviewEnabled:true, reviewEngine:'astra'};
  await call('reserve',{id:astraId,spec:astraSpec});
  await call('observe',{id:astraId,summary:{status:'processing'},options:{revision:0}});
  await call('cron');
  const archived = await (await read({id:astraId})).json();
  assert.equal(archived.status,'ready');
  assert.equal(archived.reviewEngine,'astra');
  assert.equal((await (await call('list')).json()).find(job => job.id === astraId).reviewEngine,'astra');
});

test('legacy allowance replays read runner status without opening a grant or starting reviews', async () => {
  const source = {requestId:crypto.randomUUID(), videoId:'practice005', mode:'full', startSeconds:0};
  for (const allowance of [undefined,0.5]) {
    const record = {...source, runnerId:crypto.randomUUID(), secondaryBudgetUsd:allowance};
    for (const resumeReviews of [undefined,true]) {
      const response = await generation(new Request('https://site.example/api/generations', {
        method:'POST', body:JSON.stringify({...source,secondaryBudgetUsd:allowance,resumeReviews}),
      }), {
        route:{method:'POST'}, canSpend:false, get:async () => record,
        openKey:() => assert.fail('read-only replay opened a key'),
        runnerOrigin:'https://runner.example', runnerSecret:'fixture',
        fetchImpl:async (address,options) => {
          assert.equal(address,'https://runner.example/jobs/' + record.runnerId);
          assert.equal(options.method,'GET');
          assert.equal(options.body,undefined);
          return Response.json({status:'processing'});
        },
        observe:(_record,_status,restarting) => assert.equal(restarting,false),
      });
      assert.equal(response.status,202);
      assert.equal((await response.json()).status,'processing');
    }
  }
});
