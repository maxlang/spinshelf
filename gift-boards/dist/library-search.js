// Reader ideas are separate from catalog items, board picks and recipient data.
const libraryCache=new Map()
let libraryIdeas, libraryPending, libraryAfter=0

// Whitelist only Open Library work IDs. Ignore URLs, image references and HTML from providers.
function libraryBooks(docs){
 const seen=new Set(), books=[]
 const tidy=(s,n)=>typeof s==='string'?s.trim().replace(/\s+/g,' ').slice(0,n):''
 for(const d of docs){
  const key=d?.key, title=tidy(d?.title,180)
  if(typeof key!=='string'||!/^\/works\/OL\d{1,15}W$/.test(key)||!title||seen.has(key))continue
  seen.add(key)
  const year=d.first_publish_year
  books.push({key,title,author_name:[tidy(Array.isArray(d.author_name)&&d.author_name[0],100)],
   first_publish_year:Number.isInteger(year)&&year>0&&year<=new Date().getFullYear()?year:null})
 }
 return books
}

function librarySearch(){
 if(!libraryIdeas){
  const stored=read('bookIdeas',[])
  libraryIdeas=libraryBooks(Array.isArray(stored)?stored:[])
 }
 const owner=route
 owner.library={showSaved:true,books:[],term:'',message:''}
 modal('Find a book',
  '<form id="library-form" role="search" aria-label="Open Library">'+
  '<label for="library-title" class="formlabel">Book title</label>'+
  '<div class="library-entry"><div class="searchbar"><input type="search" id="library-title" placeholder="The Snowy Day" maxlength="140" autocomplete="off" enterkeyhint="search" required aria-describedby="library-info" value="'+esc(owner.query||'')+'"></div>'+
  '<button type="submit" class="primary">Search</button></div></form>'+
  '<p id="library-info" class="sub">Search sends the title you type to Open Library. Spinshelf adds no recipient details.</p>'+
  '<p class="sub library-note">These ideas stay separate from your gift total. Prices and reading ages aren’t verified.</p>'+
  '<p id="library-storage" class="sub over" hidden>Changes last for this visit only.</p><div id="library-list"></div><p id="library-status" role="status" class="sr"></p>','','library-sheet')
 const form=$('#library-form')
 form.addEventListener('submit',e=>{
  e.preventDefault()
  const title=$('#library-title').value.trim().replace(/\s+/g,' ').slice(0,140)
  if(!title){$('#library-title').focus();return}
  libraryLookup(owner,form,title)
 })
 libraryRender()
}

async function libraryLookup(owner,form,title){
 if(owner!==route||!form.isConnected)return
 libraryPending?.abort()
 const controller=libraryPending=new AbortController()
 const current=()=>owner===route&&form.isConnected&&libraryPending===controller
 const state=owner.library
 Object.assign(state,{showSaved:false,books:[],term:title,message:'Searching Open Library…'})
 libraryRender()
 const cacheKey=title.toLowerCase()
 let timer
 try{
  if(libraryCache.has(cacheKey))state.books=libraryCache.get(cacheKey)
  else{
   // Anonymous callers get one request per second. Coalesce rapid resubmissions.
   const wait=libraryAfter-Date.now()
   if(wait>1200)throw new Error('rate')
   if(wait>0)await new Promise(resolve=>setTimeout(resolve,wait))
   if(!current())return
   libraryAfter=Date.now()+1050
   timer=setTimeout(()=>controller.abort(),15000)
   const params=new URLSearchParams({title,fields:'key,title,author_name,first_publish_year',limit:'8'})
   const result=await fetch('https://openlibrary.org/search.json?'+params,{
    credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal
   })
   if(!current())return
   if(result.status===429){
    libraryAfter=Date.now()+1000*Math.max(5,Number(result.headers.get('Retry-After'))||30)
    throw new Error('rate')
   }
   if(!result.ok)throw new Error('offline')
   const data=await result.json()
   if(!current())return
   if(!Array.isArray(data?.docs))throw new Error('invalid')
   state.books=libraryBooks(data.docs.slice(0,8))
   if(data.docs.length&&!state.books.length)throw new Error('invalid')
   if(libraryCache.size>=24)libraryCache.delete(libraryCache.keys().next().value)
   libraryCache.set(cacheKey,state.books)
  }
  state.message=state.books.length?'':'No matching titles. Try a shorter title or check the spelling.'
 }catch(error){
  state.message=error.message==='rate'?'Open Library is busy. Try again in '+Math.max(1,Math.ceil((libraryAfter-Date.now())/1000))+' seconds.':
   'Couldn’t reach Open Library. Check your connection and search again.'
 }finally{
  clearTimeout(timer)
  if(current()){libraryPending=null;if(!state.showSaved)libraryRender()}
 }
}

function libraryRender(){
 const {term,books,message,showSaved}=route.library
 $('#library-storage').hidden=!temporary
 const rows=showSaved?libraryIdeas:books
 const heading=showSaved?'Saved book ideas':'Results for “'+term+'”'
 const switcher=showSaved?(term?act('library-view','Back to results','left','link'):''):
  (libraryIdeas.length?act('library-view','Saved ('+libraryIdeas.length+')','heart','link'):'')
 const hint=showSaved?'Tap Save idea on a search result to keep a title here.':message
 $('#library-list').innerHTML='<div class="sectionline"><h3>'+esc(heading)+'</h3>'+switcher+'</div>'+
  (rows.length?rows.map(book=>{
   const chosen=libraryIdeas.some(x=>x.key===book.key)
   const meta=[book.author_name[0],book.first_publish_year].filter(Boolean).join(' · ')
   const link='<span class="library-spine" aria-hidden="true"></span><span><strong>'+esc(book.title)+ic('out')+'</strong>'+
     (meta?'<small>'+esc(meta)+'</small>':'')+'</span>'
   return '<div class="library-row">'+ext('https://openlibrary.org'+book.key,link,'library-book')+
    act('library-toggle',chosen?'Saved':'Save idea','heart','link'+(chosen?' liked':''),
     'data-id="'+esc(book.key)+'" aria-pressed="'+chosen+'" aria-label="'+(chosen?'Remove saved idea for ':'Save idea for ')+esc(book.title)+'"')+'</div>'
  }).join(''):'<p class="sub">'+esc(hint)+'</p>')
 $('#library-status').textContent=rows.length?heading+' · '+rows.length:hint
}

function libraryAction(action,id){
 if(route?.page!=='library')return
 const state=route.library
 if(action==='library-view'){
  state.showSaved=!state.showSaved
  libraryRender()
  const target=$('[data-act="library-view"]')||$('#library-title')
  target.focus({preventScroll:true})
  return
 }
 if(action!=='library-toggle')return
 const before=libraryIdeas.findIndex(x=>x.key===id)
 const book=(state.showSaved?libraryIdeas:state.books).find(x=>x.key===id)
 if(!book)return
 if(before<0)libraryIdeas.unshift(book)
 else libraryIdeas.splice(before,1)
 put('bookIdeas',libraryIdeas)
 libraryRender()
 const next=state.showSaved?libraryIdeas[Math.min(before,libraryIdeas.length-1)]?.key:id
 const target=(next&&$('[data-act="library-toggle"][data-id="'+next+'"]'))||$('#library-title')
 target.focus({preventScroll:true})
 $('#library-status').textContent=before<0?'Saved '+book.title:'Removed '+book.title+' from saved book ideas'
}
