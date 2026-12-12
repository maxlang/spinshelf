// Process one 1200px reference at a time. Source order, orientation and
// landmarks belong to the 8111 gallery, not to a general segmentation model.
export function newFit(){return {plan:[],instep:[],colors:[]};}
export function measureIron(fit,index,pixels,channels){
  const size=1200;
  if((channels!==3&&channels!==4)||pixels.length!==size*size*channels)throw Error('Unexpected source dimensions');
  if(index===0){
    const landmarks=[520,550,590,640,690,740,770,800,850,880,910,950,980,1000,1020,1040];
    fit.instep=landmarks.map(x=>{
      let y=390;
      while(y<930&&pixels[channels*(size*y+x)+1]>164)y++;
      return [x,y];
    });
    if(fit.instep.some(([,y])=>y>=930))throw Error('Profile image changed');
  }
  if(index===4){
    const outline=[];
    for(let y=117;y<=1079;y+=2){
      let a=0,b=size-1;
      const row=y*size*channels+1;
      while(a<b&&pixels[row+a*channels]>=184)a++;
      while(b>a&&pixels[row+b*channels]>=184)b--;
      if(b>a)outline.push([y,a,b]);
    }
    if(outline.length<476||outline[150][1]>430)throw Error('Outsole image changed');
    fit.plan=outline.filter(([y])=>y<136||y>1061||y%16===5);
  }
  // Exact channel medians without keeping or sorting the sample arrays.
  const bins=new Uint32Array(3*256);
  let count=0;
  for(let p=0;p<pixels.length;p+=17*channels){
    const r=pixels[p],g=pixels[p+1],b=pixels[p+2];
    if(g<25||r<g+20||g<b+4||r>180)continue;
    bins[r]++;bins[g+256]++;bins[b+512]++;count++;
  }
  if(!count)throw Error('No leather samples');
  fit.colors[index]=[0,256,512].map(base=>{
    let left=count>>1;
    for(let j=0;j<256;j++)if((left-=bins[base+j])<0)return j;
  });
}
