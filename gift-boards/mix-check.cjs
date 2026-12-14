// Exercise the same catalog, query, picker, planner and board helpers used by the page.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync('dist/'+f+'.js','utf8')
const html=fs.readFileSync('dist/index.html','utf8')
const files=[...html.matchAll(/<script src="([a-z-]+)\.js/g)].map(m=>m[1])
new vm.Script(files.map(read).join('\n'))
const app=read('app')
const source=['catalog','references','boards','engine','matching','set-planner','mix-engine'].map(read).join('\n')+
 '\n'+app.slice(app.indexOf('const featured='),app.indexOf('function search()'))
vm.runInNewContext(source+'\n;('+tests+')()',{assert,console})
function tests(){
 for(const [q,shelf] of [['books','books'],['show me all the makeups','makeup'],['a book','books'],['LEGO','lego'],['all LEGO sets','lego'],['5-year-old books','books']]){
  const req=mixRequest(q)
  assert.equal(req?.key,shelf,q)
 }
 assert.equal(mixRequest('Mia, 5, trains'),null)
 assert.equal(mixRequest('Dad, girl dad'),null)
 const request=mixRequest('1 STEM toy, 1 princess toy and 1 book for age 5 under $75')
 assert.equal(request.age,5);assert.equal(request.cap,7500);assert.equal(request.keys.join(),'stem,princess,books')
 const m=makeMixer({age:5,cap:7500},'set',request.keys)
 assert.equal(mixTotal(m),0)
 const sample=mixProposal(m)
 assert.ok(sample.possible&&sample.cost<=m.cap)
 assert.ok(sample.ids.includes('bk501'),'Tie science and princesses together')
 assert.equal(mixTotal(m),0,'Preview cannot select gifts')
 assert.ok(pickMix(m,sample.ids[0]));assert.equal(m.active,1)
 const other=mixProposal(m,sample.ids)
 assert.ok(other.possible&&other.cost<=m.cap)
 assert.equal(other.ids[0],sample.ids[0]);assert.notEqual(other.ids.join(),sample.ids.join())
 assert.equal(mixPicks(m).length,1)
 assert.equal(mixProposal({...m,cap:1}).reason,'budget')
 assert.equal(mixPicks(m).length,1)
 assert.equal(pickMix(m,'g001'),false)
 for(const k of other.ids.slice(1))assert.ok(pickMix(m,k))
 const board=mixToBoard(m)
 assert.ok(valid(board));assert.equal(total(board),other.cost)
 assert.equal(quantity(board),3);assert.equal(board.cap,7500)
 assert.equal(board.forAge,5)
 for(const [i,id] of board.ids.entries()){
  assert.ok(shelfHas(m.slots[i].key,byId(id)))
  assert.ok(matches(board,i).every(p=>mixAgeOk(p,5)))
 }
 assert.equal(giftFromHash(boardLink(board,'')).ids.join(),board.ids.join())
 assert.ok(!boardLink(board,'').includes('forAge'))
 const before=mixIds(m)
 m.active=0
 assert.ok(pickMix(m,mixShelf(m).find(p=>!before.includes(p.id)).id))
 assert.equal(mixIds(m).slice(1).join(),before.slice(1).join())
 const free=makeMixer(null)
 free.browse=mixBlank('makeup')
 const items=mixOrder(mixShelf(free),free.browse)
 assert.equal(items.filter(p=>p.shade).length,102)
 assert.equal(new Set(items.filter(p=>p.shade).map(nameOfLine)).size,7)
 free.browse.palette=true
 const colors=mixShelf(free)
 assert.equal(colors.length,102)
 assert.ok(colors.every(hasSwatch))
 assert.ok(pickMix(free,colors[0].id))
 free.browse.palette=false
 assert.equal(mixShelf(free).length,234)
 assert.equal(mixPicks(free).join(),colors[0].id)
 assert.ok(pickMix(free,colors[0].id))
 free.browse.tones=['Pink','Red']
 assert.ok(mixShelf(free).every(p=>free.browse.tones.includes(p.tone)))
 for(const p of mixShelf(free).slice(0,3))assert.ok(pickMix(free,p.id))
 free.browse=mixBlank('lego')
 assert.equal(mixShelf(free).length,524)
 free.browse.sort='pieces'
 const bricks=mixShelf(free)
 assert.ok(bricks.every((p,i)=>!i||bricks[i-1].pieces>=p.pieces))
 assert.ok(pickMix(free,bricks[0].id))
 free.browse=mixBlank('books')
 assert.equal(mixShelf(free).filter(p=>p.category==='books').length,69)
 free.browse.q='Deborah Underwood'
 assert.ok(mixShelf(free).some(p=>p.id==='bk501'))
 assert.ok(pickMix(free,'bk501'));assert.ok(pickMix(free,'bk502'))
 assert.ok(!pickMix(free,'g001'))
 assert.equal(quantity(mixToBoard(free)),6)
 assert.ok(pickMix(free,'bk501'));assert.equal(quantity(mixToBoard(free)),5)
 let cases=0
 for(const [name,keys]of Object.values(mixRecipes))for(const age of [0,3,4,5,6,9])for(const cap of [1000,3500,5000,7500,10000,25000,0]){
  const x=makeMixer({age,cap},'set',keys),r=mixProposal(x)
  if(r.possible){
   assert.ok(!cap||r.cost<=cap,name)
   assert.equal(new Set(r.ids).size,keys.length)
   for(const [i,k] of r.ids.entries()){
    const p=byId(k)
    assert.ok(shelfHas(keys[i],p)&&mixAgeOk(p,age)&&!p.availability,k)
   }
  }else if(r.reason==='budget')assert.ok(cap&&cap<r.minimum)
  assert.equal(mixTotal(x),0)
  cases++
 }
 // Compare the quick budget filter to completing each candidate independently.
 for(const [age,cap,keys] of [[5,7500,['stem','princess','books']],[5,3000,['books','books','books']],[5,2500,['lego','stem','lego']],[0,5000,['mugs']]]){
  const model=makeMixer({age,cap},'set',keys)
  for(let i=0;i<keys.length;i++){
   model.active=i
   const candidates=mixShelf(model),fits=mixFits(model,candidates)
   for(const p of candidates){
    model.slots[i].id=p.id
    assert.equal(fits.has(p.id),!p.availability&&mixProposal(model).possible,p.id)
   }
   model.slots[i].id=''
  }
 }
 assert.equal(namedMixRequest('Mia, 5, one STEM toy, one princess toy and one book under $75').options.age,5)
 const dino=makeMixer({age:5,cap:5000})
 dino.browse={...mixBlank('lego'),q:'creative dinosaurs'}
 assert.ok(mixShelf(dino).some(p=>p.id==='l11041'))
 assert.equal(mixCompanions(dino),null)
 pickMix(dino,'l11041')
 assert.equal(mixCompanions(dino).items.map(p=>p.id).join(),'bk538')
 assert.equal(mixTotal(dino),3499)
 dino.cap=4700
 assert.equal(mixCompanions(dino),null)
 const duo=makeMixer({age:5,cap:5000},'set',['lego','books'])
 pickMix(duo,'l11041')
 assert.equal(mixProposal(duo).ids.join(),'l11041,bk538')
 const pairs=makeMixer(null)
 let count=0
 for(const p of CATALOG){
  pairs.free=[p.id]
  const result=mixCompanions(pairs)
  if(!result)continue
  count++
  assert.ok(result.items.length>0&&result.items.length<=4)
  for(const [i,x] of result.items.entries()){
   assert.ok(x.id!==p.id&&!x.availability)
   if(result.color){
    assert.ok(hasSwatch(x)&&shelfHas('lips',p)!==shelfHas('lips',x))
    assert.ok(chipDistance(x,p)<.12)
    if(i)assert.ok(chipDistance(result.items[i-1],p)<=chipDistance(x,p))
   }else assert.ok(x.topics&&toyThemes(p).some(([topic,,pattern])=>topic===result.topic&&pattern.test(x.topics)))
  }
 }
 console.log(count,'contextual pairings checked for topic, color, stock and distinct products')
 pairs.free=['sh5004'];pairs.cap=4900
 assert.ok(mixCompanions(pairs).items.every(p=>cents(p.id)<=2400))
 assert.equal(mixCompanions(pairs).title,'Similar lip colors')
 pairs.cap=4800
 assert.equal(mixCompanions(pairs),null)
 const separate=makeMixer(null,'set')
 separate.age=5;separate.cap=7500
 changeMixMode(separate,'free')
 assert.equal(separate.age,0)
 assert.equal(separate.cap,0)
 changeMixMode(separate,'set')
 assert.equal(separate.age,5);assert.equal(separate.cap,7500)
 console.log(cases+' set scenarios, shade filters, catalog search, shared boards and independent picks passed')
 console.log('Age 5 under $75',sample.cost,sample.ids.map(id=>byId(id).name))
}

