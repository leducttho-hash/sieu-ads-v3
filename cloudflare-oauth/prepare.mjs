import {installSafety} from './pilot-safety.mjs';
import {install95} from './pilot95-hooks.mjs';
import {readFile,writeFile,copyFile,mkdir,rm,cp} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'..'),out=resolve(here,'public');
let html=await readFile(resolve(root,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
const connector=scripts.find(x=>/\bid=["']google-connector["']/.test(x[1]));
if(!connector)throw Error('Cannot locate the existing Google connector');
let code=connector[2];
function replace(old,value){if(!code.includes(old))throw Error('Connector changed: '+old.slice(0,60));code=code.replace(old,value);}
replace('function abort(){epoch++;','function abort(){window.SieuGoogleBackend?.abort();epoch++;');
replace('function forget(){abort();','function forget(){window.SieuGoogleBackend?.forget();abort();');
replace('function status(profile,clientId){auth=', 'function status(profile,clientId){if(window.SieuGoogleBackend?.enabled)return window.SieuGoogleBackend.status(profile);auth=');
replace('function sdk(){if(window.google', 'function sdk(){if(window.SieuGoogleBackend?.enabled)return window.SieuGoogleBackend.ready;if(window.google');
replace('function connect({profile,clientId,excel=false,resume=false}){', 'function connect({profile,clientId,excel=false,resume=false}){\n if(window.SieuGoogleBackend?.enabled){const ticket=epoch;return window.SieuGoogleBackend.connect({profile,excel}).then(value=>{if(ticket!==epoch)throw aborted();return {...value,epoch:ticket};});}');
replace('async function ensure({profile,clientId,excel=false}){','async function ensure({profile,clientId,excel=false}){if(window.SieuGoogleBackend?.enabled){const ticket=epoch;const value=await window.SieuGoogleBackend.ensure({profile,excel});if(ticket!==epoch)throw aborted();return {...value,epoch:ticket};}');
replace("    const ticket=epoch;if(!publicRead", "    const ticket=epoch;if(!publicRead&&window.SieuGoogleBackend?.enabled){const value=await window.SieuGoogleBackend.request(url,ctx,{binary,source});if(ticket!==epoch)throw aborted();return value;}if(!publicRead");
replace('async function account(ctx){','async function account(ctx){if(window.SieuGoogleBackend?.enabled)return window.SieuGoogleBackend.account(ctx);');
replace('async function disconnect(ctx){','async function disconnect(ctx){if(window.SieuGoogleBackend?.enabled)return window.SieuGoogleBackend.disconnect(ctx);');
replace('  restoreSessions();','  if(!window.SieuGoogleBackend?.enabled)restoreSessions();');
html=html.replace(connector[0],'<script src="/backend-client.js"></script>\n<script '+connector[1]+'>'+code+'</script>');
if(!html.includes('(async()=>{await initDisk();'))throw Error('Application startup changed');
html=html.replace('(async()=>{await initDisk();','(async()=>{await window.SieuGoogleBackend.ready;await initDisk();if(window.SieuGoogleBackend.clientId)db.oauthClientId=window.SieuGoogleBackend.clientId;const signedProfiles=window.SieuGoogleBackend.profiles||[];if(signedProfiles.length&&!signedProfiles.includes(db.session.user)){const signedProfile=signedProfiles.find(p=>db.users.some(u=>u.id===p));if(signedProfile)switchScope("user",signedProfile);}');
html=html.replace(' const cfg=db.warehouseSheetSync[sk];',' const cfg=db.warehouseSheetSync[sk];if(window.SieuGoogleBackend.clientId)cfg.oauthClientId=window.SieuGoogleBackend.clientId;');
html=html.replace('id="sync-oauth-client-id"','id="sync-oauth-client-id" readonly title="Client ID được quản lý trên backend thử nghiệm"');
html=html.replace('Đã kết nối · giữ phiên khi đổi Kho và tải lại tab.','Đã kết nối · tự gia hạn qua backend.');
html=html.replace('Giữ kết nối trong tab này; không đưa token vào Backup.','Quyền gia hạn được mã hóa trên backend; không đưa token vào HTML hoặc Backup.');
// Pilot access controls: remove the downloadable offline bundle from this build.
const downloadLink='<a class="btn" href="./index.html" download="SieuAds-v3.html" data-review-download>Tải HTML</a>';
if(html.split(downloadLink).length!==2)throw Error('Pilot HTML download hook changed');
html=html.replace(downloadLink,'<button type="button" class="btn" data-pilot-logout>Đăng xuất</button><span id="pilot-logout-status" role="status" aria-live="polite"></span>');
// Isolated CRM input adapter: root index and all existing report rules stay untouched.
const crmAddon=await readFile(resolve(here,'crm-api-panel.js'),'utf8')+'\n'+await readFile(resolve(here,'crm-mess-pages.js'),'utf8');
function crmReplace(old,value){if(html.split(old).length!==2)throw Error('CRM hook changed or ambiguous: '+old.slice(0,80));html=html.replace(old,value);}
const reportStart=html.indexOf('function reportView(){');
const crmCardStart=html.indexOf("${card('2. Nguồn CRM',",reportStart);
const crmCardEnd=html.indexOf("${card('3. Link bài viết',",crmCardStart);
if(reportStart<0||crmCardStart<0||crmCardEnd<0)throw Error('CRM source card not found');
html=html.slice(0,crmCardStart)+'${crmApiSourceCard(d)}'+html.slice(crmCardEnd);
crmReplace('<div class="report-inputs">','<div id="crm-api-report-inputs" class="report-inputs crm-api-report-inputs">');
crmReplace("a=C.parseDelimitedMatrix(r.crmPaste,'\\t');if(!a.length)return[];", "a=C.parseDelimitedMatrix(crmApiInputText(r),'\\t');if(!a.length)return[];");
crmReplace('function switchScope(type,value){sheetScopeEpoch++;', 'function switchScope(type,value){crmApiInvalidate();sheetScopeEpoch++;');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))", crmAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
crmReplace('</head>','<link rel="stylesheet" href="/crm-api-panel.css?v=personnel-v2-download-v1"><link rel="stylesheet" href="/crm-mess-pages.css?v=1"></head>');
// Scoped feedback for existing export/copy operations and source tabs only.
const controlsAddon=await readFile(resolve(here,'pilot-controls.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",controlsAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
crmReplace('await navigator.clipboard.write([new ClipboardItem','await pilotFeedbackClipboardWrite([new ClipboardItem');
crmReplace('</head>','<link rel="stylesheet" href="/pilot-controls.css?v=1"></head>');
// Remaining bounded input presentation: preserve the original app/CRM behavior underneath.
const inputsAddon=await readFile(resolve(here,'pilot-inputs.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",inputsAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
crmReplace('</head>','<link rel="stylesheet" href="/pilot-inputs.css?v=1"></head>');
const huyenMessPolicy=await readFile(resolve(here,'huyen-mess-template.json'),'utf8');
const huyenMessAddon=await readFile(resolve(here,'pilot-huyen-mess-config.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",'const PILOT_HUYEN_MESS_TARGET='+JSON.stringify(JSON.parse(huyenMessPolicy))+';\n'+huyenMessAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
crmReplace('applyBundledConfigFixes()+repairLegacySourceScopes()','applyBundledConfigFixes()+repairLegacySourceScopes()+pilotRepairHuyenMessConfig()');
const myCdAddon=await readFile(resolve(here,'pilot-my-cd-config.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",myCdAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
crmReplace('applyBundledConfigFixes()+repairLegacySourceScopes()','applyBundledConfigFixes()+repairLegacySourceScopes()+pilotRepairMyCdWebsiteConfig()');
const routingAddon=await readFile(resolve(here,'pilot-page-routing.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",routingAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
const pagesAddon=await readFile(resolve(here,'pilot-pages.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",pagesAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
crmReplace('</head>','<link rel="stylesheet" href="/pilot-pages.css?v=1"></head>');
// MESS welcome presets remain separate from Title and existing export templates.
const messWelcomeAddon=await readFile(resolve(here,'mess-welcome.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",messWelcomeAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
// Initialize after all prior one-time configuration repairs, including Huyen's.
crmReplace('+pilotRepairHuyenMessConfig();', '+pilotRepairHuyenMessConfig()+messWelcomeInitAll();');
crmReplace('</head>','<link rel="stylesheet" href="/mess-welcome.css?v=1"></head>');
// My explicitly approved website/pixel/registration settings for ADS and Scale.
const myCdExportAddon=await readFile(resolve(here,'pilot-my-cd-export.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",myCdExportAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
crmReplace('+pilotRepairMyCdWebsiteConfig()', '+pilotRepairMyCdWebsiteConfig()+pilotRepairMyCdWebsiteExportsV2()');
// Share the existing Scale source and XLSX actions with the MESS campaign mode.
const messCampaignScaleAddon=await readFile(resolve(here,'pilot-scale-mess-campaign.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",messCampaignScaleAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
crmReplace("case 'clear-scale':checkpoint('Trước xóa nguồn Scale');ws.scaleSources=[];ws.scaleRequests={};break;",
  "case 'mess-scale-mode':if(db.session.channel==='MESS'){ws.messScaleMode=a.mode==='campaign'?'campaign':'group';ui.scaleQuery='';}break;\n"+
  "case 'mess-campaign-scale-all':if(db.session.channel==='MESS'&&ws.messScaleMode==='campaign')pilotSetMessCampaignCounts(ws);break;\n"+
  "case 'parse-mess-campaign-requests':if(db.session.channel==='MESS'&&ws.messScaleMode==='campaign')ws.messCampaignRequests={...ws.messCampaignRequests,...pilotParseMessCampaignRequests($('#campaign-scale-requests-paste').value)};break;\n"+
  "case 'dismiss-missing-scale':pilotDismissMissingScaleRequests(ws);break;\n"+
  "case 'clear-scale':checkpoint('Trước xóa nguồn Scale');ws.scaleSources=[];ws.scaleRequests={};if(db.session.channel==='MESS')ws.messCampaignRequests={};break;");
crmReplace("const integrity=db.session.channel==='CD'?C.validateScaleCdOutputAgainstSources",
  "const integrity=b.campaignMode?pilotValidateMessCampaignScale(b,rows):db.session.channel==='CD'?C.validateScaleCdOutputAgainstSources");
crmReplace("C.validateScaleMessOutputAgainstSources(b.source,b.requests,rows);if(integrity.length)",
  "pilotValidateMessGroupScale(b,rows);if(integrity.length)");
crmReplace("if(el.dataset.root){updateBinding(el);if(!el.closest('#modal')){const path=el.dataset.path?decode(el.dataset.path):[];",
  "if(el.dataset.root){updateBinding(el);if(!el.closest('#modal')){const path=el.dataset.path?decode(el.dataset.path):[];pilotRefreshMessScaleSummary(path);");
const scaleViewStart=html.indexOf('function scaleView(){');
const scaleViewEnd=html.indexOf('function reportPreviewCell(',scaleViewStart);
if(scaleViewStart<0||scaleViewEnd<0)throw Error('Scale view hook not found');
let scaleView=html.slice(scaleViewStart,scaleViewEnd);
function scaleViewReplace(old,replacement){
  if(scaleView.split(old).length!==2)throw Error('Scale view hook changed: '+old);
  scaleView=scaleView.replace(old,()=>replacement);
}
scaleViewReplace("`${btn('export-build','↓ Xuất Scale XLSX'","`${pilotMessScaleModes()}${btn('export-build','↓ Xuất Scale XLSX'");
scaleViewReplace(":'Giữ Campaign · nhân Ad Set và Ad · kiểm tra trùng và ngân sách.'",":b.campaignMode?'Nhân toàn bộ nhóm và quảng cáo có trong nguồn.':'Giữ Campaign · nhân Ad Set và Ad · kiểm tra trùng và ngân sách.'");
scaleViewReplace("${card('2. Số lượng Scale',","${b.campaignMode?pilotMessCampaignRequestCard(b,ws):card('2. Số lượng Scale',");
scaleViewReplace('`<div class="table-tools">','`${pilotMessScaleStatusControl(ws)}<div class="table-tools">');
scaleViewReplace("</div>${b.errors.length?folded('⚠ Kiểm tra Scale'","</div>${b.totals?pilotMessScaleSummary(b):''}${b.errors.length?folded('⚠ Kiểm tra Scale'");
scaleViewReplace("b.errors.map(x=>msg(x,'error')).join(''),true)","pilotMissingScaleRequestAction(ws)+b.errors.map(x=>msg(x,'error')).join(''),true)");
html=html.slice(0,scaleViewStart)+scaleView+html.slice(scaleViewEnd);
const huyenTargetingPolicy=JSON.parse(await readFile(resolve(here,'huyen-mess-targeting.json'),'utf8'));
const huyenTargetingAddon=await readFile(resolve(here,'pilot-huyen-mess-targeting.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",'const PILOT_HUYEN_MESS_TARGETING='+JSON.stringify(huyenTargetingPolicy)+';\n'+huyenTargetingAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
crmReplace('+messWelcomeInitAll();', '+messWelcomeInitAll()+pilotRepairHuyenMessTargeting();');
// Tho GS MESS setup is independent of his existing THCS and MOET settings.
html=html.replace(/\buser\(\)\.config\b/g,'pilotScopedConfig()');
html=html.replace(/\buser\(\)\.(masterDraft|master)\b/g,'pilotScopedConfigOwner().$1');
// Route only existing configuration actions, never migrations or profile identity.
html=html.replace(/^case [^\n]+/gm,line=>line.replace(/\bu\.(configHistory|config|draft|masterDraft|master)\b/g,'pilotScopedConfigOwner().$1'));
crmReplace('(u.configHistory||[])','(pilotScopedConfigOwner().configHistory||[])');
html=html.replace(/fingerprint\(u\.config\)/g,'fingerprint(pilotScopedConfig())');
const thoGsAddon=await readFile(resolve(here,'pilot-tho-gs.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",thoGsAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
crmReplace('+pilotRepairHuyenMessTargeting();', '+pilotRepairHuyenMessTargeting()+pilotInitThoGs()+pilotSetupThoThreeSubjectsPage();');
// Config reads and drafts resolve by scope; raw profiles remain backup-safe objects.
crmReplace('function configDraft(){return user().draft??=clone(pilotScopedConfig());}', 'function configDraft(){const setup=pilotThoGsSetup();return setup?(setup.draft??=clone(setup.config)):(user().draft??=clone(pilotScopedConfig()));}');
crmReplace("workflow:user().workflowDrafts[db.session.channel]??=clone(user().workflows[db.session.channel]||C[db.session.channel==='CD'?'DEFAULT_OPS_WORKFLOW_CD':'DEFAULT_OPS_WORKFLOW_MESS'])", "workflow:pilotScopedWorkflowDraft()");
crmReplace("if(['Mynnh','Huyenbtt'].includes(user().id)&&((wh().id==='tieu-hoc'&&db.session.channel==='CD')||(wh().id==='gia-su-toan-khtn'&&db.session.channel==='MESS')))o.companyPage", "if(profilePageRoutingEnabled())o.companyPage");
crmReplace("function profilePageRoutingEnabled(){return ['Mynnh','Huyenbtt'].includes(user().id)", "function profilePageRoutingEnabled(){return pilotThoGsSetup()||['Mynnh','Huyenbtt'].includes(user().id)");
crmReplace("user().workflows?.MESS?.dailyBudget", "pilotScopedWorkflow()?.dailyBudget");
crmReplace("user().workflows.MESS?.startTime", "pilotScopedWorkflow()?.startTime");
crmReplace("$('#scope-label').textContent=u.config.nameCode+", "$('#scope-label').textContent=pilotScopedConfig().nameCode+");
// Approved Tho GS MESS welcomes: exact per-row Page type, isolated from other profiles.
const thoWelcomePolicy=JSON.parse(await readFile(resolve(here,'tho-gs-welcome-policy.json'),'utf8'));
const thoWelcomeAddon=await readFile(resolve(here,'pilot-tho-gs-welcome.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",'const PILOT_THO_GS_WELCOME_POLICY='+JSON.stringify(thoWelcomePolicy)+';\n'+thoWelcomeAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
const thoScaleWelcomeAddon=await readFile(resolve(here,'pilot-tho-gs-scale-welcome.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",thoScaleWelcomeAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
// The latest approved two-Page configuration supersedes the old three-Page cleanup.
const thoApprovedConfigAddon=await readFile(resolve(here,'pilot-tho-gs-approved-config.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",thoApprovedConfigAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
crmReplace('+pilotSetupThoThreeSubjectsPage();', '+pilotSetupThoThreeSubjectsPage()+pilotInitThoGsTypeWelcome()+pilotApplyThoGsApprovedConfig();');
// Huyen's custom GS TV template uses an ad-set budget and no bidding columns.
const huyenGsTvBudgetAddon=await readFile(resolve(here,'pilot-huyen-gstv-budget.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",huyenGsTvBudgetAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
crmReplace('+pilotApplyThoGsApprovedConfig();','+pilotApplyThoGsApprovedConfig()+pilotRepairHuyenGsTvBudget();');
const huyenGsTvStrategyAddon=await readFile(resolve(here,'pilot-huyen-gstv-strategy.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",huyenGsTvStrategyAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
crmReplace('+pilotRepairHuyenGsTvBudget();','+pilotRepairHuyenGsTvBudget()+pilotRepairHuyenGsTvNormalStrategy();');
const thoPageSaveAddon=await readFile(resolve(here,'pilot-tho-gs-page-save.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",thoPageSaveAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
// Durable CRM/Meta merge pairs: clearing a report cannot clear configuration.
const savedMergesAddon=await readFile(resolve(here,'pilot-saved-merges.js'),'utf8');
crmReplace("document.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))",savedMergesAddon+"\ndocument.addEventListener('click',e=>{if(!e.target.closest('details.inline-menu'))");
const reportFactory=html.match(/^function report\(\)\{return (db\.reports\[key\(db\.session\.user,db\.session\.channel\)\]\?\?=.*);\}$/m)?.[0];
if(!reportFactory)throw Error('Saved merge report factory changed');
crmReplace(reportFactory,reportFactory.replace('key(db.session.user,db.session.channel)','pilotSavedMergeKey()').replace('return db.reports','const r=db.reports').replace(/;\}$/, ';return pilotBindSavedMerges(r);}'));
crmReplace('r.mappings={...r.mappings,...Object.fromEntries(m.pairs.map(p=>[p.crm,p.meta]))};','pilotSetSavedMerges(r,{...r.mappings,...Object.fromEntries(m.pairs.map(p=>[p.crm,p.meta]))});');
crmReplace('r.mappings=before;reportCache=null;', 'pilotSetSavedMerges(r,before);reportCache=null;');
crmReplace('db.reports[key(u.id,p.channel)]=clone(p.report);', 'pilotRestoreReportWithMerges(p.report);');
crmReplace('db.reports[key(u.id,db.session.channel)]=clone(c.report);', 'pilotRestoreReportWithMerges(c.report);');
crmReplace('db.reports[key(user().id,db.session.channel)]=clone(data.data);', 'pilotRestoreReportWithMerges(data.data);');
crmReplace('db.reports[key(u.id,db.session.channel)]=undefined','delete db.reports[pilotSavedMergeKey()]');
for(const prefix of ['x.scope===','s.scope===',"scope:kind==='report'?"]){
  crmReplace(prefix+'key(user().id,db.session.channel)',prefix+'pilotSavedMergeKey()');
}
html=html.replaceAll('p.scope===key(user().id,db.session.channel)','p.scope===pilotSavedMergeKey()');
crmReplace("scope:key(u.id,db.session.channel),sheet:0","scope:pilotSavedMergeKey(),sheet:0");

// Preserve links of other MESS warehouses across clear, undo and backup.
crmReplace("report:clone(report())","report:clone(pilotReportSnapshot())");
crmReplace("case 'clear-report':checkpoint('Trước xóa phiên báo cáo');",
  "case 'clear-report':checkpoint('Trước xóa phiên báo cáo');if(db.session.channel==='MESS'&&db.messPostLinks)delete db.messPostLinks[scopeKey()];");
crmReplace("namedBackup('SIEUADS_REPORT_SESSION',{channel:db.session.channel,data:r})",
  "namedBackup('SIEUADS_REPORT_SESSION',{channel:db.session.channel,data:pilotReportSnapshot()})");
crmReplace("case 'clear-report-links':r.links='';","case 'mess-old-review':return pilotReviewOld();\ncase 'mess-old-copy':return pilotCopyOld();\ncase 'mess-link-archive':return pilotShowMessLinkArchive();\ncase 'clear-report-links':r.links='';");
crmReplace("${btn('pull-daily-links','Lấy từ Daily',{},'soft-indigo')}","${pilotMessArchiveButton()}${btn('pull-daily-links','Lấy từ Daily',{},'soft-indigo')}");
// Daily MESS reuses the existing Daily permalink input and bulk-copy action.
// No new mapping, storage, report or export behavior is introduced.
crmReplace("daily-inputs daily-catalog-only ${isMess?'':'daily-links-split'}", 'daily-inputs daily-catalog-only daily-links-split');
crmReplace("${isMess?'':card('2. Link bài viết · Ad Name | Permalink',", "${card('2. Link bài viết · Ad Name | Permalink',");
crmReplace("${isMess?'':btn('copy-posts',`Copy Link (${rows.filter(x=>x.selected&&x.postPermalink).length}/${selected})`,{},'outline-strong')}", "${btn('copy-posts',`Copy Link (${rows.filter(x=>x.selected&&x.postPermalink).length}/${selected})`,{},'outline-strong')}");
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
// Pilot-only presentation changes, applied after the existing business transformations.
// Fail the build on missing or ambiguous anchors instead of silently dropping a control.
const logo = html.match(/<div class="brand-mark"><img src="data:image\/png;base64,([A-Za-z0-9+/=]+)/)?.[1];
if (!logo) throw new Error('Pilot brand image missing');
const uxEdits = JSON.parse((await readFile(resolve(here,'pilot-workspace-edits.json'),'utf8')).replaceAll('__PILOT_LOGO_DATA__', logo));
for (const [index, [anchor, replacement]] of uxEdits.entries()) {
  const start = html.indexOf(anchor);
  if (start < 0 || html.indexOf(anchor, start + 1) !== -1) throw new Error('Review pilot UI anchor ' + index);
  html = html.slice(0,start) + replacement + html.slice(start+anchor.length);
}
// Replace the old MESS-only sizing with the shared Daily and preview controls.
const workspaceFields=await readFile(resolve(here,'pilot-workspace-fields.js'),'utf8');
crmReplace(`function fitMessCampaignName(el){
  if(!el?.matches('.build-output-mess .campaign-name-input'))return;
  el.style.height='auto';
  el.style.height=Math.max(88,el.scrollHeight+2)+'px';
}
function fitMessCampaignNames(){document.querySelectorAll('.build-output-mess .campaign-name-input').forEach(fitMessCampaignName);}
window.addEventListener('resize',fitMessCampaignNames);`, () => workspaceFields);
crmReplace("restoreFolds();fitMessCampaignNames();queueMicrotask(uxRefresh7);uxLines(document.querySelector('.daily-paste-box textarea'));",
           "restoreFolds();pilotFitVisibleFields();queueMicrotask(uxRefresh7);");
crmReplace('  fitMessCampaignName(el);', '');
crmReplace("valMount.innerHTML=b.errors.length?folded('⚠ Cần kiểm tra '+b.errors.length+' lỗi',b.errors.map(x=>msg(x,'error')).join(''),true):msg('✓ Sẵn sàng xuất. Media cài sẵn theo loại; có thể sửa riêng từng dòng.','success');",
           "pilotRefreshBuildFields(valMount,b,el,path);");
// Retain the existing notices, traces and confirmation actions; move only their container.
function pilotReviewPanel(d, actions, notices) {
  const errors = d.pre.errors.length, pending = d.gating.length;
  const crmOnly = d.warnings.filter(w => w.code === 'CRM_ONLY').length;
  const other = d.warnings.length - crmOnly;
  const state = errors ? 'error' : pending ? 'pending' : 'ready';
  const labels = [
    errors && errors + ' lỗi cần xử lý',
    pending && pending + ' mục cần xác nhận',
    !errors && !pending && 'Hợp lệ',
    crmOnly && crmOnly + ' ghi chú CRM-only',
    other && other + ' ghi chú khác'
  ].filter(Boolean);
  const title = '<strong>Kiểm tra & đối soát</strong> · <span>' + labels.shift() + '</span>' +
    (labels.length ? ' <small>· ' + labels.join(' · ') + '</small>' : '');
  if (!errors && !d.warnings.length) return '<div class="pilot-review" data-state="ready">' + title + '</div>';
  return '<details class="fold pilot-review" data-fold-key="review-' + d.mode + '" data-state="' + state +
    '"><summary>' + title + '</summary>' + actions +
    '<div class="review-list" tabindex="0" role="region" aria-label="Chi tiết đối soát">' + notices + '</div></details>';
}
const reportAt = html.indexOf('function reportView(){');
const outputAt = html.indexOf('<div class="compact-output"><div class="table-tools">',reportAt);
const checkAt = html.indexOf("${d.pre.errors.length||d.warnings.length?folded(",outputAt);
const actionsAt = html.indexOf('`<div class="actions warning-actions">',checkAt);
const noticesAt = html.indexOf('+d.pre.errors.map(',actionsAt);
const endCheck = html.indexOf(",!!d.pre.errors.length):''}",noticesAt);
const settingsAt = html.indexOf("${folded('⚙️ Mẫu công thức",endCheck);
if (!(reportAt>=0 && reportAt<outputAt && outputAt<checkAt && checkAt<actionsAt && actionsAt<noticesAt &&
      noticesAt<endCheck && endCheck<settingsAt && settingsAt<html.indexOf('\n',reportAt))) throw Error('Review Pilot report anchors');
html = html.slice(0,reportAt) + pilotReviewPanel.toString() + '\n' + html.slice(reportAt,outputAt) +
  '${pilotReviewPanel(d,' + html.slice(actionsAt,noticesAt) + ',' + html.slice(noticesAt+1,endCheck) + ')}' +
  html.slice(outputAt,checkAt) + html.slice(settingsAt);
crmReplace("d.pre.errors.length?'bad':'good'}\">${d.pre.errors.length?d.pre.errors.length+' LỖI':'SẴN SÀNG XUẤT'", "d.pre.errors.length?'bad':d.gating.length?'warn':'good'}\">${d.pre.errors.length?d.pre.errors.length+' LỖI':d.gating.length?'CHỜ XÁC NHẬN':'SẴN SÀNG XUẤT'");
// Keep the review in sync when manual paste updates only the report output.
crmReplace('  tmp.innerHTML=reportView();', `  tmp.innerHTML=reportView();
  const previousReview=document.querySelector('#content > .pilot-review');
  const updatedReview=tmp.content.querySelector('.pilot-review');
  if(previousReview && updatedReview){
    if(previousReview.open && updatedReview.matches('details'))updatedReview.open=true;
    previousReview.replaceWith(updatedReview);
  }`);
// Close only after the existing action has rendered the confirmed report.
crmReplace('}save();render();}\nfunction reportValues(', `}save();render();
if(action==='ack'||action==='ack-all'){
  const review=document.querySelector('#content details.pilot-review[open][data-state="ready"]');
  if(review){
    review.open=false;
    review.querySelector('summary').focus({preventScroll:true});
  }
}
}
function reportValues(`);
const workspaceScript = await readFile(resolve(here,'pilot-workspace.js'),'utf8');
html = html.replace('</body>', () => '<script>' + workspaceScript + '</script></body>');
for (const asset of ['pilot-typography.css','pilot-workspace.css']) {
  await copyFile(resolve(here,asset),resolve(out,asset));
}
html=install95(html,await readFile(resolve(here,'pilot95.js'),'utf8'));
await copyFile(resolve(here,'pilot95.css'),resolve(out,'pilot95.css'));
crmReplace("function parsePosts(text){return C.parseSuperReportLinkPaste(text,'Link Daily').rows.map", "function parsePosts(text){return C.parseSuperReportLinkPaste(text,'Link Daily').rows.filter(x=>intakePost(x.permalink)).map");
for(const channel of ['MESS','CĐ']){
  const read="C.parseSuperReportLinkPaste(r.links,'Link "+(channel==='MESS'?'MESS':'bài CĐ')+"').rows";
  crmReplace(read,read+'.filter(x=>intakePost(x.permalink))');
}
const intakeFiles=['pilot-intake.js','pilot-link-review.js','pilot-crm-review.js','pilot-meta-review.js','pilot-report-safety.js'];
const intakeCode=(await Promise.all(intakeFiles.map(file=>readFile(resolve(here,file),'utf8')))).join('\n');
crmReplace('const sheets=await readMatrices(file);',"const sheets=await readMatrices(file,kind==='crm'||kind==='report'?'dates':kind==='links'||kind==='report-links');");
crmReplace('async function readMatrices(file){','async function readMatrices(file,readPosts=false){');
crmReplace("workerCall('parse',{name:file.name,buffer}", "workerCall('parse',{name:file.name,buffer,readPosts}");
crmReplace('const {name,buffer}=e.data;', 'const {name,buffer,readPosts}=e.data;');
crmReplace('ws=>matrixFromSheet(ws)','ws=>matrixFromSheet(ws,readPosts)');
crmReplace('function matrixFromSheet(ws){','function matrixFromSheet(ws,readPosts=false){');
for(const [anchor,change] of [
  ['const matrix=[],formulaCells=[];', 'const matrix=[],formulaCells=[],postTargets={};'],
  ['const c=ws.getRow(i).getCell(j),v=c.value;',String.raw`const c=ws.getRow(i).getCell(j),v=c.value;
    if(readPosts==='dates'){
      const date=v?.result??v;
      if(date instanceof Date&&Number.isFinite(date.getTime())){row.push(date.toISOString().slice(0,10));continue;}
    }
    if(readPosts===true&&v&&typeof v==='object'){
      const literal=/^\s*=?\s*HYPERLINK\s*\(\s*"([^"]+)"\s*(?:[,;]\s*"((?:""|[^"])*)"\s*)?\)\s*$/i.exec(v.formula||'');
      const target=v.hyperlink||literal?.[1];
      if(literal?.[2]&&v.result==null)v.text=literal[2].replace(/""/g,'"');
      if(target)postTargets[(i-1)+':'+(j-1)]=target;
    }`],
  ['return{name:ws.name,matrix,formulaCells};','return{name:ws.name,matrix,formulaCells,...(readPosts===true?{postTargets}:{})};']
]){
  if(html.split(anchor).length!==3)throw Error('Pilot Excel readers changed: '+anchor);
  html=html.replaceAll(anchor,()=>change);
}
crmReplace("case 'discard-import':{const i=pendingImports.findIndex(p=>p.id===a.id);if(i>=0)pendingImports.splice(i,1);closeModal();break;}", "case 'discard-import':{const i=pendingImports.findIndex(p=>p.id===a.id);if(i>=0)pendingImports.splice(i,1);closeModal();const next=pendingImports.find(x=>x.token===capture());if(next)openImport(next);break;}");
crmReplace('function openImport(p){',()=>intakeCode+'\nfunction openImport(p){');
crmReplace('const sheet=p.sheets[p.sheet],mat=sheet.matrix;', 'if(intakeKind(p))return intakePreview(p);const sheet=p.sheets[p.sheet],mat=sheet.matrix;');
const linkImport=html.match(/}else if\(p.kind==='crm'\)\{.*?(?=}else if\(p.kind==='schema')/)?.[0];
if(!linkImport)throw Error('Link confirmation hook changed');
crmReplace(linkImport,"}else if(intakeKind(p)){intakeCommit(p);");
crmReplace("notice('Đã nhập '+p.name,'success');const next=", "intakeDone(p);const next=");
crmReplace("if(el.id==='import-sheet'||el.id==='import-header'){", "if((el.dataset.intakeCol||el.dataset.intakeChoice||el.id==='import-sheet'||el.id==='import-header')&&intakeChange(el))return;if(el.id==='import-sheet'||el.id==='import-header'){");
const pull=html.match(/^case 'pull-daily-links':.*$/m)?.[0];
if(!pull)throw Error('Daily action hook changed');
crmReplace(pull,"case 'pull-daily-links':return intakeDaily();\ncase 'intake-undo':return intakeRevert(a);");
crmReplace("${pilotMessArchiveButton()}","${pilotMessArchiveButton()}<select id=\"intake-daily\" aria-label=\"Nguồn Daily\"><option value=\"selected\">Đã tích</option><option value=\"all\">Tất cả</option></select>");
crmReplace('...dailyWithPermalinks.filter(x=>x.postPermalink).map', '...dailyWithPermalinks.filter(x=>x.postPermalink&&!pastedTargets.has(resolveDailyLinkTarget(x))).map');
crmReplace("const linkRows=mode==='cd'?", "const pastedTargets=new Set(resolveCdReportLinkRows(pastedCdRows,metaCdTargets,daily.map(dailyTargetCode).filter(Boolean)).map(x=>cdLinkCode(x.rawName)));const linkRows=mode==='cd'?");
crmReplace("a=C.parseDelimitedMatrix(crmApiInputText(r),'\\t');if(!a.length)return[];", "input=crmApiInputText(r),manual=crmApiState().source!=='api'&&input.trim()?crmStored(input):null,a=C.parseDelimitedMatrix(manual?(manual.error?'':crmCanonical(manual.rows)):input,'\\t');if(!a.length||manual?.error)return[];");
crmReplace("const warnings=[...pre.warnings,...extra", "crmManualCheck(r,pre);const warnings=[...pre.warnings,...extra");
crmReplace("case 'intake-undo':", "case 'intake-review-crm':return intakeQueue('crm','CRM hiện tại',C.parseDelimitedMatrix(r.crmPaste,'\\t'));\ncase 'intake-undo':");
crmReplace('placeholder="Paste trực tiếp bảng CRM…"\')}', 'placeholder="Paste trực tiếp bảng CRM…"\')}\x24{report().crmPaste?btn("intake-review-crm","Kiểm tra cột"):""}');
// Cancel stale work before replacing the database or changing report context.
crmReplace('db=incoming;db.revision=storeRev;', 'crmApiInvalidate();importCancel++;pendingImports.length=0;intakeUndo=null;clearTimeout(compactRefresh);db=incoming;db.revision=storeRev;');
crmReplace("case 'clear-report':checkpoint(", "case 'clear-report':crmApiInvalidate();clearTimeout(compactRefresh);intakeClearPending();checkpoint(");
crmReplace("case 'clear-report-links':r.links='';","case 'clear-report-links':p95Point('Trước xóa link báo cáo');r.dailyGeneratedLinks=[];r.links='';");
crmReplace("case 'clear-daily-posts':ws.posts='';", "case 'clear-daily-posts':p95Point('Trước xóa link Daily');ws.posts='';");
crmReplace("ui.query='';closeModal();save();render();if(old!==scopeKey())", "ui.query='';if(old!==scopeKey())ui.reportQuery='';closeModal();save();render();if(old!==scopeKey())");
crmReplace("guard(p.token);if(p.replaceSourceName)", "guard(p.token);if(!pendingImports.includes(p))throw Error('Đã hủy nhập Meta.');if(p.replaceSourceName)");
crmReplace("set(resolveRoot(el.dataset.root),path,value);","if(el.dataset.root==='report'&&path[0]==='crmPaste'&&report().crmPaste!==value)delete report().crmBatches;set(resolveRoot(el.dataset.root),path,value);");
html=installSafety(html);
await writeFile(resolve(out,'index.html'),html);
await copyFile(resolve(here,'backend-client.js'),resolve(out,'backend-client.js'));
await copyFile(resolve(here,'crm-api-panel.css'),resolve(out,'crm-api-panel.css'));
await copyFile(resolve(here,'crm-mess-pages.css'),resolve(out,'crm-mess-pages.css'));
await copyFile(resolve(here,'pilot-controls.css'),resolve(out,'pilot-controls.css'));
await copyFile(resolve(here,'pilot-inputs.css'),resolve(out,'pilot-inputs.css'));
await copyFile(resolve(here,'pilot-pages.css'),resolve(out,'pilot-pages.css'));
await copyFile(resolve(here,'mess-welcome.css'),resolve(out,'mess-welcome.css'));
await copyFile(resolve(here,'LUCIAN-LICENSE.txt'),resolve(out,'LUCIAN-LICENSE.txt'));
for(const asset of ['excel-preview-worker.js','vendor-exceljs-4.4.0.min.js','EXCELJS-LICENSE.txt'])await copyFile(resolve(root,asset),resolve(out,asset));
await cp(resolve(here,'pages'),out,{recursive:true});
console.log('Prepared isolated OAuth pilot; original index.html unchanged.');


