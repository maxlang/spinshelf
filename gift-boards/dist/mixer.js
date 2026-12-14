// Keep the shopper's working tray separate from purchased links and saved boards.
const mixStore=()=> 'mix.1.'+(person?.uid||'guest')
const mixMenus=(entries,current)=>entries.map(([value,text])=>'<option value="'+esc(value)+'"'+(String(value)===String(current)?' selected':'')+'>'+esc(text)+'</option>').join('')
const mixButton=(actName,text,cls='',id='',attrs='')=>act('mix-'+actName,text,'',cls,'data-id="'+esc(id)+'" '+attrs)
const mixPill=(action,label,value,active)=>mixButton(action,esc(label),'mx-pill',value,'aria-pressed="'+!!active+'"')
const mixAgeLabel=p=>p.age!=null?(p.maxAge?'Ages '+p.age+'–'+p.maxAge:p.age<2?Math.round(p.age*12)+'mo+':'Ages '+p.age+'+'):''
const mixPageSize=()=>window.matchMedia('(max-width: 680px)').matches?30:60
function storeMix(m){
 // Keep selected products between visits. Queries and unaccepted previews are transient.
 put(mixStore(),{mode:m.mode,sourceAge:person?.age,sourceCap:person?.cap,cap:m.cap,age:m.age,other:m.other,active:m.active,free:m.free,key:m.browse.key,
   slots:m.slots.map(({key,id})=>({key,id}))})
}
function restoreMix(mode){
 const data=read(mixStore(),null),m=makeMixer(person,mode||'free')
 if(!data)return m
 m.mode=data.mode==='set'?'set':'free'
 for(const [target,source] of [[m,data],[m.other,data.other||{}]]){
  if((!person||person.age===data.sourceAge)&&Number.isInteger(source.age)&&source.age>=0&&source.age<18)target.age=source.age
  if(Number.isInteger(source.cap)&&source.cap>=0&&source.cap<1e8&&(!person||person.cap===data.sourceCap))target.cap=source.cap
 }
 if(mode)changeMixMode(m,mode)
 if(validShelf(data.key))m.browse.key=data.key
 const ok=(id,mode)=>index.has(id)&&mixAgeOk(byId(id),m.mode===mode?m.age:m.other.age)
 if(Array.isArray(data.free))m.free=uniq(data.free.filter(id=>ok(id,'free'))).slice(0,6)
 if(Array.isArray(data.slots)&&data.slots.length&&data.slots.length<=6&&data.slots.every(s=>validShelf(s?.key))){
  const taken=new Set()
  m.slots=data.slots.map(({key,id})=>{
   const s=mixBlank(key)
   if(ok(id,'set')&&!taken.has(id)&&shelfHas(key,byId(id))){s.id=id;taken.add(id)}
   return s
  })
  if(Number.isInteger(data.active)&&m.slots[data.active])m.active=data.active
 }
 return m
}
function startMix(options={},push=false){
 const {mode,key,keys,cap,age,q}=options
 const m=restoreMix(mode),before=clone(m)
 if(keys){m.slots=keys.map(mixBlank);m.active=0}
 if(age){
  m.age=age
  if(m.mode==='free')m.free=m.free.filter(id=>mixAgeOk(byId(id),age))
 }else if(!person&&key&&!kidShelves.includes(key)&&key!=='all')m.age=0
 if(cap)m.cap=cap
 if(key||q)m.browse={...mixBlank(key||'all'),q:q||'',limit:cap||0}
 if(options.palette&&m.mode==='free'&&colorShelves.includes(key)&&shelfProducts(key).some(hasSwatch))m.browse.palette=true
 const changed=mixPicks(m).join()!==mixPicks(before).join()
 openPane('mix',{m,undoMix:changed?before:null,status:changed?'New mix started.':''},push)
}
function mixDeepLink(){
 const parts=/^#(mix|shop)(?:=([a-z,]+))?(?:[&?](.+))?$/.exec(location.hash)
 if(!parts)return false
 const params=new URLSearchParams(parts[3]||'')
 const set=parts[1]==='mix',keys=parts[2]?.split(',')||[]
 if(keys.length>6||!keys.every(validShelf)||!set&&keys.length>1)return false
 const age=Number(params.get('age')),amount=Math.round(Number(params.get('budget'))*100)
 if(!Number.isInteger(age)||age<0||age>17||!Number.isInteger(amount)||amount<0||amount>=1e8)return false
 startMix({mode:set?'set':'free',keys:set&&keys.length?keys:undefined,key:set?'':keys[0]||'all',q:set?'':(params.get('q')||'').trim().slice(0,110),age,cap:amount,palette:params.get('view')==='palette'})
 if(location.protocol!=='file:')try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 return true
}
function mixSave(m,previous,msg=''){
 if(previous)route.undoMix=previous
 route.status=msg
 storeMix(m)
}
function mixMain(){
 const {m}=route,v=mixView(m),set=m.mode==='set'
 sheet.className='mixer'
 const count=m.slots.filter(s=>s.id).length
 const tabs=mixPill('mode','Shop freely'+(set&&m.free.length?' · '+m.free.length:''),'free',!set)+mixPill('mode','Build a set'+(!set&&count?' · '+count:''),'set',set)
 sheet.innerHTML='<div class="mx-head">'+
  (stack.length?act('back','','left','close','aria-label="Back"'):'')+
  '<h2 id="sheet-title" tabindex="-1">Mix <i>&amp;</i> match</h2><div class="mx-switch">'+tabs+'</div>'+
  '<div class="mx-head-spacer"></div>'+act('close','','cross','close','aria-label="Close"')+'</div>'+
  '<div class="mx-panel"><div class="mx-main">'+
   '<div class="mx-search"><label class="searchbar">'+ic('search')+'<input type="search" id="mx-query" placeholder="'+(set?'Search '+esc(shelfLabel(v.key)):'Find a gift or brand')+'" aria-label="Search gifts" value="'+esc(v.q)+'" autocomplete="off" maxlength="110"></label>'+
   mixButton('settings',ic('tune')+'<span>'+(m.age?'Age '+m.age:'Age')+' · '+(m.cap?money(m.cap):'Budget')+'</span>','mx-config')+'</div>'+
   '<div id="mx-tabs" class="mx-tabs"></div><div class="body mx-scroll"><div id="mx-results"></div></div></div>'+
   '<aside class="mx-tray" aria-label="Your mix"></aside></div>'
 if(!sheet.open)sheet.showModal()
 $('#sheet-title').focus({preventScroll:true})
 mxTabs()
 mixRenderResults()
 mixTray()
 const active=$('.mx-tabs [aria-pressed=true]'),bar=$('#mx-tabs')
 if(active){
  bar.scrollLeft=route.tabOffset||0
  if(active.offsetLeft<bar.scrollLeft||active.offsetLeft+active.offsetWidth>bar.scrollLeft+bar.clientWidth)
   bar.scrollLeft=Math.max(0,active.offsetLeft-70)
 }
 if(route.offset)$('.mx-scroll').scrollTop=route.offset
}
function mxTabs(){
 const {m}=route,v=mixView(m),set=m.mode==='set'
 const active=set?shelfLabel(v.key):''
 $('#mx-tabs').innerHTML=set?'<div class="mx-active"><span>'+(m.active+1)+' / '+m.slots.length+'</span><strong>'+(v.id?'Replace':'Pick')+' · '+esc(active)+'</strong>'+
  mixButton('edit','Edit set'+ic('down'),'mx-text')+'</div>':
  uniq([...(m.age?['all',...kidShelves]:generalShelves),v.key]).map(k=>mixPill('shelf',shelfLabel(k),k,v.key===k)).join('')
}
function mixCard(p,m){
 const id=p.id,on=mixPicks(m).includes(id),current=m.mode==='free'||mixView(m).id===id
 const detailed=!!p.shade&&(!colorShelves.includes(mixView(m).key)||mixView(m).sort)
 const name=p.shade||p.name,meta=[detailed?nameOfLine(p):p.shade?p.shadeNote:p.category==='books'?p.author:p.category==='bricks'?p.group:p.brand,
   mixAgeLabel(p),p.pieces?p.pieces.toLocaleString('en-US')+' pcs':''].filter(Boolean)
 const cost=money(cents(id))
 const tint=p.hex&&/^#[a-f0-9]{6}$/i.test(p.hex)?p.hex:''
 const ref=REFERENCES[id]
 const preview=ref?'<span class="mx-proof">'+esc(ref.short)+'</span>':''
 const hint=p.availability?'<small class="over">Backorder</small>':''
 const verb=on?(current?'Remove ':'Already picked '):m.mode==='set'&&mixView(m).id?'Replace with ':'Add '
 return '<article class="mx-card'+(on?' is-picked':'')+(tint?' has-color':'')+'">'+
  mixButton('info','<span class="mx-art">'+(tint?'<i style="--shade:'+tint+'"></i>':'')+img(p,'',true)+'</span>'+
  '<strong>'+esc(name)+'</strong><small>'+esc(meta.join(' · '))+'</small><b>'+cost+'</b>'+hint+preview,'mx-detail',id,
  'aria-label="Details for '+esc(label(p))+' · '+cost+'"')+
  mixButton('pick','<span>'+ic(on?'check':'plus')+'</span>','mx-add',id,'aria-pressed="'+on+'" aria-label="'+verb+esc(label(p))+' · '+cost+'"'+(on&&!current?' disabled':''))+'</article>'
}
function mxSelect(id,label,entries,value){
 return '<label class="mx-select'+(value?' applied':'')+'"><span>'+esc(entries.find(e=>String(e[0])===String(value))?.[1]||label)+ic('down')+'</span><select id="mx-'+id+'" aria-label="'+label+'">'+mixMenus(entries,value)+'</select></label>'
}
function mixPalette(all,m){
 const groups=new Map(),picked=new Set(mixPicks(m))
 for(const p of all){
  const line=nameOfLine(p)
  if(!groups.has(line))groups.set(line,[])
  groups.get(line).push(p)
 }
 return [...groups].map(([line,items])=>{
  const prices=items.map(p=>cents(p.id)),min=Math.min(...prices),max=Math.max(...prices)
  const swatches=items.map(p=>{
   const on=picked.has(p.id),cost=money(cents(p.id))
   const description=esc([p.shade,p.shadeNote,cost].filter(Boolean).join(' · '))
   return mixButton('pick','<span style="background:'+p.hex+'">'+(on?ic('check'):'')+'</span>','mx-swatch',p.id,
    'aria-pressed="'+on+'" aria-label="'+(on?'Remove ':'Add ')+esc(label(p))+' · '+cost+'" data-shade="'+description+'" title="'+description+'"')
  }).join('')
  return '<section class="mx-formula" aria-label="'+esc(line)+'">'+img(items[0],'mx-bottle',true)+
   '<div class="mx-formula-heading"><b>'+esc(line)+'</b><small>'+money(min)+(max>min?'–'+money(max):'')+'</small></div>'+
   '<div class="mx-palette">'+swatches+'</div></section>'
 }).join('')
}
function mixTools(m,v,n,fits){
 const family=colorShelves.includes(v.key),lego=v.key==='lego',books=v.key==='books'
 const rows=v.palette?shelfProducts(v.key).filter(hasSwatch):shelfProducts(v.key)
 const groups=uniq(rows.map(p=>p.group)).sort()
 const lines=family?uniq(rows.map(nameOfLine).filter(Boolean)):[]
 const order=[['','Suggested'],['cost','Price ↑'],['high','Price ↓'],...(lego?[['pieces','Most pieces'],['simple','Fewest pieces']]:[]),...(family?[['tone','By color']]:[])]
 const sort=mxSelect('sort','Sort gifts',order,v.sort)
 const prices=mxSelect('limit','Price per gift',[['0','Any price'],...uniq([1500,2500,5000,10000,20000,v.limit]).filter(Boolean).sort((a,b)=>a-b).map(s=>[s,'Up to '+money(s)])],v.limit)
 const group=(v.key==='all'||groups.length<2)?'':mxSelect('group',lego?'Theme':books?'Book type':'Product type',[['',lego?'All themes':books?'All books':'All types'],...(lines.length&&!v.palette?[['Shades','Shades only']]:[]),...groups.map(g=>[g,g])],v.group)
 const kinds=lines.length?mxSelect('line','Formula',[['','All formulas'],...lines.map(k=>[k,k])],v.line):''
 const toggle=lines.length&&m.mode==='free'?mixButton('palette',v.palette?'Photos':'<i aria-hidden="true"></i>Palette','mx-pill mx-view'):''
 const colors=v.palette&&!v.tones.length?'<p class="mx-color-note">Tap a shade to add it. Open your pick to see the photo. Colors are approximate.</p>':lines.length?'<div class="mx-tones">'+toneNames.filter(t=>rows.some(p=>p.tone===t)||v.tones.includes(t)).map(t=>{
   const swatch=rows.find(p=>p.tone===t&&/^#[a-f0-9]{6}$/i.test(p.hex))?.hex||'#eee'
   return mixButton('tone','<span style="background:'+swatch+'">'+(v.tones.includes(t)?ic('check'):'')+'</span>'+esc(t),'mx-tone',t,'aria-pressed="'+v.tones.includes(t)+'"')
 }).join('')+'</div><p class="mx-color-note">Brand swatches vary by screen. Check the shade on skin at the store.</p>':''
 const clear=v.fit||v.tones.length||v.group||v.line||v.limit||v.research||v.q||v.sort
 return '<div class="mx-tools"><b role="status">'+n.toLocaleString('en-US')+' '+(v.palette?(n===1?'shade':'shades'):(n===1?'gift':'gifts'))+'</b>'+toggle+
   (fits?mixPill('fits',m.slots.length===1?'Fits budget':'Fits all '+m.slots.length,'',v.fit):'')+group+kinds+sort+prices+
   mixPill('research','With sources','',v.research)+(clear?mixButton('reset','Clear filters','mx-text'):'')+'</div>'+colors
}
function mixRenderResults(){
 const m=route.m,v=mixView(m)
 const results=mixOrder(mixShelf(m,v),v)
 const fits=m.mode==='set'&&m.cap?mixFits(m,results):null
 const all=fits&&v.fit?results.filter(p=>fits.has(p.id)):results
 const n=all.length
 const count=v.count||mixPageSize(),top=all.slice(0,count)
 const cards=[]
 let line=null
 if(!v.palette)for(const p of top){
  const next=nameOfLine(p)
  if(colorShelves.includes(v.key)&&next!==line&&!v.sort&&next){
   cards.push('<div class="mx-line"><b>'+esc(next)+'</b><small>'+all.filter(t=>nameOfLine(t)===next).length+' shades</small></div>')
  }else if(colorShelves.includes(v.key)&&line&&!next&&!v.sort)cards.push('<div class="mx-line"><b>More makeup</b></div>')
  line=next
  cards.push(mixCard(p,m))
 }
 const term=mixRequest(v.q)
 const shortcuts=m.mode!=='free'||!term?'':term.mode==='set'?
  mixButton('interpret',ic('shine')+'Build a set · '+esc(term.keys.map(shelfLabel).join(' + '))+ic('right'),'mx-jump'):
  term.key!==v.key?mixButton('interpret','Explore '+esc(shelfLabel(term.key))+ic('right'),'mx-jump'):''
 const bookLink=v.key==='books'||!n&&v.q?mixButton('library',ic('search')+'Look up another book'+ic('out'),'mx-text mx-library'):''
 const recs=!v.palette&&m.mode==='free'&&v.q&&n&&(!term||!shortcuts)?boardSuggestion(all,v.q):''
 const empty=v.fit&&fits&&results.length?'<div class="mx-empty"><h3>No complete set at '+money(m.cap)+'</h3><p>Try another category, or see every price.</p>'+mixButton('fits','See all prices','secondary')+mixButton('settings','Edit budget','link')+'</div>':'<div class="mx-empty"><h3>No matches here</h3><p>Try a different search'+(m.age?' or change the age filter':'')+'.</p>'+mixButton('reset','Clear filters','secondary')+
  (m.mode==='set'?mixButton('edit','Change categories','link'):mixButton('shelf','Browse all gifts','link','all'))+'</div>'
 const list=v.palette?mixPalette(all,m):'<div class="mx-grid">'+cards.join('')+'</div>'
 const more=!v.palette&&n>count?mixButton('more','Show '+Math.min(n-count,mixPageSize())+' more · '+count+' of '+n,'secondary mx-more'):''
 const block=$('#mx-results')
 const pos=block.querySelector('.mx-tools')?.scrollLeft||0,colors=block.querySelector('.mx-tones')?.scrollLeft||0
 const hint=fits&&v.fit&&n?'<p class="mx-fit-note">Each of these leaves room for the rest of your set within '+money(m.cap)+'.</p>':''
 block.innerHTML=shortcuts+mixTools(m,v,n,fits)+hint+bookLink+recs+(n?list+more:empty)
 block.querySelector('.mx-tools').scrollLeft=pos
 if(block.querySelector('.mx-tones'))block.querySelector('.mx-tones').scrollLeft=colors
}
function mixTray(){
 const {m}=route,ids=mixPicks(m),n=ids.length,amt=mixTotal(m),left=m.cap-amt,set=m.mode==='set',full=set&&n===m.slots.length
 const slots=set?m.slots:m.free.map(id=>({id}))
 const recipe=set&&mixRecipes[mixRecipe(m)]?.[0]
 const forWho=person?'For '+esc(person.name):set?esc(recipe||'Your set'):'Your picks'
 const over=m.cap&&left<0
 const budget=m.cap?'<span class="'+(over?'over':'')+'">'+money(Math.abs(left))+(over?' over':' left')+'</span>':''
 const cta=mixButton('finish','See board'+ic('arrow'),'primary mx-finish','','aria-label="See my board"'+(!n?' disabled':''))
 const suggest=set&&!full?mixButton('suggest',ic('shine')+(n?'Fill gaps':'Suggest a set'),n?'secondary':'primary'):''
 const pieces=slots.map((s,i)=>{
  const p=s.id&&byId(s.id),head=set?shelfLabel(s.key):''
  const color=p?.hex&&/^#[a-f0-9]{6}$/i.test(p.hex)?p.hex:''
  const pic=p?(color?'<span class="mx-dot" style="background:'+color+'"></span>':'')+img(p):ic('plus')
  const text=set?'<span><b>'+esc(head)+'</b>'+(p?'<small>'+esc(p.shade||p.name)+'</small>':'')+'</span>':p.shade?'<span class="mx-shade-name">'+esc(p.shade)+'</span>':''
  return '<div class="mx-piece'+(set&&i===m.active?' current':'')+(p?' filled':'')+'">'+
    mixButton(set?'slot':'info','<span class="mx-tile">'+pic+'</span>'+text,'mx-open-slot',set?i:s.id,
     'aria-label="'+(set?(p?'Replace ':'Pick ')+esc(head)+(p?', '+esc(p.name):''):esc(p.name))+'"'+(set?' aria-pressed="'+(i===m.active)+'"':''))+
    (p?mixButton('remove',ic('cross'),'mx-remove',s.id,'aria-label="Remove '+esc(p.name)+' from mix"'):'')+'</div>'
 }).join('')
 const undo=route.undoMix?mixButton('undo',ic('restore')+'Undo','mx-text'):''
 const title='<div class="mx-tray-title"><strong>'+forWho+'</strong></div>'
 const empty=!set&&!n&&m.browse.palette?'<div class="mx-invite">'+ic('plus')+'<p>Pick up to six shades to see them together.</p></div>':!set&&!n?'<div class="mx-invite">'+ic('plus')+'<p>Tap <b>+</b> to collect up to six gifts from any category.</p></div>':''
 const footnote=!set&&n===6?'Six gifts fill a board. Remove a pick to add another.':set&&!n?'Choose one gift per spot or preview a suggestion.':''
 const current=!landing&&quantity(b)&&m.mode==='free'&&b.ids.some((k,i)=>b.on[i]&&!ids.includes(k))?mixButton('include',ic('plus')+'Use board picks','mx-text'):''
 const line='<div class="mx-summary">'+(person?'<small class="mx-for">'+esc(person.name)+'</small>':'')+'<div><b>'+money(amt)+'</b> <small>'+n+(set?' of '+m.slots.length:n===1?' gift':' gifts')+'</small></div>'+budget+'</div>'
 const match=!current&&mixCompanions(m)
 const next=match?mixButton('pair',esc(match.title)+ic('right'),'mx-text mx-pair-link'):''
 const old=$('.mx-pieces')?.scrollLeft||0
 $('.mx-tray').innerHTML=title+empty+'<div class="mx-pieces '+(set?'planned':'loose')+'">'+pieces+'</div>'+
  '<div class="mx-caption"><span role="status"'+(match?' class="sr"':'')+'>'+esc(route.status||footnote)+'</span>'+next+undo+(!set&&n?mixButton('clear','Clear','mx-text','','aria-label="Clear picks"'):'')+current+'</div>'+
  '<div class="mx-end">'+line+'<div class="mx-act">'+suggest+(!set||n?cta:'')+'</div></div>'
 const strip=$('.mx-pieces')
 strip.scrollLeft=old
 const focus=strip.querySelector('.current')
 if(focus&&strip.scrollWidth>strip.clientWidth){
  const a=focus.getBoundingClientRect(),r=strip.getBoundingClientRect()
  if(a.right>r.right||a.left<r.left)strip.scrollLeft+=a.left-r.left-12
 }
}


function mixSettings(){
 const {draft:m}=route
 const ages=[[0,'Any age'],...Array.from({length:17},(_,i)=>[i+1,'Age '+(i+1)])]
 const cap=m.cap?m.cap/100:''
 const content='<label>Kid’s age<select id="mx-age">'+mixMenus(ages,m.age)+'</select></label>'+
 '<label>Total budget ($)<input id="mx-budget" type="number" inputmode="decimal" min="0.01" max="999999" step=".01" value="'+cap+'" placeholder="No limit"></label>'
 modal('Age & budget','<div class="mx-form">'+content+'</div><div class="mx-quick">'+[50,75,100,150,200,0].map(n=>mixButton('amount',n?'$'+n:'No limit','mx-pill',n)).join('')+'</div>'+
 '<p class="sub spaced">Age filters toys, LEGO and books by their listed age ranges. Suggestions stay within your total before tax and shipping.</p><p id="mx-warning" class="over" role="status"></p>',act('mix-apply-settings','Apply','','primary'))
}
function mixEdit(){
 const {draft:m}=route,recipe=mixRecipe(m)||''
 const choices=Object.keys(shelves).map(k=>[k,shelfLabel(k)])
 modal('Build a set','<p>Choose one category per spot. You can use the same category more than once.</p>'+
 '<div class="mx-form"><label>Start with a set<select id="mx-recipe">'+mixMenus([['','Custom set'],...Object.entries(mixRecipes).map(([k,[title]])=>[k,title])],recipe)+'</select></label></div>'+
 '<div class="mx-edit-list">'+m.slots.map((s,i)=>'<div><label><span>'+(i+1)+'</span><select aria-label="Category '+(i+1)+'" data-mx-index="'+i+'">'+mixMenus(choices,s.key)+'</select></label>'+
 mixButton('minus',ic('cross'),'close',i,'aria-label="Remove category '+(i+1)+'"'+(m.slots.length===1?' disabled':''))+'</div>').join('')+'</div>'+
 (m.slots.length<6?mixButton('plus',ic('plus')+'Add category','secondary wide'):'')+
 '<p class="sub spaced">Changing a category clears its pick. You can undo the change.</p>',act('mix-apply-edit','Shop this set','arrow','primary'))
}
function mixPreview(){
 const {m,plan}=route
 if(!plan.possible){
  const low=plan.reason==='budget'
  const message=low?'With your picks and filters, the lowest total is '+money(plan.minimum)+'. That’s '+money(plan.minimum-m.cap)+' over your budget.':
    plan.reason==='empty'?'At least one category has no available matches. Try clearing its filters or changing a category.':
    'The remaining spots need different products. Try widening the search or changing a category.'
  modal('No full set yet','<p>'+esc(message)+'</p><p class="sub spaced">Your picks are still in place.</p>',act('back','Keep browsing','','secondary')+mixButton(low?'preview-settings':'preview-edit',low?'Edit budget':'Edit set','primary'))
  return
 }
 const cards=plan.ids.map((id,i)=>{
  const p=byId(id),s=m.slots[i],reason=REFERENCES[id]?.short||p.shadeNote||mixAgeLabel(p)||p.group
  return mixButton('suggestion','<span class="pic-box">'+img(p)+'</span><span><small>'+esc(shelfLabel(s.key))+' · '+(s.id?'Your pick':'Suggested')+'</small><strong>'+esc(p.name)+'</strong><small>'+esc(reason)+'</small></span><b>'+money(cents(id))+'</b>','mx-proposal',id)
 }).join('')
 const cap=m.cap?' of '+money(m.cap):''
 modal('How about these?', '<div class="mx-cost">'+money(plan.cost)+'<small>'+cap+' before tax and shipping</small></div>'+cards+
  '<p class="sub spaced" role="status">'+(route.same?'No fresh combination fits these filters. ': '')+'Your picks stay put when you try another set.</p>',
  mixButton('again',ic('restore')+'Try another','secondary','',''+(route.same?'disabled':''))+mixButton('accept','Use this set','primary'))
}
function mixPair(){
 const {m}=route,{chosen,items,color,title,topic}=mixCompanions(m)
 const cost=cents(chosen.id),budget=m.cap?' · '+money(m.cap-cost)+' left':''
 const intro=color?'Ranked by the distance between brand swatches. Sheer and glossy colors can look different on skin.':
  'Keep the story going with '+(items.length===1?'a book':'books')+' about '+topic+'.'
 const picture=p=>'<span class="pic-box">'+(color?'<i style="background:'+p.hex+'"></i>':'')+img(p)+'</span>'
 const anchor='<div class="mx-pair-anchor">'+picture(chosen)+'<span><small>Your pick · '+money(cost)+budget+'</small><b>'+esc(label(chosen))+'</b></span></div>'
 const rows=items.map(p=>{
  const desc=color?p.shadeNote:[mixAgeLabel(p),REFERENCES[p.id]?.short].filter(Boolean).join(' · ')
  const body=picture(p)+'<span><small>'+esc(color?nameOfLine(p):p.author)+'</small><b>'+esc(p.shade||p.name)+'</b><small>'+esc(desc)+'</small>'+
   '<span class="mx-pair-price">'+money(cents(p.id))+' · '+money(cents(p.id)+cost)+' together</span></span>'
  return '<div class="mx-pair-row">'+mixButton('info',body,'mx-pair-detail',p.id)+
   mixButton('detail-pick',ic('plus'),'mx-pair-add',p.id,'aria-label="Add '+esc(label(p))+' to mix"')+'</div>'
 }).join('')
 modal(title,anchor+'<p class="sub mx-pair-note">'+esc(intro)+'</p>'+rows,act('back','Keep browsing','left','secondary'))
}
function mixPane(){
 if(route.page==='mix')mixMain()
 else if(route.page==='mix-pair')mixPair()
 else if(route.page==='mix-settings')mixSettings()
 else if(route.page==='mix-edit')mixEdit()
 else if(route.page==='mix-preview')mixPreview()
}
function mixChoiceButtons(p,m){
 const picked=mixPicks(m).includes(p.id)
 const same=m.mode==='free'||mixView(m).id===p.id
 const blocked=picked&&!same||(!picked&&m.mode==='free'&&m.free.length===6)
 const text=blocked?(picked?'Picked':'Board full'):picked?'Remove':m.mode==='set'&&mixView(m).id?'Replace pick':'Add to mix'
 return ext(p.url,'Shop · '+money(cents(p.id))+ic('out'),'btn secondary')+mixButton('detail-pick',text,'primary',p.id,blocked?'disabled':'')
}
function finishMix(m){
 const x=mixToBoard(m)
 if(!x)return
 const previous=valid(work.own)
 const changed=previous&&JSON.stringify(previous)!==JSON.stringify(x)
 if(changed&&!saved.some(s=>s.uid===person?.uid&&JSON.stringify(valid(s.b))===JSON.stringify(previous))){
  saved.unshift({b:previous,uid:person?.uid});put('saved',saved)
 }
 if(person)person.cap=x.cap
 storeMix(m)
 clearFilter();go('own',x)
 if(changed)showNote('Your earlier board is in Saved')
}
function mxRefresh(scroll=true){
 if(scroll){route.offset=0;$('.mx-scroll').scrollTop=0}
 mixRenderResults()
 mixTray()
}
function mxReopen(){
 route.offset=0
 route.tabOffset=0
 mixMain()
}
function mxChangeDraft(draft,msg){
 route=stack.pop()
 const before=route.m
 route.m=draft
 mixSave(draft,before,msg)
 mxReopen()
}
function mixTap(id){
 const m=route.m,v=mixView(m),was=mixPicks(m).includes(id),before=clone(m)
 if(!pickMix(m,id)){
  route.status='Remove a pick to make room.'
  mixTray()
  return
 }
 const shade=v.palette?byId(id).shade:''
 mixSave(m,before,shade?shade+(was?' removed':' added'):was?'Removed':v.id&&before.mode==='set'&&before.slots[before.active].id?'Pick changed':'Added')
 if(v!==mixView(m))mxReopen()
 else {
  mxRefresh(false)
  if(v.palette&&!was){
   const strip=$('.mx-pieces')
   strip.scrollLeft=strip.scrollWidth
  }
  if(v.palette)sheet.querySelector('.mx-swatch[data-id="'+id+'"]')?.focus({preventScroll:true})
 }
}
function mixAction(a,id){
 const {m,draft}=route,v=m&&mixView(m)
 switch(a){
  case 'mix-mode':{
   if(m.mode===id)return
   changeMixMode(m,id)
   if(id==='set'&&!m.slots.some(s=>s.id)&&!m.age&&colorShelves.includes(m.browse.key)&&mixRecipe(m)==='play'){
    m.slots=mixRecipes.face[1].map(mixBlank);m.active=0
   }
   route.status='';route.undoMix=null
   storeMix(m);mxReopen();break
  }
  case 'mix-shelf':m.browse=mixBlank(id);route.status='';mxReopen();break
  case 'mix-slot':m.active=+id;route.status=mixView(m).id?'Choose a replacement':'';mxReopen();break
  case 'mix-info':openPane('item',{id,mixing:true,m},true);break
  case 'mix-pair':if(mixCompanions(m))openPane('mix-pair',{m},true);break
  case 'mix-detail-pick':{
   route=stack.pop()
   if(route.page==='mix-pair')route=stack.pop()
   mixMain();mixTap(id);break
  }
  case 'mix-pick':mixTap(id);break
  case 'mix-remove':{
   const before=clone(m)
   if(m.mode==='free')m.free.splice(m.free.indexOf(id),1)
   else {m.active=m.slots.findIndex(s=>s.id===id);mixView(m).id=''}
   mixSave(m,before,'Removed')
   if(m.mode==='free')mxRefresh(false);else mxReopen()
   break
  }
  case 'mix-clear':{const before=clone(m);m.free=[];mixSave(m,before,'Picks cleared');mxRefresh(false);break}
  case 'mix-include':{
   const picks=uniq([...m.free,...b.ids.filter((k,i)=>b.on[i])])
   if(picks.length>6||picks.some(k=>!mixAgeOk(byId(k),m.age))){route.status='Check the age filter and space for six gifts.';mixTray();break}
   const before=clone(m);m.free=picks;mixSave(m,before,'Board picks added');mxRefresh(false);break
  }
  case 'mix-undo':route.m=route.undoMix;route.undoMix=null;route.status='Undone';storeMix(route.m);mxReopen();break
  case 'mix-reset':Object.assign(v,mixBlank(v.key),{id:v.id,palette:v.palette,keyword:undefined,typed:false});$('#mx-query').value='';mxRefresh();break
  case 'mix-palette':{
   v.palette=!v.palette;v.count=0
   if(v.palette&&v.group&&!shelfProducts(v.key).some(p=>p.group===v.group&&hasSwatch(p)))v.group=''
   mxRefresh();$('.mx-tools').scrollLeft=0;$('.mx-view')?.focus({preventScroll:true});break
  }
  case 'mix-fits':v.fit=!v.fit;v.count=0;mxRefresh();break
  case 'mix-research':v.research=!v.research;v.count=0;mxRefresh();break
  case 'mix-tone':v.tones=v.tones.includes(id)?v.tones.filter(k=>k!==id):v.tones.concat(id);v.count=0;mxRefresh();break
  case 'mix-more':v.count=(v.count||mixPageSize())+mixPageSize();mxRefresh(false);break
  case 'mix-library':openPane('library',{query:''},true);break
  case 'mix-interpret':{
   const r=mixRequest(v.q)
   if(!r)break
   if(r.keys){const before=clone(m);changeMixMode(m,'set');m.slots=r.keys.map(mixBlank);m.active=0;route.undoMix=before}
   else m.browse={...mixBlank(r.key),q:r.q||'',limit:r.cap||0}
   if(r.age&&!mixPicks(m).some(k=>!mixAgeOk(byId(k),r.age)))m.age=r.age
   if(r.cap)m.cap=r.cap
   mxReopen();break
  }
  case 'mix-settings':case 'mix-edit':openPane(a,{draft:clone(m)},true);break
  case 'mix-amount':$('#mx-budget').value=+id||'';break
  case 'mix-apply-settings':{
   const input=$('#mx-budget'),age=Number($('#mx-age').value)
   if(!input.reportValidity())return
   const ids=mixPicks(draft)
   if(ids.some(k=>!mixAgeOk(byId(k),age))){
    $('#mx-warning').textContent='Some picks fall outside that age. Remove those picks or choose another age.'
    return
   }
   draft.cap=Math.round((Number(input.value)||0)*100);draft.age=age
   mxChangeDraft(draft,'Filters updated');break
  }
  case 'mix-plus':draft.slots.push(mixBlank('all'));mixEdit();break
  case 'mix-minus':draft.slots.splice(+id,1);mixEdit();break
  case 'mix-apply-edit':draft.active=Math.max(0,draft.slots.findIndex(s=>!s.id));mxChangeDraft(draft,'Set updated');break
  case 'mix-suggest':openPane('mix-preview',{m,plan:mixProposal(m)},true);break
  case 'mix-again':{
   const prev=route.plan.ids
   route.plan=mixProposal(m,prev);route.same=route.plan.ids.join()===prev.join()
   mixPreview();break
  }
  case 'mix-preview-settings':case 'mix-preview-edit':route=stack.pop();mixMain();mixAction(a.endsWith('settings')?'mix-settings':'mix-edit');break
  case 'mix-suggestion':openPane('item',{id,idea:true},true);break
  case 'mix-accept':{
   const before=clone(m)
   m.slots.forEach((s,i)=>s.id=route.plan.ids[i])
   route=stack.pop()
   mixSave(m,before,'Set added. Tap a spot to swap.')
   mxReopen();break
  }
  case 'mix-finish':finishMix(m);break
 }
}
// Keep the shade name beside its formula while comparing colors with a mouse or keyboard.
for(const event of ['pointerover','focusin','pointerout','focusout'])document.addEventListener(event,e=>{
 const swatch=e.target.closest?.('.mx-swatch')
 if(!swatch||window.matchMedia('(max-width: 680px)').matches||swatch.contains(e.relatedTarget))return
 const heading=swatch.closest('.mx-formula').querySelector('.mx-formula-heading small')
 if(!heading.dataset.price)heading.dataset.price=heading.textContent
 heading.textContent=event.endsWith('out')?heading.dataset.price:swatch.dataset.shade
})
document.addEventListener('input',e=>{
 if(e.target.id!=='mx-query'||route?.page!=='mix')return
 const m=route.m,v=mixView(m)
 v.q=e.target.value;v.count=0
 if(m.mode==='free'){
  const match=mixRequest(v.q)
  if(match?.mode==='free'&&(v.key==='all'||v.typed||generalShelves.includes(match.key)||!shelfProducts(v.key).some(p=>mixMatch(p,v.q)))){
   m.browse={...mixBlank(match.key),typed:true,q:v.q,keyword:match.q,limit:match.cap||0}
   if(match.age&&!m.free.some(k=>!mixAgeOk(byId(k),match.age)))m.age=match.age
   mxTabs()
  }else if(v.typed){
   m.browse={...mixBlank('all'),q:v.q}
   mxTabs()
  }
 }
 mxRefresh()
})
document.addEventListener('change',e=>{
 const t=e.target
 if(route?.page==='mix-edit'){
  if(t.id==='mx-recipe'&&t.value){route.draft.slots=mixRecipes[t.value][1].map(mixBlank);mixEdit()}
  if(t.hasAttribute('data-mx-index')){
   const i=+t.dataset.mxIndex
   if(route.draft.slots[i].key!==t.value)route.draft.slots[i]=mixBlank(t.value)
   $('#mx-recipe').value=mixRecipe(route.draft)||''
  }
  return
 }
 if(route?.page!=='mix'||!['mx-sort','mx-group','mx-line','mx-limit'].includes(t.id))return
 const v=mixView(route.m)
 v[t.id.slice(3)]=t.id==='mx-limit'?Number(t.value):t.value
 v.count=0
 mxRefresh();$('#'+t.id)?.focus({preventScroll:true})
})


function mixBoardLink(){
 if(b.key==='own')return act('continue-mix','Keep mixing','swap','link mix-entry')
 const key=template().tag==='Beauty'?'makeup':b.ids.some(id=>byId(id).category==='bricks')?'lego':''
 const label=key==='makeup'?'All makeup':key==='lego'?'All LEGO':''
 return '<div class="mix-entry">'+act('studio','Mix &amp; match','swap','link')+(key?mixButton('from-board',label+ic('right'),'link',key):'')+'</div>'
}
function resumeMixer(){
 const ids=b.ids.filter((_,i)=>b.on[i])
 const m=restoreMix()
 if(b.key==='own'){
  if(ids.length&&m.slots.map(s=>s.id).filter(Boolean).join()===ids.join())changeMixMode(m,'set')
  else changeMixMode(m,'free')
  m.cap=b.cap;m.age=b.forAge||person?.age||0
  if(!ids.length||mixPicks(m).join()!==ids.join()){
   m.free=ids
   const shelf=['makeup','books','lego'].find(key=>ids.length&&ids.every(k=>shelfHas(key,byId(k))))
   m.browse=mixBlank(shelf||'all')
  }
 }
 openPane('mix',{m,undoMix:null})
}
function mixStory(x){
 const ps=x.ids.map(byId)
 if(x.ids.includes('bk501')&&x.ids.includes('l43282')&&x.ids.includes('ree9ce6'))return 'Hand them the tool belt and pretend Moana’s boat needs a repair. At bedtime, meet the mechanic who fixes the prince’s spaceship.'
 if(x.ids.includes('bk501')&&ps.some(p=>shelfHas('stem',p))&&ps.some(p=>shelfHas('princess',p)))return 'Let them invent something for a princess, then read about the mechanical genius who fixes a spaceship on the way to a space parade.'
 if(ps.every(p=>p.category==='books'))return 'Let them choose the first story. Write a date inside the cover for the next one you’ll read together.'
 if(ps.every(p=>p.category==='beauty'))return 'See your colors together. Try a different shade with Swap, or check each one at the store.'
 if(ps.every(p=>p.category==='bricks'))return 'Choose a set to start together and save the next build for a rainy afternoon.'
 if(ps.some(p=>shelfHas('books',p))&&ps.length>1)return 'An afternoon of play, then a story to read together before lights out.'
 if(ps.some(p=>shelfHas('coffee',p))&&ps.some(p=>shelfHas('mugs',p)))return 'Make the first cup for them. Tuck a note in the mug for the next quiet morning you’ll share.'
 return 'Move the pieces around, swap a gift or review the ones you’ve picked.'
}

