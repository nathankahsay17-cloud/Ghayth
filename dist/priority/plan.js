(function(root){
 'use strict';
 // For every count of running hours, retain only plans which gain water as grid use rises.
 function choices(hours,limit){
  const layers=Array.from({length:limit+1},()=>[]);
  layers[0]=[{litres:0,energy:0,mask:0}];
  hours.forEach(([litres,energy],i)=>{
   if(litres<=0)return;
   for(let n=Math.min(limit,i+1);n>0;n--){
    const add=layers[n-1].map(p=>({litres:p.litres+litres,energy:p.energy+energy,mask:p.mask|(1<<i)}));
    let best=-1;
    layers[n]=layers[n].concat(add).sort((a,b)=>a.energy-b.energy||b.litres-a.litres)
     .filter(p=>{if(p.litres<=best+1e-8)return false;best=p.litres;return true;});
   }
  });
  return layers.flat().sort((a,b)=>a.energy-b.energy||b.litres-a.litres);
 }
 function decide(frontier,goal){
  return frontier.find(p=>p.litres>=goal)||frontier.reduce((a,b)=>b.litres>a.litres?b:a);
 }
 function score(hours,mask,goal,tariff){
  const slots=hours.flatMap((h,i)=>mask&(1<<i)?[i]:[]);
  const litres=slots.reduce((s,i)=>s+hours[i][0],0);
  const grid=slots.reduce((s,i)=>s+hours[i][1],0);
  return {slots,litres,grid,cost:grid*tariff,missing:Math.max(0,goal-litres),hit:Number(litres>=goal)};
 }
 function prepare(dataset){
  const {cfg,days}=dataset;
  const cache=days.map(d=>({...d,plans:choices(d.forecast,cfg.hours),solo:choices(d.solo,cfg.hours)}));
  return function run(goal,period='',clock=6){
   const timer=Array.from({length:cfg.hours},(_,i)=>1<<((clock+i)%24)).reduce((m,x)=>m|x,0);
   return cache.filter(d=>d.date.startsWith(period)).map(d=>{
    const selected=decide(d.plans,goal);
    const masks={timer,grid:d.gfs,ifs:d.ifs,assistant:decide(d.solo,goal).mask,target:selected.mask};
    const result={date:d.date,expected:selected.litres};
    for(const [k,mask] of Object.entries(masks))result[k]=score(d.reference,mask,goal,cfg.tariff);
    return result;
   });
  };
 }
 function total(days,policy){
  const sum=k=>days.reduce((n,d)=>n+d[policy][k],0);
  return {litres:sum('litres'),grid:sum('grid'),cost:sum('cost'),hit:sum('hit'),missing:sum('missing')};
 }
 const api={choices,decide,prepare,total};
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.LiwaPolicy=api;
})(globalThis);
