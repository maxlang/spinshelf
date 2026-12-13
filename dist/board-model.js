import {skincare,carryItems,homeItems,source} from './objects.js';
import {catalog} from './carry-model.js?v=22';
import {records,money,percent} from './collections.js?v=17';

export {money,percent,records};
export const surfaces=[
 ['Petal','#f0b5bf'],['Oat','#e9dfcf'],['Butter','#ffe391'],['Sky','#acccea'],
 ['Lilac','#cbbbf1'],['Leaf','#b8c5a4'],['Mist','#d9d9d9'],['Melon','#ff966b'],
 ['Milk','#f5ebe7'],['Pool','#91d8d5'],['Denim','#728db4'],['Cherry','#a6374a'],
 ['Coffee','#86604c'],['Slate','#535960'],['Peach','#ffc19e'],['Ice','#cce1e9']
];
// US price snapshots. Shade colors describe the illustrations and are approximate.
const makeup=[
 ['lip','MERIT','Signature Lip Satin',28,'Lips','www.meritbeauty.com/products/signature-lip',
   ['Cabo','Baby','L’Avenue','Tiger'],['c03e2d','b87065','822838','9f4128']],
 ['rare','Rare Beauty','Soft Pinch Liquid Blush',25,'Cheeks','www.rarebeauty.com/products/soft-pinch-liquid-blush',
   ['Hope','Joy','Happy','Believe'],['d2807a','ee6943','e56183','ac4c66']],
 ['tint','rhode','Peptide Lip Tint',20,'Lips','www.rhodeskin.com/products/peptide-lip-tint-',
   ['Ribbon','Toast','Espresso','Raspberry Jelly'],['e7adb2','ad7262','60443b','ab4453']],
 ['eye','e.l.f.','Bite-Size Eyeshadow',4,'Eyes','www.elfcosmetics.com/products/bite-size-eyeshadow?Color=',
   ['Cream & Sugar','Berry Bad','Acai You'],[['eed2b0','f5dbb3','bd8664','684032'],['ce8e8a','b7585f','a55e66','6d2b39'],['ceaacf','a886b0','6867a7','373455']]],
 ['balm','MERIT','Flush Balm',30,'Cheeks','www.meritbeauty.com/pages/flush-balm',
   ['Beverly Hills','Après','Fox'],['ce7460','8c3344','b35a35']],
 ['lash','Glossier','Lash Slick',20,'Eyes','www.glossier.com/products/lash-slick',
   ['Black'],['151213']],
 ['cloud','Glossier','Cloud Paint',24,'Cheeks','www.glossier.com/products/cloud-paint',
   ['Puff','Storm','Beam'],['f3a5b9','a34b4c','ef8968']],
 ['glow','Rare Beauty','Positive Light Silky Touch Highlighter',28,'Cheeks','www.rarebeauty.com/products/positive-light-silky-touch-highlighter',
   ['Exhilarate','Mesmerize'],['efd2a4','d19c83']]
];
export const products=makeup.flatMap(([id,brand,name,price,area,host,shades,colors])=>
  shades.map((finish,i)=>{
    const key=id+i,series=shades.map((s,n)=>id+n),hues=[colors[i]].flat().map(c=>'#'+c);
    const suffix=id==='tint'?finish.toLowerCase().replaceAll(' ','-'):id==='eye'?encodeURIComponent(finish).replaceAll('%20','+'):'';
    return {key,id,finish,series,hues,name,price,area,brand,link:'https://'+host+suffix,src:'assets/beauty-'+key+'.webp',type:'Makeup'};
  })
).concat(skincare,carryItems,homeItems,catalog.filter(x=>x.group!=='Boots'&&x.id!=='knife').map(x=>({...x,key:x.id,brand:x.group,type:'Everyday carry'})),
catalog.filter(p=>p.group==='Boots'&&p.src).map(x=>({...x,key:x.id,brand:'Red Wing',type:'Boots',unranked:true})),
records.map(x=>({...x,key:x.id,finish:x.variant,price:x.retail,type:'Boots',src:'assets/'+(['black','iron','moc','blund'].includes(x.id)?'play-':'board-')+x.id+'.webp'})));
export const product=new Map(products.map(p=>[p.key,p]));
export const types=['All','Makeup','Everyday carry','Boots','Skincare','Buy it for life'];
export const MAX=48;
export const TRAY=48;
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const angle=v=>((Math.round(v)%360+540)%360)-180;
export const swatch=key=>key.startsWith('~');
export const object=key=>product.get(swatch(key)?key.slice(1,-1):key);
export const shades=key=>object(key)?.hues?.[Number(key.slice(-1))];
export const itemsOf=b=>b.items.filter(([key])=>!swatch(key)).map(([key])=>object(key));
export const hasType=(b,t)=>t===types[0]||itemsOf(b).some(p=>p.type===t);
export const keywords=p=>[p.brand,p.name,p.type,p.finish,p.area,p.group,p.material,p.id].join(' ').toLowerCase();
export const matches=(text,query)=>query.trim().toLowerCase().split(/\s+/).every(word=>text.toLowerCase().includes(word));
export function totals(board){
  const items=itemsOf(board),priced=items.filter(p=>p.price!=null);
  const cost=Math.round(100*priced.reduce((a,b)=>a+b.price,0))/100;
  const missing=['Eyes','Lips','Cheeks'].filter(area=>!items.some(p=>p.area===area));
  const boots=items.filter(p=>p.kept!=null),basis=boots.reduce((a,b)=>a+b.retail,0);
  const sold=boots.reduce((a,b)=>a+b.sold,0);
  return {cost,n:items.length,unpriced:items.length-priced.length,missing,kept:basis?sold/basis:null,sold,
    complete:!!board.limit&&!missing.length&&cost<=board.limit&&items.length===priced.length};
}
export function caption(b){
  const {cost,n,unpriced,kept}=totals(b);
  return [n===1?'1 item':n+' items',kept!==null?percent(kept)+(itemsOf(b).every(p=>p.kept)?' kept':' kept on boots'):cost?money(cost,true)+(unpriced?' + extras':''):null].filter(Boolean).join(' · ');
}
export const titleOf=v=>Array.from(String(v||'').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,48).join('')||'Untitled board';
export function validBoard(b){
  const inRange=(v,a,z)=>Number.isInteger(v)&&v>=a&&v<=z;
  if(typeof b?.title!=='string'||!inRange(b.tone,0,surfaces.length-1)||!inRange(b.h,780,1450)||
    !Array.isArray(b.items)||b.items.length>MAX||![0,100].includes(b.limit))return null;
  const maybe=b.maybe===undefined?[]:b.maybe;
  if(!Array.isArray(maybe)||maybe.length>TRAY||maybe.some(k=>!product.has(k)||b.limit&&!product.get(k).hues))return null;
  for(const row of b.items){
    if(!Array.isArray(row)||![5,7].includes(row.length))return null;
    if(row.length===7&&(!inRange(row[5],-180,180)||!inRange(row[6],-90,90)))return null;
    const [k,x,y,s,r]=row;
    if(typeof k!=='string'||!object(k)||(row.length===7&&(swatch(k)||!(object(k).hues||object(k).vessel)))||(swatch(k)&&!shades(k))||!inRange(x,0,1000)||!inRange(y,0,b.h)||
      !inRange(s,42,1150)||!inRange(r,-180,180)||(b.limit&&object(k).type!=='Makeup'))return null;
  }
  if(b.budget!==undefined&&(!inRange(b.budget,1,100000000)||b.limit))return null;
  if(b.deal!==undefined&&(typeof b.deal!=='string'||!/^(skin|edc|home)\.\d{1,7}$/.test(b.deal)))return null;
  if(b.origin!==undefined&&(typeof b.origin!=='string'||!Object.hasOwn(source,b.origin)))return null;
  return {...(b.budget?{budget:b.budget}:{}),...(b.deal?{deal:b.deal}:{}),...(b.origin?{origin:b.origin}:{}),title:titleOf(b.title),tone:b.tone,h:b.h,items:b.items.map(r=>r.slice()),limit:b.limit,maybe:maybe.slice()};
}
export function pack(b){
  const v=validBoard(b);
  if(!v)throw Error('The board contains an invalid item.');
  // The public catalogue can grow. Keep keys stable but compact repeated keys.
  const keys=[...new Set([...v.items.map(r=>r[0]),...v.maybe])];
  const rows=v.items.map(([k,...nums])=>[keys.indexOf(k),...nums].map(n=>n.toString(36)).join('.')).join(',');
  const bytes=new TextEncoder().encode(JSON.stringify([2,v.title,v.tone,v.h,rows,v.limit,v.maybe.map(k=>keys.indexOf(k)),keys,v.origin||'',v.budget||0,v.deal||'']));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export function unpack(token){
  if(typeof token!=='string'||token.length>3500||!/^[a-zA-Z0-9_-]+$/.test(token))return null;
  try{
    const data=Uint8Array.from(atob(token.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
    const [v,title,tone,h,items,limit,maybe,keys,origin,budget,deal]=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));
    if(v===2){
      if(typeof items!=='string'||!Array.isArray(keys)||!Array.isArray(maybe)||keys.length>MAX+TRAY||maybe.some(i=>!Number.isInteger(i)))return null;
      const rows=items?items.split(',').map(s=>{
        if(!/^[0-9a-z.-]+$/.test(s))return null;
        const [i,...nums]=s.split('.').map(n=>/^-?[0-9a-z]+$/.test(n)?parseInt(n,36):NaN);
        return [keys[i],...nums];
      }):[];
      return validBoard({title,tone,h,items:rows,limit,maybe:maybe.map(i=>keys[i]),origin:origin||undefined,budget:budget||undefined,deal:deal||undefined});
    }
    return v===1?validBoard({title,tone,h,items,limit,maybe}):null;
  }catch{return null}
}
export function shuffled(a,random=Math.random){
  const b=a.slice();
  for(let i=b.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}
  return b;
}
export function rounds(random=Math.random){
  // Use each style once and avoid questions whose percentages look identical.
  const order=shuffled(records,random);
  const pairs=[];
  for(let i=0;i<5;i++){
    const a=order.shift(),j=order.findIndex(b=>Math.abs(Math.round(a.kept*100)-Math.round(b.kept*100))>=3);
    const b=order.splice(j<0?order.findIndex(p=>percent(a.kept)!==percent(p.kept)):j,1)[0];
    pairs.push([a,b]);
  }
  return pairs;
}
export function ranked(criterion='kept',min=1){
  return records.filter(x=>x.n>=min).sort((a,b)=>criterion==='gap'?a.gap-b.gap:b.kept-a.kept);
}
export function blank(limit=0){return {title:limit?'The $100 makeup bag':'Untitled board',items:[],h:1050,tone:limit?2:8,limit,maybe:[]}}
// Place new pieces in the largest available gap. Coordinates are in board units.
export function place(board,key){
  if(!object(key)||board.items.length>=MAX||board.limit&&object(key).type!=='Makeup')return null;
  let best=null,score=-Infinity;
  const flat=object(key).type==='Boots';
  let size=swatch(key)?410:flat?515:['eye','balm','glow','buds','wallet','card','camera','shades'].includes(object(key).id)?370:540;
  const n=board.items.length;
  size=Math.round(size*(n<4?.77:n<8?.61:n<13?.5:n<22?.4:.32));
  for(const x of [300,700,500,200,800])for(const f of [.295,.705,.5,.17,.83]){
    const y=Math.round(f*board.h),d=Math.min(...board.items.map(([,u,v,s])=>Math.hypot(x-u,y-v)-s*.28),600);
    const n=d-.45*Math.hypot(x-490,y-board.h*.49)-2*Math.max(0,size*.43-Math.min(x,1000-x,y,board.h-y));
    if(n>score){score=n;best=[key,x,y,size,flat?0:swatch(key)?-18:[-12,14,-7,5][board.items.length%4]]}
  }
  return best;
}

// A trade keeps the previous position and moves the old SKU to Maybe.
// A return adds a separate piece. Only the visible pieces count as purchases.
export function setAside(b,i){
  if(!b.items[i]||swatch(b.items[i][0])||b.maybe.length>=TRAY)return false;
  b.maybe.push(b.items.splice(i,1)[0][0]);return true;
}
export function trade(b,i,j){
  if(!b.items[i]||swatch(b.items[i][0])||!b.maybe[j])return false;
  [b.items[i][0],b.maybe[j]]=[b.maybe[j],b.items[i][0]];
  b.items[i].length=5;return true;
}
