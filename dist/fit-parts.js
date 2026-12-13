// Smooth controls on the v25 last. Center and radius are in boot coordinates
// (+x toward toe, +y toward ground). Controls describe displacements of the
// shared material volume, so an eyelet and its supporting lap move together.
export const handles=[
  // part, center x/y/z, support radii, preferred x/y/z deviation
  ['Collar',304,473,-20,79,95,135,10,10,7],
  ['Collar',448,482,-8,99,77,127,10,7,8],
  ['Tongue',528,426,-4,73,49,65,11,10,14],
  ['Tongue',537,437,42,48,44,41,8,10,12],
  ['Tongue',526,440,-51,53,46,41,8,10,12],
  ['Quarter',281,594,-20,76,99,156,12,8,7],
  ['Quarter',383,699,77,110,128,78,7,7,8],
  ['Quarter',383,699,-111,110,128,78,7,7,8],
  ['Counter',260,808,-20,74,82,125,12,6,6],
  ['Heel',271,933,-18,76,82,147,8,5,5],
  ['Heel',438,938,-16,64,82,147,7,4,4],
  ['Arch',540,887,0,89,70,136,6,8,5],
  ['Welt',706,931,2,100,54,152,6,7,6],
  ['Welt',859,928,5,118,51,151,6,7,6],
  ['Welt',1005,900,8,79,49,125,7,7,6],
  ['Toe box',1035,846,28,73,52,95,11,13,8],
  ['Toe box',972,801,-20,86,72,114,12,10,8],
  ['Vamp',841,784,-5,69,61,108,8,13,7],
  ['Vamp',782,748,-5,71,64,47,7,11,6],
  ['Vamp',727,703,-5,68,53,53,7,8,6],
  ...[-1,1].flatMap(side=>[
    ['Hooks',537,525,-9+side*60,52,46,51,7,8,8],
    ['Hooks',570,592,-9+side*58,50,45,50,7,8,8],
    ['Hooks',608,630,-9+side*60,46,45,46,6,7,7],
    ['Eyelets',638,666,-9+side*60,45,40,50,6,7,7],
    ['Eyelets',686,699,-9+side*63,43,43,50,6,7,7],
    ['Eyelets',729,718,-9+side*72,42,44,51,6,7,7],
    ['Eyelets',772,742,-9+side*83,42,46,51,6,7,7],
    ['Quarter',685,800,-5+side*113,96,67,60,8,9,6],
    ['Toe box',962,846,4+side*111,95,70,85,9,11,9]
  ])
];
// Keep the v25 backstay seam and its material fixed, with a C1 falloff
// across neighboring leather. The same mask is in the offline solver.
const unit=a=>Math.max(0,Math.min(1,a));
const cubic=a=>a*a*(3-2*a);
const derivative=a=>6*a*(1-a);
export function partWeights(x,y,z,out,offset=0){
  for(let j=0;j<handles.length;j++){
    const h=handles[j],r=((x-h[1])/h[4])**2+((y-h[2])/h[5])**2+((z-h[3])/h[6])**2;
    out[offset+j]=r>26?0:Math.exp(-.5*r);
  }
  return out;
}
export function applyParts(m,source,{weights,seats,tones,response}){
  const v=m.mesh.v;
  if(v.length!==source.length||v===source||!m.photoFit||weights.length!==handles.length*3)
    throw Error('Incompatible part coefficients');
  // Keep stitching, UV and grain in undeformed material coordinates.
  m.restShape=source;
  m.partResponse=tones?response:null;
  m.partTone=tones?new Float32Array(v.length/4):null;
  if(!weights.some(Boolean)&&!tones){v.set(source);return m;}
  const a=new Float64Array(handles.length);
  for(let p=0;p<v.length;p+=12){
    const x=642-550*source[p],y=703+550*source[p+1],z=550*source[p+2];
    partWeights(x,y,z,a);
    const rx=unit((458-x)/150),ry=unit((y-518)/106),rz=unit((912-y)/107);
    const mask=1-cubic(rx)*cubic(ry)*cubic(rz);
    const mx=derivative(rx)*cubic(ry)*cubic(rz)/150;
    const my=cubic(rx)*(cubic(ry)*derivative(rz)/107-derivative(ry)*cubic(rz)/106);
    let dx=0,dy=0,dz=0,A=1,B=0,C=0,D=0,E=1,F=0,G=0,H=0,I=1;
    for(let i=0;i<a.length;i++){
      const w=a[i];if(!w)continue;
      const h=handles[i],gx=(h[1]-x)/h[4]**2,gy=(h[2]-y)/h[5]**2,gz=(h[3]-z)/h[6]**2;
      const u=w*weights[3*i],b=w*weights[3*i+1],c=w*weights[3*i+2];
      dx+=u;dy+=b;dz+=c;
      A+=u*gx;B+=u*gy;C+=u*gz;
      D+=b*gx;E+=b*gy;F+=b*gz;
      G+=c*gx;H+=c*gy;I+=c*gz;
    }
    A=1+(A-1)*mask+dx*mx;B=B*mask+dx*my;C*=mask;
    D=D*mask+dy*mx;E=1+(E-1)*mask+dy*my;F*=mask;
    G=G*mask+dz*mx;H=H*mask+dz*my;I=1+(I-1)*mask;
    dx*=mask;dy*=mask;dz*=mask;
    if(tones){
      partWeights(x+dx,y+dy,z+dz,a);
      for(let k=0;k<3;k++){
        let t=0;
        for(let i=0;i<a.length;i++)t+=a[i]*tones[i*3+k];
        m.partTone[p/4+k]=mask*Math.max(-16,Math.min(20,t));
      }
    }
    v[p]=source[p]-dx/550;v[p+1]=source[p+1]+dy/550;v[p+2]=source[p+2]+dz/550;
    // Transform shading normals by the cofactor in last coordinates.
    const u=-source[p+3],b=source[p+4],c=source[p+5];
    const nx=u*(E*I-F*H)+b*(F*G-D*I)+c*(D*H-E*G);
    const ny=u*(C*H-B*I)+b*(A*I-C*G)+c*(B*G-A*H);
    const nz=u*(B*F-C*E)+b*(C*D-A*F)+c*(A*E-B*D);
    const length=Math.hypot(nx,ny,nz)||1;
    v[p+3]=-nx/length;v[p+4]=ny/length;v[p+5]=nz/length;
  }
  // After each solve, the offline contact probe finds the minimum extra
  // depth needed to keep every rim sample below the curved panel. Extend
  // the stem along its own axis, leaving the visible crown unchanged.
  if(seats){
    let j=0;
    for(let p=12;p<v.length;p+=12)if(v[p+9]===3&&v[p-3]===7){
      const depth=seats[j++];
      if(!depth)continue;
      const n=v[p+12*18+10]===0?18:32;
      const axis=[0,0,0];
      for(let i=p;i<p+12*n;i+=12)for(let k=0;k<3;k++)
        axis[k]+=v[i+12*n*3+k]-v[i+k];
      const factor=depth/(550*Math.hypot(...axis));
      for(let ring=0;ring<3;ring++)for(let i=0;i<n;i++)for(let k=0;k<3;k++)
        v[p+12*(ring*n+i)+k]-=axis[k]*factor*(1-ring/3);
    }
    if(j!==seats.length)throw Error('Check fitting topology');
  }
  return m;
}
