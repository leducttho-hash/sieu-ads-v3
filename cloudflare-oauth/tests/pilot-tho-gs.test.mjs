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
 const expose=`render=()=>{};db=blankDB();window.testApp={get db(){return db;},init:()=>${generated?'pilotInitThoGs()':'0'},setupThreeSubjectsPage:()=>${generated?'pilotSetupThoThreeSubjectsPage()':'0'},repair:()=>{applyBundledConfigFixes();${generated?'pilotRepairMyCdWebsiteConfig();pilotRepairMyCdWebsiteExportsV2();pilotRepairHuyenMessConfig();messWelcomeInitAll();pilotRepairHuyenMessTargeting();':''}},buildData:()=>buildData(),compute:()=>compute(),workspace,configDraft,perform:(...a)=>perform(...a),rawOwner:user,config:()=>${generated?'pilotScopedConfig()':'user().config'},setup:()=>${generated?'pilotThoGsSetup()':'null'},sheetSyncConfig,registry,normalizedFive,scaleData,exportXlsx,workflowDraft:()=>roots().workflow};`;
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

const oldThreePage='103883902429403',newThreePage='728323133706364',threeType='fa46e4b3-c030-49ff-9b8d-bb48eed0ce26';
test('approved three-subject Page replacement changes only Tho GS registry, preserves Titles and backs up before state',()=>{
 const f=fixture(),before=plain(f.db),target=f.person('ThoLD'),reg=target.registries[wid],oldType=plain(reg.pageTypes.find(t=>t.typeId===threeType));
 assert.equal(f.setupThreeSubjectsPage(),1);const after=target.registries[wid],page=after.pages.find(p=>p.pageId===newThreePage),type=after.pageTypes.find(t=>t.typeId===threeType);
 assert.equal(page.name,'Gia Sư Vuihoc - Giải Pháp Giúp Con C1 C2 Giỏi Toàn Diện');assert.deepEqual(plain(page.pageTypeIds),[threeType]);assert.equal(type.defaultPageId,newThreePage);assert.equal(type.messTitle,oldType.messTitle);assert(!after.pages.some(p=>p.pageId===oldThreePage));
 assert.deepEqual(plain(target.pilotThoGsThreeSubjectsPageV1.before.registry),before.users.find(u=>u.id==='ThoLD').registries[wid]);
 for(const u of before.users)if(u.id!=='ThoLD')assert.deepEqual(plain(f.person(u.id)),u);
 for(const k of ['config','draft','master','workflows','templates','messSetupByWarehouseV1','defaultKho','sources'])assert.deepEqual(plain(target[k]??null),before.users.find(u=>u.id==='ThoLD')[k]??null,k);
 for(const w of ['thcs','moet'])assert.deepEqual(plain(target.registries[w]),before.users.find(u=>u.id==='ThoLD').registries[w]);
 assert.deepEqual(plain(f.db.scopes),before.scopes);assert.deepEqual(plain(f.db.reports),before.reports);
 type.defaultPageId='later deliberate choice';const snapshot=JSON.stringify(f.db);assert.equal(f.setupThreeSubjectsPage(),0);assert.equal(JSON.stringify(f.db),snapshot);
});
test('an existing replacement Page retains its other type memberships, custom name and aliases; old Page retains unrelated roles',()=>{
 const f=fixture(),target=f.person('ThoLD'),reg=target.registries[wid],other=reg.pageTypes.find(t=>t.typeId!==threeType).typeId;
 reg.pages.push({pageId:newThreePage,name:'Deliberate local name',aliases:['my alias'],pageTypeId:other,pageTypeIds:[other],isActive:false});
 const old=reg.pages.find(p=>p.pageId===oldThreePage);old.pageTypeIds.push(other);
 f.setupThreeSubjectsPage();const page=target.registries[wid].pages.find(p=>p.pageId===newThreePage),retained=target.registries[wid].pages.find(p=>p.pageId===oldThreePage);
 assert.equal(page.name,'Deliberate local name');assert.deepEqual(plain(page.aliases),['my alias']);assert.deepEqual(plain(page.pageTypeIds),[other,threeType]);assert.equal(page.isActive,true);assert.deepEqual(plain(retained.pageTypeIds),[other]);assert.equal(retained.pageTypeId,other);
});
test('existing registry drafts get the same Page correction without dropping unrelated draft edits',()=>{
 const f=fixture(),target=f.person('ThoLD');target.registryDrafts[wid]=structuredClone(target.registries[wid]);target.registryDrafts[wid].pageTypes[1].messTitle='Draft title kept';target.registryDrafts.other={untouched:true};
 const before=plain(target.registryDrafts[wid]);f.setupThreeSubjectsPage();assert.equal(target.registryDrafts[wid].pageTypes[1].messTitle,'Draft title kept');assert.equal(target.registryDrafts[wid].pageTypes.find(t=>t.typeId===threeType).defaultPageId,newThreePage);assert.deepEqual(plain(target.registryDrafts.other),{untouched:true});assert.deepEqual(plain(target.pilotThoGsThreeSubjectsPageV1.before.registryDraft),before);
});
test('saved old three-subject selections and explicit export Page IDs move with backups; other choices and fields do not change',()=>{
 const f=fixture();f.scope();const work=f.workspace(),other=f.registry().pageTypes.find(t=>t.typeId!==threeType).typeId;
 work.overrides={a:{pageId:oldThreePage,pageTypeId:threeType,selected:true,body:'Keep'},b:{pageId:oldThreePage},c:{pageId:oldThreePage,pageTypeId:other},d:{pageId:'55555555555',pageTypeId:threeType}};
 work.buildEdits={a:{'Link Object ID':'o:'+oldThreePage,Title:'Keep title'},b:{'Link Object ID':oldThreePage},c:{'Link Object ID':'o:'+oldThreePage},d:{'Link Object ID':'o:55555555555'}};
 const before=plain(work);f.setupThreeSubjectsPage();assert.equal(work.overrides.a.pageId,newThreePage);assert.equal(work.overrides.b.pageId,newThreePage);assert.deepEqual(plain(work.overrides.c),before.overrides.c);assert.deepEqual(plain(work.overrides.d),before.overrides.d);
 assert.equal(work.buildEdits.a['Link Object ID'],'o:'+newThreePage);assert.equal(work.buildEdits.a.Title,'Keep title');assert.equal(work.buildEdits.b['Link Object ID'],newThreePage);assert.deepEqual(plain(work.buildEdits.c),before.buildEdits.c);assert.deepEqual(plain(work.buildEdits.d),before.buildEdits.d);
 const backed=f.person('ThoLD').pilotThoGsThreeSubjectsPageV1.before;assert.deepEqual(plain(backed.overrides.a),before.overrides.a);assert.deepEqual(plain(backed.buildEdits.a),{'Link Object ID':'o:'+oldThreePage});
});
test('real Daily and export select the replacement Page for Page 3 mon, changing only the Page ID in an existing row',()=>{
 const f=fixture();const {work}=daily(f),before=f.buildData();assert.equal(before.ready,true,before.errors.join(' | '));f.setupThreeSubjectsPage();const after=f.buildData();assert.equal(after.ready,true,after.errors.join(' | '));
 assert.equal(after.rows[0]['Link Object ID'].replace(/^o:/,''),newThreePage);assert(after.rows[0]['Campaign Name'].includes('_*THOLD*_'));
 for(const field of before.headers)if(field!=='Link Object ID')assert.equal(after.rows[0][field],before.rows[0][field],field);
 assert.deepEqual(plain(after.headers),plain(before.headers));
 work.overrides={};const row=f.compute()[0];assert.equal(row.pageSelection.pageId,newThreePage);assert.equal(row.pageSelection.pageTypeId,threeType);assert.equal(f.buildData().ready,true);
});
test('Page replacement preserves every welcome preset byte and inherits only the old assignment when the new Page is unassigned',()=>{
 const f=fixture(),target=f.person('ThoLD'),welcome=target.messWelcomeByWarehouseV1[wid],before=plain(welcome);f.setupThreeSubjectsPage();assert.deepEqual(plain(welcome.presets),before.presets);assert.equal(welcome.assignments[newThreePage],before.assignments[oldThreePage]);assert(!Object.hasOwn(welcome.assignments,oldThreePage));
 const second=fixture(),w=second.person('ThoLD').messWelcomeByWarehouseV1[wid];w.presets.push({id:'custom',name:'My own',raw:'keep byte-for-byte',mode:'custom',revision:2});w.assignments[newThreePage]='custom';second.setupThreeSubjectsPage();assert.equal(w.assignments[newThreePage],'custom');assert.equal(w.presets.at(-1).raw,'keep byte-for-byte');
});
test('missing profile or ambiguous/missing target type delays the correction without partial writes; startup runs after GS initialization',()=>{
 const f=fixture({migrate:false}),before=JSON.stringify(f.db);assert.equal(f.setupThreeSubjectsPage(),0);assert.equal(JSON.stringify(f.db),before);
 f.init();const target=f.person('ThoLD');target.registries[wid].pageTypes=target.registries[wid].pageTypes.filter(t=>t.typeId!==threeType);const missing=JSON.stringify(f.db);assert.equal(f.setupThreeSubjectsPage(),0);assert.equal(JSON.stringify(f.db),missing);
 assert(app.includes('+pilotInitThoGs()+pilotSetupThoThreeSubjectsPage();'));
});
