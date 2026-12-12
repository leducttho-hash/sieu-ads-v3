// Scale MESS campaigns from complete ad-level exports.
const pilotMessCampaignFields = [
  'Campaign ID', 'Campaign Name', 'Campaign Status', 'Campaign Start Time',
  'Ad Set ID', 'Ad Set Name', 'Ad Set Run Status', 'Ad Set Time Start',
  'Ad ID', 'Ad Name', 'Ad Status', 'Preview Link', 'Instagram Preview Link'
];
const pilotMessCampaignOverrides = new Set(pilotMessCampaignFields);
const pilotMessScaleId = (value, prefix) => {
  const id = String(value ?? '').trim().replace(prefix, '');
  return /^\d+$/.test(id) ? id : '';
};
const pilotMessName = value => String(value ?? '').normalize('NFC').trim();
const pilotMessNameKey = value => pilotMessName(value).toLowerCase();

function pilotMessCampaignBudget(row, level) {
  const amounts = ['Daily', 'Lifetime'].map(period => {
    const raw = String(row[level + ' ' + period + ' Budget'] ?? '').trim();
    if (!raw) return 0;
    const amount = Number(raw);
    if (!/^\d+(?:\.\d+)?$/.test(raw) || !Number.isFinite(amount) || amount > Number.MAX_SAFE_INTEGER) {
      throw Error('Ngân sách ' + level + ' không hợp lệ: ' + raw);
    }
    return amount;
  });
  if (amounts.every(amount => amount > 0)) throw Error(level + ' có cả ngân sách ngày và trọn đời.');
  return {daily:amounts[0], lifetime:amounts[1]};
}

function pilotIndexMessCampaigns(rows) {
  const campaigns = new Map();
  const adOwners = new Map(), groupOwners = new Map();
  let unassigned = 0;
  for (const row of rows) {
    const id = pilotMessScaleId(row['Campaign ID'], /^cg:/i);
    if (!id) { unassigned++; continue; }
    const name = pilotMessName(row['Campaign Name']);
    if (!campaigns.has(id)) campaigns.set(id, {id,name,groups:new Map(),errors:new Set(),rows:[]});
    const campaign = campaigns.get(id);
    if (!name || name !== campaign.name) campaign.errors.add('Tên Campaign thiếu hoặc không nhất quán.');
    if (String(row['Destination Type'] ?? '').trim().toUpperCase() !== 'MESSENGER') {
      campaign.errors.add('Campaign có dòng chưa xác định đích MESSENGER.');
    }
    const groupId = pilotMessScaleId(row['Ad Set ID'], /^c:/i);
    const adId = pilotMessScaleId(row['Ad ID'], /^a:/i);
    const groupName = pilotMessName(row['Ad Set Name']);
    if (!groupId || !adId || !groupName || !pilotMessName(row['Ad Name'])) {
      campaign.errors.add('Thiếu ID hoặc tên nhóm/quảng cáo. Cần file Meta xuất ở cấp Quảng cáo.');
      continue;
    }
    const owner = groupOwners.get(groupId);
    if (owner && owner !== campaign) {
      owner.errors.add('Ad Set ID xuất hiện ở nhiều Campaign.');
      campaign.errors.add('Ad Set ID xuất hiện ở nhiều Campaign.');
    }
    groupOwners.set(groupId,campaign);
    if (!campaign.groups.has(groupId)) campaign.groups.set(groupId,{name:groupName,rows:[]});
    const group = campaign.groups.get(groupId);
    if (group.name !== groupName) campaign.errors.add('Tên nhóm không nhất quán trong cùng Ad Set ID.');
    const existing = adOwners.get(adId);
    if (existing) {
      const sameRow = existing.campaign === campaign && existing.group === group &&
        [...new Set([...Object.keys(existing.row),...Object.keys(row)])].every(key => String(existing.row[key] ?? '') === String(row[key] ?? ''));
      if (!sameRow) {
        existing.campaign.errors.add('Ad ID ' + adId + ' có nhiều dòng nguồn khác nhau.');
        campaign.errors.add('Ad ID ' + adId + ' có nhiều dòng nguồn khác nhau.');
      }
      continue;
    }
    adOwners.set(adId,{campaign,group,row});
    group.rows.push(row);
    campaign.rows.push(row);
  }
  return {campaigns,unassigned};
}

function pilotMessCampaignTotals(campaign) {
  function consistent(rows, level) {
    const amounts = rows.map(row => pilotMessCampaignBudget(row,level));
    const funded = amounts.find(item => item.daily || item.lifetime) || {daily:0,lifetime:0};
    if (amounts.some(item => (item.daily || item.lifetime) && (item.daily !== funded.daily || item.lifetime !== funded.lifetime))) {
      throw Error('Ngân sách ' + level + ' không nhất quán giữa các quảng cáo.');
    }
    return funded;
  }
  const camp = consistent(campaign.rows,'Campaign');
  const groups = [...campaign.groups.values()].map(group => consistent(group.rows,'Ad Set'));
  if ((camp.daily || camp.lifetime) && groups.some(group => group.daily || group.lifetime)) {
    throw Error('Có ngân sách ở cả Campaign và nhóm. Kiểm tra lại file nguồn.');
  }
  return {
    daily:camp.daily + groups.reduce((sum,group)=>sum+group.daily,0),
    lifetime:camp.lifetime + groups.reduce((sum,group)=>sum+group.lifetime,0)
  };
}

function pilotMessUniqueNames(items) {
  const used = new Set(items.map(([,name])=>pilotMessNameKey(name)));
  const seen = new Set();
  return new Map(items.map(([id,name])=>{
    if (seen.has(pilotMessNameKey(name))) {
      const base = name + ' - ' + id;
      name = base;
      let suffix = 2;
      while (used.has(pilotMessNameKey(name))) name = base + ' - ' + suffix++;
      used.add(pilotMessNameKey(name));
    }
    seen.add(pilotMessNameKey(name));
    return [id,name];
  }));
}

function pilotBuildMessCampaignScale(source, savedRequests, enabled, now = new Date(), summaryOnly = false) {
  const {campaigns,unassigned} = pilotIndexMessCampaigns(source.rows);
  const errors = [], warnings = [], entries = [];
  const selections = Object.entries(savedRequests).filter(([,value]) => String(value).trim() && Number(value) !== 0);
  const totals = {campaigns:0,groups:0,ads:0,daily:0,lifetime:0};
  const reservedNames = new Set([...campaigns.values()].map(campaign => pilotMessNameKey(campaign.name)));
  const status = enabled ? 'ACTIVE' : 'PAUSED';
  const time = C.buildScaleMessStartTime(now);
  if (unassigned) warnings.push(unassigned + ' dòng thiếu Campaign ID không thể đưa vào bản nhân.');
  if (!selections.length && source.rows.length) errors.push('Nhập số lượng cho Campaign cần nhân.');

  for (const [id,value] of selections) {
    const campaign = campaigns.get(id);
    const count = Number(value);
    if (!campaign) { errors.push(id + ': Campaign không còn trong file nguồn. Đặt số lượng về 0 để bỏ yêu cầu.'); continue; }
    const label = campaign.name || id;
    if (!Number.isInteger(count) || count < 1 || count > 100) { errors.push(label + ': nhập số bản từ 1 đến 100.'); continue; }
    if (!campaign.rows.length || campaign.errors.size) {
      errors.push(label + ': ' + ([...campaign.errors].join(' ') || 'Thiếu quảng cáo nguồn.'));
      continue;
    }
    let budget;
    try { budget = pilotMessCampaignTotals(campaign); }
    catch (error) { errors.push(label + ': ' + error.message); continue; }

    const missing = campaign.rows.filter(row => !pilotMessName(row['Page Welcome Message'])).length;
    if (missing) warnings.push(label + ': ' + missing + '/' + campaign.rows.length + ' quảng cáo thiếu lời chào trong nguồn.');
    totals.campaigns += count;
    totals.groups += count * campaign.groups.size;
    totals.ads += count * campaign.rows.length;
    totals.daily += count * budget.daily;
    totals.lifetime += count * budget.lifetime;

    try { C.assertImportedRowCount(totals.ads,'Scale Campaign MESS'); }
    catch (error) { errors.push(error.message); break; }
    if (summaryOnly) continue;

    // Distinct source groups with the same visible name must stay distinct in each copy.
    const uniqueGroupNames = pilotMessUniqueNames([...campaign.groups].map(([id,group])=>[id,group.name]));
    const uniqueAdNames = new Map([...campaign.groups].map(([id,group])=>[id,pilotMessUniqueNames(group.rows.map(row=>[
      pilotMessScaleId(row['Ad ID'],/^a:/i),pilotMessName(row['Ad Name'])
    ]))]));

    let number = 1;
    for (let copy=0; copy<count; copy++) {
      let campaignName;
      do {
        campaignName = label + ' - SCALE ' + String(number++).padStart(2,'0');
      } while (reservedNames.has(pilotMessNameKey(campaignName)));
      reservedNames.add(pilotMessNameKey(campaignName));
      for (const [groupId,group] of campaign.groups) for (const row of group.rows) {
        const output = {...row,
          'Campaign ID':'','Ad Set ID':'','Ad ID':'',
          'Campaign Name':campaignName,'Ad Set Name':uniqueGroupNames.get(groupId),
          'Ad Name':uniqueAdNames.get(groupId).get(pilotMessScaleId(row['Ad ID'],/^a:/i)),
          'Campaign Status':status,'Ad Set Run Status':status,'Ad Status':status,
          'Campaign Start Time':time,'Ad Set Time Start':time,
          'Preview Link':'','Instagram Preview Link':''
        };
        entries.push({source:row,output,expected:Object.fromEntries(pilotMessCampaignFields.map(key=>[key,output[key]]))});
      }
    }
  }
  if (totals.daily > Number.MAX_SAFE_INTEGER || totals.lifetime > Number.MAX_SAFE_INTEGER) errors.push('Tổng ngân sách vượt giới hạn tính toán.');
  const headers = [...new Set([...source.headers,...pilotMessCampaignFields])];
  const generatedRows = entries.map(entry=>entry.output);
  const canExport = !errors.length && generatedRows.length > 0;
  return {campaignMode:true,campaigns:[...campaigns.values()],totals,warnings,errors,entries,headers,generatedRows,
    sourceItems:[],canExport,exportRows:canExport ? generatedRows : []};
}

function pilotValidateMessCampaignScale(result, rows) {
  if (rows.length !== result.entries.length) return ['Số dòng Scale không khớp.'];
  return result.entries.flatMap(({source,expected},index) => {
    const row = rows[index];
    const keys = new Set([...Object.keys(source),...Object.keys(expected),...Object.keys(row)]);
    return [...keys].filter(key => row[key] !== (pilotMessCampaignOverrides.has(key) ? expected[key] : source[key]));
  });
}

const pilotMessGroupScaleData = scaleData;
scaleData = function() {
  if (db.session.channel !== 'MESS' || workspace().messScaleMode !== 'campaign') return pilotMessGroupScaleData();
  const ws = workspace();
  return pilotBuildMessCampaignScale(C.mergeScaleSourceTables(ws.scaleSources),ws.messCampaignRequests || {},ws.messCampaignActive !== false);
};
window.SieuOffline.scaleData = scaleData;
function pilotMessScaleModes() {
  if (db.session.channel !== 'MESS') return '';
  const campaign = workspace().messScaleMode === 'campaign';
  return btn('mess-scale-mode','Nhân nhóm',{mode:'group'},campaign?'':'primary') +
    btn('mess-scale-mode','Nhân Campaign',{mode:'campaign'},campaign?'primary':'');
}
function pilotMessCampaignRequestCard(result,ws) {
  const rows = result.campaigns.map(campaign => {
    const qty=ws.messCampaignRequests?.[campaign.id] ?? '';
    return `<tr><td>${esc(campaign.name || campaign.id)}<br><small>${esc(campaign.id)}</small></td><td>${campaign.groups.size} nhóm · ${campaign.rows.length} QC</td><td class="scale-qty-cell">${field('work',['messCampaignRequests',campaign.id],qty,'number','min="0" max="100" placeholder="0"')}</td></tr>`;
  });
  const present = new Set(result.campaigns.map(campaign=>campaign.id));
  for (const [id,qty] of Object.entries(ws.messCampaignRequests || {})) {
    if (!present.has(id) && qty) rows.push(`<tr><td>${esc(id)}</td><td>Thiếu trong nguồn</td><td class="scale-qty-cell">${field('work',['messCampaignRequests',id],qty,'number','min="0" max="100"')}</td></tr>`);
  }
  return card('2. Số lượng Campaign',`<label>${field('work',['messCampaignActive'],ws.messCampaignActive!==false,'check')} Bật Camp, nhóm và quảng cáo mới</label>
    <div class="table-wrap request-list"><table><thead><tr><th>CAMPAIGN GỐC</th><th>CẤU TRÚC</th><th>SL SCALE</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
    ${btn('recompute','Tạo / cập nhật Scale',{},'primary')}`);
}
function pilotMessCampaignSummary(result) {
  const {totals,warnings} = result;
  const money = value => value.toLocaleString('vi-VN',{maximumFractionDigits:2});
  return '<div id="pilot-mess-campaign-summary">'+card('Xem trước',`<p><strong>${totals.campaigns} Camp · ${totals.groups} nhóm · ${totals.ads} quảng cáo</strong></p>
    <p>Ngân sách ngày cài đặt của bản nhân <strong>${money(totals.daily)}</strong>${totals.lifetime ? ' · Ngân sách trọn đời '+money(totals.lifetime) : ''}</p>
    ${warnings.map(warning=>`<p>${esc(warning)}</p>`).join('')}`)+'</div>';
}
function pilotRefreshMessCampaignSummary(path) {
  if (path[0] !== 'messCampaignRequests' && path[0] !== 'messCampaignActive') return;
  const summary = document.getElementById('pilot-mess-campaign-summary');
  if (summary && ui.view === 'scale') {
    const ws = workspace();
    const source = C.mergeScaleSourceTables(ws.scaleSources);
    summary.outerHTML = pilotMessCampaignSummary(pilotBuildMessCampaignScale(source,ws.messCampaignRequests || {},ws.messCampaignActive !== false,new Date(),true));
  }
}

function pilotMissingScaleRequests(ws) {
  const campaignMode = db.session.channel === 'MESS' && ws.messScaleMode === 'campaign';
  const requests = (campaignMode ? ws.messCampaignRequests : ws.scaleRequests) || {};
  const {rows} = C.mergeScaleSourceTables(ws.scaleSources);
  const sourceIds = new Set(rows.map(row => campaignMode
    ? pilotMessScaleId(row['Campaign ID'],/^cg:/i)
    : String(row['Ad ID'] ?? '').trim().replace(/^a:/i,'').trim()));
  const ids = Object.keys(requests).filter(id => String(requests[id]).trim() && Number(requests[id]) !== 0 && !sourceIds.has(id));
  return {requests,ids};
}

function pilotMissingScaleRequestAction(ws) {
  const {ids} = pilotMissingScaleRequests(ws);
  return ids.length ? '<div class="actions">'+btn('dismiss-missing-scale','Bỏ '+ids.length+' yêu cầu thiếu nguồn')+'</div>' : '';
}

function pilotDismissMissingScaleRequests(ws) {
  const {requests,ids} = pilotMissingScaleRequests(ws);
  if (!ids.length) return;
  for (const id of ids) delete requests[id];
  notice('Đã bỏ '+ids.length+' yêu cầu thiếu nguồn.','success');
}
