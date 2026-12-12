import {galleries} from './catalog.js';
import {contour} from './images.js';
import {candidates,loadGallery,makeProduct,guessShape} from './gallery.js';
import {LABELS,isMulti,orderedViews,exampleCatalog,viewNote} from './views.js';
const $=id=>document.getElementById(id);
const labelFor={file:'Local photo',url:'Image URL',json:'UCP catalog'};
const galleryHint='Paste a catalog result, product, variant or cart item. Photos are grouped by product and variant.';

export function setupImport({kinds,fill,onImport,space,toast}){
  const dlg=$('importDialog'),form=$('form'),submit=$('submit'),choice=$('choice'),cut=$('cut');
  const batch=$('batch'),pick=$('catalogChoice');
  let mode='file',review,records=[],generation=0,controller,busy=false;
  const error=(msg='')=>{$('error').textContent=msg;$('error').hidden=!msg;};
  function lock(value,label='Reading photos…'){
    busy=value;
    submit.disabled=value;submit.textContent=value?label:review?'Add to shelf':'Preview product';
    for(const id of ['choose','batch','catalogChoice','example','json','url','choice','cut','title'])$(id).disabled=value;
    for(const elem of $('angles').querySelectorAll('select'))elem.disabled=value;
  }
  function setMode(next,reset=true){
    generation++;controller?.abort();controller=null;
    mode=next;review=null;error();
    if(reset){form.reset();pick.replaceChildren();records=[];$('pick').hidden=true;}
    $('file').value='';batch.hidden=true;
    $('angles').replaceChildren();$('thumb').replaceChildren();$('preview').hidden=true;
    $('tip').hidden=false;submit.hidden=mode==='file';lock(false);
    for(const b of document.querySelectorAll('[data-source]')){
      const current=b.dataset.source===mode;
      b.setAttribute('aria-pressed',current);$(b.dataset.source+'Pane').hidden=!current;
    }
    $('jsonInfo').textContent=galleryHint;
    if(mode==='json' && !reset)read(false);
  }
  function show(){setMode('file');if(!dlg.open)dlg.showModal();}
  $('add').onclick=show;
  dlg.addEventListener('close',()=>setMode('file'));
  document.querySelectorAll('[data-source]').forEach(b=>b.onclick=()=>setMode(b.dataset.source));
  $('choose').onclick=()=>$('file').click();
  $('change').onclick=()=>setMode(mode,false);
  function read(report){
    error();records=[];batch.hidden=true;$('pick').hidden=true;pick.replaceChildren();
    try{
      const text=$('json').value.trim();
      if(text.length>2000000)throw new Error('Paste a smaller response or a single product under 2 MB.');
      let parsed;
      try{parsed=JSON.parse(text);}catch{throw new Error('Paste valid JSON, or use the example to see the expected format.');}
      records=galleries(parsed);
      records.forEach((rs,j)=>{
        const n=candidates(rs).length;
        pick.add(new Option((j+1)+'. '+rs[0].name+' — '+n+(n===1?' photo':' photos'),String(j)));
      });
      $('pick').hidden=false;updateInfo();
    }catch(e){
      $('jsonInfo').textContent='Include a product with image media or a cart item with an image URL.';
      if(report)error(e.message);
    }
  }
  function firstGalleries(){
    const used=new Set(),unique=[];
    for(const rs of records){
      if(used.has(rs[0].group))continue;
      used.add(rs[0].group);unique.push(rs);
    }
    return unique.slice(0,Math.min(space(),5));
  }
  function updateInfo(){
    const rs=records[+pick.value];
    if(!rs)return;
    const group=firstGalleries(),n=group.length;
    batch.hidden=n<=1;batch.textContent='Add '+n+' products to shelf';
    const requested=[rs,...(n>1?group:[])];
    const hosts=[...new Set(requested.flatMap(g=>candidates(g).map(a=>new URL(a.url).hostname)))];
    $('jsonInfo').textContent='Photos load from '+hosts.join(', ')+'. Preview to check the angles.'+
      (n>1?' Batch import fits one gallery per product automatically.':'')+
      (rs[0].model?' This demo uses the photos even when a model is available.':'');
  }
  $('json').oninput=()=>read(false);
  pick.onchange=updateInfo;
  $('example').onclick=()=>{
    $('json').value=JSON.stringify(exampleCatalog(location.href),null,2);
    read(true);
  };
  async function run(job,limit=45000,label){
    if(busy)return;
    const token=++generation;
    controller?.abort();controller=new AbortController();
    const current=controller,signal=current.signal;
    const timer=setTimeout(()=>current.abort(),limit);
    error();lock(true,label);submit.hidden=false;
    try{await job(signal);}
    catch(e){
      if(token===generation)error(signal.aborted?'The request timed out. Try fewer or smaller photos.':e.message);
    }finally{
      clearTimeout(timer);
      if(token===generation){
        lock(false);submit.hidden=mode==='file'&&!review;
        if(mode==='json'&&!review)updateInfo();
      }
    }
  }
  const roomMessage='The shelf holds eight custom products. Remove one from its shape menu and try again.';
  batch.onclick=()=>run(async signal=>{
    const chosen=firstGalleries(),group=[],failures=[];
    for(let i=0;i<chosen.length;i++){
      signal.throwIfAborted();
      const rs=chosen[i];
      batch.textContent='Preparing '+(i+1)+' of '+chosen.length+'…';
      try{
        const gallery=await loadGallery(rs,signal);
        failures.push(...gallery.errors);
        group.push(await makeProduct(gallery,rs[0].name,null,signal));
      }catch(e){
        if(signal.aborted)throw e;
        failures.push(e.message);
      }
    }
    signal.throwIfAborted();
    if(!group.length)throw new Error(failures[0]||'No supported photos found.');
    if(!onImport(group))throw new Error(roomMessage);
    dlg.close();toast(group.length+' products added'+(failures.length?' · Some photos could not load':''));
  },90000,'Fitting products…');

  function thumbnail(photo){
    const canvas=document.createElement('canvas');canvas.width=photo.W;canvas.height=photo.H;
    canvas.getContext('2d').putImageData(new ImageData(photo.crop,photo.W,photo.H),0,0);
    return canvas;
  }
  function showAssignments(){
    const {entries,roles}=review;
    $('cameraEditor').hidden=entries.length<2;
    $('angles').replaceChildren();
    if(entries.length<2)return;
    entries.forEach(({photo},i)=>{
      const label=document.createElement('label'),select=document.createElement('select');
      select.ariaLabel='Photo '+(i+1)+' angle';
      for(const [id,title] of Object.entries(LABELS))select.add(new Option(title,id));
      select.value=roles[i];
      label.append(thumbnail(photo),select);$('angles').append(label);
      select.onchange=()=>{
        const old=roles[i],next=select.value,k=roles.indexOf(next);
        if(next==='skip' && old==='front'){
          const other=roles.findIndex((r,j)=>j!==i&&r!=='skip');
          if(other===-1){select.value='front';error('Keep at least one front view.');return;}
          roles[other]='front';
        }else if(next!=='skip' && k!==-1)roles[k]=old;
        else if(old==='front'){
          const other=roles.findIndex((_,j)=>j!==i);
          roles[other]='front';
        }
        roles[i]=next;error();refresh();
      };
    });
  }
  function refresh(initial=false){
    const {entries,roles,errors}=review;
    const views=orderedViews(entries,roles),front=views[0].photo;
    const many=views.filter(Boolean).length>1;
    const old=choice.value;
    choice.replaceChildren();
    for(const [key,[label]] of Object.entries(kinds)){
      if(many?!isMulti(key):key==='hull')continue;
      choice.add(new Option(label,key));
    }
    const guess=guessShape($('title').value,views);
    choice.value=!initial && Array.from(choice.options).some(o=>o.value===old)?old:guess;
    $('thumb').replaceChildren(thumbnail(front));
    $('bgControl').hidden=entries.length>1||front.alpha;
    for(const [i,label] of [...$('angles').children].entries()){
      label.lastElementChild.value=roles[i];
      label.classList.toggle('excluded',roles[i]==='skip');
    }
    const warning=errors.length?errors.length+(errors.length===1?' photo':' photos')+' could not load. ':'';
    $('fit').textContent=warning+(isMulti(choice.value)?viewNote(views)+'.':
      'Packages repeat the front. Cutouts have a plain reverse.')+
      (views.some(e=>e?.photo.busy)?' For a cleaner outline, try a plain background.':'');
  }
  choice.onchange=()=>refresh();
  function process(rs,name){
    if(!space()){error(roomMessage);return;}
    if(rs.length>6 && mode!=='json')return error('Choose up to six photos of the same product.');
    batch.hidden=true;
    return run(async signal=>{
      const gallery=await loadGallery(rs,signal,(i,n)=>{submit.textContent='Reading photo '+i+' of '+n+'…';});
      signal.throwIfAborted();
      review=gallery;
      $('title').value=(name||'My product').trim().slice(0,80);
      cut.value=32;cut.oninput();
      showAssignments();refresh(true);
      $(mode+'Pane').hidden=true;$('tip').hidden=true;$('preview').hidden=false;dlg.scrollTop=0;
    });
  }
  cut.oninput=()=>{
    fill(cut);$('cutOut').textContent=+cut.value===0?'Off':Math.round(+cut.value/1.2)+'%';
  };
  cut.onchange=()=>run(async signal=>{
    const entry=review.entries[0],fit=await contour(entry.source.canvas,+cut.value);
    signal.throwIfAborted();entry.photo=fit;refresh();
  });
  function take(list){
    const files=[...list];
    if(!files.length)return;
    if(!dlg.open)show();else setMode('file');
    const name=files[0].name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').replace(/\b(front|right|left|back|rear|side)( view)?$/i,'').trim();
    process(files.map(file=>({file})),name);
  }
  $('file').onchange=()=>take($('file').files);
  form.onsubmit=e=>{
    e.preventDefault();
    if(busy)return;
    if(review){
      return run(async signal=>{
        const item=await makeProduct(review,$('title').value.trim()||'My product',choice.value,signal,labelFor[mode]);
        signal.throwIfAborted();
        if(!onImport(item))throw new Error(roomMessage);
        dlg.close();
      },25000,'Building the shape…');
    }
    if(mode==='json'){
      if(!records.length)read(true);
      const rs=records[+pick.value];
      if(rs)process(rs,rs[0].name);
    }else if(mode==='url'){
      const links=[...new Set($('url').value.trim().split(/\s+/).filter(Boolean))];
      if(!links.length)return error('Paste a direct HTTPS image URL.');
      process(links.map(url=>({url})),'My product');
    }
  };
  let dragCount=0;
  const isFile=e=>e.dataTransfer?.types.includes('Files');
  const hideDrop=()=>{dragCount=0;$('dropOverlay').hidden=true;$('choose').classList.remove('over');};
  document.addEventListener('dragenter',e=>{
    if(!isFile(e))return;
    e.preventDefault();dragCount++;
    if(!dlg.open)$('dropOverlay').hidden=false;else $('choose').classList.add('over');
  });
  document.addEventListener('dragleave',()=>{if(--dragCount<=0)hideDrop();});
  document.addEventListener('dragover',e=>{if(isFile(e))e.preventDefault();});
  document.addEventListener('drop',e=>{
    if(!isFile(e))return;
    e.preventDefault();hideDrop();
    if(!$('guide').open)take(e.dataTransfer.files);
  });
  document.addEventListener('paste',e=>{
    if($('guide').open || e.target.closest('input,textarea'))return;
    const f=e.clipboardData?.files?.[0];
    if(f?.type.startsWith('image/')){e.preventDefault();take(e.clipboardData.files);}
  });
}
