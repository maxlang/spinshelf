import {paths} from './icons.js';
const icons={
  Belt:'<rect x="1.5" y="14" width="21" height="6" rx="3"/><path d="M5 17h.01M12 17h.01M19 17h.01M7 14V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v9M12 4v4"/>',
  Cards:'<rect x="9" y="5" width="11" height="16" rx="2" transform="rotate(13 14 13)"/><path d="m6 18-3-1.2a1.6 1.6 0 0 1-.7-2L7 3a1.6 1.6 0 0 1 2.1-.8l3 1M15 10l1.5 3.3-2.7 2L12 12Z"/>',
  Hanger:'<path d="M9 6a3 3 0 1 1 4 2.8c-1 .4-1 1.2-1 2.2l9.2 6a1.35 1.35 0 0 1-.7 2.5h-17a1.35 1.35 0 0 1-.7-2.5l9.2-6"/>',
  Mute:'<path d="M12 3 6 8H2v8h4l6 5zM17 9l5 6M22 9l-5 6"/>',
  Sound:'<path d="M12 3 6 8H2v8h4l6 5zM16 8a7 7 0 0 1 0 8M19 5a11 11 0 0 1 0 14"/>',
  Bulb:'<path d="M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 22h4"/>',
  Basket:'<path d="m7 10 4-7m6 7-4-7M3 10h18l-2 10H5L3 10ZM1 10h22M10 14v2m4-2v2"/>',
  Wallet:'<rect x="2" y="6" width="20" height="14" rx="3"/><path d="M3 6l13-4a2 2 0 0 1 2 2v2m4 5h-6v4h6"/>',
  Heart:'<path d="M12 21 3 12C-2 5 6-1 12 6c6-7 14-1 9 6Z"/>',
  Turn:'<path d="M3 10c1-5 17-6 18 0 0 4-7 6-12 5M5 15l5 4v-8Z"/>'
};
export const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+(icons[name]||paths[name]||'')+'</svg>';
// The products sit between the back and front faces, clipped by the rim.
export function basket(bin){
  const a=bin==='maybe';
  const [light,mid,base,edge,dark,deep]=a?
    ['#fff3a9','#ffda52','#ffbd21','#ee9613','#a75808','#623207']:
    ['#b3e4ff','#65b1fa','#3387ef','#1662d5','#0b459c','#082950'];
  const grad=(id,colors,h=false)=>'<linearGradient id="'+bin+id+'" x1="0" y1="0" x2="'+(h?1:0)+'" y2="'+(h?0:1)+'">'+
    colors.map((c,i)=>'<stop offset="'+(i/(colors.length-1))+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
  const ink=id=>'url(#'+bin+id+')';
  const svg='<svg aria-hidden="true" viewBox="0 0 300 212" class="basketFace" xmlns="http://www.w3.org/2000/svg">';
  const back=svg+'<defs>'+grad('well',[edge,dark,deep,deep])+grad('lip',[light,mid,base,edge,dark])+grad('wall',[mid,base,base,edge])+grad('gloss',[edge,light,base,mid,base,edge],true)+
    grad('shade',['#0003','#fff3','#fff0','#fff0','#0000','#0001','#0003'],true)+grad('grip',['#495057','#262932','#171a20'])+
    '</defs><path d="M9 80 39 33Q42 28 50 28H250Q258 28 262 34L291 80Z" fill="'+mid+'" stroke="'+edge+'" stroke-width="2"/>'+
    '<path d="M20 79 47 40H253L280 79V106H20Z" fill="'+ink('well')+'"/>'+
    '<path d="M20 79 47 40 55 80M280 79 253 40 245 80" fill="'+dark+'"/><path d="M45 38H255" stroke="'+light+'" stroke-width="3"/></svg>';
  let slots='';
  for(const y of [109,160])for(let x=0;x<12;x++){
    if(x>=3&&x<=8)continue;
    const d=(x-5.5)*(y===109?19:18);
    slots+='<g transform="translate('+(150+d)+' '+y+') skewX('+(-d*.085)+')"><rect y="2" x="-5.8" width="11.6" height="28" rx="5.8" fill="'+light+'" opacity=".81"/><rect x="-6" width="12" height="28" rx="6" fill="'+dark+'"/><rect x="-5" width="10" height="25" rx="5" fill="'+deep+'"/></g>';
  }
  const front=svg+
    '<path d="M15 83H285L266 188Q264 201 250 201H50Q36 201 34 188Z" fill="'+ink('wall')+'" stroke="'+edge+'" stroke-width="2"/>'+
    '<path d="M17 93L284 94 282 104Q201 100 19 105Z" fill="'+dark+'" opacity=".4"/>'+
    '<path d="M16 87H284L264 189Q262 198 251 198H49Q38 198 36 189Z" fill="'+ink('shade')+'"/>'+slots+
    '<path d="M31 184 18 101M269 184 282 101M34 148H92M208 148H266" fill="none" stroke="'+light+'" stroke-width="2.5" opacity=".44"/>'+
    '<rect x="6" y="73" width="288" height="22" rx="8" fill="'+ink('lip')+'" stroke="'+edge+'"/><rect x="8" y="75" width="284" height="14" rx="7" fill="'+ink('gloss')+'" opacity=".54"/>'+
    '<path d="M13 75H287" stroke="'+light+'" stroke-width="2"/><path d="M33 99 44 183Q45 193 57 193H242Q255 193 256 182L267 99" fill="none" stroke="'+light+'" opacity=".23" stroke-width="2"/>'+
    [1,-1].map(k=>'<g transform="translate('+(k===1?0:300)+' 0) scale('+k+' 1)"><path d="M23 82 50 34" stroke="'+ink('grip')+'" stroke-width="13" stroke-linecap="round"/><path d="M19 79 46 33" stroke="#ffffff4a" stroke-width="2.5" stroke-linecap="round"/><circle cx="23" cy="83" r="10" fill="'+ink('grip')+'"/><circle cx="23" cy="82" r="4" fill="#b9b8b1"/><circle cx="22" cy="81" r="2.7" fill="#f5f4ec"/></g>').join('')+
    '<rect x="94" y="108" width="112" height="75" rx="12" fill="'+light+'" opacity=".54"/><rect x="94" y="106" width="112" height="75" rx="12" fill="'+edge+'" opacity=".63"/>'+
    '<rect x="96" y="108" width="108" height="71" rx="11" fill="'+base+'"/> </svg>';
  return [back,front+'<span class="patch"><strong>'+(a?'Maybe':'Bag')+'</strong><span>0 items</span></span>'];
}
export function boxArt(i){
  return '<span class="package tone'+i+'"><span class="boxShadow"></span><span class="boxRear"></span><span class="surprise"></span>'+
    '<span class="boxWall"><span class="stamp">?</span><span class="code"></span><span class="tinyLogo"></span></span>'+
    '<span class="lid"><span class="lidTop"><span class="tape"></span></span><span class="lidFront"></span></span></span><span class="boxHint"></span>';
}
export function cardArt(item){
  const n=String(item.index+1).padStart(2,'0');
  return '<span class="cardBody"><span class="cardSide obverse"><span class="serial">'+item.family+'<b>'+n+'</b></span>'+
    '<span class="print"><img src="'+item.src+'" draggable="false" alt=""></span>'+
    '<strong>'+item.short+'</strong><span class="faceValue">$'+item.price+'</span></span>'+
    '<span class="cardSide reverse"><b>'+item.name+'</b><span>'+item.finish+'</span><span>'+item.description+'</span></span></span>';
}
