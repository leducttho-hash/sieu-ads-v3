import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const core=read('../../index.html').match(/<script[^>]+id="core"[^>]*>([\s\S]*?)<\/script>/)[1];
function fixture(channel='MESS'){
  const r={},ws={},ctx=vm.createContext({URL,console,document:{addEventListener(){}},db:{session:{channel}},workspace:()=>ws,report:()=>r,esc:String,msg:String,tsvCell:String});
  vm.runInContext(core+'\nvar C=SieuCore.default;function cdLinkCode(n){return C.extractMetaReportCodeRaw(n,"cd")||n;}\n'+read('../pilot-intake.js')+'\n'+read('../pilot-link-review.js'),ctx);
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
