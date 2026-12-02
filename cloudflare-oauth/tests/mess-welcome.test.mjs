import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
const seed=JSON.parse(scripts.find(s=>/\bid="seed"/.test(s[1]))[2]),core=scripts.find(s=>/\bid="core"/.test(s[1]))[2],app=scripts.find(s=>s[2].includes('function normalizedFive()'))[2];
const addon=readFileSync(new URL('../mess-welcome.js',import.meta.url),'utf8');
const plain=value=>JSON.parse(JSON.stringify(value));
function source(name){const m=new RegExp('^(?:async )?function '+name+'\\(','m').exec(app);assert(m,name);const rest=app.slice(m.index),first=rest.indexOf('\n');if(name==='exportXlsx')return rest.slice(0,first);const next=rest.slice(first+1).search(/^(?:async )?function /m);return next<0?rest:rest.slice(0,first+1+next);}
function fixture(uid='Huyenbtt',wid='gia-su-toan-khtn',channel='MESS',stored){
  const db=stored||{users:structuredClone(seed.users),warehouses:[],session:{user:uid,warehouse:wid,channel},scopes:{}};
  const events={},calls=[],ui={simpleConfig:'mess-welcome'},person=()=>db.users.find(u=>u.id===db.session.user),registry=()=>person().registries[db.session.warehouse];let nextId=0,current={items:[],headers:['Title','Page Welcome Message'],rows:[],errors:[],warnings:[],ready:true};
  const esc=value=>String(value??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const ctx=vm.createContext({db,ui,clone:structuredClone,structuredClone,SEED:structuredClone(seed),user:person,wh:()=>({id:db.session.warehouse,name:db.session.warehouse}),registry,
    id:()=> 'preset-'+(++nextId),save:()=>calls.push('save'),render:()=>calls.push('render'),notice:(...values)=>calls.push(values),closeModal:()=>calls.push('close'),
    openModal:(...values)=>calls.push({modal:values}),buildData:()=>current,settingsView:()=> 'original settings',configNav:()=>'<div class="tabs">Original tabs</div>',simpleRegistryView:()=> 'original registry',perform:(...values)=>({original:values}),safely:fn=>fn(),esc,
    btn:(action,label,a={})=>`<button data-action="${action}" data-args="${esc(JSON.stringify(a))}">${label}</button>`,card:(title,body)=>'<section><h3>'+title+'</h3>'+body+'</section>',
    document:{addEventListener:(type,fn)=>events[type]=fn,querySelector:()=>null}});
  vm.runInContext(core+';var C=SieuCore.default;\n'+addon,ctx);
  const state=()=>ctx.messWelcomeState();
  const make=(name,greeting,buttons='Tư vấn\nHọc phí')=>ctx.messWelcomeCommit({scope:ctx.messWelcomeScope(),id:'',revision:0,name,greeting,buttons,raw:ctx.messWelcomeEmpty()});
  return {ctx,db,ui,calls,events,person,registry,state,make,setBuild:value=>current=value};
}
test('migration preserves all existing profile/warehouse messages, flags and Page assignments byte for byte',()=>{
  const f=fixture(),before=structuredClone(f.db.users);
  assert(f.ctx.messWelcomeInitAll()>0);
  for(const person of f.db.users){
    const original=before.find(u=>u.id===person.id);const {messWelcomeByWarehouseV1,...rest}=person;assert.deepEqual(rest,original);
    for(const [warehouse,state]of Object.entries(messWelcomeByWarehouseV1)){
      assert.equal(state.presets[0].mode,'original');assert.equal(state.presets[0].raw,f.ctx.messWelcomeLegacyRaw(person,warehouse));
      assert.equal(state.version,2);
      for(const page of person.registries?.[warehouse]?.pages||[])assert.equal(state.assignments[page.pageId],'original');
    }
  }
  const snapshot=JSON.stringify(f.db);assert.equal(f.ctx.messWelcomeInitAll(),0);assert.equal(JSON.stringify(f.db),snapshot);
});
test('v1 migration moves unanimous type assignments to Page IDs once, preserving every other setting and a backup',()=>{
  const f=fixture(),reg=f.registry(),custom=f.make('Sản phẩm riêng','Chào riêng'),presets=plain(f.state().presets);
  reg.pages[0].isActive=false;
  const assignments=Object.fromEntries(reg.pageTypes.map(type=>[type.typeId,custom.id]));
  const old={version:1,presets,assignments};f.person().messWelcomeByWarehouseV1['gia-su-toan-khtn']=old;
  const before=plain(f.db),count=f.ctx.messWelcomeInitAll();assert(count>0);const state=f.state();
  assert.equal(state.version,2);assert.deepEqual(plain(state.presets),presets);assert.deepEqual(plain(state.legacyTypeAssignments),assignments);
  for(const page of reg.pages)assert.equal(state.assignments[page.pageId],custom.id);
  const after=plain(f.db);for(const [i,person]of after.users.entries()){delete person.messWelcomeByWarehouseV1;delete before.users[i].messWelcomeByWarehouseV1;}assert.deepEqual(after,before);
  const snapshot=JSON.stringify(f.db);assert.equal(f.ctx.messWelcomeInitAll(),0);assert.equal(JSON.stringify(f.db),snapshot);
  reg.pages[0].isActive=true;const name=reg.pages[0].name;reg.pages[0].name='Tên Page đổi';assert.equal(f.state().assignments[reg.pages[0].pageId],custom.id);reg.pages[0].name=name;
});
test('conflicting or incomplete v1 type choices require one explicit Page assignment; no type fallback remains',()=>{
  const f=fixture(),reg=f.registry(),page=reg.pages[0],custom=f.make('Khác','Lời chào khác'),presets=plain(f.state().presets);
  const assignments=Object.fromEntries(reg.pageTypes.map(type=>[type.typeId,'original']));assignments[page.pageTypeIds[1]]=custom.id;
  f.person().messWelcomeByWarehouseV1['gia-su-toan-khtn']={version:1,presets,assignments};
  const state=f.state(),build={items:[{pageSelection:{pageId:page.pageId,pageTypeId:page.pageTypeIds[0]}}],headers:[],rows:[{}],errors:[],warnings:[],ready:true};
  assert.equal(state.assignments[page.pageId],undefined);assert(state.migrationConflicts[page.pageId]);assert(f.ctx.messWelcomeView().includes('Chọn lại một mẫu cho Page'));
  assert.equal(f.ctx.messWelcomeApply(build).ready,false);f.ctx.messWelcomeAssign(page.pageId,custom.id);
  assert.equal(state.migrationConflicts[page.pageId],undefined);assert.equal(f.ctx.messWelcomeApply(build).rows[0]['Page Welcome Message'],custom.raw);
  f.ctx.messWelcomeAssign(page.pageId,'');assert.equal(f.ctx.messWelcomeApply(build).ready,false);
  // A deliberately unassigned old type must not silently inherit its sibling's preset.
  assignments[page.pageTypeIds[1]]='';f.person().messWelcomeByWarehouseV1['gia-su-toan-khtn']={version:1,presets,assignments};
  assert.equal(f.state().assignments[page.pageId],undefined);assert.equal(f.ctx.messWelcomeApply(build).ready,false);
  const saved=JSON.stringify(f.db),restored=fixture(undefined,undefined,undefined,JSON.parse(saved));assert(restored.state().migrationConflicts[page.pageId]);assert.equal(JSON.stringify(restored.db),saved);
});
test('Page assignment controls validate active IDs and scope; changing type membership never changes the message',()=>{
  const f=fixture(),reg=f.registry(),page=reg.pages[0],custom=f.make('Page riêng','Theo Page');
  f.events.change({target:{dataset:{messWelcomePage:page.pageId,messWelcomeScope:f.ctx.messWelcomeScope()},value:custom.id}});
  assert.equal(f.state().assignments[page.pageId],custom.id);assert(f.calls.includes('save'));assert(f.calls.includes('render'));
  const before=JSON.stringify(f.state());assert.throws(()=>f.ctx.messWelcomeAssign('unknown',custom.id),/không còn hoạt động/);assert.equal(JSON.stringify(f.state()),before);
  reg.pageTypes.push({typeId:'new-type',name:'Loại mới',isActive:true});page.pageTypeIds=['new-type'];
  const build={items:[{pageSelection:{pageId:page.pageId,pageTypeId:'new-type'}}],headers:[],rows:[{Title:'Title riêng'}],errors:[],warnings:[],ready:true};
  const out=f.ctx.messWelcomeApply(build);assert.equal(out.ready,true);assert.equal(out.rows[0]['Page Welcome Message'],custom.raw);assert.equal(out.rows[0].Title,'Title riêng');
  page.isActive=false;assert.throws(()=>f.ctx.messWelcomeAssign(page.pageId,'original'),/không còn hoạt động/);assert(!f.ctx.messWelcomeView().includes('data-mess-welcome-page="'+page.pageId+'"'));
});
test('legacy exports, per-row messages and all Titles remain unchanged on initial migration',()=>{
  const f=fixture(),page=f.registry().pages[0];f.state();
  const row={Title:'Unchanged Title','Page Welcome Message':'row-specific JSON'},b={items:[{pageSelection:{pageId:page.pageId,pageTypeId:page.pageTypeIds[0]}}],headers:['Title','Page Welcome Message'],rows:[row],errors:[],warnings:[],ready:true};
  f.setBuild(b);const actual=f.ctx.buildData();assert.equal(actual.rows[0],row);assert.deepEqual(plain(actual.rows),b.rows);assert.equal(actual.ready,true);
});
test('CD returns the exact original build/settings/navigation and rejects MESS mutations',()=>{
  const f=fixture('Huyenbtt','tieu-hoc','CD'),b={rows:[],errors:[],ready:true};f.setBuild(b);const before=JSON.stringify(f.db);
  assert.equal(f.ctx.buildData(),b);assert.equal(f.ctx.settingsView(),'original settings');assert.equal(f.ctx.configNav(),'<div class="tabs">Original tabs</div>');assert.equal(f.ctx.simpleRegistryView(),'original registry');
  assert.equal(f.ui.simpleConfig,'subjects','switching to CD leaves the MESS-only screen');
  assert.throws(()=>f.state(),/chỉ dùng cho MESS/);assert.equal(JSON.stringify(f.db),before);
});
test('editing greeting/questions preserves placeholders and unrelated metadata across formats',()=>{
  const f=fixture(),raw=f.state().presets[0].raw,old=JSON.parse(raw),parsed=f.ctx.messWelcomeRead(raw);
  assert.equal(f.ctx.messWelcomeCompose(raw,parsed.greeting,parsed.buttons),raw);
  const updated=JSON.parse(f.ctx.messWelcomeCompose(raw,'Chào {{user_first_name}}!',['Tư vấn sản phẩm mới','Học phí']));
  for(const key of ['text_format','image_format','video_format'])assert.equal(updated[key].message.text,'Chào {{user_first_name}}!');
  assert.deepEqual(updated.text_format.message.ice_breakers.map(x=>x.title),['Tư vấn sản phẩm mới','Học phí']);
  assert.equal(updated.performance_booster_enabled,old.performance_booster_enabled);assert.deepEqual(updated.video_format.message.attachment,old.video_format.message.attachment);
  assert(!('template_id'in updated));assert(!('template_version'in updated));
  assert.throws(()=>f.ctx.messWelcomeCompose(raw,' ',[]),/Nhập lời chào/);
});
test('new and duplicated presets do not alter originals or automatically assign new Pages',()=>{
  const f=fixture(),state=f.state(),oldRaw=state.presets[0].raw,one=f.make('Sản phẩm mới','Chào {{user_first_name}}');
  assert.equal(one.mode,'custom');assert.equal(state.presets[0].raw,oldRaw);assert(Object.values(state.assignments).every(value=>value==='original'));
  f.ctx.messWelcomeOpen(one.id,true);const draft=vm.runInContext('messWelcomeEditor',f.ctx);assert.equal(draft.id,'');draft.name='Sản phẩm khác';
  const copy=f.ctx.messWelcomeCommit(draft);assert.notEqual(copy.id,one.id);assert.equal(copy.raw,one.raw);assert.equal(state.presets.length,3);
  f.registry().pages.push({pageId:'new-page',name:'Mới',isActive:true,pageTypeIds:[f.registry().pageTypes[0].typeId]});assert.equal(f.state().assignments['new-page'],undefined);
});
test('Page IDs select messages independently of type IDs, and multiple Pages can share a preset',()=>{
  const f=fixture(),pages=f.registry().pages,types=f.registry().pageTypes,one=f.make('Một','Lời chào một'),two=f.make('Hai','Lời chào hai');
  f.ctx.messWelcomeAssign(pages[0].pageId,one.id);f.ctx.messWelcomeAssign(pages[1].pageId,two.id);f.ctx.messWelcomeAssign(pages[2].pageId,one.id);
  const selection=[{pageId:pages[0].pageId,pageTypeId:types[0].typeId},{pageId:pages[0].pageId,pageTypeId:types[1].typeId},{pageId:pages[1].pageId,pageTypeId:types[0].typeId},{pageId:pages[2].pageId,pageTypeId:types[0].typeId}];
  const b={items:selection.map(pageSelection=>({pageSelection})),headers:['Title','Page Welcome Message'],rows:selection.map((_,i)=>({Title:'Title '+i,'Page Welcome Message':'old'})),errors:[],warnings:[],ready:true};
  const actual=f.ctx.messWelcomeApply(b);assert.deepEqual(Array.from(actual.rows,row=>JSON.parse(row['Page Welcome Message']).text_format.message.text),['Lời chào một','Lời chào một','Lời chào hai','Lời chào một']);assert.deepEqual(Array.from(actual.rows,row=>row.Title),['Title 0','Title 1','Title 2','Title 3']);
});
test('unassigned, deleted and malformed presets block selected MESS rows without borrowing another Page or legacy type',()=>{
  const f=fixture(),page=f.registry().pages[0],b={items:[{pageSelection:{pageId:page.pageId,pageTypeId:page.pageTypeIds[0]}}],rows:[{Title:'Keep'}],headers:['Title'],errors:[],warnings:[],ready:true};
  for(const value of ['', 'missing']){f.state().assignments[page.pageId]=value;const result=f.ctx.messWelcomeApply(b);assert.equal(result.ready,false);assert.match(result.errors[0],/chưa gán mẫu/);assert(!('Page Welcome Message'in result.rows[0]));}
  const custom=f.make('Broken','Hello');f.ctx.messWelcomeAssign(page.pageId,custom.id);custom.raw='not JSON';assert.equal(f.ctx.messWelcomeApply(b).ready,false);
});
test('new presets and assignments are isolated by user/warehouse and survive a full saved DB roundtrip',()=>{
  const f=fixture(),page=f.registry().pages[0],custom=f.make('Huyền riêng','Huyền');f.ctx.messWelcomeAssign(page.pageId,custom.id);
  const saved=JSON.stringify(f.db);f.db.session.user='Mynnh';assert(!f.state().presets.some(p=>p.name==='Huyền riêng'));
  f.db.session.user='Huyenbtt';f.db.session.warehouse='another';f.person().registries.another={pageTypes:[{typeId:'else',isActive:true}],pages:[]};assert(!f.state().presets.some(p=>p.name==='Huyền riêng'));
  const restored=fixture(undefined,undefined,undefined,JSON.parse(saved));assert.equal(restored.state().assignments[page.pageId],custom.id);assert(restored.state().presets.some(p=>p.raw===custom.raw));
});
test('editor cancellation leaves messages intact; stale scopes and edited revisions cannot commit',()=>{
  const f=fixture();f.state();const before=JSON.stringify(f.state());f.ctx.messWelcomeOpen('original');const draft=vm.runInContext('messWelcomeEditor',f.ctx);draft.greeting='Unsaved';assert.equal(JSON.stringify(f.state()),before);
  f.db.session.user='Mynnh';assert.throws(()=>f.ctx.messWelcomeCommit(draft),/Hồ sơ hoặc Kho/);assert.throws(()=>f.ctx.messWelcomeAssign('whatever','original',draft.scope),/đã đổi/);
  f.db.session.user='Huyenbtt';f.state().presets[0].revision++;assert.throws(()=>f.ctx.messWelcomeCommit(draft),/Mẫu đã thay đổi/);
});
test('UI is MESS-only, escapes content, and shows editable normal fields with a live preview',()=>{
  const f=fixture();f.make('<img src=x>','Chào <script> {{user_first_name}}');const view=f.ctx.settingsView();assert(view.includes('Gán mẫu cho Page'));assert(view.includes('data-mess-welcome-page='));assert(!view.includes('data-mess-welcome-type='));assert(view.includes('&lt;img'));assert(!view.includes('<img src=x>'));assert(f.ctx.configNav().includes('Tin nhắn MESS'));
  f.ctx.messWelcomeOpen('original');const modal=f.calls.find(call=>call.modal).modal[1];for(const key of ['name','greeting','buttons'])assert(modal.includes('data-mess-welcome-edit="'+key+'"'));
  assert(modal.includes('mess-welcome-live-preview'));assert(!modal.includes('data-json'));
  const preview=f.ctx.messWelcomePreview('<script>{{user_first_name}}</script>',['<img>']);assert(preview.includes('&lt;script&gt;[Tên khách]'));assert(!preview.includes('<script>'));
});
test('unrelated actions still use existing handlers and assigned presets cannot be deleted',async()=>{
  const f=fixture(),custom=f.make('Assigned','Hello');f.ctx.messWelcomeAssign(f.registry().pages[0].pageId,custom.id);
  assert.deepEqual(plain(await f.ctx.perform('ordinary',{a:1})),{original:['ordinary',{a:1}]});await assert.rejects(f.ctx.perform('mess-welcome-remove',{id:custom.id}),/đang được gán/);
  f.ctx.messWelcomeAssign(f.registry().pages[0].pageId,'original');await f.ctx.perform('mess-welcome-remove',{id:custom.id});assert(!f.state().presets.some(p=>p.id===custom.id));
});
test('legacy preset continues to follow later edits to the original export template',()=>{
  const f=fixture();const preset=f.state().presets[0];const changed=f.ctx.messWelcomeCompose(preset.raw,'Changed in export template',[]);
  f.person().templates['gia-su-toan-khtn|MESS'].payload.fields.find(field=>field.columnName==='Page Welcome Message').fixedValue=changed;
  assert.equal(f.ctx.messWelcomeRaw(preset),changed);
});
function realBuildFixture(){
  const f=fixture(),person=f.person(),reg=f.registry(),work={buildEdits:{},buildDate:'2026-12-02',startTime:'17:00'};
  const items=reg.pageTypes.filter(type=>type.isActive).map((type,index)=>{const page=reg.pages.find(page=>page.isActive&&page.pageTypeIds.includes(type.typeId));const media=(index%2?'ANA':'ANV')+(400+index)+'K1',mix='TO'+(2600+index)+media;return {id:'row'+index,selected:true,rawContent:mix,contentCode:'TO'+(2600+index),mixCode:mix,source:{contentCode:'TO'+(2600+index),mediaCode:media},caption:'Caption '+index,voice:'BRAND',format:index%2?'ANH':'VIDEO',subject:'TOAN',errors:[],warnings:[],override:{},messTitle:type.messTitle,contentRuleResolution:{status:'NONE'},pageSelection:{pageId:page.pageId,pageName:page.name,pageTypeId:type.typeId,pageTypeCode:type.code,pageTypeName:type.name,source:'MANUAL'}};});
  Object.assign(f.ctx,{workspace:()=>work,compute:()=>items,key:(...parts)=>parts.join('|'),canon:value=>String(value??'').normalize('NFKC').trim().toUpperCase(),dateParts:()=>({dd:'02/12/2026',mm:'12/02/26'}),OFFLINE_CONFIG_PATCHES:{Huyenbtt:{}}});
  vm.runInContext(app.match(/^const BUILD_MEDIA_PRESETS=.*$/m)[0],f.ctx);
  for(const name of ['templateKey','activeTemplate','buildMediaInput','seasonalBuildInput','seasonalBuildErrors','buildData'])vm.runInContext(source(name),f.ctx);
  // Replace the fixture's original build with the actual app pipeline, then apply
  // the same post-processing used by the generated Pilot.
  const build=()=>f.ctx.messWelcomeApply(f.ctx.buildData());
  return {...f,work,items,build};
}
test('actual mixed-type Build and production XLSX preserve Title, media, budget and all unrelated columns',async()=>{
  const f=realBuildFixture(),before=f.build(),custom=f.make('New product','Chào {{user_first_name}} · Sản phẩm mới','Tư vấn\nĐăng ký');
  const page=f.items[0].pageSelection.pageId;f.ctx.messWelcomeAssign(page,custom.id);
  const result=f.build();assert.equal(result.ready,true);assert.deepEqual(plain(result.errors),[]);
  for(const [i,row]of result.rows.entries())for(const key of before.headers)if(key!=='Page Welcome Message'||f.items[i].pageSelection.pageId!==page)assert.equal(row[key],before.rows[i][key],key);
  for(const [i,item]of f.items.entries())if(item.pageSelection.pageId===page)assert.equal(result.rows[i]['Page Welcome Message'],custom.raw);
  const ExcelJS=new Function('module','exports','setTimeout','clearTimeout',scripts.find(s=>/\bid="vendor"/.test(s[1]))[2]+'\nreturn module.exports;')({exports:{}},{},setTimeout,clearTimeout);
  const exporter=new Function('env','const {C,ExcelJS,capture,guard,download,notice}=env;\n'+source('exportXlsx')+'\nreturn exportXlsx;')({C:f.ctx.C,ExcelJS,capture:()=> 'scope',guard:()=>{},download:()=>{},notice:()=>{}});
  const data=await exporter(Array.from(result.headers),Array.from(result.rows),'test.xlsx'),book=new ExcelJS.Workbook();await book.xlsx.load(data);const sheet=book.worksheets[0],col=Array.from(result.headers).indexOf('Page Welcome Message')+1;
  for(const [i,item]of f.items.entries())assert.equal(sheet.getCell(i+2,col).value,item.pageSelection.pageId===page?custom.raw:before.rows[i]['Page Welcome Message']);
});
test('a new Page must be assigned, while explicit pre-existing build errors still block export',()=>{
  const f=fixture();f.state();const b={items:[{pageSelection:{pageId:'new',pageTypeId:f.registry().pageTypes[0].typeId}}],rows:[{}],headers:[],errors:['existing error'],warnings:[],ready:false};const out=f.ctx.messWelcomeApply(b);assert.equal(out.ready,false);assert(out.errors.includes('existing error'));assert(out.errors.some(e=>e.includes('chưa gán mẫu')));
});
test('build wiring initializes after prior configuration repairs without adding network calls or polling',()=>{
  const prepare=readFileSync(new URL('../prepare.mjs',import.meta.url),'utf8');assert(prepare.includes("readFile(resolve(here,'mess-welcome.js')"));assert(prepare.includes('+pilotRepairHuyenMessConfig()+messWelcomeInitAll();'));assert(prepare.includes("copyFile(resolve(here,'mess-welcome.css')"));assert(!addon.includes('fetch('));assert(!addon.includes('setInterval('));
});
test('first-time upgrade initializes Huyen from her repaired current message, not the earlier 3-subject seed',()=>{
  const f=fixture();const policy=JSON.parse(readFileSync(new URL('../huyen-mess-template.json',import.meta.url),'utf8'));
  f.ctx.PILOT_HUYEN_MESS_TARGET=policy;
  vm.runInContext(readFileSync(new URL('../pilot-huyen-mess-config.js',import.meta.url),'utf8'),f.ctx);
  f.ctx.pilotRepairHuyenMessConfig();f.ctx.messWelcomeInitAll();
  const preset=f.state().presets[0];assert.equal(preset.raw,policy.fixed['Page Welcome Message']);assert.equal(JSON.parse(preset.raw).template_id,'1416645633606136');
});
