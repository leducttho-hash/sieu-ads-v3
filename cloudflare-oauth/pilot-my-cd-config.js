/* One-time correction authorized for My's Tiểu học CĐ template.
 * These seven fields form one website registration setup. The supplied original
 * has the same values except its unspecified Destination Type (UNDEFINED).
 * Do not replace the rest of the template, targeting, budgets, Pages or media. */
const PILOT_MY_CD_WEBSITE_FIELDS=Object.freeze({
  'Campaign Objective':'Outcome Sales',
  'Campaign Bid Strategy':'Highest volume or value',
  'Destination Type':'WEBSITE',
  'Optimization Goal':'OFFSITE_CONVERSIONS',
  'Optimized Conversion Tracking Pixels':'tp:885764915601470',
  'Optimized Event':'COMPLETE_REGISTRATION',
  'Conversion Tracking Pixels':'tp:885764915601470'
});
function pilotRepairMyCdWebsiteConfig(state=db,markerKey='pilotCdWebsiteFixV1',version=1){
  const person=state.users?.find(person=>person.id==='Mynnh'),scope='tieu-hoc|CD';
  if(!person||person[markerKey]?.version===version)return 0;
  const active=person.templates?.[scope]||SEED.users.find(person=>person.id==='Mynnh')?.templates?.[scope];
  if(!Array.isArray(active?.payload?.fields))return 0;
  const snapshot={active:clone(person.templates?.[scope]||null),draft:clone(person.templateDrafts?.[scope]||null),test:clone(person.templateTests?.[scope]||null),buildEdits:{}};
  function repair(payload){
    const fixed=clone(payload);fixed.enabled=true;
    for(const [columnName,value]of Object.entries(PILOT_MY_CD_WEBSITE_FIELDS)){
      let fields=fixed.fields.filter(field=>field.columnName===columnName);
      if(!fields.length){const order=Math.max(0,...fixed.fields.map(field=>Number(field.order)||0))+1,field=C.inferAdsTemplateField(columnName,value,order);fixed.fields.push(field);fields=[field];}
      for(const field of fields){
        field.source='FIXED';field.fixedValue=value;field.enabled=true;field.archived=false;
        delete field.sourceKey;delete field.formula;delete field.condition;delete field.lookup;
      }
    }
    return fixed;
  }
  person.templates??={};
  person.templates[scope]={...clone(active),version:(Number(active.version)||0)+1,payload:repair(active.payload)};
  if(Array.isArray(person.templateDrafts?.[scope]?.fields))person.templateDrafts[scope]=repair(person.templateDrafts[scope]);
  if(person.templateTests)delete person.templateTests[scope];
  for(const [key,work]of Object.entries(state.scopes||{})){
    if(key!=='Mynnh|tieu-hoc|CD')continue;
    for(const [id,edits]of Object.entries(work?.buildEdits||{})){
      if(!edits||typeof edits!=='object')continue;
      const previous={};
      for(const columnName of Object.keys(PILOT_MY_CD_WEBSITE_FIELDS))if(Object.prototype.hasOwnProperty.call(edits,columnName)){previous[columnName]=edits[columnName];delete edits[columnName];}
      if(Object.keys(previous).length)(snapshot.buildEdits[key]??={})[id]=previous;
    }
  }
  person[markerKey]={version,at:new Date().toISOString(),before:snapshot};
  person.localVersion=(person.localVersion||1)+1;
  return 1;
}
