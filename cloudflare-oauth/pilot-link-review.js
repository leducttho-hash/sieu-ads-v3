// Only accept direct post destinations. Do not expand redirects or visit URLs.
function intakePost(value){
  const s=String(value??'').trim();
  if(!/^https?:\/\/[^\s\\]+$/i.test(s))return '';
  try{
    const u=new URL(s),q=u.searchParams,path=u.pathname.replace(/\/+$/,'');
    if(u.username||u.password||u.port||!/^(?:(?:www|m|mbasic|web|mobile)\.)?facebook\.com$/i.test(u.hostname))return '';
    if(/^\/(?:[\w.-]+\/)?(?:reels?|videos?|posts|photos)\/(?:[\w.-]+\/)?(?:\d+|pfbid[\w-]+)$/i.test(path)||
       /^\/groups\/[\w.-]+\/(?:posts|permalink)\/\d+$/i.test(path)||
       (/^\/watch$/i.test(path)&&/^\d+$/.test(q.get('v')))||
       (/^\/photo(?:\.php)?$/i.test(path)&&/^\d+$/.test(q.get('fbid')))||
       (/^\/(?:permalink|story)\.php$/i.test(path)&&/^(?:\d+|pfbid[\w-]+)$/.test(q.get('story_fbid'))))return s;
  }catch{}
  return '';
}
function intakeLinkKey(name){
  const code=db.session.channel==='CD'?cdLinkCode(name):C.extractMetaReportCodeRaw(name,'mess')||name;
  return String(code||name).normalize('NFKC').trim().toUpperCase();
}
function intakeLinkMerge(p,rows){
  const existing=intakeRoot(p)[intakeField(p)]||'',prior=C.parseSuperReportLinkPaste(existing,'Link hiện tại');
  if(prior.issues.length)return {error:'Dữ liệu cũ có dòng chưa đọc được. Kiểm tra dòng '+prior.issues.slice(0,6).map(x=>x.row).join(', ')+' trước khi nhập.'};
  const known=new Map(),incoming=new Map(),replace=new Set();
  let skip=0;
  for(const row of prior.rows){
    const k=intakeLinkKey(row.rawName);
    if(!known.has(k))known.set(k,new Set());
    known.get(k).add(row.permalink);
  }
  for(const row of rows){
    const k=intakeLinkKey(row.rawName);
    if(incoming.has(k)){
      const other=incoming.get(k);
      if(other.permalink!==row.permalink)return {error:'Dòng '+other.row+' và '+row.row+' có cùng mã nhưng khác link. Chỉ giữ một link rồi nhập lại.'};
      skip++;continue;
    }
    incoming.set(k,row);
  }
  for(const [k,row] of incoming){
    const old=known.get(k);
    if(!old)continue;
    if(p.supplement||(old.size===1&&old.has(row.permalink))){skip++;incoming.delete(k);}
    else replace.add(k);
  }
  const kept=prior.rows.filter(r=>!replace.has(intakeLinkKey(r.rawName)));
  const text=incoming.size?[...kept,...incoming.values()].map(r=>[r.rawName,r.permalink].map(tsvCell).join('\t')).join('\n'):existing;
  const done=(incoming.size-replace.size)+' link mới · '+replace.size+' thay thế · '+skip+' bỏ qua';
  return {text,done,info:msg(done,replace.size?'warn':'success'),label:incoming.size?'Xác nhận nhập '+incoming.size+' link':'Giữ nguyên'};
}
function linkReview(p){
  const {matrix:m,postTargets:targets={}}=p.sheets[p.sheet];
  const names=['adname','tenquangcao','tenqc','ma','macontent','mamix','maquangcao','maqc','masterid'];
  const urls=['permalink','postpermalink','posturl','postlink','linkbaiviet','urlbaiviet','lienketbaiviet','url','link'];
  const find=(row,list)=>row.map((v,i)=>list.includes(intakeNorm(v))?i:-1).filter(i=>i>=0);
  if(!p.cols){
    const start=m.findIndex(r=>r.some(v=>String(v??'').trim()));
    const at=m.slice(0,30).findIndex(r=>find(r,names).length);
    if(!p.fixed)p.header=at>=0?at+1:start>=0&&(intakePost(m[start][1])||targets[start+':0'])?0:Math.max(1,start+1);
    const h=m[p.header-1]||[],n=find(h,names),links=find(h,urls);
    const name=!p.header?0:n.length===1?n[0]:-1;
    const embedded=m.some((_,i)=>i>=p.header&&targets[i+':'+name]);
    const url=links.length===1?links[0]:links.length?-1:!p.header&&m[start]?.length===2?1:embedded?-2:-1;
    p.cols={name,url};
  }
  const {name,url}=p.cols,rows=[],bad=[],conflicts=[],preview=[];
  const fields=intakeColumn(p,'name','Ad Name / Mã')+intakeColumn(p,'url','Link bài viết',[[-2,'Link trong ô tên']])+
    '<label>Nếu link khác nhau<select data-intake-choice="prefer">'+[['','Dừng để kiểm tra'],['name','Dùng link trong tên'],['url','Dùng chữ ở cột URL'],['target','Dùng link ẩn ở cột URL']].map(([v,t])=>intakeOption(v,t,p.prefer||'')).join('')+'</select></label>';
  let error='';
  if(name<0)error='Chọn cột Ad Name hoặc mã.';
  else if(url===-1||url===name)error='Chọn cột Permalink riêng hoặc link trong ô tên. Nếu chỉ có Ad Name, xuất thêm link bài viết.';
  for(let i=p.header;i<m.length;i++){
    const r=m[i],rawName=String(r[name]??'').trim(),hidden=targets[i+':'+name],target=targets[i+':'+url];
    const text=String(r[url]??'').trim();
    if(!hidden&&!target&&!r.some(v=>String(v??'').trim()))continue;
    const shown=target&&!/^\w+:/.test(text)?'':text;
    const values={name:hidden,target,url:shown};
    const distinct=new Set(Object.values(values).filter(Boolean));
    const conflict=distinct.size>1;
    if(conflict&&!p.prefer)conflicts.push(i+1);
    const permalink=intakePost(conflict?values[p.prefer]:target||shown||hidden);
    if(rawName&&permalink&&!/^https?:/i.test(rawName)&&!/[\r\n\t]/.test(rawName))rows.push({row:i+1,rawName,permalink});else bad.push(i+1);
    if(preview.length<5)preview.push({'Dòng':i+1,'Ad Name / Mã':rawName,'Link bài viết':permalink||[...distinct].join(' ↔ ')||'—'});
  }
  if(conflicts.length)error='Link hiển thị và link ẩn khác nhau tại dòng '+conflicts.slice(0,8).join(', ')+'. Chọn nguồn link để tiếp tục.';
  if(!error&&!rows.length)error='Chưa có link bài viết Facebook hợp lệ. Kiểm tra cột, link chia sẻ hoặc trang đích.';
  const merge=error?{}:intakeLinkMerge(p,rows);
  const info=msg(rows.length+'/'+(rows.length+bad.length)+' dòng có cặp mã và link hợp lệ')+(bad.length?msg(bad.length+' dòng thiếu tên hoặc link chưa xác định, sẽ bỏ qua · '+bad.slice(0,12).join(', '),'warn'):'')+(merge.info||'');
  const skipped=bad.length?bad.length+' dòng bị bỏ qua · Dòng '+bad.slice(0,12).join(', '):'';
  return {...merge,fields,error:error||merge.error,info,preview,skipped,
    done:[merge.done,skipped].filter(Boolean).join(' · ')};
}
function intakeDaily(){
  const all=$('#intake-daily')?.value==='all',cd=db.session.channel==='CD';
  const rows=compute().filter(x=>(all||x.selected)&&x.postPermalink).map(x=>[cd?dailyPermalinkCodes(x)[0]:x.mixCode||C.canonicalizeAdsContentIdentity(x.contentCode,x.rawContent),x.postPermalink]);
  if(!rows.length)throw Error(all?'Kho này chưa có dòng Daily kèm link.':'Chưa có link trong các dòng Daily đã chọn.');
  intakeQueue('report-links','Daily · chỉ bổ sung link thiếu',[['Mã','Permalink'],...rows],{supplement:true});
}

// Preserve the entire MESS code. An arbitrary leading character is not a
// content/media separator. Only documented technical suffixes may be stripped.
function messPostIndex(posts){
  const exact=new Map(),aliases=new Map();
  function add(map,key,url){
    if(!key)return;
    if(!map.has(key))map.set(key,new Set());
    map.get(key).add(url);
  }
  for(const {adName,permalink} of posts){
    const code=intakeLinkKey(adName);
    add(exact,code,permalink);
    add(aliases,code.replace(/-(PXN|PNX)$/,''),permalink);
  }
  return {exact,aliases};
}
function messPostMatch(index,raw,marker,mix){
  const code=C.canonicalizeAdsContentIdentity(C.extractDailyContentCode(raw),marker);
  const keys=[...new Set([code,mix].filter(Boolean).map(v=>String(v).normalize('NFKC').trim().toUpperCase()))];
  for(const map of [index.exact,index.aliases]){
    for(const key of keys){
      // A basic catalog match must never remove a user-supplied variant.
      if(key!==keys[0]&&/(?:8B|TET|NOEL|TVKT|-L\d+|-TN)(?:-|$)/.test(keys[0]))continue;
      const urls=map.get(map===index.exact?key:key.replace(/-(PXN|PNX)$/,''));
      if(urls)return urls.size===1?{postPermalink:[...urls][0]}:
        {postPermalink:'',warnings:['Có nhiều link cho '+key+'. Kiểm tra Link bài viết.']};
    }
  }
  return {postPermalink:''};
}
