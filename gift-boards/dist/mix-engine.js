// One catalog, two ways to shop. A shelf narrows results. A slot also holds one pick.
const shelves={
 all:['All gifts',()=>true],
 lego:['LEGO',p=>p.category==='bricks'],
 makeup:['Makeup',p=>p.category==='beauty'],
 books:['Books',p=>p.category==='books'||['rd4bd37','r478d69'].includes(p.id)],
 stem:['STEM',p=>p.category==='play'&&(/Science kits|Space|Magnetic tiles|Marble runs|Garden & nature|Ramps & races/.test(p.group)||/gear|experiment|math|robot|weather|magnif|counting|binocular/i.test(p.name))&&!/storage|attachment|expansion|rail pack/i.test(p.name)],
 princess:['Princesses',p=>/Castles & princesses|Castle tiles|Disney Princess/.test(p.group)||['play','bricks'].includes(p.category)&&/princess|fairy tale|cinderella|belle.s|unicorn|elsa.s|rapunzel/i.test(p.name)],
 toys:['Toys',p=>p.category==='play'&&!['rd4bd37','r478d69'].includes(p.id)],
 trains:['Trains',p=>p.category==='trains'],
 art:['Arts & crafts',p=>p.group==='Art supplies'||/water wow|sticker|easel|paint set|craft kit/i.test(p.name)&&p.category==='play'],
 games:['Games',p=>p.category==='games'||['Games','Puzzles'].includes(p.group)],
 pretend:['Pretend play',p=>p.category==='play'&&/Story play|Doctor kits|Doll|Market stalls|Play kitchens|Play food|salon|dress-up|Veterinary play|Castles/.test(p.group)],
 lips:['Lips',p=>p.category==='beauty'&&/^Lip/.test(p.group)],
 cheeks:['Cheeks',p=>p.category==='beauty'&&/Blush|Highlighter|Bronzer|Contour/.test(p.group)],
 eyes:['Eyes',p=>p.category==='beauty'&&/Eye|Mascara|Brows/.test(p.group)],
 gear:['Gear',p=>p.category==='gear'],
 packs:['Backpacks',p=>p.group==='Backpacks'],
 style:['Clothing',p=>p.category==='wear'],
 garden:['Garden',p=>p.category==='garden'||p.group==='Garden & nature'],
 kitchen:['Kitchen',p=>p.category==='kitchen'],
 coffee:['Coffee',p=>['Coffee makers','Coffee beans'].includes(p.group)],
 chocolate:['Chocolate',p=>/chocolate/i.test(p.group)],
 mugs:['Mugs',p=>['Mugs','Travel mugs'].includes(p.group)],
 holiday:['Holiday gifts',p=>p.category==='holiday']
}
const mixRecipes={
 play:['Play & read',['stem','princess','books']],
 make:['Make & explore',['lego','art','books']],
 face:['A little color',['lips','cheeks','eyes']],
 shades:['Three lip colors',['lips','lips','lips']],
 cafe:['Coffee break',['coffee','mugs','chocolate']],
 rail:['All aboard',['trains','trains','books']]
}
const generalShelves=['all','lego','makeup','books','stem','toys','princess','trains','gear','style','chocolate','holiday','games','garden','kitchen']
const colorShelves=['makeup','lips','cheeks','eyes']
const kidShelves=['lego','books','stem','toys','princess','trains','art','games','pretend']
const shelfLabel=k=>shelves[k][0]
const shelfHas=(k,p)=>shelves[k][1](p)
const validShelf=k=>typeof k==='string'&&Object.hasOwn(shelves,k)
const mixAgeOk=(p,age)=>!age||(p.age!=null&&p.age<=age&&(!p.maxAge||age<=p.maxAge)&&['books','bricks','play','trains','games'].includes(p.category))
const mixIds=m=>m.mode==='set'?m.slots.map(s=>s.id):m.free
const mixPicks=m=>mixIds(m).filter(Boolean)
const mixTotal=m=>mixPicks(m).reduce((n,id)=>n+cents(id),0)
const mixView=m=>m.mode==='set'?m.slots[m.active]:m.browse
const mixBlank=key=>({key,id:'',q:'',tones:[],palette:false,group:'',line:'',sort:'',limit:0,fit:false,research:false,count:0})
function defaultRecipe(who){
 const topics=interestsOf(who)
 if(topics.includes('Trains'))return 'rail'
 if(topics.includes('LEGO')||topics.includes('Building'))return 'make'
 if(topics.includes('Beauty'))return 'face'
 if(who&&who.group!=='kid'&&!who.age)return 'cafe'
 return 'play'
}
function makeMixer(who,mode='free',keys=mixRecipes[defaultRecipe(who)][1]){
 return {mode,slots:keys.map(mixBlank),active:0,free:[],browse:mixBlank('all'),cap:who?.cap||0,age:who?.age||0,other:{cap:who?.cap||0,age:who?.age||0}}
}
function changeMixMode(m,mode){
 if(m.mode===mode)return
 const previous={age:m.age,cap:m.cap}
 m.mode=mode
 Object.assign(m,m.other)
 m.other=previous
}
function mixRecipe(m){
 return Object.keys(mixRecipes).find(k=>mixRecipes[k][1].join()===m.slots.map(s=>s.key).join())
}
// Typed shortcuts cover a deliberately small vocabulary. Treat each explicit
// request for one thing as a category, never as a person's age.
const shelfTerms=[
 ['princess',/\b(?:princess\w*|fairy tale|castle\w*|dress up)\b/],
 ['stem',/\b(?:science|stem|scientific|experiments?)\b/],
 ['books',/\b(?:books?|readers?|picturebooks?|stories)\b/],
 ['lego',/\b(?:legos?|bricks?)\b/],['trains',/\b(?:trains?|brio)\b/],
 ['pretend',/\b(?:pretend|imaginative|make believe|doll\w*|girly)\b/],
 ['art',/\b(?:art|crafts?|drawing)\b/],['games',/\b(?:games?|puzzles?)\b/],
 ['toys',/\btoys?\b/],['cheeks',/\b(?:blush\w*|cheeks?)\b/],['lips',/\b(?:lip\w*|gloss)\b/],
 ['eyes',/\b(?:eyeshadow|eyes|mascara)\b/],['makeup',/\b(?:make ?ups?|beauty|cosmetics?|shades?)\b/],
 ['packs',/\bbackpacks?\b/],['chocolate',/\bchocolates?\b/],['mugs',/\bmugs?\b/],
 ['coffee',/\bcoffee\b/],['gear',/\bgear\b/],['style',/\b(?:clothing|clothes)\b/],['garden',/\bgarden(?:ing)?\b/]
]
function mixRequest(raw){
 const cap=parseClue(raw).cap
 let text=simplify(raw.replace(budgetPattern,'')).replace(/^(?:show me|browse|shop|find|give me|i want|i need) (?:all (?:the )?)?/,'').replace(/^all (?:the )?/,'').replace(/^(?:a ton of|lots of|a bunch of|all of the) /,'')
 const explicit=text.match(/\b(?:ages? |aged |turning )([1-9]|1[0-7])\b|\b([1-9]|1[0-7]) (?:years? old|yo|yrs? old)\b/)
 const age=explicit?Number(explicit[1]||explicit[2]):0
 if(explicit)text=text.replace(explicit[0],'').replace(/\b(?:for|a|an|kid|kids|child)\b/g,'').trim()
 const parts=raw.replace(budgetPattern,'').split(/\s*(?:[,;+]|\band\b|\bplus\b)\s*|\s+(?=(?:one|1)\s)/i).map(simplify).filter(Boolean)
 const keys=parts.map(part=>shelfTerms.find(([,pattern])=>pattern.test(part))?.[0]).filter(Boolean)
 const intent=/\b(?:one|1|each|a|an|set of|mix|and|plus)\b/i.test(raw)||raw.includes('+')||parts.length>=3
 if(keys.length>=2&&keys.length<=6&&intent&&keys.length===parts.filter(s=>!(/^(?:for )?(?:age )?\d+(?: years? old)?$/.test(s))).length&&!/\b(no|avoid|without|except|skip|already|not)\b/i.test(raw)){
  return {mode:'set',keys,age,cap}
 }
 const clean=text.replace(/^(?:a |one |1 |some )/,'').replace(/\s+toys?$/,'').trim()
 if(!clean)return null
 const exact=shelfTerms.find(([,re])=>clean.match(re)?.[0]===clean)
 if(exact||/^(picture books?|children ?s books?|kids books?|board books?|chapter books?|early readers?|lip gloss|lip colors?|lego sets?|stem toys?|board games?)$/.test(clean)){
  const key=(exact||shelfTerms.find(([,re])=>re.test(clean)))[0]
  let q=/^(?:picture books?|board books?|chapter books?|early readers?|lip gloss|blush|mascara|eyeshadow|lipstick|brio|board games?|puzzles?)$/.test(clean)?clean:''
  return {mode:'free',key,q,age,cap}
 }
 return null
}
const toneNames=['Pink','Coral','Red','Berry','Plum','Brown','Nude','Metallic','Clear']
const nameOfLine=p=>p.line?p.brand+' · '+p.line:''
const mixCorpus=new Map(CATALOG.map(p=>[p.id,simplify([hay.get(p.id),p.author,p.topics,p.isbn,p.shade,p.shadeNote,p.tone,p.line,p.format,p.category==='beauty'?'makeup makeups cosmetics':'',shelfHas('stem',p)?'science stem':'',shelfHas('princess',p)?'princess princesses':'',p.category==='play'?'toys':''].join(' '))]))
function mixMatch(p,q){
 const s=mixCorpus.get(p.id)
 return searchTerms(q).every(t=>containsTerm(s,/^(books|toys|shades|lipsticks|colors|sets|stories|trains|legos|puzzles|makeups)$/.test(t)?(t==='stories'?'story':t.slice(0,-1)):t))
}
const mixPoolIndex=new Map()
function shelfProducts(key){
 if(mixPoolIndex.has(key))return mixPoolIndex.get(key)
 const rows=fullList.filter(p=>shelfHas(key,p))
 mixPoolIndex.set(key,rows)
 return rows
}
function namedMixRequest(raw){
 const hit=/^([^,;]+)[,;]\s*(?:(?:age\s*)?(1[0-7]|[1-9])\s*[,;]\s*)?(.+)$/i.exec(raw.trim())
 if(!hit||mixRequest(hit[1])||/^(?:one |1 |a |an |show |give |for |age )/i.test(hit[1]))return null
 const request=mixRequest(hit[3])
 if(!request||request.mode!=='set'&&!['books','makeup'].includes(request.key))return null
 return {name:hit[1].trim().slice(0,36),options:{...request,age:request.age||Number(hit[2])||0}}
}
function mixBridge(m,p){
 if(m.mode!=='set'||p.category!=='books')return 0
 // A book that ties two interests together can outrank an unrelated award.
 const themes={stem:/engineering|science|stem|nature|space|invent/,princess:/princess|fairy tale|royal/,lego:/build|engineer/,trains:/trains?|railway/,art:/draw|art|paint/}
 return m.slots.reduce((score,s)=>{
  const linked=s.id&&toyThemes(byId(s.id)).some(([,,pattern])=>pattern.test(p.topics||''))
  return score+(linked?45:0)+(themes[s.key]?.test(p.topics||'')?22:0)
 },0)
}
const hasSwatch=p=>!!(p.line&&p.shade&&/^#[a-f0-9]{6}$/i.test(p.hex))
function mixShelf(m,v=mixView(m)){
 const q=simplify(v.keyword??v.q)
 const list=shelfProducts(v.key).filter(p=>mixAgeOk(p,m.age)&&(!q||mixMatch(p,q))&&
  (!v.limit||cents(p.id)<=v.limit)&&(!v.research||REFERENCES[p.id])&&
  (!v.palette||hasSwatch(p))&&(!v.group||v.group==='Shades'&&hasSwatch(p)||v.group===p.group)&&
  (!v.line||v.line===nameOfLine(p))&&(!v.tones.length||v.tones.includes(p.tone)))
 const score=p=>mixBridge(m,p)+(p.availability?-1000:0)+(p.id.startsWith('bk5')&&v.key==='books'?15:0)+
  (REFERENCES[p.id]?15:p.why?5:0)+(v.key==='stem'&&p.group==='Science kits'?20:0)+
  (m.age&&p.age!=null?Math.max(0,6-2*Math.abs(p.age-m.age)):0)+
  (q&&simplify(p.name).startsWith(q)?25:0)
 if(v.sort==='cost')list.sort((a,b)=>a.price-b.price)
 else if(v.sort==='high')list.sort((a,b)=>b.price-a.price)
 else if(v.sort==='pieces')list.sort((a,b)=>(b.pieces||0)-(a.pieces||0))
 else if(v.sort==='simple')list.sort((a,b)=>(a.pieces||Infinity)-(b.pieces||Infinity))
 else if(v.sort==='tone')list.sort((a,b)=>(a.hex?toneNames.indexOf(a.tone):100)-(b.hex?toneNames.indexOf(b.tone):100))
 else list.sort((a,b)=>score(b)-score(a))
 return list
}
// In general results put one representative of each formula first.
// An explicit shade view expands the whole palette with variants side by side.
function mixOrder(items,v){
 if(v.sort)return items
 if(colorShelves.includes(v.key)){
  const lines=new Map(),other=[]
  for(const p of items){
   if(!p.line||!p.hex){other.push(p);continue}
   const k=nameOfLine(p)
   if(!lines.has(k))lines.set(k,[])
   lines.get(k).push(p)
  }
  return [...[...lines.values()].flatMap(group=>group.sort((a,b)=>toneNames.indexOf(a.tone)-toneNames.indexOf(b.tone))),...other]
 }
 const seen=new Set(),first=[],rest=[]
 for(const p of items){
  const k=nameOfLine(p)
  ;(k&&seen.has(k)?rest:first).push(p)
  if(k)seen.add(k)
 }
 return first.concat(rest)
}
function mixProposal(m,previous=[]){
 const pools=m.slots.map(s=>mixShelf(m,s).map(p=>p.id))
 return planMix(pools,m.slots.map(s=>s.id),m.cap,previous)
}
function pickMix(m,id){
 const p=byId(id)
 if(!p||!mixAgeOk(p,m.age))return false
 if(m.mode==='free'){
  if(m.free.includes(id))m.free.splice(m.free.indexOf(id),1)
  else if(m.free.length<6)m.free.push(id)
  else return false
 }else{
  const slot=mixView(m)
  if(!shelfHas(slot.key,p)||m.slots.some(s=>s!==slot&&s.id===id))return false
  const remove=slot.id===id
  slot.id=remove?'':id
  if(!remove){
   const next=m.slots.findIndex(s=>!s.id)
   if(next!==-1)m.active=next
  }
 }
 return true
}
function mixToBoard(m){
 const ids=mixPicks(m)
 if(!ids.length||ids.some(id=>!mixAgeOk(byId(id),m.age)))return null
 const x=fresh({...CUSTOM,ids})
 x.cap=m.cap
 if(m.age)x.forAge=m.age
 pickAll(x,true)
 const ps=ids.map(byId)
 const recipe=m.mode==='set'&&ids.length===m.slots.length&&mixRecipe(m)
 x.name=recipe?mixRecipes[recipe][0]:ps.every(p=>p.category==='beauty')?'My color palette':ps.every(p=>p.category==='books')?'The reading pile':ps.every(p=>p.category==='bricks')?'Build together':'My gift mix'
 return valid(x)
}

// Determine which choices can complete the whole set. Reserving the price of
// one book isn't enough when two categories have an identical cheapest item.
function mixFits(m,items){
 const rest=m.slots.filter((s,i)=>i!==m.active)
 const held=rest.map(s=>s.id)
 const pools=rest.map(s=>s.id?[s.id]:mixShelf(m,s).filter(p=>!p.availability).sort((a,b)=>a.price-b.price)
  .slice(0,m.slots.length).map(p=>p.id))
 // At most n-1 cheaper options can be taken by the other n-1 slots.
 const cheapest=new Set(pools.flat())
 const reserve=skip=>{
  if(!rest.length)return 0
  const result=planMix(pools.map(row=>row.filter(k=>k!==skip)),held)
  return result.possible?result.minimum:Infinity
 }
 const base=reserve('')
 return new Set(items.filter(p=>!p.availability&&!held.includes(p.id)&&
   cents(p.id)+(cheapest.has(p.id)?reserve(p.id):base)<=m.cap).map(p=>p.id))
}


// Connect a specific toy or model to book subjects. Keep broad brand names
// out of matching, and avoid offering an unrelated book to fill space.
const readingThemes=[
 ['dinosaurs',/\b(dinos?|dinosaurs?|t rex|raptor|triceratops|stegosaurus|jurassic)\b/,/\bdinosaurs\b/],
 ['space',/\b(space|astronauts?|astronomy|rockets?|solar system|planets?|shuttle|moon rover)\b/,/\bspace\b/],
 ['unicorns',/\bunicorns?\b/,/\bunicorn\b/],
 ['gardening',/\b(garden|gardener|gardening|greenhouse|flowers?|botanical)\b/,/\bgarden(ing)?\b/],
 ['insects',/\b(insects?|bugs?|butterfl(y|ies)|caterpillars?|beetles?|ladybugs?)\b/,/\b(insects|butterfly|butterflies)\b/],
 ['the ocean',/\b(oceans?|dolphins?|octopus|sharks?|marine|whales?|submarine|coral reef|sea creatures?)\b/,/\bocean\b/],
 ['construction',/\b(construction|excavator|bulldozer|dump truck|cement mixer|crane|loader)\b/,/\bconstruction\b/],
 ['engineering',/\b(engineering|tool belt|toolbox|builder|gears?|inventors?|architecture)\b/,/\bengineering\b/],
 ['drawing',/\b(draw(ing)?|crayons?|coloring|colouring|doodle|sketch)\b/,/\bdrawing\b/],
 ['painting',/\b(paint|paints|painting|watercolors?)\b/,/\b(paint|colors)\b/],
 ['soccer',/\bsoccer\b/,/\bsoccer\b/],
 ['dance',/\b(ballet|ballerina|dance|dancing|dancer)\b/,/\bdance\b/],
 ['princesses',/\b(princess(es)?|cinderella|rapunzel)\b/,/\bprincess\b/],
 ['cats',/\b(cats?|kitt(y|ies)|kittens?)\b/,/\bcats\b/],
 ['dogs',/\b(dogs?|puppy|puppies|dachshund)\b/,/\bdogs\b/],
 ['trains',/\b(railroad|railway|trains?|locomotive)\b/,/\btrains\b/]
]
function toyThemes(p){
 if(!p||!['bricks','play','trains'].includes(p.category)||shelfHas('books',p))return []
 const words=simplify(p.name+' '+p.group+(p.category==='trains'?' trains':''))
 return readingThemes.filter(([,pattern])=>pattern.test(words))
}
// Approximate visual proximity of the published sRGB chips in Oklab.
// This ranks colors, not cosmetic performance, skin tone or undertones.
const chipLab=new Map()
function swatchLab(p){
 if(chipLab.has(p.id))return chipLab.get(p.id)
 const [r,g,b]=p.hex.slice(1).match(/../g).map(s=>{
  const c=parseInt(s,16)/255
  return c<=.04045?c/12.92:((c+.055)/1.055)**2.4
 })
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b)
 const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b)
 const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
 const lab=[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]
 chipLab.set(p.id,lab)
 return lab
}
const chipDistance=(a,b)=>Math.hypot(...swatchLab(a).map((c,i)=>c-swatchLab(b)[i]))
function mixCompanions(m){
 if(m.mode!=='free'||m.free.length!==1)return null
 const chosen=byId(m.free[0])
 const eligible=p=>!p.availability&&p.id!==chosen.id&&mixAgeOk(p,m.age)&&(!m.cap||cents(chosen.id)+cents(p.id)<=m.cap)
 if(hasSwatch(chosen)&&!['Metallic','Clear'].includes(chosen.tone)){
  const lips=shelfHas('cheeks',chosen)
  const items=shelfProducts(lips?'lips':'cheeks').filter(p=>hasSwatch(p)&&eligible(p)&&
   !['Metallic','Clear'].includes(p.tone)&&chipDistance(chosen,p)<.12)
   .sort((a,b)=>chipDistance(chosen,a)-chipDistance(chosen,b)).slice(0,4)
  if(items.length)return {chosen,items,title:lips?'Similar lip colors':'Similar blushes',color:true}
 }
 const themes=toyThemes(chosen)
 for(const [topic,,matches] of themes){
  const items=shelfProducts('books').filter(p=>p.topics&&matches.test(p.topics)&&eligible(p)&&
   (m.age||!p.maxAge||p.maxAge>=chosen.age)&&(!chosen.maxAge||chosen.maxAge>=p.age))
   .sort((a,b)=>Number(!!REFERENCES[b.id])-Number(!!REFERENCES[a.id])||a.price-b.price).slice(0,4)
  if(items.length)return {chosen,items,title:'Pair with a book',topic}
 }
 return null
}

