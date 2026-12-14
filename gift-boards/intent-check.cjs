// Exercise opt-in choices without a DOM or a network connection.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync('dist/'+f+'.js','utf8')
const journey=read('journey'),app=read('app')
const source=['catalog','references','boards','engine','matching'].map(read).join('\n')+'\n'+
 journey.slice(journey.indexOf('const showcases='),journey.indexOf('function shopWindow'))+'\n'+
 app.slice(app.indexOf('function boardMatches'),app.indexOf('function browse('))+'\n'+
 app.slice(app.indexOf('function boardSuggestion'),app.indexOf('function searchFallback'))+
 '\n'+app.slice(app.indexOf('function textList'),app.indexOf('function share('))
vm.runInNewContext(source+';('+tests+')()',{assert,console,title:x=>x.key,label:p=>p.name,esc:String,mini:()=>'',ic:()=>'',person:null,work:{},route:{}})
function tests(){
 let swaps=0
 for(const d of BOARDS){
  const x=fresh(d)
  assert.equal(quantity(x),0)
  assert.equal(total(x),0)
  assert.equal(textList(x).split('https://').length-1,d.ids.length)
  assert.ok(!boardSummary(x).includes('selected'))
  for(const [i,id] of d.ids.entries()){
   pickOne(x,i)
   assert.equal(quantity(x),1)
   assert.equal(total(x),cents(id))
   assert.ok(textList(x).includes(byId(id).url))
   assert.equal(textList(x).split('https://').length-1,1)
   x.lock[i]=true
   pickOne(x,i)
   assert.equal(quantity(x),0)
   assert.ok(!x.lock[i]&&x.omit[i])
   const p=matches(x,i)[0]
   if(p){
    const y=clone(x)
    replacePiece(y,i,p.id)
    assert.equal(quantity(y),0);assert.equal(y.omit[i],false)
    pickOne(y,i)
    replacePiece(y,i,id)
    assert.equal(total(y),cents(id));swaps++
   }
  }
  assert.ok(fit(x,5e5,{skip:true}).empty)
  assert.ok(fit(x,5e5,{again:true}).possible)
  pickAll(x,true);assert.equal(total(x),valueOfBoard(x))
  pickAll(x,false);assert.equal(total(x),0);assert.ok(!x.omit.some(Boolean))
  const recipient=personFrom('Alex, $50')
  const preview=personBoard(recipient,d)
  const before=JSON.stringify(preview)
  fit(preview,5000,{swap:true})
  assert.equal(before,JSON.stringify(preview))
  assert.equal(quantity(preview),0)
  assert.equal(preview.cap,5000)
  assert.equal(quantity(giftFromHash(boardLink(preview,''))),0)
 }
 const selected=fresh(definition('photowalk'));pickOne(selected,1)
 assert.equal(total(selected),3900)
 assert.ok(!fit(selected,3800,{skip:true,keep:true}).possible)
 assert.ok(fit(selected,5000,{skip:true,keep:true}).suggestion.on[1])
 const old=fresh(definition('cabin'));pickAll(old,true)
 const changed=clone(old);pickOne(changed,0)
 const original={cabin:clone(old)},edited={cabin:clone(changed)},retained={cabin:clone(old)}
 retireAutomaticPicks(original);retireAutomaticPicks(edited);retireAutomaticPicks(retained,[old])
 assert.equal(quantity(original.cabin),0)
 assert.equal(quantity(edited.cabin),4)
 assert.equal(quantity(retained.cabin),5)
 const legacy={photowalk:fit(fresh(definition('photowalk')),10000).suggestion}
 retireAutomaticPicks(legacy)
 assert.equal(total(legacy.photowalk),0)
 assert.equal(prioritized(personFrom('Mom, gardening'))[0].id,'cutflowers')
 const profile=personFrom('Mom'),reverse=personFrom('Mom')
 for(const k of ['Together','Gardening'])changeTopic(profile,k)
 for(const k of ['Gardening','Together'])changeTopic(reverse,k)
 const result=p=>prioritized(p).map(d=>d.id).join(' ')
 const expected=result(profile)
 assert.equal(expected,result(reverse))
 assert.equal(expected,result(personFrom('Mom, gardening and time together')))
 assert.equal(prioritized(profile)[0].id,'keepsake')
 assert.equal(matchCount(profile,prioritized(profile)[0]),2)
 changeTopic(profile,'Gardening')
 assert.equal(result(profile),result(personFrom('Mom, together')))
 changeTopic(profile,'Together')
 assert.equal(result(profile),result(personFrom('Mom')))
 assert.equal(parseClue('Mom, no board games, chocolate').topics.join(),'Chocolate')
 assert.equal(parseClue('Mom, no board games, chocolate').exclusions.join(),'Games')
 const search=q=>CATALOG.filter(p=>hasQuery(p,q))
 assert.ok(search('chocolates').length>=30)
 assert.equal(search('yogurt').length,3)
 assert.equal(search('yoghurt').length,3)
 assert.ok(search('tea').every(p=>!p.name.includes('Steam Engine')))
 assert.equal(search('unobtainium').length,0)
 for(let [q,id] of [['chocolates','truffles'],['yogurt','breakfast'],['stocking stuffers','stocking']]){
  assert.ok(boardSuggestion(search(q),q).includes('data-id="'+id+'"'),q)
 }
 for(const [id,key] of showcases){
  assert.ok(definition(key).ids.includes(id))
  assert.ok(byId(id).url.startsWith('https://')&&byId(id).why&&byId(id).price>0)
 }
 assert.equal(new Set(showcases.map(x=>x[0])).size,8)
 console.log('Opt-in picks, '+swaps+' swap pairs, prior draft migration, interest order, searches and 8 home shortcuts passed')
}
