/* Approved correction from export_20261209_1650.xlsx: normal GS Toan strategy column.
 * Add the existing GS Toan no-cap strategy token, never a bid amount/cost cap/ROAS constraint. */
function pilotRepairHuyenGsTvNormalStrategy(state=db){
  const person=state.users?.find(person=>person.id==='Huyenbtt');if(!person)return 0;
  let count=0;
  for(const [scope,active]of Object.entries(person.templates||{})){
    if(!scope.endsWith('|MESS')||person.pilotHuyenGsTvStrategyV2?.scopes?.[scope]?.version===1)continue;
    const warehouse=scope.slice(0,-5);if(!pilotIsHuyenGsTvTemplate(active?.payload,person,warehouse))continue;
    const work=state.scopes?.['Huyenbtt|'+scope],draft=person.templateDrafts?.[scope];
    const before={active:clone(active),draft:clone(draft||null),test:clone(person.templateTests?.[scope]||null),buildEdits:{}};
    const stale=name=>/^(?:(?:Campaign|Ad Set) )?(?:Bid Strategy|Bid Amount|Bid Constraints|ROAS(?: Average Floor)?|Minimum ROAS|ROAS Goal|Minimum Return on Ad Spend)$/i.test(name);
    function payload(input){
      const result=clone(input),fields=result.fields.filter(field=>!stale(field.columnName));
      const strategy={...C.inferAdsTemplateField('Ad Set Bid Strategy','Highest volume or value',1),source:'FIXED',fixedValue:'Highest volume or value',enabled:true,archived:false,dataType:'STRING',required:true};
      const index=fields.findIndex(field=>field.columnName==='Billing Event');fields.splice(index<0?fields.length:index+1,0,strategy);
      result.fields=fields.map((field,index)=>({...field,order:index+1}));return result;
    }
    person.templates[scope]={...clone(active),version:(Number(active.version)||0)+1,payload:payload(active.payload)};
    if(Array.isArray(draft?.fields))person.templateDrafts[scope]=payload(draft);
    if(person.templateTests)delete person.templateTests[scope];
    for(const [rowId,edits]of Object.entries(work?.buildEdits||{})){
      if(!edits||typeof edits!=='object')continue;const removed={};
      for(const key of Object.keys(edits))if(stale(key)){removed[key]=edits[key];delete edits[key];}
      if(Object.keys(removed).length)before.buildEdits[rowId]=removed;
    }
    person.pilotHuyenGsTvStrategyV2??={version:1,scopes:{}};
    person.pilotHuyenGsTvStrategyV2.scopes[scope]={version:1,at:new Date().toISOString(),warehouse,before};
    person.localVersion=(person.localVersion||1)+1;count++;
  }
  return count;
}
