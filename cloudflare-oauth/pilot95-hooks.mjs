// Keep the standalone root and the existing Pilot builder untouched outside this branch.
export function install95(html, runtime) {
  function hook(from, to) {
    if (html.split(from).length !== 2) throw Error('Pilot 95 anchor changed: '+from.slice(0,80));
    html = html.replace(from, () => to);
  }
  hook("case 'remove-scale':ws.scaleSources.splice(a.index,1);break;",
       "case 'remove-scale':p95RemoveSource(ws,a.index);break;");
  hook("ws.scaleSources=[];ws.scaleRequests={};","ws.scaleSources=[];ws.scaleRequests={};ws.scalePaste='';delete ws.p95Amounts;");
  hook("ws.scalePaste='';break;","ws.scalePaste='';p95Reinstate(ws);break;");
  hook("}else if(p.kind==='crm'){const text=", "p95Reinstate(workspace());}else if(p.kind==='crm'){const text=");
  hook("${b.totals?pilotMessScaleSummary(b):''}", "${p95Remembered(ws)}${b.totals?pilotMessScaleSummary(b):''}");
  hook("pilotMissingScaleRequestAction(ws)+b.errors.map(x=>msg(x,'error')).join('')","pilotMissingScaleRequestAction(ws)+p95Errors(b.errors)");
  hook("btn('copy-posts',`Copy link bài viết (", "btn('p95-batch','Sửa hàng loạt')+btn('copy-posts',`Copy link bài viết (");
  hook("function backupView(){return card(", "function backupView(){return p95BackupPanel()+card(");
  hook("+(screens[ui.view]||dailyView)();", "+(ui.view==='settings'?p95ConfigBar():'')+(screens[ui.view]||dailyView)();");
  hook("btn('dismiss-missing-scale','Bỏ '+ids.length+' yêu cầu thiếu nguồn')","btn('p95-park','Ghi nhớ '+ids.length+' ID và chỉ dùng nguồn hiện tại')+btn('dismiss-missing-scale','Bỏ '+ids.length+' yêu cầu thiếu nguồn')");
  hook("const lines=clipboardMatrix(e);if(lines.length<2)return;e.preventDefault();const rows=compute(),start=rows.findIndex(x=>x.id===decode(el.dataset.shortPaste));",
       "const lines=clipboardMatrix(e);if(lines.length<2)return;e.preventDefault();return safely(()=>p95PasteLinks(el,lines));");
  const left=html.indexOf("return safely(()=>p95PasteLinks(el,lines));")+ "return safely(()=>p95PasteLinks(el,lines));".length;
  const right=html.indexOf('}else if(el.dataset.mediaPaste)',left);
  if(right<=left||right-left>950)throw Error('Paste anchor');
  html=html.slice(0,left)+html.slice(right);
  hook("Object.assign(window.SieuOffline,{perform,render,applyBundledConfigFixes",runtime+"\nObject.assign(window.SieuOffline,{perform,render,applyBundledConfigFixes");
  return html.replace('</head>','<link rel="stylesheet" href="/pilot95.css?v=1"></head>');
}
