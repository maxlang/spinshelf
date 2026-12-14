'use strict'
const $=s=>document.querySelector(s)
const $$=s=>[...document.querySelectorAll(s)]
const esc=v=>String(v??'').replace(/[<>"'&]/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&#39;','"':'&quot;'}[x]))
const siteBase=location.origin+location.pathname
const icons={
 out:'<path d="M6 18 18 6M6 6h12v12"/>',
 list:'<path d="m2 6 1.5 1.5L6 4m4 2h12M2 13l1.5 1.5L6 11m4 2h12M2 20l1.5 1.5L6 18m4 2h12"/>',
 arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
 heart:'<path d="M20.8 5.9c-2.3-2.4-6.1-2.3-8.8.9-2.7-3.2-6.5-3.3-8.8-.9C-.7 10.3 4 15 12 21c8-6 12.7-10.7 8.8-15.1Z"/>',
 left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',down:'<path d="m6 9 6 6 6-6"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.6"/><path d="m16.3 16.3 5 5"/>',
 share:'<path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/>',
 bag:'<path d="M4.5 7h15l1.3 12.5a2 2 0 0 1-2 2H5.2a2 2 0 0 1-2-2Z"/><path d="M8.5 9.5V6a3.5 3.5 0 1 1 7 0v3.5"/>',
 check:'<path d="m5 12 4.5 4.5 9.5-10"/>',plus:'<path d="M4 12h16M12 4v16"/>',cross:'<path d="m6 6 12 12m0-12L6 18"/>',
 tune:'<path d="M3 6h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="6" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 clock:'<path d="M3 11a9 9 0 1 1 2 7m-2-7V5m0 6h5M12 7v5l4 2"/>',
 swap:'<path d="M3 7h17l-4-4m5 14H4l4 4"/>',
 pin:'<path d="m14 3 7 7-3 1-5 5-1 4-8-8 4-1 5-5ZM3 21l5-5"/>',
 medal:'<circle cx="12" cy="9" r="7"/><path d="m8 15-2 7 6-3 6 3-2-7M9 9l2 2 4-4"/>',
 shine:'<path d="M11 2C10 10 9 11 2 12c7 1 8 2 9 10 1-8 2-9 9-10-7-1-8-2-9-10ZM19 2v5M16.5 4.5h5"/>',
 edit:'<path d="m4 16 13-13 4 4L8 20l-5 1 1-5Zm11-11 4 4"/>',
 restore:'<path d="M4 5v6h6M4 11a8.5 8.5 0 1 1 1 6"/>',
 hand:'<path d="m8.5 12-3-2C3 9 2 11 4 13l6 7c2 2 9 2 10-4V9c0-2-3-2-3 0V7c0-2-3-2-3 0V6c0-2-3-2-3 0v3-5c0-2-3-2-3 0Z"/>',
 gift:'<rect x="2.5" y="8" width="19" height="4" rx="1"/><path d="M4 12v9h16v-9M12 8v13M12 8C11 1 5 1 5 5c0 3 5 3 7 3s7 0 7-3c0-4-6-4-7 3Z"/>',
 outdoors:'<path d="m2 19 7-13 4 7 3-5 6 11ZM5.7 12l2.6 1 1.4-2 2 1M18 4h.1"/><circle cx="17.5" cy="4.5" r="2.3"/>',
 rail:'<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M6 11h12M9 18l-3 4m9-4 3 4M9 14h.1M15 14h.1M12 3v8"/>',
 build:'<rect x="2" y="9" width="20" height="11" rx="1.5"/><path d="M5 9V5h5v4m4 0V5h5v4"/>',
 coffee:'<path d="M3 9h14v5a7 7 0 0 1-14 0ZM17 10c7-1 7 7-1 7M7 6V3m5 3V3"/>',
 look:'<path d="M8 4c1 5 7 5 8 0l6 4-3 5-2-1v9H7v-9l-2 1-3-5Z"/>',
 leaf:'<path d="M5 18C-1 4 14 6 21 2c1 11-3 21-16 16Zm-2 4L16 9"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16H3V3h13v2"/>',
 info:'<circle cx="12" cy="12" r="9.4"/><path d="M12 11v6m0-10v.2"/>'
}
const ic=k=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+(icons[k]||icons.gift)+'</svg>'
function read(k,d){try{return JSON.parse(localStorage.getItem('spinshelf-boards.3.'+k))??d}catch{return d}}
let temporary=false
function put(k,v){try{localStorage.setItem('spinshelf-boards.3.'+k,JSON.stringify(v))}catch{temporary=true}}
let work=read('work',{})
let saved=read('saved',[]).map(s=>({...s,b:valid(s.b)})).filter(s=>s.b)
let recent=read('recent',[]).filter(k=>definition(k)),last=definition(read('last',''))
let openGift=giftFromHash(location.hash)|| (location.hash.startsWith('#board=')&&BOARDS.find(x=>x.id===location.hash.slice(7))?fresh(definition(location.hash.slice(7))):null)
let b=openGift||(last&&valid(work[last.id]))||fresh(BOARDS[0])
let filtered=[],scope={age:'',tag:'',q:''},undoStack=[],gesture,toastTimer,undoAction,route=null,stack=[],lastFocus=null
const template=()=>definition(b.key)
const title=x=>x.name||definition(x.key).title.replace('|',' ')
const list=()=>b.key==='own'?[CUSTOM,...BOARDS]:filtered.length&&filtered.some(d=>d.id===b.key)?filtered:BOARDS
const stage=$('#main'),reel=$('#reel'),sheet=$('#sheet')
const photo=p=>typeof embeddedPhotos!=='undefined'?embeddedPhotos[p.id]:'p/'+p.id+'.webp'
const photoAttr=p=>window.pagesPhotos?'data-photo="'+p.id+'"':'src="'+photo(p)+'"'
const img=(p,cls='',lazy=false)=>'<img class="'+cls+(p.matte?' matte':'')+'" alt="" draggable="false" '+(lazy?'loading="lazy" decoding="async" ':'')+photoAttr(p)+'>'
const label=p=>p.name.toLowerCase().startsWith(p.brand.toLowerCase()+' ')?p.name:[p.brand,p.name].join(' ')
const live=t=>{$('#announce').textContent=t}
const savedIndex=()=>saved.findIndex(x=>x.uid===person?.uid&&JSON.stringify(valid(x.b))===JSON.stringify(valid(b)))
const showNote=(msg,undo)=>{clearTimeout(toastTimer);const el=$('#toast');el.innerHTML=esc(msg)+(undo?'<button data-act="undo">Undo</button>':'');undoAction=undo;el.classList.add('visible');toastTimer=setTimeout(()=>el.classList.remove('visible'),undo?5200:2900)}
function disappear(){$('#toast').classList.remove('visible');clearTimeout(toastTimer)}
function persist(){
 if(location.protocol!=='file:'&&location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 work[b.key]=clone(b);recent=[b.key,...recent.filter(k=>k!==b.key)].slice(0,10)
 if(person){person.last=b.key;person.recent=recent;savePeople()}
 else{anonymous.last=b.key;anonymous.recent=recent;put('work',work);put('last',b.key);put('recent',recent)}
}
function commit(change,message){
 const prior=clone(b);undoStack.push(prior);if(undoStack.length>40)undoStack.shift()
 change(b);if(person&&prior.cap!==b.cap){person.cap=b.cap;person.desc=''}persist();render();if(message)showNote(message,undo)
}
function undo(){const before=undoStack.pop();if(!before)return;closeSheet();b=before;if(person)person.cap=b.cap;persist();render();live('Change undone')}
function go(id,exact){
 const def=definition(id);if(!def)return
 closeSheet();disappear();undoStack=[];landing=false;swapMode=false
 b=exact||(person?personBoard(person,def):valid(work[id])||fresh(def))
 persist();render(true);live(title(b));window.scrollTo({top:0,left:0,behavior:'instant'})
}
function step(n){
 const arr=list();go(arr[(arr.findIndex(x=>x.id===b.key)+n+arr.length)%arr.length].id)
}
const positions={
1:[[50,50,65,77,-6]],
2:[[29,43,52,66,-7],[74,60,44,60,7]],
3:[[31,48,56,72,-7],[76,33,40,43,7],[72,76,45,38,-5]],
4:[[28,43,51,65,-6],[75,33,37,42,7],[73,76,40,37,-5],[31,82,42,30,5]],
5:[[27,40,46,62,-7],[72,32,44,43,6],[84,74,26,40,8],[51,76,31,42,-6],[18,82,30,29,5]],
6:[[22,33,37,55,-5],[56,28,29,40,6],[85,33,26,42,7],[79,76,34,38,-7],[45,74,31,40,5],[15,80,26,30,-9]]}
function layout(x) {
 const d=definition(x.key)
 return x.ids.length===d.ids.length&&d.layout?d.layout:positions[x.ids.length]
}
function place(x,i){
 const [a,f,w,h,rot,controlX=87,controlY=79]=layout(x)[i],xy=x.xy[i]||[a,f]
 const p=byId(x.ids[i])
 const width=Math.min(w,h*p.ratio/1.28),height=Math.min(h,w*1.28/p.ratio)
 // A narrow pen can extend well outside its unrotated box.
 const diagonal=p.ratio<.17&&Math.abs(rot)>45
 const cx=diagonal?50+Math.sin(rot*Math.PI/180)*30/p.ratio:controlX
 const cy=diagonal?51:controlY
 return '--x:'+xy[0]+'%;--y:'+xy[1]+'%;--w:'+width+'%;--h:'+height+'%;--rot:'+rot+'deg;--cx:'+cx+'%;--cy:'+cy+'%;z-index:'+(i+1)
}
function mini(x,lazy=true){
 const d=definition(x.key)
 return '<div class="mini" style="--tint:'+d.tint+'"><div class="arrangement">'+x.ids.map((k,i)=>'<img loading="'+(lazy?'lazy':'eager')+'" class="mini-item'+(inSelection(x,i)?'':' off')+(byId(k).matte?' matte':'')+'" style="'+place(x,i)+'" alt="" '+photoAttr(byId(k))+'>').join('')+'</div></div>'
}
function render(scroll=false){
 boardResize.disconnect()
 document.body.classList.toggle('home',landing);document.body.classList.toggle('personal',!!person)
 header();focusRow()
 if(landing){welcome();return}
 reel.hidden=false
 const d=template(),arr=list(),j=arr.findIndex(a=>a.id===b.key),n=quantity(b),amt=total(b),savedHere=savedIndex()>=0
 const [start,end]=d.title.split('|'),long=Math.max(start.length,end?.length||0)>9
 const changed=d.ids.length&&d.ids.some(id=>!b.ids.includes(id))
 const agesOk=!d.age||b.ids.every(id=>mayFit(byId(id),b))
 const remixed={'Outdoors':'Pick the pieces they’ll put in their pack on the very next free morning.','Style':'Start with a piece they already love wearing, then build the rest of the outfit around it.','Coffee':'Add a bag of their favorite beans and make the first cup together.','Beauty':'Pick the shades they’ll reach for most and wrap them together.','Science':'Leave a little time to try out the first experiment together.','LEGO':'Choose one to unwrap, another to build together and a bigger challenge for later.','Trains':'The first job is laying the track. The second is deciding where to put the station.'}
 const matching=covers(person,d),shared=matching.includes('Girl dad')
 const multiple=interestsOf(person).length>1
 const tag=d.id==='own'?'Your picks':multiple&&matching.length?matching.slice(0,2).join(' + '):shared?'Girl dad':d.tag
 const heading=b.name?esc(b.name):esc(start)+(end?' <i>'+esc(end)+'<svg class="underline" preserveAspectRatio="none" viewBox="0 0 184 13" aria-hidden="true"><path fill="currentColor" d="M1 10Q34-1 95 1T183 6Q185 9 177 8Q93 1 24 10L6 13Q0 14 1 10Z"/></svg></i>':'')
 stage.innerHTML='<div class="intro '+(scroll?'fadein':'')+'"><button data-act="'+(d.id==='own'?'continue-mix':multiple?'refine':'topic')+'" class="kicker">'+ic(shared?'heart':d.icon)+' '+esc(tag)+(agesOk&&d.age&&d.age<18?' · '+d.age+'+':'')+'</button><h1 class="'+(b.name?'custom':long?'long':'')+'">'+heading+'</h1><p class="desc">'+esc(d.id==='own'&&b.name?mixStory(b):changed?revisedDescription(d,remixed):personalStory(d))+'</p></div>'+
 '<div class="stage-wrap '+(swapMode?'swapping':'')+'"><div class="stage '+(scroll?'fadein':'')+'" aria-label="Gift board"><div class="arrangement">'+b.ids.map((k,i)=>{
 const p=byId(k)
 const sw=act('swap','<span>Swap</span><strong>'+money(cents(k))+'</strong>','swap','quick-swap','data-i="'+i+'" aria-label="Swap '+esc(p.name)+'"')
 return '<div class="item'+(p.matte?' white-back':'')+(b.on[i]?' picked':n?' off':' available')+'" data-slot="'+i+'" data-product="'+k+'" style="'+place(b,i)+'"><button data-act="'+(swapMode?'swap':'select-item')+'" class="cut'+(p.matte?' matte':'')+'" data-i="'+i+'" aria-label="'+(swapMode?'Swap ':b.on[i]?'View details for ':'Add ')+esc(label(p))+' · '+money(cents(k))+'">'+img(p)+'</button><button data-act="pick" class="pick" data-i="'+i+'" aria-label="'+(b.on[i]?'Remove ':'Add ')+esc(p.name)+'" aria-pressed="'+b.on[i]+'"><span>'+ic(b.lock[i]?'pin':b.on[i]?'check':'plus')+'</span></button>'+sw+'</div>'
 }).join('')+'</div>'+notesFor(b)+'</div></div>'+
 controlsHtml(n,amt,savedHere)
 bindNotes($('.stage'))
 let oldOffset=$('.film')?.scrollLeft||0
 reel.innerHTML='<div class="nav-ends"><button class="circle" data-act="prev" aria-label="Previous board" '+(arr.length<2?'disabled':'')+'>'+ic('left')+'</button><span>'+(j+1)+' / '+arr.length+'</span><button class="circle next" data-act="next" aria-label="Next board" '+(arr.length<2?'disabled':'')+'>'+ic('right')+'</button></div><div class="film">'+arr.map((x,i)=>'<button class="slide" data-act="go" data-id="'+x.id+'" title="'+esc(title(fresh(x)))+'" aria-label="'+esc(title(fresh(x)))+'" aria-current="'+(i===j)+'">'+mini(i===j?b:person?personBoard(person,x):valid(work[x.id])||fresh(x),i>6)+'</button>').join('')+'</div><button class="allBoards" data-act="'+((!person&&filtered.length)?'unfilter':'browse')+'">'+ic(!person&&filtered.length?'cross':'grid')+(!person&&filtered.length?'Clear filters':'All boards')+'</button>'
 const f=$('.film'),current=$('.slide[aria-current=true]')
 f.scrollLeft=oldOffset
 if(current){
  let fr=f.getBoundingClientRect(),cr=current.getBoundingClientRect()
  if(cr.left<fr.left+1||cr.right>fr.right-1)f.scrollLeft+=cr.left-fr.left-((fr.width-cr.width)/2)
 }
}
function closeSheet(){if(sheet.open)sheet.close();route=null;stack=[]}
const act=(a,label,icon='',cls='secondary',params='')=>'<button class="'+cls+'" data-act="'+a+'" '+params+'>'+(icon?ic(icon):'')+label+'</button>'
const ext=(url,txt,c='')=>'<a href="'+esc(url)+'" target="_blank" rel="noreferrer noopener" class="'+c+'">'+txt+'</a>'
function modal(heading,content,foot='',className=''){
 sheet.className=className
 sheet.innerHTML='<div class="modalHead">'+(stack.length?act('back','','left','close','aria-label="Back"'):'')+'<h2 id="sheet-title" tabindex="-1">'+esc(heading)+'</h2>'+act('close','','cross','close','aria-label="Close"')+'</div><div class="body">'+content+'</div>'+(foot?'<div class="foot">'+foot+'</div>':'')
 if(!sheet.open)sheet.showModal()
 $('#sheet-title').focus({preventScroll:true})
}

function openPane(page,options={},push=false){
 disappear()
 if(push&&route)stack.push({...route,offset:$('.body')?.scrollTop||0,tabOffset:$('#mx-tabs')?.scrollLeft||0,facetOffset:$('#facets')?.scrollLeft||0})
 else stack=[]
 route={page,...options}
 draw()
}
function draw(){
 const {page}=route
 if(page.startsWith('mix'))mixPane()
 else if(page==='library')librarySearch()
 else if(page==='item')details()
 else if(page==='comparison')compareChoices()
 else if(page==='review')review()
 else if(page==='budget')budget()
 else if(page==='search')search()
 else if(page==='edit')edit()
 else if(page==='slot')modal('Replace a piece',rows(b,'slot'))
 else if(page==='browse')browse()
 else if(page==='share')share()
 else if(page==='saved'||page==='recent')collection()
 else personPane(page)
 if(route?.offset&&$('.body'))$('.body').scrollTop=route.offset
 if(route?.facetOffset&&$('#facets'))$('#facets').scrollLeft=route.facetOffset
}
function back(){if(!stack.length)closeSheet();else {route=stack.pop();draw()}}
function chip(a,label,active,key){return act(a,esc(label),'','chip','data-id="'+esc(key)+'" aria-pressed="'+!!active+'"')}
const metaLine=p=>[p.group,p.format,p.author?'by '+p.author:'',p.maxAge?'Ages '+p.age+'–'+p.maxAge:p.age?(p.age<2?Math.round(12*p.age)+' months+':'Ages '+p.age+'+'):'',p.pieces?p.pieces.toLocaleString('en-US')+' pieces':'',p.availability==='Backorder'?'Backorder':''].filter(Boolean).map(esc).join(' · ')
const siteName=url=>new URL(url).hostname.replace(/^www\./,'')
function details(){
 const {id,reading}=route,p=byId(id),i=b.ids.indexOf(id),here=i>=0
 const spot=route.spot,storeLink=ext(p.url,'Shop · '+money(cents(p.id))+ic('out'),'btn primary direct-shop')
 const disclaimer=p.category==='wear'?'Check available sizes and prices at the store.':(p.category==='bricks'?'LEGO set '+id.slice(1):'')
 const action=route.mixing?mixChoiceButtons(p,route.m):route.idea?act('back','Back to set','left','secondary')+storeLink:reading?act('back','Compare','left','secondary')+storeLink:
  landing&&spot?act('featured-board','See board','grid','secondary','data-id="'+spot+'"')+storeLink:
  landing?act('start-product','Start a board','plus','primary'):
  here?act('swap','Swap','swap','secondary','data-i="'+i+'"')+act('toggle',b.on[i]?'Remove':'Add gift',b.on[i]?'cross':'plus','primary','data-i="'+i+'"'):
  b.ids.length<6?act('add-item','Add to board','plus','primary'):act('choose-slot','Replace a piece','swap','primary')
 modal(!route.mixing&&!route.idea&&!reading&&!landing&&here?'On the board':'Gift details',
 '<div class="product-art">'+img(p)+'</div><div class="byline"><strong>'+esc(p.brand)+'</strong><span>'+money(cents(id))+'</span></div><h3 class="product-name">'+esc(p.name)+'</h3><p class="sub">'+metaLine(p)+'</p>'+
 (p.shadeNote?'<p class="mx-shade-info"><span style="background:'+esc(p.hex)+'"></span>'+esc(p.shadeNote)+'</p>':'')+
 (p.variant?'<p class="sub">'+esc(p.variant)+'</p>':'')+
 whyThis(p,{showMarket:false})+(reading||route.idea?'':compareOffer(p,!route.mixing&&!landing&&here?b:null))+resaleContext(p)+'<p class="store-address">'+ext(p.url,esc(siteName(p.url))+ic('out'))+'</p>'+
 (disclaimer?'<p class="sub">'+disclaimer+'</p>':'')+
 '<div class="itemTools seller">'+(!route.mixing&&!route.idea&&!reading&&!landing&&here&&b.on[i]?act('pin',b.lock[i]?'Unpin':'Pin for budget','pin','link','data-i="'+i+'"'):'')+act('copy-store','Copy link','copy','link','data-id="'+p.id+'"')+(reading||route.mixing||route.idea?'':spot?act('start-product','Start a board','plus','link'):ext(p.url,'Shop this item','btn link'))+'</div><div class="feedback" role="status"></div>'+
 (!route.mixing&&!route.idea&&!reading&&!landing&&!here?act('start-product','Start a new board with this','gift','link solo'):'')+
 (p.availability==='Backorder'?'<p class="over">This set was on backorder. Check its ship date before gifting.</p>':'')+
 (!route.mixing&&!route.idea&&!landing&&(template().age||b.forAge)&&!mayFit(p,b)?'<p class="over">This product falls outside the board’s suggested age or has no age listed.</p>':''),action,spot||reading?'product featured-sheet':'product')
}
function controlRow(x,i,mode='review'){
 const id=x.ids[i],p=byId(id),isOn=x.on[i],how=mode==='edit',plan=mode==='plan',slot=mode==='slot'
 return '<div class="product-row '+(isOn||!quantity(x)?'':'muted')+'">'+(plan||slot?'':act('row-pick','',isOn?'check':'plus','disc '+(isOn?'checked':''),'data-i="'+i+'" aria-label="'+(isOn?'Remove ':'Add ')+esc(p.name)+'"'))+
 '<button class="row-main" data-act="'+(slot?'slot':plan?'keep':'inspect')+'" data-i="'+i+'"><div class="pic-box">'+img(p)+'</div><div><small>'+esc(p.brand)+'</small><strong>'+esc(p.name)+'</strong><small>'+money(cents(id))+(p.availability==='Backorder'?' · Backorder':'')+(plan&&id!==b.ids[i]?' · Replaces '+esc(byId(b.ids[i]).name):'')+(plan&&!isOn?' · Left out':'')+'</small></div></button>'+
 (how?act('swap','','swap','close','aria-label="Swap '+esc(p.name)+'" data-i="'+i+'"')+act('remove','','cross','close','aria-label="Remove '+esc(p.name)+' from board" data-i="'+i+'" '+(x.ids.length===1?'disabled':'')):
 plan?act('keep','','pin','close '+(route.draft.lock[i]?'pinned':''),'aria-label="Keep original '+esc(byId(b.ids[i]).name)+'" data-i="'+i+'" aria-pressed="'+route.draft.lock[i]+'"'):
 slot?ic('right'):ext(p.url,'Shop','btn shopLink'))+'</div>'
}
const rows=(x,mode)=>x.ids.map((id,i)=>controlRow(x,i,mode)).join('')
function review(){
 const n=quantity(b),amt=total(b)
 modal(person?'For '+person.name:n?'Review gifts':'On this board','<div class="sectionline"><p>'+esc(title(b))+'</p>'+(n?act('all',n===b.ids.length?'Clear picks':'Add all','','link'):'')+'</div>'+(b.cap&&amt>b.cap?'<p class="over">'+money(amt-b.cap)+' over budget</p>':b.cap&&!n&&b.ids.every(id=>cents(id)>b.cap)?'<p class="over">No piece here fits '+money(b.cap)+'. Try a swap or a different board.</p>':!n?'<p class="sub view-hint">Tap an item for its story. Use + to pick it.</p>':'')+rows(b)+
 (b.ids.some((id,i)=>id==='g164'&&b.on[i])&&!b.ids.some((id,i)=>id==='g163'&&b.on[i])?'<p class="over">The Inspector attachment needs a compatible monocular.</p>':'')+
 '<p class="sub spaced">Prices were collected Dec 14, 2026. Each Shop link opens a seller’s page to confirm price, size and stock. Totals are in USD before tax and shipping.</p>'+
 '<div class="itemTools">'+act('to-budget','Adjust budget','tune','link')+act('copy-list',n?'Copy shopping list':'Copy gift ideas','copy','link')+'</div><p class="feedback" role="status"></p>',
 (!n?act('all','Add all '+b.ids.length+' · '+money(valueOfBoard(b)),'plus','primary'):'<div class="sum"><small>'+n+' selected</small><strong>'+money(amt)+'</strong></div>'+(person?act('choose',person.choice?'Update picks':'Choose for '+esc(person.name),'check','primary',n?'':'disabled'):act('assign','Add to my list','list','primary',n?'':'disabled'))))
}
function edit(){
 modal('Edit board','<label class="formlabel" for="new-name">Board name</label><div class="inputline"><input id="new-name" maxlength="55" value="'+esc(route.rename??b.name)+'" placeholder="'+esc(title(fresh(template())))+'">'+act('rename','Rename','','link')+'</div><p class="sub spaced">Drag pieces to arrange them on the board. Use a checkmark to leave a piece out of the price.</p>'+rows(b,'edit')+
 (b.ids.length<6?act('more','Add a gift','plus','secondary wide'):'<p class="sub spaced">Six gifts fill a board. Swap or remove one to make room.</p>')+
 (undoStack.length?act('back-edit','Undo last edit','restore','link solo'):'')+'<div class="itemTools">'+act('tidy','Tidy layout','grid','link')+act('reset','Restore original','restore','link')+'</div>',act('rename','Done','','primary'))
}
function budget(){
 route.draft=route.draft||clone(b)
 route.limit=route.limit??(b.cap||Math.min(20000,Math.max(1000,Math.floor(valueOfBoard(b)*0.75/500)*500)))
 const amount=route.limit/100,anchor=byId(b.ids[Math.min(template().anchor||0,b.ids.length-1)])
 if(route.keep==null)route.keep=quantity(b)>0&&quantity(b)<b.ids.length
 if(route.skip==null)route.skip=cents(anchor.id)>route.limit||quantity(b)>0&&!b.on[Math.min(template().anchor||0,b.ids.length-1)]
 modal(person?'Budget for '+person.name:'Set a budget','<p class="sub">'+(person?'This limit follows '+esc(person.name)+' across boards. ':'')+'Save just the limit or use the suggested gifts below.</p><label class="amount">$<input aria-label="Budget in dollars" type="number" inputmode="decimal" id="limit" min="1" max="999999" step="0.01" value="'+amount+'"></label><div class="chipscroller limits">'+[50,100,150,200,500].map(n=>chip('limit','$'+n,amount===n,n)).join('')+'</div>'+
 '<div class="options">'+(quantity(b)&&quantity(b)<b.ids.length?'<label><input id="preserve" type="checkbox" '+(route.keep?'checked':'')+'>Keep my current picks</label>':'')+'<label><input id="alts" type="checkbox" '+(route.swap?'checked':'')+'>Suggest less expensive swaps</label>'+
 '<label id="sameLabel" '+(route.swap?'':'hidden')+'><input id="same" type="checkbox" '+(route.brand?'checked':'')+'>Keep the same brands</label>'+
 (b.omit?.some(Boolean)?'<label><input type="checkbox" id="reconsider">Reconsider pieces I left out</label>':'')+'<label id="keepMain"><input id="anchor" type="checkbox" '+(!route.skip?'checked':'')+'>Keep '+esc(anchor.name)+' as the main gift</label></div>'+
 '<div id="proposal"></div>'+(b.cap?act('clear-cap','Remove budget','','link solo'):''),act('limit-only','Save limit','','secondary')+act('apply','Use these gifts','','primary'),'budget-sheet')
 updateBudget()
}
function updateLimit(amount){
 route.limit=amount
 if(!route.manualAnchor&&!route.swap){
  const i=Math.min(template().anchor||0,b.ids.length-1)
  route.skip=amount<cents(b.ids[i])||quantity(b)>0&&!b.on[i]
  $('#anchor').checked=!route.skip
 }
 updateBudget()
}
function updateBudget(){
 const limit=route.limit,ok=limit>=100&&limit<100000000
 $('#sameLabel').hidden=!route.swap
 const mainSlot=Math.min(template().anchor||0,b.ids.length-1)
 $('#keepMain').hidden=!!((route.draft.omit?.[mainSlot]&&!route.again)||route.keep&&b.on[mainSlot])
 $$('.limits .chip').forEach(x=>x.setAttribute('aria-pressed',limit===Number(x.dataset.id)*100))
 const result=fit(route.draft,limit,route)
 route.plan=result
 const {possible,minimum,suggestion:x}=result
 const disabled=!ok||!possible
 $('[data-act="apply"]').disabled=disabled
 $('[data-act="limit-only"]').disabled=!ok
 $('[data-act="apply"]').textContent=disabled?'Use suggestion':'Use '+quantity(x)+' gift'+(quantity(x)===1?'':'s')+' · '+money(total(x))
 const warning=!ok?'Enter a budget from $1 to $999,999.':result.empty?'You left out every piece. Reconsider some to get a suggestion.':!possible?(route.keep&&total(b)>limit?'Your picks cost '+money(total(b))+'. Uncheck “Keep my current picks” to try a smaller set.':'This combination needs at least '+money(minimum)+'. Change the main gift or unpin a piece.'):''
 $('#proposal').innerHTML='<p class="'+(disabled?'over':'')+' plan-summary" role="status">'+(warning||'Suggested set · '+money(limit-total(x))+' left')+'</p>'+(result.empty?'':rows(x,'plan'))

}
function collection(){
 const liked=route.page==='saved',items=liked?saved.map(c=>c.b):recent.map(k=>valid(work[k])||fresh(definition(k)))
 modal('Your boards','<div class="chipscroller">'+chip('switch-list','Saved',liked,'saved')+chip('switch-list','Recent',!liked,'recent')+'</div>'+
 (items.length?'<div class="results boards">'+items.map((x,i)=>'<article>'+boardTile(x,liked?'restore':'go',i)+(liked?'<div class="saved-meta">'+savedFor(saved[i])+act('discard','Remove','','link subdued','data-i="'+i+'"')+'</div>':'')+'</article>').join('')+'</div>':'<div class="empty">'+ic('heart')+'<h3>Keep a gift idea here</h3><p>Tap the heart beside the price to save a version of this board.</p>'+(landing?act('explore','Browse boards','grid','primary'):act('save-current','Save this board','heart','primary'))+'</div>')+
 '<p class="sub spaced">'+(temporary?'This browser only keeps changes during this visit.':'Saved on this device. Your recent list holds the last ten boards.')+'</p>', '','collection')
}
function boardTile(x,action='go',i=0){
 const d=definition(x.key)
 return '<button class="boardTile" data-act="'+action+'" data-id="'+d.id+'" data-i="'+i+'">'+mini(x)+'<strong>'+esc(title(x))+'</strong><small>'+esc(d.tag)+(x.ids.every(id=>mayFit(byId(id),x))&&d.age&&d.age<18?' · '+d.age+'+':'')+' · '+boardPrice(x)+'</small></button>'
}
function boardMatches(x,s){
 const age=!s.age||(s.age==='adult'?(!x.age||x.age>=18):!!x.age&&x.age<=Number(s.age)&&x.age>=({3:1,4:1,5:3,6:3,8:5,9:5,10:7}[s.age]||0))
 const tag=!s.tag||x.tag===s.tag||s.tag==='LEGO'&&x.ids.some(k=>byId(k).brand==='LEGO')
 const q=simplify(s.q||'')
 return age&&tag&&(!q||searchTerms(q).every(w=>containsTerm(simplify([x.title,x.text,x.tag,x.tags,...x.ids.map(i=>hay.get(i))].join(' ')),w)))
}
function browse(){
 route.view=route.view||{...scope}
 modal('Find a board','<label class="searchbar">'+ic('search')+'<input type="search" id="find" aria-label="Search boards" value="'+esc(route.view.q)+'" placeholder="Try science, princesses or flannel"></label><div id="board-filters"></div><div id="matches"></div>','','directory')
 updateBrowse()
}
function updateBrowse(){
 const s=route.view
 const fits=BOARDS.filter(d=>boardMatches(d,s))
 const tags=uniq(BOARDS.filter(d=>boardMatches(d,{...s,tag:'',q:''})).flatMap(d=>[d.tag,...(d.ids.some(k=>byId(k).brand==='LEGO')?['LEGO']:[])]))
 const shift=$('#board-filters .chipscroller')?.scrollLeft||0
 $('#board-filters').innerHTML='<div class="chipscroller">'+[['','Any age'],['3','3 yrs'],['4','4 yrs'],['5','5 yrs'],['6','6–7'],['8','8 yrs'],['9','9 yrs'],['10','10+'],['adult','Adults']].map(([k,t])=>chip('age',t,k===s.age,k)).join('')+'</div><div class="topics">'+['',...tags].map(tag=>chip('tag',tag||'All interests',tag===s.tag,tag)).join('')+'</div>'
 $('#board-filters .chipscroller').scrollLeft=shift
 $('#matches').innerHTML='<div class="sectionline"><span>'+fits.length+' board'+(fits.length===1?'':'s')+'</span>'+act('clear-find','Reset filters','','link')+'</div>'+(fits.length?'<div class="results boards">'+fits.map(d=>boardTile(valid(work[d.id])||fresh(d),'browse-go')).join('')+'</div>':'<p class="spaced">No board fits those filters yet. Try a different age or search all products.</p>'+act('catalog-find','Search products','search'))
}
const facets=[['','All'],['holiday','Holiday gifts'],['garden','Garden'],['bricks','LEGO'],['books','Books'],['trains','Trains'],['play','Toys'],['wear','Style'],['beauty','Beauty'],['gear','Gear'],['kitchen','Kitchen'],['games','Games']]
const featured=uniq(BOARDS.flatMap(d=>d.ids))
const fullList=uniq([...featured,...CATALOG.filter(p=>p.why||REFERENCES[p.id]).map(p=>p.id),...CATALOG.map(p=>p.id)]).map(byId)
function search(){
 route.q=route.q||'';route.facet=route.facet||'';route.count=route.count||18
 const swap=route.swap!=null,p=swap&&byId(b.ids[route.swap])
 modal(swap?'Swap a piece':route.add?'Add a gift':'Search products',
 (swap?'<div class="swapTarget"><div class="pic-box">'+img(p)+'</div><div><strong>'+esc(p.name)+'</strong><small>'+money(cents(p.id))+(p.pieces?' · '+p.pieces+' pieces':'')+'</small></div></div>':'')+
 '<label class="searchbar">'+ic('search')+'<input id="query" type="search" aria-label="Find products" value="'+esc(route.q)+'" placeholder="Search '+CATALOG.length.toLocaleString('en-US')+' gifts"></label><div class="chipscroller" id="facets"></div><div id="hits"></div>','','directory search')
 updateSearch()
}
function boardSuggestion(items,q){
 const term=simplify(q)
 if(route.add||route.swap!=null||term.length<3||!items.length)return ''
 const hits=new Set(items.map(p=>p.id))
 const relevant=d=>d.ids.filter(id=>hits.has(id)).length
 const board=BOARDS.filter(d=>relevant(d)&&boardMatches(d,{q:term})&&(!route.facet||d.ids.some(k=>byId(k).category===route.facet))).sort((x,y)=>relevant(y)-relevant(x))[0]
 if(!board)return ''
 const idea=person?personBoard(person,board):valid(work[board.id])||fresh(board)
 return '<button class="try-board" data-act="search-board" data-id="'+board.id+'">'+mini(idea,false)+'<span><small>See the board</small><strong>'+esc(title(idea))+'</strong></span>'+ic('right')+'</button>'
}
function searchFallback(){
 const q=route.q.trim(),swap=route.swap!=null,filtered=route.researched||route.facet||route.less||route.bigger||route.style||route.brand
 let msg=q?'No matches for “'+esc(q.slice(0,65))+'”':'No matches'
 if(swap&&!q&&!filtered&&!route.wide)return '<p class="spaced">No similar alternatives for this item yet. You can choose a different kind of gift instead.</p>'
 msg+=swap&&!route.wide?' among these swaps.':filtered?' with these filters.':' in this catalog yet.'
 const reset=filtered?act('reset-filters','Clear filters','','secondary wide'):q?act('reset-filters','Clear search','','secondary wide'):''
 const suggestions=swap?'':'<div class="topics example-search">'+['Chocolates','Tea','Breakfast','Mugs','LEGO'].map(word=>act('try-query',word,'search','chip','data-id="'+word+'"')).join('')+'</div>'
 return '<p class="spaced">'+msg+'</p>'+suggestions+reset
}
function updateSearch(){
 const q=route.q,swapping=route.swap!=null,p=swapping?byId(b.ids[route.swap]):null
 let opts=swapping?[['less','Cheaper'],['brand','Same brand'],...(p.pieces?[['bigger','More pieces']]:[]),...(['Shirts','Flannel'].includes(p.group)?[['flannel','Flannel'],['shirt','Other shirts']]:[]),['wide','All categories']]:facets
 const oldLeft=$('#facets').scrollLeft
 const sourceChip=chip('researched','With sources',route.researched,'sources')
 $('#facets').innerHTML=opts.map(([k,v],j)=>(j===(swapping?1:2)?sourceChip:'')+chip('facet',v,swapping?(k==='shirt'?route.style==='Shirts':k==='flannel'?route.style==='Flannel':!!route[k]):route.facet===k,k)).join('')+
 (!swapping?chip('inexpensive','Under $50',route.less,'less'):'')
 $('#facets').scrollLeft=oldLeft
 const within=swapping&&!route.wide
 let items=within?matches(b,route.swap,route):fullList.filter(x=>
 (!route.facet||x.category===route.facet)&&(!route.less||x.price<(swapping?p.price:50))&&
 (!swapping||(!b.ids.includes(x.id)&&(!route.brand||p.brand===x.brand)&&(!route.bigger||x.pieces>p.pieces)))&&(!route.add||!b.ids.includes(x.id)))
 if(route.add&&b.forAge)items=items.filter(x=>mayFit(x,b))
 if(q)items=items.filter(x=>hasQuery(x,q))
 if(route.researched)items=items.filter(x=>REFERENCES[x.id])
 if(swapping&&!within)items=items.filter(x=>mayFit(x,b))
 if(!within)items.sort((a,b)=>Number(!!a.availability)-Number(!!b.availability))
 if(route.cheap)items.sort((a,b)=>a.price-b.price)
 else if(within)items=orderSwaps(items,b,route.swap)
 const count=within&&route.count===18?8:route.count
 let top=items.slice(0,count)
 $('#hits').innerHTML=boardSuggestion(items,q)+'<div class="sectionline"><span>'+items.length.toLocaleString('en-US')+(swapping?(items.length===1?' option':' options'):' products')+'</span>'+act('sort',route.cheap?'Suggested order':'Lowest price','','link')+'</div>'+
 (swapping&&top.length?'<p class="swap-hint">Tap a photo to compare before you swap.</p>':'')+
 (top.length?'<div class="results products">'+top.map(p=>'<div class="result-wrap"><button class="product-card" data-act="result" data-id="'+p.id+'" '+(swapping?'aria-label="Compare with '+esc(label(p))+' · '+money(cents(p.id))+'"':'')+'><div class="thumb">'+img(p,'',true)+'</div><small>'+esc(p.brand)+'</small><strong>'+esc(p.name)+'</strong><div class="cost">'+money(cents(p.id))+'</div>'+searchCaption(p)+'</button>'+(swapping?act('direct','Swap in','swap','secondary direct','data-id="'+p.id+'" aria-label="Swap in '+esc(p.name)+'"'):'')+'</div>').join('')+'</div>':
 searchFallback())+
 (items.length>count?act('more-hits','Show more','','secondary wide'):'')+
 (within?act('wide','Search all categories','search','link solo'):'')
}
function textList(bOverride=b){
 const b=bOverride
 return [title(b),quantity(b)?money(total(b))+' before tax and shipping':boardSummary(b),'',...b.ids.flatMap((k,i)=>inSelection(b,i)?[label(byId(k))+' · '+money(cents(k)),byId(k).url,'']:[])].join('\n')
}
function share(){
 const file=location.protocol==='file:'||typeof embeddedPhotos!=='undefined'
 modal('Share a board','<div class="postcard">'+mini(b,false)+'<h3>'+esc(title(b))+'</h3><p>'+boardSummary(b)+'</p></div>'+
 '<p class="sub spaced">'+(file?'Send the shopping list, or export this board as a picture.':'Anyone with the link can see this board’s name, layout, budget and picks. You can also send a picture or the shopping list.')+'</p><div class="share-list">'+
 (!file?act('link','Copy board link','copy','secondary wide'):'')+
 act('copy-list',quantity(b)?'Copy shopping list':'Copy gift ideas','bag','secondary wide')+
 act('picture','Save board image','share','secondary wide')+'</div><p class="feedback" role="status"></p>')
}
async function copyText(text){
 let field=$('.feedback')
 try{await navigator.clipboard.writeText(text);field.textContent='Copied.'}
 catch{
  field.innerHTML='<label>Copy this text<textarea readonly></textarea></label>'
  const area=field.querySelector('textarea');area.value=text;area.select()
 }
}
async function picture(){
 const x=clone(b),feedback=$('.feedback')
 feedback.textContent='Preparing image…'
 try{
  await document.fonts.ready
  const c=document.createElement('canvas');c.width=1400;c.height=1620
  const ctx=c.getContext('2d')
  ctx.fillStyle='#faf8f1';ctx.fillRect(0,0,1400,1620)
  ctx.textAlign='center';ctx.fillStyle='#153e34';ctx.font='bold 48px Book';ctx.fillText('Spinshelf',700,105)
  ctx.font='italic 96px Book';ctx.fillText(title(x),700,248,1300)
  const slots=layout(x)
  for(const [i,id] of x.ids.entries()){
    let [a,f,w,h,rot]=slots[i];[a,f]=x.xy[i]||[a,f]
    let p=byId(id),image=new Image();image.src=window.pagesPhotos?await window.pagesPhotos.urlFor(id):photo(p);await image.decode()
    const scale=Math.min(w*12/image.width,h*9.375/image.height),mw=image.width*scale,mh=image.height*scale
    ctx.save();ctx.globalAlpha=inSelection(x,i)?1:.36;ctx.translate(100+a*12,325+f*9.375);ctx.rotate(rot*Math.PI/180)
    if(p.matte)ctx.globalCompositeOperation='multiply'
    else{ctx.shadowColor='#49270830';ctx.shadowOffsetY=14;ctx.shadowBlur=18}
    ctx.drawImage(image,-mw/2,-mh/2,mw,mh);ctx.restore()
  }
  ctx.font='bold 40px DM';ctx.fillText(boardSummary(x),700,1390)
  ctx.font='32px DM'
  const names=x.ids.flatMap((id,i)=>inSelection(x,i)?[byId(id).brand]:[])
  ctx.fillText(uniq(names).join('   /   '),700,1475,1210)
  c.toBlob(blob=>{if(!blob){feedback.textContent='Image export unavailable.';return}
    const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='Spinshelf-'+x.key+'.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(u),20000);feedback.textContent='Your board image is ready.'
  },'image/jpeg',.94)
 }catch{feedback.textContent='Couldn’t prepare the image. Try the shopping list.'}
}
function saveToggle(){
 const idx=savedIndex()
 if(idx<0)saved.unshift({b:clone(b),uid:person?.uid})
 else saved.splice(idx,1)
 put('saved',saved);render();showNote(idx<0?(temporary?'Saved for this visit':person?'Saved for '+person.name:'Board saved'):'Removed from saved')
}
function toggle(i,msg=true){
 const was=b.on[i]
 commit(x=>pickOne(x,i))
 if(msg)afterPick(i,was)
 else live(boardSummary(b))
}
function useProduct(i,id){
 const add=i==null
 if(add&&b.ids.length>=6||b.ids.includes(id))return
 closeSheet()
 commit(x=>{
   if(add){x.ids.push(id);x.on.push(true);x.omit.push(false);x.lock.push(false);x.xy=[]}
   else replacePiece(x,i,id)
 },add?'Added '+byId(id).brand:b.on[i]?'Swapped · '+money(total(b))+' selected':'Idea swapped · No gift added')
}
function rememberScope(view){
 scope={...view};filtered=scope.age||scope.tag||scope.q?BOARDS.filter(d=>boardMatches(d,scope)):[]
}
function clearFilter(){scope={age:'',tag:'',q:''};filtered=[]}
function startCustom(id){
 const x=fresh(CUSTOM);x.ids=[id];x.on=[true];x.omit=[false];x.lock=[false]
 if(work.own&&valid(work.own)&&!saved.some(s=>JSON.stringify(valid(s.b))===JSON.stringify(valid(work.own)))){
  saved.unshift({b:valid(work.own),uid:person?.uid});put('saved',saved)
 }
 clearFilter();go('own',x);showNote('Use Edit board to add more gifts')
}
const reDraw=()=>{const top=$('.body')?.scrollTop;draw();if(top)$('.body').scrollTop=top}
function run(t){
 const {act:a,id}=t.dataset,i=Number(t.dataset.i)
 switch(a){
  case 'home':home();break
  case 'prev':step(-1);break
  case 'next':step(1);break
  case 'go':if(!list().some(d=>d.id===id)){clearFilter();if(person)person.topics=[]}go(id);break
  case 'browse-go':{
   rememberScope(route.view)
   if(person){person.topics=[];person.desc='';if(!filtered.length)filtered=BOARDS}
   go(id);break
  }
  case 'unfilter':clearFilter();render();break
  case 'browse':openPane('browse');break
  case 'topic':if(interestsOf(person).includes('Girl dad')){openPane('refine',{uid:person.uid});break}openPane('browse',{view:{q:'',age:'',tag:b.key==='own'?'':template().tag}});break
  case 'age':route.view.age=id;route.view.tag='';updateBrowse();break
  case 'tag':route.view.tag=id;updateBrowse();break
  case 'clear-find':route.view={age:'',q:'',tag:''};$('#find').value='';updateBrowse();break
  case 'catalog-find':startMix(mixRequest(route.view.q)||{mode:'free',key:'all',q:route.view.q},true);break
  case 'close':closeSheet();break
  case 'back':back();break
  case 'save':saveToggle();break
  case 'save-current':closeSheet();saveToggle();break
  case 'saved':case 'recent':openPane(a);break
  case 'switch-list':openPane(id);break
  case 'restore':openSaved(saved[i]);break
  case 'discard':saved.splice(i,1);put('saved',saved);render();reDraw();break
  case 'select-item':addOrInspect(i);break
  case 'pick':toggle(i);break
  case 'row-pick':toggle(i,false);reDraw();break
  case 'toggle':closeSheet();toggle(i);break
  case 'item':case 'inspect':openPane('item',{id:b.ids[i]},a==='inspect');break
  case 'pin':closeSheet();commit(x=>{x.lock[i]=!x.lock[i];x.on[i]=true;x.omit[i]=false},b.lock[i]?'Pin removed':'Pinned for budget changes');break
  case 'edit':case 'review':case 'share':case 'budget':openPane(a);break
  case 'search':startMix({mode:'free',key:'all'});break
  case 'studio':startMix({mode:'set'});break
  case 'continue-mix':resumeMixer();break
  case 'mix-from-board':startMix({mode:'free',key:id});break
  case 'to-budget':openPane('budget',{},true);break
  case 'all':setAll();break
  case 'copy-store':copyText(byId(id).url);break
  case 'swap':if(swapMode){swapMode=false;render()}openPane('search',{swap:i},true);break
  case 'result':if(route.swap!=null)openPane('comparison',{id,swap:route.swap,left:b.ids[route.swap]},true);else openPane('item',{id},true);break
  case 'compare':beginComparison(id);break
  case 'compare-details':openPane('item',{id,reading:true},true);break
  case 'compare-pick':chooseInComparison(i);break
  case 'rename':{let name=$('#new-name').value.trim();if(name!==b.name)commit(x=>x.name=name);closeSheet();break}
  case 'reset':closeSheet();commit(x=>Object.assign(x,x.key==='own'?{on:x.ids.map(()=>false),cap:0,name:'',xy:[],omit:x.ids.map(()=>false),lock:x.ids.map(()=>false)}:fresh(template())),'Board restored');break
  case 'tidy':closeSheet();commit(x=>x.xy=[],'Layout reset');break
  case 'remove':if(b.ids.length>1){commit(x=>{for(const k of ['on','ids','lock','omit'])x[k].splice(i,1);x.xy=[]});reDraw()}break
  case 'more':openPane('search',{add:true},true);break
  case 'more-hits':{let y=$('.body').scrollTop;route.count+=24;updateSearch();$('.body').scrollTop=y;break}
  case 'add-item':useProduct(null,route.id);break
  case 'start-product':startCustom(route.id);break
  case 'choose-slot':openPane('slot',{id:route.id},true);break
  case 'slot':useProduct(i,route.id);break
  case 'replace':useProduct(route.swap,route.id);break
  case 'sort':route.cheap=!route.cheap;updateSearch();break
  case 'wide':route.wide=true;route.style='';route.count=18;updateSearch();$('.body').scrollTop=0;break
  case 'search-board':{
   const ds=BOARDS.filter(d=>boardMatches(d,{q:route.m?mixView(route.m).q:route.q}))
   clearFilter()
   if(!person||!prioritized(person).some(d=>d.id===id))filtered=ds.length>1?ds:[definition(id),...(person?prioritized(person):BOARDS).filter(d=>d.id!==id)]
   else filtered=prioritized(person)
   go(id);break
  }
  case 'try-query':case 'reset-filters':{
   const q=a==='try-query'?id:route.researched||route.facet||route.less||route.bigger||route.style||route.brand?route.q:''
   route={page:'search',swap:route.swap,add:route.add,q,facet:'',count:18}
   $('#query').value=q;$('#facets').scrollLeft=0;$('.body').scrollTop=0;updateSearch()
   if(!q)$('#query').focus()
   break
  }
  case 'facet':if(id==='shirt'||id==='flannel'){const sty=id==='flannel'?'Flannel':'Shirts';route.style=route.style===sty?'':sty;route.wide=false}else if(route.swap!=null){route[id]=!route[id];if(id==='wide')route.style=''}else route.facet=id;route.count=18;updateSearch();break
  case 'researched':route.researched=!route.researched;route.count=18;updateSearch();break
  case 'inexpensive':route.less=!route.less;updateSearch();break
  case 'keep':route.draft.lock[i]=!route.draft.lock[i];route.draft.on[i]=true;route.draft.omit[i]=false;updateBudget();break
  case 'limit':$('#limit').value=id;updateLimit(Number(id)*100);break
  case 'limit-only':{const cap=route.limit;closeSheet();commit(x=>x.cap=cap,'Limit saved · '+money(cap));break}
  case 'apply':if(route.plan.possible){const next=route.plan.suggestion;closeSheet();commit(x=>Object.assign(x,next),'Picks applied · '+money(total(next)))}break
  case 'clear-cap':closeSheet();commit(x=>x.cap=0,'Budget removed');break
  case 'copy-list':copyText(textList());break
  case 'link':copyText(boardLink(b,siteBase));break
  case 'picture':picture();break
  case 'undo':disappear();undoAction?.();break
  case 'back-edit':disappear();undo();break
  default:if(a.startsWith('mix-'))mixAction(a,id);else if(a.startsWith('library-'))libraryAction(a,id);else journeyAction(a,id,i)
 }
}
document.addEventListener('input',e=>{
 const t=e.target
 if(t.id==='query'){route.q=t.value;route.count=18;updateSearch()}
 if(t.id==='new-name')route.rename=t.value
 if(t.id==='find'){route.view.q=t.value;updateBrowse()}
 if(t.id==='limit'){updateLimit(Math.round(Number(t.value)*100))}
 if(['alts','same','anchor','reconsider','preserve'].includes(t.id)){
  if(t.id==='anchor')route.manualAnchor=true
  route.keep=!!$('#preserve')?.checked;route.swap=$('#alts').checked;route.brand=$('#same').checked;route.skip=!$('#anchor').checked;route.again=!!$('#reconsider')?.checked;updateBudget()
 }
})
sheet.addEventListener('cancel',e=>{e.preventDefault();back()})
sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSheet()}})
let blockClick=0
document.addEventListener('click',e=>{
 const t=e.target.closest('button[data-act]')
 if(!t||t.disabled)return
 if(e.detail&&performance.now()<blockClick&&stage.contains(t)){e.preventDefault();return}
 run(t)
 if(!e.detail)focusAfterChange(t)
})
document.addEventListener('keydown',e=>{
 if(e.target.matches('textarea,input')){if(e.target.id==='new-name'&&e.key==='Enter')$('[data-act=rename]').click();return}
 if(sheet.open||landing)return
 if(e.key==='ArrowRight')step(1)
 if(e.key==='ArrowLeft')step(-1)
 if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();undo()}
 if(e.key==='/'){e.preventDefault();startMix({mode:'free',key:'all'})}
})
function dragStart(e){
 if(landing||gesture||e.button!==0||!e.isPrimary||sheet.open)return
 const target=e.target.closest('.cut')
 if(!target&&e.target.closest('button'))return
 const area=$('.stage'),r=area.querySelector('.arrangement').getBoundingClientRect()
 gesture={pid:e.pointerId,start:[e.clientX,e.clientY],r}
 if(target){
  const el=target.closest('.item'),i=Number(el.dataset.slot)
  gesture={...gesture,i,el,target,orig:b.xy[i]||layout(b)[i],area}
  target.setPointerCapture(e.pointerId)
 }
}
function dragMove(e){
 const g=gesture;if(!g||e.pointerId!==g.pid||!g.el)return
 const [sx,sy]=g.start,dx=e.clientX-sx,dy=e.clientY-sy
 if(!g.moved&&Math.hypot(dx,dy)<7)return
 g.moved=true
 g.area.classList.add('moving-board');g.el.classList.add('moving')
 const halfX=g.el.offsetWidth/g.r.width*48,halfY=g.el.offsetHeight/g.r.height*46
 const clamp=(v,h)=>Math.round(10*Math.max(h,Math.min(100-h,v)))/10
 g.pos=[clamp(g.orig[0]+dx/g.r.width*100,halfX),clamp(g.orig[1]+dy/g.r.height*100,halfY)]
 g.el.style.setProperty('--x',g.pos[0]+'%');g.el.style.setProperty('--y',g.pos[1]+'%')
}
function dragEnd(e){
 const g=gesture;if(!g||e.pointerId!==g.pid)return
 gesture=null
 if(e.type==='pointercancel'){if(g.moved)render();return}
 if(g.el&&g.moved){blockClick=performance.now()+220;commit(x=>x.xy[g.i]=g.pos,'Moved '+byId(b.ids[g.i]).brand);return}
 if(g.el)return
 const x=e.clientX-g.start[0],y=e.clientY-g.start[1]
 if(Math.abs(x)>50&&Math.abs(x)>Math.abs(y)*1.5){blockClick=performance.now()+220;step(x<0?1:-1)}
}
stage.addEventListener('pointerdown',dragStart)
document.addEventListener('pointermove',dragMove)
document.addEventListener('pointerup',dragEnd)
document.addEventListener('pointercancel',dragEnd)
stage.addEventListener('contextmenu',e=>{if(e.target.closest('.cut'))e.preventDefault()})
window.addEventListener('hashchange',()=>{if(mixDeepLink())return;if(comparisonFromHash(location.hash))return openComparisonLink();const v=giftFromHash(location.hash);if(v){clearFilter();go(v.key,v)}else if(location.hash.startsWith('#board=')&&BOARDS.some(d=>d.id===location.hash.slice(7))){clearFilter();go(location.hash.slice(7),fresh(definition(location.hash.slice(7))))}})
boot()
if(!mixDeepLink())openComparisonLink()
