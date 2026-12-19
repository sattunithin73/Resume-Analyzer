// Explicit smoke test for the public Worker using only the synthetic report.
import assert from 'node:assert/strict';
import fixture from '../browser-app/dist/data.js';
import {analyze} from '../browser-app/dist/analysis.js';
import {respond} from '../browser-app/dist/coach.js';
import {endpoint} from '../browser-app/dist/endpoint.js';

const url=process.argv[2]||endpoint;
assert.match(url,/^https:\/\/resumeai-coach-73\.[a-z0-9-]+\.workers\.dev\/chat$/);
const origin='https://sattunithin73.github.io';
const send=(target,opts)=>fetch(target,{...opts,headers:{...opts.headers,Origin:origin}});
const preflight=await send(url,{method:'OPTIONS',headers:{'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}});
assert.equal(preflight.status,204);
assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
const r={...fixture,...analyze(fixture.text,fixture.job),messages:[]};
for(const q of ['Which job skills are missing?','Start a mock interview',
  'I used Django to build a dashboard for 500 users. Give feedback and one follow-up question.',
  'Rewrite my strongest bullet','Draft a cover letter','Build a 4-week learning plan']){
  const begin=performance.now();
  const result=await respond(r,q,{consent:true,url,send});
  console.log(Math.round(performance.now()-begin)+'ms',result);
  assert.equal(result.source,q.startsWith('Which')?'Report':'Cloudflare AI');
  assert.ok(result.text.length>10);
  if(q.startsWith('Which'))assert.match(result.text,/docker.*redis/i);
  if(q.startsWith('Start'))assert.equal(result.text.split('?').length,2);
  if(q.startsWith('Rewrite'))assert.ok(result.text.includes('30%')&&result.text.includes('500'));
  if(q.startsWith('Draft')){
    assert.doesNotMatch(result.text,/docker|redis|ats score|readability/i);
    assert.match(result.text,/django|dashboard|library/i);
  }
  if(q.startsWith('Build'))assert.match(result.text,/week\s*4/i);
  r.messages.push({role:'user',content:q},{role:'assistant',content:result.text});
}
