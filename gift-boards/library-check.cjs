// Exercise the actual lookup and saved-idea paths offline, with no API traffic.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const app=fs.readFileSync('dist/app.js','utf8').split('\n')
const globals=app.filter(s=>/^const (esc|act|ext)=/.test(s)).join('\n')
const source=fs.readFileSync('dist/library-search.js','utf8')
const calls=[],store={},nodes={}
const $=selector=>nodes[selector]??={isConnected:true,focus(){},addEventListener(event,fn){this[event]=fn}}
const ctx={
 assert,console,URLSearchParams,AbortController,setTimeout,clearTimeout,$,calls,store,temporary:false,ic:()=>'',route:{page:'library',query:''},
 read:(k,fallback)=>store[k]??fallback, put:(k,v)=>{store[k]=structuredClone(v)},
 modal:(title,html)=>{$('sheet').innerHTML=html}
}
vm.runInNewContext(globals+'\n'+source+'\n;('+tests+')()',ctx).catch(error=>{console.error(error);process.exitCode=1})

async function tests(){
 librarySearch()
 assert.equal(calls.length,0)
 assert.ok($('sheet').innerHTML.includes('value=""'))
 const form=$('#library-form'),list=$('#library-list')
 const submit=title=>libraryLookup(route,form,title)
 const response=docs=>({ok:true,status:200,json:async()=>({docs})})
 const item={title:'The Snowy Day',key:'/works/OL831023W',author_name:['Ezra Jack Keats'],first_publish_year:1962,cover_i:10134995}
 const fake={key:'/works/OL2W',title:'<script>',author_name:['<img>'],first_publish_year:'junk'}
 globalThis.fetch=async (url,options)=>{
  calls.push(url)
  assert.equal(options.credentials,'omit')
  assert.equal(options.referrerPolicy,'no-referrer')
  assert.equal(options.redirect,'error')
  return response([item,item,null,{key:'//external.com/x',title:'Bad'},fake])
 }
 route.recipient='Private name'
 await submit('The Snowy Day')
 assert.equal(calls[0],'https://openlibrary.org/search.json?title=The+Snowy+Day&fields=key%2Ctitle%2Cauthor_name%2Cfirst_publish_year&limit=8')
 assert.equal(route.library.books.length,2)
 assert.ok(list.innerHTML.includes('https://openlibrary.org/works/OL831023W'))
 assert.ok(list.innerHTML.includes('Ezra Jack Keats · 1962'))
 assert.ok(list.innerHTML.includes('&lt;script&gt;')&&list.innerHTML.includes('&lt;img&gt;'))
 assert.doesNotMatch(list.innerHTML,/junk|external|<script>|<img>/)
 await submit('the snowy day')
 assert.equal(calls.length,1)
 libraryAction('library-toggle',item.key)
 assert.deepEqual(Object.keys(store),['bookIdeas'])
 assert.equal(store.bookIdeas.length,1)
 assert.equal(store.bookIdeas[0].cover_i,undefined)
 assert.ok(list.innerHTML.includes('aria-pressed="true"'))
 libraryAction('library-view')
 assert.ok(list.innerHTML.includes('Saved book ideas'))
 libraryAction('library-view')
 assert.ok(list.innerHTML.includes('Results for'))
 route={page:'library',query:'"><img>'}
 libraryIdeas=undefined
 librarySearch()
 assert.ok($('sheet').innerHTML.includes('&quot;&gt;&lt;img&gt;'))
 assert.ok(list.innerHTML.includes('The Snowy Day'))
 assert.equal(calls.length,1)
 libraryAction('library-toggle',item.key)
 assert.equal(store.bookIdeas.length,0)
 libraryAfter=0
 globalThis.fetch=async()=>response([])
 await submit('Nonexistent')
 assert.ok(list.innerHTML.includes('No matching titles'))
 libraryAfter=0
 globalThis.fetch=async()=>{throw Error('offline')}
 await submit('Offline')
 assert.ok(list.innerHTML.includes('Check your connection'))
 libraryAfter=0
 globalThis.fetch=async()=>({status:429,headers:{get:()=> '10'}})
 await submit('Too soon')
 assert.ok(list.innerHTML.includes('busy'))
 globalThis.fetch=async()=>{throw Error('too many')}
 await submit('Rapid repeat')
 assert.ok(list.innerHTML.includes('busy'))
 libraryAfter=0
 let finish
 globalThis.fetch=()=>new Promise(resolve=>{finish=resolve})
 const late=submit('Late')
 await submit('The Snowy Day')
 const expected=list.innerHTML
 finish(response([]))
 await late
 assert.equal(list.innerHTML,expected)
 libraryAfter=0
 const old=submit('Gone')
 route={page:'mix'}
 list.innerHTML='Mix'
 finish(response([item]))
 await old
 assert.equal(list.innerHTML,'Mix')
 console.log('Open Library title privacy, validation, saved ideas, cache, errors and late responses passed')
}
