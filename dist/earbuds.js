import {shell,oval,add,attach,move,product,rx,ry,rz,camera,drawSolids,projectPoint} from './solids.js';
// A small articulated sample. The hinge line is the origin of the lid's
// local transform. The earpieces share geometry with the removable pieces.
const lemon=[254,191,32,.43],rim=[255,210,70,.35],inside=[241,173,34,.18],ochre=[149,84,5,.12];
const graphite=[25,27,32,.21],ivory=[245,245,239,.66],rubber=[196,202,204,.15],chrome=[174,178,182,.75,.52],gold=[236,178,77,.45,.27];
const seam=-.074,hinge=-.343;
const base=[],lid=[],pieces=[[],[]],pods=[[],[]];
const pill=(w,h,d,col,p=.55,n=26)=>oval(w,h,d,col,p,n,14);
add(base,shell([
  [seam,.0001,.0001,.84],[seam,.67,.306,.93],[seam,.73,.366,1,-1],
  [seam+.008,.747,.382,1,1],[seam+.034,.754,.388],[.12,.75,.384],
  [.22,.736,.376],[.30,.711,.352],[.366,.669,.314],[.423,.605,.262],
  [.462,.53,.207],[.474,.463,.168],[.478,.41,.14],[.478,.0001,.0001]
],.72,lemon,76));
add(base,shell([[seam-.001,.73,.363],[seam-.013,.718,.355],[seam-.02,.704,.34],[seam-.019,.685,.313],[seam-.006,.662,.297]],.72,rim,64));
add(base,shell([[seam-.002,.001,.001],[seam-.002,.68,.31,.95]],.74,inside,56));
add(base,pill(.264,.031,.016,[130,76,16,.16],.63),move(0,seam+.011,.378));
add(base,pill(.258,.018,.008,[255,220,99,.33]),move(0,seam+.027,.39));
add(base,pill(.046,.012,.005,[72,57,38,.29],.66),move(0,.275,.371));
add(base,pill(.039,.006,.005,[128,255,187,.1],.58),move(0,.275,.376));
for(let k=-2;k<=2;k++)add(base,pill(.012,.021+.022*(2-Math.abs(k)),.004,[157,89,12,.17],.76,14),move(k*.044,.128,.384));
add(base,pill(.346,.049,.065,ochre),move(0,seam-.009,hinge));
add(base,oval(.048,.255,.047,chrome,.39),move(0,seam-.014,hinge-.021),rz(Math.PI/2));
add(base,pill(.086,.025,.015,graphite),move(0,.265,-.365));
add(base,pill(.051,.009,.006,chrome),move(0,.265,-.383));
// Nested rounded loops create the outside and a recessed inside of the lid.
add(lid,shell([[-.47,.0001,.0001],[-.47,.165,.105],[-.464,.254,.172],[-.451,.378,.235],
  [-.43,.499,.28],[-.395,.59,.314],[-.358,.65,.341],[-.307,.699,.36],
  [-.238,.73,.376],[-.164,.744,.384],[-.114,.747,.384],[-.099,.742,.378,1,-1],
  [-.093,.732,.364,.94,1],[-.093,.679,.317,.92,-1]],.70,lemon,76));
add(lid,shell([[-.093,.683,.321,.99],[-.108,.665,.299,.82],[-.264,.616,.26,.7],
  [-.282,.547,.239,.72],[-.30,.425,.204,.82],[-.318,.0001,.0001,.84]],.72,inside,68));
add(lid,shell([[-.091,.742,.376,.85],[-.084,.74,.374,.7],[-.084,.706,.352,.85]],.71,[80,44,16,.1],64));
add(lid,pill(.26,.013,.012,lemon),move(0,-.104,.382));
for(const s of [-1,1]){
  add(lid,pill(.065,.032,.046,lemon,.4),move(s*.321,-.111,hinge));
  add(lid,oval(.221,.029,.158,[210,143,26,.19]),move(.329*s,-.287,0));
  add(lid,oval(.196,.028,.143,[224,153,22,.16]),move(.329*s,-.279,0));
  const p=pods[s>0?1:0],bud=pieces[s>0?1:0];
  add(p,oval(.293,.037,.252,[195,122,9,.17]),move(0,seam+.011,0));
  add(p,oval(.237,.055,.196,[132,76,7,.17]),move(0,seam+.006,.01));
  add(p,oval(.205,.056,.161,[75,49,19,.22]),move(0,seam+.002,.012));
  add(p,pill(.073,.04,.065,[36,31,27,.24]),move(s*.065,seam-.026,.091));
  for(const u of [-1,1])add(p,oval(.017,.009,.017,gold),move(s*.063+u*.031,seam-.07,.09));
  // Sound outlet and soft silicone tip come out with the earbud.
  add(bud,oval(.144,.093,.099,rubber,.84),move(-s*.141,.033,-.03),rz(-s*.26));
  add(bud,oval(.069,.107,.1,[239,239,232,.22],.76),move(-s*.209,.055,-.027),rz(-s*.26));
  add(bud,oval(.018,.055,.061,graphite),move(-s*.268,.067,-.023),rz(-s*.26));
  add(bud,pill(.073,.197,.068,ivory,.46),move(s*.078,.171,.082),rz(-s*.081));
  add(bud,pill(.071,.027,.065,chrome,.65),move(s*.094,.352,.082),rz(-s*.081));
  add(bud,oval(.177,.176,.168,ivory,.87,38,26),move(s*.042,-.011,.009));
  add(bud,oval(.049,.022,.009,graphite,.78),move(s*.038,-.076,.173),rz(-s*.23),rx(.28));
  add(bud,oval(.027,.013,.005,[10,12,16,.1]),move(s*.038,-.076,.181),rz(-s*.23));
  add(bud,oval(.02,.021,.01,graphite),move(s*.081,.055,.167),rx(-.4));
  add(bud,oval(.011,.029,.006,[90,93,94,.17],.74),move(s*.094,.292,.148));
  add(bud,oval(.025,.038,.007,[88,95,99,.26]),move(s*.064,.014,-.159));
  for(const v of [-1,1])add(bud,pill(.011,.023,.004,gold),move(s*.094+v*.023,.291,.014));
}
export function socket(side){return move((side?1:-1)*.332,0,0);}
export function fittedBud(side){
  const s=side?1:-1;
  return product(socket(side),move(0,-.166,.005),rz(-s*.12),ry(s*.22));
}
export function lidMatrix(open){
  return product(move(0,seam,hinge),rx(-open*1.845),move(0,-seam,-hinge));
}
export function lidPoint(yaw,pitch,open){
  return projectPoint(product(camera(yaw,pitch),lidMatrix(open)),0,-.192,.37);
}
export function budPoint(yaw,pitch,side){
  const t=product(camera(yaw,pitch),fittedBud(side));
  return projectPoint(t,0,-.015,.12);
}
export function renderCase(out,w,h,size,yaw,pitch,open=0,moved=[false,false]){
  const parts=base.slice();
  attach(parts,lid,lidMatrix(open));
  for(let i=0;i<2;i++){
    attach(parts,pods[i],socket(i));
    if(!moved[i]&&open>.006)attach(parts,pieces[i],fittedBud(i));
  }
  drawSolids(parts,out,w,h,size,camera(yaw,pitch));
}
export function renderPiece(out,w,h,size,side,yaw,pitch,roll){
  drawSolids(pieces[side],out,w,h,size,product(rz(roll),rx(pitch),ry(yaw),move(0,-.09,0)));
}
export function caseItem(){
  const canvas=document.createElement('canvas');
  canvas.width=540;canvas.height=382;
  const ctx=canvas.getContext('2d'),data=ctx.createImageData(540,382);
  renderCase(data.data,540,382,327,0,.175);
  ctx.putImageData(data,0,0);
  return {name:'Citrus Earbuds',kind:'buds',scale:.54,detail:'Hinged case · 3D sample',
    source:{canvas,w:540,h:382},photo:{ratio:1.515},mesh:{depth:.52,extent:1.57},sample:true};
}
