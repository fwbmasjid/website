import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source = ts.transpileModule(fs.readFileSync(new URL('../src/lib/direct-google-tag.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
function setup(path, choice, ready=true) {
  const scripts=[]; const window={location:new URL('https://fwbmasjid.org'+path), zaraz:{consent:{APIReady:ready,get:id=>id==='xERl'&&choice.value}}};
  window.history={state:{},replaceState:(_s,_t,url)=>{window.location=new URL(url);}};
  const ctx={exports:{},URL,window,document:{getElementById:id=>scripts.find(s=>s.id===id),createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}}};
  vm.runInNewContext(source,ctx);
  return {sync:ctx.exports.syncDirectGoogleTag,report:ctx.exports.reportDirectDonation,window,scripts,queue:()=>Array.from(window.dataLayer||[],x=>Array.from(x))};
}
test('no tracking without consent or before consent API ready',()=>{for(const [value,ready] of [[false,true],[true,false],[undefined,true]]){const t=setup('/',{value},ready);t.sync();assert.equal(t.scripts.length,0);assert.equal(t.window.gtag,undefined);}});
test('ad landing: official library, click attribution, no personalization, no duplicate loads',()=>{const t=setup('/fundraisers/roof-replacement?gclid=abc',{value:true});t.sync();t.sync();assert.equal(t.scripts.length,1);assert.equal(t.scripts[0].src,'https://www.googletagmanager.com/gtag/js?id=AW-16874372516');const config=t.queue().find(x=>x[0]==='config');assert.equal(config[2].allow_ad_personalization_signals,false);assert.equal(config[2].page_location,'https://fwbmasjid.org/fundraisers/roof-replacement?gclid=abc');assert.equal(config[2].send_page_view,false);assert.equal(t.queue().filter(x=>x[1]==='page_view').length,1);});
test('no tag on private routes, unverified confirmation, or unexpected query parameters',()=>{for(const path of ['/admin','/donate/complete?session_id=cs_live_example','/fundraisers/roof-replacement?email=person@example.com']){const t=setup(path,{value:true});t.sync();assert.equal(t.scripts.length,0);}});
test('withdrawal updates consent and stops measurement on route changes',()=>{const choice={value:true};const t=setup('/',choice);t.sync();choice.value=false;t.sync();assert.equal(t.queue().at(-1)[2].ad_storage,'denied');choice.value=true;t.sync();assert.equal(t.queue().at(-1)[2].ad_storage,'granted');t.window.location=new URL('https://fwbmasjid.org/admin');t.sync();assert.equal(t.queue().at(-1)[2].ad_storage,'denied');});
test('verified donation sends one conversion without session ID',()=>{const t=setup('/donate/complete?session_id=cs_live_example',{value:true});t.report('FWB-12345678901234',25,'USD');t.report('FWB-12345678901234',25,'USD');assert.equal(t.scripts.length,1);assert.equal(t.window.location.search,'');const conversions=t.queue().filter(x=>x[1]==='conversion');assert.equal(conversions.length,1);assert.equal(conversions[0][2].send_to,'AW-16874372516/uV6QCPSxlNMdEKT7qe4-');assert.equal(conversions[0][2].value,25);assert.equal(conversions[0][2].page_location,'https://fwbmasjid.org/donate/complete');assert.ok(!JSON.stringify(t.queue()).includes('cs_live_example'));});
test('declined measurement, wrong route and malformed donation do not load tag',()=>{for(const [path,choice,ref,value,currency] of [['/donate/complete',false,'FWB-12345678901234',25,'USD'],['/donate',true,'FWB-12345678901234',25,'USD'],['/donate/complete',true,'bad',25,'USD'],['/donate/complete',true,'FWB-12345678901234',0,'USD']]){const t=setup(path,{value:choice});t.report(ref,value,currency);assert.equal(t.scripts.length,0);}});
