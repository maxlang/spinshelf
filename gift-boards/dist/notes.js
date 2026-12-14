// Sample the visible silhouette of each cutout, including images with opaque white margins.
// The page uses same-origin WebP files or embedded photos. Keep the samples in memory.
const shapes=new Map()
function edgeSamples(im,id){
 if(shapes.has(id))return shapes.get(id)
 if(!im?.naturalWidth)return []
 const s=60,c=document.createElement('canvas')
 c.width=c.height=s
 const ctx=c.getContext('2d',{willReadFrequently:true}),pts=[]
 try{
  ctx.drawImage(im,0,0,s,s)
  const data=ctx.getImageData(0,0,s,s).data
  const ok=(x,y)=>{
   const i=(x+y*s)*4
   return data[i+3]>165&&Math.min(data[i],data[i+1],data[i+2])<238
  }
  for(let x=1;x<s-1;x+=2){
   for(let sign of [-1,1]){
    let y=sign<0?0:s-1
    while(y>=0&&y<s){
     if(ok(x,y)&&(ok(x,y-sign)||ok(x+1,y))){
      pts.push([(x+.5)/s-.5,(y+.5)/s-.5]);break
     }
     y-=sign
    }
   }
  }
  if(pts.length)shapes.set(id,pts)
 }catch{}
 return pts
}
function notesFor(x){
 const d=definition(x.key),slots=layout(x)
 const choices=slots.map((slot,i)=>{
  const p=byId(x.ids[i]),copy=d.notes.find(([k])=>k===p.id)?.[1]
  const short=REFERENCES[p.id]?.short||(p.shade&&p.shade.length<26?p.shade:'')||(p.badge?.length<=27?p.badge:p.pieces?p.pieces.toLocaleString('en-US')+' pieces':p.brand.length<21?p.brand+' · '+money(cents(p.id)):money(cents(p.id)))
  return {i,xy:x.xy[i]||slot,note:copy||short,rank:(copy?120:REFERENCES[p.id]?25:p.badge?9:0)+(x.on[i]?2:0)}
 })
 // Pair the two most relevant ideas with the nearest margin, even after a drag.
 const near=(k,q)=>k?q.xy[1]>42:q.xy[1]<58
 const select=(k,omit)=>{
  const pool=choices.filter(q=>q!==omit)
  const close=pool.filter(q=>near(k,q))
  const order=(a,z)=>z.rank-a.rank+(z.xy[1]-a.xy[1])*(k?1:-1)*.32
  return (close.length?close:pool).sort(order)[0]
 }
 const top=select(0),bottom=select(1,top)
 return [top,bottom].filter(Boolean).map(({i,note,xy},k)=>{
  const flip=xy[0]<50?1:-1,nx=Math.max(23,Math.min(77,xy[0]+flip*25))
  return '<button class="note '+(k?'lower':'upper')+'" style="--nx:'+nx+'%;--tilt:'+(flip*(k?-4:4))+'deg" data-act="item" data-i="'+i+'">'+esc(note)+'</button>'
 }).join('')+'<svg class="leaders" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"></svg>'
}
function alignNotes(box){
 if(!box?.isConnected)return
 const r=box.getBoundingClientRect(),w=r.width,h=r.height,svg=box.querySelector('.leaders')
 if(!w||!svg)return
 const u=Math.max(.8,Math.min(1.52,w/455))
 let paths=''
 for(const note of box.querySelectorAll('.note')){
  const i=note.dataset.i,el=box.querySelector('[data-slot="'+i+'"]')
  if(!el)continue
  const img=el.querySelector('img'),bounds=el.getBoundingClientRect(),ratio=img.naturalWidth/img.naturalHeight||1
  const mw=Math.min(bounds.width,bounds.height*ratio),mh=Math.min(bounds.height,bounds.width/ratio)
  const cx=bounds.left-r.left+bounds.width/2,cy=bounds.top-r.top+bounds.height/2
  const ang=parseFloat(el.style.getPropertyValue('--rot'))*Math.PI/180,s=Math.sin(ang),c=Math.cos(ang)
  const lower=note.classList.contains('lower'),dy=lower?-1:1,dir=cx<w/2?1:-1
  const shape=edgeSamples(img,el.dataset.product)
  let x=cx,y=cy-dy*mh/2,best=Infinity
  const targetX=cx+dir*mw*.11
  for(const [px,py] of shape){
   const tx=cx+px*mw*c-py*mh*s,ty=cy+py*mh*c+px*mw*s
   const score=dy*ty+Math.abs(tx-targetX)*.7
   if(score<best){x=tx;y=ty;best=score}
  }
  // Keep clear of the inclusion check on the lower edge.
  const pin=el.querySelector('.pick').getBoundingClientRect()
  const px=pin.left+pin.width/2-r.left,py=pin.top+pin.height/2-r.top
  if(Math.hypot(x-px,y-py)<18*u){x-=Math.sign(px-cx||1)*Math.min(mw*.21,17*u)}
  y-=dy*4*u
  const nr=note.getBoundingClientRect()
  const center=nr.left+nr.width/2-r.left
  let ax=center-dir*(nr.width/2+5*u),ay=nr.top+nr.height/2-r.top
  if((ax-x)*dir<18*u){ax=center-dir*nr.width*.23;ay+=dy*(nr.height*.44+2*u)}
  const dx=x-ax,d=y-ay
  const x1=ax+dx*.56,y1=ay+(dy*d>12?-dy*3:0)*u
  const x2=x-.14*dx,y2=ay+d*.35
  const theta=Math.atan2(y-y2,x-x2)
  const a=theta-.51,z=theta+.54,t=8.7*u
  const tail=(angle)=>[x-Math.cos(angle)*t,y-Math.sin(angle)*t].join(' ')
  paths+='<path stroke-width="'+(u*1.9)+'" d="M'+ax+' '+ay+' Q'+x1+' '+y1+' '+((x1+x2)/2)+' '+((y1+y2)/2)+' T'+x+' '+y+' M'+tail(a)+' L'+x+' '+y+' '+tail(z)+'"/>'
 }
 svg.innerHTML=paths
}
const boardResize=new ResizeObserver(items=>items.forEach(item=>alignNotes(item.target)))
function bindNotes(box){
 if(!box)return
 boardResize.observe(box)
 for(const pic of box.querySelectorAll('.item img'))if(!pic.complete||!pic.naturalWidth)pic.addEventListener('load',()=>alignNotes(box),{once:true})
 alignNotes(box)
 document.fonts.ready.then(()=>alignNotes(box))
}
document.addEventListener('pointerover',event=>{
 const note=event.target.closest('.note')
 if(note&&!event.relatedTarget?.closest?.('.note'))note.closest('.stage').querySelector('[data-slot="'+note.dataset.i+'"]')?.classList.add('pointed')
})
document.addEventListener('pointerout',event=>{
 const note=event.target.closest('.note')
 if(note)note.closest('.stage').querySelector('.pointed')?.classList.remove('pointed')
})
