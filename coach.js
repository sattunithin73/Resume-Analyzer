import {endpoint} from './endpoint.js?v=4';
import fixture from './data.js';

export function enabled(){return Boolean(endpoint)}
const words=s=>s.toLowerCase().match(/[a-z][\w+#.]*(?<!\.)/g)||[];
const recognized=s=>new Set(words(s).filter(t=>fixture.skills.includes(t)));
function highlights(r){
  return r.text.split('\n').map(x=>x.trim().replace(/^[•-]\s*/, ''))
    .filter(x=>/^(built|designed|led|developed|created|reduced|wrote|managed|improved|delivered|implemented|launched|increased|analyzed|supported|automated|collaborated|worked)\b/i.test(x))
    .sort((a,b)=>Number(/\d/.test(b))-Number(/\d/.test(a)));
}
export function contextFor(r,q=''){
  const clean=s=>s.replace(/[\w.+-]+@[\w.-]+/g,'[email]').replace(/(?:\+?\d[\d ().-]{7,}\d)/g,'[phone]').replace(/https?:\/\/\S+/g,'[link]');
  const recent=r.messages.slice(-4).map(m=>m.role+': '+m.content.slice(0,260)).join('\n');
  const body=r.text.split('\n').filter(s=>!/@|https?:\/\/|linkedin\.com/i.test(s)).join('\n');
  const best=highlights(r)[0];
  if(q==='Rewrite my strongest bullet' && best)return clean('Original bullet: '+best.slice(0,900));
  if(/cover letter|rewrite|rephrase|mock interview/i.test(q)){
    const skills=recognized(r.text);
    const matches=[...recognized(r.job)].filter(w=>skills.has(w));
    return clean('Resume excerpt\n'+body.slice(0,2400)+'\n\nSkills in both documents: '+matches.join(', '));
  }
  if(/follow[- ]?up|interview feedback/i.test(q)||r.messages.at(-2)?.content==='Start a mock interview'){
    const question=r.messages.at(-1)?.content||'';
    return clean('Resume excerpt\n'+body.slice(0,1900)+'\n\nLast interview question\n'+question.slice(0,500));
  }
  if(q==='Build a 4-week learning plan')return 'Study topics: '+(r.missing.join(', ')||r.fixes.join('; ')||'interview preparation');
  return clean([
    'Resume excerpt\n'+body.slice(0,1900),
    'Job excerpt\n'+(r.job||'No target job').slice(0,800),
    'Estimated score '+r.score+'/100 · '+JSON.stringify(r.scores),
    'Missing keywords: '+(r.missing.join(', ')||'None flagged'),
    'Suggestions: '+r.fixes.join(' '),
    'Recent conversation\n'+recent
  ].join('\n\n')).slice(0,4800);
}

export function factual(q){
  if(/\b(plan|project|roadmap|rewrite|letter|interview|teach|learn|draft)\b/i.test(q))return false;
  return /\b(missing|lack|gaps?|absent|not listed|not mentioned|score|keywords?|strengths?|weaknesses|ats|matched|word count|how many words|what skills|which skills)\b/i.test(q);
}

export function polishBullet(original,output=''){
  const numbers=s=>(s.match(/\d+(?:\.\d+)?[%+]?/g)||[]).sort().join('|');
  const plain=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
  const clauses=original.match(/^(.+?) and (reduced|increased|improved|saved|grew|cut|boosted) (.+?)[.]?$/i);
  const draft=output.replace(/^[-*•\s"]+/,'').replace(/"$/,'');
  if(numbers(original)===numbers(draft) && plain(original)!==plain(draft) && draft.length>15 && !/^(here|you |i |we |sure|rewrite)/i.test(draft))return draft;
  if(clauses){
    const [,action,verb,result]=clauses;
    return verb[0].toUpperCase()+verb.slice(1)+' '+result+' and '+action[0].toLowerCase()+action.slice(1)+'.';
  }
  const verbs={built:'Developed',created:'Built',developed:'Built',led:'Directed',improved:'Enhanced',managed:'Oversaw',implemented:'Put in place',designed:'Designed'};
  const edited=original.replace(/^\w+/,v=>verbs[v.toLowerCase()]||v);
  return edited!==original?edited:original+'\nAdd the method you used and a verified result.';
}

export function guide(r,q){
  const {score,summary,fixes,missing,text}=r;
  const action=fixes[0]||'Proofread the contact details and dates';
  const evidence=highlights(r)[0];
  const known=recognized(text);
  const matched=[...recognized(r.job)].filter(w=>known.has(w));
  const topics=[...recognized(q)];
  const skill=topics[0]||missing[0]||matched[0]||'one priority skill';
  if(/plan|roadmap|how (can|do|should) i learn/i.test(q)){
    const second=topics[1]||missing.find(x=>x!==skill);
    return 'Week 1: Learn '+skill+' and complete a short tutorial.\nWeek 2: Build a small project with '+skill+'.\nWeek 3: '+(second?'Add '+second+' and test the result.':'Test it and measure one result.')+'\nWeek 4: Document the project and practice explaining it.';
  }
  if(/rewrite|bullet|rephrase/i.test(q)){
    const given=q.match(/:\s*(.{15,})/)?.[1];
    return given||evidence ? polishBullet(given||evidence) : 'Paste a bullet after “Rewrite:” or try “Built [feature] with [tool], reducing [metric] by [verified amount].”';
  }
  if(/cover letter/i.test(q))return 'Dear Hiring Manager,\n\nI am applying for [role] at [company]. '+(evidence?'I '+evidence[0].toLowerCase()+evidence.slice(1):'[Add a verified result from your resume.]')+'\n\nI would welcome a conversation about how my experience with '+(matched.slice(0,3).join(', ')||'[relevant skill]')+' could help your team.\n\nSincerely,\n[Name]';
  if(/mock interview|interview question|interview me|start.*interview/i.test(q))
    return evidence?'You wrote “'+evidence+'” What did you personally change and how did you verify the outcome?':'Tell me about a project where you solved a specific problem. How did you measure the result?';
  if(/word count|how many words/i.test(q))return 'Your extracted resume contains '+text.trim().split(/\s+/).length+' words.';
  if(/missing|lack|gap|absent|not listed|not mentioned/i.test(q)){
    if(!missing.length)return summary+' No missing terms flagged.';
    return /just|only/i.test(q)?missing.join(', '):summary+' Missing terms: '+missing.join(', ')+'. Only add skills you can demonstrate.';
  }
  if(/strength|strongest/i.test(q))return (r.strengths.join('. ')||'No section passes all checks yet.')+(evidence?'\nA useful example: '+evidence:'');
  if(/score|ats|weakness|improve|fix|advice|suggest/i.test(q)){
    const scores=Object.entries(r.scores).map(([label,n])=>label+' '+n+'%').join(' · ');
    return 'Your estimate is '+score+'/100, the rounded average of these checks.\n'+scores+'\n'+summary+'\nNext step: '+action+'.';
  }
  if(/skills?|match|keywords?|requirements?|qualif/i.test(q))
    return r.job?summary+'\nMatched: '+(matched.join(', ')||'none')+'.\nMissing: '+(missing.join(', ')||'none flagged')+'.':'Recognized resume skills: '+([...known].join(', ')||'none')+'. Add a job description to compare requirements.';
  if(/^(hi|hey|hello|help)\b/i.test(q))return 'I can explain your score, check your skills, rewrite a bullet, draft a cover letter or run a mock interview.';
  const previous=r.messages.filter(m=>m.role==='user').slice(-5).map(m=>m.content);
  if(previous.some(t=>/mock interview|interview me/i.test(t))){
    return (/\d/.test(q)?'You gave a number. Explain how you measured it.':'Add a specific result if you can verify it.')+' '+(previous.length%2?'What trade-off did you make and why?':'What would you change next time?');
  }
  if(topics.length)return topics.map(t=>t+': '+(known.has(t)?'found in your resume':'not found in the extracted text')).join('\n');
  return 'I can help with score, skills, interview practice, a cover letter or a learning plan. Your next suggested edit is to '+action.toLowerCase()+'.';
}

let retryAt=0;
export async function respond(r,q,{consent=false,signal,send=fetch,url=endpoint}={}){
  const local=note=>({source:factual(q)?'Report':'Guide',text:guide(r,q),note});
  if(!consent||!url||factual(q))return local('');
  if(Date.now()<retryAt)return local('AI is cooling down. Local guidance is active.');
  const controller=new AbortController();
  const cancel=()=>controller.abort();
  if(signal?.aborted)throw signal.reason;
  signal?.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(cancel,12000);
  try{
    const response=await send(url,{method:'POST',headers:{'Content-Type':'application/json'},
      credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal,
      body:JSON.stringify({consent:true,question:q,context:contextFor(r,q)})});
    if(response.status===429){
      const info=await response.json().catch(()=>({}));
      if(info.error==='daily'){
        const reset=new Date();
        reset.setUTCHours(24,0,0,0);
        retryAt=reset.getTime();
        return local('Daily AI allowance reached. Local guidance is active until midnight UTC.');
      }
      retryAt=Date.now()+60000;
      return local('AI is busy. Using local guidance for one minute.');
    }
    if(!response.ok)throw Error('AI unavailable');
    const data=await response.json();
    if(typeof data.answer!=='string'||!data.answer.trim())throw Error('Empty reply');
    let text=data.answer.trim().replace(/\*\*/g,'');
    if(/cover letter|rewrite|rephrase/i.test(q)){
      const claims=recognized(text);
      if(r.missing.some(w=>claims.has(w))||/ATS score|\[Impact\]|\[Readability\]/i.test(text))
        return local('AI draft included unsupported details. Showing a local draft instead.');
    }
    const best=highlights(r)[0];
    if(q==='Rewrite my strongest bullet'&&best)text=polishBullet(best,text);
    if(q==='Start a mock interview'&&text.includes('?'))text=text.split('?')[0]+'?';
    return {text,source:'Cloudflare AI',note:''};
  }catch(err){
    if(signal?.aborted)throw err;
    return local('AI is unavailable. Using local guidance.');
  }finally{
    clearTimeout(timer);
    signal?.removeEventListener('abort',cancel);
  }
}
export async function answer(r,q){return (await respond(r,q)).text}
