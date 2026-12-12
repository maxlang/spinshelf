// Short, irregular tufts on the flesh side of leather. Each strand is
// splatted into a wrapping height/brightness tile once. Object coordinates
// keep it on the surface as the camera turns. No per-frame random noise.
let tile;
export function shortNap(){
  if(tile)return tile;
  const field=new Float32Array(256*256);
  let state=0x31932;
  const rnd=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296;
  const index=(x,y)=>((y&255)<<8)+(x&255);
  for(let n=0;n<25500;n++){
    const x=rnd()*256,y=rnd()*256;
    const direction=1.55+1.83*(rnd()-.5)+.53*Math.sin((x+y)*Math.PI/32);
    const u=Math.cos(direction),v=Math.sin(direction),length=2+rnd()**2*6;
    const light=rnd()>.30?-18-rnd()*26:32+rnd()**2*81;
    for(let i=0;i<=length;i++){
      const a=x+u*i,b=y+v*i,j=Math.floor(a),k=Math.floor(b),s=a-j,t=b-k;
      const h=light*(.45+.55*Math.sin(Math.PI*i/length));
      field[index(j,k)]+=(1-s)*(1-t)*h;field[index(j+1,k)]+=s*(1-t)*h;
      field[index(j,k+1)]+=(1-s)*t*h;field[index(j+1,k+1)]+=s*t*h;
    }
  }
  tile=new Uint8ClampedArray(field.length);
  for(let j=0;j<field.length;j++){
    const x=j&255,y=j>>8;
    tile[j]=128+.67*field[j]+.26*field[index(x*2,y*2)]+(rnd()-.5)*31;
  }
  return tile;
}
