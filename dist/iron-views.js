// Camera yaw, tilt and the center of the close-up in fitted boot units.
// Last value is the horizontal magnification in the comparison.
export const closeups=[
  ['hardware',2.16,.31,536,550,-68,2.44],
  ['braid',1.87,.53,656,681,-21,2.72],
  ['stitches',1.98,.30,875,821,-37,1.98],
  ['quarter-seam',2.77,.09,569,793,-104,2.18]
];

export function aim(pose,size){
  const [,yaw,pitch,X,Y,Z]=pose;
  const ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(pitch),st=Math.sin(pitch);
  const x=(642-X)/550,y=(Y-703)/550,z=Z/550,d=ca*z-sa*x;
  const k=size/(1+.059*sa*sa)/(1-.177*(d*ct-y*st));
  return {x:-k*(ca*x+sa*z),y:-k*(ct*y+st*d)};
}

// A tall phone can frame a full-width detail at only 1.2×. The chosen
// detail and orientation determine the photograph until the zoom resets.
export function inspecting(pose,zoom,yaw,pitch){
  return !!pose&&zoom>1&&Math.cos(yaw-pose[1])>.92&&Math.abs(pitch-pose[2])<.32;
}
