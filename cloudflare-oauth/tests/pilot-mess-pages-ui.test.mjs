import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,ExcelJS,PAGE_A,PAGE_B} from './pilot-mess-pages-ui-helper.mjs';
test('MESS Page selections are independent per warehouse/profile and remain after JSON restore',()=>{const f=fixture(),a=f.api.config();f.state.warehouse='warehouse-b';const b=f.api.config();assert.notEqual(a,b);assert(!b.people?.some(p=>p.pageIds?.includes(PAGE_A)));b.people=[{id:8299,crmName:'Test',selected:true,pageMode:'pages',pageIds:[PAGE_B]}];f.state.warehouse='warehouse-a';assert.deepEqual(f.api.filters()[0].pageIds,[PAGE_A,PAGE_B]);const saved=JSON.parse(JSON.stringify(f.env.db.crmApiProfilesV1));f.env.db.crmApiProfilesV1=saved;assert.deepEqual(f.api.filters()[0].pageIds,[PAGE_A,PAGE_B]);f.state.user='Mynnh';assert.equal(f.api.config().names.length,0);});
test('CD config signature and weekly period implementation remain unchanged',()=>{const f=fixture({channel:'CD'}),c=f.api.config();assert.equal(JSON.parse(f.api.signature()).length,4);f.state.warehouse='other';assert.equal(f.api.config(),c);f.api.period('thursday');assert.equal(new Date(f.api.state().startDate+'T00:00:00Z').getUTCDay(),0);assert.equal(new Date(f.api.state().endDate+'T00:00:00Z').getUTCDay(),3);assert.equal(f.calls.length,0);});
test('BC Thứ 2 and BC Thứ 5 remain the only period shortcuts and never auto-fetch',()=>{const f=fixture();f.api.period('monday');assert.equal(new Date(f.s.startDate+'T00:00:00Z').getUTCDay(),0);assert.equal(new Date(f.s.endDate+'T00:00:00Z').getUTCDay(),6);f.api.period('thursday');assert.equal(new Date(f.s.endDate+'T00:00:00Z').getUTCDay(),3);assert.equal(f.calls.length,0);const html=f.api.source({crm:[]});assert(html.includes('BC Thứ 2'));assert(html.includes('BC Thứ 5'));assert(!html.includes('Hôm nay'));assert(html.includes('2 Page'));});
test('MESS load passes ID+Pages+warehouse and keeps complete source/joins only whitelisted fields',async()=>{const f=fixture({reply:(m,cb,make)=>{const r=make(m);r.token='secret';r.rows.forEach(row=>row.token='secret');cb(r);}});await f.api.load();assert(f.api.ready());assert.equal(f.calls[0].type,'SIEUADS_PILOT_MESS_PAGES_V1');assert.equal(f.calls[0].warehouseId,'warehouse-a');assert.deepEqual(f.calls[0].people,[{personId:8299,mode:'pages',pageIds:[PAGE_A,PAGE_B]}]);assert.equal(f.s.cache.rows.length,2);assert.equal(f.s.cache.rows[0].fanpageId,PAGE_A);assert(!JSON.stringify(f.s.cache).includes('secret'));assert.deepEqual(f.api.rows().map(r=>r.code),['CODE-PXN','CODE8B-L12']);});
test('Page order/duplicate IDs do not change signature, changed Page or person does',async()=>{const f=fixture();await f.api.load();const sig=f.api.signature();f.c.people[0].pageIds=[PAGE_B,PAGE_A,PAGE_A];assert.equal(f.api.signature(),sig);f.c.people[0].pageIds=[PAGE_A];assert.notEqual(f.api.signature(),sig);assert.equal(f.api.ready(),false);assert.throws(()=>f.api.filters({...f.c,people:[{...f.c.people[0],pageIds:[]}]}),/Chọn Page/);});
test('file and report reuse one fetch, preserve text IDs and include Page provenance',async()=>{const f=fixture();await f.api.load();const count=f.calls.length,result=await f.api.download();assert.equal(f.calls.length,count);assert.equal(result.sourceRows,2);const wb=new ExcelJS.Workbook();await wb.xlsx.load(f.downloads[0][1]);assert.deepEqual(wb.worksheets.map(s=>s.name),['Theo mã','Dữ liệu nguồn']);const s=wb.getWorksheet('Dữ liệu nguồn');assert.equal(s.getCell('E2').value,'120256239741360368');assert(s.getCell('A1').note.includes(PAGE_A));assert.equal(s.getCell('F2').value,5);});
for(const [name,edit] of [['date',f=>f.s.startDate='2026-12-03'],['Page',f=>f.c.people[0].pageIds=[PAGE_A]],['person',f=>f.c.people[0].id=1]])test('changed '+name+' blocks stale MESS download/export until refetch',async()=>{const f=fixture();await f.api.load();edit(f);assert.equal(f.api.ready(),false);assert.equal(f.api.reportData().ready,false);assert(f.api.control().includes('disabled'));await assert.rejects(()=>f.api.download());assert.equal(f.downloads.length,0);});
test('failed next fetch preserves old snapshot but blocks its use as current data',async()=>{const f=fixture();await f.api.load();const before=JSON.stringify(f.s.cache);f.options.reply=(m,cb)=>cb({ok:false,error:'Page unavailable'});await f.api.load();assert.equal(JSON.stringify(f.s.cache),before);assert.equal(f.api.ready(),false);assert.match(f.s.error,/Page unavailable/);await assert.rejects(()=>f.api.download());});
for(const [name,edit] of [['wrong scope',r=>r.warehouseId='other'],['wrong filter',r=>r.pageFilters=[]],['wrong row person',r=>r.rows[0].personId=99],['wrong row Page',r=>r.rows[0].fanpageId='999999999'],['wrong total',r=>r.totals.conversation_count++],['missing success metric',r=>delete r.rows[0].successOrders]])test('malformed reply '+name+' cannot enter source cache',async()=>{const f=fixture({reply:(m,cb,make)=>{const r=make(m);edit(r);cb(r);}});await f.api.load();assert.equal(f.s.cache,null);assert(f.s.error);});
test('late response after scope or period change is discarded',async()=>{let release;const f=fixture({reply:(m,cb,make)=>release=()=>cb(make(m))});const p=f.api.load();f.state.warehouse='other';release();await p;assert.equal(f.s.cache,null);assert.equal(f.api.state().cache,null);});
test('date/Page change during Excel serialization cancels download',async()=>{let release;const f=fixture({pause:(w,resolve)=>release=()=>resolve(new Uint8Array([1]))});await f.api.load();const p=f.api.download();f.s.endDate='2026-12-09';f.api.invalidate();release();await assert.rejects(()=>p,/Bộ lọc/);assert.equal(f.downloads.length,0);});
test('same snapshot allows only one concurrent download and can retry serialization failures',async()=>{let release;const f=fixture({pause:(w,resolve)=>release=()=>resolve(new Uint8Array([1]))});await f.api.load();const p=f.api.download();await f.api.download();release();await p;assert.equal(f.downloads.length,1);});
test('MESS download lock releases after serialization failure without refetch',async()=>{const f=fixture({pause:()=>{throw Error('ZIP failed');}});await f.api.load();await assert.rejects(()=>f.api.download(),/ZIP failed/);const count=f.calls.length;f.options.pause=null;await f.api.download();assert.equal(f.downloads.length,1);assert.equal(f.calls.length,count);});

for (const channel of ['CD','MESS']) {
  test(channel+' can stop an unresponsive bridge and retry without a late result replacing the new request', async () => {
    const f=fixture({channel});
    await f.api.load();
    assert(f.api.ready(),f.s.error);
    const snapshot=f.s.cache;
    const releases=[];
    f.options.reply=(m,cb,make)=>releases.push(()=>cb(make(m)));
    const first=f.api.load();
    assert.match(f.api.source({crm:[]}),/data-action="crm-api-stop"/);
    await f.api.perform('crm-api-stop');
    await first;
    assert.equal(f.s.cache,snapshot);
    assert(!f.api.ready());
    assert.match(f.api.source({crm:[]}),/Lấy lại CRM/);
    const second=f.api.load();
    releases[0]();
    await Promise.resolve();
    assert.equal(f.s.cache,snapshot);
    assert.match(f.api.source({crm:[]}),/data-crm-clock/);
    releases[1]();
    await second;
    assert(f.api.ready(),f.s.error);
    assert.notEqual(f.s.cache,snapshot);
  });
  test(channel+' period change releases the fetch immediately, even if the extension never calls back',async()=>{
    const f=fixture({channel,reply:()=>{}});
    const previous=f.api.load();
    f.api.period('monday');
    f.options.reply=null;
    await f.api.load();
    assert.equal(f.calls.length,2);
    await previous;
    assert(f.api.ready(),f.s.error);
    assert.equal(f.s.cache.startDate,f.s.startDate);
  });
}

for(const channel of ['CD','MESS']){
  const refusal=channel==='CD'?'Một lần lấy CRM đang chạy. Đợi hoàn tất rồi thử lại.':'Đang lấy CRM. Đợi hoàn tất.';
  test(channel+' queues only a refused fetch, retains the previous report and never retries an unrelated error',async t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    const f=fixture({channel});
    await f.api.load();
    const cache=f.s.cache;
    f.s.error=refusal;
    assert(!f.api.source({crm:[]}).includes(refusal));
    let count=0;
    f.options.reply=(message,reply)=>reply({ok:false,error:++count<=2?refusal:'Đăng nhập lại CRM.'});
    const loading=f.api.load();
    assert(!f.api.ready());
    t.mock.timers.tick(1000);
    assert.equal(count,2);
    assert.match(f.api.source({crm:[]}),/sẽ tự lấy tiếp/);
    assert.equal(f.s.cache,cache);
    t.mock.timers.tick(2000);
    await loading;
    t.mock.timers.tick(30000);
    assert.equal(count,3);
    assert.equal(f.s.error,'Đăng nhập lại CRM.');
    assert.equal(f.s.cache,cache);
    assert(!f.api.ready());
  });
  test(channel+' stops queued retries when the user stops waiting or switches dates',async t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    const f=fixture({channel,reply:(m,cb)=>cb({ok:false,error:refusal})});
    const first=f.api.load();
    await f.api.perform('crm-api-stop');
    await first;
    t.mock.timers.tick(15000);
    assert.equal(f.calls.length,1);
    const next=f.api.load();
    f.api.period('monday');
    await next;
    t.mock.timers.tick(15000);
    assert.equal(f.calls.length,2);
    assert.equal(f.s.cache,null);
    assert.equal(f.s.error,'');
  });
  test(channel+' retries have one deadline, even when the extension remains busy',async t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    const f=fixture({channel,reply:(m,cb)=>cb({ok:false,error:refusal})});
    const load=f.api.load();
    t.mock.timers.tick(210000);
    await load;
    assert.match(f.s.error,/chưa phản hồi/);
    const count=f.calls.length;
    assert(count>1&&count<50);
    t.mock.timers.tick(90000);
    assert.equal(f.calls.length,count);
    f.options.reply=null;
    await f.api.load();
    assert(f.api.ready(),f.s.error);
  });
}

for(const channel of ['CD','MESS']){
  test(channel+' shows the selected CRM period before rebuilding the report, without fetching',async()=>{
    const label={},status={classList:{remove(){}}},preview={},frames=[];
    const buttons=['monday','thursday'].map(crmPeriod=>({
      dataset:{crmPeriod},setAttribute(name,value){this[name]=value;}
    }));
    const panel={
      querySelector:selector=>({'[data-crm-range-label]':label,'.crm-api-status':status,'.crm-api-preview-head b':preview})[selector],
      querySelectorAll:selector=>selector==='[data-crm-period]'?buttons:[]
    };
    const f=fixture({channel,window:{SieuOffline:{},requestAnimationFrame:fn=>frames.push(fn)},
      document:{addEventListener(){},querySelector:selector=>selector==='#crm-api-panel'?panel:null}});
    f.api.period('thursday');
    await f.api.load();
    assert(f.api.ready(),f.s.error);
    const previous=f.s.cache;
    f.api.period('monday');
    assert.equal(label.textContent,'20/12/2026 – 26/12/2026');
    assert.deepEqual(buttons.map(b=>b['aria-pressed']),['true','false']);
    assert(status.textContent.includes(label.textContent));
    assert(!status.textContent.includes('30/12/2026'));
    assert.equal(preview.textContent,'Mã lần lấy trước');
    assert.equal(f.s.cache,previous);
    assert(!f.api.ready());
    const card=f.api.source({crm:[]});
    assert(card.includes('data-crm-period="monday" aria-pressed="true"'));
    assert(card.includes(status.textContent));
    f.api.period('thursday');
    assert.equal(label.textContent,'27/12/2026 – 30/12/2026');
    assert.deepEqual(buttons.map(b=>b['aria-pressed']),['false','true']);
    assert.equal(preview.textContent,'Mã đã lấy');
    assert(f.api.ready());
    assert.equal(f.calls.length,1);
    assert.equal(frames.length,3);
    f.s.startDate='2026-12-28';
    assert(!f.api.source({crm:[]}).includes('aria-pressed="true"'));
  });
}
