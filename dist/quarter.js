// The facing is the strip of leather carrying the eyelets. Coordinates
// below are across the strip and distance back from its folded edge.
// The profile and quarter photos show two separate rows joining the
// three side seams below the bottom eyelet. Neither runs off the cut.
export const fold=700;
export const rows=[
  [[9.7,128],[9.7,84],[9.7,62],[9.7,36],
   [9.7,15],[17,8],[35,8],[50,8],[71,7.8],[91,7.8]],
  [[65.5,128],[65.5,103],[65.5,90],[65.5,66],
   [65.5,45],[66,34],[74,25],[79,19],[85,17],[90,17]]
];

export function stitchPath(points){
  const path=[];
  let length=0;
  for(let j=0;j<points.length-1;j+=3){
    for(let i=j?1:0;i<=80;i++){
      const t=i/80,r=1-t;
      const [x,y]=[0,1].map(k=>r*r*r*points[j][k]+3*t*r*r*points[j+1][k]+
        3*t*t*r*points[j+2][k]+t*t*t*points[j+3][k]);
      if(path.length)length+=Math.hypot(x-path.at(-1)[0],y-path.at(-1)[1]);
      path.push([x,y,length]);
    }
  }
  return path;
}

// Bake a small strip in material space, once. Advancing the thread by
// arc length keeps individual stitches spaced around the turn.
export function quarterMap(thread,controls=rows){
  const out=new Uint8ClampedArray(416*512*2);
  const distances=new Float32Array(416*512).fill(5);
  for(const control of controls){
    const path=stitchPath(control);
    for(let k=1;k<path.length;k++){
      const [x,y,arc]=path[k-1],[a,b]=path[k],dx=a-x,dy=b-y;
      const length=Math.hypot(dx,dy);
      for(let j=Math.max(0,Math.floor(4*y)-20);j<=Math.min(511,4*y+20);j++)
        for(let i=Math.max(0,Math.floor(4*x)-20);i<=Math.min(415,4*x+20);i++){
          const u=(i+.5)*.25-x,v=(j+.5)*.25-y;
          const along=Math.min(length,Math.max(0,(u*dx+v*dy)/length));
          const d=Math.hypot(u-along*dx/length,v-along*dy/length);
          const p=j*416+i;
          if(d>=distances[p]||d>=3.45)continue;
          distances[p]=d;
          const phase=((fold-128+arc+along)*17.75|0)&127;
          const side=dx*v-dy*u<0?-d:d;
          const src=2*((64+side*18.3|0)*128+phase);
          out[2*p]=thread[src];out[2*p+1]=thread[src+1];
        }
    }
  }
  return out;
}
