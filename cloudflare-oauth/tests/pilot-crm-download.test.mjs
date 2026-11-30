import test from 'node:test';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
const C=new Function(scripts.find(s=>/\bid="core"/.test(s[1]))[2]+'\nreturn SieuCore.default;')();
const ExcelJS=new Function('module','exports','setTimeout','clearTimeout',scripts.find(s=>/\bid="vendor"/.test(s[1]))[2]+'\nreturn module.exports;')({exports:{}},{},setTimeout,clearTimeout);
const app=scripts.find(s=>s[2].includes('function normalizedFive()'))[2];
function sourceFunction(name){
 const match=new RegExp('^(?:async )?function '+name+'\\(','m').exec(app);if(!match)throw Error('Missing application function '+name);
 const rest=app.slice(match.index),end=rest.indexOf('\n'),next=rest.slice(end+1).search(/^(?:(?:async )?function |const |let |window\.|document\.)/m);
 return next<0?rest:rest.slice(0,end+1+next);
}
const parser=sourceFunction('rk')+'\n'+sourceFunction('crmData').replace("a=C.parseDelimitedMatrix(r.crmPaste,'\\t')","a=C.parseDelimitedMatrix(crmApiInputText(r),'\\t')");
const panel=readFileSync(new URL('../crm-api-panel.js',import.meta.url),'utf8');


function crmDownloadFixture(C,RealExcelJS,panel,parser,options={}){
 const state={user:'ThoLD',warehouse:'thcs',channel:options.channel||'CD',version:1},r={},who={id:'ThoLD',reportRules:C.DEFAULT_SUPER_REPORT_CODE_FILTER},calls=[],downloads=[],books=[],notices=[];
 const window={SieuOffline:{},chrome:{runtime:{}}},document={addEventListener(){},querySelector(){return null;}};
 const scope=()=>JSON.stringify([state.user,state.warehouse,state.channel]);
 const chrome={runtime:{sendMessage(id,message,callback){calls.push(message);if(options.reply)options.reply(message,callback);else callback({ok:false,error:'unexpected network'});}}};window.chrome=chrome;
 const Wrapper={Workbook:class{constructor(){const wb=new RealExcelJS.Workbook();books.push(wb);if(options.pause)wb.xlsx.writeBuffer=()=>new Promise(resolve=>options.pause(wb,resolve));return wb;}}};
 const env={setTimeout,clearTimeout,C,ExcelJS:Wrapper,user:()=>({...who,id:state.user}),wh:()=>({id:state.warehouse}),db:{session:{}},ui:{view:'report'},report:()=>r,reportData:()=>({crm:[],pre:{errors:[]},ready:true}),perform:async()=>{},window,chrome,document,save:()=>{},render:()=>{},capture:()=>scope()+'|'+state.version,
 download:(...args)=>downloads.push(args),notice:(...args)=>notices.push(args),tsvCell:v=>{const s=String(v??'');return /[\t\r\n"]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;},
 btn:(action,label,a={},cls='')=>'<button data-action="'+action+'" class="'+cls+'">'+label+'</button>',esc:v=>String(v??''),fmt:String,card:(title,body,actions='')=>'<section>'+title+actions+body+'</section>',field:()=>''};
 Object.defineProperty(env.db.session,'channel',{get:()=>state.channel});
 const prelude='let {C,ExcelJS,user,wh,db,ui,report,reportData,perform,window,chrome,document,save,render,capture,download,notice,tsvCell,btn,esc,fmt,card,field,setTimeout,clearTimeout}=env;let reportCache=null;';
 const api=new Function('env',prelude+'\n'+parser+'\n'+panel+'\ncrmApiToday=()=> "2026-12-31";return {state:crmApiState,config:crmApiConfig,load:crmApiLoad,export:crmApiDownload,name:crmApiDownloadName,payload:crmApiDownloadPayload,source:crmApiDownloadSourceRows,control:crmApiDownloadControl,card:crmApiSourceCard,perform,rows:crmData};')(env);
 const s=api.state(),c=api.config();s.source='api';s.startDate='2026-11-29';s.endDate='2026-11-30';c.names=['Lê Đức Thọ'];c.people=[{id:8299,crmName:'Lê Đức Thọ',selected:true}];
 const signature=()=>JSON.stringify([scope(),s.startDate,s.endDate,['ids',8299]]);
 const source=[
 {personId:8299,schoolLevelId:5,code:'ABC8B-PXN',mess:0,contacts:6,processed:5,orders:1,revenue:1000000,successRevenue:800000},
 {personId:8299,schoolLevelId:1,code:'ABC8B-PXN',mess:0,contacts:4,processed:4,orders:0,revenue:0,successRevenue:0},
 {personId:8299,schoolLevelId:5,code:'ABC-PXN',mess:0,contacts:2,processed:2,orders:0,revenue:0,successRevenue:0},
 {personId:8299,schoolLevelId:5,code:'ABC8B-L12',mess:0,contacts:3,processed:2,orders:1,revenue:500000,successRevenue:400000}
 ];
 function cache(rows=source,extra={}){
  const headers=['Mã','Master_id','Số hội thoại','Số contact','Số đơn','DT khởi tạo'],tsv=[headers,...rows.map(x=>[x.code,x.code,x.mess,x.contacts,x.orders,x.revenue])].map(line=>line.map(env.tsvCell).join('\t')).join('\n');
  return s.cache={signature:signature(),tsv,startDate:s.startDate,endDate:s.endDate,totalRows:rows.length,pages:2,loadedAt:'2026-11-30T16:30:00.000Z',profile:state.user,warehouseId:state.warehouse,channel:state.channel,users:[{id:8299,crmName:'Lê Đức Thọ',userName:'ThoLD'}],rows:JSON.parse(JSON.stringify(rows)),...extra};
 }
 return {api,state,s,c,source,cache,calls,downloads,books,notices,env};
}


function crmDownloadCases(make,C,RealExcelJS,panel,parser){
 const eq=(actual,expected,detail='')=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(detail+' expected '+JSON.stringify(expected)+' got '+JSON.stringify(actual));};
 const ok=(value,detail='assertion failed')=>{if(!value)throw Error(detail);};
 const throws=(fn,pattern)=>{try{fn();}catch(e){if(!pattern||pattern.test(e.message))return;throw e;}throw Error('Expected rejection');};
 const rejects=async(fn,pattern)=>{try{await fn();}catch(e){if(!pattern||pattern.test(e.message))return;throw e;}throw Error('Expected asynchronous rejection');};
 const fixture=options=>make(C,RealExcelJS,panel,parser,options);
 const read=async f=>{const wb=new RealExcelJS.Workbook();await wb.xlsx.load(f.downloads[0][1]);return wb;};
 return [
 {name:'compact names handle same month, one day, cross-month and cross-year from cached dates',run:()=>{
  const f=fixture();eq(f.api.name('CD','2026-11-29','2026-11-30'),'CRM_CD_29-30.11.xlsx');eq(f.api.name('MESS','2026-11-30','2026-11-30'),'CRM_MESS_30.11.xlsx');eq(f.api.name('CD','2026-11-29','2026-12-02'),'CRM_CD_29.11-02.12.xlsx');eq(f.api.name('CD','2026-12-29','2027-01-02'),'CRM_CD_29.12.2026-02.01.2027.xlsx');eq(f.api.name('CD','2026-12-01','2026-12-04'),'CRM_CD_01-04.12.xlsx');
 }},
 {name:'invalid filename dates, reversed ranges and unknown channels are rejected',run:()=>{
  const f=fixture();for(const [channel,a,b]of [['CD','2026-02-31','2026-03-02'],['CD','2026-12-02','2026-11-29'],['OTHER','2026-11-29','2026-11-30'],['CD','2026-11-00','2026-11-30']])throws(()=>f.api.name(channel,a,b));
 }},
 {name:'an actual CD XLSX roundtrip contains both complete tables with numeric cells and frozen headers',run:async()=>{
  const f=fixture();f.cache();const result=await f.api.export();eq(result,{name:'CRM_CD_29-30.11.xlsx',codeRows:3,sourceRows:4});const wb=await read(f);eq(wb.worksheets.map(s=>s.name),['Theo mã','Dữ liệu nguồn']);eq(wb.worksheets.map(s=>s.rowCount),[4,5]);eq(wb.worksheets[0].getCell('B2').value,10);eq(wb.worksheets[0].getCell('D2').value,1000000);eq(wb.worksheets[1].getCell('C2').value,'8299');eq(wb.worksheets[1].getCell('D2').value,'THCS');eq(wb.worksheets[1].getCell('D3').value,'Tiểu học');ok(wb.worksheets.every(s=>s.views[0].ySplit===1));eq(f.calls.length,0);
 }},
 {name:'all 170 raw rows and 119 codes export despite a search filter and later preview page',run:async()=>{
  const f=fixture(),rows=Array.from({length:170},(_,i)=>({personId:8299,schoolLevelId:5,code:'QACODE'+(i%119)+'-PXN',mess:0,contacts:1,orders:0,revenue:1000,processed:1,successRevenue:0}));f.cache(rows);f.s.previewQuery='NOT FOUND';f.s.previewPage=5;const r=await f.api.export();eq([r.codeRows,r.sourceRows],[119,170]);const wb=await read(f);eq(wb.worksheets.map(s=>s.rowCount),[120,171]);eq(wb.worksheets[0].getColumn(2).values.slice(2).reduce((a,b)=>a+b,0),170);eq(f.calls.length,0);
 }},
 {name:'MESS workbook preserves full string Content IDs, names, success revenue and numeric values',run:async()=>{
  const f=fixture({channel:'MESS'});f.cache([{personId:8299,code:'MO0001',contentId:'120255166290690368',fanpage:'Lớp Tiếng Anh',mess:5,contacts:2,orders:1,revenue:500000,successRevenue:400000,successOrders:1}]);const r=await f.api.export();eq(r.name,'CRM_MESS_29-30.11.xlsx');const wb=await read(f),s=wb.getWorksheet('Dữ liệu nguồn');eq(s.getCell('E2').value,'120255166290690368');eq(s.getCell('D2').value,'Lớp Tiếng Anh');eq(s.getCell('F2').value,5);eq(s.getCell('J2').value,1);eq(s.getCell('K2').value,400000);eq(wb.worksheets[0].getRow(1).values.slice(1),['Mã','Số hội thoại','Số contact','Số đơn','DT khởi tạo']);
 }},
 {name:'8B, L12 and non-8B remain separated by the existing report grouping engine',run:()=>{
  const f=fixture();f.cache();const p=f.api.payload(f.s.cache,f.api.rows());eq(p.sheets[0].rows.map(r=>r[0]),['ABC8B-PXN','ABC-PXN','ABC8B-L12']);eq(p.sheets[0].rows.map(r=>r[1]),[10,2,3]);
 }},
 {name:'changing date and personnel controls does not rename or relabel the previous successful snapshot',run:async()=>{
  const f=fixture();f.cache();f.s.startDate='2026-12-01';f.s.endDate='2026-12-04';f.c.names=['Trần Quang Huy'];f.c.people=[{id:20000,crmName:'Trần Quang Huy',selected:true}];const r=await f.api.export();eq(r.name,'CRM_CD_29-30.11.xlsx');const wb=await read(f),note=wb.worksheets[0].getCell('A1').note;ok(note.includes('29/11/2026')&&note.includes('Lê Đức Thọ'));ok(!note.includes('Trần Quang Huy'));eq(f.calls.length,0);
 }},
 {name:'legacy TSV-only caches still export every original row and do not guess missing source metrics',run:async()=>{
  const f=fixture();f.cache();for(const field of ['rows','users','profile','warehouseId','channel'])delete f.s.cache[field];const r=await f.api.export();eq(r.sourceRows,4);const wb=await read(f),s=wb.getWorksheet('Dữ liệu nguồn');eq(s.getCell('C2').value,'');eq(s.getCell('H2').value,'');eq(s.getCell('I2').value,'');ok(s.getCell('A1').note.includes('ID 8299'));
 }},
 {name:'no cache and manual source cannot trigger a download or API call',run:async()=>{
  const f=fixture();ok(f.api.control().includes('disabled'));await rejects(()=>f.api.export(),/Lấy CRM/);f.cache();f.s.source='manual';await rejects(()=>f.api.export(),/Lấy CRM/);eq(f.downloads.length,0);eq(f.calls.length,0);
 }},
 {name:'partial or corrupted cached rows and mismatched grouped totals never produce a partial file',run:async()=>{
  for(const edit of [f=>f.s.cache.totalRows++,f=>f.s.cache.rows.pop(),f=>f.s.cache.rows[0].revenue='',f=>f.s.cache.rows[0].contacts=-1,f=>f.s.cache.rows[0].contacts=Number.MAX_SAFE_INTEGER+1]){
   const f=fixture();f.cache();edit(f);await rejects(()=>f.api.export());eq(f.downloads.length,0);eq(f.calls.length,0);
  }
  const f=fixture();f.cache();throws(()=>f.api.payload(f.s.cache,f.api.rows().slice(1)),/khớp/);
 }},
 {name:'a cache from a different user, warehouse, channel or inconsistent stored date is rejected',run:async()=>{
  for(const edit of [f=>f.state.user='Mynnh',f=>f.state.warehouse='tieu-hoc',f=>f.state.channel='MESS',f=>f.s.cache.startDate='2026-11-28']){
   const f=fixture();f.cache();edit(f);if(f.state.user!=='ThoLD'||f.state.warehouse!=='thcs'||f.state.channel!=='CD'){const old=f.s.cache;throws(()=>f.api.payload(old,[]),/hồ sơ|khớp/);}else await rejects(()=>f.api.export(),/khớp/);eq(f.downloads.length,0);
  }
 }},
 {name:'an empty successful CRM response exports two header-only sheets',run:async()=>{
  const f=fixture();f.cache([]);const r=await f.api.export();eq([r.codeRows,r.sourceRows],[0,0]);const wb=await read(f);eq(wb.worksheets.map(s=>s.rowCount),[1,1]);
 }},
 {name:'rapid duplicate exports create one workbook and bind it to data captured before serialization',run:async()=>{
  let release;const options={pause:(wb,resolve)=>{release=()=>resolve(new Uint8Array([1]));}},f=fixture(options);f.cache();const a=f.api.export();ok(!f.api.control().includes(' disabled'),'a rerender must leave temporary download locking to existing feedback');await f.api.export();f.s.cache.rows[0].contacts=999;f.s.startDate='2026-12-01';f.c.names=['Other'];release();await a;eq(f.books.length,1);eq(f.downloads.length,1);eq(f.downloads[0][0],'CRM_CD_29-30.11.xlsx');eq(f.books[0].worksheets[1].getCell('E2').value,6);
 }},
 {name:'scope changes during serialization cancel the download and release its lock',run:async()=>{
  let release;const options={pause:(wb,resolve)=>{release=()=>resolve(new Uint8Array([1]));}},f=fixture(options);f.cache();const p=f.api.export();f.state.warehouse='tieu-hoc';release();await rejects(()=>p,/Hồ sơ/);eq(f.downloads.length,0);f.state.warehouse='thcs';options.pause=null;await f.api.export();eq(f.downloads.length,1);
 }},
 {name:'serialization failure permits retry without another CRM request',run:async()=>{
  const options={pause:()=>{throw Error('ZIP failure');}},f=fixture(options);f.cache();await rejects(()=>f.api.export(),/ZIP/);eq(f.downloads.length,0);options.pause=null;await f.api.export();eq(f.downloads.length,1);eq(f.calls.length,0);
 }},
 {name:'successful API loads capture source rows and original identities using whitelisted fields only',run:async()=>{
  let f;const options={reply:(m,cb)=>cb({ok:true,personnelVersion:2,profile:m.profile,channel:m.channel,startDate:m.startDate,endDate:m.endDate,users:[{id:8299,crmName:'Lê Đức Thọ',userName:'ThoLD',token:'secret-fixture'}],rows:f.source.map(r=>({...r,token:'secret-fixture',headers:'secret-fixture'})),totalRows:4,pages:2,loadedAt:'2026-11-30T16:30:00Z',token:'secret-fixture'})};
  f=fixture(options);await f.api.load();eq(f.calls.length,1);eq(f.s.cache.rows.length,4);eq(f.s.cache.users[0].crmName,'Lê Đức Thọ');ok(!JSON.stringify(f.s.cache).includes('secret-fixture'));const r=await f.api.export();eq(r.sourceRows,4);eq(f.calls.length,1);
 }},
 {name:'failed subsequent API requests keep the previous downloadable success snapshot',run:async()=>{
  const f=fixture({reply:(m,cb)=>cb({ok:false,error:'CRM unavailable'})});f.cache();const before=JSON.stringify(f.s.cache);await f.api.load();eq(JSON.stringify(f.s.cache),before);ok(f.s.error.includes('CRM unavailable'));await f.api.export();eq(f.calls.length,1);eq(f.downloads.length,1);
 }},
 {name:'source sheet cells with formula-looking names remain text, and IDs never become floating-point numbers',run:async()=>{
  const f=fixture({channel:'MESS'});f.cache([{personId:8299,code:'MO0001',contentId:'120255166290690368',fanpage:'=1+1',mess:0,contacts:0,orders:0,revenue:0}]);await f.api.export();const wb=await read(f);eq(wb.worksheets[1].getCell('D2').value,'=1+1');eq(wb.worksheets[1].getCell('E2').value,'120255166290690368');
 }},
 {name:'download control is present only in the API card and rendering never requests CRM',run:()=>{
  const f=fixture();let html=f.api.card({crm:[]});ok(html.includes('data-action="crm-api-download"'));ok(html.includes('aria-label="Tải toàn bộ dữ liệu CRM đã lấy"'));eq(f.calls.length,0);f.s.source='manual';html=f.api.card({crm:[]});ok(!html.includes('data-action="crm-api-download"'));eq(f.calls.length,0);
 }},
 ];
}

for(const item of crmDownloadCases(crmDownloadFixture,C,ExcelJS,panel,parser))test(item.name,item.run);
