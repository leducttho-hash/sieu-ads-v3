/* Huyen GS Tieng Viet: 300,000/day at ad-set level, no explicit bidding/ROAS fields.
 * Discover the local custom warehouse from its GS TV template, never from a guessed slug. */
function pilotIsHuyenGsTvTemplate(payload,person,warehouse){
  if(payload?.channel!=='MESS'||!Array.isArray(payload?.fields))return false;
  const norm=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
  const field=name=>payload.fields.find(field=>field.columnName===name);
  const greeting=norm(field('Page Welcome Message')?.fixedValue);
  const metadata=norm([payload.templateName,payload.sourceFileName,payload.metadata?.warehouseName].join(' '));
  const pageKnown=person.registries?.[warehouse]?.pages?.some(page=>String(page.pageId)==='1548782654975864');
  return !!pageKnown&&(greeting.includes('gia su tieng viet')||metadata.includes('gstv')||metadata.includes('gia su tieng viet'));
}
function pilotRepairHuyenGsTvBudget(state=db){
  const person=state.users?.find(person=>person.id==='Huyenbtt');if(!person)return 0;
  const oldBudgetColumns=new Set(['Campaign Daily Budget','Campaign Lifetime Budget','Ad Set Lifetime Budget']);
  const isBidColumn=name=>/^(?:(?:Campaign|Ad Set) )?(?:Bid Strategy|Bid Amount|Bid Constraints|ROAS(?: Average Floor)?|Minimum ROAS|ROAS Goal|Minimum Return on Ad Spend)$/i.test(name);
  let count=0;
  for(const [scope,active]of Object.entries(person.templates||{})){
    if(!scope.endsWith('|MESS')||person.pilotHuyenGsTvBudgetV1?.scopes?.[scope]?.version===1)continue;
    const warehouse=scope.slice(0,-5);if(!pilotIsHuyenGsTvTemplate(active?.payload,person,warehouse))continue;
    const draft=person.templateDrafts?.[scope],work=state.scopes?.['Huyenbtt|'+scope];
    const before={active:clone(active),draft:clone(draft||null),test:clone(person.templateTests?.[scope]||null),work:work?{budgetOverride:work.budgetOverride??null,buildEdits:{}}:null};
    function payload(input){
      const result=clone(input),fields=[],budgetSource=input.fields.find(field=>field.columnName==='Ad Set Daily Budget')||input.fields.find(field=>field.columnName==='Campaign Daily Budget');
      const budget={...clone(budgetSource||C.inferAdsTemplateField('Ad Set Daily Budget','300000',1)),id:'field-ad-set-daily-budget',columnName:'Ad Set Daily Budget',source:'FIXED',fixedValue:'300000',dataType:'NUMBER',required:true,enabled:true,archived:false};
      for(const key of ['sourceKey','formula','condition','lookup','defaultValue','fallbackValue'])delete budget[key];
      let added=false;
      for(const field of input.fields){
        if(field.columnName==='Campaign Daily Budget'||field.columnName==='Ad Set Daily Budget'){
          if(!added){fields.push(budget);added=true;}continue;
        }
        if(oldBudgetColumns.has(field.columnName)||isBidColumn(field.columnName))continue;
        fields.push(clone(field));
      }
      if(!added)fields.push(budget);
      result.fields=fields.map((field,index)=>({...field,order:index+1}));
      return result;
    }
    person.templates[scope]={...clone(active),version:(Number(active.version)||0)+1,payload:payload(active.payload)};
    if(Array.isArray(draft?.fields))person.templateDrafts[scope]=payload(draft);
    if(person.templateTests)delete person.templateTests[scope];
    if(work){
      work.budgetOverride=300000;
      for(const [rowId,edits]of Object.entries(work.buildEdits||{})){
        if(!edits||typeof edits!=='object')continue;const removed={};
        for(const key of Object.keys(edits))if(oldBudgetColumns.has(key)||key==='Ad Set Daily Budget'||isBidColumn(key)){removed[key]=edits[key];delete edits[key];}
        if(Object.keys(removed).length)before.work.buildEdits[rowId]=removed;
      }
    }
    person.pilotHuyenGsTvBudgetV1??={version:1,scopes:{}};
    person.pilotHuyenGsTvBudgetV1.scopes[scope]={version:1,at:new Date().toISOString(),warehouse,dailyBudget:300000,before};
    person.localVersion=(person.localVersion||1)+1;count++;
  }
  return count;
}
