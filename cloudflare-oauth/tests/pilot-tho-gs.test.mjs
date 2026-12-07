import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
execFileSync(process.execPath,[new URL('../prepare.mjs',import.meta.url).pathname]);
const root=readFileSync(new URL('../../index.html',import.meta.url),'utf8'),html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)],seed=scripts.find(s=>/\bid="seed"/.test(s[1]))[2],core=scripts.find(s=>/\bid="core"/.test(s[1]))[2];
const app=scripts.find(s=>s[2].includes('function normalizedFive()'))[2],plain=v=>JSON.parse(JSON.stringify(v)),wid='gia-su-toan-khtn',sk=wid+'|MESS';
function fixture({migrate=true,generated=true}={}){
 const raw=generated?app:[...root.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].find(s=>s[2].includes('function normalizedFive()'))[2];
 const element={addEventListener(){},classList:{toggle(){},remove(){},add(){}},style:{setProperty(){}},dataset:{},querySelector(){return null;},querySelectorAll(){return [];},getBoundingClientRect(){return {width:1000};},textContent:'',innerHTML:''};
 const document={getElementById:id=>id==='seed'?{textContent:seed}:element,querySelector:()=>element,querySelectorAll:()=>[],addEventListener(){},documentElement:element,body:element};
 const context=vm.createContext({document,window:{addEventListener(){},SieuGoogleBackend:{clientId:''}},structuredClone,crypto:{randomUUID},console,URL,Blob,TextEncoder,TextDecoder,performance,setTimeout:()=>1,clearTimeout(){},requestAnimationFrame:()=>{},location:{hash:'',pathname:'/',search:''},history:{replaceState(){}},matchMedia:()=>({matches:false})});
 let code=raw.replace(/^\(async\(\)=>\{await (?:window\.SieuGoogleBackend\.ready;await )?initDisk\(\);.*$/m,'');
 const expose=`render=()=>{};db=blankDB();window.testApp={get db(){return db;},init:()=>${generated?'pilotInitThoGs()':'0'},repair:()=>{applyBundledConfigFixes();${generated?'pilotRepairMyCdWebsiteConfig();pilotRepairMyCdWebsiteExportsV2();pilotRepairHuyenMessConfig();messWelcomeInitAll();pilotRepairHuyenMessTargeting();':''}},buildData:()=>buildData(),compute:()=>compute(),workspace,configDraft,perform:(...a)=>perform(...a),rawOwner:user,config:()=>${generated?'pilotScopedConfig()':'user().config'},setup:()=>${generated?'pilotThoGsSetup()':'null'},sheetSyncConfig,registry,normalizedFive,scaleData,exportXlsx,workflowDraft:()=>roots().workflow};`;
 code=code.replace(/\}\)\(\);\s*$/,expose+'})();');vm.runInContext(core+'\n'+code,context);
 const api=context.window.testApp;api.repair();if(migrate)api.init();return {...api,api,context,db:api.db,person:id=>api.db.users.find(u=>u.id===id),scope:(u='ThoLD',w=wid,ch='MESS')=>Object.assign(api.db.session,{user:u,warehouse:w,channel:ch})};
}
test('generated application parses and original root remains unchanged',()=>{
 for(const script of scripts)if(!/\btype="application\/json"/.test(script[1]))new vm.Script(script[2]);
 assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(root)+'\0'+root).digest('hex'),'22fec473fb5c5900a0e2b4bed9bd14035807d1ab');
});
test('migration clones repaired GS setup and backups once; source and unrelated target data remain identical',()=>{
 const f=fixture({migrate:false}),before=plain(f.db),source=f.person('Huyenbtt'),target=f.person('ThoLD');assert.equal(f.init(),1);
 for(const id of ['Huyenbtt','Mynnh'])assert.deepEqual(plain(f.person(id)),before.users.find(u=>u.id===id));
 for(const k of ['config','draft','workflows','defaultKho','master','sources','workflowDrafts'])assert.deepEqual(plain(target[k]??null),before.users.find(u=>u.id==='ThoLD')[k]??null,k);
 for(const k of Object.keys(before.users[0].templates))assert.deepEqual(plain(target.templates[k]),before.users[0].templates[k]);
 assert.deepEqual(plain(target.templates[sk]),plain(source.templates[sk]));assert.deepEqual(plain(target.registries[wid]),plain(source.registries[wid]));
 assert.deepEqual(plain(target.messWelcomeByWarehouseV1[wid]),plain(source.messWelcomeByWarehouseV1[wid]));
 assert.equal(target.messSetupByWarehouseV1[wid].config.nameCode,'THOLD');assert.equal(target.id,'ThoLD');
 assert.deepEqual(plain(f.db.scopes),before.scopes);assert.deepEqual(plain(f.db.reports),before.reports);
 target.templates[sk].payload.fields[0].columnName='Later deliberate edit';target.registries[wid].pages[0].name='My independent page label';target.messWelcomeByWarehouseV1[wid].presets[0].raw='Later message';
 assert.notEqual(source.templates[sk].payload.fields[0].columnName,'Later deliberate edit');assert.notEqual(source.registries[wid].pages[0].name,'My independent page label');
 const snapshot=JSON.stringify(f.db);assert.equal(f.init(),0);assert.equal(JSON.stringify(f.db),snapshot);
});
test('existing Tho GS configuration/drafts are backed up, with no copied Huyen session or report',()=>{
 const f=fixture({migrate:false}),t=f.person('ThoLD');t.templates[sk]={old:1};t.templateDrafts[sk]={old:2};t.templateTests[sk]='old receipt';t.registries[wid]={old:3};t.registryDrafts[wid]={old:4};
 f.db.scopes['Huyenbtt|'+sk]={dailyPaste:'private work'};f.db.reports['Huyenbtt|MESS']={private:'report'};
 const scopes=JSON.stringify(f.db.scopes),reports=JSON.stringify(f.db.reports);f.init();assert.deepEqual(plain(t.pilotThoGsV1.before.template),{old:1});assert.deepEqual(plain(t.pilotThoGsV1.before.registryDraft),{old:4});assert(!t.templateTests[sk]);assert(!t.templateDrafts[sk]);assert.equal(JSON.stringify(f.db.scopes),scopes);assert.equal(JSON.stringify(f.db.reports),reports);
});
function daily(f,uid='ThoLD',warehouse=wid){
 f.scope(uid,warehouse,'MESS');const reg=f.registry(),type=reg.pageTypes.find(t=>t.isActive),page=reg.pages.find(p=>p.isActive&&p.pageTypeIds.includes(type.typeId));
 const work=f.workspace();Object.assign(work,{buildDate:'2026-12-07',dailyPaste:'07/12\tTO2600ANV350',fiveRows:[['TO2600','ANV350','Synthetic original caption',type.name,'TO2600ANV350']],overrides:{'0|TO2600ANV350':{pageId:page.pageId,pageTypeId:type.typeId}},buildEdits:{}});
 return {work,type,page};
}
test('real Daily to Build emits Huyen settings, per-type title, Page welcome and THOLD campaign names',()=>{
 const f=fixture();const {type,page}=daily(f);const dailyRows=f.compute();assert.equal(dailyRows[0].status,'READY',JSON.stringify(dailyRows[0].errors));
 const result=f.buildData();assert.equal(result.ready,true,result.errors.join('\n'));const row=result.rows[0];
 assert(row['Campaign Name'].includes('_*THOLD*_'));assert(!row['Campaign Name'].includes('MOET'));assert(!row['Campaign Name'].includes('Huyenbtt'));
 assert.equal(row.Title,type.messTitle);assert.equal(row['Link Object ID'].replace(/^o:/,''),page.pageId);assert.equal(row.Body,'Synthetic original caption');
 const source=f.person('Huyenbtt').templates[sk].payload;
 for(const name of ['Destination Type','Campaign Objective','Cities','Regions','Neighborhoods','Excluded Custom Audiences','Age Min','Age Max','Advantage Audience','Page Welcome Message'])assert.equal(row[name],source.fields.find(x=>x.columnName===name)?.fixedValue,name);
 assert.equal(row['Campaign ID'],'');assert.equal(row['Ad Set ID'],'');assert.equal(row['Ad ID'],'');
});
test('scope configuration and workflow edits save/reload independently from MOET and THCS',async()=>{
 const f=fixture();f.scope();const target=f.person('ThoLD'),global=JSON.stringify({config:target.config,draft:target.draft,master:target.master,workflows:target.workflows}),source=JSON.stringify(f.person('Huyenbtt'));
 f.configDraft().campaignNameConfig.messTemplate='{DATE}_*{OWNER}*_{CONTENT_CODE}_GS-EDIT';await f.perform('activate-config');
 assert(f.api.config().campaignNameConfig.messTemplate.endsWith('GS-EDIT'));assert.equal(f.api.setup().draft,null);
 assert.equal(JSON.stringify({config:target.config,draft:target.draft,master:target.master,workflows:target.workflows}),global);assert.equal(JSON.stringify(f.person('Huyenbtt')),source);
 const state=JSON.stringify(f.db);assert.equal(f.init(),0);assert.equal(JSON.stringify(f.db),state);
 f.scope('ThoLD','moet','MESS');assert.equal(f.api.config(),target.config);assert.equal(f.api.setup(),null);f.scope('ThoLD','thcs','CD');assert.equal(f.api.config(),target.config);
});
test('shared GS content source uses existing sync target and never inherits private Daily data',()=>{
 const f=fixture();f.scope();const cfg=f.sheetSyncConfig();assert(cfg.url.includes('1WdsKQMMkZ3LP-aKrXLItFnRINRtyYSY-xQpznR5EMWs'));assert.equal(cfg.sheetName,'MESS TOÁN');assert.equal(f.workspace().dailyPaste,'');
});

test('custom Page welcome and all Page-type titles stay independent after migration',()=>{
 const f=fixture({migrate:false}),source=f.person('Huyenbtt'),welcome=source.messWelcomeByWarehouseV1[wid];
 const original=welcome.presets[0],custom={...structuredClone(original),id:'custom-gs',mode:'custom',name:'GS custom'};
 const doc=JSON.parse(custom.raw),format=doc[doc.media_type+'_format']||doc.text_format;format.message.text='Independent GS greeting {{user_first_name}}';custom.raw=JSON.stringify(doc);welcome.presets.push(custom);
 for(const p of source.registries[wid].pages)welcome.assignments[p.pageId]=custom.id;f.init();
 for(const type of source.registries[wid].pageTypes.filter(t=>t.isActive)){
  const {work}=daily(f),page=source.registries[wid].pages.find(p=>p.isActive&&p.pageTypeIds.includes(type.typeId));work.fiveRows[0][3]=type.name;work.overrides['0|TO2600ANV350']={pageId:page.pageId,pageTypeId:type.typeId};
  const built=f.buildData();assert.equal(built.ready,true,built.errors.join(' | '));assert.equal(built.rows[0].Title,type.messTitle);assert.equal(built.rows[0]['Page Welcome Message'],custom.raw);
 }
});
test('scoped rollback, workflow activation and subject save never replace Tho global config/master',async()=>{
 const f=fixture();f.scope();const target=f.person('ThoLD'),global=JSON.stringify({config:target.config,master:target.master,workflows:target.workflows});
 f.configDraft().nameCode='GS_EDIT';await f.perform('activate-config');assert.equal(f.api.config().nameCode,'GS_EDIT');await f.perform('restore-config-version',{index:0});assert.equal(f.api.config().nameCode,'THOLD');
 f.api.workflowDraft().dailyBudget=311111;await f.perform('activate-workflow');assert.equal(f.api.setup().workflow.dailyBudget,311111);
 await f.perform('save-simple-subjects');assert.equal(JSON.stringify({config:target.config,master:target.master,workflows:target.workflows}),global);
});
test('existing THCS and MOET Build outputs remain identical to the original application',()=>{
 const before=fixture({generated:false}),after=fixture();
 for(const [w,ch]of [['thcs','CD'],['moet','MESS']]){
  for(const f of [before,after]){
   f.scope('ThoLD',w,ch);const reg=f.registry(),type=reg.pageTypes.find(t=>t.isActive),page=reg.pages.find(p=>p.isActive&&p.pageTypeIds.includes(type.typeId)),work=f.workspace();
   Object.assign(work,{buildDate:'2026-12-07',dailyPaste:'07/12\tTUC100TUV200 (Toán)',fiveRows:[['TUC100','Synthetic original caption','TUV200','TUC100TUV200',type.name]],overrides:{'0|TUC100TUV200 (Toán)':{pageId:page.pageId,pageTypeId:type.typeId}},buildEdits:{}});
  }
  const b=before.buildData(),a=after.buildData();assert.deepEqual(plain(a.rows),plain(b.rows),w);assert.deepEqual(plain(a.headers),plain(b.headers),w);assert.deepEqual(plain(a.errors),plain(b.errors),w);
 }
});
