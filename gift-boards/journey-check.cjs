const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync('dist/'+f+'.js','utf8')
const app=read('app')
const source=['catalog','references','boards','engine','matching'].map(read).join('\n')+'\n'+app.slice(app.indexOf('const positions='),app.indexOf('function place('))+'\n'+read('notes').split('function alignNotes')[0]
const safe=String
vm.runInNewContext(source+';('+tests+')()',{assert,console,esc:safe})
function tests(){
 let cases=0
 for(const d of BOARDS){
  assert.equal(d.notes.length,2,d.id)
  assert.notEqual(d.notes[0][0],d.notes[1][0])
  const b=fresh(d),html=notesFor(b)
  for(let [id,text] of d.notes){
    assert.ok(html.includes('data-i="'+d.ids.indexOf(id)+'">'+text+'</button>'),d.id+': '+text)
    const i=b.ids.indexOf(id),x=clone(b)
    x.ids[i]=CATALOG.find(p=>!x.ids.includes(p.id)&&!p.badge).id
    assert.ok(!notesFor(x).includes(text),id+' stale note')
  }
  for(const [i,id] of b.ids.entries()){
   const x=clone(b);x.xy[i]=[60,100-layout(b)[i][1]]
   const slots=[...notesFor(x).matchAll(/data-i="(\d+)"/g)].map(m=>Number(m[1]))
   assert.ok(slots.length===2&&new Set(slots).size===2)
   assert.ok(slots.every(j=>x.ids[j]))
   cases++
  }
 }
 const picks=s=>prioritized(personFrom(s)).map(d=>d.id)
 assert.equal(picks('Dad')[0],'cabin')
 assert.equal(picks('Dad, actually he’s a girl dad').join(' '),tracks.shared)
 assert.equal(picks('Dad, father to a 5-year-old daughter')[0],'photowalk')
 assert.equal(picks('Dad of two girls')[0],'photowalk')
 assert.equal(picks('Mom, coffee, $80')[0],'coffee')
 assert.equal(picks('Mia, 5, trains, $150').join(' '),'train rail cargo')
 assert.equal(picks('Sam, 4, science')[0],'nature')
 assert.equal(picks('Sasha, 3, princesses').join(' '),'castle tea duplo')
 assert.ok(!picks('Leo, 5, no board games').includes('arcade'))
 assert.equal(personFrom('A 4 year old into science').name,'Kid')
 assert.equal(personFrom('Dad, under $1,000').cap,100000)
 assert.equal(personFrom('Mia, 5, trains, $150').age,5)
 const dad=personFrom('Dad, girl dad, $100')
 const board=personBoard(dad,definition('photowalk'))
 assert.equal(total(board),0);assert.equal(quantity(board),0);assert.equal(board.cap,10000)
 const proposal=fit(board,10000).suggestion;assert.equal(total(proposal),8799)
 assert.equal(quantity(proposal),2)
 assert.equal(board.ids.length,4)
 dad.work[board.key]=board
 dad.choice=clone(board)
 const mia=personFrom('Mia, 5, trains, $150')
 const x=personBoard(mia,definition('train'))
 assert.ok(total(x)<=15000)
 x.on[0]=false;mia.work.train=x
 assert.equal(!!dad.work.train,false)
 assert.equal(personBoard(mia,definition('train')).on[0],false)
 assert.equal(JSON.stringify(dad.choice),JSON.stringify(board))
 assert.ok(!decodeURIComponent(boardLink(board,'')).includes('Dad'))
 let fits=0
 for(let profile of ['Dad','Mom','Kid','Friend','Partner','Mia, 5','Dad, girl dad']){
  const p=personFrom(profile)
  for(let lens of ['',...availableLenses(p)]){
   for(const cap of [0,5000,15000]){
    const person={...p,topics:lens?[lens]:[],cap}
    const ds=prioritized(person)
    assert.ok(ds.length)
    for(const d of ds){
     const draft=personBoard(person,d)
     assert.ok(valid(draft))
     if(person.age)assert.ok(d.age&&d.age<=person.age)
     if(cap&&Math.min(...draft.ids.map(cents))<=cap)assert.ok(total(draft)<=cap)
     fits++
    }
   }
  }
 }
 console.log(BOARDS.length+' pairs of callouts, '+cases+' drag positions, '+fits+' personalized board scenarios passed')
}
