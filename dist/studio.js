// Deterministic oak grain. Draw only once and stretch across the shelf.
export function studio() {
  let seed=41919;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grain=Float32Array.from({length:65536},()=>rand()-.5);
  function noise(x,y) {
    const i=x|0,j=y|0,s=x-i,t=y-j,p=(j*256+i)&65535;
    return (grain[p]*(1-s)+grain[(p+1)&65535]*s)*(1-t)+(grain[(p+256)&65535]*(1-s)+grain[(p+257)&65535]*s)*t;
  }
  for(const id of ['wood','edge']) {
    const c=document.getElementById(id),w=c.width=2400,h=c.height=id==='wood'?100:66;
    const ctx=c.getContext('2d'),data=ctx.createImageData(w,h);
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      let t=y+32+Math.sin(x/197+y/28)*3+2*noise(x/390,y/32)+noise(x/140,y/12)+.25*rand();
      if(id==='wood') t+=x*y*.00034;
      let v=17*noise(x/549,t/11)+16*noise(x/290,t/3.6)+33*noise(x/70,t*1.91)+12*noise(x/26,t*1.18)+8*(rand()-.5);
      if(rand()<.035) v-=21*rand();
      const base=id==='wood'?[241,211,169]:[211,163,107];
      const i=4*(y*w+x);
      data.data[i]=base[0]+v*.71;data.data[i+1]=base[1]+v;data.data[i+2]=base[2]+v*1.18;data.data[i+3]=255;
    }
    ctx.putImageData(data,0,0);
  }
  const c=document.createElement('canvas');c.width=c.height=140;
  const ctx=c.getContext('2d'),tile=ctx.createImageData(140,140);
  for(let i=0;i<tile.data.length;i+=4) tile.data[i+3]=rand()*255;
  ctx.putImageData(tile,0,0);
  document.querySelector('.wallTexture').style.backgroundImage='url('+c.toDataURL()+')';
}
