import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir} from 'node:fs/promises';
import worker from './worker.mjs';
import {respond,contextFor} from '../browser-app/dist/coach.js';
import {analyze} from '../browser-app/dist/analysis.js';
import data from '../browser-app/dist/data.js';

const report={...data,...analyze(data.text,data.job),messages:[]};
const url='https://unit.test/chat';
const origin='https://sattunithin73.github.io';
const question='Draft a cover letter';
test('Static distribution no longer contains the model loader or runtime',async()=>{
  const files=await readdir(new URL('../browser-app/dist/',import.meta.url));
  assert.equal(files.some(f=>/wllama|gguf|wasm/.test(f)),false);
});
function request(payload,site=origin){
  const body=JSON.stringify(payload);
  return new Request(url,{method:'POST',headers:{'Origin':site,'Content-Type':'application/json',
    'Content-Length':String(Buffer.byteLength(body))},body});
}
const env={PER_VISITOR:{limit:async()=>({success:true})},
  AI:{run:async()=>({response:'Dear Hiring Manager, I built a dashboard.'})}};
const call=bindings=>async(_,options)=>worker.fetch(request(JSON.parse(options.body)),bindings);

test('No sharing without consent or for factual lookups',async()=>{
  let calls=0;
  const send=()=>{calls++; throw Error('unexpected request')};
  assert.equal((await respond(report,question,{send,url})).source,'Guide');
  for(const q of ['Explain my score','What is missing?','what are my matched keywords?']){
    assert.equal((await respond(report,q,{send,url,consent:true})).source,'Report');
  }
  assert.equal(calls,0);
});

test('Only previewed context and question are posted. PDF and contact details excluded',async()=>{
  const send=async(endpoint,opts)=>{
    assert.equal(endpoint,url);
    const body=JSON.parse(opts.body);
    assert.deepEqual(body,{consent:true,context:contextFor(report,question),question});
    assert.doesNotMatch(body.context,/maya@example|9000000000|pdf_file/i);
    return worker.fetch(request(body),env);
  };
  const answer=await respond(report,question,{url,send,consent:true});
  assert.equal(answer.source,'Cloudflare AI');
  assert.match(answer.text,/Hiring Manager/);
});

test('A letter cannot use job-only skills or unsupported claims from chat',async()=>{
  const prior={...report,messages:[{role:'user',content:'Docker and Redis'}]};
  assert.doesNotMatch(contextFor(prior,question),/docker|redis|score/i);
  const send=call({...env,AI:{run:async()=>({response:'I have Docker experience.'})}});
  const answer=await respond(prior,question,{url,send,consent:true});
  assert.equal(answer.source,'Guide');
  assert.doesNotMatch(answer.text,/docker|redis/i);
});
test('Interview follow-up excludes earlier keyword advice',()=>{
  const prior={...report,messages:[
    {role:'assistant',content:'Missing terms: Docker, Redis.'},
    {role:'user',content:'Start a mock interview'},
    {role:'assistant',content:'What changed in the dashboard?'}]};
  const excerpt=contextFor(prior,'My dashboard supports 500 users.');
  assert.doesNotMatch(excerpt,/docker|redis/i);
  assert.match(excerpt,/What changed in the dashboard/);
});

test('Origin, consent, question size and rate limit enforced', async()=>{
  const data={question,context:'',consent:true};
  assert.equal((await worker.fetch(request(data,'https://other.test'),env)).status,403);
  assert.equal((await worker.fetch(request({...data,consent:false}),env)).status,400);
  assert.equal((await worker.fetch(request({...data,question:'a'.repeat(1700)}),env)).status,400);
  const limited={PER_VISITOR:{limit:async()=>({success:false})}};
  assert.equal((await worker.fetch(request(data),limited)).status,429);
});

test('Worker reads chat-completion responses from Granite',async()=>{
  const send=call({...env,AI:{run:async()=>({choices:[{message:{content:'How did you measure the time saved?'}}]})}});
  const result=await respond(report,'Start a mock interview',{url,send,consent:true});
  assert.equal(result.source,'Cloudflare AI');
  assert.equal(result.text,'How did you measure the time saved?');
});

test('Network failure, invalid replies and server failure return local drafts',async()=>{
  for(const send of [async()=>{throw Error('offline')},async()=>Response.json({}),call({...env,AI:{run:async()=>{throw Error('unavailable')}}})]){
    const reply=await respond(report,question,{consent:true,url,send});
    assert.equal(reply.source,'Guide');
    assert.match(reply.text,/Hiring Manager/);
  }
});

test('User cancellation does not generate a misleading fallback',async()=>{
  const controller=new AbortController();
  controller.abort();
  await assert.rejects(respond(report,question,{url,consent:true,signal:controller.signal}),{name:'AbortError'});
});

test('Unresponsive Worker falls back after twelve seconds',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const send=(_,options)=>new Promise((_,reject)=>{
    options.signal.addEventListener('abort',()=>reject(options.signal.reason));
  });
  const pending=respond(report,question,{url,consent:true,send});
  t.mock.timers.tick(12000);
  assert.equal((await pending).source,'Guide');
});

test('Exhausted quota falls back immediately and subsequent messages avoid repeat requests',async()=>{
  let calls=0;
  const send=call({...env,AI:{run:async()=>{calls++;throw Error('3036: daily free allocation exceeded')}}});
  for(const q of ['Build a 4-week learning plan','Start a mock interview']){
    const answer=await respond(report,q,{consent:true,url,send});
    assert.equal(answer.source,'Guide');
    if(q.startsWith('Build'))assert.match(answer.note,/midnight UTC/);
    assert.match(answer.text,/Week 4|verify the outcome/);
  }
  assert.equal(calls,1);
});
