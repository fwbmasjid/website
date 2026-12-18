import assert from "node:assert/strict";
import test from "node:test";
import { BRAND_LOGO, BRAND_LOGO_REVERSE, BRAND_MARK, brandLogo, isCustomLogo } from "../src/lib/brand.ts";
import { readFile } from "node:fs/promises";
test("official vector identity is the default and legacy raster selections resolve to it",()=>{
 assert.equal(brandLogo(undefined).url,BRAND_LOGO);
 assert.equal(brandLogo({url:"/uploads/logo.png",alt:"Old logo"}).url,BRAND_LOGO);
 assert.equal(brandLogo({url:BRAND_LOGO,alt:"Official"},"reverse").url,BRAND_LOGO_REVERSE);
 assert.equal(brandLogo(undefined,"mark").url,BRAND_MARK);
 const uploaded={url:"/api/media/custom-123.png",alt:"An admin-selected logo"};
 assert.ok(isCustomLogo(uploaded));assert.deepEqual(brandLogo(uploaded),uploaded);
});
test("brand assets are pure vector files with no executable or external resources",async()=>{
 for(const file of [BRAND_LOGO,BRAND_LOGO_REVERSE,BRAND_MARK,"/brand/fwb-mark-reverse.svg"]){
   const svg=await readFile("public"+file,"utf8");
   assert.match(svg,/^<svg\s/);assert.match(svg,/<path\s/);
   assert.doesNotMatch(svg,/<script|<foreignObject|<image|\son[a-z]+\s*=|(?:href|src)\s*=/i);
 }
});
