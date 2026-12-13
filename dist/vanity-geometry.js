// Procedural solids for the Spinshelf makeup studies in tools/beauty/render.py.
// x right, y up and z towards the user. Curved lettering shares surface UVs.
// Every product has a back, an underside, and a continuous silhouette at any yaw.
const TAU=2*Math.PI;
const keys=new Set(['lip','rare','balm','tint','cloud','eye','glow','lash']);
const vessels=new Set(['tube','pump','bottle','jar','dropper','mist','milk']);
export const canSpin=p=>Boolean(p&&(keys.has(p.id)&&p.hues?.length||vessels.has(p.vessel?.shape)));
export const naturalPose=p=>({lip:[9,11],rare:[8,9],balm:[10,25],tint:[5,6],cloud:[5,6],eye:[3,65],glow:[19,43],lash:[7,6]})[p.id]||
  (p.vessel?.shape==='jar'?[11,19]:[6,8]);
function color(c,def='f3e9df'){
  const s=String(c||'').replace('#','');
  const v=parseInt(/^[\da-f]{6}$/i.test(s)?s:def,16);
  return [v>>16,(v>>8)&255,v&255];
}
function hex(c){return '#'+color(c).map(v=>v.toString(16).padStart(2,'0')).join('')}

// Labels are a small, reusable patch of ink. Local U in [-0.5,0.5] is
// measured in turns, avoiding a seam on the visible face of the package.
function label(canvas,span,bottom,top,aspect,paint){
  if(!canvas)return null;
  const w=Math.max(64,Math.round(540*Math.min(1,1.7/aspect))),h=Math.round(w*aspect);
  const c=canvas(w,h),g=c.getContext('2d');
  g.textAlign='center';g.textBaseline='middle';
  const line=(text,x,y,size,font='700 Arial, "Liberation Sans", sans-serif',fill='#252023',angle=0,width=.91)=>{
    g.save();g.translate(x*w,y*h);g.rotate(angle);
    const pos=font.indexOf(' ',font.search(/\d/))+1,suffix=font.slice(pos);
    g.font=font.slice(0,pos)+(w*size)+'px '+suffix;
    g.fillStyle=fill;
    g.fillText(String(text),0,0,(angle?h:w)*width);g.restore();
  };
  paint(line,g,w,h);
  const pixels=g.getImageData(0,0,w,h).data;
  c.width=1;c.height=1;
  return {w,h,pixels,span,bottom,top};
}
const serif='500 Georgia, "Liberation Serif", "Times New Roman", serif';
const sans='700 Arial, "Liberation Sans", sans-serif';
const roman='400 Arial, "Liberation Sans", sans-serif';
const ital='italic 700 Arial, "Liberation Sans", sans-serif';

const S=9;
export function buildVanity(p,canvas){
  if(!canSpin(p))throw Error('No 3D study for this product');
  const vertices=[],faces=[],materials=[];
  // Material response categories are metal fraction, glossy coat and fine grain.
  const mat=(c,metal=0,gloss=.35,grain=0,print=null)=>{
    materials.push({rgb:color(c),metal,gloss,grain,print});
    return materials.length-1;
  };
  const print=(...options)=>label(canvas,...options);
  const gold=mat('ecc379',.98,.93,.012),pale=mat('f1d098',.82,.54,.016);
  const white=mat('f5f1ee',.01,.21),black=mat('191719',.01,.2),base=mat('342023',.18,.54);
  const ivory=mat('efd6ca',.03,.52),silver=mat('ddd8d6',.96,.76);
  const hue=p.hues?.[0];
  const point=(x,y,z,nx,ny,nz,u,v,d)=>{
    const n=1/(Math.hypot(nx,ny,nz)||1);
    const index=vertices.length/S;
    vertices.push(x,y,z,nx*n,ny*n,nz*n,u,v,d);return index;
  };
  const join=(a,b,steps,m)=>{
    for(let i=0;i<steps;i++){
      faces.push(a+i,a+i+1,b+i,m,b+i,a+i+1,b+i+1,m);
    }
  };
  // Ring fields are radius, elevation, optional depth, cut slope and occlusion.
  // Splitting the end caps keeps the sides round and the tops dead flat.
  function turn(rings,m,x0=0,z0=0,steps=88){
    const last=rings.length-1;
    let prev=-1;
    for(let j=-1;j<=last+1;j++){
      const cap=j<0?-1:j>last?1:0;
      const n=Math.min(last,Math.max(0,j)),row=rings[n];
      const [radius,y,depth=radius,slope=0,ao=1]=row;
      const first=vertices.length/S;
      for(let i=0;i<=steps;i++){
        const u=i/steps-.5,theta=u*TAU,sa=Math.sin(theta),ca=Math.cos(theta);
        const x=sa*radius,z=ca*depth,ey=y+x*slope;
        if(cap){
          if(cap<0&&materials[m].under)point(x0+x,ey,z0+z,0,-1,0,x/(radius*2),z/(depth*2),ao);
          else point(x0+x,ey,z0+z,-slope*cap,cap,0,u,ey,ao);
          continue;
        }
        // Unit tangents from both adjacent segments preserve small bevels
        // without introducing a broad bend in the main cylinder.
        let rx=0,ry=0,rz=0;
        for(let k=n-1;k<=n+1;k+=2){
          if(k<0||k>last)continue;
          const other=rings[k],ox=sa*other[0];
          const dx=ox-x,dy=other[1]+ox*(other[3]||0)-ey,dz=ca*(other[2]??other[0])-z;
          const f=(k-n)/(Math.hypot(dx,dy,dz)||1);
          rx+=f*dx;ry+=f*dy;rz+=f*dz;
        }
        const tx=ca*radius,ty=slope*tx,tz=-sa*depth;
        point(x0+x,ey,z0+z,ty*rz-tz*ry,tz*rx-tx*rz,tx*ry-ty*rx,u,ey,ao);
      }
      if(cap){
        for(let k=1;k<steps-1;k++){
          if(cap>0)faces.push(first,first+k,first+k+1,m);
          else faces.push(first,first+k+1,first+k,m);
        }
      }else{
        if(prev>=0)join(prev,first,steps,m);
        prev=first;
      }
    }
  }
  function tube(radius,y0,y1,m,bevel=.024,x=0,z=0,ao=1,steps=88){
    const f=Math.min(bevel,(y1-y0)*.49,radius*.6);
    turn([[radius-f,y0,undefined,0,ao],[radius-.3*f,y0+.29*f,undefined,0,ao],
      [radius-.038*f,y0+.73*f,undefined,0,ao],[radius,y0+f,undefined,0,ao],[radius,y1-f],
      [radius-.038*f,y1-.73*f],[radius-.3*f,y1-.29*f],[radius-f,y1]],m,x,z,steps);
  }
  // Rounded rectangular prism, with bevels around its two planar faces.
  function box(x,y,z,w,h,d,r,m){
    const segments=7,n=4*(segments+1);
    const f=Math.min(.91*r,w*.49,h*.49,d*.49);
    let prev=-1;
    for(const [lift,bevel,ny,cap] of [
      [-h/2,f,-1,-1],[-h/2,f,-1,0],[-h/2+.28*f,.28*f,-.72,0],[-h/2+f,0,0,0],
      [h/2-f,0,0,0],[h/2-.28*f,.28*f,.72,0],[h/2,f,1,0],[h/2,f,1,1]
    ]){
      const start=vertices.length/S;
      for(let i=0;i<=n;i++){
        const corner=Math.floor((i%n)/(segments+1));
        const t=(corner+(i%n)%(segments+1)/segments)*Math.PI/2;
        const s=Math.sin(t),c=Math.cos(t),v=Math.sqrt(1-ny*ny);
        const px=(corner<=1?1:-1)*(w*.5-r)+(r-bevel)*s;
        const pz=(corner===0||corner===3?1:-1)*(d*.5-r)+(r-bevel)*c;
        point(x+px,y+lift,z+pz,s*v,ny,c*v,c>.9?px/w:1,y+lift,1);
      }
      if(cap){
        for(let i=1;i<n-1;i++){
          if(cap<0)faces.push(start,start+i+1,start+i,m);
          else faces.push(start,start+i,start+i+1,m);
        }
      }else{
        if(prev>=0)join(prev,start,n,m);
        prev=start;
      }
    }
  }
  function sphere(x,y,z,r,m){
    const rows=[];
    for(let k=0;k<=38;k++){
      const a=(k/38-.5)*Math.PI;
      rows.push([Math.max(.001,r*Math.cos(a)),y+r*Math.sin(a)]);
    }
    turn(rows,m,x,z);
  }
  function hinge(start,t,dy,dz){
    const c=Math.cos(t),s=Math.sin(t);
    for(let i=start;i<vertices.length;i+=S){
      const y=vertices[i+1],z=vertices[i+2],ny=vertices[i+4],nz=vertices[i+5];
      vertices[i+1]=dy+y*c-z*s;vertices[i+2]=dz+y*s+z*c;
      vertices[i+4]=ny*c-nz*s;vertices[i+5]=ny*s+nz*c;
    }
  }
  function foot(r,x=0,z=0,y=0){
    tube(r,y-.013,y+.01,base,.004,x,z);
    const paint=hue||'b38259';
    const ink=color(paint).reduce((a,b)=>a+b,0)>490?'#1e1a17':'#fff7e6';
    const seal=print(1,-.5,.5,1,(t,g,w,h)=>{
      t(p.brand,.5,.324,.104,sans,ink,0,.673);
      g.strokeStyle=ink;g.lineWidth=w*.006;g.beginPath();g.arc(w*.5,h*.5,w*.435,0,TAU);g.stroke();
      g.fillStyle=ink;g.fillRect(w*.422,h*.44,w*.156,h*.006);
      t(p.finish,.5,.585,.115,serif,ink,0,.755);
    });
    const m=mat(paint,.063,.21,0,seal);materials[m].under=true;
    tube(r*.89,y-.02,y-.01,m,.003,x,z);
  }
  function squeeze(body,cap,main,crimp,band=false){
    tube(.539,0,1.021,cap,.072);
    tube(.477,1.014,1.083,base,.018);
    tube(.529,1.069,1.125,cap,.018,0,0,.83);
    turn([[.494,1.11],[.558,1.146],[.566,1.19],[.571,1.64,.55],[.642,2.51,.462],[.72,3.48,.319],
      [.794,4.35,.128],[.807,4.56,.045],[.807,4.69,.043]],main);
    if(band)turn([[.561,1.153],[.568,1.19],[.571,1.50,.561]],body);
    box(0,4.64,0,1.62,.16,.094,.018,crimp);
    // Raised seams in the flattened heat seal.
    for(let i=-22;i<=22;i++)tube(.008,4.59,4.691,crimp,.002,.034*i,.046,1,5);
  }
  function mascara(){
    const label=print(.37,.86,4.88,4.7,t=>t('Glossier.',.47,.5,.83,ital,'#282022',Math.PI/2));
    const resin=mat('f8bfca',.05,.52,0,label),petal=mat('f8bfca',.05,.52);
    tube(.353,0,5.1,resin,.086,-.443);
    tube(.279,5.059,5.422,petal,.026,-.443);
    for(let j=0;j<3;j++)tube(.32,5.165+.083*j,5.21+.083*j,petal,.018,-.443);
    // Recessed wiper at the mouth of the tube.
    turn([[.29,5.415],[.292,5.448],[.282,5.462],[.213,5.462],[.204,5.452],[.203,5.40]],black,-.443);
    tube(.35,.25,3.18,petal,.08,.432);
    tube(.278,3.16,3.235,black,.028,.432);
    tube(.085,3.23,5.5,black,.013,.432);
    tube(.063,5.49,6.84,black,.035,.432);
    const bristles=mat('1c1718',.03,.11,.33);
    for(let j=0;j<47;j++){
      const y=5.45+j*.029,r=.174-.03*(j/47)-.051*(j/47)**6;
      turn([[.066,y],[r,y+.008],[.065,y+.02]],bristles,.432,0,22);
    }
  }
  function palette(){
    const label=print(.13,-.157,.157,.44,t=>t('e.l.f.',.5,.5,.32,roman));
    box(0,0,0,4.96,.43,1.97,.092,mat('faf7f5',0,.31,0,label));
    box(0,.185,0,4.87,.11,1.88,.036,mat('d9d0c9',.26,.3));
    box(0,.235,0,4.785,.08,1.80,.026,white);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*1.142,shimmer=j===1||j===2;
      box(x,.277,0,1.071,.061,1.617,.031,silver);
      box(x,.307,0,1.01,.064,1.554,.031,mat(p.hues[j],shimmer?.16:0,shimmer?.27:.05,shimmer?.88:.42));
    }
    for(const x of [-1.47,1.47])box(x,.134,-.995,.95,.166,.118,.036,white);
  }
  function compact(){
    tube(1.639,-.065,.46,ivory,.201);foot(.919,0,0,-.065);
    tube(1.587,.444,.525,pale,.036);
    tube(1.523,.49,.558,ivory,.031);
    tube(1.37,.518,.575,mat('a28270',.34,.34),.026);
    turn([[1.337,.55,undefined,0,.67],[1.326,.611,undefined,0,.90],[1.25,.679],[1,.725],[.5,.764],[.08,.78]],
         mat(hue,.17,.32,.82));
    box(0,.453,-1.484,.966,.275,.232,.079,ivory);
    const start=vertices.length;
    tube(1.62,-.241,.17,ivory,.19);
    tube(1.54,.153,.207,pale,.027);
    tube(1.495,.193,.243,ivory,.015);
    const mirror=mat('d2d5db',.76,.81);
    materials[mirror].mirror=true;
    tube(1.425,.243,.26,mirror,.007);
    const a=48*Math.PI/180;
    hinge(start,a,.471+1.482*Math.sin(a),-1.53-1.482*Math.cos(a));
  }
  if(p.id==='lip'){
    const label=print(.344,.98,1.69,.57,t=>t('M E R I T',.5,.5,.183,serif));
    tube(.544,0,.09,base);
    tube(.574,.08,1.84,mat('c58c55',.89,.75,.019,label),.07);
    tube(.54,1.837,1.88,base,.008);
    tube(.516,1.877,1.99,gold,.012);
    tube(.46,1.985,3.14,pale,.014);
    tube(.46,3.133,3.205,gold,.012);
    tube(.404,3.19,3.207,base,.003);
    foot(.423);
    turn([[.357,3.2,undefined,0,.61],[.353,3.287,undefined,0,.93],[.353,3.52],[.35,3.75],
      [.342,4.12,undefined,.4],[.331,4.27,undefined,.77],[.311,4.39,undefined,.83],
      [.278,4.43,undefined,.83],[.154,4.455,undefined,.83],[.04,4.46,undefined,.83]],mat(hue,.035,.29,.24));
  }else if(p.id==='rare'){
    const label=print(.166,.228,2.054,2.68,t=>t('Rare Beauty',.5,.5,.407,serif,'#704327',Math.PI/2));
    tube(.638,0,.116,mat('c9a099',.22,.68),.044);
    turn([[.57,.026],[.644,.064],[.652,.112],[.652,2.12],[.647,2.18],[.61,2.223],[.52,2.241]],mat(hue,.045,.34,.035,label));
    tube(.491,2.227,2.298,pale,.011);
    tube(.649,2.28,3.64,mat('f2ded0',.1,.52),.085);
    tube(.649,2.282,2.332,gold,.015);
    tube(.231,3.61,3.71,pale,.04);
    sphere(0,4.117,0,.514,gold);foot(.475);
  }else if(p.id==='balm'){
    const label=print(.342,.18,.833,.254,t=>t('M E R I T',.5,.52,.162,serif));
    tube(1.21,0,.221,mat('b7a191',.56,.55),.09);
    tube(1.25,.09,.89,mat('edc074',.93,.83,0,label),.069);
    tube(1.219,.88,.942,black,.02);
    tube(1.165,.918,1.048,pale,.045);
    tube(1.11,1,1.11,gold,.035);
    const rows=[[1.04,1.069,undefined,0,.64]];
    for(let i=0;i<32;i++)rows.push([1.04*Math.cos(i*Math.PI/64),1.098+.74*Math.sin(i*Math.PI/64)]);
    turn(rows,mat(hue,.012,.44,.104));foot(.92);
  }else if(p.id==='cloud'||p.id==='tint'){
    const cloud=p.id==='cloud',body=mat(hue,.012,.35,.026);
    const label=cloud?print(.35,1.708,2.74,.742,t=>{
      t('Glossier.',.5,.682,.188,ital);t('cloud paint',.5,.32,.129,roman);
    }):print(.26,1.53,4.22,2.42,t=>t('rhode',.46,.5,.705,sans,'#fff9fa',Math.PI/2));
    squeeze(body,body,mat(cloud?'faf8f8':hue,.012,.324,.026,label),body,cloud);
  }else if(p.id==='lash')mascara();
  else if(p.id==='eye')palette();
  else if(p.id==='glow')compact();
  else buildVessel();

  function buildVessel(){
    const v=p.vessel,kind=v.shape;
    const body=hex(v.body||'f1ecdf'),cap=hex(v.cap||'f6f2ed'),ink=hex(v.ink||'243b39'),accent=hex(v.accent||v.ink||'587066');
    const lid=mat(cap,.052,.332,.014),rim=mat(accent,.176,.42,.015),frost=mat(body,.056,.38,.021);
    const description=String(p.name||'').trim(),brand=String(p.brand||'').trim();
    const lines=[];
    for(const word of description.split(/\s+/)){
      if(!lines.length||lines.at(-1).length+word.length>15&&lines.length<3)lines.push(word);
      else lines[lines.length-1]+=' '+word;
    }
    const logo=(lo,hi,r,span=.337,aspect=(hi-lo)/(TAU*r*span))=>
      print(span,lo,hi,aspect,(text,g,w,h)=>{
        const jar=kind==='jar',short=aspect<.96;
        if(jar){
          text(brand,.5,.249,.097,sans,ink,0,.89);
          text(description,.5,.761,.064,roman,ink,0,.87);
          g.fillStyle=accent;g.fillRect(w*.37,h*.525,w*.26,h*.017);return;
        }
        const elegant=kind==='dropper'||kind==='milk'||kind==='pump';
        text(brand,.5,short?.135:.142,short?.132:.166,elegant?serif:sans,ink);
        g.fillStyle=accent;
        g.fillRect(w*.384,h*.296,w*.232,Math.max(2,w*.01));
        const lead=Math.min(.154/aspect,.115);
        lines.forEach((s,i)=>text(s,.5,.56+(i-(lines.length-1)/2)*lead,Math.min(.099,.088*aspect),sans,ink));
        if(v.volume)text(v.volume,.5,.891,Math.min(.077,.08*aspect),roman,ink);
      });
    function shell(r0,d,y0,y1,f,label,metal=.032){
      const lo=y0,hi=y1;
      const fill=mat(body,metal,.347,.031,label);
      const bevel=(e,sign)=>Array.from({length:7},(_,k)=>{
        const t=k/6*Math.PI*.5,a=f*(1-Math.sin(t));
        return [r0-a,e+sign*f*(1-Math.cos(t)),d-a,0,sign<0?.933+.067*k/6:1];
      });
      turn([...bevel(lo,1),...bevel(hi,-1).reverse()],fill);
    }
    if(kind==='tube'){
      const front=mat(body,.026,.31,.013,logo(1.51,4.21,.669,.373));
      squeeze(front,lid,front,frost);return;
    }
    if(kind==='jar'){
      tube(1.213,0,.138,rim,.067);
      shell(1.263,1.263,.037,1.038,.142,logo(.171,.932,1.263,.351));
      tube(1.181,1.01,1.082,rim,.017,0,0,.74);
      tube(1.261,1.071,1.616,lid,.101);
      tube(1.252,1.108,1.149,lid,.017);
      return;
    }
    if(kind==='milk'){
      shell(1.071,.59,0,3.1,.358,logo(.337,2.788,1.071,.371));
      turn([[.656,3.01,.27],[.656,3.114,.281],[.611,3.141,.293]],rim);
      turn([[.788,3.111,.39],[.85,3.13,.444],[.87,3.151,.453],[.875,3.179,.455],
        [.867,3.902,.458],[.857,3.951,.455],[.821,3.995,.433],[.776,4.02,.42],[.656,4.033,.36]],lid);
      return;
    }
    if(kind==='dropper'){
      tube(.719,0,.164,rim,.048);
      shell(.743,.743,.068,2.63,.297,logo(.281,2.23,.743,.361));
      tube(.427,2.566,2.73,rim,.022);
      tube(.472,2.703,3.337,lid,.081);
      tube(.473,2.755,2.792,rim,.012);
      tube(.254,3.321,3.373,rim,.019,0,0,.79);
      turn([[.224,3.344],[.227,3.815],[.21,3.988],[.175,4.086],[.11,4.145],[.04,4.168]],mat(cap,0,.11,.038));
      return;
    }
    const mist=kind==='mist',pump=kind==='pump';
    const r=mist?.614:pump?.805:.732,h=mist?3.854:pump?3.731:3.948;
    tube(r-.042,0,.161,rim,.051);
    shell(r,r,.043,h,mist?.138:.29,logo(.388,h-.511,r,.343));
    if(pump||mist){
      const collar=mist?.509:.483;
      tube(collar*.97,h-.051,h+.081,rim,.021,0,0,.78);
      tube(collar,h+.054,h+.452,lid,.051);
      tube(collar+.002,h+.115,h+.146,rim,.011);
      tube(.229,h+.413,h+.706,lid,.033,0,0,.69);
      if(mist){
        tube(.311,h+.605,h+1.243,lid,.079);
        const start=vertices.length;
        tube(.077,0,.039,mat(ink,.074,.52),.018);
        tube(.025,.038,.044,black,.006);
        hinge(start,Math.PI*.5,h+.994,.282);
        tube(.473,h+.427,h+.469,rim,.014);
        const sleeve=mat(cap,.231,.448);
        tube(.506,h+.456,h+1.353,sleeve,.073);
        tube(.473,h+1.338,h+1.354,lid,.013);
      }else{
        tube(.397,h+.672,h+.954,lid,.09);
        box(.398,h+.831,0,1.29,.216,.444,.102,lid);
        tube(.094,h+.677,h+.767,lid,.018,.952);
        tube(.044,h+.668,h+.687,mat(ink,.04,.1),.003,.952);
      }
    }else{
      tube(.506,h-.04,h+.061,rim,.024);
      tube(.549,h+.044,h+.867,lid,.063);
      tube(.549,h+.115,h+.134,lid,.004);
    }
  }
  const v=new Float32Array(vertices);
  // A fixed orbit center keeps motion predictable across every angle.
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<v.length;i+=S)for(let j=0;j<3;j++){
    lo[j]=Math.min(lo[j],v[i+j]);hi[j]=Math.max(hi[j],v[i+j]);
  }
  const center=lo.map((t,j)=>(t+hi[j])*.5);
  let extent=0;
  for(let i=0;i<v.length;i+=S){
    for(let j=0;j<3;j++)v[i+j]-=center[j];
    extent=Math.max(extent,Math.hypot(v[i],v[i+1],v[i+2]));
  }
  return {v,i:new Uint32Array(faces),materials,extent};
}
