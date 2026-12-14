// People have independent sets of drafts. Anonymous browsing keeps the original workspace.
let people=[],person=null,landing=false,anonymous,swapMode=false
const lastPerson=()=>people.find(p=>p.uid===read('current',''))
const chosen=()=>people.filter(p=>p.choice)
const listTotal=()=>chosen().reduce((sum,p)=>sum+total(p.choice),0)
const savePeople=()=>put('people',people)
function boot(){
 people=read('people',[]).filter(p=>p&&p.name&&p.work).map(p=>({...p,choice:valid(p.choice)}))
 let initialized=read('optIn',false)
 const legacyChoices=people.map(p=>p.choice).concat(saved.map(s=>s.b))
 for(const p of people){
  p.topics=interestsOf(p);delete p.lens
  if(!initialized)retireAutomaticPicks(p.work,legacyChoices)
 }
 if(!initialized){
  retireAutomaticPicks(work,legacyChoices)
  put('work',work);savePeople();put('optIn',true)
 }
 anonymous={work,recent,last:b.key}
 if(openGift){persist();render()}else home()
}
function resetSpace(p){
 person=p
 work=p?p.work:anonymous.work
 recent=p?p.recent:anonymous.recent
 swapMode=false;undoStack=[];clearFilter()
}
function home(){
 closeSheet();disappear();resetSpace(null);landing=true
 b=valid(work[anonymous.last])||fresh(definition(anonymous.last)||BOARDS[0])
 render();window.scrollTo(0,0)
}
function header(){
 const count=people.length
 $('#header').innerHTML='<button class="brand" data-act="home" aria-label="Spinshelf home"><img src="assets/ribbon.svg" alt="">Spinshelf</button><nav class="nav">'+act('browse','<span class="desktop">Browse </span><span class="board-label">Boards</span>'+ic('down')+ic('grid'),'','','aria-label="Browse boards"')+'</nav><div class="head-tools">'+
 act('search','<span>Search</span>','search','','aria-label="Search products"')+
 act('saved','<span>Saved</span>'+(saved.length?'<b class="badge-count">'+saved.length+'</b>':''),'heart','','aria-label="Saved boards"')+
 act('people','My list'+(count?'<b class="badge-count">'+count+'</b>':''),'list','people-btn','aria-label="My gift list"')+'</div>'
}
function introInput(){
 return '<form class="who" id="who"><input aria-label="Name or description" id="person" autocomplete="off" maxlength="200" placeholder="Try “Mia, 5, trains” or “LEGO”" required><button class="go-person" type="submit" aria-label="Find gifts">'+ic('search')+'</button></form>'
}
const underline='<svg class="underline" preserveAspectRatio="none" viewBox="0 0 184 13" aria-hidden="true"><path fill="currentColor" d="M1 10Q34-1 95 1T183 6Q185 9 177 8Q93 1 24 10L6 13Q0 14 1 10Z"/></svg>'
// Each object on the front page leads to a real listing and its own scene.
const showcases=[
 ['g001','bird'],['g006','photowalk'],['on0','cabin'],['r6dc690','train'],
 ['g003','picnic'],['r3e6a28','keepsake'],['g002','birdclub'],['hcg27','truffles']
]
function shopWindow(){
 return '<div class="collage" role="group" aria-label="Featured gifts">'+showcases.map(([id],i)=>{
  const p=byId(id),cost=money(cents(id))
  return act('featured-product',img(p)+'<span class="price-tag" aria-hidden="true">'+cost+ic('arrow')+'</span>','','scatter f'+i,'aria-label="View '+esc(label(p))+' · '+cost+'" aria-haspopup="dialog" data-id="'+id+'"')
 }).join('')+'</div>'
}
function openFeaturedBoard(id){
 const x=valid(work[id])
 if(!x||x.ids.includes(route.id)){clearFilter();go(id);return}
 // If they swapped the featured product away, keep their saved work intact.
 const match=BOARDS.find(d=>d.ids.includes(route.id)&&(!work[d.id]||work[d.id].ids.includes(route.id)))
 if(match){clearFilter();go(match.id);return}
 saved.unshift({b:x});put('saved',saved)
 clearFilter();go(id,fresh(definition(id)));showNote('Your earlier version is in Saved')
}
function welcome(){
 const names=uniq([...people.filter(p=>!p.done&&!p.choice).map(p=>p.name),'Dad','Mom','Partner','Kid','Friend']).slice(0,5)
 const last=lastPerson(),resume=last&&!last.done&&valid(last.work[last.last])
 const actions=names.map(k=>act('who',esc(k),'','recipient','data-id="'+esc(k)+'"')).join('')
 stage.innerHTML='<section class="welcome">'+
 '<div class="hello"><h1>Who’s next<br>on your <i>list?'+underline+'</i></h1>'+
 '<p>Find a gift that feels like them.</p>'+introInput()+'<div class="quick">'+actions+'</div>'+
 '<div class="home-links">'+act('paste','Paste a list','list','link')+'<span></span>'+act('holiday','Holiday gifts','gift','link')+'<span></span>'+act('studio','Mix &amp; match','swap','link')+'</div></div>'+shopWindow()+'</section>'
 reel.innerHTML=resume?'<button class="resume" data-act="resume" data-id="'+last.uid+'">'+mini(resume)+'<span>Continue for '+esc(last.name)+'<small>'+esc(title(resume))+' · '+boardPrice(resume)+'</small></span>'+ic('right')+'</button>':''
 reel.hidden=!resume
}
function focusRow(){
 const el=$('#refine')
 el.hidden=!person||landing
 if(el.hidden){el.innerHTML='';return}
 const {age,group}=person
 const active=interestsOf(person),offset=el.dataset.owner===person.uid?el.querySelector('.suggestions')?.scrollLeft||0:0
 el.dataset.owner=person.uid
 const lenses=availableLenses(person)
 const showAges=group==='kid'&&!age&&!active.length
 const options=showAges?[[3,'Age 3'],[4,'4'],[5,'5'],[6,'6–7'],[8,'8+']].map(([k,l])=>act('select-age',l,'','preference','data-id="'+k+'"')).join(''):
 uniq([...lenses.slice(0,4),...active]).map(k=>act('lens',esc(k),'','preference','data-id="'+esc(k)+'" aria-pressed="'+active.includes(k)+'"')).join('')
 el.innerHTML=act('refine','<span>For '+esc(person.name)+(age?', '+age:'')+'</span>'+ic('down'),'','person-tag')+
 '<div class="suggestions" role="group" aria-label="Combine interests">'+options+'</div>'+act('refine','More','tune','refine-more','aria-label="Edit interests and budget"')+
 '<div class="progress">'+(person.choice?act('chosen',ic('check')+'Chosen · '+money(total(person.choice)),'','link','data-id="'+person.uid+'"'):act('next-person','Next person','plus','link'))+'</div>'
 el.querySelector('.suggestions').scrollLeft=offset
}
function startPerson(p,{first=false,exact=null}={}){
 if(!p)return
 const recommendations=prioritized(p)
 if(!recommendations.length&&!exact){openPane('refine',{uid:p.uid,missing:true});return}
 resetSpace(p);filtered=recommendations
 put('current',p.uid)
 const last=first?null:valid(p.work[p.last])
 const key=exact?.key||last?.key||filtered[0].id
 if(!filtered.some(d=>d.id===key))filtered=[definition(key),...filtered]
 go(key,exact)
}
function addPerson(raw){
 const data=personFrom(raw)
 const same=people.find(p=>p.name.toLowerCase()===data.name.toLowerCase())
 if(same){
  if(data.desc){
   if(data.age){same.age=data.age;same.group='kid'}
   if(data.topics.includes('Girl dad')){same.group='dad';same.age=0}
   if(data.topics.length)same.topics=data.topics
   if(data.cap)same.cap=data.cap
   same.desc=data.desc;same.exclusions=data.exclusions
  }
  return same
 }
 const p={...data,uid:Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
 people.push(p);return p
}
function startName(raw){
 if(!raw.trim())return
 // A plain product query should never create a person called “Yogurt”.
 const named=namedMixRequest(raw)
 if(named){
  const {name,options}=named
  const p=addPerson(name+(options.age?', '+options.age:'')+(options.cap?', $'+options.cap/100:''))
  savePeople();startPerson(p);startMix(options);return
 }
 const request=mixRequest(raw)
 if(request){startMix(request);return}
 const term=simplify(raw)
 if(/^(?:holiday gifts?|christmas gifts?|(?:hot |dark |milk |boxed )?chocolates?|coffees?|tea|cocoa|(?:greek )?yoghur?ts?|yogurts?|yog[h]?urt (?:maker|jars?)|granola|stocking stuffers|cookies?|candles?|backpacks?|mugs?|ornaments?|legos?|brio|trains?)$/.test(term)){
  openPane('search',{q:raw.trim()});return
 }
 const p=addPerson(raw)
 savePeople();startPerson(p,{first:!!personFrom(raw).desc})
}
function selectClue(k,age){
 const next={...person}
 if(age){next.age=age;next.group='kid';next.topics=[];next.desc=''}
 else changeTopic(next,k)
 if(!recommended(next).length){openPane('refine',{uid:person.uid,missing:true});return}
 Object.assign(person,next)
 savePeople();startPerson(person,{first:true})
 const msg=interestStatus(person,filtered)
 if(msg){live(msg);if(matchCount(person,filtered[0])<person.topics.length)showNote(msg)}
}
function refine(){
 const p=people.find(p=>p.uid===route.uid)||person
 if(!p)return closeSheet()
 route.draft=route.draft||{...p}
 const x=route.draft
 modal('Gifts for '+p.name,
 '<label class="formlabel" for="clue">What are they into?</label><div class="inputline"><input id="clue" maxlength="160" placeholder="'+(x.group==='dad'?'Actually, he’s a girl dad':x.group==='kid'?'Try “age 5, loves science”':'Try “coffee, under $100”')+'" autocomplete="off" value="'+esc(x.desc)+'"></div>'+
 '<p class="sub combine-hint">Pick one or more. We’ll show shared matches first.</p><div class="topics" id="interests">'+availableLenses(x).map(k=>chip('cue',k,x.topics.includes(k),k)).join('')+'</div>'+
 '<div class="form-grid"><label>Name<input id="rename-person" value="'+esc(x.name)+'" maxlength="36" required></label><label>Kid’s age<input id="age" inputmode="numeric" type="number" min="1" max="17" value="'+(x.age||'')+'" placeholder="—"></label><label>Budget ($)<input id="cap" inputmode="decimal" type="number" step="0.01" min="1" max="999999" value="'+(x.cap/100||'')+'" placeholder="Any"></label></div>'+
 '<p class="sub spaced" id="feedback" role="status"></p><div class="itemTools">'+act('defaults','Clear preferences','restore','link')+act('remove-person','Remove from list','','link subdued','data-id="'+p.uid+'"')+'</div>',
 act('apply-clue','Show boards','grid','primary'))
 clueFeedback()
}
function clueFeedback(){
 const x=route.draft,items=recommended(x)
 const blocked=x.exclusions?.length?' · No '+x.exclusions.join(', '):''
 const txt=!items.length?'No boards match yet. Try a different age or interest.':(interestStatus(x,items)||items.length+(items.length===1?' board':' boards')+(x.topics.length?' · '+matchLabel(x):''))+blocked+(x.desc&&!route.recognized&&!x.topics.length&&!blocked?' · Showing general ideas. Pick an interest above to narrow them down.':'')
 $('#feedback').textContent=txt
 $('[data-act="apply-clue"]').disabled=!items.length||!x.name||!$('#cap').validity.valid||!$('#age').validity.valid
}
function clueInput(t){
 if(route?.page!=='refine')return
 const x=route.draft
 if(t.id==='clue'){
  x.desc=t.value
  const info=parseClue(t.value)
  if(info.topics.includes('Girl dad')){x.age=0;$('#age').value=''}
  else if(info.age){x.age=info.age;$('#age').value=x.age}
  if(info.cap){x.cap=info.cap;$('#cap').value=x.cap/100}
  if(info.group!=='adult')x.group=info.group
  x.topics=info.topics;x.exclusions=info.exclusions
  route.recognized=!!(info.topics.length||info.age||info.cap||info.exclusions.length)
 }else if(t.id==='age')x.age=+t.value
 else if(t.id==='cap')x.cap=Math.round(+t.value*100)
 else if(t.id==='rename-person')x.name=t.value.trim()
 else return
 $('#interests').innerHTML=availableLenses(x).map(k=>chip('cue',k,x.topics.includes(k),k)).join('')
 clueFeedback()
}
function paste(){
 modal('Who’s on your list?','<label for="names">One person per line. Add ages, interests or budgets if you know them.</label><textarea rows="6" id="names" placeholder="Dad, girl dad, $150&#10;Mom, coffee&#10;Mia, 5, trains"></textarea><p class="sub" id="preview-names">Start with the first person, then work through your list.</p>',act('import','Find gifts','gift','primary','disabled'))
}
function parseList(){
 return $('#names').value.split(/[;\n]+/).map(s=>s.trim()).filter(Boolean)
}
function listPanel(){
 const selected=chosen(),done=people.filter(p=>p.done).length
 const row=p=>{
  const draft=p.choice||valid(p.work[p.last])
  return '<article class="recipient-row"><button class="entry" data-act="'+(p.choice?'chosen':'resume')+'" data-id="'+p.uid+'">'+
   (draft?mini(draft):'<div class="blank">'+ic('gift')+'</div>')+'<div><strong>'+esc(p.name)+(p.done?' · Done':'')+'</strong><small>'+esc(p.choice?title(p.choice):[p.age?'Age '+p.age:'',matchLabel(p),p.cap?money(p.cap)+' budget':''].filter(Boolean).join(' · ')||(draft?'Keep exploring':'Find gifts'))+'</small>'+
   (p.choice?'<small class="'+(p.cap&&total(p.choice)>p.cap?'over':'')+'">'+quantity(p.choice)+' selected · '+money(total(p.choice))+(p.cap?' of '+money(p.cap):'')+'</small>':'')+'</div></button>'+
   act('refine','','edit','close','aria-label="Edit '+esc(p.name)+'" data-id="'+p.uid+'"')+
   '</article>'
 }
 const next=people.find(p=>!p.choice&&!p.done)
 const all=selected.length===people.length&&people.length
 modal('My gift list',
 (people.length?'<div class="tally"><div><strong>'+selected.length+' of '+people.length+' chosen</strong><small>'+done+' marked done</small></div><strong>'+money(listTotal())+'</strong></div>'+people.map(row).join(''):'<p>Start with one person or paste your whole list.</p>')+
 '<div class="itemTools">'+act('add-person','Add someone','plus','link')+act('paste','Paste a list','list','link')+'</div>'+
 (selected.length?act('copy-everyone','Copy shopping list','copy','secondary wide')+'<p class="feedback" role="status"></p>':'')+
 '<p class="sub spaced">'+(temporary?'Changes last for this visit.':'Your list stays on this device.')+(selected.length?' Prices exclude tax and shipping. Tap a chosen gift to shop or change it.':'')+'</p>',
 next?act('resume','Find gifts for '+esc(next.name),'gift','primary','data-id="'+next.uid+'"'):all?act('close','Done','check','primary'):act('add-person','Find a gift','arrow','primary'))
}
function choicePanel(p){
 const x=p.choice
 modal(p.name+'’s gifts','<button class="postcard wide" data-act="open-choice" data-id="'+p.uid+'">'+mini(x)+'<span>'+esc(title(x))+'</span></button>'+
 '<div class="sectionline"><p>'+quantity(x)+' selected · '+money(total(x))+'</p>'+act('open-choice','Edit picks','edit','link','data-id="'+p.uid+'"')+'</div>'+
 x.ids.map((id,i)=>x.on[i]?'<div class="product-row"><div class="row-main"><div class="pic-box">'+img(byId(id))+'</div><div><small>'+esc(byId(id).brand)+'</small><strong>'+esc(byId(id).name)+'</strong><small>'+money(cents(id))+'</small></div></div>'+ext(byId(id).url,'Shop','btn shopLink')+'</div>':'').join('')+
 '<p class="sub spaced">Shop with each seller. Check size, stock and price there.</p><div class="itemTools">'+act('resume','Explore more','grid','link','data-id="'+p.uid+'"')+act('unchoose','Clear picks','','link subdued','data-id="'+p.uid+'"')+'</div>',
 act('done',p.done?'Mark unfinished':'Mark done','check','primary','data-id="'+p.uid+'"'))
}
function choose(){
 if(!quantity(b)||!person)return
 person.choice=clone(b);person.done=false
 savePeople();render();openPane('people')
}
function personPane(page){
 const p=people.find(p=>p.uid===route.uid)
 if(page==='people')listPanel()
 if(page==='assign')assignPanel()
 if(page==='refine')refine()
 if(page==='paste')paste()
 if(page==='chosen'&&p?.choice)choicePanel(p)
 if(page==='remove-person')modal('Remove '+p.name+'?','<p>Remove this person and their board edits from your list? Their hearted boards will stay in Saved.</p>',act('back','Cancel','','secondary')+act('confirm-remove','Remove','','primary','data-id="'+p.uid+'"'))
}
function journeyAction(a,id,i){
 const p=people.find(p=>p.uid===id)
 switch(a){
  case 'assign':openPane('assign',{},true);break
  case 'assign-to':moveToPerson(p);break
  case 'assign-new':moveToPerson(addPerson($('#assign-name').value));break
  case 'next-person':nextPerson();break
  case 'who':{const existing=people.find(p=>p.name===id);if(existing)startPerson(existing);else startName(id);break}
  case 'people':case 'paste':openPane(a);break
  case 'add-person':home();$('#person').focus();break
  case 'featured-product':openPane('item',{id,spot:showcases.find(([k])=>k===id)[1]});break
  case 'featured-board':openFeaturedBoard(id);break
  case 'holiday':rememberScope({tag:'Holiday',q:'',age:''});go(filtered[0].id);break
  case 'explore':go(anonymous.last);break
  case 'resume':startPerson(p);break
  case 'refine':openPane('refine',{uid:p?.uid||person?.uid},sheet.open);break
  case 'apply-clue':{const x=route.draft,q=people.find(p=>p.uid===x.uid);Object.assign(q,x);savePeople();startPerson(q,{first:true});break}
  case 'cue':{
   const x=route.draft;changeTopic(x,id)
   $('#clue').value=''
   for(const button of $$('#interests button'))button.setAttribute('aria-pressed',x.topics.includes(button.dataset.id))
   clueFeedback();break
  }
  case 'defaults':Object.assign(route.draft,{age:0,cap:0,desc:'',topics:[],exclusions:[],group:groupFor(simplify(route.draft.name))});refine();break
  case 'lens':selectClue(id);break
  case 'select-age':selectClue('',Number(id));break
  case 'choose':choose();break
  case 'chosen':openPane('chosen',{uid:id},sheet.open);break
  case 'open-choice':startPerson(p,{exact:clone(p.choice)});break
  case 'unchoose':p.choice=null;p.done=false;savePeople();render();openPane('people');break
  case 'done':p.done=!p.done;savePeople();render();openPane('people');break
  case 'remove-person':openPane('remove-person',{uid:id},true);break
  case 'confirm-remove':
   people=people.filter(q=>q!==p);savePeople()
   for(const entry of saved)if(entry.uid===id)delete entry.uid
   put('saved',saved)
   put('mix.1.'+p.uid,null)
   if(p===person)home();else render()
   openPane('people');break
  case 'import':{
   const all=parseList().map(addPerson);if(!all.length)break
   savePeople();startPerson(all[0],{first:true});break
  }
  case 'copy-everyone':copyText(chosen().map(p=>p.name+'\n'+textList(p.choice)).join('\n')+'\nTotal before tax and shipping · '+money(listTotal()));break
  case 'swap-mode':swapMode=!swapMode;render();break
  case 'direct':useProduct(route.swap,id);break
 }
}
document.addEventListener('submit',e=>{if(e.target.id==='who'){e.preventDefault();startName($('#person').value)}})
document.addEventListener('input',e=>{
 if(e.target.id==='assign-name')$('[data-act=assign-new]').disabled=!e.target.value.trim()
 if(e.target.id==='names'){
  const entries=parseList();$('[data-act=import]').disabled=!entries.length
  $('#preview-names').textContent=entries.map(personFrom).map(p=>[p.name,p.age?'Age '+p.age:'',matchLabel(p),p.cap?money(p.cap):''].filter(Boolean).join(' · ')).join('\n')
 }
 clueInput(e.target)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.id==='assign-name')$('[data-act=assign-new]')?.click()
 if(e.key==='Enter'&&e.target.matches('#clue,#rename-person,#cap,#age'))$('[data-act=apply-clue]')?.click()
 if(e.key==='Escape'&&!sheet.open&&swapMode){swapMode=false;render()}
})

function assignPanel(){
 modal('Who is this for?', '<p>'+esc(title(b))+' · '+money(total(b))+'</p>'+
 '<div class="topics">'+people.map(p=>act('assign-to',esc(p.name),'','recipient','data-id="'+p.uid+'"')).join('')+'</div>'+
 '<label class="formlabel" for="assign-name">Or add someone</label><div class="inputline"><input id="assign-name" autocomplete="off" maxlength="36" placeholder="Name"></div>'+
 '<p id="assign-feedback" role="status" class="sub spaced">Review the selection for this person before choosing it.</p>',act('assign-new','Continue','check','primary','disabled'))
}
function moveToPerson(p){
 const x=clone(b)
 if(x.key==='own'&&p.age){
  x.forAge=p.age
  const outside=x.ids.filter((id,i)=>x.on[i]&&!mayFit(byId(id),x))
  if(outside.length){
   $('#assign-feedback').textContent='Check ages before choosing for '+p.name+'. These picks have a different age range or no age listed: '+outside.map(id=>byId(id).name).join(', ')+'.'
   return
  }
 }
 x.cap=p.cap||x.cap
 if(!p.cap)p.cap=x.cap
 startPerson(p,{exact:x});openPane('review')
}
function nextPerson(){
 const at=people.indexOf(person),ordered=people.slice(at+1).concat(people.slice(0,at))
 const next=ordered.find(p=>!p.choice&&!p.done)
 if(next)startPerson(next)
 else{home();$('#person').focus()}
}
function openSaved(entry){
 const owner=people.find(p=>entry.uid===p.uid)
 if(owner)return startPerson(owner,{exact:clone(entry.b)})
 clearFilter();go(entry.b.key,clone(entry.b))
}
function savedFor(entry){
 const owner=people.find(p=>entry.uid===p.uid)
 return owner?'<strong class="for-whom">For '+esc(owner.name)+'</strong>':''
}
function revisedDescription(d,remix){
 if(d.id==='photowalk')return 'Give them a walk together. She chooses the turns, he sets the pace, and each gets to pick one thing to remember.'
 if(d.id==='sundae')return 'Put an ice cream date on the calendar. Take turns picking a flavor for each other.'
 if(d.id==='keepsake')return 'Give the two of you a standing Sunday date. Go back to the same patch of garden and record what has changed.'
 if(d.id==='birdclub')return 'One looks up, one looks down. Meet at the bench to compare what you spotted along the way.'
 if(d.id==='starlight')return 'Pick one evening for the two of them to stay up past bedtime and give the first star a name.'
 return remix[d.tag]||'Pick what goes together, then open any piece to see why it made the board.'
}

// Preserve the activity, even if the recipient came from a different collection.
function personalStory(d){
 if(interestsOf(person).includes('Girl dad'))return d.text
 const universal={
  keepsake:'Pick a flower from a place you both love. Press it, write down where you found it and make the first page of a garden journal together.',
  birdclub:'One of you looks up for hawks. The other looks down for beetles. Meet at the bench to draw everything you found.',
  sundae:'Open an ice cream counter at home. Save the two special tokens for a date at a Van Leeuwen scoop shop.',
  photowalk:'Trade the camera every ten steps. Wait until you get home to see how differently you both saw the same street.'
 }
 return universal[d.id]||d.text
}
