// Run with a local directory of SKU.html + SKU/{0..7}.webp.
// Keep images out of the build and pin the reviewed inputs before baking.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {trace} from '../dist/outline.js';
import {measureRound} from './measure-round.mjs';
import {buildIron} from '../dist/iron-build.js';
const here=name=>new URL(name,import.meta.url);
const template=JSON.parse(readFileSync(here('plain-anchors.json')));
const seam=JSON.parse(readFileSync(here('black-fit.json'))).shape.seam;
const median=a=>a.sort((a,b)=>a-b)[a.length>>1];
const at=(x,y)=>4*(1200*y+x);
function sample(data,x0,y0,w,h){
  const colors=[[],[],[]];
  for(let y=y0;y<y0+h;y+=2)for(let x=x0;x<x0+w;x+=2)
    for(let c=0;c<3;c++)colors[c].push(data[at(x,y)+c]);
  return colors.map(median);
}
export function sources(html,sku){
  if(!/^\d{4}$/.test(sku))throw Error('Expected a four-digit Blacksmith code');
  const links=html.replaceAll('&amp;','&').match(/https:\/\/embed\.widencdn\.net\/img\/redwing\/\w+\/1200x1200px\/[\w-]+\.webp\?[^"<\s]+/g)??[];
  const images=[...new Set(links.filter(s=>s.includes('RW0'+sku)))];
  if(images.length!==8||images.some((url,i)=>!url.split('/').at(-1).startsWith('RW0'+sku)
    ||!url.includes('_N'+[1,2,3,4,6,7,8,9][i]+'_')))
    throw Error('Review gallery identity and order for '+sku);
  return images;
}
// Fit the welt around a common prior. A warm outsole can fool a simple
// color threshold. Look for the bright thin strip above the rubber.
function traceWelt({pixels},left,len,floor){
  const samples=[];
  for(let x=left+9;x<left+len-6;x+=3){
    const u=(x-left)/len*32,j=Math.floor(u);
    const y0=Math.round(floor+(seam[j][1]+(seam[j+1][1]-seam[j][1])*(u-j)-974)*len/872);
    let best=-Infinity,peak;
    for(let y=y0-20;y<=y0+16;y++){
      const p=at(x,y);
      const bright=pixels[p]-.38*pixels[p+2];
      const contrast=2*pixels[p]-pixels[p-43200]-pixels[p+43200];
      const score=bright+.32*contrast-1.85*Math.abs(y-y0);
      if(score>best&&pixels[p]>pixels[p+1]+24){best=score;peak=y;}
    }
    if(peak)samples.push([x,peak-4]);
  }
  if(samples.length<.28*len)throw Error('Review welt contrast');
  return samples;
}
// Search near the family's expected brass highlights and dark eyelet
// centers. A candidate must agree with the surrounding ring or hook.
function hardware(pixels,x0,y0,hook){
  let best=-Infinity,point;
  for(let y=y0-17;y<=y0+17;y++)for(let x=x0-17;x<=x0+17;x++){
    const p=at(x,y);
    let rim=0,core=0;
    for(let i=0;i<12;i++){
      const dx=Math.cos(i*Math.PI/6),dy=Math.sin(i*Math.PI/6);
      const j=p+at(Math.round(dx*11),Math.round(dy*11));
      const k=p+at(Math.round(dx*6),Math.round(dy*6));
      rim+=pixels[j]+pixels[j+1];core+=pixels[k]+pixels[k+1];
    }
    const score=(hook?core*.9-rim*.45:rim-core)/24-.9*Math.hypot(x-x0,y-y0);
    if(score>best){best=score;point=[x,y];}
  }
  if(best<(hook?45:16))throw Error('Review hardware near '+[x0,y0]);
  return point;
}
export function fitSeries(side,sole,meta){
  const cols=trace(side,'side'),rows=trace(sole,'sole');
  const left=cols[0][0],len=cols.at(-1)[0]-left;
  const floor=median(cols.slice(90,180).map(p=>p[2]));
  const [ax,ay]=cols.slice(190,360).reduce((a,b)=>a[1]<b[1]?a:b);
  const collar=median(cols.slice(99,186).map(p=>p[1]));
  if(Math.abs(len-834)>42||Math.abs(floor-970)>16||Math.abs(collar-500)>30||ay>collar-25)
    throw Error('Review camera, crop or collar');
  const anchors=structuredClone(template);
  delete anchors.tongueBack; // Unknown flesh-side finish on this variant.
  anchors.sku=meta.sku;
  anchors.tongue=[ax,ay];
  const delta=collar-505;
  const centers=[...anchors.hooks,...anchors.eyes].map(([x,y],i)=>
    hardware(side.pixels,x+left-199+(i<3?-17:-3),Math.round(y+delta*(1-i/12)),i<3));
  anchors.hooks=centers.slice(0,3);anchors.eyes=centers.slice(3);
  const rear=cols.find(([,y])=>y<collar+18)[0];
  anchors.top=[rear,collar+10,centers[0][0]+18,collar];
  anchors.tip=left+len-27;
  anchors.cut=[centers.at(-1)[0]+28,centers.at(-1)[1]+69];
  anchors.heelEnd=Math.round(left+.282*len);
  // Transfer the reviewed mini-lug pattern to its own sole frame.
  const span=rows.at(-1)[0]-rows[0][0],k=span/976;
  if(Math.abs(k-1)>.05)throw Error('Review outsole scale');
  const mid=median(rows.slice(Math.floor(.71*span),Math.floor(.90*span)).map(([,a,b])=>(a+b)/2))+20;
  anchors.tread.origin=[mid+(766-604.5)*k,rows[0][0]+29*k];
  for(const list of ['lugs','centers'])anchors.tread[list]=anchors.tread[list].map(p=>p.map(v=>Math.round(v*k)));
  const weltSamples=traceWelt(side,left,len,floor);
  const {fit,registration:frame}=measureRound(side,sole,anchors,{floor,weltSamples,collarX:left+132});
  fit.shape.rubber=sample(side.pixels,left+80,floor-49,82,36);
  const hide=sample(side.pixels,left+104,collar+56,105,127);
  const facing=sample(side.pixels,centers[1][0]-72,centers[1][1]-18,47,81);
  const vamp=sample(side.pixels,left+612,floor-125,103,46);
  fit.colors=fit.colors.map((_,i)=>i===7?facing:hide.map((c,j)=>Math.round(.72*c+.28*vamp[j])));
  frame.tint=facing.map((c,j)=>Math.round(.6*c+.4*hide[j])-[40,38,41][j]);
  frame.vamp=meta.vamp;
  // These earlier catalog pairs use the same offset rear camera.
  frame.heelBand=template.heelBand.map(([y,u,v])=>[y+Math.round(delta*(900-y)/410),u-21,v-6]);
  if(fit.shape.seam.some((p,i)=>Math.abs(p[1]-seam[i][1])>22))
    throw Error('Review welt registration');
  return {fit,frame};
}
async function build(root){
  if(!root||root.startsWith('--'))throw Error('Specify a gallery directory and optional --fetch or --review');
  const sharp=createRequire(import.meta.url)('sharp');
  const variants=JSON.parse(readFileSync(here('blacksmith-series.json')));
  const locks=here('series-lock.json');
  const approved=existsSync(locks)?JSON.parse(readFileSync(locks)):{};
  const reviewed={},catalog=[],assets=[];
  for(const meta of variants){
    const {sku,id}=meta;
    if(!/^\d{4}$/.test(sku)||!/^[a-z]+$/.test(id))throw Error('Review variant identity');
    const html=join(root,sku+'.html');
    const download=(url,path)=>execFileSync('curl',['-fsSL','--proto','=https','--max-time','40','--retry','1','-o',path,url]);
    if(process.argv.includes('--fetch')){
      mkdirSync(join(root,sku),{recursive:true});
      if(!existsSync(html))download('https://www.redwingshoes.com/mens/heritage/blacksmith-0'+sku+'.html',html);
    }
    const gallery=sources(readFileSync(html,'utf8'),sku);
    if(process.argv.includes('--fetch'))gallery.forEach((url,i)=>{
      const path=join(root,sku,String(i)+'.webp');
      if(!existsSync(path))download(url,path);
    });
    const photos=gallery.map((_,i)=>readFileSync(join(root,sku,String(i)+'.webp')));
    reviewed[sku]=photos.map(bytes=>createHash('sha256').update(bytes).digest('hex'));
    if(!process.argv.includes('--review')&&JSON.stringify(approved[sku])!==JSON.stringify(reviewed[sku]))
      throw Error('Check the gallery for '+sku+' and approve the new images with --review');
    for(const img of photos){
      const {width,height}=await sharp(img).metadata();
      if(width!==1200||height!==1200)throw Error('Expected 1200-square gallery');
    }
    const read=async i=>({size:1200,pixels:await sharp(photos[i]).ensureAlpha().raw().toBuffer()});
    const {fit,frame}=fitSeries(await read(0),await read(4),meta);
    const {vamp,...rest}=meta;
    catalog.push({...rest,frame,gallery});
    assets.push([id,buildIron(fit)]);
    console.log(sku,frame.mounts,fit.colors[0],frame.tint,fit.shape.rubber);
  }
  if(process.argv.includes('--review'))writeFileSync(locks,JSON.stringify(reviewed,null,2)+'\n');
  writeFileSync(here('../dist/series.js'),'// Generated by tools/fit-series.mjs\nexport const series='+JSON.stringify(catalog,null,2)+';\n');
  const {decodeIron}=await import('../dist/iron.js');
  const {bakeLight}=await import('./bake-light.mjs');
  for(const [id,bytes] of assets){
    const {mesh}=decodeIron(bytes,false,id);
    const base='../dist/assets/'+id;
    writeFileSync(here(base+'.bin'),new Uint8Array(bytes));
    writeFileSync(here(base+'-light.bin'),bakeLight(mesh));
    console.log(id,mesh.v.length/12,'vertices');
  }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await build(process.argv[2]);
