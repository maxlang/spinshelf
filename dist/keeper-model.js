import {product,blank,shuffled} from './board-model.js';
import {unitRate} from './value.js';

export const games={
  skin:{name:'Skincare',title:'The four-bottle shelf',color:0,roles:['Cleanser','Serum','Moisturizer','Sun care'],
    rule:'Pick one per category. Fit the budget and volume limit. Lower cost per 100 ml wins.',
    explain:'The volume limit adds up the labeled contents of your four bottles. Each category is worth up to 25 points. Divide its best unit price in this deal by the unit price you picked, then multiply by 25 and round. A perfect score matches the best possible legal set. Prices are snapshots from US and import stores. Compare package economics only. This is a shelf puzzle, not a routine.'},
  edc:{name:'EDC',title:'One small bag',color:3,roles:['Work','Notes','Sound','Power','Read','Travel','Light','Backup'],
    rule:'Cover all five jobs in four picks or fewer. Fit the bag and score extra jobs.',
    explain:'Each job scores 10 once, even when two objects do it. Save slots for 2 points each. Roles, like a computer for notes or reading, are puzzle rules. Slot sizes represent space in this game only.'},
  home:{name:'Kitchen',title:'One kitchen drawer',color:5,roles:['Boil','Sear','Serve','Mix','Bake','Prep','Strain','Brew'],
    rule:'Cover all five jobs in four picks or fewer. Pack versatile tools and leave room.',
    explain:'Each unique job scores 10. Each unused slot scores 2. Roles and space are game rules. Versatility here is separate from years of use, repair cost or owner testimony.'}
};
const pools={
  skin:[['s01','s02','s03','s04','s05'],['s08','s09','s10','s12','s13'],['s14','s15','s16'],['s17','s19','s20','s21','s22','s24','s25','s26','s27','s28','s29','s30','s31']],
  edc:[
    ['dell',5,'0147'],['mb',5,'014'],['reader',2,'4'],['wired',1,'2'],['bose',3,'25'],['bank',2,'3'],
    ['rotring',1,'1'],['pouch',1,'5'],['beam',1,'6'],['stick',1,'7'],['casio',2,'5'],['cord',1,'3'],['rush',3,'05'],['edge',1,'5'],['qc',2,'2'],['badge',1,'0']
  ],
  home:[
    ['oyster',4,'014'],['braise',3,'124'],['ironpan',2,'14'],['saute',3,'012'],['stock',3,'0'],['blend',3,'35'],
    ['mixer',4,'34'],['strain',1,'6'],['tongs',1,'25'],['spatula',1,'23'],['peel',1,'5'],['brew',3,'7'],['cup',1,'2'],['flask',1,'2'],['grinder',2,'5'],['steelpan',2,'1']
  ]
};
const generator=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
export const today=()=>Math.floor(Date.now()/86400000);
const cent=n=>Math.round(n*100);
function possible(n){
  const result=[];
  function add(ids){
    if(ids.length)result.push(ids);
    if(ids.length===4)return;
    for(let j=(ids.at(-1)??-1)+1;j<n;j++)add([...ids,j]);
  }
  add([]);return result;
}
const combos=possible(12);
export function evaluate(deal,picks){
  const {deck,roles,money,cap}=deal;
  const cards=picks.map(i=>deck[i]);
  const covered=[...new Set(cards.flatMap(c=>c.jobs))];
  const cost=cards.reduce((a,c)=>a+c.cost,0);
  const missing=roles.filter(r=>!covered.includes(r));
  const volume=money?Math.round(cards.reduce((s,c)=>s+c.p.quantity,0)*100)/100:0;
  const full=!missing.length&&cost<=cap&&cards.length<=4&&(!money||volume<=deal.space);
  const score=money?cards.reduce((s,c)=>s+c.points,0):covered.length*10+(full?(cap-cost)*2:0);
  return {picks,covered,cost,missing,full,score,volume};
}
export function dealFor(kind,day){
  const info=games[kind],random=generator(day^((kind==='skin'?1483:kind==='home'?9876:120)*65536));
  const mix=list=>shuffled(list,random),money=kind==='skin';
  let deck,roles=info.roles;
  if(money){
    deck=pools.skin.flatMap(pool=>{
      const group=mix(pool).slice(0,3).map(k=>product.get(k));
      const best=Math.min(...group.map(unitRate));
      return group.map(p=>({p,jobs:[p.group],cost:cent(p.price),points:Math.round(25*best/unitRate(p))}));
    });
  }else{
    deck=mix(pools[kind]).slice(0,12).map(([k,cost,ids])=>({p:product.get(k),cost,jobs:Array.from(ids,c=>roles[+c])}));
    const candidates=combos.filter(c=>c.length===4&&new Set(c.flatMap(i=>deck[i].jobs)).size>=5);
    if(!candidates.length)throw Error('No route through this deal.');
    const choice=candidates[Math.floor(random()*candidates.length)];
    roles=mix([...new Set(choice.flatMap(i=>deck[i].jobs))]).slice(0,5);
  }
  const deal={...info,roles,deck,kind,day,money,cap:Infinity,space:Infinity};
  const solutions=combos.map(a=>evaluate(deal,a)).filter(x=>x.full);
  const min=Math.min(...solutions.map(s=>s.cost));
  deal.cap=money?Math.ceil((min+500+Math.floor(random()*1800))/500)*500:min+1+Math.floor(random()*3);
  if(money){
    // Prefer a solvable, genuinely constrained deal over picking the four highest numbers.
    const candidates=[];
    const best=Math.max(...solutions.map(s=>s.score));
    const limits=[...new Set(solutions.map(s=>Math.ceil(s.volume/10)*10))].sort((a,b)=>a-b);
    for(let budget=deal.cap;budget<=deal.cap+3500;budget+=500){
      for(const limit of limits){
        const legal=solutions.filter(s=>s.volume<=limit&&s.cost<=budget);
        if(legal.length<3||legal.length>24)continue;
        const high=Math.max(...legal.map(s=>s.score));
        if(high>=best||!legal.some(s=>s.score<high))continue;
        candidates.push({limit,budget,utility:high-2*Math.abs(legal.length-9)-(budget-deal.cap)/1000});
      }
    }
    const choice=candidates.sort((a,b)=>b.utility-a.utility)[0];
    if(choice){deal.space=choice.limit;deal.cap=choice.budget}
    else deal.space=Math.ceil(Math.min(...solutions.filter(s=>s.cost<=deal.cap).map(s=>s.volume))/10)*10+50;
  }
  deal.options=solutions.filter(x=>x.cost<=deal.cap&&x.volume<=deal.space).map(x=>evaluate(deal,x.picks)).sort((a,b)=>b.score-a.score||a.cost-b.cost);
  deal.best=deal.options[0].score;
  return deal;
}
export function challengeURL(deal,picks){
  return '#play/'+deal.kind+'.'+deal.day+(picks.length?'.'+picks.map(i=>i.toString(12)).join(''):'');
}
export function readGame(value='',day=today()){
  const match=/^(skin|home|edc)(?:\.([0-9]{1,7})(?:\.([0-9ab]{1,4}))?)?$/.exec(value);
  const deal=dealFor(match?.[1]||'skin',match?.[2]?+match[2]:day);
  const ids=Array.from(match?.[3]||'',c=>parseInt(c,12));
  const other=evaluate(deal,ids);
  return {deal,other:other.full&&new Set(ids).size===ids.length?other:null};
}
export function makeBoard(deal,picks){
  const b=blank();b.deal=deal.kind+'.'+deal.day;b.tone=deal.color;b.title=deal.title;b.h=1020;
  const coords=picks.length===4?[[262,261,378,-9],[742,272,416,7],[258,746,401,-5],[732,745,382,9]]:
    picks.length===3?[[264,298,412,-7],[736,303,427,8],[502,742,411,-5]]:[[251,510,430,-9],[740,510,425,7]];
  b.items=picks.map((i,n)=>[deal.deck[i].p.key,...coords[n]]);
  return b;
}
export function chooseCard(deal,picks,i){
  if(picks.includes(i))return picks.filter(k=>k!==i);
  const replace=deal.money?picks.find(k=>deal.deck[k].jobs[0]===deal.deck[i].jobs[0]):null;
  if(replace!=null)return picks.map(k=>k===replace?i:k);
  return picks.length<4?[...picks,i]:picks;
}

export function boardChallenge(b){
  if(!b.deal)return null;
  const {deal}=readGame(b.deal);
  const ids=b.items.filter(r=>!r[0].startsWith('~')).map(r=>deal.deck.findIndex(card=>card.p.key===r[0]));
  let score=null;
  if(ids.length<=4&&ids.every(i=>i>=0)&&new Set(ids).size===ids.length){
    const result=evaluate(deal,ids);
    if(result.full)score=result.score;
  }
  return {score,href:challengeURL(deal,score==null?[]:ids)};
}
