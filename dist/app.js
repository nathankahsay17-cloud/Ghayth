(function(){
"use strict";
const {el,esc,icon,dec,nav,metric,fact,field,load,save,notice,csv,id}=WaslUI;
const {sites,defaults,validateWeather,planSite}=GhaythModel;
const format=(v,d=1)=>Number(v).toLocaleString('en-GB',{minimumFractionDigits:d,maximumFractionDigits:d});
const short=t=>t?new Intl.DateTimeFormat('en-GB',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'UTC',hourCycle:'h23'}).format(new Date(t+'Z')):'Not available';
const clock=t=>t?t.slice(11,16):'Not available';
const srcLabel={saved:'Saved forecast',live:'Live forecast',cached:'Cached forecast'};
const icons=['palm','camp','leaf'];
const pageText={
 advisor:['Planning · Al Dhafra','Farm assistant','Choose a water target and compare the cost of running now or waiting for better conditions.','Open harvest planner','sliders','planner'],
 scenarios:['Water operations · Planning','Water scenarios','Test tanker timing, generator placement and solar cooling across Al Dhafra.','Open harvest planner','sliders','planner'],
 overview:['Water operations · Al Dhafra','Atmospheric water grid','Plan when to collect water from the air across Liwa farms, desert camps and native trees.','Ask about my farm','sliders','advisor'],
 planner:['Water operations · Simulation','Harvest scheduling','Balance water yield, power use and tank capacity across the next 24 forecast hours.','Network overview','grid','overview'],
 ledger:['Water operations · Field records','Water impact ledger','Compare field readings, displaced delivery volumes and estimated transport emissions.','Add meter reading','plus','add']
};
const baseSpecs=[
 ['airflow','Airflow (m³/h)',1,100000,1],['coil','Coil temperature (°C)',1,24,.1],
 ['power','Electrical draw (kW)',.01,1000,.01],['hours','Maximum run hours',0,24,1],
 ['stock','Opening tank level (L)',0,1000000,.1],['capacity','Tank capacity (L)',1,1000000,.1]
];
const extraSpecs=[
 ['pv','Solar array peak (kW)',0,10000,.1],['tariff','Grid rate (AED/kWh)',0,100,.0001],['cop','Cooling COP',.1,12,.1],['efficiency','Capture efficiency (0 to 1)',0,1,.01],['rated','Maximum yield (L/h)',.01,10000,.01],
 ['reserve','Protected tank reserve (L)',0,1000000,.1],['dateArea','Date palm wetting area (m²)',0,100000,.1],['ghafArea','Ghaf wetting area (m²)',0,100000,.1],['dateK','Date palm crop coefficient',0,2,.01],['ghafK','Ghaf crop coefficient',0,2,.01],['irrEff','Irrigation efficiency (0 to 1)',.01,1,.01],
 ['tanker','Delivery tanker volume (L)',1,1000000,1],['km','Delivery round trip (km)',0,5000,.1],['diesel','Tanker use (L/100 km)',0,250,.1],['gridFactor','Grid factor (kg CO₂/kWh)',0,2,.01]
];
const specs=baseSpecs.concat(extraSpecs);
let config=load('ghayth-profiles-v1',{});if(!config||Array.isArray(config)||typeof config!=='object')config={};
function base(s){const out={...defaults};for(const [k,,min,max] of specs){const v=config[s.id]?.[k];if(Number.isFinite(v)&&v>=min&&v<=max)out[k]=v;}out.stock=Math.min(out.stock,out.capacity);out.reserve=Math.min(out.reserve,out.capacity);return out;}
let prefs=load('ghayth-prefs-v2',{})||{};
function profile(s){return FarmDecisions.config(base(s),prefs[s.id]);}
let records=load('ghayth-meter-v1',[]);if(!Array.isArray(records))records=[];
const cached=load('ghayth-forecast-v1',null);
let weather=cached&&validateWeather(cached.data)?cached.data:GhaythSnapshot;
let source=weather===GhaythSnapshot?'saved':'cached';
let fetchedAt=source==='saved'?'2026-12-08T06:17:55Z':cached.at;
let current=0, plans=[], map,markers=[],page='overview', busy=false;
function makePlans(){const anchor=weather[0].current?.time??weather[0].hourly.time[0];plans=sites.map((s,i)=>planSite(weather[i],profile(s),anchor));}
function statusText(){el('status').className='chip '+(source==='live'?'green':'gold');el('status').innerHTML='<i class="dot"></i>'+srcLabel[source];}
function total(key){return plans.reduce((n,p)=>n+p[key],0);}
function selectOptions(){return sites.map((s,i)=>'<option value="'+i+'">'+esc(s.name)+'</option>').join('');}
function displayPage(v,resetScroll=false){
 page=Object.hasOwn(pageText,v)?v:'overview';nav(page);
 const [k,h,sub,btn,ico]=pageText[page];el('hero-kicker').textContent=k;el('hero-title').textContent=h;el('hero-sub').textContent=sub;el('hero-action').innerHTML=icon(ico)+esc(btn);el('metrics').hidden=page!=='overview';
 if(page==='overview'){drawOverview();setTimeout(()=>map?.invalidateSize(),50);}else if(page==='planner'){drawForm();drawSchedule();}else if(page==='scenarios'){GhaythScenarios.show(weather,sites.map(profile),current,source);}else if(page==='advisor'){farm.show();}else drawLedger();
 if(resetScroll)window.scrollTo(0,0);
}
function go(v){if(location.hash.slice(1)!==v){location.hash=v;}else displayPage(v,true);}
function showMap(){
 if(!map){map=L.map('network-map',{scrollWheelZoom:false,zoomControl:false,attributionControl:true,minZoom:7,maxZoom:13});LiwaMap.add(map,{theme:'sand',route:false});map.fitBounds(sites.map(s=>[s.lat,s.lon]),{padding:[15,14],maxZoom:10});}
 markers.forEach(m=>m.remove());markers=sites.map((s,i)=>L.circleMarker([s.lat,s.lon],{radius:i===current?8:5,color:'#fff',weight:2,fillColor:i===current?'#165e49':'#ad8441',fillOpacity:1}).addTo(map).bindTooltip(s.name).on('click',()=>setSite(i)));
}
function drawOverview(){
 const p=plans[current],s=sites[current],c=profile(s),h=p.hours[0];statusText();
 el('metrics').innerHTML=metric('Pilot grid',sites.length,'sites','Farm, desert camp and reserve','grid')+metric('Planned harvest',format(total('liters')),'L','Forecast across all sites','drop')+metric('Solar contribution',format(total('solar')),'kWh','Coincident PV energy','sun')+metric('Grid electricity',format(total('cost'),2),'AED','Modeled plan cost','wallet');
 el('sites').innerHTML=sites.map((s,i)=>'<button type="button" class="pick '+(i===current?'selected':'')+'" data-site="'+i+'" aria-pressed="'+(i===current)+'"><span class="sym '+(i===1?'gold':'')+'">'+icon(icons[i])+'</span><span><strong>'+esc(s.name)+'</strong><small>'+esc(s.kind)+'</small></span><span class="end">'+format(plans[i].liters)+' L</span></button>').join('');
 el('source-note').textContent=srcLabel[source]+' · '+new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Dubai',hourCycle:'h23'}).format(new Date(fetchedAt))+' UAE. Three illustrative pilot sites.';
 el('site-name').textContent=s.name;el('site-place').textContent=s.place+' · '+s.lat.toFixed(2)+'° N, '+s.lon.toFixed(2)+'° E';el('site-period').textContent=p.hours.length+' h forecast';
 const condition=weather[current].current;el('site-facts').innerHTML=fact('Forecast humidity',format(condition?.relative_humidity_2m??h?.rh??0,0)+'%')+fact('Air temperature',format(condition?.temperature_2m??h?.temp??0)+' °C')+fact('Planned collection',format(p.liters)+' L');
 drawChart(p);el('chart-caption').textContent=short(p.start)+' to '+short(p.end)+' UAE · Generic unit, '+format(c.airflow,0)+' m³/h airflow and '+format(c.coil,0)+' °C coil. Output is a model estimate.';
 const ir=p.irrigation;
 const plant=(name,alloc,need)=>'<div class="plant-row"><span>'+name+'</span><progress max="'+Math.max(need,.01)+'" value="'+alloc+'" aria-label="'+name+' allocation"></progress><strong>'+format(alloc)+' / '+format(need)+' L</strong></div>';
 el('irrigation').innerHTML=plant('Date palms',ir.dateAllocated,ir.dateNeed)+plant('Ghaf trees',ir.ghafAllocated,ir.ghafNeed)+'<p class="hint">Planned dispatch '+(ir.window?short(ir.window)+' UAE':'pending')+' · '+format(ir.unmet)+' L demand unfilled · '+format(c.reserve)+' L tank reserve.</p>';
 showMap();
}
function drawChart(p){
 const hours=p.hours;if(!hours.length){el('chart').textContent='No forecast hours available.';return;}
 const W=720,H=169,x0=35,x1=684,y0=137,y1=16;
 const top=Math.max(1,Math.ceil(Math.max(...hours.map(h=>h.liters))*2)/2);
 const col=(x1-x0)/hours.length;
 let svg='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Bars show potential liters per hour. Gold line shows relative humidity."><title>Hourly water generation potential and humidity</title>';
 for(let j=0;j<=4;j++){let y=y0-(y0-y1)*j/4;svg+='<path d="M'+x0+' '+y+'h'+(x1-x0)+'" stroke="#dfe6dc" stroke-dasharray="3 4"/><text x="'+(x0-6)+'" y="'+(y+4)+'" text-anchor="end" fill="#596d60" font-size="11">'+format(top*j/4,1)+'</text><text x="'+(x1+6)+'" y="'+(y+4)+'" fill="#866633" font-size="11">'+(25*j)+'%</text>';}
 const pts=[];hours.forEach((h,i)=>{const x=x0+i*col+col/2,y=y0-(y0-y1)*h.liters/top;svg+='<rect x="'+(x-col*.3)+'" y="'+y+'" width="'+(col*.60)+'" height="'+(y0-y)+'" fill="'+(h.chosen?'#2d7556':'#a9c5aa')+'" rx="2"><title>'+esc(h.time)+' · '+format(h.liters,2)+' L/h · '+h.rh+'% RH</title></rect>';pts.push(x+','+(y0-(y0-y1)*h.rh/100));if(i%4===0||i===hours.length-1)svg+='<text x="'+x+'" y="157" text-anchor="middle" font-size="11" fill="#5b6e60">'+clock(h.time)+'</text>';});
 el('chart').innerHTML=svg+'<polyline fill="none" stroke="#ac8544" stroke-width="2.5" points="'+pts.join(' ')+'"/></svg>';
}
function setSite(i){if(!Number.isInteger(i)||!sites[i])return;current=i;farm.save();displayPage(page);}
function drawForm(){
 const s=sites[current],c=base(s);el('planner-site').value=String(current);el('profile-heading').textContent=s.name;el('plan-error').hidden=true;
 const controls=a=>a.map(([k,label,min,max,step])=>field(label,'p-'+k,c[k],'number','min="'+min+'" max="'+max+'" step="'+step+'" required')).join('');
 el('main-fields').innerHTML=controls(baseSpecs);el('extra-fields').innerHTML=controls(extraSpecs);
}
function drawSchedule(){
 const p=plans[current],slots=p.hours.filter(h=>h.chosen);
 el('plan-results').innerHTML='<div class="facts">'+fact('Harvest',format(p.liters)+' L')+fact('Grid use',format(p.grid)+' kWh')+fact('Cost','AED '+format(p.cost,2))+'</div><div class="line"></div><p class="description">'+format(p.plannedHours)+' operating hours from '+short(p.start)+' UAE. Slots are ranked by modeled grid cost per liter.</p>'+(slots.length?'<div class="plan-list">'+slots.map(h=>'<div class="slot"><b>'+clock(h.time)+'</b><small>'+esc(h.time.slice(8,10))+' '+new Intl.DateTimeFormat('en-GB',{month:'short',timeZone:'UTC'}).format(new Date(h.time+'Z'))+' · '+format(h.plannedLiters)+' L</small></div>').join('')+'</div>':'<p class="empty">The current conditions and limits allow no production.</p>')+'<div class="note gold mt">This dispatch plan simulates a generic atmospheric water generator. A connected unit would need a calibrated performance curve and a control interface.</div>';
}
function drawLedger(){
 const t=records.reduce((a,x)=>({water:a.water+x.closing-x.opening,used:a.used+x.replaced,net:a.net+x.net}),{water:0,used:0,net:0});
 el('meter-facts').innerHTML=fact('Recorded harvest',format(t.water)+' L')+fact('Delivery replaced',format(t.used)+' L')+fact('Net comparison',format(t.net,2)+' kg CO₂');
 el('meter-rows').innerHTML=records.length?'<div class="table-wrap"><table><thead><tr><th>Site / reference</th><th>Harvest</th><th>Replaced</th><th>Logged UAE</th></tr></thead><tbody>'+[...records].reverse().map(r=>'<tr><td class="wrap">'+esc(r.site)+'<br><small>'+esc(r.ref)+'</small></td><td>'+format(r.closing-r.opening)+' L</td><td>'+format(r.replaced)+' L</td><td>'+esc(new Date(r.at).toLocaleString('en-GB',{timeZone:'Asia/Dubai',dateStyle:'short',timeStyle:'short'}))+'</td></tr>').join('')+'</tbody></table></div>':'<p class="empty">No field readings recorded. Add opening and closing meter values to start a traceable record.</p>';
 el('export-meter').disabled=records.length===0;
 const sum=k=>plans.reduce((n,p)=>n+p.impact[k],0);
 const row=(k,v)=>'<dt>'+k+'</dt><dd>'+v+'</dd>';
 el('transport').innerHTML='<dl class="twoline">'+row('Planned supply substitution',format(sum('replacedLiters'))+' L')+row('Equivalent tanker loads',format(sum('equivalentTrips'),5))+row('Diesel baseline',format(sum('baselineKg'),3)+' kg CO₂')+row('Grid electricity estimate',format(sum('gridKg'),3)+' kg CO₂')+row('Net operational difference',format(sum('netKg'),3)+' kg CO₂')+'</dl><p class="note gold">A negative value means generation uses more operational CO₂ than the estimated delivery baseline. Fractional loads represent water volume. Certified credits require independent verification.</p>';
}
function openMeter(){el('meter-form').reset();el('meter-site').value=String(current);el('meter-error').hidden=true;el('meter-modal').showModal();}
el('meter-form').addEventListener('submit',e=>{
 e.preventDefault();const i=Number(el('meter-site').value),s=sites[i],c=profile(s),opening=+el('opening').value,closing=+el('closing').value,replaced=+el('replaced').value,gridUse=+el('grid-use').value,ref=el('reference').value.trim();
 const same=records.filter(r=>r.site===s.name);let error='';
 if(closing<=opening||replaced>closing-opening)error='Closing must exceed opening, and the replaced volume must fit inside this reading.';
 if(!ref||same.some(r=>r.ref.toLowerCase()===ref.toLowerCase()||(opening<r.closing&&closing>r.opening)))error='Use a unique reference and a cumulative range that does not overlap another reading at this site.';
 if(error){el('meter-error').textContent=error;el('meter-error').hidden=false;return;}
 const equivalent=replaced/c.tanker,baseline=equivalent*c.km*c.diesel/100*2.697,net=baseline-gridUse*c.gridFactor;
 const row={id:id(),at:new Date().toISOString(),site:s.name,ref,opening,closing,replaced,gridUse,tanker:c.tanker,km:c.km,diesel:c.diesel,gridFactor:c.gridFactor,equivalent,baseline,net};
 const updated=[...records,row];if(!farm.save(updated)){notice('Browser storage is unavailable. The reading could not be saved.');return;}records=updated;el('meter-modal').close();drawLedger();notice('Meter reading recorded.');
});
el('export-meter').onclick=()=>{if(!records.length)return;const keys=Object.keys(records[0]);
 const titles={id:'رقم القراءة',at:'وقت التسجيل بالتوقيت العالمي',site:'الموقع',ref:'المرجع',opening:'القراءة الابتدائية باللتر',closing:'القراءة النهائية باللتر',replaced:'المياه المستبدلة باللتر',gridUse:'استهلاك الشبكة بالكيلوواط ساعة',tanker:'سعة الصهريج باللتر',km:'مسافة الرحلة بالكيلومتر',diesel:'استهلاك الديزل باللتر لكل 100 كم',gridFactor:'معامل انبعاثات الشبكة',equivalent:'ما يعادل حمولات الصهاريج',baseline:'انبعاثات النقل المرجعية',net:'صافي فرق الانبعاثات'};
 const columns=SiteLanguage.rtl()?keys.map(k=>titles[k]||k):keys;csv('ghayth-meter-ledger.csv',[columns,...records.map(r=>keys.map(k=>k==="site"?SiteLanguage.local(r[k]):r[k]))]);};
el('plan-form').onsubmit=e=>{e.preventDefault();const c=Object.fromEntries(specs.map(([k])=>[k,+el('p-'+k).value]));if(c.stock>c.capacity||c.reserve>c.capacity){el('plan-error').textContent='Opening stock and protected reserve must each fit in this tank.';el('plan-error').hidden=false;return;}config[sites[current].id]=c;farm.save();el('plan-error').hidden=true;makePlans();drawSchedule();notice('Harvest plan updated for '+sites[current].name+'.');};
el('reset-profile').onclick=()=>{delete config[sites[current].id];farm.save();makePlans();drawForm();drawSchedule();notice('Default profile restored.');};
async function refresh(silent=false){
 if(busy)return;busy=true;el('refresh').disabled=true;const guard=new AbortController(),timeout=setTimeout(()=>guard.abort(),24000);
 const params=new URLSearchParams({latitude:sites.map(s=>s.lat).join(','),longitude:sites.map(s=>s.lon).join(','),hourly:'temperature_2m,relative_humidity_2m,dew_point_2m,surface_pressure,shortwave_radiation,et0_fao_evapotranspiration,precipitation',current:'temperature_2m,relative_humidity_2m',timezone:'Asia/Dubai',forecast_days:'3'});
 try{await Portal.ready;const opt={signal:guard.signal,cache:'no-store'};let r;if(Portal.online)try{r=await fetch('/api/forecast',opt);}catch{}if(!r?.ok)r=await fetch('https://api.open-meteo.com/v1/forecast?'+params,opt);if(!r.ok)throw Error('weather');const d=await r.json();if(!validateWeather(d))throw Error('data');weather=d;fetchedAt=new Date().toISOString();source='live';save('ghayth-forecast-v1',{data:d,at:fetchedAt});makePlans();statusText();if(page==='overview')drawOverview();if(page==='planner')drawSchedule();if(page==='ledger')drawLedger();if(page==='advisor')farm.weatherUpdate();if(page==='scenarios')GhaythScenarios.show(weather,sites.map(profile),current,source);if(!silent)notice('Open-Meteo forecast refreshed.');}
 catch{if(!silent)notice('Weather service unavailable. Showing the dated '+srcLabel[source==='live'?'cached':source].toLowerCase()+'.');if(source==='live'){source='cached';statusText();if(page==='overview')drawOverview();}}
 finally{clearTimeout(timeout);busy=false;el('refresh').disabled=false;}
}
el('scenario-site').innerHTML=el('planner-site').innerHTML=el('meter-site').innerHTML=selectOptions();el('scenario-site').onchange=e=>setSite(+e.target.value);el('planner-site').onchange=e=>setSite(+e.target.value);el('sites').onclick=e=>{const b=e.target.closest('[data-site]');if(b)setSite(+b.dataset.site);};
el('hero-action').onclick=()=>{const target=pageText[page][5];if(target==='add')openMeter();else go(target);};
el('meter-close').onclick=()=>el('meter-modal').close();el('meter-add').onclick=openMeter;el('refresh').onclick=()=>refresh();
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>go(b.dataset.view));window.addEventListener('hashchange',()=>displayPage(location.hash.slice(1),true));
const farm=FarmTools({
 get current(){return current;},get weather(){return weather;},get source(){return srcLabel[source];},get prefs(){return prefs;},get page(){return page;},base,profile,go,
 change(values){Object.assign(config[sites[current].id]??={},values);makePlans();},
 set(i){current=i;},snapshot(){return {active:sites[current].id,profiles:config,prefs,records};},
 restore(s){config=s.profiles||{};prefs=s.prefs||{};records=Array.isArray(s.records)?s.records.filter(v=>v&&typeof v.ref==='string'&&typeof v.site==='string'):[];current=Math.max(0,sites.findIndex(v=>s.active===v.id));makePlans();displayPage(page);}
});
dec();makePlans();statusText();displayPage(location.hash.slice(1));if(location.protocol!=='file:')refresh(true);
})();