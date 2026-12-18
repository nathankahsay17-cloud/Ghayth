(function (root) {
'use strict';
const M = root.GhaythModel || (typeof require==='function' ? require('../model.js') : null);
const LIMIT = 40, MAX_HOURS=8, EPS=1e-8, end=720, targetPad=0.5;
const initial=Object.freeze({tank:26,reserve:15,draw:1,soil:55,pulse:2,threshold:35,
  lead:6,margin:30,budget:0.8,tariff:0.28,power:1.2,humidity:42,temp:26.5,dry:false,defer:false});
const bounds={tank:[0,LIMIT],reserve:[0,35],draw:[.1,4],soil:[0,100],pulse:[0,8],threshold:[0,100],
  lead:[.5,12],margin:[0,120],budget:[0,15],tariff:[0,2],power:[.05,10],humidity:[0,100],temp:[-10,55]};
function valid(s){
 return Object.entries(bounds).every(([k,[lo,hi]])=>Number.isFinite(s[k])&&s[k]>=lo&&s[k]<=hi);
}
const floorMinute=x=>Math.floor(x+EPS);
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
function dew(t,rh){
 if(rh<=0)return -80;
 const g=Math.log(rh/100)+17.62*t/(243.12+t);
 return Math.max(-80,243.12*g/(17.62-g));
}
// Only the opening hour is replaced by a local observation. Later hours remain forecast values.
function weather(node,date,s){
 if(!valid(s))throw Error('settings');
 const h=node.hourly, start=date+'T20:00', i=h.time.indexOf(start);
 if(i<0||i+12>=h.time.length)throw Error('weather');
 const data={...h};
 for(const k of ['temperature_2m','relative_humidity_2m','dew_point_2m'])data[k]=h[k].slice();
 for(let n=i;n<i+12;n++){
  if(n===i){data.temperature_2m[n]=s.temp;data.relative_humidity_2m[n]=s.humidity;}
  if(s.dry)data.relative_humidity_2m[n]=Math.min(data.relative_humidity_2m[n],15);
  if(n===i||s.dry)data.dew_point_2m[n]=dew(data.temperature_2m[n],data.relative_humidity_2m[n]);
 }
 const model=M.planSite({...node,hourly:data},{...M.defaults,pv:0,stock:0,capacity:LIMIT},start);
 return model.hours.slice(0,12).map(h=>({time:h.time,rh:h.rh,temp:h.temp,
  water:s.dry?0:h.liters, energy:s.power}));
}
function reserveCheck(s,level,at=0) {
 if(!Number.isFinite(level)||level<0||level>LIMIT||at<0||at>end)throw Error('level');
 const cross=at+Math.max(0,(level-s.reserve)/s.draw)*60;
 const deadline=floorMinute(cross-s.lead*60-s.margin);
 const safe=cross>end+EPS;
 return {cross:floorMinute(cross),deadline,at,safe,now:!safe&&deadline<=at,late:!safe&&cross+EPS<at+s.lead*60,
  through:level-s.draw*(end-at)/60, minimum:s.reserve+s.draw*(end-at)/60};
}
// Evaluate whole hours. Tank overflow is discarded before it can count as usable supply.
function flow(open,s,hours,mask,fraction=1){
 let v=open, water=0,kwh=0,min=open,levels=[v],slots=[];
 for(let i=0;i<12;i++){
  const run=Boolean(mask & (1<<i)), h=hours[i];
  const production=run?h.water*fraction:0;
  const next=Math.min(LIMIT,v-s.draw+production);
  water+=next-v+s.draw;
  if(run){kwh+=h.energy;slots.push(i);}
  v=next;min=Math.min(min,v);levels.push(v);
 }
 return {mask,slots,water,kwh,cost:kwh*s.tariff,min,levels,closing:v};
}
function compare(a,b){
 if(!b)return true;
 if(Math.abs(a.cost-b.cost)>EPS)return a.cost<b.cost;
 if(a.slots.length!==b.slots.length)return a.slots.length<b.slots.length;
 if(Math.abs(a.water-b.water)>EPS)return a.water>b.water;
 return a.mask<b.mask;
}
function solve(s,hours){
 if(!valid(s)||hours.length!==12||hours.some(h=>!Number.isFinite(h.water)||h.water<0||
  !Number.isFinite(h.energy)||h.energy<=0))throw Error('invalid inputs');
 const drySoil=s.soil<s.threshold;
 const requested=drySoil&&!s.defer?s.pulse:0;
 // Do not spend the delivery buffer on discretionary irrigation.
 const after=s.tank-requested;
 const held=requested>0 && (after<=s.reserve || reserveCheck(s,after).now);
 const pulse=held?0:requested, opening=s.tank-pulse;
 const base=reserveCheck(s,opening);
 const check=base.safe?end:clamp(base.deadline,0,end);
 const need=base.safe?0:s.reserve+targetPad-base.through;
 const none=flow(opening,s,hours,0);
 let cheap=base.safe?none:null, early=cheap, partial=none;
 // Enumerate 2^12 possible schedules. The price-only comparison checks morning stock only.
 if(!base.safe){
  for(let mask=1;mask<(1<<12);mask++){
   let count=0,ok=true;
   for(let n=mask,i=0;n;n>>=1,i++)if(n&1){
    if(++count>MAX_HOURS||hours[i].water<EPS){ok=false;break;}
   }
   if(!ok)continue;
   const candidate=flow(opening,s,hours,mask);
   const byCheck=60*(candidate.slots.at(-1)+1)<=check;
   const enough=candidate.closing+EPS>=s.reserve+targetPad;
   if(enough&&compare(candidate,cheap))cheap=candidate;
   if(byCheck&&candidate.min>s.reserve+EPS){
    if(enough&&compare(candidate,early))early=candidate;
    if(candidate.cost<=s.budget+EPS&&(candidate.water>partial.water+EPS||
       Math.abs(candidate.water-partial.water)<EPS&&compare(candidate,partial)))partial=candidate;
   }
  }
 }
 const covered=!!early&&early.cost<=s.budget+EPS;
 const plan=covered?early:none;
 const status=base.safe?'hold':base.now?'now':covered?'run':early?'budget':'backup';
 const emptyAtCheck=Math.max(0,opening-check*s.draw/60);
 const projected=clamp(emptyAtCheck+plan.water,0,LIMIT);
 const threshold=s.reserve+s.draw*(end-check)/60;
 return {s,hours,pulse,held,drySoil,opening,base,check,need,none,cheap,early,partial,covered,
  plan,status,projected,emptyAtCheck,threshold,goal:threshold+targetPad};
}
function atCheck(out,level){
 const r=reserveCheck(out.s,level,out.check);
 return {...r,level,goal:out.goal,aboveGoal:level+EPS>=out.goal};
}
function fromMeter(kwh,minutes){
 if(!Number.isFinite(kwh)||!Number.isFinite(minutes)||minutes<1||minutes>1440)return null;
 const kw=kwh*60/minutes;
 return kw>=bounds.power[0]&&kw<=bounds.power[1]?kw:null;
}
const api={initial,bounds,valid,weather,solve,atCheck,reserveCheck,flow,fromMeter,limit:LIMIT,end};
root.GhaythNight=api;
if(typeof module==='object')module.exports=api;
})(globalThis);
