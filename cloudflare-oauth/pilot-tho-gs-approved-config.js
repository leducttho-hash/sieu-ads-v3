/* Approved 2026-12-09 two-Page setup for Tho / GS / MESS only.
 * Correct existing and fresh profiles once; later user edits are authoritative. */
function pilotApplyThoGsApprovedConfig(state=db){
  const person=state.users?.find(person=>person.id==='ThoLD'),warehouse='gia-su-toan-khtn',scope=warehouse+'|MESS';
  if(!person||person.pilotThoGsApprovedConfigV1?.version===1)return 0;
  const current=person.registries?.[warehouse],active=person.templates?.[scope],welcome=person.messWelcomeByWarehouseV1?.[warehouse];
  if(person.pilotThoGsV1?.version!==1||welcome?.assignmentMode!=='PAGE_TYPE'||!Array.isArray(active?.payload?.fields)||!Array.isArray(current?.pages)||!Array.isArray(current?.pageTypes))return 0;
  const norm=value=>String(value||'').normalize('NFC').replace(/[–—]/g,'-').replace(/\s+/g,' ').trim().toLowerCase(),resolved={};
  for(const definition of PILOT_THO_GS_WELCOME_POLICY.types){
    const stable=current.pageTypes.find(type=>type.typeId===definition.typeId),labels=new Set(definition.labels.map(norm));
    const matches=stable?[stable]:current.pageTypes.filter(type=>[type.name,...(type.aliases||[])].some(value=>labels.has(norm(value))));
    if(matches.length!==1)return 0;resolved[definition.key]=matches[0].typeId;
  }
  const mathPage='107782810582724',generalPage='728323133706364';
  const pages=[{pageId:generalPage,name:'Gia Sư Vuihoc - Giải Pháp Giúp Con C1 C2 Giỏi Toàn Diện',keys:['three','common','one']},{pageId:mathPage,name:'Gia Sư Toán Nhóm Nhỏ - Học Kèm Với Giáo Viên Chuyên',keys:['math','one','math-science-one']}];
  const byType=Object.fromEntries(Object.values(resolved).map(id=>[id,pages.filter(page=>page.keys.some(key=>resolved[key]===id)).map(page=>page.pageId)]));
  const registryDraft=person.registryDrafts?.[warehouse];
  const before={registry:clone(current),registryDraft:clone(registryDraft||null),active:clone(active),templateDraft:clone(person.templateDrafts?.[scope]||null),templateTest:clone(person.templateTests?.[scope]||null),overrides:{},buildEdits:{}};
  function setPages(original){
    if(!Array.isArray(original?.pages)||!Array.isArray(original?.pageTypes))return original;
    const reg=clone(original);
    reg.pages=pages.map(definition=>{
      const page=reg.pages.find(page=>String(page.pageId)===definition.pageId)||{pageId:definition.pageId,name:definition.name,aliases:[]};
      const ids=definition.keys.map(key=>resolved[key]);
      return {...page,isActive:true,pageTypeIds:ids,pageTypeId:ids.includes(page.pageTypeId)?page.pageTypeId:ids[0]};
    });
    for(const [key,id]of Object.entries(resolved)){
      let type=reg.pageTypes.find(type=>type.typeId===id);
      if(!type){type=clone(current.pageTypes.find(type=>type.typeId===id));reg.pageTypes.push(type);}
      type.isActive=true;type.defaultPageId=byType[id].length===1?byType[id][0]:null;
    }
    for(const type of reg.pageTypes)if(type.defaultPageId&&!pages.some(page=>page.pageId===String(type.defaultPageId)))type.defaultPageId=null;
    return reg;
  }
  function clearExclusions(payload){
    const result=clone(payload),column='Excluded Custom Audiences';
    let fields=result.fields.filter(field=>field.columnName===column);
    if(!fields.length){const order=Math.max(0,...result.fields.map(field=>Number(field.order)||0))+1;fields=[C.inferAdsTemplateField(column,'',order)];result.fields.push(fields[0]);}
    for(const field of fields){
      field.source='FIXED';field.fixedValue='';field.enabled=true;field.archived=false;
      for(const key of ['sourceKey','formula','condition','lookup','defaultValue','fallbackValue'])delete field[key];
    }
    return result;
  }
  person.registries[warehouse]=setPages(current);
  if(registryDraft)person.registryDrafts[warehouse]=setPages(registryDraft);
  person.templates[scope]={...clone(active),version:(Number(active.version)||0)+1,payload:clearExclusions(active.payload)};
  if(Array.isArray(person.templateDrafts?.[scope]?.fields))person.templateDrafts[scope]=clearExclusions(person.templateDrafts[scope]);
  if(person.templateTests)delete person.templateTests[scope];
  const work=state.scopes?.['ThoLD|'+scope],allowed=new Set(pages.map(page=>page.pageId));
  for(const [rowId,choice]of Object.entries(work?.overrides||{})){
    if(!choice?.pageId||allowed.has(String(choice.pageId)))continue;
    before.overrides[rowId]=clone(choice);const targets=byType[choice.pageTypeId]||[];
    if(targets.length===1)choice.pageId=targets[0];else delete choice.pageId;
  }
  for(const [rowId,edits]of Object.entries(work?.buildEdits||{})){
    if(!edits||typeof edits!=='object')continue;const removed={};
    if(Object.prototype.hasOwnProperty.call(edits,'Excluded Custom Audiences')){removed['Excluded Custom Audiences']=edits['Excluded Custom Audiences'];delete edits['Excluded Custom Audiences'];}
    const value=edits['Link Object ID'];
    if(value&&!allowed.has(String(value).replace(/^o:/i,''))){
      removed['Link Object ID']=value;const targets=byType[work?.overrides?.[rowId]?.pageTypeId]||[];
      if(targets.length===1)edits['Link Object ID']=(/^o:/i.test(String(value))?'o:':'')+targets[0];else delete edits['Link Object ID'];
    }
    if(Object.keys(removed).length)before.buildEdits[rowId]=removed;
  }
  person.pilotThoGsApprovedConfigV1={version:1,at:new Date().toISOString(),warehouse,pageIds:pages.map(page=>page.pageId),before};
  person.localVersion=(person.localVersion||1)+1;
  return 1;
}
