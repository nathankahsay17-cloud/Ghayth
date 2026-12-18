const {test}=require('node:test');
const assert=require('node:assert/strict');
const B=require('../dist/blend/blend.js');
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' vs '+y);
test('A 25 L checkpoint protects overnight use and leaves 2 L available',()=>{
 const a=B.solve({});
 near(a.protectedL,23);near(a.available,2);near(a.well,4);near(a.total,0);near(a.maxBatch,6);
 near(a.blendEC,3.5);near(a.ecCeiling,5);assert.equal(a.check,'verify');assert.equal(a.deadline,null);
 assert.equal(a.sampleTank,200);assert.equal(a.sampleWell,400);
});
test('A salt spike raises the low EC requirement at the same volume',()=>{
 const a=B.solve({wellEC:8});
 near(a.beforeEC,5.5);near(a.required,3.6);near(a.well,2.4);near(a.total,1.6);near(a.maxBatch,3.33);
 near(a.blendEC,3.5);assert.equal(a.deadline,270);assert.equal(a.check,'now');
 assert.equal(a.sampleTank,360);assert.equal(a.sampleWell,240);
});
test('The EC target, well stock and protected use all constrain the batch',()=>{
 near(B.solve({cushion:.2}).required,2.27);
 near(B.solve({wellL:0}).total,4);
 near(B.solve({level:23.78}).total,1.22);
 const dry=B.solve({level:21.5});near(dry.available,0);near(dry.essentialGap,1.5);near(dry.total,3.5);
 const none=B.solve({wellL:6,wellEC:2,level:23});near(none.total,0);near(none.maxBatch,6);
 near(B.solve({level:40}).total,0);
});
test('The earlier deadline and the time left to dispatch are respected',()=>{
 assert.equal(B.solve({level:20}).check,'late');
 assert.ok(B.solve({level:20}).deliveryLate);
 assert.equal(B.solve({wellEC:8,lead:4}).check,'before');
 assert.equal(B.solve({wellEC:8,lead:4}).deadline,390);
 assert.equal(B.solve({wellEC:8,lead:9}).check,'late');
 assert.equal(B.solve({wellEC:8,lead:6.25}).deliveryLate,false);
});
test('Only the six bounded night inputs are transferred',()=>{
 assert.throws(()=>B.fromNight({level:3}));
 assert.throws(()=>B.fromNight({...B.trial,at:660}));
 assert.throws(()=>B.fromNight({...B.trial,draw:NaN}));
 assert.throws(()=>B.solve({tankEC:7,wellEC:5}));
 assert.equal(B.fromNight(B.trial).wellEC,undefined);
 assert.equal(B.fromNight(B.trial).level,25);
});
test('Bench measurement is distinct from the theoretical estimate',()=>{
 const a=B.solve({});assert.equal(B.verify(a,NaN),null);assert.equal(B.verify(a,0),null);
 assert.equal(B.verify(a,3.5).withinTarget,true);
 assert.equal(B.verify(a,3.6).withinTarget,false);near(B.verify(a,3.6).delta,.1);
});
test('Water balances and EC constraints hold over 1,600 combinations',()=>{
 let n=0;
 for(const level of [0,22.16,23,23.78,25,28,35,40])
 for(const wellL of [0,.1,2,4,10])
 for(const batch of [1,2.5,6,10])
 for(const wellEC of [1.1,3.5,5,8,15])
 for(const cushion of [0,.2]){
  const a=B.solve({level,wellL,batch,wellEC,cushion});n++;
  near(a.fromTank+a.well+a.gap,batch);near(a.gap+a.essentialGap,a.total);
  assert.ok(a.well<=wellL+1e-8&&a.fromTank<=a.available+1e-8);
  assert.ok(a.blendEC<=a.target+1e-8&&a.sampleEC<=a.target+1e-8);
  assert.ok(a.maxBatch<=batch+1e-8&&a.maxBatch<=a.available+wellL+1e-8);
  assert.equal(a.sampleTank+a.sampleWell,600);
 }
 assert.equal(n,1600);
});
test('The published Liwa South conductivity changes the water balance at fixed tank volume',()=>{
 const v=B.liwaSouth.wellEC;
 assert.equal(B.liwaSouth.reportedMicrosiemensPerCm/1000,v);
 const r=B.solve({wellEC:v});
 near(r.required,5.17);near(r.well,.83);near(r.fromTank,2);near(r.total,3.17);
 near(r.beforeEC,89/6);near(r.maxBatch,2.32);
 near(r.blendEC,3.47416666667);near(r.sampleEC,r.blendEC);
 assert.equal(r.sampleWell,83);assert.equal(r.sampleTank,517);
 assert.equal(r.check,'now');assert.equal(r.deadline,270);
 assert.equal(B.verify(r,3.6).withinTarget,false);
});
test('At 22 dS/m the mixing fee changes the cheaper option without changing the water target',()=>{
 const r=B.solve({wellEC:22});const before=JSON.stringify(r);
 const high=B.compare(r),equal=B.compare(r,{mixing:83}),low=B.compare(r,{mixing:50});
 assert.equal(high.cheaper,'withoutWell');assert.equal(high.difference,-17);
 near(high.withoutWell.litres,4);near(high.blend.litres,3.17);
 assert.equal(high.breakEvenFee,83);assert.equal(high.blend.cost,417);assert.equal(high.withoutWell.cost,400);
 assert.equal(equal.cheaper,'tie');assert.equal(equal.difference,0);
 assert.equal(low.cheaper,'blend');assert.equal(low.difference,33);assert.equal(low.blend.cost,367);
 assert.equal(JSON.stringify(r),before);
});
test('Delivery is charged once per purchase and reserve deficits affect both options',()=>{
 const stocked=B.compare(B.solve({}),{delivery:1200});
 assert.equal(stocked.blend.cost,100);assert.equal(stocked.blend.status,'onHand');
 assert.equal(stocked.withoutWell.cost,1600);assert.equal(stocked.withoutWell.status,'now');
 const low=B.compare(B.solve({level:21.5,wellEC:22}),{delivery:1200});
 near(low.blend.litres,6.67);near(low.withoutWell.litres,7.5);assert.equal(low.breakEvenFee,83);
 assert.equal(low.blend.cost,1967);assert.equal(low.withoutWell.cost,1950);
 assert.equal(low.withoutWell.status,'now');
 assert.equal(B.compare(B.solve({level:20})).withoutWell.status,'late');
 assert.equal(B.compare(B.solve({lead:6.25})).withoutWell.status,'buffer');
});
test('No well charge without well stock, and zero or fractional water charges are handled in fils',()=>{
 const r=B.compare(B.solve({wellL:0}),{delivery:80});
 assert.equal(r.cheaper,'same');assert.equal(r.blend.cost,480);assert.equal(r.breakEvenFee,null);
 const s=B.solve({wellEC:22});
 assert.equal(B.compare(s,{perL:0,mixing:0}).cheaper,'tie');
 assert.equal(B.compare(s,{perL:50,mixing:0}).blend.cost,159);
 assert.throws(()=>B.compare(s,{perL:-1}));
 assert.throws(()=>B.compare(s,{mixing:0.2}));
 assert.throws(()=>B.compare(s,{delivery:NaN}));
 assert.throws(()=>B.solve({wellEC:30.1}));
});
test('Increasing well salinity cannot reduce the required lower EC supply',()=>{
 for(const level of [21,23,23.78,25,26,33])for(const batch of [2,6,8.9])for(const wellL of [0,4,9]){
  let needed=0;
  for(const wellEC of [1.1,3.5,5,8,15,21.9,22,22.1,30]){
   const a=B.solve({level,batch,wellL,wellEC});
   assert.ok(a.total>=needed);needed=a.total;
   assert.ok(a.blendEC<=a.target+1e-8&&a.sampleEC<=a.target+1e-8);
   const b=B.compare(a,{perL:85,mixing:30,delivery:21});
   assert.ok(b.withoutWell.litres>=b.blend.litres);
   assert.equal(b.blend.cost+b.difference,b.withoutWell.cost);
   assert.ok(b.breakEvenFee===null||b.breakEvenFee>=0);
  }
 }
});
