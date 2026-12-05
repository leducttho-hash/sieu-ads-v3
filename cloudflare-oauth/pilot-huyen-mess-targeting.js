/* Correct only Huyen / Gia su / MESS targeting from the approved Meta export.
 * Welcome messages and their Page assignments are independent user data. */
function pilotRepairHuyenMessTargeting(state=db){
  const person=state.users?.find(person=>person.id==='Huyenbtt'),scope='gia-su-toan-khtn|MESS';
  if(!person||person.pilotHuyenMessTargetingV2?.version===1)return 0;
  const active=person.templates?.[scope];if(!Array.isArray(active?.payload?.fields))return 0;
  const policy=PILOT_HUYEN_MESS_TARGETING,values=policy.fields;
  const before={active:clone(active),draft:clone(person.templateDrafts?.[scope]||null),test:clone(person.templateTests?.[scope]||null),buildEdits:{}};
  function repair(payload){
    const result=clone(payload);
    for(const [columnName,value]of Object.entries(values)){
      const matches=result.fields.filter(field=>field.columnName===columnName);
      if(!matches.length){const order=Math.max(0,...result.fields.map(field=>Number(field.order)||0))+1;const field=C.inferAdsTemplateField(columnName,value,order);result.fields.push(field);matches.push(field);}
      for(const field of matches){
        field.source='FIXED';field.fixedValue=value;field.enabled=true;field.archived=false;
        delete field.sourceKey;delete field.formula;delete field.condition;delete field.lookup;delete field.defaultValue;delete field.fallbackValue;
      }
    }
    return result;
  }
  person.templates[scope]={...clone(active),version:(Number(active.version)||0)+1,payload:repair(active.payload)};
  if(Array.isArray(person.templateDrafts?.[scope]?.fields))person.templateDrafts[scope]=repair(person.templateDrafts[scope]);
  if(person.templateTests)delete person.templateTests[scope];
  const work=state.scopes?.['Huyenbtt|gia-su-toan-khtn|MESS'];
  for(const [id,edits]of Object.entries(work?.buildEdits||{})){
    if(!edits||typeof edits!=='object')continue;const removed={};
    for(const column of Object.keys(values))if(Object.prototype.hasOwnProperty.call(edits,column)){removed[column]=edits[column];delete edits[column];}
    if(Object.keys(removed).length)before.buildEdits[id]=removed;
  }
  person.pilotHuyenMessTargetingV2={version:1,at:new Date().toISOString(),sourceSha256:policy.sourceSha256,before};
  person.localVersion=(person.localVersion||1)+1;
  return 1;
}
