// A single owner for each gesture. Once picked up, a boot cannot become
// a pan, even if the pointer crosses a scroller or leaves the product.
export const HOLD_MS=225;
export function gesture(touch,x,y,now){
  return {touch,x,y,start:now,mode:'pending'};
}
export function decide(g,x,y,t,context='shelf'){
  if(g.mode!=='pending')return g.mode;
  if(t-g.start>=HOLD_MS)return g.mode='carry';
  const dx=x-g.x,dy=y-g.y;
  if(Math.hypot(dx,dy)<(g.touch?9:5))return 'pending';
  if(context==='product')return g.mode='carry';
  if(context==='viewer')return g.mode='turn';
  if(context==='walk')return g.mode='pan';
  if(g.touch&&context==='lane'&&Math.abs(dx)>Math.abs(dy))return g.mode='lane';
  if(g.touch&&context!=='fixed'&&Math.abs(dy)>Math.abs(dx))return g.mode='scroll';
  return g.mode='carry';
}
// Zoom never changes the meaning of one finger. A photo hold is only a
// temporary peek: moving beyond touch slop can still start a turn or an
// explicitly requested pan. Shelf pickup keeps its separate ownership.
export function viewerGesture(g,x,y,t,{photo=false,pan=false}={}){
  const moved=Math.hypot(x-g.x,y-g.y)>=(g.touch?9:5);
  if(photo&&(g.mode==='pending'||g.mode==='carry')){
    if(moved)return g.mode=pan?'pan':'turn';
    return g.mode;
  }
  if(g.mode==='pending'&&moved&&pan)return g.mode='pan';
  return decide(g,x,y,t,'viewer');
}
export function viewAngle(yaw,pitch,dx,dy,size,full=false){
  const min=full?-Math.PI/2:-.5,max=full?Math.PI/2:.65;
  return {yaw:yaw+dx*4.35/size,pitch:Math.min(max,Math.max(min,pitch+dy*(full?3.6:2.2)/size))};
}
// For normal shelves, adjacent small groups share a row. A continued
// group keeps its own header, so the order stays legible at any width.
export function packRows(groups,columns){
  const rows=[];
  for(const group of groups){
    let offset=0;
    while(offset<group.items.length){
      let row=rows.at(-1);
      const count=group.items.length-offset;
      if(!row||row.used===columns){
        rows.push(row={used:0,parts:[]});
      }
      const n=Math.min(columns-row.used,count);
      row.parts.push({group,offset,items:group.items.slice(offset,offset+n)});
      row.used+=n;offset+=n;
    }
  }
  return rows;
}
// Retain the position of every boot that did not move. Reuse holes
// before extending the horizontal rail, even when undoing a move.
export function updateLanes(previous,groups){
  const lanes=new Map();
  for(const {id,items} of groups){
    const pending=new Map(items.map(r=>[r.id,r]));
    const slots=(previous?.get(id)||[]).map(old=>{
      if(!old||!pending.has(old.id))return null;
      pending.delete(old.id);return old;
    });
    for(const r of pending.values()){
      const free=slots.indexOf(null);
      if(free<0)slots.push(r);else slots[free]=r;
    }
    while(slots.length&&!slots.at(-1))slots.pop();
    lanes.set(id,slots);
  }
  return lanes;
}
