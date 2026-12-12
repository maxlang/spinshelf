// Turn a gallery into a small set of camera positions. Names are evidence,
// never camera calibration. The import screen exposes every assignment.
export const ROLES=['front','left','back','right'];
export const LABELS={front:'Front',left:'Left',back:'Back',right:'Right',skip:'Skip'};
export const TYPES={pack:'Backpack',audio:'Headphones',hull:'General'};
export const isMulti=kind=>Object.hasOwn(TYPES,kind);
export const roleAt=angle=>ROLES[((Math.round(angle/(Math.PI/2))%4)+4)%4];
export function hintFor(label='') {
  const words=String(label).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[^A-Za-z0-9]+/g,' ').toLowerCase();
  if(/\b(detail|macro|zipper|close up|lifestyle|dimensions|measurement|bottom|top view|on model|inside|interior|diagram|flat lay|packaging|accessories|swatch|in use|angle[ds]?|three quarter|3 4|45 degree)\b/.test(words))return 'skip';
  if(/\b(left|lhs)\b/.test(words))return 'left';
  if(/\b(right|rhs)\b/.test(words))return 'right';
  if(/\b(back(?! pack)|rear|reverse)\b/.test(words))return 'back';
  if(/\b(front|frontal|face on)\b/.test(words))return 'front';
  if(/\b(side|profile|lateral)\b/.test(words))return 'side';
  return '';
}
export function filename(raw){
  try{return decodeURIComponent(new URL(raw).pathname.split('/').pop()).replace(/\.[a-zA-Z0-9]+$/,'');}
  catch{return String(raw).replace(/\.[a-zA-Z0-9]+$/,'');}
}
export function hintOf(entry){
  const hint=hintFor(entry.hint),file=hintFor(filename(entry.url||entry.file?.name||''));
  return !hint || hint==='side' && (file==='left'||file==='right')?file:hint;
}
export function rankViews(records){
  const chosen=[],other=[],used=new Set();
  for(const r of records) {
    const hint=hintOf(r);
    if(hint==='skip'||r.poster&&records.some(x=>!x.poster))continue;
    if(ROLES.includes(hint) && !used.has(hint)){chosen.push(r);used.add(hint);}
    else other.push(r);
  }
  return [...chosen,...other].slice(0,6);
}
export function inferType(name,front) {
  if(/head[ -]?(phone|set)|over[ -]ear|on[ -]ear|headband/i.test(name))return 'audio';
  if(/backpack|rucksack|day[ -]?pack|bookbag|knapsack|back pack/i.test(name))return 'pack';
  if(front?.holes>.19 && front?.ratio>.48 && front?.ratio<1.45)return 'audio';
  return 'hull';
}
const width=(p,t)=>{const ab=p.profile[Math.min(p.H-1,Math.floor(t*p.H))];return ab[1]-ab[0];};
function difference(a,b){
  let sum=0;
  for(let i=1;i<20;i++)sum+=Math.abs(width(a,i/20)-width(b,i/20));
  return Math.abs(Math.log(a.ratio/b.ratio))+.85*sum/19;
}
// An upright pack in profile often has an enclosed gap between the shoulder
// straps and the bag. Only use a substantial one-sided gap as a direction hint.
function strapGap({crop,W,H,profile,alpha}){
  if(!crop)return '';
  let score=0;
  for(let y=Math.floor(H*.16);y<H*.8;y+=2){
    const [a,b]=profile[y];
    for(let x=Math.ceil(a*W);x<Math.floor(b*W);x+=2){
      const off=(y*W+x)*4;
      if(crop[off+3]<96 || (!alpha && Math.min(crop[off],crop[off+1],crop[off+2])>244))
        score+=x<W*.36?1:x>W*.64?-1:0;
    }
  }
  return Math.abs(score)*4/(W*H)<.009?'':score>0?'left':'right';
}
export function assignViews(entries) {
  if(!entries.length)return [];
  const roles=entries.map(()=>''),hints=entries.map(hintOf);
  const pack=entries.some(e=>inferType([e.name,e.hint,e.file?.name,filename(e.url)].join(' '))==='pack');
  if(pack){
    const explicit=new Set(hints);
    entries.forEach(({photo},i)=>{
      if(hints[i] && hints[i]!=='side')return;
      const hint=strapGap(photo);
      if(hint && !explicit.has(hint))hints[i]=hint;
    });
  }
  const used=new Set();
  const mark=(i,r)=>{roles[i]=r;used.add(r);};
  for(let i=0;i<entries.length;i++) {
    const hint=hints[i];
    if(hint==='skip')roles[i]='skip';
    else if(ROLES.includes(hint)) {
      if(used.has(hint))roles[i]='skip';else mark(i,hint);
    }
  }
  if(!used.has('front')) {
    // In a group of narrow and wide silhouettes choose a wide shot first.
    const options=entries.map((e,i)=>({i,r:e.photo.ratio})).filter(o=>!roles[o.i] && hints[o.i]!=='side');
    const max=Math.max(...options.map(o=>o.r));
    const i=options.find(o=>o.r>.83*max)?.i??entries.findIndex((_,j)=>!roles[j]);
    const primary=i>=0?i:Math.max(0,roles.findIndex(r=>r!=='skip'));
    used.delete(roles[primary]);
    mark(primary,'front');
  }
  const front=entries[roles.indexOf('front')].photo;
  const free=()=>entries.map((e,i)=>({i,d:difference(front,e.photo),hint:hints[i]})).filter(o=>!roles[o.i] && !entries[o.i].photo.busy);
  if(!used.has('back')) {
    const best=free().filter(o=>o.hint!=='side').sort((a,b)=>a.d-b.d)[0];
    if(best && best.d<.24)mark(best.i,'back');
  }
  for(const side of ['left','right']) {
    if(used.has(side))continue;
    const partner=roles.indexOf(side==='left'?'right':'left');
    const valid=free().filter(o=>o.hint==='side' || (o.d>=.09 && entries[o.i].photo.ratio<front.ratio*1.2));
    const best=valid.find(o=>o.hint==='side')||valid.find(o=>partner<0||difference(entries[o.i].photo,entries[partner].photo)<.35);
    if(best)mark(best.i,side);
  }
  return roles.map(r=>r||'skip');
}
export function orderedViews(entries,roles) {
  return ROLES.map(r=>entries[roles.indexOf(r)]||null);
}
export function measuredDepth(views,kind){
  const face=views[0].photo;
  const sides=[views[1],views[3]].filter(Boolean);
  const ratio=sides.length?sides.reduce((a,b)=>a+b.photo.ratio,0)/sides.length/face.ratio:
    ({pack:.65,audio:.45,hull:.45}[kind]||.45);
  return Math.max(.1,Math.min(1.6,ratio));
}
export function viewNote(views) {
  const n=views.filter(Boolean).length;
  const parts=[];
  if(!views[2])parts.push('front repeated on back');
  if(!views[1]&&!views[3])parts.push('depth estimated');
  else if(!views[1]||!views[3])parts.push('one side mirrored');
  if(!parts.length)return 'Built from 4 photos';
  return n+(n===1?' photo':' photos')+' · '+parts.join(' · ');
}
export const examples=[
  {title:'Ridgeline Daypack',id:'pack',kind:'pack'},
  {title:'Orbit Headphones',id:'audio',kind:'audio'}
];
export function exampleCatalog(base) {
  const products=examples.map(({title,id})=>({title,media:ROLES.map(role=>({
    type:'image',name:LABELS[role]+' view',url:new URL('assets/'+id+'-'+role+'.webp',base).href
  }))}));
  for(const [title,id] of [['Soma Blood Orange','soma'],['Dusk Coffee','dusk'],['Oaties Cereal','oaties']])
    products.push({title,media:[{type:'image',url:new URL('assets/'+id+'.webp',base).href}]});
  return {products};
}
