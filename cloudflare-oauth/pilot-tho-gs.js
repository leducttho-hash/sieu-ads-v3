/* One-time clone of Huyen's repaired GS setup. Never copy sessions or identity. */
function pilotInitThoGs(state=db){
  const target=state.users?.find(person=>person.id==='ThoLD'),source=state.users?.find(person=>person.id==='Huyenbtt');
  const warehouse='gia-su-toan-khtn',scope=warehouse+'|MESS';
  if(!target||!source||target.pilotThoGsV1?.version===1)return 0;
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
