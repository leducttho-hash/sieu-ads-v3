import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const core=read('../../index.html').match(/<script[^>]+id="core"[^>]*>([\s\S]*?)<\/script>/)[1];
function fixture(channel='MESS'){
  const r={},ws={},ctx=vm.createContext({URL,console,document:{addEventListener(){}},db:{session:{channel}},workspace:()=>ws,report:()=>r,esc:String,msg:String,tsvCell:String,fmt:String,fingerprint:JSON.stringify,rk:String,crmApiState:()=>({source:"manual"})});
  vm.runInContext(core+'\nvar C=SieuCore.default;function cdLinkCode(n){return C.extractMetaReportCodeRaw(n,"cd")||n;}\n'+read('../pilot-intake.js')+'\n'+read('../pilot-link-review.js')+'\n'+read('../pilot-crm-review.js')+'\n'+read('../pilot-meta-review.js'),ctx);
  return ctx;
}
const u='https://www.facebook.com/reel/1234/',v='https://www.facebook.com/a/posts/pfbid9876';
const raw='19/12/2026_*Huyenbtt*_TO38ANV06TVKT_',k='TO38ANV06TVKT';
const file=(matrix,postTargets={},kind='links')=>({kind,sheet:0,sheets:[{matrix,postTargets}]});
for(const ch of ['CD','MESS']) for(const kind of ['links','report-links']){
  test(ch+' '+kind+' reads mixed embedded and explicit links, replaces by code and supplements only gaps',()=>{
    const f=fixture(ch),p=file([['Tên quảng cáo','URL'],[raw,''],[k+'8B',v]],{'1:0':u},kind);
    const old=f.intakePlan(p);
    assert.ifError(old.error);assert.match(old.text,/TVKT8B/);
    f.intakeRoot(p)[f.intakeField(p)]=old.text;
    const newer=file([[k,v]],{},kind);
    assert.equal(f.intakePlan({...newer,supplement:true}).text,old.text);
    const result=f.intakePlan(newer);
    assert(!result.text.includes(u));assert(result.text.includes(k+'8B'));
    assert.equal(f.intakeRoot(p)[f.intakeField(p)],old.text,'review must not write');
  });
}
test('missing, unsafe and conflicting destinations cannot silently map',()=>{
  const f=fixture();
  for(const x of ['','javascript:alert(1)','https://facebook.com.evil.org/posts/123','https://m.me/123','https://www.facebook.com/share/p/123','https://hoctot.vuihoc.vn/','https://facebook.com/profile.php?id=1'])assert(!f.intakePost(x));
  for(const x of ['photo?fbid=4','watch/?v=8','abc/videos/555','groups/abc/posts/345','story.php?story_fbid=123&id=78'])assert(f.intakePost('https://facebook.com/'+x));
  assert(f.intakePlan(file([['Ad Name'],[k]])).error);
  assert(f.intakePlan(file([[k,u],[k,v]])).error);
  const p=file([['Ad Name','Permalink'],[k,u]],{'1:0':v});
  assert(f.intakePlan(p).error);p.prefer='name';assert(f.intakePlan(p).text.includes(v));
});
test('sheet selection, offset, manual mapping and row numbers',()=>{
  const f=fixture(),p=file([['intro']]);
  p.sheets.push({matrix:[['export'],['URL','Mã'],[v,k],['bad',k]]});
  const plan=f.intakePlan(p);assert.ifError(plan.error);assert.equal(p.sheet,1);assert.equal(p.header,2);
  assert.match(plan.info,/4/);
  const q=file([['one','two'],[v,k]]);
  assert(f.intakePlan(q).error);q.cols={name:1,url:0};assert.ifError(f.intakePlan(q).error);
});
const head=['Mã','Mess','Contact','Đơn','DTKT','DTTC'];
const row=[k,11,7,2,'2.500.000','1.250.000'];
const crm=matrix=>file(matrix,{},'crm');
function write(f,plan){
  assert.ifError(plan.error);
  Object.assign(f.report(),{crmBatches:plan.batches,crmPaste:plan.text});
}
test('CRM short columns, long columns and DTTC remain separate through a round trip',()=>{
  const f=fixture();
  const a=f.intakePlan(crm([head,row]));
  write(f,a);
  assert.deepEqual([...f.crmStored(a.text).rows[0]],[k,11,7,2,2500000,1250000]);
  const b=f.intakePlan(crm([['Master_id','Conversation Count','Số điện thoại','Đơn khởi tạo','Doanh thu khởi tạo','Doanh thu thành công'],row]));
  assert.match(b.error,/trùng/);
  const noMess=crm([['Mã QC','SĐT','Đơn hàng','Doanh thu'],[k,5,1,2000]]);
  assert.match(f.intakePlan({...noMess}).error,/hội thoại/);
  assert.ifError(fixture('CD').intakePlan(noMess).error);
});
test('CRM errors, headerless manual mapping, DTTC-only and zero warning',()=>{
  const f=fixture();
  for(const bad of [-1,'NaN','','abc','4%','12.34',null])assert(f.intakePlan(crm([head,[k,11,bad,2,2000,0]])).error);
  assert(f.intakePlan(crm([head,row,head,row])).error);
  assert.match(f.intakePlan(crm([head.filter(x=>x!=='DTKT'),row])).error,/khởi tạo/);
  const manual=crm([row]);
  assert(f.intakePlan(manual).error);manual.cols={code:0,mess:1,contact:2,orders:3,dtkt:4,dttc:5};
  assert.ifError(f.intakePlan(manual).error);
  assert(f.intakePlan(crm([head,[k,0,0,0,0,0]])).risk);
  const pre={errors:[],warnings:[]};
  f.crmManualCheck({crmPaste:'Mã\tMess\nABC\t1'},pre);assert.equal(pre.errors[0].code,'CRM_COLUMNS');
});
test('CRM only replaces matching staff/day/page, deduplicates a batch even after appending',()=>{
  const f=fixture();
  const make=(page,n)=>crm([[...head,'Nhân sự','Ngày','Page ID'],[k,n,...row.slice(2),'Thọ','2026-12-19',page]]);
  write(f,f.intakePlan(make('100',11)));
  write(f,f.intakePlan({...make('200',11),mode:'append'}));
  assert.match(f.intakePlan(make('100',11)).error,/trùng/);
  write(f,f.intakePlan(make('100',15)));
  assert.deepEqual(Array.from(f.crmStored(f.report().crmPaste).rows,r=>r[1]),[15,11]);
  assert(f.intakePlan({...crm([head,row]),mode:'append'}).error);
});
test('unknown scope requires review, does not write on preview or repeat',()=>{
  const f=fixture();
  write(f,f.intakePlan(crm([head,row])));
  const old=f.report().crmPaste;
  const add=f.intakePlan({...crm([head,['OTHER',...row.slice(1)]]),mode:'append'});
  assert(add.risk);assert.equal(f.report().crmPaste,old);write(f,add);
  assert.match(f.intakePlan(crm([head,row])).error,/trùng/);
});
test('CD without a conversation column survives canonical save, reload and replacement',()=>{
  const f=fixture('CD'),m=crm([['Mã','Contact','Đơn','DTKT'],[k,5,2,4000000]]);
  write(f,f.intakePlan(m));
  const data=f.crmStored(f.report().crmPaste);
  assert(!data.error);assert.deepEqual([...data.rows[0]],[k,'',5,2,4000000,'']);
  assert.match(f.intakePlan(m).error,/trùng/);
});
const scoped=(...tuples)=>crm([[...head,'Nhân sự','Kỳ báo cáo','Page ID'],...tuples.map(t=>[...row,...t])]);
test('real dates, serials, reordered data and intersecting reporting intervals',()=>{
  const f=fixture(),day='2026-12-19',serial=Date.parse(day)/86400000+25569;
  write(f,f.intakePlan(scoped(['Thọ',day,'1'])));
  for(const date of [serial,'19/12/2026','19-12-2026','2026-12-19 00:00:00'])
    assert.match(f.intakePlan(scoped(['THỌ',date,'1'])).error,/trùng/);
  const intersect=f.intakePlan({...scoped(['Thọ','13/12/2026 – 19/12/2026','1']),mode:'append'});
  assert(intersect.risk);assert(!intersect.fields.includes('Cộng thêm'));assert.match(intersect.info,/Trùng kỳ/);
  assert(f.intakePlan(scoped(['Thọ','31/02/2026','1'])).error);
  write(f,f.intakePlan(scoped(['Thọ','2026-12-20','1'])));
  assert.equal(f.crmStored(f.report().crmPaste).rows.length,2);
});
test('do not collapse swapped owners and pages into an identical source',()=>{
  const f=fixture(),day='2026-12-19';
  write(f,f.intakePlan(scoped(['Thọ',day,'1'],['My',day,'2'])));
  assert.match(f.intakePlan(scoped(['My',day,'2'],['Thọ',day,'1'])).error,/trùng/);
  const other=f.intakePlan(scoped(['Thọ',day,'2'],['My',day,'1']));
  assert.match(other.label,/cộng thêm/);assert(!other.risk);
});
test('identical rows require review without discarding legitimate conversions',()=>{
  const f=fixture(),repeat=f.intakePlan(crm([head,row,row]));
  assert(repeat.risk);assert.match(repeat.info,/2 và 3/);
  assert.equal(f.crmStored(repeat.text).rows.length,2);
  assert(!f.intakePlan(crm([[...head,'Ad ID'],[...row,'1'],[...row,'2']])).risk);
});
test('closing a batch invalidates pending mappings, guards and delayed file reads',()=>{
  const f=fixture(),a={id:'A'},b={id:'B'};
  Object.assign(f,{modalState:{type:'import',id:'A'},pendingImports:[a,b],pilotUiUploads:new Map(),importCancel:0,compactRefresh:0,clearTimeout});
  assert.equal(f.intakeActive(),a);f.intakeReset();
  assert.equal(f.importCancel,1);assert.equal(f.pendingImports.length,0);assert.equal(f.intakeActive(),undefined);
  f.guard=()=>{};assert.throws(()=>f.intakeCommit(a),/Dữ liệu đã thay đổi/);
});
test('Meta import compares contents independently of filename, ordering, account and date format',()=>{
  const f=fixture(),r=f.report();r.sources=[];
  const source=(name,rows)=>({...file([['Ad Name','Spend','Results','Account ID','Ad ID','Ngày'],...rows]),kind:'report',header:1,name,mapping:{code:0,spend:1,result:2}});
  const a=[raw,'170.000','5','100','120200000000000001','19/12/2026'],b=['other',250000,11,'100','120200000000000002','19/12/2026'];
  const plan=f.metaPlan(source('A',[a,b]));assert(!plan.error);
  r.sources.push({name:'A',metaRowsV2:plan.records,rows:[]});
  assert.match(f.metaPlan(source('B',[b,[raw,170000,5,'100',a[4],'2026-12-19']])).error,/Trùng/);
  assert(f.metaPlan(source('overlap',[a])).risk);
  const independent=f.metaPlan(source('A',[[raw,170000,5,'101',a[4],a[5]]]));
  assert(!independent.risk);assert.equal(independent.index,-1);
  assert(!f.metaPlan(source('later',[[...a.slice(0,-1),'20/12/2026']])).risk);
  assert.equal(f.metaPlan(source('replace',[[raw,210000,...a.slice(2)]])).index,0);
});
test('exact Daily MESS identity including technical and seasonal variants',()=>{
  const f=fixture(),resolve=(key,...entries)=>f.messPostMatch(f.messPostIndex(entries.map(([adName,permalink])=>({adName,permalink}))),key,key,null);
  assert.equal(resolve(k,['X'+k,u]).postPermalink,'');
  assert.equal(resolve(k,['X'+k,u],[raw,v]).postPermalink,v);
  assert.equal(resolve(k,[k+'-PXN',u]).postPermalink,u);
  assert.equal(resolve(k,[k+'-L12',u]).postPermalink,'');
  assert.equal(resolve(k,[k,u],[raw,v]).postPermalink,'');
  for(const tag of ['8B','TET','NOEL','-L12','-TN'])assert.equal(resolve(k+tag,[k,u]).postPermalink,'');
});
test('legacy and pasted report links: block divergent URLs, review skipped rows',()=>{
  const f=fixture();
  vm.runInContext(read('../pilot-report-safety.js'),f);
  function check(links){
    const pre={errors:[],warnings:[]};
    f.pilotReportSafety({sources:[],links},pre);
    return pre;
  }
  assert.equal(check(k+'\t'+u+'\n'+raw+'\t'+v).errors[0].code,'LINK_AMBIGUOUS');
  assert.equal(check(k+'\t'+u+'\n'+raw+'\t'+u).errors.length,0);
  assert.equal(check(k+'\thttps://www.facebook.com/share/p/123').warnings[0].code,'LINK_SKIPPED');
  assert.equal(f.intakeRange('06/12/2026 đến 12/12/2026').join(','),'2026-12-06,2026-12-12');
});
test('preflight: detect repeated Meta files, missing CRM amounts and stale API data',()=>{
  const f=fixture();
  vm.runInContext(read('../pilot-report-safety.js'),f);
  const totals={messInput:11,contactsInput:5,ordersInput:2,revenueInput:4000000};
  const source={rows:[{code:k,spend:170000,result:5}],metaRowsV2:['record']};
  Object.assign(f,{crmApiState:()=>({source:'api'}),crmApiReady:()=>true,crmApiDownloadContext(){},crmApiDownloadSourceRows:()=>[{mess:11,contacts:5,orders:2,revenue:4000000}]});
  function check(sources){
    const pre={errors:[],warnings:[],totals};
    f.pilotReportSafety({sources},pre);
    return pre.errors.map(e=>e.code);
  }
  assert.deepEqual(check([source]),[]);
  assert.deepEqual(check([source,source]),['META_REPEAT']);
  totals.contactsInput=6;
  assert.deepEqual(check([]),['CRM_CACHE_INVALID']);
  totals.contactsInput=5;
  f.crmApiDownloadContext=()=>{throw Error('stale');};
  assert.deepEqual(check([]),['CRM_CACHE_INVALID']);
});
