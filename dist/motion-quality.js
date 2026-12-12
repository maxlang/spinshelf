// The budget is for movement only. Every tier ends with the same still.
export const tiers=['Smooth','Balanced','High'];
export const modes=['auto','high','smooth'];
export function motionScale(pixels,dpr,tier,gpu,still=false){
  const cap=gpu?(still?2450000:[340000,820000,1650000][tier]):[105000,195000,355000][tier];
  const ratio=gpu?(still?3.1:[1.25,1.85,2.6][tier]):[1,1.4,2][tier];
  return Math.min(Math.sqrt(cap/Math.max(1,pixels)),ratio,Math.max(1.4,dpr)*(still?1.25:1));
}

// Observe actual presentation opportunities during sustained motion. A
// slow gesture can have long gaps between inputs even on a fast phone.
// Don't count them as dropped frames when spare RAF callbacks intervened.
export function motionQuality(initial='auto'){
  let mode,tier,last,samples,fast,wait,fps;
  function pause(){last=null;samples=[];fast=0;}
  function set(name){
    mode=modes.includes(name)?name:'auto';
    tier=mode==='smooth'?0:2;
    pause();wait=0;fps=0;
  }
  set(initial);
  function observe(now){
    const gap=last===null?0:now-last;
    last=now;
    if(gap<=0||gap>350){samples=[];fast=0;return;}
    if(now<wait)return;
    samples.push(gap);
    if(samples.length<7||samples.length<32&&samples.reduce((a,b)=>a+b,0)<460)return;
    // Trim one stall from each end, not every missed frame.
    const dt=(samples.reduce((a,b)=>a+b,0)-Math.max(...samples)-Math.min(...samples))/(samples.length-2);
    fps=Math.round(1000/dt);
    samples=[];
    if(mode!=='auto')return;
    fast=dt<22?fast+1:0;
    const next=dt>35?Math.max(0,tier-1):fast>=4?Math.min(2,tier+1):tier;
    if(next!==tier){tier=next;fast=0;wait=now+650;}
  }
  return {set,observe,pause,get mode(){return mode;},get tier(){return tier;},get fps(){return fps;}};
}
