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
 const element={addEventListener(){},classList:{toggle(){},remove(){},add(){}},style:{setProperty(){}},dataset:{},querySelector(){return null;},querySelectorAll(){return [];},getBoundingClientRect(){return {width:1000};},showModal(){},close(){},focus(){},textContent:'',innerHTML:''};
 const document={getElementById:id=>id==='seed'?{textContent:seed}:element,querySelector:()=>element,querySelectorAll:()=>[],addEventListener(){},documentElement:element,body:element,createElement:()=>({innerHTML:'',content:{querySelectorAll:()=>[],querySelector:()=>null}})};
 const context=vm.createContext({document,window:{addEventListener(){},SieuGoogleBackend:{clientId:''}},structuredClone,crypto:{randomUUID},console,URL,Blob,TextEncoder,TextDecoder,performance,setTimeout:()=>1,clearTimeout(){},requestAnimationFrame:()=>{},location:{hash:'',pathname:'/',search:''},history:{replaceState(){}},matchMedia:()=>({matches:false})});
 let code=raw.replace(/^\(async\(\)=>\{await (?:window\.SieuGoogleBackend\.ready;await )?initDisk\(\);.*$/m,'');
 const expose=`render=()=>{};db=blankDB();window.testApp={get db(){return db;},init:()=>${generated?'pilotInitThoGs()':'0'},setupThreeSubjectsPage:()=>${generated?'pilotSetupThoThreeSubjectsPage()':'0'},initTypeWelcome:()=>${generated?'pilotInitThoGsTypeWelcome()':'0'},cleanupPages:()=>${generated?'pilotRepairThoGsPageExpansion()':'0'},approvedConfig:()=>${generated?'pilotApplyThoGsApprovedConfig()':'0'},repairGsTv:()=>${generated?'pilotRepairHuyenGsTvBudget()':'0'},repairGsTvStrategy:()=>${generated?'pilotRepairHuyenGsTvNormalStrategy()':'0'},welcomeState:()=>${generated?'messWelcomeState()':'null'},welcomeScope:()=>${generated?'messWelcomeScope()':'null'},welcomeApply:(x)=>${generated?'messWelcomeApply(x)':'x'},welcomeResolve:(x)=>${generated?'thoGsWelcomeResolve(x)':'null'},welcomeAssign:(...x)=>${generated?'thoGsWelcomeAssign(...x)':'null'},welcomeCommit:(x)=>${generated?'messWelcomeCommit(x)':'null'},welcomeView:()=>${generated?'messWelcomeView()':'null'},welcomePreviewRow:(...x)=>${generated?'thoGsWelcomePreviewRow(...x)':'null'},buildView:()=>buildView(),setModalCapture:fn=>{openModal=fn;},silenceDownload:()=>{download=()=>{};notice=()=>{};},replaceDb:value=>{db=clone(value);},repair:()=>{applyBundledConfigFixes();${generated?'pilotRepairMyCdWebsiteConfig();pilotRepairMyCdWebsiteExportsV2();pilotRepairHuyenMessConfig();messWelcomeInitAll();pilotRepairHuyenMessTargeting();':''}},buildData:()=>buildData(),compute:()=>compute(),workspace,configDraft,perform:(...a)=>perform(...a),rawOwner:user,config:()=>${generated?'pilotScopedConfig()':'user().config'},setup:()=>${generated?'pilotThoGsSetup()':'null'},sheetSyncConfig,registry,normalizedFive,scaleData,scaleView:()=>scaleView(),validateCampaign:(...a)=>pilotValidateMessCampaignScale(...a),performCore:(...a)=>performCore(...a),validateGroup:(...a)=>pilotValidateMessGroupScale(...a),setScaleQuery:value=>{ui.scaleQuery=value;},exportXlsx,workflowDraft:()=>roots().workflow};`;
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
 assert(app.includes('+pilotInitThoGs()+pilotSetupThoThreeSubjectsPage()+pilotInitThoGsTypeWelcome()+pilotApplyThoGsApprovedConfig()+pilotRepairHuyenGsTvBudget()+pilotRepairHuyenGsTvNormalStrategy();'));
});

const welcomePolicy=JSON.parse(readFileSync(new URL('../tho-gs-welcome-policy.json',import.meta.url),'utf8'));
function typeWelcomeFixture({assignNewType=false}={}){
 const f=fixture();f.setupThreeSubjectsPage();f.initTypeWelcome();f.cleanupPages();f.scope();
 // Model an explicit later choice in the existing Page editor, never an inferred mapping.
 if(assignNewType)f.registry().pages.find(page=>page.pageId==='621803714346488').pageTypeIds.push(welcomePolicy.types.find(type=>type.new).typeId);
 return f;
}
function welcomeRows(f,keys=welcomePolicy.types.filter(type=>f.registry().pages.some(page=>page.isActive&&page.pageTypeIds.includes(type.typeId))).map(type=>type.key),samePage){
 f.scope();const reg=f.registry(),state=f.welcomeState(),work=f.workspace();Object.assign(work,{buildDate:'2026-12-09',dailyPaste:'',fiveRows:[],overrides:{},buildEdits:{}});
 const items=keys.map((key,i)=>{
  const definition=welcomePolicy.types.find(type=>type.key===key),type=reg.pageTypes.find(type=>type.typeId===definition.typeId),page=samePage?reg.pages.find(page=>page.pageId===samePage):reg.pages.find(page=>page.isActive&&page.pageTypeIds.includes(type.typeId));
  const mix='TO'+(2800+i)+'ANV'+(600+i),content='TO'+(2800+i);work.dailyPaste+=(i?'\n':'')+'09/12\t'+mix;work.fiveRows.push([content,'ANV'+(600+i),'Synthetic caption '+i,type.name,mix]);work.overrides[i+'|'+mix]={pageId:page.pageId,pageTypeId:type.typeId};
  return {key,type,page,mix,preset:state.presets.find(preset=>preset.id===state.typeAssignments[type.typeId])};
 });return {items,work};
}
test('approved text policy preserves 91 percent, source greetings and all three buttons; examples use a name variable',()=>{
 assert.equal(welcomePolicy.presets.length,4);for(const preset of welcomePolicy.presets){assert.equal(preset.buttons.length,3);assert(!preset.greeting.includes('ĐôLa'));assert(preset.greeting.includes('{{user_first_name}}'));assert(!preset.greeting.includes('Câu hỏi và câu trả lời'));}
 const math=welcomePolicy.presets.find(preset=>preset.key==='math');assert(math.greeting.includes('hơn 91% phụ huynh Việt Nam tin tưởng và lựa chọn'));assert.equal(welcomePolicy.presets.find(preset=>preset.key==='three').buttons[2],'Khóa gia sư Tiếng Anh');
});
test('welcome migration adds four editable presets and five type assignments only to Tho GS, with a complete one-time backup',()=>{
 const f=fixture();f.setupThreeSubjectsPage();const before=plain(f.db),person=f.person('ThoLD'),old=plain(person.messWelcomeByWarehouseV1[wid]);assert.equal(f.initTypeWelcome(),1);f.scope();const welcome=f.welcomeState();assert.equal(welcome.assignmentMode,'PAGE_TYPE');assert.equal(welcome.presets.length,old.presets.length+4);
 assert.deepEqual(plain(welcome.presets.slice(0,old.presets.length)),old.presets);assert.deepEqual(plain(welcome.assignments),old.assignments);assert.equal(Object.keys(welcome.typeAssignments).length,5);
 for(const u of before.users)if(u.id!=='ThoLD')assert.deepEqual(plain(f.person(u.id)),u);
 const prior=before.users.find(u=>u.id==='ThoLD');for(const k of ['config','draft','master','workflows','templates','messSetupByWarehouseV1','defaultKho','sources'])assert.deepEqual(plain(person[k]??null),prior[k]??null,k);
 for(const w of ['thcs','moet'])assert.deepEqual(plain(person.registries[w]),prior.registries[w]);assert.deepEqual(plain(f.db.scopes),before.scopes);assert.deepEqual(plain(f.db.reports),before.reports);
 assert.deepEqual(plain(person.pilotThoGsTypeWelcomeV1.before.welcome),old);assert.deepEqual(plain(person.pilotThoGsTypeWelcomeV1.before.registry),prior.registries[wid]);
 for(const type of welcomePolicy.types){const id=welcome.typeAssignments[type.typeId];const preset=welcome.presets.find(preset=>preset.id===id);const document=JSON.parse(preset.raw),parsed=f.context.window.SieuOffline.core;assert(!('template_id' in document));assert(!('template_version'in document));assert.equal(document.text_format.message.ice_breakers.length,3);assert.equal(document.user_edit,true);}
});
test('welcome setup preserves exactly the three Huyen-based Pages and their original memberships; new template type has no inferred Page',()=>{
 const f=fixture();f.setupThreeSubjectsPage();const person=f.person('ThoLD'),before=plain(person.registries[wid]);person.registryDrafts[wid]=structuredClone(person.registries[wid]);person.registryDrafts[wid].pageTypes[0].messTitle='Keep draft title';f.initTypeWelcome();const after=person.registries[wid],newType=welcomePolicy.types.find(type=>type.new);
 assert.deepEqual(plain(after.pages),before.pages);assert.equal(after.pages.length,3);
 assert.deepEqual(plain(person.registryDrafts[wid].pages),before.pages);
 for(const type of before.pageTypes)assert.deepEqual(plain(after.pageTypes.find(t=>t.typeId===type.typeId)),type);
 assert(!after.pages.some(page=>page.pageTypeIds.includes(newType.typeId)));
 assert(after.pageTypes.some(type=>type.typeId===newType.typeId));assert.equal(person.registryDrafts[wid].pageTypes[0].messTitle,'Keep draft title');
 assert.equal(person.pilotThoGsTypeWelcomeV1.pageRegistryPolicy,'PRESERVE_EXISTING');
});
test('a drafted new type keeps its ID and draft edits when the approved type is introduced',()=>{
 const f=fixture();f.setupThreeSubjectsPage();const person=f.person('ThoLD'),reg=person.registries[wid];person.registryDrafts[wid]=structuredClone(reg);person.registryDrafts[wid].pageTypes.push({typeId:'my-drafted-type',name:'Page Toán - KHTN 1 kèm 1',code:'DRAFTTYPE',aliases:[],isActive:true,messTitle:'Draft-only title',defaultPageId:null});
 f.initTypeWelcome();const current=person.registries[wid].pageTypes.find(t=>t.typeId==='my-drafted-type');assert(current);assert.equal(person.registryDrafts[wid].pageTypes.find(t=>t.typeId==='my-drafted-type').messTitle,'Draft-only title');assert(!person.registries[wid].pageTypes.some(t=>t.typeId==='b70a5ec5-b6bc-4d44-aeea-7128c6df1bb1'));
});
test('real Daily to Build selects the four exact greetings/questions by confirmed type and preserves source caption/Title/media',()=>{
 const f=typeWelcomeFixture({assignNewType:true}),{items}=welcomeRows(f),build=f.buildData();assert.equal(build.ready,true,build.errors.join('\n'));assert.equal(build.rows.length,5);
 for(const [i,item]of items.entries()){
  const row=build.rows[i],document=JSON.parse(row['Page Welcome Message']),source=welcomePolicy.presets.find(preset=>preset.key===welcomePolicy.types.find(type=>type.key===item.key).preset);
  assert.equal(document.text_format.message.text,source.greeting,item.key);assert.deepEqual(plain(document.text_format.message.ice_breakers.map(b=>b.title)),source.buttons);assert.equal(row.Title,item.type.messTitle);assert.equal(row.Body,'Synthetic caption '+i);assert.equal(row['Link Object ID'].replace(/^o:/,''),item.page.pageId);assert(row['Campaign Name'].includes('_*THOLD*_'));assert.equal(build.welcomeDiagnostics[i].pageTypeId,item.type.typeId);
 }
 assert.equal(build.rows[0]['Page Welcome Message'],build.rows[1]['Page Welcome Message']);assert(build.rows[3]['Page Welcome Message'].includes('91%'));
});
test('the same Facebook Page produces different greetings for each selected Page type; Page assignments cannot override type choices',()=>{
 const f=typeWelcomeFixture(),reg=f.registry(),page=reg.pages.find(p=>p.pageId===newThreePage),keys=['three','one','math'];for(const key of keys){const type=welcomePolicy.types.find(type=>type.key===key);if(!page.pageTypeIds.includes(type.typeId))page.pageTypeIds.push(type.typeId);}
 const {items}=welcomeRows(f,keys,newThreePage);f.welcomeState().assignments[newThreePage]='original';const build=f.buildData();assert.equal(build.ready,true,build.errors.join('\n'));assert.equal(new Set(build.rows.map(row=>row['Page Welcome Message'])).size,3);
 for(const [i,item]of items.entries())assert.equal(JSON.parse(build.rows[i]['Page Welcome Message']).text_format.message.text,welcomePolicy.presets.find(preset=>preset.key===item.key).greeting);
});
for(const fault of ['no-type','wrong-membership','disabled-type','disabled-page','missing-preset','invalid-json','two-buttons'])test('invalid welcome routing blocks export without falling back to a Page/default preset: '+fault,()=>{
 const f=typeWelcomeFixture(),{items}=welcomeRows(f,['three']),item=items[0],state=f.welcomeState(),selection={pageId:item.page.pageId,pageTypeId:item.type.typeId};
 if(fault==='no-type')delete selection.pageTypeId;
 if(fault==='wrong-membership')selection.pageId='105136344184283';
 if(fault==='disabled-type')item.type.isActive=false;
 if(fault==='disabled-page')item.page.isActive=false;
 if(fault==='missing-preset')state.typeAssignments[item.type.typeId]='';
 if(fault==='invalid-json')item.preset.raw='{}';
 if(fault==='two-buttons'){const doc=JSON.parse(item.preset.raw);doc.text_format.message.ice_breakers.pop();item.preset.raw=JSON.stringify(doc);}
 const result=f.welcomeApply({rows:[{'Page Welcome Message':'old fallback must not be previewed'}],items:[{pageSelection:selection}],headers:['Page Welcome Message'],errors:[],warnings:[],ready:true});
 assert.equal(result.ready,false);assert(result.errors.length);assert.equal(result.welcomeDiagnostics.length,0);assert(!f.welcomePreviewRow(result,0).includes('old fallback'));
});
test('shared preset edits update both 3-subject types; used presets cannot be deleted and editor retains the three-button requirement',async()=>{
 const f=typeWelcomeFixture(),{items}=welcomeRows(f,['three','common']),preset=items[0].preset,doc=JSON.parse(preset.raw),buttons=doc.text_format.message.ice_breakers.map(b=>b.title),scope=f.welcomeScope();
 f.welcomeCommit({scope,id:preset.id,revision:preset.revision,name:preset.name,greeting:'Chào mới {{user_first_name}}',buttons:buttons.join('\n'),raw:preset.raw});const build=f.buildData();assert.equal(build.ready,true,build.errors.join('\n'));for(const row of build.rows)assert.equal(JSON.parse(row['Page Welcome Message']).text_format.message.text,'Chào mới {{user_first_name}}');
 await assert.rejects(f.perform('mess-welcome-remove',{id:preset.id}),/đang được gán cho loại Page/);assert.throws(()=>f.welcomeCommit({scope,id:preset.id,revision:preset.revision,name:preset.name,greeting:'Chào',buttons:'One\nTwo',raw:preset.raw}),/đúng ba/);
});
test('type assignments save immediately, survive JSON reload/idempotent initialization and guard stale scope changes',()=>{
 const f=typeWelcomeFixture(),scope=f.welcomeScope(),state=f.welcomeState(),three=welcomePolicy.types.find(t=>t.key==='three'),math=welcomePolicy.types.find(t=>t.key==='math'),chosen=state.typeAssignments[math.typeId];
 f.welcomeAssign(three.typeId,chosen,scope);const saved=plain(f.db);assert.equal(f.initTypeWelcome(),0);assert.deepEqual(plain(f.db),saved);
 const reloaded=fixture();reloaded.api.replaceDb(saved);assert.equal(reloaded.api.initTypeWelcome(),0);assert.equal(reloaded.api.welcomeState().typeAssignments[three.typeId],chosen);
 f.scope('Mynnh',wid,'MESS');assert.throws(()=>f.welcomeAssign(three.typeId,chosen,scope),/Hồ sơ hoặc Kho đã đổi/);
});
test('preset ID collisions preserve prior custom messages and produce separate seeded presets',()=>{
 const f=fixture();f.setupThreeSubjectsPage();const state=f.person('ThoLD').messWelcomeByWarehouseV1[wid],id='tho-gs-welcome-20261209-three';state.presets.push({id,name:'Existing user message',raw:'keep',mode:'custom',revision:7});f.initTypeWelcome();f.scope();assert.equal(f.welcomeState().presets.find(p=>p.id===id).raw,'keep');assert.equal(f.welcomeState().typeAssignments[threeType],id+'-1');
});
test('configuration and export preview expose the same greeting/three buttons, with safe rendering and scope guards',async()=>{
 const f=typeWelcomeFixture();welcomeRows(f,['math']);const html=f.welcomeView();assert(html.includes('Gán mẫu theo loại Page'));assert(!html.includes('data-mess-welcome-page='));assert(html.includes('data-tho-welcome-type='));assert(html.includes('91%'));
 const buildHtml=f.api.buildView();assert.equal((buildHtml.match(/data-action="tho-gs-welcome-preview"/g)||[]).length,1);const captured=[];f.api.setModalCapture((...args)=>captured.push(args));await f.perform('tho-gs-welcome-preview',{scope:f.welcomeScope()});assert(captured[0][1].includes('91%'));assert(captured[0][1].includes('[Tên khách]'));assert(!captured[0][1].includes('ĐôLa'));assert(captured[0][1].includes('Đăng ký kiểm tra học lực miễn phí'));
 const build=f.buildData(),preview=f.welcomePreviewRow(build,0);assert(preview.includes('GS Toán tổng quát'));assert(preview.includes('91%'));const scope=f.welcomeScope();f.scope('ThoLD','moet','MESS');await assert.rejects(f.perform('tho-gs-welcome-preview',{scope}),/Hồ sơ hoặc Kho đã đổi/);
});
test('all unrelated profiles/scopes retain exact welcome configuration UI and build outputs after the migration',()=>{
 for(const [uid,w,ch]of [['Mynnh',wid,'MESS'],['Huyenbtt',wid,'MESS'],['ThoLD','moet','MESS'],['ThoLD','thcs','CD']]){
  const f=fixture();f.setupThreeSubjectsPage();f.scope(uid,w,ch);const before=JSON.stringify(f.buildData()),view=ch==='MESS'?f.welcomeView():null,person=plain(f.person(uid));f.initTypeWelcome();assert.equal(JSON.stringify(f.buildData()),before,[uid,w,ch].join('/'));if(ch==='MESS')assert.equal(f.welcomeView(),view);if(uid!=='ThoLD')assert.deepEqual(plain(f.person(uid)),person);
 }
});
test('actual XLSX serialization roundtrips all five typed messages including the approved 91 percent wording and name token',{timeout:10000},async()=>{
 const f=typeWelcomeFixture({assignNewType:true});welcomeRows(f);const result=f.buildData();assert.equal(result.ready,true,result.errors.join('\n'));
 const vendor=scripts.find(script=>/\bid="vendor"/.test(script[1]))[2],ExcelJS=new Function('module','exports','setTimeout','clearTimeout',vendor+'\nreturn module.exports;')({exports:{}},{},setTimeout,clearTimeout);
 const exporterSource=app.match(/^async function exportXlsx\(.*$/m)[0];
 const exporter=new Function('C','ExcelJS','capture','guard','download','notice',exporterSource+';return exportXlsx;')(f.context.window.SieuOffline.core,ExcelJS,()=> 'scope',()=>{},()=>{},()=>{});
 const bytes=await exporter(plain(result.headers),plain(result.rows),'gs-welcome.xlsx'),book=new ExcelJS.Workbook();await book.xlsx.load(bytes);const sheet=book.worksheets[0],headers=sheet.getRow(1).values.slice(1),column=headers.indexOf('Page Welcome Message')+1;
 for(let i=0;i<result.rows.length;i++){const raw=sheet.getCell(i+2,column).value;assert.equal(raw,result.rows[i]['Page Welcome Message']);const doc=JSON.parse(raw);assert.equal(doc.text_format.message.ice_breakers.length,3);assert(doc.text_format.message.text.includes('{{user_first_name}}'));}
 assert(sheet.getCell(5,column).value.includes('91%'));
});

test('enabling typed welcomes changes only Page Welcome Message in an existing real Build row',()=>{
 const f=fixture();f.setupThreeSubjectsPage();daily(f);const before=f.buildData();assert.equal(before.ready,true,before.errors.join('\n'));f.initTypeWelcome();const after=f.buildData();assert.equal(after.ready,true,after.errors.join('\n'));assert.notEqual(after.rows[0]['Page Welcome Message'],before.rows[0]['Page Welcome Message']);
 assert.deepEqual(plain(after.headers),plain(before.headers));for(const field of before.headers)if(field!=='Page Welcome Message')assert.equal(after.rows[0][field],before.rows[0][field],field);
});
test('ambiguous custom new types delay welcome initialization without modifying another scope or partial configuration',()=>{
 const f=fixture();f.setupThreeSubjectsPage();const person=f.person('ThoLD');person.registries[wid].pageTypes.push(...['one','two'].map(typeId=>({typeId,name:'Page Toán - KHTN 1 kèm 1',aliases:[],isActive:true})));const before=JSON.stringify(f.db);assert.equal(f.initTypeWelcome(),0);assert.equal(JSON.stringify(f.db),before);
});


// Reconstruct the persisted state written by the first shipped welcome initializer.
function legacyPageExpansionFixture(){
 const f=fixture();f.setupThreeSubjectsPage();const person=f.person('ThoLD');
 person.registryDrafts[wid]=structuredClone(person.registries[wid]);person.registryDrafts[wid].pageTypes[0].messTitle='Keep draft Title';
 f.initTypeWelcome();delete person.pilotThoGsTypeWelcomeV1.pageRegistryPolicy;
 const id=welcomePolicy.types.find(type=>type.new).typeId;
 for(const reg of [person.registries[wid],person.registryDrafts[wid]])for(const pageId of ['107782810582724',newThreePage,'621803714346488','175059809334230']){
  let page=reg.pages.find(page=>page.pageId===pageId);
  if(page)page.pageTypeIds.push(id);
  else reg.pages.push({pageId,name:'Previously auto-added '+pageId,aliases:[],isActive:true,pageTypeId:id,pageTypeIds:[id]});
 }
 f.scope();return f;
}
test('upgrade repairs already-saved five-Page registries and drafts with backups, preserving greetings, Titles, targeting and every unrelated scope',()=>{
 const f=legacyPageExpansionFixture(),person=f.person('ThoLD'),before=plain(f.db),prior=person.pilotThoGsTypeWelcomeV1.before;
 assert.equal(person.registries[wid].pages.length,5);assert.equal(f.cleanupPages(),1);
 assert.deepEqual(plain(person.registries[wid].pages),plain(prior.registry.pages));
 assert.deepEqual(plain(person.registryDrafts[wid].pages),plain(prior.registryDraft.pages));
 assert.equal(person.registryDrafts[wid].pageTypes[0].messTitle,'Keep draft Title');
 assert.deepEqual(plain(person.messWelcomeByWarehouseV1[wid]),before.users.find(u=>u.id==='ThoLD').messWelcomeByWarehouseV1[wid]);
 for(const type of before.users.find(u=>u.id==='ThoLD').registries[wid].pageTypes)assert.deepEqual(plain(person.registries[wid].pageTypes.find(t=>t.typeId===type.typeId)),type);
 assert.deepEqual(plain(person.pilotThoGsPageCleanupV1.before.registry),before.users.find(u=>u.id==='ThoLD').registries[wid]);
 const permitted=new Set(['registries','registryDrafts','pilotThoGsPageCleanupV1','localVersion']);
 for(const [key,value]of Object.entries(before.users.find(u=>u.id==='ThoLD')))if(!permitted.has(key))assert.deepEqual(plain(person[key]),value,key);
 for(const warehouse of ['thcs','moet'])assert.deepEqual(plain(person.registries[warehouse]),before.users.find(u=>u.id==='ThoLD').registries[warehouse]);
 for(const user of before.users)if(user.id!=='ThoLD')assert.deepEqual(plain(f.person(user.id)),user);
 assert.deepEqual(plain(f.db.scopes),before.scopes);assert.deepEqual(plain(f.db.reports),before.reports);
});
test('cleanup clears removed Page references without silently changing a Daily row to another Page; invalid unassigned type blocks export',()=>{
 const f=legacyPageExpansionFixture(),person=f.person('ThoLD'),{items,work}=welcomeRows(f,['math-science-one'],'107782810582724'),rowId='0|'+items[0].mix;
 work.overrides[rowId].body='Keep caption edit';work.buildEdits[rowId]={'Link Object ID':'o:107782810582724',Title:'Keep custom Title','Campaign Daily Budget':'411111'};
 const otherWork=structuredClone(work);f.db.scopes['Huyenbtt|'+wid+'|MESS']=otherWork;
 const type=person.registries[wid].pageTypes.find(type=>type.typeId===items[0].type.typeId);type.defaultPageId='107782810582724';
 const welcome=person.messWelcomeByWarehouseV1[wid];welcome.assignments['107782810582724']='original';welcome.migrationConflicts={'107782810582724':{keepInBackup:true}};
 assert.equal(f.cleanupPages(),1);assert(!Object.hasOwn(work.overrides[rowId],'pageId'));assert.equal(work.overrides[rowId].pageTypeId,items[0].type.typeId);assert.equal(work.overrides[rowId].body,'Keep caption edit');
 assert(!Object.hasOwn(work.buildEdits[rowId],'Link Object ID'));assert.equal(work.buildEdits[rowId].Title,'Keep custom Title');assert.equal(work.buildEdits[rowId]['Campaign Daily Budget'],'411111');
 assert.equal(person.registries[wid].pageTypes.find(t=>t.typeId===type.typeId).defaultPageId,null);
 const build=f.buildData();assert.equal(build.ready,false);assert(build.errors.length);assert(!build.rows.some(row=>String(row['Link Object ID']).includes('107782810582724')));
 assert.deepEqual(plain(f.db.scopes['Huyenbtt|'+wid+'|MESS']),plain(otherWork));assert(person.pilotThoGsPageCleanupV1.before.overrides[rowId].pageId);
 assert.equal(person.pilotThoGsPageCleanupV1.before.buildEdits[rowId]['Link Object ID'],'o:107782810582724');assert(person.pilotThoGsPageCleanupV1.before.welcome.assignments['107782810582724']);assert(!welcome.assignments['107782810582724']);
});
test('cleanup is one-time across save/reload; later explicit Page/type choices and welcome edits survive',()=>{
 const f=legacyPageExpansionFixture();f.cleanupPages();const person=f.person('ThoLD'),type=welcomePolicy.types.find(type=>type.new);
 person.registries[wid].pages[0].pageTypeIds.push(type.typeId);person.registries[wid].pages[0].aliases.push('Later deliberate alias');
 const saved=plain(f.db);assert.equal(f.cleanupPages(),0);assert.deepEqual(plain(f.db),saved);
 const reloaded=fixture();reloaded.api.replaceDb(saved);assert.equal(reloaded.api.initTypeWelcome(),0);assert.equal(reloaded.api.cleanupPages(),0);assert.deepEqual(plain(reloaded.api.db),saved);
});
test('historical three-Page stage remains idempotent before the latest two-Page approval is applied',()=>{
 const f=fixture();f.setupThreeSubjectsPage();f.initTypeWelcome();assert.equal(f.cleanupPages(),1);f.scope();
 assert.deepEqual(plain(f.registry().pages.map(page=>page.pageId)),['105136344184283','621803714346488',newThreePage]);
 assert.deepEqual(plain(f.registry().pages.map(page=>page.pageTypeIds.length)),[2,1,1]);
 const saved=JSON.stringify(f.db);assert.equal(f.init()+f.setupThreeSubjectsPage()+f.initTypeWelcome()+f.cleanupPages(),0);assert.equal(JSON.stringify(f.db),saved);
 assert(app.includes('+pilotInitThoGs()+pilotSetupThoThreeSubjectsPage()+pilotInitThoGsTypeWelcome()+pilotApplyThoGsApprovedConfig()+pilotRepairHuyenGsTvBudget()+pilotRepairHuyenGsTvNormalStrategy();'));
});
test('corrected Daily to Build keeps original fields and greetings for all four Huyen-based types and emits only retained Page IDs',()=>{
 const f=legacyPageExpansionFixture();welcomeRows(f,['three','common','one','math']);const before=f.buildData();assert.equal(before.ready,true,before.errors.join(' | '));
 f.cleanupPages();const after=f.buildData();assert.equal(after.ready,true,after.errors.join(' | '));assert.deepEqual(plain(after.rows),plain(before.rows));assert.deepEqual(plain(after.headers),plain(before.headers));
 for(const row of after.rows)assert(['105136344184283','621803714346488',newThreePage].includes(String(row['Link Object ID']).replace(/^o:/,'')));
});
test('uninitialized or incomplete GS state delays cleanup without any partial mutation',()=>{
 const f=fixture({migrate:false}),before=JSON.stringify(f.db);assert.equal(f.cleanupPages(),0);assert.equal(JSON.stringify(f.db),before);
 const legacy=legacyPageExpansionFixture();legacy.person('ThoLD').registries[wid].pages=legacy.person('ThoLD').registries[wid].pages.filter(page=>page.pageId!==newThreePage);const missing=JSON.stringify(legacy.db);assert.equal(legacy.cleanupPages(),0);assert.equal(JSON.stringify(legacy.db),missing);
});


const approvedGeneralPage='728323133706364',approvedMathPage='107782810582724',exclusionColumn='Excluded Custom Audiences';
function approvedGsFixture(){const f=fixture();f.setupThreeSubjectsPage();f.initTypeWelcome();f.approvedConfig();f.scope();return f;}
function exclusionField(payload){return payload.fields.find(field=>field.columnName===exclusionColumn);}
test('latest approved setup uses exactly two Pages and five explicit type mappings, with no excluded audiences inherited from Huyen',()=>{
 const f=fixture();f.setupThreeSubjectsPage();f.initTypeWelcome();const before=plain(f.db),person=f.person('ThoLD');assert.equal(f.approvedConfig(),1);f.scope();const reg=f.registry();
 assert.deepEqual(plain(reg.pages.map(page=>page.pageId)),[approvedGeneralPage,approvedMathPage]);
 const memberships=Object.fromEntries(reg.pages.map(page=>[page.pageId,plain(page.pageTypeIds)]));
 assert.deepEqual(memberships[approvedGeneralPage],welcomePolicy.types.filter(type=>['three','common','one'].includes(type.key)).map(type=>type.typeId));
 assert.deepEqual(memberships[approvedMathPage],['math','one','math-science-one'].map(key=>welcomePolicy.types.find(type=>type.key===key).typeId));
 assert(reg.pages.every(page=>page.isActive));
 for(const definition of welcomePolicy.types){const type=reg.pageTypes.find(type=>type.typeId===definition.typeId);assert.equal(type.defaultPageId,definition.key==='one'?null:['three','common'].includes(definition.key)?approvedGeneralPage:approvedMathPage);}
 const field=exclusionField(person.templates[sk].payload);assert.equal(field.fixedValue,'');assert.equal(field.source,'FIXED');assert.equal(field.enabled,true);assert.equal(field.archived,false);
 assert.deepEqual(plain(person.messWelcomeByWarehouseV1[wid]),before.users.find(user=>user.id==='ThoLD').messWelcomeByWarehouseV1[wid]);
 for(const type of before.users.find(user=>user.id==='ThoLD').registries[wid].pageTypes)assert.equal(reg.pageTypes.find(t=>t.typeId===type.typeId).messTitle,type.messTitle);
 assert.deepEqual(plain(person.pilotThoGsApprovedConfigV1.before.active),before.users.find(user=>user.id==='ThoLD').templates[sk]);
});
test('two-Page upgrade works from both older three-Page and expanded five-Page setups without resetting any unrelated profile or workspace',()=>{
 for(const expanded of [false,true]){
  const f=expanded?legacyPageExpansionFixture():typeWelcomeFixture(),person=f.person('ThoLD'),before=plain(f.db);assert.equal(f.approvedConfig(),1);
  assert.deepEqual(plain(person.registries[wid].pages.map(page=>page.pageId)),[approvedGeneralPage,approvedMathPage]);
  for(const original of before.users)if(original.id!=='ThoLD')assert.deepEqual(plain(f.person(original.id)),original);
  const previous=before.users.find(user=>user.id==='ThoLD'),allowed=new Set(['registries','registryDrafts','templates','templateDrafts','templateTests','pilotThoGsApprovedConfigV1','localVersion']);
  for(const [key,value]of Object.entries(previous))if(!allowed.has(key))assert.deepEqual(plain(person[key]),value,key);
  for(const warehouse of ['thcs','moet'])assert.deepEqual(plain(person.registries[warehouse]),previous.registries[warehouse]);
  for(const scope of Object.keys(previous.templates))if(scope!==sk)assert.deepEqual(plain(person.templates[scope]),previous.templates[scope]);
  assert.deepEqual(plain(f.db.scopes),before.scopes);assert.deepEqual(plain(f.db.reports),before.reports);
 }
});
test('user two-Page setup keeps existing Page names and aliases; draft Titles and every unrelated template field survive correction',()=>{
 const f=typeWelcomeFixture(),person=f.person('ThoLD'),newType=welcomePolicy.types.find(type=>type.new);
 person.registries[wid].pages=person.registries[wid].pages.filter(page=>page.pageId===approvedGeneralPage);
 person.registries[wid].pages.push({pageId:approvedMathPage,name:'My edited label',aliases:['User alias'],isActive:true,pageTypeId:newType.typeId,pageTypeIds:[newType.typeId]});
 person.registryDrafts[wid]=structuredClone(person.registries[wid]);person.registryDrafts[wid].pageTypes[0].messTitle='Keep draft Title';
 person.templateDrafts[sk]=structuredClone(person.templates[sk].payload);const draft=person.templateDrafts[sk],field=exclusionField(draft);Object.assign(field,{source:'EXPRESSION',formula:'old formula',fallbackValue:'old exclusions',enabled:false,archived:true});
 draft.fields.find(field=>field.columnName==='Age Min').fixedValue='29';const originalFields=plain(draft.fields.filter(field=>field.columnName!==exclusionColumn));person.templateTests[sk]={oldReceipt:true};
 f.approvedConfig();const page=person.registries[wid].pages.find(page=>page.pageId===approvedMathPage);assert.equal(page.name,'My edited label');assert.deepEqual(plain(page.aliases),['User alias']);
 assert.equal(person.registryDrafts[wid].pageTypes[0].messTitle,'Keep draft Title');assert.deepEqual(plain(person.templateDrafts[sk].fields.filter(field=>field.columnName!==exclusionColumn)),originalFields);
 const cleared=exclusionField(person.templateDrafts[sk]);assert.equal(cleared.fixedValue,'');assert.equal(cleared.source,'FIXED');assert(!Object.hasOwn(cleared,'formula'));assert(!Object.hasOwn(cleared,'fallbackValue'));assert.equal(cleared.enabled,true);assert.equal(cleared.archived,false);assert(!person.templateTests[sk]);
 assert.equal(person.pilotThoGsApprovedConfigV1.before.templateTest.oldReceipt,true);
});
test('migration preserves valid current choices, moves removed Pages only for unambiguous types, and leaves Toan one-to-one for explicit selection',()=>{
 const f=typeWelcomeFixture(),person=f.person('ThoLD'),work=f.workspace(),typeId=key=>welcomePolicy.types.find(type=>type.key===key).typeId;
 work.overrides={common:{pageId:'621803714346488',pageTypeId:typeId('common')},math:{pageId:'105136344184283',pageTypeId:typeId('math')},one:{pageId:'105136344184283',pageTypeId:typeId('one')},newOne:{pageId:'621803714346488',pageTypeId:typeId('math-science-one')},keepGeneral:{pageId:approvedGeneralPage,pageTypeId:typeId('one')},keepMath:{pageId:approvedMathPage,pageTypeId:typeId('one')}};
 work.buildEdits={common:{'Link Object ID':'o:621803714346488',[exclusionColumn]:'old audience',Body:'Keep caption'},math:{'Link Object ID':'105136344184283',Title:'Keep Title'},one:{'Link Object ID':'o:105136344184283'},keepMath:{'Link Object ID':'o:'+approvedMathPage}};
 f.db.scopes['Mynnh|'+sk]=structuredClone(work);const unrelated=plain(f.db.scopes['Mynnh|'+sk]);f.approvedConfig();
 assert.equal(work.overrides.common.pageId,approvedGeneralPage);assert.equal(work.overrides.math.pageId,approvedMathPage);assert.equal(work.overrides.newOne.pageId,approvedMathPage);assert(!work.overrides.one.pageId);
 assert.equal(work.overrides.keepGeneral.pageId,approvedGeneralPage);assert.equal(work.overrides.keepMath.pageId,approvedMathPage);
 assert.equal(work.buildEdits.common['Link Object ID'],'o:'+approvedGeneralPage);assert.equal(work.buildEdits.math['Link Object ID'],approvedMathPage);assert(!Object.hasOwn(work.buildEdits.one,'Link Object ID'));assert.equal(work.buildEdits.common.Body,'Keep caption');assert.equal(work.buildEdits.math.Title,'Keep Title');assert(!Object.hasOwn(work.buildEdits.common,exclusionColumn));
 assert.deepEqual(plain(f.db.scopes['Mynnh|'+sk]),unrelated);assert.equal(person.pilotThoGsApprovedConfigV1.before.buildEdits.common[exclusionColumn],'old audience');
});
test('user can add exclusions later: fresh reload and all superseded migrations preserve added audiences and the two-Page choices',()=>{
 const f=approvedGsFixture(),person=f.person('ThoLD');exclusionField(person.templates[sk].payload).fixedValue='123456789012345:User added later';
 person.templateDrafts[sk]=structuredClone(person.templates[sk].payload);exclusionField(person.templateDrafts[sk]).fixedValue='999999999999999:User draft later';
 // Even if an older migration marker is absent in an imported backup, the latest approval wins.
 for(const key of ['pilotThoGsV1','pilotThoGsThreeSubjectsPageV1','pilotThoGsTypeWelcomeV1','pilotThoGsPageCleanupV1'])delete person[key];
 const saved=plain(f.db);assert.equal(f.init()+f.setupThreeSubjectsPage()+f.initTypeWelcome()+f.cleanupPages()+f.approvedConfig(),0);assert.deepEqual(plain(f.db),saved);
 const reloaded=fixture();reloaded.api.replaceDb(saved);assert.equal(reloaded.api.init()+reloaded.api.setupThreeSubjectsPage()+reloaded.api.initTypeWelcome()+reloaded.api.cleanupPages()+reloaded.api.approvedConfig(),0);assert.deepEqual(plain(reloaded.api.db),saved);
});
test('approved Daily to Build covers all 18 exported rows, including Toan one-to-one on both Pages, with all exact welcomes and no exclusions',()=>{
 const f=approvedGsFixture(),reg=f.registry(),work=f.workspace();Object.assign(work,{buildDate:'2026-12-09',dailyPaste:'',fiveRows:[],overrides:{},buildEdits:{}});
 const cases=[['TO2075LTA108GMRM','three',approvedGeneralPage],['TO2071ANV283GMK1','math-science-one',approvedMathPage],['TO745TNV745GM','three',approvedGeneralPage],['TO2100TNA2006GM','common',approvedGeneralPage],['TO2034ANV278GM','three',approvedGeneralPage],['TO2504LTV323GM','common',approvedGeneralPage],['TO941LTV90GM','three',approvedGeneralPage],['TO2525LTV326GM','three',approvedGeneralPage],['TO1008ANV119','math',approvedMathPage],['TO2640TNV1147K1','one',approvedGeneralPage],['TO2639TNA2121GM','three',approvedGeneralPage],['TO2638LTA403K1','one',approvedMathPage],['TO2637LTV341GM','common',approvedGeneralPage],['TO2636ANA412GM','common',approvedGeneralPage],['TO2635ANV359GM','three',approvedGeneralPage],['TO2634LTA402','math',approvedMathPage],['TO2633LTV340GM','three',approvedGeneralPage],['TO2632LTV339GM','common',approvedGeneralPage]];
 for(const [i,[mix,key,pageId]]of cases.entries()){
  const definition=welcomePolicy.types.find(type=>type.key===key),type=reg.pageTypes.find(type=>type.typeId===definition.typeId),content=mix.match(/^TO\d+/)[0],media=mix.slice(content.length);
  work.dailyPaste+=(i?'\n':'')+'09/12\t'+mix;work.fiveRows.push([content,media,'Approved source caption '+i,type.name,mix]);work.overrides[i+'|'+mix]={pageId,pageTypeId:type.typeId};
 }
 const result=f.buildData();assert.equal(result.ready,true,result.errors.join(' | '));assert.equal(result.rows.length,18);
 for(const [i,row]of result.rows.entries()){
  const [mix,key,pageId]=cases[i],preset=welcomePolicy.presets.find(preset=>preset.key===welcomePolicy.types.find(type=>type.key===key).preset),doc=JSON.parse(row['Page Welcome Message']);
  assert.equal(row['Link Object ID'].replace(/^o:/,''),pageId,mix);assert.equal(row[exclusionColumn],'');assert.equal(doc.text_format.message.text,preset.greeting,mix);assert.deepEqual(plain(doc.text_format.message.ice_breakers.map(button=>button.title)),preset.buttons);assert(row['Campaign Name'].includes('_*THOLD*_'));assert.equal(row.Body,'Approved source caption '+i);assert.equal(String(row['Ad Set Daily Budget']),'288888');
 }
 assert.equal(result.rows.filter(row=>row['Link Object ID']==='o:'+approvedGeneralPage).length,14);assert.equal(result.rows.filter(row=>row['Link Object ID']==='o:'+approvedMathPage).length,4);
});
test('new setup does not guess the selected Page for Toan one-to-one and can export a later manually added audience unchanged',()=>{
 const f=approvedGsFixture(),{items,work}=welcomeRows(f,['one'],approvedMathPage),rowId='0|'+items[0].mix;
 delete work.overrides[rowId].pageId;assert.equal(f.buildData().ready,false);
 work.overrides[rowId].pageId=approvedMathPage;exclusionField(f.person('ThoLD').templates[sk].payload).fixedValue='123456789012345:My future audience';
 assert.equal(f.approvedConfig(),0);const build=f.buildData();assert.equal(build.ready,true,build.errors.join(' | '));assert.equal(build.rows[0][exclusionColumn],'123456789012345:My future audience');
});
test('latest setup waits for complete GS initialization; startup bypasses the obsolete three-Page cleanup',()=>{
 const f=fixture({migrate:false}),before=JSON.stringify(f.db);assert.equal(f.approvedConfig(),0);assert.equal(JSON.stringify(f.db),before);
 const initialized=typeWelcomeFixture();initialized.person('ThoLD').registries[wid].pageTypes=initialized.person('ThoLD').registries[wid].pageTypes.filter(type=>type.typeId!==welcomePolicy.types.find(type=>type.new).typeId);const missing=JSON.stringify(initialized.db);assert.equal(initialized.approvedConfig(),0);assert.equal(JSON.stringify(initialized.db),missing);
 const startup=app.match(/^\(async\(\)=>.*$/m)[0];assert(startup.includes('+pilotInitThoGs()+pilotSetupThoThreeSubjectsPage()+pilotInitThoGsTypeWelcome()+pilotApplyThoGsApprovedConfig()+pilotRepairHuyenGsTvBudget()+pilotRepairHuyenGsTvNormalStrategy();'));assert(!startup.includes('pilotRepairThoGsPageExpansion()'));
});

test('saving the three-Page draft shown in the screenshot preserves edited memberships and clears only stale defaults',async()=>{
 const f=approvedGsFixture(),person=f.person('ThoLD'),draft=structuredClone(person.registries[wid]),typeId=key=>welcomePolicy.types.find(type=>type.key===key).typeId;
 const commonPage=structuredClone(f.person('Huyenbtt').registries[wid].pages.find(page=>page.pageId==='621803714346488'));
 const math=draft.pages.find(page=>page.pageId===approvedMathPage),general=draft.pages.find(page=>page.pageId===approvedGeneralPage);
 math.pageTypeIds=[typeId('math'),typeId('one')];math.pageTypeId=math.pageTypeIds[0];
 commonPage.pageTypeIds=[typeId('common'),typeId('math-science-one')];commonPage.pageTypeId=commonPage.pageTypeIds[0];
 general.pageTypeIds=[typeId('three')];general.pageTypeId=general.pageTypeIds[0];draft.pages=[math,commonPage,general];person.registryDrafts[wid]=draft;
 const expectedPages=plain(draft.pages),welcome=plain(person.messWelcomeByWarehouseV1[wid]),otherUsers=plain(f.db.users.filter(user=>user.id!=='ThoLD'));
 await f.perform('save-registry');assert.deepEqual(plain(person.registries[wid].pages),expectedPages);assert(!person.registryDrafts[wid]);
 for(const key of ['common','math-science-one'])assert.equal(person.registries[wid].pageTypes.find(type=>type.typeId===typeId(key)).defaultPageId,null);
 assert.equal(person.registries[wid].pageTypes.find(type=>type.typeId===typeId('three')).defaultPageId,approvedGeneralPage);assert.equal(person.registries[wid].pageTypes.find(type=>type.typeId===typeId('math')).defaultPageId,approvedMathPage);
 assert.deepEqual(plain(person.messWelcomeByWarehouseV1[wid]),welcome);assert.deepEqual(plain(f.db.users.filter(user=>user.id!=='ThoLD')),otherUsers);
 assert.equal(f.approvedConfig(),0);assert.equal(person.registries[wid].pages.length,3);
 const saved=plain(f.db),reloaded=fixture();reloaded.api.replaceDb(saved);assert.equal(reloaded.api.init()+reloaded.api.setupThreeSubjectsPage()+reloaded.api.initTypeWelcome()+reloaded.api.cleanupPages()+reloaded.api.approvedConfig(),0);assert.deepEqual(plain(reloaded.api.db),saved);
});

test('an existing math Page keeps canonical primary order after migration and the real Save Page action succeeds',async()=>{
 const f=typeWelcomeFixture(),person=f.person('ThoLD'),one=welcomePolicy.types.find(type=>type.key==='one').typeId;
 person.registries[wid].pages.push({pageId:approvedMathPage,name:'Existing math Page',aliases:[],isActive:true,pageTypeId:one,pageTypeIds:[one]});
 f.approvedConfig();const page=person.registries[wid].pages.find(page=>page.pageId===approvedMathPage);assert.equal(page.pageTypeId,page.pageTypeIds[0]);
 await f.perform('save-registry');assert.equal(f.registry().pages.length,2);assert(!person.registryDrafts[wid]);
});
test('Save Page repairs a stale compatibility primary type without changing memberships or any other Page/type fields',async()=>{
 const f=approvedGsFixture(),person=f.person('ThoLD'),draft=structuredClone(person.registries[wid]),page=draft.pages.find(page=>page.pageId===approvedMathPage);page.pageTypeId=page.pageTypeIds[2];person.registryDrafts[wid]=draft;
 const expected=plain(draft);expected.pages.find(page=>page.pageId===approvedMathPage).pageTypeId=page.pageTypeIds[0];
 await f.perform('save-registry');assert.deepEqual(plain(person.registries[wid]),expected);
});
test('archived defaults are cleared on save, while valid defaults and selected memberships are retained',async()=>{
 const f=approvedGsFixture(),person=f.person('ThoLD'),draft=structuredClone(person.registries[wid]);draft.pages.find(page=>page.pageId===approvedMathPage).isActive=false;person.registryDrafts[wid]=draft;
 await f.perform('save-registry');const types=f.registry().pageTypes;
 for(const key of ['math','math-science-one'])assert.equal(types.find(type=>type.typeId===welcomePolicy.types.find(type=>type.key===key).typeId).defaultPageId,null);
 for(const key of ['three','common'])assert.equal(types.find(type=>type.typeId===welcomePolicy.types.find(type=>type.key===key).typeId).defaultPageId,approvedGeneralPage);
 assert.equal(f.registry().pages.find(page=>page.pageId===approvedMathPage).isActive,false);
});
test('invalid Page drafts show a useful error and preserve both the active registry and unsaved edits atomically',async()=>{
 for(const fault of ['empty-types','duplicate-id','unknown-type']){
  const f=approvedGsFixture(),person=f.person('ThoLD'),draft=structuredClone(person.registries[wid]);
  if(fault==='empty-types')draft.pages[0].pageTypeIds=[];
  if(fault==='duplicate-id')draft.pages[1].pageId=draft.pages[0].pageId;
  if(fault==='unknown-type')draft.pages[0].pageTypeIds.push('00000000-0000-4000-8000-999999999999');
  person.registryDrafts[wid]=draft;const before=plain(f.db);
  await assert.rejects(f.perform('save-registry'),fault==='empty-types'?/chưa có loại/:/Chưa lưu Page/);assert.deepEqual(plain(f.db),before,fault);
 }
});
test('editing Page memberships never resets saved exclusions, welcomes, other warehouses or another profile',async()=>{
 const f=approvedGsFixture(),person=f.person('ThoLD');exclusionField(person.templates[sk].payload).fixedValue='123456789012345:Added after update';
 person.registryDrafts[wid]=structuredClone(person.registries[wid]);const draft=person.registryDrafts[wid],one=welcomePolicy.types.find(type=>type.key==='one').typeId;
 const page=draft.pages.find(page=>page.pageId===approvedGeneralPage);page.pageTypeIds=page.pageTypeIds.filter(id=>id!==one);f.workspace();f.context.window.SieuOffline.report();const before=plain(f.db);
 await f.perform('save-registry');assert.equal(exclusionField(person.templates[sk].payload).fixedValue,'123456789012345:Added after update');assert.deepEqual(plain(person.messWelcomeByWarehouseV1),before.users.find(user=>user.id==='ThoLD').messWelcomeByWarehouseV1);
 for(const original of before.users)if(original.id!=='ThoLD')assert.deepEqual(plain(f.person(original.id)),original);
 for(const warehouse of ['thcs','moet'])assert.deepEqual(plain(person.registries[warehouse]),before.users.find(user=>user.id==='ThoLD').registries[warehouse]);
 assert.deepEqual(plain(f.db.scopes),before.scopes);assert.deepEqual(plain(f.db.reports),before.reports);
});
test('the Save Page correction remains limited to Tho GS MESS; other scopes retain the original save validation',async()=>{
 for(const [uid,w,ch]of [['Mynnh',wid,'MESS'],['Huyenbtt',wid,'MESS'],['ThoLD','moet','MESS'],['ThoLD','thcs','CD']]){
  const f=approvedGsFixture();f.scope(uid,w,ch);const person=f.person(uid),draft=structuredClone(person.registries[w]);draft.pages[0].pageTypeIds=[];person.registryDrafts[w]=draft;
  await assert.rejects(f.perform('save-registry'),/INVALID_REQUEST/);
 }
});


const gsTvFixture=JSON.parse(readFileSync(new URL('./fixtures/huyen-gstv-before.json',import.meta.url),'utf8'));
function huyenGsTvFixture(warehouse='local-gstv'){
 const f=fixture(),person=f.person('Huyenbtt'),scope=warehouse+'|MESS';
 const wh=structuredClone(f.db.warehouses.find(wh=>wh.id===wid));wh.id=warehouse;wh.name='GIA SƯ TIẾNG VIỆT';f.db.warehouses.push(wh);
 const reg=structuredClone(person.registries[wid]),type=reg.pageTypes.find(type=>type.typeId===threeType);type.name='Page GS Tiếng Việt';type.aliases=['Page GS Tiếng Việt'];type.messTitle=gsTvFixture.values.Title;type.defaultPageId='1548782654975864';
 reg.pageTypes=[type];reg.pages=[{pageId:'1548782654975864',name:'GS Tiếng Việt',aliases:[],isActive:true,pageTypeId:type.typeId,pageTypeIds:[type.typeId]}];person.registries[warehouse]=reg;
 const C=f.context.window.SieuOffline.core,dynamic=new Set(['Campaign Name','Ad Set Name','Ad Name','Campaign ID','Ad Set ID','Ad ID','Campaign Start Time','Ad Set Time Start','Campaign Daily Budget','Link Object ID','Title','Body','Image Hash','Video ID','Creative Type']);
 const fields=gsTvFixture.headers.map((name,i)=>{
  const field=C.inferAdsTemplateField(name,gsTvFixture.values[name]||'',i+1);field.enabled=true;field.archived=false;
  if(dynamic.has(name)){field.source='WORKFLOW';field.sourceKey=name.toUpperCase().replace(/[^A-Z0-9]+/g,'_');delete field.fixedValue;}
  else{field.source='FIXED';field.fixedValue=gsTvFixture.values[name]||'';delete field.sourceKey;}
  return field;
 });
 person.templates[scope]={version:8,payload:{channel:'MESS',enabled:true,templateName:'ADS MESS GSTV',workflowProfileKey:'ops-ads-workflow-mess',fields,sourceFileName:gsTvFixture.sourceFile,sourceSheetName:'ADS MESS',headerRow:1,orderLocked:true,regressionCases:[]}};
 f.scope('Huyenbtt',warehouse,'MESS');const work=f.workspace();Object.assign(work,{buildDate:'2026-12-09',dailyPaste:'',fiveRows:[],overrides:{},buildEdits:{}});
 for(const [i,item]of gsTvFixture.cases.entries()){
  const content=item.code.match(/^TO\d+/)[0],media=item.code.slice(content.length);work.dailyPaste+=(i?'\n':'')+'09/12\t'+item.code;
  work.fiveRows.push([content,media,'GS TV source caption '+i,type.name,item.code]);work.overrides[i+'|'+item.code]={pageId:'1548782654975864',pageTypeId:type.typeId,format:item.creative==='Video Page Post Ad'?'VIDEO':'ANH'};
 }
 return {...f,person:uid=>f.person(uid),target:person,scopeKey:scope,warehouse,work};
}
test('GS TV correction discovers the custom Huyen warehouse and sets only a 300000 ad-set budget with no bidding or ROAS columns',()=>{
 for(const warehouse of ['local-gstv','arbitrary-local-warehouse']){
  const f=huyenGsTvFixture(warehouse),before=plain(f.db),person=f.target,active=person.templates[f.scopeKey];person.templateDrafts[f.scopeKey]=structuredClone(active.payload);person.templateTests[f.scopeKey]={oldReceipt:true};
  assert.equal(f.repairGsTv(),1);const payload=person.templates[f.scopeKey].payload,headers=payload.fields.map(field=>field.columnName),budget=payload.fields.find(field=>field.columnName==='Ad Set Daily Budget');
  assert.equal(budget.fixedValue,'300000');assert.equal(budget.source,'FIXED');assert.equal(budget.dataType,'NUMBER');assert.equal(budget.required,true);assert(!headers.includes('Campaign Daily Budget'));assert(!headers.some(name=>/bid|roas/i.test(name)));assert.equal(headers.length,64);
  for(const name of ['Brand Safety Inventory Filtering Levels','Instagram Account ID','Link Description'])assert.equal(payload.fields.find(field=>field.columnName===name).fixedValue,'');
  assert.equal(payload.fields.find(field=>field.columnName==='Use Page as Actor').fixedValue,'Yes');
  assert.deepEqual(plain(payload.fields.filter(field=>field.columnName!=='Ad Set Daily Budget').map(({order,...field})=>field)),plain(active.payload.fields.filter(field=>!['Campaign Daily Budget','Campaign Bid Strategy'].includes(field.columnName)).map(({order,...field})=>field)));
  assert.deepEqual(plain(person.templateDrafts[f.scopeKey].fields),plain(payload.fields));assert(!person.templateTests[f.scopeKey]);assert.equal(f.work.budgetOverride,300000);
  assert.deepEqual(plain(person.pilotHuyenGsTvBudgetV1.scopes[f.scopeKey].before.active),plain(active));
  for(const u of before.users)if(u.id!=='Huyenbtt')assert.deepEqual(plain(f.person(u.id)),u);
  const original=before.users.find(user=>user.id==='Huyenbtt');for(const key of ['config','workflows','registries','messWelcomeByWarehouseV1'])assert.deepEqual(plain(person[key]??null),original[key]??null,key);
  for(const key of Object.keys(original.templates))if(key!==f.scopeKey)assert.deepEqual(plain(person.templates[key]),original.templates[key]);
 }
});
test('all eight real GS TV codes build with the requested ad-set budget, original assets/settings and no bid-strategy or ROAS headers',()=>{
 const f=huyenGsTvFixture();f.repairGsTv();const b=f.buildData();assert.equal(b.ready,true,b.errors.join(' | '));assert.equal(b.rows.length,8);assert(b.headers.includes('Ad Set Daily Budget'));assert(!b.headers.includes('Campaign Daily Budget'));assert(!b.headers.some(name=>/bid|roas/i.test(name)));
 for(const [i,row]of b.rows.entries()){
  assert.equal(Number(row['Ad Set Daily Budget']),300000);assert.equal(row['Campaign Objective'],'Outcome Leads');assert.equal(row['Optimization Goal'],'LEAD_GENERATION');assert.equal(row['Destination Type'],'MESSENGER');assert.equal(row['Link Object ID'],'o:1548782654975864');assert.equal(row['Page Welcome Message'],gsTvFixture.values['Page Welcome Message']);
  assert.equal(row.Body,'GS TV source caption '+i);assert(row['Campaign Name'].includes('_*Huyenbtt*_'));assert.equal(row['Creative Type'],gsTvFixture.cases[i].creative);
  for(const name of ['Brand Safety Inventory Filtering Levels','Instagram Account ID','Link Description'])assert.equal(row[name],'');
  assert.equal(row['Use Page as Actor'],'Yes');
 }
});
test('stale GS TV campaign/ad-set budget and bidding edits are cleared once; captions, media and every unrelated workspace remain',()=>{
 const f=huyenGsTvFixture(),key='0|'+gsTvFixture.cases[0].code;f.work.budgetOverride=200000;
 f.work.buildEdits[key]={'Campaign Daily Budget':900000,'Campaign Bid Strategy':'Minimum ROAS','Ad Set Bid Strategy':'Bid cap','Bid Amount':99999,'ROAS Average Floor':2,'Ad Set Daily Budget':1,Body:'Keep body','Image Hash':'Keep media',Title:'Keep title'};
 f.db.scopes['Huyenbtt|'+wid+'|MESS']={budgetOverride:288888,buildEdits:{a:{'Ad Set Bid Strategy':'Highest volume or value'}}};const unrelated=plain(f.db.scopes['Huyenbtt|'+wid+'|MESS']);
 f.repairGsTv();assert.deepEqual(plain(f.work.buildEdits[key]),{Body:'Keep body','Image Hash':'Keep media',Title:'Keep title'});assert.deepEqual(plain(f.db.scopes['Huyenbtt|'+wid+'|MESS']),unrelated);assert.equal(f.target.pilotHuyenGsTvBudgetV1.scopes[f.scopeKey].before.work.buildEdits[key]['Bid Amount'],99999);
});
test('later GS TV budget edits survive reload; zero/blank budgets block export; no change to another MESS warehouse',()=>{
 const f=huyenGsTvFixture();f.repairGsTv();f.work.budgetOverride=350000;const saved=plain(f.db);assert.equal(f.repairGsTv(),0);assert.deepEqual(plain(f.db),saved);
 const reloaded=fixture();reloaded.api.replaceDb(saved);assert.equal(reloaded.api.repairGsTv(),0);assert.deepEqual(plain(reloaded.api.db),saved);
 assert.equal(Number(f.buildData().rows[0]['Ad Set Daily Budget']),350000);
 for(const value of [0,'',-1]){f.work.budgetOverride=value;const result=f.buildData();assert.equal(result.ready,false);assert(result.errors.some(error=>/Ngân sách|Budget/.test(error)));}
});
test('GS TV detection never upgrades a math template, a foreign profile, or an unrecognized warehouse',()=>{
 const f=fixture(),before=JSON.stringify(f.db);assert.equal(f.repairGsTv(),0);assert.equal(JSON.stringify(f.db),before);
 const foreign=huyenGsTvFixture();foreign.target.registries[foreign.warehouse].pages[0].pageId='111111111111111';const foreignBefore=JSON.stringify(foreign.db);assert.equal(foreign.repairGsTv(),0);assert.equal(JSON.stringify(foreign.db),foreignBefore);
});

test('actual GS TV XLSX contains 300000 on every ad-set row and exports no campaign-budget, bidding or ROAS columns',{timeout:10000},async()=>{
 const f=huyenGsTvFixture();f.repairGsTv();const result=f.buildData();assert.equal(result.ready,true,result.errors.join(' | '));
 const vendor=scripts.find(script=>/\bid="vendor"/.test(script[1]))[2],ExcelJS=new Function('module','exports','setTimeout','clearTimeout',vendor+'\nreturn module.exports;')({exports:{}},{},setTimeout,clearTimeout);
 const exporterSource=app.match(/^async function exportXlsx\(.*$/m)[0],exporter=new Function('C','ExcelJS','capture','guard','download','notice',exporterSource+';return exportXlsx;')(f.context.window.SieuOffline.core,ExcelJS,()=> 'scope',()=>{},()=>{},()=>{});
 const bytes=await exporter(plain(result.headers),plain(result.rows),'gstv-budget-check.xlsx'),book=new ExcelJS.Workbook();await book.xlsx.load(bytes);const sheet=book.worksheets[0],headers=sheet.getRow(1).values.slice(1),budgetColumn=headers.indexOf('Ad Set Daily Budget')+1;
 assert.equal(headers.length,64);assert(budgetColumn>0);assert(!headers.includes('Campaign Daily Budget'));assert(!headers.some(name=>/bid|roas/i.test(name)));assert.equal(sheet.rowCount,9);
 for(let row=2;row<=9;row++)assert.equal(Number(sheet.getCell(row,budgetColumn).value),300000);
 for(const name of ['Brand Safety Inventory Filtering Levels','Instagram Account ID','Link Description'])for(let row=2;row<=9;row++)assert.equal(sheet.getCell(row,headers.indexOf(name)+1).value??'','');
});


test('approved GS TV strategy adds only the normal GS Toan strategy field while preserving the 300000 ad-set budget and all eight rows',()=>{
 const f=huyenGsTvFixture();f.repairGsTv();const built=f.buildData();assert.equal(built.ready,true,built.errors.join(' | '));const before=plain(f.db);
 assert.equal(f.repairGsTvStrategy(),1);const result=f.buildData();assert.equal(result.ready,true,result.errors.join(' | '));assert.equal(result.rows.length,8);assert.equal(result.headers.length,built.headers.length+1);
 assert(result.headers.includes('Ad Set Bid Strategy'));assert(!result.headers.includes('Campaign Bid Strategy'));assert(!result.headers.some(name=>/Bid Amount|Bid Constraints|ROAS/i.test(name)));
 for(const [i,row]of result.rows.entries()){
  assert.equal(row['Ad Set Bid Strategy'],'Highest volume or value');assert.equal(Number(row['Ad Set Daily Budget']),300000);
  for(const key of built.headers)assert.equal(row[key],built.rows[i][key],key);
 }
 const old=before.users.find(user=>user.id==='Huyenbtt');for(const key of ['config','workflows','registries','messWelcomeByWarehouseV1'])assert.deepEqual(plain(f.target[key]??null),old[key]??null);
 for(const original of before.users)if(original.id!=='Huyenbtt')assert.deepEqual(plain(f.person(original.id)),original);
 const saved=JSON.stringify(f.db);assert.equal(f.repairGsTvStrategy(),0);assert.equal(JSON.stringify(f.db),saved);
});


test('GS TV strategy update repairs existing draft/row strategies, preserves budget overrides and leaves unrelated scopes byte-identical',()=>{
 const f=huyenGsTvFixture();f.repairGsTv();f.buildData();const person=f.target,key='0|'+gsTvFixture.cases[0].code;
 person.templateDrafts[f.scopeKey]=structuredClone(person.templates[f.scopeKey].payload);person.templateDrafts[f.scopeKey].fields.find(field=>field.columnName==='Title').fixedValue='Keep custom draft';
 person.templateTests[f.scopeKey]={oldReceipt:true};f.work.budgetOverride=350000;f.work.buildEdits[key]={'Ad Set Bid Strategy':'Bid cap','Bid Amount':12345,Title:'Keep row Title'};
 const before=plain(f.db);assert.equal(f.repairGsTvStrategy(),1);assert.equal(f.work.budgetOverride,350000);assert.deepEqual(plain(f.work.buildEdits[key]),{Title:'Keep row Title'});
 assert.equal(person.templateDrafts[f.scopeKey].fields.find(field=>field.columnName==='Title').fixedValue,'Keep custom draft');assert.equal(person.templateDrafts[f.scopeKey].fields.find(field=>field.columnName==='Ad Set Bid Strategy').fixedValue,'Highest volume or value');assert(!person.templateTests[f.scopeKey]);
 assert.equal(person.pilotHuyenGsTvStrategyV2.scopes[f.scopeKey].before.buildEdits[key]['Bid Amount'],12345);
 const old=before.users.find(user=>user.id==='Huyenbtt');for(const scope of Object.keys(old.templates))if(scope!==f.scopeKey)assert.deepEqual(plain(person.templates[scope]),old.templates[scope]);
 for(const original of before.users)if(original.id!=='Huyenbtt')assert.deepEqual(plain(f.person(original.id)),original);
 const saved=plain(f.db),reloaded=fixture();reloaded.api.replaceDb(saved);assert.equal(reloaded.api.repairGsTv()+reloaded.api.repairGsTvStrategy(),0);assert.deepEqual(plain(reloaded.api.db),saved);
 const other=fixture(),unchanged=JSON.stringify(other.db);assert.equal(other.repairGsTvStrategy(),0);assert.equal(JSON.stringify(other.db),unchanged);
});
test('approved GS TV XLSX roundtrip emits the Meta-corrected normal strategy and budget on all eight rows without bid limits or ROAS',{timeout:10000},async()=>{
 const f=huyenGsTvFixture();f.repairGsTv();f.repairGsTvStrategy();const result=f.buildData();assert.equal(result.ready,true,result.errors.join(' | '));
 const vendor=scripts.find(script=>/\bid="vendor"/.test(script[1]))[2],ExcelJS=new Function('module','exports','setTimeout','clearTimeout',vendor+'\nreturn module.exports;')({exports:{}},{},setTimeout,clearTimeout);
 const exporterSource=app.match(/^async function exportXlsx\(.*$/m)[0],exporter=new Function('C','ExcelJS','capture','guard','download','notice',exporterSource+';return exportXlsx;')(f.context.window.SieuOffline.core,ExcelJS,()=> 'scope',()=>{},()=>{},()=>{});
 const bytes=await exporter(plain(result.headers),plain(result.rows),'gstv-corrected.xlsx'),book=new ExcelJS.Workbook();await book.xlsx.load(bytes);const sheet=book.worksheets[0],headers=sheet.getRow(1).values.slice(1);
 assert.equal(headers.length,65);assert(!headers.includes('Campaign Daily Budget'));assert(!headers.includes('Campaign Bid Strategy'));assert(!headers.some(name=>/Bid Amount|Bid Constraints|ROAS/i.test(name)));
 for(let row=2;row<=9;row++){
  assert.equal(Number(sheet.getCell(row,headers.indexOf('Ad Set Daily Budget')+1).value),300000);assert.equal(sheet.getCell(row,headers.indexOf('Ad Set Bid Strategy')+1).value,'Highest volume or value');
  for(const name of ['Brand Safety Inventory Filtering Levels','Instagram Account ID','Link Description'])assert.equal(sheet.getCell(row,headers.indexOf(name)+1).value??'','');
 }
});

function messCampaignSource(f) {
 f.scope();
 const rows=[0,1,2].map(i=>({
   'Campaign ID':'cg:120000000000000123','Campaign Name':'Gia sư Toán',
   'Campaign Status':'PAUSED','Campaign Start Time':'12/10/26 05:00',
   'Ad Set ID':'c:1200000000000000'+(11+i),'Ad Set Name':'Nhóm '+(i+1),
   'Ad Set Run Status':'PAUSED','Ad Set Time Start':'12/10/26 05:00',
   'Ad ID':'a:1200000000000000'+(21+i),'Ad Name':'Ad '+(i+1),'Ad Status':'PAUSED',
   'Destination Type':'MESSENGER','Ad Set Daily Budget':'288888','Ad Set Lifetime Budget':'0',
   'Link Object ID':'o:123456789012345','Page Welcome Message':i?'':'{"text":"Chào ba mẹ"}',
   'Video ID':'v:1234567890123456',Body:'Mẫu quảng cáo'
 }));
 const ws=f.workspace();
 ws.scaleSources=[{name:'Nguồn Meta',headers:Object.keys(rows[0]),rows}];
 ws.messScaleMode='campaign';
 ws.messCampaignRequests={'120000000000000123':2};
 return {ws,rows};
}
test('Scale Campaign MESS preserves source hierarchy, budgets and welcome with everything active',async()=>{
 const f=fixture(),{ws,rows}=messCampaignSource(f),before=plain(rows);
 ws.scaleSources[0].rows.push({...rows[0]});
 const result=f.context.window.SieuOffline.scaleData();
 assert.equal(result.canExport,true,JSON.stringify(result.errors));
 assert.deepEqual(plain(result.totals),{campaigns:2,groups:6,ads:6,daily:1733328,lifetime:0});
 assert.match(result.warnings[0],/2\/3 quảng cáo thiếu lời chào/);
 assert.deepEqual(plain(result.exportRows.map(r=>r['Campaign Name'])),[
  ...Array(3).fill('Gia sư Toán - SCALE 01'),...Array(3).fill('Gia sư Toán - SCALE 02')
 ]);
 for(const [i,row] of result.exportRows.entries()){
  for(const key of ['Campaign ID','Ad Set ID','Ad ID'])assert.equal(row[key],'');
  for(const key of ['Campaign Status','Ad Set Run Status','Ad Status'])assert.equal(row[key],'ACTIVE');
  for(const key of ['Link Object ID','Page Welcome Message','Video ID','Body','Ad Set Daily Budget'])assert.equal(row[key],before[i%3][key]);
 }
 assert.deepEqual(plain(rows.slice(0,3)),before);
 assert.match(f.scaleView(),/2 Camp · 6 nhóm · 6 quảng cáo/);
 assert.match(f.scaleView(),/Nhân nhóm/);
 assert.deepEqual(plain(f.validateCampaign(result,result.exportRows)),[]);
 const wrong=plain(result.exportRows);wrong[0]['Page Welcome Message']='Changed';
 assert.deepEqual(plain(f.validateCampaign(result,wrong)),['Page Welcome Message']);
 const vendor=scripts.find(script=>/\bid="vendor"/.test(script[1]))[2];
 const ExcelJS=new Function('module','exports','setTimeout','clearTimeout',vendor+'\nreturn module.exports;')({exports:{}},{},setTimeout,clearTimeout);
 const exporter=new Function('C','ExcelJS','capture','guard','download','notice',app.match(/^async function exportXlsx\(.*$/m)[0]+';return exportXlsx;')(f.context.window.SieuOffline.core,ExcelJS,()=> 'scope',()=>{},()=>{},()=>{});
 const book=new ExcelJS.Workbook();
 await book.xlsx.load(await exporter(plain(result.headers),plain(result.exportRows),'scale-mess-campaign.xlsx'));
 const sheet=book.worksheets[0],headers=sheet.getRow(1).values.slice(1);
 assert.equal(sheet.rowCount,7);
 assert.equal(sheet.getRow(2).getCell(headers.indexOf('Page Welcome Message')+1).value,before[0]['Page Welcome Message']);
 assert.equal(sheet.getRow(7).getCell(headers.indexOf('Ad Status')+1).value,'ACTIVE');
});
test('Scale Campaign MESS counts shared budgets once and can pause all copies',()=>{
 const f=fixture(),{ws,rows}=messCampaignSource(f);
 for(const row of rows){row['Campaign Daily Budget']='400000';row['Ad Set Daily Budget']='0';}
 ws.scaleSources[0].headers.push('Campaign Daily Budget');
 ws.messCampaignActive=false;
 const result=f.context.window.SieuOffline.scaleData();
 assert.equal(result.totals.daily,800000);
 assert(result.exportRows.every(row=>['Campaign Status','Ad Set Run Status','Ad Status'].every(key=>row[key]==='PAUSED')));
});
test('Scale Campaign MESS blocks conflicting ads and keeps requests separate from group mode',()=>{
 const f=fixture(),{ws,rows}=messCampaignSource(f);
 ws.scaleRequests={'120000000000000021':1};
 rows.push({...rows[0],Body:'Duplicate ad with different creative'});
 assert.match(f.context.window.SieuOffline.scaleData().errors[0],/nhiều dòng nguồn khác nhau/);
 rows.pop();
 ws.messScaleMode='group';
 const group=f.context.window.SieuOffline.scaleData();
 assert.equal(group.canExport,true,JSON.stringify(group.errors));
 assert.equal(group.exportRows.length,1);
 assert.equal(group.exportRows[0]['Campaign ID'],'cg:120000000000000123');
 assert.equal(ws.messCampaignRequests['120000000000000123'],2);
});
test('Scale drops only missing requests in the current mode and retains the imported source',async()=>{
 const f=fixture(),{ws,rows}=messCampaignSource(f);
 ws.messScaleMode='group';
 const adID=rows[0]['Ad ID'].slice(2);
 ws.scaleRequests={120000000000000099:3,[adID]:1};
 const campaignRequests=plain(ws.messCampaignRequests),source=plain(ws.scaleSources);
 assert.match(f.scaleView(),/Bỏ 1 yêu cầu thiếu nguồn/);
 assert.equal(f.context.window.SieuOffline.scaleData().canExport,false);
 f.silenceDownload();
 await f.performCore('dismiss-missing-scale');
 assert.deepEqual(plain(ws.scaleRequests),{[adID]:1});
 assert.deepEqual(plain(ws.messCampaignRequests),campaignRequests);
 assert.deepEqual(plain(ws.scaleSources),source);
 assert.equal(f.context.window.SieuOffline.scaleData().exportRows.length,1);
 ws.messScaleMode='campaign';
 ws.messCampaignRequests['120000000000000099']=1;
 await f.performCore('dismiss-missing-scale');
 assert.deepEqual(plain(ws.messCampaignRequests),campaignRequests);
 assert.equal(f.context.window.SieuOffline.scaleData().exportRows.length,6);
});
test('Scale Campaign can filter, fill counts and paste exact campaign IDs separately',async()=>{
 const f=fixture(),{ws,rows}=messCampaignSource(f);
 const second='120000000000000456';
 rows.push({...rows[0],'Campaign ID':'cg:'+second,'Campaign Name':'Gia sư Anh',
  'Ad Set ID':'c:120000000000000084','Ad ID':'a:120000000000000085'});
 f.setScaleQuery('Gia sư Anh');
 const view=f.scaleView();
 assert.match(view,/Paste Campaign ID \+ số bản/);
 assert.match(view,/Điền số lượng cho dòng lọc/);
 assert.match(view,new RegExp(second));
 const queries=f.context.document.querySelector;
 const fields={'#scale-all-count':{value:'3'},'#campaign-scale-requests-paste':{value:'Campaign ID\tSố bản\ncg:'+second+'\t1'}};
 f.context.document.querySelector=selector=>fields[selector]||queries(selector);
 ws.scaleRequests={'120000000000000021':5};
 await f.performCore('mess-campaign-scale-all');
 assert.equal(ws.messCampaignRequests[second],3);
 assert.equal(ws.messCampaignRequests['120000000000000123'],2);
 await f.performCore('parse-mess-campaign-requests');
 assert.equal(ws.messCampaignRequests[second],1);
 assert.equal(ws.scaleRequests['120000000000000021'],5);
 fields['#campaign-scale-requests-paste'].value=second+'\t6\nsai\t1';
 await assert.rejects(f.performCore('parse-mess-campaign-requests'),/Dòng 2/);
 assert.equal(ws.messCampaignRequests[second],1);
});
test('Scale group counts its budget once per group and only changes child statuses',()=>{
 const f=fixture(),{ws,rows}=messCampaignSource(f);
 rows.splice(1,2,{...rows[0],'Ad ID':'a:120000000000000024','Ad Name':'Ad 2','Page Welcome Message':''});
 ws.messScaleMode='group';
 ws.scaleRequests={'120000000000000021':2,'120000000000000024':2};
 assert.match(f.scaleView(),/Giữ trạng thái nguồn/);
 ws.messGroupStatus='ACTIVE';
 let result=f.context.window.SieuOffline.scaleData();
 assert.equal(result.canExport,true,JSON.stringify(result.errors));
 assert.deepEqual(plain(result.totals),{campaigns:1,groups:2,ads:4,daily:577776,lifetime:0});
 assert.match(result.warnings[0],/2\/4 quảng cáo/);
 assert(result.exportRows.every(r=>r['Campaign ID']==='cg:120000000000000123'&&r['Campaign Status']==='PAUSED'&&r['Ad Set Run Status']==='ACTIVE'&&r['Ad Status']==='ACTIVE'));
 assert.equal(f.validateGroup(result,result.exportRows).length,0);
 assert.notEqual(f.validateGroup(result,result.exportRows.map(r=>({...r,'Ad Status':'PAUSED'}))).length,0);
 for(const row of rows){row['Campaign Daily Budget']='450000';row['Ad Set Daily Budget']='0';}
 ws.scaleSources[0].headers.push('Campaign Daily Budget');
 result=f.context.window.SieuOffline.scaleData();
 assert.equal(result.totals.daily,0);
 assert.match(result.warnings[0],/ngân sách cấp Camp hiện có/);
});
test('both MESS Scale modes render the same status choices and preserve saved defaults',()=>{
 const f=fixture(),{ws,rows}=messCampaignSource(f);
 const statuses=['Campaign Status','Ad Set Run Status','Ad Status'];
 const select=()=>Array.from(f.scaleView().matchAll(/<option value="(source|ACTIVE|PAUSED)"( selected)?>/g),m=>[m[1],!!m[2]]);
 assert.deepEqual(select(),[['source',false],['ACTIVE',true],['PAUSED',false]]);
 ws.messCampaignActive=false;
 assert.deepEqual(select(),[['source',false],['ACTIVE',false],['PAUSED',true]]);
 ws.messCampaignStatus='source';
 rows[0]['Ad Status']='ACTIVE';
 rows[1]['Ad Set Run Status']='ACTIVE';
 const result=f.context.window.SieuOffline.scaleData();
 assert.equal(result.canExport,true,JSON.stringify(result.errors));
 for(const [i,row] of result.exportRows.entries()) for(const field of statuses) assert.equal(row[field],rows[i%rows.length][field]);
 assert.equal(f.validateCampaign(result,result.exportRows).length,0);
 assert.deepEqual(select(),[['source',true],['ACTIVE',false],['PAUSED',false]]);
 ws.messScaleMode='group';
 assert.deepEqual(select(),[['source',true],['ACTIVE',false],['PAUSED',false]]);
 ws.messGroupStatus='ACTIVE';
 assert.deepEqual(select(),[['source',false],['ACTIVE',true],['PAUSED',false]]);
});
test('GS Scale identifies the Meta welcome by original content and Page in both modes',()=>{
 const f=fixture(),{ws,rows}=messCampaignSource(f);
 f.repair();f.initTypeWelcome();f.approvedConfig();
 const state=f.welcomeState();
 const type=welcomePolicy.types.find(type=>type.key==='one');
 const preset=state.presets.find(preset=>preset.id===state.typeAssignments[type.typeId]);
 assert(preset?.raw);
 rows[0]['Link Object ID']='o:107782810582724';
 rows[0]['Page Welcome Message']=preset.raw;
 rows[0].Permalink='https://www.facebook.com/example/posts/987';
 Object.assign(rows[1],{'Link Object ID':rows[0]['Link Object ID'],Permalink:rows[0].Permalink,'Ad Name':rows[0]['Ad Name']+' - SCALE 01'});
 rows[2]['Link Object ID']='o:728323133706364';
 rows[2]['Page Welcome Message']=preset.raw;
 ws.scaleSources[0].headers.push('Permalink');

 const camp=f.context.window.SieuOffline.scaleData();
 assert.equal(camp.canExport,true,JSON.stringify(camp.errors));
 assert.deepEqual(plain(camp.welcomeGuide.map(x=>[x.names[0],x.count,x.status])),[
  ['TOÁN 1 KÈM 1',2,'source'],['TOÁN 1 KÈM 1',2,'related'],['1 kèm 1 toán',2,'source']
 ]);
 assert.equal(camp.exportRows[1]['Page Welcome Message'],'');
 assert.match(f.scaleView(),/Mẫu tin nhắn cần chọn trên Meta/);
 assert.match(f.welcomeView(),/Tên mẫu đã lưu trên Meta/);
 assert.match(f.welcomeView(),/Mess tiềm năng 20.6 \/ Mess tiềm năng mới Tháng 2.2026/);

 ws.messScaleMode='group';
 ws.scaleRequests={'120000000000000022':1};
 const group=f.context.window.SieuOffline.scaleData();
 assert.equal(group.canExport,true,JSON.stringify(group.errors));
 assert.equal(group.welcomeGuide[0].names[0],'TOÁN 1 KÈM 1');
 rows[1].Permalink='https://www.facebook.com/example/posts/999';
 assert.equal(f.context.window.SieuOffline.scaleData().welcomeGuide[0].names.length,0);
});
