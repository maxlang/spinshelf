const max=(xs)=>Math.max(...xs);
const median=xs=>xs.slice().sort((a,b)=>a-b)[xs.length>>1];

// Skip isolated pixels and neutral studio shadows. Check for a full object
// with a margin on every side. A leather macro is not an outsole.
export function trace({pixels,size},role){
  const side=role==='side',stride=side?size:1;
  const rows=[];
  for(let j=0;j<size;j++){
    let first=-1,last=-1,run=0;
    for(let i=0;i<size;i++){
      const p=4*((side?j:j*size)+i*stride);
      const r=pixels[p],g=pixels[p+1],b=pixels[p+2];
      const mask=pixels[p+3]>150&&(g<180||Math.max(r,g,b)-Math.min(r,g,b)>24);
      run=mask?run+1:0;
      if(run>=3){if(first<0)first=i-2;last=i;}
    }
    if(last>first)rows.push([j,first,last]);
  }
  if(rows.length<.53*size||rows[0][0]<.008*size||rows.at(-1)[0]>.992*size||
     rows.some(([j,a,b],i)=>a<2||b>size-3||(i&&j!==rows[i-1][0]+1)))
    throw Error('Missing or cropped '+role+' outline');
  const breadth=rows.map(([,a,b])=>b-a);
  const span=max(breadth)/rows.length;
  if(side){
    if(span<.35||span>1.14||median(breadth.slice(0,rows.length*.42))<1.35*median(breadth.slice(-rows.length*.2)))
      throw Error('Expected one upright boot facing right');
  }else{
    if(span<.24||span>.51||max(breadth.slice(0,rows.length*.5))<1.06*max(breadth.slice(rows.length*.55)))
      throw Error('Expected one vertical outsole with the toe at the top');
  }
  return rows;
}

