// A sewn counter line is periodic in travel along the leather. Coordinates
// below are those of the material **before** the part/lens fit. The same
// stitch therefore stays attached when the camera or the part fit moves.
const sat=x=>Math.min(1,Math.max(0,x));
const ramp=x=>{x=sat(x);return x*x*(3-2*x)};
const abs=Math.abs;
// Fit each leather separately. The black profile rolls down faster once
// the counter meets the side. Use the same band for removal and sewing.
function distanceToThread(y,d,d2,black){
  const curvature=black ? .00146+.00034*ramp((d-39)/68) : .00186;
  const row=(black?695.25:688.7)+curvature*d2;
  return (y-row)/Math.sqrt(1+.0000125*d2);
}
export function counterStrip(x,y,z,black){
  if(x>342||y<676||y>745)return 0;
  const dx=x-(black?236.8:234.5),dz=z+21;
  const d2=dx*dx+dz*dz,d=Math.sqrt(d2);
  if(d>148)return 0;
  const t=distanceToThread(y,d,d2,black);
  return ramp((148-d)/22)*ramp((9-abs(t))/4);
}
// Replace the exposed thread texels with a vertical interpolation from
// unstitched material in the same UV chart. Keep the adjacent panel seams.
export function patchThread(a,i,stride,u,v,regular,mix){
  const k=4*stride,delta=(stride>1000?25:14)*k;
  if(!mix||i<delta||i+delta+k+4>=a.length)return regular;
  const sample=j=>((1-u)*a[j]+u*a[j+4])*(1-v)+((1-u)*a[j+k]+u*a[j+k+4])*v;
  const avg=(sample(i-delta)+sample(i+delta))*.5;
  return regular+mix*(avg-regular);
}
export function counterThread(out,p,x,y,z,black){
  if(x>342||y<676||y>745)return;
  const dx=x-(black?236.8:234.5),dz=z+21;
  const d2=dx*dx+dz*dz,d=Math.sqrt(d2);
  if(d>148)return;
  const t=distanceToThread(y,d,d2,black);
  if(t< -4||t>12)return;
  const blend=ramp((148-d)/22);
  // Signed chord to surface distance. Third-order correction for the
  // curved heel, then a single continuous thread phase across both sides.
  const s=(dz<0?-1:1)*d*(1+.000005*d2),step=9.8;
  const k=Math.round(s/step),u=s-step*k,v=t-.19*Math.sin(3.8*k)-.057*u*Math.cos(1.92*k)+u*u*.023;
  const a=abs(u),b=abs(v);
  const hole=ramp((1.7-Math.hypot(4.9-a,v))/1.32);
  const body=Math.hypot(Math.max(0,a-3.21),v);
  const cotton=ramp((1.29+.1*Math.cos(k*3)-body)/.87);
  const light=237-38*b-14*Math.sin(u*4.5+v*3.6)-6*Math.cos(k*4.3);
  const shadow=1-.41*hole-.29*ramp((1.72-Math.hypot(Math.max(0,a-3.21),v-.52))/1.1);
  const low=t-6.55+.23*Math.cos(3*k),dimple=ramp((1.4-Math.hypot(a,low))/1.4);
  const wax=ramp((1.35-Math.hypot(Math.max(0,.93-a),low))/1.1);
  for(let ch=0;ch<3;ch++){
    let value=out[p+ch];
    value*=shadow*(1-.31*dimple-.20*wax);
    value+=cotton*(light-7*ch-value);
    out[p+ch]+=blend*(value-out[p+ch]);
  }
}


// Outer needle positions, measured every 20 units from the collar down
// the two fitted material charts. Sharpen both rows in the fan without
// letting the duplicated side photograph decide the thread phase.
const blackStay=[23.5,23,23,23.5,24.5,26,29.5,34.5,40,45.5,51.5,57,60,62.5,63.5,64.5,67,69,69];
const briarStay=[26,27,26.5,26.5,26.5,27.5,28.5,31,35,39,43.5,48,53,56.5,61,64.5,67,69,69];
function stayAt(y,curve){
  const u=sat((y-500)/360)*18,i=Math.min(17,Math.floor(u)),f=u-i;
  const p=curve[i],q=curve[i+1],a=(q-curve[Math.max(i-1,0)])*.5,b=(curve[Math.min(i+2,18)]-p)*.5;
  return p+(q-p)*ramp(f)+f*(1-f)*(a*(1-f)-b*f);
}
export function backstay(out,p,x,y,z,black){
  if(x>330||y<493||y>859)return;
  const lateral=abs(z+17+5*ramp((y-440)/405));
  if(lateral<6||lateral>79)return;
  let d=lateral-stayAt(y,black?blackStay:briarStay);
  if(d>3.3||d< -9.5)return;
  const inside=d< -2.97;
  if(inside)d+=5.67+.45*ramp((y-660)/95);
  // Outer and inner runs have their own hole phase. Press the leather
  // beside the thread and add a narrow glint to each waxed segment.
  const length=y+.024*Math.max(0,y-592)-.018*Math.max(0,y-735);
  const u=length+(inside?1.35:0),index=Math.round(u/9.3),s=u-9.3*index;
  d+=.11*Math.cos(index*4.1)+(inside?.053:-.036)*s;
  const hole=ramp((1.98-Math.hypot(d,abs(s)-4.65))/1.5);
  const thread=ramp((1.51-Math.hypot(d,Math.max(0,abs(s)-2.67)))/1.26);
  const glint=ramp((.75-abs(d+.4))/.68)*thread;
  const blend=ramp((y-493)/22)*ramp((859-y)/21);
  for(let ch=0;ch<3;ch++){
    const ink=black?16:ch?19:41;
    const alpha=.86*hole+.73*thread;
    out[p+ch]+=blend*((ink-out[p+ch])*alpha+glint*14);
  }
}
