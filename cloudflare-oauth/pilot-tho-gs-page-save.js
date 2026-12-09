/* Save editable Tho GS Page drafts without retaining stale default/primary links.
 * The normal Registry validator and save action remain authoritative. */
function pilotPrepareThoGsPageDraft(input){
  const draft=clone(input),clearedDefaults=[];
  if(!Array.isArray(draft?.pages)||!Array.isArray(draft?.pageTypes))throw Error('Chưa lưu Page: cấu hình Page thiếu danh sách Page hoặc loại.');
  for(const [index,page]of draft.pages.entries()){
    if(!Array.isArray(page.pageTypeIds)||!page.pageTypeIds.length)throw Error('Page “'+(page.name||'dòng '+(index+1))+'” chưa có loại. Chọn ít nhất một loại trước khi lưu.');
    // V3 stores the first selected type as its compatibility primary type.
    page.pageTypeId=page.pageTypeIds[0];
  }
  for(const type of draft.pageTypes){
    if(!type.defaultPageId)continue;
    const page=draft.pages.find(page=>String(page.pageId)===String(type.defaultPageId));
    if(!page||!page.isActive||!page.pageTypeIds.includes(type.typeId)){
      clearedDefaults.push(type.name);type.defaultPageId=null;
    }
  }
  // Match the existing save action's V3 normalization before validating atomically.
  draft.schemaVersion=3;draft.legacyCompatibility??={schemaVersion:1};draft.companyColumnMapping??=C.emptyCompanyColumnMapping();
  for(const key of ['page','pageType','pageId'])if(draft.companyColumnMapping[key]?.primaryHeader==='')draft.companyColumnMapping[key].primaryHeader=null;
  for(const type of draft.pageTypes){type.businessGroup=type.businessGroup||null;type.defaultPageId=type.defaultPageId||null;if(!type.messTitle)delete type.messTitle;}
  try{return {document:C.validatePageRegistryDocument(draft),clearedDefaults};}
  catch(error){
    if(error.code==='INVALID_REQUEST')throw Error('Chưa lưu Page: kiểm tra tên, ID Page, mã/alias loại bị trùng hoặc dữ liệu loại Page chưa hợp lệ. Bản nháp của bạn được giữ nguyên.');
    throw error;
  }
}
const pilotThoGsPageSaveOriginalPerform=perform;
perform=async function(action,a={},...rest){
  if(action!=='save-registry'||!pilotThoGsSetup())return pilotThoGsPageSaveOriginalPerform(action,a,...rest);
  const prepared=pilotPrepareThoGsPageDraft(registryDraft());
  // Do not touch the active registry or draft until the complete edited document passes.
  user().registryDrafts[wh().id]=prepared.document;
  const result=await pilotThoGsPageSaveOriginalPerform(action,a,...rest);
  if(prepared.clearedDefaults.length)notice('Đã lưu Page. Đã bỏ mặc định không còn hợp lệ của: '+prepared.clearedDefaults.join(', ')+'.','success');
  return result;
};
