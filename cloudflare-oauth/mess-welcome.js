/* Local MESS welcome library. Titles, Page routing and CD are independent. */
let messWelcomeEditor=null;
function messWelcomeScope(){return JSON.stringify([user().id,wh().id,'MESS']);}
function messWelcomeLegacyRaw(person=user(),warehouse=wh().id){
  const field=person.templates?.[warehouse+'|MESS']?.payload?.fields?.find(field=>field.columnName==='Page Welcome Message'&&field.enabled&&!field.archived);
  return typeof field?.fixedValue==='string'?field.fixedValue:String(person.config?.messOverrides?.['Page Welcome Message']??'');
}
function messWelcomeEnsure(person=user(),warehouse=wh().id){
  person.messWelcomeByWarehouseV1??={};
  const existing=person.messWelcomeByWarehouseV1[warehouse],pages=person.registries?.[warehouse]?.pages||[];
  if(existing){
    if(existing.version===1){
      const assignments={},conflicts={};
      for(const page of pages){
        const types=page.pageTypeIds?.length?page.pageTypeIds:page.pageTypeId?[page.pageTypeId]:[];
        const choices=[...new Set(types.map(typeId=>existing.assignments?.[typeId]||''))];
        if(choices.length===1&&existing.presets.some(preset=>preset.id===choices[0]))assignments[String(page.pageId)]=choices[0];
        else if(choices.some(Boolean))conflicts[String(page.pageId)]=choices;
      }
      existing.legacyTypeAssignments={...existing.assignments};
      existing.assignments=assignments;existing.migrationConflicts=conflicts;existing.version=2;
    }
    return existing;
  }
  const original={id:'original',name:'Đang dùng',mode:'original',raw:messWelcomeLegacyRaw(person,warehouse),revision:1};
  const assignments=Object.fromEntries(pages.map(page=>[String(page.pageId),original.id]));
  return person.messWelcomeByWarehouseV1[warehouse]={version:2,presets:[original],assignments,migrationConflicts:{}};
}
function messWelcomeInitAll(state=db){
  let count=0;
  for(const person of state.users||[]){
    const warehouses=new Set(Object.keys(person.templates||{}).filter(key=>key.endsWith('|MESS')).map(key=>key.slice(0,-5)));
    for(const warehouse of state.warehouses||[])if(warehouse.channels?.includes('MESS')&&person.registries?.[warehouse.id])warehouses.add(warehouse.id);
    for(const warehouse of Object.keys(person.messWelcomeByWarehouseV1||{}))warehouses.add(warehouse);
    for(const warehouse of warehouses)if(!person.messWelcomeByWarehouseV1?.[warehouse]||person.messWelcomeByWarehouseV1[warehouse].version===1){messWelcomeEnsure(person,warehouse);count++;}
  }
  return count;
}
function messWelcomeState(){if(db.session.channel!=='MESS')throw Error('Mẫu tin nhắn chỉ dùng cho MESS.');return messWelcomeEnsure();}
function messWelcomeRaw(preset){return preset.mode==='original'?messWelcomeLegacyRaw()||preset.raw:preset.raw;}
function messWelcomeRead(raw){
  const document=JSON.parse(raw);
  if(!document||Array.isArray(document)||typeof document!=='object')throw Error('Mẫu tin nhắn cần là một đối tượng JSON.');
  const block=document[document.media_type+'_format']||document.text_format;
  if(!block?.message||typeof block.message.text!=='string')throw Error('Mẫu này chưa có cấu trúc lời chào hỗ trợ chỉnh bằng biểu mẫu.');
  const kind=Array.isArray(block.message.ice_breakers)?'ice_breakers':'quick_replies';
  return {document,greeting:block.message.text,buttons:(block.message[kind]||[]).map(button=>String(button.title||'')),kind};
}
function messWelcomeCompose(raw,greeting,buttons){
  const parsed=messWelcomeRead(raw),text=String(greeting),titles=buttons.map(String);
  if(!text.trim())throw Error('Nhập lời chào trước khi lưu.');
  if(titles.some(title=>!title.trim()))throw Error('Nút gợi ý chưa có nội dung.');
  if(text===parsed.greeting&&JSON.stringify(titles)===JSON.stringify(parsed.buttons))return raw;
  const document=parsed.document;
  for(const key of ['text_format','image_format','video_format']){
    const block=document[key];if(!block?.message)continue;
    if(typeof block.message.text==='string')block.message.text=text;
    if(Array.isArray(block.message[parsed.kind])){
      const previous=block.message[parsed.kind];
      block.message[parsed.kind]=titles.map((title,index)=>({...previous[index],...(parsed.kind==='quick_replies'?{content_type:'text'}:{}),title}));
    }
  }
  // A changed message must not keep a server ID referring to the old content.
  delete document.template_id;delete document.template_version;
  document.user_edit=true;document.welcome_message_edited=true;document.ice_breakers_edited=true;
  return JSON.stringify(document);
}
function messWelcomeEmpty(){return JSON.stringify({type:'VISUAL_EDITOR',version:2,landing_screen_type:'welcome_message',media_type:'text',text_format:{customer_action_type:'ice_breakers',message:{text:'',ice_breakers:[],quick_replies:[]}},user_edit:true,surface:'visual_editor_new'});}
function messWelcomePreview(greeting,buttons){
  const text=String(greeting).replace(/\{\{user_first_name\}\}/g,'[Tên khách]');
  return `<div class="mess-welcome-preview" aria-label="Xem trước tin nhắn"><small>Xem trước nội dung</small><div class="mess-welcome-bubble">${esc(text||'Lời chào sẽ hiện ở đây…')}</div><div class="mess-welcome-buttons">${buttons.map(title=>`<span>${esc(title)}</span>`).join('')}</div><small>Bố cục minh họa; giữ nguyên biến tên khách trong file xuất.</small></div>`;
}
function messWelcomeView(){
  const state=messWelcomeState(),scope=messWelcomeScope(),pages=registry().pages.filter(page=>page.isActive);
  const options=selected=>`<option value="">Chưa gán mẫu</option>${state.presets.map(preset=>`<option value="${esc(preset.id)}" ${preset.id===selected?'selected':''}>${esc(preset.name)}</option>`).join('')}`;
  return card('Mẫu tin nhắn MESS',`<p class="muted">Riêng ${esc(user().name)} · ${esc(wh().name)}. Title tiếp tục theo loại Page. Mẫu “Đang dùng” giữ thiết lập hiện tại của mẫu xuất.</p><div class="actions">${btn('mess-welcome-new','+ Thêm mẫu',{},'primary')}</div><div class="mess-welcome-library">${state.presets.map(preset=>{
    let fields;try{fields=messWelcomeRead(messWelcomeRaw(preset));}catch{}
    const used=Object.values(state.assignments).filter(id=>id===preset.id).length;
    return `<article class="mess-welcome-preset"><div><b>${esc(preset.name)}</b><small>${used} Page đang dùng${preset.mode==='original'?' · Theo mẫu xuất hiện tại':''}</small><p>${esc(fields?.greeting||'Chưa có lời chào hỗ trợ xem trước.')}</p></div><div class="actions">${btn('mess-welcome-edit','Sửa',{id:preset.id})}${btn('mess-welcome-copy','Nhân bản',{id:preset.id})}${preset.id!=='original'&&!used?btn('mess-welcome-remove','Xóa',{id:preset.id}):''}</div></article>`;
  }).join('')}</div>`)+card('Gán mẫu cho Page',`<p class="muted">Mỗi Page chọn một mẫu; nhiều Page có thể dùng chung mẫu. Thay đổi lựa chọn được lưu ngay.</p><div class="table-wrap"><table><thead><tr><th>Page</th><th>Mẫu tin nhắn</th></tr></thead><tbody>${pages.map(page=>`<tr><td>${esc(page.name)}<small class="muted"> · ID ${esc(page.pageId)}</small>${state.migrationConflicts?.[String(page.pageId)]?'<p class="muted">Các loại của Page này đang dùng mẫu khác nhau. Chọn lại một mẫu cho Page.</p>':''}</td><td><select data-mess-welcome-page="${esc(page.pageId)}" data-mess-welcome-scope="${esc(scope)}" aria-label="Mẫu tin nhắn cho ${esc(page.name)}">${options(state.assignments[String(page.pageId)])}</select></td></tr>`).join('')}</tbody></table></div>${!pages.length?'<p>Thêm và lưu Page tại mục Page trước khi gán mẫu.</p>':''}`);
}
function messWelcomeOpen(presetId,copy=false){
  const state=messWelcomeState(),preset=state.presets.find(preset=>preset.id===presetId);
  if(presetId&&!preset)throw Error('Mẫu không còn tồn tại.');
  const raw=preset?messWelcomeRaw(preset):messWelcomeEmpty();let fields;
  try{fields=messWelcomeRead(raw);}catch(error){throw Error(error.message+' Giữ nguyên mẫu đang dùng; có thể tạo mẫu mới bằng “Thêm mẫu”.');}
  messWelcomeEditor={scope:messWelcomeScope(),id:copy?'':preset?.id||'',revision:copy?0:preset?.revision||0,raw,
    name:copy?preset.name+' · Bản sao':preset?.name||'',greeting:fields.greeting,buttons:fields.buttons.join('\n')};
  const draft=messWelcomeEditor;
  openModal(copy?'Nhân bản mẫu tin nhắn':preset?'Sửa mẫu tin nhắn':'Thêm mẫu tin nhắn',`<div class="mess-welcome-editor"><div><label>Tên mẫu<input data-mess-welcome-edit="name" value="${esc(draft.name)}" maxlength="120" placeholder="Ví dụ: Gia sư Toán 1 kèm 1"></label><label>Lời chào<textarea data-mess-welcome-edit="greeting" rows="7">${esc(draft.greeting)}</textarea></label><small>Giữ {{user_first_name}} để chèn tên khách.</small><label>Nút gợi ý · mỗi dòng một nút<textarea data-mess-welcome-edit="buttons" rows="4">${esc(draft.buttons)}</textarea></label></div><div id="mess-welcome-live-preview">${messWelcomePreview(draft.greeting,fields.buttons)}</div></div>`,btn('mess-welcome-save','Lưu mẫu',{},'primary'));
}
function messWelcomeCommit(draft=messWelcomeEditor){
  if(!draft||draft.scope!==messWelcomeScope()||db.session.channel!=='MESS')throw Error('Hồ sơ hoặc Kho đã đổi. Mở lại mẫu tin nhắn.');
  const state=messWelcomeState(),prior=draft.id?state.presets.find(preset=>preset.id===draft.id):null;
  if(draft.id&&(!prior||prior.revision!==draft.revision))throw Error('Mẫu đã thay đổi. Mở lại để tránh ghi đè.');
  const name=String(draft.name||'').trim();if(!name)throw Error('Nhập tên mẫu.');
  const buttons=String(draft.buttons||'').split(/\r?\n/).map(title=>title.trim()).filter(Boolean);
  const raw=messWelcomeCompose(draft.raw,draft.greeting,buttons);
  const preset={id:prior?.id||id(),name,raw,mode:prior?.mode==='original'&&raw===draft.raw?'original':'custom',revision:(prior?.revision||0)+1};
  if(prior)state.presets[state.presets.indexOf(prior)]=preset;else state.presets.push(preset);
  save();messWelcomeEditor=null;return preset;
}
function messWelcomeAssign(pageId,presetId,scope=messWelcomeScope()){
  if(scope!==messWelcomeScope()||db.session.channel!=='MESS')throw Error('Hồ sơ hoặc Kho đã đổi.');
  const state=messWelcomeState();pageId=String(pageId);if(!registry().pages.some(page=>page.isActive&&String(page.pageId)===pageId))throw Error('Page không còn hoạt động.');
  if(presetId&&!state.presets.some(preset=>preset.id===presetId))throw Error('Mẫu không còn tồn tại.');
  state.assignments[pageId]=presetId;delete state.migrationConflicts?.[pageId];save();
}
function messWelcomeApply(result){
  if(db.session.channel!=='MESS')return result;
  const state=messWelcomeState(),errors=[...result.errors],diagnostics=[];let changed=false;
  const rows=result.rows.map((row,index)=>{
    const item=result.items[index],pageId=item?.pageSelection?.pageId;
    if(!pageId)return row;
    const preset=state.presets.find(preset=>preset.id===state.assignments[String(pageId)]);
    if(!preset){errors.push('Dòng '+(index+1)+': Page chưa gán mẫu tin nhắn MESS. Vào Cấu hình → Tin nhắn MESS.');return row;}
    diagnostics.push({entryIndex:index,pageId:String(pageId),presetId:preset.id,presetName:preset.name});
    if(preset.mode==='original')return row;
    try{if(!messWelcomeRead(preset.raw).greeting.trim())throw Error('Lời chào trống');}catch{errors.push('Dòng '+(index+1)+': Mẫu tin nhắn “'+preset.name+'” không hợp lệ.');return row;}
    changed=true;return {...row,'Page Welcome Message':preset.raw};
  });
  return {...result,rows,errors:[...new Set(errors)],ready:result.ready&&!errors.length,
    headers:changed&&!result.headers.includes('Page Welcome Message')?[...result.headers,'Page Welcome Message']:result.headers,welcomeDiagnostics:diagnostics};
}
const messWelcomeOriginalBuildData=buildData;
buildData=function(...values){return messWelcomeApply(messWelcomeOriginalBuildData(...values));};
const messWelcomeOriginalSettingsView=settingsView;
settingsView=function(...values){
  if(ui.simpleConfig==='mess-welcome'){
    if(db.session.channel==='MESS')return configNav()+messWelcomeView();
    ui.simpleConfig='subjects';
  }
  return messWelcomeOriginalSettingsView(...values);
};
const messWelcomeOriginalConfigNav=configNav;
configNav=function(...values){const html=messWelcomeOriginalConfigNav(...values);return db.session.channel==='MESS'?html.replace('</div>',btn('simple-config','Tin nhắn MESS',{tab:'mess-welcome'},ui.simpleConfig==='mess-welcome'?'active':'')+'</div>'):html;};
const messWelcomeOriginalRegistryView=simpleRegistryView;
simpleRegistryView=function(...values){const html=messWelcomeOriginalRegistryView(...values);return db.session.channel==='MESS'?html+card('Lời chào theo Page',`<p>Thêm, nhân bản và gán mẫu tin nhắn cho từng Page tại đây. Title vẫn chỉnh ở bảng loại Page phía trên.</p>${btn('simple-config','Mở mẫu tin nhắn MESS',{tab:'mess-welcome'})}`):html;};
const messWelcomeOriginalPerform=perform;
perform=async function(action,a={},...rest){
  if(typeof action!=='string'||!action.startsWith('mess-welcome-'))return messWelcomeOriginalPerform(action,a,...rest);
  const state=messWelcomeState();
  if(action==='mess-welcome-new')return messWelcomeOpen();
  if(action==='mess-welcome-edit')return messWelcomeOpen(a.id);
  if(action==='mess-welcome-copy')return messWelcomeOpen(a.id,true);
  if(action==='mess-welcome-save'){messWelcomeCommit();closeModal();render();notice('Đã lưu mẫu tin nhắn.','success');return;}
  if(action==='mess-welcome-remove'){
    if(a.id==='original'||Object.values(state.assignments).includes(a.id))throw Error('Mẫu đang được gán; đổi lựa chọn trước khi xóa.');
    state.presets=state.presets.filter(preset=>preset.id!==a.id);save();render();return;
  }
  throw Error('Thao tác mẫu tin nhắn không hợp lệ.');
};
document.addEventListener('input',event=>{
  const key=event.target.dataset?.messWelcomeEdit,draft=messWelcomeEditor;
  if(!key||!draft||draft.scope!==messWelcomeScope()||db.session.channel!=='MESS'||!['name','greeting','buttons'].includes(key))return;
  draft[key]=event.target.value;const preview=document.querySelector('#mess-welcome-live-preview');
  if(preview)preview.innerHTML=messWelcomePreview(draft.greeting,draft.buttons.split(/\r?\n/).map(title=>title.trim()).filter(Boolean));
});
document.addEventListener('change',event=>{
  const pageId=event.target.dataset?.messWelcomePage;if(!pageId)return;
  safely(()=>{messWelcomeAssign(pageId,event.target.value,event.target.dataset.messWelcomeScope);render();});
});
