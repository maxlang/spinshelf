// Re-render both sets of texture coordinates using the same current photos.
// This module is loaded only on the diagnostic page, when the panel is open.
import {decodeIron,renderIron,releaseIron} from './iron.js?v=24';
import {readChart} from './outsole.js?v=22';
import {projectRound,outsoleMap} from './patch-reference.js';
import {projectedBounds} from './inspection.js?v=10';

function closeup(model,yaw,pitch,w,h,left,top,width,height){
  const b=projectedBounds(model.mesh.v,yaw,pitch);
  const scale=Math.min(w/b.w,h/b.h)*.96;
  const c=document.createElement('canvas');
  c.width=width;c.height=height;
  const ctx=c.getContext('2d'),buf=ctx.createImageData(width,height);
  renderIron(model,width,height,yaw,pitch,scale,buf.data,'still',
    w/2-left-width/2-scale*b.cx,h/2-top-height/2-scale*b.cy);
  ctx.putImageData(buf,0,0);return c;
}
export async function compare(id,model,signal){
  if(!model.textures.every(Boolean))throw Error('Missing textures');
  const [bytes,chart]=await Promise.all([
    fetch(new URL('assets/'+id+'.bin?v=24',import.meta.url),{signal}).then(r=>r.arrayBuffer()),
    readChart(model.spec.gallery[4],signal)
  ]);
  signal.throwIfAborted();
  const old=decodeIron(bytes,false,id,projectRound);
  try{
    old.light=model.light;
    old.textures=model.textures.slice();
    old.textures[1]=outsoleMap(chart.pixels,chart.size);
    old.finish.grain=model.finish.grain;
    old.finish.photoGrain=model.finish.photoGrain;
    const parts=[
      ['Upper back seam',-1.57,.025,390,740,46,62,306,248],
      ['Heel edge from below',0,-1.57,1100,450,728,115,361,232],
      ['Arch and rear edge',-.44,-.39,930,698,518,396,411,300]
    ];
    const fragment=document.createDocumentFragment();
    for(const [name,...params] of parts){
      const title=document.createElement('h3'),row=document.createElement('div');
      title.textContent=name;row.className='proofGrid';
      for(const src of [old,model]){
        signal.throwIfAborted();
        const c=closeup(src,...params);
        c.setAttribute('aria-label',name+(src===old?' · Previous fit':' · Current fit'));
        row.append(c);
      }
      fragment.append(title,row);
    }
    return fragment;
  }finally{releaseIron(old);}
}
