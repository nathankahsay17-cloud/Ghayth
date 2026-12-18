(function(root){
'use strict';
const M=root.GhaythModel||(typeof require==='function'&&require('./model.js'));
const clamp=(v,lo,hi,d)=>typeof v==='number'&&Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):d;
const scale=1e7;
const round=n=>Math.round(n*scale)/scale;
const slot=t=>Number(t.slice(11,13));
function calibration(history=[]){
 const valid=Array.isArray(history)?history.filter(r=>Number.isFinite(r?.predicted)&&r.predicted>0&&Number.isFinite(r.actual)&&r.actual>=0).slice(-12):[];
 const factor=valid.length?valid.reduce((n,v)=>n+v.actual,0)/valid.reduce((n,v)=>n+v.predicted,0):1;
 return {count:valid.length,factor:clamp(factor,.5,1.5,1),error:valid.length?valid.reduce((n,v)=>n+Math.abs(v.actual-v.predicted),0)/valid.length:null};
}
function config(value={},field={}){
 const out={...M.defaults};
 for(const k of Object.keys(out))out[k]=clamp(value?.[k],0,1000000,out[k]);
 out.capacity=Math.max(1,out.capacity);out.stock=Math.min(out.stock,out.capacity);out.reserve=Math.min(out.reserve,out.capacity);out.hours=Math.min(24,out.hours);
 const fit=calibration(field?.cycles);
 if(field?.useFit&&fit.count>=3)out.efficiency=Math.min(1,out.efficiency*fit.factor);
 return out;
}
function prune(all){
 all.sort((x,y)=>x.cost-y.cost||y.water-x.water);
 let largest=-1;
 return all.filter(x=>{if(x.water<=largest+1e-8)return false;largest=x.water;return true;});
}
function make(node,cfg,anchor){
 const ref=M.planSite(node,cfg,anchor),hours=ref.hours,space=Math.max(0,cfg.capacity-cfg.stock);
 const max=Math.floor(Math.min(24,cfg.hours));
 const options=Array.from({length:max+1},()=>[]);
 options[0].push({cost:0,water:0,mask:0});
 const choices=[];
 for(const [i,h] of hours.entries()){
  if(h.liters>0&&space>0){
   for(let n=Math.min(i+1,max);n>=1;n--){
    const next=options[n-1].map(x=>({cost:round(x.cost+h.grid*cfg.tariff),water:round(Math.min(space,x.water+h.liters)),mask:x.mask|(1<<i)}));
    options[n]=prune(options[n].concat(next));
   }
  }
  choices.push({end:h.end,plans:prune(options.flat())});
 }
 return {ref,hours,choices,space,cfg};
}
function choose(model,goal=10,budget=2,deadline=8){
 const {hours,choices}=model;
 if(!hours.length)return null;
 const end=choices.find(x=>slot(x.end)===deadline)||choices.at(-1);
 const min=end.plans.find(p=>p.water>=goal-1e-8);
 const ok=!!min&&min.cost<=budget+1e-8;
 const best=ok?min:end.plans.filter(x=>x.cost<=budget+1e-8).at(-1);
 const soon=choices.find(x=>x.plans.some(p=>p.water>=goal-1e-8&&p.cost<=budget+1e-8));
 const later=soon?.plans.find(p=>p.water>=goal-1e-8);
 const chosen=hours.filter((h,i)=>best.mask&(1<<i));
 const grid=chosen.reduce((n,h)=>n+h.grid,0);
 const solar=chosen.reduce((n,h)=>n+h.solar,0);
 return {ok,goal,budget,deadline:end.end,best,min,first:soon?.end,later,chosen,grid,solar,limit:end.plans.at(-1).water};
}
function windows(chosen){
 const slots=[];
 for(const h of chosen){
  if(slots.at(-1)?.end===h.time)slots.at(-1).end=h.end;
  else slots.push({time:h.time,end:h.end});
 }
 return slots;
}
function local(text){
 const s=String(text).toLowerCase().replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/٫/g,'.');
 const goal=+s.match(/(\d+(?:\.\d+)?)\s*(?:litres?|liters?|l\b|لتر|لترات)/)?.[1];
 const budget=(s.match(/(?:aed|ميزانية|ميزانيه)\s*(\d+(?:\.\d+)?)/)||s.match(/(\d+(?:\.\d+)?)\s*(?:aed|dirhams?|درهم|دراهم)/))?.[1];
 const time=s.match(/(?:\bby\b|\bbefore\b|\buntil\b|الساعة|الساعه|قبل|بحلول|عند)\s*([01]?\d|2[0-3])(?!\d)(?::00)?\s*(am|pm|صباح|مساء|ص|م)?/);
 let deadline=time?Number(time[1]):null;
 if(time&&['pm','مساء','م'].includes(time[2])&&deadline<12)deadline+=12;
 if(time&&['am','صباح','ص'].includes(time[2])&&deadline===12)deadline=0;
 const intent=/tanker|صهريج|وايت/.test(s)?'tanker':/irrig|palm|water my|الري|أسقي|نخل/.test(s)?'irrigation':/humidity|weather|رطوبة|طقس/.test(s)?'weather':/spare|extra generator|مولد إضافي/.test(s)?'placement':'harvest';
 return {goal:goal||null,budget:budget===undefined?(/درهمين/.test(s)?2:null):+budget,deadline,intent,site:/zayed|زايد/.test(s)?'zayed':/reserve pilot|ghaf|الغاف/.test(s)?'reserve':/liwa|ليوا/.test(s)?'liwa':null};
}
function brief(model,decision,intent,ar,opts={}){
 const {ref:p,cfg,hours}=model;
 const f=x=>Number(x).toFixed(2),dt=x=>x?.replace('T',' ')||(ar?'غير محدد':'a time to be confirmed');
 const w=windows(decision.chosen).map(h=>dt(h.time)+(ar?' إلى ':' to ')+h.end.slice(11)).join(' · ');
 if(intent==='weather'){
  const peak=hours.reduce((a,b)=>b.rh>a.rh?b:a);
  return ar?'أعلى رطوبة متوقّعة '+peak.rh+'٪ عند '+dt(peak.time)+'، والحرارة '+peak.temp+'°م.':'Peak forecast humidity is '+peak.rh+'% at '+dt(peak.time)+', with '+peak.temp+' °C air.';
 }
 if(intent==='irrigation'){
  const i=p.irrigation;
  return ar?'بحسب خطة اليوم الكاملة، الري عند '+dt(i.window)+' للنخيل '+f(i.dateAllocated)+' لتر وللغاف '+f(i.ghafAllocated)+' لتر. الاحتياطي '+cfg.reserve+' لتر. العجز '+f(i.unmet)+' لتر.':'The daily plan schedules irrigation at '+dt(i.window)+'. Palms get '+f(i.dateAllocated)+' L and Ghaf '+f(i.ghafAllocated)+' L. Reserve '+cfg.reserve+' L. Unmet demand '+f(i.unmet)+' L.';
 }
 if(intent==='tanker'){
  const lead=clamp(opts.lead,0,48,6),draw=clamp(opts.draw,0,10000,1);
  const risk=M.backupWater(hours,{opening:cfg.stock,reserve:cfg.reserve,capacity:cfg.capacity,draw,lead,dry:false});
  const due=risk.deadline&&new Date(risk.deadline+14400000).toISOString().slice(0,16).replace('T',' ');
  const label=!due?(ar?'يظل الخزان فوق الاحتياطي في هذه الفترة.':'Reserve holds for this forecast window.'):risk.deadline<=risk.start?(ar?'راجع طلب مياه احتياطية الآن.':'Review backup water now.'):(ar?'اطلب المياه قبل '+due:'Order by '+due);
  return label+(ar?' · الاستهلاك '+draw+' لتر/ساعة، والتوصيل خلال '+lead+' ساعة.':' · '+draw+' L/h withdrawal and '+lead+' h for delivery.');
 }
 const d=decision;
 const base=ar?'بحلول '+dt(d.deadline)+' يمكن جمع '+f(d.best.water)+' لتر بتكلفة '+f(d.best.cost)+' درهم. ':'By '+dt(d.deadline)+', collect an estimated '+f(d.best.water)+' L for AED '+f(d.best.cost)+'. ';
 const alt=d.ok?(ar?'الهدف ممكن. ':'Target met. '):(ar?'العجز '+f(d.goal-d.best.water)+' لتر. ':'Shortfall '+f(d.goal-d.best.water)+' L. ')+(d.min?(ar?'الميزانية المطلوبة '+(Math.ceil(d.min.cost*100)/100).toFixed(2)+' درهم. ':'Required budget AED '+(Math.ceil(d.min.cost*100)/100).toFixed(2)+'. '):'')+(d.first?(ar?'أو أجّل الموعد إلى '+dt(d.first)+' · ':'Or wait until '+dt(d.first)+' · '):'');
 return base+alt+(w?(ar?'التشغيل من ':'Run from ')+w:'');
}
const api={make,choose,windows,config,calibration,local,brief,clamp};
root.FarmDecisions=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
