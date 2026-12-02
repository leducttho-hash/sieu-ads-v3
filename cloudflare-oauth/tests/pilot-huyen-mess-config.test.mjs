import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
const app=scripts.find(script=>script[2].includes('function normalizedFive()'))[2],core=scripts.find(script=>/\bid="core"/.test(script[1]))[2];
const seed=JSON.parse(scripts.find(script=>/\bid="seed"/.test(script[1]))[2]);
const policy=JSON.parse(readFileSync(new URL('../huyen-mess-template.json',import.meta.url),'utf8'));
const code=readFileSync(new URL('../pilot-huyen-mess-config.js',import.meta.url),'utf8');
const scope='gia-su-toan-khtn|MESS',plain=value=>JSON.parse(JSON.stringify(value));
function source(name){
  const match=new RegExp('^(?:async )?function '+name+'\\(','m').exec(app);assert(match,name);
  const rest=app.slice(match.index),first=rest.indexOf('\n');if(name==='exportXlsx')return rest.slice(0,first);
  const next=rest.slice(first+1).search(/^(?:async )?function /m);return next<0?rest:rest.slice(0,first+1+next);
}
function fixture(){
  const state={users:structuredClone(seed.users),session:{user:'Huyenbtt',warehouse:'gia-su-toan-khtn',channel:'MESS'},scopes:{
    'Huyenbtt|gia-su-toan-khtn|MESS':{budgetOverride:298888,buildEdits:{row0:{'Location Types':'home, recent, frequently_in','Page Welcome Message':'old 3 subjects','Use Page as Actor':'Yes','Ad Set Daily Budget':298888,Title:'Own title','Campaign Name':'Own campaign','Image Hash':'own-image'}}},
    'Huyenbtt|legacy|MESS':{budgetOverride:200000,buildEdits:{old:{'Excluded Custom Audiences':'old','Ad Set Daily Budget':100000,Body:'Keep my caption'}}},
    'Huyenbtt|tieu-hoc|CD':{budgetOverride:300009,buildEdits:{row0:{'Campaign Status':'PAUSED'}}},
    'Mynnh|gia-su-toan-khtn|MESS':{budgetOverride:123456,buildEdits:{row0:{'Page Welcome Message':'My'}}}
  }};
  const person=state.users.find(person=>person.id==='Huyenbtt');
  const ctx=vm.createContext({db:state,SEED:structuredClone(seed),clone:structuredClone,PILOT_HUYEN_MESS_TARGET:structuredClone(policy)});
  vm.runInContext(core+';var C=SieuCore.default;\n'+code,ctx);
  return {state,person,ctx,repair:()=>ctx.pilotRepairHuyenMessConfig(state)};
}
test('reviewed target includes all 60 columns, 8 exclusion audiences, 18 Regions and the full approved welcome JSON',()=>{
  assert.equal(policy.headers.length,60);assert.equal(new Set(policy.headers).size,60);
  assert.equal(policy.fixed['Excluded Custom Audiences'].split(', ').length,8);
  assert.equal(policy.fixed.Regions.split(', ').length,18);
  assert.equal(policy.fixed['Location Types'],'home, recent');assert.equal(policy.dailyBudget,288888);
  assert.equal(policy.fixed['Campaign Status'],'ACTIVE');assert.equal(policy.fixed['Use Page as Actor'],'No');
  const welcome=JSON.parse(policy.fixed['Page Welcome Message']);
  assert.deepEqual(welcome.text_format.message.ice_breakers.map(value=>value.title),[
    'Tư vấn lớp Gia sư Toán 1 kèm 1','Đăng ký kiểm tra học lực miễn phí Gia sư Toán 1 kèm 1','Học phí Gia sư Toán 1 kèm 1 và ưu đãi']);
  assert.equal(welcome.template_id,'1416645633606136');assert.equal(welcome.performance_booster_enabled,true);assert.equal(welcome.auto_follow_up_disabled,true);
  for(const section of ['text_format','image_format','video_format'])assert(welcome[section].message.text.includes('1 kèm 1'));
});
test('every Huyen MESS active template matches the approved schema and all fixed settings',()=>{
  const f=fixture();f.person.templates['extra|MESS']=structuredClone(f.person.templates[scope]);const before=structuredClone(f.person.templates);
  assert.equal(f.repair(),1);
  for(const [key,template]of Object.entries(f.person.templates))if(key.endsWith('|MESS')){
    assert.deepEqual(Array.from(template.payload.fields,field=>field.columnName),policy.headers);
    assert.equal(template.version,before[key].version+1);
    for(const field of template.payload.fields){
      const dynamic=policy.dynamic[field.columnName];assert.equal(field.source,dynamic?.[0]||'FIXED');
      if(dynamic)assert.equal(field.sourceKey||'',dynamic[1]);else assert.equal(String(field.fixedValue),String(policy.fixed[field.columnName]));
    }
  }
  assert.equal(f.person.config.messOverrides['Ad Set Daily Budget'],'288888');
  assert.equal(f.person.workflows.MESS.dailyBudget,288888);
  assert.deepEqual(f.person.config.messSchema.map(field=>field.header),policy.headers);
});
test('My/Tho, Huyen CD and Page/Title routing are completely unchanged',()=>{
  const f=fixture(),otherUsers=structuredClone(f.state.users.filter(person=>person.id!=='Huyenbtt'));
  const cd=structuredClone(Object.fromEntries(Object.entries(f.person.templates).filter(([key])=>key.endsWith('|CD'))));
  const config=structuredClone(f.person.config),registries=structuredClone(f.person.registries),cdWork=structuredClone(f.state.scopes['Huyenbtt|tieu-hoc|CD']);
  const myWork=structuredClone(f.state.scopes['Mynnh|gia-su-toan-khtn|MESS']);
  f.repair();assert.deepEqual(f.state.users.filter(person=>person.id!=='Huyenbtt'),otherUsers);
  assert.deepEqual(Object.fromEntries(Object.entries(f.person.templates).filter(([key])=>key.endsWith('|CD'))),cd);
  for(const key of Object.keys(config))if(!['messOverrides','messSchema'].includes(key))assert.deepEqual(f.person.config[key],config[key]);
  assert.deepEqual(f.person.registries,registries);assert.deepEqual(f.state.scopes['Huyenbtt|tieu-hoc|CD'],cdWork);assert.deepEqual(f.state.scopes['Mynnh|gia-su-toan-khtn|MESS'],myWork);
});
test('old drafts and test receipts cannot silently reactivate the previous MESS template',()=>{
  const f=fixture();f.person.templateDrafts={[scope]:structuredClone(f.person.templates[scope].payload),'tieu-hoc|CD':{keep:true}};
  f.person.templateTests={[scope]:{old:true},'tieu-hoc|CD':{keep:true}};
  f.person.draft=structuredClone(f.person.config);f.person.workflowDrafts={MESS:structuredClone(f.person.workflows.MESS)};
  f.repair();assert.deepEqual(Array.from(f.person.templateDrafts[scope].fields,field=>field.columnName),policy.headers);
  assert(!f.person.templateTests[scope]);assert.deepEqual(f.person.templateTests['tieu-hoc|CD'],{keep:true});assert.deepEqual(f.person.templateDrafts['tieu-hoc|CD'],{keep:true});
  assert.equal(f.person.draft.messOverrides['Page Welcome Message'],policy.fixed['Page Welcome Message']);assert.equal(f.person.workflowDrafts.MESS.dailyBudget,288888);
});
test('stale MESS fixed-setting and budget edits are cleared once, backed up, and unrelated creative edits survive',()=>{
  const f=fixture(),old=structuredClone(f.state.scopes['Huyenbtt|gia-su-toan-khtn|MESS']);f.repair();
  const work=f.state.scopes['Huyenbtt|gia-su-toan-khtn|MESS'];assert(!('budgetOverride'in work));
  assert.deepEqual(work.buildEdits.row0,{Title:'Own title','Campaign Name':'Own campaign','Image Hash':'own-image'});
  assert.equal(f.state.scopes['Huyenbtt|legacy|MESS'].buildEdits.old.Body,'Keep my caption');
  const backup=f.person.pilotHuyenMessFixV1.before;assert.equal(backup.workspaces['Huyenbtt|gia-su-toan-khtn|MESS'].budgetOverride,old.budgetOverride);
  assert.equal(backup.templates[scope].payload.fields.find(field=>field.columnName==='Campaign Status').fixedValue,'PAUSED');
});
test('subsequent reloads preserve new deliberate budget/config edits rather than reapplying the migration',()=>{
  const f=fixture();f.repair();f.state.scopes['Huyenbtt|gia-su-toan-khtn|MESS'].budgetOverride=400000;
  f.person.templates[scope].payload.fields.find(field=>field.columnName==='Age Max').fixedValue='48';
  const snapshot=JSON.stringify(f.state);assert.equal(f.repair(),0);assert.equal(JSON.stringify(f.state),snapshot);
  assert.equal(f.ctx.pilotRepairHuyenMessConfig({users:[]}),0);
});
function buildFixture(){
  const f=fixture(),work=f.state.scopes['Huyenbtt|gia-su-toan-khtn|MESS'],person=f.person,reg=person.registries['gia-su-toan-khtn'];
  work.buildDate='2026-12-02';work.startTime='16:38';
  const items=reg.pageTypes.filter(type=>type.isActive).map((type,index)=>{
    const page=reg.pages.find(page=>page.isActive&&page.pageTypeIds.includes(type.typeId));
    const media=(index%2?'ANA':'ANV')+(400+index)+'K1',mix='TO'+(2600+index)+media;
    return {id:'row'+index,selected:true,rawContent:mix,contentCode:'TO'+(2600+index),mixCode:mix,
      source:{contentCode:'TO'+(2600+index),mediaCode:media},caption:'Current Daily caption '+index,voice:'BRAND',format:index%2?'ANH':'VIDEO',subject:'TOAN',errors:[],warnings:[],override:{},messTitle:type.messTitle,messTitleSource:'Page Type',contentRuleResolution:{status:'NONE'},
      pageSelection:{pageId:page.pageId,pageName:page.name,pageTypeId:type.typeId,pageTypeCode:type.code,pageTypeName:type.name,source:'MANUAL'}};
  });
  Object.assign(f.ctx,{user:()=>person,workspace:()=>work,compute:()=>items,registry:()=>reg,wh:()=>({id:'gia-su-toan-khtn',name:'Gia sư'}),key:(...parts)=>parts.join('|'),
    canon:value=>String(value??'').normalize('NFKC').trim().toUpperCase(),dateParts:()=>({dd:'02/12/2026',mm:'12/02/26'}),OFFLINE_CONFIG_PATCHES:{Huyenbtt:{}}});
  vm.runInContext(app.match(/^const BUILD_MEDIA_PRESETS=.*$/m)[0],f.ctx);
  for(const name of ['templateKey','activeTemplate','buildMediaInput','seasonalBuildInput','seasonalBuildErrors','buildData'])vm.runInContext(source(name),f.ctx);
  return {...f,items,work,build:()=>f.ctx.buildData()};
}
test('real Build across all four Huyen MESS Page types matches every fixed field while Page, Title, media and Daily caption remain dynamic',()=>{
  const f=buildFixture();f.repair();const b=f.build();assert.equal(b.rows.length,4);assert.deepEqual(Array.from(b.errors),[]);assert.equal(b.ready,true);assert.deepEqual(Array.from(b.headers),policy.headers);
  for(const [index,row]of b.rows.entries()){
    for(const [key,value]of Object.entries(policy.fixed))assert.equal(String(row[key]),String(value),key);
    assert.equal(Number(row['Ad Set Daily Budget']),288888);assert.equal(row.Body,'Current Daily caption '+index);
    assert.equal(row['Link Object ID'],'o:'+f.items[index].pageSelection.pageId);
    assert.equal(row.Title,index===0?'Own title':f.items[index].messTitle);
    for(const key of ['Campaign ID','Ad Set ID','Ad ID','Preview Link','Permalink'])assert.equal(row[key]||'','',key+' must not copy old ads');
    assert.equal(row['Creative Type'],index%2?'Link Page Post Ad':'Video Page Post Ad');
    assert.equal(row['Video ID'],index%2?'':'123456789');
    assert(!Object.values(row).some(value=>String(value).includes('1465962299060324')),'old sample video is not reused');
  }
  assert.equal(b.rows[0]['Campaign Name'],'Own campaign');assert.equal(b.rows[0]['Image Hash'],'own-image');
});
test('manual budget changes after the update retain their existing precedence',()=>{
  const f=buildFixture();f.repair();f.work.budgetOverride=350000;f.work.buildEdits.row1={'Ad Set Daily Budget':360000};
  const b=f.build();assert.deepEqual(Array.from(b.rows,row=>Number(row['Ad Set Daily Budget'])),[350000,360000,350000,350000]);
});
test('real production XLSX roundtrip has the target 60 columns and matching fixed settings for every Page type',async()=>{
  const f=buildFixture();f.repair();const b=f.build(),vendor=scripts.find(script=>/\bid="vendor"/.test(script[1]))[2];
  const ExcelJS=new Function('module','exports','setTimeout','clearTimeout',vendor+'\nreturn module.exports;')({exports:{}},{},setTimeout,clearTimeout);
  const exporter=new Function('env','const {C,ExcelJS,capture,guard,download,notice}=env;\n'+source('exportXlsx')+'\nreturn exportXlsx;')({C:f.ctx.C,ExcelJS,capture:()=> 'scope',guard:()=>{},download:()=>{},notice:()=>{}});
  const buffer=await exporter(Array.from(b.headers),Array.from(b.rows),'test.xlsx'),book=new ExcelJS.Workbook();await book.xlsx.load(buffer);
  const sheet=book.worksheets[0],headers=sheet.getRow(1).values.slice(1);assert.deepEqual(headers,policy.headers);assert.equal(sheet.rowCount,5);
  for(const [column,value]of Object.entries(policy.fixed))for(let row=2;row<=5;row++)assert.equal(String(sheet.getCell(row,headers.indexOf(column)+1).value??''),String(value));
});
test('startup includes the one-time Huyen repair and preserves the My CD repair without a new runtime dependency',()=>{
  const prepare=readFileSync(new URL('../prepare.mjs',import.meta.url),'utf8');
  assert(prepare.includes("readFile(resolve(here,'huyen-mess-template.json')"));assert(prepare.includes('pilotRepairHuyenMessConfig()'));
  assert(prepare.includes('pilotRepairMyCdWebsiteConfig()'));assert(!code.includes('fetch('));assert(!code.includes('setInterval('));
});
