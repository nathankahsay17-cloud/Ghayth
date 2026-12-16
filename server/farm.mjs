import {createRequire} from 'node:module';
import {need,json,hash,rand,string,day} from './access.mjs';
import {attachment,extract,speech} from './ai.mjs';
import {transcribeAudio,replyAudio} from './provider.mjs';
const require=createRequire(import.meta.url);
const M=require('../dist/model.js'),D=require('../dist/decisions.js');
const sites=M.sites;
const allowed=s=>sites.some(x=>s===x.id);
const valid=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const stamp=time=>new Date(time+14400000).toISOString().slice(0,16).replace('T',' ');
const intents=['harvest','tanker','irrigation','weather','placement'];
export async function interpret(c,text,send){
 const fields={site:'string',intent:'string',goal:'number',budget:'number',deadline:'number',lead:'number',draw:'number'};
 const d=await extract(c,'Understand a UAE farm request in Arabic or English. Extract only what the farmer states. Pick intent harvest (yield, plan, cost or energy), irrigation, weather, placement (extra machine) or tanker. Site is liwa, zayed or reserve, or null. goal is newly collected litres, budget is AED for grid electricity, deadline is the UAE 24-hour clock hour 0 to 23 (round a non-whole deadline down). lead is tanker delivery hours. draw is withdrawal in L/h. Never compute or supply an answer.',text,fields,null,send);
 return {intent:intents.includes(d.intent)?d.intent:'harvest',site:allowed(d.site)?d.site:null,goal:valid(d.goal,.01,1e6)?d.goal:null,budget:valid(d.budget,0,1e6)?d.budget:null,deadline:Number.isInteger(d.deadline)&&valid(d.deadline,0,23)?d.deadline:null,lead:valid(d.lead,0,48)?d.lead:null,draw:valid(d.draw,0,10000)?d.draw:null};
}
export function install(ctx){
 const {access:a,db,send,wa}=ctx;
 db.exec("CREATE TABLE IF NOT EXISTS devices(id TEXT PRIMARY KEY,account TEXT,site TEXT,name TEXT,token TEXT UNIQUE,created INTEGER);CREATE TABLE IF NOT EXISTS samples(device TEXT REFERENCES devices(id) ON DELETE CASCADE,at INTEGER,body TEXT,PRIMARY KEY(device,at)); CREATE INDEX IF NOT EXISTS byAccount ON devices(account);");
 const devices=u=>db.prepare('SELECT id,site,name,created FROM devices WHERE account=? ORDER BY created DESC').all(u.id).map(d=>{
  const values=db.prepare('SELECT at,body FROM samples WHERE device=? ORDER BY at DESC LIMIT 24').all(d.id).map(x=>({at:x.at,...JSON.parse(x.body)}));
  return {...d,readings:values};
 });
 let cached=null,loading=null;
 async function conditions(){
  if(cached&&Date.now()-cached.at<1200000)return cached.data;
  if(loading)return loading;
  loading=(async()=>{
   const param=new URLSearchParams({latitude:sites.map(s=>s.lat).join(','),longitude:sites.map(s=>s.lon).join(','),timezone:'Asia/Dubai',forecast_days:'3',current:'temperature_2m,relative_humidity_2m',hourly:'temperature_2m,relative_humidity_2m,dew_point_2m,surface_pressure,shortwave_radiation,et0_fao_evapotranspiration,precipitation'});
   const response=await send('https://api.open-meteo.com/v1/forecast?'+param,{signal:AbortSignal.timeout(12000)});
   need(response.ok,'weather',503);const data=await response.json();
   need(M.validateWeather(data)&&data.every(d=>Math.abs(Date.now()-Date.parse(d.current?.time+':00+04:00'))<5400000),'weather',503);
   cached={at:Date.now(),data};return data;
  })();
  try{return await loading;}finally{loading=null;}
 }
 function context(u,site){
  const state=JSON.parse(u.state),prefs=state.prefs?.[site]||{},cfg=D.config(state.profiles?.[site],prefs);
  const fresh=devices(u).filter(d=>d.site===site).flatMap(d=>d.readings).filter(d=>Date.now()-d.at<900000&&d.tank!=null).sort((a,b)=>b.at-a.at)[0];
  if(fresh&&prefs.sensor===true)cfg.stock=Math.min(fresh.tank,cfg.capacity);
  return {cfg,prefs,fresh,site};
 }
 async function ingest(req){
  const token=/^Bearer ([a-f0-9]{64})$/i.exec(req.headers.get('authorization')||'')?.[1];
  const device=token&&a.one('SELECT * FROM devices WHERE token=?',hash(token));
  need(device,'deviceToken',401);a.allow('sensor'+device.id,120,60000);
  const r=await req.json();const at=r.at==null?Date.now():Date.parse(r.at);
  need(Number.isFinite(at)&&at<=Date.now()+30000&&at>Date.now()-day,'sampleTime');
  const data={};
  for(const [k,lo,hi] of [['tank',0,1e6],['watts',0,1e8],['kwh',0,1e10],['litres',0,1e10],['temperature',-50,80],['humidity',0,100],['soil',0,100]]){
   if(r[k]!==undefined){need(valid(r[k],lo,hi),'sample');data[k]=r[k];}
  }
  if(r.running!==undefined){need(typeof r.running==='boolean','sample');data.running=r.running;}
  need(Object.keys(data).length,'sample');
  const u=a.one('SELECT * FROM members WHERE id=?',device.account);
  const {cfg,prefs}=context(u,device.site);
  const previous=a.one('SELECT at FROM samples WHERE device=? ORDER BY at DESC LIMIT 1',device.id);
  const row=a.exec('INSERT OR IGNORE INTO samples VALUES(?,?,?)',device.id,at,JSON.stringify(data));
  if(row.changes){
   a.exec('DELETE FROM samples WHERE device=? AND at NOT IN (SELECT at FROM samples WHERE device=? ORDER BY at DESC LIMIT 720)',device.id,device.id);
   if(prefs.monitor&&data.tank!==undefined&&data.tank<=cfg.reserve&&at>Date.now()-900000&&at>(previous?.at||0)){
    const msg=u.lang==='ar'?'غيث · وصل الخزان في '+device.name+' إلى '+data.tank+' لتر. راجع احتياطي المياه.':'Ghayth · '+device.name+' tank at '+data.tank+' L. Check your protected reserve.';
    wa.notify('low'+device.id+Math.floor(at/3600000),u,msg);
   }
  }
  return json({stored:!!row.changes,at});
 }
 async function route({path,req,u,post}){
  if(path==='/api/telemetry'&&post)return ingest(req);
  if(path==='/api/forecast'&&!post)return json(await conditions());
  need(u,'login',401);
  if(path==='/api/devices'){
   if(!post)return json({devices:devices(u)});
   const d=await req.json();
   if(d.action==='remove'){need(a.exec('DELETE FROM devices WHERE account=? AND id=?',u.id,d.id).changes,'invalid');return json({ok:true});}
   const name=string(d.name,60);need(name&&allowed(d.site)&&devices(u).length<20,'device');
   const token=rand(),id=rand(12);
   a.exec('INSERT INTO devices VALUES(?,?,?,?,?,?)',id,u.id,d.site,name,hash(token),Date.now());
   return json({id,token});
  }
  if(path==='/api/bill'&&post){
   a.quota(u);const form=await req.formData();const media=await attachment(form.get('file'),true);
   const bill=await extract(a.config(),'Read a UAE electricity bill. Never return personal details, addresses or identifiers. Extract total electricity consumption in kWh, duration in days, energy charges in AED excluding tax and water, previous period kWh if explicitly comparable, one explicitly printed electricity tariff in AED per kWh (convert fils to dirhams). If more than one tier do not select a tariff, set tiered true and tariff null. Do not estimate or infer values.', 'Extract electricity data.',{kwh:'number',days:'number',charge:'number',previous:'number',tariff:'number',tiered:'boolean'},media,send);
   for(const key of ['kwh','previous','days','charge','tariff'])if(!valid(bill[key],0,key==='tariff'?100:1e9))bill[key]=null;
   if(bill.tiered)bill.tariff=null;
   need(bill.kwh||bill.tariff,'billEmpty',422);return json(bill);
  }
  if(path==='/api/advisor'&&post){
   a.quota(u);const form=await req.formData(),file=form.get('audio'),c=a.config();
   const text=file?await speech(c,file,send):string(form.get('text'),1300);
   need(text,'question');return json({text,query:await interpret(c,text,send)});
  }
  if(path==='/api/brief'&&post){
   need(u.phone&&u.alerts,'noLink');a.allow('brief'+u.id,8,3600000);
   const d=await req.json();need(allowed(d.site),'invalid');
   const summary=await answer(u,{...d,intent:'harvest'},await conditions());
   need(wa.notify('brief'+rand(8),u,summary),'noWa',503);return json({queued:true});
  }
  need(false,'missing',404);
 }
 async function answer(u,d,data){
  const state=JSON.parse(u.state),index=Math.max(0,sites.findIndex(s=>s.id===(d.site||state.active)));
  const {cfg,prefs}=context(u,sites[index].id);
  const ar=u.lang==='ar',anchor=new Date(),model=D.make(data[index],cfg,anchor);
  const dec=D.choose(model,D.clamp(d.goal,.01,1e6,10),D.clamp(d.budget,0,1e6,2),Number.isInteger(d.deadline)?d.deadline:8);
  need(dec,'weather');
  const label=(ar?['ليوا','مدينة زايد','الغاف'][index]:sites[index].name);
  let body=D.brief(model,dec,d.intent,ar,{lead:d.lead??prefs.lead,draw:d.draw??prefs.draw});
  if(d.intent==='placement'){
   const rank=sites.map((s,i)=>({i,v:M.spareAt(data[i],context(u,s.id).cfg,anchor).useful})).sort((x,y)=>y.v-x.v);
   body=rank.map(x=>(ar?['ليوا','مدينة زايد','الغاف'][x.i]:sites[x.i].name)+' +'+x.v.toFixed(2)+(ar?' لتر':' L')).join(' · ');
  }
  return label+' · '+(ar?'تقديرات غيث من أوبن ميتيو بتوقيت الإمارات. ':'Ghayth estimates from Open-Meteo, UAE time. ')+body;
 }
 async function message({m,u,c,reply}){
  if(!u){await reply('Link this phone from your Ghayth account first. · اربط رقمك من حساب غيث أولًا.');return;}
  if(!['audio','text'].includes(m.type)){await reply('Send text or a voice note. · أرسل نصًا أو تسجيلًا صوتيًا.');return;}
  if(m.type==='audio'&&!c.OPENAI_API_KEY){await reply('Please send a text question. · أرسل سؤالك كتابةً.');return;}
  const text=m.type==='audio'?await transcribeAudio({mediaId:m.mediaId,config:c,fetcher:send}):m.text;
  let query=D.local(text);
  if(c.OPENAI_API_KEY)try{query=await interpret(c,text,send);}catch{}
  const user={...u,lang:/[\u0600-\u06ff]/.test(text)?'ar':'en'};
  let body;try{body=await answer(user,query,await conditions());}catch{body='No fresh forecast. Check the dashboard before acting. · التوقعات الحديثة غير متاحة. راجع لوحة غيث.';}
  await reply(body+(m.type==='audio'&&user.lang==='ar'?' · صوت مولّد آليًا':''));
  if(m.type==='audio'&&user.lang==='ar')try{await replyAudio({to:u.phone,script:body,config:c,fetcher:send});}catch{}
 }
 let busy=false;
 async function tick(){
  if(busy)return;busy=true;
  try{
   const users=db.prepare('SELECT * FROM members WHERE alerts=1 AND phone IS NOT NULL').all();
   if(!users.length)return;
   if(!users.some(u=>sites.some(s=>{const p=JSON.parse(u.state).prefs?.[s.id];return p?.monitor&&p?.sensor;})))return;
   const forecast=await conditions();
   for(const u of users)for(const [i,s] of sites.entries()){
    const {prefs,cfg,fresh}=context(u,s.id);
    if(!prefs.monitor||!prefs.sensor||!fresh)continue;
    const p=M.planSite(forecast[i],cfg,new Date());
    const lead=D.clamp(prefs.lead,0,48,6),draw=D.clamp(prefs.draw,0,10000,1);
    const risk=M.backupWater(p.hours,{opening:cfg.stock,reserve:cfg.reserve,capacity:cfg.capacity,draw,lead,dry:false});
    if(risk.deadline==null||risk.deadline>Date.now()+3600000||cfg.stock<=cfg.reserve)continue;
    const due=stamp(Math.max(Date.now(),risk.deadline));
    const msg=u.lang==='ar'?'غيث · '+['ليوا','مدينة زايد','الغاف'][i]+' · راجع طلب صهريج قبل '+due+' بتوقيت الإمارات. الموعد تقديري.':'Ghayth · '+s.name+' · Review backup water by '+due+' UAE. Estimated from tank reading and forecast.';
    wa.notify('reserve'+u.id+s.id+stamp(Date.now()).slice(0,10),u,msg);
   }
  }finally{busy=false;}
 }
 return {route,message,tick};
}
