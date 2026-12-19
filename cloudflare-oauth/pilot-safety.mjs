// Apply only to the generated Pilot app. Fail the build if a patch is ambiguous.
export function installSafety(html){
  function patch(anchor,target){
    if(!anchor||html.split(anchor).length!==2)throw Error('Pilot safety hook changed: '+anchor?.slice(0,90));
    html=html.replace(anchor,()=>target);
  }
  const begin='async function selectFiles(kind,files){';
  patch(begin,begin+'intakeReset();');
  patch('const data=JSON.parse(await file.text());guard(token);','const data=JSON.parse(await file.text());if(generation!==importCancel)return;guard(token);');
  patch('if(pendingImports.length)openImport(pendingImports.find(p=>p.token===token)||pendingImports[0]);render();',
    'if(generation!==importCancel)return;if(pendingImports.length)openImport(pendingImports[0]);render();');
  patch('function switchScope(type,value){crmApiInvalidate();','function switchScope(type,value){intakeReset();crmApiInvalidate();');
  patch('function closeModal(){if(sheetSyncModalContext)',"function closeModal(){if(intakeActive())intakeReset();if(sheetSyncModalContext)");
  patch('function cancelImport(){importCancel++;','function cancelImport(){intakeReset();');
  patch("case 'confirm-import':await confirmImport(pendingImports.find(p=>p.id===a.id));return;",
    "case 'confirm-import':{const current=intakeActive();if(current&&current.id===a.id)await confirmImport(current);return;}");
  patch("case 'discard-import':{const i=", "case 'discard-import':{if(intakeActive()?.id!==a.id)return;const i=");
  patch('async function confirmImport(p){guard(p.token);',
    `async function confirmImport(p){
      if(!p||!pendingImports.includes(p)||(!p.auto&&intakeActive()!==p))throw Error('Lượt nhập đã đóng hoặc thay đổi.');
      if(p.saving)return;
      p.saving=true;
      try{return await commitPendingFile(p);}finally{p.saving=false;}
    }
    async function commitPendingFile(p){guard(p.token);`);
  patch("const old=pendingImports.findIndex(x=>x.replaceSourceName===p.replaceSourceName&&x.scope===p.scope);if(old>=0)pendingImports.splice(old,1);pendingImports.push(p);",
    "if(intakeActive())return;intakeReset();p.auto=action==='apply-meta-paste'&&suggested.ready;pendingImports.push(p);");
  patch('if(p.token!==capture())throw Error(', 'p.auto=false;if(p.token!==capture())throw Error(');
  patch("case 'close-modal':closeModal();return;", "case 'close-modal':{const pending=intakeActive();closeModal();if(pending)render();return;}");
  patch('pendingImports.splice(i,1);closeModal();const next=', 'pendingImports.splice(i,1);intakeDiscarded(a.id);closeModal();const next=');
  return html;
}
