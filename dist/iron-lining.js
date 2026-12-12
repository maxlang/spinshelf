// This part of the tongue photo also shows the inside of the heel.
// Its small crop fits in unused space above the toe in the front texture.
// The photo is from an angle. Follow the top and bottom of the leather
// band, and fade before the near side and tongue obscure the lining.
import {taper} from './iron-heel.js';
export const liningPatch={x:220,y:260,w:160,h:100,u:192,v:8};
// Tags 9–13 store positions on the lining. Keep the same fallback
// colors on both sides of the crop, even without a network connection.
export const LINING=9;
export const liningColors=[[116,63,43],[142,82,52],[159,94,61],[138,78,48],
  [101,55,36],[75,37,29],[113,63,36],[105,57,35],[17,10,8]];
export function liningSample(x,z,row){
  if(row<3||row>7||x>347)return;
  const s=z+17;
  const lateral=Math.max(-41,Math.min(69,-s*.93));
  const u=288+lateral+[0,0,0,0,0,2,4,4][row];
  const rise=(lateral<0?.008:.004)*lateral*lateral-.075*lateral;
  const v=Math.min(351,[0,0,0,278,280,320,344,351][row]+rise);
  const strength=(1-taper(29,40,s))*(1-taper(50,74,-s))*(1-taper(276,309,x));
  const alpha=[0,0,0,0,.47,.91,.64,0][row]*strength;
  return {id:LINING,row,u:Math.round(u)-liningPatch.x,v:Math.round(v)-liningPatch.y,alpha};
}
