(function(){
 'use strict';
 const $=id=>document.getElementById(id), text=(id,str)=>{$(id).textContent=str;};
 const run=LiwaPolicy.prepare(LiwaWeather);
 let ar=new URLSearchParams(location.search).get('lang')==='ar',goal=10,days;
 const t=(en,ae)=>ar?ae:en, L=v=>v.toFixed(1)+t(' L',' لتر'),AED=v=>v.toFixed(2)+t(' AED',' د.إ');
 const date=s=>new Date(s+'T12:00:00Z').toLocaleDateString(ar?'ar-AE':'en-GB',{timeZone:'Asia/Dubai',day:'numeric',month:'short',year:'numeric'});
 const label=k=>({grid:t('Grid cost · GFS','تكلفة الشبكة · GFS'),ifs:t('Grid cost · IFS','تكلفة الشبكة · IFS'),assistant:t('Water target · GFS','هدف المياه · GFS'),timer:t('Timer from 06:00 to 14:00','مؤقّت من 06:00 إلى 14:00'),target:t('Water target · two forecasts','هدف المياه · توقّعان')})[k];
 function options(id,choices){
  const e=$(id),v=e.value;
  e.replaceChildren(...Object.entries(choices).map(([k,name])=>new Option(name,k)));
  if(Object.hasOwn(choices,v))e.value=v;
 }
 function localize(){
  document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=ar?'rtl':'ltr';
  $('back').href='../index.html?lang='+(ar?'ar':'en')+'#scenarios';
  text('back',t('Water scenarios','سيناريوهات المياه'));text('lang',t('العربية','English'));
  text('kicker',t('Liwa · Historical simulation','ليوا · محاكاة ببيانات سابقة'));
  text('heading',t('How much is the extra water worth?','ما قيمة المياه الإضافية؟'));
  text('subtitle',t('Set a daily target for one generator. Compare a plan using two forecasts with a simpler schedule over the same days.','حدّد كمية المياه المطلوبة يوميًا من جهاز واحد. قارن خطة تعتمد على توقّعين بخطة أبسط خلال الأيام نفسها.'));
  text('amount',t('Daily water target','الهدف اليومي للمياه'));
  $('minus').setAttribute('aria-label',t('Decrease by one litre','خفض لتر واحد'));$('plus').setAttribute('aria-label',t('Increase by one litre','زيادة لتر واحد'));
  text('period-title',t('Weather period','فترة المحاكاة'));text('base-title',t('Compare with','قارن مع'));
  options('period',{'':t('All 62 days','كل الأيام (62 يومًا)'),'2025-12':t('December 2025','ديسمبر 2025'),'2026-01':t('January 2026','يناير 2026')});
  options('base',Object.fromEntries(['grid','ifs','assistant','timer'].map(k=>[k,label(k)])));
  text('label',label('target'));text('short-title',t('Total water shortfall','إجمالي عجز المياه'));
  text('cost-title',t('Grid electricity cost','تكلفة كهرباء الشبكة'));text('days-title',t('Days reaching target','أيام تحقّق الهدف'));
  text('chart-title',t('Water collected each day','المياه المجمّعة يوميًا'));text('new',label('target'));
  text('def',t('The dotted line is your target. Shortfall adds up each day’s missing litres. Surplus water on other days cannot offset a missed target in this test.','الخط المنقّط يمثّل هدفك. يُجمع العجز باللتر لكل يوم على حدة، ولا يعوّض الفائض في أيام أخرى هذا العجز في المحاكاة.'));
  text('detail-title',t('Operating hours','ساعات التشغيل'));text('date-title',t('Choose a day','اختر يومًا'));
  text('method-title',t('How the simulation works','كيف تعمل المحاكاة'));
  text('method',t('Each day in Liwa starts with the same tank level. The new schedule averages hourly water estimates and sunlight from GFS and IFS forecasts made about 24 hours before each hour. It picks up to eight whole hours to meet your target at the lowest predicted grid cost. When the target is out of reach, it maximises predicted litres. The single-forecast target uses the same rule with GFS. Grid cost schedules favour the lowest grid cost per litre.','يبدأ كل يوم في ليوا بالمستوى نفسه في الخزان. تحسب الخطة متوسط تقديرات المياه والإشعاع الشمسي من نموذجَي GFS وIFS لكل ساعة بتوقّعات تسبقها بنحو 24 ساعة. تختار الخطة ثماني ساعات كاملة كحد أقصى لتحقيق الهدف بأقل تكلفة متوقعة من الشبكة. وعند تعذّر تحقيقه، تختار أعلى كمية متوقعة. خيار التوقّع الواحد يطبّق القاعدة نفسها باستخدام GFS، بينما تفضّل خطط تكلفة الشبكة الساعات الأقل تكلفة لكل لتر.'));
  text('more',t('All schedules are scored with the same archived weather near 23.13° N, 53.78° E. The unit draws 1.2 kW while running, with up to 1.8 kW of solar capacity. Grid energy costs AED 0.28/kWh. Costs exclude equipment and delivery. These are simulated outcomes, with no meter readings or guaranteed savings.','تُقيَّم الخطط باستخدام بيانات الطقس التاريخية نفسها قرب 23.13° شمالًا و53.78° شرقًا. يستهلك الجهاز 1.2 كيلوواط أثناء التشغيل، وتبلغ قدرة الألواح الشمسية 1.8 كيلوواط. تبلغ تعرفة الشبكة 0.28 درهم لكل كيلوواط ساعة. لا تُحتسب تكاليف الجهاز والتوصيل. الأرقام ناتجة عن محاكاة، ولا تمثّل قراءات ميدانية أو وفورات مضمونة.'));
  redraw();
 }
 function compare(a,b,f,topic){
  return Math.abs(a-b)<0.005?topic+t(' is unchanged',' دون تغيير'):topic+(a<b?t(' falls by ',' ينخفض بمقدار '):t(' rises by ',' يرتفع بمقدار '))+f(Math.abs(a-b));
 }
 function redraw(){
  days=run(goal,$('period').value);
  const k=$('base').value,a=LiwaPolicy.total(days,'target'),b=LiwaPolicy.total(days,k);
  $('minus').disabled=goal<=5;$('plus').disabled=goal>=15;text('goal',goal+t(' L',' لتر'));
  text('finding',compare(a.missing,b.missing,L,t('Unmet demand','العجز'))+t('. ','، و')+compare(a.cost,b.cost,AED,t('Grid cost','المبلغ المدفوع للكهرباء'))+'.');
  const row=(id,x,y)=>{text(id,x);text(id+'-base',t('Comparison · ','المقارنة · ')+y);};
  row('short',L(a.missing),L(b.missing));row('cost',AED(a.cost),AED(b.cost));row('hits',a.hit+' / '+days.length,b.hit+' / '+days.length);
  text('old',label(k));options('date',Object.fromEntries(days.map(d=>[d.date,date(d.date)])));detail();
 }
 function detail(){
  const index=Math.max(0,$('date').selectedIndex),k=$('base').value,d=days[index];
  const w=Math.max(220,$('chart').clientWidth),x=i=>36+(w-52)*i/(days.length-1),y=l=>183-l*8.5;
  let svg='<svg role="img" aria-labelledby="chart-title" viewBox="0 0 '+w+' 214">';
  for(const v of [0,5,10,15,20])svg+='<path stroke="#dce3df" d="M36 '+y(v)+' H'+(w-16)+'"/><text x="3" y="'+(y(v)+4)+'" font-size="11" fill="#5b6b63">'+v+t(' L',' ل')+'</text>';
  svg+='<path stroke="#516b64" stroke-dasharray="2 3" d="M36 '+y(goal)+' H'+(w-16)+'"/><path stroke="#9ba79b" d="M'+x(index)+' 13 V183"/>';
  for(const j of [0,Math.floor((days.length-1)/2),days.length-1]){
   svg+='<text x="'+x(j)+'" y="205" text-anchor="'+(j===0?'start':j===days.length-1?'end':'middle')+'" font-size="11" fill="#5b6b63">'+days[j].date.slice(5).split('-').reverse().join('/')+'</text>';
  }
  let html='';
  for(const [key,stroke,cl] of [['target','#05664f','green'],[k,'#a76b16','gold']]){
   const pts=days.map((item,i)=>x(i)+','+y(item[key].litres)).join(' ');
   svg+='<polyline stroke="'+stroke+'" stroke-width="2.3" stroke-dasharray="'+(key===k?'6 3':'none')+'" fill="none" points="'+pts+'"/><circle fill="'+stroke+'" cx="'+x(index)+'" cy="'+y(d[key].litres)+'" r="4"/>';
   const bars=Array.from({length:24},(_,i)=>'<i class="'+(d[key].slots.includes(i)?'on':'')+'"></i>').join('');
   html+='<div class="track '+cl+'"><span>'+label(key)+'</span><div class="hours" role="img" aria-label="'+d[key].slots.join(', ')+'">'+bars+'</div><span>'+L(d[key].litres)+'</span></div>';
  }
  $('chart').innerHTML=svg+'</svg>';
  $('hours').innerHTML=html+'<div class="track"><span></span><div class="axis"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div></div>';
  text('hour-note',t('UAE time. The two forecasts predicted ','بتوقيت الإمارات. توقّع النموذجان ')+L(d.expected)+t(' for these hours. The historical simulation yields ',' لهذه الساعات. وتعطي المحاكاة بالبيانات التاريخية ')+L(d.target.litres)+'.');
 }
 $('base').onchange=$('period').onchange=redraw;
 $('date').onchange=detail;
 $('minus').onclick=()=>{goal=Math.max(5,goal-1);redraw();};$('plus').onclick=()=>{goal=Math.min(15,goal+1);redraw();};
 $('lang').onclick=()=>{ar=!ar;localize();};
 localize();window.addEventListener('resize',detail);
})();
