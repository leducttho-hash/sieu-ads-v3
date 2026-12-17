// Confirmed CRM -> Meta pairs are configuration, separate from report inputs.
// Keep report.mappings as the compatible interface used by existing reporting.
function pilotSavedMergeKey(){return key(db.session.user,db.session.channel);}
function pilotBindSavedMerges(r,k=pilotSavedMergeKey()){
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
  if(db.session.channel==='MESS'&&Object.hasOwn(restored,'messLinkWarehouse')){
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

// Meta/CRM inputs and confirmed code pairs still belong to a profile + channel.
// Permalinks and decisions about individual pasted rows belong to a single Kho.
function pilotMessLinkData(source={}){
  return {links:source.links||'',linkMappings:source.linkMappings||{},rejectedLinks:source.rejectedLinks||[]};
}
function pilotKeepUnassignedLinks(source){
  const data=pilotMessLinkData(source);
  if(!data.links&&!Object.keys(data.linkMappings).length&&!data.rejectedLinks.length)return;
  const archive=db.messSharedLinkArchive??={};
  const records=archive[pilotSavedMergeKey()]??=[];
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
    for(const field of ['links','linkMappings','rejectedLinks']){
      Object.defineProperty(r,field,{configurable:true,enumerable:false,
        get(){return pilotMessLinkSlot()[field];},
        set(value){pilotMessLinkSlot()[field]=value;}
      });
    }
  }
  return r;
}
function pilotMessLinkSlot(){
  db.messPostLinks??={};
  return db.messPostLinks[scopeKey()]??=pilotMessLinkData();
}
function pilotReportSnapshot(data=db){
  const r=data===db?report():data.reports[pilotSavedMergeKey()];
  if(!r||db.session.channel!=='MESS')return r;
  // A full backup may have been saved with a different warehouse open.
  const slot=data.messPostLinks?.[scopeKey()];
  if(!slot&&Object.prototype.propertyIsEnumerable.call(r,'links'))return r;
  return {...r,...pilotMessLinkData(slot),messLinkWarehouse:wh().id};
}
function pilotMessArchiveButton(){
  return db.session.channel==='MESS'&&db.messSharedLinkArchive?.[pilotSavedMergeKey()]?.length
    ?btn('mess-link-archive','Link cũ'):'';
}
function pilotShowMessLinkArchive(){
  if(db.session.channel!=='MESS')return;
  const records=db.messSharedLinkArchive?.[pilotSavedMergeKey()]||[];
  openModal('Link MESS trước khi tách Kho',
    '<p>Danh sách cũ có thể chứa link của nhiều Kho. Chỉ sao chép các dòng thuộc '+esc(wh().name)+' rồi dán vào ô Link bài viết. Bạn cũng có thể lấy lại từ Daily của Kho này.</p>'+
    records.map((x,i)=>'<textarea readonly rows="8" aria-label="Danh sách cũ '+(i+1)+'">'+esc(x.links)+'</textarea>').join(''));
}
