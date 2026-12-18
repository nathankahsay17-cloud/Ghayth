(function(){
  'use strict';
  const {el,esc}=WaslUI, {sites,planSite,spareAt,backupWater,coolingStore}=GhaythModel;
  const fmt=(x,d=1)=>Number(x).toFixed(d);
  const clock=t=>new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Dubai',hour:'numeric',minute:'2-digit'}).format(t);
  const day=t=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dubai',day:'numeric',month:'short'}).format(t);
  const read=(id,fallback)=>{const input=el(id);return input.value!==''&&input.validity.valid?Number(input.value):fallback;};
  let state=null,tab='tanker',dry=false,full=false,placed=0,map,pins,spare;
  function evening(node){
    const now=node.current?.time??node.hourly.time[0];
    return node.hourly.time.find(t=>t>=now && t.endsWith('T20:00'))??node.hourly.time.find(t=>t>=now)??now;
  }
  function drawTanker(){
    const {weather,profiles,index,source}=state, cfg=profiles[index], node=weather[index];
    const opening=Math.min(cfg.capacity,read('night-opening',27));
    const schedule=planSite(node,{...cfg,stock:opening},evening(node));
    const lead=read('tanker-lead',6), draw=read('night-draw',1);
    const risk=backupWater(schedule.hours,{opening,reserve:cfg.reserve,capacity:cfg.capacity,draw,lead,dry});
    el('lead-value').textContent=lead+' hours';el('dry-night').setAttribute('aria-pressed',String(dry));
    el('dry-night').textContent=dry?'Restore forecast night':'Simulate a dry night';
    el('tanker-assumption').textContent='Protected reserve '+fmt(cfg.reserve)+' L · '+(dry?'Dry night scenario':'Forecast harvest')+' · projected decision, UAE time.';
    if(!risk.points.length){el('tanker-nearby').textContent=el('tanker-decision').textContent='No hourly data available for this night.';el('tank-curve').replaceChildren();el('reserve-summary').textContent='';el('night-period').textContent='';return;}
    el('night-period').textContent=sites[index].name+' · '+day(risk.start)+' from '+clock(risk.start)+' UAE · '+source+' forecast';
    const due=risk.deadline!==null;
    const label=due?(risk.deadline<=risk.start?'Request backup water now':'Request backup water by '+clock(risk.deadline)):'Reserve holds through this forecast';
    el('tanker-nearby').textContent=label+(due&&risk.deadline>risk.start?' · '+day(risk.deadline)+' UAE':'');
    let detail=due?'Projected reserve at '+clock(risk.crossing)+' on '+day(risk.crossing)+'. ':'The projected tank stays above the protected reserve for '+schedule.coveredHours+' hours. ';
    if(due)detail+=risk.deadline<risk.start?'The modeled ordering deadline has passed at the start of this scenario.':'Delivery lead time is '+lead+' hours. Deadline '+day(risk.deadline)+' UAE.';
    el('tanker-decision').innerHTML='<div class="kicker">'+(dry?'Dry night test':'Forecast night')+'</div><strong>'+esc(label)+'</strong><p>'+esc(detail)+'</p>';
    const pts=risk.points,hi=Math.max(cfg.reserve*1.2,...pts.map(p=>p.litres),1),x=i=>28+(565*i/(pts.length-1)),y=l=>113-86*l/hi;
    const curve=pts.map((p,i)=>x(i).toFixed(1)+','+y(p.litres).toFixed(1)).join(' ');
    const mark=risk.crossing===null?'':'<circle cx="'+x((risk.crossing-risk.start)/3600000)+'" cy="'+y(cfg.reserve)+'" r="5" fill="#94652b"/>';
    el('tank-curve').innerHTML='<svg viewBox="0 0 630 148" role="img" aria-label="Projected tank litres over time and the protected reserve"><path d="M28 '+y(cfg.reserve)+'H596" stroke="#ad8441" stroke-width="2" stroke-dasharray="5 5"/><polyline points="'+curve+'" fill="none" stroke="#29694e" stroke-width="4"/>'+mark+'<text x="28" y="140">'+clock(risk.start)+'</text><text x="596" y="140" text-anchor="end">'+clock(pts.at(-1).time)+'</text></svg>';
    el('reserve-summary').textContent='Green line: projected tank. Dashed line: '+fmt(cfg.reserve)+' L protected reserve. Opening tank '+fmt(opening)+' L; water use '+fmt(draw)+' L/h.';
  }
  function rows(){
    const {weather,profiles}=state,anchor=weather[0].current?.time??weather[0].hourly.time[0];
    const baseline=weather.map((n,i)=>spareAt(n,profiles[i],anchor));
    const wet=baseline.reduce((a,h,i)=>h.rh>baseline[a].rh?i:a,0);
    if(full)baseline[wet]=spareAt(weather[wet],{...profiles[wet],stock:profiles[wet].capacity},anchor);
    return {list:baseline,wet};
  }
  function select(i){placed=i;drawPlace();}
  function nearest(latlng){
    return sites.reduce((best,site,i)=>map.distance(latlng,[site.lat,site.lon])<map.distance(latlng,[sites[best].lat,sites[best].lon])?i:best,0);
  }
  function drawPlace(){
    const {list,wet}=rows(),best=list.reduce((a,row,i)=>row.useful>list[a].useful?i:a,0);
    if(!map){
      map=L.map('place-map',{scrollWheelZoom:false});LiwaMap.add(map,{theme:'sand',route:false});
      const bounds=L.latLngBounds(sites.map(s=>[s.lat,s.lon]));map.fitBounds(bounds,{padding:[35,35],maxZoom:10});
      pins=sites.map((s,i)=>L.circleMarker([s.lat,s.lon],{radius:10,weight:3,color:'#fff',fillColor:'#426951',fillOpacity:1}).addTo(map).bindTooltip(s.name).on('click',()=>select(i)));
      spare=L.marker([sites[placed].lat,sites[placed].lon],{draggable:true,autoPan:false,keyboard:true,title:'Spare generator: drag to a site',icon:L.divIcon({className:'unit-marker',html:'<span aria-hidden="true">+</span>',iconSize:[30,30],iconAnchor:[15,28]})}).addTo(map);
      spare.on('dragend',()=>select(nearest(spare.getLatLng())));
      map.on('click',ev=>select(nearest(ev.latlng)));
    }
    spare.setLatLng([sites[placed].lat,sites[placed].lon]);pins.forEach((p,i)=>p.setStyle({fillColor:i===placed?'#ad8441':'#426951'}));
    el('site-options').innerHTML=sites.map((s,i)=>'<button type="button" class="button small" data-place="'+i+'" aria-pressed="'+(placed===i)+'">'+esc(s.name)+'</button>').join('');
    const chosen=list[placed];el('placement-results').innerHTML='<div class="scenario-banner"><div class="kicker">Placed at '+esc(sites[placed].name)+'</div><strong>+'+fmt(chosen.useful)+' L usable</strong><p>'+fmt(chosen.headroom)+' L of tank space after the first unit’s schedule.</p></div><div class="scenario-ranks">'+list.map((r,i)=>'<div><span>'+esc(sites[i].name)+'</span><b>+'+fmt(r.useful)+' L</b></div>').join('')+'</div><p class="note mt">'+(list[best].useful>.005?'Recommended site: '+esc(sites[best].name)+'.':'No site can use additional water in this window.')+'</p>';
    el('fill-best').textContent=full?'Restore starting tank levels':'Fill the most humid site’s tank';el('fill-best').setAttribute('aria-pressed',String(full));
    el('placement-context').textContent='Highest overnight humidity: '+sites[wet].name+' ('+(list[wet].rh==null?'unavailable':fmt(list[wet].rh,0)+'%')+'). '+(full?'Its tank is full in this scenario.':'Both units share tank space and the existing solar supply.');
    setTimeout(()=>map.invalidateSize(),30);
  }
  function drawCooling(){
    const {weather,profiles,index}=state,cfg=profiles[index],node=weather[index],p=planSite(node,cfg,node.current?.time??node.hourly.time[0]);
    const loss=read('storage-loss',20), enabled=el('cold-toggle').checked, cap=read('cold-capacity',5);
    const r=coolingStore(p.hours,cfg,{enabled,loss,capacity:cap});
    el('loss-value').textContent=loss+'%';
    const bar=(name,n)=>'<div class="energy-row"><div><strong>'+name+'</strong><b>'+fmt(n,2)+' kWh</b></div><progress max="'+Math.max(r.base,.001)+'" value="'+n+'"></progress></div>';
    el('cooling-results').innerHTML='<div class="scenario-banner"><div class="kicker">Estimated grid electricity avoided</div><strong>'+fmt(r.saved,2)+' kWh</strong><p>AED '+fmt(r.cost,2)+' estimated savings for the same '+fmt(r.litres)+' L harvest.</p></div>'+bar('Direct generation',r.base)+bar('With selected settings',r.grid)+'<p class="hint mt">'+fmt(r.chargedElectrical,2)+' kWh surplus solar electricity used for charging · '+fmt(r.lost,2)+' kWh of cooling lost before night.</p>';
  }
  function render(){
    document.querySelectorAll('[data-scenario]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scenario===tab)));
    document.querySelectorAll('[data-scenario-panel]').forEach(p=>p.hidden=p.dataset.scenarioPanel!==tab);
    if(tab==='tanker')drawTanker();else if(tab==='placement')drawPlace();else drawCooling();
  }
  document.querySelector('.scenario-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-scenario]');if(b){tab=b.dataset.scenario;render();}});
  el('dry-night').onclick=()=>{dry=!dry;drawTanker();};el('fill-best').onclick=()=>{full=!full;drawPlace();};
  el('site-options').onclick=e=>{const b=e.target.closest('[data-place]');if(b)select(Number(b.dataset.place));};
  for(const id of ['tanker-lead','night-opening','night-draw','storage-loss','cold-capacity','cold-toggle'])el(id).addEventListener('input',()=>{if(state&&el(id).validity.valid&&el(id).value!=='')render();});
  window.GhaythScenarios={show(weather,profiles,index,source){
    const changed=!state||state.index!==index;state={weather,profiles,index,source};
    el('scenario-site').value=String(index);el('night-opening').max=profiles[index].capacity;
    if(changed)el('night-opening').value=Math.min(27,profiles[index].capacity);
    render();
  }};
})();
