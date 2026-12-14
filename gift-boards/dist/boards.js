// The order is editorial. Each board can substitute the first item without losing the rest.
const BOARDS=[]
const swatches=['#e2e8d8','#f6e2cd','#e2e6f1','#f4dce2','#f2eac9','#d9e8e5','#f1dfd1','#e2deed']
function board(id,title,tag,age,text,items,extra={}){
 const ids=items.split(' '),n=BOARDS.length
 const icon=({'Outdoors':'outdoors','Trains':'rail','Style':'look','Beauty':'shine','LEGO':'build','Coffee':'coffee','Science':'leaf','Travel':'outdoors','Nature':'leaf','Princesses':'shine','Building':'build'})[tag]||'gift'
 BOARDS.push({id,title,tag,text,icon,age,ids,notes:[],tint:swatches[n%swatches.length],...extra})
}
const birdLayout=[[27,35,43,62,-8,84,75],[56,31,17,53,10,91,79],[82,42,26,42,7,91,81],[71,78,29,40,10,89,80],[38,83,39,29,-11,89,69]]
const clothes=[[29,43,53,61,-8,86,69],[70,43,30,74,8,95,66],[83,82,32,28,5,85,88],[25,82,27,26,-11,92,77],[49,78,19,34,14,98,80]]
const longTrain=[[39,47,72,54,-7],[81,32,30,36,8],[78,76,30,33,6],[23,81,35,32,-6],[51,78,24,32,9]]
const treats=[[28,38,48,54,-6],[75,32,37,40,7],[74,77,39,36,-5],[30,82,42,31,5]]
const gloss=[[27,44,49,64,-8],[82,39,21,51,13],[63,39,17,52,8],[45,80,19,34,-52],[77,81,21,49,72]]
board('bird','The early|birder','Outdoors',0,'For the friend who stops mid-sentence to point out a bird you’d never have spotted.','g001 g003 g004 g005 g002',{
 anchor:4,weights:[7,5,1,3,10],layout:birdLayout,sub:{g001:['g008','g016'],g005:['g354','g355']},tags:'birding hiking nature camping backpacks binoculars'})
board('train','The bedtime|express','Trains',3,'Lay a line from the bed to the bookshelf. Give a favorite stuffed animal the very last train home.','r66b435 r5350ae rc97315 rcbe417 r6dc690',{layout:longTrain,tags:'brio trains steam wooden builders',sub:{r5350ae:['r1196bd']}})
board('cabin','Cabin|weekend','Style',0,'A soft red flannel for the drive up, boots for the woodpile and thick socks for the rest of the weekend.','ob136 ox119 on0 ot96 od385',{layout:clothes,weights:[10,7,6,5,3],sub:{ob136:['zplaid','zglacier'],ot96:['ob89','zbeanie'],on0:['ol55']},tags:'flannel winter menswear men boots outfit'})
board('rose','A hint of|rose','Beauty',0,'Two shades called Hope, one for lips and one for cheeks. A wash of lilac on the eyes ties it all together.','bg103 br132 br120 bg107 bi51',{anchor:1,layout:gloss,tags:'makeup blush pink rare glossier'})
board('market','Market|morning','Pretend play',3,'Put prices on the vegetables, hand over a shopping basket and see how much a three-year-old charges for a carrot.','r28a2be r72ae38 rd63c7d r132006 rc4eb97',{tags:'grocery store fruit vegetables food math counting'})
board('cars','The Sunday|grid','LEGO',9,'Choose a favorite car each. Build side by side, then give the coffee table a starting line.','l77261 l77263 l77262 l77257 l77256',{tags:'racing cars speed champions motorsports',sub:{l77261:['l77255']}})
board('coffee','Coffee at|sunrise','Coffee',0,'A metal pour-over setup for the friend who insists the best café in town is a picnic table.','g211 g212 g235 g216 g246',{anchor:3,tags:'camping outdoors travel camp kitchen hiking'})
board('nature','Backyard|field club','Science',3,'Turn a walk around the block into a field trip. Look under a leaf, find a tiny tenant and press a flower for later.','rc76b68 r957c32 rf8d74b r3e6a28 rd1fef9',{tags:'STEM science nature outdoors biology bug explorer'})
board('castle','The castle|keys','Princesses',3,'Build a castle, open each little latch and invent a new princess to live behind every door.','rd36fbb ref76b4 red5735 r383c93',{tags:'fairy princess dress up castle disney building'})
board('pink','Peach|jelly','Beauty',0,'A peach palette and a wobbly coral tint, packed in a butter-yellow case with a little shimmer.','bc212 bm49 bk10 bk22 bw33',{tags:'makeup lipstick colors summer'})
board('film','The long|way home','Travel',0,'Make a mixtape, pack some instant film and let the passenger pick every stop on the way home.','g175 g010 g168 g338 g355',{tags:'music tape road trip vintage analog film cameras photography'})
board('scoop','One more|scoop','Pretend play',3,'A living-room ice cream shop with a real payday. Two of the tokens are good for actual scoops at Van Leeuwen.','rfa91c5 rd982e8 r72ae38 rfdab9a',{tags:'ice cream store restaurant food treats play kitchen'})
board('flowers','Flowers|forever','LEGO',18,'Build the bouquet together. See who spots the tiny brown frogs hiding in the magnolia branches first.','l11510 l11502 l11514 l40460',{tags:'lego botanicals flowers nature home flowers adult building'})
board('night','After|midnight','Beauty',0,'A smoky eye, a flash of plum gloss and a little champagne on the cheekbones.','bh128 bf75 bw60 ba58 br109',{tags:'makeup eyes evening party palette',layout:gloss})
board('gig','The living|room tour','Music',3,'One sibling on drums, the other on vocals. Save the tambourine for whoever gets asked to join the encore.','r8c4735 r94f1ae rf53234 ra90b92 r04dcac',{tags:'karaoke music sing concert band sound guitar'})
board('map','Off the|map','Style',0,'A jacket that fits a map across the back and jeans with San Francisco printed inside a pocket. Let’s get lost.','of147 ot80 oh227 ob89 od232',{layout:clothes,tags:'flannel winter men outfit explorer boots wool'})
board('city','Main Street|after dark','LEGO',5,'Give the hot rod and electric car a street of their own. The fries truck stays open until the last car goes home.','l60488 l60304 l60485 l60486 l42644',{tags:'cars city roads food truck building'})
board('picnic','A table for|two','Outdoors',0,'Lunch in a tin, coffee for two and an entire national park to sit on. Just add a good loaf of bread.','g204 g207 g003 g293 g307',{tags:'nature coffee picnic blanket outside camping weekend'})
board('rail','Last stop,|London','Trains',3,'Build a little Underground. Ring the bell as the train pulls in and turn down the lights for the last ride.','rda6792 r9ad59e ra4bea3 rcbe417 rc97315',{layout:longTrain,tags:'train metro brio subway city wooden'})
board('royal','A pocket|kingdom','Princesses',5,'Rapunzel’s tower has a real key. Hide the figures inside before setting sail to visit Belle and Tiana.','l43294 l43291 l43282',{tags:'lego disney princess boats castles'})
board('craft','Rocket|factory','Science',3,'Launch from the playroom rug. Pick a crew, send them up to the station and build them a way home.','r66be55 r775108 rfe5417 r579fb3',{tags:'STEM science astronaut outer space moon planet wooden'})
board('coffeehome','The slow|pour','Coffee',0,'For someone who already weighs their beans. Give them a Sunday to dial in the grind and a second cup to share.','g239 g250 g218 g241 g248',{tags:'kitchen home espresso pour over kettle',sub:{g239:['g235','g238']}})
board('closer','A closer|look','Outdoors',0,'Spot a tree at 8× and a single fleck of bark at 32×. A daypack and a notebook make a field lab of the whole trail.','g020 g163 g164 g354 g275',{anchor:1,tags:'hiking bag microscope science nature unique'})
board('concert','Front|row','Beauty',0,'A tiny constellation of stars, color-shifting shadow and a metallic pink bag for the encore.','bg6 bm20 ba30 bk27 bk25',{tags:'makeup concert festival'})
board('games','One more|round','Games',10,'Start with a race to make words and finish with a cross-country train ride. Give them first pick of the teams.','zcodes zride zbanana zparty',{tags:'family game night board game friends'})
board('duplo','Little|architects','LEGO',3,'Build a castle for Hopsy and a wintry hideout for Elsa. The loose bricks are for a secret passage between them.','l10450 l10462 l10913 l10479',{tags:'lego duplo princess frozen preschool castle building'})
board('build','The junior|lab','Science',4,'Clear a corner of the table for building and testing. Start with an experiment and let the next question pick the next project.','rf7557d r3ca409 rd1fef9 r957c32',{tags:'magnatiles stem magnets science activities weather'})
board('color','Lipstick|wardrobe','Beauty',0,'Sheer, satin or deep. A small collection for the friend who always wants to borrow your lip color.','bs26 bt90 bk49 bk50 bw61',{anchor:1,tags:'makeup lipstick shades lip'})
board('animals','Birds of a|feather','LEGO',8,'A hummingbird, a toucan and a flamingo. Take them apart tomorrow and see which other animals are hiding in the bricks.','l31384 l31173 l31170',{tags:'animals birds nature building 3 in 1'})
board('pocket','Out the|door','Everyday carry',0,'Keys that lie flat, a place for loose thoughts and a bag just big enough to leave the backpack behind.','g341 g345 g355 g352 g338',{tags:'EDC daily carry keys pens minimalist stationery'})
board('kitchen','A little|zest','Kitchen',0,'Give them the makings of a very good chocolate pot. Bring an orange for the zest and a spoon for yourself.','zpot zchocolate zzest zsalt',{tags:'dessert sweets cooking chocolate food baking'})
board('space','Mission|control','LEGO',18,'Turn the crank to launch Artemis, then take a look inside the Hubble telescope. An evening for two space obsessives.','l42221 l11382',{tags:'space science engineering stem NASA rocket'})
board('overnight','One night|away','Travel',0,'Give the overnight bag a little upgrade. The soap can dry in its pouch and the earplugs clip onto a keyring.','g086 g103 g115 g355',{tags:'toiletries packing vacation gifts under 100'})
board('ski','Last|lift','Style',0,'A fleece to pull on after the last run, with matching flashes of orange at both ends.','oa15 ot19 oa0 of188 od84',{layout:clothes,tags:'boots limited edition winter fleece ski menswear'})
board('mug','The six a.m.|club','Coffee',0,'For the trailhead regular. A kettle, a brewer that folds flat, a mug and somewhere to jot down the best campsites.','g257 g223 g271 g355',{anchor:1,tags:'outdoors cheap under 100 coffee hiking'})
board('leather','Dark|roast','Style',0,'Layer walnut plaid under waxed canvas. The story to tell is in the leather on those boots.','ov22 of336 of123 og64 ot80 od191',{tags:'leather flannel winter boots luxury menswear'})
board('cargo','The freight|yard','Trains',3,'A truck brings the load, a crane swings it into place and a train takes it all the way around the living room.','r48836f rde20da r422494 r1ab167 r2fa466',{tags:'BRIO wooden construction trains vehicles crane'})
board('tea','Castle|teatime','Princesses',3,'Lower the drawbridge and count out enough macarons for the royal family. The dragon gets the last slice of cake.','r5b76ac rdcb75c r9aa8ce rfdab9a r4d444f',{tags:'princess fairy tale tea party food cake castle'})
board('reef','The coral|coast','Building',5,'Raise a lighthouse above the water and hide a trapdoor down on the reef. Send the dolphins out to meet the divers.','r1ed1f7 r2b5964 r12e270 rc88d5e rb94732',{tags:'magna tiles animals ocean nature magnetic tiles'})
board('arcade','Saturday|arcade','Games',3,'Change the pegs and rubber bands to build a new pinball table. Give everyone a turn at beating its designer.','r129752 r2c6780 r63bdc2 r7c63a0',{tags:'wooden play arcade pinball family games'})
board('tools','Little|engineers','Science',4,'A bench to build at and a box of experiments. Turn one gear and see which one goes backward.','rb842a0 rf667c9 rf7557d ree9ce6',{tags:'stem building engineering tools construction'})
board('garden','A pocket|garden','Science',3,'Give them a small patch of earth to call their own. Keep the leaves from the first season in a flower press.','r9daba1 re6f08b rd1fef9 rf8d74b r3e6a28',{tags:'STEM nature garden woods flowers outdoors'})
board('races','Gravity|grand prix','Building',5,'Build a city with two ways down. Race cars on the ramps and send a ball through the trapdoor above the streets.','re94229 r3ca409 rbf4669 r333617 rb43fad',{tags:'race tracks magnetic tiles cars speed raceways magnets stem'})
board('trail','Pack|lighter','Outdoors',0,'For the hiker who weighs every ounce but still brings a chair and real coffee.','g044 g307 g271 g223 zlamp',{tags:'hike camping backpacking nature coffee'})
const byKey=k=>BOARDS.find(t=>t.id===k)
byKey('closer').layout=[[24,41,40,57,-6,74,74],[73,31,41,41,6],[83,76,24,39,7],[52,75,30,41,-6],[19,81,27,30,6]]
byKey('cars').layout=[[24,39,44,55,-7],[73,30,43,44,8],[82,67,31,38,-11],[51,76,29,42,-6],[18,78,32,32,5]]
byKey('cabin').layout=[[25,36,46,62,-8,86,70],[71,36,29,65,7,94,56],[82,76,30,27,5,84,82],[20,80,24,25,-11,91,77],[47,76,18,31,14,94,80]]
byKey('leather').layout=[[24,42,37,54,-5],[55,32,28,40,6],[85,32,25,42,7],[80,76,35,40,-6],[45,75,30,39,5],[15,82,25,28,-9]]

// Shared outings are gifts for the adult. Small pieces for a child are optional.
board('photowalk','Through|her eyes','Photography',0,'Dad brings the camera. She picks the route. They trade every ten steps and see the photos together back home.','g006 g003 g354 rd1fef9',{
 layout:[[29,35,53,55,-8,86,72],[80,36,28,66,8,94,64],[59,79,29,37,-8],[24,79,31,35,9]],tags:'girl dad daughter family weekend travel photo walk camera adventure nature',sub:{g354:['g355']}})
board('birdclub','The two of|us','Outdoors',0,'He looks up for hawks. She looks down for beetles. They meet at the same bench to draw everything they found.','g001 g004 g002 g355 rd1fef9',{
 layout:[[22,36,40,62,-8],[57,27,23,43,5],[79,62,41,38,7],[43,76,30,40,-6],[15,80,22,30,8]],anchor:2,tags:'girl dad daughter birds bugs outdoor adventure hiking nature science binoculars'})
board('sundae','Sundae|Sunday','Family',0,'Let her open an ice cream shop for Dad. The last customer gets a surprise date for two at a Van Leeuwen scoop shop.','rfa91c5 r72ae38 g006 g355',{tags:'girl dad daughter ice cream pretend play camera café date'})
board('keepsake','A spring|keepsake','Nature',0,'Go back to the same patch of garden each Sunday. Press a flower, write down what she called it and save the page for next year.','r3e6a28 g354 rd1fef9 g352',{layout:[[28,39,48,54,-6],[75,33,37,42,7],[73,76,40,37,-5],[32,80,40,31,59,78,91]],tags:'girl dad daughter flowers crafts science garden journal story outdoors'})
board('starlight','Cocoa under|the stars','Outdoors',0,'Pick a cloudless evening. Pack a flask of cocoa, break the chocolate in two and give the first star a name.','g204 g003 zchocolate g293 g004',{layout:birdLayout,tags:'girl dad family stars picnic outdoor blanket camping dessert'})
// Each pair refers to actual products. Coordinates are resolved from the images at render time.
// Small gifts, shared traditions and a few winter mornings.
board('truffles','A chocolate|tasting','Holiday',0,'Cut each truffle in half. Take turns guessing the filling, and save the one you both love for last.','hcg27 hcr0 hct10 hcd48',{layout:treats,tags:'chocolate chocolates tasting truffles food candy sweet tooth christmas together treats'})
board('stocking','A minty|stocking','Holiday',0,'Tuck the little bars down by the toe. Leave the gold star poking out at the top and make peppermint cocoa while everyone opens theirs.','hcg24 hcr12 hcr13 hcr14',{layout:treats,tags:'stocking stuffers filler peppermint chocolate candy christmas cocoa'})
board('movie','Snowed|in','Holiday',0,'Wrap the remote inside the blanket. Whoever finds it picks the movie. Everyone else is on gingerbread cocoa duty.','hw01 hw30 hcd152 hw08',{tags:'together cozy night in slippers blanket throw cocoa hot chocolate movie winter christmas'})
board('teatime','Tea for|two','Holiday',0,'Set a time on the calendar for tea. Try the same blend with three different honeys and split the last lemon tart.','hts2 htb25 htb7 hth23',{tags:'tea time together honey cookies biscuits host sampler gift basket'})
board('thankyou','For their|teacher','Holiday',0,'Have your child write down the funniest thing the teacher said this year. Fold the note into the pencil mug with a few treats.','hw10 hw25 htx26 hct5',{layout:treats,tags:'school teacher thank you appreciation stationery stockings office coworker chocolate cookies'})
board('evertree','Before the|presents','Holiday',0,'Put the smiling little coffee cup on the tree. The first person to spot it makes a pot of the holiday roast.','htc39 hw18 hcd211 htc35',{layout:treats,tags:'christmas coffee espresso ornament mug host beans coffee lover'})
board('breakfast','Breakfast|in bed','Holiday',0,'Fill the jars with yogurt and blueberry preserves the night before. Bring the granola and honeycomb separately so they stay crisp.','htw75 hte8 htb49 hth32',{tags:'yogurt yoghurt granola breakfast parfait homemade jam together food honey brunch'})
board('toast','The morning|after','Holiday',0,'For the host who fed a crowd last night. Bring a warm loaf, put the coffee on and turn their kitchen into a toast bar.','htc116 hcd156 hth33 htb24',{tags:'host hostess jam preserves brunch breakfast coffee chocolate thank you food gift basket'})
board('birchtree','A tree for|the birds','Holiday',0,'Hide a wren, an owl and a pair of binoculars in the branches. Hand the birder in the family a warm drink and a list of what to find.','hw12 hw16 hw15 hw17',{layout:treats,tags:'together birds birding ornament decorations tree christmas winter birder'})
board('letter','Letters by|the fire','Holiday',0,'Write the first letter yourself. Tuck it inside the box with a stamped envelope addressed back to you.','hw05 hw03 hw11 hw26',{layout:treats,tags:'cozy writing stationery pen pal candles christmas reading book club long distance'})
board('candlelight','Eight|evenings','Holiday',0,'Wrap a mug for the first night of Hanukkah. Start a new tradition of sitting down for tea while the candles burn.','hw09 hts168 htb8 hcr16',{tags:'chanukah hanukkah winter tea cookies chocolates together rituals'})
board('wildcard','Guess the|crunch','Holiday',0,'Break off four squares, hide the wrappers and see who can tell a kettle chip from popping candy in the dark.','hcc74 hcc57 hcd225 hcr62',{tags:'holiday party chocolate bars novelty candy stocking stuffers coworkers secret santa game together'})
board('starter','Sunday|starter','Holiday',0,'Give them a yogurt maker and the makings of a tiny brunch counter. Bring a spoon and try each other’s combinations.','htw76 htr29 htj31 hte0',{tags:'breakfast yogurt yoghurt granola rhubarb homemade kitchen cooking brunch together'})
board('bakery','Cookie|exchange','Holiday',0,'Pack a tin for the neighbor who always brings cookies. Write your family recipe on a card and tie the tiny mixing bowls to the lid.','hw28 hw14 htx37 htz31',{tags:'cookie exchange biscuits cookies host hostess neighbor holidays ornament christmas baking'})

board('cutflowers','A backyard|bouquet','Gardening',0,'Give a bouquet in December that’ll bloom in summer. Start with the zinnias, add peach cosmos and leave a few sunflower heads for the birds.','rg12 rg26 rg218 rg31',{layout:[[18,39,30,53,-11,15,88],[47,31,28,50,3,89,24],[80,43,31,54,11,88,82],[48,73,29,51,-6,92,78]],tags:'gardening flowers seeds cutting garden home bouquet summer'})
board('uniform','Saturday|uniform','Style',0,'For the one who wears a favorite pair of boots until the soles give out. Roll the beanie around the watch and tuck both into a boot.','zshirt zbeanie zboots zwatch',{tags:'men style casual dad outdoors boots shoes flannel watch workwear winter resale',layout:treats})
board('windowseat','Window|seat','Travel',0,'Pick the window seat. Photograph the view on the way out and the way back, then put the two half-frames side by side.','zallpa zfilm zear znotebook zpen',{tags:'carry on travel trip airplane film camera journal photography everyday carry',layout:[[25,38,46,56,-7],[72,31,43,42,8],[83,76,30,35,-8],[51,76,32,41,7],[21,79,28,34,-7]]})
const annotations={
 uniform:[0,'GearJunkie value pick',2,'Seven winters in 550s'],
 windowseat:[0,'GearLab carry-on pick',3,'One book per trip'],
 cutflowers:[0,'Cut more, grow more',3,'Flip a petal for red'],
 truffles:[0,'Six truffle recipes',2,'That crunch is quinoa'],
 stocking:[0,'Open this one first',3,'Split across 12 stockings'],
 movie:[1,'GearLab all-season pick',2,'Spiced like gingerbread'],
 teatime:[0,'Morning to bedtime',3,'Taste the same tea 3 ways'],
 thankyou:[0,'Hide their note inside',2,'Madagascar vanilla'],
 evertree:[0,'For Christmas morning',3,'Limited-edition mug'],
 breakfast:[0,'Four ceramic jars',3,'Real honeycomb inside'],
 toast:[1,'Oregon hazelnuts',3,'Nine tiny jars'],
 birchtree:[1,'For the last one awake',3,'A Christmas bird count'],
 letter:[0,'Send the first letter',2,'A shelf of classics'],
 candlelight:[0,'Doves in candlelight',3,'A hint of bergamot'],
 wildcard:[1,'Popping candy inside',3,'Green tea meets cacao'],
 starter:[0,'Four jars in one go',2,'Rhubarb and lemon'],
 bakery:[1,'Four tiny mixing bowls',3,'Ginger with a kick'],
 bird:[1,'The lid doubles as a cup',4,'Try a photo through these'],
 train:[0,'2026 Vehicle of the Year',3,'Glows as it rolls'],
 cabin:[0,'Washed for softness',2,'Replace just the tread'],
 rose:[0,'Glamour’s divider pick',4,'5× Allure readers’ pick'],
 market:[1,'Start with the till',2,'Guess before weighing'],
 cars:[0,'Tiny Michelin marks',4,'Rebuild it to fly'],
 coffee:[0,'A limited run in black',3,'The base comes off'],
 nature:[1,'Parent-tested at age 4',3,'PureWow gift pick'],
 castle:[0,'Start with 25 pieces',3,'For mess-free travel'],
 pink:[0,'Four finishes in one',3,'Flip for a 2× mirror'],
 film:[0,'A restored Walkman',4,'Three little travel logs'],
 scoop:[0,'Two real scoops included',2,'Five tiny receipts'],
 flowers:[0,'Find the tiny frogs',3,'One rose each'],
 night:[0,'Eye gloss tucked inside',3,'A built-in sharpener'],
 gig:[1,'Play by color',4,'An easy first instrument'],
 map:[0,'A hidden map pocket',4,'Spot the lake monster'],
 city:[0,'A pop-up fry stand',3,'A battery under the hatch'],
 picnic:[0,'Wear it like a cape',3,'Two tiny enamel cups'],
 rail:[0,'They control the sound',3,'Lights up on the move'],
 royal:[0,'Hide a secret inside',2,'A removable oar'],
 craft:[0,'A station they design',2,'Mix and match the parts'],
 coffeehome:[0,'A Serious Eats pick',3,'Tracks the pour by %'],
 closer:[0,'One of a kind',3,'Opens a full 180°'],
 concert:[0,'Limited edition',2,'Changes with the light'],
 games:[0,'2016 Game of the Year',3,'Telephone with drawings'],
 duplo:[0,'Act out the story',3,'For building from scratch'],
 build:[0,'Build your own pulley',3,'Turn the moon wheel'],
 color:[0,'A limited run in fuchsia',4,'Eyes, lips and cheeks'],
 animals:[0,'Built to hover',2,'Turns into an axolotl'],
 pocket:[0,'Up to seven keys',3,'A solid brass tip'],
 kitchen:[0,'Roast garlic in here',2,'First of twelve tested'],
 space:[0,'Designed with NASA & ESA',1,'Look inside Hubble'],
 overnight:[0,'Stands up on its own',2,'Clips onto their keys'],
 ski:[0,'Recycled fleece',2,'Limited run in blue'],
 mug:[0,'Enough for two mugs',3,'One book per trip'],
 leather:[0,'Limited release',3,'Inspired by a shipwreck'],
 cargo:[0,'Crosses its own track',3,'A working cargo chute'],
 tea:[0,'Dragon included',4,'Rainbow layers inside'],
 reef:[0,'A secret trapdoor',4,'Build a coral tunnel'],
 arcade:[0,'Design a new challenge',3,'Who tips it over first?'],
 tools:[0,'Build a chain reaction',2,'Make a working pulley'],
 garden:[0,'Plan a garden indoors',4,'Press a real flower'],
 races:[0,'A trapdoor on the track',2,'Two rolling bases'],
 trail:[0,'GearLab’s ultralight pick',3,'Folds flat for the trail'],
 photowalk:[0,'No peeking until home',2,'Opens flat for sketches'],
 birdclub:[0,'Bright yellow inside',2,'8× closer to the birds'],
 sundae:[0,'Tokens for real scoops',2,'Six built-in filters'],
 keepsake:[0,'Turn four screws to press',2,'Look for leaf veins'],
 starlight:[1,'An insulated cup on top',3,'One cup each']
}
// Each choice identifies an exact product slot and the margin for its note.
// Keep a second, human reason where another review label would add little.
const featuredSources={
 gig:[1],rail:[0],royal:[1],craft:[0],duplo:[0,2],cargo:[0],arcade:[null,3],tools:[1],
 stocking:[null,3],teatime:[0],evertree:[0],letter:[null,2],
 cutflowers:[0],
 bird:[0,4],cabin:[0],rose:[0,4],train:[0],cars:[0],coffee:[1],nature:[1,3],pink:[1,4],
 film:[null,3],scoop:[0],flowers:[0],night:[0,3],map:[0],city:[0],picnic:[0],
 coffeehome:[0,3],closer:[1],concert:[1],games:[0,3],build:[1],color:[null,4],
 animals:[1],pocket:[0],kitchen:[0,2],space:[0],overnight:[1],ski:[0],mug:[0],
 leather:[null,3],tea:[0],reef:[0,4],garden:[null,4],races:[0],trail:[0],
 photowalk:[0],birdclub:[0,2],sundae:[0],keepsake:[0],starlight:[0],
 truffles:[null,3],movie:[1],thankyou:[null,2],breakfast:[1],toast:[1],
 candlelight:[1],wildcard:[null,2],starter:[1],bakery:[null,3],uniform:[0,2],windowseat:[0]
}
for(const d of BOARDS){
 const [i,first,j,second]=annotations[d.id]
 const slots=featuredSources[d.id]||[]
 d.notes=[[d.ids[i],first],[d.ids[j],second]].map((note,side)=>{
  const slot=slots[side]
  if(slot==null)return note
  const key=d.ids[slot]
  return [key,REFERENCES[key].short]
 })
}
