// An explicit, local vocabulary. Never send a shopping list or a name off device.
const tracks={
 dad:'cabin bird coffeehome uniform evertree pocket film mug trail leather kitchen cars map closer coffee ski games movie picnic space overnight',
 mom:'flowers picnic teatime cutflowers rose truffles coffeehome garden kitchen bird pocket overnight film market pink coffee games breakfast nature letter',
 partner:'picnic truffles coffeehome film movie cabin overnight flowers kitchen rose space trail games pocket bird night',
 friend:'pocket truffles mug toast windowseat overnight games flowers kitchen film pink coffee bird concert space cars trail',
 adult:'bird coffeehome truffles pocket flowers cabin picnic kitchen overnight film games rose space mug closer trail breakfast teatime',
 kid:'train nature castle market duplo scoop gig craft cargo tea arcade garden build city races reef royal tools cars animals games',
 shared:'photowalk birdclub sundae keepsake starlight',
 young:'train nature castle market duplo scoop gig craft cargo tea rail garden arcade build tools',
 older:'races city reef royal tools build gig cargo nature arcade garden train craft scoop tea animals cars games'
}
const interests=[
 ['Girl dad',/\bgirl dad\b|\bdad (?:of|to) (?:a |two |three )?(?:girls?|daughters?)\b|\bfather daughter\b|\b(?:his|my|with|our) (?:little )?daughters?\b/,tracks.shared],
 ['Together',/\b(together|quality time|family time|parent|boy dad|family)\b/,'picnic keepsake flowers starlight birdclub games sundae truffles movie teatime breakfast wildcard birchtree starter candlelight'],
 ['Outdoors',/\b(hik\w+|camp\w+|outdoor\w*|trail\w*|nature|backpack\w*|bird\w*|explor\w+|adventure\w*)\b/,'bird trail picnic closer mug coffee map starlight birdclub nature garden birchtree'],
 ['Coffee',/\b(coffee|espresso|caffeine|latte|brew\w*|pour over|cafe)\b/,'coffeehome coffee evertree mug toast picnic'],
 ['Style',/\b(outfit\w*|boots?|shirts?|shoes?|flannel|style|fashion|clothes|clothing|ski\w*)\b/,'cabin uniform map leather ski'],
 ['Science',/\b(science|stem|scientist|experiments?|engineer\w*|space|rocket\w*|biology|bugs?|invent\w*)\b/,'nature craft build tools garden races reef space closer'],
 ['Princesses',/\b(princess\w*|royal|castle\w*|fairy|frozen|elsa|disney|rapunzel)\b/,'castle tea duplo royal'],
 ['Trains',/\b(rail\w*|train\w*|brio|locomotive\w*)\b/,'train rail cargo'],
 ['LEGO',/\b(legos?|bricks?|duplo)\b/,'duplo city royal animals cars flowers space'],
 ['Building',/\b(build\w*|magna\w*|blocks?|tiles?|construction)\b/,'build tools duplo reef races city animals cars space'],
 ['Cars',/\b(cars?|rac\w*|tracks?|speed|vehicles?|trucks?)\b/,'cars races city cargo'],
 ['Photo walks',/\b(camera\w*|film|photo\w*|pictures?)\b/,'photowalk film sundae bird'],
 ['Beauty',/\b(makeup|beauty|cosmetics?|lip\w*|blush)\b/,'rose pink night concert color'],
 ['Cooking',/\b(cook\w*|kitchen|baking|food\w*|dessert\w*|ice cream|picnic|chef)\b/,'kitchen picnic coffeehome starlight mug market scoop starter toast bakery'],
 ['Games',/\b(games?|gaming|puzzles?|arcade|pinball)\b/,'games arcade'],
 ['Music',/\b(music|karaoke|sing\w*|danc\w*|guitar|musical|drums?|rock|concert)\b/,'gig film concert'],
 ['Travel',/\b(travel\w*|vacation|road trip|overnight|tour\w*)\b/,'windowseat overnight film pocket map picnic mug'],
 ['Everyday carry',/\b(edc|everyday carry|gear|keys?|minimalist|pens?|notebooks?)\b/,'pocket overnight closer bird windowseat'],
 ['Gardening',/\b(garden\w*|flowers?|plants?|crafts?|art|drawing)\b/,'cutflowers keepsake flowers garden nature animals'],
 ['Holiday',/\b(holiday\w*|christmas|xmas|festive|secret santa|white elephant|winter)\b/,'truffles stocking movie teatime thankyou evertree breakfast toast birchtree letter candlelight wildcard starter bakery'],
 ['Chocolate',/\b(chocolates?|cacao|cocoa|caramels?|truffles?|bonbons?|candy|sweets?|sweet tooth)\b/,'truffles stocking movie wildcard thankyou candlelight toast'],
 ['Tea',/\b(tea(?! party)|chai|earl grey|teatime)\b/,'teatime candlelight'],
 ['Breakfast',/\b(breakfast|brunch|granola|yoghurts?|yogurts?|parfait|jam|preserves|honey)\b/,'breakfast starter toast coffeehome'],
 ['Cozy',/\b(cozy|cosy|blankets?|slippers?|candles?|reading|movie\w*|book club)\b/,'movie letter candlelight cabin'],
 ['Host',/\b(hosts?|hostess|neighbors?|neighbours?|cookies?|biscuits?)\b/,'toast bakery teatime truffles'],
 ['Teacher',/\b(teachers?|educator|school staff)\b/,'thankyou teatime letter bakery'],
 ['Stocking stuffers',/\b(stockings?|stuffers?|fillers?)\b/,'stocking wildcard thankyou birchtree'],
 ['Hanukkah',/\b(hanukkah|hannukah|chanukah)\b/,'candlelight'],
 ['Pretend play',/\b(pretend|imagin\w*|market|tea party|play food|dress up)\b/,'market scoop tea castle gig']
]
const budgetPattern=/(?:\$\s*|\b(?:under|up to|budget|limit|max)\s*\$?\s*)(\d+(?:,\d{3})*(?:\.\d{1,2})?)|\b(\d+)\s*(?:dollars?|bucks|usd)\b/i
const groupFor=s=>/\b(dad|papa|father|grandpa|grandfather|daddy)\b/.test(s)?'dad':/\b(mom|mum|mama|mother|grandma|grandmother|mommy)\b/.test(s)?'mom':/\b(kid|child|daughter|son|niece|nephew|toddler|preschooler|boy|girl|junior)\b/.test(s)?'kid':/\b(partner|boyfriend|girlfriend|wife|husband|spouse)\b/.test(s)?'partner':/\b(friend|coworker|pal|colleague|teacher)\b/.test(s)?'friend':'adult'
function parseClue(raw){
 const budget=raw.match(budgetPattern),str=simplify(raw.replace(budgetPattern,''))
 const cap=Math.round(Number((budget?.[1]||budget?.[2]||'0').replace(/,/g,''))*100)
 const ageHit=str.match(/\b(?:age[ds]? |turning |is )?(1[0-7]|[1-9])\b/)
 const aboutDad=/\b(dad|father|papa)\b/.test(str)&&/\b(girls?|daughters?)\b/.test(str)
 const age=aboutDad?0:ageHit?+ageHit[1]:/\b(toddler|preschooler)\b/.test(str)?3:0
 const avoid=/\b(?:no|not|skip|avoid|already|last year|hate\w*|less|doesnt like|dont want)\b/.test(str)
 const hits=interests.filter(([,regex])=>regex.test(str))
 const clauses=raw.replace(budgetPattern,'').split(/[,.;:!]|\b(?:but|instead|also)\b/i).map(simplify)
 const exclusions=avoid?hits.filter(([,r])=>{
  const phrase=clauses.find(s=>r.test(s))||str,i=phrase.search(r)
  return /(?:^| )(?:no|not|skip|avoid|already|hate\w*|less|doesnt like|dont want)(?: [a-z]+){0,4} $/.test(phrase.slice(0,i))||/^.{0,10}last year/.test(phrase.slice(i))
 }).map(a=>a[0]):[]
 const topics=hits.map(a=>a[0]).filter(k=>!exclusions.includes(k))
 if(aboutDad&&!topics.includes('Girl dad')&&!exclusions.includes('Girl dad'))topics.unshift('Girl dad')
 const group=groupFor(str)
 return {age,cap:cap>=100&&cap<1e8?cap:0,group:age&&group==='adult'?'kid':group,topics,exclusions}
}
const splitIds=s=>s?s.split(' '):[]
const idsFor=k=>splitIds(interests.find(x=>x[0]===k)?.[2])
function personFrom(raw){
 const clean=raw.trim().replace(/^[-•*\s]+/,'').replace(/^(?:for |my )/i,'')
 const head=clean.replace(budgetPattern,'').split(/[,;:|\n(]| [–—-] |\s+(?:loves?|who|likes?|is|into|aged?|turning|\d+\b)/i)[0].trim()
 const info=parseClue(clean)
 const role=clean.match(/^(?:my )?(dad|mom|mum|husband|wife|partner|friend|grandma|grandpa|daughter|son|kid)\b/i)
 const name=(role?.[1]||(info.age&&/^(a|an|the|[0-9].*)?$/i.test(head)?'Kid':'')||(/^girl dad$/i.test(head)?'Dad':head)|| (info.age?'Kid':'Someone')).slice(0,36)
 const desc=clean.toLowerCase().startsWith(name.toLowerCase())?clean.slice(name.length).replace(/^[,;:.\s–—-]+/,''):clean
 return {...info,name:name[0].toUpperCase()+name.slice(1),desc:desc.slice(0,160),work:{},recent:[],choice:null,done:false}
}
const interestsOf=p=>p?.topics|| (p?.lens?[p.lens]:[])
const covers=(person,d)=>interestsOf(person).filter(k=>idsFor(k).includes(d.id))
const matchCount=(person,d)=>covers(person,d).length
const matchLabel=p=>interestsOf(p).join(' + ')
function changeTopic(p,k){
 const keys=interestsOf(p)
 p.topics=keys.includes(k)?keys.filter(name=>name!==k):keys.concat(k)
 p.exclusions=p.exclusions.filter(v=>v!==k)
 p.desc=''
}
function recommended(person){
 if(!person)return BOARDS
 const {age,group}=person,keys=interestsOf(person),kid=group==='kid'||!!age
 const base=splitIds(tracks[kid?(age?(age<=4?'young':'older'):'kid'):group]||tracks.adult)
 const avoid=new Set((person.exclusions||[]).flatMap(idsFor))
 function allowed(d,topic){
  if(!d||avoid.has(d.id))return false
  if(kid)return d.age>0&&d.age<18&&(!age||d.age<=age)
  if(['Girl dad','Together','Trains','Princesses','Pretend play','Building'].includes(topic))return true
  return !d.age||d.age>=8
 }
 if(!keys.length)return base.map(definition).filter(d=>allowed(d,''))
 // Combine interests without making their order change the result. Strongest
 // overlap first, then alternate the remaining interests by editorial rank.
 const order=interests.map(row=>row[0]).filter(k=>keys.includes(k))
 const groups=order.map(k=>idsFor(k).map(definition).filter(d=>allowed(d,k)))
 const ranked=[]
 for(let i=0;i<Math.max(0,...groups.map(xs=>xs.length));i++)
  for(const xs of groups)if(xs[i])ranked.push(xs[i])
 return uniq(ranked).sort((a,b)=>matchCount(person,b)-matchCount(person,a))
}
function personBoard(person,d){
 const x=valid(person?.work[d.id])||fresh(d)
 if(person)x.cap=person.cap||0
 return x
}
function availableLenses(person){
 const group=person.age?'kid':person.group
 const first=group==='kid'?['Science','Princesses','Trains','LEGO']:group==='dad'?['Girl dad','Outdoors','Coffee','Style']:group==='mom'?['Together','Gardening','Coffee','Beauty']:['Outdoors','Coffee','Beauty','Travel']
 return uniq([...first,...interests.map(row=>row[0])]).filter(k=>interestsOf(person).includes(k)||((group==='dad'||k!=='Girl dad')&&recommended({...person,topics:[k],exclusions:[]}).length))
}
function prioritized(p){
 const entries=recommended(p)
 if(!p.cap)return entries
 const rank=d=>{
  const x=valid(p.work[d.id])||fresh(d)
  const i=Math.min(d.anchor||0,x.ids.length-1)
  if(cents(x.ids[i])<=p.cap)return 0
  return x.ids.some(k=>cents(k)<=p.cap)?1:2
 }
 return entries.sort((a,z)=>matchCount(p,z)-matchCount(p,a)||rank(a)-rank(z))
}
function interestStatus(x,ds){
 const n=interestsOf(x).length
 if(n<2)return ''
 const overlap=ds.filter(d=>matchCount(x,d)===n).length
 return overlap?overlap+' match'+(overlap===1?'es':'')+(n===2?' both':' all '+n)+' · '+ds.length+' total':'No single board fits all interests. Showing a mix.'
}
