// Only ASCII operators go into the streams, so offsets and lengths are byte counts.
function createPdf(pages, fonts=['Helvetica','Helvetica-Bold']){
  const objects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(5+2*i)+' 0 R').join(' ')+'] >>',
    ...fonts.map(font=>'<< /Type /Font /Subtype /Type1 /BaseFont /'+font+' /Encoding /WinAnsiEncoding >>')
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

function savePdf(blob,filename){
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=filename;
  document.body.append(link);
  try{link.click()}finally{
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
}

export {createPdf, savePdf};
