// Compare prices and evidence independently from the browser and merchant sites.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync('dist/'+name+'.js','utf8')
const scripts=['catalog','references','boards','engine','decisions','compare'].map(read).join('\n')
vm.runInNewContext(scripts+';('+tests+')()',{
 assert,console,esc:String,img:p=>p.id,ic:k=>'',act:(k,text)=>text,label:p=>p.brand+' '+p.name,
 ext:(url,txt)=>txt+' '+url
})
function tests(){
 let offers=0,already=0,previews=0
 const seen=new Set()
 for(const key of purposes.keys())assert.ok(byId(key),key)
 for(const pair of tradeoffs){
  assert.equal(pair.length,2)
  const key=pair.map(([k])=>k).sort().join()
  assert.ok(!seen.has(key),key)
  seen.add(key)
  for(const [item,peer] of [pair,[...pair].reverse()]){
   const [id,name,copy]=item
   const other=peer[0]
   assert.notEqual(id,other)
   assert.ok(byId(id)&&name&&copy,id)
   assert.equal(pairFor(id,other),pair)
   assert.equal(comparisonFromHash('#compare='+id+','+other).side,'shop')
   const markup=comparisonItem(id,pair,'On your board')
   assert.ok(markup.includes(copy)&&markup.includes(money(cents(id))))
   if(REFERENCES[id])assert.ok(markup.includes(REFERENCES[id].url))
   const x=fresh(CUSTOM);x.ids=[id]
   assert.ok(matches(x,0).some(p=>p.id===other),key)
  }
 }
 for(const invalid of ['#compare=zboots,zboots','#compare=g003,g150','#compare=a,g001','#compare=g001,zpack&x=1','#compare=g002,<script>'])assert.equal(comparisonFromHash(invalid),null)
 for(const d of BOARDS){
  for(let [i,id] of d.ids.entries()){
   const x=fresh(d),base=JSON.stringify(x)
   const options=matches(x,i),ids=options.map(p=>p.id)
   const order=orderSwaps(options,x,i)
   assert.equal(order[0],options[0])
   assert.equal(order.map(p=>p.id).sort().join(),[...ids].sort().join())
   const peer=counterpart(id,x)
   if(peer){
    offers++
    if(x.ids.includes(peer[0]))already++
    else{
     assert.ok(ids.includes(peer[0]),d.id+' '+peer[0])
     assert.ok(mayFit(byId(peer[0]),x))
     assert.ok(order.slice(0,2).some(p=>pairFor(id,p.id)))
    }
   }
   for(const k of ids){
    const note=swapEffect(x,i,k)
    assert.ok(!note.over&&note.note.includes('No gift added'))
    const y=clone(x)
    pickAll(y,true);y.cap=total(y);y.lock[i]=true
    const preview=swapEffect(y,i,k)
    assert.ok(preview.note.includes('Removes pin'))
    replacePiece(y,i,k)
    assert.ok(preview.note.includes(money(total(y))))
    assert.equal(preview.over,total(y)>y.cap)
    assert.ok(!y.lock[i]&&y.on[i])
    previews++
   }
   assert.equal(JSON.stringify(x),base)
  }
 }
 const cabin=fresh(definition('cabin'))
 cabin.on[2]=true;cabin.cap=23000
 assert.equal(deltaText('on0','zboots'),'$40 less')
 assert.match(swapEffect(cabin,2,'zboots').note,/\$219\.95 · \$10\.05 under budget/)
 const bird=fresh(definition('bird'))
 const ids=orderSwaps(matches(bird,0),bird,0).map(p=>p.id)
 assert.ok(ids.slice(0,2).includes('zpack'))
 assert.ok(!ids.includes('g044'))
 const kitchen=fresh(definition('kitchen'))
 assert.ok(matches(kitchen,kitchen.ids.indexOf('zchocolate')).every(p=>['Chocolate bars','Boxed chocolates'].includes(p.group)))
 assert.ok(matches(fresh(definition('coffee')),4).every(p=>purpose(p)==='paper filters'))
 console.log(tradeoffs.length+' curated pairs, '+offers+' offers ('+already+' between current board items), '+previews+' swap previews passed')
}
