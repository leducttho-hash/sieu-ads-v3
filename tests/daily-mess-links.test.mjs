import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const core=html.match(/<script[^>]*id="core"[^>]*>([\s\S]*?)<\/script>/)[1];
const code=html.slice(html.indexOf('function dailyMessFile('),html.indexOf('function openImport(p)'));
const ws={posts:''};
const ctx=vm.createContext({URL,workspace:()=>ws,db:{session:{channel:'MESS'}}});
vm.runInContext(core+';var C=SieuCore.default;'+code,ctx);
const file=(matrix,postTargets={})=>({kind:'links',sheet:0,sheets:[{matrix,postTargets}]});
const url='https://www.facebook.com/reel/12345/?a=2&b=3',name='19/12/2026_*Huyenbtt*_TO38ANV06TVKT_';
for(const [a,b] of [['Ad Name','Permalink'],['AD NAME','URL'],['Tên quảng cáo','Link bài viết'],['Mã','Post URL']]){
 test('reversed columns '+a+' '+b,()=>{
   const p=file([['Thông tin'],[],[b,'Ad ID',a],[url,'12000001',name]]);
   const {rows}=ctx.dailyMessPlan(p);assert.equal(p.header,3);assert.equal(rows[0].rawName,name);assert.equal(rows[0].permalink,url);
 });
}
test('one column without links leaves previous data intact',()=>{
  const p=file([['AD NAME'],[name],[name+'b'],[name+'c']]);ws.posts='saved';
  assert.throws(()=>ctx.commitDailyMessFile(p),/một cột/);assert.equal(ws.posts,'saved');
});
test('embedded target stays on its row, never shifts blanks, ignores unsafe links',()=>{
 const p=file([['AD NAME'],[name],[name+'b'],[name+'c'],['bad']],{'1:0':url,'3:0':url+'0','4:0':'javascript:void(0)'});
 const {rows,bad}=ctx.dailyMessPlan(p);assert.equal(rows.length,2);assert.equal(rows[1].rawName,name+'c');assert.equal(rows[1].permalink,url+'0');assert.deepEqual([...bad],[3,5]);
});
test('ambiguous URLs need an explicit mapping and must be different from name',()=>{
 const p=file([['Ad Name','URL','Permalink'],[name,'https://site.test/',url]]);
 assert.ok(ctx.dailyMessPlan(p).error);p.linkCols.url=0;assert.ok(ctx.dailyMessPlan(p).error);
 p.linkCols.url=2;assert.equal(ctx.dailyMessPlan(p).rows[0].permalink,url);
});
test('never guesses Website URL or Ad ID',()=>{
 const p=file([['Ad Name','Ad ID','Website URL'],[name,'123456789','https://site.test']]);assert.ok(ctx.dailyMessPlan(p).error);
 p.linkCols.url=1;assert.equal(ctx.dailyMessPlan(p).rows.length,0);
});
test('no header retains first row and duplicate imports append once',()=>{
 const p=file([[name,url],[name+'b',url+'2']]);ws.posts='old\thttps://example.org';
 ctx.commitDailyMessFile(p);ctx.commitDailyMessFile(p);
 assert.equal(p.header,0);assert.equal(ctx.C.parseSuperReportLinkPaste(ws.posts,'Daily').rows.length,3);
});
test('different displayed URL and target are not silently interchanged',()=>{
 const p=file([['AD NAME','Permalink'],[name,url]],{'1:1':url+'2'});assert.ok(ctx.dailyMessPlan(p).error);
});
test('only applies to Daily MESS',()=>{
 assert.equal(ctx.dailyMessFile({kind:'report-links'}),false);assert.ok(ctx.dailyMessFile({kind:'links'}));
 ctx.db.session.channel='CD';assert.equal(ctx.dailyMessFile({kind:'links'}),false);
});
test('three embedded links in a four-row export map to the intended Daily codes',()=>{
 const codes=['TO38ANV06TVKT','TO36LTA05TVKT','TO37ANA05TVKT'];
 const p=file([['AD NAME'],...codes.map(code=>['19/12/2026_*Huyenbtt*_'+code+'_'])],
   {'1:0':url+'1','2:0':url+'2','3:0':url+'3'});
 ws.posts='';
 ctx.commitDailyMessFile(p);
 const posts=ctx.C.parseSuperReportLinkPaste(ws.posts,'Daily').rows.map(r=>({adName:r.rawName,permalink:r.permalink}));
 for(const [i,code] of codes.entries())assert.equal(ctx.C.matchPostPermalink(code,posts).permalink,url+(i+1));
});
