// Confirmed CRM -> Meta pairs are configuration, separate from report inputs.
// Keep report.mappings as the compatible interface used by existing reporting.
function pilotOldKey(){return key(db.session.user,db.session.channel);}
function pilotSavedMergeKey(){return db.session.channel==='MESS'?scopeKey():pilotOldKey();}
function pilotBindSavedMerges(r,k=pilotSavedMergeKey()){
  if(db.session.channel==='MESS'&&!r.messScoped){
    const old=db.reports[pilotOldKey()];
    if(old&&!db.messMigrated?.[k]){
      pilotKeepUnassignedLinks(old);
      // Previously only API state had an unambiguous warehouse key.
      const api=JSON.stringify([db.session.user,db.session.warehouse,'MESS']);
      if(old.crmApiInputsV1?.[api]&&!r.crmApiInputsV1)r.crmApiInputsV1={[api]:clone(old.crmApiInputsV1[api])};
    }
    (db.messMigrated??={})[k]=true;
    r.messScoped=true;
  }
  db.reportCodeMappings??={};
  // Only migrate the current report, never old checkpoints: an explicitly
  // deleted pair must not reappear just because a historical copy exists.
  db.reportCodeMappings[k]??=clone(r.mappings||{});
  r.mappings=db.reportCodeMappings[k];
  return pilotBindMessLinks(r);
}
function pilotSetSavedMerges(r,mappings){
  const k=pilotSavedMergeKey();
  db.reportCodeMappings??={};
  db.reportCodeMappings[k]=clone(mappings||{});
  r.mappings=db.reportCodeMappings[k];
}
function pilotRestoreReportWithMerges(snapshot){
  // Explicit report-session/checkpoint restores retain their existing meaning.
  const restored=clone(snapshot),k=pilotSavedMergeKey();
  if(restored.reportScope&&restored.reportScope!==k)throw Error('Phiên thuộc nhân sự hoặc Kho khác.');
  if(db.session.channel==='MESS'&&!restored.reportScope){
    if(restored.messLinkWarehouse&&restored.messLinkWarehouse!==wh().id)throw Error('Phiên thuộc Kho khác.');
    pilotKeepUnassignedLinks(restored);
    (db.messOldReports??={})[pilotOldKey()]??=[];
    const archive=db.messOldReports[pilotOldKey()];
    if(!archive.some(x=>fingerprint(x)===fingerprint(restored)))archive.push(restored);
    notice('Phiên cũ chưa rõ phạm vi. Mở Dữ liệu cũ để kiểm tra trước khi chép vào Kho.','warn');
    return report();
  }
  if(db.session.channel==='MESS'){
    if(restored.messLinkWarehouse!==wh().id)throw Error('Link bài viết thuộc Kho khác. Chọn đúng Kho trước khi khôi phục.');
    db.messPostLinks??={};
    db.messPostLinks[scopeKey()]=pilotMessLinkData(restored);
    delete restored.links;delete restored.linkMappings;delete restored.rejectedLinks;
    delete restored.messLinkWarehouse;
  }
  db.reports[k]=pilotBindMessLinks(restored);
  pilotSetSavedMerges(restored,restored.mappings);
  return restored;
}

// Keep the separate link store compatible with existing Pilot backups.
// Permalinks and decisions about individual pasted rows belong to a single Kho.
function pilotMessLinkData(source={}){
  return {links:source.links||'',linkMappings:source.linkMappings||{},rejectedLinks:source.rejectedLinks||[]};
}
function pilotKeepUnassignedLinks(source){
  const data=pilotMessLinkData(source);
  if(!data.links&&!Object.keys(data.linkMappings).length&&!data.rejectedLinks.length)return;
  const archive=db.messSharedLinkArchive??={};
  const records=archive[pilotOldKey()]??=[];
  if(!records.some(x=>JSON.stringify(x)===JSON.stringify(data)))records.push(data);
}
function pilotBindMessLinks(r){
  if(db.session.channel!=='MESS')return r;
  // A pre-upgrade list can contain more than one warehouse. Never assign it
  // according to which tab happened to be active when the upgrade loaded.
  if(!Object.getOwnPropertyDescriptor(r,'links')?.get){
    pilotKeepUnassignedLinks(r);
    // Keep the existing form/import/report interface. Persist a single copy
    // under the full scope key, with no shadow copy in the shared report.
    const owner=scopeKey();
    for(const field of ['links','linkMappings','rejectedLinks']){
      Object.defineProperty(r,field,{configurable:true,enumerable:false,
        get(){return pilotMessLinkSlot(owner)[field];},
        set(value){pilotMessLinkSlot(owner)[field]=value;}
      });
    }
  }
  return r;
}
function pilotMessLinkSlot(owner){
  db.messPostLinks??={};
  return db.messPostLinks[owner]??=pilotMessLinkData();
}
function pilotReportSnapshot(data=db){
  const r=data===db?report():data.reports[pilotSavedMergeKey()];
  if(!r){
    const old=data.reports[pilotOldKey()],links=data.messPostLinks?.[scopeKey()];
    if(db.session.channel==='MESS'&&old&&links)return {...old,...pilotMessLinkData(links),messLinkWarehouse:wh().id};
    return old;
  }
  if(db.session.channel!=='MESS')return {...r,reportScope:pilotSavedMergeKey()};
  // A full backup may have been saved with a different warehouse open.
  const slot=data.messPostLinks?.[scopeKey()];
  if(!slot&&Object.prototype.propertyIsEnumerable.call(r,'links'))return r;
  return {...r,...pilotMessLinkData(slot),reportScope:pilotSavedMergeKey(),messLinkWarehouse:wh().id};
}
function pilotMessArchiveButton(){
  if(db.session.channel!=='MESS')return '';
  return (pilotOldReports().length?btn('mess-old-review','Dữ liệu cũ'):'')+
    (db.messSharedLinkArchive?.[pilotOldKey()]?.length?btn('mess-link-archive','Link cũ'):'');
}
function pilotShowMessLinkArchive(){
  if(db.session.channel!=='MESS')return;
  const records=db.messSharedLinkArchive?.[pilotOldKey()]||[];
  openModal('Link MESS trước khi tách Kho',
    '<p>Danh sách cũ có thể chứa link của nhiều Kho. Chỉ sao chép các dòng thuộc '+esc(wh().name)+' rồi dán vào ô Link bài viết. Bạn cũng có thể lấy lại từ Daily của Kho này.</p>'+
    records.map((x,i)=>'<textarea readonly rows="8" aria-label="Danh sách cũ '+(i+1)+'">'+esc(x.links)+'</textarea>').join(''));
}
function pilotOldReports(){
  const k=pilotOldKey(),old=db.reports[k];
  const first=old||db.reportCodeMappings?.[k]?{...old,mappings:db.reportCodeMappings?.[k]||old?.mappings} : null;
  return [first,...(db.messOldReports?.[k]||[])].filter(x=>x&&(x.sources?.length||x.metaPaste||x.crmPaste||Object.keys(x.mappings||{}).length||x.profiles?.length||x.profile));
}
function pilotReviewOld(){
  if(db.session.channel!=='MESS')return;
  modalState={type:'old-mess',token:capture()};
  const html=pilotOldReports().map((old,i)=>{
    const choice=(part,label)=>'<label><input type="checkbox" data-old-part="'+part+'"> '+esc(label)+'</label>';
    return '<fieldset data-old-report="'+i+'"><legend>Phiên '+(i+1)+'</legend>'+
      (old.sources||[]).map((x,j)=>choice(j,'Meta · '+x.name+' · '+x.rows.length+' mã')+
        '<details><summary>Xem mã</summary><textarea readonly>'+esc(x.rows.map(row=>row.code).join(', '))+'</textarea></details>').join('')+
      (old.metaPaste?choice('meta','Bảng dán Meta')+'<textarea readonly>'+esc(old.metaPaste)+'</textarea>':'')+
      (old.crmPaste?choice('crm','CRM dán/file')+'<textarea readonly>'+esc(old.crmPaste)+'</textarea>':'')+
      (Object.keys(old.mappings||{}).length?choice('pairs','Cặp mã đã ghép')+'<textarea readonly>'+esc(Object.entries(old.mappings).map(pair=>pair.join(' → ')).join('\n'))+'</textarea>':'')+
      (old.profile?choice('profile','Cấu hình cột và mẫu xuất'):'')+'</fieldset>';
  }).join('');
  openModal('Dữ liệu MESS cũ · '+wh().name,'<p>Dữ liệu từng dùng chung nhiều Kho. Chỉ chọn phần của một phiên thuộc Kho này. Bản cũ được giữ nguyên.</p>'+html,btn('mess-old-copy','Xác nhận sao chép',{},'primary'));
}
function pilotCopyOld(){
  if(modalState?.type!=='old-mess')return;
  guard(modalState.token);
  const checks=[...document.querySelectorAll('[data-old-part]:checked')];
  const ids=new Set(checks.map(el=>el.closest('fieldset').dataset.oldReport));
  if(ids.size!==1)throw Error('Chọn dữ liệu từ một phiên.');
  const old=pilotOldReports()[[...ids][0]],r=report(),parts=checks.map(x=>x.dataset.oldPart);
  const sources=parts.filter(x=>/^\d+$/.test(x)).map(j=>old.sources[j]);
  if((parts.includes('meta')&&r.metaPaste)||(sources.length&&r.sources.length)||(parts.includes('crm')&&r.crmPaste)||(parts.includes('pairs')&&Object.keys(r.mappings).length)||
    (parts.includes('profile')&&r.profiles?.length))throw Error('Phần đã chọn đang có dữ liệu. Hãy sao lưu và kiểm tra trước.');
  p95Point('Trước chép dữ liệu MESS cũ');
  if(sources.length)r.sources=clone(sources);
  if(parts.includes('meta'))r.metaPaste=old.metaPaste;
  if(parts.includes('crm')){crmApiInvalidate();r.crmPaste=old.crmPaste;delete r.crmBatches;crmApiState().source='manual';}
  if(parts.includes('pairs'))pilotSetSavedMerges(r,old.mappings);
  if(parts.includes('profile')){r.profile=clone(old.profile);r.profiles=clone(old.profiles||[]);}
  r.ack=[];closeModal();save();render();notice('Đã chép vào '+wh().name+'. Bản cũ vẫn được giữ.','success');
}
