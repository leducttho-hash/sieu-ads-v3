(()=>{
const $=(s,p=document)=>p.querySelector(s),all=(s,p=document)=>[...p.querySelectorAll(s)],set=(e,v)=>{if(e&&e.textContent!==v)e.textContent=v};
function grow(t){
 if(!t)return;
 const daily=t.closest('.daily-paste-box');
 if(!daily&&!t.matches('.build-output textarea'))return;
 if(document.activeElement!==t){t.style.removeProperty('--edit-height');return}
 if(daily){const lines=$('.ux-lines',daily);if(lines&&t.value.split('\n').length>60)lines.textContent=t.value.split('\n').map((_,i)=>String(i+1).padStart(2,'0')).join('\n')}
 t.style.setProperty('--edit-height','48px');
 t.style.setProperty('--edit-height',Math.max(48,t.scrollHeight+3)+'px');
 if(daily){t.scrollTop=0;const lines=$('.ux-lines',daily);if(lines)lines.style.transform='none'}
}
let pressed=false,prev;
document.addEventListener('pointerdown',()=>pressed=true,true);
function release(){pressed=false;setTimeout(()=>{if(prev&&prev!==document.activeElement)prev.closest('.daily-paste-box')?.classList.remove('open83');prev=null},0)}
for(const ev of ['pointerup','pointercancel'])document.addEventListener(ev,release,true);
for(const ev of ['focusin','input','focusout'])document.addEventListener(ev,e=>{
 let t=e.target;if(!t.matches('textarea'))return;
 const box=t.closest('.daily-paste-box');
 if(ev==='focusout'){
 if(box&&pressed)prev=t;else box?.classList.remove('open83');
 if(box){t.scrollTop=0;}
 }else{box?.classList.add('open83');grow(t)}
},true);
window.addEventListener('resize',()=>{if(document.activeElement?.matches('textarea'))grow(document.activeElement)});
function paint(){
 const c=$('#content');if(!c)return;pin();
 const bar=$(':scope>.simple-bar',c),tools=$('.ux-scalers .table-tools',c);
 if(tools&&bar){
 const card=tools.parentElement,lab=$(':scope>label',card),select=lab?.querySelector('select');
 if(select){select.title='Trạng thái bản nhân';select.setAttribute('aria-label',select.title);tools.prepend(select);lab.remove()}
 const b=$('[data-action=scale-all],[data-action=mess-campaign-scale-all]',tools);
 const count=all('.request-list tbody tr',card).filter(tr=>!tr.hidden&&tr.style.display!=='none'&&$('input[type=number]',tr)&&!tr.textContent.includes('Thiếu trong nguồn')).length;
 set(b,count?'Áp dụng cho '+count+' dòng':'Áp dụng cho dòng lọc');
 const dest=$('.actions',bar),exp=$(':scope>.ux-export',c),preview=$('.compact-output .ux-section',c);
 if(dest&&exp&&preview){
 const saved=$('.actions',preview),out=$('.actions',exp);
 if(saved)dest.append(...saved.children);
 if(out)dest.append(...out.children);
 const info=$('strong',exp);if(info)preview.append(info);exp.remove();
 }
 const h=$('.section-head h2',card);if(h)set(h,'Số bản nhân');
 const fold=$(':scope>details.fold',c);if(fold)set($('summary',fold),'Tất cả cột và tùy chọn Build');
 }
 const menu=$('.export-menu-panel',c);
 if(menu&&!menu.classList.contains('arranged83')){
 const copy=all('[data-action=copy-report]',menu),excel=all('[data-action=export-report]',menu),labels=all('.menu-group-label',menu),divider=$('.menu-divider',menu);
 const first=copy.find(x=>decodeURIComponent(x.dataset.args||'').includes('"header":false'));
 if(first&&labels.length===2&&divider&&excel.length===2){
 menu.classList.add('arranged83');first.classList.add('best83');
 set(labels[1],'Sao chép nhanh');menu.append(labels[1],first,...copy.filter(x=>x!==first),divider,labels[0],...excel);
 }}
 if($('.report-inputs',c)){
 const badge=$('.metric-strip .badge.bad',c),detail=$(':scope>details.pilot-review',c);
 if(detail&&badge){
 const errs=all('.notice',detail);
 const empty=(errs.length===2||errs.length===3)&&errs.every(e=>/^(Chưa có dữ liệu Meta|Báo cáo không có dòng dữ liệu|CRM chưa sẵn sàng: Bấm Lấy CRM)/.test(e.textContent.trim()))&&!all('.report-inputs textarea',c).some(t=>t.value.trim())&&!$('.report-inputs .source-line,.crm-api-preview tbody tr,#crm-api-panel .error,#crm-api-panel [role=alert]',c)&&all('.report-inputs .count-pill',c).every(t=>/^0\b/.test(t.textContent.trim()));
 if(empty){badge.classList.add('quiet83');set(badge,'Chờ dữ liệu');detail.dataset.state='empty';set($('summary',detail),'Kiểm tra & đối soát · Chờ dữ liệu')}
 }}
 if($('.build-output',c)){
 const msg=$('#build-validation-mount .success',c);
 if(msg){msg.title='Media cài sẵn theo loại, có thể sửa từng dòng.';set(msg,'✓ Sẵn sàng xuất')}
 set($('.compact-output .ux-section h3',c),'Xem trước');
 const mess=!!$('.build-output-mess',c);
 for(const tr of all('.build-output tbody tr[data-row-id]',c)){
 let date=tr.cells[mess?1:2];if(date&&!date.children.length&&date.dataset.display83!==date.textContent){set(date,date.textContent.replace(/^(\d\d)\/(\d\d)\/(\d\d) /,'$2/$1/$3 '));date.dataset.display83=date.textContent}
 const vid=/video/i.test(tr.cells[6]?.textContent||'');
 const unused=$('input[aria-label="'+(vid?'imageHash':'videoId')+'"]',tr);unused?.classList.add('extra83');
 const edit=$('[data-action=body]',tr);if(edit){edit.title='Sửa Body';edit.setAttribute('aria-label','Sửa Body')}
 }
 for(const t of all('.build-output input[type=number],.simple-bar input[type=number]',c)){
 if(t.parentElement.classList.contains('money83'))continue;
 let box=document.createElement('span');box.className='money83';t.before(box);box.append(t);
 const refresh=()=>{box.dataset.fmt=t.value?Number(t.value).toLocaleString('vi-VN'):''};refresh();t.addEventListener('input',refresh);t.addEventListener('change',refresh)
 }
 }
}
let frame;
function pin(){
 if(frame)return;
 frame=requestAnimationFrame(()=>{frame=0;
 const head=$('.daily-output thead'),nav=$('.workspace-head');
 if(!head||!nav)return;
 const box=head.closest('table').getBoundingClientRect(),top=Math.max(0,nav.getBoundingClientRect().bottom);
 const y=Math.max(0,Math.min(top-box.top,box.height-head.offsetHeight));
 head.style.transform=y?'translateY('+y+'px)':'';
 });
}
window.addEventListener('scroll',pin,{passive:true});window.addEventListener('resize',pin);
let pending=false;
const observe=new MutationObserver(changes=>{if(!changes.some(r=>r.target.id==="content"||r.target.id==="build-validation-mount"||[...r.addedNodes].some(n=>n.matches?.(".simple-bar,.ux-scalers,.build-output,.request-list,.report-inputs,.export-menu-panel"))))return;if(!pending){pending=true;queueMicrotask(()=>{pending=false;paint()})}});
observe.observe(document.body,{childList:true,subtree:true});paint();
})();
