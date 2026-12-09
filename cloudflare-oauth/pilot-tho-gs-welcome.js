/* Scoped Page-type welcome routing. All other profiles retain per-Page routing. */
function thoGsTypeWelcomeState(){
  if(db.session.user!=='ThoLD'||db.session.warehouse!=='gia-su-toan-khtn'||db.session.channel!=='MESS')return null;
  const state=user().messWelcomeByWarehouseV1?.['gia-su-toan-khtn'];
  return state?.assignmentMode==='PAGE_TYPE'?state:null;
}
function thoGsWelcomeText(raw){
  const parsed=messWelcomeRead(raw);
  if(!parsed.greeting.trim()||parsed.buttons.length!==3||parsed.buttons.some(text=>!text.trim()))throw Error('Mẫu cần lời chào và đúng ba nút gợi ý có nội dung.');
  return parsed;
}
function thoGsWelcomeNewRaw(base,preset){
  try{messWelcomeRead(base);}catch{base=messWelcomeEmpty();}
  const raw=messWelcomeCompose(base,preset.greeting,preset.buttons),document=JSON.parse(raw);
  delete document.template_id;delete document.template_version;
  document.user_edit=true;document.welcome_message_edited=true;document.ice_breakers_edited=true;
  const output=JSON.stringify(document);thoGsWelcomeText(output);return output;
}
function pilotInitThoGsTypeWelcome(state=db){
  const policy=PILOT_THO_GS_WELCOME_POLICY,person=state.users?.find(person=>person.id===policy.scope.user),warehouse=policy.scope.warehouse;
  if(!person||person.pilotThoGsApprovedConfigV1?.version===1||person.pilotThoGsTypeWelcomeV1?.version===1)return 0;
  const current=person.registries?.[warehouse],oldWelcome=person.messWelcomeByWarehouseV1?.[warehouse];
  if(!Array.isArray(current?.pageTypes)||!Array.isArray(current?.pages)||oldWelcome?.version!==2||!Array.isArray(oldWelcome.presets))return 0;
  const norm=value=>String(value||'').normalize('NFC').replace(/[–—]/g,'-').replace(/\s+/g,' ').trim().toLowerCase();
  let ambiguous=false;
  function findType(reg,definition){
    const stable=reg?.pageTypes?.find(type=>type.typeId===definition.typeId);if(stable)return stable;
    const labels=new Set(definition.labels.map(norm));
    const matches=(reg?.pageTypes||[]).filter(type=>[type.name,...(type.aliases||[])].some(label=>labels.has(norm(label))));
    if(matches.length>1){ambiguous=true;return null;}
    return matches[0]||null;
  }
  const resolved={};
  for(const definition of policy.types)if(!definition.new){const type=findType(current,definition);if(ambiguous||!type)return 0;resolved[definition.key]=type;}
  const definition=policy.types.find(type=>type.new),draft=person.registryDrafts?.[warehouse];
  let newType=findType(current,definition);if(ambiguous)return 0;
  if(!newType){const drafted=findType(draft,definition);if(ambiguous)return 0;newType={typeId:drafted?.typeId||definition.typeId,code:'TTHOGSTOANKHTN1K1',name:definition.labels[0],aliases:definition.labels.slice(1),isActive:true,messTitle:resolved.one.messTitle||'',businessGroup:null,defaultPageId:null};}
  resolved[definition.key]=newType;
  const base=messWelcomeLegacyRaw(person,warehouse),welcome=clone(oldWelcome),ids=new Set(welcome.presets.map(preset=>preset.id)),newPresets={};
  for(const preset of policy.presets){
    const stem='tho-gs-welcome-20261209-'+preset.key;let presetId=stem,n=1;while(ids.has(presetId))presetId=stem+'-'+n++;ids.add(presetId);
    newPresets[preset.key]={id:presetId,name:preset.name,mode:'custom',raw:thoGsWelcomeNewRaw(base,preset),revision:1};
  }
  // Welcome templates never create Pages or infer Page/type memberships.
  function addType(original){
    const reg=clone(original);if(!Array.isArray(reg?.pageTypes)||!Array.isArray(reg?.pages))return reg;
    if(!reg.pageTypes.some(type=>type.typeId===newType.typeId))reg.pageTypes.push(clone(newType));
    return reg;
  }
  const registry=addType(current),registryDraft=draft?addType(draft):null;
  welcome.presets.push(...Object.values(newPresets));welcome.assignmentMode='PAGE_TYPE';
  welcome.typeAssignments={...(welcome.typeAssignments||{})};
  for(const type of policy.types)welcome.typeAssignments[resolved[type.key].typeId]=newPresets[type.preset].id;
  person.pilotThoGsTypeWelcomeV1={version:1,pageRegistryPolicy:'PRESERVE_EXISTING',at:new Date().toISOString(),sourceSha256:policy.sourceSha256,before:{welcome:clone(oldWelcome),registry:clone(current),registryDraft:clone(draft||null)}};
  person.registries[warehouse]=registry;if(draft)person.registryDrafts[warehouse]=registryDraft;
  person.messWelcomeByWarehouseV1[warehouse]=welcome;person.localVersion=(person.localVersion||1)+1;
  return 1;
}
/* Undo the two Pages and inferred memberships added by the first welcome release.
 * Run once after welcome initialization, including for already-saved Pilot profiles.
 * Keep presets and types; a new type needs an explicit Page choice by the user. */
function pilotRepairThoGsPageExpansion(state=db){
  const person=state.users?.find(person=>person.id==='ThoLD'),warehouse='gia-su-toan-khtn';
  if(!person||person.pilotThoGsApprovedConfigV1?.version===1||person.pilotThoGsPageCleanupV1?.version===1)return 0;
  const migration=person.pilotThoGsTypeWelcomeV1,current=person.registries?.[warehouse];
  if(migration?.version!==1||!Array.isArray(current?.pages)||!Array.isArray(current?.pageTypes))return 0;
  const keptIds=['105136344184283','621803714346488','728323133706364'];
  if(keptIds.some(id=>!current.pages.some(page=>String(page.pageId)===id)))return 0;
  const removedIds=new Set(['107782810582724','175059809334230']);
  const newTypeDefinition=PILOT_THO_GS_WELCOME_POLICY.types.find(type=>type.new);
  const labels=new Set(newTypeDefinition.labels.map(value=>String(value).replace(/\s+/g,' ').trim().toLowerCase()));
  const newTypes=current.pageTypes.filter(type=>type.typeId===newTypeDefinition.typeId||[type.name,...(type.aliases||[])].some(value=>labels.has(String(value||'').replace(/\s+/g,' ').trim().toLowerCase())));
  if(newTypes.length!==1)return 0;
  const newTypeId=newTypes[0].typeId,legacyExpansion=!migration.pageRegistryPolicy;
  const draft=person.registryDrafts?.[warehouse],welcome=person.messWelcomeByWarehouseV1?.[warehouse];
  const before={registry:clone(current),registryDraft:clone(draft||null),welcome:clone(welcome||null),overrides:{},buildEdits:{}};
  function cleanup(original,prior){
    if(!Array.isArray(original?.pages)||!Array.isArray(original?.pageTypes))return original;
    const reg=clone(original);reg.pages=reg.pages.filter(page=>!removedIds.has(String(page.pageId)));
    for(const page of reg.pages){
      if(!legacyExpansion||!['621803714346488','728323133706364'].includes(String(page.pageId)))continue;
      const oldPage=prior?.pages?.find(old=>String(old.pageId)===String(page.pageId));
      if(!oldPage||C.registryPageTypeIds(oldPage).includes(newTypeId))continue;
      const types=C.registryPageTypeIds(page).filter(id=>id!==newTypeId);
      page.pageTypeIds=types;page.pageTypeId=types.includes(page.pageTypeId)?page.pageTypeId:types[0]||null;
    }
    for(const type of reg.pageTypes)if(removedIds.has(String(type.defaultPageId)))type.defaultPageId=null;
    return reg;
  }
  person.registries[warehouse]=cleanup(current,migration.before?.registry);
  if(draft)person.registryDrafts[warehouse]=cleanup(draft,migration.before?.registryDraft||migration.before?.registry);
  for(const id of removedIds){
    if(welcome?.assignments)delete welcome.assignments[id];
    if(welcome?.migrationConflicts)delete welcome.migrationConflicts[id];
  }
  const work=state.scopes?.['ThoLD|'+warehouse+'|MESS'];
  for(const [rowId,choice]of Object.entries(work?.overrides||{})){
    if(!removedIds.has(String(choice?.pageId)))continue;
    before.overrides[rowId]=clone(choice);delete choice.pageId;
  }
  for(const [rowId,edits]of Object.entries(work?.buildEdits||{})){
    if(!removedIds.has(String(edits?.['Link Object ID']||'').replace(/^o:/i,'')))continue;
    before.buildEdits[rowId]={'Link Object ID':edits['Link Object ID']};delete edits['Link Object ID'];
  }
  person.pilotThoGsPageCleanupV1={version:1,at:new Date().toISOString(),warehouse,removedPageIds:[...removedIds],before};
  person.localVersion=(person.localVersion||1)+1;
  return 1;
}
function thoGsWelcomeResolve(item){
  const state=thoGsTypeWelcomeState(),reg=registry(),selection=item?.pageSelection;
  if(!selection?.pageId||!selection?.pageTypeId)throw Error('Chưa xác nhận Page và loại Page để chọn lời chào.');
  const page=reg.pages.find(page=>page.isActive&&String(page.pageId)===String(selection.pageId));
  const type=reg.pageTypes.find(type=>type.isActive&&type.typeId===selection.pageTypeId);
  if(!page||!type||!C.registryPageTypeIds(page).includes(type.typeId))throw Error('Page và loại Page không còn khớp; chọn lại tại Daily.');
  const preset=state?.presets.find(preset=>preset.id===state.typeAssignments?.[type.typeId]);
  if(!preset)throw Error('Loại Page “'+type.name+'” chưa gán mẫu tin nhắn. Vào Cấu hình → Tin nhắn MESS.');
  const raw=messWelcomeRaw(preset);let fields;
  try{fields=thoGsWelcomeText(raw);}catch{throw Error('Mẫu tin nhắn “'+preset.name+'” không hợp lệ: cần lời chào và đúng ba nút gợi ý.');}
  return {page,type,preset,raw,fields};
}
const thoGsOriginalWelcomeApply=messWelcomeApply;
messWelcomeApply=function(result){
  if(!thoGsTypeWelcomeState())return thoGsOriginalWelcomeApply(result);
  const errors=[...result.errors],diagnostics=[];let changed=false;
  const rows=result.rows.map((row,index)=>{
    try{
      const resolved=thoGsWelcomeResolve(result.items[index]);
      diagnostics.push({entryIndex:index,pageId:String(resolved.page.pageId),pageTypeId:resolved.type.typeId,pageTypeName:resolved.type.name,presetId:resolved.preset.id,presetName:resolved.preset.name,assignmentMode:'PAGE_TYPE'});
      changed=true;return {...row,'Page Welcome Message':resolved.raw};
    }catch(error){errors.push('Dòng '+(index+1)+': '+error.message);return row;}
  });
  return {...result,rows,errors:[...new Set(errors)],ready:result.ready&&!errors.length,
    headers:changed&&!result.headers.includes('Page Welcome Message')?[...result.headers,'Page Welcome Message']:result.headers,welcomeDiagnostics:diagnostics};
};
function thoGsWelcomePresetName(preset){return preset.id==='original'?'Mẫu trước cập nhật · '+preset.name:preset.name;}
const thoGsOriginalWelcomeView=messWelcomeView;
messWelcomeView=function(){
  const state=thoGsTypeWelcomeState();if(!state)return thoGsOriginalWelcomeView();
  const scope=messWelcomeScope(),types=registry().pageTypes.filter(type=>type.isActive);
  const options=selected=>'<option value="">Chưa gán mẫu</option>'+state.presets.map(preset=>`<option value="${esc(preset.id)}" ${preset.id===selected?'selected':''}>${esc(thoGsWelcomePresetName(preset))}</option>`).join('');
  return card('Mẫu tin nhắn MESS',`<p class="muted">Riêng ${esc(user().name)} · ${esc(wh().name)}. Lời chào theo loại Page đã chọn trên từng dòng Daily. Title tiếp tục theo thiết lập hiện tại.</p><div class="actions">${btn('mess-welcome-new','+ Thêm mẫu',{},'primary')}</div><div class="mess-welcome-library">${state.presets.map(preset=>{
    let fields;try{fields=messWelcomeRead(messWelcomeRaw(preset));}catch{}
    const used=Object.values(state.typeAssignments||{}).filter(value=>value===preset.id).length,legacyUsed=Object.values(state.assignments||{}).includes(preset.id);
    return `<article class="mess-welcome-preset"><div><b>${esc(thoGsWelcomePresetName(preset))}</b><small>${used} loại Page đang dùng${legacyUsed?' · Giữ liên kết cũ theo Page':''}</small><p>${esc(fields?.greeting||'Chưa có lời chào hợp lệ.')}</p></div><div class="actions">${btn('mess-welcome-edit','Sửa',{id:preset.id})}${btn('mess-welcome-copy','Nhân bản',{id:preset.id})}${preset.id!=='original'&&!used&&!legacyUsed?btn('mess-welcome-remove','Xóa',{id:preset.id}):''}</div></article>`;
  }).join('')}</div>`)+card('Gán mẫu theo loại Page',`<p class="muted">Mỗi loại chọn một mẫu; nhiều loại có thể dùng chung. Thay đổi được lưu ngay.</p><div class="table-wrap"><table><thead><tr><th>Loại Page</th><th>Mẫu tin nhắn</th><th>Xem trước</th></tr></thead><tbody>${types.map(type=>`<tr><td>${esc(type.name)}</td><td><select data-tho-welcome-type="${esc(type.typeId)}" data-tho-welcome-scope="${esc(scope)}" aria-label="Mẫu tin nhắn cho loại ${esc(type.name)}">${options(state.typeAssignments?.[type.typeId])}</select></td><td>${btn('tho-gs-welcome-type-preview','Xem',{typeId:type.typeId,scope})}</td></tr>`).join('')}</tbody></table></div>`);
};
function thoGsWelcomeAssign(typeId,presetId,scope){
  const state=thoGsTypeWelcomeState();if(!state||scope!==messWelcomeScope())throw Error('Hồ sơ hoặc Kho đã đổi. Mở lại cấu hình lời chào.');
  if(!registry().pageTypes.some(type=>type.isActive&&type.typeId===typeId))throw Error('Loại Page không còn hoạt động.');
  if(presetId&&!state.presets.some(preset=>preset.id===presetId))throw Error('Mẫu tin nhắn không còn tồn tại.');
  state.typeAssignments[typeId]=presetId;save();
}
const thoGsOriginalWelcomeCommit=messWelcomeCommit;
messWelcomeCommit=function(draft=messWelcomeEditor){
  if(thoGsTypeWelcomeState()){
    const buttons=String(draft?.buttons||'').split(/\r?\n/).map(text=>text.trim()).filter(Boolean);
    if(buttons.length!==3)throw Error('Mẫu GS MESS cần đúng ba nút gợi ý.');
  }
  return thoGsOriginalWelcomeCommit(draft);
};
const thoGsOriginalWelcomeRegistryView=simpleRegistryView;
simpleRegistryView=function(...values){
  const html=thoGsOriginalWelcomeRegistryView(...values);if(!thoGsTypeWelcomeState())return html;
  return html.replace('Lời chào theo Page','Lời chào theo loại Page').replace('Thêm, nhân bản và gán mẫu tin nhắn cho từng Page tại đây. Title vẫn chỉnh ở bảng loại Page phía trên.','Thêm, nhân bản và gán mẫu tin nhắn cho loại Page tại đây. Title vẫn chỉnh ở bảng loại Page phía trên.');
};
function thoGsWelcomePreviewRow(build,index){
  const diagnostic=build.welcomeDiagnostics?.find(item=>item.entryIndex===index&&item.assignmentMode==='PAGE_TYPE');
  if(!diagnostic)return '<p class="error">Chưa có lời chào hợp lệ cho dòng này. Kiểm tra Page/loại Page tại Daily và mẫu trong Cấu hình → Tin nhắn MESS.</p>';
  const page=registry().pages.find(page=>String(page.pageId)===diagnostic.pageId);let fields;
  try{fields=thoGsWelcomeText(build.rows[index]['Page Welcome Message']);}catch{return '<p class="error">Mẫu tin nhắn trong dòng xuất chưa hợp lệ.</p>';}
  return `<p><b>${esc(diagnostic.presetName)}</b><br><span class="muted">${esc(page?.name||diagnostic.pageId)} · ${esc(diagnostic.pageTypeName)}</span></p>`+messWelcomePreview(fields.greeting,fields.buttons);
}
function thoGsWelcomeOpenPreview(scope){
  if(!thoGsTypeWelcomeState()||scope!==messWelcomeScope())throw Error('Hồ sơ hoặc Kho đã đổi. Mở lại phần xuất ADS.');
  const build=buildData();if(!build.rows.length)throw Error('Chưa có dòng Daily được tích.');
  const options=build.rows.map((row,index)=>{const item=build.items[index],type=registry().pageTypes.find(type=>type.typeId===item?.pageSelection?.pageTypeId);return `<option value="${index}">${esc((index+1)+'. '+(item?.mixCode||item?.contentCode||row['Campaign Name']||'')+' · '+(type?.name||'Chưa chọn loại'))}</option>`;}).join('');
  openModal('Xem lời chào GS MESS',`<label>Dòng xuất<select data-tho-welcome-preview-index data-tho-welcome-scope="${esc(scope)}">${options}</select></label><div id="tho-gs-welcome-row-preview">${thoGsWelcomePreviewRow(build,0)}</div>`,btn('tho-gs-welcome-settings','Cài mẫu tin nhắn',{scope}));
}
const thoGsOriginalWelcomeBuildView=buildView;
buildView=function(...values){
  const html=thoGsOriginalWelcomeBuildView(...values);if(!thoGsTypeWelcomeState())return html;
  return html.replace('<div id="build-validation-mount">',`<div class="actions">${btn('tho-gs-welcome-preview',`Xem lời chào (${previewBuild?.rows?.length||0})`,{scope:messWelcomeScope()})}<span class="muted">Theo loại Page của từng dòng</span></div><div id="build-validation-mount">`);
};
const thoGsOriginalWelcomePerform=perform;
perform=async function(action,a={},...rest){
  const state=thoGsTypeWelcomeState();
  if(state&&action==='mess-welcome-remove'&&Object.values(state.typeAssignments||{}).includes(a.id))throw Error('Mẫu đang được gán cho loại Page; đổi lựa chọn trước khi xóa.');
  if(!String(action).startsWith('tho-gs-welcome-'))return thoGsOriginalWelcomePerform(action,a,...rest);
  if(!state||a.scope!==messWelcomeScope())throw Error('Hồ sơ hoặc Kho đã đổi. Mở lại cấu hình lời chào.');
  if(action==='tho-gs-welcome-preview')return thoGsWelcomeOpenPreview(a.scope);
  if(action==='tho-gs-welcome-settings'){closeModal();ui.simpleConfig='mess-welcome';ui.view='settings';render();return;}
  if(action==='tho-gs-welcome-type-preview'){
    const type=registry().pageTypes.find(type=>type.isActive&&type.typeId===a.typeId),preset=state.presets.find(preset=>preset.id===state.typeAssignments?.[a.typeId]);
    if(!type||!preset)throw Error('Loại Page chưa gán mẫu tin nhắn.');const fields=thoGsWelcomeText(messWelcomeRaw(preset));
    openModal(type.name+' · '+preset.name,messWelcomePreview(fields.greeting,fields.buttons));return;
  }
  throw Error('Thao tác lời chào không hợp lệ.');
};
document.addEventListener('change',event=>{
  const target=event.target,typeId=target.dataset?.thoWelcomeType;
  if(typeId){safely(()=>{thoGsWelcomeAssign(typeId,target.value,target.dataset.thoWelcomeScope);render();});return;}
  if(target.dataset?.thoWelcomePreviewIndex!==undefined)safely(()=>{
    if(!thoGsTypeWelcomeState()||target.dataset.thoWelcomeScope!==messWelcomeScope())throw Error('Hồ sơ hoặc Kho đã đổi.');
    const index=Number(target.value),build=buildData();if(!Number.isInteger(index)||index<0||index>=build.rows.length)throw Error('Dòng xuất đã thay đổi; mở lại xem trước.');
    const mount=document.querySelector('#tho-gs-welcome-row-preview');if(mount)mount.innerHTML=thoGsWelcomePreviewRow(build,index);
  });
});
