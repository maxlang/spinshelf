import assert from 'node:assert/strict';
import test from 'node:test';
import {gesture,viewerGesture,decide} from './dist/gestures.js';
import {photoLayer,photoViewport,detailWindow,clampPhotoView} from './dist/iron-snap.js';
import {magnify} from './dist/inspection.js';

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);

test('a photo drag resumes rotation after a tap threshold or a stationary comparison hold',()=>{
  for(const touch of [false,true])for(const held of [false,true]){
    const g=gesture(touch,100,200,0),slop=touch?9:5;
    if(held)g.mode='carry';
    assert.equal(viewerGesture(g,100+slop-1,200,500,{photo:true}),held?'carry':'pending');
    assert.equal(viewerGesture(g,100+slop+1,200,510,{photo:true}),'turn');
    assert.equal(viewerGesture(g,100,200,520,{photo:false,pan:true}),'turn');
  }
  // A photo peek may become a turn; carrying a shelf item still owns
  // its gesture so an existing drag/drop cannot turn into scrolling.
  const shelf=gesture(true,100,200,0);shelf.mode='carry';
  assert.equal(decide(shelf,180,200,500,'shelf'),'carry');
});

test('one finger pans only when explicitly selected, with the same choice for 3D and photos',()=>{
  for(const photo of [false,true]){
    const turn=gesture(true,100,200,0),pan=gesture(true,100,200,0);
    assert.equal(viewerGesture(turn,130,205,60,{photo}),'turn');
    assert.equal(viewerGesture(pan,130,205,60,{photo,pan:true}),'pan');
  }
  const held=gesture(false,0,0,0);held.mode='carry';
  assert.equal(viewerGesture(held,12,0,500,{photo:true,pan:true}),'pan');
});

test('reference photos use an independent framed image window and clear a prior macro clip',async()=>{
  const classes=new Set(),properties=new Map(),badge={};
  const port={clientWidth:390,clientHeight:557,append(){},
    style:{setProperty:(name,value)=>properties.set(name,value)},
    classList:{add:name=>classes.add(name),remove:name=>classes.delete(name)}};
  const image=()=>({width:600,height:400,style:{},setAttribute(){},remove(){}});
  let displayed;
  const layer=photoLayer(port,badge,()=>{},async()=>displayed=image());
  const macro={label:'Detail',presentation:'aligned',yaw:0,pitch:0,
    crop:{detail:true},start:{zoom:2,x:20,y:30}};
  await layer.load(macro);layer.show(195,278.5,350,450,macro.start);
  assert.match(properties.get('--detail-window'),/^inset/);
  const reference={label:'Pair',presentation:'reference',pair:'Tied',crop:{scene:true},
    start:{zoom:1,x:0,y:0}};
  await layer.load(reference);layer.show(120,210,140,800,reference.start);
  assert.equal(properties.get('--detail-window'),'none');
  assert.ok(classes.has('referencePhoto')&&!classes.has('macroPhoto'));
  assert.equal(badge.textContent,'Photo · Pair · Tied');
  const width=parseFloat(displayed.style.width),height=parseFloat(displayed.style.height);
  assert.ok(width<390&&height<557);
  assert.equal(width/height,1.5);
  assert.match(displayed.style.transform,/translate3d\(195px,260.5px,0\)/);
  layer.show(120,210,140,800,{zoom:2,x:25,y:-10});
  assert.equal(parseFloat(displayed.style.width),width*2);
  assert.match(displayed.style.transform,/translate3d\(220px,250.5px,0\)/);
  layer.hide();
  assert.equal(classes.size,0);assert.equal(properties.get('--detail-window'),'none');
});

test('zoom keeps the photographed point under the pointer at the reference card origin',async()=>{
  const port={clientWidth:390,clientHeight:557,append(){},style:{setProperty(){}},
    classList:{add(){},remove(){}}};
  let image;
  const layer=photoLayer(port,{},()=>{},async crop=>image={width:600*crop.aspect,height:600,
    style:{},setAttribute(){},remove(){}});
  for(const aspect of [.5,1,1.8]){
    const shot={label:'Reference',presentation:'reference',crop:{aspect},start:{zoom:1,x:0,y:0}};
    await layer.load(shot);layer.show(0,0,0,0,shot.start);
    const viewport=photoViewport(shot,port.clientWidth,port.clientHeight);
    const center=()=>image.style.transform.match(/translate3d\(([-\d.]+)px,([-\d.]+)px,0\)/).slice(1).map(Number);
    const [baseX,baseY]=center(),baseWidth=parseFloat(image.style.width),baseHeight=parseFloat(image.style.height);
    const pointer={x:baseX+12,y:baseY-7};
    const anchor={x:pointer.x-viewport.x,y:pointer.y-viewport.y};
    const u=(pointer.x-baseX)/baseWidth,v=(pointer.y-baseY)/baseHeight;
    for(const zoom of [1.5,2.5,5]){
      const current=clampPhotoView(shot.start,magnify(shot.start,zoom,anchor),viewport.width,viewport.height,aspect);
      layer.show(0,0,0,0,current);
      const [x,y]=center();
      near(x+u*parseFloat(image.style.width),pointer.x);
      near(y+v*parseFloat(image.style.height),pointer.y);
    }
  }
});

test('wide and narrow photos can reach each edge without passing the fitted image bounds',()=>{
  const start={zoom:1,x:0,y:0};
  for(const aspect of [.5,1,1.8]){
    const fit=detailWindow(start,start,362,481,aspect);
    for(const zoom of [1.5,3,5])for(const sign of [-1,1]){
      const current={zoom,x:sign*10000,y:sign*10000};
      const shown=detailWindow(start,current,362,481,aspect);
      // At either limit, the corresponding enlarged edge coincides with
      // the fitted image edge on both axes, including non-square photos.
      near(shown.x-sign*shown.size*aspect/2,-sign*fit.size*aspect/2);
      near(shown.y-sign*shown.size/2,-sign*fit.size/2);
    }
  }
});

test('photo pan stores its visible position so reversing after overshoot moves immediately',()=>{
  for(const {start,aspect} of [
    {start:{zoom:1,x:0,y:0},aspect:1.8},
    {start:{zoom:2.3,x:72,y:-110},aspect:1}
  ]){
    const unchanged={...start};
    const overshot={zoom:start.zoom*2,x:10000,y:10000};
    const edge=clampPhotoView(start,overshot,362,481,aspect);
    const seen=detailWindow(start,edge,362,481,aspect);
    near(edge.x-start.x*2,seen.x);near(edge.y-start.y*2,seen.y);
    const reversed=clampPhotoView(start,magnify(edge,edge.zoom,{x:0,y:0},{x:-3,y:-4}),362,481,aspect);
    near(reversed.x,edge.x-3);near(reversed.y,edge.y-4);
    assert.equal(reversed.zoom,edge.zoom);
    assert.deepEqual(start,unchanged);
  }
});

test('photo viewport shares the card margins and leaves aligned camera origins unchanged',()=>{
  assert.deepEqual(photoViewport({presentation:'reference'},390,557),
    {width:362,height:481,x:195,y:260.5});
  for(const target of [null,{presentation:'aligned'}])
    assert.deepEqual(photoViewport(target,390,557),{width:390,height:557,x:195,y:278.5});
  const tiny=photoViewport({presentation:'reference'},50,80);
  assert.equal(tiny.width,48);assert.equal(tiny.height,48);
});
