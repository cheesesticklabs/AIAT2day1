'use strict';
// Dependency-free PDF writer. Raster pages preserve Unicode and code verbatim.
// All processing stays on the student's device; there are no PDF service calls.
async function makeWorkPDF(text) {
 const W=1240,H=1754,margin=78,lineHeight=25,rows=60;
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas is unavailable in this browser.');
 ctx.font='18px Consolas, "Courier New", monospace';
 const maxWidth=W-margin*2,lines=[];
 // Wrap by measured glyph width, retaining whitespace and long HTML lines.
 for(const raw of text.replace(/\t/g,'    ').split(/\r?\n/)){
  if(!raw){lines.push('');continue;}
  let line='',width=0;
  for(const char of raw){const cw=ctx.measureText(char).width;if(line&&width+cw>maxWidth){lines.push(line);line='';width=0;}line+=char;width+=cw;}
  lines.push(line);
 }
 const pageCount=Math.max(1,Math.ceil(lines.length/rows)),encoder=new TextEncoder(),parts=[],offsets=[0];let length=0;
 const add=x=>{const bytes=typeof x==='string'?encoder.encode(x):x;parts.push(bytes);length+=bytes.length;};
 const object=(id,body)=>{offsets[id]=length;add(`${id} 0 obj\n`);add(body);add('\nendobj\n');};
 add('%PDF-1.4\n%CSAT\n');
 object(1,'<< /Type /Catalog /Pages 2 0 R >>');
 object(2,`<< /Type /Pages /Count ${pageCount} /Kids [${Array.from({length:pageCount},(_,i)=>`${3+i*3} 0 R`).join(' ')}] >>`);
 for(let p=0;p<pageCount;p++){
  ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.fillStyle='#192e4b';ctx.font='bold 22px Arial';ctx.fillText('AI ETHICS · COMPLETE WORK',margin,55);
  ctx.fillStyle='#202020';ctx.font='18px Consolas, "Courier New", monospace';
  for(let row=0;row<rows;row++){const txt=lines[p*rows+row];if(txt!==undefined)ctx.fillText(txt,margin,100+row*lineHeight);}
  ctx.fillStyle='#52627b';ctx.font='17px Arial';ctx.fillText(`Page ${p+1} of ${pageCount} · Submit this PDF to Google Classroom.`,margin,H-52);
  const data=canvas.toDataURL('image/jpeg',.88).split(',')[1],binary=atob(data),jpg=Uint8Array.from(binary,c=>c.charCodeAt(0));
  const id=3+p*3,content='q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ';
  object(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${id+2} 0 R >> >> /Contents ${id+1} 0 R >>`);
  object(id+1,`<< /Length ${encoder.encode(content).length} >>\nstream\n${content}\nendstream`);
  offsets[id+2]=length;add(`${id+2} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);add(jpg);add('\nendstream\nendobj\n');
  if(p%3===0)await new Promise(resolve=>setTimeout(resolve,0));
 }
 const xref=length,count=3+pageCount*3;add(`xref\n0 ${count}\n0000000000 65535 f \n`);
 for(let i=1;i<count;i++)add(`${String(offsets[i]).padStart(10,'0')} 00000 n \n`);
 add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
 return new Blob(parts,{type:'application/pdf'});
}
