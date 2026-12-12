import {products} from './boot-catalog.js';
export const median=values=>{
  const a=values.slice().sort((a,b)=>a-b),n=a.length;
  if(!n)return null;
  return (a[(n-1)>>1]+a[n>>1])/2;
};
export const records=products.map((p,tile)=>{
  const prices=p.sales.map(s=>s[0]),sold=median(prices);
  const closure=p.style==='Everyday'&&p.id!=='wall'?'Chelsea':'Lace-up';
  const soleType=['Deep lug','Mini-lug'].includes(p.sole)?'Lugged':p.sole==='Wedge'?'Wedge':'Low profile';
  return {...p,n:p.sales.length,tile,sold,closure,soleType,kept:sold/p.retail,gap:p.retail-sold,min:Math.min(...prices),max:Math.max(...prices)};
});
export const money=(n,short=false)=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:short||Number.isInteger(n)?0:2,maximumFractionDigits:short?0:2});
export const percent=n=>Math.round(n*100)+'%';
export const metrics={
  kept:{label:'Resale %',name:'Value kept',show:r=>percent(r.kept),dir:-1},
  sold:{label:'Resale price',name:'Median sale',show:r=>money(r.sold),dir:-1},
  retail:{label:'New price',name:'New price',show:r=>money(r.retail),dir:1},
  gap:{label:'Price gap',name:'New less resale',show:r=>money(r.gap),dir:1}
};
export const groups={
  style:'Style',color:'Color',material:'Upper',toe:'Toe shape',soleType:'Sole',closure:'Fastening',tier:'New price',resale:'Resale %',brand:'Brand',list:'My lists',all:'All together'
};
export const initial=()=>({lists:[{id:'maybe',title:'Maybe'},{id:'wish',title:'Wishlist'}],saved:{}});
export function readLists(value){
  try{
    const o=JSON.parse(value),out=initial();
    if(!Array.isArray(o?.lists)||!o.saved)return out;
    for(const {id,title} of o.lists){
      if(!/^user-\d+$/.test(id)||typeof title!=='string'||!title.trim()||out.lists.some(l=>l.id===id))continue;
      out.lists.push({id,title:title.trim().slice(0,24)});
    }
    for(const r of records)if(out.lists.some(l=>l.id===o.saved[r.id]))out.saved[r.id]=o.saved[r.id];
    return out;
  }catch{return initial();}
}
export const defaults=()=>({group:'style',metric:'kept',direction:-1,budget:750,minimum:1,color:'',style:'',list:''});
export const isFiltered=s=>s.budget<750||s.minimum>1||s.color||s.style||s.list;
export function sorted(state,collection,source=records){
  const {metric,direction,style,color,budget,minimum,list}=state;
  return source.filter(r=>r.retail<=budget&&r.sales.length>=minimum&&(!style||r.style===style)&&
    (!color||r.color===color)&&(!list||collection.saved[r.id]===list))
    .sort((a,b)=>(a[metric]-b[metric])*direction||b.sales.length-a.sales.length||a.tile-b.tile);
}
export function grouped(items,group,{lists,saved}){
  const defs={
    style:['Heritage','Work & trail','Everyday'],color:['Brown','Tan','Black'],
    tier:['Under $200','$200 – $350','Over $350'],resale:['45% and up','40% to 44%','Under 40%'],
    toe:['Cap toe','Moc toe','Plain toe','Chisel toe'],closure:['Lace-up','Chelsea'],
    soleType:['Lugged','Wedge','Low profile'],list:[...lists.map(x=>x.id),'none'],all:['All boots']
  };
  const order=defs[group]||[...new Set(items.map(r=>r[group]))].sort();
  const category=r=>group==='tier'?order[r.retail<200?0:r.retail<=350?1:2]:
    group==='resale'?order[Math.round(r.kept*100)>=45?0:Math.round(r.kept*100)>=40?1:2]:
    group==='list'?saved[r.id]||'none':group==='all'?order[0]:r[group];
  return order.map(id=>({id,title:group==='list'?lists.find(l=>l.id===id)?.title||'Unsorted':id,
    items:items.filter(r=>category(r)===id)})).filter(g=>g.items.length||group==='list');
}
export function moveTo(data,id,to,source=records){
  if(!source.some(b=>b.id===id)||to&&!data.lists.some(l=>l.id===to))return data;
  const saved={...data.saved};
  if(!to)delete saved[id];else saved[id]=to;
  return {...data,saved};
}
export function removeList(data,id){
  if(!id.startsWith('user-'))return data;
  return {lists:data.lists.filter(l=>l.id!==id),saved:Object.fromEntries(Object.entries(data.saved).filter(([k,v])=>v!==id))};
}
