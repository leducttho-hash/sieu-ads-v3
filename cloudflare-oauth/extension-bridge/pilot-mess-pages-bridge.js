/* MESS Page filters for the approved Pilot origin. Read-only; no credentials in replies. */
(() => {
  'use strict';
  const TYPE='SIEUADS_PILOT_MESS_PAGES_V1',ORIGIN='https://sieuads-oauth-pilot.leducttho.workers.dev';
  const BASE='https://bituchat-report-api.vuihoc.vn/api/v1/marketing';
  const FIELDS=['conversation_count','phone_conversion_count','init_order_count','success_order_count','init_revenue','success_revenue'];
  let busy=false,pageCache=null;
  const check=(ok,message)=>{if(!ok)throw new Error(message);};
  const int=(v,name)=>{check((typeof v==='number'||typeof v==='string'&&/^\d+$/.test(v))&&Number.isSafeInteger(Number(v))&&Number(v)>=0,'CRM thiếu hoặc sai '+name+'.');return Number(v);};
  const personId=v=>{const id=int(v,'ID nhân sự');check(id>0,'ID nhân sự không hợp lệ.');return id;};
  function pageIds(value){check(Array.isArray(value),'Chọn Page không hợp lệ.');return [...new Set(value.map(v=>{check(typeof v==='string'&&/^\d{5,25}$/.test(v),'Page ID không hợp lệ.');return v;}))].sort();}
  function text(v,name){check(typeof v==='string'&&!!v.trim()&&!/[\r\n\t\0]/.test(v),'CRM thiếu hoặc sai '+name+'.');return v.trim();}
  function range(m){for(const k of ['startDate','endDate']){check(typeof m[k]==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(m[k]),'Chọn đủ khoảng ngày.');const d=new Date(m[k]+'T00:00:00Z');check(Number.isFinite(+d)&&d.toISOString().slice(0,10)===m[k],'Ngày không hợp lệ.');}check(m.startDate<=m.endDate&&m.endDate<=getVnYmdOffset(0),'Khoảng ngày không hợp lệ.');check((Date.parse(m.endDate)-Date.parse(m.startDate))/86400000<366,'Chọn tối đa 366 ngày mỗi lần.');}
  async function same(s){check((await contentScaleReadSession()).sessionKey===s.sessionKey,'Phiên CRM đã đổi. Lấy CRM lại.');}
  async function json(url,s){
    let r;try{r=await fetch(url,{method:'GET',redirect:'error',signal:AbortSignal.timeout(25000),headers:{accept:'application/json',authorization:'Bearer '+s.token,language:'en'}});}catch{throw Error('Chưa đọc được CRM. Thử lại.');}
    check(r.ok,r.status===401||r.status===403?'Đăng nhập lại CRM.':'CRM trả HTTP '+r.status+'.');
    const reader=r.body.getReader(),decoder=new TextDecoder();let raw='',size=0;
    try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;check(size<=8*1024*1024,'Phản hồi CRM quá lớn.');raw+=decoder.decode(part.value,{stream:true});}raw+=decoder.decode();}catch(e){await reader.cancel().catch(()=>{});throw e;}finally{reader.releaseLock();}
    let j;try{j=JSON.parse(raw);}catch{throw Error('CRM chưa trả JSON hợp lệ.');}check(j?.code===200&&j.data&&typeof j.data==='object','CRM chưa trả dữ liệu thành công.');return j;
  }
  function sum(rows){const out=Object.fromEntries(FIELDS.map(k=>[k,0]));for(const row of rows)for(const k of FIELDS){out[k]+=int(row[k],k);check(Number.isSafeInteger(out[k]),'Tổng CRM vượt giới hạn.');}return out;}
  function parse(j,id,pageId){
    const d=j.data;check(Array.isArray(d.data)&&d.totalReport&&typeof d.totalReport==='object','CRM thiếu chi tiết hoặc dòng Tổng.');
    const counts=[j.totalItem,d.metaData?.total].filter(v=>v!==undefined);check(counts.length>0&&counts.every(v=>int(v,'Số dòng')===d.data.length),'CRM xuất chưa đủ dòng.');
    if(d.metaData?.totalPage!==undefined)check(int(d.metaData.totalPage,'totalPage')<=1,'CRM xuất chưa đủ trang.');
    if(d.metaData?.page!==undefined)check(int(d.metaData.page,'page')===1,'CRM trả sai trang.');
    const seen=new Set();
    const rows=d.data.map(r=>{
      check(personId(r.marketer_id)===id,'CRM trả sai nhân sự.');
      if(pageId!==null&&r.fanpage_id!==undefined)check(String(r.fanpage_id)===pageId,'CRM trả sai Page.');
      const code=text(r.master_id,'mã'),contentId=text(r.content_id,'Content ID'),fanpage=text(r.fanpage_name,'Fanpage');
      const key=JSON.stringify([id,pageId||fanpage,code,contentId]);check(!seen.has(key),'CRM trả trùng dòng.');seen.add(key);
      const metrics=Object.fromEntries(FIELDS.map(k=>[k,int(r[k],k)]));return {raw:metrics,row:{personId:id,code,contentId,fanpage,...(pageId!==null?{fanpageId:pageId}:{}),mess:metrics.conversation_count,contacts:metrics.phone_conversion_count,orders:metrics.init_order_count,successOrders:metrics.success_order_count,revenue:metrics.init_revenue,successRevenue:metrics.success_revenue}};
    });
    const totals=sum(rows.map(r=>r.raw));for(const k of FIELDS)check(totals[k]===int(d.totalReport[k],k),'Chi tiết và Tổng CRM lệch '+k+'.');
    return {rows:rows.map(r=>r.row),totals};
  }
  async function catalog(s,force=false){
    if(!pageCache||pageCache.sessionKey!==s.sessionKey||force){
      const next={sessionKey:s.sessionKey,promise:null};pageCache=next;
      next.promise=(async()=>{const j=await json(BASE+'/fanpages',s);check(Array.isArray(j.data),'CRM thiếu danh sách Page.');const seen=new Set();const pages=j.data.map(p=>{const id=pageIds([p._id])[0],name=text(p.name,'Tên Page');check(!seen.has(id),'CRM trả trùng Page.');seen.add(id);return {id,name};});if(j.totalItem!==undefined)check(int(j.totalItem,'Số Page')===pages.length,'CRM chưa trả đủ Page.');await same(s);return pages;})();
      next.promise.catch(()=>{if(pageCache===next)pageCache=null;});
    }
    return pageCache.promise;
  }
  async function people(ids,m,s){
    const saved=await chrome.storage.local.get('pilotCrmDirectoryV2'),known=saved.pilotCrmDirectoryV2;
    const out=new Map(known?.sessionKey===s.sessionKey&&Array.isArray(known.people)?known.people.map(p=>[personId(p.id),p]):[]);
    async function load(from,to){const all=await Promise.all([SCHOOL_LEVEL_THCS,SCHOOL_LEVEL_TIEU_HOC].map(async level=>{const q=new URLSearchParams();q.append('createdAt[]',from);q.append('createdAt[]',to);q.set('schoolLevelId',String(level));const j=await json(CRM_CD_API_BASE+'?'+q,s);check(Array.isArray(j.data.marketerData),'Chưa xác minh được nhân sự.');return j.data.marketerData;}));for(const p of all.flat()){const id=personId(p.id);out.set(id,{id,crmName:text(p.fullName||p.crmName||p.userName,'Tên CRM'),userName:typeof p.userName==='string'?p.userName:''});}}
    if(!ids.every(id=>out.has(id)))await load(m.startDate,m.endDate);
    if(!ids.every(id=>out.has(id))){const end=getVnYmdOffset(0),d=new Date(end+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-365);await load(d.toISOString().slice(0,10),end);}
    check(ids.every(id=>out.has(id)),'Tìm và chọn lại nhân sự trong ⚙ Nhân sự.');
    await same(s);await chrome.storage.local.set({pilotCrmDirectoryV2:{sessionKey:s.sessionKey,people:[...out.values()]}});
    return ids.map(id=>{const p=out.get(id);return {id,crmName:text(p.crmName||p.fullName||p.userName,'Tên CRM'),userName:typeof p.userName==='string'?p.userName:''};});
  }
  function filters(input){
    check(Array.isArray(input)&&input.length>0&&input.length<=20,'Chọn từ 1 đến 20 nhân sự.');const ids=new Set();
    return input.map(p=>{const id=personId(p.personId);check(!ids.has(id),'Nhân sự bị trùng.');ids.add(id);check(['all','pages'].includes(p.mode),'Chọn cách lọc Page.');const pages=p.mode==='pages'?pageIds(p.pageIds):[];check(p.mode==='all'||pages.length,'Chọn Page cho từng nhân sự.');return {personId:id,mode:p.mode,pageIds:pages};}).sort((a,b)=>a.personId-b.personId);
  }
  async function fetchMess(m,s){
    const selected=filters(m.people),users=await people(selected.map(p=>p.personId),m,s),byUser=new Map(users.map(p=>[p.id,p]));
    const names=selected.some(p=>p.mode==='pages')?new Map((await catalog(s)).map(p=>[p.id,p.name])):null;
    const requests=new Map(),rows=[],totals=[],deadline=Date.now()+180000;
    for(const p of selected)for(const pageId of p.mode==='pages'?p.pageIds:[null]){
      check(Date.now()<deadline,'CRM tải quá lâu. Chưa cập nhật báo cáo.');if(pageId!==null)check(names.has(pageId),'Page không còn trong CRM: '+pageId);
      const key=JSON.stringify([p.personId,pageId]);
      if(!requests.has(key))requests.set(key,(async()=>{
        const q=new URLSearchParams({date_from:m.startDate,date_to:m.endDate,sort_by:'conversation_count',sort_dir:'desc'});q.append('marketer_id[]',String(p.personId));if(pageId!==null)q.set('fanpage_id',pageId);
        try{return parse(await json(BASE+'/report/export?'+q,s),p.personId,pageId);}catch(e){throw Error(byUser.get(p.personId).crmName+' · '+(pageId===null?'Tất cả Page':names.get(pageId))+': '+e.message);}
      })());
      const result=await requests.get(key);rows.push(...result.rows);totals.push(result.totals);
    }
    await same(s);return {ok:true,pageFilterVersion:1,profile:m.profile,warehouseId:m.warehouseId,channel:'MESS',startDate:m.startDate,endDate:m.endDate,users,pageFilters:selected,rows,pages:requests.size,totalRows:rows.length,totals:sum(totals),loadedAt:new Date().toISOString()};
  }
  async function handle(m,sender){
    const url=new URL(sender?.url||'about:blank');check(url.origin===ORIGIN&&(sender.origin===undefined||sender.origin===ORIGIN)&&(sender.frameId===undefined||sender.frameId===0),'Trang không được phép kết nối CRM.');
    check(m?.type===TYPE&&['CATALOG','FETCH'].includes(m.op)&&m.channel==='MESS','Chỉ hỗ trợ MESS.');check(typeof m.profile==='string'&&/^[\w-]{1,64}$/.test(m.profile),'Hồ sơ không hợp lệ.');check(typeof m.warehouseId==='string'&&m.warehouseId.length>0&&m.warehouseId.length<=200&&!/[\r\n\t\0]/.test(m.warehouseId),'Kho không hợp lệ.');
    const s=await contentScaleReadSession();
    if(m.op==='CATALOG'){const pages=await catalog(s,Boolean(m.force));await same(s);return {ok:true,pageFilterVersion:1,pages};}
    range(m);check(!busy,'Đang lấy CRM. Đợi hoàn tất.');busy=true;try{return await fetchMess(m,s);}finally{busy=false;}
  }
  chrome.runtime.onMessageExternal.addListener((m,sender,reply)=>{if(m?.type!==TYPE)return false;handle(m,sender).then(reply).catch(e=>reply({ok:false,error:e.message}));return true;});
  if(typeof globalThis.__PILOT_MESS_PAGES_TEST__==='function')globalThis.__PILOT_MESS_PAGES_TEST__({handle,parse,filters,range});
})();
