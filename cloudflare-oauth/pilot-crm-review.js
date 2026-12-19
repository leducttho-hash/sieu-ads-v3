// Keep CRM uploads separate from the API cache. The legacy reader receives only
// a validated, canonical TSV. Batch boundaries live alongside the visible text.
const intakeMetrics={
  code:['Mã','ma','maqc','maquangcao','macontent','masterid','code'],
  mess:['Số hội thoại','mess','sohoithoai','conversationcount','luotbatdaucuoctrochuyenquatinnhan','somess'],
  contact:['Số contact','contact','contacts','socontact','socontacts','sdt','sodienthoai','sodienthoaimangve','contactcount'],
  orders:['Số đơn','don','donkhoitao','sodon','donhang','sodonkhoitao','ordercount'],
  dtkt:['DT khởi tạo','dtkt','dtkhoitao','doanhthukhoitao','doanhthu'],
  dttc:['DT thành công','dttc','dtthanhcong','doanhthuthanhcong']
};
function crmCanonical(rows){
  return [Object.values(intakeMetrics).map(a=>a[0]),...rows].map(row=>row.map(tsvCell).join('\t')).join('\n');
}
function crmInteger(raw,money){
  const text=String(raw??'').trim();
  const v=money?text.replace(/\s*(?:đ|₫|vnd)$/i,''):text;
  if(!/^(?:\d+|\d{1,3}([., \u00a0])\d{3}(?:\1\d{3})*)$/.test(v))return null;
  const n=Number(v.replace(/\D/g,''));
  return Number.isSafeInteger(n)?n:null;
}
function crmTable(p){
  const m=p.sheets[p.sheet].matrix,mess=db.session.channel==='MESS',keys=Object.keys(intakeMetrics);
  const required=keys.filter(k=>k!=='dttc'&&(mess||k!=='mess'));
  const col=(r,k)=>r.reduce((a,v,i)=>intakeMetrics[k].slice(1).includes(intakeNorm(v))?[...a,i]:a,[]);
  if(!p.cols){
    if(!p.fixed){
      const at=m.slice(0,30).findIndex(r=>col(r,'code').length||keys.filter(k=>col(r,k).length).length>=2);
      p.header=at+1;
    }
    const h=m[p.header-1]||[];
    p.cols=Object.fromEntries(keys.map(k=>{
      const hits=col(h,k);
      const preferred=k==='code'?(mess?'masterid':'ma'):k==='dtkt'?'dtkhoitao':'';
      const exact=preferred?hits.filter(i=>intakeNorm(h[i])===preferred):[];
      return [k,hits.length===1?hits[0]:exact.length===1?exact[0]:-1];
    }));
  }
  const idx=p.cols,missing=required.filter(k=>idx[k]<0);
  const used=Object.values(idx).filter(i=>i>=0),rows=[],preview=[],issues=[],totals=[0,0,0,0,0,0];
  let error='';
  if(missing.length)error='Cần chọn cột '+missing.map(k=>intakeMetrics[k][0]).join(', ')+'.';
  else if(new Set(used).size!==used.length)error='Không dùng một cột cho hai chỉ số.';
  const header=m[p.header-1]||[];
  if(idx.dtkt>=0&&col(header,'dttc').includes(idx.dtkt))error='DT thành công không thể dùng làm DT khởi tạo.';
  const dims=[['nhansu','marketer','tenmarketer','nhanvien'],['ngay','ngaybaocao','date','khoangthoigian','kybaocao'],['pageid','fanpageid','page','tenpage','fanpage']];
  const dimCols=dims.map(group=>header.findIndex(h=>group.includes(intakeNorm(h))));
  const scope=dimCols.map(()=>new Set());
  for(let i=p.header;i<m.length;i++){
    const line=m[i];
    if(!line.some(x=>String(x??'').trim()))continue;
    const raw=String(line[idx.code]??'').trim();
    if(/^(tổng( cộng)?|grand total|total)$/i.test(raw))continue;
    if(preview.length<5)preview.push({'Dòng':i+1,...Object.fromEntries(keys.map(k=>[intakeMetrics[k][0],line[idx[k]]??'—']))});
    if(error)continue;
    if(!raw||!rk(raw)||intakeMetrics.code.includes(intakeNorm(raw))||/[\t\r\n]/.test(raw)){issues.push((i+1)+' (mã hoặc tiêu đề lặp)');continue;}
    const row=[raw];
    for(let j=1;j<keys.length;j++){
      const k=keys[j],v=line[idx[k]];
      if(idx[k]<0||(k==='dttc'&&!String(v??'').trim())){row.push('');continue;}
      const n=crmInteger(v,j>=4);
      if(n===null||!Number.isSafeInteger(totals[j]+n)){issues.push((i+1)+' ('+intakeMetrics[k][0]+')');break;}
      totals[j]+=n;row.push(n);
    }
    if(row.length!==keys.length)continue;
    dimCols.forEach((c,j)=>scope[j].add(String(line[c]??'').trim().normalize('NFKC').toLowerCase()));
    rows.push(row);
  }
  if(!error&&issues.length)error='Kiểm tra dòng '+issues.slice(0,8).join(', ')+'. Không tự chuyển ô trống, số âm hay lỗi thành 0.';
  if(!error&&!rows.length)error='Chưa có dòng CRM hợp lệ.';
  const dimensions=scope.map(set=>set.has('')?[]:[...set].sort());
  const zero=!!rows.length&&totals.slice(1,5).every(n=>n===0);
  return {rows,preview,totals,error,dimensions,zero,keys,required};
}
function crmStored(text){
  if(!text?.trim())return {rows:[],dimensions:[],error:''};
  return crmTable({sheet:0,sheets:[{matrix:C.parseDelimitedMatrix(text,'\t')}],header:1,fixed:true});
}
function crmDigest(rows){return JSON.stringify(rows.map(row=>JSON.stringify([String(row[0]).normalize('NFKC').toUpperCase(),...row.slice(1)])).sort());}
function crmReview(p){
  const data=crmTable(p),{preview,rows,dimensions,totals,keys,required}=data;
  let fields=keys.map(k=>intakeColumn(p,k,intakeMetrics[k][0]+(required.includes(k)?' *':' (tùy chọn)'))).join('');
  if(data.error)return {preview,fields,error:data.error};
  const r=report(),prior=r.crmPaste||'',old=crmStored(prior);
  const incoming={size:rows.length,dimensions,name:p.name};
  const batches=!old.error&&r.crmBatches?.stamp===fingerprint(prior)&&Array.isArray(r.crmBatches.list)?r.crmBatches.list:[{size:old.rows.length,dimensions:old.dimensions}];
  const digest=crmDigest(rows);
  let offset=0,same=-1,duplicate=false,overlap=false;
  const known=ds=>ds.length===3&&ds.every((v,i)=>v.length||(i===2&&db.session.channel==='CD'));
  for(const [i,b] of batches.entries()){
    const slice=old.rows.slice(offset,offset+b.size);offset+=b.size;
    const distinct=dimensions.some((v,j)=>v.length&&b.dimensions[j]?.length&&!v.some(x=>b.dimensions[j].includes(x)));
    if(!distinct&&crmDigest(slice)===digest)duplicate=true;
    if(known(dimensions)&&JSON.stringify(dimensions)===JSON.stringify(b.dimensions))same=i;
    if(!distinct)overlap=true;
  }
  let info=msg(rows.length+' dòng · '+keys.slice(1).filter(k=>p.cols[k]>=0).map(k=>intakeMetrics[k][0]+' '+fmt(totals[keys.indexOf(k)])).join(' · '),'info');
  if(dimensions.some(a=>a.length))info+=msg(dimensions.map((a,i)=>['Nhân sự','Kỳ','Page'][i]+' '+(a.slice(0,3).join(', ')||'chưa rõ')).join(' · '));
  if(!old.error&&prior&&(duplicate||crmDigest(old.rows)===digest&&overlap)){
    return {preview,fields,info,error:'Nguồn trùng dữ liệu đã nhập. Không cộng lần nữa.'};
  }
  let next=rows,list=[incoming],label='Xác nhận nhập',risk=data.zero;
  if(data.zero)info+=msg('Tất cả chỉ số đều bằng 0. Kiểm tra lại kỳ và cột CRM.','warn');
  if(prior.trim()){
    const options=[['replace',same>=0?'Thay đúng nguồn cùng kỳ':'Thay toàn bộ CRM dán/file']];
    if(!old.error&&same<0)options.push(['append','Cộng thêm nguồn khác']);
    const append=(p.mode==='append'||(!p.mode&&!overlap))&&options.length>1;
    fields+='<label>Cách cập nhật<select data-intake-choice="mode">'+options.map(([k,t])=>intakeOption(k,t,append?'append':'replace')).join('')+'</select></label>';
    if(append){
      list=[...batches,incoming];next=[...old.rows,...rows];label='Xác nhận cộng thêm';
    }else if(same>=0&&!old.error){
      const at=batches.slice(0,same).reduce((n,b)=>n+b.size,0);
      list=batches.slice();list[same]=incoming;
      next=[...old.rows.slice(0,at),...rows,...old.rows.slice(at+batches[same].size)];
      label='Xác nhận thay nguồn';
    }else label='Xác nhận thay toàn bộ';
    info+=msg('Hiện có '+old.rows.length+' dòng · Sau cập nhật '+next.length+' dòng. '+(old.error?'Nguồn cũ chưa đọc được.':overlap&&same<0?'Phạm vi trùng hoặc thiếu thông tin nhân sự, kỳ, Page.':''));
    risk ||= !!old.error||same<0&&(!append||overlap);
  }
  if(risk)info+='<label><input type="checkbox" id="intake-risk"> Tôi đã kiểm tra nguồn và cách cập nhật số liệu</label>';
  C.assertImportedRowCount(next.length,p.name);
  const text=crmCanonical(next);
  return {preview,fields,info,risk,label,text,batches:{stamp:fingerprint(text),list},done:'Đã cập nhật '+next.length+' dòng CRM'};
}
function crmManualCheck(r,pre){
  if(crmApiState().source==='api'||!r.crmPaste?.trim())return;
  const data=crmStored(r.crmPaste);
  if(data.error)pre.errors.push({code:'CRM_COLUMNS',title:'Kiểm tra cột CRM',detail:data.error,traces:[]});
  else if(data.zero&&r.crmBatches?.stamp!==fingerprint(r.crmPaste))pre.warnings.push({code:'CRM_ZERO',id:'zero-'+fingerprint(r.crmPaste),title:'CRM toàn số 0',detail:'Kiểm tra lại các cột và khoảng ngày trước khi xuất.',traces:[]});
}
