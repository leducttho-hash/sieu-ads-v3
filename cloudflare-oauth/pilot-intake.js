// Files and clipboard go through the same review. Nothing is persisted by preview.
function intakeKind(p){return ['links','report-links','crm'].includes(p.kind);}
function intakeField(p){return p.kind==='links'?'posts':p.kind==='crm'?'crmPaste':'links';}
function intakeRoot(p){return p.kind==='links'?workspace():report();}
function intakeNorm(v){
  return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[^a-z0-9]/g,'');
}
function intakeOption(v,label,chosen){return '<option value="'+v+'" '+(chosen===v?'selected':'')+'>'+esc(label)+'</option>';}
function intakeColumn(p,key,label,extras=[]){
  const m=p.sheets[p.sheet].matrix,h=m[p.header-1]||[],n=m.reduce((a,b)=>Math.max(a,b.length),0);
  const options=[[-1,'Chọn cột'],...extras,...Array.from({length:n},(_,j)=>[j,(j+1)+' · '+(h[j]||'Không có tiêu đề')])];
  return '<label>'+label+'<select data-intake-col="'+key+'">'+options.map(([j,t])=>intakeOption(j,t,p.cols[key])).join('')+'</select></label>';
}
function intakePlan(p){
  const plan=p.kind==='crm'?crmReview:linkReview;
  if(!p.initialized){
    p.initialized=true;
    for(let i=0;i<p.sheets.length;i++){
      const trial={...p,sheet:i};
      if(!plan(trial).error){p.sheet=i;break;}
    }
  }
  return plan(p);
}
function intakePreview(p){
  const plan=intakePlan(p);
  p.prior=intakeRoot(p)[intakeField(p)]||'';
  const fields='<div class="form-grid"><label>Sheet<select id="import-sheet">'+p.sheets.map((s,i)=>intakeOption(i,s.name,p.sheet)).join('')+
    '</select></label><label>Dòng tiêu đề (0 nếu không có)<input id="import-header" type="number" min="0" step="1" value="'+p.header+'"></label>'+plan.fields+'</div>';
  const preview=plan.preview.length?grid(Object.keys(plan.preview[0]),plan.preview):'';
  openModal('Nhập '+p.name+' · '+wh().name,fields+(plan.info||'')+(plan.error?msg(plan.error,'error'):'')+preview,
    (plan.error?'':btn('confirm-import',plan.label||'Xác nhận nhập',{id:p.id},'primary'))+btn('discard-import','Bỏ qua',{id:p.id}));
}
function intakeChange(el){
  const p=pendingImports.find(p=>p.id===modalState?.id);
  if(!p||!intakeKind(p))return false;
  guard(p.token);
  if(el.dataset.intakeCol)p.cols[el.dataset.intakeCol]=Number(el.value);
  else if(el.dataset.intakeChoice)p[el.dataset.intakeChoice]=el.value;
  else{
    delete p.cols;delete p.prefer;delete p.mode;
    p.fixed=el.id==='import-header';
    if(p.fixed)p.header=Math.max(0,Math.trunc(Number(el.value)||0));
    else p.sheet=Number(el.value);
  }
  openImport(p);return true;
}
function intakeCommit(p){
  guard(p.token);
  const root=intakeRoot(p),field=intakeField(p);
  if(!pendingImports.includes(p)||modalState?.id!==p.id||p.prior!==(root[field]||''))throw Error('Dữ liệu đã thay đổi. Mở lại bản xem trước.');
  const plan=intakePlan(p);
  if(plan.error)throw Error(plan.error);
  if(plan.risk&&!$('#intake-risk')?.checked)throw Error('Vui lòng xác nhận cảnh báo trước khi nhập.');
  if(plan.text===p.prior){p.done=plan.skipped||'Trùng dữ liệu · giữ nguyên';p.skipped=plan.skipped;return;}
  const point=p95Point('Trước nhập '+p.name);
  root[field]=plan.text;
  if(p.kind!=='links')root.ack=[];
  if(p.kind==='crm'){
    crmApiInvalidate();crmApiState().source='manual';root.crmBatches=plan.batches;
  }
  if(p.kind==='report-links'){
    root.dailyGeneratedLinks=[];
    if(plan.skipped)root.linkReviewNote=p.name+' · '+plan.skipped;
    else delete root.linkReviewNote;
  }
  p.skipped=plan.skipped;
  p.done=plan.done;
  intakeUndo={id:point.id,field,token:p.token,after:plan.text};
  p.undoId=point.id;
}
let intakeUndo=null;
function intakeDone(p){
  notice(p.done||'Đã nhập '+p.name,p.skipped?'warn':'success');
  if(p.undoId)$('#toast .toast-main')?.insertAdjacentHTML('afterend',btn('intake-undo','Hoàn tác',{id:p.undoId}));
}
function intakeRevert(a){
  const u=intakeUndo,c=db.checkpoints.find(x=>x.id===a.id);
  if(!u||u.id!==a.id||!c||capture()!==u.token)throw Error('Chọn đúng phiên trong Khôi phục từng phần.');
  const daily=u.field==='posts',root=daily?workspace():report(),before=daily?c.scope:c.report;
  if(u.field==='sources'?root.sources.length!==u.after.length||u.after.some((s,i)=>s!==root.sources[i]):root[u.field]!==u.after)throw Error('Dữ liệu đã đổi. Dùng Khôi phục từng phần để xem lại.');
  root[u.field]=clone(before[u.field]);
  if(!daily)root.ack=[];
  if(u.field==='links'){root.dailyGeneratedLinks=clone(before.dailyGeneratedLinks||[]);root.linkReviewNote=before.linkReviewNote;}
  if(u.field==='crmPaste'){
    root.crmBatches=clone(before.crmBatches||[]);
    crmApiInvalidate();crmApiState().source=before.crmApiInputsV1?.[crmApiScope()]?.source||'manual';
  }
  intakeUndo=null;save();render();notice('Đã hoàn tác lần nhập.','success');
}
function intakeQueue(kind,name,matrix,extra={}){
  C.assertImportedRowCount(matrix.length,name);
  const p={kind,name,id:id(),token:capture(),scope:scopeKey(),sheets:[{matrix,name}],sheet:0,header:1,...extra};
  intakeReset();pendingImports.push(p);openImport(p);
}
document.addEventListener('paste',e=>{
  const el=e.target;
  if(!el.matches?.('textarea[data-path]'))return;
  const path=JSON.parse(decodeURIComponent(el.dataset.path));
  if(path.length!==1)return;
  const kind={crmPaste:'crm',posts:'links',links:'report-links'}[path[0]];
  const text=e.clipboardData?.getData('text/plain');
  if(!kind||!text||!/[\t\r\n;,]/.test(text))return;
  if(kind!=='crm'&&/^https?:\/\/\S+$/i.test(text.trim())&&!/[\t\n]/.test(text.trim()))return;
  e.preventDefault();e.stopImmediatePropagation();
  safely(()=>{
    const sep=text.includes('\t')?'\t':text.split(/\r?\n/)[0].includes(';')?';':',';
    intakeQueue(kind,'Dữ liệu dán',C.parseDelimitedMatrix(text,sep));
  });
},true);
function intakeClearPending(){
  importCancel++;
  for(let i=pendingImports.length-1;i>=0;i--){
    const item=pendingImports[i];
    if(item.kind==='report'?item.scope===pilotSavedMergeKey():
      ['report-links','crm','report-profile'].includes(item.kind)&&item.scope===scopeKey())pendingImports.splice(i,1);
  }
}
function intakeActive(){
  return modalState?.type==='import'?pendingImports.find(p=>p.id===modalState.id):null;
}
function intakeReset(){
  importCancel++;
  pendingImports.length=0;
  reportCache=null;
  clearTimeout(compactRefresh);
  for(const [k,record] of pilotUiUploads)if(record.state==='pending')pilotUiUploads.delete(k);
}
document.addEventListener('cancel',e=>{
  if(e.target.id!=='modal'||!intakeActive())return;
  e.preventDefault();closeModal();render();
},true);
function intakeDiscarded(id){
  for(const [key,record] of pilotUiUploads){
    if(record.pending.delete(id)&&!record.pending.size)pilotUiUploads.delete(key);
  }
}
