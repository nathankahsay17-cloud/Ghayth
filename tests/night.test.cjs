'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
require('../dist/snapshot.js');
const N=require('../dist/decision/night.js');
const make=(opts={})=>{
 const s={...N.initial,...opts};
 return N.solve(s,N.weather(GhaythSnapshot[0],'2026-12-08',s));
};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);

test('Liwa example distinguishes cheap hours from hours that can be checked in time',()=>{
 const r=make();
 assert.equal(r.status,'run');assert.equal(r.base.cross,660);assert.equal(r.check,270);
 assert.deepEqual(r.cheap.slots,[11]);assert.deepEqual(r.plan.slots,[2,3]);
 near(r.cheap.cost,.336);near(r.plan.cost,.672);near(r.plan.water,2.279338614175288);
 near(r.emptyAtCheck,21.5);near(r.goal,23);near(r.threshold,22.5);
 assert.ok(N.atCheck(r,r.projected).safe);
 const missed=N.atCheck(r,21.5);assert.ok(missed.now&&!missed.late);
 assert.equal(missed.deadline,270);assert.equal(missed.cross,660);
 assert.equal(N.atCheck(r,22).deadline,300);
 assert.equal(N.atCheck(r,22.5).safe,false);
 assert.equal(N.atCheck(r,22.6).safe,true);
 assert.equal(N.atCheck(r,22.6).aboveGoal,false);
 assert.equal(N.atCheck(r,19).late,true);
});
test('Unproductive air, no available travel time and surplus stock',()=>{
 const dry=make({dry:true});assert.equal(dry.status,'backup');assert.equal(dry.cheap,null);
 assert.ok(dry.hours.every(h=>h.water===0));assert.equal(dry.plan.mask,0);
 assert.equal(make({tank:21}).status,'now');assert.equal(make({tank:20}).base.late,true);
 assert.equal(make({tank:15}).check,0);assert.equal(make({tank:29}).status,'hold');
 assert.equal(make({tank:29}).plan.cost,0);
 assert.equal(make({tank:27}).base.safe,false);
 assert.equal(make({lead:4}).check,390);assert.equal(make({lead:8}).check,150);
 assert.equal(make({margin:60}).check,240);
});
test('The energy cap uses the full precision of a manual meter entry',()=>{
 assert.equal(make({budget:.67}).status,'budget');
 assert.equal(make({budget:.68}).status,'run');
 const low=make({budget:.4});
 assert.equal(low.status,'budget');assert.equal(low.plan.cost,0);
 assert.equal(make({tariff:0,budget:0}).status,'run');
 assert.equal(make({power:N.fromMeter(.9,30)}).status,'budget');
 near(N.fromMeter(.6,30),1.2);
 assert.equal(N.fromMeter(1,0),null);assert.equal(N.fromMeter(200,1),null);
 assert.equal(N.fromMeter(-1,120),null);
});
test('Irrigation changes both tank stock and the deadline and can be deferred',()=>{
 const r=make({soil:20});
 assert.equal(r.pulse,2);assert.equal(r.status,'backup');assert.equal(r.check,150);
 const later=make({soil:20,defer:true});
 assert.equal(later.check,270);assert.equal(later.status,'run');
 const held=make({soil:20,tank:22});
 assert.ok(held.held);assert.equal(held.pulse,0);
 assert.ok(make({soil:0,tank:1}).held);
});
test('A local air reading can change the first hour without altering the rest of the forecast',()=>{
 const a=make(),b=make({humidity:90,temp:35});
 assert.deepEqual(b.plan.slots,[0]);assert.deepEqual(a.hours.slice(1),b.hours.slice(1));
 assert.equal(b.hours[0].rh,90);assert.equal(make().hours[0].rh,42);
});
test('Impossible inputs do not yield a recommendation',()=>{
 assert.throws(()=>make({draw:0}));assert.throws(()=>make({power:NaN}));
 assert.throws(()=>make({humidity:101}));assert.throws(()=>make({budget:-2}));
 assert.throws(()=>N.atCheck(make(),41));
 assert.throws(()=>N.solve(N.initial,[]));
 assert.throws(()=>N.weather(GhaythSnapshot[0],'2022-01-01',N.initial));
});
test('Across 144 combinations, the recommended run respects the cap, reserve and dispatch window',()=>{
 for(const tank of [0,15,21,24,25,26,27,40])
 for(const lead of [2,6,10])
 for(const budget of [0,.4,1.5])
 for(const soil of [10,70]){
  const a=make({tank,lead,budget,soil});
  assert.ok(a.check>=0&&a.check<=720&&a.plan.cost<=budget+1e-9);
  if(a.status==='run'){
   assert.ok(a.plan.slots.length<=8);
   assert.ok(a.plan.slots.every(hour=>(hour+1)*60<=a.check));
   assert.ok(a.plan.min>a.s.reserve);assert.ok(a.plan.closing>=a.s.reserve+.5-1e-8);
   assert.ok(N.atCheck(a,a.projected).safe);
   assert.ok(N.atCheck(a,a.emptyAtCheck).now);
   near(N.atCheck(a,a.projected).through,a.plan.closing);
  }else assert.equal(a.plan.mask,0);
 }
});

test('Energy meter rejects missing values and respects generator limits',()=>{
 for(const v of [NaN,Infinity,null,undefined,'5']) {
  assert.equal(N.fromMeter(v,60),null);
  assert.equal(N.fromMeter(1,v),null);
 }
 near(N.fromMeter(.05,60),.05);
 near(N.fromMeter(10,60),10);
 assert.equal(N.fromMeter(11,60),null);
 assert.equal(N.fromMeter(1,1441),null);
});
test('A manual tank level can be used in the morning salinity calculation',()=>{
 const B=require('../dist/blend/blend.js');
 const a=make({});
 const checkpoint=B.fromNight({at:a.check,level:25,reserve:a.s.reserve,draw:a.s.draw,lead:a.s.lead,margin:a.s.margin});
 const batch=B.solve({...checkpoint,wellEC:B.liwaSouth.wellEC});
 near(batch.available,2);near(batch.gap,3.17);
 assert.equal(batch.check,'now');
 assert.equal(B.compare(batch).cheaper,'withoutWell');
 assert.equal(B.compare(batch,{mixing:50}).cheaper,'blend');
});
