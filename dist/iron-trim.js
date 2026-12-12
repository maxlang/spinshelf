// Surface tags in the fitted mesh. The legacy range [-1,1] remains
// reserved for the two photographic projections.
export const CORD=2,NICKEL=3,THROAT=4,FACING=5,WELT=6,INSET=7;
// 9..13 store the 8111 heel lining. This tag keeps three diffuse
// color bytes and identifies only the exposed back of a tongue.
export const NAP=14;
export const fabric=(id,u,v)=>({id,u,v});
