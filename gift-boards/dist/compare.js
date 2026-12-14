// Handpicked tradeoffs. A recommendation belongs to a pair of exact IDs.
// Sources follow the actual item, never the board position or a brand.
const tradeoffs=[
 [['r72ae38','Market Till','For the cashier. A kitchen chair can be the counter and groceries from the pantry can fill the shop.'],
  ['r28a2be','Market Stall','For the child who spends all morning setting up the store. Give them space to arrange the produce and write the prices.']],
 [['hw17','Wren Ornament','For the grandparent who taught them to spot birds. Hide it in the tree and start a Christmas bird count.'],
  ['hw15','Bird Binoculars','For the family birder who loves a puzzle. See how long it takes to spot the cardinal hidden in one lens.']],
 [['on0','Retread #2647','For the person who wears the tread out first. A cobbler can replace the worn sections and keep that broken-in fit.'],
  ['zboots','Classic 550','For everyday winter wear. After seven years in her 550s, a Strategist editor still reached for them first.']],
 [['g001','Rover Pack Classic','For a day out. Pack Hacker found a half-full load stayed snug, even after you take out a layer.'],
  ['zpack','Kånken','For quick stops around town. GearLab liked the easy access. Keep the load light on the unpadded straps.']],
 [['g002','Standard 8×25','For watching birds across the pond. Just 11.9 oz, but Cornell couldn’t focus closer than about 23 feet.'],
  ['g150','Pro 8×42','For the feeder ten feet from the window. Cornell lists a close focus of 6.6 feet. At 25 oz, it’s heavier to carry.']],
 [['g006','Camp Snap 2','For a kid who takes a hundred photos on a walk. No film to buy. See what caught their eye together at home.'],
  ['zcamera','Instax Mini 12','For a kid who wants to hand a friend a print on the spot. Budget for film with every pack of pictures.']],
 [['r66b435','Pull Back Train Set','For the child who wants to send the train off alone. Pull it back, let go and race it around the track.'],
  ['r48836f','Classic Figure 8','For a first wooden railway at age two. They push the engine over the bridge and back underneath.']],
 [['rda6792','Metro Railway','For the kid who watches the subway doors. Let them board passengers and make the train louder as it speeds up.'],
  ['r66b435','Pull Back Train Set','For the kid more interested in how fast it goes. A pull at the station sends this train off by itself.']],
 [['r66b435','Pull Back Train Set','For a child who loves the thrill of the launch. One pull sends the train racing down the track.'],
  ['r589514','Bluey Train Set','For siblings who both want to drive. Bluey and Bingo can take the car and the train on separate trips.']],
 [['r6dc690','Old Steam Engine','For the child who studies how things move. Push slowly to see the pistons working by the wheels.'],
  ['rd203a2','Pull Back Train','For the child who wants to let go and watch it run. I’d choose this if they already have track.']],
 [['rde20da','Construction Crane','For a railway that already has freight cars. Give the crane operator a tower tall enough to reach over the tracks.'],
  ['r1ab167','Freight Station','For someone just starting out. The truck, freight wagon and cargo come with the crane.']],
 [['rc97315','Light Up Signal','For the stationmaster. Press once and call out when the lights change so the driver can go.'],
  ['ra4bea3','Magnetic Bell','For someone who wants a surprise on every loop. A passing train rings the bell by itself.']],
 [['ob136','Bowery Flannel','For a dad who lives in a red plaid shirt. Rolling Stone put this one in its Father’s Day guide.'],
  ['zshirt','Classic Flannel','For the one who cares how it feels. GearJunkie liked the soft fabric and the room at the cuffs.']],
 [['bi51','Limitless Lash','For length and separation. The two-sided wand won over Allure readers five times.'],
  ['bw60','MakeWaves','For straight lashes that lose their curl. Allure’s tester got lasting lift with a subtle finish.']],
 [['br132','Soft Pinch · Hope','For someone who wears powder. One dot over it gives a strong flush of color.'],
  ['bm49','Jelly Tint · Spritz','For a buildable stain. The tester used a damp sponge to blend before the tint set.']],
 [['bg103','The Beauty Bag','For someone who tips everything out to find one lipstick. Glamour liked how the dividers keep a full routine organized.'],
  ['bg93','Mini Beauty Bag','For a handbag and a handful of touch-ups. I’d tuck a favorite lip color inside before wrapping it.']],
 [['hcg27','Signature Truffles','For the adventurous one. There are six recipes to guess and fifteen truffles to go around.'],
  ['hcr0','Holiday Truffle Box','For three people sharing dessert. There’s one of every flavor for each of them.']],
 [['hcd48','Single-Origin Caramels','For the person who likes to taste slowly. Five sugars give the soft caramels different flavors.'],
  ['hcd225','Black Sesame Toffee','For someone who loves a good crunch. Black and white sesame seeds give this award-winning brittle its nutty bite.']],
 [['htx26','Vanilla Shortbread','For the whole table. The reviewer picked the buttery vanilla crumble for a crowd.'],
  ['htz31','Ginger Biscuits','For someone who likes a little bite with their tea. Ginger cuts through the butter.']],
 [['htr29','Pumpkin Cinnamon','For a fall breakfast. The taster could still pick out the pumpkin underneath the spice.'],
  ['hte8','Farmhand’s Choice','For yogurt and fresh fruit. Testers liked the toasted pecans, though some found the oats salty alone.']],
 [['g212','Ti-Double 450','For a trail pack. I’d take titanium when every ounce counts. This listing includes the lid.'],
  ['zmug','Rambler 14 oz','For slow mornings in camp. The steel Rambler lost the least heat in an eight-mug test. The lid was hard to pry off.']],
 [['g271','12 oz Camp Mug','For an AeroPress Go owner. The reviewer found the brewer fit this rim without slipping inside.'],
  ['zmug','Rambler 14 oz','For someone who forgets their coffee by the fire. The 14 oz mug lost just 5.7°F in a half-hour test.']],
 [['g005','Field Journal','For a keeper of records. Carry sketches and field notes in separate notebooks inside one sturdy cover.'],
  ['znotebook','Original Kraft 3-Pack','For someone who leaves a notebook in every coat. A daily user found even pencil marks resisted smudges.']],
 [['g354','Layflat Notebook','For drawing together at the park. You can each take a facing page and let go of the spine.'],
  ['zparks','National Parks','For notes on the trail. Pick a cover that reminds them of a trip you took together.']],
 [['zmlc','Mini MLC','For quick transfers. Slide it over a suitcase handle between flights. GearJunkie’s test bag also shrugged off rain.'],
  ['zallpa','Allpa 35L','For replacing the suitcase entirely. Mesh compartments let them leave the packing cubes at home.']],
 [['zclip','Clip 5','For a backpack strap. They can play music outside without taking up space inside the bag.'],
  ['zaudio','Flip 7','For a serious listener who moves between rooms. WIRED liked the sound for its size and the USB-C audio.']],
 [['zear','Quiet 2','For side sleepers. The low profile keeps the earplug from pressing against the pillow.'],
  ['g115','Travel Earplugs','For the plane. The keychain case is easy to find when the cabin lights go out.']],
 [['zpen','Bullet Space Pen','For a pen that lives in a pocket. The reviewer kept his for over a decade.'],
  ['zfountain','Metropolitan','For a first fountain pen. Smooth ink flow makes a handwritten letter feel special.']],
 [['g218','Switch & Server','For a first setup. They get a matching server and can brew a rich cup without the grit.'],
  ['zswitch','Switch Dripper','For someone who already owns a server. They can try steeping and pour-over with the same dripper.']],
 [['zcoffee','AeroPress Original','For a morning in camp. The testers got an impressive cup without much fuss.'],
  ['zdripper','V60 Dripper','For someone who likes a ritual. They get to fine-tune the flow of every pour.']],
 [['g239','Ode Gen 2','For the first one up. Of the grinders Serious Eats tested, this was the quietest.'],
  ['g235','Outdoor V60 Mill','For a weekend away. A hand grinder lets them bring whole beans without finding an outlet.']],
 [['g211','Field Barista','For packing a small kitchen. Take the handle off and fit the kettle into a tight space.'],
  ['g257','Glacier 1 qt','For a quick cup outside. It boiled water fastest among the steel kettles in Outdoor Life’s test.']],
 [['rd36fbb','Castle · 25 pieces','For a first castle. They can already tell the whole story with the working drawbridge and dragon.'],
  ['r5b76ac','Deluxe · 48 pieces','For the child who keeps rebuilding. Kids in Good Housekeeping’s test returned to invent new castle designs.']],
 [['l10450','Hopsy’s Castle Game','For a first family game. If taking turns loses its appeal, put the spinner away and keep building.'],
  ['l10913','Brick Box','For making it up as they go. Mumsnet put this open-ended set first on its list for two-year-olds.']],
 [['l10462','Frozen Creative Box','For an Elsa fan. They can start a tea party with Olaf before the first wall goes up.'],
  ['l10479','Colorful Creative Box','For building by imagination. Eighty loose pieces can become a pet one day and a car the next.']],
 [['l43291','Belle & Tiana','For a collector. Six spaces on the stand, two princesses included. The rest come in other sets.'],
  ['l43282','Village House & Boat','For a pair of siblings. Each can take one of the sisters and decide where the boat goes next.']],
 [['r94f1ae','Dynamic Pixel Piano','For a child who loves copying a tune. The keys light up in matching colors as they play.'],
  ['r8c4735','Pixel Boombox','For a singer. Pick a backing track or switch to a cappella so their own voice takes the lead.']],
 [['r66be55','Space · 32 pieces','For an inventor. One child in testing loved building a brand-new station for the astronaut.'],
  ['r6e7f41','Space Station','For a storyteller who wants to run mission control. Turn the wheel to change the view out of the window.']],
 [['rg12','Benary’s Giant Mix','For a steady supply of bouquets. This variety produced the most stems in a Minnesota cut-flower study.'],
  ['rg13','Benary’s Giant Wine','For someone with a color scheme in mind. Every bloom brings the same deep red to the vase.']],
 [['zcodes','Codenames','For a group that likes arguing over clues. One word has to get the whole team thinking alike.'],
  ['zspot','Spot It! Classic','For younger players at the table. A sharp eye can beat the grown-ups without having to read.']],
 [['r3ca409','Downhill Duo','For racing a sibling. Build two slopes side by side and see who reaches the bottom first.'],
  ['re94229','Rail Racers Max','For an older builder. Turn a ball around a bend and figure out where the trapdoor should go.']]
]

const pairsByItem=new Map()
for(const pair of tradeoffs)for(const [id] of pair){
 if(!pairsByItem.has(id))pairsByItem.set(id,[])
 pairsByItem.get(id).push(pair)
}
const pairsFor=id=>pairsByItem.get(id)||[]
const pairFor=(a,z)=>pairsFor(a).find(pair=>pair.some(item=>item[0]===z))
const optionFor=(pair,id)=>pair?.find(item=>item[0]===id)
function deltaText(left,right){
 const difference=cents(right)-cents(left)
 return difference===0?'Same price':money(Math.abs(difference))+(difference>0?' more':' less')
}
function slotFits(x,i,k){
 if(!x.cap)return true
 const rest=total(x)-(x.on[i]?cents(x.ids[i]):0)
 return rest+cents(k)<=x.cap
}
// Never reorder explicit price sorting or offer an item excluded by a filter.
// Keep the closest match visible beside the editorial alternative.
function orderSwaps(items,x,i){
 const key=x.ids[i]
 const chosen=items.find(p=>pairFor(key,p.id)&&!p.availability&&slotFits(x,i,p.id))
 if(!chosen||items[0]===chosen)return items
 return [items[0],chosen,...items.slice(1).filter(p=>p!==chosen)]
}
function counterpart(id,x){
 const options=pairsFor(id).map(pair=>pair.find(item=>item[0]!==id)).filter(([k])=>
  !byId(k).availability&&(!x||x.ids.includes(k)||mayFit(byId(k),x)))
 return x?options.find(([k])=>x.ids.includes(k))||options.find(([k])=>slotFits(x,x.ids.indexOf(id),k))||options[0]:options[0]
}
function compareOffer(p,active){
 const other=counterpart(p.id,active)
 if(!other)return ''
 const [k,name]=other
 return '<button class="compare-offer" data-act="compare" data-id="'+k+'"><span class="pic-box">'+img(byId(k))+'</span><span>Compare with '+esc(name)+'<small>'+esc(byId(k).brand)+' · '+deltaText(p.id,k)+'</small></span>'+ic('right')+'</button>'
}
function swapEffect(x,i,id){
 const saving=cents(x.ids[i])-cents(id)
 const after=total(x)-saving
 const difference=after-x.cap
 const note=!x.on[i]?'Only the idea changes. No gift added.':
  'New total '+money(after)+(x.cap?(difference===0?' · Right on budget':' · '+money(Math.abs(difference))+(difference>0?' over budget':' under budget')):'')+
  (x.lock[i]?' · Removes pin':'')
 return {note,over:!!(x.on[i]&&x.cap&&difference>0)}
}
function comparisonItem(k,pair,where){
 const item=byId(k),ref=REFERENCES[k],curated=optionFor(pair,k)
 const name=curated?.[1]||item.name
 const reason=curated?.[2]||ref?.reason||decisionCopy[k]||item.why
 const specs=[item.age?(item.age<2?Math.round(item.age*12)+' months+':'Ages '+item.age+'+'):'',item.pieces?item.pieces.toLocaleString('en-US')+' pieces':''].filter(Boolean)
 const publisher=ref?.publisher==='Cornell Lab of Ornithology'?'Cornell Lab':ref?.publisher
 const source=ref?ext(ref.url,esc(publisher)+' · <span>'+decisionLabels[ref.kind]+(ref.year?' '+ref.year:'')+ic('out')+'</span>','compare-cite'):''
 return '<section class="choice">'+(where?'<span class="which">'+where+'</span>':'')+
  '<button data-act="compare-details" data-id="'+k+'" class="compare-art" aria-label="Details for '+esc(label(item))+'"><span class="thumb">'+img(item)+'</span><small>'+esc(item.brand)+'</small><strong>'+esc(name)+'</strong></button>'+
  '<div><div class="compare-price">'+money(cents(k))+'</div>'+
  (specs.length?'<small>'+specs.join(' · ')+'</small>':'')+
  (item.availability?'<small class="over">Check backorder</small>':'')+'</div>'+
  (reason?'<p>'+esc(reason)+'</p>':'<p class="sub">'+esc([item.group,item.variant].filter(Boolean).join(' · '))+'</p>')+source+
  act('compare-details','Details','info','link read-choice','data-id="'+k+'" aria-label="Read about '+esc(label(item))+'"')+'</section>'
}
function compareChoices(){
 const {left,id,swap,side}=route,changing=swap!=null,ids=[left,id],pair=pairFor(left,id)
 const p=byId(left),q=byId(id)
 const heading=changing?'Compare a swap':'Compare gifts'
 const footer=[],labels=changing?['On your board','Alternative']:['','']
 let message='',warning=false
 if(changing){
  const effect=swapEffect(b,swap,id)
  message=effect.note;warning=effect.over
  if(!mayFit(q,b)){message='Outside the suggested age or age unknown. '+message;warning=true}
  footer.push(act('close','Keep original','','secondary'),act('replace','Swap in','swap','primary'))
 }else if(side==='board'){
  message=quantity(b)?boardSummary(b):'Pick either gift, or add both.'
  if(b.cap&&total(b)>b.cap){message+=' · '+money(total(b)-b.cap)+' over budget';warning=true}
  for(const k of ids){
   const i=b.ids.indexOf(k),on=b.on[i]
   footer.push(act('compare-pick',on?'Remove':'Add gift',on?'check':'plus',on?'secondary':'primary','data-i="'+i+'" aria-label="'+(on?'Remove ':'Add ')+esc(label(byId(k)))+'" aria-pressed="'+on+'"'))
  }
 }else{
  for(const k of ids)footer.push(ext(byId(k).url,'Shop · '+money(cents(k))+ic('out'),'btn primary'))
 }
 labels[1]=deltaText(left,id)
 if(!changing)labels[0]=side==='board'?'On your board':'First option'
 const market=resaleContext(p)+(p.brand!==q.brand?resaleContext(q):'')
 const actions=(message?'<p class="compare-effect'+(warning?' over':'')+'" role="status">'+esc(message)+'</p>':'')+'<div class="compare-actions">'+footer.join('')+'</div>'
 modal(heading,'<div class="compared">'+ids.map((k,i)=>comparisonItem(k,pair,labels[i])).join('')+'</div>'+market,actions,'comparison')
}
function chooseInComparison(i){
 const previous=$('.body').scrollTop,was=b.on[i]
 toggle(i,false)
 compareChoices()
 $('.body').scrollTop=previous
 $('.compare-actions [data-i="'+i+'"]')?.focus({preventScroll:true})
 live((was?'Removed ':'Added ')+label(byId(b.ids[i]))+'. '+boardSummary(b))
}
// Only curated pairs can be opened as links. No draft, recipient or selection travels with one.
function comparisonFromHash(hash){
 const parts=/^#compare=([a-z0-9]+),([a-z0-9]+)$/.exec(hash)
 if(!parts||parts[1]===parts[2]||!pairFor(parts[1],parts[2]))return null
 return {left:parts[1],id:parts[2],side:'shop'}
}
function openComparisonLink(){
 const pair=comparisonFromHash(location.hash)
 if(!pair)return
 if(location.protocol!=='file:')try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 openPane('comparison',pair)
}
function beginComparison(id){
 const left=route.id,i=b.ids.indexOf(left)
 const side=route.mixing||landing||i<0?'shop':b.ids.includes(id)?'board':'swap'
 openPane('comparison',{left,id,side,swap:side==='swap'?i:undefined},true)
}

