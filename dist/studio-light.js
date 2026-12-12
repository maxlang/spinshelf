// Diffuse strength plus a broad overhead reflection and a soft side strip.
// A shared normal lookup keeps the software fallback and GPU in step.
// RGB holds gain (×180), neutral reflection, and grazing reflection.
let box;
export function studioLight(){
  if(box)return box;
  box=new Uint8ClampedArray(256*256*3);
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){
    const x=(i-127.5)/127.5,y=(j-127.5)/127.5,z=Math.sqrt(Math.max(0,1-x*x-y*y));
    const k=Math.max(0,-.46*x-.62*y+.63*z),fill=Math.max(0,.79*x-.21*y+.40*z);
    const key=Math.exp(-((x+.32)**2*5.1+(y+.38)**2*13.8));
    const bounce=Math.exp(-((x-.78)**2*39+(y+.18)**2*3.8));
    const rim=Math.max(0,1-z)**3*(.52-.44*y);
    const offset=3*(256*j+i);
    box[offset]=180*(.739+.28*k+.121*fill+.066*z);
    box[offset+1]=key*21+3.5*fill;
    box[offset+2]=bounce*16+rim*15;
  }
  return box;
}

// Flood from the edges before filtering. A light stitch inside the
// leather keeps its own color. Only the connected backdrop is removed.
// The one-byte mask doubles as a queue marker during traversal.
export function removeMatte(data,width){
  const size=data.length/4;
  const mask=new Uint8Array(size),queue=new Int32Array(size);
  let tail=0;
  function visit(i){
    if(mask[i])return;
    mask[i]=1;
    const p=i*4,low=Math.min(data[p],data[p+1],data[p+2]);
    if(data[p+3]&&low<147)return;
    mask[i]=2;
    if(!data[p+3]||low>164)queue[tail++]=i;
  }
  for(let x=0;x<width;x++){visit(x);visit(size-width+x);}
  for(let y=0;y<size;y+=width){visit(y);visit(y+width-1);}
  for(let j=0;j<tail;j++){
    const p=queue[j],x=p%width;
    if(x)visit(p-1);
    if(x+1<width)visit(p+1);
    if(p>=width)visit(p-width);
    if(p+width<size)visit(p+width);
  }
  for(let k=0;k<data.length;k+=4){
    if(mask[k/4]!==2&&data[k+3]===255)continue;
    const g=Math.min(data[k],data[k+1],data[k+2]);
    const opacity=Math.min(1,Math.max(0,(197-g)/50))*data[k+3]/255;
    data[k]*=opacity;data[k+1]*=opacity;data[k+2]*=opacity;data[k+3]=255*opacity;
  }
  return data;
}
