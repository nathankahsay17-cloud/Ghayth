(function(){
'use strict';
const B=GhaythBlend,N=GhaythNight, el=id=>document.getElementById(id), put=(id,v)=>{el(id).textContent=v;};
const props=new URLSearchParams(location.search),labels=[...document.querySelectorAll('[data-ar]')];
labels.forEach(e=>e.dataset.en=e.textContent);
let ar=props.get('lang')==='ar';
if(!props.has('lang'))try{ar=localStorage.getItem('ghayth-language')==='ar';}catch{}
const t=(en,arabic)=>ar?arabic:en;
const fmt=(n,k=2)=>String(+n.toFixed(k)),L=n=>fmt(n)+t(' L',' لتر'),unit=n=>fmt(n)+t(' dS/m',' د.س/م');
const hr=m=>{const v=(1200+m+1440)%1440;return String(Math.floor(v/60)).padStart(2,'0')+':'+String(Math.floor(v%60)).padStart(2,'0');};
const model=N.solve(N.initial,N.weather(GhaythSnapshot[0],'2026-12-08',N.initial));
const forecast={level:+model.projected.toFixed(2),at:model.check,reserve:model.s.reserve,draw:model.s.draw,lead:model.s.lead,margin:model.s.margin};
let s={...B.trial}, origin='trial', imported=null,invalid=false,question=null,outcome=null;
let prices={...B.prices},economic;
let historical=props.get('case')==='liwa';
if(historical)s.wellEC=B.liwaSouth.wellEC;
if(location.hash.length>1){
 try{
  const parts=new URLSearchParams(location.hash.slice(1));
  if(parts.has('at')){
   const raw={};
   for(const key of Object.keys(forecast)){
    if(!parts.get(key)?.trim())throw Error('missing');
    raw[key]=Number(parts.get(key));
   }
   imported=B.fromNight(raw);
   origin='night';s={...s,...imported};
  }
 }catch{invalid=true;}
}
const inputs={
 wellEC:['Well EC','توصيلية البئر',.1,unit],
 level:['Tank at check','المخزون عند التحقق',.01,L],
 wellL:['Well water on hand','ماء البئر المتاح',.1,L],
 batch:['Batch at 07:00','الدفعة عند 07:00',.1,L],
 tankEC:['Tank EC','توصيلية الخزان',.05,unit],
 limit:['Trial EC limit','حد التوصيلية التجريبي',.1,unit]
};
function sliders(){
 let html=['',''];
 for(const [key,[en,rtl,step]] of Object.entries(inputs)){
  const [min,max]=B.bounds[key];
  html[+['tankEC','limit'].includes(key)]+='<label class="slider" for="'+key+'"><span class="row"><span>'+t(en,rtl)+'</span><output id="'+key+'Val" for="'+key+'"></output></span><input type="range" id="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+s[key]+'"></label>';
 }
 el('inputs').innerHTML=html[0];el('extra').innerHTML=html[1];
 for(const key of Object.keys(inputs))el(key).oninput=()=>{
  s[key]=el(key).valueAsNumber;
  if(key==='level')origin='edited';
  if(key==='wellEC')historical=false;
  render(true);
 };
}
const money=v=>t('AED '+(v/100).toFixed(2),(v/100).toFixed(2)+' درهم');
const rateFields={
 perL:['Extra water per litre','الماء الإضافي لكل لتر',500],
 mixing:['Mixing fee per batch','رسم الخلط لكل دفعة',1000],
 delivery:['Delivery fee per order','رسم التوصيل لكل طلب',5000]
};
function priceControls(){
 el('rates').innerHTML=Object.entries(rateFields).map(([id,[en,ar,max]])=>
  '<label class="slider" for="'+id+'"><span class="row"><span>'+t(en,ar)+'</span><output id="'+id+'Val" for="'+id+'"></output></span><input type="range" min="0" max="'+max+'" step="1" id="'+id+'"></label>').join('');
 for(const k of Object.keys(rateFields))el(k).oninput=()=>{prices[k]=el(k).valueAsNumber;renderCost();};
}
function renderCost(){
 const e=economic=B.compare(question,prices);
 for(const k of Object.keys(rateFields)){
  el(k).value=prices[k];put(k+'Val',money(prices[k]));el(k).setAttribute('aria-valuetext',money(prices[k]));
 }
 const less=Math.abs(e.difference),a=e.blend,b=e.withoutWell;
 const title=e.cheaper==='same'?t('Both plans use only lower salinity water.','يعتمد الخياران على المياه الأقل ملوحة فقط.'):
  e.cheaper==='tie'?t('Both options cost the same.','تكلفة الخيارين متساوية.'):
  e.cheaper==='blend'?t('Blending costs '+money(less)+' less.','الخلط أقل تكلفة بمقدار '+money(less)+'.'):
  t('Skipping the well costs '+money(less)+' less.','الاستغناء عن البئر أقل تكلفة بمقدار '+money(less)+'.');
 put('verdict',title);
 put('blendPrice',money(a.cost));put('plainPrice',money(b.cost));
 put('blendVolume',t('Buy '+L(a.litres)+(e.usesWell?' + '+money(prices.mixing)+' mixing':''),'شراء '+L(a.litres)+(e.usesWell?' + '+money(prices.mixing)+' للخلط':'')));
 put('plainVolume',t('Buy '+L(b.litres)+' · no mixing','شراء '+L(b.litres)+' دون خلط'));
 el('quoteA').classList.toggle('winner',e.cheaper==='blend');
 el('quoteB').classList.toggle('winner',e.cheaper==='withoutWell');
 el('discount').hidden=!e.usesWell;
 put('discount',prices.mixing===50?t('Set fee to AED 1.00','جرّب رسم 1.00 درهم'):t('Try AED 0.50 mixing','جرّب الخلط بـ 0.50 درهم'));
 const note=t(money(prices.perL)+'/L for extra water. ','سعر اللتر الإضافي '+money(prices.perL)+'. ')+
 (prices.delivery?t(money(prices.delivery)+' per delivery. ','تكلفة التوصيل '+money(prices.delivery)+'. '):'');
 put('threshold',note+(!e.usesWell?t('No well water is used, so there is no mixing fee.','لا حاجة لماء البئر أو رسوم خلط.'):
 e.breakEvenFee===0?t('Using the well saves no purchase cost.','لن يخفض ماء البئر تكلفة الشراء.'):
 t('At a mixing fee of '+money(e.breakEvenFee)+', both options cost the same.','تتساوى التكلفتان عند رسم خلط قدره '+money(e.breakEvenFee)+'.')));
 const status=b.status,only=!a.litres;
 const warning=status==='late'?t('Normal delivery would be late. Check existing supplies or defer the batch.','لن تصل المياه في الوقت المطلوب. تحقّق من المتاح محلياً أو أجّل الدفعة.'):
 status==='buffer'?t('Delivery would use the time buffer. Confirm availability first.','وصول الطلب يستهلك هامش الأمان. تحقّق من توفر المياه أولاً.'):
 only&&b.litres?t('Without the well, check supply by '+hr(b.deadline)+'.','دون البئر، تحقّق من الإمداد بحلول '+hr(b.deadline)+'.'):'';
 put('availability',warning);el('availability').hidden=!warning;
}
function translate(){
 document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=ar?'rtl':'ltr';
 document.title=t('Ghayth · Irrigation water quality','غيث · جودة مياه الري');
 for(const item of labels)item.textContent=ar?item.dataset.ar:item.dataset.en;
 put('lang',t('العربية','English'));
 if(el('nightLink'))el('nightLink').href='../decision/index.html?lang='+(ar?'ar':'en');
 sliders();priceControls();render(false);
}
function render(reset){
 if(reset)el('measured').value='';
 const r=question=B.solve(s),need=r.total>0;
 el('importNotice').hidden=!invalid;
 put('importNotice',t('This checkpoint cannot be used for the 07:00 batch. Showing the separate example.','لا يمكن استخدام هذه القراءة لدفعة 07:00. يظهر مثال مستقل.'));
 for(const [key,v] of Object.entries(inputs)){
  el(key).value=s[key];put(key+'Val',v[3](s[key]));
 }
 for(const [name,val] of [['base',s.wellEC===5],['salty',s.wellEC===8],['south',historical],['safety',s.cushion>0]]){
  el(name).setAttribute('aria-pressed',String(val));
 }
 el('benchmark').hidden=!historical;
 el('restore').hidden=!imported;
 const tag=origin==='forecast'?t('Saved forecast','التوقعات المحفوظة'):origin==='night'?t('Night decision','قرار الليلة'):origin==='edited'?t('Edited example','مثال معدل'):t('Trial level','مخزون افتراضي');
 put('checkpoint',tag+' · '+hr(s.at));
 put('balance',t('Keep '+L(r.protectedL)+' for the reserve, overnight use and a 0.5 L buffer. That leaves '+L(r.available)+' for this extra batch.',
 'نستبقي '+L(r.protectedL)+' للاحتياطي واستهلاك الليل وهامش نصف لتر. يتبقى '+L(r.available)+' لهذه الدفعة الإضافية.'));
 put('forecastNote',t('On the saved Liwa night, a run from 22:00 to midnight costs about AED '+model.plan.cost.toFixed(2)+' and leaves an estimated '+L(forecast.level)+' in the tank at 00:30. Try that level with the same well.',
 'في مثال ليوا المحفوظ، يُتوقع أن يكلف التشغيل من 22:00 حتى منتصف الليل '+model.plan.cost.toFixed(2)+' درهم وأن يبلغ المخزون '+L(forecast.level)+' عند 00:30. جرّب هذا المستوى مع البئر نفسها.'));
 el('lead').classList.toggle('short',need);
 put('status',hr(s.at)+t('  /  Water needed for blending','  /  المياه اللازمة للخلط'));
 put('result',need?t('Short by '+L(r.total)+' of lower salinity water.','نحتاج إلى '+L(r.total)+' إضافية من الماء الأقل ملوحة.'):
  t('Enough water for a '+L(s.batch)+' trial batch.','المياه تكفي لدفعة تجريبية من '+L(s.batch)+'.'));
 let statement=t('The batch needs '+L(r.required)+' of lower salinity water. After protecting the reserve and other uses, the tank can supply '+L(r.available)+'.',
 'تحتاج الدفعة إلى '+L(r.required)+' من الماء الأقل ملوحة. بعد حماية الاحتياطي والاستخدامات الأخرى، يتوفر في الخزان '+L(r.available)+'.');
 if(r.beforeEC>r.target+1e-9){
  const w=Math.min(s.wellL,s.batch);
  statement=t(L(s.batch-w)+' from the tank plus '+L(w)+' from the well would reach '+unit(r.beforeEC)+', above the '+unit(r.target)+' target. The full batch needs '+L(r.required)+' of lower salinity water.',
  'خلط '+L(s.batch-w)+' من الخزان مع '+L(w)+' من البئر يعطي '+unit(r.beforeEC)+'، فوق الحد '+unit(r.target)+'. تحتاج الدفعة كاملة إلى '+L(r.required)+' من الماء الأقل ملوحة.');
 }
 if(r.essentialGap)statement+=t(' An additional '+L(r.essentialGap)+' is needed for the protected balance.',' نحتاج أيضاً إلى '+L(r.essentialGap)+' لتغطية المخزون المحمي.');
 put('explain',statement);
 const timing=t('Delivery '+fmt(s.lead)+' h · Buffer '+fmt(s.margin)+' min.','مدة التوصيل '+fmt(s.lead)+' س · هامش الأمان '+fmt(s.margin)+' د.');
 put('call',r.check==='verify'?
 (r.target-r.blendEC<.005?t('Right at the trial limit. Check a sample before relying on the estimate.','النتيجة عند الحد التجريبي تماماً. افحص عيّنة للتحقق من التقدير.'):
 t('Below the trial limit. Verify with a sample.','أقل من الحد التجريبي. تحقّق بفحص عيّنة.')):
 r.check==='late'?(r.deliveryLate?t('Normal delivery would arrive too late. Check local stock or defer the batch.','التوصيل المعتاد سيتأخر. تحقّق من المخزون القريب أو أجّل الدفعة.'):
 t('The full time buffer is no longer available. Check backup now.','لم يعد هامش الوقت كاملاً. تحقّق من الإمداد الاحتياطي الآن.')):
 (r.check==='now'?t('Check backup now, at ','تحقّق من الإمداد الاحتياطي الآن عند '):t('Check backup by ','تحقّق من الإمداد الاحتياطي بحلول '))+hr(r.deadline)+'. '+timing);
 put('batchTitle',t('Proposed mix for 07:00','الخليط المقترح للساعة 07:00'));
 put('ec',t('Estimated EC ','التوصيلية المقدّرة ')+unit(r.blendEC));
 const vols=[r.fromTank,r.well,r.gap];
 Array.from(el('mix').children).forEach((e,i)=>e.style.width=100*vols[i]/s.batch+'%');
 ['fresh','well','backup'].forEach((k,i)=>put(k,L(vols[i])));
 put('recipe',t('Target '+unit(r.target)+'. ','الحد المستهدف '+unit(r.target)+'. ')+
   (r.gap?t('The estimate assumes the missing '+L(r.gap)+' has the same EC as the tank. Check the replacement source before mixing.',
    'يفترض الحساب أن توصيلية الكمية الناقصة البالغة '+L(r.gap)+' تساوي توصيلية الخزان. افحص المصدر البديل قبل الخلط.'):
    t('The well supplies existing water. Mixing dilutes the salts while preserving the total volume.','تأتي مياه البئر من المخزون الحالي. يغيّر الخلط تركيز الأملاح دون زيادة إجمالي الماء.')));
 put('possible',L(r.maxBatch)+t(' of ',' من ')+L(s.batch));
 put('availableWhy',r.gap?t('With the current sources, only this much fits the EC target.','هذه الكمية وحدها تحقق حد التوصيلية من الماء المتاح حالياً.'):
 t('Both sources together cover the batch within the trial limit.','المصدران معاً يغطيان الدفعة ضمن الحد التجريبي.'));
 put('boundary',r.ecCeiling===null?t('Too little water','المياه غير كافية'):r.ecCeiling===Infinity?t('Well optional','البئر اختياري'):unit(Math.floor(r.ecCeiling*100+1e-8)/100));
 put('limitWhy',r.ecCeiling===null?
 t('The combined volume falls short even at a lower salinity.','الحجم الإجمالي لا يكفي حتى مع انخفاض الملوحة.'):
 r.ecCeiling===Infinity?t('The tank alone covers the batch.','الخزان يكفي الدفعة وحده.'):
 t('Above this reading, the same tank cannot cover the full batch.','بعد هذا الحد، لن يكفي ماء الخزان نفسه لتغطية الدفعة كاملة.'));
 put('mini',t('For the proposed ratio, combine '+r.sampleTank+' mL of the lower EC sample with '+r.sampleWell+' mL of well sample. Predicted EC is '+unit(r.sampleEC)+'.',
 'للنسبة المقترحة، امزج '+r.sampleTank+' مل من العيّنة الأقل توصيلية مع '+r.sampleWell+' مل من عيّنة البئر. التوصيلية المتوقعة '+unit(r.sampleEC)+'.'));
 put('method',t('Keep '+L(s.reserve)+' in reserve plus '+L(r.use)+' for normal use through 08:00 and 0.5 L of headroom. The remaining tank water is available for an additional batch at 07:00. Use at most '+L(s.wellL)+' of existing well stock. The minimum lower EC share is (well EC − target EC) ÷ (well EC − tank EC), limited to 0 to 100%. Allow for the actual well volume and round the lower EC volume up to 0.01 L. The backup deadline is the earlier of the batch or reserve deadline. The forecast example uses 8 December 2026 in Liwa. All times are UAE time.',
 'نحفظ '+L(s.reserve)+' للاحتياطي و'+L(r.use)+' للاستهلاك العادي حتى 08:00 ونصف لتر إضافي. تتاح الكمية المتبقية لدفعة إضافية عند 07:00 مع '+L(s.wellL)+' من مياه البئر كحد أقصى. النسبة الدنيا لماء الخزان تساوي (توصيلية البئر − الهدف) ÷ (توصيلية البئر − توصيلية الخزان) بين صفر و100٪. نراعي كمية البئر ونقرّب حاجة الخزان إلى الأعلى لأقرب 0.01 لتر. نعتمد الموعد الأسبق بين الدفعة وبلوغ الاحتياطي لحساب وقت الطلب. مثال التوقعات لليوا في 8 ديسمبر 2026 بتوقيت الإمارات.'));
 renderCost();measurement();
}
function measurement(){
 const v=el('measured');
 outcome=B.verify(question,v.valueAsNumber);
 el('testResult').classList.toggle('warn',!!v.value&&!outcome?.withinTarget);
 el('export').disabled=!!v.value&&!outcome;
 put('testResult',!v.value?t('No sample recorded. Enter a meter reading to check the estimate.','لم تُسجّل عيّنة. أدخل قراءة الجهاز للتحقق من التقدير.'):
 !outcome?t('Enter a reading above 0 and up to 100 dS/m.','أدخل قراءة أكبر من صفر وحتى 100 د.س/م.'):
 (outcome.withinTarget?t('Within the trial EC limit. ','ضمن حد التوصيلية التجريبي. '):t('Above the trial limit. Hold the batch. ','تجاوزت القراءة الحد التجريبي. أوقف الدفعة. '))+
 t('Difference from estimate ','الفرق عن التقدير ')+(outcome.delta>0?'+':'')+unit(outcome.delta)+'.');
}
function load(obj,kind){
 s={...s,...obj};origin=kind;invalid=false;render(true);
}
el('lang').onclick=()=>{
 ar=!ar;try{localStorage.setItem('ghayth-language',ar?'ar':'en');}catch{}
 translate();
};
el('reset').onclick=()=>{prices={...B.prices};historical=false;load(B.trial,'trial');};
el('discount').onclick=()=>{prices.mixing=prices.mixing===50?100:50;renderCost();};
el('south').onclick=()=>{historical=true;s.wellEC=B.liwaSouth.wellEC;render(true);};
el('liwa').onclick=()=>{load(forecast,'forecast');el('lead').scrollIntoView({block:'center'});};
el('restore').onclick=()=>{if(imported)load(imported,'night');};
el('base').onclick=()=>{historical=false;s.wellEC=5;render(true);};
el('salty').onclick=()=>{historical=false;s.wellEC=8;render(true);};
el('safety').onclick=()=>{s.cushion=s.cushion?0:.2;render(true);};
el('measured').oninput=measurement;
el('clear').onclick=()=>{el('measured').value='';measurement();};
el('export').onclick=()=>{
 const rec={type:'Ghayth salinity simulation',timestamp:new Date().toISOString(),tankSource:origin,
  units:'Volumes in L, EC in dS/m, sample in mL. Times in minutes from 20:00 UAE.',
  salinitySource:historical?B.liwaSouth:'Scenario inputs. No automated EC sensor.',economics:economic,priceSource:'Assumptions only',sampleSource:outcome?'Manual entry, unverified':'No sample',
  calculated:{...question,ecCeiling:Number.isFinite(question.ecCeiling)?question.ecCeiling:null,wellOptional:question.ecCeiling===Infinity},sample:outcome,dispatch:false};
 const url=URL.createObjectURL(new Blob([JSON.stringify(rec,null,2)],{type:'application/json'}));
 const anchor=document.createElement('a');anchor.download='Ghayth-water-quality.json';anchor.href=url;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
translate();
})();
