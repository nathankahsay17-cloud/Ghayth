(function(root){
'use strict';
const trial=Object.freeze({at:270,level:25,reserve:15,draw:1,lead:6,margin:30,
  wellEC:5,tankEC:.5,limit:3.5,cushion:0,wellL:4,batch:6});
const batchTime=660, end=720, pad=.5;
const bounds={at:[0,659],level:[0,40],reserve:[0,35],draw:[.1,4],lead:[.5,12],margin:[0,120],
 wellEC:[1.1,30],tankEC:[.05,1],limit:[1.5,6],cushion:[0,.3],wellL:[0,10],batch:[1,10]};
const roundUp=x=>Math.ceil(x*100-1e-8)/100;
const floorL=x=>Math.floor(x*100+1e-8)/100;
function solve(input){
 const s={...trial,...input};
 if(!Object.entries(bounds).every(([key,[min,max]])=>Number.isFinite(s[key])&&s[key]>=min&&s[key]<=max)||
  !Number.isInteger(s.at))throw new Error('Invalid decision input');
 const use=s.draw*(end-s.at)/60;
 const protectedL=s.reserve+use+pad;
 // Keep all essential uses through 08:00 covered before allocating any water to the additional batch.
 const available=floorL(Math.max(0,s.level-protectedL));
 const essentialGap=roundUp(Math.max(0,protectedL-s.level));
 const target=s.limit-s.cushion;
 const fraction=Math.max(0,(s.wellEC-target)/(s.wellEC-s.tankEC));
 // Round up the lower EC contribution to 10 mL, never round below the theoretical requirement.
 const required=Math.min(s.batch,roundUp(Math.max(0,s.batch-s.wellL,s.batch*fraction)));
 const well=s.batch-required, fromTank=Math.min(available,required);
 const gap=roundUp(Math.max(0,required-available));
 const total=roundUp(essentialGap+gap);
 const blendEC=(required*s.tankEC+well*s.wellEC)/s.batch;
 const beforeEC=(Math.max(0,s.batch-s.wellL)*s.tankEC+Math.min(s.batch,s.wellL)*s.wellEC)/s.batch;
 const maxBatch=floorL(Math.min(s.batch,available+s.wellL,fraction===0?Infinity:available/fraction));
 const usableFresh=Math.min(s.batch,available);
 const ecCeiling=available+s.wellL+1e-8<s.batch?null:usableFresh>=s.batch?Infinity:
  (s.batch*target-usableFresh*s.tankEC)/(s.batch-usableFresh);
 const crossing=s.at+Math.max(0,(s.level-s.reserve)/s.draw)*60;
 const reserveDeadline=crossing<=end+1e-8?Math.floor(crossing-s.lead*60-s.margin+1e-8):null;
 const batchDeadline=Math.floor(batchTime-s.lead*60-s.margin+1e-8);
 const deadline=total===0?null:Math.min(batchDeadline,reserveDeadline??Infinity);
 const tooLate=deadline!==null&&deadline<s.at;
 const deliveryLate=deadline!==null&&s.at+s.lead*60>Math.min(batchTime,reserveDeadline===null?Infinity:crossing)+1e-8;
 const check=tooLate?'late':total===0?'verify':deadline===s.at?'now':'before';
 const sampleTank=Math.ceil(600*required/s.batch-1e-8);
 const sampleWell=600-sampleTank;
 const sampleEC=(s.tankEC*sampleTank+s.wellEC*sampleWell)/600;
 return {s,use,protectedL,available,essentialGap,target,fraction,required,well,fromTank,gap,total,blendEC,
  beforeEC,maxBatch,ecCeiling,deadline,tooLate,deliveryLate,check,batchDeadline,reserveDeadline,
  sampleTank,sampleWell,sampleEC};
}
function fromNight(data){
 const s={};for(const k of ['at','level','reserve','draw','lead','margin'])s[k]=data[k];
 solve(s);return s;
}
function verify(estimate,value){
 if(!Number.isFinite(value)||value<=0||value>100)return null;
 return {enteredEC:value,withinTarget:value<=estimate.target+1e-9,delta:value-estimate.sampleEC};
}
const liwaSouth=Object.freeze({wellEC:22,reportedMicrosiemensPerCm:22000,
 reference:'Environment Agency Abu Dhabi, Soil Salinity Management Plan, table 16, Liwa South, ECw',
 url:'https://ead.gov.ae/-/media/Project/EAD/EAD/Documents/Resources/Soil-Salinity-Management-Plan.pdf#page=52'});
const prices=Object.freeze({perL:100,mixing:100,delivery:0});
function compare(r,input={}){
 const fees={...prices,...input};
 for(const [key,max] of [['perL',500],['mixing',1000],['delivery',5000]]){
  const v=fees[key];if(!Number.isInteger(v)||v<0||v>max)throw new Error('Invalid price in fils');
 }
 const usesWell=r.well>1e-8;
 const extra=roundUp(r.essentialGap+Math.max(0,r.s.batch-r.available));
 const cost=litres=>Math.round(Math.round(litres*100)*fees.perL/100)+(litres>0?fees.delivery:0);
 const plain=cost(extra),beforeFee=cost(r.total);
 const blend=beforeFee+(usesWell?fees.mixing:0);
 const difference=plain-blend;
 function supply(litres){
  if(!litres)return {litres,deadline:null,status:'onHand'};
  const deadline=Math.min(r.batchDeadline,r.reserveDeadline??Infinity);
  const crossing=r.s.at+Math.max(0,(r.s.level-r.s.reserve)/r.s.draw)*60;
  const tooLate=r.s.at+r.s.lead*60>Math.min(batchTime,crossing)+1e-8;
  const status=deadline<r.s.at?(tooLate?'late':'buffer'):
    deadline===r.s.at?'now':'before';
  return {litres,deadline,status};
 }
 return {currency:'AED',priceUnit:'fils',fees,usesWell,
  blend:{...supply(r.total),cost:blend},withoutWell:{...supply(extra),cost:plain},
  breakEvenFee:usesWell?plain-beforeFee:null,difference,
  cheaper:!usesWell?'same':difference===0?'tie':difference>0?'blend':'withoutWell'};
}
const api={trial,bounds,solve,verify,fromNight,batchTime,end,pad,prices,liwaSouth,compare};
root.GhaythBlend=api;
if(typeof module==='object')module.exports=api;
})(globalThis);
