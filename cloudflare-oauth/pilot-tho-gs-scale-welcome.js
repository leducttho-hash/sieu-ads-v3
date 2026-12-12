// Meta template names are Page-specific. The Build Ads policy owns the message text.
const thoGsMetaWelcomeNames = {
  '728323133706364': {
    three:['Gộp môn P'],
    one:['1 kèm 1 toán'],
    'math-science-one':['1 kèm 1 combo P']
  },
  '107782810582724': {
    one:['TOÁN 1 KÈM 1'],
    math:['Mess tiềm năng 20.6','Mess tiềm năng mới Tháng 2.2026']
  },
  '621803714346488': {three:['chung 3 môn']}
};

function thoGsMetaWelcomeSignature(greeting, buttons) {
  const normalize = value => String(value).normalize('NFC').toLowerCase().replace(/[–—]/g,'-').replace(/\s+/g,' ').trim();
  return JSON.stringify([
    normalize(greeting).replace(/(\{\{user_first_name\}\})\s*[!,]?\s*/g,'$1 '),
    buttons.map(normalize)
  ]);
}

function thoGsMetaWelcomeMatch(pageId, raw) {
  let fields;
  try { fields = thoGsWelcomeText(raw); }
  catch { return []; }
  const signature = thoGsMetaWelcomeSignature(fields.greeting,fields.buttons);
  const preset = PILOT_THO_GS_WELCOME_POLICY.presets.find(preset =>
    signature === thoGsMetaWelcomeSignature(preset.greeting,preset.buttons));
  return preset ? thoGsMetaWelcomeNames[pageId]?.[preset.key] || [] : [];
}

const thoGsScalePageId = row => String(row['Link Object ID'] ?? '').trim().replace(/^o:/i,'');
function thoGsScaleWelcomeEvidenceKey(row) {
  const pageId = thoGsScalePageId(row);
  const campaign = String(row['Campaign ID'] ?? '').trim();
  const post = String(row.Permalink ?? '').trim();
  const ad = String(row['Ad Name'] ?? '').trim().replace(/(?:\s+-\s+SCALE\s+\d+)+$/i,'');
  return pageId && campaign && post && ad ? JSON.stringify([pageId,campaign,post,ad]) : '';
}

function thoGsScaleWelcomeGuide(result, sourceRows) {
  if (!result.canExport || !thoGsTypeWelcomeState()) return result;
  const indexed = new Map();
  for (const row of sourceRows) {
    const key = thoGsScaleWelcomeEvidenceKey(row);
    const raw = row['Page Welcome Message'];
    if (!key || !raw) continue;
    const rawValues = indexed.get(key) || new Set();
    rawValues.add(raw);
    indexed.set(key,rawValues);
  }

  const sources = result.campaignMode
    ? result.entries.map(entry=>entry.source)
    : result.requests.flatMap(request=>Array(request.count).fill(result.source.rowsByAdId.get(request.adId)[0]));
  const guide = new Map(), activePages = registry().pages;
  for (const row of sources) {
    const pageId = thoGsScalePageId(row);
    const pageName = activePages.find(page=>String(page.pageId)===pageId)?.name || pageId || 'Chưa xác định Page';
    const exact = row['Page Welcome Message'];
    const possible = indexed.get(thoGsScaleWelcomeEvidenceKey(row));
    const related = possible?.size===1 ? [...possible][0] : '';
    const raw = exact || related;
    const names = thoGsMetaWelcomeMatch(pageId,raw);
    const status = exact ? 'source' : related ? 'related' : 'missing';
    const key = JSON.stringify([pageId,names,status]);
    if (!guide.has(key)) guide.set(key,{pageName,names,status,count:0,ads:new Map()});
    const entry = guide.get(key);
    const adName = String(row['Ad Name'] ?? '');
    const adId = String(row['Ad ID'] ?? '').replace(/^a:/i,'');
    entry.count++;
    entry.ads.set(adId || adName,{adName,adId});

  }
  return {...result,welcomeGuide:[...guide.values()].map(entry=>({...entry,ads:[...entry.ads.values()]}))};
}

function thoGsScaleWelcomeGuideView(guide) {
  if (!guide?.length) return '';
  const details = guide.map(({count,pageName,names,status,ads})=>{
    let message = names.length===1 ? names[0] : names.length ? names.join(' / ')+' · kiểm tra câu trả lời' : 'Chưa xác minh mẫu Meta';
    if (status==='related') message += ' · đối chiếu với QC gốc cùng bài viết';
    if (status==='missing') message += ' · nguồn thiếu lời chào';
    const originals = ads.map(({adName,adId})=>`<li>${esc(adName)}${adId?' · '+esc(adId):''}</li>`).join('');
    return `<li>${count} QC · ${esc(pageName)} · <strong>${esc(message)}</strong>
      <details><summary>Quảng cáo nguồn (${ads.length})</summary><ul>${originals}</ul></details></li>`;
  }).join('');
  return `<details><summary>Mẫu tin nhắn cần chọn trên Meta</summary><ul>${details}</ul><p class="muted">Kiểm tra mẫu đã lưu sau khi nhập XLSX vào Meta.</p></details>`;
}

const thoGsWelcomeViewBeforeMetaNames = messWelcomeView;
messWelcomeView = function() {
  const view = thoGsWelcomeViewBeforeMetaNames();
  if (!thoGsTypeWelcomeState()) return view;
  const reg = registry(), rows = [];
  for (const page of reg.pages.filter(page=>page.isActive)) {
    const ids = C.registryPageTypeIds(page);
    for (const type of reg.pageTypes.filter(type=>type.isActive&&ids.includes(type.typeId))) {
      let names = [];
      try {
        const result = thoGsWelcomeResolve({pageSelection:{pageId:page.pageId,pageTypeId:type.typeId}});
        names = thoGsMetaWelcomeMatch(String(page.pageId),result.raw);
      } catch {}
      const label = names.length>1 ? names.join(' / ')+' · đối chiếu câu trả lời' : names[0] || 'Chưa xác minh';
      rows.push(`<tr><td>${esc(page.name)}</td><td>${esc(type.name)}</td><td>${esc(label)}</td></tr>`);
    }
  }
  return view+card('Tên mẫu đã lưu trên Meta',`<div class="table-wrap"><table><thead><tr><th>Page</th><th>Loại Page</th><th>Mẫu Meta</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`);
};
