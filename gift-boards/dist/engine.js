// Prices throughout the selection engine are integer US cents.
const index = new Map(CATALOG.map(p=>[p.id,p]))
const byId = id=>index.get(id)
const CUSTOM={id:'own',title:'My gift|board',tag:'Your picks',text:'Add pieces from the catalog, drag them into place and choose which ones to give.',icon:'gift',ids:[],notes:[],tint:'#e4e9d7'}
const definition = id=>id==='own'?CUSTOM:BOARDS.find(b=>b.id===id)
const uniq = list=>[...new Set(list)]
const cents = id=>Math.round(byId(id).price*100)
const total = b=>b.ids.reduce((a,id,i)=>a+(b.on[i]?cents(id):0),0)
const quantity = b=>b.on.filter(Boolean).length
const valueOfBoard = x=>x.ids.reduce((sum,id)=>sum+cents(id),0)
const fromPrice = x=>'From '+money(Math.min(...x.ids.map(cents)))
const boardPrice = x=>quantity(x)?money(total(x)):fromPrice(x)
const boardSummary = x=>quantity(x)?quantity(x)+' selected · '+money(total(x)):x.ids.length+' gift ideas · '+fromPrice(x)
const inSelection = (x,i)=>!quantity(x)||x.on[i]
const clone = x=>JSON.parse(JSON.stringify(x))
const money = n=>'$'+(n/100).toLocaleString('en-US',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2})
const fresh = b=>({key:b.id,ids:[...b.ids],on:b.ids.map(()=>false),lock:b.ids.map(()=>false),omit:b.ids.map(()=>false),xy:[],name:'',cap:0})
function valid(data) {
  if(!data || !definition(data.key) || !Array.isArray(data.ids) || data.ids.length<1 || data.ids.length>6 || !data.ids.every(id=>index.has(id)) || uniq(data.ids).length!==data.ids.length) return null
  let ids=data.ids
  let on=ids.map((_,i)=>!!data.on?.[i])
  return {key:data.key,ids,on,omit:ids.map((_,i)=>!on[i]&&!!data.omit?.[i]),lock:ids.map((_,i)=>on[i]&&!!data.lock?.[i]),xy:ids.map((_,i)=>{
    let p=data.xy?.[i]
    return Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=100)?p:null
  }),name:String(data.name||'').trim().slice(0,55),cap:Number.isInteger(data.cap)&&data.cap>=0&&data.cap<100000000?data.cap:0}
}
const simplify = str=>str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f®™’']/g,'').replace(/[^a-z0-9]+/g,' ').trim()
const words = s=>simplify(s).split(/ +/).filter(t=>t.length>2 && !['and','the','set','for','with','play','from','men','women','kids'].includes(t))
// Index relevant shopping vocabulary once. Keep the matching explicit so
// suggestions cannot be mistaken for ratings, ingredients or stock claims.
function alsoFind(p){
 if(p.category==='garden')return 'gardening gardener gifts'
 if(p.category!=='holiday')return ''
 let extra='gifts'
 if(p.id.startsWith('hc'))extra+=' chocolate chocolates sweet treats'
 if(p.group==='Cookies')extra+=' cookie biscuit'
 if(p.group==='Hot chocolate')extra+=' hot cocoa'
 if(p.group==='Blankets'||p.group==='Slippers'||p.group==='Candles')extra+=' cozy cosy'
 if(p.group==='Jam')extra+=' preserves fruit spread'
 if(['Jam','Honey','Granola','Yogurt makers','Yogurt jars'].includes(p.group))extra+=' breakfast brunch'
 if(['Yogurt makers','Yogurt jars'].includes(p.group))extra+=' yoghurt'
 if(p.group==='Tea')extra+=' tea'
 if(['hw25','hw10','htx26','hct5'].includes(p.id))extra+=' teacher thank you'
 if(['htb24','htc116','hth33','hcd156'].includes(p.id))extra+=' hostess host'
 if(p.id==='hw09')extra+=' hanukkah chanukah'
 if(p.price<=20&&p.id.startsWith('hc'))extra+=' stocking stuffers secret santa'
 if(/holiday|christmas|ornament|candy cane|gingerbread|peppermint|frasier fir/i.test(p.name))extra+=' christmas xmas'
 return extra
}
const hay = new Map(CATALOG.map(p=>[p.id,simplify([p.brand,p.name,p.group,p.category,p.variant,p.id,p.id.slice(1),p.badge,alsoFind(p),REFERENCES[p.id]?.publisher,REFERENCES[p.id]?.short,REFERENCES[p.id]?.kind,p.brand==='Blundstone'||p.brand==='Red Wing'?'boot resale':'',p.group==='Boots'?'shoes':''].join(' '))]))
const searchTerms=q=>simplify(q).split(' ').filter(t=>!['for','the','and','with','a'].includes(t))
function containsTerm(s,k){
 const t=/^(?:chocolates|yoghurts|yogurts|truffles|bonbons|candles|gifts|teas|mugs|jams|stockings|teachers|cookies|biscuits|backpacks|trains|legos|ornaments|holidays|coffees|caramels)$/.test(k)?k.slice(0,-1):k
 if(['tea','mug','jam','leg','toy','car','bar','set','bag','hat','cat','dog'].includes(t))return (' '+s+' ').includes(' '+t+' ')||(' '+s+' ').includes(' '+t+'s ')
 return s.includes(t)
}
const hasQuery=(p,q)=>searchTerms(q).every(t=>containsTerm(hay.get(p.id),t))
function mayFit(p,b) {
  const def=definition(b.key)
  return !def.age || def.age>=18 || (p.age!=null && p.age<=def.age && ['bricks','play','trains','games'].includes(p.category))
}
function matches(b,i,{strict=false,brand=false,bigger=false,less=false,style=''}={}) {
  const p=byId(b.ids[i]),tags=words(p.name)
  const same = x=>p.group===x.group&&p.category===x.category
  const similar = x=>p.family&&p.family===x.family
  const score=x=>(same(x)?60:0)+(similar(x)?48:0)+(x.brand===p.brand?6:0)+tags.filter(w=>hay.get(x.id).includes(w)).length*15+(x.why?3:0)+(x.availability==='Backorder'?-13:0)-Math.min(8,Math.abs(p.price-x.price)/Math.max(1,p.price))
  return CATALOG.filter(x=>!b.ids.includes(x.id)&&mayFit(x,b)&&
    (style ? x.category==='wear'&&x.group===style : same(x)||similar(x)||(!strict&&p.category==='bricks'&&x.category==='bricks'&&bigger)||(!strict&&p.category==='wear'&&['Shirts','Flannel'].includes(p.group)&&['Shirts','Flannel'].includes(x.group)))&&(!brand||p.brand===x.brand)&&
    (!bigger||x.pieces>p.pieces&&(!p.pieces||p.brand===x.brand))&&(!less||cents(x.id)<cents(p.id))&&(!strict||x.availability!=='Backorder'))
    .map(x=>[x,score(x)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])
}
// Plan a subset, preserving an anchor plus every pin. With swaps on, consider
// curated same-purpose substitutes before trimming a board. Six slots at most.
function fit(b,limit,options={}) {
  const board=definition(b.key)
  const anchor = Math.min(board.anchor||0,b.ids.length-1)
  let pool=b.ids.map((id,i)=>{
    const p=byId(id)
    const fixed=b.lock[i]||(options.keep&&b.on[i])
    if(!fixed && b.omit?.[i] && !options.again)return [null]
    let alternatives=[]
    if(options.swap && !fixed) {
      const approved = board.sub?.[id]||[]
      let xs=uniq([...approved,...(p.family?matches(b,i,{strict:true}).filter(x=>x.family===p.family).map(x=>x.id):[])])
        .filter(k=>index.has(k)&&!b.ids.includes(k)&&cents(k)<cents(id)&&mayFit(byId(k),b)&&byId(k).availability!=='Backorder')
      if(options.brand) xs=xs.filter(k=>byId(k).brand===p.brand)
      if(xs.length) alternatives=uniq([xs[0],xs.slice().sort((a,z)=>cents(a)-cents(z))[0],xs[1]]).filter(Boolean)
    }
    let items=[id,...alternatives]
    if(!fixed && (i!==anchor||options.skip)) items.push(null)
    return items
  })
  let best,weight=-Infinity,minimum=Infinity,lightest
  function visit(i,cost,score,bag) {
    if(i===pool.length){
      if(b.ids.includes('g163')&&bag.includes('g164')&&!bag.includes('g163')&&(options.again||!b.omit?.[b.ids.indexOf('g163')]))return
      if(!bag.some(Boolean))return
      if(cost<minimum){lightest=bag.slice();minimum=cost}
      if(cost<=limit&&score>weight) {weight=score;best=bag.slice()}
      return
    }
    pool[i].forEach((x,j)=>{
      if(x&&bag.includes(x))return
      const value=x?1000+(i===anchor?700:0)+(board.weights?.[i]||pool.length-i)*10+(b.on[i]?4:0)-(j?53+j:0):0
      visit(i+1,cost+(x?cents(x):0),score+value,[...bag,x])
    })
  }
  visit(0,0,0,[])
  const empty=!lightest
  let chosen=best||lightest||b.ids.map(()=>null)
  let suggestion=clone(b)
  suggestion.ids=chosen.map((v,i)=>v||b.ids[i])
  suggestion.on=chosen.map(Boolean)
  suggestion.omit=chosen.map((x,i)=>!x&&!options.again&&!!b.omit?.[i])
  suggestion.cap=limit
  return {suggestion,minimum:empty?0:minimum,possible:!!best,anchor,empty}
}
function boardLink(b,base) {
  const data={...b,name:b.name||''}
  return base+'#gift='+encodeURIComponent(JSON.stringify(data))
}
function giftFromHash(str) {
  if(!str.startsWith('#gift=')||str.length>5000)return null
  try{return valid(JSON.parse(decodeURIComponent(str.slice(6))))}catch{return null}
}

// A cap describes the shopper's intent. Only accepting a proposal changes picks.
function pickOne(x,i){
 x.on[i]=!x.on[i]
 x.omit[i]=!x.on[i]
 if(!x.on[i])x.lock[i]=false
}
function pickAll(x,include){
 x.on=x.ids.map(()=>include)
 x.omit=x.ids.map(()=>false)
 if(!include)x.lock=x.ids.map(()=>false)
}
function replacePiece(x,i,id){
 x.ids[i]=id
 x.lock[i]=false
 if(!x.on[i])x.omit[i]=false
}
// Convert only untouched working copies from the old automatic-selection model.
// Saved snapshots, chosen gifts, explicit shares, and edited versions are kept.
function retireAutomaticPicks(space,kept=[]){
 for(const key of Object.keys(space)){
  const x=valid(space[key]),def=definition(key)
  if(!x||key==='own'||x.name||x.xy.some(Boolean)||x.lock.some(Boolean)||x.omit.some(Boolean)||x.ids.join()!==def.ids.join())continue
  if(kept.some(k=>k&&JSON.stringify(valid(k))===JSON.stringify(x)))continue
  const previous=fresh(def)
  pickAll(previous,true)
  let auto=previous
  if(x.cap){
   const anchored=fit(previous,x.cap)
   auto=(anchored.possible?anchored:fit(previous,x.cap,{skip:true})).suggestion
  }
  if(x.on.join()===auto.on.join()||x.on.every(Boolean)){
   pickAll(x,false)
   space[key]=x
  }
 }
}
