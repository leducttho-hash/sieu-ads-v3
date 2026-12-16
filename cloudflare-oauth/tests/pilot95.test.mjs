import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const code=read('pilot95.js');
function fixture(w={}){
 const ctx=vm.createContext({workspace:()=>w,window:{SieuOffline:{}},document:{addEventListener(){}},structuredClone,clone:structuredClone,URL,
  db:{session:{channel:'CD'}},
  selectFiles(){},perform(){},setTimeout,clearTimeout});
 const scale=read('pilot-scale-mess-campaign.js');
 const panel=read('crm-api-panel.js');
 vm.runInContext(scale.slice(scale.indexOf('const pilotMessScaleId'),scale.indexOf('const pilotMessName ='))+
  '\n'+panel.slice(panel.indexOf('function crm95Reason'),panel.indexOf('function crm95Help'))+'\n'+code,ctx);
 return ctx;
}
const table=(id,camp)=>({rows:[{'Ad ID':'a:'+id,'Campaign ID':'cg:'+camp}]});
test('drop only the last source of each Ad or Campaign ID, keep requests pasted without a source',()=>{
 const w={scaleSources:[table('100','12'),table('101','12')],scaleRequests:{100:2,101:3,999:5},messCampaignRequests:{12:5}};
 const f=fixture(w);f.p95RemoveSource(w,0);
 assert.deepEqual(w.scaleRequests,{101:3,999:5});assert.equal(w.messCampaignRequests[12],5);
 f.p95RemoveSource(w,0);assert.equal(w.messCampaignRequests[12],undefined);
 w.scaleSources.push(table('100','12'));f.p95Reinstate(w);
 assert.deepEqual(w.scaleRequests,{100:2,999:5});assert.equal(w.messCampaignRequests[12],5);
});
test('a manually cleared amount beats memory and long IDs stay distinct',()=>{
 const x='120250082349810080',y='120250082349810081';
 const w={scaleSources:[table(x,1),table(y,1)],scaleRequests:{[x]:7,[y]:9}};
 const f=fixture(w);f.p95RemoveSource(w,0);w.scaleRequests[x]=0;
 w.scaleSources.push(table(x,1));f.p95Reinstate(w);assert.deepEqual(w.scaleRequests,{[x]:0,[y]:9});
});
test('CRM diagnostics only copy fixed hints, not messages containing credentials',()=>{
 const f=fixture();
 for(const [s,reason] of [['token hết hạn','LOGIN'],['Extension CRM','BRIDGE'],['Đã dừng chờ','STOP'],['chưa đủ dòng','DATA'],['sai nhân sự','FILTER']]){
  const [k,hint]=f.crm95Reason(s+' private-value');assert.equal(k,reason);assert(!hint.includes('private-value'));
 }
});
test('configuration transfer excludes Page, ID, arbitrary fixed columns and connections',()=>{
 const f=fixture();f.key=(...x)=>x.join('|');
 const fields=['Campaign ID','Page ID','Campaign Daily Budget','Video ID','Link Object ID'].map(columnName=>({columnName,source:'FIXED',enabled:true,fixedValue:'4'}));
 const pack=f.p95Package({name:'Source',config:{campaignNameConfig:{cdTemplate:'{DATE}'},titlePresets:[],token:'secret'},templates:{'a|CD':{payload:{fields}}}},{id:'a',name:'Kho'});
 assert.deepEqual(Object.keys(pack.fixed),['Campaign Daily Budget']);assert(!JSON.stringify(pack).includes('secret'));
});
test('duplicate tasks are ignored while running, errors release the original button',async()=>{
 const f=fixture();f.scopeKey=()=>1;f.document={createElement:()=>({setAttribute(){},remove(){}})};
 const el={disabled:false,setAttribute(){},removeAttribute(){}};
 let calls=0,reject;
 const job=f.p95Busy('key','label',el,()=>new Promise((_,no)=>{calls++;reject=no}));
 await f.p95Busy('key','label',el,()=>calls++);
 assert.equal(calls,1);assert(el.disabled);reject(Error('failed'));await assert.rejects(job,/failed/);
 assert(!el.disabled);await f.p95Busy('key','label',el,()=>calls++);assert.equal(calls,2);
});
test('partial restore checks scope and only changes the selected Scale data',()=>{
 const w={dailyPaste:'today',scaleRequests:{101:1},scaleSources:[]},f=fixture(w);
 const c={scope:{dailyPaste:'yesterday',scaleRequests:{102:2},scaleSources:[]}};
 Object.assign(f,{c,scopeKey:()=>'local',$:()=>({open:true}),restoreScopedRows:p=>structuredClone(p.scope),
  checkpoint:()=>f.db.checkpoints.unshift(structuredClone(w)),ui:{},closeModal(){},save(){},render(){},notice(){}});
 f.db.scopes={local:w};f.db.checkpoints=[];
 f.document.querySelectorAll=()=>[{dataset:{p95Group:'scale'}}];
 vm.runInContext("p95Restore={c,scope:'other'}",f);
 assert.throws(()=>f.p95ApplyRestore(),/Phiên/);
 vm.runInContext("p95Restore={c,scope:'local'}",f);
 c.scope.scaleSources=[{}];assert.throws(()=>f.p95ApplyRestore(),/Scale/);
 assert.equal(f.db.checkpoints.length,0);assert.equal(f.db.scopes.local,w);
 c.scope.scaleSources=[];f.p95ApplyRestore();
 assert.equal(f.db.scopes.local.dailyPaste,'today');
 assert.deepEqual(f.db.scopes.local.scaleRequests,{102:2});
 assert.deepEqual(f.db.checkpoints[0].scaleRequests,{101:1});
});
test('Daily multi-paste follows visible order and rejects bad input before any edit',()=>{
 const w={overrides:{}},f=fixture(w),fields=['c','a'].map(shortPaste=>({dataset:{shortPaste}}));
 f.document.querySelectorAll=()=>fields;
 Object.assign(f,{decode:x=>x,compute:()=>['a','b','c'].map(id=>({id})),p95Point:()=>({}),p95Complete(){}});
 const links=[['https://example.org/1'],['https://example.org/2']];
 assert.throws(()=>f.p95PasteLinks(fields[1],links),/dòng/);
 assert.throws(()=>f.p95PasteLinks(fields[0],[links[0],['bad']]),/link/);
 assert.deepEqual(w.overrides,{});
 f.p95PasteLinks(fields[0],links);
 assert.equal(w.overrides.c.shortUrl,links[0][0]);assert.equal(w.overrides.a.shortUrl,links[1][0]);assert(!w.overrides.b);
});
