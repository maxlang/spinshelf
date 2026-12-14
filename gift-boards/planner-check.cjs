// Exercise the mix planner without a DOM, network or build dependencies.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const code=['catalog','references','boards','engine','set-planner'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')
vm.runInNewContext(code+';('+tests+')()',{assert,console})

function tests(){
 const items=CATALOG.filter(p=>!p.availability).slice(0,12).map(p=>p.id)
 const [a,b,c,d]=items
 const blocked=CATALOG.find(p=>p.availability==='Backorder').id
 assert.deepEqual(planMix([[a,b],[a]],[]).ids,[b,a])
 assert.equal(planMix([[a],[a]],[]).reason,'overlap')
 assert.equal(planMix([[],[]],[a,a]).reason,'overlap')
 assert.equal(planMix([[blocked,'unknown']],[]).reason,'empty')
 assert.equal(planMix([[b]],['unknown']).reason,'empty')
 assert.deepEqual(planMix([[a],[blocked,b]],[a,'']).ids,[a,b])
 assert.deepEqual(planMix([[],[blocked,b]],[blocked,'']).ids,[blocked,b])
 assert.deepEqual(planMix([[a,b,c,d]],[],0,[b]).ids,[c])
 const exact=cents(a)+cents(b)
 assert.deepEqual(planMix([[a,b],[a]],[b,''],exact).ids,[b,a])
 assert.deepEqual(planMix([[a,b],[a]],[b,''],exact-1),{possible:false,ids:[],cost:0,reason:'budget',minimum:exact})

 // For small overlapping pools, compare to an independent exhaustive search.
 let seed=53
 function random(n){seed=seed*16807%2147483647;return seed%n}
 const trials=1500
 for(let trial=0;trial<trials;trial++){
  const n=1+random(6),size=2+random(11),draw=()=>items[random(size)]
  const pools=Array.from({length:n},()=>Array.from({length:1+random(5)},draw))
  const picks=pools.map(()=>random(8)?'':draw())
  const prior=random(2)?pools.map(draw):[]
  const cap=random(4)?random(10000)*n:0
  const saved=JSON.stringify([pools,picks,prior])
  let minimum=Infinity,repeat=Infinity
  function enumerate(ids,cost,reused){
   const i=ids.length
   if(i===n){
    minimum=Math.min(minimum,cost)
    if(!cap||cost<=cap)repeat=Math.min(repeat,reused)
    return
   }
   for(const id of picks[i]?[picks[i]]:pools[i]){
    if(!ids.includes(id))enumerate([...ids,id],cost+cents(id),reused+Number(prior.includes(id)))
   }
  }
  enumerate([],0,0)
  const x=planMix(pools,picks,cap,prior)
  assert.equal(JSON.stringify([pools,picks,prior]),saved)
  assert.equal(x.minimum,minimum===Infinity?0:minimum)
  assert.equal(x.possible,repeat!==Infinity)
  if(!x.possible){
   assert.equal(x.reason,minimum===Infinity?'overlap':'budget')
   assert.equal(x.ids.length,0)
   continue
  }
  assert.equal(x.ids.length,n)
  assert.equal(new Set(x.ids).size,n)
  assert.equal(x.ids.filter(id=>prior.includes(id)).length,repeat)
  assert.equal(x.cost,x.ids.reduce((sum,id)=>sum+cents(id),0))
  assert.ok(!cap||x.cost<=cap)
  x.ids.forEach((id,i)=>assert.ok(picks[i]?id===picks[i]:pools[i].includes(id)))
 }
 const sets=CATALOG.filter(p=>p.brand==='LEGO').map(p=>p.id)
 const pools=Array(6).fill(sets)
 const first=planMix(pools,[]),next=planMix(pools,[],0,first.ids)
 assert.ok(first.possible&&next.possible)
 assert.equal(new Set(first.ids.concat(next.ids)).size,12)
 assert.equal(planMix(pools,[],first.minimum,first.ids).cost,first.minimum)
 assert.equal(planMix(pools,[],first.minimum-1).reason,'budget')
 console.log(trials+' exhaustive comparisons and six overlapping pools of '+sets.length+' LEGO options passed')
}
