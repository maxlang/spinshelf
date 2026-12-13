import {today,games,readGame,evaluate,makeBoard,challengeURL,chooseCard} from './keeper-model.js';
import {unitRate} from './value.js';
import {money,surfaces} from './board-model.js';

export function openGame(part,{app,show,read,write,esc,img,begin,ic,info}){
  const {deal:d,other}=readGame(part),{kind,deck,day,cap,roles}=d;
  const key='spinshelf.keepers.2.'+kind+'.'+day;
  const history=read(key),bestHand=Array.isArray(history)&&new Set(history).size===history.length&&history.every(i=>Number.isInteger(i)&&i>=0&&i<12)&&history.length<=4?evaluate(d,history):null;
  let best=bestHand?.full?bestHand:null,picks=[],won=false,last=0;
  const amount=n=>d.money?money(n/100):n+(n===1?' slot':' slots');
  const q=selector=>app.querySelector(selector);
  const name=day===today()?'Today’s deal':day===today()+1?'Next deal':'Deal '+day;
  const gameLink=k=>'<a href="#play/'+k+'" aria-current="'+(k===kind?'page':'false')+'">'+games[k].name+'</a>';
  const board=(ids)=>begin(makeBoard(d,ids));
  app.innerHTML='<section id="keepers" style="--color:'+surfaces[d.color][1]+'">'+
    '<div class="keepHead"><h1>Keepers</h1><nav>'+Object.keys(games).map(gameLink).join('')+'<a href="#challenge">$100 makeup bag</a><a href="#game">Boot resale</a></nav></div>'+
    '<div class="keepGrid"><section class="brief">'+
    '<div class="dealName"><strong>'+name+'</strong><button data-game="rules">'+ic('CircleHelp')+'How to play</button></div>'+
    '<h2>'+d.title+'</h2><div class="briefLine">'+d.rule+'</div>'+
    '<div class="hand"></div><section class="hud"><div class="budget"></div><div class="goalPills"></div>'+
    '<div class="message" role="status"></div><div class="gameActions"></div></section>'+
    '<div class="records"></div></section>'+
    '<section class="offers"><div class="compact" aria-hidden="true"></div><div class="offerHead"><b>Choose your keepers</b><button data-game="clear">'+ic('RefreshCcw')+'Start over</button></div>'+
    '<div class="deck">'+deck.map(({p,jobs,cost,points},i)=>{
      const small=d.money?esc(p.brand):esc(p.name);
      return '<article><button class="keepCard" data-game="pick" data-i="'+i+'" aria-label="'+esc([p.brand,p.name,amount(cost),jobs.join(', '),points?points+' points':''].join(' '))+'">'+
        '<span class="tag">'+amount(cost)+'</span><span class="tick">'+ic('Check')+'</span>'+img(p)+
        '<strong>'+small+'</strong><span class="jobs">'+jobs.join(' · ')+'</span>'+
        (d.money?'<span class="rate">'+money(unitRate(p))+' / 100 ml</span><em>'+p.quantity+' ml</em>':'')+'</button>'+
        '<button class="itemInfo" data-game="info" data-i="'+i+'" title="Details" aria-label="Details for '+esc(p.name)+'">i</button></article>';
    }).join('')+'</div>'+
    '<small class="legal">'+(d.money?'US dollar snapshots · Package comparison only · No prescriptions or routine advice':'Slots and job assignments are game rules. Product details include a personal cost calculator.')+'</small></section></div></section>';
  const handHtml=ids=>Array.from({length:4},(_,i)=>ids[i]!=null?
    '<button aria-label="Return '+esc(deck[ids[i]].p.name)+'" data-game="pick" data-i="'+ids[i]+'">'+img(deck[ids[i]].p)+'<span>×</span></button>':
    '<span class="slot">'+(i+1)+'</span>').join('');
  function draw(note){
    const r=evaluate(d,picks),remaining=cap-r.cost,perfect=r.full&&r.score===d.best;
    let record=false;
    if(r.full&&(!best||r.score>best.score||r.score===best.score&&r.cost<best.cost)){
      best=r;record=write(key,picks);
    }
    const status=r.full?(perfect?'Perfect fit!':other&&r.score>other.score?'You beat the challenge!':record?'New personal best!':'It fits!'):
      remaining<0?amount(-remaining)+' over. Trade a pick.':r.volume>d.space?Math.ceil(r.volume-d.space)+' ml over. Try a smaller bottle.':picks.length===4?'Return a pick to cover '+r.missing[0].toLowerCase()+'.':
      d.money?(picks.length?'Tap another in the same category to swap.':'Tap a product to begin.'):'Tap a product to pack it. Tap again to return it.';
    const brief=q('.brief');
    brief.classList.toggle('complete',r.full);
    if(r.full&&(!won||r.score>last)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)brief.animate?.([{transform:'scale(.99)'},{transform:'scale(1.01)'},{transform:'scale(1)'}],{duration:300});
    won=r.full;last=r.score;
    q('.hand').innerHTML=handHtml(picks);
    q('.budget').innerHTML='<b class="'+(remaining<0?'red':'')+'">'+amount(r.cost)+' <small>/ '+amount(cap)+'</small></b>'+
      (d.money?'<b class="'+(r.volume>d.space?'red':'')+'">'+r.volume+' <small>/ '+d.space+' ml</small></b>':'')+
      '<strong>'+(r.full||!r.cost||remaining>=0&&r.volume<=d.space?r.score:'—')+' <small>/ '+d.best+' pts</small></strong>'+
      '<div><i style="width:'+Math.min(100,r.cost/cap*100)+'%"></i></div>';
    q('.goalPills').innerHTML=roles.map(role=>'<span class="'+(r.covered.includes(role)?'checked':'')+'">'+(r.covered.includes(role)?ic('Check'):'')+role+'</span>').join('')+
      (!d.money&&r.covered.length>roles.length-r.missing.length?'<span class="checked">+'+(r.covered.length-roles.length+r.missing.length)+' extra</span>':'');
    q('.message').textContent=note||status;
    const compact=q('.compact');
    compact.innerHTML='<div class="budget">'+q('.budget').innerHTML+'</div><div class="goalPills">'+q('.goalPills').innerHTML+'</div><div class="message">'+esc(note||status)+'</div>';
    if(r.full)compact.innerHTML+='<div class="gameActions"><button class="pill dark" data-game="share">Challenge a friend</button><button class="pill gray" data-game="board">Make a board</button></div>';
    q('.gameActions').innerHTML=r.full?'<button class="pill dark" data-game="share">'+ic('share')+'Challenge a friend</button><button class="pill gray" data-game="board">Make a board</button>':
      '<button class="pill gray" data-game="hint">'+ic('Sparkles')+'Hint</button><button class="pill dark" data-game="share">Share deal</button>';
    q('.records').innerHTML=(other?'<button data-game="other">Friend’s board · '+other.score+' pts ↗</button>':'')+
      (best?'<button data-game="best">My best · '+best.score+' pts</button>':'')+
      '<a href="'+challengeURL({...d,day:(day+1)%10000000},[])+'">Next deal →</a>';
    for(const btn of app.querySelectorAll('[data-game=pick].keepCard'))btn.setAttribute('aria-pressed',String(picks.includes(+btn.dataset.i)));
    q('[data-game=clear]').disabled=!picks.length;
  }
  function share(){
    const r=evaluate(d,picks),url=new URL(location.href);
    url.hash=challengeURL(d,r.full?picks:[]);
    show(r.full?r.score===d.best?'Can they match your '+r.score+'?':'Can they beat your '+r.score+'?':'Invite a friend','<div class="hand sendGame" style="--color:'+surfaces[d.color][1]+'">'+(r.full?handHtml(picks):handHtml([0,4,7,10]))+'</div><h3>'+d.title+'</h3>'+
      '<p class="note">The link gives everyone the same products and limit. '+(r.full?'Friends can try for your score, then remix your picks.':'Finish the deal to include a score and board.')+'</p>'+
      '<input id="shareUrl" aria-label="Challenge link" readonly><div class="actions"><button class="pill dark" data-cmd="copy">'+ic('Link')+'Copy link</button>'+(navigator.share?'<button class="pill gray" id="sendDeal">Share</button>':'')+'</div>');
    const el=document.getElementById('shareUrl');el.value=url.href;el.onclick=()=>el.select();
    if(navigator.share)document.getElementById('sendDeal').onclick=()=>navigator.share({title:'Keepers · '+d.title,url:url.href}).catch(()=>{});
  }
  function hint(){
    const count=s=>s.picks.filter(i=>picks.includes(i)).length;
    const close=d.options.filter(s=>s.score===d.best).sort((a,b)=>count(b)-count(a))[0];
    const i=close.picks.find(i=>!picks.includes(i)),old=picks.find(i=>!close.picks.includes(i));
    if(i==null)return draw(old==null?'You already have a top set.':'Try returning '+deck[old].p.name+'.');
    const c=deck[i];
    draw('Try '+c.p.brand+' '+c.p.name+' for '+c.jobs.join(' and ')+'.');
  }
  q('#keepers').onclick=ev=>{
    const btn=ev.target.closest('[data-game]');if(!btn)return;
    const i=+btn.dataset.i;
    switch(btn.dataset.game){
      case'pick':{
        const next=chooseCard(d,picks,i);
        if(next===picks){draw('All four spots are full. Tap a keeper to return it.');break}
        picks=next;draw();break;
      }
      case'info':info(deck[i].p.key);break;
      case'clear':picks=[];draw();break;
      case'best':picks=best.picks.slice();draw();break;
      case'other':board(other.picks);break;
      case'board':board(picks);break;
      case'share':share();break;
      case'hint':hint();break;
      case'rules':show('How to play','<h3>'+d.title+'</h3><p class="note">'+d.rule+' Tap again to return a pick. '+(d.money?'Choosing in the same category swaps your pick.':'')+'</p><p class="note">'+d.explain+'</p><p class="note">The best score of '+d.best+' comes from testing every allowed combination. Best hands stay in this browser. A new deal arrives at midnight UTC. Switch categories or try another deal anytime.</p>');break;
    }
  };
  const compact=q('.compact');
  const collapse=()=>{
    if(!compact.isConnected){window.removeEventListener('scroll',collapse);return}
    const on=innerWidth<=820&&q('.hud').getBoundingClientRect().bottom<30;
    compact.classList.toggle('on',on);
    compact.setAttribute('aria-hidden',String(!on));
  };
  window.addEventListener('scroll',collapse,{passive:true});
  window.addEventListener('hashchange',()=>window.removeEventListener('scroll',collapse),{once:true});
  draw();collapse();
}
