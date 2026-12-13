import {source} from './objects.js';
import {product} from './board-model.js';
export const labels={shelf:'The skincare archive',ritual:'Morning to midnight',office:'The IT bag',tech:'On call',kitchen:'The forever kitchen',cheap:'Small kitchen keepers'};
const key=i=>'s'+String(i).padStart(2,'0');
const col=(ids,x,y,gap,size,rot=0)=>ids.map((k,i)=>[k,x,y+gap*i,size,rot]);
const skinRows=(rows,h,tilt=0)=>rows.flatMap((row,j)=>row.map((n,i)=>{
  const k=key(n),shape=product.get(k).vessel.shape,wide=shape==='jar'||shape==='milk';
  const size=Math.round((h-48)/rows.length*(wide?.76:.85)*([.96,1,.92,1.04,.98,1.03][i%6]));
  const gap=944/row.length;
  return [k,Math.round(28+gap*(i+.5)),Math.round(24+(h-48)/rows.length*(j+.5)),size,tilt+(i%2?3:-2)];
}));
const board=(title,origin,tone,h,items)=>({title,origin,tone,h,items,limit:0,maybe:[]});
const care=board('The skincare archive','shelf',15,1400,skinRows([[1,2,3,4,5,6,7],[8,9,10,11,12,13,32],[14,15,16,33,34,17],[18,19,20,21,22,23,24],[25,26,27,28,29,30,31]],1400,-4));
const ritual=board('Morning to midnight','ritual',0,1130,skinRows([[35,36,37,39],[40,41,42,38],[28,43,44,45]],1130,7));
const sun=board('Fifteen sun picks','shelf',2,1080,skinRows([[18,23,26,22,20],[21,28,27,24,19],[29,30,25,17,31]],1080,9));
const office=board('The IT bag','office',10,1210,[
  ['dell',248,208,405,-6],['reader',620,191,280,4],['spray',871,193,294,-3],
  ['pouch',229,515,360,4],['bose',642,513,321,-8],['bank',892,533,197,4],
  ['cord',123,793,172,-8],['lead',312,792,169,6],['wire',494,793,164,-4],['wired',699,788,172,9],['carton',894,769,167,-5],
  ['wire',128,980,151,-4],['cord',317,981,151,4],['lead',495,981,151,-7],['wipes',697,965,165,-3],
  ...col(['rotring','pencil','gs','gsmp'],865,923,58,172,90),
  ['dongle',88,1122,99,-3],['ether',208,1122,133,90],['lan',345,1122,133,90],
  ...[474,553,632,711].map((x,i)=>['stick',x,1128,93,i%2?8:-2])
]);
const tech=board('On call','tech',5,1050,[
 ['rush',269,303,496,-6],['mb',725,207,402,6],['hpz',729,541,394,-6],
 ['qc',197,799,294,-10],['ray',429,648,208,9],['edge',451,838,188,4],
 ['casio',609,845,231,8],['belt',842,852,226,-3],['beam',724,389,137,-3],
 ['keys',206,488,120,-15],['badge',365,442,142,8]
]);
const forever=board('The forever kitchen','kitchen',1,1340,[
 ['mixer',203,226,336,-4],['blend',495,224,367,3],['brew',799,224,330,-3],
 ['cerise',151,532,257,-9],['oyster',498,537,350,5],['stock',835,535,260,-5],
 ['braise',174,761,308,-8],['ironpan',505,763,292,12],['saute',822,769,278,-10],
 ['steelpan',187,987,299,5],['grinder',442,976,199,-7],['toaster',676,968,229,4],['pop',901,966,149,5],
 ['cup',114,1207,185,-6],['flask',246,1192,222,4],['strain',377,1182,211,87],
 ['santoku',505,1194,223,87],['tongs',604,1190,223,87],['opener',706,1190,206,87],['peel',806,1187,181,87],['spatula',906,1191,226,87]
]);
const original=board('Six for the kitchen','kitchen',14,988,[
 ['mixer',242,259,432,-6],['blend',721,280,465,7],['cerise',748,681,297,-8],
 ['oyster',263,653,418,6],['ironpan',340,874,385,3],['santoku',746,889,326,-6]
]);
const small=board('Small kitchen keepers','cheap',9,950,[
 ['brew',207,266,420,2],['cup',509,264,395,-8],['flask',796,258,423,8],
 ...['opener','peel','strain','tongs','spatula'].map((k,i)=>[k,92+i*140,712,329,86]),['pop',857,706,207,4]
]);
const color=board('The lip drawer',null,4,1020,[
 ...['lip0','lip1','lip2','lip3'].flatMap((k,i)=>[[k,162+i*225,237,370,18],['~'+k+'0',133+i*225,487,178,-14]]),
 ...['tint0','tint1','tint2','tint3','rare0','rare2'].map((k,i)=>[k,111+i*157,765,355,-7])
]);
delete color.origin;
export const community=[ritual,office,forever,color,care,tech,sun,original,small];
export function originSources(b){
  if(!b.origin||!source[b.origin])return [];
  const ids=new Set([b.origin]);
  if(b.origin==='kitchen'&&b.items.some(r=>product.get(r[0])?.ref==='cheap'))ids.add('cheap');
  return [...ids].map(i=>source[i]);
}
