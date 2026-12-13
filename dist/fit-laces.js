import {CORD} from './iron-trim.js';
// Preserve the original holes and hook wraps. Each of the 14 free spans
// has 21 sections with 12 edge samples and one duplicate texture seam.
export function freeLaces(v){
  let j=0;
  while(j<v.length&&v[j+9]!==CORD)j+=12;
  const start=j+6*8*13*12;
  if(v[start+9]!==CORD||v[start+(14*21*13-1)*12+9]!==CORD||v[start+14*21*13*12+9]===CORD)
    throw Error('Unknown lace topology');
  return start;
}
// Lift each complete section along the instep. The in-plane coordinates
// stay fixed. Transport the normals with the local displacement derivative.
export function fitLaces(v,heights){
  const start=freeLaces(v),pitch=13*12;
  for(let i=0;i<14;i++){
    const h=heights[i];
    const path=start+i*21*pitch;
    for(let j=1;j<20;j++){
      const first=path+j*pitch,dh=(h[j+1]-h[j-1])/100;
      // Tangent between the neighboring displaced section centers.
      let u=0,w=0,t=0;
      for(let p=first;p<first+12*12;p+=12){
        u+=v[p+pitch]-v[p-pitch];
        w+=v[p+pitch+1]-v[p-pitch+1];t+=v[p+pitch+2]-v[p-pitch+2];
      }
      u=u*550/12-.8*h[j+1]/100;
      w=w*550/12-.6*h[j+1]/100;
      t=t*550/12;
      const den=u*u+w*w+t*t||1;
      for(let p=first;p<first+pitch;p+=12){
        v[p]-=.8*h[j]/55000;v[p+1]-=.6*h[j]/55000;
        const x=v[p+3],y=v[p+4],z=v[p+5],dot=(-.8*x-.6*y)*dh/den;
        const a=x-u*dot,b=y-w*dot,c=z-t*dot,s=Math.hypot(a,b,c)||1;
        v[p+3]=a/s;v[p+4]=b/s;v[p+5]=c/s;
      }
    }
  }
}

// Use the routed (not photographed) positions for the contact shadow.
// Only the lower strand gets occlusion at each X. Light belongs to the
// comparison instance so toggling cannot darken the source model.
export function sewFit(model,originalLight,heights){
  model.sewn=!!heights;
  model.light=originalLight;
  if(!heights)return;
  const v=model.mesh.v;
  fitLaces(v,heights);
  const start=freeLaces(v),span=21*13*12;
  const map=model.light=originalLight?.slice()||new Uint8Array(v.length/12).fill(255);
  function darken(under,over){
    const last=start+(under+1)*span,top=start+(over+1)*span;
    for(let p=start+under*span;p<last;p+=12){
      let nearest=300;
      for(let b=start+over*span;b<top;b+=12){
        const z=(v[b+2]-v[p+2])*550;
        if(z< -17||z>17)continue;
        const x=(v[b]-v[p])*550,y=(v[b+1]-v[p+1])*550;
        if(.8*x+.6*y>0)continue;
        nearest=Math.min(nearest,x*x+y*y+z*z);
      }
      map[p/12]=Math.round(map[p/12]*(1-.64*Math.exp(-nearest/99)));
    }
  }
  for(let i=1;i<=11;i+=2)darken(i,i+1);
  darken(11,13);darken(12,13);
}
