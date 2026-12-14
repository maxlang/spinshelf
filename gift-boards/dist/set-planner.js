// One distinct product per slot. Pools are ordered by relevance, prices in cents.
// A repeat counts even if the last suggestion moved to a different slot.
function planMix(pools,picks=[],cap=0,previous=[]){
 const n=pools.length,seen=new Set(previous.filter(Boolean)),budget=cap||Number.MAX_SAFE_INTEGER
 const fail=(reason,minimum=0)=>({ids:[],cost:0,possible:false,minimum,reason})
 if(!n||n>6)return fail('empty')
 const eligible=id=>{
  const p=byId(id)
  return p&&p.available!==false&&!/back.?order|out.?of.?stock|sold.?out|unavailable|discontinued/i.test(p.availability)
 }
 const ordered=pools.map((pool,i)=>{
  if(picks[i])return byId(picks[i])?[picks[i]]:[]
  const ids=[...new Set(pool)].filter(eligible)
  // Start after the last suggestion so repeated requests cycle through the list.
  const start=ids.indexOf(previous[i])+1
  return ids.slice(start).concat(ids.slice(0,start))
 })
 if(ordered.some(row=>!row.length))return fail('empty')
 const rows=ordered.map(ids=>ids.map((id,rank)=>({id,rank,price:cents(id),repeat:+seen.has(id)}))
  .sort((a,b)=>a.price-b.price))
 const width=Math.min(n,seen.size)+1,states=1<<n
 const dp=new Float64Array(width*states)
 // Minimum possible spend for each repeat count, within per-slot rank limits.
 function costs(limits){
  const products=new Map()
  for(let i=0;i<n;i++){
   // At most n-1 cheaper options can be taken by other slots. Keeping n
   // of each kind (new or repeated) is enough, even for identical pools.
   const kept=[0,0]
   for(const option of rows[i]){
    const {id,price,repeat,rank}=option
    if(rank>limits[i]||kept[repeat]>=n)continue
    kept[repeat]++
    if(!products.has(id))products.set(id,{price,repeat,slots:0})
    products.get(id).slots|=1<<i
    if(kept[0]===n&&kept[1]===width-1)break
   }
  }
  dp.fill(Infinity);dp[0]=0
  // Descending masks ensure each product is used at most once.
  for(const {slots,price,repeat} of products.values()){
   for(let mask=states-2;mask>=0;mask--){
    for(let bits=slots&~mask;bits;bits&=bits-1){
     const dest=(mask|(bits&-bits))*width+repeat
     for(let k=0;k<width-repeat;k++){
      const sum=dp[mask*width+k]+price
      if(sum<dp[dest+k])dp[dest+k]=sum
     }
    }
   }
  }
  return dp.subarray((states-1)*width)
 }
 const limits=rows.map(row=>row.length-1)
 const all=costs(limits),minimum=Math.min(...all)
 if(!Number.isFinite(minimum))return fail('overlap')
 if(minimum>budget)return fail('budget',minimum)
 const repeats=all.findIndex(cost=>cost<=budget)

 // Minimize the worst rank first, then refine each slot in order. The
 // feasibility check leaves room for all later picks, including overlaps.
 function narrow(high,set){
  let low=0
  while(low<high){
   const mid=(low+high)>>1
   set(mid)
   if(costs(limits)[repeats]<=budget)high=mid
   else low=mid+1
  }
  set(low)
 }
 narrow(Math.max(...limits),rank=>rows.forEach((row,i)=>limits[i]=Math.min(rank,row.length-1)))
 for(let i=0;i<n;i++)narrow(limits[i],rank=>limits[i]=rank)
 const ids=ordered.map((row,i)=>row[limits[i]])
 return {ids,cost:ids.reduce((sum,id)=>sum+cents(id),0),possible:true,minimum,reason:''}
}
