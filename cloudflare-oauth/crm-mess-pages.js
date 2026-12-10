/* MESS-only Page selection. Existing dates, report calculations and CD behavior stay in their original functions. */
const CRM_MESS_PAGES_TYPE='SIEUADS_PILOT_MESS_PAGES_V1';
function crmMessIds(value){if(!Array.isArray(value))throw Error('Chọn Page không hợp lệ.');return [...new Set(value.map(v=>{if(typeof v!=='string'||!/^\d{5,25}$/.test(v))throw Error('Page ID không hợp lệ.');return v;}))].sort();}
function crmMessPageState(p,legacy=false){const mode=p.pageMode??(legacy?'all':'pages');if(!['all','pages'].includes(mode))throw Error('Chọn cách lọc Page.');const ids=mode==='pages'?crmMessIds(p.pageIds||[]):[];return {pageMode:mode,pageIds:ids,pageNames:Object.fromEntries(ids.map(id=>[id,String(p.pageNames?.[id]||id)]))};}
const crmMessOriginalConfig=crmApiConfig;
crmApiConfig=function(){
  if(db.session.channel!=='MESS')return crmMessOriginalConfig();
  const legacy=crmMessOriginalConfig(),scope=crmApiScope();
  if(!db.crmApiProfilesV1[scope]){
    const copy=JSON.parse(JSON.stringify(legacy));if(Array.isArray(copy.people))copy.people=copy.people.map(p=>({...p,...crmMessPageState(p,true)}));
    copy.messLegacyNames=[...(copy.names||[])];db.crmApiProfilesV1[scope]=copy;
  }
  return db.crmApiProfilesV1[scope];
};
function crmMessChosen(c=crmApiConfig()){
  if(Array.isArray(c.people))return c.people.filter(p=>p.selected);
  return (c.names||[]).map(name=>({...c.resolved?.find(p=>p.crmName===name),crmName:name,selected:true,pageMode:'all',pageIds:[]}));
}
function crmMessFilters(c=crmApiConfig(),strict=true){
  const seen=new Set();return crmMessChosen(c).map(p=>{
    const id=Number(p.id);if(strict&&(!Number.isSafeInteger(id)||id<=0||seen.has(id)))throw Error('Tìm và chọn lại nhân sự trong ⚙.');seen.add(id);
    const f=crmMessPageState(p,true);if(strict&&f.pageMode==='pages'&&!f.pageIds.length)throw Error('Chọn Page cho '+p.crmName+'.');
    return {personId:id||0,mode:f.pageMode,pageIds:f.pageIds};
  }).sort((a,b)=>a.personId-b.personId);
}
const crmMessOriginalSignature=crmApiSignature;
crmApiSignature=function(s=crmApiState(),c=crmApiConfig()){const old=crmMessOriginalSignature(s,c);if(db.session.channel!=='MESS')return old;return JSON.stringify([...JSON.parse(old),crmMessFilters(c,false)]);};
function crmMessSend(op,body={}){
  return new Promise((resolve,reject)=>{
    let done=false;const finish=(e,r)=>{if(done)return;done=true;clearTimeout(timer);e?reject(e):resolve(r);};
    const timer=setTimeout(()=>finish(Error('Lấy CRM quá lâu. Thử lại.')),210000);
    try{if(!window.chrome?.runtime?.sendMessage)throw Error();chrome.runtime.sendMessage(CRM_BRIDGE_ID,{type:CRM_MESS_PAGES_TYPE,op,...body},res=>{
      if(chrome.runtime.lastError){finish(Error('Cập nhật Extension CRM 3.2.20 rồi tải lại Pilot.'));return;}
      if(!res?.ok){finish(Error(res?.error||'Cập nhật Extension CRM 3.2.20.'));return;}
      if(res.pageFilterVersion!==1){finish(Error('Cập nhật Extension CRM 3.2.20.'));return;}finish(null,res);
    });}catch{finish(Error('Cập nhật Extension CRM 3.2.20 rồi tải lại Pilot.'));}
  });
}
const crmMessOriginalPeopleRow=crmApiPeopleRow;
crmApiPeopleRow=function(p){const row=crmMessOriginalPeopleRow(p);return db.session.channel==='MESS'?{...row,...crmMessPageState(p)}:row;};
function crmMessContext(){return {...crmApiPeopleContext(),warehouseId:wh().id};}
const crmMessOriginalPeopleRender=crmApiPeopleRender;
crmApiPeopleRender=function(){
  crmMessOriginalPeopleRender();const d=crmApiPeopleDraft;if(db.session.channel!=='MESS'||!crmApiPeopleCurrent(d))return;
  const box=document.querySelector('#crm-api-people');box.dataset.channel='MESS';
  box.querySelectorAll('#crm-api-person-list .crm-api-person-row').forEach((row,index)=>{
    const p=d.people[index],f=crmMessPageState(p,true),label=f.pageMode==='all'?'Tất cả Page':f.pageIds.length+' Page';
    const remove=row.querySelector('[data-action="crm-api-person-remove"]'),html=btn('crm-mess-pages',label,{index});if(remove)remove.insertAdjacentHTML('beforebegin',html);else row.insertAdjacentHTML('beforeend',html);
  });
  crmMessPickerRender();
};
const crmMessOriginalOpenConfig=crmApiOpenConfig;
crmApiOpenConfig=async function(){
  const channel=db.session.channel,scope=crmApiScope();await crmMessOriginalOpenConfig();
  const d=crmApiPeopleDraft;if(channel!=='MESS'||scope!==crmApiScope()||!crmApiPeopleCurrent(d))return;
  const c=crmApiConfig();for(const p of d.people)if(p.pageMode===undefined)Object.assign(p,crmMessPageState(p,(c.messLegacyNames||[]).includes(p.crmName)));
  d.pageIndex=null;d.pageQuery='';d.pageCatalog=null;d.pageLoading=false;d.pageError='';crmApiPeopleRender();
};
function crmMessSearchKey(value){return String(value).normalize('NFD').replace(/\p{M}/gu,'').replace(/[đĐ]/g,'d').toLowerCase();}
function crmMessPickerRender(){
  const d=crmApiPeopleDraft;if(!crmApiPeopleCurrent(d)||db.session.channel!=='MESS')return;
  const box=document.querySelector('#crm-api-people');let panel=box.querySelector('#crm-mess-page-picker');if(!panel){panel=document.createElement('section');panel.id='crm-mess-page-picker';box.append(panel);}
  const p=d.people[d.pageIndex];panel.hidden=!p;if(!p){delete panel.dataset.personIndex;return;}
  const f=crmMessPageState(p,true),query=String(d.pageQuery||'');
  // Keep the live input connected: replacing it interrupts Vietnamese IME composition.
  if(panel.dataset.personIndex!==String(d.pageIndex)){
    panel.innerHTML=`<div class="crm-mess-picker-head"><b></b>${btn('crm-mess-page-close','×')}</div><select data-crm-mess-mode aria-label="Phạm vi Page"><option value="pages">Chọn Page</option><option value="all">Tất cả Page</option></select><div class="crm-mess-page-body"><div class="crm-api-people-search"><input type="search" data-crm-mess-search placeholder="Tìm Page…" aria-label="Tìm Page">${btn('crm-mess-page-reload','↻')}</div><div class="crm-mess-selected"></div><div class="crm-mess-page-list"></div><small role="status"></small></div>`;
    panel.dataset.personIndex=String(d.pageIndex);
  }
  panel.querySelector('.crm-mess-picker-head b').textContent=p.crmName;
  panel.querySelector('select').value=f.pageMode;
  panel.querySelector('.crm-mess-page-body').hidden=f.pageMode==='all';
  const input=panel.querySelector('[data-crm-mess-search]'),composing=input.dataset.composing==='1';
  if(!composing&&input.value!==query)input.value=query;
  panel.querySelector('.crm-mess-selected').innerHTML=f.pageIds.map(id=>`<button type="button" data-crm-mess-remove="${id}" title="${id}">${esc(f.pageNames[id])} ×</button>`).join('');
  if(!composing){
    const key=crmMessSearchKey(query),list=(d.pageCatalog||[]).filter(x=>crmMessSearchKey(x.name).includes(key)||x.id.includes(query));
    panel.querySelector('.crm-mess-page-list').innerHTML=list.map(x=>`<label title="${esc(x.id)}"><input type="checkbox" data-crm-mess-page="${x.id}" ${f.pageIds.includes(x.id)?'checked':''}><span>${esc(x.name)}</span></label>`).join('');
    panel.querySelector('[role="status"]').textContent=d.pageLoading?'Đang tải…':d.pageError||(!d.pageCatalog?'':!list.length?'Không tìm thấy Page':'');
  }
  panel.querySelectorAll('select,button,input').forEach(el=>{el.disabled=!!d.busy;});
}
function crmMessSearchInput(target){
  const d=crmApiPeopleDraft,panel=document.querySelector('#crm-mess-page-picker');
  return db.session.channel==='MESS'&&crmApiPeopleCurrent(d)&&!d.busy&&!panel?.hidden&&panel?.dataset.personIndex===String(d.pageIndex)&&target===panel?.querySelector('[data-crm-mess-search]');
}
async function crmMessLoadCatalog(force=false){
  const d=crmApiPeopleDraft;if(!crmApiPeopleCurrent(d)||d.pageLoading||d.busy)return;if(d.pageCatalog&&!force)return;
  d.pageLoading=true;d.pageError='';crmMessPickerRender();
  try{const res=await crmMessSend('CATALOG',{...d.context,warehouseId:wh().id,force});if(!crmApiPeopleCurrent(d))return;
    if(!Array.isArray(res.pages))throw Error('CRM thiếu danh sách Page.');const seen=new Set();
    d.pageCatalog=res.pages.map(p=>{const id=crmMessIds([p.id])[0];if(seen.has(id)||typeof p.name!=='string'||!p.name.trim())throw Error('Danh sách Page không hợp lệ.');seen.add(id);return {id,name:p.name};});
    for(const p of d.people){const f=crmMessPageState(p,true);for(const x of d.pageCatalog)if(f.pageIds.includes(x.id))f.pageNames[x.id]=x.name;Object.assign(p,f);}
  }catch(e){if(crmApiPeopleCurrent(d))d.pageError=e.message;}
  finally{if(crmApiPeopleCurrent(d)){d.pageLoading=false;crmMessPickerRender();}}
}
async function crmMessOpenPages(index){const d=crmApiPeopleDraft;if(!crmApiPeopleCurrent(d)||d.busy||!d.people[index])return;d.pageIndex=index;d.pageQuery='';Object.assign(d.people[index],crmMessPageState(d.people[index],true));crmMessPickerRender();if(d.people[index].pageMode==='pages')await crmMessLoadCatalog();}
function crmMessChangePage(id,checked){const d=crmApiPeopleDraft;if(!crmApiPeopleCurrent(d)||d.busy)return;const p=d.people[d.pageIndex];if(!p)return;const f=crmMessPageState(p,true),ids=new Set(f.pageIds);if(checked){const x=d.pageCatalog?.find(x=>x.id===id);if(!x)throw Error('Tải lại danh sách Page.');ids.add(id);f.pageNames[id]=x.name;}else ids.delete(id);Object.assign(p,{...f,pageIds:[...ids].sort()});crmMessPickerRender();crmApiPeopleRender();}
const crmMessOriginalPeopleRemove=crmApiPeopleRemove;
crmApiPeopleRemove=function(index){const d=crmApiPeopleDraft;if(db.session.channel==='MESS'&&crmApiPeopleCurrent(d)&&!d.busy)d.pageIndex=null;return crmMessOriginalPeopleRemove(index);};
const crmMessOriginalSaveConfig=crmApiSaveConfig;
crmApiSaveConfig=async function(){
  if(db.session.channel!=='MESS')return crmMessOriginalSaveConfig();
  const d=crmApiPeopleDraft;if(!crmApiPeopleCurrent(d)||d.busy)return;
  d.busy=true;d.status='';crmApiPeopleRender();
  try{
    for(const p of d.people.filter(p=>p.selected)){const f=crmMessPageState(p,true);if(f.pageMode==='pages'&&!f.pageIds.length)throw Error('Chọn Page cho '+p.crmName+'.');}
    const unresolved=d.people.filter(p=>!p.id&&p.selected);
    if(unresolved.length){const res=await crmApiSend('RESOLVE_PERSONNEL',{...d.context,names:unresolved.map(p=>p.crmName)});if(!crmApiPeopleCurrent(d))return;if(res.personnelVersion!==2||res.users?.length!==unresolved.length)throw Error('Chưa xác minh đủ nhân sự.');res.users.forEach((p,i)=>{const f=crmMessPageState(unresolved[i],true);Object.assign(unresolved[i],crmMessOriginalPeopleRow(p),f);});}
    if(!crmApiPeopleCurrent(d))return;
    const byId=new Map();for(const p of d.people.filter(p=>p.id)){const row={...crmMessOriginalPeopleRow(p),...crmMessPageState(p,true)};if(byId.has(row.id))throw Error('Nhân sự bị trùng.');byId.set(row.id,row);}
    const chosen=[...byId.values()].filter(p=>p.selected);if(chosen.length>20)throw Error('Chọn tối đa 20 nhân sự.');
    const c=crmApiConfig();c.people=[...byId.values()];c.names=chosen.map(p=>p.crmName);c.resolved=chosen.map(({id,crmName,userName})=>({id,crmName,userName}));delete c.messLegacyNames;
    crmApiPeopleDraft=null;crmApiState().error='';crmApiInvalidate();closeModal();save();render();
  }catch(e){if(crmApiPeopleCurrent(d))d.status=e.message;}
  finally{if(crmApiPeopleCurrent(d)){d.busy=false;crmApiPeopleRender();}}
};
const crmMessOriginalLoad=crmApiLoad;
crmApiLoad=async function(){
  if(db.session.channel!=='MESS')return crmMessOriginalLoad();
  const state=crmApiState(),cfg=crmApiConfig(),scope=crmApiScope();if(crmApiPending.has(scope))return;
  if(state.source!=='api')throw Error('Chọn API CRM trước.');
  if(!crmMessChosen(cfg).length||crmMessChosen(cfg).some(p=>!p.id)){await crmApiOpenConfig();return;}
  const filters=crmMessFilters(cfg);for(const v of [state.startDate,state.endDate]){const n=new Date(v+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(+n)||n.toISOString().slice(0,10)!==v)throw Error('Chọn đủ khoảng ngày hợp lệ.');}if(state.startDate>state.endDate||state.endDate>crmApiToday())throw Error('Khoảng ngày không hợp lệ.');
  const ticket=++crmApiEpoch,signature=crmApiSignature(),profile=user().id,warehouseId=wh().id;crmApiPending.set(scope,ticket);state.error='';reportCache=null;render();
  try{
    const res=await crmMessSend('FETCH',{profile,warehouseId,channel:'MESS',startDate:state.startDate,endDate:state.endDate,people:filters});
    if(ticket!==crmApiEpoch||scope!==crmApiScope()||signature!==crmApiSignature()||state!==crmApiState())return;
    if(res.profile!==profile||res.warehouseId!==warehouseId||res.channel!=='MESS'||res.startDate!==state.startDate||res.endDate!==state.endDate||JSON.stringify(res.pageFilters)!==JSON.stringify(filters))throw Error('CRM trả sai bộ lọc.');
    const ids=filters.map(p=>p.personId);if(!Array.isArray(res.users)||res.users.length!==ids.length||new Set(res.users.map(p=>p.id)).size!==ids.length||!res.users.every(p=>ids.includes(p.id)))throw Error('CRM trả sai nhân sự.');
    const tsv=crmApiTSV(res),rows=res.rows.map(crmApiDownloadRow),users=crmApiDownloadUsers(res.users);
    const byId=new Map(filters.map(f=>[f.personId,f]));for(const row of rows){const f=byId.get(row.personId);if(!f||f.mode==='pages'&&!f.pageIds.includes(row.fanpageId))throw Error('CRM trả sai nhân sự hoặc Page.');}
    const fields={mess:'conversation_count',contacts:'phone_conversion_count',orders:'init_order_count',successOrders:'success_order_count',revenue:'init_revenue',successRevenue:'success_revenue'};
    for(const [field,key] of Object.entries(fields)){let sum=0;for(const row of rows){sum+=crmApiDownloadNumber(row[field],field);if(!Number.isSafeInteger(sum))throw Error('Tổng CRM vượt giới hạn.');}if(sum!==crmApiDownloadNumber(res.totals?.[key],key))throw Error('Chi tiết và Tổng CRM không khớp.');}
    if(typeof res.loadedAt!=='string'||!Number.isFinite(Date.parse(res.loadedAt)))throw Error('CRM thiếu thời điểm lấy dữ liệu.');
    state.cache={signature,tsv,startDate:res.startDate,endDate:res.endDate,totalRows:res.totalRows,pages:res.pages,loadedAt:res.loadedAt,profile,warehouseId,channel:'MESS',users,rows,pageFilters:filters};state.previewPage=0;
    cfg.resolved=users;for(const p of cfg.people||[]){const fresh=users.find(x=>x.id===p.id);if(fresh)Object.assign(p,fresh);}cfg.names=crmMessChosen(cfg).map(p=>p.crmName);state.error='';save();
  }catch(e){if(ticket===crmApiEpoch&&scope===crmApiScope()){state.error=e.message||'Chưa đọc được CRM.';save();}}
  finally{if(crmApiPending.get(scope)===ticket)crmApiPending.delete(scope);reportCache=null;if(scope===crmApiScope()&&ui.view==='report')render();}
};
const crmMessOriginalDownloadRow=crmApiDownloadRow;
crmApiDownloadRow=function(row){const r=crmMessOriginalDownloadRow(row);if(db.session.channel==='MESS'&&row.fanpageId!==undefined)r.fanpageId=crmMessIds([row.fanpageId])[0];return r;};
const crmMessOriginalDownloadContext=crmApiDownloadContext;
crmApiDownloadContext=function(cache){const c=crmMessOriginalDownloadContext(cache);if(db.session.channel==='MESS'&&(!crmApiReady()||cache!==crmApiState().cache||cache.signature!==crmApiSignature()))throw Error('Lấy CRM lại cho đúng bộ lọc.');return c;};
const crmMessOriginalDownloadControl=crmApiDownloadControl;
crmApiDownloadControl=function(){const html=crmMessOriginalDownloadControl();return db.session.channel==='MESS'&&!crmApiReady()?html.replace('>↓ Tải CRM</button>',' disabled>↓ Tải CRM</button>'):html;};
const crmMessOriginalSourceCard=crmApiSourceCard;
crmApiSourceCard=function(d){const html=crmMessOriginalSourceCard(d);if(db.session.channel!=='MESS'||crmApiState().source!=='api')return html;const summary=crmMessChosen().map(p=>{const f=crmMessPageState(p,true);return p.crmName+' · '+(f.pageMode==='all'?'Tất cả Page':f.pageIds.length+' Page');}).join(' / ');return html.replace('<div class="crm-api-actions">','<small class="crm-mess-selection">'+esc(summary)+'</small><div class="crm-api-actions">');};
const crmMessOriginalPerform=perform;
perform=async function(action,a={},el){
  if(db.session.channel==='MESS'){
    if(action==='crm-mess-pages')return crmMessOpenPages(Number(a.index));
    if(action==='crm-mess-page-close'){if(crmApiPeopleDraft)crmApiPeopleDraft.pageIndex=null;return crmMessPickerRender();}
    if(action==='crm-mess-page-reload')return crmMessLoadCatalog(true);
  }
  return crmMessOriginalPerform(action,a,el);
};
document.addEventListener('compositionstart',e=>{if(crmMessSearchInput(e.target))e.target.dataset.composing='1';});
document.addEventListener('compositionend',e=>{if(!crmMessSearchInput(e.target))return;delete e.target.dataset.composing;crmApiPeopleDraft.pageQuery=e.target.value;crmMessPickerRender();});
document.addEventListener('input',e=>{if(!crmMessSearchInput(e.target))return;if(e.isComposing)e.target.dataset.composing='1';if(e.target.dataset.composing==='1')return;crmApiPeopleDraft.pageQuery=e.target.value;crmMessPickerRender();});
document.addEventListener('change',e=>{if(db.session.channel!=='MESS'||!crmApiPeopleCurrent(crmApiPeopleDraft)||crmApiPeopleDraft.busy)return;const d=crmApiPeopleDraft,p=d.people[d.pageIndex];if(!p)return;if(e.target.matches?.('[data-crm-mess-mode]')){Object.assign(p,crmMessPageState({...p,pageMode:e.target.value},true));crmApiPeopleRender();if(p.pageMode==='pages')safely(()=>crmMessLoadCatalog());}else if(e.target.matches?.('[data-crm-mess-page]'))safely(()=>crmMessChangePage(e.target.dataset.crmMessPage,e.target.checked));});
document.addEventListener('click',e=>{const button=e.target.closest?.('[data-crm-mess-remove]');if(button&&db.session.channel==='MESS')safely(()=>crmMessChangePage(button.dataset.crmMessRemove,false));});
const crmMessOriginalDownload=crmApiDownload;
crmApiDownload=async function(){
  if(db.session.channel!=='MESS')return crmMessOriginalDownload();
  const scope=crmApiScope(),state=crmApiState();if(state.source!=='api'||!state.cache||!crmApiReady())throw Error('Lấy CRM lại cho đúng bộ lọc.');
  if(crmApiPending.has(scope)||crmApiDownloadPending.has(scope))return;
  const cache=state.cache,snapshot=crmApiDownloadPayload(cache,crmData()),signature=crmApiSignature(),epoch=crmApiEpoch,ticket=capture();
  crmApiDownloadPending.add(scope);
  try{
    const wb=new ExcelJS.Workbook(),c=snapshot.context;
    wb.creator='Siêu Ads';wb.title=snapshot.name;wb.subject=crmApiDateLabel(c.startDate)+' – '+crmApiDateLabel(c.endDate);wb.description='CRM API · MESS · '+c.profile;
    const pageNote=(cache.pageFilters||[]).map(f=>{const person=c.people.find(p=>p.id===f.personId);return (person?.crmName||f.personId)+': '+(f.mode==='all'?'Tất cả Page':f.pageIds.join(', '));}).join('\n');
    const note=['Nguồn: CRM API','Hồ sơ: '+c.profile,'Kho: '+c.warehouse,'Kênh: MESS','Từ ngày: '+crmApiDateLabel(c.startDate),'Đến ngày: '+crmApiDateLabel(c.endDate),'Nhân sự: '+c.people.map(p=>p.crmName||p.id).join(' · '),'Page: '+pageNote,'Lấy lúc: '+c.loadedAt].join('\n');
    for(const table of snapshot.sheets){const sheet=wb.addWorksheet(table.name);sheet.addRow(table.headers);sheet.addRows(table.rows);sheet.getRow(1).font={bold:true};sheet.getCell('A1').note=note;sheet.views=[{state:'frozen',xSplit:1,ySplit:1}];sheet.autoFilter={from:{row:1,column:1},to:{row:1,column:table.headers.length}};table.headers.forEach((header,index)=>{const col=sheet.getColumn(index+1),isText=/^(Mã|Nhân sự CRM|ID nhân sự|Fanpage|Content ID|Cấp học)$/.test(header);col.width=header==='Mã'?32:header==='Fanpage'?36:header==='Nhân sự CRM'?26:header==='Content ID'?24:20;col.numFmt=isText?'@':'#,##0';});}
    const buffer=await wb.xlsx.writeBuffer();
    if(scope!==crmApiScope()||ticket!==capture()||epoch!==crmApiEpoch||signature!==crmApiSignature()||cache!==state.cache||state.error||ui.view!=='report')throw Error('Bộ lọc đã đổi. Chưa tải file; lấy CRM lại.');
    download(snapshot.name,buffer,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');notice('Đã tạo file '+snapshot.name,'success');return {name:snapshot.name,codeRows:snapshot.sheets[0].rows.length,sourceRows:snapshot.sheets[1].rows.length};
  }finally{crmApiDownloadPending.delete(scope);}
};
