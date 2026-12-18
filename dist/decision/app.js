(function(){
'use strict';
const $=id=>document.getElementById(id), $$=selector=>[...document.querySelectorAll(selector)];
const N=GhaythNight;
const saved=GhaythSnapshot[0], savedDate='2026-12-08', place=GhaythModel.sites[0];
let node=saved,date=savedDate,forecastAt=null;
let lang=new URLSearchParams(location.search).get('lang');
if(!['ar','en'].includes(lang))try{lang=localStorage.getItem('ghayth-language');}catch{}
let ar=lang?lang==='ar':navigator.language.startsWith('ar');
const t=(en,arabic)=>ar?arabic:en;
const set=(id,text)=>{$(id).textContent=text;};
const f=(value,places=2)=>String(Number(value.toFixed(places)));
const qty=v=>f(v)+t(' L',' لتر');
const price=v=>t('AED ','')+v.toFixed(2)+t('',' درهم');
const capPrice=v=>price(Math.ceil(v*100-1e-8)/100);
const clock=mins=>{const m=(1200+Math.floor(mins)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
const times=xs=>{
 const groups=[];for(const x of xs){
  const last=groups.at(-1);
  if(last&&last[1]===x)last[1]++;else groups.push([x,x+1]);
 }
 return groups.map(([a,b])=>'\u2066'+clock(a*60)+t(' to ',' إلى ')+clock(b*60)+'\u2069').join(t(', ','، '));
};
const units={tank:qty,budget:price,lead:v=>f(v)+t(' h',' س'),soil:v=>f(v)+' / 100'};
const fields={
 tank:['Water in tank','مخزون الخزان',.01],
 budget:['Energy budget','ميزانية الكهرباء',.01],
 lead:['Delivery time','مدة التوصيل',.25],
 soil:['Soil index','مؤشر التربة',1],
 reserve:['Reserve (L)','الاحتياطي (لتر)'],
 draw:['Use (L/h)','الاستهلاك (لتر/س)'],
 margin:['Buffer (min)','هامش الأمان (د)'],
 threshold:['Dry below','حد الجفاف'],
 pulse:['Irrigation (L)','الري (لتر)'],
 humidity:['Humidity (%)','الرطوبة (%)'],
 temp:['Air (°C)','الهواء (°م)'],
 power:['Power (kW)','القدرة (ك.و)'],
 tariff:['AED per kWh','درهم لكل ك.و.س']
};
const keys=Object.keys(fields), staticWords=$$('[data-ar]');
staticWords.forEach(el=>el.dataset.en=el.textContent);
let s={...N.initial},a=null,selected='standard',mode='1',meter=null;
let fetching=false,notice='',queryId=0;
function controls(){
 const slider=[],extra=[];
 for(const [id,[en,arabic,step]] of Object.entries(fields)){
  const [min,max]=N.bounds[id];
  const el='<input id="'+id+'" type="'+(step?'range':'number')+'" min="'+min+'" max="'+max+'" step="'+(step||'any')+'" value="'+s[id]+'" '+(step?'':'required inputmode="decimal"')+'>';
  if(step)slider.push('<label class="slider" for="'+id+'"><span class="row"><span id="'+id+'Label">'+t(en,arabic)+'</span><output id="'+id+'Out" for="'+id+'"></output></span>'+el+'</label>');
  else extra.push('<label><span>'+t(en,arabic)+'</span>'+el+'</label>');
 }
 $('sliders').innerHTML=slider.join('');$('more').innerHTML=extra.join('');
 keys.forEach(id=>$(id).addEventListener('input',()=>{
  selected='';if(['soil','pulse','threshold'].includes(id))s.defer=false;if(id==='power'){meter=null;set('meterMsg','');}
  recompute();
 }));
 $('dry').checked=s.dry;
}
function sync(){
 for(const id of keys)$(id).value=s[id];
 $('dry').checked=s.dry;
}
function openingSources(){
 set('source',t('Tank and soil values are simulated.','قيم الخزان والتربة افتراضية.')+(meter?t(' Power from entered meter data.',' القدرة من بيانات العداد المدخلة.'):''));
}
function localize(){
 document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=ar?'rtl':'ltr';
 document.title=t('Ghayth · Night decision','غيث · القرار الليلي');
 staticWords.forEach(el=>el.textContent=ar?el.dataset.ar:el.dataset.en);
 set('lang',t('العربية','English'));
 if($('back'))$('back').href='../index.html?lang='+document.documentElement.lang+'#scenarios';
 controls();recompute(false);meterMessage();
}
function preset(name){
 ++queryId;fetching=false;
 node=saved;date=savedDate;forecastAt=null;notice='';selected=name;
 meter=null;
 $('kwh').value=$('minutes').value='';set('meterMsg','');
 s={...N.initial,...({dry:{dry:true},soil:{soil:20},budget:{budget:.4},low:{tank:21}}[name]||{})};
 sync();recompute();
}
function forecastMessage(){
 set('weatherTag',(node===saved?t('Saved forecast · ','توقعات محفوظة · '):t('Forecast · ','توقعات · '))+'\u2066'+date+'\u2069');
 $('sourceMessage').hidden=!notice;
 if(notice)set('sourceMessage',t('Forecast unavailable. The displayed scenario is unchanged.','لم تتوفر التوقعات. بقيت المحاكاة الحالية كما هي.'));
 $('weather').disabled=fetching;
 set('weather',fetching?t('Loading weather…','تحميل الطقس…'):t('Load next night’s forecast','تحميل توقعات الليلة المقبلة'));
}
async function loadForecast(){
 const serial=++queryId;fetching=true;notice='';forecastMessage();
 try{
  const qs=new URLSearchParams({latitude:place.lat,longitude:place.lon,timezone:'Asia/Dubai',forecast_days:3,
   hourly:'temperature_2m,relative_humidity_2m,dew_point_2m,surface_pressure,shortwave_radiation,et0_fao_evapotranspiration,precipitation'});
  const r=await fetch('https://api.open-meteo.com/v1/forecast?'+qs,{signal:AbortSignal.timeout(11000),cache:'no-store'});
  if(!r.ok)throw Error('offline');
  const n=await r.json(),here=new Date(Date.now()+4*3600000);
  if(here.getUTCHours()>=20)here.setUTCDate(here.getUTCDate()+1);
  const d=here.toISOString().slice(0,10),i=n.hourly.time.indexOf(d+'T20:00');
  if(i<0)throw Error('date');
  const next={...s,temp:n.hourly.temperature_2m[i],humidity:n.hourly.relative_humidity_2m[i],dry:false};
  N.weather(n,d,next);
  if(serial!==queryId)return;
  node=n;date=d;forecastAt=new Date().toISOString();selected='';s=next;
  sync();recompute();
 }catch{if(serial===queryId)notice='weather';}
 finally{if(serial===queryId){fetching=false;forecastMessage();}}
}
function recompute(reset=true){
 if(reset)mode='1';
 for(const k of keys)s[k]=$(k).valueAsNumber;
 s.dry=$('dry').checked;
 for(const [k,u] of Object.entries(units))set(k+'Out',u(s[k]));
 $$('#examples button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.case===selected)));
 forecastMessage();openingSources();
 const ok=N.valid(s)&&keys.every(k=>$(k).validity.valid);
 $('badInput').hidden=ok;
 for(const id of ['decisions','plot'])$(id).hidden=!ok;
 if(!ok){a=null;$('save').disabled=true;set('methodText','');set('caution','');return;}
 a=N.solve({...s},N.weather(node,date,s));
 headline();offer(false);offer(true);check();drawChart();hours();method();
}
function headline(){
 const {base,check,plan,status,early}=a;
 const call=clock(check),h=times(plan.slots),r=clock(base.cross);
 let title,body,math;
 if(status==='run'){
  title=t('Run early. Check at '+call+'.','شغّل المولد مبكراً وتحقّق عند '+call+'.');
  body=t('Run '+h+' for about '+price(plan.cost)+'. If the tank has received no water by '+call+', call the tanker then.',
         'شغّل المولد من '+h+' بتكلفة تقارب '+price(plan.cost)+'. إذا لم يصل ماء للخزان بحلول '+call+'، فاطلب الصهريج عندها.');
 }else if(status==='now'){
  title=t('Call for backup now.','اطلب صهريجاً الآن.');
  body=a.opening<=s.reserve?t('The tank is already at or below its reserve. Review essential demand and faster supply.','الماء عند حد الاحتياطي أو دونه. راجع الاحتياجات الأساسية وخيارات التوصيل الأسرع.'):
   base.late?t('Normal delivery would miss the reserve. Check faster delivery and reduce discretionary use.','سيصل الصهريج المعتاد بعد بلوغ الاحتياطي. ابحث عن توصيل أسرع وقلّل الاستهلاك الاختياري.'):
    t('The delivery window has already used the available buffer. Waiting for humidity risks the reserve.','لا يكفي الوقت المتاح لتغطية هامش الأمان. انتظار ارتفاع الرطوبة يعرّض الاحتياطي للخطر.');
 }else if(status==='hold'){
  title=t('No tanker needed by 08:00.','لا حاجة لصهريج حتى 08:00.');
  body=t('Even with no harvest, the tank should hold '+qty(base.through)+' at 08:00. Leave the generator off and check again in the morning.',
         'حتى من دون حصاد، يُتوقع بقاء '+qty(base.through)+' عند 08:00. اترك المولد متوقفاً وراجع المخزون صباحاً.');
 }else{
  title=t('Request water by '+call+'.','اطلب الماء بحلول '+call+'.');
  body=status==='budget'?t('An early run needs a budget of '+capPrice(early.cost)+', above the '+price(s.budget)+' cap. Keep the generator off unless the budget changes.',
   'تتطلب الخطة المبكرة ميزانية قدرها '+capPrice(early.cost)+'، وهي تتجاوز الميزانية البالغة '+price(s.budget)+'. اترك المولد متوقفاً ما لم تتغير الميزانية.'):
   s.dry?t('The dry night assumes zero collection. Plan for delivery while the tank still covers travel time.','تفترض الليلة الجافة انعدام الإنتاج. خطّط للتوصيل بينما يكفي المخزون لمدة الرحلة.'):
    t('The generator cannot meet the morning target before the call deadline. Arrange backup even if later hours look humid.','لا يستطيع المولد تحقيق هدف الصباح قبل موعد الطلب. رتّب التوصيل حتى لو ارتفعت الرطوبة لاحقاً.');
 }
 math=base.safe?t('Opening after irrigation ','المخزون بعد الري ')+qty(a.opening)+t(' · Overnight use ',' · الاستهلاك الليلي ')+qty(s.draw*12)+t(' · Reserve ',' · الاحتياطي ')+qty(s.reserve):
 t('Without harvest, reserve at ','دون حصاد، بلوغ الاحتياطي عند ')+r+t('  ·  Delivery ','  ·  التوصيل ')+f(s.lead)+t(' h  ·  Buffer ',' س  ·  هامش الأمان ')+f(s.margin)+t(' min',' د');
 $('choice').hidden=true;
 if(a.drySoil&&s.pulse>0&&!a.held){
  const other=N.solve({...s,defer:!s.defer},a.hours);
  const when=other.status==='hold'?t('after 08:00','بعد 08:00'):clock(other.check);
  const why=s.defer?t('The optional watering is deferred. Using '+qty(s.pulse)+' now would move the check to '+when+'.',
   'تأجّل الري الاختياري. استخدام '+qty(s.pulse)+' الآن ينقل موعد التحقق إلى '+when+'.'):
   t('Dry soil uses '+qty(s.pulse)+' now. If watering can wait, the check moves to '+when+'.',
   'يُخصَّص '+qty(s.pulse)+' للتربة الجافة الآن. إذا أمكن تأجيل الري، ينتقل موعد التحقق إلى '+when+'.');
  set('choiceText',why);
  set('switchPlan',s.defer?t('Water now','الري الآن'):t('Defer watering','تأجيل الري'));
  $('choice').hidden=false;
 }else if(a.status==='budget'&&a.early.cost<=15){
  const cap=Math.ceil(a.early.cost*100-1e-8)/100;
  set('choiceText',t('See how the decision changes if the cap covers the early run.','جرّب ميزانية تغطي تكلفة التشغيل المبكر.'));
  set('switchPlan',t('Try ','جرّب ')+price(cap));$('choice').hidden=false;
 }
 set('overline',t('Opening decision  /  20:00','قرار البداية  /  20:00'));set('headline',title);set('reason',body);set('math',math);
 $('hero').classList.toggle('urgent',status==='now');
 $('liquid').setAttribute('transform','translate(0 '+(131-111*a.opening/40)+')');
 $('reserveMark').setAttribute('transform','translate(0 '+(131-111*s.reserve/40)+')');
 set('gauge',qty(a.opening)+t(' of 40 L',' من 40 لتر'));
}
function offer(early){
 const p=early?a.plan:a.cheap;
 const label=early?t('Protect the reserve','حماية الاحتياطي'):t('Lowest cost by 08:00','أقل تكلفة حتى 08:00');
 const title=p?(p.slots.length?times(p.slots):t('Leave off','إيقاف المولد')):t('No viable run','لا توجد خطة كافية');
 const figures=p?[price(p.cost),f(p.kwh)+t(' kWh',' ك.و.س'),qty(p.water)].map(item=>'<bdi>'+item+'</bdi>').join(' · '):t('Target out of reach','الهدف خارج نطاق الإنتاج');
 let note='',warn=false;
 if(early){
  if(a.status==='run')note=t('Finishes before the checkpoint. Expected level at ','ينتهي التشغيل قبل التحقق. المخزون المتوقع عند ')+clock(a.check)+' · '+qty(a.projected)+'.';
  else if(a.status==='budget')note=t('Minimum increase to the spending cap · ','الزيادة اللازمة في الميزانية · ')+capPrice(a.early.cost-s.budget)+'.';
  else if(a.status==='hold')note=t('Current water covers the night.','المياه الحالية تكفي طوال الليل.');
  else note=t('Keep the delivery window open. Projected water is excluded.','احتفظ بمهلة التوصيل. لا يدخل الإنتاج المتوقع في الحسبة.');
 }else if(p?.slots.length){
  const last=(p.slots.at(-1)+1)*60;
  if(last>a.check){warn=true;note=t('Too late to check the yield before the tanker decision.','ينتهي التشغيل بعد موعد قرار الصهريج، فلا يمكن التحقق من الإنتاج في الوقت المناسب.');}
  else note=t('Finishes in time for the tank check.','ينتهي التشغيل قبل موعد التحقق.');
  if(p.cost>s.budget+1e-8)note+=t(' Over budget.',' يتجاوز الميزانية.');
 }else note=p?t('No new water is needed before morning.','لا حاجة لماء إضافي قبل الصباح.'):t('Even eight operating hours cannot cover the target.','حتى ثماني ساعات من التشغيل لا تحقق الهدف.');
 $(early?'timedCard':'priceCard').innerHTML='<div class="category">'+label+'</div><h3>'+title+'</h3><div class="figures">'+figures+'</div><p class="'+(warn?'warn':'')+'">'+note+'</p>';
}
function check(){
 const show=!!a&&a.status!=='now'&&a.status!=='hold';
 $('verify').hidden=!show;
 if(!show){$('save').disabled=false;return;}
 set('checkTitle',t('Recheck the tank at ','تحقّق من المخزون عند ')+clock(a.check));
 set('question',t('Aim for '+qty(a.goal)+' at this check. What if the harvest falls short?',
  'هدف المخزون عند التحقق '+qty(a.goal)+'. ماذا لو كان الإنتاج أقل من المتوقع؟'));
 $('fractions').hidden=a.status!=='run';
 if(mode!=='manual'){
  const level=a.emptyAtCheck+Number(mode)*a.plan.water;
  const display=Number(f(level,2)),raw=N.atCheck(a,level),rounded=N.atCheck(a,display);
  const same=raw.now===rounded.now&&raw.safe===rounded.safe&&raw.aboveGoal===rounded.aboveGoal&&raw.late===rounded.late&&(raw.safe||raw.deadline===rounded.deadline);
  $('level').value=same?display:f(level,8);
 }
 renderCheck();
}
function renderCheck(){
 if(!a||$('verify').hidden)return;
 const field=$('level'),level=field.valueAsNumber,valid=field.validity.valid&&Number.isFinite(level);
 const state=valid?N.atCheck(a,level):null;
 const qualityLink=$('qualityLink');
 qualityLink.hidden=!valid||a.check>=660;
 if(!qualityLink.hidden){
  const values={at:a.check,level,reserve:s.reserve,draw:s.draw,lead:s.lead,margin:s.margin};
  qualityLink.href='../blend/index.html?lang='+(ar?'ar':'en')+'#'+new URLSearchParams(values);
 }
 $('save').disabled=!valid;
 set('actualSource',mode==='manual'?t('Entered level','قراءة مدخلة'):t('Simulation','محاكاة'));
 $$('#fractions button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.yield===mode)));
 let title,explain;
 if(!valid){
  title=t('Check the tank level','تحقّق من مستوى الماء');
  explain=t('Enter a value from 0 to 40 litres.','أدخل قيمة من 0 إلى 40 لتراً.');
 }else if(state.safe){
  title=t('No call needed through 08:00.','لا حاجة للطلب حتى 08:00.');
  explain=t('With no more harvest, '+qty(state.through)+' should remain at 08:00.','حتى لو توقف الجمع، يتوقع بقاء '+qty(state.through)+' عند 08:00.');
  if(!state.aboveGoal)explain+=t(' Below the extra 0.5 L target. Check again soon.','أقل من الهدف الإضافي البالغ نصف لتر. تحقّق مرة أخرى قريباً.');
 }else if(state.now){
  title=t('Call the tanker now · ','اطلب الصهريج الآن · ')+clock(a.check);
  explain=level<=s.reserve?t('The reserve has already been reached. Look for faster supply.','بلغ المخزون حد الاحتياطي بالفعل. ابحث عن إمداد أسرع.'):
   state.late?t('Normal delivery would be too late. Check urgent supply.','التوصيل المعتاد سيتأخر. تحقّق من خيار عاجل.'):
    t('Delivery at ','الوصول عند ')+clock(a.check+s.lead*60)+t('. Reserve reached at ','. بلوغ الاحتياطي عند ')+clock(state.cross)+'.';
 }else{
  title=t('Request backup by ','اطلب الإمداد بحلول ')+clock(state.deadline)+'.';
  explain=t('The new level moves the reserve time to ','ينقل المخزون الجديد موعد بلوغ الاحتياطي إلى ')+clock(state.cross)+t('. Check again before calling.','. تحقّق مجدداً قبل الطلب.');
 }
 set('next',title);set('basis',explain);$('answer').classList.toggle('warn',!state?.safe);
}
function drawChart(){
 if(!a)return;
 const w=Math.max(284,Math.round($('chart').clientWidth)),small=w<600,H=small?212:228;
 const start=small?33:43,right=w-23,top=34,bottom=H-29;
 const nums=[...a.plan.levels,...a.none.levels].map(v=>Math.max(0,v)).concat(s.reserve);
 if(!$('verify').hidden&&$('level').validity.valid)nums.push($('level').valueAsNumber);
 const min=Math.min(...nums),max=Math.max(...nums);
 const low=Math.max(0,Math.floor(min-1)),high=Math.max(low+4,Math.ceil(max+1));
 const x=i=>start+(right-start)*i/12,y=v=>bottom-(bottom-top)*(Math.max(v,0)-low)/(high-low);
 const path=vs=>vs.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join(' ');
 const label=t('Litres remaining, planned run compared with no harvest. The dashed amber line marks the reserve.','الماء المتبقي باللتر مع الخطة ودون حصاد. يمثّل الخط البرتقالي المتقطع الاحتياطي.');
 let svg='<svg viewBox="0 0 '+w+' '+H+'" role="img" aria-label="'+label+'" font-size="12" fill="#536f62"><defs><linearGradient id="under" x2="0" y2="1"><stop stop-color="#79bc9f" stop-opacity=".33"/><stop offset="1" stop-color="#79bc9f" stop-opacity=".02"/></linearGradient></defs>';
 for(let j=0;j<=4;j++){
  const value=low+(high-low)*j/4,yy=y(value);
  svg+='<path d="M'+start+' '+yy+'H'+right+'" stroke="#e4e9e1"/><text x="'+(start-8)+'" y="'+(yy+4)+'" text-anchor="end">'+f(value,1)+'</text>';
 }
 for(let j=0;j<=12;j+=small?3:2)svg+='<text x="'+x(j)+'" y="'+(H-5)+'" text-anchor="middle">'+clock(j*60)+'</text>';
 svg+='<path d="'+path(a.plan.levels)+'L'+right+' '+bottom+'H'+start+'Z" fill="url(#under)"/>';
 for(const index of a.plan.slots)svg+='<rect x="'+(x(index)+.5)+'" y="'+(bottom-4)+'" width="'+(x(1)-x(0)-1)+'" height="4" rx="2" fill="#178266"/>';
 svg+='<path d="M'+start+' '+y(s.reserve)+'H'+right+'" stroke="#b5702c" stroke-width="2" stroke-dasharray="5 4"/>';
 svg+='<path d="'+path(a.plan.levels)+'" fill="none" stroke="#087560" stroke-width="3.3" stroke-linejoin="round"/>';
 svg+='<path d="'+path(a.none.levels)+'" fill="none" stroke="'+(a.plan.slots.length?'#7d8985':'#a1cbb6')+'" stroke-width="2.2" stroke-dasharray="5 6"/>';
 if(a.status!=='hold'){
  const xx=x(a.check/60),lx=Math.max(start+35,Math.min(right-35,xx));
  svg+='<path d="M'+xx+' 26V'+bottom+'" stroke="#1b5346" stroke-dasharray="3 4"/><circle cx="'+xx+'" cy="'+y(a.projected)+'" r="5" fill="#087560" stroke="#fff" stroke-width="2"/>';
  svg+='<rect x="'+(lx-35)+'" y="0" width="70" height="24" fill="#123f35" rx="12"/><text x="'+lx+'" y="16.5" text-anchor="middle" fill="white" font-weight="650">'+clock(a.check)+'</text>';
 }
 const marker=!$('verify').hidden&&$('level').validity.valid?$('level').valueAsNumber:null;
 const showPoint=Number.isFinite(marker)&&Math.abs(marker-a.projected)>.005;
 $('markerKey').hidden=!showPoint;
 if(showPoint)svg+='<circle cx="'+x(a.check/60)+'" cy="'+y(marker)+'" r="5" fill="white" stroke="#ab4725" stroke-width="2.5"/>';
 $('chart').innerHTML=svg+'</svg>';
}
function hours(){
 const note=s.defer&&a.drySoil?t('Watering deferred beyond the simulated night. Confirm crop needs with the grower.','تأجّل الري إلى ما بعد فترة المحاكاة. تحقّق من احتياجات المحصول مع المزارع.'):a.held?t('Irrigation postponed. The requested water would leave too little time for delivery.','تأجل الري. لن يترك حجم الماء المطلوب وقتاً كافياً للتوصيل.'):
  a.pulse?t('Dry soil. The model allocates '+qty(a.pulse)+' at 20:00 before calculating the call time.','التربة جافة. يخصص النموذج '+qty(a.pulse)+' للري عند 20:00 قبل حساب موعد الطلب.'):
  t('No irrigation at 20:00.','لا ريّ عند 20:00.');
 set('soilNote',t('Soil index ','مؤشر التربة ')+f(s.soil)+t(' · Irrigate below ',' · الري تحت ')+f(s.threshold)+'. '+note);
 const names=ar?['بداية الساعة','الجو','الرطوبة','الإنتاج الممكن','تشغيل','تكلفة التشغيل','نهاية الساعة']:['Hour starts','Air','Humidity','Potential yield','Run','Grid cost','End level'];
 let html='<thead><tr>'+names.map(n=>'<th scope="col">'+n+'</th>').join('')+'</tr></thead><tbody>';
 for(const [i,h] of a.hours.entries()){
  const run=a.plan.slots.includes(i);
  const row=[clock(i*60),f(h.temp,1)+' °C',f(h.rh,1)+'%',qty(h.water),run?t('Yes','نعم'):t('Off','متوقف'),price(run?h.energy*s.tariff:0),qty(Math.max(0,a.plan.levels[i+1]))];
  html+='<tr class="'+(run?'selected':'')+'">'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
 }
 $('hourTable').innerHTML=html+'</tbody>';
 set('meteo',t('Open-Meteo · Liwa (23.13° N, 53.78° E). Hourly forecast starting '+date+' at 20:00 UAE time. Tank volumes exclude tanker deliveries. Costs are rounded per row after calculation.',
  'أوبن ميتيو · ليوا (23.13° شمالاً، 53.78° شرقاً). تبدأ التوقعات في '+date+' عند 20:00 بتوقيت الإمارات. لا تشمل أحجام الماء أي توصيلات. تُقرّب التكاليف بعد الحساب.')+
  (s.dry?t(' Dry scenario caps humidity at 15% and forces zero yield.',' يحدّ سيناريو الجفاف الرطوبة عند 15% ويفترض انعدام الإنتاج.'):''));
}
function method(){
 set('methodText',t('Starting with '+qty(a.opening)+', subtract '+qty(s.draw)+' each hour. Find when the tank reaches '+qty(s.reserve)+' without any harvest. Subtract the delivery time and buffer to get the call deadline. Only count whole runs that finish by then, stay within budget and leave at least 0.5 L above reserve at 08:00. If the tank already lasts past 08:00, skip the run.',
 'يبدأ الحساب بـ '+qty(a.opening)+' ويطرح '+qty(s.draw)+' كل ساعة. يحدد موعد بلوغ '+qty(s.reserve)+' دون حصاد، ثم يطرح وقت التوصيل وهامش الأمان. يقبل ساعات التشغيل الكاملة التي تنتهي قبل الموعد أو عنده وتلتزم بالميزانية وتترك نصف لتر فوق الاحتياطي عند 08:00 على الأقل. إذا كان المخزون يكفي لما بعد 08:00، فلا داعي للتشغيل.'));
 set('caution',t('This 40 L demonstration compares up to eight hours of operation. The lowest cost option considers the morning level alone. Output uses the Ghayth atmospheric model. Electricity assumes a constant grid tariff. The soil index runs from 0 for dry soil to 100 for wet soil. The forecast and delivery time can be wrong. No orders, payments or equipment commands are sent.',
  'تستخدم التجربة خزاناً بسعة 40 لتراً وتقارن ما يصل إلى ثماني ساعات تشغيل. يراعي خيار التكلفة الأدنى مخزون الصباح فقط. يُقدّر الإنتاج بنموذج غيث للمياه الجوية مع تعرفة ثابتة للشبكة. يتراوح مؤشر التربة من صفر للجفاف إلى 100 للرطوبة. قد تختلف توقعات الطقس ووقت التوصيل. لا يرسل التطبيق طلبات أو مدفوعات أو أوامر تشغيل.'));
}
function save(){
 if(!a||$('save').disabled)return;
 const rec={version:1,createdAt:new Date().toISOString(),type:'Ghayth decision simulation',timezone:'Asia/Dubai',
  weather:{source:'Open-Meteo',requestedLatitude:place.lat,requestedLongitude:place.lon,date,start:'20:00',end:'08:00 next day',savedExample:node===saved,requestedAt:forecastAt},
  assumptions:{capacityL:40,maxRunHours:8,marginMinutes:s.margin,deliveryHours:s.lead,drawLitresPerHour:s.draw,gridAEDperKWh:s.tariff,gridKW:s.power,
    soilIsRelative:true,model:'GhaythModel defaults, grid cost based on entered power',generatorWaterMeasured:false,dispatch:false},
  opening:a.s,
  generatorMeterEntered:meter,irrigationL:a.pulse,irrigationHeld:a.held,status:a.status,checkpoint:($('verify').hidden?null:clock(a.check)),
  noHarvest:a.base,priceOnly:a.cheap,earlyOption:a.early,selectedPlan:a.plan,checkpointTargetL:a.goal,
  forecast:a.hours,minutesFromOpening:true,checkpointResult:$('verify').hidden?null:{type:mode==='manual'?'entered':'simulation',
  simulatedFraction:mode==='manual'?null:Number(mode),
  ...N.atCheck(a,$('level').valueAsNumber),message:$('next').textContent}};
 const url=URL.createObjectURL(new Blob([JSON.stringify(rec,null,2)],{type:'application/json'}));
 const el=document.createElement('a');el.href=url;el.download='Ghayth-'+date+'-decision.json';el.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function meterMessage(){
 if(meter)set('meterMsg',t('Cost estimate uses ','حساب التكلفة يعتمد على ')+f(meter.kw,4)+t(' kW from your entry.',' ك.و حسب القيم المدخلة.'));
 else set('meterMsg','');
}
function applyMeter(){
 const kwh=$('kwh').valueAsNumber,minutes=$('minutes').valueAsNumber;
 const kw=N.fromMeter(kwh,minutes);
 if(kw===null){set('meterMsg',t('Use 1 to 1440 minutes and an average of 0.05 to 10 kW. The existing setting is unchanged.','استخدم مدة بين 1 و1440 دقيقة ومتوسط قدرة بين 0.05 و10 ك.و. لم تتغير القيم السابقة.'));return;}
 meter={kwh,minutes,kw};$('power').value=kw;selected='';recompute();meterMessage();
 if(a)$('hero').scrollIntoView({block:'start'});
}
$('lang').onclick=()=>{
 ar=!ar;
 try{localStorage.setItem('ghayth-language',ar?'ar':'en');}catch{}
 try{const u=new URL(location.href);u.searchParams.set('lang',ar?'ar':'en');history.replaceState(null,'',u);}catch{}
 localize();
};
$$('#examples button').forEach(b=>b.onclick=()=>preset(b.dataset.case));
$('switchPlan').onclick=()=>{
 if(!a)return;
 if(a.drySoil&&s.pulse>0&&!a.held)s.defer=!s.defer;
 else if(a.status==='budget')$('budget').value=Math.ceil(a.early.cost*100-1e-8)/100;
 selected='';recompute();
};
$('reset').onclick=()=>preset('standard');
$('dry').onchange=()=>{selected='';recompute();};
$$('#fractions button').forEach(b=>b.onclick=()=>{mode=b.dataset.yield;check();drawChart();});
$('level').oninput=()=>{mode='manual';renderCheck();drawChart();};
$('weather').onclick=loadForecast;
$('save').onclick=save;$('useMeter').onclick=applyMeter;
window.addEventListener('resize',drawChart);
localize();
})();
