// Executed in the Pilot application closure. Persistent additions live in the current scope.
const p95ScaleKeys={scaleRequests:'Ad ID',messCampaignRequests:'Campaign ID'};
function p95Ids(tables,column){
  return new Set(tables.flatMap(t=>t.rows.map(r=>pilotMessScaleId(r[column],column==='Ad ID'?/^a:/i:/^cg:/i))).filter(Boolean));
}
function p95RemoveSource(ws,index){
  const removed=ws.scaleSources[index];
  if(!removed)throw Error('File đã thay đổi. Vui lòng kiểm tra lại.');
  ws.scaleSources.splice(index,1);
  for(const [key,column] of Object.entries(p95ScaleKeys)){
    if(!ws[key])continue;
    const keep=p95Ids(ws.scaleSources,column);
    for(const k of p95Ids([removed],column)){
      if(keep.has(k)||!Object.hasOwn(ws[key],k))continue;
      ws.p95Amounts??={};
      (ws.p95Amounts[key]??={})[k]=ws[key][k];
      delete ws[key][k];
    }
  }
}
function p95Reinstate(ws){
  for(const [key,column] of Object.entries(p95ScaleKeys)){
    const saved=ws.p95Amounts?.[key];if(!saved)continue;
    for(const k of p95Ids(ws.scaleSources,column)){
      if(!Object.hasOwn(saved,k))continue;
      // Explicit quantities, including zero, take precedence over remembered quantities.
      ws[key]??={};
      if(!Object.hasOwn(ws[key],k))ws[key][k]=saved[k];
      delete saved[k];
    }
  }
}

function p95Remembered(ws){
  const campaign=db.session.channel==='MESS'&&ws.messScaleMode==='campaign';
  const amounts=ws.p95Amounts?.[campaign?'messCampaignRequests':'scaleRequests']||{};
  const count=Object.values(amounts).filter(v=>Number(v)>0).length;
  return count?'<div class="p95-help" role="status">Đang nhớ '+count+' ID ngoài nguồn · Chỉ dùng lại khi có đúng ID</div>':'';
}
function p95Errors(errors){
  const missing=[],other=[];
  for(const error of errors){
    const list=/không tồn tại trong NGUỒN|không còn trong file nguồn|không tìm thấy Ad ID/i.test(error)?missing:other;
    list.push(error);
  }
  return (missing.length?'<details class="p95-issue"><summary>'+missing.length+' ID thiếu nguồn · Thêm file hoặc bỏ các yêu cầu này</summary>'+missing.map(x=>msg(x,'error')).join('')+'</details>':'')+
    other.map(x=>msg(x,'error')).join('');
}

const p95Groups={
  daily:['dailyPaste','posts','overrides','fiveRows','buildEdits','budgetOverride','buildDate','buildTime','sourceVersion'],
  scale:['scaleSources','scaleRequests','scalePaste','messCampaignRequests','messScaleMode','messGroupStatus','messCampaignStatus','p95Amounts'],
  report:[]
};
const p95Labels={daily:'Daily và bản Ads đang soạn',scale:'Nguồn và số lượng Scale',report:'Báo cáo · MESS riêng từng Kho, CĐ chung hồ sơ'};
let p95Restore=null,p95Batch=null,p95Undo=null;
// A daily checkpoint is made lazily on the first edit of an existing plan.
function p95AutoPoint(e){
  if(!db||!e.target?.matches?.('#content [data-root=work],#content [data-row]')||!['daily','build','scale'].includes(ui.view))return;
  const w=workspace();if(!w.dailyPaste&&!w.scaleSources?.length)return;
  const day=crmApiToday(),key=scopeKey();
  if(db.checkpoints.some(p=>p.p95Day===day&&p.p95Scope===key))return;
  const point=p95Point('Trước chỉnh sửa đầu ngày');point.p95Day=day;point.p95Scope=key;
}
document.addEventListener('input',p95AutoPoint,true);
function p95Point(label){
  checkpoint(label);
  const c=db.checkpoints[0];c.p95=true;
  return c;
}
function p95BackupPanel(){
  const points=db.checkpoints.filter(x=>x.user===user().id&&x.warehouse===wh().id&&x.channel===db.session.channel);
  return card('Khôi phục từng phần',
    '<p class="muted">'+esc(user().name)+' · '+esc(wh().name)+' · '+esc(db.session.channel)+' · Chọn điểm trên máy hoặc mở bản sao toàn bộ từ máy khác.</p>'+
    '<div class="actions">'+btn('p95-point','Tạo điểm phục hồi')+btn('p95-read','Chọn tệp sao lưu')+'</div>'+
    points.slice(0,6).map(c=>'<div class="p95-history"><span>'+esc(c.label)+' · '+esc(new Date(c.at).toLocaleString('vi-VN'))+'</span>'+btn('p95-choose','Chọn dữ liệu',{id:c.id})+'</div>').join(''));
}
function p95Preview(c){
  if(!c||c.user!==user().id||c.warehouse!==wh().id||c.channel!==db.session.channel)throw Error('Cần chọn đúng nhân sự, Kho và kênh của bản sao.');
  const old=workspace(),data=c.scope;
  const summary=(w,r)=>[(w?.dailyPaste||'').split(/\r?\n/).filter(s=>s.trim()).length+' dòng', (w?.scaleSources||[]).length+' file',(r?.sources||[]).length+' nguồn Meta'];
  const before=summary(old,report()),after=summary(data,c.report);
  p95Restore={c,scope:scopeKey()};
  openModal('Khôi phục từng phần · '+wh().name+' · '+db.session.channel,
    '<p>Chỉ thay các phần được chọn. Trước khi thay, ứng dụng sẽ tạo một điểm phục hồi.</p>'+
    Object.keys(p95Groups).map((k,i)=>(k==='report'?c.report:data)?'<label class="p95-history"><span><input type="checkbox" data-p95-group="'+k+'"> '+p95Labels[k]+'</span><small>'+before[i]+' → '+after[i]+'</small></label>':'').join('')+
    '<p class="muted">Daily gồm cả chỉnh sửa bản xuất. Báo cáo dùng chung giữa các Kho trong cùng kênh và hồ sơ. Link bài viết MESS chỉ khôi phục cho Kho đang chọn. Sau khi khôi phục, kiểm tra lại kỳ và nhân sự CRM.</p>',
    btn('p95-restore','Khôi phục phần đã chọn',{},'primary'));
}
function p95ApplyRestore(){
  if(!p95Restore||p95Restore.scope!==scopeKey()||!$('#modal').open)throw Error('Phiên đã thay đổi. Chọn lại bản sao.');
  const {c}=p95Restore,groups=[...document.querySelectorAll('[data-p95-group]:checked')].map(e=>e.dataset.p95Group);
  if(!groups.length)throw Error('Chọn ít nhất một phần cần khôi phục.');
  const restoreRows=groups.some(k=>k!=='report');
  const target=restoreRows?clone(workspace()):null,source=restoreRows?restoreScopedRows(c):null;
  for(const k of groups)for(const prop of p95Groups[k]){
    if(Object.hasOwn(source,prop))target[prop]=source[prop];else delete target[prop];
  }
  const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
  if(groups.includes('daily')&&(typeof target.dailyPaste!=='string'||!Array.isArray(target.fiveRows)||!target.fiveRows.every(Array.isArray)||!record(target.overrides)||!record(target.buildEdits)))throw Error('Bản sao thiếu dữ liệu Daily.');
  if(groups.includes('scale')&&(!Array.isArray(target.scaleSources)||!target.scaleSources.every(s=>Array.isArray(s?.headers)&&Array.isArray(s.rows)&&s.rows.every(record))||!record(target.scaleRequests)))throw Error('Nguồn Scale trong bản sao chưa hợp lệ.');
  const r=groups.includes('report')?clone(c.report):null;
  if(groups.includes('report')&&(!Array.isArray(r?.sources)||!record(r.profile)||!record(r.mappings)))throw Error('Phiên báo cáo chưa hợp lệ.');
  if(r?.reportScope&&r.reportScope!==pilotSavedMergeKey())throw Error('Phiên thuộc nhân sự hoặc Kho khác.');
  const legacyReport=r&&db.session.channel==='MESS'&&!r.reportScope;
  if(r?.messLinkWarehouse&&r.messLinkWarehouse!==wh().id)throw Error('Phiên thuộc Kho khác.');
  p95Point('Trước khôi phục từng phần');
  if(r)crmApiInvalidate();
  if(restoreRows){
    if(groups.includes('daily')){sheetScopeEpoch++;SieuGoogle.abort();p95Undo=null;}
    db.scopes[scopeKey()]=target;
  }
  if(r)pilotRestoreReportWithMerges(r);
  if(r&&!legacyReport){report().ack=[];const s=crmApiState();if(s.source==='api')s.error='Cần lấy lại CRM sau khi khôi phục.'}
  p95Restore=null;ui.undoId=null;closeModal();save();render();notice(legacyReport?'Báo cáo MESS chưa rõ Kho. Mở Dữ liệu cũ để chọn phần cần chép.':'Đã khôi phục phần đã chọn.',legacyReport?'warn':'success');
}
function p95File(){
  const scope=scopeKey(),input=document.createElement('input');
  input.type='file';input.accept='.json';input.onchange=()=>safely(async()=>{
    const f=input.files[0];if(!f)return;
    C.assertFileSize(f,C.PRODUCTION_LIMITS.maxBackupFileBytes,'Backup');
    const backup=JSON.parse(await f.text(),(k,v)=>{
      if(['__proto__','prototype','constructor'].includes(k))throw Error('Khóa dữ liệu không hợp lệ.');
      return v;
    });
    if(scope!==scopeKey()||backup.type!=='SIEUADS_OFFLINE_BACKUP'||backup.schemaVersion!==2)throw Error('Kiểm tra đúng phiên và tệp sao lưu toàn bộ.');
    const data=backup.data;validateBackup(data);
    const warehouse=data.warehouses.find(w=>w.id===wh().id);
    if(!warehouse||!data.users.some(u=>u.id===user().id)||!data.scopes[scope])throw Error('Bản sao không có phiên cùng nhân sự, Kho và kênh.');
    p95Preview({user:user().id,warehouse:wh().id,channel:db.session.channel,layout:warehouse.layout,scope:data.scopes[scope],report:pilotReportSnapshot(data)});
  });input.click();
}
function p95DailySelection(){
  const visible=new Set([...document.querySelectorAll('.daily-output tr[data-row-id]')].map(n=>n.dataset.rowId));
  return compute().filter(r=>r.selected&&visible.has(r.id));
}
function p95OpenBatch(){
  const rows=p95DailySelection();if(!rows.length)throw Error('Tích chọn các dòng cần sửa trong bảng hiện tại.');
  p95Batch={scope:scopeKey(),ids:rows.map(r=>r.id)};
  const reg=registry(),pages=reg.pages.filter(p=>p.isActive);
  const options=(items)=>'<option value="">Giữ nguyên</option>'+items.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('');
  openModal('Sửa '+rows.length+' dòng đang hiển thị',
    '<div class="form-grid">'+(db.session.channel==='CD'?'<label>Môn<select id="p95-subject">'+options(subjects().filter(s=>s.active).map(s=>[s.code,s.name]))+'</select></label>':'')+
    '<label>Page và loại Page<select id="p95-page">'+options(pages.flatMap(p=>reg.pageTypes.filter(t=>t.isActive&&C.registryPageTypeIds(p).includes(t.typeId)).map(t=>[args([p.pageId,t.typeId]),p.name+' · '+t.name])))+'</select></label></div>'+
    '<p class="muted">Chỉ áp dụng cho các dòng đã tích và đang hiển thị. Khi đổi môn, link gốc được tính lại. Nếu đích thay đổi, link rút gọn cũ sẽ được gỡ. Bạn có thể hoàn tác.</p>',
    btn('p95-apply','Áp dụng',{},'primary'));
}
function p95Bulk(){
  const rows=p95DailySelection(),subject=$('#p95-subject')?.value,p=$('#p95-page').value;
  if(!p95Batch||p95Batch.scope!==scopeKey()||fingerprint(rows.map(r=>r.id))!==fingerprint(p95Batch.ids))throw Error('Lựa chọn đã đổi, vui lòng chọn lại.');
  if(!subject&&!p)throw Error('Chọn môn hoặc Page cần thay đổi.');
  const point=p95Point('Trước sửa nhiều dòng Daily'),ws=workspace();
  for(const x of rows){
    const o=ws.overrides[x.id]??={};
    if(subject&&subject!==x.subject){o.subject=subject;delete o.landingOverride}
    if(p)[o.pageId,o.pageTypeId]=decode(p);
  }
  let changed=0;
  const after=new Map(compute().map(x=>[x.id,x]));
  for(const x of rows)if(x.shortUrl&&x.landingUrl!==after.get(x.id)?.landingUrl){
    changed++;const o=ws.overrides[x.id];o.shortUrl='';delete o.shortUrlForLanding;
  }
  p95Batch=null;closeModal();p95Complete(point,'Đã cập nhật '+rows.length+' dòng.'+(changed?' Cần dán lại '+changed+' link rút gọn do đổi đích.':''));
}
function p95PasteLinks(el,lines){
  const fields=[...document.querySelectorAll('.daily-output [data-short-paste]')];
  const start=fields.indexOf(el);
  if(start<0||start+lines.length>fields.length)throw Error('Có '+lines.length+' link nhưng chỉ còn '+Math.max(0,fields.length-start)+' dòng hiển thị. Chưa dán link nào.');
  const rows=new Map(compute().map(x=>[x.id,x]));
  const edits=lines.map((line,i)=>{
    const value=String(line[0]||'').trim(),item=rows.get(decode(fields[start+i].dataset.shortPaste));
    if(!item||line.length!==1||!/^https?:\/\/[^\s]+$/i.test(value))throw Error('Kiểm tra link thứ '+(i+1)+'. Dán mỗi dòng một URL đầy đủ.');
    try{new URL(value)}catch{throw Error('Link thứ '+(i+1)+' không hợp lệ.')}
    return {value,item};
  });
  const point=p95Point('Trước dán nhiều link');
  for(const {item,value} of edits){
    const o=workspace().overrides[item.id]??={};o.shortUrl=value;
    if(item.seasonal)o.shortUrlForLanding=item.landingUrl;
  }
  p95Complete(point,'Đã dán '+edits.length+' link theo thứ tự đang hiển thị.');
}
function p95Complete(point,message){
  p95Undo={id:point.id,after:fingerprint(workspace().overrides),plan:workspace().dailyPaste};
  save();render();notice(message,'success');
  const toast=$('#toast .toast-main');
  if(toast)toast.insertAdjacentHTML('afterend',btn('p95-undo','Hoàn tác',{id:point.id}));
}

// Transfer an allowlist, never a complete user, Google session, campaign IDs or Page registry.
function p95ConfigBar(){
  return '<div class="p95-config">'+btn('p95-config','Nhân bản cấu hình')+'</div>';
}
const p95SharedColumns=/^(Campaign Objective|Campaign Buying Type|Buying Type|Campaign Daily Budget|Ad Set Daily Budget|Optimization Goal|Billing Event|Bid Strategy|Campaign Bid Strategy|Ad Set Bid Strategy|Age Min|Age Max|Gender|Genders|Min Age|Max Age|Countries|Publisher Platforms|Device Platforms|Call to Action|Call to Action Type|Attribution Spec|Campaign Status|Ad Set Run Status|Ad Status)$/i;
function p95Package(u,w){
  const ch=db.session.channel;
  const config=(ch==='MESS'&&u.messSetupByWarehouseV1?.[w.id]?.config)||u.config;
  const template=u.templates[key(w.id,ch)]?.payload;
  const fixed={};
  for(const f of template?.fields||[])if(f.enabled&&!f.archived&&f.source==='FIXED'&&p95SharedColumns.test(f.columnName))fixed[f.columnName]=f.fixedValue??'';
  return {type:'SIEUADS_RECIPE_1',channel:ch,source:u.name+' · '+w.name,pattern:config.campaignNameConfig[ch==='CD'?'cdTemplate':'messTemplate'],
    titles:config.titlePresets.map(t=>({name:t.name,value:t.value})),fixed};
}
function p95Recipes(){
  const profiles=window.SieuGoogleBackend?.profiles||[],options=[];
  for(const u of db.users){
    if(u.archived||u!==user()&&!profiles.includes(u.id))continue;
    for(const w of db.warehouses)if(!w.archived&&w.channels.includes(db.session.channel)&&u.templates[key(w.id,db.session.channel)]&&!(u===user()&&w.id===wh().id))
      options.push(p95Package(u,w));
  }
  const scope=scopeKey();
  openModal('Nhân bản cấu hình · '+db.session.channel,
    '<p>Đích · '+esc(user().name)+' / '+esc(wh().name)+'</p><p>Chọn Kho đã được kết nối hoặc dùng tệp chia sẻ của đồng nghiệp. Chỉ sao chép vào bản nháp, giữ ID, Page và tài khoản đích.</p>'+
    (options.length?'<label>Nguồn<select id="p95-recipe"><option value="">Chọn Kho…</option>'+options.map((v,i)=>'<option value="'+i+'">'+esc(v.source)+'</option>').join('')+'</select></label>':'')+
    '<label class="p95-history">Mở tệp cấu hình được chia sẻ<input id="p95-upload" type="file" accept=".json"></label>',
    btn('p95-share','Tải cấu hình để chia sẻ'));
  if($('#p95-recipe'))$('#p95-recipe').onchange=e=>safely(()=>{if(e.target.value!=='')p95RecipePreview(options[e.target.value],scope)});
  $('#p95-upload').onchange=e=>safely(async()=>{
    const file=e.target.files[0];if(!file)return;
    if(file.size>1024*1024)throw Error('Chỉ mở gói cấu hình dưới 1 MB.');
    const data=JSON.parse(await file.text());
    if(e.target.isConnected&&$('#modal').open)p95RecipePreview(data,scope);
  });
}
let p95Draft=null;
function p95RecipePreview(data,scope){
  if(scope!==scopeKey()||data?.type!=='SIEUADS_RECIPE_1'||data.channel!==db.session.channel||!Array.isArray(data.titles)||!data.fixed||typeof data.fixed!=='object'||typeof data.pattern!=='string')throw Error('Cần dùng tệp chia sẻ cùng kênh CĐ hoặc MESS.');
  const u=user(),k=templateKey(),draft=configDraft(),dest=u.templateDrafts[k]||u.templates[k]?.payload;
  const prop=data.channel==='CD'?'cdTemplate':'messTemplate',choices=[];
  if(data.pattern&&draft.campaignNameConfig[prop]!==data.pattern)choices.push({name:'Tên chiến dịch',from:draft.campaignNameConfig[prop],to:data.pattern,kind:'name'});
  for(const t of data.titles){
    if(!t||typeof t.name!=='string'||typeof t.value!=='string'||!t.value.trim())continue;
    if(!draft.titlePresets.some(old=>old.value===t.value))choices.push({name:'Thêm Title · '+t.name,from:'',to:t.value,kind:'title',label:t.name});
  }
  for(const f of dest?.fields||[]){
    if(!f.enabled||f.archived||f.source!=='FIXED'||!p95SharedColumns.test(f.columnName))continue;
    const value=data.fixed[f.columnName];
    if(!['string','number','boolean'].includes(typeof value)||String(value)===String(f.fixedValue??''))continue;
    choices.push({name:f.columnName,from:f.fixedValue,to:value,kind:'field'});
  }
  p95Draft={choices,scope,prop};
  openModal('So sánh trước khi nhân bản',
    '<p>'+esc(data.source)+' → '+esc(user().name)+' · '+esc(wh().name)+'</p>'+
    '<p class="muted">Tên và Title thuộc cấu hình hồ sơ, có thể dùng chung giữa các Kho. Cột cố định chỉ áp dụng cho mẫu của Kho đích. Thay đổi chỉ có hiệu lực sau khi bạn kiểm tra và lưu từng bản nháp.</p>'+
    (choices.length?choices.map((c,i)=>'<label class="p95-choice"><input type="checkbox" data-p95-choice="'+i+'"><span><strong>'+esc(c.name)+'</strong><br>'+esc(c.from||'—')+' → '+esc(c.to)+'</span></label>').join(''):'Không có thay đổi tương thích với Kho này.'),
    choices.length?btn('p95-draft','Tạo bản nháp',{},'primary'):'');
}
function p95ApplyDraft(){
  if(!p95Draft||p95Draft.scope!==scopeKey()||!$('#modal').open)throw Error('Chọn lại cấu hình nguồn.');
  const selected=[...document.querySelectorAll('[data-p95-choice]:checked')].map(el=>p95Draft.choices[el.dataset.p95Choice]);
  if(!selected.length)throw Error('Chọn ít nhất một thay đổi.');
  const u=user(),k=templateKey(),cfg=clone(configDraft()),tpl=clone(u.templateDrafts[k]||u.templates[k]?.payload);
  const fields=selected.some(c=>c.kind==='field');
  for(const c of selected){
    if(c.kind==='name')cfg.campaignNameConfig[p95Draft.prop]=c.to;
    if(c.kind==='title')cfg.titlePresets.push({id:id(),name:c.label,value:c.to,active:true});
    if(c.kind==='field')tpl.fields.find(f=>f.columnName===c.name&&f.source==='FIXED').fixedValue=c.to;
  }
  const errors=validateConfig(cfg);if(errors.length)throw Error(errors[0]);
  if(fields){
    const validation=C.validateAdsTemplateCentral(tpl,templateContexts(),false);
    const blocking=validation.issues.filter(C.isAdsTemplateBlocking);
    if(blocking.length)throw Error(blocking.map(x=>x.message).join(' · '));
  }
  const owner=pilotScopedConfigOwner();
  owner.draft=cfg;
  if(fields){u.templateDrafts[k]=tpl;delete u.templateTests[k];ui.templateTarget='warehouse'}
  const tabs=[fields?'Mẫu xuất':'',selected.some(c=>c.kind==='name')?'Tên chiến dịch':'',selected.some(c=>c.kind==='title')?'Title':''].filter(Boolean);
  ui.simpleConfig=fields?'export':selected.some(c=>c.kind==='name')?'campaign':'titles';
  p95Draft=null;closeModal();save();render();notice('Đã tạo bản nháp. Kiểm tra và lưu tại '+tabs.join(', ')+'.','success');
}

const p95Working=new Set();
const p95Jobs={
  'quick-sheet-sync':['Đang đồng bộ Kho'], 'run-sheet-sync':['Đang đồng bộ Kho'],
  'confirm-import':['Đang nhập dữ liệu'], 'apply-meta-paste':['Đang đối chiếu Meta'],
  'copy-posts':['Đang sao chép'], 'copy-report':['Đang sao chép'], 'copy-build':['Đang sao chép'],
  'export-report':['Đang tạo báo cáo','Đã tạo file báo cáo'], 'export-report-tsv':['Đang tạo TSV','Đã tạo TSV'],
  'export-build':['Đang tạo XLSX','Đã tạo XLSX'], 'save-build':['Đang lưu Build'],
  'backup-all':['Đang sao lưu','Đã tạo bản sao'], 'confirm-restore-backup':['Đang khôi phục','Đã khôi phục bản sao'],
  'save-merge':['Đang ghép mã'], 'recompute':['Đang tạo bản nhân']
};
async function p95Busy(key,label,el,fn,done){
  const scope=scopeKey(),tag=scope+'|'+key;
  if(p95Working.has(tag))return;
  p95Working.add(tag);
  const disabled=el?.disabled;
  if(el){el.disabled=true;el.setAttribute('aria-busy','true')}
  const hint=document.createElement('div');hint.className='p95-running';hint.setAttribute('role','status');hint.textContent=label+'…';
  let timer=setTimeout(()=>{if(scope===scopeKey())($('#modal')?.open?$('#modal'):document.body).append(hint)},300);
  try{const result=await fn();if(done&&scope===scopeKey())notice(done,'success');return result}
  finally{p95Working.delete(tag);clearTimeout(timer);hint.remove();if(el){el.disabled=disabled;el.removeAttribute('aria-busy')}}
}
const p95OriginalFiles=selectFiles;
selectFiles=async function(kind,files){
  return p95Busy('read-'+kind+'-'+importCancel,'Đang đọc '+files.length+' tệp',null,()=>p95OriginalFiles(kind,files));
};
const p95Before=perform;
perform=async function(action,a={},el){
  switch(action){
    case 'p95-park':{
      const ws=workspace();
      const {requests,ids}=pilotMissingScaleRequests(ws);
      if(!ids.length)return;
      if(!ids.some(k=>/^\d+$/.test(k)))throw Error('Kiểm tra ID thiếu nguồn. Chỉ ghi nhớ ID dạng số.');
      const key=requests===ws.scaleRequests?'scaleRequests':'messCampaignRequests';
      p95Point('Trước tạm giữ ID thiếu nguồn');ws.p95Amounts??={};
      const parked=ws.p95Amounts[key]??={};
      for(const k of ids)if(/^\d+$/.test(k)){parked[k]=requests[k];delete requests[k]}
      save();render();
      const skipped=ids.filter(k=>!/^\d+$/.test(k)).length;
      if(skipped)notice('Còn '+skipped+' ID không phải dạng số. Kiểm tra lại danh sách.','warn');
      return;
    }
    case 'p95-batch':return p95OpenBatch();
    case 'p95-apply':return p95Bulk();
    case 'p95-config':return p95Recipes();
    case 'p95-draft':return p95ApplyDraft();
    case 'p95-share':return download('SieuAds-CauHinh-'+db.session.channel+'.json',JSON.stringify(p95Package(user(),wh()),null,2));
    case 'p95-choose':return p95Preview(db.checkpoints.find(c=>c.id===a.id));
    case 'p95-read':return p95File();
    case 'p95-restore':return p95ApplyRestore();
    case 'p95-point':p95Point('Điểm do bạn tạo');render();return notice('Đã tạo điểm phục hồi.','success');
    case 'p95-diagnostic':{
      const s=crmApiState(),[code,hint]=crm95Reason(s.error);
      return copyText(['Siêu Ads Pilot 9.5',db.session.channel,code,s.startDate+' – '+s.endDate,hint,'Dòng đã lưu '+(s.cache?.totalRows??0)].join(' · '));
    }
    case 'p95-undo':{
      const ws=workspace();
      const c=db.checkpoints.find(x=>x.id===a.id&&x.user===user().id&&x.warehouse===wh().id&&x.channel===db.session.channel);
      if(!c||p95Undo?.id!==c.id||p95Undo.plan!==ws.dailyPaste||p95Undo.after!==fingerprint(ws.overrides))throw Error('Dữ liệu đã đổi. Dùng Khôi phục từng phần để xem lại.');
      ws.overrides=clone(c.scope.overrides);p95Undo=null;save();render();return notice('Đã hoàn tác.','success');
    }
  }
  if(['remove-scale','scale-all','mess-campaign-scale-all','parse-requests','parse-mess-campaign-requests','dismiss-missing-scale'].includes(action))p95Point('Trước thay đổi Scale');
  const job=p95Jobs[action],run=()=>p95Before(action,a,el);
  return job?p95Busy(action,job[0],el,run,job[1]):run();
};
