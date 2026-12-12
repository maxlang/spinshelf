// Coordinates are CSS pixels in the current shelf's unzoomed coordinate system.
// A grip pulls at an offset from the center of mass. Substeps keep fast grips
// and short pendulums stable when mobile frames arrive at uneven intervals.
const {abs,exp,min,max,sin,cos,sign}=Math;
export const clamp=(v,a,b)=>max(a,min(b,v));
export const specifications={
  audio:[.62,.31,.42],pack:[1.28,.13,.52],buds:[.39,.29,.48],bud:[.13,.44,.25],
  jar:[1.1,.09,.58],bottle:[1.5,.08,.49],can:[.78,.24,.4],box:[.5,.16,.54],pouch:[.4,.07,.65]
};
export function body(kind,x=0,y=0){
  const [mass,bounce,friction]=specifications[kind]||[.8,.2,.46];
  return {kind,mass,bounce,friction,x,y,vx:0,vy:0,roll:0,omega:0,hang:0,
    grip:null,rest:true,floorHits:0,cups:[joint(),joint()],twist:joint(),cord:joint()};
}
export const joint=(p=0)=>({p,v:0,goal:p});
export function spring(q,goal,dt,k=170,d=22,lo=-Infinity,hi=Infinity){
  q.v+=(k*(goal-q.p)-d*q.v)*dt;
  q.p+=q.v*dt;
  if(q.p<lo || q.p>hi){q.p=clamp(q.p,lo,hi);q.v*=-.17;}
  if(abs(q.v)<.002 && abs(goal-q.p)<.0006){q.p=goal;q.v=0;}
  return q.p!==goal||q.v!==0;
}
export function advance(q,dt,k=155,d=17){
  const n=max(1,Math.ceil(dt*144));
  for(let j=0;j<n;j++)spring(q,q.goal,dt/n,k,d,0,1);
  return q.p!==q.goal||q.v!==0;
}
export function grabBody(b,x,y,dx=x-b.x,dy=y-b.y){
  b.grip={x,y,dx,dy};
  b.rest=false;b.vx=0;b.vy=0;
  if(b.kind==='audio'){
    b.cups[0].v-=1.15;b.cups[1].v+=.88;
    b.twist.v+=1.85;
  }
}
export function release(b){
  b.grip=null;b.rest=false;
}
export function place(b,x,y){
  Object.assign(b,body(b.kind,x,y));
}
export function stepBody(b,elapsed,limits){
  if(b.rest&&!b.grip)return false;
  const dt=clamp(elapsed,0,.068),n=max(1,Math.ceil(dt*180)),h=dt/n;
  const {size:S,floor,left=-Infinity,right=Infinity,ceiling=-Infinity,home=null,soft=false}=limits;
  const g=clamp(S*7.9,1160,3490);
  const grip=b.grip,k=clamp(2400/b.mass**.48,1350,4400),drag=1.88*Math.sqrt(k);
  const speed=max(650,S*4.4);
  let moving=false;
  for(let j=0;j<n;j++){
    const oldVX=b.vx,oldVY=b.vy;
    if(grip){
      const c=cos(b.roll),s=sin(b.roll);
      const gx=grip.x-(grip.dx*c-grip.dy*s),gy=grip.y-(grip.dy*c+grip.dx*s);
      b.vx+=(k*(gx-b.x)-drag*b.vx)*h;
      b.vy+=(k*(gy-b.y)-drag*b.vy+g)*h;
    }else{
      if(home!==null){
        b.vx+=(260*(home-b.x)-29*b.vx)*h;
      }else b.vx*=exp(-.75*h);
      b.vy+=g*h;
    }
    b.vx=clamp(b.vx,-speed*2.8,speed*2.8);
    b.vy=clamp(b.vy,-speed*2.8,speed*2.8);
    b.x+=b.vx*h;b.y+=b.vy*h;
    if(b.x<left||b.x>right){
      b.x=clamp(b.x,left,right);b.vx*=-.34;
    }
    if(b.y<ceiling){b.y=ceiling;b.vy=max(0,-b.vy*.21);}
    const air=b.y<floor-.1;
    let impact=0;
    if(b.y>=floor){
      b.y=floor;
      if(b.vy>max(48,g*.043)){
        impact=b.vy;b.floorHits++;
        b.vy=-b.vy*(soft?0:b.bounce);
        b.omega+=clamp(b.vx/S,-1.9,1.9)*.7;
        b.vx*=1-b.friction*.47;
      }else b.vy=0;
      if(home===null&&!grip)b.vx*=exp(-b.friction*h*36);
    }
    const ax=clamp((b.vx-oldVX)/(g*h),-3.2,3.2);
    const ay=clamp((b.vy-oldVY)/(g*h),-2,1.5);
    const held=grip?1:0;
    b.hang+=(held-b.hang)*(1-exp(-11*h));
    const limit=b.kind==='bud'?1.53:b.kind==='audio'?.49:.32;
    const offset=grip?clamp(grip.dx/S,-.27,.27):0;
    const desired=grip?clamp(1.35*offset+.15*ax+.026*b.vx/S,-limit,limit):0;
    const torque=grip?72:air?15:180;
    const damping=grip?5.9:air?2.3:19;
    b.omega+=(-torque*sin(b.roll-desired)-damping*b.omega)*h;
    b.roll=clamp(b.roll+b.omega*h,-limit,limit);
    if(soft)b.roll=b.omega=0;
    if(b.kind==='audio'){
      // Two independently sprung earcups. Gravity seeks the vertical in
      // world space and the stops prevent the cups crossing the headband.
      for(let k=0;k<2;k++){
        const side=k?1:-1,c=b.cups[k];
        const theta=-.81*b.roll+side*(b.hang*.20+.036*ay)+.135*ax;
        if(impact)c.v-=side*min(3.45,impact/S*.77);
        spring(c,clamp(theta,-.44,.44),h,69+11*k,5.45+k*.55,-.48,.48);
      }
      spring(b.twist,clamp(.34*b.hang-.15*ax-.18*b.roll,-.63,.61),h,58,6.3,-.65,.65);
    }
    if(b.kind==='pack')spring(b.cord,clamp(ax*.48-b.roll,-1,1),h,92,6.3,-1.2,1.2);
    if(!grip&&abs(b.vx)<.55&&abs(b.vy)<.55&&abs(b.y-floor)<.05&&
      (home===null||abs(b.x-home)<.1)&&abs(b.roll)<.001&&abs(b.omega)<.008&&b.hang<.001&&
      [...b.cups,b.twist,b.cord].every(q=>abs(q.p)<.001&&abs(q.v)<.01)){
      b.y=floor;if(home!==null)b.x=home;
      b.vx=b.vy=b.omega=b.roll=b.hang=0;b.rest=true;
      for(const q of [...b.cups,b.twist,b.cord])q.p=q.v=0;
      break;
    }
    moving=true;
  }
  return moving&&!b.rest;
}

export function swapSlots(order,from,to){
  const next=order.slice();
  if(from!==to && from>=0 && to>=0 && from<next.length && to<next.length){
    [next[from],next[to]]=[next[to],next[from]];
  }
  return next;
}
export function zoomAround(view,point,next,lo=.68,hi=3.2){
  const z=clamp(next,lo,hi),ratio=z/view.z;
  return {z,x:point.x-(point.x-view.x)*ratio,y:point.y-(point.y-view.y)*ratio};
}
