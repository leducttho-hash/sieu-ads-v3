import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const fields = readFileSync(new URL('../pilot-workspace-fields.js', import.meta.url), 'utf8');
const root = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const controls = root.split('\n').filter(line => /^function (btn|field|msg)\(/.test(line)).join('\n');
function fixture() {
  const listeners = {};
  const context = vm.createContext({
    document:{addEventListener(key, listener){ (listeners[key] ??= []).push(listener); }},
    window:{addEventListener(){}}, scopeKey:() => 'CD',
    esc:s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'),
    args:v => encodeURIComponent(JSON.stringify(v))
  });
  vm.runInContext(controls + '\n' + fields, context);
  return {context, click:target => listeners.click.forEach(listener => listener({target}))};
}

test('Daily expands past 60 lines, folds by scope and resets when cleared', () => {
  const {context, click} = fixture();
  const vars = {}, gutter = {dataset:{}}, toggle = {
    setAttribute(k,v){this[k] = v;}, matches:()=>false,
    closest:s => s === '[data-fold-plan]' ? toggle : s === '.daily-inputs' ? pair : null
  };
  const input = {closest:()=>pair, value:'code\n'.repeat(103)+'last', offsetHeight:84, clientHeight:84};
  const pair = {
    classList:{toggle(){}}, style:{setProperty(k,v){vars[k] = v;}},
    querySelector:s => s === '.ux-lines' ? gutter : s === '[data-fold-plan]' ? toggle : input
  };
  context.uxLines(input);
  assert.equal(vars['--plan-lines'], '104');
  assert.equal(gutter.textContent.split('\n').at(-1), '104');
  click(toggle);
  assert.equal(vars['--plan-lines'], '3');
  assert.equal(toggle['aria-expanded'], 'false');
  context.scopeKey = () => 'MESS';
  context.uxLines(input);
  assert.equal(vars['--plan-lines'], '104');
  context.scopeKey = () => 'CD';
  input.value = '';
  context.uxLines(input);
  assert(toggle.hidden);
  input.value = Array(14).fill('TUV887TA').join('\n');
  context.uxLines(input);
  assert.equal(vars['--plan-lines'], '14');
});

for (const mess of [false, true]) test((mess ? 'MESS' : 'CĐ') + ' preview keeps Title first, with independent source and export text', () => {
  const {context} = fixture();
  const budget = mess ? 'Ad Set Daily Budget' : 'Campaign Daily Budget';
  const row = {'Campaign Name':'Test', [budget]:123, Body:'Đọc https://example.org', Title:'Kiểm tra'};
  const build = {headers:['Body','Title'], rows:[{},row], items:[{},{
    id:'B', caption:'Đọc [LINK]', override:{}
  }],titleDiagnostics:[{entryIndex:1,source:'Mẫu "A" <test>'}]};
  const before = JSON.stringify(build);
  const html = context.pilotBuildTable(build, {rows:[row]}, {}, mess, budget);
  const columns = [...html.matchAll(/<col class="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(columns,['index-col','campaign-name-col','start-time-col','budget-col','title-col','body-col']);
  const headings = [...html.matchAll(/<th [^>]*>([^<]+)<\/th>/g)].map(m=>m[1]);
  assert.deepEqual(headings.slice(0,6), ['#','Campaign Name','Start Time','Ngân sách','Title','Body']);
  assert.match(html, /class="index-col">2<\/td>/);
  assert.match(html, /data-pilot-tooltip="Nguồn Title · Mẫu &quot;A&quot; &lt;test>/);
  const paths = [...html.matchAll(/data-path="([^"]+)"/g)].map(m=>JSON.parse(decodeURIComponent(m[1])));
  assert.deepEqual(paths.map(p=>p[2]), ['Campaign Name',budget,'Title','body','imageHash','videoId']);
  assert.deepEqual(paths[3], ['overrides','B','body']);
  assert.equal(html.includes('Đọc [LINK]</textarea>'), !mess);
  assert.equal(html.includes('data-action="body"'), !mess);
  assert(html.includes('Đọc https://example.org'));
  assert.equal(JSON.stringify(build), before);
});

test('Build review preserves a manual expansion while editing and clears stale errors', () => {
  const {context} = fixture();
  const mount = {querySelector:()=>({})}, input = {closest:()=>null};
  assert.match(context.pilotBuildStatus(['Test']), /aria-expanded="false"/);
  context.pilotRefreshBuildFields(mount, {errors:['Test','<invalid>']}, input, ['overrides']);
  assert.match(mount.innerHTML, /aria-expanded="true"/);
  assert.match(mount.innerHTML, /2 lỗi/);
  assert(!mount.innerHTML.includes('<invalid>'));
  context.pilotRefreshBuildFields(mount, {errors:[]}, input, ['overrides']);
  assert.match(mount.innerHTML, /Sẵn sàng xuất/);
  assert(!mount.innerHTML.includes('build-errors'));
});

test('Daily landing overrides are per row, keep the short URL separate and respect seasonal validation',()=>{
  const {context}=fixture();
  context.URL=URL;
  const base='https://example.org/kho',custom='https://example.org/special?a=1&b=2';
  const item=()=>({id:'x',selected:true,landingUrl:base,shortUrl:'short',errors:[]});
  const a=item(),b=item();
  context.pilotApplyLanding(a,{landingOverride:custom});
  context.pilotApplyLanding(b,{});
  assert.equal(a.landingUrl,custom);
  assert.equal(a.shortUrl,'short');
  assert.equal(b.landingUrl,base);
  assert.match(context.pilotLandingField(a),/special\?a=1&amp;b=2/);
  assert.doesNotMatch(context.pilotLandingField(a),/readonly/);
  const seasonal={...item(),seasonal:{url:'https://example.org/tet'},errors:['Rule TET']};
  context.pilotApplyLanding(seasonal,{landingOverride:' '});
  assert.equal(seasonal.landingUrl,seasonal.seasonal.url);
  assert.deepEqual(seasonal.errors,['Rule TET']);
  for (const landingOverride of ['javascript:alert(1)','https://name:pass@example.org','invalid']) {
    const row=item();
    context.pilotApplyLanding(row,{landingOverride});
    assert.equal(row.landingUrl,'');
    assert(row.landingInvalid);
    assert(row.errors.length);
  }
});

test('Preview reserves fixed space for row number, time and budget and leaves the balance to Body',()=>{
  const css=readFileSync(new URL('../pilot-workspace.css',import.meta.url),'utf8');
  const widths=Object.fromEntries([...css.matchAll(/^#content \.build-output table col\.([\w-]+)-col \{ width:([^ }]+)/gm)].map(m=>[m[1],m[2]]));
  assert.equal(widths.body,'auto');
  assert.equal(widths.index,'44px');
  assert.equal(widths['start-time'],'128px');
  assert.equal(widths.budget,'116px');
  for (const table of [1060,1280,1440,1600,1920]){
    const reserved=Object.values(widths).filter(v=>v!=='auto').reduce((sum,v)=>sum+parseFloat(v)*(v.endsWith('%')?table/100:1),0);
    assert(table-reserved>=250);
    if(table>=1440)assert(table-reserved>table*0.30);
  }
});

test('Pilot keeps the original save indicator and logout hooks only in the Siêu Ads menu',()=>{
  const edits=JSON.parse(readFileSync(new URL('../pilot-workspace-edits.json',import.meta.url),'utf8'));
  const header=edits.find(([,s])=>s.includes('<details class="ux-menu inline-menu">'))[1];
  const menu=header.match(/<details class="ux-menu inline-menu">([\s\S]*?)<\/details>/)[1];
  for(const hook of ['id="save-state"','data-pilot-logout','id="pilot-logout-status"']){
    assert(menu.includes(hook));
    assert.equal(header.split(hook).length,2);
  }
  assert(!menu.includes('class="runtime-badge"'));
  assert(!menu.includes('id="theme-quick-btn"'));
  assert(header.includes('id="theme-quick-btn"'));
});

test('Daily MESS edits only the chosen row Title in the same build edits as preview',()=>{
  const {context}=fixture();
  const data={buildEdits:{a:{Title:'Old',Body:'Original',budget:250},b:{Title:'Other'}}};
  const input=context.pilotDailyMessTitle({mixCode:'ABC',messTitle:'Lớp 6 & 7 </textarea><button>'});
  assert.match(input,/^<textarea data-daily-mess-title/);
  assert.match(input,/aria-label="Title · ABC"/);
  assert(!input.includes('<button'));
  context.pilotWriteDailyTitle(data,'a','Học thử Tiếng Anh ✨');
  assert.deepEqual(data.buildEdits,{a:{Title:'Học thử Tiếng Anh ✨',Body:'Original',budget:250},b:{Title:'Other'}});
  context.pilotWriteDailyTitle(data,'a','   ');
  assert.deepEqual(data.buildEdits.a,{Body:'Original',budget:250});
  const next={};
  context.pilotWriteDailyTitle(next,'a','Mới');
  assert.equal(next.buildEdits.a.Title,'Mới');
  assert.equal(data.buildEdits.b.Title,'Other');
});

test('Daily MESS gives the media column space to Body, including on empty tables',()=>{
  const edits=JSON.parse(readFileSync(new URL('../pilot-workspace-edits.json',import.meta.url),'utf8'));
  const render=edits.find(([,value])=>value.includes('pilotDailyMessTitle(x)'))[1].split('</table>')[0];
  assert.equal((render.match(/<th>/g)||[]).length,6);
  assert.match(render,/<th>TITLE<\/th><th>MÔ TẢ QC \(BODY\)<\/th><th>TRẠNG THÁI<\/th>/);
  assert(!render.includes('LOẠI MEDIA')&&!render.includes('Page Post Ad'));
  assert(render.includes('colspan="6"')&&render.includes('Sửa Body'));
});
