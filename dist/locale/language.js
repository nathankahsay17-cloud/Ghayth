(() => {
  'use strict';
  const root=document.documentElement;
  const key=root.dataset.site+'-language';
  const query=new URLSearchParams(location.search);
  let explicit=query.has('lang');
  const start=()=>{
    const code=query.get('lang');
    if(code==='ar'||code==='en')return code;
    try{const saved=localStorage.getItem(key);if(saved==='ar'||saved==='en'){explicit=true;return saved;}}catch{}
    return /^ar\b/i.test(navigator.language)?'ar':'en';
  };
  const rtl=()=>root.lang==='ar';
  function language(code){
    root.lang=code;
    root.dir=rtl()?'rtl':'ltr';
  }
  language(start());
  if(rtl())root.classList.add('language-pending');
  const strings=new Map(Object.entries(window.siteArabic));
  const isolate=value=>'\u2066'+value+'\u2069';
  const months='يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split(' ');
  const dates=new Map('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').map((m,i)=>[m,months[i]]));
  dates.set('Sept','سبتمبر');
  dates.set('AM','ص');dates.set('PM','م');dates.set('UAE','بتوقيت الإمارات');
  const date=s=>s.replace(/\b[A-Za-z]+\b/g,w=>dates.get(w)||w).replace(/, /g,'، ');
  const units={L:'لتر',kWh:'ك.و.س','kg CO₂':'كغ من ثاني أكسيد الكربون','°C':'°م'};
  const hours=n=>Number(n)===1?'ساعة واحدة':Number(n)===2?'ساعتان':Number(n)>=3&&Number(n)<=10?n+' ساعات':n+' ساعة';
  const patterns=[
   [/^(.+) · (.+) UAE\. Three illustrative pilot sites\.$/,(_,src,d)=>t(src)+' · '+date(d)+' بتوقيت الإمارات. ثلاثة مواقع تجريبية افتراضية.'],
   [/^(.+) · ([\d.]+)° N, ([\d.]+)° E$/,(_,place,lat,lon)=>t(place)+' · '+lat+'° شمالًا، '+lon+'° شرقًا'],
   [/^(\d+) h forecast$/,(_,n)=>'توقعات لمدة '+hours(n)],
   [/^(.+) to (.+) UAE · Generic unit, (.+) m³\/h airflow and (.+) °C coil\. Output is a model estimate\.$/,(_,a,b,v,c)=>date(a)+' إلى '+date(b)+' بتوقيت الإمارات · مولّد بمواصفات عامة، بتدفّق هواء '+v+' م³/ساعة ودرجة حرارة ملفّ تبريد '+c+'°م. الإنتاج تقديري.'],
   [/^Planned dispatch (.+?) · (.+) L demand unfilled · (.+) L tank reserve\.$/,(_,d,u,r)=>'موعد الري المخطّط '+(d==='pending'?'لم يُحدَّد بعد':date(d))+' · العجز '+u+' لتر · احتياطي الخزان '+r+' لتر.'],
   [/^(.+) · (.+) L\/h · (.+)% RH$/,(_,d,v,r)=>d.replace('T',' ')+' · '+v+' لتر/ساعة · الرطوبة النسبية '+r+'٪'],
   [/^(.+) operating hours from (.+) UAE\. Slots are ranked by modeled grid cost per liter\.$/,(_,n,d)=>'مدة التشغيل '+hours(n)+' بدءًا من '+date(d)+' بتوقيت الإمارات. رُتّبت الفترات حسب تكلفة كهرباء الشبكة المقدّرة لكل لتر.'],
   [/^(\d+ [a-zA-Z]+) · ([\d.,]+) L$/,(_,d,v)=>date(d)+' · '+v+' لتر'],
   [/^([+−\-\d., /]+)\s+(L|kWh|kg CO₂|°C)$/,(_,v,u)=>isolate(v)+' '+units[u]],
   [/^Harvest plan updated for (.+)\.$/,(_,s)=>'حُدّثت خطة جمع المياه في '+t(s)+'.'],
   [/^Weather service unavailable\. Showing the dated (.+)\.$/,(_,s)=>'خدمة الطقس غير متاحة. تُعرض الآن '+t(s[0].toUpperCase()+s.slice(1))+' مع تاريخها.'],
   [/^(\d+) hours$/,(_,n)=>hours(n)],
   [/^Protected reserve (.+) L · (.+) · projected decision, UAE time\.$/,(_,r,s)=>'الاحتياطي المحمي '+r+' لتر · '+t(s)+' · تقدير بتوقيت الإمارات.'],
   [/^(.+) · (.+) from (.+) UAE · (\w+) forecast$/,(_,s,d,h,src)=>t(s)+' · '+date(d)+' ابتداءً من '+date(h)+' بتوقيت الإمارات · توقعات '+t(src)],
   [/^Request backup water by (.+)$/,(_,time)=>'اطلب مياهًا احتياطية في موعد أقصاه '+date(time)],
   [/^Projected reserve at (.+?) on (.+?)\. (.+)$/,(_,clock,d,end)=>'يُتوقّع أن يصل الخزان إلى مستوى الاحتياطي عند '+date(clock)+' يوم '+date(d)+'. '+t(end)],
   [/^The projected tank stays above the protected reserve for (.+) hours\.$/,(_,n)=>'يُتوقّع بقاء مستوى المياه فوق الاحتياطي المحمي لمدة '+hours(n)+'.'],
   [/^Delivery lead time is (.+) hours\. Deadline (.+) UAE\.$/,(_,h,d)=>'مدة التوصيل '+hours(h)+'. آخر موعد للطلب يوم '+date(d)+' بتوقيت الإمارات.'],
   [/^Green line: projected tank\. Dashed line: (.+) L protected reserve\. Opening tank (.+) L; water use (.+) L\/h\.$/,(_,r,v,u)=>'الخط الأخضر يبيّن مستوى المياه المتوقّع، والمتقطّع يبيّن الاحتياطي المحمي البالغ '+r+' لتر. الكمية الابتدائية '+v+' لتر، والاستهلاك '+u+' لتر/ساعة.'],
   [/^Placed at (.+)$/,(_,site)=>'وُضع المولّد في '+t(site)],
   [/^\+(.+) L usable$/,(_,v)=>isolate('+'+v)+' لتر قابل للاستخدام'],
   [/^(.+) L of tank space after the first unit’s schedule\.$/,(_,v)=>'يتّسع الخزان لـ '+v+' لتر بعد تشغيل الوحدة الأولى وفق جدولها.'],
   [/^Recommended site: (.+)\.$/,(_,site)=>'الموقع المقترح هو '+t(site)+'.'],
   [/^Highest overnight humidity: (.+) \((.+)\)\. (.+)$/,(_,s,r,end)=>'أعلى رطوبة ليلية في '+t(s)+' ('+(r==='unavailable'?'غير متاحة':r)+'). '+t(end)],
   [/^AED (.+) estimated savings for the same (.+) L harvest\.$/,(_,a,l)=>'توفير متوقّع قدره '+a+' درهم عند جمع الكمية نفسها، وهي '+l+' لتر.'],
   [/^(.+) kWh surplus solar electricity used for charging · (.+) kWh of cooling lost before night\.$/,(_,s,c)=>'فائض الكهرباء الشمسية المستخدم للشحن '+s+' ك.و.س · فاقد التبريد قبل حلول الليل '+c+' ك.و.س.']
  ];
  function t(value){
    const s=String(value??'');
    if(strings.has(s))return strings.get(s);
    if(/^AED [\d.,]+$/.test(s))return s.slice(4)+' درهم';
    if(/^\d{1,2}:\d\d\s*(AM|PM)$/.test(s))return date(s);
    if(!/[a-z]/i.test(s))return s;
    for(const [pattern,render] of patterns){
      const match=s.match(pattern);
      if(match)return render(...match);
    }
    return s;
  }
  const originals=new WeakMap();
  function render(node,field,raw,write,custom){
    if(raw==null||!raw.trim())return;
    let state=originals.get(node);
    const old=state?.get(field);
    const en=old&&raw===old.view?old.source:raw;
    const view=rtl()?(custom??en.replace(/^(\s*)([\s\S]*?)(\s*)$/,(_,a,text,b)=>a+t(text)+b)):en;
    if(!state){state=new Map();originals.set(node,state);}
    state.set(field,{source:en,view});
    if(view!==raw)write(view);
  }
  function text(node){
    const parent=node.parentElement;
    if(!parent||!node.data.trim()||parent.closest('style,script,textarea,noscript,[data-original],#voice-en:not([data-start]),#voice-ar,#language-switch,#meter-rows small,.filename'))return;
    render(node,'text',node.data,value=>node.data=value,parent.dataset.arText);
  }
  const attributes=['placeholder','aria-label','aria-description','aria-valuetext','title','alt','content'];
  function translateLink(a){
    const href=a.getAttribute('href');
    if(!href||!/^\.?\/?(story|guide|index)\.html(?:[?#]|$)/.test(href))return;
    const url=new URL(href,location.href);
    if(explicit||rtl())url.searchParams.set('lang',root.lang);
    else url.searchParams.delete('lang');
    const next=href.split(/[?#]/)[0]+url.search+url.hash;
    if(next!==href)a.setAttribute('href',next);
  }
  const presets=new WeakMap();
  function preset(input,value,arabic=t(value)){
    if(!input)return;
    presets.delete(input);
    if(!value||!arabic||value===arabic)return;
    const p={en:value,ar:arabic};
    presets.set(input,p);
    input.value=p[root.lang];
  }
  function canonical(input){
    const p=presets.get(input);
    return p&&input.value===p.ar?p.en:input.value;
  }
  function filePicker(input){
    if(input.closest("[data-original]"))return;
    if(input.id==='ai-audio'||input.parentElement.classList.contains('attachment'))return;
    const wrap=document.createElement('span');
    wrap.className='attachment';
    const btn=document.createElement('span'),file=document.createElement('span');
    btn.className='button small';btn.textContent='Choose file';
    input.before(wrap);wrap.append(btn,file,input);
    const display=()=>{
      const name=input.files?.[0]?.name;
      file.className=name?'filename':'';
      file.textContent=name||'No file selected';
    };
    input.addEventListener('change',display);display();
  }
  function element(e){
    if(e.closest("[data-original]"))return;
    if(e.matches('script,style,link,[data-original],#language-switch'))return;
    for(const a of attributes){
      if(!e.hasAttribute(a)||(a==='content'&&e.name!=='description'))continue;
      render(e,a,e.getAttribute(a),value=>e.setAttribute(a,value));
    }
    if(e.tagName==='A')translateLink(e);
    if(e.tagName==='INPUT'){
      if(e.type==='file')filePicker(e);
      if(e.id.startsWith('en-')){e.dir='ltr';e.lang='en';}
      if(e.id.startsWith('ar-'))e.dir='rtl';
      const p=presets.get(e);
      if(p&&(p.ar===e.value||p.en===e.value))e.value=p[root.lang];
    }
  }
  function apply(node){
    if(node.nodeType===3)return text(node);
    if(node.nodeType!==1)return;
    element(node);
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
    let next;
    while((next=walker.nextNode()))next.nodeType===3?text(next):element(next);
  }
  const updates=new MutationObserver(batch=>{
    for(const m of batch){
      if(!m.target.isConnected)continue;
      if(m.type==='childList'){for(const n of m.addedNodes)if(n.isConnected)apply(n);}
      else if(m.type==='characterData')text(m.target);
      else element(m.target);
    }
  });
  function observe(){
    updates.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:[...attributes,'href']});
  }
  function updateButton(){
    const button=document.getElementById('language-switch');
    button.lang=rtl()?'en':'ar';
    button.dir=rtl()?'ltr':'rtl';
    button.querySelector('span').textContent=rtl()?'English':'العربية';
    button.setAttribute('aria-label',rtl()?'Switch to English':'التبديل إلى العربية');
    button.title=rtl()?'التبديل إلى الإنجليزية':'Switch to Arabic';
  }
  function prepare(){
    if(!root.classList.contains('language-pending'))return;
    try{updateButton();apply(root);observe();}
    finally{root.classList.remove('language-pending');}
  }
  function paint(){
    updates.disconnect();
    updateButton();
    for(const input of document.querySelectorAll('input[data-lang-error],textarea[data-lang-error]'))clearError(input);
    apply(root);
    observe();
    document.dispatchEvent(new CustomEvent('site:language',{detail:root.lang}));
    window.dispatchEvent(new Event('resize'));
  }
  function clearError(input){
    if(input.hasAttribute('data-lang-error')){input.setCustomValidity('');input.removeAttribute('data-lang-error');}
  }
  function init(){
    if(window.QafilahCatalog){
      for(const row of [...QafilahCatalog.catalog,...QafilahCatalog.places])strings.set(row.en,row.ar);
    }
    for(const input of document.querySelectorAll('input[type=file]'))filePicker(input);
    for(const id of ['batch-note','batch-title','batch-shop','batch-place']){
      const input=document.getElementById(id);if(input)preset(input,input.value);
    }
    document.addEventListener('input',e=>{
      if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement){
        presets.delete(e.target);clearError(e.target);
      }
    },true);
    document.addEventListener('change',e=>{if(e.target instanceof HTMLInputElement)clearError(e.target);},true);
    document.addEventListener('invalid',e=>{
      const f=e.target,v=f.validity;
      if(!rtl()||!v||v.customError)return;
      const msg=v.valueMissing?(f.type==='checkbox'?'يرجى تأكيد هذا الخيار.':f.type==='file'?'اختر ملفًا أولًا.':'يرجى تعبئة هذا الحقل.'):
        v.rangeUnderflow?'أدخِل قيمة لا تقلّ عن '+f.min+'.':v.rangeOverflow?'أدخِل قيمة لا تزيد على '+f.max+'.':
        v.badInput||v.stepMismatch?'أدخِل رقمًا صالحًا ضمن النطاق المحدّد.':'تحقّق من صيغة هذا الحقل.';
      f.dataset.langError='';f.setCustomValidity(msg);
      setTimeout(()=>clearError(f),0);
    },true);
    document.getElementById('language-switch').addEventListener('click',()=>{
      explicit=true;
      language(rtl()?'en':'ar');
      try{localStorage.setItem(key,root.lang);}catch{}
      if(location.protocol==='https:'||location.protocol==='http:'||query.has('lang')){
        const url=new URL(location.href);url.searchParams.set('lang',root.lang);
        try{history.replaceState(history.state,'',url);}catch{}
      }
      paint();
    });
    paint();
    root.classList.remove('language-pending');
  }
  window.SiteLanguage={prepare,rtl,t,preset,canonical,local:s=>rtl()?t(s):s};
  document.addEventListener('DOMContentLoaded',init,{once:true});
})();
