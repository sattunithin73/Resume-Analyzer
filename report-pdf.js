// Shared by the Django results template and the static Pages build.
// All PDF operators are ASCII so stream lengths and cross-reference offsets are byte offsets.
function reportFilename(name){
  const stem=String(name||'').replace(/\.pdf$/i,'').normalize('NFC')
    .replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,90).replace(/^-+|-+$/g,'');
  return 'ResumeAI-'+(stem||'resume')+'-analysis.pdf';
}

function reportPdf(report){
  const ink='0.102 0.098 0.212', muted='0.33 0.34 0.45', purple='0.36 0.24 0.83';
  const pale='0.95 0.94 1', line='0.89 0.89 0.95', green='0.04 0.47 0.36';
  const pages=[];
  const compact=report.fixes.length+report.strengths.length>=8;
  let ops,y;
  function literal(value){
    return String(value).replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"')
      .replace(/\s+/g,' ').replace(/[^\x20-\x7e]/gu,c=>
        c.codePointAt(0)<=255?'\\'+c.charCodeAt(0).toString(8).padStart(3,'0'):'?')
      .replace(/[()]/g,'\\$&');
  }
  function text(x,top,value,size=11,color=ink,bold=false){
    const safe=literal(String(value).replace(/\\/g,'/'));
    ops.push('BT /'+(bold?'B':'R')+' '+size+' Tf '+color+' rg '+x+' '+(842-top)+' Td ('+safe+') Tj ET');
  }
  function box(x,top,w,h,color){
    ops.push(color+' rg '+x+' '+(842-top-h)+' '+w+' '+h+' re f');
  }
  function page(){
    ops=[]; pages.push(ops);
    box(0,0,595,6,purple);
    text(42,44,'ResumeAI',18,purple,true);
    text(431,43,'REPORT  /  '+new Date().toISOString().slice(0,10),9,muted,true);
    box(42,59,511,1,line);
    box(42,776,511,1,line);
    text(42,796,'The estimate averages the sections above. Keyword checks use exact matches.',9,muted);
    text(42,810,'This report does not predict hiring decisions.',9,muted);
    text(495,810,'Page '+pages.length,9,purple,true);
    y=90;
  }
  function space(height){if(y+height>763)page()}
  function heading(label){
    space(47);
    text(42,y,label,15,ink,true);
    y+=23;
  }
  function paragraph(value,x=42,color=ink){
    // Conservative line lengths also keep unbroken strings inside the page.
    const chunks=String(value).trim().split(/\s+/).flatMap(w=>w.match(/.{1,65}/gu)||[]);
    let row='';
    const write=()=>{space(16);text(x,y,row,11,color);y+=16};
    for(const chunk of chunks){
      if(row && row.length+chunk.length>74){write();row=''}
      row+=(row?' ':'')+chunk;
    }
    if(row)write();
  }
  function list(title,values,empty,color){
    heading(title);
    if(!values.length)paragraph(empty,42,muted);
    values.forEach((value,i)=>{
      space(16);
      text(42,y,String(i+1).padStart(2,'0'),10,color,true);
      paragraph(value,67);
      y+=compact?1:5;
    });
    y+=compact?12:17;
  }

  page();
  text(42,101,'Resume analysis',26,ink,true);
  const name=String(report.name||'').replace(/\s+/g,' ').trim();
  const display=name && /^[\x20-\x7e\xa0-\xff]+$/.test(name)?name:'Uploaded resume';
  text(43,123,display.length>55?display.slice(0,52)+'...':display,10,muted);
  box(42,144,511,89,pale);
  box(42,144,4,89,purple);
  text(60,171,'ATS ESTIMATE',10,purple,true);
  text(60,210,report.score,33,purple,true);
  text(124,209,'/ 100',13,muted,true);
  text(199,177,'Job keywords' in report.scores?'Job match':'General review',13,ink,true);
  text(199,201,report.summary,10,muted);
  y=compact?264:269;
  heading('Section scores');
  for(const [label,score] of Object.entries(report.scores)){
    space(25);
    const n=Math.max(0,Math.min(100,Number(score)||0));
    text(42,y,label,11,ink,true);
    box(186,y-8,304,7,line);
    box(186,y-8,Number((n*3.04).toFixed(2)),7,n===100?green:purple);
    text(511,y,n+'%',11,ink,true);
    y+=compact?21:25;
  }
  y+=compact?8:12;
  heading('Missing keywords');
  paragraph(report.missing.length?report.missing.join(', '):'None flagged.',42,purple);
  y+=compact?12:22;
  list('Next steps',report.fixes,'All checks passed. Review your details for accuracy.',purple);
  list('Strengths',report.strengths,'No section passes every check yet.',green);

  const objects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(5+2*i)+' 0 R').join(' ')+'] >>',
    ...['Helvetica','Helvetica-Bold'].map(font=>'<< /Type /Font /Subtype /Type1 /BaseFont /'+font+' /Encoding /WinAnsiEncoding >>')
  ];
  pages.forEach((commands,i)=>{
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents '+(6+2*i)+' 0 R >>');
    const stream=commands.join('\n')+'\n';
    objects.push('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
  });
  let pdf='%PDF-1.4\n';
  const offsets=[];
  objects.forEach((obj,i)=>{
    offsets.push(pdf.length);
    pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';
  });
  const xref=pdf.length;
  pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n';
  for(const offset of offsets)pdf+=String(offset).padStart(10,'0')+' 00000 n \n';
  pdf+='trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return new Blob([pdf],{type:'application/pdf'});
}

function downloadReport(report){
  const url=URL.createObjectURL(reportPdf(report));
  const link=document.createElement('a');
  link.href=url;
  link.download=reportFilename(report.name);
  document.body.append(link);
  try{link.click()}finally{
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
}

export {reportPdf, reportFilename, downloadReport};
