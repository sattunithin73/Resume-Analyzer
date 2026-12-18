import fixture from './data.js';

const tokens = text => text.toLowerCase().match(/[a-z][\w+#.]*(?<!\.)/g) || [];
export function analyze(text,job) {
  const skills = new Set(tokens(text));
  const frequency = new Map();
  for(const term of tokens(job)) if(fixture.skills.includes(term))
    frequency.set(term,(frequency.get(term)||0)+1);
  const targets = [...frequency.keys()].sort((a,b)=>frequency.get(b)-frequency.get(a)).slice(0,20);
  const missing = targets.filter(w=>!skills.has(w));
  const words = text.trim().split(/\s+/).length;
  const checks = {
    Contact: [[/@/.test(text),'Add an email address'],[/\d[\d ()+-]{7,}\d/.test(text),'Include a phone number']],
    Structure: [[/education/i.test(text),'Label your education section'],[/skills/i.test(text),'Group relevant skills under Skills'],[/experience|projects/i.test(text),'Add experience or projects']],
    Impact: [[/\b(built|led|created|improved|reduced|managed|designed|developed)\b/i.test(text),'Start a bullet with a specific action verb'],[/\d+%|[$₹€]\d|\d+ (users|clients|hours|customers)/i.test(text),'Quantify a result with a verified number']],
    Readability: [[words>=100 && words<=900,'Aim for 100–900 words in this check'],[text.includes('\n'),'Separate sections with line breaks']]
  };
  const scores={}, fixes=[], strengths=[];
  for(const [name,tests] of Object.entries(checks)){
    const failed = tests.filter(([ok])=>!ok);
    scores[name]=Math.round(100*(1-failed.length/tests.length));
    fixes.push(...failed.map(([,hint])=>hint));
    if(!failed.length) strengths.push(name+' checks passed');
  }
  if(targets.length) scores['Job keywords']=Math.round(100*(1-missing.length/targets.length));
  if(missing.length) fixes.push('Add evidence for missing skills only if you have used them.');
  const summary=targets.length ? (targets.length-missing.length)+' of '+targets.length+' recognized job keywords found.' : 'General review. No supported job keywords detected.';
  const values=Object.values(scores);
  return {score:Math.round(values.reduce((a,b)=>a+b,0)/values.length),scores,summary,missing,fixes,strengths};
}

export async function extract(file) {
  if(!file || !file.name.toLowerCase().endsWith('.pdf') || file.size>10*1024*1024)
    throw Error('Choose a PDF up to 10 MB.');
  const pdfjs=await import('./pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.mjs',import.meta.url).href;
  const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,
    useWorkerFetch:false,disableFontFace:true,disableAutoFetch:true});
  try {
    const pdf=await task.promise;
    if(pdf.numPages>20)throw Error('Choose a PDF with at most 20 pages.');
    let text='';
    for(let i=1;i<=pdf.numPages;i++){
      const page=await pdf.getPage(i);
      const {items}=await page.getTextContent();
      for(const item of items)if(item.str!==undefined)text+=item.str+(item.hasEOL?'\n':' ');
      text+='\n';
      page.cleanup();
      if(text.length>150000)throw Error('This PDF has too much text. Try a shorter document.');
    }
    if(!text.trim())throw Error('No readable text. Use a searchable PDF instead of a scan.');
    return text.trim();
  }finally{await task.destroy()}
}

