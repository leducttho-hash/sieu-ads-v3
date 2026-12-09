/* One-time clone of Huyen's repaired GS setup. Never copy sessions or identity. */
function pilotInitThoGs(state=db){
  const target=state.users?.find(person=>person.id==='ThoLD'),source=state.users?.find(person=>person.id==='Huyenbtt');
  const warehouse='gia-su-toan-khtn',scope=warehouse+'|MESS';
  if(!target||!source||target.pilotThoGsApprovedConfigV1?.version===1||target.pilotThoGsV1?.version===1)return 0;
  const template=source.templates?.[scope],registry=source.registries?.[warehouse];
  if(!Array.isArray(template?.payload?.fields)||!registry?.pages?.length)return 0;
  const before={template:clone(target.templates?.[scope]||null),templateDraft:clone(target.templateDrafts?.[scope]||null),templateTest:clone(target.templateTests?.[scope]||null),registry:clone(target.registries?.[warehouse]||null),registryDraft:clone(target.registryDrafts?.[warehouse]||null),welcome:clone(target.messWelcomeByWarehouseV1?.[warehouse]||null),setup:clone(target.messSetupByWarehouseV1?.[warehouse]||null)};
  const config=clone(source.config);config.nameCode='THOLD';
  const workflow=clone(source.workflows?.MESS||C.DEFAULT_OPS_WORKFLOW_MESS);workflow.ownerCode='THOLD';
  target.messSetupByWarehouseV1??={};target.messSetupByWarehouseV1[warehouse]={config,workflow,master:clone(source.master||C.DEFAULT_OPS_MASTER_DATA),masterDraft:null,draft:null,workflowDraft:null,configHistory:[]};
  target.templates??={};target.templates[scope]=clone(template);
  if(target.templateDrafts)delete target.templateDrafts[scope];
  if(target.templateTests)delete target.templateTests[scope];
  target.registries??={};target.registries[warehouse]=clone(registry);
  if(target.registryDrafts)delete target.registryDrafts[warehouse];
  target.messWelcomeByWarehouseV1??={};
  target.messWelcomeByWarehouseV1[warehouse]=clone(messWelcomeEnsure(source,warehouse));
  target.pilotThoGsV1={version:1,at:new Date().toISOString(),sourceUser:'Huyenbtt',warehouse,before};
  target.localVersion=(target.localVersion||1)+1;
  return 1;
}
/* Approved Page replacement for Tho's three-subject GS rows only.
 * Welcome text/preset policy and all other profile settings stay as they were. */
function pilotSetupThoThreeSubjectsPage(state=db){
  const person=state.users?.find(person=>person.id==='ThoLD'),warehouse='gia-su-toan-khtn';
  if(!person||person.pilotThoGsApprovedConfigV1?.version===1||person.pilotThoGsThreeSubjectsPageV1?.version===1)return 0;
  const registry=person.registries?.[warehouse];
  const stableType='fa46e4b3-c030-49ff-9b8d-bb48eed0ce26',oldId='103883902429403',newId='728323133706364';
  const name='Gia Sư Vuihoc - Giải Pháp Giúp Con C1 C2 Giỏi Toàn Diện';
  const typeIn=reg=>{
    if(!Array.isArray(reg?.pages)||!Array.isArray(reg?.pageTypes))return null;
    const stable=reg.pageTypes.find(type=>type.typeId===stableType);if(stable)return stable;
    const matches=reg.pageTypes.filter(type=>[type.name,...(type.aliases||[])].some(value=>String(value||'').normalize('NFC').replace(/\s+/g,' ').trim().toLowerCase()==='page 3 môn'));
    return matches.length===1?matches[0]:null;
  };
  const activeType=typeIn(registry);if(!activeType)return 0;
  const oldPage=registry.pages.find(page=>String(page.pageId)===oldId);
  const oldTypes=oldPage?C.registryPageTypeIds(oldPage):[];
  const oldOnlyThree=oldTypes.length===1&&oldTypes[0]===activeType.typeId;
  const before={registry:clone(registry),registryDraft:clone(person.registryDrafts?.[warehouse]||null),welcome:clone(person.messWelcomeByWarehouseV1?.[warehouse]||null),overrides:{},buildEdits:{}};
  function replacePage(original){
    const reg=clone(original),type=typeIn(reg);if(!type)return reg;
    let page=reg.pages.find(page=>String(page.pageId)===newId);
    if(!page){page={pageId:newId,name,aliases:[],isActive:true,pageTypeId:type.typeId,pageTypeIds:[type.typeId]};reg.pages.push(page);}
    else{
      const memberships=[...new Set([...C.registryPageTypeIds(page),type.typeId])];
      page.pageTypeIds=memberships;page.pageTypeId=memberships.includes(page.pageTypeId)?page.pageTypeId:memberships[0];page.isActive=true;
    }
    type.defaultPageId=newId;type.isActive=true;
    reg.pages=reg.pages.flatMap(page=>{
      if(String(page.pageId)!==oldId)return [page];
      const memberships=C.registryPageTypeIds(page);if(!memberships.includes(type.typeId))return [page];
      const kept=memberships.filter(id=>id!==type.typeId);if(!kept.length)return [];
      return [{...page,pageTypeIds:kept,pageTypeId:kept.includes(page.pageTypeId)?page.pageTypeId:kept[0]}];
    });
    return reg;
  }
  person.registries[warehouse]=replacePage(registry);
  if(person.registryDrafts?.[warehouse])person.registryDrafts[warehouse]=replacePage(person.registryDrafts[warehouse]);
  const welcome=person.messWelcomeByWarehouseV1?.[warehouse];
  if(welcome?.version===2&&welcome.assignments){
    // Move the former Page's assignment, preserving the actual preset/text.
    if(!Object.prototype.hasOwnProperty.call(welcome.assignments,newId))welcome.assignments[newId]=welcome.assignments[oldId]??'';
    if(!person.registries[warehouse].pages.some(page=>String(page.pageId)===oldId)){
      delete welcome.assignments[oldId];
      if(welcome.migrationConflicts?.[oldId]){
        welcome.migrationConflicts[newId]??=clone(welcome.migrationConflicts[oldId]);delete welcome.migrationConflicts[oldId];
      }
    }
  }
  const work=state.scopes?.['ThoLD|'+warehouse+'|MESS'];
  const threeSubjectChoice=choice=>choice?.pageTypeId===activeType.typeId||!choice?.pageTypeId&&oldOnlyThree;
  for(const [rowId,choice]of Object.entries(work?.overrides||{})){
    if(String(choice?.pageId)!==oldId||!threeSubjectChoice(choice))continue;
    before.overrides[rowId]=clone(choice);choice.pageId=newId;
  }
  for(const [rowId,edits]of Object.entries(work?.buildEdits||{})){
    const value=edits?.['Link Object ID'];
    if(String(value||'').replace(/^o:/i,'')!==oldId||!threeSubjectChoice(work?.overrides?.[rowId]))continue;
    before.buildEdits[rowId]={'Link Object ID':value};edits['Link Object ID']=(/^o:/i.test(String(value))?'o:':'')+newId;
  }
  person.pilotThoGsThreeSubjectsPageV1={version:1,at:new Date().toISOString(),warehouse,typeId:activeType.typeId,oldPageId:oldId,newPageId:newId,before};
  person.localVersion=(person.localVersion||1)+1;
  return 1;
}
function pilotThoGsSetup(){
  if(db.session.user!=='ThoLD'||db.session.warehouse!=='gia-su-toan-khtn'||db.session.channel!=='MESS')return null;
  return user().messSetupByWarehouseV1?.['gia-su-toan-khtn']||null;
}
function pilotScopedConfigOwner(){return pilotThoGsSetup()||user();}
function pilotScopedConfig(){return pilotThoGsSetup()?.config||user().config;}
function pilotScopedWorkflow(){return pilotThoGsSetup()?.workflow||user().workflows?.[db.session.channel];}
function pilotScopedWorkflowDraft(){
  const setup=pilotThoGsSetup();if(setup)return setup.workflowDraft??=clone(setup.workflow);
  const person=user(),channel=db.session.channel;return person.workflowDrafts[channel]??=clone(person.workflows[channel]||C[channel==='CD'?'DEFAULT_OPS_WORKFLOW_CD':'DEFAULT_OPS_WORKFLOW_MESS']);
}
const pilotThoGsOriginalPerform=perform;
perform=async function(action,a={},...rest){
  const setup=pilotThoGsSetup();
  if(!setup||!['activate-workflow','discard-workflow'].includes(action))return pilotThoGsOriginalPerform(action,a,...rest);
  if(action==='activate-workflow'){
    requireNoIssues(C.validateOpsWorkflow(pilotScopedWorkflowDraft()));setup.workflow=clone(pilotScopedWorkflowDraft());setup.workflowDraft=null;user().localVersion++;
  }else setup.workflowDraft=null;
  save();render();notice('Đã lưu cấu hình riêng GS MESS.','success');
};
