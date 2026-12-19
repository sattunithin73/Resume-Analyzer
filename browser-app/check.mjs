import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { analyze, extract } from './dist/analysis.js';
import { answer, polishBullet } from './dist/coach.js';
import fixture from './dist/data.js';
import {reportPdf, reportFilename} from './dist/report-pdf.js';
import {resumeBlocks, resumeFilename, resumePdf} from './dist/resume-pdf.js';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';

const r = {...fixture, ...analyze(fixture.text,fixture.job), messages:[]};

async function readReport(data){
  return readPdf(reportPdf(data));
}

async function readPdf(blob){
  assert.equal(blob.type,'application/pdf');
  const task=getDocument({data:new Uint8Array(await blob.arrayBuffer()),verbosity:0,stopAtErrors:true});
  try{
    const pdf=await task.promise;
    const pages=[];
    for(let n=1;n<=pdf.numPages;n++){
      const page=await pdf.getPage(n);
      const content=await page.getTextContent();
      pages.push(content.items.map(item=>item.str).join(' '));
    }
    return pages;
  }finally{await task.destroy()}
}

const area={measureText:s=>({width:s.length*6})};
test('Edited resume text and the selected layout are used for each new PDF',async()=>{
  const text=data=>({nodeType:3,data});
  const tag=(tagName,...childNodes)=>({tagName,childNodes});
  const name=text('Anita Díaz');
  const editor=tag('ARTICLE',tag('H1',name),tag('P',text('anita@example.org')),
    tag('H2',text('Experience')),tag('B',text('Software Engineer')),
    tag('P',text('Developed a dashboard (Django) for 500 users.'),tag('BR'),text('Reduced time by 30%.')),
    tag('UL',tag('LI',text('Python & SQL'))));
  for(const layout of ['classic','modern']){
    if(layout==='modern')name.data='Maya Rao';
    const blocks=resumeBlocks(editor);
    const blob=resumePdf(blocks,layout,area);
    const pages=await readPdf(blob);
    assert.equal(pages.length,1);
    for(const part of [name.data,'anita@example.org','Experience','Software Engineer','(Django)','30%','Python & SQL']){
      assert.ok(pages[0].includes(part),part);
    }
    assert.doesNotMatch(pages[0],/ResumeAI|ATS estimate|Download|Your Name/);
    assert.ok((await blob.text()).includes(layout==='classic'?'/Times-Roman':'/Helvetica'));
    assert.equal(resumeFilename(blocks,layout),name.data.replace(' ','-')+'-Resume-'+layout+'.pdf');
  }
  assert.throws(()=>resumeBlocks(tag('ARTICLE',tag('BR'))),/Add some text/);
});

test('Resume export wraps long tokens and carries all lines to additional pages',async()=>{
  const long='x'.repeat(255);
  const blocks=[{kind:'name',text:'Example Name'},{kind:'body',text:long},
    ...Array.from({length:95},(_,i)=>({kind:'body',text:'Work example #'+i+'.'}))];
  const pages=await readPdf(resumePdf(blocks,'modern',area));
  assert.ok(pages.length>=3);
  assert.ok(pages[0].replace(/\s/g,'').includes(long));
  assert.ok(pages.at(-1).includes('Work example #94.'));
  assert.equal(pages.join(' ').match(/Work example/g).length,95);
});

test('PDF includes the active analysis without raw document, job or chat content',async()=>{
  const pages=await readReport({...r,name:'Maya (Sample).pdf',messages:[{content:'Private chat'}]});
  assert.equal(pages.length,1);
  for(const part of ['Maya (Sample).pdf','83','4 of 6','67%','docker, redis','Next steps','Strengths','Impact checks passed']){
    assert.ok(pages[0].includes(part),part);
  }
  assert.doesNotMatch(pages[0],/maya@example|Private chat|campus library|PostgreSQL/);
  assert.equal(reportFilename('My CV (final).PDF'),'ResumeAI-My-CV-final-analysis.pdf');
});

test('Dense report fits one page and extra advice paginates',async()=>{
  const dense=analyze('Short CV',fixture.skills.slice().sort((a,b)=>b.length-a.length).slice(0,20).join(' '));
  const pages=await readReport(dense);
  assert.equal(pages.length,1);
  assert.match(pages[0],/No section passes/);
  const many=await readReport({...dense,fixes:Array.from({length:85},(_,i)=>'Action '+i)});
  assert.ok(many.length>1);
  assert.match(many.at(-1),/Action 84/);
});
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
