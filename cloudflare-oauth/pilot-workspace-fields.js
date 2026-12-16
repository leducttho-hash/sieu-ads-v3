// The plan determines both editor heights. Folding is a per-workspace view choice.
const pilotFoldedPlans = new Set();
function uxLines(input) {
  const pair = input?.closest('.daily-inputs');
  if (!pair) return;
  const gutter = pair.querySelector('.ux-lines');
  const toggle = pair.querySelector('[data-fold-plan]');
  const count = input.value.split('\n').length;
  if (count <= 3) pilotFoldedPlans.delete(scopeKey());
  const closed = pilotFoldedPlans.has(scopeKey());
  if (gutter.dataset.count !== String(count)) {
    gutter.dataset.count = String(count);
    gutter.textContent = Array.from({length:count}, (_, i) => String(i + 1).padStart(2, '0')).join('\n');
    pair.style.setProperty('--plan-digits', Math.max(2, String(count).length) + 'ch');
  }
  toggle.hidden = count <= 3;
  toggle.setAttribute('aria-expanded', String(!closed));
  const label = closed ? 'Mở rộng' : 'Thu gọn';
  if (toggle.textContent !== label) toggle.textContent = label;
  pair.classList.toggle('plan-folded', closed);
  pair.style.setProperty('--plan-lines', String(closed ? 3 : Math.max(3, count)));
  // A wide pasted row may need a horizontal scrollbar on non-overlay platforms.
  pair.style.setProperty('--plan-scrollbar', Math.max(0, input.offsetHeight - input.clientHeight) + 'px');
  if (!closed) input.scrollTop = 0;
  gutter.scrollTop = input.scrollTop;
}
document.addEventListener('scroll', event => {
  const input = event.target;
  if (input.matches?.('.daily-paste-box textarea')) input.previousElementSibling.scrollTop = input.scrollTop;
}, true);
document.addEventListener('input', event => {
  const input = event.target;
  if (input.matches('.daily-paste-box textarea')) uxLines(input);
}, true);
document.addEventListener('click', event => {
  const toggle = event.target.closest('[data-fold-plan]');
  if (toggle) {
    const key = scopeKey();
    if (pilotFoldedPlans.has(key)) pilotFoldedPlans.delete(key);
    else pilotFoldedPlans.add(key);
    uxLines(toggle.closest('.daily-inputs').querySelector('.daily-paste-box textarea'));
  }
  const review = event.target.closest('[data-build-review]');
  if (review) {
    const errors = document.getElementById('build-errors');
    errors.hidden = !errors.hidden;
    review.setAttribute('aria-expanded', String(!errors.hidden));
  }
  // The editor padding and the numbered gutter are part of the click target.
  if (event.target.matches('.daily-paste-box,.daily-paste-box .ux-lines,.preview-editor,.body-copy')) {
    event.target.closest('.daily-paste-box,.preview-editor').querySelector('textarea').focus();
  }
  const info = event.target.closest('.title-source');
  if (info) pilotUiTooltipShow(info);
});

// Rendering is shared by CĐ and MESS. Export headers and row objects stay in their original order.
function pilotBuildStatus(errors, expanded = false) {
  if (!errors.length) return '<span class="build-ready" role="status">✓ Sẵn sàng xuất</span>';
  return `<button type="button" data-build-review aria-expanded="${expanded}" aria-controls="build-errors">
    Cần kiểm tra ${errors.length} lỗi</button>
    <div id="build-errors" role="region" tabindex="0" aria-label="Chi tiết lỗi xuất Ads" ${expanded ? '' : 'hidden'}>
      ${errors.map(error => msg(error, 'error')).join('')}
    </div>`;
}
function pilotTitleSource(b, x, index, isMess, ws) {
  if (typeof ws.buildEdits?.[x.id]?.Title === 'string') return 'Nguồn Title · Sửa tay';
  const source = b.titleDiagnostics.find(d => d.entryIndex === index)?.source ||
    (isMess ? x.messTitleSource || 'Mẫu ADS MESS' : x.voice === 'PARENT' ? 'Title PH / mẫu Kho' : 'Cấu hình / mẫu Kho');
  return 'Nguồn Title · ' + source;
}
function pilotBuildTable(b, pg, ws, isMess, col) {
  const rows = pg.rows.map(row => {
    const i = b.rows.indexOf(row), x = b.items[i];
    const source = esc(pilotTitleSource(b, x, i, isMess, ws));
    const media = (key, label) => field('work', ['overrides', x.id, key], x.override[key] ?? row[label] ?? '', 'text',
      `data-media-paste="${args({id:x.id, field:key})}" placeholder="Nhập ${label}..."`);
    // CĐ edits the source caption with [Link]. The unfocused preview shows the resolved export text.
    const body = x.override.body ?? (isMess ? row.Body : x.caption) ?? row.Body ?? '';
    return `<tr data-row-id="${esc(x.id)}">
      <td class="index-col">${i + 1}</td>
      <td class="campaign-name-col"><div class="preview-editor">
        ${field('work', ['buildEdits', x.id, 'Campaign Name'], row['Campaign Name'], 'textarea', 'rows="3" class="campaign-name-input" wrap="soft" spellcheck="false"')}
      </div></td>
      <td class="start-time-col">${esc(row['Campaign Start Time'] || row['Ad Set Time Start'])}</td>
      <td class="budget-col">${field('work', ['buildEdits', x.id, col], row[col] ?? ws.budgetOverride ?? (isMess ? 200000 : 299999), 'number', 'min="1"')}</td>
      <td class="title-col"><div class="preview-editor">
        ${field('work', ['buildEdits', x.id, 'Title'], row.Title || '', 'textarea', 'rows="3"')}
        <button type="button" class="title-source" aria-label="${source}" data-pilot-tooltip="${source}">i</button>
      </div></td>
      <td class="body-col"><div class="preview-editor">
        <div class="body-copy">
          ${field('work', ['overrides', x.id, 'body'], body, 'textarea', 'rows="3"')}
          ${isMess ? '' : `<span class="body-result" aria-hidden="true">${esc(row.Body ?? body)}</span>`}
        </div>
        ${isMess ? '' : btn('body', 'Sửa Body', {row:x.id})}
      </div></td>
      <td class="creative-col">${esc(row['Creative Type'])}</td>
      <td class="media-col">${media('imageHash', 'Image Hash')}</td>
      <td class="media-col">${media('videoId', 'Video ID')}</td>
    </tr>`;
  }).join('');
  // Size the six shared preview columns directly. Only Body takes the remainder.
  return `<table><colgroup>
    <col class="index-col"><col class="campaign-name-col"><col class="start-time-col">
    <col class="budget-col"><col class="title-col"><col class="body-col">
  </colgroup><thead><tr>
    <th class="index-col" aria-label="Số thứ tự">#</th>
    <th class="campaign-name-col">Campaign Name</th>
    <th class="start-time-col">Start Time</th>
    <th class="budget-col">Ngân sách</th>
    <th class="title-col">Title</th>
    <th class="body-col">Body</th>
    <th class="creative-col">Creative Type</th>
    <th class="media-col">Image Hash</th>
    <th class="media-col">Video ID</th>
  </tr></thead><tbody>${rows || `<tr><td colspan="9"><div class="empty">Chưa có dòng Daily${isMess ? ' MESS' : ''} được tích. Quay về Daily để chọn dòng.</div></td></tr>`}</tbody></table>`;
}
const pilotBuildIssues = new WeakMap();
function pilotRefreshBuildFields(mount, build, el, path) {
  const previous = pilotBuildIssues.get(mount);
  if (previous?.length !== build.errors.length || build.errors.some((error, i) => error !== previous[i])) {
    const expanded = !!mount.querySelector('[data-build-review][aria-expanded="true"]');
    mount.innerHTML = pilotBuildStatus(build.errors, expanded);
    pilotBuildIssues.set(mount, build.errors);
  }
  if (path?.[0] === 'budgetOverride') {
    for (const input of document.querySelectorAll('.build-output .money83 input')) {
      input.parentElement.dataset.fmt = input.value ? Number(input.value).toLocaleString('vi-VN') : '';
    }
  }
  const tr = el.closest('tr[data-row-id]');
  if (!tr || !path) return;
  if (path[2] === 'Title') {
    const info = tr.querySelector('.title-source');
    info.dataset.pilotTooltip = 'Nguồn Title · Sửa tay';
    info.setAttribute('aria-label', info.dataset.pilotTooltip);
  }
  const result = tr.querySelector('.body-result');
  if (result && path[2] === 'body') {
    const i = build.items.findIndex(x => x.id === tr.dataset.rowId);
    result.textContent = build.rows[i]?.Body ?? el.value;
  }
}

// Size visible fields in a batch to avoid reflowing the whole table for every row.
function pilotFitCampaigns(inputs) {
  for (const input of inputs) input.style.removeProperty('height');
  const heights = inputs.map(input => input.scrollHeight);
  inputs.forEach((input, i) => { if (heights[i]) input.style.height = heights[i] + 'px'; });
}
function pilotFitEditor(input) {
  if (input.matches('.campaign-name-input')) return pilotFitCampaigns([input]);
  const row = input.closest('tr');
  row.style.removeProperty('--copy-height');
  if (input.scrollHeight) row.style.setProperty('--copy-height', input.scrollHeight + 'px');
}
function pilotFitVisibleFields() {
  pilotFitDailyTitles(document);
  uxLines(document.querySelector('.daily-paste-box textarea'));
  pilotFitCampaigns([...document.querySelectorAll('.build-output .campaign-name-input')]);
  const active = document.activeElement;
  if (active?.matches('.build-output textarea')) pilotFitEditor(active);
}
for (const eventName of ['focusin', 'input']) document.addEventListener(eventName, event => {
  if (event.target.matches('.build-output textarea')) pilotFitEditor(event.target);
}, true);
// Avoid moving a target between pointerdown and click when the preceding editor closes.
let pilotPointerDown = false;
const pilotPendingRows = new Set();
function pilotCollapseEditors() {
  for (const row of pilotPendingRows) {
    if (!row.querySelector('.title-col textarea:focus,.body-col textarea:focus')) row.style.removeProperty('--copy-height');
  }
  pilotPendingRows.clear();
}
document.addEventListener('pointerdown', () => { pilotPointerDown = true; }, true);
for (const name of ['pointerup', 'pointercancel']) document.addEventListener(name, () => {
  pilotPointerDown = false;
  if (pilotPendingRows.size) setTimeout(pilotCollapseEditors, 0);
}, true);
window.addEventListener('blur', () => {
  pilotPointerDown = false;
  pilotCollapseEditors();
});
document.addEventListener('focusout', event => {
  const input = event.target;
  if (!input.matches('.build-output textarea')) return;
  input.scrollTop = 0;
  pilotPendingRows.add(input.closest('tr'));
  if (!pilotPointerDown) queueMicrotask(pilotCollapseEditors);
});
document.addEventListener('toggle', event => {
  if (event.target.matches?.('#content[data-screen="build"] > .compact-output + details')) pilotFitVisibleFields();
}, true);
window.addEventListener('resize', pilotFitVisibleFields);
document.fonts?.ready.then(pilotFitVisibleFields);

// Only the Daily CĐ landing destination is editable. Keep the shortened URL
// separate, including its existing confirmation check for seasonal rules.
function pilotApplyLanding(row, override) {
  row.landingUrl = row.seasonal?.url ?? row.landingUrl;
  const custom = String(override.landingOverride ?? '').trim();
  if (!row.selected || !custom) return;
  row.landingDraft = custom;
  try {
    const url = new URL(custom);
    if (!/^https?:\/\//i.test(custom) || /\s/.test(custom) || url.username || url.password) throw Error();
    row.landingUrl = custom;
    row.errors = row.errors.filter(e => e !== 'Môn đã chọn chưa có link trong cấu hình Kho.');
  } catch {
    row.landingUrl = '';
    row.landingInvalid = true;
    row.errors.push('Link gốc cần là URL http hoặc https hợp lệ.');
  }
}
function pilotLandingField(row) {
  const value = esc(row.landingDraft || row.landingUrl);
  const reset = 'Khôi phục link tự động từ Kho';
  return `<input type="url" data-landing data-root="work" data-path="${args(['overrides',row.id,'landingOverride'])}"
    aria-label="Link gốc" autocomplete="off" spellcheck="false" value="${value}" title="${value}"
    aria-invalid="${!!row.landingInvalid}" ${row.selected?'':'disabled'}>
    <button type="button" data-reset-landing aria-label="${reset}" title="${reset}" ${row.landingDraft?'':'hidden'}>↶</button>`;
}
function pilotSyncLanding(input,row) {
  const value = row.landingDraft || row.landingUrl || '';
  if (document.activeElement !== input || !row.selected) input.value = value;
  input.title = value;
  input.disabled = !row.selected;
  input.setAttribute('aria-invalid', String(!!row.landingInvalid));
  input.parentElement.querySelector('[data-reset-landing]').hidden = !row.landingDraft;
}
document.addEventListener('focusout', event => {
  const input = event.target;
  if (input.matches?.('[data-landing]')) input.value = input.title;
});
document.addEventListener('click', event => {
  const reset = event.target.closest('[data-reset-landing]');
  if (!reset) return;
  const input = reset.parentElement.querySelector('[data-landing]');
  const id = decode(input.dataset.path)[1];
  const override = workspace().overrides[id];
  if (override) delete override.landingOverride;
  save();
  updateDailyRowInPlace(id);
  input.focus({preventScroll:true});
});

// Daily MESS and the export preview share one Title override per workspace row.
// A dedicated input handler keeps the focused editor mounted during typing and IME.
function pilotDailyMessTitle(row) {
  const label = 'Title · ' + (row.mixCode || row.rawContent);
  return `<textarea data-daily-mess-title rows="3" aria-label="${esc(label)}" placeholder="Nhập tiêu đề…">${esc(row.messTitle ?? '')}</textarea>`;
}
function pilotFitDailyTitles(root) {
  if (window.CSS?.supports?.('field-sizing', 'content')) return;
  const inputs = root.matches?.('[data-daily-mess-title]') ? [root] :
    [...root.querySelectorAll('[data-daily-mess-title]')];
  for (const input of inputs) input.style.removeProperty('height');
  const heights = inputs.map(input => input.scrollHeight + 2);
  inputs.forEach((input, i) => { if (heights[i] > 2) input.style.height = heights[i] + 'px'; });
}
function pilotWriteDailyTitle(ws, id, value) {
  if (value.trim()) {
    ws.buildEdits ??= {};
    ws.buildEdits[id] ??= {};
    ws.buildEdits[id].Title = value;
  } else if (ws.buildEdits?.[id]) {
    delete ws.buildEdits[id].Title;
  }
}
document.addEventListener('input', event => {
  const input = event.target;
  if (!input.matches?.('[data-daily-mess-title]') || db.session.channel !== 'MESS') return;
  const tr = input.closest('tr[data-row-id]');
  if (!tr || !input.isConnected) return;
  pilotWriteDailyTitle(workspace(), tr.dataset.rowId, input.value);
  pilotFitDailyTitles(input);
  save();
});
document.addEventListener('focusout', event => {
  const input = event.target;
  if (!input.matches?.('[data-daily-mess-title]') || input.value.trim() || db.session.channel !== 'MESS') return;
  const id = input.closest('tr[data-row-id]')?.dataset.rowId;
  if (!id || !input.isConnected) return;
  input.value = compute().find(row => row.id === id)?.messTitle ?? '';
  pilotFitDailyTitles(input);
});
