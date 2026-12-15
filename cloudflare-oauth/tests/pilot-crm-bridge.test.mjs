import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const bridge=readFileSync(new URL('../extension-bridge/pilot-crm-bridge.js',import.meta.url),'utf8');
const panel=readFileSync(new URL('../crm-api-panel.js',import.meta.url),'utf8');
const origin='https://sieuads-oauth-pilot.leducttho.workers.dev';
function mock(change){
 let api;const calls=[],store={mappings:[{crmName:'Tester',sheetTab:'Test'}]};
 const rows=Array.from({length:135},(_,i)=>({marketer_id:1,marketer_name:'Tester',fanpage_name:'Page',master_id:i%2?'ABC-L12':'ABC8B-PXN',content_id:String(120000000000000000n+BigInt(i)),conversation_count:1,phone_conversion_count:1,init_order_count:0,success_order_count:0,init_revenue:0,success_revenue:0}));
 const total={conversation_count:135,phone_conversion_count:135,init_order_count:0,success_order_count:0,init_revenue:0,success_revenue:0};
 const ctx=vm.createContext({URL,URLSearchParams,Date,TextDecoder,AbortSignal,Map,Set,Number,JSON,
  chrome:{runtime:{onMessageExternal:{addListener(){}}},storage:{local:{get:async k=>({[k]:store[k]}),set:async x=>Object.assign(store,x)}}},
  getVnYmdOffset:()=> '2026-11-22',normalizeKey:x=>String(x).trim().toLowerCase(),contentScaleReadSession:async()=>({token:'never-expose-this',sessionKey:'test-session'}),resolveUserIdsForContentReport:async()=>[{id:1,crmName:'Tester'}],
  SCHOOL_LEVEL_THCS:5,SCHOOL_LEVEL_TIEU_HOC:1,CRM_CD_API_BASE:'https://crm.test/roster',CRM_CONTENT_API_BASE:'https://crm.test/content',CRM_MESS_API_BASE:'https://bituchat-report-api.vuihoc.vn/api/v1/marketing/report',
  fetch:async(url,opts)=>{calls.push({url,opts});const parsed=new URL(url),page=Number(parsed.searchParams.get('page'));if(parsed.pathname==='/roster')return new Response(JSON.stringify({code:200,data:{marketerData:[{id:1,fullName:'Tester',userName:'tester'},{id:2,fullName:'Nguyễn An',userName:'an2'},{id:3,fullName:'Nguyễn An',userName:'an3'}]}}));if(parsed.pathname==='/api/v1/marketing/report')return new Response(JSON.stringify({code:200,data:{totalReport:{total_conversation_count:135}}}));assert.equal(parsed.pathname,'/api/v1/marketing/report/rows');const j={code:200,data:{data:structuredClone(rows.slice((page-1)*50,page*50)),totalReport:{...total},metaData:{total:135,page,limit:50,totalPage:3}},totalItem:135};if(change)change(j,page);return new Response(JSON.stringify(j));},__PILOT_CRM_TEST__:v=>api=v});
 vm.runInContext(bridge,ctx);
 return {api,calls,ctx,store,message:{type:'SIEUADS_PILOT_CRM_V1',op:'FETCH',profile:'Test',channel:'MESS',startDate:'2026-11-15',endDate:'2026-11-21',names:['Tester']},sender:{url:origin+'/',origin,frameId:0}};
}
test('Pilot CRM bridge loads all pages through /report/rows, reconciles and never exposes credentials',async()=>{const f=mock(),r=await f.api.handle(f.message,f.sender);assert.equal(r.totalRows,135);assert.equal(r.rows.length,135);assert.equal(r.totals.conversation_count,135);assert.equal(f.calls.length,3);assert(f.calls.every(x=>new URL(x.url).pathname==='/api/v1/marketing/report/rows'));assert(!JSON.stringify(r).includes('never-expose-this'));assert.equal(r.rows[0].contentId,'120000000000000000');assert.equal(r.rows[0].code,'ABC8B-PXN');});
test('Pilot rejects an aggregate-only body instead of treating it as a paginated detail report',async()=>{const f=mock(j=>{j.data={totalReport:{total_conversation_count:135}};delete j.totalItem;});await assert.rejects(f.api.handle(f.message,f.sender),/phân trang MESS/);});
test('Pilot CONFIG never calls CRM and only returns configured names',async()=>{const f=mock(),r=await f.api.handle({...f.message,op:'CONFIG'},f.sender);assert.equal(r.mappings.length,1);assert.equal(f.calls.length,0);});
test('Pilot origin and iframe boundaries reject before network',async()=>{for(const sender of [{url:'https://evil.test/'},{url:origin+'/',origin,frameId:1}]){const f=mock();await assert.rejects(f.api.handle(f.message,sender));assert.equal(f.calls.length,0);}});
test('Pilot rejects arbitrary names and operations',async()=>{for(const patch of [{names:['Other']},{op:'PROXY'},{channel:'WRITE'},{endDate:'2027-01-01'}]){const f=mock();await assert.rejects(f.api.handle({...f.message,...patch},f.sender));assert.equal(f.calls.length,0);}});
test('Pilot supports omitted MESS page echo without weakening completeness checks',async()=>{const f=mock(j=>{delete j.data.metaData.page;});const r=await f.api.handle(f.message,f.sender);assert.equal(r.rows.length,135);assert.equal(f.calls.length,3);});
test('Pilot supports normalized pagination strings and explicit currentPage',async()=>{const f=mock(j=>{j.data.metaData.currentPage=String(j.data.metaData.page);delete j.data.metaData.page;j.data.metaData.limit='50.0';j.data.metaData.total='135';});const r=await f.api.handle(f.message,f.sender);assert.equal(r.rows.length,135);});
test('Pilot missing page echo still rejects incomplete page',async()=>{const f=mock((j,p)=>{delete j.data.metaData.page;if(p===2)j.data.data.pop();});await assert.rejects(f.api.handle(f.message,f.sender));});
for(const [name,change] of [
 ['missing page row',(j,p)=>{if(p===2)j.data.data.pop();}],
 ['wrong page',(j,p)=>{if(p===2)j.data.metaData.page=1;}],
 ['summary drift',(j,p)=>{if(p===2)j.data.totalReport.conversation_count++;}],
 ['bad total',(j)=>{j.data.totalReport.conversation_count++;}],
 ['missing metric',(j)=>{delete j.data.data[0].init_revenue;}],
 ['wrong person',(j)=>{j.data.data[0].marketer_id=99;}],
 ['numeric ID',(j)=>{j.data.data[0].content_id=120000000000000000;}],
])test('Pilot rejects '+name+' rather than accepting partial report',async()=>{const f=mock(change);await assert.rejects(f.api.handle(f.message,f.sender));});
function ui(){let r={crmPaste:'manual'},person={id:'A'},warehouse={id:'W1'};const ctx=vm.createContext({window:{SieuOffline:{}},document:{addEventListener(){}},db:{session:{channel:'CD'}},report:()=>r,user:()=>person,wh:()=>warehouse,reportData:()=>({pre:{errors:[]},ready:true}),perform:()=>{},dateParts:()=>({iso:'2026-11-21'}),save(){},render(){},reportCache:null,Map,Set,Date,JSON,Number,String,Array});vm.runInContext(panel,ctx);return {ctx,setPerson:id=>person={id},setWarehouse:id=>warehouse={id}};}
test('Pilot weekly shortcuts select completed Sunday-based periods',()=>{const {ctx}=ui();ctx.crmApiToday=()=> '2026-11-23';ctx.crmApiSetReportPeriod('monday');assert.equal(ctx.crmApiState().startDate,'2026-11-15');assert.equal(ctx.crmApiState().endDate,'2026-11-21');ctx.crmApiToday=()=> '2026-11-26';ctx.crmApiSetReportPeriod('thursday');assert.equal(ctx.crmApiState().startDate,'2026-11-22');assert.equal(ctx.crmApiState().endDate,'2026-11-25');});
test('Pilot weekly ranges always start Sunday, end before today and are the latest complete period',()=>{const {ctx}=ui();for(const today of ['2026-11-22','2026-11-23','2026-11-24','2026-11-25','2026-11-26','2026-11-27','2026-11-28'])for(const period of ['monday','thursday']){const r=ctx.crmApiReportPeriod(period,today);assert.equal(new Date(r.startDate+'T00:00:00Z').getUTCDay(),0);assert.equal(new Date(r.endDate+'T00:00:00Z').getUTCDay(),period==='monday'?6:3);assert(r.endDate<today);assert(ctx.crmApiShiftDay(r.endDate,7)>=today);assert.equal((Date.parse(r.endDate)-Date.parse(r.startDate))/86400000,period==='monday'?6:3);}});
test('Pilot weekly ranges survive year and leap-month boundaries',()=>{const {ctx}=ui();let r=ctx.crmApiReportPeriod('monday','2027-01-04');assert.equal(r.startDate,'2026-12-27');assert.equal(r.endDate,'2027-01-02');r=ctx.crmApiReportPeriod('monday','2020-03-02');assert.equal(r.startDate,'2020-02-23');assert.equal(r.endDate,'2020-02-29');assert.throws(()=>ctx.crmApiReportPeriod('unknown'));});
test('Pilot prior-day boundary follows Vietnam instead of the browser timezone',()=>{const {ctx}=ui();ctx.Date=class extends Date{constructor(...a){super(...(a.length?a:['2026-11-21T18:30:00Z']));}};assert.equal(ctx.crmApiToday(),'2026-11-22');});
test('Pilot month navigation and day arithmetic cross year/leap boundaries',()=>{const {ctx}=ui();assert.equal(ctx.crmApiRangeMonth('2026-12',1),'2027-01');assert.equal(ctx.crmApiShiftDay('2024-03-01',-1),'2024-02-29');});
test('Pilot API cache is isolated by user, warehouse and channel; manual remains unchanged',()=>{const f=ui(),a=f.ctx.crmApiState();a.cache={tsv:'saved'};f.setWarehouse('W2');assert.equal(f.ctx.crmApiState().cache,null);f.setWarehouse('W1');assert.equal(f.ctx.crmApiState().cache.tsv,'saved');f.setPerson('B');assert.equal(f.ctx.crmApiConfig().names.length,0);assert.equal(f.ctx.crmApiState().cache,null);assert.equal(f.ctx.crmApiInputText({crmPaste:'original'}),'original');});
test('Pilot MESS preview includes DTKT from existing revenue with column widths totaling 100%',()=>{const {ctx}=ui();ctx.db.session.channel='MESS';ctx.fmt=n=>new Intl.NumberFormat('vi-VN').format(n);ctx.esc=v=>String(v);const html=ctx.crmApiPreviewResults({crm:[{code:'ABC',mess:10,contacts:3,orders:1,revenue:1234567}]});assert(html.includes('<th>DTKT</th>'));assert(html.includes('1.234.567'));assert(html.includes('crm-api-mess-preview'));const widths=Array.from(html.matchAll(/width:(\d+)%/g),m=>Number(m[1]));assert.equal(widths.reduce((a,b)=>a+b,0),100);});

test('Pilot finds accessible CRM personnel without editing Sheet mappings or leaking session',async()=>{const f=mock(),before=JSON.stringify(f.store.mappings),r=await f.api.handle({...f.message,op:'SEARCH_PERSONNEL',query:'nguyen an'},f.sender);assert.equal(r.people.length,2);assert.deepEqual(Array.from(r.people,p=>p.id),[2,3]);assert.equal(JSON.stringify(f.store.mappings),before);assert(!JSON.stringify(r).includes('never-expose-this'));assert(!JSON.stringify(r).includes('test-session'));assert(f.calls.every(x=>new URL(x.url).pathname==='/roster'));});
test('Pilot searches usernames and exact IDs; rejects ambiguous name migration',async()=>{const f=mock();let r=await f.api.handle({...f.message,op:'SEARCH_PERSONNEL',query:'an3'},f.sender);assert.equal(r.people[0].id,3);r=await f.api.handle({...f.message,op:'SEARCH_PERSONNEL',query:'2'},f.sender);assert.equal(r.people.length,1);assert.equal(r.people[0].id,2);await assert.rejects(f.api.handle({...f.message,op:'RESOLVE_PERSONNEL',names:['Nguyễn An']},f.sender),/trùng/);});
test('Pilot new ID mode verifies unknown IDs and rejects duplicates before loading report',async()=>{for(const ids of [[999],[1,1],[],[0]]){const f=mock();await assert.rejects(f.api.handle({...f.message,personIds:ids},f.sender));assert(f.calls.every(x=>new URL(x.url).pathname==='/roster'));}});
test('Pilot ID selection ignores legacy names and still reconciles every MESS page',async()=>{const f=mock(),r=await f.api.handle({...f.message,names:['unrelated'],personIds:[1]},f.sender);assert.equal(r.rows.length,135);assert.equal(r.users[0].id,1);assert.equal(f.store.mappings.length,1);const detail=f.calls.filter(x=>new URL(x.url).pathname.endsWith('/rows'));assert.equal(detail.length,3);assert(detail.every(x=>new URL(x.url).searchParams.get('marketer_id[]')==='1'));});
test('Pilot same-session verified ID can represent no activity; another session must reverify',async()=>{const f=mock();await f.api.handle({...f.message,op:'SEARCH_PERSONNEL',query:'Tester'},f.sender);f.calls.length=0;await f.api.handle({...f.message,personIds:[1]},f.sender);assert.equal(f.calls.length,3);f.ctx.contentScaleReadSession=async()=>({token:'new-secret',sessionKey:'other'});f.calls.length=0;await f.api.handle({...f.message,personIds:[1]},f.sender);assert(f.calls.some(x=>new URL(x.url).pathname==='/roster'));});
test('Pilot search session change rejects directory write',async()=>{const f=mock();let n=0;f.ctx.contentScaleReadSession=async()=>({token:'secret',sessionKey:n++?'changed':'original'});await assert.rejects(f.api.handle({...f.message,op:'SEARCH_PERSONNEL',query:'Tester'},f.sender),/Phiên CRM/);assert.equal(f.store.pilotCrmDirectoryV2,undefined);});
test('Pilot search broad fallback handles person absent during selected dates',async()=>{const f=mock(),fetch=f.ctx.fetch;f.ctx.fetch=async(url,opts)=>{const u=new URL(url);if(u.pathname==='/roster'&&u.searchParams.getAll('createdAt[]')[0]===f.message.startDate){f.calls.push({url,opts});return new Response(JSON.stringify({code:200,data:{marketerData:[]}}));}return fetch(url,opts);};const r=await f.api.handle({...f.message,op:'SEARCH_PERSONNEL',query:'an2'},f.sender);assert.equal(r.people[0].id,2);assert.equal(f.calls.length,4);});
test('Pilot personnel signature uses selected IDs; rename cannot silently change identity',()=>{const {ctx}=ui(),c=ctx.crmApiConfig();c.people=[{id:1,crmName:'Old',selected:true},{id:2,crmName:'Other',selected:false}];const old=ctx.crmApiSignature();c.people[0].crmName='New';assert.equal(ctx.crmApiSignature(),old);c.people[1].selected=true;assert.notEqual(ctx.crmApiSignature(),old);});

test('Pilot can fetch a newly verified person absent from legacy Sheet mappings',async()=>{const f=mock(j=>{for(const row of j.data.data)row.marketer_id=2;}),before=JSON.stringify(f.store.mappings);const r=await f.api.handle({...f.message,personIds:[2]},f.sender);assert.equal(r.totalRows,135);assert.equal(r.users[0].id,2);assert(r.rows.every(x=>x.personId===2));assert.equal(JSON.stringify(f.store.mappings),before);});

test('Pilot waits for a different tab holding the actual CD bridge lock, then loads both levels exactly once',async ()=>{
  const {fixture}=await import('./pilot-mess-pages-ui-helper.mjs');
  const bridge=mock();
  const {ctx,api,sender}=bridge;
  ctx.getVnYmdOffset=()=> '2026-12-16';
  const session=ctx.contentScaleReadSession, started=Promise.withResolvers(), resume=Promise.withResolvers();
  ctx.contentScaleReadSession=async()=>{
    started.resolve();
    await resume.promise;
    return session();
  };
  const fetch=ctx.fetch,levels=[];
  ctx.fetch=async(url,opts)=>{
    const u=new URL(url);
    if(u.pathname!=='/content')return fetch(url,opts);
    const level=u.searchParams.get('schoolLevelId');
    levels.push(level);
    const total={numberOfContacts:4,numberOfProcessContacts:2,numberOfOrders:1,initTurnOver:99,successTurnOver:0};
    return Response.json({code:200,data:{total,contentData:[{id:1,codeSources:[{codeSource:'TUV'+level,...total}]}]}});
  };
  const other=api.handle({...bridge.message,op:'SEARCH_PERSONNEL',query:'Tester',channel:'CD'},sender);
  await started.promise;
  const rejected=Promise.withResolvers();
  const page=fixture({channel:'CD',reply:(message,callback)=>{
    api.handle(message,sender).then(callback,e=>{
      callback({ok:false,error:e.message});
      rejected.resolve(e.message);
    });
  }});
  page.c.people[0].id=1;
  page.s.startDate='2026-12-06';
  page.s.endDate='2026-12-12';
  const loading=page.api.load();
  assert.match(await rejected.promise,/Một lần lấy CRM đang chạy/);
  assert.match(page.api.source({crm:[]}),/sẽ tự lấy tiếp/);
  assert.equal(page.s.error,'');
  assert.deepEqual(levels,[]);
  await page.api.load();
  assert.equal(page.calls.length,1);
  resume.resolve();
  await other;
  await loading;
  assert(page.api.ready(),page.s.error);
  assert.deepEqual(levels,['5','1']);
  assert.equal(page.s.cache.totalRows,2);
  assert.equal(page.calls.length,2);
  assert.deepEqual(page.calls[0],page.calls[1]);
});
