import fixture from './data.js';
import {analyze,extract} from './analysis.js';
import {enabled,respond,factual,contextFor} from './coach.js?v=6';
import {downloadReport} from './report-pdf.js';
import {bindResumeEditor} from './resume-pdf.js';

bindResumeEditor();

const $=id=>document.getElementById(id);
const make=(tag,text,cls='')=>{
  const node=document.createElement(tag);
  node.className=cls;
  node.textContent=text;
  return node;
};
const key='resumeai.v1';
let reports=[],current,processing=false;
$('downloadReport').onclick=()=>{if(current)downloadReport(current)};
try{
  $('keep').checked=localStorage.getItem(key)!==null;
  reports=JSON.parse(($('keep').checked?localStorage:sessionStorage).getItem(key)||'[]');
  if(!Array.isArray(reports))reports=[];
}catch{$('storageError').textContent='Storage is unavailable. Reports will last until you reload.'}
function save(){
  try{
    const keep=$('keep').checked;
    (keep?sessionStorage:localStorage).removeItem(key);
    (keep?localStorage:sessionStorage).setItem(key,JSON.stringify(reports));
    $('storageError').textContent='';
  }catch{$('storageError').textContent='Could not save history. Storage may be full or disabled.'}
}
$('keep').onchange=save;
function add(name,text,job){
  const id=crypto.randomUUID();
  reports.unshift({id,name,text,job,...analyze(text,job),date:new Date().toLocaleDateString(),messages:[]});
  save();
  location.hash='report/'+id;
}
$('sample').onsubmit=e=>{
  e.preventDefault();
  add('Maya Rao · Sample',fixture.text,fixture.job);
};
$('pdf').onchange=e=>{$('filename').textContent=e.target.files[0]?.name||'Choose a PDF'};
$('upload').onsubmit=async e=>{
  e.preventDefault();
  const file=$('pdf').files[0];
  $('run').disabled=true;
  $('run').textContent='Reading PDF…';
  $('error').textContent='';
  try{
    const text=await extract(file);
    add(file.name,text,$('job').value.trim());
    $('upload').reset();
    $('filename').textContent='Drop your resume here or browse files';
  }catch(err){
    $('error').textContent=err.name==='PasswordException'?'Please use an unlocked PDF.':err.message;
  }finally{
    $('run').disabled=false;
    $('run').textContent='Analyze resume';
  }
};
function library(){
  const rows=$('rows');
  rows.replaceChildren();
  $('diff').textContent='';
  if(!reports.length)rows.append(make('p','No reports yet. Start with the analyzer.'));
  for(const r of reports){
    const row=make('div','','rowline'),link=make('a',r.name);
    link.href='#report/'+r.id;
    const label=make('label',' Compare'),box=make('input','');
    box.type='checkbox';
    box.value=r.id;
    label.prepend(box);
    box.onchange=()=>{
      const selected=[...rows.querySelectorAll('input:checked')].map(el=>reports.find(x=>x.id===el.value));
      const [a,b]=selected;
      $('diff').textContent=selected.length===2?
        a.name+' vs '+b.name+' · '+Math.abs(a.score-b.score)+' points apart. Compare similar roles.':'Select two reports to compare.';
    };
    const remove=make('button','Delete','outline');
    remove.onclick=()=>{
      if(!confirm('Delete this report and its chat from this browser?'))return;
      reports=reports.filter(i=>i.id!==r.id);
      save();library();
    };
    row.append(link,make('small',r.date),make('b',r.score+'/100'),label,remove);
    rows.append(row);
  }
}
function bubble(role,text){
  const node=make('div',text,role);
  $('thread').append(node);
  $('thread').scrollTop=$('thread').scrollHeight;
  return node;
}
function render(r){
  $('engine').hidden=!enabled();
  $('cloud').checked=false;
  $('context').textContent=contextFor(r);
  $('status').textContent=enabled()?'Local guidance active':'Local guidance · No cloud connection';
  $('title').textContent=r.name;
  const panel=$('scores'),summary=make('div','','summary'),ring=make('div','','ring'),desc=make('div','');
  ring.style.setProperty('--n',r.score);
  ring.append(make('b',r.score));
  desc.append(make('h2','ATS estimate'),make('small',r.summary));
  summary.append(ring,desc);
  panel.replaceChildren(summary);
  for(const [label,value] of Object.entries(r.scores)){
    const metric=make('div',label,'metric'),progress=make('progress','');
    metric.append(make('b',value+'%'));
    progress.max=100;progress.value=value;
    panel.append(metric,progress);
  }
  panel.append(make('small','Equal average of section checks. Job matching uses exact terms from a limited vocabulary. This estimate does not predict employer decisions.'));
  panel.append(make('h3','Missing keywords'));
  for(const w of r.missing.length?r.missing:['None flagged'])panel.append(make('span',w,'tag'),' ');
  panel.append(make('h3','Next steps'));
  const ul=make('ul','');
  for(const hint of r.fixes.length?r.fixes:['All checks passed. Proofread your details.'])ul.append(make('li',hint));
  panel.append(ul,make('h3','Strengths'));
  for(const s of r.strengths.length?r.strengths:['Complete all checks in a section to see it here.'])panel.append(make('p',s));
  const details=make('details','');
  details.append(make('summary','Review extracted text and target job'),make('pre',r.text+'\n\n'+(r.job||'No target job')));
  panel.append(details);
  $('thread').replaceChildren();
  $('ask').reset();
  if(!r.messages.length)bubble('assistant','What would you like to work on first?');
  for(const m of r.messages)bubble(m.role,m.content);
}
function route(){
  const [page,id]=location.hash.slice(1).split('/');
  current=page==='report'?reports.find(r=>r.id===id):null;
  const visible=current?'result':page==='history'?'library':page==='templates'?'layouts':'start';
  for(const section of ['start','library','layouts','result'])$(section).hidden=visible!==section;
  for(const link of ['history','templates','analyze'])$(link).classList.toggle('active',link===(page||'analyze'));
  if(current)render(current);
  if(visible==='library')library();
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
route();

const field=$('ask').querySelector('textarea'),send=$('ask').querySelector('button');
function preview(){if(current)$('context').textContent=contextFor(current,field.value.trim())}
field.oninput=preview;
$('tools').onclick=e=>{if(e.target.tagName==='BUTTON'){field.value=e.target.textContent;preview();field.focus()}};
const status=message=>{$('status').textContent=message};
$('cloud').onchange=()=>status($('cloud').checked?'Cloudflare AI enabled · Local backup ready':'Local guidance active');
$('ask').onsubmit=async e=>{
  e.preventDefault();
  const r=current,q=field.value.trim();
  if(!q||!r||processing)return;
  processing=true;send.disabled=true;
  const ai=enabled()&&$('cloud').checked&&!factual(q);
  const controller=new AbortController();
  $('stop').hidden=!ai;
  $('stop').onclick=()=>controller.abort();
  send.textContent=ai?'Asking Cloudflare…':'Checking report…';
  bubble('user',q);
  const reply=bubble('assistant',ai?'Preparing a reply…':'Checking…');
  try{
    const output=await respond(r,q,{consent:ai,signal:controller.signal});
    if(controller.signal.aborted){reply.textContent='Stopped.';return}
    const content=output.source+' · '+output.text;
    r.messages.push({role:'user',content:q},{role:'assistant',content});
    r.messages=r.messages.slice(-60);
    save();
    if(current===r){
      status(output.note||($('cloud').checked?'Cloudflare AI enabled · Local backup ready':'Local guidance active'));
    }
    reply.textContent=content;
    if(current===r && !reply.isConnected)render(r);
    if(current===r && field.value.trim()===q)field.value='';
    preview();
  }catch(err){
    reply.textContent=controller.signal.aborted?'Stopped.':'Could not finish the answer. Try a shorter question. '+err.message;
  }finally{
    $('stop').hidden=true;
    processing=false;send.disabled=false;
    send.textContent='Send message';
    $('thread').scrollTop=$('thread').scrollHeight;
  }
};
