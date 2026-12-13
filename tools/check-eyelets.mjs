// Measure the packed mesh independently of buildIron. In profile units the
// outsole is 872 long. Positive separation at the base means an exposed gap.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {decodeIron} from '../dist/iron.js';
import {FACING,INSET,NICKEL,THROAT} from '../dist/iron-trim.js';

const sub=(a,b)=>a.map((x,k)=>x-b[k]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const mean=points=>points.reduce((s,p)=>s.map((x,k)=>x+p[k]/points.length),[0,0,0]);

export function fittingContacts({mesh:{v,i}}){
  const material=j=>v[j*12+9];
  const point=j=>[v[j*12]*550,v[j*12+1]*550,v[j*12+2]*550];
  const leather=[],contacts=[];
  for(let j=0;j<i.length;j+=3){
    if(material(i[j])!==FACING)continue;
    const a=point(i[j]),u=sub(point(i[j+1]),a),w=sub(point(i[j+2]),a);
    leather.push({a,u,w,n:cross(u,w)});
  }
  // Each fitting starts with an inset, then concentric metal rings. A
  // wrap of the angular UV coordinate marks the next ring.
  for(let first=1;first<v.length/12;first++){
    if(material(first)!==NICKEL||material(first-1)!==INSET)continue;
    let inset=first-1,end=first+1;
    while(inset>0&&material(inset-1)===INSET)inset--;
    while(material(end)===NICKEL)end++;
    function ringWidth(start,limit){
      let width=1;
      while(start+width<limit&&v[12*(start+width)+10]>0)width++;
      return width;
    }
    const width=ringWidth(first,end),lip=ringWidth(inset,first);
    if(lip<3||first-inset!==3*lip)throw Error('Review inset topology');
    if(width<3||end-first<4*width)throw Error('Review hardware topology');
    const ring=j=>Array.from({length:width},(_,k)=>point(first+width*j+k));
    const base=ring(0),crown=ring(3),center=mean(base);
    const axis=sub(mean(crown),center),length=Math.hypot(...axis);
    if(length<1)throw Error('Collapsed fitting');
    const dir=axis.map(x=>x/length);
    // Intersect the fitting axis through each sample with the outermost
    // leather on this flank. Never count the tongue or contact shadow.
    const faces=leather.filter(({a})=>Math.hypot(...sub(a,center))<72);
    function distance(p){
      let best=Infinity;
      for(const {a,u,w,n} of faces){
        const d=dot(n,dir);
        if(Math.abs(d)<1e-6)continue;
        const r=sub(p,a),x=dot(cross(r,w),dir)/d,y=dot(cross(u,r),dir)/d;
        if(x>=-1e-6&&y>=-1e-6&&x+y<=1.000001)best=Math.min(best,dot(n,r)/d);
      }
      if(!Number.isFinite(best))throw Error('No leather behind fitting');
      return best;
    }
    // Include interior points to catch gaps between the packed vertices.
    const sample=row=>row.flatMap((p,k)=>{
      const q=row[(k+1)%row.length];
      return [0,.25,.5,.75].map(t=>distance(p.map((x,j)=>x+t*(q[j]-x))));
    });
    const rim=sample(base),top=sample(crown);
    const impression=sample(Array.from({length:lip},(_,k)=>point(inset+k)));
    contacts.push({kind:material(end)===THROAT?'eyelet':'hook',side:Math.sign(center[2]),
      samples:rim.length,open:rim.filter(d=>d>0).length,high:Math.max(...rim),low:Math.min(...rim),
      minCrown:Math.min(...top),maxCrown:Math.max(...top),maxInset:Math.max(...impression)});
  }
  return contacts;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  for(const id of ['iron','black','copper','briar']){
    const path=process.argv[2]?process.argv[2]+'/'+id+'.bin':new URL('../dist/assets/'+id+'.bin',import.meta.url);
    const contacts=fittingContacts(decodeIron(Uint8Array.from(readFileSync(path)).buffer,false,id));
    for(const kind of ['eyelet','hook']){
      const group=contacts.filter(c=>c.kind===kind);
      const sum=k=>group.reduce((a,c)=>a+c[k],0);
      const range=(lo,hi)=>[Math.min(...group.map(c=>c[lo])),Math.max(...group.map(c=>c[hi]))]
        .map(n=>n.toFixed(2)).join(' to ');
      console.log(id,kind,group.length,'fittings,',sum('open'),'of',sum('samples'),'rim samples exposed,',
        'base',range('low','high'),'crown',range('minCrown','maxCrown'));
    }
  }
}
