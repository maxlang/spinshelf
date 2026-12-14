// An outside source supports one product. Resale snapshots cover entire brands
// and appear separately, below the model-specific decision.
const marketSnapshots={
 'Blundstone':{n:46,median:90,date:'Dec 11, 2026',url:'https://getmustgo.com/price-check/blundstone-boots'},
 'Red Wing':{n:51,median:105,date:'Dec 11, 2026',url:'https://getmustgo.com/price-check/red-wing-boots'}
}
function resaleContext(p){
 const s=marketSnapshots[p.brand]
 if(!s||!(/boot|moc toe|retread|chelsea/i.test(p.group+' '+p.name)))return ''
 return '<aside class="market"><strong>Used '+esc(p.brand)+' boots · Brand-wide</strong><p>'+ext(s.url,'Mustgo'+ic('out'))+' reported a <b>$'+s.median+' median</b> across '+s.n+' used pairs sold on eBay in a 90-day search ending '+s.date+'. The sample mixes models, sizes and conditions. This pair’s resale value is unknown.</p></aside>'
}
const decisionLabels={award:'Award',finalist:'Finalist',guide:'Guide',review:'Review',test:'Test'}
const decisionCopy={
 r28a2be:'I’d get the stall if playing shop has already taken over the living room. If they mostly want to ring you up, start with the till and let a kitchen chair be the counter.',
 r72ae38:'I’d start here for the kid who wants to be the cashier. They can scan groceries from your own pantry and hand you a receipt. You can skip the full shop.',
 rd63c7d:'For a child who already has a pretend kitchen. Give them the scales and ask which costs more, two apples or a pumpkin. Let them invent the prices.',
 rd36fbb:'I’d start with these 25 pieces if they want to tell a story. They can already let a dragon in over the drawbridge. I’d spend more on the bigger castle for a child who keeps tearing it down to rebuild.',
 r383c93:'For a long ride to see the grandparents. The pictures disappear as they dry, so the same little book is ready for the ride home.',
 hw17:'For the person who taught you to spot birds. Hide the wren low on the tree and make finding it the start of a Christmas bird count together.',
 hw15:'I’d give it to the family birder and ask them to spot the cardinal before anyone else. They’ll have to look through the tiny binoculars to find it.',
 hw12:'For the person who reports the first cardinal of the morning. Wrap it with an invitation to sit by the window together over coffee.',
 rc76b68:'I’d give this to the kid who can spend an hour watching one ant. Set up a base beside a log and let them run the expedition. For a child who just wants a closer look, I’d start with the leaf magnifier alone.',
 rd1fef9:'For the one who keeps bringing you leaves. I’d start with this before buying a whole explorer kit and ask them to show you the tiniest thing they can find.',
 r6dc690:'I’d get this if they already have track and keep pushing the train by hand. Go slowly and you can watch the pistons move with the wheels. For their first railway, choose a set with track.',
 hcg27:'The best part of opening the box is guessing what’s inside each truffle. I’d pick this for two people with different favorites. There are six recipes, from cappuccino to crispy hazelnut.',
 g003:'For the early start when all the cafés are closed. I’d take this on a walk where you stop to pour a cup. For drinking on the move, a travel mug is easier.',
 g352:'For someone who writes by hand every day and likes a little weight near the page. The brass tip shifts the balance forward while the aluminum barrel keeps the pen light.',
 hw10:'Give it to the teacher with a note from the student tucked inside. I’d ask the child to write down one thing they can do now that they couldn’t do in September.',
 hw05:'For someone you miss. I’d send it with the first letter already written and a stamped envelope addressed back to you.',
 g354:'I’d choose this for a sketchbook you’ll share. Open it flat and you can each draw on a facing page without holding the book open.',
 htw75:'I’d get the jars for someone who already has a favorite yogurt. Fill a week’s worth of breakfasts together and let everyone choose their own toppings.',
 htw76:'I’d choose this over a single big container if two people always disagree about flavors. Four individual jars make room for separate batches.'
}
function extraReading(ref){
 const item=ref?.also
 return item?'<p class="sources also">'+ext(item.url,esc(item.publisher)+ic('out'))+' '+esc(item.note)+'</p>':''
}
function whyThis(p,{showMarket=true}={}){
 const market=showMarket?resaleContext(p):''
 const ref=REFERENCES[p.id]
 if(ref){
  const category=decisionLabels[ref.kind]
  const label=ref.publisher+' · '+category+(ref.year?' · '+ref.year:'')
  const mark=ref.kind==='award'?'medal':ref.kind==='finalist'?'shine':''
  const old=p.source&&p.source!==ref.url&&p.source!==p.url&&p.source.includes('support.blundstone.com')?ext(p.source,'Manufacturer’s tread guide'+ic('out')):''
  return '<section class="story cited"><div class="attribution">'+(mark?ic(mark):'')+ext(ref.url,esc(label)+ic('out'))+'</div><p class="tell">'+esc(ref.reason)+'</p>'+extraReading(ref)+(old?'<p class="sources">'+old+'</p>':'')+'</section>'+market
 }
 const why=decisionCopy[p.id]||p.why
 const source=p.source&&p.source!==p.url?ext(p.source,esc(p.sourceLabel||p.credit||siteName(p.source))+ic('out')):''
 return (why?'<section class="story"><div class="reason">Why I’d give it</div><p class="tell">'+esc(why)+'</p>'+(source?'<p class="sources">'+source+'</p>':'')+'</section>':'')+market
}
function searchCaption(p){
 const facts=[p.pieces?p.pieces+' pcs':'',p.age?(p.age<2?Math.round(12*p.age)+' mo+':p.age+'+'):'',p.availability?'Backorder':''].filter(Boolean)
 const e=REFERENCES[p.id]
 if(!e)return '<small>'+esc(facts.join(' · ')||p.group)+'</small>'
 return (facts.length?'<small>'+esc(facts.join(' · '))+'</small>':'')+'<small class="result-source">'+esc(e.short)+'</small>'
}
