import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8'),scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
const core=scripts.find(s=>/\bid="core"/.test(s[1]))[2],seed=JSON.parse(scripts.find(s=>/\bid="seed"/.test(s[1]))[2]);
const migration=readFileSync(new URL('../pilot-my-cd-config.js',import.meta.url),'utf8'),addon=readFileSync(new URL('../pilot-my-cd-export.js',import.meta.url),'utf8');
const expected={'Campaign Objective':'Outcome Sales','Campaign Bid Strategy':'Highest volume or value','Destination Type':'WEBSITE','Optimization Goal':'OFFSITE_CONVERSIONS','Optimized Conversion Tracking Pixels':'tp:885764915601470','Optimized Event':'COMPLETE_REGISTRATION','Conversion Tracking Pixels':'tp:885764915601470'};
const plain=v=>JSON.parse(JSON.stringify(v));
function fixture(){
  const db={users:structuredClone(seed.users),session:{user:'Mynnh',warehouse:'tieu-hoc',channel:'CD'},scopes:{'Mynnh|tieu-hoc|CD':{buildEdits:{a:{'Destination Type':'WEBSITE_AND_APP','Optimized Event':'PURCHASE','Campaign Daily Budget':400009,Title:'Keep'}}}}};
  let build={headers:['Title','Body','Campaign Daily Budget'],rows:[{Title:'Keep',Body:'Original caption','Campaign Daily Budget':400009,'Destination Type':'WEBSITE_AND_APP'}],errors:[],warnings:['keep warning'],ready:true},scale;
  const context=vm.createContext({db,SEED:structuredClone(seed),clone:structuredClone,user:()=>db.users.find(u=>u.id===db.session.user),wh:()=>({id:db.session.warehouse}),buildData:()=>build,scaleData:()=>scale});
  vm.runInContext(core+';var C=SieuCore.default;\n'+migration+'\n'+addon,context);
  const person=()=>db.users.find(u=>u.id==='Mynnh');
  context.pilotRepairMyCdWebsiteConfig(db);
  const upgrade=()=>context.pilotRepairMyCdWebsiteExportsV2(db);
  return {db,context,person,upgrade,setBuild:b=>build=b,setScale:s=>scale=s,get build(){return build;}};
}
function scaleSource(f,overrides={}){
  const row={'Campaign ID':'cg:111111111111111','Ad Set ID':'c:222222222222222','Ad ID':'a:333333333333333','Campaign Name':'05/12/2026_*Synthetic*_ABC123','Ad Set Name':'Original set','Ad Name':'Original ad','Campaign Start Time':'12/05/26 09:00','Ad Set Time Start':'12/05/26 09:00','Ad Set Run Status':'PAUSED','Campaign Daily Budget':'457009','Countries':'VN','Age Min':'29','Age Max':'47','Excluded Custom Audiences':'synthetic audience','Link Object ID':'o:555555555555555',Title:'Original title',Body:'Original body https://example.invalid','Link':'https://example.invalid','Image Hash':'abcdefabcdefabcdefabcdefabcdefab','Creative Type':'Link Page Post Ad','Campaign Objective':'Outcome Sales','Campaign Bid Strategy':'Minimum ROAS','Destination Type':'WEBSITE_AND_APP','Optimization Goal':'VALUE','Optimized Conversion Tracking Pixels':'tp:999999','Optimized Event':'PURCHASE','Conversion Tracking Pixels':'tp:999999',...overrides};
  const headers=[...new Set([...f.person().templates['tieu-hoc|CD'].payload.fields.map(field=>field.columnName),...Object.keys(row)])].filter(key=>!(key in overrides&&overrides[key]===undefined)),quote=v=>/[\t\r\n"]/.test(String(v??''))?'"'+String(v??'').replaceAll('"','""')+'"':String(v??'');
  const source=f.context.C.parseScaleCdSourceTsv([headers,headers.map(k=>row[k])].map(r=>r.map(quote).join('\t')).join('\n'));
  const result=f.context.C.buildScaleCdBatch(source,[{adId:[...source.rowsByAdId.keys()][0],count:2,sourceLine:1}],new Date('2026-12-05T03:00:00Z'));
  const output={...result,headers,source,sourceItems:f.context.C.deriveScaleSourceItems([row])};f.setScale(output);return {output,row};
}
test('V2 repairs already-migrated My config and stale edits once, with separate backup; all other profiles/scopes stay identical',()=>{
  const f=fixture(),person=f.person();person.templates['tieu-hoc|CD'].payload.fields.find(x=>x.columnName==='Destination Type').fixedValue='UNDEFINED';
  f.db.scopes['Mynnh|tieu-hoc|CD'].buildEdits.a['Destination Type']='UNDEFINED';
  const others=plain(f.db.users.filter(u=>u.id!=='Mynnh')),oldMarker=plain(person.pilotCdWebsiteFixV1);
  assert.equal(f.upgrade(),1);assert.deepEqual(f.db.users.filter(u=>u.id!=='Mynnh'),others);assert.deepEqual(plain(person.pilotCdWebsiteFixV1),oldMarker);
  assert.equal(person.pilotCdWebsiteExportsV2.before.active.payload.fields.find(x=>x.columnName==='Destination Type').fixedValue,'UNDEFINED');
  assert.equal(person.pilotCdWebsiteExportsV2.before.buildEdits['Mynnh|tieu-hoc|CD'].a['Destination Type'],'UNDEFINED');
  assert.deepEqual(f.db.scopes['Mynnh|tieu-hoc|CD'].buildEdits.a,{'Campaign Daily Budget':400009,Title:'Keep'});
  const snapshot=JSON.stringify(f.db);assert.equal(f.upgrade(),0);assert.equal(JSON.stringify(f.db),snapshot);
});
test('new ADS changes only the seven approved settings, adds missing columns once, and preserves budget/content/media/diagnostics',()=>{
  const f=fixture();f.upgrade();const before=plain(f.build),result=f.context.buildData();
  for(const [field,value]of Object.entries(expected))assert.equal(result.rows[0][field],value);
  for(const [field,value]of Object.entries(before.rows[0]))if(!(field in expected))assert.equal(result.rows[0][field],value);
  assert.deepEqual(f.build,before);assert.equal(result.ready,true);assert.deepEqual(plain(result.warnings),before.warnings);assert.equal(new Set(result.headers).size,result.headers.length);
});
test('real Scale pipeline changes only approved conversion fields after ordinary cloning, preserving names/budget/audiences/Page/content/media',()=>{
  const f=fixture();f.upgrade();const {output,row}=scaleSource(f),snapshot=plain(output.exportRows),result=f.context.scaleData();
  assert.equal(result.canExport,true);assert.equal(result.exportRows.length,2);assert.deepEqual(plain(output.exportRows),snapshot);
  for(const [i,copy]of result.exportRows.entries()){
    for(const [field,value]of Object.entries(expected))assert.equal(copy[field],value);
    for(const [field,value]of Object.entries(snapshot[i]))if(!(field in expected))assert.equal(copy[field],value,field);
    for(const field of ['Campaign Daily Budget','Excluded Custom Audiences','Age Min','Age Max','Countries','Link Object ID','Title','Body','Link','Image Hash','Creative Type'])assert.equal(copy[field],row[field],field);
    assert.equal(copy['Campaign ID'],'');assert.equal(copy['Ad Set ID'],'');assert.equal(copy['Ad ID'],'');
  }
});
test('missing conversion columns are restored from Active template without overwriting other source values',()=>{
  const f=fixture();f.upgrade();const missing=Object.fromEntries(Object.keys(expected).map(k=>[k,undefined]));scaleSource(f,missing);
  const result=f.context.scaleData();assert.equal(result.canExport,true);for(const [k,v]of Object.entries(expected))assert.equal(result.exportRows[0][k],v);
});
test('source with no creative content/media/post evidence is blocked instead of inventing missing source fields',()=>{
  const f=fixture();f.upgrade();scaleSource(f,{Title:'',Body:'',Link:'','Image Hash':''});const result=f.context.scaleData();assert.equal(result.canExport,false);assert.equal(result.exportRows.length,0);assert(result.errors.some(e=>e.includes('nguồn thiếu nội dung/media')));
});
for(const post of [{'Story ID':'555555555555555_777777777777777'},{Permalink:'https://www.facebook.com/555555555555555/posts/777777777777777'}])test('existing post source remains supported without rebuilding caption/media: '+Object.keys(post)[0],()=>{
  const f=fixture();f.upgrade();scaleSource(f,{Title:'',Body:'',Link:'','Image Hash':'',...post});assert.equal(f.context.scaleData().canExport,true);
});
test('different source ads retain their own budgets, audiences and media after batch normalization',()=>{
  const f=fixture();f.upgrade();const {row}=scaleSource(f),other={...row,'Ad ID':'a:444444444444444','Campaign Name':'05/12/2026_*Synthetic*_XYZ456','Campaign Daily Budget':'799009','Excluded Custom Audiences':'other synthetic audience','Image Hash':'1234567890abcdef1234567890abcdef',Title:'Other title',Body:'Other body'};
  const headers=Object.keys(row),q=value=>/[\t\r\n"]/.test(String(value??''))?'"'+String(value??'').replaceAll('"','""')+'"':String(value??'');
  // Include the same required headers as a real export, without importing user data.
  for(const field of f.person().templates['tieu-hoc|CD'].payload.fields)if(!headers.includes(field.columnName))headers.push(field.columnName);
  const source=f.context.C.parseScaleCdSourceTsv([headers,...[row,other].map(r=>headers.map(k=>r[k]))].map(r=>r.map(q).join('\t')).join('\n'));
  const batch=f.context.C.buildScaleCdBatch(source,[...source.rowsByAdId.keys()].map(adId=>({adId,count:1,sourceLine:1})),new Date('2026-12-05T03:00:00Z'));f.setScale({...batch,headers,source});const result=f.context.scaleData();assert.equal(result.canExport,true);
  for(const [i,original]of [row,other].entries())for(const field of ['Campaign Daily Budget','Excluded Custom Audiences','Image Hash','Title','Body'])assert.equal(result.exportRows[i][field],original[field]);
});
test('the real last export integrity gate accepts the approved seven-field conversion exception',()=>{
  const f=fixture();f.upgrade();const {output}=scaleSource(f),result=f.context.scaleData();
  const failures=f.context.C.validateScaleCdOutputAgainstSources(output.source,[{adId:[...output.source.rowsByAdId.keys()][0],count:2,sourceLine:1}],result.exportRows);
  assert.equal(failures.length,0,'approved normalization must survive the final export gate, not just preview');
});
test('the final gate still rejects audience, budget, creative and unapproved conversion changes',()=>{
  const f=fixture();f.upgrade();const {output}=scaleSource(f),result=f.context.scaleData(),requests=[{adId:[...output.source.rowsByAdId.keys()][0],count:2,sourceLine:1}];
  for(const [field,value]of Object.entries({'Age Max':'65','Excluded Custom Audiences':'tampered audience','Campaign Daily Budget':'1',Body:'tampered body','Image Hash':'tampered hash','Destination Type':'WEBSITE_AND_APP','Conversion Tracking Pixels':'tp:123456'})){
    const tampered=plain(result.exportRows);tampered[0][field]=value;
    assert(f.context.C.validateScaleCdOutputAgainstSources(output.source,requests,tampered).length>0,field);
  }
});
test('actual export action case reaches serialization with approved settings and untouched audiences',async()=>{
  const f=fixture();f.upgrade();const {output,row}=scaleSource(f);output.requests=[{adId:[...output.source.rowsByAdId.keys()][0],count:2,sourceLine:1}];let captured;
  const app=scripts.find(s=>s[2].includes('function normalizedFive()'))[2],action=app.split('\n').find(line=>line.startsWith("case 'save-build':case 'export-build':case 'copy-build':"));assert(action);
  Object.assign(f.context,{workspace:()=>({}),exportFileName:()=> 'scale.xlsx',activeTemplate:()=>f.person().templates['tieu-hoc|CD'],exportXlsx:async(headers,rows)=>captured={headers:plain(headers),rows:plain(rows)}});
  vm.runInContext('async function testExportAction(action,a){const u=user(),ws=workspace();switch(action){'+action+'}}',f.context);
  await f.context.testExportAction('export-build',{kind:'scale'});assert(captured);for(const copy of captured.rows){assert.equal(copy['Destination Type'],'WEBSITE');assert.equal(copy['Age Max'],row['Age Max']);assert.equal(copy['Excluded Custom Audiences'],row['Excluded Custom Audiences']);}
});
for(const [user,warehouse,channel]of [['Mynnh','tieu-hoc','MESS'],['Mynnh','gia-su-toan-khtn','CD'],['Huyenbtt','tieu-hoc','CD'],['ThoLD','thcs','CD']])test('unrelated scope stays byte-equivalent: '+[user,warehouse,channel].join('/'),()=>{
  const f=fixture();f.upgrade();const {output}=scaleSource(f);Object.assign(f.db.session,{user,warehouse,channel});const before=JSON.stringify(f.db);
  assert.equal(f.context.buildData(),f.build);assert.equal(f.context.scaleData(),output);assert.equal(JSON.stringify(f.db),before);
});
test('saved configuration stays editable: a deliberate valid pixel change is used consistently by ADS and Scale',()=>{
  const f=fixture();f.upgrade();for(const field of f.person().templates['tieu-hoc|CD'].payload.fields)if(field.columnName.includes('Conversion Tracking Pixels'))field.fixedValue='tp:888888';scaleSource(f);
  assert.equal(f.context.buildData().rows[0]['Optimized Conversion Tracking Pixels'],'tp:888888');assert.equal(f.context.scaleData().exportRows[0]['Conversion Tracking Pixels'],'tp:888888');
});
for(const problem of ['missing','disabled','different-pixel','bad-goal'])test('invalid Active configuration blocks both outputs: '+problem,()=>{
  const f=fixture();f.upgrade();scaleSource(f);const fields=f.person().templates['tieu-hoc|CD'].payload.fields,field=fields.find(x=>x.columnName==='Optimized Event');
  if(problem==='missing')fields.splice(fields.indexOf(field),1);if(problem==='disabled')field.enabled=false;if(problem==='different-pixel')fields.find(x=>x.columnName==='Conversion Tracking Pixels').fixedValue='tp:123456';if(problem==='bad-goal')fields.find(x=>x.columnName==='Optimization Goal').fixedValue='VALUE';
  assert.equal(f.context.buildData().ready,false);const scale=f.context.scaleData();assert.equal(scale.canExport,false);assert.equal(scale.exportRows.length,0);
});
test('existing errors still block Scale and ADS; no valid-looking row bypasses original validation',()=>{
  const f=fixture();f.upgrade();const {output}=scaleSource(f);output.errors.push('original failure');output.canExport=false;output.exportRows=[];assert.equal(f.context.scaleData().canExport,false);assert(f.context.scaleData().errors.includes('original failure'));
  f.build.errors.push('original ADS failure');f.build.ready=false;assert.equal(f.context.buildData().ready,false);
});
test('real XLSX roundtrip carries normalized Scale fields and source-specific budget/creative values',async()=>{
  const f=fixture();f.upgrade();const {row}=scaleSource(f),result=f.context.scaleData();
  const vendor=scripts.find(s=>/\bid="vendor"/.test(s[1]))[2],ExcelJS=new Function('module','exports','setTimeout','clearTimeout',vendor+'\nreturn module.exports;')({exports:{}},{},setTimeout,clearTimeout);
  const app=scripts.find(s=>s[2].includes('function normalizedFive()'))[2],exporter=app.split('\n').find(line=>line.startsWith('async function exportXlsx('));assert(exporter);
  const exportXlsx=new Function('C','ExcelJS','capture','guard','download','notice',exporter+';return exportXlsx;')(f.context.C,ExcelJS,()=>'',()=>{},()=>{},()=>{});
  const buffer=await exportXlsx(Array.from(result.headers),Array.from(result.exportRows),'scale.xlsx'),book=new ExcelJS.Workbook();await book.xlsx.load(buffer);const sheet=book.worksheets[0],headers=sheet.getRow(1).values.slice(1);
  for(let i=2;i<=3;i++)for(const [key,value]of Object.entries({...expected,'Campaign Daily Budget':row['Campaign Daily Budget'],Body:row.Body,'Image Hash':row['Image Hash']}))assert.equal(String(sheet.getCell(i,headers.indexOf(key)+1).value),String(value),key);
});
test('wiring includes V2 after original migration and no networking, catalog guess or root rewrite',()=>{
  const prepare=readFileSync(new URL('../prepare.mjs',import.meta.url),'utf8');assert(prepare.includes("readFile(resolve(here,'pilot-my-cd-export.js')"));assert(prepare.includes('+pilotRepairMyCdWebsiteConfig()+pilotRepairMyCdWebsiteExportsV2()'));
  for(const pattern of ['fetch(','setInterval(','Product Catalog ID','Product Set ID'])assert(!addon.includes(pattern));
});
