/* Ghayth scenario model. All flows are per node. Electricity is in kWh per interval. */
(function (root) {
  'use strict';

  const hourMs = 3600000;
  const dubaiOffset = 4 * hourMs;
  const sites = [
    { id: 'liwa', name: 'Liwa date farm', place: 'Mezaira’a, Liwa', lat: 23.13, lon: 53.78, kind: 'Date farm' },
    { id: 'zayed', name: 'Madinat Zayed desert camp', place: 'Madinat Zayed', lat: 23.65, lon: 53.71, kind: 'Desert camp' },
    { id: 'reserve', name: 'Ghaf reserve pilot', place: 'Al Dhafra desert', lat: 23.30, lon: 53.59, kind: 'Reserve pilot' }
  ];
  const defaults = Object.freeze({
    airflow: 450, coil: 6, power: 1.2, cop: 2.5, efficiency: 0.8, rated: 2.5,
    pv: 1.8, tariff: 0.28, hours: 8, capacity: 120, stock: 32, reserve: 15,
    dateArea: 8, ghafArea: 6, dateK: 0.8, ghafK: 0.45, irrEff: 0.85,
    tanker: 10000, km: 80, diesel: 32, gridFactor: 0.40
  });
  const required = ['temperature_2m', 'relative_humidity_2m', 'dew_point_2m', 'surface_pressure',
    'shortwave_radiation', 'et0_fao_evapotranspiration', 'precipitation'];
  const limits = {
    temperature_2m: [-65, 65], relative_humidity_2m: [0, 100], dew_point_2m: [-85, 65],
    surface_pressure: [100, 1150], shortwave_radiation: [-2, 1600],
    et0_fao_evapotranspiration: [-2, 10], precipitation: [0, 1000]
  };
  const total = (items, get) => items.reduce((sum, item) => sum + get(item), 0);

  function parseDubaiHour(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:00$/.test(value)) return NaN;
    const stamp = Date.parse(value + '+04:00');
    if (!Number.isFinite(stamp) || dubaiIso(stamp) !== value) return NaN;
    return stamp;
  }

  function dubaiIso(stamp) {
    return new Date(stamp + dubaiOffset).toISOString().slice(0, 16);
  }

  function anchorTimestamp(value) {
    if (value instanceof Date) return value.getTime();
    if (typeof value !== 'string') return NaN;
    const str = value.trim();
    return Date.parse(/(?:z|[+-]\d{2}:?\d{2})$/i.test(str) ? str : str + '+04:00');
  }

  function validNode(node) {
    if (!node || node.timezone !== 'Asia/Dubai' || node.utc_offset_seconds !== 14400) return false;
    const data = node.hourly;
    if (!data || !Array.isArray(data.time) || data.time.length < 25) return false;
    let previous;
    for (const localTime of data.time) {
      const instant = parseDubaiHour(localTime);
      if (!Number.isFinite(instant) || (previous !== undefined && instant - previous !== hourMs)) return false;
      previous = instant;
    }
    return required.every(key => {
      const values = data[key], [lo, hi] = limits[key];
      return Array.isArray(values) && values.length === data.time.length &&
        values.every(value => Number.isFinite(value) && value >= lo && value <= hi);
    });
  }

  function validateWeather(list) {
    if (!Array.isArray(list) || list.length !== sites.length || !list.every(validNode)) return false;
    const first = list[0].hourly.time;
    return list.every(node => node.hourly.time.length === first.length && node.hourly.time[0] === first[0]);
  }

  function normalized(input) {
    const cfg = {};
    for (const [key, fallback] of Object.entries(defaults)) {
      const raw = input && input[key];
      const value = raw === '' || raw == null ? fallback : Number(raw);
      cfg[key] = Number.isFinite(value) ? Math.max(0, value) : fallback;
    }
    cfg.efficiency = Math.min(1, cfg.efficiency);
    cfg.irrEff = Math.min(1, Math.max(0.01, cfg.irrEff));
    cfg.hours = Math.min(24, cfg.hours);
    cfg.stock = Math.min(cfg.capacity, cfg.stock);
    cfg.reserve = Math.min(cfg.capacity, cfg.reserve);
    return cfg;
  }

  function saturatedPressure(temp) {
    return 6.112 * Math.exp(17.62 * temp / (243.12 + temp));
  }

  function condensate(temp, rh, dew, pressure, cfg) {
    if (dew <= cfg.coil || temp <= cfg.coil || !cfg.power || !cfg.efficiency || !cfg.airflow) return 0;
    const inletPressure = saturatedPressure(temp) * rh / 100;
    const coilPressure = saturatedPressure(cfg.coil);
    if (inletPressure <= coilPressure || inletPressure >= pressure) return 0;
    const humidityRatio = vapour => 0.621945 * vapour / (pressure - vapour);
    const inletRatio = humidityRatio(inletPressure), coilRatio = humidityRatio(coilPressure);
    const enthalpy = (temperature, ratio) => 1.006 * temperature + ratio * (2501 + 1.86 * temperature);
    const coolingLoad = enthalpy(temp, inletRatio) - enthalpy(cfg.coil, coilRatio);
    const airMass = cfg.airflow * (pressure - inletPressure) * 100 / (287.05 * (temp + 273.15));
    const cooledMass = Math.min(airMass, 3600 * cfg.power * cfg.cop / coolingLoad);
    return Math.max(0, Math.min(cfg.rated, cooledMass * (inletRatio - coilRatio) * cfg.efficiency));
  }

  function makeHour(data, i, cfg) {
    const time = data.time[i], temp = data.temperature_2m[i], dew = data.dew_point_2m[i];
    const rh = data.relative_humidity_2m[i];
    // The API labels these amounts at the END of the hour, while temperature is instantaneous.
    const radiation = Math.max(0, data.shortwave_radiation[i + 1]);
    const et0 = Math.max(0, data.et0_fao_evapotranspiration[i + 1]);
    const rain = data.precipitation[i + 1];
    const liters = condensate(temp, rh, dew, data.surface_pressure[i], cfg);
    const solar = liters > 0 ? Math.min(cfg.power, cfg.pv * 0.82 * radiation / 1000) : 0;
    const grid = liters > 0 ? cfg.power - solar : 0;
    return {time, temp, rh, dew, radiation, et0, rain, liters, grid, solar,
      end: data.time[i + 1], chosen: false, runHours: 0, plannedLiters: 0, plannedGrid: 0, plannedSolar: 0};
  }

  function schedule(hours, cfg) {
    const candidates = hours.filter(h => h.liters > 0);
    const gridPerLiter = h => h.grid / h.liters;
    candidates.sort((a, b) => (gridPerLiter(a) - gridPerLiter(b)) * cfg.tariff ||
      gridPerLiter(a) - gridPerLiter(b) || b.liters - a.liters || a.time.localeCompare(b.time));
    let runtime = cfg.hours, freeSpace = cfg.capacity - cfg.stock, best = null;
    for (const hour of candidates) {
      if (runtime <= 1e-9 || freeSpace <= 1e-9) break;
      const fraction = Math.min(1, runtime, freeSpace / hour.liters);
      hour.chosen = true;
      hour.runHours = fraction;
      hour.plannedLiters = hour.liters * fraction;
      hour.plannedGrid = hour.grid * fraction;
      hour.plannedSolar = hour.solar * fraction;
      runtime -= fraction;
      freeSpace -= hour.plannedLiters;
      if (!best) best = hour.time;
    }
    return best;
  }

  function irrigationPlan(hours, cfg) {
    const eto = total(hours, h => h.et0), effectiveRain = 0.8 * total(hours, h => h.rain);
    const need = (area, kc) => Math.max(0, eto * kc - effectiveRain) * area / cfg.irrEff;
    const dateNeed = need(cfg.dateArea, cfg.dateK), ghafNeed = need(cfg.ghafArea, cfg.ghafK);
    const demand = dateNeed + ghafNeed;
    let stored = cfg.stock, choice = null;
    // Dispatch at an interval's end. Only water already collected by then is eligible.
    // Prefer the greatest demand coverage, then a dry, lower-ET0 interval, then the earliest.
    for (const hour of hours) {
      stored += hour.plannedLiters;
      const available = Math.max(0, stored - cfg.reserve), delivered = Math.min(available, demand);
      const betterCoverage = !choice || delivered > choice.delivered + 1e-8;
      const equalCoverage = choice && Math.abs(delivered - choice.delivered) <= 1e-8;
      const lowerLoss = choice && (hour.rain < choice.rain || (hour.rain === choice.rain && hour.et0 < choice.et0));
      if (delivered > 0 && (betterCoverage || (equalCoverage && lowerLoss))) {
        choice = {time: hour.end, delivered, available, harvest: Math.max(0, stored - cfg.stock), rain: hour.rain, et0: hour.et0};
      }
    }
    const delivered = choice ? choice.delivered : 0;
    const dateAllocated = demand ? delivered * dateNeed / demand : 0;
    const ghafAllocated = delivered - dateAllocated;
    return {window: choice ? choice.time : null, dateNeed, ghafNeed, dateAllocated, ghafAllocated,
      available: choice ? choice.available : Math.max(0, stored - cfg.reserve), unmet: Math.max(0, demand - delivered),
      closingStock: Math.max(0, stored - delivered), harvestAtDispatch: choice ? choice.harvest : 0, effectiveRain, et0: eto};
  }

  function planSite(node, config, anchorLocalISO) {
    if (!validNode(node)) throw new TypeError('A complete hourly forecast in Asia/Dubai is required.');
    const data = node.hourly, cfg = normalized(config);
    const anchor = anchorTimestamp(anchorLocalISO ?? node.current?.time ?? data.time[0]);
    if (!Number.isFinite(anchor)) throw new TypeError('A valid forecast anchor time is required.');
    const startStamp = Math.ceil(anchor / hourMs) * hourMs, stop = startStamp + 24 * hourMs;
    const hours = [];
    for (let i = 0; i + 1 < data.time.length; i++) {
      const stamp = parseDubaiHour(data.time[i]);
      if (stamp >= startStamp && stamp < stop) hours.push(makeHour(data, i, cfg));
    }
    const best = schedule(hours, cfg), irrigation = irrigationPlan(hours, cfg);
    const liters = total(hours, h => h.plannedLiters), grid = total(hours, h => h.plannedGrid);
    const solar = total(hours, h => h.plannedSolar), plannedHours = total(hours, h => h.runHours);
    const replacedLiters = Math.min(irrigation.harvestAtDispatch, irrigation.dateAllocated + irrigation.ghafAllocated);
    const equivalentTrips = cfg.tanker ? replacedLiters / cfg.tanker : 0;
    const dieselLiters = equivalentTrips * cfg.km * cfg.diesel / 100;
    const baselineKg = dieselLiters * 2.697, gridKg = grid * cfg.gridFactor;
    const impact = {replacedLiters, equivalentTrips, dieselLiters, baselineKg, gridKg, netKg: baselineKg - gridKg};
    return {hours, liters, grid, solar, cost: grid * cfg.tariff, plannedHours, irrigation, impact, best,
      start: dubaiIso(startStamp), end: dubaiIso(stop), coveredHours: hours.length};
  }

  function backupWater(hours, {opening, reserve, capacity, draw, lead, dry}) {
    if (!hours.length) return {points:[], crossing:null, deadline:null, start:null};
    const start = parseDubaiHour(hours[0].time);
    let tank = Math.min(capacity, Math.max(0, opening));
    let crossing = tank <= reserve ? start : null;
    const points = [{time:start, litres:tank}];
    for (const hour of hours) {
      const t = parseDubaiHour(hour.time);
      const clock = Number(hour.time.slice(11,13));
      const harvest = dry && (clock >= 20 || clock < 8) ? 0 : hour.plannedLiters;
      const rate = harvest - draw;
      if (crossing === null && rate < 0 && tank + rate <= reserve) {
        crossing = t + (tank - reserve) / -rate * hourMs;
      }
      tank = Math.max(0, Math.min(capacity, tank + rate));
      points.push({time:t+hourMs, litres:tank});
    }
    return {points, crossing, deadline:crossing === null ? null : crossing-lead*hourMs, start};
  }

  function spareAt(node, config, anchor) {
    const cfg = normalized(config);
    const baseline = planSite(node, cfg, anchor);
    const extra = baseline.hours.map(h => {
      const solar = Math.min(cfg.power, Math.max(0,cfg.pv*.82*h.radiation/1000-h.plannedSolar));
      return {...h, solar, grid:cfg.power-solar, chosen:false, runHours:0, plannedLiters:0, plannedGrid:0, plannedSolar:0};
    });
    schedule(extra,{...cfg, stock:Math.min(cfg.capacity, cfg.stock+baseline.liters)});
    const combined = baseline.hours.map((h,i)=>({...h,plannedLiters:h.plannedLiters+extra[i].plannedLiters}));
    const added = irrigationPlan(combined,cfg);
    const night = baseline.hours.filter(h=>Number(h.time.slice(11,13))>=18 || Number(h.time.slice(11,13))<6);
    return {useful:Math.max(0,baseline.irrigation.unmet-added.unmet), extra:total(extra,h=>h.plannedLiters),
      headroom:Math.max(0,cfg.capacity-cfg.stock-baseline.liters),unmet:baseline.irrigation.unmet,
      rh:night.length?total(night,h=>h.rh)/night.length:null,stock:cfg.stock,capacity:cfg.capacity};
  }

  function coolingStore(hours, config, {enabled, loss, capacity}) {
    const cfg = normalized(config);
    let thermal=0, chargedElectrical=0, saved=0, lost=0;
    let lastDaylight=false;
    for (const h of hours) {
      const clock=Number(h.time.slice(11,13));
      const daytime=clock>=7 && clock<18;
      if (lastDaylight && !daytime) {
        const lossKwh=thermal*Math.min(100,Math.max(0,loss))/100;
        thermal-=lossKwh; lost+=lossKwh;
      }
      lastDaylight=daytime;
      if (!enabled || !cfg.cop) continue;
      if (daytime) {
        const surplus=Math.max(0,cfg.pv*.82*h.radiation/1000-h.plannedSolar);
        const charge=Math.min(surplus, Math.max(0,capacity-thermal)/(cfg.cop*.90));
        chargedElectrical+=charge; thermal+=charge*cfg.cop*.90;
      } else {
        const offset=Math.min(thermal/cfg.cop, h.plannedGrid*.85);
        saved+=offset; thermal-=offset*cfg.cop;
      }
    }
    const base=total(hours,h=>h.plannedGrid);
    return {base,grid:Math.max(0,base-saved),saved,cost:saved*cfg.tariff,litres:total(hours,h=>h.plannedLiters),
      chargedElectrical,lost,remaining:Math.max(0,thermal)};
  }

  const api = Object.freeze({sites, defaults, validateWeather, planSite, backupWater, spareAt, coolingStore});
  root.GhaythModel = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
