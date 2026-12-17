'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { sites, defaults, validateWeather, planSite } = require('../dist/model.js');
const real = JSON.parse(readFileSync(join(__dirname, 'forecast-extended-2026-12-08.json'), 'utf8'));
const within = (a, b) => assert(Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(b)), `${a} != ${b}`);

function steady() {
  const node = structuredClone(real[0]);
  node.hourly.temperature_2m.fill(28);
  node.hourly.relative_humidity_2m.fill(75);
  node.hourly.dew_point_2m.fill(23.1);
  node.hourly.surface_pressure.fill(1000);
  node.hourly.shortwave_radiation.fill(0);
  node.hourly.et0_fao_evapotranspiration.fill(0.15);
  node.hourly.precipitation.fill(0);
  return node;
}

test('the three documented model grids cover December 8 to 10 in Dubai time', () => {
  assert(validateWeather(real));
  assert.equal(sites.length, 3);
  assert.equal(real[0].hourly.time.length, 72);
  assert.equal(real[0].hourly.time[0], '2026-12-08T00:00');
  assert.equal(real[0].hourly.time.at(-1), '2026-12-10T23:00');
});

test('missing values, time gaps, wrong zone, bad dates and misaligned locations are rejected', () => {
  let d = structuredClone(real); d[0].hourly.surface_pressure[1] = null; assert(!validateWeather(d));
  d = structuredClone(real); d[1].hourly.time[1] = d[1].hourly.time[0]; assert(!validateWeather(d));
  d = structuredClone(real); d[0].hourly.time[0] = '2026-02-30T00:00'; assert(!validateWeather(d));
  d = structuredClone(real); d[0].timezone = 'UTC'; assert(!validateWeather(d));
  d = structuredClone(real); d[1].hourly.relative_humidity_2m.pop(); assert(!validateWeather(d));
  d = structuredClone(real); for (const k of Object.keys(d[1].hourly)) d[1].hourly[k].shift(); assert(!validateWeather(d));
  assert(!validateWeather(real.slice(0, 2)));
});

test('the next complete local hour starts a 24h horizon across midnight, independent of machine timezone', () => {
  const local = planSite(steady(), {}, '2026-12-08T23:15');
  const utc = planSite(steady(), {}, '2026-12-08T19:15:00Z');
  assert.deepEqual(local, utc);
  assert.equal(local.start, '2026-12-09T00:00');
  assert.equal(local.end, '2026-12-10T00:00');
  assert.equal(local.hours.length, 24);
  assert.equal(new Set(local.hours.map(h => h.time)).size, 24);
  assert.equal(local.hours.at(-1).time, '2026-12-09T23:00');
  assert.equal(planSite(steady(), {}, '2027-01-01T00:00').coveredHours, 0);
});

test('dew threshold, power, flow, efficiency, tank headroom, and no-run settings can each stop production', () => {
  const node = steady(), at = '2026-12-08T11:00';
  for (const config of [{coil: 25}, {power: 0}, {cop: 0}, {airflow: 0}, {efficiency: 0}, {rated: 0}, {capacity: 32, stock: 32}, {hours: 0}]) {
    const result = planSite(node, config, at);
    within(result.liters, 0); within(result.plannedHours, 0); within(result.cost, 0);
    assert.equal(result.best, null);
  }
  node.hourly.relative_humidity_2m.fill(4);
  node.hourly.dew_point_2m.fill(-18);
  within(planSite(node, {}, at).liters, 0);
});

test('flow and cooling power constrain production; PV never supplies energy at night', () => {
  const node = steady(), at = '2026-12-08T00:00';
  const base = planSite(node, {}, at);
  assert(base.liters > 0); within(base.solar, 0); within(base.grid, defaults.hours * defaults.power);
  within(base.cost, base.grid * defaults.tariff);
  assert(planSite(node, {airflow: 1}, at).liters < base.liters);
  assert(planSite(node, {power: .1}, at).liters < base.liters);
  assert(base.hours.every(h => h.liters <= defaults.rated));
});

test('radiation belongs to its preceding interval; selected slots minimize grid AED/L with chronological ties', () => {
  const node = steady();
  node.hourly.shortwave_radiation[13] = 1000;  // 12:00 to 13:00
  node.hourly.shortwave_radiation[14] = 1000;  // 13:00 to 14:00
  const result = planSite(node, {hours: 2, pv: 3}, '2026-12-08T00:00');
  assert.equal(result.best, '2026-12-08T12:00');
  assert.deepEqual(result.hours.filter(h => h.chosen).map(h => h.time.slice(11)), ['12:00', '13:00']);
  within(result.grid, 0); within(result.solar, 2 * defaults.power);
});

test('fractional dispatch scales electricity and generation to free tank space', () => {
  const result = planSite(steady(), {capacity:20, stock:19.75}, '2026-12-08T00:00');
  const chosen = result.hours.filter(h => h.chosen);
  assert.equal(chosen.length, 1);
  assert(chosen[0].runHours < 1);
  within(result.liters, .25);
  within(result.grid + result.solar, chosen[0].runHours * defaults.power);
  within(result.plannedHours, chosen[0].runHours);
});

test('irrigation retains protected water, waits for collection, accounts for rain and balances mass', () => {
  const node = steady();
  node.hourly.shortwave_radiation[21] = 1000;
  const config = {stock:0, reserve:0, hours:1, pv:3, dateArea:200, ghafArea:200};
  const result = planSite(node, config, '2026-12-08T00:00');
  assert.equal(result.best, '2026-12-08T20:00');
  assert.equal(result.irrigation.window, '2026-12-08T21:00');
  within(result.irrigation.dateAllocated + result.irrigation.ghafAllocated, result.liters);
  within(result.irrigation.closingStock, 0);
  assert(result.irrigation.unmet > 0);
  const reserved = planSite(node, {...config, stock:1, reserve:100}, '2026-12-08T00:00');
  within(reserved.irrigation.dateAllocated + reserved.irrigation.ghafAllocated, 0);
  assert.equal(reserved.irrigation.window, null);
  node.hourly.precipitation.fill(4);
  const rainy = planSite(node, config, '2026-12-08T00:00');
  within(rainy.irrigation.dateNeed + rainy.irrigation.ghafNeed, 0);
});

test('transport and positive or negative net operating carbon remain distinct', () => {
  const r = planSite(steady(), {}, '2026-12-08T00:00');
  within(r.impact.equivalentTrips, r.impact.replacedLiters / defaults.tanker);
  within(r.impact.dieselLiters, r.impact.equivalentTrips * defaults.km * defaults.diesel / 100);
  within(r.impact.baselineKg, r.impact.dieselLiters * 2.697);
  within(r.impact.netKg, r.impact.baselineKg-r.grid*defaults.gridFactor);
  assert(r.impact.netKg < 0);
});

test('authentic Liwa site energy and water are bounded for real grid data', () => {
  const r = planSite(real[0], {...defaults, hours:24, stock:0, reserve:0}, '2026-12-08T00:00');
  assert(Math.abs(r.liters - 19.6) < .06);
  within(r.grid+r.solar, r.plannedHours*defaults.power);
  for (const s of real) {
    const p=planSite(s, defaults, s.current.time);
    assert.equal(p.coveredHours,24);
    assert(p.liters>0 && p.liters < defaults.hours*defaults.rated);
    assert(p.irrigation.closingStock >= defaults.reserve);
    within(p.irrigation.closingStock, defaults.stock+p.liters-p.irrigation.dateAllocated-p.irrigation.ghafAllocated);
  }
});

test('water scheduled after irrigation cannot count as a tanker substitute for that dispatch', () => {
  const node=steady();
  node.hourly.shortwave_radiation[21]=1000;
  node.hourly.et0_fao_evapotranspiration[1]=0;
  const r=planSite(node, {stock:100, reserve:3, hours:1, pv:3, dateArea:.1, ghafArea:.2}, '2026-12-08T00:00');
  assert.equal(r.best, '2026-12-08T20:00');
  assert.equal(r.irrigation.window, '2026-12-08T01:00');
  assert(r.liters>0 && r.irrigation.dateAllocated>0);
  within(r.impact.replacedLiters, 0);
});
