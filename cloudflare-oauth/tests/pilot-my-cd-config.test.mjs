import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
const app=scripts.find(script=>script[2].includes('function normalizedFive()'))[2];
const core=scripts.find(script=>/\bid="core"/.test(script[1]))[2];
const seed=JSON.parse(scripts.find(script=>/\bid="seed"/.test(script[1]))[2]);
const code=readFileSync(new URL('../pilot-my-cd-config.js',import.meta.url),'utf8');
const expected={
  'Campaign Objective':'Outcome Sales','Campaign Bid Strategy':'Highest volume or value',
  'Destination Type':'WEBSITE','Optimization Goal':'OFFSITE_CONVERSIONS',
  'Optimized Conversion Tracking Pixels':'tp:885764915601470','Optimized Event':'COMPLETE_REGISTRATION',
  'Conversion Tracking Pixels':'tp:885764915601470'
};
function source(name){
  const match=new RegExp('^(?:async )?function '+name+'\\(','m').exec(app);assert(match,name);
  const rest=app.slice(match.index),first=rest.indexOf('\n');
  if(name==='exportXlsx')return rest.slice(0,first);
  const next=rest.slice(first+1).search(/^(?:async )?function /m);
  return next<0?rest:rest.slice(0,first+1+next);
}
const my=state=>state.users.find(person=>person.id==='Mynnh');
const values=person=>Object.fromEntries(person.templates['tieu-hoc|CD'].payload.fields.map(field=>[field.columnName,field.fixedValue]));
function fixture(){
  const db={users:structuredClone(seed.users),session:{user:'Mynnh',warehouse:'tieu-hoc',channel:'CD'},scopes:{
    'Mynnh|tieu-hoc|CD':{buildEdits:{row0:{'Destination Type':'WEBSITE_AND_APP','Optimization Goal':'VALUE','Optimized Event':'PURCHASE','Campaign Daily Budget':350009,Title:'Own title'}}},
    'Mynnh|gia-su-toan-khtn|MESS':{buildEdits:{row0:{'Destination Type':'MESSENGER'}}},
    'Huyenbtt|tieu-hoc|CD':{buildEdits:{row0:{'Destination Type':'UNDEFINED'}}},
    'ThoLD|thcs|CD':{buildEdits:{row0:{'Optimization Goal':'OFFSITE_CONVERSIONS'}}}
  }};
  const ctx=vm.createContext({db,SEED:structuredClone(seed),clone:structuredClone});
  vm.runInContext(core+';var C=SieuCore.default;\n'+code,ctx);
  return {ctx,db,person:my(db),repair:()=>ctx.pilotRepairMyCdWebsiteConfig(db)};
}
test('My original has an unspecified destination; repair pins the complete website registration setup',()=>{
  const f=fixture(),before=values(f.person);
  assert.equal(before['Destination Type'],'UNDEFINED');
  for(const [field,value]of Object.entries(expected))if(field!=='Destination Type')assert.equal(before[field],value,'same value as supplied original');
  const priorVersion=f.person.templates['tieu-hoc|CD'].version;
  assert.equal(f.repair(),1);
  for(const [field,value]of Object.entries(expected))assert.equal(values(f.person)[field],value);
  assert.equal(f.person.templates['tieu-hoc|CD'].version,priorVersion+1);
  assert.equal(f.person.pilotCdWebsiteFixV1.before.active.payload.fields.find(field=>field.columnName==='Destination Type').fixedValue,'UNDEFINED');
});
test('only the seven intended fields change; targeting, schema order, Page/media and budget fields remain identical',()=>{
  const f=fixture(),active=structuredClone(f.person.templates['tieu-hoc|CD']),otherTemplates=Object.fromEntries(Object.entries(f.person.templates).filter(([key])=>key!=='tieu-hoc|CD'));
  const rest=structuredClone({...f.person,templates:undefined,localVersion:undefined});
  f.repair();const after=f.person.templates['tieu-hoc|CD'];
  assert.deepEqual(after.payload.fields.map(field=>field.columnName),active.payload.fields.map(field=>field.columnName));
  for(const field of active.payload.fields)if(!(field.columnName in expected))assert.deepEqual(after.payload.fields.find(candidate=>candidate.id===field.id),field);
  assert.deepEqual(Object.fromEntries(Object.entries(f.person.templates).filter(([key])=>key!=='tieu-hoc|CD')),otherTemplates);
  assert.deepEqual({...f.person,templates:undefined,localVersion:undefined,pilotCdWebsiteFixV1:undefined},{...rest,pilotCdWebsiteFixV1:undefined});
});
test('Huyen, Tho, MESS and other warehouses are unchanged',()=>{
  const f=fixture(),others=structuredClone(f.db.users.filter(person=>person.id!=='Mynnh'));
  const scopes=structuredClone(Object.fromEntries(Object.entries(f.db.scopes).filter(([key])=>key!=='Mynnh|tieu-hoc|CD')));
  f.repair();assert.deepEqual(f.db.users.filter(person=>person.id!=='Mynnh'),others);
  assert.deepEqual(Object.fromEntries(Object.entries(f.db.scopes).filter(([key])=>key!=='Mynnh|tieu-hoc|CD')),scopes);
});
test('stale row overrides cannot undo the template repair; unrelated edits survive and removed values are backed up',()=>{
  const f=fixture();f.repair();const edits=f.db.scopes['Mynnh|tieu-hoc|CD'].buildEdits.row0;
  assert.deepEqual(edits,{'Campaign Daily Budget':350009,Title:'Own title'});
  const saved=f.person.pilotCdWebsiteFixV1.before.buildEdits['Mynnh|tieu-hoc|CD'].row0;
  assert.deepEqual(JSON.parse(JSON.stringify(saved)),{'Destination Type':'WEBSITE_AND_APP','Optimization Goal':'VALUE','Optimized Event':'PURCHASE'});
});
test('an existing draft receives the same scoped correction and its old test receipt is invalidated',()=>{
  const f=fixture();f.person.templateDrafts={'tieu-hoc|CD':structuredClone(f.person.templates['tieu-hoc|CD'].payload),'other|CD':{marker:'keep'}};
  f.person.templateTests={'tieu-hoc|CD':{fingerprint:'stale'},'other|CD':{marker:'keep'}};
  f.person.templateDrafts['tieu-hoc|CD'].fields.find(field=>field.columnName==='Optimization Goal').fixedValue='VALUE';
  f.repair();assert(!f.person.templateTests['tieu-hoc|CD']);assert.deepEqual(f.person.templateTests['other|CD'],{marker:'keep'});
  assert.deepEqual(f.person.templateDrafts['other|CD'],{marker:'keep'});
  for(const [column,value]of Object.entries(expected))assert.equal(f.person.templateDrafts['tieu-hoc|CD'].fields.find(field=>field.columnName===column).fixedValue,value);
});
test('missing or disabled settings are restored without duplicate headers',()=>{
  const f=fixture(),payload=f.person.templates['tieu-hoc|CD'].payload;
  payload.fields=payload.fields.filter(field=>field.columnName!=='Destination Type');
  const pixel=payload.fields.find(field=>field.columnName==='Optimized Conversion Tracking Pixels');pixel.enabled=false;pixel.archived=true;pixel.source='WORKFLOW';pixel.sourceKey='WRONG';
  f.repair();const fields=f.person.templates['tieu-hoc|CD'].payload.fields;
  for(const [column,value]of Object.entries(expected)){
    const hits=fields.filter(field=>field.columnName===column);assert.equal(hits.length,1);
    assert.equal(hits[0].fixedValue,value);assert.equal(hits[0].source,'FIXED');assert.equal(hits[0].enabled,true);assert.equal(hits[0].archived,false);
  }
});
test('new local profiles without a saved warehouse template receive the existing bundled template with the scoped correction',()=>{
  const f=fixture();delete f.person.templates['tieu-hoc|CD'];assert.equal(f.repair(),1);assert.equal(values(f.person)['Destination Type'],'WEBSITE');
});
test('migration is one-time and does not reset later deliberate configuration changes',()=>{
  const f=fixture();f.repair();f.person.templates['tieu-hoc|CD'].payload.fields.find(field=>field.columnName==='Optimized Conversion Tracking Pixels').fixedValue='tp:999999';
  const before=JSON.stringify(f.db);assert.equal(f.repair(),0);assert.equal(JSON.stringify(f.db),before);
  assert.equal(f.ctx.pilotRepairMyCdWebsiteConfig({users:[]}),0);
});

function buildFixture(){
  const f=fixture(),person=f.person,work=f.db.scopes['Mynnh|tieu-hoc|CD'];work.buildDate='2026-11-29';work.startTime='10:00';
  const reg=person.registries['tieu-hoc'],page=reg.pages.find(page=>page.pageId==='1226963763834653'),type=reg.pageTypes.find(type=>type.typeId===page.pageTypeIds[0]);
  const items=Array.from({length:7},(_,i)=>({id:'row'+i,selected:true,rawContent:'TYC'+(836+i),contentCode:'TYC'+(836+i),mixCode:'TYC'+(836+i)+'TYV'+(436+i),
    source:{contentCode:'TYC'+(836+i),mediaCode:'TYV'+(436+i)},caption:'Caption '+i+' https://example.com/register',voice:'BRAND',format:i%2?'ANH':'VIDEO',subject:'TOAN',errors:[],warnings:[],shortUrl:'https://example.com/register',landingUrl:'https://example.com/register',cdTitle:'Title '+i,override:{},contentRuleResolution:{status:'NONE'},
    pageSelection:{pageId:page.pageId,pageName:page.name,pageTypeId:type.typeId,pageTypeCode:type.code,pageTypeName:type.name,source:'MANUAL'}}));
  Object.assign(f.ctx,{user:()=>person,workspace:()=>work,compute:()=>items,registry:()=>reg,wh:()=>({id:'tieu-hoc',name:'Tiểu học'}),key:(...xs)=>xs.join('|'),
    canon:value=>String(value??'').normalize('NFKC').trim().toUpperCase(),dateParts:()=>({dd:'29/11/2026',mm:'11/29/26'}),OFFLINE_CONFIG_PATCHES:{Mynnh:{}},
    capture:()=> 'Mynnh|tieu-hoc|CD',guard:()=>{},notice:()=>{},download:()=>{}});
  vm.runInContext(app.match(/^const BUILD_MEDIA_PRESETS=.*$/m)[0],f.ctx);
  for(const name of ['templateKey','activeTemplate','buildMediaInput','seasonalBuildInput','seasonalBuildErrors','buildData'])vm.runInContext(source(name),f.ctx);
  return {...f,items,work,build:()=>f.ctx.buildData()};
}
test('actual multi-row Build detects the old unspecified destination and produces correct values after migration',()=>{
  const f=buildFixture(),before=f.build();assert.equal(before.rows[0]['Optimization Goal'],'VALUE','stale per-row override wins before fix');
  assert.equal(before.rows[1]['Destination Type'],'UNDEFINED');
  f.repair();const result=f.build();assert.equal(result.rows.length,7);assert.deepEqual(Array.from(result.errors),[]);assert.equal(result.ready,true);
  for(const row of result.rows)for(const [column,value]of Object.entries(expected))assert.equal(row[column],value);
  assert.equal(result.rows[0]['Campaign Daily Budget'],350009);assert.equal(result.rows[0].Title,'Own title');
  assert(result.rows.every(row=>String(row['Campaign ID']||'')===''&&String(row['Ad Set ID']||'')===''&&String(row['Ad ID']||'')===''),'new exports do not update existing ads');
});
test('real production XLSX export roundtrip retains all seven settings on every selected row',async()=>{
  const f=buildFixture();f.repair();const result=f.build();
  const vendor=scripts.find(script=>/\bid="vendor"/.test(script[1]))[2];
  const ExcelJS=new Function('module','exports','setTimeout','clearTimeout',vendor+'\nreturn module.exports;')({exports:{}},{},setTimeout,clearTimeout);
  // The browser runs the exporter and ExcelJS in one realm. Keep that property
  // here: ExcelJS does not treat another vm realm's Arrays as worksheet rows.
  const exportXlsx=new Function('env','const {C,ExcelJS,capture,guard,download,notice}=env;\n'+source('exportXlsx')+'\nreturn exportXlsx;')({C:f.ctx.C,ExcelJS,capture:()=> 'scope',guard:()=>{},download:()=>{},notice:()=>{}});
  const bytes=await exportXlsx(Array.from(result.headers),Array.from(result.rows),'test.xlsx'),book=new ExcelJS.Workbook();await book.xlsx.load(bytes);
  const sheet=book.worksheets[0],headers=sheet.getRow(1).values.slice(1);assert.equal(sheet.rowCount,8);
  for(const [column,value]of Object.entries(expected))for(let row=2;row<=8;row++)assert.equal(sheet.getCell(row,headers.indexOf(column)+1).value,value);
});
test('build injects the migration after existing repairs and persists it through the existing startup save path',()=>{
  const prepare=readFileSync(new URL('../prepare.mjs',import.meta.url),'utf8');
  assert(prepare.includes("readFile(resolve(here,'pilot-my-cd-config.js')"));
  assert(prepare.includes('applyBundledConfigFixes()+repairLegacySourceScopes()+pilotRepairMyCdWebsiteConfig()'));
  assert(!code.includes('fetch('));assert(!code.includes('setInterval('));assert(!code.includes('adsCdOverrides='));
});
