// Local illustrations and modeled parts only. No third-party studio shots.
import {createRequire} from 'node:module';
import {renderCase} from '../dist/earbuds.js';
import {analyze} from '../dist/photo.js';
import {combine} from '../dist/hull.js';
import {body} from '../dist/dynamics.js';
import {makeRig,renderRig} from '../dist/rig.js';
import {measuredDepth,ROLES} from '../dist/views.js';
import {bootPhoto,cameraCrop} from '../dist/boot-model.js';
import {products} from '../dist/boot-catalog.js';
const sharp=createRequire(import.meta.url)('sharp');
const dir='dist/assets/',width=1100,height=1100;
const src=name=>sharp(dir+name+'.webp');
const save=async(a,w,h,name,limit=520)=>{
  const image=sharp(a,{raw:{width:w,height:h,channels:4}});
  await image.trim({threshold:3}).resize(limit,limit,{fit:'inside',withoutEnlargement:true}).webp({quality:91,alphaQuality:97}).toFile(dir+name+'.webp');
};
for(const id of ['pack','audio','buds']){
  const out=new Uint8ClampedArray(width*height*4);
  if(id==='buds')renderCase(out,width,height,500,-.34,.32,1);
  else{
    const photos=[];
    for(const r of ROLES){
      const img=src(id+'-'+r);
      const {data,info}=await img.ensureAlpha().raw().toBuffer({resolveWithObject:true});
      photos.push(analyze(new Uint8ClampedArray(data),info.width,info.height));
    }
    const item={kind:id,daypack:id==='pack',...combine(photos,id,measuredDepth(photos.map(photo=>({photo})),id))};
    renderRig(makeRig(item),body(id),0,width,height,id==='pack'?-.4:.46,.11,927,out);
  }
  await save(out,width,height,'edc-'+id);
}
for (const id of ['iron','black','moc','blund']){
  const tile=products.findIndex(p=>p.id===id);
  const [left,top,width,height]=cameraCrop(tile);
  const a=await src('boot-profile').extract({left,top,width,height}).ensureAlpha().raw().toBuffer();
  const p=bootPhoto(new Uint8ClampedArray(a),width,height);
  await save(p.crop,p.W,p.H,'play-'+id,350);
}
