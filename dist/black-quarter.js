// Append this piece of the existing 3345 back-quarter exposure to its
// heel texture. The two islands are separated by unweighted vertices.
import {taper} from './iron-heel.js?v=17';
export const inset={x:242,y:698,w:320,h:224};
// Reserve the otherwise unused heel weight here on the upper only.
// The return under the leather, sole and welt can share these positions.
export const panelTag=254;
export const onPanel=(x,y,z)=>x>=450&&x<=868&&y>=660&&z>=3;
export function fitQuarter(rear,j,x,y,z){
  // Fixed gallery camera, 1200px native coordinates. Evaluate once in
  // boot space so the stitch positions stay fixed as the camera moves.
  const X=642-x,Y=y-703,h=.86280707*z+.50553334*X;
  const k=.902986/(1-.177/550*(.99935207*h-.03599222*Y));
  // The aligned crop starts at (115,431) and is placed at (27,154)
  // in the 1024px audit. Address pixel centers, as in the heel sampler.
  const u=471.912-.5+k*(.86280707*X-.50553334*z);
  const v=704.292-.5+.9999055*k*(.99935207*Y+.03599222*h);
  const edge=1-taper(280,329,u);
  rear[j]=taper(473,525,x)*(1-taper(795,819,x))*taper(29,59,z)*
    taper(743+27*edge,770+16*edge,v)*(1-taper(891,900,v))*
    taper(260,289,u)*(1-taper(505,540,u));
  rear[j+1]=Math.max(1,Math.min(inset.w-2,u-inset.x));
  rear[j+2]=640+Math.max(1,Math.min(inset.h-2,v-inset.y));
}
