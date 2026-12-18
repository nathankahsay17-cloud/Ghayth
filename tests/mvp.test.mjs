import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createHmac,randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {start} from '../server/runtime.mjs';
import {install} from '../server/farm.mjs';

const app='ghayth';
const wa={WA_PHONE_NUMBER_ID:'12345000',WA_ACCESS_TOKEN:'mock-access',WA_APP_SECRET:'test-only',WA_VERIFY_TOKEN:'mock-verify',META_GRAPH_VERSION:'v99.0',WA_BUSINESS_NUMBER:'97100000000'};
const envCode='test-setup-code';
const identity={action:'register',name:'Test seller',handle:'seller1',password:'test password 8471'};
const userPhone='971500000002';
const draft={shop:'Palm Farm',place:'Liwa',items:[{en:'Dates',ar:'تمر',unit:'box',qty:15,price:25}]};
const text='Palm Farm in Liwa has 15 boxes of dates at AED 25';
async function instance(t,env={}){
 const base=mkdtempSync(join(tmpdir(),app+'-'));
 const sent=[];
 const send=async(url,o={})=>{
  const x=new URL(url);
  if(x.hostname==='api.open-meteo.com')return Response.json(forecast());
  if(x.pathname==='/v1/responses'){
   const v=JSON.parse(o.body),fields=v.text.format.schema.properties;
   const data='boxes'in fields?{boxes:3}:'charge'in fields?{charge:250,kwh:1000,days:30,previous:null,tiered:false,tariff:.25}:'intent'in fields?{intent:'harvest',goal:10,budget:2,deadline:8,site:'liwa',lead:null,draw:null}:'mismatch'in fields?{en:'Dates',ar:'تمر',group:'Fruit',groupAr:'فاكهة',mismatch:false,aboutEn:'A box of dates.',aboutAr:'علبة تمر.'}:draft;
   return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(data)}]}]});
  }
  if(x.pathname==='/v1/audio/transcriptions')return Response.json({text});
  if(x.pathname==='/v1/audio/speech')return new Response('mock speech');
  if(x.pathname.endsWith('/messages')){
   sent.push(JSON.parse(o.body));return Response.json({messages:[{id:randomUUID()}]});
  }
  if(x.pathname.endsWith('/8273'))return Response.json({url:'https://lookaside.fbsbx.com/file',mime_type:'image/jpeg'});
  if(x.pathname.endsWith('/9112'))return Response.json({url:'https://lookaside.fbsbx.com/voice',mime_type:'audio/ogg'});
  if(x.pathname==='/file')return new Response(readFileSync(new URL('../readme-video.jpg',import.meta.url)));
  if(x.pathname==='/voice')return new Response('voice note');
  if(x.pathname.endsWith('/media'))return Response.json({id:'123456'});
  if(x.pathname.endsWith('/'+wa.WA_PHONE_NUMBER_ID))return Response.json({id:wa.WA_PHONE_NUMBER_ID});
  throw Error('Unexpected API '+x.hostname);
 };
 const {server,ctx}=start({app,env:{PORT:'0',WASL_DATA:base,WASL_ADMIN_CODE:envCode,PUBLIC_ORIGIN:'https://example.test',...env},install,send});
 await once(server,'listening');
 t.after(async()=>{await new Promise(r=>server.close(r));rmSync(base,{recursive:true,force:true});});
 const baseURL='http://127.0.0.1:'+server.address().port;
 function client(){
  let cookie='';
  return async(path,data,status=200,headers={})=>{
   const form=data instanceof FormData;
   const body=form?data:typeof data==='string'?data:JSON.stringify(data);
   const res=await fetch(baseURL+'/api/'+path,{method:body?'POST':'GET',body,headers:{cookie,...(form?{}:{'Content-Type':'application/json'}),...headers}});
   if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
   const s=await res.text();
   assert.equal(res.status,status,path+' '+s.slice(0,110));
   return res.headers.get('content-type')?.includes('application/json')?JSON.parse(s):s;
  };
 }
 const request=client();let sequence=0;
 async function receive(data,id=randomUUID()){
  const m={from:userPhone,id,timestamp:String(Math.floor(Date.now()/1000)-40+sequence++),...(typeof data==='string'?{type:'text',text:{body:data}}:data)};
  const body=JSON.stringify({object:'whatsapp_business_account',entry:[{changes:[{field:'messages',value:{metadata:{phone_number_id:wa.WA_PHONE_NUMBER_ID},messages:[m]}}]}]});
  await request('whatsapp',body,200,{'x-hub-signature-256':'sha256='+createHmac('sha256',wa.WA_APP_SECRET).update(body).digest('hex')});
  await flush();
 }
 async function flush(){
  for(let i=0;i<30;i++){
   await ctx.wa.flush();await new Promise(r=>setTimeout(r,5));
   if(!ctx.access.one("SELECT 1 FROM events WHERE status='waiting'"))return;
  }
  assert.fail('Message delivery pending');
 }
 async function link(){
  const {code}=await request('account',{action:'link'});
  await receive('LINK '+code);
  const pin=sent.at(-1).text.body.match(/\d{6}/)[0];
  await request('link',{pin:'wrong'},400);
  assert.equal((await request('link',{pin})).user.linked,true);
  await request('account',{action:'alerts',enabled:true});
 }
 return {request,client,receive,flush,link,ctx,sent,base,baseURL};
}
test('Registration, exclusive admin unlock, encrypted settings, recovery and revocation',async t=>{
 const {request:r,client,ctx,baseURL}=await instance(t);
 const other=client();
 await r('settings',null,403);
 const account=await r('account',identity);
 assert.ok(account.recovery);assert.equal(account.user.admin,false);
 await other('account',identity,409);
 await other('account',{...identity,action:'login'});
 await r('account',{action:'claim',code:envCode});
 await other('settings',undefined,403);
 const key=randomUUID(),saved=await r('settings',{action:'save',values:{OPENAI_API_KEY:key,...wa}});
 assert.ok(!JSON.stringify(saved).includes(key));assert.ok(!ctx.access.one("SELECT v FROM settings WHERE k='OPENAI_API_KEY'").v.includes(key));
 for(const kind of ['ai','meta',...(app==='qafilah'?['voice']:[])])assert.equal((await r('settings',{action:'test',kind})).ok,true);
 assert.equal((await r('account')).ai,true);
 await r('settings',{action:'save',remove:['OPENAI_API_KEY']});
 assert.equal((await r('account')).ai,false);
 await r('settings',{action:'save'},403,{origin:'https://other.test'});
 const recovery={...identity,action:'recover',password:'brand new password',code:account.recovery};
 await other('account',recovery);await r('account',recovery,401);
 assert.equal((await r('account')).user,null);
 await other('account',{action:'logout'});assert.equal((await other('account')).user,null);
 const bad=await fetch(baseURL+'/data/integration.key');assert.ok(!bad.ok);
});
test('Signed WhatsApp pairing, replay protection, consent and STOP',async t=>{
 const {request:r,receive,link,sent}=await instance(t,wa);await r('account',identity);
 assert.equal(await r('whatsapp?hub.mode=subscribe&hub.verify_token=mock-verify&hub.challenge=hi'),'hi');
 await r('whatsapp','{}',403);
 await link();await receive('STOP','one-stop');const n=sent.length;await receive('STOP','one-stop');assert.equal(sent.length,n);
 assert.equal((await r('account')).user.alerts,false);
 await r('account',{action:'unlink'});assert.equal((await r('account')).user.linked,false);
});
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),M=require('../dist/model.js'),D=require('../dist/decisions.js');
global.window={};require('../dist/snapshot.js');const snapshot=window.GhaythSnapshot;
function forecast(){
 const rows=structuredClone(snapshot),now=Date.now()+14400000;
 for(const r of rows){
  r.current.time=new Date(now).toISOString().slice(0,16);
  r.hourly.time=r.hourly.time.map((d,i)=>new Date(now+(i-12)*3600000).toISOString().slice(0,13)+':00');
 }
 return rows;
}
test('Liwa comparison, empty tank space and Arabic requests',()=>{
 const m=D.make(snapshot[0],M.defaults,snapshot[0].current.time);
 const d=D.choose(m,10,2,8);assert.equal(d.best.water.toFixed(2),'8.72');assert.equal(d.best.cost.toFixed(2),'1.99');
 assert.equal(Math.ceil(d.min.cost*100),237);assert.ok(d.first.endsWith('10:00'));assert.equal(d.later.water.toFixed(2),'10.12');
 assert.equal(D.choose(m,10,2.37,8).best.water.toFixed(2),'10.05');
 const full=D.make(snapshot[0],{...M.defaults,stock:120},snapshot[0].current.time);
 assert.equal(D.choose(full).best.water,0);
 const q=D.local('١٥ لتر في ليوا قبل ٩ مساءً بميزانية ٤ دراهم');
 assert.deepEqual([q.goal,q.budget,q.deadline,q.site],[15,4,21,'liwa']);
 for(const k of ['weather','irrigation','tanker','harvest'])assert.doesNotMatch(D.brief(m,d,k,false),/NaN|undefined/);
});
test('Calibration ignores insufficient history and bounds the factor',()=>{
 const cycles=Array.from({length:3},()=>({actual:5,predicted:10}));
 assert.equal(D.config({}, {useFit:true,cycles:cycles.slice(1)}).efficiency,.8);
 assert.equal(D.config({}, {useFit:true,cycles}).efficiency,.4);
 assert.equal(D.calibration(cycles).error,5);
});
test('Account state, optimistic updates, bill extraction and advisor fields',async t=>{
 const {request:r,client}=await instance(t,{OPENAI_API_KEY:'mock'});
 await r('state',undefined,401);await r('account',identity);
 const state={active:'liwa',profiles:{liwa:{stock:11}}};
 await r('state',{state,revision:0});await r('state',{state:{},revision:0},409);
 const other=client();await other('account',{...identity,handle:'student2'});assert.deepEqual((await other('state')).state,{});
 const form=new FormData();form.set('text','10 litres by 8');
 assert.equal((await r('advisor',form)).query.goal,10);
 form.set('file',new Blob(['%PDF-1.7 example'],{type:'application/pdf'}),'example.pdf');
 assert.equal((await r('bill',form)).tariff,.25);assert.deepEqual((await r('state')).state,state);
});
test('Telemetry token lifecycle, data quality, warning about a low reserve and live forecast briefing with test services',async t=>{
 const {request:r,client,sent,link,flush,receive}=await instance(t,{...wa,OPENAI_API_KEY:'mock'});
 const gateway=client();await r('account',identity);await link();
 await r('state',{revision:0,state:{prefs:{liwa:{sensor:true,monitor:true}}}});
 const {token,id}=await r('devices',{site:'liwa',name:'Pump A'});
 const h={Authorization:'Bearer '+token};
 await gateway('telemetry',{humidity:101},400,h);
 const event={tank:7,temperature:34,at:new Date().toISOString()};
 assert.equal((await gateway('telemetry',event,200,h)).stored,true);
 assert.equal((await gateway('telemetry',event,200,h)).stored,false);
 const d=(await r('devices')).devices[0];assert.equal(d.readings[0].tank,7);assert.ok(!d.token);
 await flush();assert.match(sent.at(-1).text.body,/Pump A/);
 await r('brief',{site:'liwa',goal:10,deadline:8,budget:2});await flush();assert.match(sent.at(-1).text.body,/Open-Meteo/);
 await receive({type:'audio',audio:{id:'9112'}});assert.match(sent.at(-1).text.body,/Liwa/);
 await r('devices',{action:'remove',id});await gateway('telemetry',event,401,h);
});
