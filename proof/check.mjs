import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import model from '../dist/model.js';
import decisions from '../dist/decisions.js';

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const {defaults: cfg} = model;
const weather = read('liwa2025.json');
const dates = weather.hourly.time.filter(t => /^2025-12-\d\dT00:00$/.test(t));
assert.equal(dates.length, 31);
const feeds = {GFS: read('gfs.json'), IFS: read('ifs.json')};
for (const node of Object.values(feeds)) {
  node.hourly = Object.fromEntries(Object.entries(node.hourly).map(([key,values]) =>
    [key.replace(/_previous_day1$/, ''), values]));
  assert.deepEqual(node.hourly.time,weather.hourly.time);
}
const total = (rows, key) => rows.reduce((sum, row) => sum + row[key],0);
const round = x => Number(x.toFixed(3));
const records = [];
const fixed = start => Array.from({length:24}, (_,i) => Number((i-start+24)%24 < cfg.hours));
const clocks = Object.fromEntries(Array.from({length:24},(_,i)=>i).map(i=>['Timer '+String(i).padStart(2,'0')+':00',fixed(i)]));
for (const anchor of dates) {
  const schedule = {...clocks};
  for (const [name,node] of Object.entries(feeds)) {
    const projection = model.planSite(node,cfg,anchor);
    assert.equal(projection.coveredHours,24);
    schedule[name] = projection.hours.map(h=>h.runHours);
  }
  // Freeze decisions before scoring. Do not use the historical model's chosen hours.
  const reference = model.planSite(weather,cfg,anchor).hours;
  assert.equal(reference.length,24);
  for (const [name,weights] of Object.entries(schedule)) {
    const row = {date:anchor.slice(0,10),name,hours:0,water:0,grid:0,solar:0,slots:[]};
    weights.forEach((w,i)=>{
      if(!w) return;
      const h = reference[i];
      assert.equal(w,1);
      row.slots.push(h.time.slice(11,13));
      row.water += w*h.liters;
      // Bill every scheduled hour, even a failed attempt with zero condensate.
      const solar = Math.min(cfg.power,cfg.pv*0.82*h.radiation/1000);
      row.solar += w*solar;
      row.grid += w*(cfg.power-solar);
      row.hours += w;
    });
    assert.ok(row.hours<=cfg.hours && row.water<=cfg.capacity-cfg.stock);
    assert.ok(Math.abs(row.grid+row.solar-row.hours*cfg.power)<1e-8);
    records.push(row);
  }
}
const chart = JSON.stringify(records.map(r=>[r.date.slice(-2),r.name,
  +r.water.toFixed(6),+r.grid.toFixed(6),r.hours,r.slots.join(' ')]));
const html = new URL('compare.html',import.meta.url);
const placeholder = /(<script type="application\/json" id="replay">).*?(<\/script>)/;
if (process.argv.includes('--refresh')) {
  const updated = readFileSync(html,'utf8').replace(placeholder,(_,a,b)=>a+chart+b);
  assert.ok(updated.includes(chart));
  writeFileSync(html,updated);
} else if (process.argv.includes('--csv')) {
  console.log('date_UAE,strategy,hour_starts_UAE,runtime_h,modelled_L,grid_kWh,solar_kWh,grid_AED');
  for(const r of records) console.log([r.date,r.name,r.slots.map(h=>h+':00').join(' '),r.hours,
    ...[r.water,r.grid,r.solar,r.grid*cfg.tariff].map(x=>x.toFixed(6))].join(','));
} else {
  const lines = name => records.filter(r=>r.name===name);
  const night = lines('Timer 00:00');
  const summary = Object.keys({...clocks,...feeds}).map(strategy=>{
    const days=lines(strategy), liters=total(days,'water'), grid=total(days,'grid');
    return {strategy,hours:total(days,'hours'),litres:round(liters),grid_kWh:round(grid),
      solar_kWh:round(total(days,'solar')),grid_AED:round(grid*cfg.tariff),
      grid_kWh_per_L:round(grid/liters),days_at_least_10L:days.filter(r=>r.water>=10).length,
      days_more_L_than_night:days.filter((r,i)=>r.water>night[i].water+1e-8).length,
      days_less_L_than_night:days.filter((r,i)=>r.water<night[i].water-1e-8).length};
  });
  assert.ok(readFileSync(html,'utf8').includes(chart),'Check the results in compare.html against this model');
  console.log('Simulated Liwa harvest | 1 to 31 December 2025 | UAE time | daily reset');
  console.table(summary.filter(r=>['Timer 00:00','Timer 06:00','Timer 08:00','Timer 09:00','GFS','IFS'].includes(r.strategy)));
  const sample=read('../tests/forecast-extended-2026-12-08.json')[0];
  const m=decisions.make(sample,cfg,sample.current.time);
  console.log('Separate saved example | 8 December 2026 | 10 L target');
  console.table([[2,8],[2,10],[2.37,8]].map(([budget,deadline])=>{
    const result=decisions.choose(m,10,budget,deadline);
    return {deadline_UAE:deadline+':00',budget_AED:budget,litres:round(result.best.water),
      grid_AED:round(result.best.cost),met:result.ok};
  }));
  const impact=m.ref.impact;
  console.log('Default full day | modelled kg CO2: grid',round(impact.gridKg),
    'proportional delivery',round(impact.baselineKg),'net avoided',round(impact.netKg));
  const time = stamp => new Date(stamp+4*3600000).toISOString().slice(11,16);
  const hours = model.planSite(sample,cfg,'2026-12-08T20:00').hours;
  for(const lead of [6,4]) {
    const result=model.backupWater(hours,{opening:27,reserve:15,capacity:120,draw:1,lead,dry:true});
    assert.equal(time(result.crossing),'08:00');
    assert.equal(time(result.deadline),lead===6?'02:00':'04:00');
    console.log('Dry case | reserve',time(result.crossing),'| delivery',lead,'h | request by',time(result.deadline),'UAE');
  }
}
