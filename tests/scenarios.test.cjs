const test=require('node:test');
const assert=require('node:assert/strict');
const {defaults,backupWater,spareAt,coolingStore,planSite}=require('../dist/model.js');
global.window={};require('../dist/snapshot.js');const sites=window.GhaythSnapshot;
const anchor=sites[0].current.time;
const hours=planSite(sites[0],defaults,sites[0].hourly.time.find(t=>t>=anchor&&t.endsWith('T20:00'))).hours;
const night={opening:27,reserve:15,capacity:120,draw:1,lead:6,dry:true};
test('dry night reserve at 08:00 UAE yields a 02:00 deadline and 04:00 with a four-hour delivery',()=>{
 const a=backupWater(hours,night),b=backupWater(hours,{...night,lead:4});
 const clock=t=>new Date(t+4*3600000).toISOString().slice(11,16);
 assert.equal(clock(a.crossing),'08:00');assert.equal(clock(a.deadline),'02:00');assert.equal(clock(b.deadline),'04:00');
});
test('reserve handles continuous partial hours, an already-low tank and a horizon with sufficient stock',()=>{
 const r=backupWater(hours,{...night,opening:15.5});
 assert.equal(r.crossing-r.start,1800000);assert.equal(backupWater(hours,{...night,opening:10}).crossing,r.start);
 assert.equal(backupWater(hours,{...night,draw:0}).deadline,null);assert.equal(backupWater([],night).crossing,null);
});
test('incremental irrigation is bounded by extra harvest, remaining demand and storage, and filling the humid site shifts the recommendation',()=>{
 const plans=sites.map(s=>spareAt(s,defaults,anchor));for(const p of plans){assert(p.useful>=0&&p.useful<=p.extra+1e-7&&p.useful<=p.unmet+1e-7);assert(p.extra<=p.headroom+1e-7);}
 const best=a=>a.indexOf(Math.max(...a)),wet=best(plans.map(x=>x.rh));assert.equal(best(plans.map(x=>x.useful)),wet);
 plans[wet]=spareAt(sites[wet],{...defaults,stock:defaults.capacity},anchor);assert.equal(plans[wet].useful,0);assert.notEqual(best(plans.map(x=>x.useful)),wet);
 assert.equal(spareAt(sites[0],{...defaults,dateArea:0,ghafArea:0},anchor).useful,0);
});
test('cooling only offsets later demand and preserves harvest, zero savings with full loss, disabled storage, or no solar',()=>{
 const h=planSite(sites[0],defaults,anchor).hours,opts={enabled:true,loss:20,capacity:5},s=coolingStore(h,defaults,opts);
 assert(s.saved>0&&s.grid>=0&&s.grid<s.base);assert.equal(s.litres,h.reduce((sum,x)=>sum+x.plannedLiters,0));
 for(const o of [{...opts,enabled:false},{...opts,loss:100},{...opts,capacity:0}])assert.equal(coolingStore(h,defaults,o).saved,0);
 assert.equal(coolingStore(h,{...defaults,pv:0},opts).saved,0);
 const beforeDawn=[{...h[0],time:'2026-12-08T02:00',plannedGrid:1,plannedSolar:0,radiation:0},{...h[0],time:'2026-12-08T12:00',plannedGrid:0,plannedSolar:0,radiation:950}];assert.equal(coolingStore(beforeDawn,defaults,opts).saved,0);
});
