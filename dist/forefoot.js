// A round toe is a loft between two measured outlines. All distances share
// the units of the side photo. Work in fractions of shoe length when
// suppressing notches so the filter also works on smaller catalog shots.
function spline(points){
  const slope=points.slice(1).map(([x,y],i)=>(y-points[i][1])/(x-points[i][0]));
  const tangent=points.map((_,i)=>{
    if(!i)return slope[0];
    if(i===slope.length)return slope[i-1];
    const a=slope[i-1],b=slope[i];
    return a*b<=0?0:2*a*b/(a+b);
  });
  return x=>{
    if(x<=points[0][0])return points[0][1];
    let j=1;
    while(j<points.length&&points[j][0]<x)j++;
    if(j===points.length)return points.at(-1)[1];
    const [a,u]=points[j-1],[b,v]=points[j],t=(x-a)/(b-a);
    return u+(v-u)*t*t*(3-2*t)+t*(1-t)*(b-a)*((1-t)*tangent[j-1]-t*tangent[j]);
  };
}

// A square-root endpoint gives a round tip. Smooth the radius divided by
// sqrt(distance) so a filter cannot blunt the nose or leave a pointed spur.
// Keep the center separate so inside and outside contours can differ.
export function roundOutline(plan){
  if(plan.length<4||plan.some(([s,a,b],i)=>!Number.isFinite(s+a+b)||a>b||(i&&s<=plan[i-1][0])))
    throw Error('Invalid outsole samples');
  const origin=plan[0][0],span=plan.at(-1)[0]-origin;
  const left=spline(plan.map(([s,l])=>[(s-origin)/span,l]));
  const right=spline(plan.map(([s,_,r])=>[(s-origin)/span,r]));
  const center=[],radius=[];
  for(let j=0;j<=52;j++){
    const s=j/96;
    let c=0,w=0,sum=0;
    for(let i=-12;i<=12;i++){
      const t=Math.max(.007,s+i/288),k=Math.exp(-.5*(i/5.5)**2);
      const a=left(t),b=right(t);
      c+=(a+b)*.5*k;
      w+=(b-a)*.5/Math.sqrt(t)*k;
      sum+=k;
    }
    center.push([s,c/sum]);radius.push([s,w/sum]);
  }
  const C=spline(center),R=spline(radius);
  // s is distance back from the toe as a fraction of total sole length.
  return s=>[C(s),R(s)*Math.sqrt(Math.max(0,s))];
}

// Fit an arch to each station along the front half of a round-toe last.
// A point on a ring that reaches the toe is at maximum width. A point at
// the ring's own leading edge is on the crown. The two meet with a smooth
// vertical tangent at the very front. The last gradually fills out toward
// the instep. No part of this fit depends on texture or camera angle.
export function fitForefoot({outline,profile,heel,tip,base}){
  const length=tip-heel;
  const samples=profile.filter(([x])=>x<tip).map(([x,y])=>[x,(base(x)-y)/Math.sqrt(tip-x)]);
  if(!(length>0)||samples.length<3||samples.some(([x,h],i)=>!(h>0&&Number.isFinite(h))||(i&&x<=samples[i-1][0])))
    throw Error('Invalid upper profile');
  const H=spline(samples);
  return (x,reach,side,under=0)=>{
    const s=(tip-x)/length;
    const [center,width]=outline(s);
    const r=x<tip?Math.min(1,Math.max(0,(reach-x)/(tip-x))):0;
    const a=Math.min(1,Math.max(0,(s-.14)/.23));
    const dome=1+2*a*a*(3-2*a)*(1-r)**2;
    const z=center+side*width*Math.sqrt(r*dome)*(1-under*under*.05);
    const y=base(x)-H(x)*Math.sqrt(Math.max(0,tip-reach));
    return [x,y,z];
  };
}
