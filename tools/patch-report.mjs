// Static, local-only review. No external service, script or embedded photos.
const css=`
*{box-sizing:border-box}
body{margin:0 auto;padding:24px clamp(14px,3vw,52px) 90px;max-width:1380px;font:16px/1.5 system-ui,sans-serif;color:#192725;background:#fafbfa}
a{color:#195c55;font-weight:650;text-underline-offset:4px}
h1,h2,h3{letter-spacing:-.037em;line-height:1.16;margin:20px 0 12px}
h1{font-size:2.5rem}h2{font-size:1.9rem}h3{font-size:1.3rem}
p{max-width:80ch;margin:10px 0;color:#45504d}
nav,header{display:flex;gap:12px 25px;flex-wrap:wrap;align-items:center}
nav{margin:24px 0}header{justify-content:space-between}
section{border-top:1px solid #afbfbb;margin-top:32px;padding:8px 0 0}
small{font-size:14px;color:#53605c}
table{font-size:15px;font-variant-numeric:tabular-nums;border-collapse:collapse;text-align:left;width:100%}
th,td{border-bottom:1px solid #d7dedc;padding:8px 12px 8px 0}
summary{cursor:pointer;font-weight:bold;padding:10px 0}
.box{overflow:auto}
.alert{font-weight:bold;color:#9a390b}
.pairs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
figure{margin:0}
figcaption{font-size:14px;margin:.5rem 0 .75rem}
img{display:block;width:100%;aspect-ratio:1;border-radius:8px}
.map{position:relative}
.map a,.marker{position:absolute;border:1.5px solid #ff6b2f;background:#fa6b2d10}
.map a:hover,.map a:focus{border:3px solid #fff;background:#ff6b2f66;outline:2px solid #f14c00}
input:not(:checked)~.pairs .map a{display:none}
.patches{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin-bottom:18px}
.patch{padding:12px;background:white;box-shadow:inset 0 0 0 1px #dce3e0;border-radius:8px;scroll-margin-top:24px}
.patch:target{outline:3px solid #f95b21}
.patch p{font-size:14px}
.crops{display:flex;gap:4px;margin:8px 0;background:#e4e7e9}
.crops span{display:block;flex:1;background-repeat:no-repeat;aspect-ratio:1}
.seam .crops span{aspect-ratio:1.75}
.probes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
@media(max-width:600px){.patches,.probes{grid-template-columns:1fr}h1{font-size:1.9rem}}
`;
const words={side:'Profile',quarter:'Front quarter','back-quarter':'Rear quarter',sole:'Outsole',arch:'Low angle',bottom:'Rotated outsole',
  shape:'Outline',color:'Color',lost:'Missing lines',added:'Extra lines',collar:'Collar',stay:'Backstay',crossing:'Counter seam'};
const val=(n,pct=false)=>n==null?'—':pct?Math.round(100*n)+'%':n.toFixed(1);
const count=(n,before)=>before==null?n:n+' (was '+before+')';
export function report({size:n,models,policy:p}){
  const pct=x=>100*x/n+'%';
  const mark=([x,y,w,h])=>'left:'+pct(x)+';top:'+pct(y)+';width:'+pct(w)+';height:'+pct(h);
  function crops(base,x,y,w,h){
    x=Math.max(0,Math.min(n-w,x));y=Math.max(0,Math.min(n-h,y));
    return '<div class="crops">'+['photo','render'].map(name=>`<span role="img" aria-label="${name}" style="background-image:url('${base}-${name}.png');background-size:${n/w*100}% ${n/h*100}%;background-position:${100*x/(n-w)}% ${100*y/(n-h)}%"></span>`).join('')+'</div>';
  }
  function camera({id,summary},v){
    const base=id+'-'+v.key,order=[...v.patches].sort((a,b)=>b.priority-a.priority);
    const flags=order.filter(t=>t.flags.length);
    const anchor=t=>base+'-'+t.x+'-'+t.y;
    const marks=flags.map(t=>`<a href="#${anchor(t)}" aria-label="Review ${t.x}, ${t.y}" title="${t.flags.map(k=>words[k]).join(', ')}" style="${mark([t.x,t.y,p.tile,p.tile])}"></a>`).join('');
    return `<section id="${base}"><header><h3>${words[v.key]}</h3><a href="#${id}">Summary</a></header>
      <p>${flags.length} of ${order.length} patches to inspect · ${val(v.overlap,true)} whole outline overlap</p>
      ${v.quarter?`<p>Lower quarter · ${summary.quarter.current.aligned} / ${summary.quarter.current.total} stitches aligned within ${summary.quarter.current.tolerance} px · ${summary.quarter.current.flares} bright bands · ${summary.quarter.tracked} / ${summary.quarter.angles*summary.quarter.current.total} projections tracked in nearby views.</p>`:''}
      <input type="checkbox" checked id="${base}-boxes"> <label for="${base}-boxes">Show review boxes</label>
      <div class="pairs">${['photo','render'].map((name,i)=>`<figure><figcaption>${i?'Rendered boot':'Source photograph'}</figcaption><div class="map"><img loading="lazy" alt="${words[v.key]} ${name}" src="${base}-${name}.png">${marks}</div></figure>`).join('')}</div>
      <div class="patches">${flags.map(t=>`<article class="patch" id="${anchor(t)}">
        <header><b>${t.x}, ${t.y}</b><a href="#${base}">${t.priority.toFixed(2)}× threshold</a></header>
        ${crops(base,t.x,t.y,p.tile,p.tile)}
        <strong class="alert">${t.flags.map(k=>words[k]).join(' · ')}</strong>
        <p>Outline error ${val(t.shape,true)} · ΔE ${val(t.deltaE)}<br>Missing ${val(t.missing,true)} · Extra ${val(t.added,true)}</p>
        <small>Source center ${t.sourceCenter.join(', ')}${t.was!=null?' · Prior '+t.was.toFixed(2)+'×':''}</small>
      </article>`).join('')}</div>
      <details><summary>All ${order.length} patches</summary><div class="box"><table><thead><tr><th>Grid origin</th><th>Source center</th><th>Outline error</th><th>ΔE</th><th>ΔL</th><th>Missing</th><th>Extra</th></tr></thead><tbody>
      ${order.map(t=>`<tr><td>${t.x}, ${t.y}</td><td>${t.sourceCenter.join(', ')}</td><td>${val(t.shape,true)}</td><td>${val(t.deltaE)}</td><td>${val(t.deltaL)}</td><td>${val(t.missing,true)}</td><td>${val(t.added,true)}</td></tr>`).join('')}
      </tbody></table></div></details></section>`;
  }
  function model(m){
    const {id,sku,summary:s}=m;
    const top=m.views.flatMap(v=>v.patches.map(t=>({...t,key:v.key}))).sort((a,b)=>b.priority-a.priority).slice(0,4);
    const rear=m.views.find(v=>v.key==='back-quarter');
    const sole=m.views.find(v=>v.key==='sole');
    const seams=rear?.seams??[];
    return `<section id="${id}"><header><h2>${sku} · ${id==='iron'?'Iron Ranger':'Blacksmith'}</h2><a href="#top">All boots</a></header>
    <p>${count(s.flagged,s.before?.flagged)} patches to inspect from ${s.patches} samples across ${s.views} cameras. ${s.coverage?'':'Coverage incomplete. Keep in manual review.'}</p>
    <nav>${m.views.map(v=>`<a href="#${id}-${v.key}">${words[v.key]} (${v.patches.filter(t=>t.flags.length).length})</a>`).join('')}</nav>
    <h3>Largest differences</h3>
    <div class="box"><table><thead><tr><th>Location</th><th>Review</th><th>Threshold multiple</th></tr></thead><tbody>
    ${top.filter(t=>t.flags.length).map(t=>`<tr><td><a href="#${id}-${t.key}-${t.x}-${t.y}">${words[t.key]} · ${t.x}, ${t.y}</a></td>
    <td>${t.flags.map(k=>words[k]).join(' · ')}</td><td>${t.priority.toFixed(2)}×</td></tr>`).join('')}</tbody></table></div>
    <p>Check the source mask before changing the render. A shadow along the photographed sole can exaggerate both color and outline differences.</p>
    <h3>Light heel edges</h3>
    <p>Largest light neutral region connected to the edge. ${p.neutralArea} pixels trigger review. ${sole?'The masked source itself has '+sole.photoMatte.largest+' such pixels in its largest region.':''} The two extra angles have no paired photograph.</p>
    <div class="probes">${[sole,...m.probes].filter(Boolean).map(({key,renderMatte:t})=>`<figure>
      <div class="map"><img loading="lazy" src="${id}-${key}-render.png" alt="${words[key]}">${t.flagged?'<span class="marker" style="'+mark(t.box)+'"></span>':''}</div>
      <figcaption class="${t.flagged?'alert':''}">${words[key]} · ${count(t.largest,s.before?.matteAreas[key])} px</figcaption></figure>`).join('')}</div>
    <h3>Rear stitching</h3>
    <p>Source on the left, model on the right. Each close-up centers on the longest weak stretch of the traced seam, or its midpoint if no contrast drop was found.</p>
    <div class="patches">${seams.map(t=>{
      let run=0,best=0,center=Math.floor(t.stations.length/2);
      t.stations.forEach(({gap},i)=>{run=gap?run+1:0;if(run>best){best=run;center=i-Math.floor(run/2);}});
      const {x,y}=t.stations[center],old=s.before?.seams.find(r=>r.key===t.key);
      return `<article class="patch seam"><b class="${t.flagged?'alert':''}">${words[t.key]}</b>
        ${crops(id+'-back-quarter',x-112,y-64,224,128)}
        <small>${t.weak} weak of ${t.visible} visible stations<br>Longest run ${count(t.longest,old?.longest)} · Center ${x}, ${y}</small></article>`;
    }).join('')}</div></section>${m.views.map(v=>camera(m,v)).join('')}`;
  }
  return `<!doctype html><html lang="en"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'self' file:">
  <title>Spinshelf · Patch review</title><style>${css}</style><body>
  <main id="top"><small>SPINSHELF · INTERNAL REVIEW</small><h1>Boot patch review</h1>
  <p>Choose a boot and camera. Select an orange box to inspect the photograph and render together. Coordinates are in the ${n} px review frame. Source centers refer to the original gallery image.</p>
  <nav>${models.map(m=>`<a href="#${m.id}">${m.sku} · ${m.summary.flagged} to inspect</a>`).join('')}</nav>
  <details open><summary>Reading the results</summary>
  <p>Each ${p.tile} px cell needs ${val(p.foreground,true)} foreground in the union of both masks. A cell is flagged for outline error of ${val(p.shape,true)}, mean color difference ΔE of ${p.deltaE}, or ${val(p.unmatched,true)} unmatched line pixels. A dash means the region lacked enough shared material or line detail. The largest ratio to any threshold sets the priority.</p>
  <p>Rear seams use ${p.weakRun} consecutive low-contrast stations spaced 8 px apart. Weak stations retain less than ${val(p.weakRatio,true)} of the photographed line contrast. The focused seam and matte checks run separately from the patch count.</p>
  <p>These are review prompts. Small camera changes, masks, lighting and moving laces can all cause alerts. Unmatched shots and hidden surfaces still need an independent check. This folder contains supplier images. Keep it private.</p></details>
  ${models.map(model).join('')}</main></body></html>`;
}
