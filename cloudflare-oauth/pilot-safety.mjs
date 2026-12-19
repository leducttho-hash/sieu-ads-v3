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
  const named=html.match(/if\(kind==='report'&&\(report\(\).sources.some.*?continue;}/)?.[0];
  patch(named,'');
  patch("if(p.kind==='source'){const curHeader=","if(p.kind==='report')mapHTML+=metaPanel(p);if(p.kind==='source'){const curHeader=");
  patch('if(el.dataset.importMap){const p=pendingImports.find(p=>p.id===modalState?.id);if(p)p.mapping[el.dataset.importMap]=Number(el.value);return;}',
    "if(el.dataset.importMap||el.dataset.metaPick){const p=intakeActive();if(p){if(el.dataset.metaPick)p.metaPick=Number(el.value);else{delete p.metaPick;p.mapping[el.dataset.importMap]=Number(el.value);}openImport(p);}return;}");
  patch('delete p.mapping;delete p.sourceMapping;', 'delete p.metaPick;delete p.mapping;delete p.sourceMapping;');
  const write=html.match(/if\(p.kind==='report'\)\{const e=C.validateMetaMapping.*?report\(\).ack=\[\];}/)?.[0];
  patch(write,"if(p.kind==='report'){if(!await metaCommit(p,h,data,mode))return;}");
  patch('posts=parsePosts(ws.posts),parsed=',"posts=parsePosts(ws.posts),messLinks=channel==='MESS'?messPostIndex(posts):null,parsed=");
  const matcher=html.match(/postPermalink:\(C\.matchPostPermalink\(.*?\.permalink:''\),rawContent:p.rawContent/)?.[0];
  patch(matcher,"...messPostMatch(messLinks,raw,p.rawContent,matched?.mixCode),rawContent:p.rawContent");
  patch("r.dailyGeneratedLinks=[];r.links='';","r.dailyGeneratedLinks=[];delete r.linkReviewNote;r.links='';");
  patch("set(resolveRoot(el.dataset.root),path,value);","if(el.dataset.root==='report'&&path[0]==='links'&&report().links!==value)delete report().linkReviewNote;set(resolveRoot(el.dataset.root),path,value);");
  patch('crmManualCheck(r,pre);const warnings=', 'crmManualCheck(r,pre);pilotReportSafety(r,pre);const warnings=');
  patch('fp=fingerprint(warnings.map(x=>[x.id,x.detail]))','fp=fingerprint([warnings.map(x=>[x.id,x.detail]),pre.totals])');
  patch("case 'copy-report':{let d=reportData();","case 'copy-report':{reportCache=null;let d=reportData();");
  patch("case 'export-report-tsv':{let d=reportData();","case 'export-report-tsv':{reportCache=null;let d=reportData();");
  return html;
}
