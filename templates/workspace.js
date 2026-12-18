const find = selector => document.querySelector(selector);
const headers = {'X-CSRFToken':find('[name=csrfmiddlewaretoken]').value};
async function removeItem(id){
  if (!confirm('Permanently delete this resume, report and chat?')) return;
  const response = await fetch('/api/resumes/'+id+'/',{method:'DELETE',headers});
  if(response.ok) location.reload(); else alert('Could not delete report.');
}
const upload = find('#upload'), ask = find('#ask');
if(upload){
  function route(){
    const page=['#history','#templates'].includes(location.hash)?location.hash:'#analyze';
    for (const [link,section] of Object.entries({'#analyze':'#start','#history':'#library','#templates':'#layouts'})){
      find(section).hidden=page!==link;
      find(link).classList.toggle('active',page===link);
    }
  }
  window.onhashchange=route; route();
  document.querySelectorAll('.compare').forEach(box=>box.onchange=()=>{
    const selected=[...document.querySelectorAll('.compare:checked')].map(el=>el.dataset);
    find('#diff').textContent=selected.length===2?
      selected.map(x=>x.name+' ('+x.score+')').join(' vs ')+' · '+Math.abs(selected[0].score-selected[1].score)+' points apart. Compare similar jobs only.':'Select two reports to compare.';
  });
  const pdf=find('#pdf');
  pdf.onchange=()=>{find('#filename').textContent=pdf.files[0]?.name||'Choose a PDF';};
  upload.onsubmit=async event=>{
    event.preventDefault();
    const run=find('#run'), error=find('#error');
    error.textContent='';
    run.disabled=true; run.textContent='Analyzing…';
    try{
      const response=await fetch('/api/resumes/upload/',{method:'POST',headers,body:new FormData(upload)});
      const data=await response.json();
      if(!response.ok)throw Error(Object.values(data).flat().join(' '));
      location.assign('/results/'+data.id+'/');
    }catch(e){error.textContent=e instanceof SyntaxError?'Upload failed. Refresh and try again.':e.message;}
    finally{run.disabled=false; run.textContent='Analyze resume →';}
  };
}
if(ask){
  const field=ask.querySelector('textarea'), thread=find('#thread'), send=ask.querySelector('button');
  thread.scrollTop=thread.scrollHeight;
  find('#tools').onclick=e=>{if(e.target.tagName==='BUTTON'){field.value=e.target.textContent;field.focus();}};
  function bubble(role,text){
    const node=document.createElement('div');node.className=role;node.textContent=text;
    thread.append(node);thread.scrollTop=thread.scrollHeight;
  }
  ask.onsubmit=async event=>{
    event.preventDefault();
    if(send.disabled)return;
    const message=field.value;
    let remaining=0;
    send.disabled=true;send.textContent='Generating locally…';find('#error').textContent='';
    try{
      const response=await fetch('/api/resumes/'+ask.dataset.id+'/chat/',{
        method:'POST',headers:{...headers,'Content-Type':'application/json'},
        body:JSON.stringify({message,consent:ask.querySelector('input').checked})});
      const data=await response.json();
      if(!response.ok){
        remaining=data.retry_after||0;
        if(response.status>=429)find('#guide').open=true;
        throw Error(data.error||'Please refresh and try again.');
      }
      bubble('user',message);bubble('assistant',data.answer);
      if(field.value===message)field.value='';
    }catch(e){find('#error').textContent=e.message;}
    finally{
      function update(){
        send.disabled=remaining>0;
        send.textContent=remaining>0?'Retry in '+remaining+'s':'Send message ↑';
        if(remaining>0){remaining--;setTimeout(update,1000);}
      }
      update();
    }
  };
}
