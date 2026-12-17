/* Runs inside the existing app closure, only in the generated OAuth pilot. */
const CRM_BRIDGE_ID='mopcgklafblfklmngbhccfonefidcajf';
const CRM_BRIDGE_TYPE='SIEUADS_PILOT_CRM_V1';
let crmApiEpoch=0;
let crmApiRangeDraft=null;
let crmApiPeopleDraft=null;
const crmApiPending=new Map();
function crmApiScope(){return JSON.stringify([user().id,wh().id,db.session.channel]);}
function crmApiState(){const r=report();r.crmApiInputsV1??={};const sk=crmApiScope();return r.crmApiInputsV1[sk]??={source:'manual',startDate:'',endDate:'',cache:null};}
function crmApiConfig(){db.crmApiProfilesV1??={};const k=JSON.stringify([user().id,db.session.channel]);return db.crmApiProfilesV1[k]??={names:[],resolved:[]};}
function crmApiSignature(s=crmApiState(),c=crmApiConfig()){const who=Array.isArray(c.people)?['ids',...c.people.filter(p=>p.selected).map(p=>Number(p.id)).sort((a,b)=>a-b)]:[...c.names].sort();return JSON.stringify([crmApiScope(),s.startDate,s.endDate,who]);}
function crmApiReady(){const s=crmApiState();return s.source!=='api'||!!s.cache&&s.cache.signature===crmApiSignature()&&!s.error&&!crmApiPending.has(crmApiScope());}
function crmApiInputText(r){const s=crmApiState();return s.source==='api'?(s.cache?.tsv||''):r.crmPaste;}
// The extension can finish after a filter change. Release the UI and the local
// promise immediately. Only the owner of the current ticket may publish data.
function crmApiInvalidate(){
  ++crmApiEpoch;
  for(const job of crmApiPending.values()){
    clearTimeout(job.tick);
    job.stop?.();
  }
  crmApiPending.clear();
  reportCache=null;
  crmApiRangeClose();
}
function crmApiStart(scope,ticket,state){
  const job={ticket,started:Date.now(),signature:crmApiSignature(),state};
  crmApiPending.set(scope,job);
  state.error='';reportCache=null;
  function tick(){
    if(crmApiPending.get(scope)!==job)return;
    const clock=document.querySelector('[data-crm-clock]');
    if(clock)clock.textContent=crmApiElapsed(job)+(Date.now()-job.started>=15000?' · Có thể dừng chờ và chuyển sang Dán/File':'');
    job.tick=setTimeout(tick,1000);
  }
  job.tick=setTimeout(tick,1000);
  render();
}
function crmApiElapsed(job){
  return Math.max(0,Math.floor((Date.now()-job.started)/1000))+' giây';
}
function crmApiFinish(scope,ticket){
  const job=crmApiPending.get(scope);
  if(job?.ticket!==ticket)return;
  clearTimeout(job.tick);
  crmApiPending.delete(scope);
  reportCache=null;
  if(scope===crmApiScope()&&ui.view==='report')render();
}
function crmApiProgress(job){
  return job.waiting?'Đợi lượt CRM trước xong, sẽ tự lấy tiếp':'Đang lấy CRM';
}
function crmApiWaiting(job,waiting){
  if(!job || !!job.waiting===waiting)return;
  job.waiting=waiting;
  const label=document.querySelector('[data-crm-progress]');
  if(label)label.textContent=crmApiProgress(job);
}
function crmApiStop(){
  if(!crmApiPending.has(crmApiScope()))return;
  crmApiInvalidate();
  const s=crmApiState();
  s.error='Đã dừng chờ CRM.'+(s.cache?' Vẫn giữ dữ liệu lần trước.':'');
  save();render();
}
// Extension 3.2.22 has independent locks for CD and MESS. Stopping a UI
// request cannot cancel sendMessage. Retain only a wake-up hook, never its data.
const crmBridgeFlights=new Map();
const CRM_FETCH_LIMIT=210000;
const crmBridgeBusy=new Set([
  'Một lần lấy CRM đang chạy. Đợi hoàn tất rồi thử lại.',
  'Đang lấy CRM. Đợi hoàn tất.'
]);
function crmBridgeSend(type,op,body){
  const mess=type!==CRM_BRIDGE_TYPE;
  const scope=crmApiScope(),job=op==='FETCH'&&crmApiPending.get(scope);
  const unavailable=mess?'Cập nhật Extension CRM 3.2.20 rồi tải lại Pilot.':'Chưa kết nối được Extension CRM. Cập nhật tiện ích rồi tải lại Pilot.';
  const timeout=()=>Error('CRM chưa phản hồi. Kiểm tra tiện ích và phiên CRM rồi lấy lại. Dữ liệu cũ được giữ.');
  return new Promise((resolve,reject)=>{
    let done=false,timer,retry,previous,progress,delay=1000;
    function clearWait(){
      clearTimeout(retry);
      clearTimeout(progress);
      if(previous?.wake===send)delete previous.wake;
      previous=null;
    }
    function finish(error,result){
      if(done)return;
      done=true;
      clearWait();
      clearTimeout(timer);
      if(job)delete job.stop;
      if(error)reject(error);else resolve(result);
    }
    function wait(){
      clearTimeout(progress);
      crmApiWaiting(job,true);
      // A callback may be lost on extension reload. Probe again with backoff
      // even if this tab never receives the previous response.
      retry=setTimeout(send,delay);
      delay=Math.min(delay*2,5000);
    }
    function send(){
      if(done)return;
      clearWait();
      const flight={};
      function release(){
        if(crmBridgeFlights.get(type)===flight)crmBridgeFlights.delete(type);
        flight.wake?.();
      }
      try{
        if(job){
          if(job.ticket!==crmApiEpoch||crmApiPending.get(scope)!==job||scope!==crmApiScope()||
             job.state!==crmApiState()||job.signature!==crmApiSignature()||job.state.source!=='api'){
            finish(Error('Bộ lọc đã đổi. Lấy lại CRM.'));return;
          }
          if(Date.now()-job.started>=CRM_FETCH_LIMIT){finish(timeout());return;}
          crmBridgeFlights.set(type,flight);
          // Avoid flickering between busy refusals. A real fetch only replies
          // when the complete report is available.
          if(job.waiting)progress=setTimeout(()=>crmApiWaiting(job,false),400);
        }
        chrome.runtime.sendMessage(CRM_BRIDGE_ID,{type,op,...body},res=>{
          const disconnected=chrome.runtime.lastError;
          release();
          if(done)return;
          if(disconnected){finish(Error(unavailable));return;}
          // Only these explicit refusals happen before a report starts.
          // Never repeat an accepted fetch or an ambiguous network failure.
          if(job&&res?.ok===false&&crmBridgeBusy.has(res.error)){wait();return;}
          if(!res?.ok){finish(Error(res?.error||'Chưa đọc được CRM.'));return;}
          if(mess&&res.pageFilterVersion!==1){finish(Error(unavailable));return;}
          finish(null,res);
        });
      }catch{release();finish(Error(unavailable));}
    }
    if(!window.chrome?.runtime?.sendMessage){finish(Error(unavailable));return;}
    timer=setTimeout(()=>finish(timeout()),job?CRM_FETCH_LIMIT:45000);
    if(job){
      job.stop=()=>finish(Error('Đã dừng chờ CRM.'));
      previous=crmBridgeFlights.get(type);
      if(previous){previous.wake=send;wait();return;}
    }
    send();
  });
}
function crmApiSend(op,body={}){return crmBridgeSend(CRM_BRIDGE_TYPE,op,body);}
function crmApiDateLabel(v){return /^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.slice(8,10)+'/'+v.slice(5,7)+'/'+v.slice(0,4):'—';}
function crmApiToday(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
function crmApiShiftDay(day,offset){const d=new Date(day+'T00:00:00Z');if(!Number.isFinite(d.getTime()))throw Error('Ngày CRM không hợp lệ.');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10);}
function crmApiReportPeriod(period,today=crmApiToday()){
  const days=period==='monday'?7:period==='thursday'?4:0;if(!days)throw Error('Kỳ báo cáo CRM không hợp lệ.');
  const target=period==='monday'?6:3,weekday=new Date(today+'T00:00:00Z').getUTCDay();
  const offset=(weekday-target+7)%7||7,endDate=crmApiShiftDay(today,-offset);
  return {startDate:crmApiShiftDay(endDate,-(days-1)),endDate};
}
function crmApiRangeLabel(s){
  return s.startDate&&s.endDate?crmApiDateLabel(s.startDate)+' – '+crmApiDateLabel(s.endDate):'Chọn khoảng ngày';
}
function crmApiSelectedPeriod(s){
  const today=crmApiToday();
  return ['monday','thursday'].find(period=>{
    const range=crmApiReportPeriod(period,today);
    return range.startDate===s.startDate&&range.endDate===s.endDate;
  });
}
function crmApiPeriodButtons(s){
  const active=crmApiSelectedPeriod(s);
  const button=(period,label)=>btn('crm-api-period',label,{period}).replace('<button ',`<button data-crm-period="${period}" aria-pressed="${active===period}" `);
  return button('monday','BC Thứ 2')+button('thursday','BC Thứ 5');
}
function crmApiPeriodStatus(s,c){
  if(!c.names.length)return 'Chọn nhân sự tại ⚙.';
  if(!s.startDate||!s.endDate)return 'Chọn khoảng ngày rồi bấm Lấy CRM.';
  const range=crmApiRangeLabel(s);
  if(!crmApiReady())return 'Đã chọn '+range+' · Bấm Lấy CRM để cập nhật.';
  return 'Đã lấy '+s.cache.totalRows+'/'+s.cache.totalRows+' dòng · '+range;
}
function crmApiSetReportPeriod(period){
  const s=crmApiState(),next=crmApiReportPeriod(period);
  if(crmApiPending.has(crmApiScope())&&s.startDate===next.startDate&&s.endDate===next.endDate)return;
  Object.assign(s,next);s.error='';
  crmApiInvalidate();save();
  // Show the selection before the full report (including cached CRM rows) is rebuilt.
  const panel=document.querySelector?.('#crm-api-panel');
  if(!panel||!window.requestAnimationFrame||document.hidden)return render();
  const label=panel.querySelector('[data-crm-range-label]');
  if(!label)return render();
  label.textContent=crmApiRangeLabel(s);
  for(const button of panel.querySelectorAll('[data-crm-period]')){
    button.setAttribute('aria-pressed',String(button.dataset.crmPeriod===period));
  }
  const status=panel.querySelector('.crm-api-status');
  status.classList.remove('crm-api-error');
  status.textContent=crmApiPeriodStatus(s,crmApiConfig());
  const preview=panel.querySelector('.crm-api-preview-head b');
  if(preview)preview.textContent=crmApiPreviewLabel(s);
  const epoch=crmApiEpoch;
  window.requestAnimationFrame(()=>setTimeout(()=>{
    // A second click, a new fetch or navigation supersedes the scheduled refresh.
    if(epoch!==crmApiEpoch||!panel.isConnected||ui.view!=='report')return;
    const focused=panel.querySelector('[data-crm-period]:focus');
    safely(()=>{
      render();
      if(focused)document.querySelector('#crm-api-panel [data-crm-period][aria-pressed="true"]')?.focus({preventScroll:true});
    });
  },0));
}
function crmApiRangeClose(){if(!crmApiRangeDraft)return;crmApiRangeDraft=null;document.querySelector('#crm-api-range-popup')?.remove();}
function crmApiRangeOpen(){
  crmApiRangeClose();const s=crmApiState(),start=s.startDate||crmApiShiftDay(crmApiToday(),-7),end=s.endDate||crmApiShiftDay(crmApiToday(),-1);
  const month=new Date(start.slice(0,7)+'-01T00:00:00Z');
  crmApiRangeDraft={scope:crmApiScope(),start,end,month:month.toISOString().slice(0,7),selectingEnd:false};
  const popup=document.createElement('section');popup.id='crm-api-range-popup';popup.setAttribute('role','dialog');popup.setAttribute('aria-label','Chọn khoảng ngày CRM');document.body.append(popup);crmApiRangeRender();
}
function crmApiRangeMonth(base,offset){const d=new Date(base+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+offset);return d.toISOString().slice(0,7);}
function crmApiCalendar(month){
  const draft=crmApiRangeDraft,first=new Date(month+'-01T00:00:00Z'),offset=(first.getUTCDay()+6)%7,today=crmApiToday();
  const cells=Array.from({length:42},(_,i)=>{const iso=crmApiShiftDay(month+'-01',i-offset),day=Number(iso.slice(8)),active=iso===draft.start||iso===draft.end,between=iso>draft.start&&iso<draft.end;
    return `<button type="button" class="crm-range-day${active?' selected':''}${between?' in-range':''}${iso.slice(0,7)!==month?' outside-month':''}" data-action="crm-api-range-day" data-args="${args({day:iso})}" aria-label="${crmApiDateLabel(iso)}" aria-pressed="${active}" ${iso>today?'disabled':''}>${day}</button>`;
  }).join('');
  return `<div class="crm-range-month"><h3>Tháng ${Number(month.slice(5))} · ${month.slice(0,4)}</h3><div class="crm-range-week">${['T2','T3','T4','T5','T6','T7','CN'].map(x=>`<span>${x}</span>`).join('')}</div><div class="crm-range-grid">${cells}</div></div>`;
}
function crmApiRangeRender(){
  const draft=crmApiRangeDraft,popup=document.querySelector('#crm-api-range-popup');if(!draft||!popup)return;
  popup.innerHTML=`<div class="crm-range-toolbar">${btn('crm-api-range-nav','‹',{delta:-1})}<span>${draft.selectingEnd?'Chọn ngày kết thúc':'Chọn ngày bắt đầu'}</span>${btn('crm-api-range-nav','›',{delta:1})}</div><div class="crm-range-calendars">${crmApiCalendar(draft.month)}${crmApiCalendar(crmApiRangeMonth(draft.month,1))}</div><div class="crm-range-footer"><span>${crmApiDateLabel(draft.start)} – ${crmApiDateLabel(draft.end)}</span>${btn('crm-api-range-cancel','Hủy')}${btn('crm-api-range-apply','Áp dụng',{},'primary')}</div>`;
  const anchor=document.querySelector('[data-action="crm-api-open-range"]');if(anchor){const r=anchor.getBoundingClientRect(),width=Math.min(560,Math.max(280,window.innerWidth-24)),height=popup.getBoundingClientRect().height||370;popup.style.width=width+'px';popup.style.left=Math.max(12,Math.min(r.left,window.innerWidth-width-12))+'px';popup.style.top=Math.max(12,Math.min(r.bottom+6,window.innerHeight-height-12))+'px';}
}
function crmApiRangeDay(day){
  const draft=crmApiRangeDraft;if(!draft||draft.scope!==crmApiScope())return;const date=new Date(day+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==day||day>crmApiToday())throw Error('Ngày không hợp lệ.');
  if(!draft.selectingEnd){draft.start=day;draft.end=day;draft.selectingEnd=true;}else{if(day<draft.start){draft.end=draft.start;draft.start=day;}else draft.end=day;draft.selectingEnd=false;}crmApiRangeRender();
}
function crmApiRangeApply(){const draft=crmApiRangeDraft;if(!draft||draft.scope!==crmApiScope())throw Error('Hồ sơ đã đổi. Mở lại khoảng ngày.');if(draft.selectingEnd)throw Error('Chọn thêm ngày kết thúc; có thể chọn cùng ngày.');const s=crmApiState();s.startDate=draft.start;s.endDate=draft.end;s.error='';crmApiInvalidate();save();render();}
function crmApiPreviewResults(d){
  const s=crmApiState(),query=String(s.previewQuery||'').trim().toUpperCase();
  const rows=d.crm.filter(row=>!query||String(row.code).toUpperCase().includes(query));
  const pages=Math.max(1,Math.ceil(rows.length/20)),page=Math.max(0,Math.min(pages-1,s.previewPage||0));s.previewPage=page;
  const mess=db.session.channel==='MESS';
  const columns=mess?['Mã','Mess','Contact','Đơn','DTKT']:['Mã','Contact','Đơn','DT khởi tạo'];
  const values=row=>mess?[row.code,fmt(row.mess),fmt(row.contacts),fmt(row.orders),fmt(row.revenue)]:[row.code,fmt(row.contacts),fmt(row.orders),fmt(row.revenue)];
  const cols=mess?'<colgroup><col style="width:36%"><col style="width:11%"><col style="width:16%"><col style="width:9%"><col style="width:28%"></colgroup>':'';
  return `<div class="crm-api-preview-scroll" tabindex="0" role="region" aria-label="Danh sách mã CRM"><table${mess?' class="crm-api-mess-preview"':''}>${cols}<thead><tr>${columns.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.slice(page*20,page*20+20).map(row=>`<tr>${values(row).map((x,i)=>`<td${i===0?' class="crm-api-code"':''}>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>${!rows.length?`<p class="crm-api-empty">${s.cache?'Không có mã phù hợp.':'Mã sẽ hiện ở đây sau khi lấy CRM.'}</p>`:''}</div>${pages>1?`<div class="crm-api-preview-pager"><span>${rows.length} mã</span>${btn('crm-api-preview-page','‹',{delta:-1})}<span>${page+1}/${pages}</span>${btn('crm-api-preview-page','›',{delta:1})}</div>`:''}`;
}
function crmApiPreviewLabel(s){
  return s.cache&&!crmApiReady()?'Mã lần lấy trước':'Mã đã lấy';
}
function crmApiPreview(d){const s=crmApiState();return `<div class="crm-api-preview"><div class="crm-api-preview-head"><b>${crmApiPreviewLabel(s)}</b><input type="search" data-crm-api-search value="${esc(s.previewQuery||'')}" placeholder="Tìm mã…" aria-label="Tìm mã CRM đã lấy">${crmApiDownloadControl()}</div><div class="crm-api-preview-results">${crmApiPreviewResults(d)}</div></div>`;}
function crmApiSourceCard(d){
  const s=crmApiState(),c=crmApiConfig(),job=crmApiPending.get(crmApiScope()),busy=!!job,manual=s.source!=='api';
  // A rejection saved by an older Pilot build is not a live extension status.
  const error=crmBridgeBusy.has(s.error)?'Lượt trước chưa lấy được dữ liệu. Bấm Lấy lại CRM để tiếp tục.':s.error;
  const controls=`<div class="crm-api-source-switch">${btn('crm-api-source','API CRM',{source:'api'},!manual?'primary':'')}${btn('crm-api-source','Dán/File',{source:'manual'},manual?'primary':'')}${btn('crm-api-config','⚙ Nhân sự')}</div>`;
  const body=manual?`<div class="drop-zone" data-drop-kind="crm"><span>Kéo thả <b>file CRM</b> (<code>.xlsx, .csv, .tsv</code>)</span>${btn('file','+ Chọn file',{kind:'crm'},'primary')}</div>${field('report',['crmPaste'],report().crmPaste,'textarea','rows="4" placeholder="Paste trực tiếp bảng CRM…"')}`:
  `<button type="button" class="crm-api-range-trigger" data-action="crm-api-open-range" aria-haspopup="dialog" aria-label="Chọn khoảng ngày CRM"><span>▦</span><span data-crm-range-label>${crmApiRangeLabel(s)}</span><span>▾</span></button><div class="crm-api-actions">${crmApiPeriodButtons(s)}${busy?btn('crm-api-stop','Dừng chờ'):btn('crm-api-load',s.error?'Lấy lại CRM':'Lấy CRM',{},'primary')}</div><div class="crm-api-status ${s.error?'crm-api-error':''}" role="status" aria-live="polite">${busy?`<span data-crm-progress>${crmApiProgress(job)}</span> · <span data-crm-clock aria-live="off">${crmApiElapsed(job)}</span>`:esc(error||crmApiPeriodStatus(s,c))}</div>${!busy&&s.error?crm95Help(s):''}${crmApiPreview(d)}${s.cache?`<details class="crm-api-details"><summary>${esc(c.names.join(' · '))} · ${esc(new Date(s.cache.loadedAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}))}</summary><small>${s.cache.pages} lượt dữ liệu · ${s.cache.totalRows} dòng đã đối chiếu tổng</small></details>`:''}`;
  return card('2. Nguồn CRM',`<section id="crm-api-panel" data-crm-ui="range-v3">${controls}${body}</section>`,`<span class="count-pill">${d.crm.length} mã</span>`).replace('<section class="card">','<section id="crm-api-source-card" class="card crm-api-card">');
}
function crmApiPeopleContext(){const s=crmApiState();return {profile:user().id,channel:db.session.channel,startDate:s.startDate||crmApiShiftDay(crmApiToday(),-30),endDate:s.endDate||crmApiShiftDay(crmApiToday(),-1)};}
function crmApiPeopleCurrent(d){return !!d&&d===crmApiPeopleDraft&&d.scope===crmApiScope()&&document.querySelector('#modal')?.open&&document.querySelector('#crm-api-people')?.dataset.token===d.token;}
function crmApiPeopleRow(p){const id=Number(p.id);if(!Number.isSafeInteger(id)||id<=0||typeof p.crmName!=='string'||!p.crmName.trim())throw Error('CRM trả nhân sự không hợp lệ.');return {id,crmName:p.crmName.trim(),userName:String(p.userName||'').trim(),selected:p.selected!==false};}
function crmApiPeopleRender(){
  const d=crmApiPeopleDraft;if(!d||!crmApiPeopleCurrent(d))return;const box=document.querySelector('#crm-api-people');
  box.querySelector('#crm-api-person-list').innerHTML=d.people.map((p,i)=>`<div class="crm-api-person-row"><label><input type="checkbox" data-crm-api-person="${i}" ${p.selected?'checked':''} ${d.busy?'disabled':''}><span><b>${esc(p.crmName)}</b><small>${esc([p.userName,p.id?'ID '+p.id:'Chưa xác minh ID'].filter(Boolean).join(' · '))}</small></span></label>${btn('crm-api-person-remove','×',{index:i})}</div>`).join('')||'<p class="crm-api-people-empty">Chưa có nhân sự. Tìm tên hoặc ID để thêm.</p>';
  box.querySelector('#crm-api-person-results').innerHTML=d.results.map((p,i)=>`<div class="crm-api-person-row"><span><b>${esc(p.crmName)}</b><small>${esc([p.userName,'ID '+p.id].filter(Boolean).join(' · '))}</small></span>${d.people.some(x=>x.id===p.id)?'<small>Đã thêm</small>':btn('crm-api-person-add','+ Thêm',{index:i})}</div>`).join('');
  box.querySelector('[role="status"]').textContent=d.status||'';
  box.querySelector('[data-action="crm-api-person-search"]').disabled=d.busy;
  document.querySelector('#modal [data-action="crm-api-save-config"]').disabled=d.busy;
}
async function crmApiOpenConfig(){
  const scope=crmApiScope(),epoch=crmApiEpoch,res=await crmApiSend('CONFIG');if(scope!==crmApiScope()||epoch!==crmApiEpoch)return;
  const c=crmApiConfig(),options=Array.isArray(res.mappings)?res.mappings:[];
  if(!res.capabilities?.personnel){
    if(Array.isArray(c.people))throw Error('Cập nhật Extension CRM 3.2.14 rồi tải lại Pilot.');
    openModal('Nhân sự CRM',`<p>Cập nhật Extension 3.2.14 để tìm và thêm nhân sự.</p><div id="crm-api-person-list">${options.map(m=>`<label class="check-pill"><input type="checkbox" data-crm-api-person value="${esc(m.crmName)}" ${c.names.includes(m.crmName)?'checked':''}>${esc(m.crmName)}</label>`).join('')}</div>`,btn('crm-api-save-config','Lưu',{},'primary'));
    document.querySelector('#crm-api-person-list').dataset.scope=scope;crmApiPeopleDraft=null;return;
  }
  const people=Array.isArray(c.people)?c.people.map(crmApiPeopleRow):[...new Set([...c.names,...options.map(m=>m.crmName)])].map(name=>{const resolved=c.resolved?.find(p=>p.crmName===name);return {id:resolved?.id||null,crmName:name,userName:resolved?.userName||'',selected:c.names.includes(name)};});
  const d=crmApiPeopleDraft={scope,token:String(++crmApiEpoch),people,results:[],busy:false,status:'',context:crmApiPeopleContext()};
  openModal('Nhân sự CRM',`<section id="crm-api-people" data-token="${d.token}"><div class="crm-api-people-search"><input type="search" data-crm-api-person-search placeholder="Tên hoặc ID CRM" aria-label="Tìm nhân sự CRM">${btn('crm-api-person-search','Tìm CRM')}</div><div role="status" aria-live="polite"></div><div id="crm-api-person-results"></div><div id="crm-api-person-list"></div></section>`,btn('crm-api-save-config','Lưu',{},'primary'));crmApiPeopleRender();
}
async function crmApiPeopleSearch(){
  const d=crmApiPeopleDraft;if(!crmApiPeopleCurrent(d)||d.busy)return;const query=document.querySelector('[data-crm-api-person-search]').value.trim();if(!query)throw Error('Nhập tên hoặc ID CRM.');
  d.busy=true;d.status='Đang tìm trong CRM…';crmApiPeopleRender();
  try{const res=await crmApiSend('SEARCH_PERSONNEL',{...d.context,query});if(!crmApiPeopleCurrent(d))return;if(res.personnelVersion!==2||!Array.isArray(res.people))throw Error('Cập nhật Extension CRM 3.2.14.');d.results=res.people.map(crmApiPeopleRow);d.status=d.results.length?(res.total>d.results.length?'Có nhiều kết quả; nhập tên cụ thể hơn.':'Chọn + Thêm ở tên cần lấy.'): 'Chưa tìm thấy trong dữ liệu CRM của phiên này. Thử tên khác hoặc ID.';}
  catch(e){if(crmApiPeopleCurrent(d))d.status=e.message||'Chưa tìm được nhân sự.';}
  finally{if(crmApiPeopleCurrent(d)){d.busy=false;crmApiPeopleRender();}}
}
function crmApiPeopleAdd(index){const d=crmApiPeopleDraft;if(!crmApiPeopleCurrent(d)||d.busy)return;const p=d.results[index];if(!p)return;if(d.people.length>=20&&!d.people.some(x=>x.id===p.id))throw Error('Lưu tối đa 20 nhân sự mỗi hồ sơ/kênh.');const old=d.people.find(x=>x.id===p.id||!x.id&&x.crmName===p.crmName);if(old)Object.assign(old,p,{selected:true});else d.people.push({...p,selected:true});crmApiPeopleRender();}
function crmApiPeopleRemove(index){const d=crmApiPeopleDraft;if(!crmApiPeopleCurrent(d)||d.busy)return;d.people.splice(index,1);crmApiPeopleRender();}
async function crmApiSaveConfig(){
  const d=crmApiPeopleDraft;
  if(!d){const box=document.querySelector('#crm-api-person-list');if(!box||box.dataset.scope!==crmApiScope())throw Error('Hồ sơ đã đổi. Mở lại cấu hình CRM.');const names=Array.from(box.querySelectorAll('[data-crm-api-person]:checked'),el=>el.value);const c=crmApiConfig();c.names=[...new Set(names)];c.resolved=[];crmApiState().error='';crmApiInvalidate();closeModal();save();render();return;}
  if(!crmApiPeopleCurrent(d)||d.busy)return;d.busy=true;d.status='';crmApiPeopleRender();
  try{
    if(d.people.filter(p=>p.selected).length>20)throw Error('Chọn tối đa 20 nhân sự CRM.');
    const unresolved=d.people.filter(p=>!p.id&&p.selected);if(unresolved.length){d.status='Đang xác minh ID…';crmApiPeopleRender();const res=await crmApiSend('RESOLVE_PERSONNEL',{...d.context,names:unresolved.map(p=>p.crmName)});if(!crmApiPeopleCurrent(d))return;if(res.personnelVersion!==2||res.users?.length!==unresolved.length)throw Error('Chưa xác minh đủ nhân sự CRM.');res.users.forEach((p,i)=>Object.assign(unresolved[i],crmApiPeopleRow(p)));}
    if(!crmApiPeopleCurrent(d))return;
    const byId=new Map();for(const p of d.people.filter(p=>p.id)){const row=crmApiPeopleRow(p),old=byId.get(row.id);if(old)old.selected=old.selected||row.selected;else byId.set(row.id,row);}
    const c=crmApiConfig();c.people=[...byId.values()];c.names=c.people.filter(p=>p.selected).map(p=>p.crmName);c.resolved=c.people.filter(p=>p.selected).map(({id,crmName,userName})=>({id,crmName,userName}));
    crmApiPeopleDraft=null;crmApiState().error='';crmApiInvalidate();closeModal();save();render();
  }catch(e){if(crmApiPeopleCurrent(d))d.status=e.message||'Chưa lưu được nhân sự.';}
  finally{if(crmApiPeopleCurrent(d)){d.busy=false;crmApiPeopleRender();}}
}
function crm95Reason(error){
  const text=String(error);
  if(/đã dừng/i.test(text))return ['STOP','Đã dừng chờ. Tiện ích có thể vẫn đang xử lý lượt trước.'];
  if(/đăng nhập|token|hết hạn|401/i.test(text))return ['LOGIN','Đăng nhập lại CRM rồi bấm Lấy lại CRM.'];
  if(/extension|tiện ích|kết nối được/i.test(text))return ['BRIDGE','Kiểm tra tiện ích CRM trong Chrome và tải lại trang.'];
  if(/nhân sự|page|bộ lọc/i.test(text))return ['FILTER','Mở Nhân sự để kiểm tra người và Page đã chọn.'];
  if(/thiếu|đủ|khớp|hợp lệ/i.test(text))return ['DATA','Kiểm tra cùng kỳ báo cáo bằng file CRM trước khi xuất.'];
  return ['FETCH','Thử lấy lại hoặc chuyển sang Dán/File để tiếp tục.'];
}
function crm95Help(s){
  const [,hint]=crm95Reason(s.error);
  return '<div class="p95-help"><span>'+esc(hint)+(s.cache?' Số liệu lần trước vẫn được giữ.':'')+'</span>'+btn('p95-diagnostic','Sao chép lỗi')+'</div>';
}
function crmApiTSV(res){
  if(!Array.isArray(res.rows)||res.rows.length!==res.totalRows)throw Error('Chưa nhận đủ chi tiết CRM.');
  const headers=['Mã','Master_id','Số hội thoại','Số contact','Số đơn','DT khởi tạo'];
  const lines=res.rows.map(row=>[row.code,row.code,row.mess,row.contacts,row.orders,row.revenue]);
  for(const line of lines){if(typeof line[0]!=='string'||!line[0].trim())throw Error('CRM thiếu mã.');for(const n of line.slice(2))if(!Number.isSafeInteger(Number(n))||Number(n)<0)throw Error('CRM trả chỉ số chưa hợp lệ.');}
  return [headers,...lines].map(line=>line.map(tsvCell).join('\t')).join('\n');
}
async function crmApiLoad(){
  const state=crmApiState(),cfg=crmApiConfig(),scope=crmApiScope();
  if(crmApiPending.has(scope))return;
  if(state.source!=='api')throw Error('Chọn API CRM trước.');
  if(!cfg.names.length){await crmApiOpenConfig();return;}
  for(const v of [state.startDate,state.endDate]){const n=new Date(v+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(n.getTime())||n.toISOString().slice(0,10)!==v)throw Error('Chọn đủ khoảng ngày hợp lệ.');}
  if(state.startDate>state.endDate||state.endDate>crmApiToday())throw Error('Khoảng ngày không hợp lệ.');
  const ticket=++crmApiEpoch,signature=crmApiSignature(),profile=user().id,channel=db.session.channel;
  try{
    crmApiStart(scope,ticket,state);
    const personIds=Array.isArray(cfg.people)?cfg.people.filter(p=>p.selected).map(p=>p.id):null;
    const res=await crmApiSend('FETCH',{profile,channel,names:[...cfg.names],...(personIds?{personIds}:{}),startDate:state.startDate,endDate:state.endDate});
    if(ticket!==crmApiEpoch||scope!==crmApiScope()||signature!==crmApiSignature()||state!==crmApiState())return;
    if(res.profile!==profile||res.channel!==channel||res.startDate!==state.startDate||res.endDate!==state.endDate)throw Error('Kết quả CRM không thuộc bộ lọc hiện tại.');
    if(personIds&&(res.personnelVersion!==2||!Array.isArray(res.users)||res.users.length!==personIds.length||new Set(res.users.map(p=>p.id)).size!==personIds.length||!res.users.every(p=>personIds.includes(p.id))))throw Error('CRM trả sai nhân sự đã chọn.');
    const tsv=crmApiTSV(res);
    state.cache={signature,tsv,startDate:res.startDate,endDate:res.endDate,totalRows:res.totalRows,pages:res.pages,loadedAt:res.loadedAt,profile,warehouseId:wh().id,channel,users:crmApiDownloadUsers(res.users),rows:res.rows.map(crmApiDownloadRow)};state.previewPage=0;
    cfg.resolved=res.users.map(u=>({id:u.id,crmName:u.crmName,userName:u.userName||''}));if(personIds){for(const p of cfg.people){const fresh=cfg.resolved.find(u=>u.id===p.id);if(fresh)Object.assign(p,fresh);}cfg.names=cfg.people.filter(p=>p.selected).map(p=>p.crmName);}state.error='';save();
  }catch(e){if(ticket===crmApiEpoch&&scope===crmApiScope()){state.error=e.message||'Chưa đọc được CRM.';save();}}
  finally{crmApiFinish(scope,ticket);}
}

function crmApiDownloadName(channel,startDate,endDate){
  for(const day of [startDate,endDate]){const date=new Date(day+'T00:00:00Z');if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==day)throw Error('Ngày của dữ liệu CRM đã lưu không hợp lệ.');}
  if(!['CD','MESS'].includes(channel)||startDate>endDate)throw Error('Kênh hoặc khoảng ngày CRM không hợp lệ.');
  const stamp=day=>day.slice(8)+'.'+day.slice(5,7),full=day=>stamp(day)+'.'+day.slice(0,4);
  const range=startDate===endDate?stamp(startDate):startDate.slice(0,7)===endDate.slice(0,7)?startDate.slice(8)+'-'+stamp(endDate):startDate.slice(0,4)===endDate.slice(0,4)?stamp(startDate)+'-'+stamp(endDate):full(startDate)+'-'+full(endDate);
  return 'CRM_'+channel+'_'+range+'.xlsx';
}
function crmApiDownloadNumber(value,field){
  if(!['number','string'].includes(typeof value)||!/^\d+$/.test(String(value)))throw Error('Dữ liệu CRM đã lưu thiếu hoặc sai '+field+'.');
  const n=Number(value);if(!Number.isSafeInteger(n)||n<0)throw Error('Dữ liệu CRM vượt giới hạn '+field+'.');return n;
}
function crmApiDownloadRow(row){
  if(!row||typeof row.code!=='string'||!row.code.trim())throw Error('Dữ liệu CRM đã lưu thiếu mã.');
  const out={code:row.code};
  for(const field of ['mess','contacts','orders','revenue'])out[field]=crmApiDownloadNumber(row[field],field);
  for(const field of ['processed','successRevenue','successOrders','personId','schoolLevelId'])if(row[field]!==undefined&&row[field]!==null)out[field]=crmApiDownloadNumber(row[field],field);
  for(const field of ['contentId','fanpage'])if(row[field]!==undefined&&row[field]!==null){if(typeof row[field]!=='string')throw Error('CRM đã lưu sai '+field+'.');out[field]=row[field];}
  return out;
}
function crmApiDownloadUsers(users=[]){
  if(!Array.isArray(users))throw Error('CRM đã lưu sai danh sách nhân sự.');
  return users.map(person=>({id:crmApiDownloadNumber(person.id,'ID nhân sự'),crmName:String(person.crmName||''),userName:String(person.userName||'')}));
}
function crmApiDownloadSourceRows(cache){
  let rows;
  if(Array.isArray(cache.rows))rows=cache.rows.map(crmApiDownloadRow);
  else{
    const matrix=C.parseDelimitedMatrix(cache.tsv||'','\t'),expected=['Mã','Master_id','Số hội thoại','Số contact','Số đơn','DT khởi tạo'];
    if(matrix.length===0||expected.some((h,i)=>matrix[0][i]!==h))throw Error('Bộ nhớ CRM cũ chưa có dữ liệu nguồn hợp lệ. Bấm Lấy CRM lại.');
    rows=matrix.slice(1).map(line=>crmApiDownloadRow({code:line[0],mess:line[2],contacts:line[3],orders:line[4],revenue:line[5]}));
  }
  if(!Number.isSafeInteger(cache.totalRows)||cache.totalRows<0||rows.length!==cache.totalRows)throw Error('Dữ liệu CRM đã lưu chưa đủ dòng. Bấm Lấy CRM lại.');
  return rows;
}
function crmApiDownloadContext(cache){
  let parsed,scope;try{parsed=JSON.parse(cache.signature);scope=JSON.parse(parsed[0]);}catch{throw Error('Không xác minh được lần lấy CRM đã lưu. Bấm Lấy CRM lại.');}
  if(!Array.isArray(scope)||scope.length!==3||scope[0]!==user().id||scope[1]!==wh().id||scope[2]!==db.session.channel)throw Error('Dữ liệu CRM không thuộc hồ sơ/Kho/kênh hiện tại.');
  const profile=cache.profile||scope[0],warehouse=cache.warehouseId||scope[1],channel=cache.channel||scope[2];
  if(profile!==scope[0]||warehouse!==scope[1]||channel!==scope[2]||cache.startDate!==parsed[1]||cache.endDate!==parsed[2])throw Error('Thông tin lần lấy CRM đã lưu không khớp.');
  let people;
  if(Array.isArray(cache.users))people=crmApiDownloadUsers(cache.users);
  else{const who=Array.isArray(parsed[3])?parsed[3]:[];people=who[0]==='ids'?who.slice(1).map(id=>({id:crmApiDownloadNumber(id,'ID nhân sự'),crmName:'ID '+id,userName:''})):who.map(name=>({crmName:String(name),userName:''}));}
  return {profile,warehouse,channel,startDate:cache.startDate,endDate:cache.endDate,loadedAt:String(cache.loadedAt||''),people};
}
function crmApiDownloadPayload(cache,grouped){
  if(!cache)throw Error('Bấm Lấy CRM trước khi tải file.');
  const context=crmApiDownloadContext(cache),name=crmApiDownloadName(context.channel,context.startDate,context.endDate),source=crmApiDownloadSourceRows(cache);
  if(!Array.isArray(grouped))throw Error('Chưa đọc được bảng mã CRM.');
  const codes=grouped.map(crmApiDownloadRow);
  for(const field of ['mess','contacts','orders','revenue']){
    const sum=rows=>rows.reduce((total,row)=>{const n=total+row[field];if(!Number.isSafeInteger(n))throw Error('Tổng CRM vượt giới hạn.');return n;},0);
    if(sum(source)!==sum(codes))throw Error('Tổng bảng mã không khớp dữ liệu nguồn CRM. Bấm Lấy CRM lại.');
  }
  const mess=context.channel==='MESS',metricHeaders=mess?['Số hội thoại','Số contact','Số đơn','DT khởi tạo']:['Số contact','Số đơn','DT khởi tạo'],metrics=row=>mess?[row.mess,row.contacts,row.orders,row.revenue]:[row.contacts,row.orders,row.revenue];
  const people=new Map(context.people.filter(p=>p.id).map(p=>[p.id,p.crmName]));
  const sourceHeaders=mess?['Mã','Nhân sự CRM','ID nhân sự','Fanpage','Content ID',...metricHeaders,'Đơn thành công','DT thành công']:['Mã','Nhân sự CRM','ID nhân sự','Cấp học',...metricHeaders,'Contact đã xử lý','DT thành công'];
  const sourceValues=source.map(row=>[row.code,people.get(row.personId)||'',row.personId===undefined?'':String(row.personId),...(mess?[row.fanpage||'',row.contentId||'']:[row.schoolLevelId===1?'Tiểu học':row.schoolLevelId===5?'THCS':row.schoolLevelId===undefined?'':String(row.schoolLevelId)]),...metrics(row),...(mess?[row.successOrders??'',row.successRevenue??'']:[row.processed??'',row.successRevenue??''])]);
  const snapshot=JSON.parse(JSON.stringify({name,context,sheets:[{name:'Theo mã',headers:['Mã',...metricHeaders],rows:codes.map(row=>[row.code,...metrics(row)])},{name:'Dữ liệu nguồn',headers:sourceHeaders,rows:sourceValues}]}));
  return snapshot;
}
const crmApiDownloadPending=new Set();
function crmApiDownloadControl(){
  const scope=crmApiScope(),s=crmApiState(),disabled=!s.cache||crmApiPending.has(scope);
  return '<div class="crm-api-download"><button type="button" class="btn" data-action="crm-api-download" aria-label="Tải toàn bộ dữ liệu CRM đã lấy" title="Tải Excel của lần lấy CRM thành công gần nhất, gồm Theo mã và Dữ liệu nguồn" '+(disabled?'disabled':'')+'>↓ Tải CRM</button></div>';
}
async function crmApiDownload(){
  const scope=crmApiScope(),state=crmApiState();
  if(state.source!=='api'||!state.cache)throw Error('Bấm Lấy CRM trước khi tải file.');
  if(crmApiPending.has(scope))throw Error('Đợi lấy CRM hoàn tất rồi tải file.');
  if(crmApiDownloadPending.has(scope))return;
  const snapshot=crmApiDownloadPayload(state.cache,crmData()),ticket=capture();
  crmApiDownloadPending.add(scope);
  try{
    const wb=new ExcelJS.Workbook(),c=snapshot.context;
    wb.creator='Siêu Ads';wb.title=snapshot.name;wb.subject=crmApiDateLabel(c.startDate)+' – '+crmApiDateLabel(c.endDate);wb.description='CRM API · '+c.channel+' · '+c.profile;
    const note=['Nguồn: CRM API','Hồ sơ: '+c.profile,'Kho: '+c.warehouse,'Kênh: '+c.channel,'Từ ngày: '+crmApiDateLabel(c.startDate),'Đến ngày: '+crmApiDateLabel(c.endDate),'Nhân sự: '+(c.people.map(p=>p.crmName||p.id).join(' · ')||'Không lưu trong bộ nhớ cũ'),'Lấy lúc: '+c.loadedAt].join('\n');
    for(const table of snapshot.sheets){
      const sheet=wb.addWorksheet(table.name);sheet.addRow(table.headers);sheet.addRows(table.rows);
      sheet.getRow(1).font={bold:true};sheet.getCell('A1').note=note;sheet.views=[{state:'frozen',xSplit:1,ySplit:1}];
      sheet.autoFilter={from:{row:1,column:1},to:{row:1,column:table.headers.length}};
      table.headers.forEach((header,index)=>{const col=sheet.getColumn(index+1),isText=/^(Mã|Nhân sự CRM|ID nhân sự|Fanpage|Content ID|Cấp học)$/.test(header);col.width=header==='Mã'?32:header==='Fanpage'?36:header==='Nhân sự CRM'?26:header==='Content ID'?24:20;col.numFmt=isText?'@':'#,##0';});
    }
    const buffer=await wb.xlsx.writeBuffer();
    if(scope!==crmApiScope()||ticket!==capture()||ui.view!=='report')throw Error('Hồ sơ/Kho đã đổi. Chưa tải file CRM; quay lại đúng hồ sơ rồi thử lại.');
    download(snapshot.name,buffer,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    notice('Đã tạo file '+snapshot.name,'success');return {name:snapshot.name,codeRows:snapshot.sheets[0].rows.length,sourceRows:snapshot.sheets[1].rows.length};
  }finally{crmApiDownloadPending.delete(scope);}
}

const crmApiOriginalReportData=reportData;
reportData=function(){const d=crmApiOriginalReportData();if(crmApiState().source==='api'&&!crmApiReady()&&!d.pre.errors.some(e=>e.code==='CRM_API_NOT_READY')){d.pre.errors.push({code:'CRM_API_NOT_READY',title:'CRM chưa sẵn sàng',detail:crmApiState().error||'Bấm Lấy CRM cho đúng ngày và nhân sự đang chọn.',traces:[]});d.ready=false;}return d;};
window.SieuOffline.reportData=reportData;
const crmApiOriginalPerform=perform;
perform=async function(action,a={},el){
  if(action==='crm-api-open-range')return crmApiRangeOpen();
  if(action==='crm-api-range-nav'){if(crmApiRangeDraft){crmApiRangeDraft.month=crmApiRangeMonth(crmApiRangeDraft.month,Number(a.delta)>0?1:-1);crmApiRangeRender();}return;}
  if(action==='crm-api-range-day')return crmApiRangeDay(a.day);
  if(action==='crm-api-range-apply')return crmApiRangeApply();
  if(action==='crm-api-range-cancel')return crmApiRangeClose();
  if(action==='view')crmApiRangeClose();
  if(action==='crm-api-source'){const s=crmApiState();s.source=a.source==='api'?'api':'manual';s.error='';crmApiInvalidate();save();render();return;}
  if(action==='crm-api-period'){crmApiSetReportPeriod(a.period);return;}
  if(action==='crm-api-config'){crmApiStop();return crmApiOpenConfig();}
  if(action==='crm-api-person-search')return crmApiPeopleSearch();
  if(action==='crm-api-person-add')return crmApiPeopleAdd(a.index);
  if(action==='crm-api-person-remove')return crmApiPeopleRemove(a.index);
  if(action==='crm-api-save-config')return crmApiSaveConfig();
  if(action==='crm-api-stop')return crmApiStop();
  if(action==='crm-api-load')return crmApiLoad();
  if(action==='crm-api-download')return crmApiDownload();
  if(action==='crm-api-preview-page'){const s=crmApiState();s.previewPage=Math.max(0,(s.previewPage||0)+(Number(a.delta)>0?1:-1));render();return;}
  if(['export-report','copy-report','export-report-tsv'].includes(action)&&!crmApiReady())throw Error('CRM chưa sẵn sàng. Lấy lại dữ liệu trước khi xuất.');
  return crmApiOriginalPerform(action,a,el);
};
document.addEventListener('click',e=>{if(crmApiRangeDraft&&!e.target.closest?.('#crm-api-range-popup,[data-action="crm-api-open-range"]'))crmApiRangeClose();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&crmApiRangeDraft){e.preventDefault();crmApiRangeClose();document.querySelector('[data-action="crm-api-open-range"]')?.focus();}});
document.addEventListener('input',e=>{if(!e.target.matches?.('[data-crm-api-search]'))return;const s=crmApiState();s.previewQuery=e.target.value;s.previewPage=0;const target=document.querySelector('#crm-api-panel .crm-api-preview-results');if(target)target.innerHTML=crmApiPreviewResults(reportData());});
document.addEventListener('change',e=>{if(!e.target.matches?.('[data-crm-api-person]')||!crmApiPeopleCurrent(crmApiPeopleDraft)||crmApiPeopleDraft.busy)return;const p=crmApiPeopleDraft.people[Number(e.target.dataset.crmApiPerson)];if(p)p.selected=e.target.checked;});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches?.('[data-crm-api-person-search]')){e.preventDefault();safely(()=>crmApiPeopleSearch());}});
// No polling, no fetch on render, date input or route changes.
