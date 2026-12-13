import {upperViews} from './upper-views.js?v=24';
// Keep the originals, inspection gallery and material inputs together.
// SKU-specific geometry and photos never fall through to another boot.
import {gallery,rearView} from './iron-sources.js?v=8';
import {frame} from './black-frame.js';
import {series} from './series.js';
const smith=[
  ['scgnvtowyi','RW03345C_MUL_N1_0618'],['qbfq9xwbnd','RW03345C_MUL_N2_0618'],
  ['ijcbplpicv','RW03345C_MUL_N3_0618'],['zuuhvsgzhs','RW03345C_MUL_N4_0618'],
  ['zqaf3w9u6g','RW03345C_MUL_N6_0618'],['xljri6nz4u','RW08088_MUL_N7_3345_0123'],
  ['nyhavktikz','RW03345C_MUL_N8_0618'],['p3huk26qfo','RW03345C_MUL_N9_0123']
].map(([id,name])=>'https://embed.widencdn.net/img/redwing/'+id+'/1200x1200px/'+name+'.webp?keep=S&position=S&crop=no&color=F2F2F2');
// Preserve the near shoe and remove the neighboring boot and cast shadow.
// Coordinates are in the original 1200-square gallery. The front quarter
// is for comparison only and is excluded from fitting and texture inputs.
const profile={source:smith[0],box:[196,431,835,548],
  clip:'M185 421H1034V923Q897 980 723 972Q646 973 627 961Q517 933 439 933L439 958 426 962 426 977Q262 976 196 958Z'};
export const blackQuarter={source:smith[2],box:[191,431,694,543],roll:-.02,
  clip:'M178 420H417L450 495H480L477 511Q480 531 475 534L477 549L475 553Q486 564 481 579L487 590L489 601L496 624Q507 620 511 638L507 638L517 648Q525 643 532 659L528 660L548 681Q557 676 565 688L560 690L579 705Q588 697 598 709L594 711L608 718C628 707 655 748 660 772L708 798Q723 803 749 802C811 779 861 835 851 885L872 885L880 918Q814 940 735 952Q668 971 534 968Q448 964 416 949Q351 914 292 912L294 954Q208 950 190 935Z'};
const rearQuarter={source:smith[3],box:[115,431,739,546],roll:.025,scale:1.009,
  clip:'M104 420H784L785 500Q783 568 798 615C803 641 819 675 828 704C848 757 848 832 838 878L845 880L851 960Q790 983 585 970L585 928Q522 922 447 941C340 970 287 955 245 949Q152 928 118 893Z'};
const sole={source:smith[4],box:[408,118,375,985],polar:-1,polarYaw:Math.PI/2};
const poses=[
  {label:'Side',yaw:Math.PI-.01,pitch:-.057,crop:{...profile,scale:1.01}},
  {label:'Quarter',yaw:Math.PI-.705,pitch:.029,crop:blackQuarter},
  {label:'Back quarter',yaw:-.53,pitch:.036,crop:rearQuarter},
  {label:'Sole',pitch:-Math.PI/2,crop:sole}
];
const views=[
  ['facing',Math.PI/2,.32,767,743,-11,1.68,1.94],
  ['tongue',-1.584,.145,482,476,-16,2.27,2.76],
  ['hardware',2.22,.31,578,582,-61,2.24],
  ['braid',1.89,.49,677,695,-27,2.51],
  ['eyelet',2.57,.32,747,773,-87,2.15,2.45],
  ['quarter-seam',2.88,.079,625,815,-111,1.58],
  ['collar',1.5,.36,392,504,-20,1.55],
  ['toe',1.89,.29,947,825,-15,1.55]
];
// The second pair has different lace tension. The photo tour labels
// those stops and keeps them out of the fitting and material inputs.
const berlin='https://redwingberlin.com/en/products/blacksmith-3345?variant=58555422572926';
const references=[
  ['facing','Lower laces','Front',722,615,3.95],
  ['tongue','Back of tongue','Back',741,195,5.1]
].map(([view,title,angle,x,y,zoom],i)=>({
  view,title,credit:'Red Wing Berlin',link:berlin,pair:'Tied pair',
  source:'https://redwingberlin.com/cdn/shop/files/Red_Wing_3345_'+angle+'.jpg?v=1795520503',
  // The 2000 × 1125 original is contained in a square image port.
  focus:[smith.length+i,x/2000,.5+(y-562.5)/2000,zoom]
}));
const details=[['facing','Lower laces'],['tongue','Back of tongue'],['eyelet','Stitching'],['hardware','Hooks'],['toe','Toe leather']];
export const fits={
  iron:{id:'iron',sku:'8111',name:'Iron Ranger',gallery,rear:rearView,front:gallery[6],grain:gallery[7],
    photos:[[7,'Laces and hardware'],[2,'Toe and instep'],[5,'Leather and stitching'],[0,'Side profile'],
      [6,'Tongue and lining'],[3,'Back quarter'],[4,'Outsole'],[1,'On foot']]},
  black:{id:'black',sku:'3345',name:'Blacksmith',gallery:smith,poses,views:[...views,upperViews.back],
    details:[...details,['back-seam-detail','Rear quarter seam']],references,frame,inspectionPhoto,rear:smith[3],front:smith[7],grain:smith[5],
    photos:[[2,'Front quarter'],[0,'Side profile'],[3,'Back quarter'],[7,'Tongue and toe'],
      [6,'Hooks and laces'],[5,'Leather and stitching'],[4,'Outsole'],[1,'On foot']]}
};
export const hasFit=id=>Object.hasOwn(fits,id);

// One pair of foreground masks for the earlier Blacksmith studio layout.
// The registration differs slightly between the two exposures.
function seriesPoses({gallery,frame}){
  const {left,len,top,span,floor}=frame;
  const profile={source:gallery[0],box:[left-3,412,len+6,floor-408],
    clip:'M185 405H1060V889Q980 927 813 957Q737 969 648 955L498 923L448 923L448 956L436 956V969Q215 969 198 953Z'};
  const quarter={source:gallery[2],box:[162,409,734,558],roll:-.02,scale:1.014,
    clip:'M155 400H450L460 492L461 518L470 548L483 579L507 616L536 646L585 676Q619 690 649 737Q709 773 744 775C818 753 860 777 865 859L881 862L889 897Q805 923 710 942Q535 977 451 954C415 943 365 907 317 914L317 957Q220 960 159 940Z'};
  const rear={source:gallery[3],box:[80,431,750,552],roll:.025,scale:1.014,
    clip:'M77 425H763L761 500C760 572 775 623 794 677Q838 782 819 875L823 879V970Q788 985 554 974L554 933Q491 928 406 946Q307 975 217 947Q110 922 81 893Z'};
  const sole={source:gallery[4],box:[413,top-4,374,span+8],polar:-1,polarYaw:Math.PI/2};
  const copper=frame.sku==='3343';
  return [
    {label:'Side',yaw:Math.PI-(copper?.042:.076),pitch:copper?-.012:.001,crop:{...profile,scale:1.02}},
    {label:'Quarter',yaw:Math.PI-(copper?.781:.715),pitch:copper?.013:.029,crop:{...quarter,scale:copper?1.05:1.03}},
    {label:'Back quarter',yaw:-.568,pitch:-.012,crop:rear},
    {label:'Sole',pitch:-Math.PI/2,crop:sole}
  ];
}
for(const item of series){
  const {id,sku,gallery:g,frame,macro,extras}=item;
  const photos=[[2,'Front quarter'],[0,'Side profile'],[3,'Back quarter'],[6,extras[0]],
    [7,extras[1]],[5,'Leather and stitching'],[4,'Outsole'],[1,'On foot']];
  const inspectionPhoto=(key,close,yaw,pitch,zoom)=>{
    if(pitch<-.78)return [4,.5,.61,zoom>1.5?4.6:1.12];
    if(close){
      if(key==='toe')return [item.front,frame.vamp[0]/1200,frame.vamp[1]/1200,2.35];
      if(key==='quarter-seam')return [5,.5,.5,1];
      if(key==='eyelet'||key==='facing')return [2,.43,.61,3.9];
      if(macro!==null)return [macro,.5,.5,1];
      return [6,.48,.45,2.15];
    }
    if(pitch>.48)return [6,.5,.5,1.2];
    return Math.sin(yaw)<-.42?[3,.4,.59,1.48]:Math.abs(Math.sin(yaw))<.35?[0,.5,.56,1.16]:[2,.5,.5,1];
  };
  fits[id]={...item,name:'Blacksmith',poses:seriesPoses(item),views:views.filter(([key])=>key!=='tongue'),
    details:details.filter(([key])=>key!=='tongue'),photos,inspectionPhoto,rear:g[3],front:g[item.front],grain:g[5]};
}

// Centers for the detail gallery are fractions of the original photo,
// independent of viewport and of the isolated Photo snap crops.
export function inspectionPhoto(view,close,yaw,pitch,zoom){
  if(pitch<-.78)return [4,.5,.61,zoom>1.5?4.6:1.12];
  if(close){
    const study=references.find(r=>r.view===view);
    if(study)return study.focus;
    if(view==='hardware'||view==='braid')return [6,.52,.53,1.16];
    if(view==='eyelet')return [2,.402,.63,4.5];
    if(view==='collar')return [7,.27,.295,3.1];
    if(view==='back-seam-detail')return [3,.338,.686,3.55];
    if(view==='quarter-seam')return [0,.555,.707,3.6];
    if(view==='toe')return [7,.52,.685,2.68];
  }
  if(pitch>.48)return [7,.35,.49,1.37];
  if(Math.sin(yaw)<-.46)return [3,.60,.56,1.46];
  if(Math.abs(Math.sin(yaw))<.35)return [0,.5,.56,1.18];
  return [2,.5,.5,1];
}
