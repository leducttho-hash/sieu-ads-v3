/* Optional DOM check: set JSDOM_PATH to an installed jsdom entry, or install jsdom locally. */
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {fixture,PAGE_A,PAGE_B} from './pilot-mess-pages-ui-helper.mjs';
const require=createRequire(import.meta.url),{JSDOM}=require(process.env.JSDOM_PATH||'jsdom');
const PAGE_C='107782810582724',tick=()=>new Promise(r=>setTimeout(r,0));
async function setup(channel='MESS'){
 const dom=new JSDOM('<dialog id="modal"></dialog>',{url:'https://sieuads-oauth-pilot.leducttho.workers.dev/'}),w=dom.window,modal=w.document.querySelector('dialog'),errors=[];
 w.SieuOffline={};const options={window:w,document:w.document,channel,openModal(title,body,footer){modal.innerHTML='<h2>'+title+'</h2>'+body+'<footer>'+footer+'</footer>';modal.open=true;},closeModal(){modal.open=false;},reply:(m,cb,make)=>{
  if(m.op==='CONFIG')return cb({ok:true,capabilities:{personnel:true},mappings:[]});
  if(m.op==='CATALOG')return cb({ok:true,pageFilterVersion:1,pages:[{id:PAGE_A,name:'Page Hóa'},{id:PAGE_B,name:'Page Toán'},{id:PAGE_C,name:'Page chung'}]});
  if(m.op==='SEARCH_PERSONNEL')return cb({ok:true,personnelVersion:2,people:[{id:9001,crmName:'Other',userName:'o'}],total:1});
  cb(make(m));}};
 const f=fixture(options);w.document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const args=JSON.parse(decodeURIComponent(b.dataset.args||'%7B%7D'));Promise.resolve(f.api.perform(b.dataset.action,args,b)).catch(e=>errors.push(e.message));});
 await f.api.open();return {...f,w,dom,modal,errors,close:()=>w.close()};
}
const passed=[];
{
 const f=await setup(),d=f.w.document;assert.equal(f.calls.length,1);assert.equal(d.querySelector('[data-action="crm-mess-pages"]').textContent,'2 Page');assert(!d.querySelector('#crm-mess-page-picker').textContent.includes('Hôm nay'));
 d.querySelector('[data-action="crm-mess-pages"]').click();await tick();await tick();assert.equal(f.calls.filter(m=>m.op==='CATALOG').length,1);assert.equal(d.querySelectorAll('[data-crm-mess-page]').length,3);
 const search=d.querySelector('[data-crm-mess-search]');search.value='hoa';search.dispatchEvent(new f.w.Event('input',{bubbles:true}));assert.equal(d.querySelectorAll('[data-crm-mess-page]').length,1);assert.equal(f.calls.filter(m=>m.op==='CATALOG').length,1);
 let check=d.querySelector('[data-crm-mess-page]');assert.equal(check.dataset.crmMessPage,PAGE_A);check.checked=false;check.dispatchEvent(new f.w.Event('change',{bubbles:true}));assert.equal(d.querySelector('[data-action="crm-mess-pages"]').textContent,'1 Page');
 d.querySelector('[data-action="crm-api-save-config"]').click();await tick();assert.equal(f.modal.open,false);assert.deepEqual(f.api.filters()[0].pageIds,[PAGE_B]);assert.deepEqual(f.errors,[]);passed.push('open, local search, multiple Pages and save in Nhân sự');f.close();
}
{
 const f=await setup(),d=f.w.document;await f.api.pages(0);const select=d.querySelector('[data-crm-mess-mode]');select.value='all';select.dispatchEvent(new f.w.Event('change',{bubbles:true}));assert.equal(d.querySelector('.crm-mess-page-body').hidden,true);assert.equal(d.querySelector('[data-action="crm-mess-pages"]').textContent,'Tất cả Page');await f.api.savePeople();assert.equal(f.api.filters()[0].mode,'all');passed.push('explicit all-Page mode remains visible and separate');f.close();
}
{
 const f=await setup(),d=f.w.document;await f.api.pages(0);for(const id of [PAGE_A,PAGE_B]){const check=d.querySelector('[data-crm-mess-page="'+id+'"]');check.checked=false;check.dispatchEvent(new f.w.Event('change',{bubbles:true}));}await f.api.savePeople();assert(f.modal.open);assert.match(d.querySelector('#crm-api-people>[role="status"]').textContent,/Chọn Page/);assert.deepEqual(f.c.people[0].pageIds,[PAGE_A,PAGE_B]);passed.push('empty selected Page set cannot be saved; old config preserved');f.close();
}
{
 const f=await setup(),d=f.w.document;await f.api.pages(0);d.querySelector('[data-crm-api-person-search]').value='Other';d.querySelector('[data-action="crm-api-person-search"]').click();await tick();d.querySelector('[data-action="crm-api-person-add"]').click();await tick();assert.equal(f.api.draft().people[1].pageMode,'pages');assert.equal(f.api.draft().people[1].pageIds.length,0);await f.api.savePeople();assert(f.modal.open);assert.match(d.querySelector('#crm-api-people>[role="status"]').textContent,/Other/);passed.push('new person starts with own empty Page set, cannot inherit someone else’s Pages');f.close();
}
{
 const f=await setup('CD');assert.equal(f.w.document.querySelectorAll('[data-action="crm-mess-pages"]').length,0);assert.equal(f.w.document.querySelectorAll('#crm-mess-page-picker').length,0);passed.push('CD modal unchanged');f.close();
}
{
 const f=await setup(),d=f.w.document;await f.api.pages(0);const input=d.querySelector('[data-crm-mess-search]');input.focus();input.dispatchEvent(new f.w.CompositionEvent('compositionstart',{bubbles:true,data:''}));input.value='Ho';input.setSelectionRange(2,2);input.dispatchEvent(new f.w.InputEvent('input',{bubbles:true,isComposing:true,inputType:'insertCompositionText',data:'o'}));
 assert(d.querySelector('[data-crm-mess-search]')===input,'Vietnamese composition must keep the original input');assert.equal(d.querySelectorAll('[data-crm-mess-page]').length,3,'Do not filter partial composition');
 input.value='Hóa';input.dispatchEvent(new f.w.CompositionEvent('compositionend',{bubbles:true,data:'Hóa'}));assert.equal(d.querySelector('[data-crm-mess-search]'),input);assert.equal(d.activeElement,input);assert.equal(input.value,'Hóa');assert.equal(d.querySelectorAll('[data-crm-mess-page]').length,1);assert.equal(d.querySelector('[data-crm-mess-page]').dataset.crmMessPage,PAGE_A);assert.equal(f.calls.filter(m=>m.op==='CATALOG').length,1);passed.push('Vietnamese composition keeps input/focus and filters accented names');f.close();
}
{
 const f=await setup(),d=f.w.document;await f.api.pages(0);const input=d.querySelector('[data-crm-mess-search]');input.focus();
 for(const [query,id] of [['toan',PAGE_B],['Toán',PAGE_B],[PAGE_A,PAGE_A]]){input.value=query;input.dispatchEvent(new f.w.InputEvent('input',{bubbles:true,inputType:'insertText'}));assert(d.querySelector('[data-crm-mess-search]')===input);assert.equal(d.querySelector('[data-crm-mess-page]').dataset.crmMessPage,id);assert.equal(d.querySelectorAll('[data-crm-mess-page]').length,1);}
 input.value='Page Hóa';input.setSelectionRange(5,5);input.dispatchEvent(new f.w.InputEvent('input',{bubbles:true,inputType:'insertText'}));assert.equal(input.selectionStart,5);assert.equal(input.selectionEnd,5);assert.equal(d.activeElement,input);assert.equal(f.calls.filter(m=>m.op==='CATALOG').length,1);passed.push('accented/unaccented names, Page IDs and middle-edit caret stay correct');f.close();
}
{
 const f=await setup(),d=f.w.document;await f.api.pages(0);const input=d.querySelector('[data-crm-mess-search]'),reply=f.options.reply;let complete;
 f.options.reply=(m,cb,make)=>m.op==='CATALOG'?(complete=()=>reply(m,cb,make)):reply(m,cb,make);
 const pending=f.api.perform('crm-mess-page-reload');input.focus();input.dispatchEvent(new f.w.CompositionEvent('compositionstart',{bubbles:true}));input.value='Toa';input.setSelectionRange(3,3);input.dispatchEvent(new f.w.InputEvent('input',{bubbles:true,isComposing:true,inputType:'insertCompositionText'}));complete();await pending;
 assert(d.querySelector('[data-crm-mess-search]')===input);assert.equal(d.activeElement,input);assert.equal(input.value,'Toa');assert.equal(input.selectionStart,3);assert.equal(d.querySelectorAll('[data-crm-mess-page]').length,3);
 input.value='Toán';input.dispatchEvent(new f.w.CompositionEvent('compositionend',{bubbles:true,data:'Toán'}));assert.equal(d.querySelectorAll('[data-crm-mess-page]').length,1);assert.equal(d.querySelector('[data-crm-mess-page]').dataset.crmMessPage,PAGE_B);assert.equal(f.calls.filter(m=>m.op==='CATALOG').length,2);passed.push('catalog response during IME preserves composition and applies final search');f.close();
}
console.log(JSON.stringify({passed,errors:[]}));
