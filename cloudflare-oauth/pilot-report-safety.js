// Called before the existing acknowledgement fingerprint and export gate.
function pilotReportSafety(r,pre){
  const block=(code,title,detail)=>pre.errors.push({code,title,detail,traces:[]});
  const review=(code,title,detail)=>pre.warnings.push({id:code,code,title,detail,traces:[]});
  if(r.reportScope&&r.reportScope!==pilotSavedMergeKey())block('SCOPE_MISMATCH','Sai phiên báo cáo','Chọn lại đúng hồ sơ và Kho.');
  const parsed=C.parseSuperReportLinkPaste(r.links||'','Link báo cáo');
  const posts=new Map(),conflicts=new Set();
  for(const row of parsed.rows){
    if(!intakePost(row.permalink))continue;
    const key=intakeLinkKey(row.rawName),prior=posts.get(key);
    if(prior&&prior.permalink!==row.permalink)conflicts.add(key);
    else posts.set(key,row);
  }
  if(conflicts.size)block('LINK_AMBIGUOUS','Một mã có nhiều link bài viết','Giữ một link cho mỗi mã trước khi xuất. Kiểm tra '+[...conflicts].slice(0,8).join(', ')+'.');
  const bad=[...parsed.issues.map(x=>x.row),...parsed.rows.filter(x=>!intakePost(x.permalink)).map(x=>x.row)];
  if(bad.length)review('LINK_SKIPPED','Link không được dùng','Kiểm tra '+bad.length+' dòng · '+bad.slice(0,12).join(', ')+'. Dùng link bài viết trực tiếp hoặc xác nhận bỏ qua.');
  if(r.linkReviewNote)review('LINK_IMPORT_PARTIAL','File link có dòng bị bỏ qua',r.linkReviewNote);
  const seen=new Map(),legacy=new Map();
  for(const [index,source] of r.sources.entries()){
    const key=metaSignature(source.rows.map(x=>[x.code,x.spend,x.result]));
    if(source.metaRowsV2){
      const exact=metaSignature(source.metaRowsV2);
      if(seen.has(exact))block('META_REPEAT','Trùng nguồn Meta','Kiểm tra nguồn '+(seen.get(exact)+1)+' và '+(index+1)+' trước khi xuất.');
      seen.set(exact,index);
    }
    const prev=legacy.get(key);
    if(prev&&(!prev.metaRowsV2||!source.metaRowsV2))review('META_OLD_'+index,'Kiểm tra nguồn Meta cũ',prev.name+' và '+source.name+' có cùng mã, chi tiêu và kết quả.');
    legacy.set(key,source);
  }
  const state=crmApiState();
  if(state.source==='api'&&crmApiReady()){
    try{
      crmApiDownloadContext(state.cache);
      const source=crmApiDownloadSourceRows(state.cache);
      for(const field of ['mess','contacts','orders','revenue']){
        const total=source.reduce((n,x)=>n+x[field],0);
        if(!Number.isSafeInteger(total)||total!==pre.totals[field+'Input'])throw Error('Tổng CRM không khớp. Bấm Lấy lại CRM.');
      }
    }catch(e){block('CRM_CACHE_INVALID','Cần kiểm tra dữ liệu API',e.message);}
  }
}
