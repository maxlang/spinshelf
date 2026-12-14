// All fresh boards are ideas. The selected subset is separate from the composition.
function controlsHtml(n,amt,savedHere){
 const all=n===b.ids.length,value=valueOfBoard(b),budget=b.cap,over=budget&&amt>budget
 const separator=' <span class="sep"></span> '
 const constrained=!n&&budget>0&&value>budget
 const main=constrained?'Fit to '+money(budget):n?'Review '+n+' gift'+(n===1?'':'s')+separator+money(amt):
   (b.ids.length===1?'Add gift':'Add all '+b.ids.length)+separator+money(value)
 const choose=act(constrained?'budget':n?'review':'all',main,constrained?'tune':n?'bag':'plus','primary')
 const heart=act('save','','heart','circle '+(savedHere?'liked':''),'aria-label="'+(savedHere?'Unsave this board':'Save this board')+'" aria-pressed="'+savedHere+'"')
 const shareBtn=act('share','','share','circle','aria-label="Share this board"')
 const picks=n?act('all',all?'Clear':'Add all',all?'cross':'plus','',all?'aria-label="Clear picks"':'aria-label="Add all"'):act('review','View items','info','')
 const limit=act('budget',budget?(over?'Over ':'')+money(budget):'Budget','tune',over?'over':'','aria-label="'+(budget?'Budget '+money(budget):'Set budget')+'"')
 const swap=act('swap-mode',swapMode?'Done':'Swap','swap','','aria-pressed="'+swapMode+'"')
 const more=act('edit','Edit','edit','')
 return '<div class="controls"><div class="actions">'+choose+heart+shareBtn+'</div><div class="meta">'+picks+limit+swap+more+'</div>'+mixBoardLink()+'</div>'
}
function addOrInspect(i){
 if(b.on[i])return openPane('item',{id:b.ids[i]})
 toggle(i)
}
function afterPick(i,removed){
 const p=byId(b.ids[i]),price=money(cents(p.id))
 const budget=b.cap&&total(b)>b.cap?' · '+money(total(b)-b.cap)+' over':''
 const note=removed?'Removed · '+price:'Added · '+price
 showNote(note+budget,undo)
 const toast=$('#toast')
 if(!removed)toast.querySelector('button')?.insertAdjacentHTML('beforebegin',act('item',REFERENCES[p.id]?'Why this?':'Details','','','data-i="'+i+'"'))
 live((removed?'Removed ':'Added ')+label(p)+'. '+quantity(b)+' selected, '+money(total(b))+budget)
}
function setAll(){
 const include=quantity(b)<b.ids.length,reviewing=sheet.open
 commit(x=>pickAll(x,include))
 const over=b.cap&&total(b)>b.cap?' · '+money(total(b)-b.cap)+' over':''
 const msg=include?(b.ids.length===1?'Gift added':'Added all '+b.ids.length)+' · '+money(total(b))+over:'Picks cleared'
 live(msg)
 if(reviewing)reDraw()
 else showNote(msg,undo)
}
function focusAfterChange(t){
 if(t.isConnected||sheet.open)return
 const el=$$('button[data-act]').find(e=>e.dataset.act===t.dataset.act&&e.dataset.i===t.dataset.i&&e.dataset.id===t.dataset.id&&e.classList.contains('cut')===t.classList.contains('cut'))
 const target=el||(t.classList.contains('cut')?$('.cut[data-i="'+t.dataset.i+'"]'):t.classList.contains('primary')?$('.actions .primary'):null)
 target?.focus({preventScroll:true})
}
