// Tests the editor through a file URL and applies exports in a disposable
// checkout. The working catalog, users' browser data and public site stay untouched.
import assert from "node:assert/strict";
import {test} from "node:test";
import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
import {tmpdir} from "node:os";
import {join,resolve,dirname,basename} from "node:path";
import {copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile} from "node:fs/promises";
import catalog from "../catalog.js";

const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || "playwright");
const fixture = async t => {
  const temp = resolve(tmpdir());
  const root = await mkdtemp(join(temp,"bento-catalog-test-"));
  t.after(async () => {
    if (dirname(resolve(root)) !== temp || !basename(root).startsWith("bento-catalog-test-")) throw Error("Unexpected test directory");
    await rm(root,{recursive:true,force:true});
  });
  await mkdir(join(root,"scripts"));
  for (const name of ["catalog.js","sw.js","scripts/build-catalog.mjs"]) {
    await copyFile(new URL("../" + name,import.meta.url),join(root,name));
  }
  const read = p => readFile(join(root,p),"utf8");
  const run = (...args) => execFileSync(process.execPath,["scripts/build-catalog.mjs",...args],{
    cwd:root, encoding:"utf8", stdio:"pipe", windowsHide:true
  });
  return {root,read,run};
};

await test("editor exports public entries, detects non-public URLs and applies only to a local copy",async t => {
  const {root,read,run} = await fixture(t);
  const browser = await chromium.launch();
  t.after(()=>browser.close());
  const p = await browser.newPage({acceptDownloads:true,locale:"zh-CN"});
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on("pageerror",e=>errors.push(e.message));
  await p.route(/^https?:/,r=>r.abort());
  await p.goto(new URL("catalog-editor.html",import.meta.url).href);
  assert.equal(await p.locator(".entry").count(),catalog.tools.length);
  await p.fill("#filter","github");
  await p.locator(".entry").first().click();
  assert.ok(await p.isDisabled("#remove"), "template references must be protected");
  await p.click("#newTool");
  await p.fill("#url","https://example.invalid/?token=test");
  await p.fill("#name","预览用网站");
  await p.fill("#description","测试 & 表格");
  await p.click("#keep");
  await p.waitForSelector("#status.error");
  assert.ok(await p.isDisabled("#download"));
  await p.click("summary");
  const data = ["演示",[["测试文档","https://example.invalid/manual"]]];
  await p.fill("#code","BENTO1."+Buffer.from(JSON.stringify(data)).toString("base64url"));
  await p.selectOption("#candidates","0");
  assert.equal(await p.inputValue("#name"),"测试文档");
  assert.equal(await p.inputValue("#url"),"https://example.invalid/manual");
  await p.fill("#description","文本 <测试> & 表格");
  await p.selectOption("#category","office");
  await p.check("#featured");
  await p.click("#keep");
  assert.ok(await p.isEnabled("#download"));
  const pending = p.waitForEvent("download");
  await p.click("#download");
  const downloaded = await pending;
  const file=join(root,"update.json");
  await downloaded.saveAs(file);
  const original = await read("catalog.js");
  const initialSW = await read("sw.js");
  run("--apply",file);
  run("--check");
  const next = createRequire(import.meta.url)(join(root,"catalog.js"));
  assert.equal(next.tools.length,catalog.tools.length+1);
  assert.equal(next.featured[0],next.tools.at(-1).id);
  assert.match(await read("explore/office/index.html"),/文本 &lt;测试&gt; &amp; 表格/);
  assert.doesNotMatch(await read("explore/dev/index.html"),/example\.invalid/);
  assert.notEqual(await read("sw.js"),initialSW);
  const backups = await readdir(join(root,"_archive"));
  assert.equal(backups.length,1);
  assert.equal((await read(join("_archive",backups[0]))).replace(/\r\n/g,"\n"),original.replace(/\r\n/g,"\n"));
  assert.throws(()=>run("--apply",file), /catalog has changed/);
  assert.deepEqual(errors,[]);
});

await test("public update rejects unsafe URLs, duplicate addresses and deletion of a template dependency", async t => {
  const {root,read,run}=await fixture(t);
  const original = await read("catalog.js");
  const base = {tools:catalog.tools,featured:catalog.featured};
  const file = join(root,"bad.json");
  for(const input of ["https://test.invalid/a#fragment","https://test.invalid/page?auth=hidden","http://example.invalid","https://127.0.0.1/","javascript:alert(1)",catalog.tools[1].url,null]) {
    const tools=structuredClone(catalog.tools);
    if(input) tools[0].url=input;
    else tools.shift();
    const update = {type:"bento.catalog.v1",base,tools,featured:catalog.featured.filter(id=>tools.some(row=>row.id===id))};
    await writeFile(file,JSON.stringify(update));
    assert.throws(()=>run("--apply",file));
    assert.equal(await read("catalog.js"),original);
  }
});
