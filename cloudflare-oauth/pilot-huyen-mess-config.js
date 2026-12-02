/* One-time, backed-up update of Huyen's entire MESS configuration, approved
 * against đúng.xlsx. Existing Daily content, Page choices, names, dates and
 * media remain runtime data; old ad IDs and links are never bundled. */
function pilotRepairHuyenMessConfig(state=db){
  const person=state.users?.find(person=>person.id==='Huyenbtt');
  if(!person||person.pilotHuyenMessFixV1?.version===1)return 0;
  const target=PILOT_HUYEN_MESS_TARGET,fixed=target.fixed;
  const prior={templates:{},drafts:{},tests:{},workspaces:{},config:clone(person.config||{}),settingsDraft:clone(person.draft||null),workflow:clone(person.workflows?.MESS||null),workflowDraft:clone(person.workflowDrafts?.MESS||null)};
  function payload(previous={}){
    const byName=new Map((previous.fields||[]).map(field=>[field.columnName,field]));
    const fields=target.headers.map((columnName,index)=>{
      const dynamic=target.dynamic[columnName],value=fixed[columnName]??'';
      const field={...clone(byName.get(columnName)||C.inferAdsTemplateField(columnName,value,index+1)),order:index+1,columnName,enabled:true,archived:false};
      field.source=dynamic?.[0]||'FIXED';
      delete field.sourceKey;delete field.formula;delete field.condition;delete field.lookup;
      delete field.defaultValue;delete field.fallbackValue;
      if(dynamic){delete field.fixedValue;if(dynamic[1])field.sourceKey=dynamic[1];}
      else field.fixedValue=value;
      return field;
    });
    return C.normalizeAdsTemplatePayload({...clone(previous),channel:'MESS',enabled:true,
      templateName:'MESS Huyền · theo file đúng',sourceFileName:target.sourceFile,sourceFileChecksum:target.sourceChecksum,
      sourceSheetName:previous.sourceSheetName||'Siêu Ads',headerRow:1,orderLocked:true,fields,regressionCases:[]},'MESS');
  }
  person.templates??={};
  const seedTemplates=SEED.users.find(person=>person.id==='Huyenbtt')?.templates||{};
  const scopes=new Set([...Object.keys(person.templates),...Object.keys(seedTemplates)].filter(key=>key.endsWith('|MESS')));
  for(const scope of scopes){
    const active=person.templates[scope]||seedTemplates[scope];if(!active?.payload)continue;
    prior.templates[scope]=clone(person.templates[scope]||null);
    person.templates[scope]={...clone(active),version:(Number(active.version)||0)+1,payload:payload(active.payload)};
  }
  for(const [scope,draft]of Object.entries(person.templateDrafts||{}))if(scope.endsWith('|MESS')&&Array.isArray(draft?.fields)){
    prior.drafts[scope]=clone(draft);person.templateDrafts[scope]=payload(draft);
  }
  for(const scope of Object.keys(person.templateTests||{}))if(scope.endsWith('|MESS')){prior.tests[scope]=clone(person.templateTests[scope]);delete person.templateTests[scope];}
  function settings(config){
    config.messOverrides={...(config.messOverrides||{}),...clone(fixed),'Ad Set Daily Budget':String(target.dailyBudget)};
    const byName=new Map((config.messSchema||[]).map(field=>[field.header,field]));
    config.messSchema=target.headers.map(header=>({...clone(byName.get(header)||{id:header,locked:!!target.dynamic[header],source:target.dynamic[header]?'system':'config',displayName:header}),header,active:true,defaultValue:fixed[header]??''}));
  }
  person.config??={};settings(person.config);
  if(person.draft&&typeof person.draft==='object')settings(person.draft);
  if(person.workflows?.MESS)person.workflows.MESS.dailyBudget=target.dailyBudget;
  if(person.workflowDrafts?.MESS)person.workflowDrafts.MESS.dailyBudget=target.dailyBudget;
  const protectedFields=[...Object.keys(fixed),'Ad Set Daily Budget'];
  for(const [scope,work]of Object.entries(state.scopes||{})){
    const parts=scope.split('|');if(parts.length!==3||parts[0]!=='Huyenbtt'||parts[2]!=='MESS'||!work)continue;
    const before={buildEdits:{}};
    if(Object.prototype.hasOwnProperty.call(work,'budgetOverride')){before.budgetOverride=work.budgetOverride;delete work.budgetOverride;}
    for(const [id,edits]of Object.entries(work.buildEdits||{})){
      if(!edits||typeof edits!=='object')continue;const removed={};
      for(const field of protectedFields)if(Object.prototype.hasOwnProperty.call(edits,field)){removed[field]=edits[field];delete edits[field];}
      if(Object.keys(removed).length)before.buildEdits[id]=removed;
    }
    if(Object.keys(before.buildEdits).length||Object.prototype.hasOwnProperty.call(before,'budgetOverride'))prior.workspaces[scope]=before;
  }
  person.pilotHuyenMessFixV1={version:1,at:new Date().toISOString(),before:prior};
  person.localVersion=(person.localVersion||1)+1;
  return 1;
}
