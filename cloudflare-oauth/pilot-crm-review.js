// Civil dates, independent of the host timezone. No guessing on invalid dates.
function intakeDay(value){
  const s=String(value??'').trim();
  if(/^\d{5}(?:\.\d+)?$/.test(s))return new Date((Math.floor(Number(s))-25569)*86400000).toISOString().slice(0,10);
  const match=s.match(/^(\d{4}|\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{1,2})(?:[T ]\d\d?:\d\d(?::\d\d(?:\.\d+)?)?Z?)?$/);
  if(!match)return '';
  const [,a,b,c]=match,[y,m,d]=a.length===4?[+a,+b,+c]:[+c,+b,+a];
  const dt=new Date(Date.UTC(y,m-1,d));
  return y>=1900&&dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?dt.toISOString().slice(0,10):'';
}
function intakeRange(first,last){
  const s=String(first??'').trim(),day=intakeDay(s);
  let parts=day?[day,day]:s.split(/\s*(?:[–—→~]|đến|\bto\b|\s+-\s+|(?<=\d{4})-(?=\d{1,2}\/))\s*/i).map(intakeDay);
  if(last!==undefined)parts=[day,intakeDay(last)];
  return parts.length===2&&parts[0]&&parts[1]&&parts[0]<=parts[1]?parts:['',''];
}
function intakePeriodReader(header){
  const keys=header.map(intakeNorm),find=list=>keys.findIndex(k=>list.includes(k));
  const start=find(['batdaubaocao','ngaybatdau','tungay','datefrom','reportingstarts','startdate','datestart']);
  const end=find(['ketthucbaocao','ngayketthuc','denngay','dateto','reportingends','enddate','datestop']);
  const period=find(['ngay','ngaybaocao','date','day','khoangthoigian','kybaocao','daterange']);
  return row=>period>=0?intakeRange(row[period]):intakeRange(row[start],row[end]??'');
}
function intakeIdentity(v){
  return String(v??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
}
function crmScopeRelation(a,b){
  // A pre-upgrade batch only stored individual sets. Never reconstruct a
  // cartesian product of people, Pages and dates from them.
  if(!a?.length||!b?.length)return 'unknown';
  const complete=x=>x.every(([who,page,from,to])=>who&&from&&to&&(page||db.session.channel==='CD'));
  if(complete(a)&&complete(b)&&JSON.stringify(a)===JSON.stringify(b))return 'same';
  let unknown=false;
  for(const [who,page,from,to] of a)for(const [other,site,start,end] of b){
    if((who&&other&&who!==other)||(page&&site&&page!==site)||(from&&start&&(from>end||to<start)))continue;
    if(who&&other&&from&&start&&((page&&site)||db.session.channel==='CD'&&!page&&!site))return 'overlap';
    unknown=true;
  }
  return unknown?'unknown':'separate';
}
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
  const dims=[['nhansucrm','nhansu','marketer','tenmarketer','nhanvien','idnhansu','marketerid'],[],['pageid','fanpageid','page','tenpage','fanpage']];
  const dimCols=dims.map(group=>group.map(k=>header.findIndex(h=>intakeNorm(h)===k)).find(i=>i>=0)??-1);
  const period=intakePeriodReader(header),scopes=new Map(),scopeKeys=[],seen=new Map(),repeated=[];
  const identifiers=header.map((v,i)=>['adid','idquangcao','idqc','idgiaodich','recordid','conversationid','orderid'].includes(intakeNorm(v))?i:-1).filter(i=>i>=0);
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
      if(idx[k]<0||((k==='dttc'||!mess&&k==='mess')&&!String(v??'').trim())){row.push('');continue;}
      const n=crmInteger(v,j>=4);
      if(n===null||!Number.isSafeInteger(totals[j]+n)){issues.push((i+1)+' ('+intakeMetrics[k][0]+')');break;}
      totals[j]+=n;row.push(n);
    }
    if(row.length!==keys.length)continue;
    const who=intakeIdentity(line[dimCols[0]]),page=intakeIdentity(line[dimCols[2]]),[from,to]=period(line);
    const tuple=[who,page,from,to],key=JSON.stringify(tuple);
    scopes.set(key,tuple);scopeKeys.push(key);
    [who,from===to?from:from+' → '+to,page].forEach((v,j)=>scope[j].add(v));
    const identity=JSON.stringify([key,intakeIdentity(raw),...row.slice(1),...identifiers.map(j=>line[j])]);
    if(seen.has(identity))repeated.push(seen.get(identity)+' và '+(i+1));else seen.set(identity,i+1);
    rows.push(row);
  }
  if(!error&&issues.length)error='Kiểm tra dòng '+issues.slice(0,8).join(', ')+'. Không tự chuyển ô trống, số âm hay lỗi thành 0.';
  if(!error&&!rows.length)error='Chưa có dòng CRM hợp lệ.';
  const dimensions=scope.map(set=>set.has('')?[]:[...set].sort());
  const zero=!!rows.length&&totals.slice(1,5).every(n=>n===0);
  const sorted=[...scopes.keys()].sort(),positions=new Map(sorted.map((k,i)=>[k,i]));
  return {rows,preview,totals,error,dimensions,zero,keys,required,repeated,scopes:sorted.map(k=>scopes.get(k)),indices:scopeKeys.map(k=>positions.get(k))};
}
function crmStored(text){
  if(!text?.trim())return {rows:[],dimensions:[],error:''};
  return crmTable({sheet:0,sheets:[{matrix:C.parseDelimitedMatrix(text,'\t')}],header:1,fixed:true});
}
function crmDigest(rows,indices){return JSON.stringify(rows.map((row,i)=>JSON.stringify([indices?.[i],String(row[0]).normalize('NFKC').toUpperCase(),...row.slice(1)])).sort());}
function crmReview(p){
  const data=crmTable(p),{preview,rows,dimensions,totals,keys,required}=data;
  let fields=keys.map(k=>intakeColumn(p,k,intakeMetrics[k][0]+(required.includes(k)?' *':' (tùy chọn)'))).join('');
  if(data.error)return {preview,fields,error:data.error};
  const r=report(),prior=r.crmPaste||'',old=crmStored(prior);
  const incoming={size:rows.length,scopes:data.scopes,indices:data.indices,name:p.name};
  const batches=!old.error&&r.crmBatches?.stamp===fingerprint(prior)&&Array.isArray(r.crmBatches.list)?r.crmBatches.list:[{size:old.rows.length,scopes:old.scopes,indices:old.indices}];
  const digest=crmDigest(rows);
  let offset=0,same=-1,duplicate=false,unknown=false;
  const overlap=[];
  for(const [i,b] of batches.entries()){
    const slice=old.rows.slice(offset,offset+b.size);offset+=b.size;
    const relation=crmScopeRelation(incoming.scopes,b.scopes);
    if(relation==='separate')continue;
    if(relation==='same'){
      same=i;
      if(crmDigest(slice,b.indices)===crmDigest(rows,incoming.indices))duplicate=true;
    }else if(relation==='overlap')overlap.push(i);
    else{
      unknown=true;
      if(crmDigest(slice)===digest)duplicate=true;
    }
  }
  let info=msg(rows.length+' dòng · '+keys.slice(1).filter(k=>p.cols[k]>=0).map(k=>intakeMetrics[k][0]+' '+fmt(totals[keys.indexOf(k)])).join(' · '),'info');
  if(dimensions.some(a=>a.length))info+=msg(dimensions.map((a,i)=>['Nhân sự','Kỳ','Page'][i]+' '+(a.slice(0,3).join(', ')||'chưa rõ')).join(' · '));
  if(!old.error&&prior&&(duplicate||unknown&&crmDigest(old.rows)===digest)){
    return {preview,fields,info,error:'Nguồn trùng dữ liệu đã nhập. Không cộng lần nữa.'};
  }
  let next=rows,list=[incoming],label='Xác nhận nhập',risk=data.zero||data.repeated.length>0;
  if(data.zero)info+=msg('Tất cả chỉ số đều bằng 0. Kiểm tra lại kỳ và cột CRM.','warn');
  if(data.repeated.length)info+=msg('Dòng giống nhau tại '+data.repeated.slice(0,8).join(', ')+'. Nếu tiếp tục, số liệu của các dòng này sẽ được cộng.','warn');
  if(prior.trim()){
    const index=same>=0?same:overlap.length===1?overlap[0]:-1;
    const options=[['replace',index>=0?'Thay nguồn '+(batches[index].name||index+1):'Thay toàn bộ CRM dán/file']];
    if(!old.error&&same<0&&!overlap.length)options.push(['append','Cộng thêm nguồn khác']);
    const append=(p.mode==='append'||(!p.mode&&!unknown))&&options.length>1;
    fields+='<label>Cách cập nhật<select data-intake-choice="mode">'+options.map(([k,t])=>intakeOption(k,t,append?'append':'replace')).join('')+'</select></label>';
    if(append){
      list=[...batches,incoming];next=[...old.rows,...rows];label='Xác nhận cộng thêm';
    }else if(index>=0&&!old.error){
      const at=batches.slice(0,index).reduce((n,b)=>n+b.size,0);
      list=batches.slice();list[index]=incoming;
      next=[...old.rows.slice(0,at),...rows,...old.rows.slice(at+batches[index].size)];
      label='Xác nhận thay nguồn';
    }else label='Xác nhận thay toàn bộ';
    if(overlap.length){
      const priorRanges=overlap.flatMap(i=>batches[i].scopes.map(s=>s.slice(2).join(' → ')));
      info+=msg('Trùng kỳ với '+[...new Set(priorRanges)].slice(0,3).join(', ')+'. Không cộng số tổng giao nhau. Kiểm tra phần bị thay hoặc nhập lại các kỳ tách biệt.','warn');
      if(overlap.length>1||same>=0)return {fields,preview,info,error:'Kỳ mới chồng nhiều nguồn. Hãy tách theo ngày hoặc dùng một báo cáo tổng đã đối chiếu.'};
    }
    info+=msg('Hiện có '+old.rows.length+' dòng · Sau cập nhật '+next.length+' dòng. '+(old.error?'Nguồn cũ chưa đọc được.':unknown?'Chưa đủ thông tin để loại trừ trùng nhân sự, kỳ, Page.':''));
    risk ||= !!old.error||unknown||overlap.length>0||same<0&&!append;
  }
  if(risk)info+='<label><input type="checkbox" id="intake-risk"> Tôi đã kiểm tra nguồn và cách cập nhật số liệu</label>';
  C.assertImportedRowCount(next.length,p.name);
  const text=crmCanonical(next);
  return {preview,fields,info,risk,label,text,batches:{version:2,stamp:fingerprint(text),list},done:'Đã cập nhật '+next.length+' dòng CRM'};
}
function crmManualCheck(r,pre){
  if(crmApiState().source==='api'||!r.crmPaste?.trim())return;
  const data=crmStored(r.crmPaste);
  if(data.error)pre.errors.push({code:'CRM_COLUMNS',title:'Kiểm tra cột CRM',detail:data.error,traces:[]});
  else if(['mess','contacts','orders','revenue'].some((field,i)=>data.totals[i+1]!==pre.totals[field+'Input']))pre.errors.push({code:'CRM_IMPORT_MISMATCH',title:'Sai tổng CRM',detail:'Kiểm tra mã và các cột nguồn trước khi xuất.',traces:[]});
  else if(data.repeated.length&&(r.crmBatches?.version!==2||r.crmBatches?.stamp!==fingerprint(r.crmPaste)))pre.warnings.push({code:'CRM_REPEAT',id:'crm-repeat',title:'CRM có dòng giống nhau',detail:'Kiểm tra '+data.repeated.slice(0,8).join(', ')+' trước khi cộng.',traces:[]});
  else if(data.zero&&r.crmBatches?.stamp!==fingerprint(r.crmPaste))pre.warnings.push({code:'CRM_ZERO',id:'zero-'+fingerprint(r.crmPaste),title:'CRM toàn số 0',detail:'Kiểm tra lại các cột và khoảng ngày trước khi xuất.',traces:[]});
}
