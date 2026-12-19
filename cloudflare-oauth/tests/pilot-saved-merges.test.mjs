import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const prepare=readFileSync(new URL('../prepare.mjs',import.meta.url),'utf8');
const addon=readFileSync(new URL('../pilot-saved-merges.js',import.meta.url),'utf8');
const hooks=prepare.slice(prepare.indexOf('// Durable CRM/Meta merge pairs:'),prepare.indexOf('// Daily MESS reuses'));
const patch=vm.createContext({html,resolve:(...p)=>p.at(-1),here:'',readFile:async path=>{assert.equal(path,'pilot-saved-merges.js');return addon;}});
vm.runInContext("function crmReplace(old,value){if(html.split(old).length!==2)throw Error('Ambiguous hook');html=html.replace(old,value);}",patch);
await vm.runInContext('(async()=>{'+hooks+'})()',patch);
const scripts=[...patch.html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
const core=scripts.find(s=>/\bid="core"/.test(s[1]))[2],app=scripts.find(s=>s[2].includes('function normalizedFive()'))[2];
function source(name){
  const start=app.search(new RegExp('^(?:async )?function '+name+'\\(','m'));
  assert(start>=0,name);const rest=app.slice(start),first=rest.indexOf('\n');
  const end=rest.slice(first+1).search(/^(?:(?:async )?function |const |let |window\.|document\.)/m);
  return end<0?rest:rest.slice(0,first+1+end);
}
const action=name=>app.split('\n').find(l=>l.startsWith("case '"+name+"':"));
const plain=value=>JSON.parse(JSON.stringify(value));
const CRM='LUC884LUV458TA',META='LUC883LUV457TA';
function fixture(initial){
  const f={stored:structuredClone(initial),notices:[],writes:0},saveState={textContent:''};
  // Exercise the real persistence functions with an asynchronous IndexedDB double.
  const disk={transaction(){const tx={objectStore(){return {
    get(){const req={};queueMicrotask(()=>{req.result=structuredClone(f.stored);req.onsuccess();queueMicrotask(()=>tx.oncomplete?.());});return req;},
    put(value){f.stored=structuredClone(value);f.writes++;}
  };}};return tx;}};
  const indexedDB={open(){const req={};queueMicrotask(()=>{req.result=disk;req.onsuccess();});return req;}};
  const ctx=vm.createContext({structuredClone,indexedDB,queueMicrotask,console,saveState,
    localStorage:{getItem(){throw Error('unexpected fallback');}},
    notice:(text,tone)=>f.notices.push({text,tone})});
  vm.runInContext(core+`;var C=SieuCore.default,DBKEY='test',writer='test',db,storeRev=0,dirtyTick=0,saveChain=Promise.resolve(),disk,conflict=false;
    var clone=structuredClone,seedUser=v=>v,key=(...v)=>v.join('|'),id=()=>String(Math.random()),fingerprint=JSON.stringify;
    var SEED={users:[]},WAREHOUSES=[{id:'thcs',layout:[]}],reportCache=null,modalState=null,sheetScopeEpoch=0,pendingImports=[];
    var user=()=>({id:db.session.user,localVersion:1,config:{campaignNameConfig:{}},master:{subjects:[]}}),wh=()=>({id:db.session.warehouse}),scopeKey=()=>key(db.session.user,db.session.warehouse,db.session.channel);
    var canon=v=>String(v??'').toUpperCase(),subjectKey=canon,compute=()=>[],ui={},checked8B=false,SieuGoogle={abort(){}};
    function $(selector){return selector==='#confirm-cross-8b'?{checked:checked8B}:saveState;}
    function save(){dirtyTick++;reportCache=null;}function render(){}function closeModal(){modalState=null;}function batchMergeModal(){}
    function restoreScopedRows(p){return clone(p.scope||{});}async function importPassedReview(){}
    `+addon+'\n'+['blankDB','workspace','report','initDisk','persistNow','checkpoint','capture','guard','rk','displayCode','crmData','reportData','cdLinkCode','dailyPermalinkCodes','resolveDailyCdPermalink','cdMediaMatchesMix','resolveCdReportLinkRows','filterSelectedDailyGeneratedLinks','validateMergeBatch','importJSON'].map(source).join('\n'),ctx);
  const actions=['clear-report','clear-report-links','map-link','reject-link','confirm-merge','unmerge','apply-merge-batch','remove-batch-mapping','restore-checkpoint','compact-undo'];
  vm.runInContext('async function run(action,a={}){const u=user(),r=report(),ws=workspace();switch(action){'+actions.map(action).join('\n')+'}save();render();}',ctx);
  f.ctx=ctx;f.load=()=>ctx.initDisk();f.data=()=>{ctx.reportCache=null;return ctx.reportData();};
  f.seed=()=>{
    const r=ctx.report(),C=ctx.C,mode=ctx.db.session.channel==='CD'?'cd':'mess';
    r.sources=[C.aggregatePositiveMetaRows({name:'test',mode,mapping:{code:0,spend:1,result:2},rows:[{cells:['25/11/2026_*ThoLD*_'+META+'_THCS--VIDEO',100,2],rowNumber:2}]})];
    r.crmPaste='Mã\tSố Contacts\tSố đơn\tDoanh thu\n'+CRM+'\t5\t1\t1000';
    r.links=META+'\thttps://example.test/post';r.threshold=0;return r;
  };
  f.confirmBatch=()=>{ctx.modalState={type:'batch-confirm',token:ctx.capture(),pairs:[{crm:ctx.rk(CRM),meta:ctx.rk(META)}],risky:false,sourceFingerprint:JSON.stringify([f.data().meta,f.data().crm])};};
  return f;
}

test('legacy confirmed pairs migrate; real clear-report keeps them but resets report inputs/drafts/links',async()=>{
  const f=fixture();await f.load();const c=f.ctx;
  c.db.reports['ThoLD|CD']={sources:[{name:'old'}],crmPaste:'old CRM',links:'old links',mappings:{[CRM]:META},linkMappings:{old:'link'},mergeDraft:{draft:'not confirmed'},ack:['old']};
  assert.equal(c.report().mappings[CRM],META);await c.run('clear-report');
  assert.deepEqual(plain(c.report().mappings),{[CRM]:META});assert.equal(c.report().sources.length,0);
  assert.equal(c.report().crmPaste,'');assert.equal(c.report().links,'');assert.deepEqual(plain(c.report().linkMappings),{});assert.equal(c.report().mergeDraft,undefined);assert.equal(c.report().ack.length,0);
  assert.equal(c.db.checkpoints[0].report.mappings[CRM],META);
});

test('confirmed merges survive repeated clear, real disk round-trips and new report sources',async()=>{
  let f=fixture();await f.load();f.seed();f.confirmBatch();await f.ctx.run('apply-merge-batch');
  for(let i=0;i<3;i++){
    await f.ctx.run('clear-report');await f.ctx.persistNow();f=fixture(f.stored);await f.load();
    assert.equal(f.ctx.report().mappings[CRM],META);f.seed();
    const row=f.data().rows.find(r=>f.ctx.rk(r.code)===f.ctx.rk(META));assert.equal(row.contacts,5);assert.equal(row.orders,1);assert.equal(row.revenue,1000);
  }
});

test('single confirmation and both explicit delete paths update durable pairs without resurrection',async()=>{
  const f=fixture();await f.load();const c=f.ctx;
  c.modalState={type:'merge',crm:CRM,meta:META};await c.run('confirm-merge');assert.equal(c.db.reportCodeMappings['ThoLD|CD'][CRM],META);
  await c.run('clear-report');await c.run('unmerge',{code:CRM});await c.run('clear-report');assert.deepEqual(plain(c.report().mappings),{});
  c.modalState={type:'merge',crm:CRM,meta:META};await c.run('confirm-merge');await c.run('remove-batch-mapping',{crm:CRM});
  await c.persistNow();const reloaded=fixture(f.stored);await reloaded.load();assert.deepEqual(plain(reloaded.ctx.report().mappings),{});
  assert(f.stored.checkpoints.some(p=>p.report.mappings[CRM]===META),'old checkpoint must not resurrect the deleted pair');
});

test('saved pairs retain current user/channel isolation and only share CD between warehouses',async()=>{
  const f=fixture();await f.load();const c=f.ctx;
  for(const uid of ['ThoLD','Mynnh','Huyenbtt'])for(const channel of ['CD','MESS']){
    c.db.session.user=uid;c.db.session.channel=channel;
    c.modalState={type:'merge',crm:CRM,meta:uid+'-'+channel};await c.run('confirm-merge');
  }
  for(const uid of ['ThoLD','Mynnh','Huyenbtt'])for(const channel of ['CD','MESS']){
    c.db.session.user=uid;c.db.session.channel=channel;c.db.session.warehouse='another';
    await c.run('clear-report');assert.equal(c.report().mappings[CRM],channel==='MESS'?undefined:uid+'-'+channel);
  }
});

test('real batch merge preserves totals; failed integrity check rolls back both saved and report dictionaries',async()=>{
  const f=fixture();await f.load();f.seed();const before=plain(f.data().pre.totals);f.confirmBatch();await f.ctx.run('apply-merge-batch');
  const after=f.data().pre.totals;
  for(const name of ['spend','result','mess','contacts','orders','revenue'])for(const direction of ['Input','Output'])assert.equal(after[name+direction],before[name+direction],name+direction);
  const g=fixture();await g.load();g.seed();g.confirmBatch();const real=g.ctx.reportData;
  g.ctx.reportData=()=>{const d=real();if(g.ctx.report().mappings[CRM])return {...d,pre:{...d.pre,totals:{...d.pre.totals,contactsOutput:d.pre.totals.contactsOutput+1}}};return d;};
  await assert.rejects(g.ctx.run('apply-merge-batch'),/không bảo toàn/);
  assert.deepEqual(plain(g.ctx.report().mappings),{});assert.deepEqual(plain(g.ctx.db.reportCodeMappings['ThoLD|CD']),{});
});

test('stale batch and unconfirmed cross-8B pairs still cannot update saved mappings',async()=>{
  const f=fixture();await f.load();f.seed();f.confirmBatch();f.ctx.db.session.warehouse='other';
  await assert.rejects(f.ctx.run('apply-merge-batch'),/Kho hoặc kênh đã đổi/);assert.deepEqual(plain(f.ctx.report().mappings),{});
  f.confirmBatch();f.ctx.modalState.risky=true;await assert.rejects(f.ctx.run('apply-merge-batch'),/Cần xác nhận/);assert.deepEqual(plain(f.ctx.report().mappings),{});
});

test('explicit checkpoint restore and clear undo restore both report data and saved pairs',async()=>{
  const f=fixture();await f.load();const c=f.ctx;
  c.modalState={type:'merge',crm:CRM,meta:META};await c.run('confirm-merge');c.report().crmPaste='restore me';
  await c.run('clear-report');const checkpoint=c.db.checkpoints[0];
  c.ui.undoId=checkpoint.id;c.ui.undoScope=c.scopeKey();await c.run('compact-undo');assert.equal(c.report().crmPaste,'restore me');assert.equal(c.report().mappings[CRM],META);
  await c.run('unmerge',{code:CRM});await c.run('restore-checkpoint',{id:checkpoint.id});
  assert.equal(c.report().mappings[CRM],META);assert.equal(c.db.reportCodeMappings['ThoLD|CD'][CRM],META);assert.equal(c.report().crmPaste,'restore me');
});

test('explicit report-session import replaces saved pairs; JSON full backups rebind aliases and legacy backups migrate',async()=>{
  const f=fixture();await f.load();const c=f.ctx;
  c.modalState={type:'merge',crm:CRM,meta:META};await c.run('confirm-merge');
  await c.importJSON('report-session',{type:'SIEUADS_REPORT_SESSION',channel:'CD',data:{sources:[],mappings:{OTHER:'TARGET'},ack:[]}});
  assert.deepEqual(plain(c.report().mappings),{OTHER:'TARGET'});await c.run('clear-report');
  const restored=fixture(plain(c.db));await restored.load();assert.equal(restored.ctx.report().mappings,restored.ctx.db.reportCodeMappings['ThoLD|CD']);
  const old=plain(c.db);delete old.reportCodeMappings;old.reports['ThoLD|CD'].mappings={LEGACY:'VALUE'};
  const legacy=fixture(old);await legacy.load();await legacy.ctx.run('clear-report');assert.equal(legacy.ctx.report().mappings.LEGACY,'VALUE');
});

test('patch changes no matching, metrics, normalization, permalink or export logic',()=>{
  const originalApp=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].find(s=>s[2].includes('function normalizedFive()'))[2];
  for(const name of ['reportData','crmData','rk','compute','buildData','scaleData','validateMergeBatch']){
    const patchedFunction=source(name).replace('x.scope===pilotSavedMergeKey()', 'x.scope===key(user().id,db.session.channel)');assert(originalApp.includes(patchedFunction),name+' must remain byte-identical');
  }
  assert(!addon.includes('fetch('));assert(!addon.includes('localStorage'));assert(!addon.includes('setInterval'));
});

test('MESS report uses the active warehouse for permalinks and manual decisions even when the code matches',async()=>{
  const f=fixture();await f.load();const c=f.ctx;
  Object.assign(c.db.session,{channel:'MESS',warehouse:'moet'});
  const report=f.seed();
  const moet=META+'\thttps://example.test/moet',gs=META+'\thttps://example.test/gs';
  report.links=moet;
  await c.run('map-link',{source:'first',target:'MOET'});
  await c.run('reject-link',{id:'ignored'});
  assert.equal(f.data().rows.find(row=>row.code===META).links,'https://example.test/moet');
  c.db.session.warehouse='gia-su-toan-khtn';
  assert.equal(c.report().links,'');assert.deepEqual(plain(c.report().linkMappings),{});
  assert.deepEqual(plain(c.report().rejectedLinks),[]);
  assert.equal(f.data().rows.length,0);assert.equal(c.report().crmPaste,'');f.seed();
  assert.equal(report.links,moet);
  c.report().links=gs;
  assert.equal(f.data().rows.find(row=>row.code===META).links,'https://example.test/gs');
  const saved=structuredClone(c.db);
  assert(!Object.hasOwn(saved.reports['ThoLD|moet|MESS'],'links'));
  assert.equal(saved.messPostLinks['ThoLD|moet|MESS'].links,moet);
  await c.run('clear-report-links');assert.equal(c.report().links,'');
  c.db.session.warehouse='moet';assert.equal(c.report().links,moet);
  assert.deepEqual(plain(c.report().linkMappings),{first:'MOET'});
  assert.deepEqual(plain(c.report().rejectedLinks),['ignored']);
  c.db.session.user='Mynnh';assert.equal(c.report().links,'');
  c.db.session.user='ThoLD';c.db.session.channel='CD';assert.equal(c.report().links,'');
});

test('MESS clear/undo, session restore and portable backup affect only the selected warehouse links',async()=>{
  const f=fixture();await f.load();const c=f.ctx;
  Object.assign(c.db.session,{channel:'MESS',warehouse:'moet'});
  c.report().links='MOET';const snapshot=plain(c.pilotReportSnapshot());
  c.db.session.warehouse='gia-su-toan-khtn';c.report().links='GS';
  const saved=plain(c.db);
  assert.throws(()=>c.pilotRestoreReportWithMerges(snapshot),/Kho khác/);
  await c.run('clear-report');assert.equal(c.report().links,'');
  c.ui.undoId=c.db.checkpoints[0].id;c.ui.undoScope=c.scopeKey();await c.run('compact-undo');
  assert.equal(c.report().links,'GS');
  c.db.session.warehouse='moet';assert.equal(c.report().links,'MOET');
  c.report().links='edited';
  assert.equal(c.pilotReportSnapshot(saved).links,'MOET');
  await c.importJSON('report-session',{type:'SIEUADS_REPORT_SESSION',channel:'MESS',data:snapshot});
  assert.equal(c.report().links,'MOET');
  c.db.session.warehouse='gia-su-toan-khtn';assert.equal(c.report().links,'GS');
  const g=fixture(plain(c.db));await g.load();
  assert.equal(g.ctx.report().links,'GS');
  g.ctx.db.session.warehouse='moet';assert.equal(g.ctx.report().links,'MOET');
});

test('legacy mixed MESS links are preserved once for review, without picking an arbitrary warehouse',async()=>{
  const f=fixture();await f.load();const c=f.ctx;
  Object.assign(c.db.session,{channel:'MESS',warehouse:'moet'});
  const shared={links:'moet\thttps://example.test/a\ngs\thttps://example.test/b',linkMappings:{x:'a'},rejectedLinks:['b']};
  c.db.reports['ThoLD|MESS']={...shared,mappings:{old:'pair'}};
  assert.equal(c.report().links,'');assert.equal(c.report().mappings.old,undefined);
  c.report().links='new';
  c.pilotRestoreReportWithMerges({...shared,mappings:{}});
  assert.equal(c.report().links,'new');
  c.db.session.warehouse='gia-su-toan-khtn';assert.equal(c.report().links,'');
  await c.run('clear-report');
  assert.deepEqual(plain(c.db.messSharedLinkArchive['ThoLD|MESS']),[shared]);
});

test('existing per-Kho API entries migrate once without reviving cleared CRM, even across reload',async()=>{
  const f=fixture();await f.load();const c=f.ctx;
  Object.assign(c.db.session,{channel:'MESS',warehouse:'moet'});
  const api=JSON.stringify(['ThoLD','moet','MESS']),other=JSON.stringify(['ThoLD','gs','MESS']);
  c.db.reports['ThoLD|MESS']={sources:[],crmPaste:'mixed',metaPaste:'legacy',crmApiInputsV1:{[api]:{source:'api',cache:{tsv:'M'}},[other]:{source:'api',cache:{tsv:'G'}}}};
  assert.equal(c.report().crmApiInputsV1[api].cache.tsv,'M');
  assert(!c.report().crmApiInputsV1[other]);
  assert(!c.report().metaPaste);assert.equal(c.report().crmPaste,'');
  await c.run('clear-report');assert(!c.report().crmApiInputsV1?.[api]);
  await c.persistNow();const g=fixture(f.stored);await g.load();
  assert(!g.ctx.report().crmApiInputsV1?.[api]);
  g.ctx.db.session.warehouse='gs';assert.equal(g.ctx.report().crmApiInputsV1[other].cache.tsv,'G');
  assert.equal(g.ctx.pilotOldReports()[0].metaPaste,'legacy');
});
test('MESS snapshots reject a different owner even in the same Kho, CD remains shared within one profile',async()=>{
  const f=fixture();await f.load();const c=f.ctx;
  Object.assign(c.db.session,{channel:'MESS',warehouse:'moet'});
  const r=c.report();r.metaPaste='MOET';r.crmPaste='old';r.ack=['a'];r.links='scoped';
  const snapshot=plain(c.pilotReportSnapshot());
  c.db.session.user='Mynnh';assert.throws(()=>c.pilotRestoreReportWithMerges(snapshot),/nhân sự/);
  c.db.session.user='ThoLD';c.db.session.warehouse='gs';
  const g=c.report();g.metaPaste='GS';g.links='other';
  assert.equal(r.links,'scoped');assert(!g.ack.length);assert.equal(g.crmPaste,'');
  c.db.session.channel='CD';const cd=c.report();c.db.session.warehouse='thcs';assert.equal(c.report(),cd);
});
