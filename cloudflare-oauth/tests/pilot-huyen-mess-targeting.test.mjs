import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8'),scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
const seed=JSON.parse(scripts.find(s=>/\bid="seed"/.test(s[1]))[2]),core=scripts.find(s=>/\bid="core"/.test(s[1]))[2],app=scripts.find(s=>s[2].includes('function normalizedFive()'))[2];
const policy=JSON.parse(readFileSync(new URL('../huyen-mess-targeting.json',import.meta.url),'utf8'));
const oldPolicy=JSON.parse(readFileSync(new URL('../huyen-mess-template.json',import.meta.url),'utf8'));
const addon=readFileSync(new URL('../pilot-huyen-mess-targeting.js',import.meta.url),'utf8');
const plain=v=>JSON.parse(JSON.stringify(v)),scope='gia-su-toan-khtn|MESS';
function source(name){const m=new RegExp('^(?:async )?function '+name+'\\(','m').exec(app);assert(m,name);const rest=app.slice(m.index),first=rest.indexOf('\n');if(name==='exportXlsx')return rest.slice(0,first);const next=rest.slice(first+1).search(/^(?:async )?function /m);return next<0?rest:rest.slice(0,first+1+next);}
function fixture(){
  const db={users:structuredClone(seed.users),session:{user:'Huyenbtt',warehouse:'gia-su-toan-khtn',channel:'MESS'},warehouses:[],scopes:{'Huyenbtt|gia-su-toan-khtn|MESS':{buildEdits:{row0:{Cities:'old city override',Regions:'old regions',Neighborhoods:'old ward','Excluded Custom Audiences':'old audience',Title:'Keep title','Ad Set Daily Budget':377777,'Image Hash':'Keep media','Page Welcome Message':'Keep row message'}},budgetOverride:499999}}};
  const person=()=>db.users.find(u=>u.id==='Huyenbtt');
  const context=vm.createContext({db,SEED:structuredClone(seed),clone:structuredClone,user:person,wh:()=>({id:'gia-su-toan-khtn'}),PILOT_HUYEN_MESS_TARGET:oldPolicy,PILOT_HUYEN_MESS_TARGETING:policy,buildData:()=>({rows:[],errors:[],headers:[],ready:true}),settingsView:()=>'',configNav:()=>'',simpleRegistryView:()=>'',perform:()=>{},document:{addEventListener:()=>{}},id:()=> 'synthetic',save:()=>{}});
  vm.runInContext(core+';var C=SieuCore.default;\n'+readFileSync(new URL('../pilot-huyen-mess-config.js',import.meta.url),'utf8'),context);context.pilotRepairHuyenMessConfig();
  vm.runInContext(readFileSync(new URL('../mess-welcome.js',import.meta.url),'utf8'),context);context.messWelcomeInitAll();
  // Represent deliberate edits made after the earlier full-template migration.
  db.scopes['Huyenbtt|gia-su-toan-khtn|MESS'].buildEdits.row0={Cities:'old city override',Regions:'old regions',Neighborhoods:'old ward','Excluded Custom Audiences':'old audience',Title:'Keep title','Ad Set Daily Budget':377777,'Image Hash':'Keep media','Page Welcome Message':'Keep row message'};db.scopes['Huyenbtt|gia-su-toan-khtn|MESS'].budgetOverride=499999;
  vm.runInContext(addon,context);return {db,context,person:person(),repair:()=>context.pilotRepairHuyenMessTargeting()};
}
test('approved targeting preserves exact Meta city names/radii, province coverage, ward and seven exclusions',()=>{
  assert.equal(policy.fields.Cities.split(';').length,32);assert.equal(policy.fields.Regions.split(',').length,19);assert.equal(policy.fields['Excluded Custom Audiences'].split(',').length,7);
  assert(policy.fields.Cities.includes('Bac Ninh, Bắc Ninh Province, Vietnam +23km'));assert(policy.fields.Cities.includes('Ben Tre, Bến Tre Province, Vietnam +24km'));assert(policy.fields.Cities.includes('Can Tho, Cần Thơ, Vietnam +25km'));assert(policy.fields.Cities.includes('Hai Duong, Hải Dương Province, Vietnam +25km'));assert(policy.fields.Cities.includes('Hai Phong, Haiphong, Vietnam +25km'));
  assert(!policy.fields.Cities.includes('Thuan Thanh'));assert(!policy.fields.Cities.includes('Vi Thanh'));assert(policy.fields.Regions.includes('Ninh Thuận Province VN'));assert(policy.fields.Regions.includes('Hậu Giang Province VN'));assert(!policy.fields.Regions.includes('Bình Dương Province VN'));assert.equal(policy.fields.Neighborhoods,'Binh Hoa, Bình Dương Province, Vietnam');
});
test('migration changes only four fixed fields in Huyen Gia su MESS and adds Neighborhoods without duplicated columns',()=>{
  const f=fixture(),before=plain(f.person.templates[scope]);assert.equal(f.repair(),1);const after=f.person.templates[scope];
  for(const [name,value]of Object.entries(policy.fields)){const fields=after.payload.fields.filter(x=>x.columnName===name);assert.equal(fields.length,1);assert.equal(fields[0].fixedValue,value);assert.equal(fields[0].source,'FIXED');assert.equal(fields[0].enabled,true);assert.equal(fields[0].archived,false);}
  for(const field of before.payload.fields)if(!(field.columnName in policy.fields))assert.deepEqual(plain(after.payload.fields.find(x=>x.id===field.id)),field);
  assert.equal(after.version,before.version+1);assert.equal(after.payload.fields.length,before.payload.fields.length+1);assert.deepEqual(plain(f.person.pilotHuyenMessTargetingV2.before.active),before);
});
test('all other users, warehouses, CD, global settings, welcome presets and assignments remain identical',()=>{
  const f=fixture(),before=plain(f.db);f.repair();const person=f.person,prior=before.users.find(x=>x.id==='Huyenbtt');
  assert.deepEqual(plain(f.db.users.filter(x=>x.id!=='Huyenbtt')),before.users.filter(x=>x.id!=='Huyenbtt'));
  for(const key of Object.keys(prior.templates))if(key!==scope)assert.deepEqual(plain(person.templates[key]),prior.templates[key]);
  for(const key of ['config','draft','workflows','workflowDrafts','messWelcomeByWarehouseV1','pilotHuyenMessFixV1'])assert.deepEqual(plain(person[key]??null),prior[key]??null,key);
});
test('old targeting overrides are backed up and removed, while Title/budget/media/row message survive',()=>{
  const f=fixture();f.repair();const work=f.db.scopes['Huyenbtt|gia-su-toan-khtn|MESS'];assert.equal(work.budgetOverride,499999);
  assert.deepEqual(work.buildEdits.row0,{Title:'Keep title','Ad Set Daily Budget':377777,'Image Hash':'Keep media','Page Welcome Message':'Keep row message'});
  assert.deepEqual(plain(f.person.pilotHuyenMessTargetingV2.before.buildEdits.row0),{Cities:'old city override',Regions:'old regions',Neighborhoods:'old ward','Excluded Custom Audiences':'old audience'});
});
test('draft targeting is repaired and stale receipt invalidated; unrelated draft/receipt stay unchanged',()=>{
  const f=fixture();f.person.templateDrafts={[scope]:structuredClone(f.person.templates[scope].payload),other:{marker:'keep'}};f.person.templateTests={[scope]:{old:true},other:{marker:'keep'}};
  f.repair();for(const [column,value]of Object.entries(policy.fields))assert.equal(f.person.templateDrafts[scope].fields.find(x=>x.columnName===column).fixedValue,value);
  assert(!f.person.templateTests[scope]);assert.deepEqual(f.person.templateDrafts.other,{marker:'keep'});assert.deepEqual(f.person.templateTests.other,{marker:'keep'});
});
test('migration is idempotent and does not undo later deliberate configuration edits or create missing profiles',()=>{
  const f=fixture();f.repair();f.person.templates[scope].payload.fields.find(x=>x.columnName==='Cities').fixedValue='Later deliberate city';const snapshot=JSON.stringify(f.db);assert.equal(f.repair(),0);assert.equal(JSON.stringify(f.db),snapshot);assert.equal(f.context.pilotRepairHuyenMessTargeting({users:[]}),0);
});
function buildFixture(){
  const f=fixture(),reg=f.person.registries['gia-su-toan-khtn'],work=f.db.scopes['Huyenbtt|gia-su-toan-khtn|MESS'];work.buildEdits={};delete work.budgetOverride;work.buildDate='2026-12-05';work.startTime='17:00';
  const items=reg.pageTypes.filter(t=>t.isActive).map((type,i)=>{const page=reg.pages.find(p=>p.isActive&&p.pageTypeIds.includes(type.typeId));return {id:'row'+i,selected:true,rawContent:'TO'+(2600+i)+'ANV'+(350+i),contentCode:'TO'+(2600+i),mixCode:'TO'+(2600+i)+'ANV'+(350+i),source:{contentCode:'TO'+(2600+i),mediaCode:'ANV'+(350+i)},caption:'Synthetic caption '+i,voice:'BRAND',format:'VIDEO',subject:'TOAN',errors:[],warnings:[],override:{},messTitle:type.messTitle,contentRuleResolution:{status:'NONE'},pageSelection:{pageId:page.pageId,pageName:page.name,pageTypeId:type.typeId,pageTypeCode:type.code,pageTypeName:type.name,source:'MANUAL'}};});
  Object.assign(f.context,{workspace:()=>work,compute:()=>items,registry:()=>reg,key:(...parts)=>parts.join('|'),canon:v=>String(v??'').normalize('NFKC').trim().toUpperCase(),dateParts:()=>({dd:'05/12/2026',mm:'12/05/26'}),OFFLINE_CONFIG_PATCHES:{Huyenbtt:{}}});
  vm.runInContext(app.match(/^const BUILD_MEDIA_PRESETS=.*$/m)[0],f.context);for(const name of ['templateKey','activeTemplate','buildMediaInput','seasonalBuildInput','seasonalBuildErrors','buildData'])vm.runInContext(source(name),f.context);
  return {...f,build:()=>f.context.buildData(),items,work};
}
test('actual Build across Page types changes only targeting; Title/welcome/budget/Page/media retain their values',()=>{
  const f=buildFixture(),before=f.build();f.repair();const after=f.build();assert.equal(after.ready,true);assert.equal(after.rows.length,f.items.length);
  for(const [i,row]of after.rows.entries()){
    for(const [field,value]of Object.entries(policy.fields))assert.equal(row[field],value,field);
    for(const field of before.headers)if(!(field in policy.fields))assert.equal(row[field],before.rows[i][field],field);
  }
});
test('real XLSX roundtrip retains city radii/accents, Regions, Neighborhoods and exclusions as exact strings',async()=>{
  const f=buildFixture();f.repair();const result=f.build(),vendor=scripts.find(s=>/\bid="vendor"/.test(s[1]))[2],ExcelJS=new Function('module','exports','setTimeout','clearTimeout',vendor+'\nreturn module.exports;')({exports:{}},{},setTimeout,clearTimeout);
  const exporter=new Function('C','ExcelJS','capture','guard','download','notice',source('exportXlsx')+';return exportXlsx;')(f.context.C,ExcelJS,()=>'',()=>{},()=>{},()=>{});
  const bytes=await exporter(Array.from(result.headers),Array.from(result.rows),'huyen.xlsx'),book=new ExcelJS.Workbook();await book.xlsx.load(bytes);const sheet=book.worksheets[0],headers=sheet.getRow(1).values.slice(1);
  for(let i=2;i<=sheet.rowCount;i++)for(const [field,value]of Object.entries(policy.fields))assert.equal(sheet.getCell(i,headers.indexOf(field)+1).value,value,field);
});
test('build initializes targeting after welcome migration and earlier Huyen/My repairs, without changing runtime export or Scale',()=>{
  const prepare=readFileSync(new URL('../prepare.mjs',import.meta.url),'utf8');assert(prepare.includes('+messWelcomeInitAll()+pilotRepairHuyenMessTargeting();'));
  assert(!addon.includes('buildData='));assert(!addon.includes('scaleData='));assert(!addon.includes('fetch('));assert(!addon.includes('setInterval('));
});
