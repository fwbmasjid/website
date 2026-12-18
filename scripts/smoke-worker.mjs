/**
 * Run ONLY against a local Wrangler instance with isolated R2/DO storage.
 * Start: wrangler dev --local --port 8792 --persist-to /tmp/fwb-local-qa
 *        --var ADMIN_EMAIL:qa@example.invalid --var ADMIN_PASSWORD:local-only-password
 *        --var JWT_SECRET:local-only-secret-at-least-32-bytes
 * Then: node scripts/smoke-worker.mjs
 */
import assert from "node:assert/strict";
const base = "http://127.0.0.1:8792";
const request = (path, opts = {})=>fetch(base+path,{redirect:"manual",...opts});
const json = (method,body,cookie)=>({method,headers:{"content-type":"application/json",...(cookie?{cookie}:{})},body:JSON.stringify(body)});
async function expectStatus(path, status, opts={}) {
  const r=await request(path,opts);
  if(r.status!==status) throw new Error(`${path}: expected ${status}, got ${r.status} ${(await r.text()).slice(0,300)}`);
  return r;
}
const pages=["/","/about","/prayer-times","/events","/programs-and-services","/announcements","/resources","/contact","/donate","/privacy","/display"];
for (const path of pages) {
  const r=await expectStatus(path,200);
  const text=await r.text();assert.ok(text.includes("<h1"),path+" is missing its H1");
  assert.ok(!/connectmazjid|cmzapp\.com/i.test(text),path+" still has retired provider content");
  console.log("PAGE 200",path);
}

const donationLinks = {
  stripeOneTimeUrl: "https://donate.stripe.com/00wfZhfvHb1lh2lcDyfAc00",
  stripeMonthly25Url: "https://donate.stripe.com/3cI8wPfvHc5pfYh5b6fAc01",
  stripeMonthly50Url: "https://donate.stripe.com/eVqbJ1bfr2uPfYh7jefAc02",
  stripeMonthly100Url: "https://donate.stripe.com/aFa7sL6Zb1qLcM56fafAc03",
};
async function verifyDonationPage(links) {
  const html=await (await expectStatus("/donate",200)).text();
  for(const [field,url] of Object.entries(links)) {
    if(url) assert.ok(html.includes(`href="${url}"`),`${field} absent from donation page`);
  }
  assert.ok(!html.includes("Donation form preview"),"Dummy form still rendered");
  return html;
}
await verifyDonationPage(donationLinks);
const boardPage=await (await expectStatus("/about",200)).text();assert.ok(boardPage.includes("Fulbright Scholar"));assert.ok(boardPage.includes("Our leadership"));
const programHtml=await (await expectStatus("/programs-and-services",200)).text();assert.ok(programHtml.includes("Sunday Qur’an Session"));assert.ok(programHtml.includes("Community assistance"));
for(const [from,to] of [["/programs","/programs-and-services"],["/board","/about#leadership"],["/services","/programs-and-services#services"],["/ramadan","/events"],["/impact","/about"]]){
  const response=await expectStatus(from,308);assert.equal(response.headers.get("location"),to);
}
assert.ok(!/(href="\/ramadan"|href="\/impact"|href="\/board"|href="\/services")/.test(await (await expectStatus("/",200)).text()));
const sitemap=await (await expectStatus("/sitemap.xml",200)).text();assert.ok(sitemap.includes("https://fwbmasjid.org/programs-and-services"));assert.ok(!/fwbmasjid\.org\/(ramadan|impact|board|services|programs)</.test(sitemap));
const homePage=await(await expectStatus("/",200)).text();
assert.ok(homePage.includes('/brand/fwb-logo.svg'));assert.ok(homePage.includes('/brand/fwb-logo-reverse.svg'));
for(const asset of ["/brand/fwb-logo.svg","/brand/fwb-logo-reverse.svg","/brand/fwb-mark.svg","/fonts/manrope/manrope-400.woff","/fonts/lora/lora-700.woff"]){
  const response=await expectStatus(asset,200);assert.ok((await response.arrayBuffer()).byteLength>300);
}
const displayPage=await(await expectStatus("/display",200)).text();
assert.ok(displayPage.includes('/brand/fwb-mark.svg'));
for(const token of ["tv-display","tv-prayer-grid","Next adhan","Iqamah","Central Time","Jumu’ah"])assert.ok(displayPage.includes(token),token+" absent from TV");
assert.ok(!displayPage.includes('class="site-header"'));

const eventPage=await (await expectStatus("/events",200)).text();assert.ok(eventPage.includes("Youth activities monthly"));assert.ok(eventPage.includes("November 1, 7, 14, 2026"));
await expectStatus("/uploads/imam-youssef-fdilat.jpg",200);
const oldPrayer=await expectStatus("/calculated-prayer-times",307);assert.equal(oldPrayer.headers.get("location"),"/prayer-times");
for(const path of ["/api/admin/media","/api/admin/ramadan"]){await expectStatus(path,401);}
await expectStatus("/api/admin/upload",401,{method:"POST"});
await expectStatus("/api/admin/settings",401,json("POST",{heroText:"test"}));
assert.ok([302,307,308].includes((await request("/admin")).status));
await expectStatus("/api/admin/login",401,json("POST",{username:"qa@example.invalid",password:"wrong"}));
const login = await expectStatus("/api/admin/login",200,json("POST",{username:"qa@example.invalid",password:"local-only-password"}));
const cookie = login.headers.get("set-cookie").split(";")[0];
assert.ok(cookie.startsWith("admin_token="));console.log("AUTH: anonymous denied, valid login succeeded");
const adminHTML=await (await expectStatus("/admin",200,{headers:{cookie}})).text();
assert.ok(adminHTML.includes('id="admin-section"') && adminHTML.includes('admin-desktop-nav'),"desktop and mobile admin navigation");
assert.ok(!adminHTML.includes("Ramadan Archive") && !adminHTML.includes("Impact Archive"),"retired admin tabs hidden");
assert.ok(!adminHTML.includes('value="ramadan"') && !adminHTML.includes('value="impact"'));
await expectStatus("/api/admin/ramadan",200,{headers:{cookie}});
await expectStatus("/api/admin/impact",200,{headers:{cookie}});
console.log("ADMIN: mobile/desktop navigation rendered; retired tab labels removed; historical admin APIs retained");
const originalSettings=(await (await expectStatus("/api/admin/settings?fresh=1",200)).json()).settings;
for(const bad of ["https://donate.stripe.com.evil.example/fake","http://donate.stripe.com/fake","https://evil.example/buy.stripe.com/fake","https://donate.stripe.com/fake?redirect=https://evil.example"]) {
  await expectStatus("/api/admin/settings",400,json("POST",{stripeOneTimeUrl:bad},cookie));
}
const validLegacy="https://buy.stripe.com/example123";
const changed=await (await expectStatus("/api/admin/settings",200,json("POST",{stripeOneTimeUrl:validLegacy,stripeMonthly25Url:""},cookie))).json();
assert.equal(changed.settings.stripeOneTimeUrl,validLegacy);
assert.equal(changed.settings.address,originalSettings.address);
assert.equal(changed.settings.missionText,originalSettings.missionText);
const changedPage=await verifyDonationPage({...donationLinks,stripeOneTimeUrl:validLegacy,stripeMonthly25Url:""});
assert.ok(!changedPage.includes(`href="${donationLinks.stripeMonthly25Url}"`));
await expectStatus("/api/admin/settings",200,json("POST",donationLinks,cookie));
await verifyDonationPage(donationLinks);
console.log("DONATIONS: four live hosted links render; invalid hosts rejected; admin edits and disable preserve other data");
const invalid=new FormData();invalid.append("file",new Blob(["<svg xmlns='http://www.w3.org/2000/svg'></svg>"],{type:"image/svg+xml"}),"fake.png");
await expectStatus("/api/admin/upload",400,{method:"POST",body:invalid,headers:{cookie}});
const pixel=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2t0AAAAASUVORK5CYII=","base64");
const upload=new FormData();upload.append("file",new Blob([pixel],{type:"image/png"}),"local-test.png");
const uploaded=await (await expectStatus("/api/admin/upload",200,{method:"POST",body:upload,headers:{cookie}})).json();
assert.match(uploaded.url,/^\/api\/media\/[\w-]+\.png$/);
const binary=await expectStatus(uploaded.url,200);assert.equal(binary.headers.get("content-type"),"image/png");assert.deepEqual(Buffer.from(await binary.arrayBuffer()),pixel);
const library=await (await expectStatus("/api/admin/media",200,{headers:{cookie}})).json();
assert.ok(library.assets.some(a=>a.url===uploaded.url));assert.ok(library.assets.some(a=>a.url==="/brand/fwb-logo.svg"));console.log("MEDIA: real upload, byte-for-byte read and R2 listing succeeded");
await expectStatus("/api/admin/media",400,json("POST",{slot:"home",url:"https://untrusted.example/pixel.png",alt:"bad"},cookie));
await expectStatus("/api/admin/media",400,json("POST",{slot:"logo",url:"/uploads/untrusted.svg",alt:"bad"},cookie));
await expectStatus("/api/admin/media",200,json("POST",{slot:"logo",url:"/brand/fwb-logo.svg",alt:"FWB Masjid"},cookie));
await expectStatus("/api/admin/media",200,json("POST",{slot:"logo",url:"",alt:""},cookie));
assert.ok((await (await expectStatus("/",200)).text()).includes('/brand/fwb-logo.svg'));
console.log("BRAND: official vector logo, favicon source, fonts, media library selection and SVG upload restrictions passed");

await expectStatus("/api/admin/media",200,json("POST",{slot:"home",url:uploaded.url,alt:"Local test image"},cookie));
const placed=await (await expectStatus("/api/media/placements",200)).json();
assert.equal(placed.placements.home.url,uploaded.url);
assert.ok((await (await expectStatus("/",200)).text()).includes("Local test image"));
await expectStatus("/api/admin/media",200,json("POST",{slot:"home",url:"",alt:""},cookie));
const cleared=await (await expectStatus("/api/media/placements",200)).json();assert.ok(!cleared.placements.home);
await expectStatus(uploaded.url,200);console.log("PLACEMENTS: saving, rendering, clearing without deletion passed");
for(const [slot,page] of [["board","/about"],["programs","/programs-and-services"],["services","/programs-and-services"],["display","/display"]]){
  const alt="Local test image for "+slot;
  await expectStatus("/api/admin/media",200,json("POST",{slot,url:uploaded.url,alt},cookie));
  assert.ok((await (await expectStatus(page,200)).text()).includes(alt),slot+" placement is absent from "+page);
  await expectStatus("/api/admin/media",200,json("POST",{slot,url:"",alt:""},cookie));
}
console.log("MERGED MEDIA: board, program, service and display slots render at their canonical destinations");
const jamaat={fajr:"05:47",dhuhr:"12:07",asr:"15:17",maghrib:"",maghribAfterAdhan:true,isha:"20:47",jummah:[{khutbah:"12:47",salah:"13:07"}]};
await expectStatus("/api/jamaat/update",200,json("POST",jamaat,cookie));
const savedSchedule=(await (await expectStatus("/api/jamaat",200)).json()).data;
for(const key of Object.keys(jamaat))assert.deepEqual(savedSchedule[key],jamaat[key]);
console.log("TV SCHEDULE: admin updates and the live display API agree");

const program=await (await expectStatus("/api/admin/programs",200,json("POST",{title:"LOCAL QA PROGRAM",description:"Local testing only",image:uploaded.url,active:true},cookie))).json();
assert.ok(program.item.id);assert.ok((await (await expectStatus("/programs-and-services",200)).text()).includes("LOCAL QA PROGRAM"));
await expectStatus("/api/admin/programs",200,json("PUT",{id:program.item.id,active:false},cookie));
// Validate the other editors without touching any production records.
for (const [path,key,body] of [
  ["board","member",{name:"LOCAL QA MEMBER",role:"Local QA",image:uploaded.url}],
  ["events","event",{title:"LOCAL QA EVENT",description:"Local only",date:"2099-01-01",image:uploaded.url}],
  ["announcements","announcement",{title:"LOCAL QA ANNOUNCEMENT",body:"Local only",image:uploaded.url}],
  ["impact","item",{title:"LOCAL QA IMPACT",description:"Local only",image:uploaded.url}],
]) {
  const result=await (await expectStatus("/api/admin/"+path,200,json("POST",body,cookie))).json();
  assert.ok(result[key]?.id || result.success,path+" did not return a success response");
}
await expectStatus("/api/admin/ramadan",200,json("PUT",{start:"2099-01-01",nights:3,capacity:2,open:true,taraweeh:[{date:"2099-01-01",reciter:"LOCAL QA",time:"20:00"}]},cookie));
const booking={id:crypto.randomUUID(),name:"Local QA",contact:"2025550100",spots:2,dates:["2099-01-01","2099-01-02"]};
await expectStatus("/api/ramadan",201,json("POST",booking));
await expectStatus("/api/ramadan",201,json("POST",booking)); // idempotent
await expectStatus("/api/ramadan",409,json("POST",{...booking,id:crypto.randomUUID()}));
await expectStatus("/api/admin/ramadan",409,json("PUT",{start:"2099-01-01",nights:3,capacity:1,open:true},cookie));
await expectStatus("/api/admin/ramadan?id="+booking.id+"-2099-01-01&scope=batch",200,{method:"DELETE",headers:{cookie}});
await expectStatus("/api/ramadan",409,json("POST",booking)); // canceled requests cannot be replayed
console.log("RAMADAN: multi-date registration, capacity, idempotency and admin cancellation passed");
await expectStatus("/api/admin/logout",200,{method:"POST",headers:{cookie}});console.log("CMS: public rendering, program update and logout passed");
console.log("ALL ISOLATED WORKER TESTS PASSED");
