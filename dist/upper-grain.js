// Side, top and end projections share model-space lengths. A sheared
// side projection can collapse to a line where the vamp curves under
// the laces. Weight the three planes by the unrotated normal instead.
export function grainAt(tile,x,y,z,nx,ny,nz){
  const i=Math.floor(x*3.5)&255,j=Math.floor(y*3.5)&255,k=Math.floor(z*3.5)&255;
  const a=nx*nx*nx*nx,b=ny*ny*ny*ny,c=nz*nz*nz*nz;
  return (a*tile[j*256+k]+b*tile[k*256+i]+c*tile[j*256+i])/Math.max(1e-6,a+b+c);
}

// Quarter seam height in the 872-unit fit, measured per exposure.
export const seamLevel={black:804,briar:785,copper:775};
// The light row dips roughly 16 units between the crest and final stitch.
export const quarterThread=(y,x)=>y+.002*(x-690)**2;;
