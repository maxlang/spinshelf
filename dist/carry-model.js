import {products} from './boot-catalog.js';
import {series} from './series.js';

// All display measurements are in canvas units. The layout is illustrative.
export const W=1200,H=900;
export const finishes=[
  ['Stone','#deded7','#b5b9b6'],
  ['Sand','#f1dfc4','#cbb18e'],
  ['Mist','#d8e8ef','#a8bcc8'],
  ['Sage','#afb8a5','#788577'],
  ['Graphite','#51555a','#2b3033']
];
const gear=[
  ['ruck','Trail rucksack','Bags','Olive canvas','Leather straps, brass buckles and a roomy front pocket.',382],
  ['wallet','Bifold wallet','Pocket','Cognac leather','A rounded fold with contrasting saddle stitching.',183],
  ['flannel','Plaid flannel','Clothing','Rust plaid','A brushed check shirt with a button-down collar and chest pocket.',332],
  ['knife','Pocket knife','Pocket','Oxblood red','A closed pocket knife with rounded ends and a deep red finish.',180],
  ['denim','Selvedge jeans','Clothing','Raw indigo','Dark denim with copper stitching and a single turned cuff.',319],
  ['daypack','Daypack','Bags','Midnight blue','A rounded profile with bright orange cord pulls and mesh side pockets.',376],
  ['camera','Film camera','Pocket','Brass and black','A compact rangefinder with a textured grip and brass top plate.',221],
  ['henley','Waffle henley','Clothing','Natural cotton','A ribbed neckline, waffle texture and a short button placket.',318],
  ['watch','Field watch','Pocket','Tan leather','A dark dial with warm ivory markers on a stitched strap.',87],
  ['card','Card wallet','Pocket','Black leather','A low-profile case with curved pockets and tonal stitching.',178],
  ['shades','Sunglasses','Pocket','Tortoiseshell','A warm acetate frame with dark green lenses.',231],
  ['chambray','Work shirt','Clothing','Blue chambray','Contrast stitching and a pair of buttoned chest pockets.',310],
  ['pack','Ridgeline daypack','Bags','Safety orange','A high-visibility shell with mesh side pockets and a front zipper.',361],
  ['audio','Orbit headphones','Pocket','Cobalt blue','Soft pads and earcups that turn in for travel.',234],
  ['buds','Citrus earbuds','Pocket','Lemon yellow','Two earbuds tucked into a hinged charging case.',150]
].map(([id,name,group,finish,description,width])=>({id,name,group,finish,description,width,src:'assets/edc-'+id+'.webp'}));
const boots=products.map(({id,name,brand,variant,material},tile)=>({id,name,group:'Boots',tile,finish:brand+' · '+variant,description:material,width:326}));
for(const {id,sku,finish,upper} of series)boots.push({id,name:'Blacksmith',group:'Boots',finish:sku+' · '+finish,description:upper,width:326,src:'assets/edc-'+id+'.webp'});
export const catalog=[...gear,...boots];
export const lookup=new Map(catalog.map(item=>[item.id,item]));
export const presets=[
  ['Weekend',0,[['ruck',260,314,386,-7],['flannel',921,260,329,7],['denim',952,662,319,-5],['iron',248,700,324,3],
    ['shades',605,138,238,-6],['camera',602,325,213,4],['wallet',576,533,181,-8],['knife',534,724,181,-14],['watch',723,657,91,8]]],
  ['In town',2,[['daypack',274,323,402,5],['chambray',926,270,314,-6],['denim',951,663,321,6],['black',272,717,329,-3],
    ['watch',607,208,99,9],['camera',636,477,241,-6],['card',616,713,200,6]]],
  ['Pocket essentials',1,[['shades',381,212,416,-6],['camera',853,245,357,9],['watch',570,569,167,6],
    ['knife',301,645,327,-16],['wallet',896,620,317,-7],['card',300,430,229,5]]],
  ['Start empty',0,[]]
];
export function layout(n=0){
  const [name,finish,list]=presets[n];
  return {name,finish,items:list.map(([id,x,y,w,r])=>({id,x,y,w,r}))};
}
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export function bounds(item,aspect){
  const rad=item.r*Math.PI/180;
  const cos=Math.abs(Math.cos(rad)),sin=Math.abs(Math.sin(rad));
  return {w:item.w*(cos+sin/aspect),h:item.w*(sin+cos/aspect)};
}
export function contain(item,aspect){
  item.r=((item.r%360)+540)%360-180;
  item.w=clamp(item.w,Math.min(95,lookup.get(item.id).width*.6),W*.82);
  const b=bounds(item,aspect);
  item.w*=Math.min(1,(W-24)/b.w,(H-24)/b.h);
  const {w,h}=bounds(item,aspect);
  item.x=clamp(item.x,w/2+6,W-w/2-6);item.y=clamp(item.y,h/2+6,H-h/2-6);
  return item;
}
export function recover(raw){
  try{
    const state=JSON.parse(raw),seen=new Set();
    if(!Number.isInteger(state.finish)||!finishes[state.finish]||!Array.isArray(state.items))return layout();
    const items=[];
    for(const item of state.items){
      const {id,x,y,w,r}=item;
      if(!lookup.has(id)||seen.has(id)||![x,y,w,r].every(Number.isFinite))continue;
      items.push({id,x,y,w,r});seen.add(id);
    }
    return {name:presets.some(p=>p[0]===state.name)?state.name:'Custom',finish:state.finish,items};
  }catch{return layout();}
}
// Choose a quiet spot by minimizing overlap with the visible pieces.
export function place(id,items,aspect,point){
  const item={id,x:W/2,y:H/2,w:lookup.get(id).width,r:0};
  if(point)return contain({...item,...point},aspect(id));
  const others=items.map(it=>({...it,...bounds(it,aspect(it.id))}));
  const {w,h}=bounds(item,aspect(id));
  let score=Infinity,best;
  for(let x=w/2+35;x<W-w/2;x+=32)for(let y=h/2+35;y<H-h/2;y+=32){
    let cost=Math.hypot(x-W/2,y-H/2);
    for(const o of others){
      const dx=(w+o.w)/2-Math.abs(x-o.x)+22,dy=(h+o.h)/2-Math.abs(y-o.y)+22;
      if(dx>0&&dy>0)cost+=dx*dy;
    }
    if(cost<score){score=cost;best={x,y};}
  }
  return contain({...item,...best},aspect(id));
}

export function resizeTurn(origin,start,now,aspect){
  const size=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  const turn=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const k=size(...now)/Math.max(size(...start),1);
  const a=turn(...now)-turn(...start);
  const mid=([a,b])=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const p=mid(start),q=mid(now),dx=origin.x-p.x,dy=origin.y-p.y;
  return contain({...origin,w:origin.w*k,r:origin.r+a*180/Math.PI,
    x:q.x+k*(dx*Math.cos(a)-dy*Math.sin(a)),y:q.y+k*(dx*Math.sin(a)+dy*Math.cos(a))},aspect);
}

// Import only recognized IDs. Pack them in aspect-aware rows, keeping
// the previous board available through the regular undo stack.
export function layoutFromBag(raw,aspect){
  const ids=[...new Set(raw.split(',').filter(id=>lookup.has(id)))].slice(0,12);
  if(!ids.length)return null;
  const n=ids.length,cols=Math.ceil(Math.sqrt(n*1.15)),rows=Math.ceil(n/cols);
  const cellW=(W-84)/cols,cellH=(H-84)/rows;
  const items=ids.map((id,i)=>{
    const row=Math.floor(i/cols),rowN=Math.min(cols,n-row*cols);
    const x=W/2+((i%cols)-(rowN-1)/2)*cellW,y=42+cellH*(row+.5);
    const ratio=aspect(id),r=[-5,4,2,-3,6,-2][i%6];
    const box=bounds({r,w:1},ratio);
    const w=.9*Math.min(cellW/box.w,cellH/box.h,lookup.get(id).width*(n<3?2.3:1.48));
    return contain({id,x,y,r,w},ratio);
  });
  return {name:'Custom',finish:0,items};
}
