import {createPdf, savePdf} from './pdf-core.js';
// Read only editor text, never HTML, controls, saved reports or chat messages.
function resumeBlocks(paper){
  const blocks=[];
  let buffer='',kind='body';
  function flush(){
    const value=buffer.normalize('NFC').replace(/\s+/g,' ').trim();
    if(value)blocks.push({kind,text:value});
    buffer='';kind='body';
  }
  function visit(node,style='body'){
    if(node.nodeType===3){
      const lines=node.data.split(/\r?\n/);
      lines.forEach((line,i)=>{
        if(i)flush();
        if(!buffer.trim())kind=style;
        buffer+=line;
      });
      return;
    }
    const tag=node.tagName;
    if(!tag||node.hidden||/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(tag))return;
    if(tag==='BR'){flush();return}
    const block=/^(DIV|P|H[1-6]|UL|OL|LI|SECTION|ARTICLE|PRE|BLOCKQUOTE|TR)$/.test(tag);
    if(block)flush();
    if(tag==='LI')buffer='• ';
    if(tag==='TD'||tag==='TH')buffer+=' ';
    const next=tag==='H1'?'name':/^H[2-6]$/.test(tag)?'section':
      /^(B|STRONG)$/.test(tag)&&style==='body'?'role':style;
    for(const child of node.childNodes)visit(child,next);
    if(block)flush();
  }
  visit(paper);
  flush();
  if(!blocks.length)throw Error('Add some text to your resume before downloading.');
  if(!blocks.some(b=>b.kind==='name')&&blocks[0].text.length<80)blocks[0].kind='name';
  return blocks;
}

function resumeFilename(blocks,layout){
  const name=blocks.find(b=>b.kind==='name')?.text||'';
  const stem=name.replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,70).replace(/^-+|-+$/g,'');
  return (stem?stem+'-':'')+'Resume-'+layout+'.pdf';
}

// Standard PDF fonts use WinAnsi. Escape delimiters before writing user text.
function winAnsi(value){
  const special='€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ';
  let encoded='';
  for(const c of value){
    let n=c.codePointAt(0);
    if(n<32||n===127)continue;
    if(n>255||n>=128&&n<160){
      const index=special.indexOf(c);
      if(index===-1)return null;
      n=128+index;
    }
    encoded+=n>=128?'\\'+n.toString(8).padStart(3,'0'):'\\()'.includes(c)?'\\'+c:c;
  }
  return encoded;
}

// Preserve glyphs outside WinAnsi using the browser's text shaping and font fallback.
// ActualText carries the original UTF-16 line for readers supporting tagged content.
function unicodeLine(text,font,size,x,y,color,measure){
  const canvas=document.createElement('canvas');
  const width=Math.ceil(measure(text))+6,height=size*1.8;
  canvas.width=width*3;canvas.height=Math.ceil(height*3);
  const ctx=canvas.getContext('2d');
  ctx.scale(3,3);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height+1);
  ctx.font=font;ctx.fillStyle=color;ctx.fillText(text,2,size*1.23);
  const bytes=atob(canvas.toDataURL('image/jpeg',0.97).split(',')[1]);
  const hex=(s,n)=>s.split('').map(c=>c.charCodeAt(0).toString(16).padStart(n,'0')).join('');
  return '/Span << /ActualText <FEFF'+hex(text,4)+'> >> BDC\nq '+width+' 0 0 '+height+' '+(x-2)+' '+(y-size*0.57)+' cm\n'+
    'BI /W '+canvas.width+' /H '+canvas.height+' /CS /RGB /BPC 8 /F [/AHx /DCT] ID\n'+hex(bytes,2)+'>\nEI\nQ\nEMC';
}

function wrapResume(text,width,measure){
  const lines=[];
  let row='';
  for(const word of text.split(/\s+/)){
    const next=row?row+' '+word:word;
    if(measure(next)<=width){row=next;continue}
    if(row)lines.push(row);
    row='';
    if(measure(word)<=width){row=word;continue}
    // Split even a long URL without dropping or inserting characters.
    const parts=typeof Intl.Segmenter==='function'?new Intl.Segmenter().segment(word):word;
    for(const part of parts){
      const c=part.segment??part;
      if(row&&measure(row+c)>width){lines.push(row);row=''}
      row+=c;
    }
  }
  if(row)lines.push(row);
  return lines;
}

function resumePdf(blocks,layout,context=document.createElement('canvas').getContext('2d')){
  const modern=layout==='modern';
  const fonts=modern?['Helvetica','Helvetica-Bold']:['Times-Roman','Times-Bold'];
  const family=modern?'Arial, "Nirmala UI", sans-serif':'"Times New Roman", "Nirmala UI", serif';
  const pages=[];
  const margin=46,width=595-2*margin;
  let ops,top;
  function page(){
    ops=[];pages.push(ops);top=45;
  }
  page();
  for(const {kind,text} of blocks){
    const name=kind==='name',section=kind==='section',bold=kind!=='body';
    const size=name?26:section?15:modern?11:12;
    const leading=name?33:section?23:16;
    const font=(bold?'bold ':'')+size+'px '+family;
    context.font=font;
    const measure=s=>context.measureText(s).width;
    const lines=wrapResume(text,width-8,measure);
    if(!lines.length)continue;
    const gap=section?12:kind==='role'?4:0;
    const keep=(section||name||kind==='role')?leading*lines.length+24:Math.min(2,lines.length)*leading;
    if(top+gap+keep>797 && top>45)page();
    else top+=gap;
    const accent=modern&&section;
    const rgb=accent?'0.35 0.22 0.79':'0.10 0.11 0.18';
    for(const line of lines){
      if(top+leading>797)page();
      const y=842-top-size;
      const literal=winAnsi(line);
      ops.push(literal===null?
        unicodeLine(line,font,size,margin,y,accent?'#5938ca':'#191c2e',measure):
        'BT /'+(bold?'B':'R')+' '+size+' Tf '+rgb+' rg '+margin+' '+y+' Td ('+literal+') Tj ET');
      top+=leading;
    }
    if(accent)ops.push(rgb+' rg '+margin+' '+(842-top+2)+' '+width+' 1 re f');
    top+=kind==='role'?3:6;
  }
  return createPdf(pages,fonts);
}

function bindResumeEditor(){
  const editor=document.getElementById('paper');
  const status=document.getElementById('resumeStatus');
  const buttons=document.querySelectorAll('[data-layout]');
  for(const button of buttons)button.onclick=()=>{
    editor.className=button.dataset.layout;
    for(const b of buttons)b.setAttribute('aria-pressed',String(button===b));
    status.textContent='';
  };
  editor.oninput=()=>{status.textContent=''};
  document.getElementById('downloadResume').onclick=()=>{
    try{
      const blocks=resumeBlocks(editor);
      const layout=editor.classList.contains('modern')?'modern':'classic';
      savePdf(resumePdf(blocks,layout),resumeFilename(blocks,layout));
      status.textContent='Download started. Your edits are still here.';
    }catch(error){
      status.textContent=editor.innerText.trim()?'Unable to export. Check the text and try again.':error.message;
    }
  };
}

export {bindResumeEditor, resumeBlocks, resumeFilename, resumePdf};
