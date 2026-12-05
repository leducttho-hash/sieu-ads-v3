import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const root=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const prepare=readFileSync(new URL('../prepare.mjs',import.meta.url),'utf8');
const hooks=prepare.slice(prepare.indexOf('// Daily MESS reuses'),prepare.indexOf('await rm(out,'));
const patchContext=vm.createContext({html:root});
vm.runInContext(`function crmReplace(old,value){if(html.split(old).length!==2)throw Error('Ambiguous hook');html=html.replace(old,value);}\n${hooks}`,patchContext);
const patched=patchContext.html;
const scripts=html=>[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
const core=scripts(root).find(s=>/\bid="core"/.test(s[1]))[2];
const app=html=>scripts(html).find(s=>s[2].includes('function normalizedFive()'))[2];
function fn(source,name,next){const start=source.lastIndexOf('function '+name+'(');return source.slice(start,source.indexOf('\nfunction '+next+'(',start));}
const view=html=>fn(app(html),'dailyView','buildView');
const copyCase=app(root).split('\n').find(line=>line.startsWith("case 'copy-posts':"));
const row=(id,selected=true,postPermalink='')=>({id,selected,postPermalink,rawContent:id,mixCode:id,caption:'Caption',status:'READY',errors:[],warnings:[],override:{},format:'ANH'});
function fixture(channel='MESS',html=patched){
  let rows=[row('MO1301TMA35',true,'https://www.facebook.com/1/posts/11'),row('MO1300TMV106',true)];
  const work={dailyPaste:'',fiveRows:[],posts:'',overrides:{}},copies=[],notices=[];
  const copyButton={textContent:''},all={};
  const ctx=vm.createContext({db:{session:{channel}},ui:{},workspace:()=>work,compute:()=>rows,
    parsePosts:()=>[],sharedCatalog:()=>null,wh:()=>({name:'Test'}),esc:v=>String(v??''),args:JSON.stringify,fmt:String,
    card:(title,body,tools='')=>`<section>${title}${body}${tools}</section>`,
    field:(root,path,value)=>`<textarea data-root="${root}" data-path="${path.join('.')}">${value??''}</textarea>`,
    btn:(action,label)=>`<button data-action="${action}">${label}</button>`,pageControl:()=>'',select:()=>'',subjects:()=>[],
    copyText:async text=>copies.push(text),notice:(text,type)=>notices.push({text,type}),
    document:{querySelector:s=>s.includes('[data-action="copy-posts"]')?copyButton:null},$:()=>all});
  vm.runInContext(core+';var C=SieuCore.default;\n'+view(html)+'\n'+fn(app(root),'updateDailyRowInPlace','refreshDailyTableOnly')+'\nasync function copyAction(){switch("copy-posts"){'+copyCase+'}}',ctx);
  return {ctx,work,copies,notices,copyButton,rows:value=>rows=value};
}

test('real MESS Daily exposes the existing paste/file/drop/clear controls and one counted Copy Link button',()=>{
  const f=fixture();f.work.posts='existing';const html=f.ctx.dailyView();
  assert(html.includes('daily-links-split'));
  assert(html.includes('Ad Name | Permalink'));
  assert(html.includes('data-path="posts"'));
  assert(html.includes('data-drop-kind="links"'));
  assert(html.includes('data-action="file"'));
  assert(html.includes('data-action="clear-daily-posts"'));
  assert.equal((html.match(/data-action="copy-posts"/g)||[]).length,1);
  assert(html.includes('Copy Link (1/2)'));
});

test('CĐ rendering stays byte-identical; only three presentation expressions in modern Daily change',()=>{
  assert.equal(fixture('CD').ctx.dailyView(),fixture('CD',root).ctx.dailyView());
  const before=view(root),after=view(patched);
  assert.equal(root.replace(before,after),patched,'all other root code, reports, handlers and mappings stay identical');
  assert.equal((hooks.match(/^crmReplace\(/gm)||[]).length,3);
});

test('real copy action keeps CĐ row alignment, blanks and selected-only links in MESS',async()=>{
  const f=fixture();f.rows([row('outside',false,'outside'),row('first',true,'first-link'),row('gap',false,'do-not-copy'),row('missing',true),row('last',true,'last-link'),row('tail',false,'tail')]);
  await f.ctx.copyAction();assert.deepEqual(f.copies,['first-link\n\n\nlast-link']);
  assert.equal(f.notices[0].type,'success');assert(f.notices[0].text.includes('(2/3'));
  f.ctx.updateDailyRowInPlace();assert.equal(f.copyButton.textContent,'Copy Link (2/3)');
  f.rows([row('first',false,'first-link'),row('last',true,'last-link')]);
  f.ctx.updateDailyRowInPlace();assert.equal(f.copyButton.textContent,'Copy Link (1/1)');
});

test('no selected row never writes clipboard; clipboard rejection never reports success',async()=>{
  const f=fixture();f.rows([row('unselected',false,'link')]);await f.ctx.copyAction();assert.equal(f.copies.length,0);assert.equal(f.notices[0].type,'warn');
  f.rows([row('selected',true,'link')]);f.notices.length=0;f.ctx.copyText=async()=>{throw Error('clipboard denied');};
  await assert.rejects(f.ctx.copyAction(),/clipboard denied/);assert.equal(f.notices.length,0);
});

test('real MESS compute matches current workspace posts and refuses ambiguous/missing links without borrowing CĐ/report links',()=>{
  const ws={dailyPaste:'MO1301TMA35',posts:'Ad Name\tPermalink\nMO1301TMA35\thttps://www.facebook.com/1/posts/11',overrides:{}},other={...ws,posts:'Ad Name\tPermalink\nMO1301TMA35\thttps://www.facebook.com/2/posts/22'};
  let active=ws;
  const ctx=vm.createContext({db:{session:{channel:'MESS'}},workspace:()=>active,user:()=>({config:{}}),wh:()=>({id:'test'}),normalizedFive:()=>[],registry:()=>({pages:[],pageTypes:[]}),
    getNormEngines:()=>({sourceErrors:[],index:{},mindex:{},byCode:new Map()}),key:(i,raw)=>i+'|'+raw,cleanCodeToken:v=>v,uniqueCatalogHit:()=>null,
    dailyRouting:()=>({resolution:{status:'NONE'},subject:'',errors:[]}),manualPage:()=>null,dateParts:()=>({dd:'05/12/2026'}),subjectKey:()=>''});
  vm.runInContext(core+';var C=SieuCore.default;\n'+app(root).split('\n').find(line=>line.startsWith('function parsePosts('))+'\n'+fn(app(root),'compute','dateParts'),ctx);
  // The selected channel's existing workspace is the only input to matching.
  assert.equal(ctx.compute()[0].postPermalink,'https://www.facebook.com/1/posts/11');
  active=other;assert.equal(ctx.compute()[0].postPermalink,'https://www.facebook.com/2/posts/22');
  other.posts+='\nMO1301TMA35\thttps://www.facebook.com/2/posts/33';assert.equal(ctx.compute()[0].postPermalink,'');
  other.posts='';assert.equal(ctx.compute()[0].postPermalink,'');
  assert.equal(ws.posts.split('\n').length,2);
});
