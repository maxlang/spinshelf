const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const source=['catalog','references','boards','engine','decisions'].map(file=>fs.readFileSync('dist/'+file+'.js','utf8')).join('\n')
vm.runInNewContext(source+';('+tests+')()',{assert,fs,console,URL,esc:String,ic:()=>'',siteName:url=>new URL(url).host,ext:(url,label)=>url+' '+label,crypto:require('node:crypto')})
function tests(){
 const digests=new Set()
 const keys=new Set(CATALOG.map(p=>p.id))
 assert.equal(keys.size,CATALOG.length)
 assert.equal(new Set(CATALOG.map(p=>p.url)).size,CATALOG.length)
 for(const p of CATALOG){
  assert.ok(p.price>0&&p.name&&p.brand&&p.ratio>0,p.id)
  assert.equal(new URL(p.url).protocol,'https:')
  if(p.source)assert.equal(new URL(p.source).protocol,'https:')
  assert.ok(fs.statSync('dist/p/'+p.id+'.webp').size>500)
  digests.add(crypto.createHash('sha256').update(fs.readFileSync('dist/p/'+p.id+'.webp')).digest('hex'))
 }
 assert.equal(digests.size,CATALOG.length)
 console.log(CATALOG.length+' products, '+new Set(CATALOG.map(p=>p.brand)).size+' brands, '+CATALOG.filter(p=>p.why||REFERENCES[p.id]).length+' stories, '+Object.keys(REFERENCES).length+' products with outside coverage')
 for (const [id,ref] of Object.entries(REFERENCES)){
  assert.ok(keys.has(id),id)
  assert.equal(new URL(ref.url).protocol,'https:')
  assert.ok(ref.publisher && ref.reason && ref.short && decisionLabels[ref.kind],id)
  const p=byId(id),details=whyThis(p)
  assert.notEqual(ref.url,p.url)
  if(ref.also){
   assert.notEqual(new URL(ref.url).hostname,new URL(ref.also.url).hostname)
   assert.ok(details.includes(ref.also.url)&&details.includes(ref.also.note))
  }
  assert.ok(details.includes(ref.url)&&details.includes(ref.reason)&&details.includes(decisionLabels[ref.kind]),id)
  assert.ok(searchCaption(p).includes(ref.short),id)
 }
 assert.match(whyThis(byId('zboots')),/Brand-wide/)
 assert.match(whyThis(byId('zboots')),/pair’s resale value is unknown/)
 assert.ok(!whyThis(byId('bg103')).includes('Brand-wide'))
 assert.ok(!whyThis(byId('zmug')).includes('Gold medal'))
 assert.ok(!whyThis(byId('r1ed1f7')).includes(' · Award'))
 let cases=0,ids=new Set()
 for(const d of BOARDS){
  const b=fresh(d)
  assert.ok(valid(b),d.title)
  assert.equal(d.ids.length,new Set(d.ids).size)
  assert.equal(d.ids.length,d.layout?.length||d.ids.length)
  assert.ok(d.ids.every(k=>!byId(k).availability),d.title)
  for(const id of d.ids){
    const p=byId(id);ids.add(id)
    if(d.age&&d.age<18&&(!p.age||p.age>d.age))console.log('Check age',d.id,id,p.age)
  }
  for(const note of d.notes)assert.ok(d.ids.includes(note[0]),note[0])
  const items=b.ids.filter(id=>!byId(id).why&&!REFERENCES[id])
  assert.equal(items.length,0,'Missing story '+items.join(' '))
  for(const amount of [100,5000,10000,20000,35000,75000,1e6]){
   for(const opts of [{},{swap:true},{swap:true,brand:true},{skip:true},{swap:true,skip:true}]){
    const r=fit(b,amount,opts),x=r.suggestion
    assert.equal(r.possible,amount>=r.minimum)
    assert.ok(valid(x),d.title)
    if(r.possible){assert.ok(total(x)<=amount&&total(x)>0);assert.ok(opts.skip||x.on[r.anchor])}
    if(!opts.swap)assert.equal(x.ids.join(),b.ids.join())
    if(opts.brand)assert.ok(x.ids.every((id,i)=>byId(id).brand===byId(b.ids[i]).brand))
    cases++
   }
  }
  b.on[0]=true;b.lock[0]=true
  b.xy[1]=[22,44.8];b.name='Winter 🎁 & ? #'
  assert.equal(JSON.stringify(giftFromHash(boardLink(b,''))),JSON.stringify(valid(b)))
  assert.equal(fit(b,cents(b.ids[0])-1,{swap:true,skip:true}).possible,false,d.title)
 }
 let c=fresh(definition('cabin'))
 assert.equal(total(c),0);assert.equal(valueOfBoard(c),43794);assert.equal(total(fit(c,20000).suggestion),17799)
 assert.ok(!fit(c,20000).suggestion.on[2])
 assert.equal(fit(c,20000).suggestion.ids[2],'on0')
 assert.ok(matches(fresh(definition('city')),0,{bigger:true}).every(p=>p.pieces>byId('l60488').pieces))
 assert.equal(giftFromHash('#gift=%22broken'),null)
 c.on[0]=false;c.omit[0]=true
 assert.equal(fit(c,70000).suggestion.on[0],false)
 assert.equal(fit(c,70000,{again:true}).suggestion.on[0],true)
 const zoo=fresh(definition('bird'))
 assert.ok(matches(zoo,4).every(p=>p.group==='Binoculars'))
 assert.equal(fit(zoo,5000).possible,false)
 const under=fit(zoo,20000,{swap:true}).suggestion
 assert.ok(total(under)<=20000 && under.ids[4]==='g002')
 for(const d of BOARDS)for(let j=0;j<d.ids.length;j++){
   const changed=fresh(d)
   changed.on[j]=false
   changed.omit[j]=true
   assert.ok(!fit(changed,1e6,{swap:true}).suggestion.on[j])
 }
 console.log(BOARDS.length+' boards, '+ids.size+' featured products, '+[...ids].filter(id=>byId(id).why||REFERENCES[id]).length+' featured with stories, '+cases+' budget scenarios passed')
 const count=BOARDS.filter(d=>d.notes.some(([id,copy])=>REFERENCES[id]?.short===copy)).length
 console.log([...ids].filter(k=>REFERENCES[k]).length+' featured with outside coverage, '+count+' boards with a sourced note')
 fs.writeFileSync('heroes.json', JSON.stringify([...ids]))
}
