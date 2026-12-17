import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import M from '../dist/model.js';
import P from '../dist/priority/plan.js';
const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'));
const cfg=M.defaults;
const data={cfg:{hours:cfg.hours,tariff:cfg.tariff},days:[]};
for(const [folder,ref,month] of [['','liwa2025','2025-12'],['january/','reference','2026-01']]){
 const forecast=['gfs','ifs'].map(name=>{
  const f=read(folder+name+'.json');
  f.hourly=Object.fromEntries(Object.entries(f.hourly).map(([k,v])=>[k.replace(/_previous_day1$/,''),v]));
  return f;
 });
 const actual=read(folder+ref+'.json');
 for(const f of forecast)assert.deepEqual(f.hourly.time,actual.hourly.time);
 const dates=actual.hourly.time.filter(s=>s.startsWith(month)&&s.endsWith('T00:00'));
 assert.equal(dates.length,31);
 for(const day of dates){
  const [a,b]=forecast.map(f=>M.planSite(f,cfg,day).hours);
  const mask=hrs=>hrs.reduce((m,h,i)=>m|(h.chosen?1<<i:0),0);
  const grid=rad=>Math.max(0,cfg.power-cfg.pv*0.82*rad/1000);
  // Each model supplies its own hourly yield. Apply the PV cap to mean irradiance.
  const hourly=a.map((h,i)=>[(h.liters+b[i].liters)/2,grid((h.radiation+b[i].radiation)/2)]);
  const reference=M.planSite(actual,cfg,day).hours.map(h=>[h.liters,grid(h.radiation)]);
  assert.equal(hourly.length,24);assert.equal(reference.length,24);
  data.days.push({date:day.slice(0,10),gfs:mask(a),ifs:mask(b),forecast:hourly,solo:a.map(h=>[h.liters,h.grid]),reference});
 }
}
const path=new URL('../dist/priority/weather.js',import.meta.url);
const expected='globalThis.LiwaWeather='+JSON.stringify(data)+';\n';
if(process.argv.includes('--refresh'))writeFileSync(path,expected);
assert.equal(readFileSync(path,'utf8').replaceAll('\r\n','\n')===expected,true,'Inputs must match weather.js. Use --refresh to rebuild from the snapshots.');
const run=P.prepare(data);
for(const goal of [5,8,10,12,15]){
 const results=run(goal);
 assert.equal(results.length,62);
 for(const d of results)for(const k of ['grid','ifs','timer','assistant','target']){
  assert.ok(d[k].slots.length<=8 && d[k].cost>=0&&d[k].cost<=cfg.power*8*cfg.tariff+1e-6);
  assert.equal(d[k].missing,Math.max(0,goal-d[k].litres));
 }
}
for(const period of ['2025-12','2026-01','']){
 const days=run(10,period);
 console.log(period||'Both months','| 10 L by end of day | modelled');
 console.table(['grid','ifs','timer','assistant','target'].map(policy=>{
  const r=P.total(days,policy);
  return {policy,hits:r.hit,litres:r.litres.toFixed(1),shortfall_L:r.missing.toFixed(2),grid_AED:r.cost.toFixed(2)};
 }));
}
assert.deepEqual(run(10,'2025-12').filter(d=>d.target.hit).length,15);
assert.equal(run(10,'2026-01').filter(d=>d.target.hit).length,9);
assert.equal(P.decide(P.choices([[1,1],[2,1],[2,.5]],2),3).energy,1.5);
assert.equal(P.decide(P.choices([[0,1]],1),3).mask,0);
