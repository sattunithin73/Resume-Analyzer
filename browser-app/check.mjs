import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { analyze, extract } from './dist/analysis.js';
import { answer, polishBullet } from './dist/coach.js';
import fixture from './dist/data.js';

const r = {...fixture, ...analyze(fixture.text,fixture.job), messages:[]};
test('Copied bullets and altered numbers get an impact-first alternative',()=>{
  const line='Built a Django dashboard for 500 users and reduced report generation time by 30%.';
  for(const draft of [line,line.replace('500','900'),line.replace('Built','Developed').replace('500','500+')]){
    assert.equal(polishBullet(line,draft),'Reduced report generation time by 30% and built a Django dashboard for 500 users.');
  }
});
test('Missing skills are read from the report', async () => {
  assert.equal(await answer(r,'Which two missing skills should I practice for this role? Reply with just the two names.'),'docker, redis');
});

test('Same sample score and gaps as the Django report', () => {
  assert.equal(r.score,83);
  assert.deepEqual(r.missing,['docker','redis']);
  assert.equal(r.scores['Job keywords'],67);
});
test('Exact skill matching, deduplication and general review', () => {
  assert.deepEqual(analyze('JavaScript Django','java JAVA Django').missing,['java']);
  assert.equal(analyze('Python','').scores['Job keywords'],undefined);
  assert.equal(analyze('C++ C#','c++ c#').scores['Job keywords'],100);
});
test('PDF checks happen before reading bytes', async () => {
  await assert.rejects(extract({name:'notes.docx',size:20}),/PDF/);
  await assert.rejects(extract({name:'cv.pdf',size:11000000}),/10 MB/);
});
test('Guided actions work even without a model download',async () => {
  for (const [input,pattern] of [
    ['Explain my score',/83\/100/],
    ['Rewrite my strongest bullet',/500 users/],
    ['Start a mock interview',/\?/],
    ['Draft a cover letter',/Dear Hiring Manager/],
    ['Build a 4-week learning plan',/Week 4/]
  ])assert.match(await answer(r,input),pattern);
});
test('Browser entry point contains no server routes or template code', async () => {
  const html=await readFile(new URL('./dist/index.html',import.meta.url),'utf8');
  assert.doesNotMatch(html,/\{%|\{\{|\/api\/resumes|localhost|127\.0\.0\.1|action="\//);
  assert.match(html,/method="dialog"/);
});
