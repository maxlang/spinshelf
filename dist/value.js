import {upkeep} from './upkeep.js';
import {products,money,percent} from './board-model.js';

export const unitRate=p=>p.price>0&&p.quantity>0?p.price*100/p.quantity:null;
export function comparables(p){
  return !unitRate(p)?[]:products.filter(q=>q.group===p.group&&q.unit===p.unit&&unitRate(q)).sort((a,b)=>unitRate(a)-unitRate(b));
}
export function valueTag(p){
  return unitRate(p)?money(unitRate(p))+' / 100 '+p.unit:
    p.hues?'Cost per wear':p.type==='Buy it for life'?'Cost per year':p.type==='Everyday carry'?'Cost per carry':p.type==='Boots'?'Cost per wear':'Cost per use';
}
export function personal(p,values){
  const {price,maintenance=0,resale=0,years,uses,fill=100}=values;
  const durable=['Buy it for life','Everyday carry','Boots'].includes(p.type);
  const net=price+(durable?maintenance-resale:0);
  if(![price,net,uses].every(v=>Number.isFinite(v)&&v>=0)||!(uses>0)||net>1e8||uses>1e6)return null;
  if(durable&&(!Number.isFinite(years)||years<=0||years>150||uses>366))return null;
  if(!durable&&(!Number.isFinite(fill)||fill<=0||fill>100))return null;
  const count=durable?uses*years:uses*fill/100;
  return {net,count,perUse:net/count,perYear:durable?net/years:null};
}
export function valueDialog(p,{show,read,write,esc,img,external}){
  const name='spinshelf.value.'+p.key;
  const durable=['Buy it for life','Everyday carry','Boots'].includes(p.type);
  const life=p.type==='Buy it for life',carry=p.type==='Everyday carry';
  const unit=life?'use':carry?'carry day':p.hues||p.type==='Boots'?'wear':'use';
  const choices=comparables(p),data=read(name)||{},support=upkeep[p.key];
  const input=(id,label,example,d='')=>'<label>'+label+'<input name="'+id+'" type="number" min="0" inputmode="decimal" step="any" placeholder="'+example+'" value="'+esc(data[id]??d)+'"></label>';
  const desc=life?'Use the years you expect to own it. Include parts and service. A mention on Reddit cannot establish its lifespan.':
    carry?'Count only days you actually carry it. An item you leave at home gets fewer days to justify its cost.':
    durable?'Use wear days and add resoles. The sold median is a reference. Enter your own expected proceeds after fees.':
    'Estimate uses from a full package, then adjust for how much you usually finish.';
  show('Is it worth it?','<div class="valueItem">'+img(p)+'<div><b>'+esc(p.name)+'</b><small>'+esc([p.brand,p.finish].filter(Boolean).join(' · '))+'</small></div></div>'+
    (choices.length?'<div class="unitCost"><b>'+valueTag(p)+'</b><small>'+money(p.price)+' for '+p.quantity+' '+p.unit+' · '+external(p.link,'Price source ↗')+'</small></div>'+
      (choices.length>1?'<details><summary>Compare '+choices.length+' '+p.group.toLowerCase()+' options</summary><section class="compares">'+choices.map(q=>'<button data-cmd="worth/'+q.key+'" aria-pressed="'+(p.key===q.key)+'"><span>'+esc(q.brand)+'<small>'+esc(q.name)+'</small></span><b>'+money(unitRate(q))+'</b></button>').join('')+'</section></details>':'')+
      '<p class="note">Per 100 '+p.unit+', in US dollars. Package value only. Formulas, suitability, shipping and doses differ.</p>':
      p.kept?'<p class="unitCost"><b>'+percent(p.kept)+' retained</b><small>'+money(p.sold)+' median sold · '+p.n+' listings · Before fees</small></p>':'')+
    (support?'<div class="support"><b>'+esc(support[0])+'</b><small>'+esc(support[1])+' '+external(support[2],'Source ↗')+'</small></div>':'')+
    '<div class="valueForm"><h3>'+valueTag({...p,quantity:0})+'</h3><small>'+desc+'</small><section>'+input('price','Price ($)','Your cost',p.price)+
      (durable?input('years','Years kept','e.g. 5')+input('uses',carry?'Carry days / year':life?'Uses / year':'Wears / year','e.g. 150')+input('maintenance','Total repairs ($)','0')+input('resale','Net resale ($)','0')+input('alternative','Alternative ($ / year)','Optional'):
      input('uses',p.hues?'Wears per pack':'Uses per pack','e.g. 120')+input('fill','Amount finished (%)','100',100))+
    '</section><output aria-live="polite"></output><small id="privacy"></small></div>', 'valueSheet');
  const form=document.querySelector('.valueForm');
  function update(save){
    const fields=Object.fromEntries(Array.from(form.querySelectorAll('input'),el=>[el.name,el.value]));
    const values=Object.fromEntries(Object.entries(fields).filter(([,v])=>v!=='').map(([k,v])=>[k,Number(v)]));
    const result=personal(p,values);
    const str=result?[result.perYear!=null?money(result.perYear)+' / year':'',money(result.perUse)+' / '+unit].filter(Boolean):[];
    form.querySelector('output').textContent=result?(life?str:str.reverse()).join(' · '):'Enter your estimates to compare.';
    if(result&&durable&&values.alternative>0){
      const years=result.net/values.alternative;
      const small=document.createElement('small');
      small.textContent='Break even in '+(Math.ceil(years*10)/10)+' years versus '+money(values.alternative)+' per year for the alternative.';
      form.querySelector('output').append(small);
    }
    const success=!save||write(name,fields);
    form.querySelector('#privacy').textContent=success?'Personal estimates stay in this browser and are left out of share links.':'Couldn’t store your estimates on this device.';
  }
  form.oninput=()=>update(true);update(false);
}
