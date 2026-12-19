// Keep only mapped metrics and identifiers used for comparison, never the workbook.
function metaRows(header,data,map){
  const keys=header.map(intakeNorm),find=names=>keys.findIndex(k=>names.includes(k));
  const account=find(['accountid','idtaikhoan','idtaikhoanquangcao','adaccountid','idtkqc']);
  const levels=[
    ['ad',['adid','idquangcao','idqc','idad']],
    ['group',['adsetid','idnhomquangcao','idnhomqc']],
    ['campaign',['campaignid','idchiendich']]
  ].map(([kind,names])=>[kind,find(names)]);
  const period=intakePeriodReader(header),rows=[];
  for(const line of data){
    const amount=C.parseReportNumber(line[map.spend]);
    if(amount<=0)continue;
    const name=intakeIdentity(line[map.code]);
    const [level,col]=levels.find(([,j])=>j>=0&&intakeIdentity(line[j]))||['name',-1];
    rows.push([intakeIdentity(line[account]).replace(/^act_/,''),
      level,intakeIdentity(line[col]).replace(/^(?:a|as|cg):/,''),...period(line),name,amount,C.parseReportNumber(line[map.result])]);
  }
  return rows;
}
function metaSignature(rows){
  return JSON.stringify(rows.map(row=>JSON.stringify(row)).sort());
}
function metaMatch(incoming,stored){
  if(!stored?.length||!incoming.length)return 'none';
  if(incoming.length===stored.length&&metaSignature(incoming)===metaSignature(stored))return 'duplicate';
  const byId=new Map(),byName=new Map();
  for(const row of stored){
    for(const [key,index] of [[row[1]+'|'+row[2],byId],[row[5],byName]]){
      if(index===byId&&!row[2]||!key)continue;
      if(!index.has(key))index.set(key,[]);
      index.get(key).push(row);
    }
  }
  for(const [account,level,id,from,to,name] of incoming){
    for(const rows of [id&&byId.get(level+'|'+id),byName.get(name)]){
      if(!rows)continue;
      for(const [acct,kind,entity,start,end] of rows){
        if(account&&acct&&account!==acct)continue;
        if(level===kind&&id&&entity&&id!==entity)continue;
        if(from&&start&&(to<start||from>end))continue;
        return 'overlap';
      }
    }
  }
  return 'none';
}
function metaPlan(p){
  const m=p.sheets[p.sheet].matrix,header=m[p.header-1]||[],sources=report().sources;
  const error=C.validateMetaMapping(header,p.mapping);
  if(error)return {error,html:''};
  const records=metaRows(header,m.slice(p.header),p.mapping);
  if(!records.length)return {error:'Không có dòng chi tiêu dương. Kiểm tra cột và dữ liệu Meta.',html:msg('Thiếu chi tiêu dương.','warn')};
  const repeated=records.length!==new Set(records.map(row=>JSON.stringify(row))).size;
  const hits=[],same=sources.findIndex(s=>s.name===p.name);
  let block='';
  const names=new Set(records.map(x=>x[5]));
  for(const [i,source] of sources.entries()){
    const match=metaMatch(records,source.metaRowsV2);
    if(match==='duplicate'){block='Trùng dữ liệu Meta với '+source.name+'. Giữ nguyên chi tiêu.';break;}
    const legacy=!source.metaRowsV2&&source.rows.some(row=>row.traces?.some(t=>names.has(intakeIdentity(t.rawCode))));
    if(match==='overlap'||legacy)hits.push(i);
  }
  const index=p.metaPick??(p.replaceSourceName?same:hits.length===1?hits[0]:-1);
  const other=hits.filter(i=>i!==index);
  const risk=repeated||other.length>0||index>=0&&!p.replaceSourceName;
  let html=msg(records.length+' dòng chi tiêu dương · '+fmt(records.reduce((n,x)=>n+x[6],0))+' đ');
  if(block)return {error:block,html:html+msg(block,'error')};
  if(sources.length&&!p.replaceSourceName){
    html+='<label>Cập nhật Meta<select data-meta-pick="1">'+intakeOption(-1,'Thêm nguồn độc lập',index)+sources.map((s,i)=>intakeOption(i,'Thay nguồn '+(i+1)+' · '+s.name,index)).join('')+'</select></label>';
  }
  if(hits.length)html+=msg('Có thể trùng quảng cáo hoặc kỳ với '+hits.map(i=>sources[i].name).join(', ')+'. Kiểm tra tài khoản, ID và ngày.','warn');
  if(repeated)html+=msg('Có dòng Meta giống nhau trong file. Nếu giữ, các dòng sẽ được cộng.','warn');
  if(risk)html+='<label><input type="checkbox" id="meta-verified"> '+(index>=0?'Tôi đã kiểm tra nguồn sẽ bị thay':'Tôi đã kiểm tra các dòng và nguồn độc lập')+'</label>';
  return {html,records,index,risk};
}
function metaPanel(p){
  const plan=metaPlan(p);
  p.metaExpected=report().sources.slice();
  return plan.html;
}
async function metaCommit(p,header,data,mode){
  const r=report(),sources=r.sources,plan=metaPlan(p);
  if(p.auto&&(plan.error||plan.risk)){openImport(p);render();return false;}
  if(plan.error)throw Error(plan.error);
  if(plan.risk&&!$('#meta-verified')?.checked)throw Error('Kiểm tra nguồn Meta trước khi nhập.');
  const prior=p.metaExpected||sources.slice();
  const signature=JSON.stringify([p.sheet,p.header,p.mapping,p.metaPick]);
  const result=await workerCall('aggregate',{name:p.name,rows:data.map((cells,i)=>({cells,rowNumber:p.header+i+1})),mapping:p.mapping,mode,codeRules:user().reportRules});
  guard(p.token);
  if(!pendingImports.includes(p)||report()!==r||sources!==r.sources||prior.length!==sources.length||prior.some((x,i)=>x!==sources[i])||
    signature!==JSON.stringify([p.sheet,p.header,p.mapping,p.metaPick]))throw Error('Nguồn Meta đã thay đổi. Mở lại bản xem trước.');
  const source=C.applySuperReportCodeFilterToSource(result,mode,user().reportRules||C.DEFAULT_SUPER_REPORT_CODE_FILTER);
  if(!source.rows.length)throw Error('Không có mã Meta hợp lệ sau khi lọc. Giữ nguyên nguồn cũ.');
  source.metaRowsV2=plan.records;
  if(p.replaceSourceName)source.fromPaste=true;
  const point=p95Point('Trước cập nhật nguồn Meta');
  if(plan.index<0)sources.push(source);else sources.splice(plan.index,1,source);
  r.ack=[];
  intakeUndo={id:point.id,field:'sources',token:p.token,after:sources.slice()};
  p.undoId=point.id;
  return true;
}
