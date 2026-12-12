// Slice the final triangles, including their quantization. For a smooth
// round toe, the upper should not cave inward below a chord across it.
// Coordinates are [heel-to-toe, down, across]. A moc toe needs other tests.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {decodeIron} from '../dist/iron.js';

export function checkToe(vertices,faces,heel,tip){
  const sections=[];
  // Same normalized region for different resolutions and shoe lengths.
  for(let j=0;j<=24;j++){
    const along=.72+j/100,x=heel+(tip-heel)*along;
    let left=Infinity,right=-Infinity,crown=Infinity;
    const segments=[];
    for(const f of faces){
      const cuts=[];
      for(let i=0;i<3;i++){
        const a=vertices[f[i]],b=vertices[f[(i+1)%3]];
        if((a[0]>x)===(b[0]>x))continue;
        const t=(x-a[0])/(b[0]-a[0]);
        const z=a[2]+(b[2]-a[2])*t;
        cuts.push([z,a[1]+(b[1]-a[1])*t]);
        crown=Math.min(crown,cuts.at(-1)[1]);
      }
      if(cuts.length===2)segments.push(cuts);
    }
    // Limit the span to the crown. Otherwise the projecting sole becomes
    // the edge of the leather on the narrowest sections near the tip.
    const limit=crown+.075*(tip-heel);
    function include(z){left=Math.min(left,z);right=Math.max(right,z);}
    for(const [[a,u],[b,v]] of segments){
      if(u<=limit)include(a);
      if(v<=limit)include(b);
      if((u>limit)!==(v>limit))include(a+(b-a)*(limit-u)/(v-u));
    }
    const width=right-left;
    if(!(width>0&&Number.isFinite(width)))throw Error('Missing section');
    const scan=[];
    for(let k=0;k<=32;k++){
      const z=left+width*(.10+.025*k);
      let y=Infinity;
      for(const [[a,u],[b,v]] of segments){
        if(a===b||z<Math.min(a,b)||z>Math.max(a,b))continue;
        y=Math.min(y,u+(v-u)*(z-a)/(b-a));
      }
      if(!Number.isFinite(y))throw Error('Open cross section');
      scan.push(y);
    }
    let sag=0,corner=0;
    for(let k=2;k<=30;k++){
      const l=scan[k]-scan[k-2],r=scan[k+2]-scan[k];
      sag=Math.max(sag,(l-r)/2);
      corner=Math.max(corner,Math.abs(Math.atan2(l,width*.05)-Math.atan2(r,width*.05)));
    }
    sections.push({along,dentPercent:100*sag/width,turnDegrees:corner*180/Math.PI});
  }
  return {worstDent:Math.max(...sections.map(s=>s.dentPercent)),
    worstTurn:Math.max(...sections.map(s=>s.turnDegrees)),sections};
}
export function auditIron(buffer){
  const {mesh:{v,i}}=decodeIron(Uint8Array.from(buffer).buffer);
  const vertices=Array.from({length:v.length/12},(_,n)=>[642-550*v[12*n],703+550*v[12*n+1],550*v[12*n+2]]);
  const faces=Array.from({length:i.length/3},(_,n)=>[i[3*n],i[3*n+1],i[3*n+2]]);
  return checkToe(vertices,faces,206,1049);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  for(const file of process.argv.slice(2)){
    const {worstDent,worstTurn,sections}=auditIron(readFileSync(file));
    console.log(file,sections.length,'sections, worst dent',worstDent.toFixed(3)+'% of width, peak turn',worstTurn.toFixed(1)+'°');
  }
}
