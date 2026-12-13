import assert from 'node:assert/strict';
import test from 'node:test';
import {analyze} from './dist/photo.js';
import {makeMesh,thickness} from './dist/mesh.js';
import {raster} from './dist/cpu.js';
import {readCatalog,fetchPhoto,safeURL} from './dist/catalog.js';

const cdn='https://example.org/';
function photo(w=120,h=176,transparent=false) {
  const rgba=new Uint8ClampedArray(w*h*4).fill(transparent?0:255);
  for(let y=10;y<h-10;y++)for(let x=20;x<w-20;x++)
    rgba.set(x>50&&x<65&&y>80&&y<110?[255,255,255,transparent?0:255]:[164,61,41,255],(y*w+x)*4);
  return analyze(rgba,w,h);
}
test('edge-connected white removal keeps white print',()=>{
  const p=photo();
  assert.deepEqual([p.W,p.H,p.guess],[80,156,'box']);
  assert.equal(p.crop[(75*80+32)*4+3],255);
});
test('alpha holes survive preprocessing and extrusion',()=>{
  const p=photo(120,176,true),mesh=makeMesh(p,'cutout');
  assert.equal(p.crop[(75*80+32)*4+3],0);
  assert.ok(mesh.i.length>60);
  const frame=new Uint8ClampedArray(200*200*4);
  raster({photo:p,mesh,kind:'cutout'},200,200,0,0,156,frame);
  assert.equal(frame[(100*200+93)*4+3],0);
  assert.equal(frame[(100*200+75)*4+3],255);
});
test('all profiles yield bounded indexed meshes and visible frames at 0, 90 and 180 degrees',()=>{
  const p=photo();
  for(const kind of Object.keys(thickness)) {
    const mesh=makeMesh(p,kind);
    assert.ok(mesh.v.every(Number.isFinite));
    assert.ok(mesh.i.every(n=>n*9<mesh.v.length));
    for(const yaw of [0,Math.PI*.5,Math.PI]) {
      const out=new Uint8ClampedArray(180*220*4);
      raster({photo:p,mesh,kind},180,220,yaw,.11,165,out);
      assert.ok(out.filter((v,i)=>i%4===3&&v>120).length>250,kind+' angle '+yaw);
    }
  }
});
test('UCP product and variant stills retain assignment and rendition selection',()=>{
  const rec=readCatalog({result:{structuredContent:{products:[{
    title:'Product',url:cdn+'product?ref=abc',
    media:[{type:'future_format',url:cdn+'skip'},{type:'image',url:cdn+'full',height:3000,
      sources:[{url:cdn+'tiny',height:64},{url:cdn+'shelf',height:800}]}],
    variants:[{title:'Blue',media:[{type:'image',url:cdn+'blue'}]}]
  },{title:'Model',media:[{type:'model_3d',url:cdn+'model.glb',preview:{url:cdn+'poster'}}]}]}}});
  assert.deepEqual(rec.map(x=>x.url),[cdn+'shelf',cdn+'blue',cdn+'poster']);
  assert.deepEqual(rec.map(x=>x.group),[0,0,1]);
  assert.equal(rec[1].name,'Product · Blue');
  assert.equal(rec[0].listing,cdn+'product?ref=abc');
  assert.equal(rec[2].model,cdn+'model.glb');
});
test('UCP cart, single product and text-wrapped responses',()=>{
  for(const payload of [
    {cart:{line_items:[{item:{image_url:cdn+'image'}}]}},
    {product:{media:[{type:'image',url:cdn+'image'}]}},
    {result:{content:[{type:'text',text:JSON.stringify({variants:[{title:'Blue',image_url:cdn+'image'}]})}]}}
  ]) assert.equal(readCatalog(payload)[0].url,cdn+'image');
});
test('reject non-image and unsafe addresses',()=>{
  for (const url of ['http://example.org/a','javascript:void(0)','data:,x','https://x:x@host.org/'])assert.equal(safeURL(url),'');
  assert.throws(()=>readCatalog({title:'model',media:[{type:'model_3d',url:cdn+'x'}]}),/No HTTPS image/);
});
test('direct CDN reads use no-store, omit cookies and referrer, and enforce byte limits',async t=>{
  globalThis.location={origin:'https://shelf.example'};
  const capture=t.mock.method(globalThis,'fetch',async()=>new Response('bytes',{headers:{'content-type':'image/webp'}}));
  const data=await fetchPhoto(cdn+'image',new AbortController().signal);
  assert.equal(data.size,5);
  const opts=capture.mock.calls[0].arguments[1];
  assert.equal(opts.cache,'no-store');assert.equal(opts.mode,'cors');assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');
  capture.mock.mockImplementation(async()=>new Response('bytes',{headers:{'content-length':'40000000'}}));
  await assert.rejects(fetchPhoto(cdn+'large',new AbortController().signal),/16 MB/);
  delete globalThis.location;
});
import {frameStep,position} from './dist/motion.js';
test('software and WebGL loops start, throttle, and complete a full revolution',()=>{
  for(const gpu of [true,false])for(const all of [false,true]) {
    let last=0,t=0,count=0;
    for(let tick=1;tick<=492;tick++){
      const now=tick*1000/60,dt=frameStep(now,last,gpu,all);
      if(dt===null) continue;
      t+=dt;last=now;count++;
    }
    assert.ok(Math.abs(position(t)-Math.PI*2)<.018);
    assert.ok(count>150&&count<=492);
  }
});

import {galleries} from './dist/catalog.js';
import {assignViews,rankViews,orderedViews,roleAt,measuredDepth,viewNote,exampleCatalog} from './dist/views.js';
import {carve,combine,scaleHull,atlas,silhouette} from './dist/hull.js';
import {makeProduct,guessShape} from './dist/gallery.js';

test('separate product, variant and color galleries without mistaking renditions or posters for views',()=>{
  const image=(name,path)=>({name,type:'image',url:cdn+path});
  const shared=image('Front view','common');
  const all=galleries({products:[{title:'Backpack',
    media:[shared,shared,{...image('Back view','rear'),sources:[{url:cdn+'small',width:800}]},
      {type:'model_3d',url:cdn+'object.glb',preview:{url:cdn+'poster'}}],
    variants:[{title:'Orange',media:[shared,image('Side','orange')]},
      {title:'Black',media:[image('Front','black')]}]},
    {title:'Headphones',media:[image('front','audio')]}]});
  assert.deepEqual(all.map(g=>g[0].group),[0,0,0,1]);
  assert.deepEqual(all.map(g=>rankViews(g).map(a=>a.url.slice(cdn.length))),
    [['common','small'],['common','orange'],['black'],['audio']]);
  assert.deepEqual(galleries(exampleCatalog(cdn)).map(rs=>rs.length),[4,4,1,1,1]);
});
test('assign shuffled labels and ignore inserts, duplicates and distracting images',()=>{
  const p=photo(),names=['backpack-lifestyle','Left_profile','bag-rear','front','Front','zipper-detail','Right'];
  const entries=names.map(name=>({url:cdn+name+'.jpg',photo:p}));
  const roles=assignViews(entries);
  assert.deepEqual(roles,['skip','left','back','front','skip','skip','right']);
  assert.deepEqual(orderedViews(entries,roles).map(e=>names[entries.indexOf(e)]),['front','Left_profile','bag-rear','Right']);
  assert.equal(rankViews(entries).length,5);
  assert.deepEqual(assignViews([{hint:'Left view',photo:p},{hint:'Side',photo:p}]),['left','front']);
  assert.equal(guessShape('Summer daypack',orderedViews(entries,roles)),'pack');
  assert.equal(guessShape('Bluetooth headphones',orderedViews(entries,roles)),'audio');
});
function block(w,rgb,mask=()=>true) {
  const W=w+16,H=116,data=new Uint8ClampedArray(W*H*4);
  for(let y=0;y<100;y++)for(let x=0;x<w;x++)if(mask(x,y))data.set([...rgb,255],((y+8)*W+x+8)*4);
  return analyze(data,W,H);
}
function renderView(item,angle) {
  const frame=new Uint8ClampedArray(160*160*4);
  raster(item,160,160,angle,0,128,frame);
  return (x,y)=>Array.from(frame.slice((y*160+x)*4,(y*160+x+1)*4));
}
test('unlabeled profile pair can be separated from a front and rear by shape',()=>{
  const entries=[80,37,79,36].map(w=>({photo:block(w,[88,99,111])}));
  const roles=assignViews(entries),v=orderedViews(entries,roles);
  assert.deepEqual(roles,['front','left','back','right']);
  assert.ok(Math.abs(measuredDepth(v,'hull')-.45625)<.0001);
  assert.equal(guessShape('Speaker',v),'hull');
});
test('each cardinal direction samples its own photo, including 32-bit-capable mesh indices',async()=>{
  const colors=[[225,0,0],[0,200,0],[0,0,235],[210,210,0]];
  const entries=colors.map((color,k)=>({photo:block(k%2?40:80,color),source:{w:100,h:100}}));
  const roles=['front','left','back','right'];
  const item=await makeProduct({entries,roles},'Speaker');
  const {mesh}=item;
  assert.equal(mesh.depth,.5);
  assert.ok(mesh.v.every(Number.isFinite));
  assert.ok(mesh.i.length>0 && mesh.i.every(j=>j*9<mesh.v.length));
  assert.ok([2,4].includes(mesh.i.BYTES_PER_ELEMENT));
  assert.deepEqual(item.views.map(v=>v.photo.crop),[undefined,undefined,undefined,undefined]);
  for(let k=0;k<4;k++){
    const yaw=k*Math.PI/2;
    assert.equal(roleAt(yaw-2*Math.PI),roles[k]);
    const sample=renderView(item,yaw)(80,80);
    assert.equal(sample[3],255);
    for(let c=0;c<3;c++)assert.ok(Math.abs(sample[c]-colors[k][c])<24);
  }
  const old=mesh.rz,src=item.views.map(e=>e.photo);
  scaleHull(mesh,1);
  assert.equal(mesh.rz,2*old);assert.ok(mesh.v.every(Number.isFinite));
  assert.equal(carve(src,'hull',.5).v.length,mesh.v.length);
});
test('headphone headband and earcups stay separate across an open center',()=>{
  const face=block(85,[45,78,240],(x,y)=>y<10||x<17||x>=68);
  const profile=block(41,[20,65,199]);
  const src=[face,profile,face,null],item={...combine(src,'audio',.47),kind:'audio'};
  const front=renderView(item,0),back=renderView(item,Math.PI);
  for(const frame of [front,back]){
    assert.equal(frame(80,80)[3],0);
    assert.equal(frame(80,125)[3],0);
    assert.equal(frame(80,21)[3],255);
    assert.equal(frame(35,105)[3],255);
    assert.equal(frame(124,105)[3],255);
  }
  assert.deepEqual(carve(src.map(p=>p&&silhouette(p)),'audio',.47).v,item.mesh.v);
});
test('one side mirrors and a missing rear repeats the front without making up camera positions',()=>{
  const face=block(80,[190,11,15]),profile=block(40,[33,44,50]);
  for(let y=0;y<profile.H;y++)for(let x=0;x<20;x++)profile.crop[(y*40+x)*4]=210;
  const src=[face,profile,null,null],v=src.map(p=>p?{photo:p}:null);
  const a=atlas(src),red=(x,y)=>a.crop[(y*a.W+x)*4];
  assert.equal(red(580,225),red(955,737));assert.notEqual(red(580,225),red(580,737));
  assert.equal(red(256,225),red(256,737));
  assert.match(viewNote(v),/front repeated on back.*side mirrored/);
  v[1]=null;assert.match(viewNote(v),/depth estimated/);
  assert.equal(measuredDepth(v,'pack'),.65);
});
test('four-view motion moves forward and passes each photo at quarter intervals',()=>{
  for(let j=1;j<=300;j++)assert.ok(position(j/30,true)>position((j-1)/30,true));
  for(let j=0;j<=4;j++)assert.ok(Math.abs(position(j*8.2/4,true)-j*Math.PI/2)<.0001);
});
test('backpack strap openings orient an unlabeled pair without overriding explicit instructions',()=>{
  const face=block(82,[220,55,34]);
  const left=block(64,[220,55,34],(x,y)=>!(y>20&&y<68&&x>4&&x<14));
  const right=block(64,[220,55,34],(x,y)=>!(y>20&&y<68&&x>50&&x<60));
  const entries=[face,right,face,left].map(photo=>({photo,name:'Trail backpack'}));
  assert.deepEqual(assignViews(entries),['front','right','back','left']);
  entries[1].hint='Left view';entries[3].hint='Right view';
  assert.deepEqual(assignViews(entries),['front','left','back','right']);
});
test('single-photo pack side avoids center artwork and cancelled builds return no product',async()=>{
  const p=block(75,[11,30,51],()=>true);
  for(let x=22;x<52;x++)for(let y=20;y<80;y++)p.crop[4*(y*p.W+x)]=240;
  const src=[p,null,null,null],a=atlas(src);
  assert.equal(a.crop[4*(256*a.W+255)],240);
  assert.ok(a.crop[4*(256*a.W+768)]<25);
  const c=new AbortController();c.abort();
  await assert.rejects(makeProduct({entries:[{photo:p}],roles:['front']},'Red Backpack',null,c.signal),{name:'AbortError'});
});

import {body,grabBody,release,stepBody,joint,advance,zoomAround,swapSlots} from './dist/dynamics.js';
import {makeRig,posePocket,poseCups,sliderPoint} from './dist/rig.js';
import {lidMatrix,renderCase,renderPiece} from './dist/earbuds.js';
import {xyz} from './dist/solids.js';
import {shelfPlan} from './dist/store.js';

test('a free drop bounces at the shelf, loses sliding speed and sleeps at common frame rates',()=>{
  for(const hz of [30,60,120])for(const kind of ['bud','buds','audio','pack','jar','box','can']){
    const b=body(kind,120,40),bounds={size:160,floor:280,left:10,right:380};
    b.vx=160;release(b);
    let bounced=false;
    for(let i=0;i<5*hz&&!b.rest;i++){
      stepBody(b,1/hz,bounds);
      assert.ok(b.x>=bounds.left&&b.x<=bounds.right&&b.y<=bounds.floor);
      if(b.floorHits&&b.vy<0)bounced=true;
    }
    assert.ok(bounced,kind+' at '+hz+' Hz');
    assert.deepEqual([b.rest,b.y,b.vx,b.vy,b.roll],[true,bounds.floor,0,0,0]);
  }
});
test('an offset grip twists the body and independent cup joints settle after a swap',()=>{
  for(const hz of [30,60]){
    const b=body('audio',210,360),limits={size:244,floor:360,ceiling:116};
    grabBody(b,250,50,42,-110);
    for(let k=0;k<hz;k++)stepBody(b,1/hz,limits);
    assert.ok(b.roll>.13&&b.y<220&&b.twist.p>.12);
    assert.ok(Math.abs(b.cups[0].p-b.cups[1].p)>.24);
    release(b);
    for(let k=0;k<hz*5&&!b.rest;k++)stepBody(b,1/hz,{...limits,home:420});
    assert.deepEqual([b.rest,b.x,b.y,b.cups[0].p,b.cups[1].p,b.twist.p],[true,420,360,0,0,0]);
  }
});
test('moving the cups leaves the top of the in-memory headband and the source mesh unchanged',()=>{
  const f=block(86,[33,66,154],(x,y)=>y<14||x<17||x>68);
  const item={...combine([f,block(36,[26,65,141]),null,null],'audio',.5),kind:'audio'};
  const rig=makeRig(item),b=body('audio'),copy=item.mesh.v.slice();
  b.cups[0].p=-.17;b.cups[1].p=.22;b.twist.p=.34;
  poseCups(rig,b,.8);
  const v=rig.mesh.v;let moving=0,top=0;
  for(let j=0;j<v.length;j+=9){
    if(copy[j+1]<-.15){top++;assert.equal(v[j],copy[j]);assert.equal(v[j+2],copy[j+2]);}
    if(copy[j+1]>.25&&Math.abs(v[j]-copy[j])>.03)moving++;
  }
  assert.ok(moving>100&&top>100);
  assert.deepEqual(item.mesh.v,copy);
});
test('pulling an imported pocket slider separates the two lips and can be reversed',()=>{
  const face=block(82,[183,86,34]);
  for(let y=54;y<57;y++)for(let x=14;x<68;x++)face.crop.set([12,9,15,255],4*(x+y*face.W));
  const item={...combine([face,block(43,[163,34,26]),null,null],'pack',.5),kind:'pack'};
  const rig=makeRig(item);
  assert.ok(rig.track>.02&&rig.track<.09&&!rig.estimate);
  assert.ok(sliderPoint(rig,0,0,1)[0]>sliderPoint(rig,0,0,0)[0]+.38);
  posePocket(rig,1);
  assert.ok(rig.bend.some(({j})=>rig.mesh.v[j+1]-rig.rest[j+1]>.05&&rig.mesh.v[j+2]-rig.rest[j+2]>.04));
  posePocket(rig,0);assert.deepEqual(rig.mesh.v,rig.rest);
});
test('lid rotates on its rear hinge and respects the stops, even at uneven frame intervals',()=>{
  const q=joint(),anchor=[.231,-.074,-.343];q.goal=1;
  for(let k=0;k<130;k++){
    advance(q,k%2?.012:.062,138,16);
    assert.ok(q.p>=0&&q.p<=1);
    const m=xyz(lidMatrix(q.p),...anchor);
    m.forEach((v,j)=>assert.ok(Math.abs(v-anchor[j])<1e-7));
  }
  assert.equal(q.p,1);
  assert.ok(xyz(lidMatrix(q.p),0,-.084,.384)[1]<-.69);
});
test('lifting one bud exposes its socket, leaves the opposite socket untouched and yields a separate 3D part',()=>{
  const w=320,h=350,size=154;
  const frame=(open,out)=>{
    const pixels=new Uint8ClampedArray(w*h*4);
    renderCase(pixels,w,h,size,0,.32,open,out);
    return pixels;
  };
  const both=frame(1,[false,false]),leftOut=frame(1,[true,false]),shut=frame(0,[false,false]);
  let left=0,right=0,lid=0;
  for(let i=0;i<w*h;i++){
    if(both[i*4]!==leftOut[i*4]){if(i%w<w/2)left++;else right++;}
    if(both[i*4+3]&&!shut[i*4+3]&&i/w<h*.25)lid++;
  }
  assert.ok(left>1200&&right===0&&lid>1500);
  const piece=new Uint8ClampedArray(w*h*4);
  renderPiece(piece,w,h,size,0,.97,.13,-1.14);
  const bottom=Math.floor(Math.floor(piece.lastIndexOf(255)/4)/w);
  assert.ok(Math.abs(bottom-h/2-size*.17)<2);
});
test('moving a shelf item is reversible, with room for imports on small and large screens',()=>{
  const items=Array.from({length:16},(_,i)=>i);
  const next=swapSlots(items,0,7);
  assert.deepEqual([next[7],next[0],items[0]],[0,7,0]);
  assert.deepEqual(swapSlots(next,0,7),items);
  for(const [w,h,count] of [[320,408,3],[393,600,3],[1363,741,2]]){
    const {rows,slots,overflow}=shelfPlan(8,w,h);
    assert.equal(rows.length,count);assert.equal(slots.length,8);
    assert.ok(overflow<.01&&slots.every(s=>s.room>42&&s.x<w&&s.x>0&&s.y<h));
    const extra=shelfPlan(16,w,h);
    assert.equal(extra.slots.length,16);assert.ok(extra.overflow>0);
  }
});
test('pinch-to-zoom keeps the point between the fingers fixed and limits scale',()=>{
  const initial={z:1.2,x:-57,y:104},pt={x:96,y:47};
  for(const z of [.1,1,1.91,5]){
    const next=zoomAround(initial,pt,z);
    assert.ok(next.z>=.68&&next.z<=3.2);
    for(const a of ['x','y'])assert.ok(Math.abs((pt[a]-next[a])/next.z-(pt[a]-initial[a])/initial.z)<1e-5);
  }
});

import {records as boots,initial as emptyLists,defaults as bootDefaults,sorted as bootSort,grouped as byFeature,groups as featureKeys,readLists,moveTo,removeList,median,percent} from './dist/collections.js';
import {buildBoot,cameraCrop} from './dist/boot-model.js';

test('boot sale snapshot has 12 reference prices and 66 distinct Grailed listings',()=>{
  const ids=new Set();
  assert.equal(new Set(boots.map(b=>b.id)).size,12);
  for(const b of boots){
    assert.equal(new URL(b.link).protocol,'https:');
    assert.ok(b.n>=2 && b.retail>0);
    assert.ok(b.min<=b.sold && b.max>=b.sold);
    for(const [price,size,slug] of b.sales){
      assert.ok(Number.isFinite(price)&&price>0&&size>0);
      assert.match(slug,/^\d+-/);
      const id=slug.split('-')[0];
      assert.ok(!ids.has(id));
      ids.add(id);
    }
  }
  assert.equal(ids.size,66);
});
test('boot median uses both middle sales, with distinct leaders for dollars and value kept',()=>{
  assert.equal(median([19,135,100,33]),66.5);
  assert.equal(median([160,90,30]),90);
  assert.equal(median([]),null);
  const top=bootSort(bootDefaults(),emptyLists())[0];
  assert.equal(top.id,'danner');
  assert.equal(top.sold,250);
  assert.equal(top.retail,470);
  assert.equal(percent(top.kept),'53%');
  const dollars=bootSort({...bootDefaults(),metric:'sold'},emptyLists())[0];
  assert.equal(dollars.id,'alden');
  assert.equal(dollars.sold,300);
  assert.equal(dollars.gap,430);
});
test('shelves keep every boot exactly once and respect the selected ranking',()=>{
  const saved=moveTo(emptyLists(),'iron','wish');
  const ranked=bootSort(bootDefaults(),saved);
  for(const k of Object.keys(featureKeys)){
    const rows=byFeature(ranked,k,saved);
    const out=rows.flatMap(x=>x.items);
    assert.equal(out.length,boots.length,k);
    assert.deepEqual(new Set(out),new Set(boots),k);
    for(const g of rows)assert.deepEqual(g.items,ranked.filter(b=>g.items.includes(b)),k);
  }
});
test('value bands use the same rounding as the label',()=>{
  const rows=byFeature(boots,'resale',emptyLists());
  for(const [k,g] of rows.entries())for(const b of g.items){
    const n=parseInt(percent(b.kept));
    assert.equal(n>=45?0:n>=40?1:2,k);
  }
  assert.ok(rows[1].items.some(b=>b.id==='timber'));
});
test('budget and sample filters apply to both the shelf and its sales total',()=>{
  const state={...bootDefaults(),minimum:5};
  const out=bootSort(state,emptyLists());
  assert.equal(out.length,8);
  assert.equal(out.reduce((n,r)=>n+r.n,0),54);
  const low=bootSort({...state,style:'Heritage',color:'Brown',budget:200},emptyLists());
  assert.deepEqual(low.map(x=>x.id),['capt']);
  assert.equal(low[0].sold,90);
});
test('changing lists preserves the undo snapshot and only saves known model IDs',()=>{
  const s=emptyLists();
  s.lists.push({id:'user-19',title:'Rainy days'});
  const a=moveTo(s,'iron','maybe'),b=moveTo(a,'iron','user-19'),c=moveTo(b,'rm','wish');
  assert.deepEqual(s.saved,{});
  assert.deepEqual(a.saved,{iron:'maybe'});
  assert.deepEqual(bootSort({...bootDefaults(),list:'user-19'},c).map(x=>x.id),['iron']);
  const parsed=readLists(JSON.stringify({...c,saved:{...c.saved,unknown:'wish',moc:'fake'},irrelevant:99}));
  assert.deepEqual(parsed,c);
  assert.deepEqual(removeList(c,'user-19').saved,{rm:'wish'});
  assert.equal(removeList(c,'maybe'),c);
  assert.equal(moveTo(c,'iron','missing'),c);
  assert.deepEqual(readLists('invalid'),emptyLists());
});
test('camera sheets partition each angle exactly into 12 boot illustrations',()=>{
  const patches=boots.map(r=>cameraCrop(r.tile));
  assert.equal(patches.reduce((area,[x,y,w,h])=>area+w*h,0),1536*1024);
  for(const [i,[x,y,w,h]] of patches.entries()){
    assert.ok(x>=0&&y>=0&&x+w<=1536&&y+h<=1024);
    for(const [a,b,c,d] of patches.slice(i+1))assert.ok(x+w<=a||a+c<=x||y+h<=b||b+d<=y);
  }
});
test('boot reconstruction has a narrow front, a continuous heel and visible opposing faces',()=>{
  const side=block(145,[166,86,34],(x,y)=>x>=78||y>67);
  const front=block(53,[131,92,55]);
  const model=buildBoot(side,front);
  const {rx,rz,v,i}=model.mesh;
  assert.ok(rx>1.3&&rz>0&&rz<rx/2);
  assert.ok(v.length>100&&v.every(Number.isFinite)&&i.length>100);
  const widths=[0,Math.PI/2,Math.PI,-Math.PI/2].map(angle=>{
    const frame=new Uint8ClampedArray(210*160*4);
    raster(model,210,160,angle,0,120,frame);
    let left=210,right=-1;
    for(let n=3;n<frame.length;n+=4)if(frame[n]>75){
      const x=((n-3)/4)%210;
      left=Math.min(left,x);right=Math.max(right,x);
    }
    return right-left;
  });
  assert.ok(widths.every(n=>n>33),widths);
  assert.ok(widths[0]>widths[1]*1.8&&widths[2]>widths[3]*1.8,widths);
});

import {gesture,decide,HOLD_MS,viewAngle,packRows,updateLanes} from './dist/gestures.js';
import {BAY,slotOf,bayCount,windowBays,displaySequence} from './dist/aisle.js';
import {aisleRecords} from './dist/walk-import.js';
test('a stationary hold lifts before travel and never hands off to scrolling',()=>{
  for(const mode of ['shelf','fixed','walk','lane','viewer']){
    const g=gesture(true,24,12,40);
    assert.equal(decide(g,25,16,44,mode),'pending');
    assert.equal(decide(g,24,12,40+HOLD_MS,mode),'carry');
    assert.equal(decide(g,24,512,2400,mode),'carry');
  }
});
test('quick swipes and vertical rotation stay owned through a long gesture',()=>{
  for(const [mode,dx,dy,expected] of [['shelf',0,24,'scroll'],['lane',28,0,'lane'],['walk',-30,0,'pan'],['viewer',0,22,'turn']]){
    const g=gesture(true,0,0,0);
    assert.equal(decide(g,dx,dy,55,mode),expected);
    assert.equal(decide(g,0,500,680,mode),expected);
  }
  assert.equal(decide(gesture(false,0,0,0),0,44,35,'shelf'),'carry');
  assert.deepEqual(viewAngle(0,0,0,800,200),{yaw:0,pitch:.65});
  assert.equal(viewAngle(1,0,10,-500,90).pitch,-.5);
});
test('grouped mobile shelves fit every model in three rows even with many singletons',()=>{
  for(const key of ['brand','material','soleType','color','toe','closure']){
    const groups=byFeature(boots,key,emptyLists());
    for(const n of [4,6]){
      const rows=packRows(groups,n);
      assert.equal(rows.length,12/n);
      assert.deepEqual(rows.flatMap(row=>row.parts.flatMap(p=>p.items)),groups.flatMap(g=>g.items));
      assert.ok(rows.every(r=>r.used<=n));
    }
  }
});
test('Wishlist never jumps and a transfer leaves other boots in the same slots',()=>{
  const d=emptyLists(),lane=c=>byFeature(boots,'list',c);
  const initial=updateLanes(null,lane(d));
  const changed=updateLanes(initial,lane(moveTo(d,'iron','wish')));
  assert.deepEqual([...changed.keys()],['maybe','wish','none']);
  assert.equal(changed.get('none')[0],null);
  assert.deepEqual(changed.get('none').slice(1),initial.get('none').slice(1));
  assert.equal(changed.get('wish')[0].id,'iron');
  assert.deepEqual(updateLanes(changed,lane(d)),initial);
});
test('aisle slots do not overlap and the live window is bounded for every angle',()=>{
  for(const n of [1,9,12,100,1000]){
    assert.equal(new Set(Array.from({length:n},(_,i)=>JSON.stringify(slotOf(i,n)))).size,n);
    for(let bay=0;bay<bayCount(n);bay++)for(const yaw of [0,1.57,3.14,-1.57]){
      const visible=windowBays(n,bay*BAY,yaw);
      assert.ok(visible.length<=5&&visible.includes(bay));
      assert.ok(visible.every(i=>i>=0&&i<bayCount(n)));
    }
  }
  assert.equal(bayCount(1000),32);
  const groups=byFeature(boots,'style',emptyLists());
  assert.equal(displaySequence(groups).length,12);
  const demo=displaySequence(groups,1000);
  assert.equal(demo.length,1000);
  assert.equal(new Set(demo.map(b=>b.r)).size,12);
  assert.deepEqual(displaySequence([],100),[]);
});
test('importing a thousand products keeps one image per gallery and no temporary picks persist',()=>{
  const products=Array.from({length:1030},(_,i)=>({title:'Shoe '+i,media:['side','front'].map(k=>({type:'image',url:'https://example.org/'+i+'-'+k+'.jpg'}))}));
  const items=aisleRecords({products});
  assert.equal(items.length,1000);
  assert.equal(items[999].name,'Shoe 999');
  assert.ok(items[999].url.endsWith('999-side.jpg'));
  assert.equal(readCatalog({products}).length,100);
  const first=moveTo(emptyLists(),'iron','wish');
  const current=moveTo(first,items[990].id,'maybe',items);
  assert.equal(current.saved[items[990].id],'maybe');
  assert.deepEqual(readLists(JSON.stringify(current)),first);
});
test('color-coded toe, heel and quarter stay mapped to the same physical faces across rotation',()=>{
  const side=block(125,[230,30,10]),front=block(45,[0,223,0]),heel=block(45,[0,0,238]);
  const m=buildBoot(side,front,heel);
  assert.ok(m.fixedSurface);
  const color=(a)=>renderView(m,a)(80,80).slice(0,3);
  const dominant=a=>{const rgb=color(a);return rgb.indexOf(Math.max(...rgb));};
  assert.equal(dominant(0),0);
  assert.equal(dominant(Math.PI),0);
  assert.equal(dominant(Math.PI/2),1);
  assert.equal(dominant(-Math.PI/2),2);
  for(const a of [0,Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI]){
    const x=color(a-.0001),y=color(a+.0001);
    assert.ok(x.every((v,i)=>Math.abs(v-y[i])<5));
  }
});

import {compactAisle,bufferSize,camera as walkCamera,walls,nearFaces,cellBox,createCanvasAisle} from './dist/aisle-canvas.js';

test('phones, embedded iOS browsers and iPads in desktop mode bypass the CSS scene',()=>{
  const mac={userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/605.1.15',maxTouchPoints:0};
  assert.equal(compactAisle({...mac,maxTouchPoints:5},1366),true);
  assert.equal(compactAisle({userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS)'},926),true);
  assert.equal(compactAisle(mac,393),true);
  assert.equal(compactAisle(mac,1536),false);
  assert.equal(compactAisle(mac,1536,true),true);
});
test('mobile viewport bitmap is bounded even on a high-density tablet',()=>{
  for(const [w,h] of [[320,310],[393,546],[932,185],[2048,2732],[3840,2160]]){
    for(const dpr of [1,2,3,4]){
      const [x,y]=bufferSize(w,h,dpr);
      assert.ok(x*y<=640000&&x<=1280&&y<=1280&&x>0&&y>0);
      assert.ok(Math.abs(x/w-y/h)<.01);
    }
  }
});
test('mobile wall projections cover the screen once at all headings with bounded detail',()=>{
  for(const [w,h] of [[393,524],[880,184],[880,723]])for(const n of [1,4,32]){
    for(const pos of [-.60*BAY,0,(n-1)*BAY*.5,(n-1)*BAY]){
      for(let i=0;i<48;i++){
        const cam=walkCamera(w,h,pos,i*Math.PI/24,[.65,1,1.32][i%3]);
        const spans=walls(cam,n).sort((a,b)=>a.left-b.left);
        assert.ok(nearFaces(spans).length<=4);
        let prev=0;
        for(const s of spans){
          assert.equal(s.left,prev);
          assert.ok(s.width>0&&s.start>0&&s.end>0);
          assert.ok(s.sample(0)<s.sample(.5)&&s.sample(.5)<s.sample(1));
          for(const t of [.1,.5,.9])assert.ok(Math.abs(s.x(s.sample(t))-s.left-t*s.width)<=.501);
          prev=s.right;
        }
        assert.equal(prev,w);
      }
    }
  }
});
test('all 1,000 mobile slots have a visible pick target when facing the correct bay',()=>{
  for(let i=0;i<1000;i++){
    const at=slotOf(i,1000),cam=walkCamera(393,518,at.bay*BAY,at.side*Math.PI/2,1);
    const f=nearFaces(walls(cam,32)).find(s=>s.bay===at.bay&&s.side===at.side);
    const b=cellBox(f,at.row,at.col,cam.w,cam.h);
    assert.ok(b.width>=70&&b.height>=70);
    assert.ok(b.x>=0&&b.x+b.width<=cam.w&&b.y>=0&&b.y+b.height<=cam.h);
    assert.ok(Math.abs(f.x((141+212*at.col)/BAY)-(b.x+b.width/2))<1);
  }
});
test('mobile walk reuses its canvas pool, skips image encodes and releases buffers on exit',t=>{
  const elements=new Set(),buffers=[];
  const noop=()=>{};
  const world={classList:{add:noop},append:x=>elements.add(x),parentElement:{addEventListener:noop}};
  function createElement(tag){
    const e={style:{},setAttribute:noop,remove:()=>elements.delete(e)};
    if(tag==='canvas'){
      buffers.push(e);
      const ctx={canvas:e,scale:noop,fillRect:noop,fillText:noop,beginPath:noop,moveTo:noop,lineTo:noop,
        closePath:noop,ellipse:noop,arc:noop,fill:noop,drawImage:noop,createLinearGradient:()=>({addColorStop:noop})};
      e.getContext=()=>ctx;
    }
    return e;
  }
  const restore=['document','devicePixelRatio'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
  t.after(()=>{for(const [k,v] of restore)if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k];});
  globalThis.document={createElement};globalThis.devicePixelRatio=3;
  const scene=createCanvasAisle(world,{
    mini:()=>({width:250,height:179}),caption:()=>'',metric:()=>'54%',badge:()=>null,
    photo:()=>assert.fail('Should use the profile canvas directly'),visible:a=>assert.ok(a.length<=64)
  },noop,noop);
  for(const count of [100,1000,12,1000]){
    scene.reset(displaySequence([{items:boots,title:'All'}],count));
    for(let i=0;i<bayCount(count);i++)for(const yaw of [0,Math.PI*.5,-Math.PI*.5,.55,.94,Math.PI]){
      scene.draw(393,508,i*BAY,yaw,1,false);
      assert.ok(elements.size<=65);
      assert.ok(buffers.length<=7);
      assert.ok(buffers.reduce((n,c)=>n+c.width*c.height*4,0)<9*1024*1024);
    }
  }
  scene.close();
  assert.equal(elements.size,0);
  assert.ok(buffers.every(c=>c.width===0));
});

import {stopAt,beginSwipe,trackSwipe,destination} from './dist/wayfinding.js';
import {readFileSync} from 'node:fs';
import {decodeIron,renderIron,refineIron,finishIron,releaseIron,seamDetail} from './dist/iron.js';
import {gallery,rearView} from './dist/iron-sources.js';
import {buildIron} from './dist/iron-build.js';
import {newFit,measureIron} from './dist/iron-measure.js';

function swipe(here,points,time=220,cancel=false,count=100){
  const g=beginSwipe(9,0);
  let progress;
  for(const [dx,dy] of points)progress=trackSwipe(g,dx,dy,393,460);
  return destination(here,g,progress,count,time,cancel);
}
test('one finger chooses walk or turn once, even if its path bends',()=>{
  const start=stopAt(1,0,100);
  const forward=swipe(start,[[1,1],[4,-15],[220,-100]]);
  assert.deepEqual(forward,stopAt(2,0,100));
  const right=swipe(start,[[-21,5],[-90,-270]]);
  assert.deepEqual(right,stopAt(1,1,100));
  assert.deepEqual(swipe(right,[[150,4]]),start);
  const left=swipe(start,[[150,-20]]);
  assert.deepEqual(left,stopAt(1,-1,100));
  assert.deepEqual(swipe(left,[[-115,-7]]),start);
  assert.deepEqual(swipe(left,[[23,490]]),stopAt(0,-1,100));
});
test('short, reversed and canceled swipes recover their original camera, a flick advances once',()=>{
  const here=stopAt(1,0,100);
  assert.equal(swipe(here,[[-3,-2]],10),here);
  assert.equal(swipe(here,[[-28,0]],125),here);
  assert.equal(swipe(here,[[0,-110],[30,107]]),here);
  assert.equal(swipe(here,[[-270,0]],120,true),here);
  assert.deepEqual(swipe(here,[[-28,1]],45),stopAt(1,1,100));
  assert.deepEqual(swipe(here,[[0,-2200]],70),stopAt(2,0,100));
});
test('walk endpoints stay in bounds and keep both walls accessible in the short last bay',()=>{
  for(const count of [100,1000]){
    for(const side of [-1,0,1]){
      const first=stopAt(0,side,count),last=stopAt(999,side,count);
      assert.equal(last.bay,bayCount(count)-1);
      assert.equal(last.face,side);
      assert.deepEqual(swipe(first,[[0,160]],220,false,count),first);
      assert.deepEqual(swipe(last,[[0,-160]],220,false,count),last);
      assert.deepEqual(swipe(stopAt(last.bay-1,side,count),[[0,-200]],180,false,count),last);
    }
  }
  for(let count=1;count<=129;count++){
    const set=Array.from({length:count},(_,i)=>slotOf(i,count));
    assert.equal(new Set(set.map(a=>JSON.stringify(a))).size,count);
    for(const s of set){
      const here=stopAt(s.bay,s.side,count);
      assert.equal(here.face,s.side);
      assert.equal(here.pos,s.bay*BAY);
      assert.equal(here.yaw,s.side*Math.PI/2);
    }
  }
});
const fittedExample=()=>decodeIron(Uint8Array.from(readFileSync(new URL('./dist/assets/iron.bin',import.meta.url))).buffer);
test('the preprocessed mesh is valid, fits 16-bit indices and has distinct upper and sole materials',()=>{
  const {mesh:{v,i},textures}=fittedExample();
  assert.equal(new Set(gallery).size,8);
  assert.equal(v.length%12,0);assert.equal(i.length%3,0);
  assert.ok(v.every(Number.isFinite)&&i.every(idx=>idx*12<v.length));
  assert.ok(v.some((n,j)=>j%12===9&&n<-.9));
  assert.ok(v.some((n,j)=>j%12===9&&n>.9));
  assert.deepEqual(textures,[null,null,null,null]);
  assert.throws(()=>decodeIron(new ArrayBuffer(11)),/fit data/);
});
test('the untextured 8111 has a curved asymmetric outsole, a raised toe and a separate heel',()=>{
  const m=fittedExample(),w=345,h=245,frame=new Uint8ClampedArray(w*h*4);
  const section=x=>Array.from({length:h},(_,y)=>y).filter(y=>frame[4*(y*w+x)+3]);
  renderIron(m,w,h,0,-Math.PI/2,179,frame);
  const toe=section(55),ball=section(119),arch=section(227),heel=section(270);
  assert.ok(arch.length<ball.length*.8&&heel.length>arch.length);
  const center=row=>(row[0]+row.at(-1))/2;
  assert.ok(center(arch)-center(toe)>10);
  const scratch=m.screen,depth=m.depth;
  renderIron(m,w,h,0,0,179,frame);
  assert.ok(section(55).at(-1)+9<section(119).at(-1));
  assert.ok(section(227).at(-1)+9<section(270).at(-1));
  assert.equal(m.screen,scratch);assert.equal(m.depth,depth);
  assert.ok(frame[3]===0);
});
test('a fitted boot tilts from its top to its sole with fixed material placement at every angle',()=>{
  const model=fittedExample(),w=235,h=222,out=new Uint8ClampedArray(w*h*4);
  assert.equal(viewAngle(0,0,0,-180,291,true).pitch,-Math.PI/2);
  assert.equal(viewAngle(0,0,0,180,291,true).pitch,Math.PI/2);
  const blue=new Uint8ClampedArray(640*640*4);
  for(let i=2;i<blue.length;i+=4)blue[i]=246;
  model.textures[1]=blue;
  for(const [yaw,pitch] of [[0,-Math.PI/2],[0,Math.PI/2],[.67,.14],[Math.PI/2,0],[-Math.PI/2,0],[Math.PI,0]]){
    renderIron(model,w,h,yaw,pitch,110,out);
    let hits=0,sole=0;
    for(let i=0;i<out.length;i+=4)if(out[i+3]){
      hits++;if(out[i+2]>out[i]+65)sole++;
    }
    assert.ok(hits>4200);
    if(pitch===-Math.PI/2)assert.ok(sole>hits*.86);
    if(pitch===Math.PI/2)assert.equal(sole,0);
  }
});
test('detail photos request no storage or credentials and closing a viewer cancels remaining work',async t=>{
  const m=fittedExample(),controller=new AbortController(),seen=[];
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    seen.push([url,opts.cache,opts.credentials,opts.signal]);
    return {ok:false};
  });
  await finishIron(m,()=>controller.abort(),controller.signal);
  assert.deepEqual(seen,[[gallery[0],'no-store','omit',controller.signal]]);
  assert.deepEqual(m.textures,[null,null,null,null]);
  seen.length=0;
  await finishIron(m,()=>{},new AbortController().signal);
  assert.deepEqual(seen.map(x=>x[0]),[gallery[0],rearView,gallery[4]]);
  seen.length=0;
  await finishIron(m,()=>{},new AbortController().signal,true);
  assert.deepEqual(seen.map(x=>x[0]),[rearView,gallery[0],gallery[4]]);
  assert.ok(seen.every(([,cache,credentials])=>cache==='no-store'&&credentials==='omit'));
  assert.deepEqual(m.textures,[null,null,null,null]);
});
test('portable 8111 builder reproduces the shipping mesh from numeric measurements alone',()=>{
  const fit=JSON.parse(readFileSync(new URL('./tools/iron-fit.json',import.meta.url)));
  const binary=readFileSync(new URL('./dist/assets/iron.bin',import.meta.url));
  assert.ok(binary.equals(new Uint8Array(buildIron(fit))));
  // The 14-byte format now includes the curved hooks, cords and welt.
  assert.ok(binary.length<640000);
  assert.ok(binary.readUInt32LE(0)<27000&&binary.readUInt32LE(4)/3<45000);
});
test('the browser and server measure the same silhouette, sole and leather color for RGBA and RGB',()=>{
  const datasets=[];
  for(const channels of [3,4]){
    const pixels=new Uint8Array(1200*1200*channels).fill(255),fit=newFit();
    for(let y=117;y<1080;y++)for(let x=380;x<=770;x++){
      const index=(y*1200+x)*channels;
      pixels[index]=105;pixels[index+1]=61;pixels[index+2]=44;
    }
    measureIron(fit,4,pixels,channels);
    for(let y=500;y<850;y++)for(let x=380;x<1100;x++){
      const index=(y*1200+x)*channels;
      pixels[index]=105;pixels[index+1]=61;pixels[index+2]=44;
    }
    measureIron(fit,0,pixels,channels);
    assert.deepEqual(fit.plan[0],[117,380,770]);
    assert.deepEqual(fit.instep.at(-1),[1040,500]);
    assert.deepEqual(fit.colors[4],[105,61,44]);
    datasets.push(fit);
  }
  assert.deepEqual(datasets[0],datasets[1]);
  assert.throws(()=>measureIron(newFit(),4,new Uint8Array(1200*1200*3).fill(255),3),/Outsole/);
});
test('the heel texture wraps around both quarters, fades onto the sides and stays off the front',()=>{
  const m=fittedExample(),w=320,h=220,frame=new Uint8ClampedArray(w*h*4);
  const testTex=new Uint8ClampedArray(320*640*4);
  for(let j=0;j<testTex.length;j+=4){testTex[j]=250;testTex[j+3]=255;}
  m.textures[2]=testTex;
  function coverage(yaw){
    renderIron(m,w,h,yaw,.045,156,frame);
    let hits=0,colored=0;
    for(let j=0;j<frame.length;j+=4)if(frame[j+3]){
      hits++;if(frame[j]-frame[j+1]>102)colored++;
    }
    return colored/hits;
  }
  assert.ok(coverage(-Math.PI/2)>.75);
  assert.ok(coverage(-.9)>.25&&coverage(-2.3)>.25);
  assert.ok(coverage(0)<.15&&coverage(Math.PI)<.15);
  assert.equal(coverage(Math.PI/2),0);
  for(const [j,t] of m.rear.entries()){
    if(j%3!==0||!t)continue;
    assert.ok(m.rear[j+1]>=0&&m.rear[j+1]<319);
    assert.ok(m.rear[j+2]>=0&&m.rear[j+2]<639);
  }
});
test('the fitted rear has a continuous leather center with a slightly wider lower heel',()=>{
  const m=fittedExample(),w=330,h=300,out=new Uint8ClampedArray(w*h*4);
  renderIron(m,w,h,-Math.PI/2-.044,.112,221,out);
  function row(y){
    const pixels=Array.from({length:w},(_,x)=>out[4*(y*w+x)+3]);
    const first=pixels.indexOf(255),last=pixels.lastIndexOf(255);
    assert.ok(first>0&&last<w-1&&last>first);
    assert.ok(pixels.slice(first,last+1).every(a=>a===255));
    return last-first+1;
  }
  const shaft=row(82);
  assert.ok(row(185)>shaft);
  for(const y of [75,96,120,145,162,185,205]){
    const center=Array.from({length:11},(_,i)=>out[4*(y*w+160+i)]);
    assert.ok(Math.max(...center)-Math.min(...center)<32);
  }
});

test('both leather facings rise clear of the vamp and roll back under the bottom lace',()=>{
  const {mesh:{v}}=fittedExample();
  for(const sign of [-1,1]){
    const section=[];
    for(let a=0;a<v.length;a+=12){
      const x=642-550*v[a],y=703+550*v[a+1],z=550*v[a+2]*sign;
      if(x>741&&x<751&&z>46&&z<58&&y>711&&y<770)section.push([y,v[a+6]]);
    }
    assert.ok(section.some(([y,r])=>y<725&&r>105),'raised lip');
    assert.ok(section.some(([y,r])=>y>726&&y<735&&r<80),'turned edge');
    assert.ok(section.some(([y])=>y>738),'lower leather');
  }
});

test('four-sample strips match a full 2x raster, including RGB at partially covered edges',()=>{
  const m=fittedExample(),w=311,h=229,pose=[.83,.23,155];
  const out=new Uint8ClampedArray(w*h*4).fill(191),raw=new Uint8ClampedArray(w*h*16);
  const job=refineIron(m,w,h,...pose,out);
  let strips=1;
  for(const _ of job)strips++;
  assert.ok(strips>1);
  assert.ok(m.depth.byteLength+m.samples.byteLength<=1280*1024);
  const samples=m.samples,depth=m.depth;
  renderIron(fittedExample(),2*w,2*h,pose[0],pose[1],pose[2]*2,raw,'raw');
  let edges=0,visible=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const p=4*(y*w+x),a=8*(y*2*w+x),b=a+8*w;
    const n=(raw[a+3]+raw[a+7]+raw[b+3]+raw[b+7])/255;
    assert.equal(out[p+3],Math.round(n*255/4));
    if(n)visible++;
    if(n&&n<4)edges++;
    for(let ch=0;ch<3;ch++){
      const sum=raw[a+ch]+raw[a+4+ch]+raw[b+ch]+raw[b+4+ch];
      assert.ok(Math.abs(out[p+ch]-(n?sum/n:0))<=.5);
    }
  }
  assert.ok(visible>10000&&edges>250);
  renderIron(m,w,h,...pose,out,'motion');
  assert.ok(out.some((value,j)=>j%4===3&&value>0&&value<255));
  const rows=m.edgeRows;
  renderIron(m,w,h,-.45,.14,142,out,'motion');
  renderIron(m,w,h,...pose,out);
  assert.equal(m.samples,samples);assert.equal(m.depth,depth);assert.equal(m.edgeRows,rows);
});

test('the open-boot reference contributes the toe, tongue and lining without the loose laces',()=>{
  const m=fittedExample(),v=m.mesh.v;
  let tip=0,tongue=0,liner=0;
  for(let i=0;i<m.frontUV.length;i+=3){
    const w=m.frontUV[i];if(!w)continue;
    const x=642-v[4*i]*550,px=m.frontUV[i+1]+304,py=m.frontUV[i+2]+340;
    assert.ok(px>304&&px<671&&py>340&&py<895);
    assert.equal(m.rear[i],0);
    if(x<350){
      assert.ok(px>=496&&px<656&&py>=348&&py<448);
      liner++;
    }else if(x>890){assert.ok(py>730);tip++;}
    else{assert.ok(py<482&&x>448&&x<780);tongue++;}
  }
  assert.ok(tip>100&&tongue>100&&liner>35);
  const w=320,h=226,out=new Uint8ClampedArray(w*h*4);
  const blue=m.textures[3]=new Uint8ClampedArray(368*556*4);
  for(let p=0;p<blue.length;p+=4){blue[p+2]=255;blue[p+3]=255;}
  renderIron(m,w,h,Math.PI/2,.205,162,out);
  const count=(top,bottom)=>{
    let n=0;
    for(let p=w*top*4;p<w*bottom*4;p+=4)if(out[p+2]>out[p]+50)n++;
    return n;
  };
  assert.ok(count(0,112)>100&&count(145,h)>100);
});

test('a live fit crops native detail, fetches a grain swatch and releases each decode before the next',async t=>{
  const seen=[],crops=[],m=fittedExample(),controller=new AbortController();
  const previous=[globalThis.Image,globalThis.document];
  t.after(()=>{
    for(const [index,name] of ['Image','document'].entries()){
      if(previous[index]===undefined)delete globalThis[name];
      else globalThis[name]=previous[index];
    }
  });
  let active=0;
  globalThis.Image=class{
    naturalWidth=1200;naturalHeight=1200;
    async decode(){active++;}
    removeAttribute(){active--;}
  };
  globalThis.document={createElement:()=>({getContext:()=>({
    drawImage:(_, ...coords)=>crops.push(coords),
    getImageData:(x,y,w,h)=>({data:w===h&&w>=1200?fixtureSole(w):new Uint8ClampedArray(w*h*4)})
  })})};
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(active,0);seen.push([url,options.cache,options.credentials,options.referrerPolicy]);
    return {ok:true,blob:async()=>new Blob(['test'])};
  });
  await finishIron(m,()=>{},controller.signal);
  assert.deepEqual(seen,[gallery[0],gallery[6],rearView,gallery[4],gallery[7]].map(url=>[url,'no-store','omit','no-referrer']));
  assert.deepEqual(crops.slice(0,2),[[168,392,912,608,0,0,912,608],[304,340,368,556,0,0,368,556]]);
  assert.deepEqual(crops[2],[220,260,160,100,192,8,160,100]);
  assert.deepEqual(m.textures.map(a=>(a.data||a).length/4),[912*608,373*961,320*640,368*556]);
  assert.equal(m.textures[1].scale,1);
  assert.equal(m.finish.photoGrain,true);
  assert.equal(m.finish.grain.byteLength,65536);
  assert.deepEqual(crops.at(-1),[818,886,256,256,0,0,256,256]);
  assert.ok(!m.finish.seams);
  const Img=globalThis.Image;
  globalThis.Image=class extends Img{naturalWidth=2400;naturalHeight=2400;};
  assert.ok(await seamDetail(m,controller.signal));
  assert.equal(m.finish.seams.length,1104*620*4);
  assert.deepEqual(crops.at(-1),[456,1204,1104,620,0,0,1104,620]);
  assert.equal(await seamDetail(m,controller.signal),false);
  assert.equal(seen.length,6);
  assert.deepEqual(seen.at(-1),[gallery[0].replace('1200x1200','2400x2400'),'no-store','omit','no-referrer']);
  assert.ok(await soleDetail(m,controller.signal));
  assert.equal(m.textures[1].scale,2);
  assert.equal(m.textures[1].height,1921);
  assert.equal(await soleDetail(m,controller.signal),false);
  assert.equal(seen.length,7);
  assert.deepEqual(seen.at(-1),[gallery[4].replace('1200x1200','2400x2400'),'no-store','omit','no-referrer']);
  releaseIron(m);
  assert.ok(!m.finish.photoGrain&&!m.finish.seams&&m.textures.every(t=>!t));
  assert.equal(m.finish.grain,m.finish.fallback);
  assert.equal(active,0);
});

import {nearestPhoto,photoPoses,photoLayer,maskSurround} from './dist/iron-snap.js';
import {magnify,limitPan,frameBounds,projectedBounds} from './dist/inspection.js';

test('snaps use the shortest turn, mirror only the paired directions and retain pole orientation',()=>{
  for(const pose of photoPoses){
    for(const turns of [-7,0,5]){
      const yaw=2*Math.PI*turns+(pose.yaw??1.33),target=nearestPhoto(yaw,pose.pitch);
      assert.equal(target.crop,pose.crop);
      assert.equal(target.mirror,pose.mirror);
      assert.ok(Math.abs(target.yaw-yaw)<1e-6);
    }
  }
  const across=nearestPhoto(-Math.PI+.04,0);
  assert.equal(across.label,'Side');assert.ok(Math.abs(across.yaw+2*Math.PI-photoPoses.find(p=>p.label==='Side'&&!p.mirror).yaw)<1e-6);
  assert.equal(nearestPhoto(.69,.12).label,'Quarter');
  assert.equal(nearestPhoto(-.6,.05).label,'Back quarter');
  assert.equal(nearestPhoto(Math.PI/2,0).label,'Front');
  assert.equal(nearestPhoto(-Math.PI/2,0).label,'Heel');
  for(const yaw of [-12,-2,-1,0,.1,Math.PI,7]){
    assert.equal(nearestPhoto(yaw,1.32).label,'Top');
    assert.equal(nearestPhoto(yaw,-1.32).label,'Sole');
    assert.ok(Math.abs(nearestPhoto(yaw,.22).yaw-yaw)<.51);
  }
});
test('magnification follows two moving fingers, clamps at 5× and resets to center',()=>{
  const a={x:-12,y:43,zoom:1.35},origin={x:10,y:-10},moved={x:25,y:-35};
  const result=magnify(a,10,origin,moved);
  assert.equal(result.zoom,5);
  for(const axis of ['x','y'])assert.ok(Math.abs((moved[axis]-result[axis])/5-(origin[axis]-a[axis])/1.35)<1e-6);
  assert.deepEqual(magnify(result,.2,moved),{x:0,y:0,zoom:1});
  const pan={zoom:5,x:90000,y:-90000};
  limitPan(pan,{w:360,h:250},393,600);
  assert.deepEqual(pan,{zoom:5,x:720,y:-500});
});
test('camera framing keeps all poses in view and increases the front view on a phone',()=>{
  const {mesh:{v}}=fittedExample();
  const frame=(yaw,pitch,w,h)=>frameBounds(projectedBounds(v,yaw,pitch),w,h);
  for(const [w,h] of [[320,236],[393,636],[812,209],[1120,710]]){
    for(const pitch of [-1.57,-.75,0,.34,1.57])for(let a=-3;a<=3;a+=.5){
      const box=frame(a,pitch,w,h);
      assert.ok(box.w<=.94*w&&box.h<=.9*h&&box.w>0&&box.h>0);
    }
  }
  assert.ok(frame(Math.PI/2,.14,393,636).h>480);
  assert.ok(frame(Math.PI/2,.14,393,636).h>1.65*frame(0,0,393,636).h);
});
test('magnified viewport matches an equivalent crop without a large output buffer',()=>{
  const item=fittedExample(),image=(n,x,y,quality)=>{
    const data=new Uint8ClampedArray(4*n*n);
    renderIron(item,n,n,.65,.27,324,data,quality,x,y);return data;
  };
  for(const quality of ['still','raw']){
    const big=image(320,0,0,quality),small=image(96,52,-38,quality);
    let count=0,error=0;
    for(let y=0;y<96;y++)for(let x=0;x<96;x++){
      const i=(y*96+x)*4,j=((y+150)*320+x+60)*4;
      if(small[i+3])count++;
      error+=Math.abs(small[i]-big[j])+Math.abs(small[i+3]-big[j+3]);
    }
    assert.ok(count>3500);assert.ok(error<96*96*.5);
  }
  assert.ok(item.depth.length<=164000);
});
test('background removal preserves enclosed metallic highlights',()=>{
  const frame=new Uint8ClampedArray(5*5*4).fill(255);
  for(let y=1;y<=3;y++)for(let x=1;x<=3;x++){
    if(x===2&&y===2)continue;
    frame.set([151,87,34,255],4*(y*5+x));
  }
  maskSurround(frame,5,5,false);
  assert.equal(frame[3],0);assert.equal(frame[4*12+3],255);
  assert.equal(frame[4*6+3],255);
});
test('cancelling or changing photos cannot reveal stale pixels and failure keeps 3D',async()=>{
  const pending=[],attached=new Set(),classes=new Set(),badge={};
  const port={append:x=>attached.add(x),classList:{add:s=>classes.add(s),remove:s=>classes.delete(s)}};
  const layer=photoLayer(port,badge,()=>{},(crop,signal)=>new Promise((ok,fail)=>pending.push({signal,ok,fail})));
  const image=()=>({width:640,height:512,style:{},setAttribute(){},remove(){attached.delete(this);}});
  const first=layer.load(photoPoses[0]),second=layer.load(photoPoses[2]);
  assert.ok(pending[0].signal.aborted);
  const actual=image(),stale=image();
  pending[1].ok(actual);await second;pending[0].ok(stale);await first;
  layer.show(100,100,180,165);
  assert.equal(stale.width,0);assert.equal(attached.size,1);assert.ok(attached.has(actual));
  assert.equal(badge.textContent,'Photo · Front');assert.ok(classes.has('photographic'));
  layer.hide();assert.ok(!classes.has('photographic'));assert.equal(badge.textContent,'3D');
  await layer.load(photoPoses[2]);assert.equal(pending.length,2);
  const third=layer.load(photoPoses[1]);pending[2].fail(Error('offline'));await third;
  layer.show(100,100,180,165);
  assert.equal(attached.size,0);assert.equal(actual.width,0);assert.match(badge.textContent,/3D · Photo unavailable/);
  const fourth=layer.load(photoPoses[5]);layer.dispose();const last=image();
  pending[3].ok(last);await fourth;assert.equal(last.width,0);assert.equal(attached.size,0);
});

import {roundOutline,fitForefoot} from './dist/forefoot.js';
import {auditIron} from './tools/check-toe.mjs';
import {fitRecord,fitPair,trace} from './tools/fit-toes.mjs';

test('the round-toe revision keeps the prior mesh budget and the detailed boot preserves its smoothness',()=>{
  const before=readFileSync(new URL('./dist/assets/iron-v10.bin',import.meta.url));
  const after=readFileSync(new URL('./dist/assets/iron.bin',import.meta.url));
  const old=auditIron(before),current=auditIron(after);
  const round=readFileSync(new URL('./dist/assets/iron-v11.bin',import.meta.url));
  assert.equal(round.length,before.length);
  const original=auditIron(round);
  assert.equal(original.worstDent,current.worstDent);
  assert.equal(original.worstTurn,current.worstTurn);
  assert.equal(current.sections.length,25);
  assert.ok(old.worstDent>1&&old.worstTurn>20);
  assert.ok(current.worstDent<.15&&current.worstTurn<15);
});

test('the smooth toe preserves left and right offsets and scales with the source',()=>{
  const build=(scale,mirror)=>{
    const plan=Array.from({length:101},(_,i)=>{
      const r=Math.sqrt(i*(100-i))*.34,c=mirror*(3-i*.02);
      return [i*scale,(c-r)*scale,(c+r)*scale];
    });
    const outline=roundOutline(plan);
    assert.equal(outline(0)[1],0);
    assert.ok(outline(.2)[0]*mirror>2);
    const profile=[[55,-21],[70,-19],[85,-14],[95,-9]].map(p=>p.map(v=>v*scale));
    return fitForefoot({outline,profile,tip:100*scale,heel:0,base:()=>0});
  };
  const A=build(1,1),B=build(3,1),C=build(1,-1);
  for(const x of [72,81,95,99,100])for(const side of [-1,1])for(const reach of [x,(x+100)/2,100]){
    const a=A(x,reach,side),b=B(x*3,reach*3,side),c=C(x,reach,-side);
    a.forEach((v,i)=>{
      assert.ok(Math.abs(v*3-b[i])<1e-7);
      assert.ok(Math.abs(v-(i===2?-1:1)*c[i])<1e-7);
    });
  }
  assert.deepEqual(A(100,100,-1),A(100,100,1));
  assert.throws(()=>roundOutline([[0,0,1],[1,0,3],[1,0,4],[4,0,2]]),/Invalid/);
});

test('batch output is a connected open toe with a single tip and responds to width',()=>{
  const side=Array.from({length:801},(_,i)=>[i,i<772?700-Math.sqrt(225*(772-i)):720,746]);
  const sole=w=>Array.from({length:801},(_,i)=>{
    const r=w*Math.sqrt(i*(800-i));
    return [i,500-r,500+r];
  });
  const a=fitPair(side,sole(.34)),b=fitPair(side,sole(.37));
  assert.equal(a.vertices.length,32*41+1);
  assert.equal(a.faces.length,40*63);
  assert.ok(a.dent<.25&&a.turn<15&&a.sideP95<1&&a.soleP95<1);
  const width=m=>m.vertices[40][2]-m.vertices[0][2];
  assert.ok(width(b)>width(a)*1.07);
  const edges=new Map();
  for(const f of a.faces){
    assert.equal(new Set(f).size,3);
    for(let j=0;j<3;j++){
      assert.ok(a.vertices[f[j]]?.every(Number.isFinite));
      const edge=[f[j],f[(j+1)%3]].sort((u,v)=>u-v).join(',');
      edges.set(edge,1+(edges.get(edge)||0));
    }
  }
  assert.ok([...edges.values()].every(n=>n===1||n===2));
  assert.equal([...edges.values()].filter(n=>n===1).length,40+2*32);
  assert.throws(()=>fitPair(side.map(([x])=>[x,550,700]),sole(.34)),/separate upper/);
});

test('reject a cropped close-up and skip unsupported families before decoding',async()=>{
  const size=80,pixels=new Uint8ClampedArray(4*size*size);
  for(let j=3;j<pixels.length;j+=4)pixels[j]=255;
  assert.throws(()=>trace({pixels,size},'sole'),/cropped/);
  await assert.rejects(fitRecord({family:'moc'},()=>assert.fail('unexpected decode')),/template/);
});

import {CORD,FACING,NICKEL,WELT,THROAT,INSET} from './dist/iron-trim.js';
import {aim,closeups} from './dist/iron-views.js';
import {trimPixel,capThread} from './dist/iron-finish.js';

test('each finish is confined to its own triangles and the old boot stays available',()=>{
  const m=fittedExample(),{v,i}=m.mesh,ids=new Set();
  const tag=k=>v[k*12+9]>1?v[k*12+9]:0;
  for(let j=0;j<i.length;j+=3){
    const kind=tag(i[j]);ids.add(kind);
    assert.equal(tag(i[j+1]),kind);
    assert.equal(tag(i[j+2]),kind);
  }
  assert.deepEqual(ids,new Set([0,CORD,FACING,NICKEL,WELT,THROAT,INSET]));
  const old=readFileSync(new URL('./dist/assets/iron-v11.bin',import.meta.url));
  assert.equal(decodeIron(Uint8Array.from(old).buffer).finish,null);
  assert.ok(m.finish.occlusion.some(x=>x>70));
});

test('the close-up materials resolve two yarns, curved reflections and four separate stitch channels',()=>{
  const m=fittedExample().finish;
  const a=new Uint8ClampedArray(4);
  const pixel=(kind,u,v,nx,ny)=>{
    trimPixel(m,a,0,kind,u,v,nx,ny,Math.sqrt(1-nx*nx-ny*ny),1,true);
    return a[0];
  };
  const weave=Array.from({length:70},(_,i)=>pixel(CORD,7,i/70,0,0));
  assert.ok(Math.max(...weave)-Math.min(...weave)>85);
  assert.ok(pixel(NICKEL,.5,1,-.23,-.47)>pixel(NICKEL,.5,1,0,.17)+75);
  function line(d){
    a.fill(180);capThread(m,a,0,d,87);return a[0];
  }
  for(const d of [9,16.3,28.5,36])assert.ok(line(d)<110);
  for(const d of [5,13,22,32,42])assert.ok(line(d)>=178);
});

test('the four close-up frames cover their targets and release the strip buffers',()=>{
  const m=fittedExample(),w=206,h=158,out=new Uint8ClampedArray(w*h*4);
  for(const pose of closeups){
    const size=w*pose[6],{x,y}=aim(pose,size);
    renderIron(m,w,h,pose[1],pose[2],size,out,'still',x,y);
    assert.equal(out[4*((h>>1)*w+(w>>1))+3],255);
    assert.ok(out.filter((c,j)=>j%4===3&&c===255).length>w*h*.65);
    assert.ok(m.depth.byteLength+m.samples.byteLength<=1280*1024);
  }
  assert.ok(m.groups&&m.order);
  releaseIron(m);
  for(const field of ['depth','screen','samples','groups','order','edgeRows'])assert.equal(m[field],null);
});

test('a late high resolution response cannot attach a crop to a closed boot',async t=>{
  const m=fittedExample(),controller=new AbortController();
  m.textures[0]=new Uint8ClampedArray(4);
  t.mock.method(globalThis,'fetch',async()=>{
    controller.abort();releaseIron(m);
    return {ok:false};
  });
  assert.equal(await seamDetail(m,controller.signal),false);
  assert.equal(m.finish.seams,null);
});

import {soleDetail,softenEdges} from './dist/iron.js';
import {motionQuality,motionScale} from './dist/motion-quality.js';
import {rows as seamRows,stitchPath,fold} from './dist/quarter.js';
import {outsoleMap,soleLevel} from './dist/outsole.js';
import {fitOutsole} from './dist/sole-fit.js';
import {inputs as outsoleInputs} from './dist/sole-sources.js';
import {bakeLight} from './tools/bake-light.mjs';

function fixtureSole(size){
  const pixels=new Uint8ClampedArray(4*size*size).fill(240);
  for(let y=size*.1;y<=size*.9;y++){
    const half=size*(y<size*.5?.15:.11)|0;
    for(let x=size/2-half;x<=size/2+half;x++){
      const k=4*(y*size+x);
      const value=Math.abs(x-size/2)<4&&Math.abs(y-size/2)<4?253:52;
      pixels[k]=pixels[k+1]=pixels[k+2]=value;pixels[k+3]=255;
    }
  }
  return pixels;
}
test('outsole padding isolates the background while keeping white stitches inside the silhouette',()=>{
  const chart=outsoleMap(fixtureSole(400),400);
  const {left,top,width}=chart;
  assert.equal(chart.data[(width*(200-top)+(200-left))*4],253);
  assert.equal(chart.data[0],52);
  const mip=soleLevel(chart,7);
  assert.ok(mip.width<width*.4);
  assert.equal(soleLevel(chart,7),mip);
  assert.equal(mip.data[0],52);
  assert.throws(()=>outsoleMap(new Uint8ClampedArray(400*400*4).fill(120),400),/cropped/);
  const fit=fitOutsole(chart,s=>-.05*Math.cos(s*4));
  assert.ok(fit.mesh.v.every(Number.isFinite));
  assert.ok(fit.mesh.i.every(i=>12*i<fit.mesh.v.length));
  const frame=new Uint8ClampedArray(320*320*4);
  renderIron(fit,320,320,Math.PI/2,-Math.PI/2,170,frame);
  assert.ok(frame[4*(160*320+160)]>210);
});
test('the outsole pilot uses each listing’s paired URLs and excludes the known invalid view',()=>{
  const pilot=JSON.parse(readFileSync(new URL('./tools/toe-pilot.json',import.meta.url)));
  assert.deepEqual(outsoleInputs.map(r=>r.id),['8111','8085','3345','875']);
  for(const row of outsoleInputs){
    const record=pilot.find(p=>p.id===row.id);
    assert.equal(record.side.url,row.side);assert.equal(record.sole.url,row.sole);
  }
  assert.equal(new Set(pilot.filter(r=>r.id!=='9422').map(r=>r.sole.sha256)).size,3);
});
test('motion adjusts after sustained frame drops, ignores an isolated hitch and recovers gradually',()=>{
  const quality=motionQuality('unknown');let t=0;
  const run=(n,dt)=>{for(let i=0;i<n;i++)quality.observe(t+=dt);};
  assert.equal(quality.mode,'auto');assert.equal(quality.tier,2);
  run(10,16);run(1,190);run(30,16);
  assert.equal(quality.tier,2);
  quality.pause();run(1,3000);run(12,42);
  assert.equal(quality.tier,1);
  run(10,42);assert.equal(quality.tier,1);
  run(23,42);assert.equal(quality.tier,0);
  run(55,16);assert.equal(quality.tier,0);
  run(370,16);assert.equal(quality.tier,2);
  quality.set('high');run(180,55);assert.equal(quality.tier,2);
  quality.set('smooth');run(350,16);assert.equal(quality.tier,0);
  for(const area of [320*290,390*650,2024*1200]){
    for(const gpu of [false,true]){
      assert.ok(motionScale(area,3,2,gpu)>motionScale(area,3,0,gpu));
      assert.ok(area*motionScale(area,3,2,gpu)**2<=(gpu?1650001:355001));
    }
    assert.equal(motionScale(area,3,0,true,true),motionScale(area,3,2,true,true));
  }
});
test('silhouette coverage never drags transparent black through a thin light edge',()=>{
  const n=18,pixels=new Uint8ClampedArray(n*n*4);
  for(let y=1;y<n-1;y++)pixels.set([231,187,119,255],4*(n*y+Math.ceil(y*.5)));
  softenEdges({},pixels,n,n);
  let soft=0;
  for(let i=0;i<pixels.length;i+=4){
    if(!pixels[i+3])continue;
    if(pixels[i+3]<255)soft++;
    assert.deepEqual(Array.from(pixels.slice(i,i+3)),[231,187,119]);
  }
  assert.ok(soft>28);
});
test('both stitch paths turn around the lowest eyelet and stay inside the folded edge',()=>{
  const m=fittedExample(),v=m.mesh.v;
  for(const [j,row] of seamRows.entries()){
    const path=stitchPath(row);
    assert.ok(path.every(([x,y])=>x>5&&x<94&&y>6));
    assert.ok(path.at(-1)[0]>85&&path.at(-1)[1]<20);
    for(let k=1;k<path.length;k++)assert.ok(path[k][2]>path[k-1][2]);
    if(!j)assert.ok(path.at(-1)[0]-path[0][0]>72);
  }
  for(const sign of [-1,1]){
    let count=0;
    for(let j=0;j<v.length;j+=12)if(v[j+9]===FACING&&v[j+2]*sign>0&&v[j+10]===fold)count++;
    assert.equal(count,14);
  }
  for(let x=0;x<416;x++)assert.equal(m.finish.quarter[x*2],0);
});
test('the 140 rim stations meet the outer leather without cracks and the front has no pinholes',()=>{
  const m=fittedExample(),{v}=m.mesh;
  const seen=new Map();
  for(let j=0;j<v.length;j+=12){
    const id=v.slice(j,j+3).join(',');
    seen.set(id,(seen.get(id)||0)+1);
  }
  let shared=0;
  for(let j=0;j<v.length;j+=12)if(v[j+6]===116&&v[j+7]===63&&v[j+8]===43){
    assert.ok(seen.get(v.slice(j,j+3).join(','))>=2);shared++;
  }
  assert.equal(shared,140);
  const w=430,h=360,out=new Uint8ClampedArray(4*w*h);
  for(const yaw of [1.42,1.516,1.66]){
    renderIron(m,w,h,yaw,.34,306,out);
    for(let x=190;x<=240;x++){
      let started=false;
      for(let y=0;y<=127;y++){
        const a=out[(y*w+x)*4+3];
        if(started)assert.equal(a,255);
        if(a===255)started=true;
      }
      assert.ok(started);
    }
  }
});
test('the ambient map is regenerated from the current geometry and fits one byte per vertex',()=>{
  const m=fittedExample(),bytes=readFileSync(new URL('./dist/assets/iron-light.bin',import.meta.url));
  assert.equal(bytes.length,m.mesh.v.length/12);
  assert.ok(bytes.equals(new Uint8Array(bakeLight(m.mesh).buffer)));
  assert.ok(bytes.some(b=>b<190)&&bytes.some(b=>b>248));
});

import {removeMatte} from './dist/studio-light.js';
test('the upper matte filter leaves a bright enclosed thread intact at every zoom',()=>{
  const n=9,pixels=new Uint8ClampedArray(n*n*4).fill(255);
  for(let x=1;x<n-1;x++)for(let y=1;y<n-1;y++){
    if(y!==5||x<3||x>5)pixels.set([116,55,41,255],(n*y+x)*4);
  }
  removeMatte(pixels,n);
  assert.deepEqual(Array.from(pixels.slice(0,4)),[0,0,0,0]);
  assert.equal(pixels[(5*n+4)*4],255);assert.equal(pixels[(5*n+4)*4+3],255);
});

import {contour} from './dist/silhouette.js';
test('fractional collar movement changes coverage even before a whole pixel is crossed',()=>{
  const w=19,h=16;
  const model={mesh:{i:new Uint16Array([0,1,2,1,3,2])},screen:new Float32Array(4*12)};
  function sample(y){
    const img=new Uint8ClampedArray(w*h*4);
    for(let i=0;i<4;i++){
      model.screen[12*i]=i%2?16:3;
      model.screen[12*i+1]=i<2?y:13;
    }
    for(let j=5;j<13;j++)for(let x=3;x<16;x++)img.set([95,54,32,255],4*(w*j+x));
    softenEdges(model,img,w,h);contour(model,img,w,h);
    const k=4*(w*5+9);
    assert.equal(img[k],95);
    return img[k+3];
  }
  assert.ok(sample(5.1)>sample(5.23)+28);
  assert.ok(sample(5.23)>sample(5.4)+36);
});


test('the lip turns down on each facing and leaves the raised tongue clear above the laces',()=>{
  const {mesh:{v},frontUV}=fittedExample();
  let top=0,left=0,right=0,face=0;
  for(let j=0;j<v.length;j+=12){
    const x=642-550*v[j],y=703+550*v[j+1],z=550*v[j+2]+16;
    if(x<430)continue;
    if(v[j+6]===116&&v[j+7]===63&&v[j+8]===43){
      if(Math.abs(z)<31){
        assert.ok(y<444&&x>455&&x<490,'a leather band crosses the opening');
        top++;
      }else if(Math.abs(z)<47&&y>477){
        if(z<0)left++;else right++;
      }
    }
    if(Math.abs(z)<26&&y>=436&&y<480&&x>475&&v[j+9]===0&&frontUV[j/4]>.65){
      assert.ok(x<517);face++;
    }
  }
  assert.ok(top>=7&&left&&right&&face>4);
});

import {fits,hasFit,blackQuarter} from './dist/boot-fits.js';
import {loadFitted} from './dist/iron.js';
import {movingFinish} from './dist/iron-finish.js';
import {measureRound} from './tools/measure-round.mjs';

const plainAssets=name=>readFileSync(new URL('./dist/assets/black'+name+'.bin',import.meta.url));
const blackExample=()=>decodeIron(Uint8Array.from(plainAssets('')).buffer,false,'black');
const plainInputs=JSON.parse(readFileSync(new URL('./tools/plain-anchors.json',import.meta.url)));

test('the 3345 binary and visibility map rebuild byte for byte from their own measurements',()=>{
  const fit=JSON.parse(readFileSync(new URL('./tools/black-fit.json',import.meta.url)));
  const raw=buildIron(fit);
  assert.ok(plainAssets('').equals(new Uint8Array(raw)));
  const m=decodeIron(raw,false,'black'),{v,i}=m.mesh;
  assert.ok(m.plain&&m.finish.plain&&m.spec.sku===plainInputs.sku);
  assert.deepEqual(m.spec.frame.mounts,[...plainInputs.hooks,...plainInputs.eyes]);
  assert.ok(i.every(idx=>idx*12<v.length)&&v.every(Number.isFinite));
  assert.ok(m.rear.every(Number.isFinite)&&m.frontUV.every(Number.isFinite));
  assert.ok(v.length/12<65536&&i.length/3<65536);
  assert.equal(plainAssets('-light').length,v.length/12);
  assert.ok(plainAssets('-light').equals(new Uint8Array(bakeLight(m.mesh).buffer)));
});
test('wrong construction and invalid landmark order fail before fitting a plain boot',()=>{
  const source={size:1200};
  for(const variant of [{style:'cap'},{family:'moc'},{hooks:[]},{eyes:[...plainInputs.eyes].reverse()},
    {heelBand:[[0,1,2],[0,3,4]]},{tongue:[NaN,12]}]){
    assert.throws(()=>measureRound(source,source,{...plainInputs,...variant}),/Review/);
  }
});
test('a late 3345 load and an 8111 load cannot exchange meshes, visibility or moving finishes',async()=>{
  const before=globalThis.fetch;
  const requests=[];
  let next;
  try{
    globalThis.fetch=async url=>{
      const path=new URL(url).pathname;
      requests.push(path.split('/').pop());
      if(path.endsWith('/black.bin'))await new Promise(resolve=>{next=resolve;});
      const data=readFileSync(path);
      return {ok:true,arrayBuffer:async()=>Uint8Array.from(data).buffer};
    };
    const loading=loadFitted('black'),iron=await loadFitted('iron');
    next();
    const black=await loading;
    assert.deepEqual(requests,['black.bin','iron.bin','iron-light.bin','black-light.bin']);
    assert.equal(black.spec.id,'black');assert.equal(iron.spec.id,'iron');
    assert.equal(black.light.length,black.mesh.v.length/12);
    assert.equal(iron.light.length,iron.mesh.v.length/12);
    const first=movingFinish(iron.finish),second=movingFinish(black.finish);
    assert.notEqual(first.braid,second.braid);assert.notEqual(first.nickel,second.nickel);
    assert.equal(movingFinish(iron.finish).nickel,first.nickel);
    assert.equal(movingFinish(black.finish).braid,second.braid);
    assert.ok(second.plain&&!first.plain);
    await assert.rejects(loadFitted('black',true),/Unknown/);
    await assert.rejects(loadFitted('other'),/Unknown/);
    assert.ok(!hasFit('constructor')&&!hasFit(null));
  }finally{globalThis.fetch=before;}
});
test('the 3345 front quarter is used for comparison only, never as a material',async()=>{
  const {gallery,photos,poses,inspectionPhoto}=fits.black;
  assert.equal(new Set(gallery).size,8);
  assert.deepEqual(photos.map(p=>p[0]).sort(),[0,1,2,3,4,5,6,7]);
  assert.equal(blackQuarter.source,gallery[plainInputs.holdout]);
  assert.ok(poses.every(p=>gallery.includes(p.crop.source)&&!p.mirror));
  assert.equal(inspectionPhoto('hardware',true,2,.2,3)[0],6);
  assert.equal(inspectionPhoto('eyelet',true,2,.3,2)[0],2);
  assert.equal(inspectionPhoto('tread',true,2,-1.4,3)[0],4);
  const before=globalThis.fetch,seen=[],m=blackExample(),abort=new AbortController();
  try{
    globalThis.fetch=async url=>{seen.push(String(url));return {ok:false};};
    m.textures[0]=new Uint8ClampedArray(4);
    await finishIron(m,()=>{},abort.signal);
    await seamDetail(m,abort.signal);
    await soleDetail(m,abort.signal);
    m.textures[0]=null;
    await finishIron(m,()=>{},abort.signal,false,[0]);
    assert.deepEqual(new Set(seen.map(url=>url.replace('2400x2400','1200x1200'))),
      new Set([0,3,4,5,7].map(i=>gallery[i])));
    abort.abort();
    releaseIron(m);
    assert.ok(m.textures.every(t=>t===null));
  }finally{globalThis.fetch=before;}
});
test('sparse photo snapping uses genuine SKU poses and leaves unsupported angles in 3D',()=>{
  const poses=fits.black.poses;
  for(const pose of poses){
    const yaw=(pose.yaw??1.4)+2*Math.PI;
    const p=nearestPhoto(yaw,pose.pitch,poses);
    assert.equal(p.crop,pose.crop);assert.ok(Math.abs(p.yaw-yaw)<.00001);
  }
  for(const [a,p] of [[0,.02],[1.515,.245],[-1.61,.112],[0,Math.PI/2]]){
    assert.equal(nearestPhoto(a,p,poses),null);
  }
  assert.equal(nearestPhoto(0,.02).label,'Side');
});
test('3345 still renders with partial edge coverage in every preset without the original images',()=>{
  const m=blackExample(),w=219,h=247,frame=new Uint8ClampedArray(w*h*4);
  for(const [yaw,pitch] of [[2.437,.029],[Math.PI,.022],[1.515,.245],[-1.61,.112],[0,Math.PI/2],[0,-Math.PI/2]]){
    const b=frameBounds(projectedBounds(m.mesh.v,yaw,pitch),w,h);
    renderIron(m,w,h,yaw,pitch,b.scale,frame,'still',b.x,b.y);
    let edge=0,solid=0;
    for(let i=3;i<frame.length;i+=4){
      if(frame[i]===255)solid++;
      else if(frame[i]>0)edge++;
    }
    assert.ok(edge>45&&solid>5000);
    assert.equal(frame[3],0);
  }
});
test('the 3345 has an exposed brown edge at the end of its black facing in both quality paths',()=>{
  const model=blackExample();
  for(const material of [model.finish,movingFinish(model.finish)]){
    const pixel=u=>{
      const rgb=new Uint8ClampedArray(4);
      trimPixel(material,rgb,0,FACING,u,.4,0,-.3,.954,1,material===model.finish);
      return rgb;
    };
    const cut=pixel(702),black=pixel(675);
    assert.ok(cut[0]>cut[1]+29&&cut[0]>black[0]+50);
    assert.ok(Math.abs(black[0]-black[1])<6);
  }
});

import {facingChecks} from './tools/check-facing.mjs';
import {inspecting} from './dist/iron-views.js';
test('portrait closeups below 1.4× still select the intended reference until a reset or turn',()=>{
  const {views,inspectionPhoto}=fits.black,pose=views.find(([key])=>key==='facing');
  const [view,yaw,pitch]=pose;
  const photo=(angle,zoom)=>inspectionPhoto(view,inspecting(pose,zoom,angle,pitch),angle,pitch,zoom)[0];
  assert.equal(photo(yaw,1.2),8);
  assert.notEqual(photo(yaw,1),8);
  assert.notEqual(photo(yaw+1,1.2),8);
  assert.equal(inspecting(null,2,yaw,pitch),false);
});
test('3345 leather returns around the lowest eyelet across four registered projections',()=>{
  const m=blackExample(),results=facingChecks(m);
  const limits={'Berlin front':3,'Berlin side':8,'US side':2.5,'Heddels front':4.2};
  assert.deepEqual(results.map(c=>c.view).sort(),Object.keys(limits).sort());
  for(const {view,points,meanPx,worstPx,spacing} of results){
    assert.ok(points>=8&&meanPx<limits[view]&&worstPx<limits[view]*3&&spacing<.1,view);
  }
  assert.throws(()=>facingChecks(m,{sku:'8111',checks:[]}),/SKU/);
});
test('3345 short nap is a fixed tile restricted to the inside of the tongue',()=>{
  const m=blackExample(),{nap,uv}=m.finish,{v}=m.mesh;
  assert.equal(nap.length,256*256);
  assert.equal(nap,blackExample().finish.nap);
  assert.ok(nap.some(k=>k<80)&&nap.some(k=>k>192));
  let count=0;
  for(let i=0;i<v.length/12;i++){
    if(!uv[i*4+2])continue;
    assert.equal(uv[i*4+2],1);
    assert.equal(v[i*12+9],0);
    const x=642-v[i*12]*550,y=703+v[i*12+1]*550,z=v[i*12+2]*550;
    assert.ok(x>455&&x<552&&y<655&&Math.abs(z+16)<68);
    assert.equal(m.rear[i*3]+m.frontUV[i*3],0);
    count++;
  }
  assert.ok(count>300&&count<380);
  const cap=readFileSync(new URL('./dist/assets/iron.bin',import.meta.url));
  assert.equal(decodeIron(Uint8Array.from(cap).buffer).finish.nap,null);
});
test('tied references stay separate from the original four fit poses',()=>{
  const {details,poses,views,references,inspectionPhoto,gallery}=fits.black;
  assert.equal(references.length,2);
  for(const [key] of details)assert.ok(views.some(view=>view[0]===key));
  for(const r of references){
    const [,yaw,pitch]=views.find(v=>v[0]===r.view);
    const [index,x,y,scale]=inspectionPhoto(r.view,true,yaw,pitch,3);
    assert.ok(index>=gallery.length&&x>0&&x<1&&y>0&&y<1&&scale<=6);
    assert.ok(r.credit&&r.pair&&!gallery.includes(r.source)&&poses.every(p=>p.crop.source!==r.source));
    assert.ok(inspectionPhoto(r.view,false,yaw,pitch,3)[0]<gallery.length);
  }
  assert.equal(fits.iron.references,undefined);
  const opts={size:1200};
  for(const patch of [{facing:[[.4,0,1,2]]},{tongueBack:'guess'}])
    assert.throws(()=>measureRound(opts,opts,{...plainInputs,...patch}),/Review/);
});
test('both lower facings sit above the vamp with continuous contact shading',()=>{
  const {mesh:{v,i},finish:{uv}}=blackExample();
  const flanks=[0,0];
  let fade=0;
  for(let j=0;j<v.length;j+=12){
    if(v[j+9]!==FACING)continue;
    const ao=uv[j/3+3],x=v[j],y=v[j+1],z=v[j+2];
    if(ao>0&&ao<1)fade++;
    if(v[j+10]!==700||v[j+11]<.28||v[j+11]>.77)continue;
    // Cast a lateral ray from the fold to catch the vamp breaking
    // through a facing, even when its projected boundary looks correct.
    for(let t=0;t<i.length;t+=3){
      const a=12*i[t],b=12*i[t+1],c=12*i[t+2];
      if(v[a+9]<0||v[a+9]>1)continue;
      const u=v[b]-v[a],w=v[b+1]-v[a+1],s=v[c]-v[a],h=v[c+1]-v[a+1];
      const d=u*h-w*s;if(Math.abs(d)<1e-10)continue;
      const f=((x-v[a])*h-(y-v[a+1])*s)/d,g=((y-v[a+1])*u-(x-v[a])*w)/d;
      if(f<0||g<0||f+g>1)continue;
      const depth=(1-f-g)*v[a+2]+f*v[b+2]+g*v[c+2];
      assert.ok((z-depth)*Math.sign(z)>0,'Vamp crosses the fold');
    }
    flanks[Number(z>0)]++;
  }
  assert.ok(fade>20&&flanks.every(n=>n>=5));
});

import {photoTour,destination as snapDestination,targetAtAngle} from './dist/photo-tour.js';
import {sources as seriesSources} from './tools/fit-series.mjs';

test('the two added Blacksmiths are independent measured products outside the resale sample',()=>{
  const a=fits.copper,b=fits.briar;
  assert.equal(a.sku,'3343');assert.equal(b.sku,'3340');
  assert.notDeepEqual(a.frame.mounts,b.frame.mounts);
  assert.notDeepEqual(a.frame.tint,b.frame.tint);
  const assets=(id,suffix='')=>readFileSync(new URL('./dist/assets/'+id+suffix+'.bin',import.meta.url));
  assert.ok(!assets(a.id).equals(assets(b.id)));
  for(const spec of [a,b]){
    assert.ok(!boots.some(r=>r.id===spec.id));
    const model=decodeIron(Uint8Array.from(assets(spec.id)).buffer,false,spec.id);
    const {mesh,plain,finish}=model;
    assert.ok(plain&&finish.plain&&!finish.nap);
    assert.equal(assets(spec.id,'-light').length,mesh.v.length/12);
    assert.equal(spec.frame.mounts.length,7);
    assert.ok(mesh.v.every(Number.isFinite)&&mesh.i.every(i=>12*i<mesh.v.length));
    assert.equal(spec.frame.sku,spec.sku);
    assert.ok(spec.gallery.every(u=>u.includes('RW0'+spec.sku)));
    assert.ok([spec.rear,spec.front,spec.grain].every(u=>spec.gallery.includes(u)&&u!==spec.gallery[2]));
    assert.deepEqual(spec.photos.map(p=>p[0]).sort(),[0,1,2,3,4,5,6,7]);
    const html=spec.gallery.map(q=>'<img src="'+q.replaceAll('&','&amp;')+'">').join('');
    assert.deepEqual(seriesSources(html+html,spec.sku),spec.gallery);
    assert.throws(()=>seriesSources(html,'3345'),/gallery/);
    assert.throws(()=>seriesSources(html.replace('_N6_','_N2_'),spec.sku),/gallery/);
    const frame=frameBounds(projectedBounds(mesh.v,-.568,-.012),320,250);
    const pixels=new Uint8ClampedArray(320*250*4);
    renderIron(model,320,250,-.568,-.012,frame.scale,pixels,'still',frame.x,frame.y);
    assert.ok(pixels.filter((v,k)=>k%4===3&&v===255).length>20000);
  }
});
test('every full and zoomed destination is selectable without spinning backwards across the wrap',()=>{
  for(const spec of Object.values(fits)){
    const tour=photoTour(spec);
    assert.ok(tour.length>=19&&tour.filter(t=>t.crop.detail).length>=12);
    assert.equal(new Set(tour.map(t=>t.key)).size,tour.length);
    for(const t of tour){
      const {box,source,format=[1200,1200]}=t.crop,[x,y,w,h]=box;
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=format[0]&&y+h<=format[1],spec.id+' '+t.key);
      if(t.crop.detail)assert.equal(w,h);
      if(spec.frame&&!spec.gallery.includes(source))assert.ok(t.pair&&t.credit&&source.includes(spec.sku));
      const yaw=(t.yaw??.17)+Math.PI*8;
      const selected=targetAtAngle(t,yaw);
      const released=snapDestination(tour,yaw,t.pitch,{zoom:t.crop.detail?2.35:1},null,t.key);
      assert.equal(released.crop,selected.crop);
      assert.ok(Math.abs(selected.yaw-yaw)<1e-6);
      if(t.focus)assert.equal(selected.focus[1],selected.yaw);
    }
  }
});
test('back quarter, heel stitching and sole inspections each have a live photo match',()=>{
  for(const f of Object.values(fits)){
    const tour=photoTour(f);
    const rear=tour.find(t=>t.key==='back-quarter');
    assert.equal(snapDestination(tour,rear.yaw,rear.pitch).key,'back-quarter');
    assert.equal(rear.crop.source,f.gallery[3]);
    // Two details now share each source camera. Zoom and center must
    // distinguish them without inventing different capture angles.
    for(const key of ['heel-seam','heel-stack','tread','mark']){
      const t=tour.find(t=>t.key===key);
      const a=aim(t.focus,400);
      const selected=snapDestination(tour,t.yaw,t.pitch,{zoom:2,x:a.x*2,y:a.y*2},{scale:400,x:0,y:0});
      assert.equal(selected.key,key);
    }
    assert.equal(snapDestination(tour,1.1,-Math.PI/2).key,'sole');
    for(const key of ['front','heel','toe','hardware','eyelet','braid','welt'])
      assert.ok(tour.some(t=>t.key===key));
    if(f.frame)assert.ok(tour.every(t=>!t.mirror));
    assert.equal(snapDestination([],0,0),null);
  }
});
test('photo close-ups preserve the original aspect, permit zooming and clear the shadow override',async()=>{
  const port={clientWidth:360,clientHeight:420,append(){},classList:new Set()};
  port.classList.remove=port.classList.delete;
  const img={style:{},width:450,height:450,remove(){},setAttribute(){}},badge={};
  const layer=photoLayer(port,badge,()=>{},async()=>img);
  const target=photoTour(fits.briar).find(t=>t.key==='heel-seam');
  target.start={zoom:2,x:0,y:0};
  await layer.load(target);
  layer.show(120,160,720,420,target.start);
  const base=parseFloat(img.style.width);
  assert.ok(base>340&&base<=360&&img.style.width===img.style.height);
  assert.equal(badge.textContent,'Photo · Heel seam');
  assert.ok(port.classList.has('macroPhoto'));
  layer.show(120,160,720,420,{zoom:3,x:15,y:20});
  assert.equal(parseFloat(img.style.width),base*1.5);
  layer.dispose();assert.equal(port.classList.size,0);
});

import {arrange,manualLayout,shelfRows,swapSlots as swapPairs} from './dist/collections.js';
import {backstayArc,registerCounter} from './dist/iron-heel.js';
import {detailProjection} from './dist/photo-tour.js';

test('a direct touch drag carries the boot across the rack and onto a list immediately',()=>{
  for(const touch of [true,false]){
    const g=gesture(touch,130,107,120);
    assert.equal(decide(g,131,110,135,'product'),'pending');
    assert.equal(decide(g,131,143,152,'product'),'carry');
    assert.equal(decide(g,212,700,301,'product'),'carry');
  }
});
test('manual swaps survive reload, leave other slots and sale metrics alone, and permit ranked sort',()=>{
  const state=bootDefaults(),before=moveTo(emptyLists(),'black','wish');
  const rows=c=>shelfRows(bootSort(state,c),state,c);
  const all=c=>rows(c).flatMap(g=>g.items.map(r=>r.id));
  const prior=all(before),order=swapPairs(prior,prior[0],prior[1]);
  const within=arrange(state,before,prior[0],prior[1]);
  assert.deepEqual(all(within),order);assert.equal(manualLayout(state,within).mixed,false);
  const last=prior.at(-1),after=arrange(state,within,order[0],last);
  assert.ok(rows(after).every(g=>g.title.startsWith('Shelf ')));
  assert.deepEqual(after.saved,before.saved);
  assert.deepEqual(all(after),swapPairs(order,order[0],last));
  assert.deepEqual(all(before),prior);
  assert.deepEqual(readLists(JSON.stringify(after)),after);
  assert.deepEqual(all({...after,layout:{...after.layout,active:false}}),prior);
  assert.equal(readLists(JSON.stringify({...after,layout:{...after.layout,order:prior.map(()=>last)}})).layout,undefined);
  const filter={...state,color:'Brown'};
  const row=bootSort(filter,after);
  assert.deepEqual(row.map(r=>r.id),all(after).filter(id=>boots.find(r=>r.id===id).color==='Brown'));
  assert.deepEqual(arrange({...state,group:'list'},before,'iron','black').saved,{black:'wish',iron:'wish'});
});
test('the two heel charts meet at the 8111 thread and the plain boot stay fans out',()=>{
  const left=registerCounter(276,707,68,.6),right=registerCounter(276,707,-106,.6);
  assert.equal(276+left.u,283);assert.equal(707+left.v,705);
  assert.ok(Math.abs(481.5+left.row-482)<1);
  assert.ok(Math.abs(481.5+right.row-490)<1);
  assert.ok(left.weight>.35&&left.weight<.9);
  assert.equal(registerCounter(276,831,68,.6),undefined);
  const widths=[510,650,715,845].map(backstayArc);
  assert.ok(widths.every((w,i)=>!i||w>widths[i-1])&&widths[3]>2.4*widths[0]);
});
test('forefoot mini-lugs share shallow relief and the underside stays textured on every fit',()=>{
  for(const id of Object.keys(fits)){
    const bytes=readFileSync(new URL('./dist/assets/'+id+'.bin',import.meta.url));
    const {mesh:{v}}=decodeIron(Uint8Array.from(bytes).buffer,false,id);
    const pads=[];
    for(let j=0;j<v.length;j+=12)if(Math.abs(v[j+9]+.9)<.02&&642-550*v[j]>515)pads.push(703+550*v[j+1]);
    assert.ok(pads.length>1200);
    assert.ok(Math.max(...pads)<976&&Math.max(...pads)>960);
  }
});
test('a held macro uses its original camera and scales with the same zoom and pan as its photo',()=>{
  const view={zoom:1,x:0,y:0},vertices=fittedExample().mesh.v;
  for(const spec of Object.values(fits)){
    const tour=photoTour(spec);
    for(const entry of tour.filter(t=>t.crop.detail)){
      const target=targetAtAngle(entry,1.23);
      target.start={...view};
      const normal=detailProjection(target,vertices,view,390,612);
      assert.ok(Object.values(normal).every(Number.isFinite));
      const zoom=detailProjection(target,vertices,{zoom:2,x:12,y:-18},390,612);
      assert.ok(Math.abs(zoom.size/normal.size-2)<1e-6);
      assert.ok(Math.abs(zoom.x-2*normal.x-12)<.001&&Math.abs(zoom.y-2*normal.y+18)<.001);
      if(entry.key==='heel-seam'){
        const parent=tour.find(t=>t.key==='back-quarter');
        assert.equal(normal.yaw,parent.yaw);assert.equal(normal.pitch,parent.pitch);
      }
    }
  }
});

test('gray studio strips on either edge do not enter the arch or its mip levels',()=>{
  const pixels=fixtureSole(400);
  for(let y=225;y<255;y++)for(let x=151;x<156;x++)
    for(const u of [x,400-x])pixels.set([163,164,165,255],4*(y*400+u));
  for(const x of [155,245])pixels.set([173,158,152,255],4*(240*400+x));
  for(let x=151;x<156;x++)pixels.set([240,210,153,255],4*(260*400+x));
  const map=outsoleMap(pixels,400);
  assert.equal(map.rows.find(row=>row[0]===260)[1],151);
  assert.deepEqual(map.rows.find(row=>row[0]===240).slice(1,3),[156,244]);
  assert.equal(map.data[4*((200-map.top)*map.width+200-map.left)],253);
  for(const m of [map,soleLevel(map,4)]){
    const y=Math.floor(240*m.scale*3-m.top);
    for(let x=0;x<m.width;x++)assert.equal(m.data[4*(y*m.width+x)],52);
  }
});

test('the lower lace meets the upper from either flank and a steep underside view',()=>{
  const w=440,h=344,pixels=new Uint8ClampedArray(w*h*4);
  for(const id of ['iron','black','copper','briar']){
    const bytes=readFileSync(new URL('./dist/assets/'+id+'.bin',import.meta.url));
    const m=decodeIron(Uint8Array.from(bytes).buffer,false,id);
    for(const [a,p,z,point,start] of [[2.4,-.17,2.1,[779,750,-13],110],[.74,-.18,2.1,[779,750,-13],132],[2.11,-.48,1.72,[780,743,-16],145]]){
      const {x,y}=aim(['',a,p,...point],z*w);
      for(const quality of ['still','motion']){
        pixels.fill(0);
        renderIron(m,w,h,a,p,z*w,pixels,quality,x,y);
        // Skip sky above the lace. Once it starts, no background
        // should be visible between that edge and the vamp.
        for(let col=150;col<290;col++){
          let entered=false;
          for(let row=start;row<=220;row++){
            if(pixels[4*(row*w+col)+3])entered=true;
            else if(entered)assert.fail([id,quality,a,col,row].join(' '));
          }
          assert.ok(entered);
        }
      }
    }
  }
});

test('a three-view boot uses its sole color without stretching side graphics across the bottom',()=>{
  const m=buildBoot(block(125,[122,73,30]),block(45,[80,30,45]));
  assert.deepEqual(m.photo.sole,[122,73,30]);
  const w=160,frame=new Uint8ClampedArray(w*w*4);
  m.photo.crop.fill(255);
  raster(m,w,w,0,-Math.PI/2,116,frame);
  const k=4*(80*w+80);
  assert.equal(frame[k+3],255);
  assert.ok(frame[k]>frame[k+1]&&frame[k+1]>frame[k+2]&&frame[k]<122);
});
