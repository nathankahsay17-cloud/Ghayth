function FarmTools(a){
'use strict';
const D=FarmDecisions,M=GhaythModel,{sites}=M,P=Portal,{ar,e,t,api,button:b,input}=P;
const $=id=>document.getElementById(id),root=$('farm'),fmt=n=>(+n).toFixed(2),lit=n=>fmt(n)+t(' L',' لتر'),cash=n=>t('AED ','')+fmt(n)+t('',' درهم'),stamp=s=>s?.replace('T',' ')||t('Not available','غير متاح'),tm=s=>s?.slice(11,16)||t('Not available','غير متاح'),clock=d=>new Date(+d+14400000).toISOString().slice(0,16).replace('T',' ');
const site=()=>sites[a.current],name=s=>SiteLanguage.local(s.name),pref=()=>a.prefs[site().id]??={},anchor=()=>a.weather[0].current?.time||a.weather[0].hourly.time[0];
const num=(k,title,value,min=0,max=1000000,extra='required')=>input(k,title,'type="number" step="any" min="'+min+'" max="'+max+'" value="'+e(value)+'" '+extra);
const pick=(id,title,accept)=>'<label class="btn pickfile">'+title+'<input id="'+id+'" type="file" accept="'+accept+'"></label>';
const note=(content,id='farm-notice')=>{if($(id))$(id).textContent=content;};
let owner='',revision=0,loading=false,syncError='',chain=Promise.resolve(),tab='plan',question='',intent='harvest',parsed={},ai=false,devices=[],bill={},demo=false,timer,token=null,stream,recorder,working=false;
function save(rows){
 const state=a.snapshot();if(rows)state.records=rows;
 if(!owner)return WaslUI.save('ghayth-profiles-v1',state.profiles)&&WaslUI.save('ghayth-prefs-v2',state.prefs)&&WaslUI.save('ghayth-meter-v1',state.records);
 if(loading||syncError==='conflict')return false;
 const data=JSON.parse(JSON.stringify(state));
 note(t('Saving…','جارٍ الحفظ…'),'sync-state');
 chain=chain.then(async()=>{
  if(syncError==='conflict')return;
  try{const r=await api('state',{state:data,revision,owner});revision=r.revision;syncError='';note(t('Saved to your account','حُفظ في حسابك'),'sync-state');}
  catch(x){syncError=x.message;note(P.message(x),'sync-state');WaslUI.notice(P.message(x));}
 });return true;
}
window.FarmSync=async()=>{await chain;if(syncError&&!confirm(t('Changes have not synced. Sign out anyway?','لم تُحفظ التغييرات. هل تريد الخروج؟')))throw Error(syncError);};
async function session(){
 const uid=P.account.user?.id||'';
 if(uid&&uid!==owner){
  owner=uid;loading=true;question='';intent='harvest';parsed={};bill={};demo=false;
  try{const data=await api('state');revision=data.revision;loading=false;a.restore(data.state);await readDevices();}
  catch(x){loading=false;syncError='conflict';WaslUI.notice(P.message(x));}
 }
 if(a.page==='advisor'&&!loading)show();
}
window.addEventListener('wasl:account',session);P.ready.then(()=>{if(P.account.user&&!owner)session();});
document.addEventListener('site:language',()=>{if(a.page==='advisor')show();});
function values(){
 const p=pref();return {goal:D.clamp(p.goal,.01,1e6,10),budget:D.clamp(p.budget,0,1e6,2),deadline:Number.isInteger(p.deadline)?p.deadline:8};
}
function model(){return D.make(a.weather[a.current],a.profile(site()),anchor());}
function result(){
 const m=model(),v=values(),r=D.choose(m,v.goal,v.budget,v.deadline);
 if(!r)return '<p>'+t('No forecast hours.','لا تتوفر توقعات.')+'</p>';
 let summary=D.brief(m,r,intent,ar(),{...pref(),...Object.fromEntries(Object.entries(parsed).filter(x=>x[1]!=null))});
 if(intent==='placement')summary=sites.map((s,i)=>({s,n:M.spareAt(a.weather[i],a.profile(s),anchor()).useful})).sort((l,h)=>h.n-l.n).map(x=>name(x.s)+' +'+lit(x.n)).join(' · ');
 const max=Math.max(.01,...m.hours.map(h=>h.liters));
 const first=m.hours.filter(h=>h.end<=r.deadline&&h.liters>0).slice(0,r.chosen.length);
 const baseWater=Math.min(m.space,first.reduce((s,h)=>s+h.liters,0)),baseCost=first.reduce((s,h)=>s+h.grid*m.cfg.tariff,0);
 const comp=r.chosen.length?'<details class="panel"><summary>'+t('Compare with starting at the first opportunity','قارن بالتشغيل عند أول فرصة')+'</summary><div class="flow"><p>'+t('First productive hours','أول ساعات الإنتاج')+' · '+lit(baseWater)+' · '+cash(baseCost)+'</p><p>'+t('Suggested hours','الساعات المقترحة')+' · '+lit(r.best.water)+' · '+cash(r.best.cost)+'</p><small>'+t('Both estimates use the same number of full hours. Compare litres as well as the cost.','يستخدم التقديران نفس عدد ساعات التشغيل الكاملة. قارن كمية المياه والتكلفة معًا.')+'</small></div></details>':'';
 const alt=r.ok?'':(r.min?b('budget',t('Raise budget to ','ارفع الميزانية إلى ')+cash(Math.ceil(r.min.cost*100)/100),'btn','data-value="'+Math.ceil(r.min.cost*100)/100+'"'):'')+(r.first?b('wait',t('Wait until ','انتظر حتى ')+tm(r.first)+' · '+cash(r.later.cost),'btn','data-value="'+Number(r.first.slice(11,13))+'"'):'');
 return (intent!=='harvest'?'<div class="flow soft"><div class="tagline">'+t('Daily plan','خطة اليوم الكامل')+'</div><p>'+e(summary)+'</p></div>':'')+
 '<article class="panel flow output"><div class="rowx apart"><span class="tagline">'+(r.ok?t('Target within budget','الهدف ضمن الميزانية'):t('Below target','أقل من الهدف'))+'</span><small dir="ltr">'+stamp(r.deadline)+'</small></div><div class="rowx apart"><span class="big">'+lit(r.best.water)+'</span><strong>'+cash(r.best.cost)+'</strong></div><div class="progress-line"><div style="width:'+Math.min(100,100*r.best.water/r.goal)+'%"></div></div><p>'+(r.ok?t('Lowest grid cost for this target.','أقل تكلفة للشبكة لهذا الهدف.'):t('Short by ','العجز ')+lit(r.goal-r.best.water)+'. '+(!r.min?t('Maximum by this time is ','أقصى كمية في الموعد ')+lit(r.limit)+'. ':''))+'</p>'+
 (alt?'<div class="rowx">'+alt+'</div>':!r.ok?b('planner',t('Review tank and operating limits','راجع الخزان وحدود التشغيل')):'')+
 '<div class="timeline flow"><div class="rowx apart"><strong>'+t('Suggested run hours','ساعات التشغيل المقترحة')+'</strong><small>'+r.chosen.length+' / '+m.hours.length+'</small></div><div class="plot">'+m.hours.map((h,i)=>'<i class="'+(r.best.mask&(1<<i)?'on':'')+'" style="height:'+100*h.liters/max+'%" title="'+tm(h.time)+' · '+lit(h.liters)+'"></i>').join('')+'</div><div class="rowx apart" dir="ltr"><small>'+tm(m.hours[0].time)+'</small><small>'+tm(m.hours[Math.floor(m.hours.length/2)].time)+'</small><small>'+tm(m.hours.at(-1).end)+'</small></div><p>'+(D.windows(r.chosen).map(w=>'<bdi>'+stamp(w.time)+t(' to ',' إلى ')+tm(w.end)+'</bdi>').join(' · ')||t('No hours selected.','لم تُحدّد ساعات.'))+'</p></div>'+
 '<p>'+t('Grid ','الشبكة ')+fmt(r.grid)+t(' kWh · Solar ',' ك.و.س · شمسي ')+fmt(r.solar)+t(' kWh',' ك.و.س')+'</p><small>'+t('Gold bars show selected hours. Estimate assumes whole hours and no tank withdrawals before the deadline.','الأعمدة الذهبية هي ساعات التشغيل المختارة. التقدير يفترض ساعات كاملة دون سحب مياه قبل الموعد.')+'</small></article>'+comp;
}
function plan(){
 const v=values(),enabled=P.account.ai&&owner;
 return '<div class="duo"><div class="flow"><article class="panel flow"><div class="rowx apart"><h3>'+t('Ask Ghayth','اسأل غيث')+'</h3><span class="chip">'+(enabled?t('AI enabled','الذكاء الاصطناعي مفعّل'):t('Local calculator','حاسبة محلية'))+'</span></div><form id="ask" class="flow"><label>'+t('Ask in English or Arabic','اسأل بالعربية أو الإنجليزية')+'<textarea rows="2" name="text" dir="auto" required maxlength="1300" placeholder="'+t('Can I collect 10 L by 8 am for AED 2?','هل أستطيع جمع ١٠ لترات قبل ٨ صباحًا بدرهمين؟')+'">'+e(question)+'</textarea></label><div class="rowx"><button class="solid">'+t('Calculate','احسب')+'</button>'+(enabled?b('mic',recorder?.state==='recording'?t('Finish recording','إنهاء التسجيل'):t('Speak','تحدّث'))+pick('note-file',t('Voice file','ملف صوتي'),'audio/*'):'')+'</div></form>'+
 '<div class="rowx">'+[['weather','Humidity','الرطوبة'],['tanker','Tanker deadline','موعد الصهريج'],['irrigation','Irrigation','الري'],['placement','Extra unit','مولد إضافي']].map(([id,en,arabic])=>b('ask-'+id,t(en,arabic),'plain')).join('')+'</div><small id="answer-mode">'+(ai?t('AI interpreted the request. Check the fields below.','فُسّر الطلب آليًا. راجع الحقول أدناه.'):t('Local mode uses keywords and whole hours. The farm model calculates all numbers.','يعتمد الوضع المحلي على الكلمات المفتاحية والساعات الكاملة. يحسب نموذج المزرعة جميع الأرقام.'))+'</small></article>'+
 '<form id="target-form" class="panel flow"><h3>'+t('Your target','هدفك')+'</h3><div class="tiles">'+num('goal',t('Litres','لترات'),v.goal,.01)+num('budget',t('Budget · AED','الميزانية بالدرهم'),v.budget)+'<label>'+t('By · UAE','الموعد المحلي')+'<select name="deadline">'+Array.from({length:24},(_,h)=>'<option value="'+h+'" '+(v.deadline===h?'selected':'')+'>'+('0'+h).slice(-2)+':00</option>').join('')+'</select></label></div><small>'+t('Available space ','السعة المتاحة ')+lit(a.profile(site()).capacity-a.profile(site()).stock)+' · '+a.profile(site()).tariff+t(' AED/kWh',' درهم لكل ك.و.س')+'</small><div class="rowx">'+b('reset',t('Reset target','إعادة ضبط الهدف'),'plain')+b('share',t('WhatsApp briefing','ملخص واتساب'))+'</div></form></div><div class="flow" aria-live="polite" id="decision">'+result()+'</div></div>';
}
function billing(){
 const v=bill;
 return '<div class="duo"><article class="panel flow"><h2>'+t('What do you pay per kWh?','كم تدفع لكل كيلوواط ساعة؟')+'</h2><p>'+t('Enter energy charges only. With AI enabled you can read a redacted photo or PDF up to 6 MB. The file goes to OpenAI when selected. Remove account details first.','أدخل تكلفة الطاقة فقط. يمكنك قراءة صورة أو ملف PDF بحد ٦ ميغابايت عند تفعيل الذكاء الاصطناعي. يُرسل الملف إلى OpenAI عند اختياره. احذف البيانات الشخصية أولًا.')+'</p><div class="rowx">'+(P.account.ai&&owner?pick('bill-file',t('Read bill','قراءة الفاتورة'),'image/jpeg,image/png,image/webp,application/pdf'):b('account',t('AI setup','إعداد الذكاء الاصطناعي')))+b('sample',t('Try sample bill','جرّب فاتورة نموذجية'))+'</div><div id="bill-src" class="tagline">'+(v.sample?t('Sample values','قيم افتراضية'):v.upload?t('AI extraction · verify first','استخراج آلي · تحقّق أولًا'):t('Manual entry','إدخال يدوي'))+'</div><form class="flow" id="charges"><div class="pair">'+num('charge',t('Energy charge · AED','تكلفة الطاقة بالدرهم'),v.charge,0,1e9,'')+num('kwh',t('Usage · kWh','الاستهلاك ك.و.س'),v.kwh,.01,1e9,'')+num('days',t('Billing days','أيام الفاتورة'),v.days,1,366,'')+num('previous',t('Previous kWh','الاستهلاك السابق'),v.previous,0,1e9,'')+'</div>'+num('tariff',t('Use an explicit rate · optional','تعرفة محددة · اختياري'),v.tariff,0,100,'')+'<small>'+t('An explicit rate overrides the average. A tiered bill may have a different marginal rate.','تتجاوز التعرفة المحددة متوسط التكلفة. قد تختلف التعرفة الهامشية عند تعدد الشرائح.')+'</small><button class="solid" id="accept-rate">'+t('Approve rate for ','اعتمد التعرفة في ')+name(site())+'</button></form></article><article class="panel flow" id="bill-total"></article></div>';
}
function billInfo(){
 const f=$('charges');if(!f)return;
 for(const [k,v] of new FormData(f))bill[k]=v===''?null:+v;
 const v=bill,r=v.tariff??(v.kwh&&v.charge!=null?v.charge/v.kwh:null),valid=Number.isFinite(r)&&r>=0&&r<=100;
 $('accept-rate').disabled=!valid;
 const before=a.profile(site()).tariff,h=model().ref.grid;
 $('bill-total').innerHTML='<div class="tagline">'+t('Cost comparison','مقارنة التكلفة')+'</div><h2>'+before+' → '+(valid?r.toFixed(4)+t(' AED/kWh',' درهم لكل ك.و.س'):t('Check input','راجع القيم'))+'</h2><p>'+t('Same daily schedule','لنفس جدول اليوم الكامل')+' · '+cash(before*h)+' → '+(valid?cash(r*h):t('Check input','راجع القيم'))+'</p>'+(v.days&&v.kwh?'<div class="soft">'+fmt(v.kwh/v.days)+t(' kWh per day',' ك.و.س في اليوم')+'</div>':'')+(v.previous&&v.kwh?'<p>'+t('Change from previous total','التغيّر عن الإجمالي السابق')+' · '+fmt(100*(v.kwh-v.previous)/v.previous)+'%</p>':'')+(v.tiered?'<p class="warn">'+t('Multiple tariff bands detected. Verify the unit price.','تم رصد شرائح متعددة. راجع التعرفة.')+'</p>':'');
 return valid?Number(r.toFixed(4)):null;
}
function accuracy(){
 const p=pref(),history=p.cycles||[],fit=D.calibration(history),raw=M.planSite(a.weather[a.current],a.base(site()),anchor());
 return '<div class="duo"><article class="panel flow"><h2>'+t('Learn from actual output','التعلّم من الإنتاج الفعلي')+'</h2><p>'+t('Pair the original forecast with meter output for the same run. After three runs, apply a correction using the latest twelve pairs.','قارن التوقع الأصلي بقراءة العداد لنفس فترة التشغيل. بعد ثلاث فترات يمكنك التصحيح وفق آخر ١٢ مقارنة.')+'</p><form id="cycle" class="flow"><div class="pair">'+num('predicted',t('Baseline · L','التوقع الأصلي باللتر'),fmt(raw.liters),.01)+num('actual',t('Actual · L','الفعلي باللتر'),'')+'</div><button class="solid">'+t('Add run','إضافة فترة')+'</button></form><p>'+t('The suggested baseline uses the daily plan without correction. Edit it to match the actual run.','التوقع المقترح لخطة اليوم الكامل دون تصحيح. عدّله ليطابق فترة التشغيل.')+'</p></article><article class="panel flow"><div class="tagline">'+t('Recent runs','فترات التشغيل الأخيرة')+'</div><div class="pair"><div><p>'+t('Average absolute error','متوسط الخطأ المطلق')+'</p><span class="number">'+(fit.error===null?t('No data','لا توجد بيانات'):lit(fit.error))+'</span></div><div><p>'+t('Correction factor','معامل التصحيح')+'</p><span class="number">'+fmt(fit.factor)+'×</span></div></div><label><input type="checkbox" id="fit" '+(fit.count<3?'disabled ':'')+(p.useFit&&fit.count>=3?'checked':'')+'>'+t('Adjust capture efficiency','تصحيح كفاءة الجمع')+'</label><p>'+fit.count+t(' runs · Applied efficiency ',' فترات · الكفاءة المطبّقة ')+fmt(a.profile(site()).efficiency*100)+'%</p>'+history.slice().reverse().map((r,i)=>'<div class="rowx apart logrow"><span>'+lit(r.predicted)+' → '+lit(r.actual)+'</span>'+b('del-'+(history.length-i-1),t('Remove','حذف'),'plain warn')+'</div>').join('')+'</article></div>';
}
async function readDevices(){devices=owner?(await api('devices')).devices:[];}
function meters(r){
 if(!r)return '<p>'+t('Waiting for readings.','بانتظار القراءات.')+'</p>';
 const keys={tank:['Tank · L','الخزان · لتر'],watts:['Power · W','القدرة · واط'],litres:['Yield · L','الإنتاج · لتر'],kwh:['Energy · kWh','الطاقة · ك.و.س'],humidity:['Humidity %','الرطوبة ٪'],temperature:['Air °C','الحرارة °م'],soil:['Soil %','رطوبة التربة ٪'],running:['Running','يعمل']};
 return '<div class="tiles soft">'+Object.entries(keys).filter(([k])=>r[k]!=null).map(([k,x])=>'<div><small>'+t(...x)+'</small><div class="number">'+(typeof r[k]==='boolean'?r[k]?t('Yes','نعم'):t('No','لا'):e(r[k]))+'</div></div>').join('')+'</div>';
}
function sensors(){
 const p=pref(),mine=devices.filter(d=>d.site===site().id);
 const row=d=>{const last=d.readings[0];return '<article class="panel flow"><div class="rowx apart"><h3>'+e(d.name)+'</h3>'+b('remove-'+d.id,t('Revoke','إلغاء الربط'),'plain warn')+'</div>'+(last?'<small>'+clock(last.at)+' · '+(Date.now()-last.at>900000?t('Stale','قديمة'):t('Recent','حديثة'))+'</small>':'')+meters(last)+(last?.tank!=null&&Date.now()-last.at<900000?b('apply-'+d.id,t('Copy tank level into planner','انسخ مستوى الخزان إلى المخطط')):'')+'</article>';};
 return '<div class="duo"><div class="flow"><article class="panel flow"><div class="rowx apart"><h2>'+t('Field devices','أجهزة الحقل')+'</h2>'+b('refresh',t('Refresh','تحديث'))+'</div><a class="btn" target="_blank" rel="noopener" href="tank.html?lang='+(ar()?'ar':'en')+'">'+t('Open tank monitor','فتح مراقب الخزان')+'</a><p>'+t('Try an example or connect an Uno over USB. Send a reading from the local monitor or pair an HTTPS gateway. The grower controls the equipment.','جرّب المثال أو صِل لوحة أونو عبر USB. أرسل قراءة من المراقب المحلي أو اربط بوابة HTTPS. يتحكم المزارع في المعدات.')+'</p>'+
 (owner?'<form class="flow" id="pair">'+input('name',t('Device name','اسم الجهاز'),'required maxlength="60"')+'<button class="solid">'+t('Create device token','إنشاء رمز الجهاز')+'</button></form>':b('account',t('Sign in to pair','سجّل الدخول للربط')))+
 (token&&token.site===site().id?'<div class="flow"><strong>'+t('Copy this token now. It is shown once.','انسخ الرمز الآن. لن يظهر مجددًا.')+'</strong><code>'+e(token.value)+'</code>'+b('hide-token',t('I saved it','تم الحفظ'))+'</div>':'')+'<details><summary>'+t('Gateway example','مثال البوابة')+'</summary><code>POST '+e(location.origin)+'/api/telemetry\nAuthorization: Bearer DEVICE_TOKEN\nContent-Type: application/json\n\n{"tank":28,"watts":920,"soil":21,"running":true}</code></details></article>'+
 '<article class="panel flow"><h3>'+t('Reserve alerts','تنبيهات الاحتياطي')+'</h3><p>'+t('Enable notifications in your account. Forecast alerts use a tank reading less than 15 minutes old and the daily schedule.','فعّل التنبيهات من حسابك. تعتمد توقعات الخزان على قراءة عمرها أقل من ١٥ دقيقة وخطة اليوم الكامل.')+'</p><form class="flow" id="monitor"><div class="pair">'+num('lead',t('Delivery hours','ساعات التوصيل'),p.lead??6,0,48)+num('draw',t('Use · L/h','لتر في الساعة'),p.draw??1,0,10000)+'</div><label><input type="checkbox" name="monitor" '+(p.monitor?'checked':'')+'>'+t('Alert on low readings','تنبيه عند انخفاض الخزان')+'</label><label><input type="checkbox" name="sensor" '+(p.sensor?'checked':'')+'>'+t('Use fresh tank readings in WhatsApp forecasts','استخدام قراءات الخزان الحديثة لتوقعات واتساب')+'</label>'+(owner?'<button class="solid">'+t('Save alert rules','حفظ قواعد التنبيه')+'</button>':'')+b('account',t('WhatsApp settings','إعداد واتساب'),'plain')+'</form></article></div><div class="flow">'+mine.map(row).join('')+'<article class="panel flow"><div class="tagline">'+t('Sensor simulator · local only','محاكي الحساس · محلي فقط')+'</div><label>'+t('Tank level','مستوى الخزان')+'<input type="range" min="0" max="'+a.profile(site()).capacity+'" id="tank" value="'+a.profile(site()).stock+'"></label><div class="flow" id="simulated"></div></article></div></div>';
}
function simulate(){
 const tank=+$('tank').value;
 $('simulated').innerHTML=meters({tank,watts:920,humidity:72,soil:21,running:true,temperature:26})+'<p>'+(tank<=a.profile(site()).reserve?t('Below or at reserve. Review backup water now.','تم بلوغ حد الاحتياطي. راجع طلب المياه الآن.'):t('Above protected reserve.','المياه أعلى من الاحتياطي.'))+'</p>';
}
const tabs={plan:['Water plan','خطة المياه'],bill:['Electricity bill','فاتورة الكهرباء'],accuracy:['Accuracy','الدقة'],sensors:['Devices & alerts','الأجهزة والتنبيهات']};
function show(){
 const source=SiteLanguage.local(a.source);
 root.innerHTML='<div class="rowx apart"><div class="tabs rowx">'+Object.entries(tabs).map(([k,labels])=>b('tab-'+k,t(...labels),'btn','aria-pressed="'+(tab===k)+'"')).join('')+'</div><select id="farm-site" style="width:auto;max-width:100%" aria-label="'+t('Site','الموقع')+'">'+sites.map((s,i)=>'<option value="'+i+'" '+(i===a.current?'selected':'')+'>'+name(s)+'</option>').join('')+'</select></div><div class="rowx apart"><p class="source-small">Open-Meteo · '+source+' · <bdi>'+stamp(anchor())+'</bdi> '+t('UAE · Model estimates','بتوقيت الإمارات · تقديرات النموذج')+'</p><small id="sync-state">'+(syncError?P.message(syncError):owner?t('Account sync','مزامنة الحساب'):t('Guest · this browser','ضيف · هذا المتصفح'))+'</small></div><p role="status" id="farm-notice" class="warn" style="margin-block:-6px"></p>'+({plan,bill:billing,accuracy,sensors}[tab])();
 if(tab==='bill')billInfo();if(tab==='sensors')simulate();
}
function refresh(){a.change({});save();show();}
function use(q){
 const i=sites.findIndex(s=>s.id===q.site);if(i>=0)a.set(i);
 for(const k of ['budget','goal','deadline'])if(q[k]!=null&&Number.isFinite(q[k]))pref()[k]=q[k];
 intent=q.intent||'harvest';parsed=q;save();show();
}
async function ask(file){
 const fd=new FormData();if(file)fd.set('audio',file,'voice');else fd.set('text',question);
 ai=false;
 if(owner&&P.account.ai){
  try{const v=await api('advisor',fd);question=v.text;ai=true;use(v.query);return;}
  catch(x){if(file)throw x;use(D.local(question));note(P.message(x)+' '+t('Local calculator used.','استُخدمت الحاسبة المحلية.'));return;}
 }
 use(D.local(question));
}
async function run(fn){
 if(working)return;working=true;note(t('Working…','جارٍ التنفيذ…'));
 try{await fn();if($('farm-notice')?.textContent===t('Working…','جارٍ التنفيذ…'))note('');}
 catch(x){note(P.message(x));}finally{working=false;}
}
function stop(){stream?.getTracks().forEach(t=>t.stop());}
async function mic(){
 if(recorder?.state==='recording'){recorder.stop();return;}
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  const data=[];recorder=new MediaRecorder(stream);recorder.ondataavailable=ev=>data.push(ev.data);
  recorder.onstop=()=>{clearTimeout(timer);stop();const file=new Blob(data,{type:recorder.mimeType});recorder=null;if(a.page==='advisor'&&tab==='plan'){show();run(()=>ask(file));}};
  recorder.start();timer=setTimeout(()=>{if(recorder?.state==='recording')recorder.stop();},45000);show();
 }catch{stop();note(t('Allow the microphone or choose an audio file.','اسمح بالميكروفون أو اختر ملفًا صوتيًا.'));}
}
window.addEventListener('pagehide',stop);window.addEventListener('hashchange',()=>{if(location.hash!=='#advisor'){stop();token=null;}});
root.addEventListener('input',ev=>{
 const f=ev.target.form;
 if(f?.id==='ask')question=f.elements.text.value;
 if(f?.id==='target-form'&&f.checkValidity()){for(const [k,v] of new FormData(f))pref()[k]=+v;intent='harvest';$('decision').innerHTML=result();}
 if(f?.id==='charges')billInfo();
 if(ev.target.id==='tank')simulate();
});
root.addEventListener('change',ev=>{
 const f=ev.target;
 if(f.id==='farm-site'){if(working){f.value=a.current;return;}a.set(+f.value);intent='harvest';parsed={};bill={};question='';ai=false;save();show();}
 if(f.id==='fit'){pref().useFit=f.checked;refresh();}
 if(f.form?.id==='target-form'&&f.form.checkValidity())save();
 if(f.files?.length){const file=f.files[0];f.value='';run(async()=>{
  if(f.id==='note-file')return ask(file);
  const fd=new FormData();fd.set('file',file);bill={...await api('bill',fd),upload:true};show();
 });}
});
root.addEventListener('submit',ev=>{
 ev.preventDefault();const f=ev.target,d=Object.fromEntries(new FormData(f)),p=pref();
 run(async()=>{
  if(f.id==='ask'){question=d.text;await ask();return;}
  if(f.id==='charges'){const rate=billInfo();if(rate==null)throw Error('invalid');a.change({tariff:rate});tab='plan';save();show();note(t('Rate approved. Target costs recalculated.','اعتُمدت التعرفة وأُعيد احتساب التكلفة.'));return;}
  if(f.id==='cycle'){p.cycles=[...(p.cycles||[]),{actual:+d.actual,predicted:+d.predicted}].slice(-12);refresh();}
  if(f.id==='pair'){const r=await api('devices',{name:d.name,site:site().id});token={site:site().id,value:r.token};show();await readDevices();show();}
  if(f.id==='monitor'){Object.assign(p,{lead:+d.lead,draw:+d.draw,monitor:!!d.monitor,sensor:!!d.sensor});save();await chain;note(syncError?P.message(syncError):P.account.user?.alerts?t('Saved','تم الحفظ'):t('Saved. Link WhatsApp and enable alerts to receive them.','تم الحفظ. اربط واتساب وفعّل التنبيهات لاستلامها.'));}
 });
});
root.addEventListener('click',ev=>{
 const target=ev.target.closest('[data-act]');if(!target)return;
 const id=target.dataset.act,p=pref();
 run(async()=>{
  if(id.startsWith('tab-')){tab=id.slice(4);if(tab!=='sensors')token=null;stop();show();if(tab==='sensors'){await readDevices();show();}return;}
  if(id.startsWith('ask-')){intent=id.slice(4);parsed={};ai=false;question=target.textContent;show();return;}
  if(id==='account')return P.open();
  if(id==='planner')return a.go('planner');
  if(id==='mic')return mic();
  if(id==='share'){if(!P.account.user?.alerts)return P.open();await chain;if(syncError)throw Error(syncError);await api('brief',{...values(),site:site().id});note(t('Fresh weather briefing queued.','أُضيف ملخص الطقس الحديث إلى طابور الإرسال.'));return;}
  if(id==='reset'){Object.assign(p,{goal:10,budget:2,deadline:8});question='';ai=false;intent='harvest';}
  if(id==='budget')p.budget=+target.dataset.value;
  if(id==='wait')p.deadline=+target.dataset.value;
  if(id==='sample'){bill={sample:true,kwh:1200,charge:348,previous:1350,days:30};show();return;}
  if(id.startsWith('del-')){p.cycles.splice(+id.slice(4),1);if(p.cycles.length<3)p.useFit=false;refresh();return;}
  if(id==='refresh'){await readDevices();show();return;}
  if(id==='hide-token'){token=null;show();return;}
  if(id.startsWith('remove-')){
   if(!confirm(t('Revoke the token and delete this device’s readings?','إلغاء الرمز وحذف قراءات هذا الجهاز؟')))return;
   await api('devices',{action:'remove',id:id.slice(7)});token=null;await readDevices();show();return;
  }
  if(id.startsWith('apply-')){
   const r=devices.find(d=>d.id===id.slice(6))?.readings[0];
   if(!r||Date.now()-r.at>900000||r.tank>a.profile(site()).capacity)throw Error('invalid');
   a.change({stock:Math.round(r.tank*10)/10});tab='plan';
  }
  save();show();
 });
});
function weatherUpdate(){
  if(tab!=='plan'||working||root.querySelector('textarea:focus,input:focus,select:focus')){note(t('Forecast updated. Recalculate to use it.','تم تحديث الطقس. أعد الحساب لاستخدامه.'));return;}
  show();
 }
 return {show,save,weatherUpdate};
}
