import assert from "node:assert/strict";
import catalog from "../catalog.js";
import { buildPreview } from "./build-preview.mjs";

const userState = () => JSON.parse(localStorage.getItem("bento-home-v1"));
const allCount = state => state.categories.flatMap(c => c.items).length;
const paste = text => {
  const data = new DataTransfer();
  data.setData("text/plain", text);
  document.body.dispatchEvent(new ClipboardEvent("paste",{bubbles:true, clipboardData:data, cancelable:true}));
};

export async function directoryChecks(check) {
  const fresh = (name,run,options={}) => check(name,run,{fresh:true,...options});

  await fresh("public tools are searchable, filterable and separate from bookmarks", async p => {
    assert.equal(await p.locator(".catalog-card").count(),catalog.tools.length);
    assert.equal(await p.evaluate(userState),null);
    await p.keyboard.press("Control+k");
    await p.fill("#cmdkInput","github");
    assert.equal(await p.innerText(".cmdk-item.active .cmdk-name"),"GitHub");
    assert.match(await p.innerText(".cmdk-item.active .cmdk-meta"),/发现广场/);
    await p.keyboard.press("Escape");
    await p.fill("#search","https://quick.example.invalid/wiki");
    await p.click('[data-library=capture-query]');
    assert.equal(await p.inputValue("#fUrl"),"https://quick.example.invalid/wiki");
    await p.keyboard.press("Escape");
    await p.press("#search","Escape");
    await p.click('.catalog-filter [data-group="dev"]');
    assert.equal(await p.locator(".catalog-card").count(),catalog.tools.filter(t=>t.category==="dev").length);
    await p.fill("#search","GitHub");
    assert.equal(await p.innerText(".catalog-active b"), "GitHub");
    await p.click('[data-entry="github"] .catalog-save');
    assert.equal(await p.getAttribute('[data-entry="github"] .catalog-save',"data-saved"),"true");
    await p.click('[data-entry="github"] .catalog-save');
    await p.waitForSelector("#alreadySaved");
    await p.keyboard.press("Escape");
    await p.press("#search","Escape");
    await p.check("#unsavedOnly");
    assert.equal(await p.locator('[data-entry="github"]').count(),0);
    await p.uncheck("#unsavedOnly");
    await p.selectOption("#publicOrder","new");
    await p.click('.catalog-filter [data-group=""]');
    assert.equal(await p.locator(".catalog-card").first().getAttribute("data-entry"),catalog.tools.at(-1).id);
    await p.reload();
    assert.equal(await p.innerText("#statSites"),"1");
    const saved = await p.evaluate(userState);
    assert.equal(saved.categories[0].items[0].title,"GitHub");
    await p.click('[data-view=explore]');
    await p.fill("#search","协作");
    assert.ok(await p.locator(".catalog-card").count()>0);
    await p.fill("#search","zzzzzzzzzzzzz");
    await p.click('[data-library="reset"]');
    assert.equal(await p.locator(".catalog-card").count(),catalog.tools.length);
    assert.deepEqual(await p.evaluate(userState),saved);
  });

  await fresh("templates preview before saving, reuse bookmarks, protect a custom layout and undo", async p => {
    await p.click('[data-entry=github] .catalog-save');
    await p.click('[data-view=home]');
    await p.click("#customHomeBtn");
    await p.locator(".home-widget-row input").nth(1).uncheck();
    await p.click('#customHomeDlg [value="save"]');
    await p.waitForSelector(".weather",{state:"detached"});
    await p.click('[data-view=templates]');
    await p.click('[data-template-id=dev]');
    assert.equal(await p.locator("#reviewWorkspace .transfer-row em").count(),1);
    await p.click("#reviewWorkspace [data-cancel]");
    await p.click('[data-template-id=dev]');
    await p.locator("#reviewWorkspace .transfer-row input").last().uncheck();
    await p.click("#adoptWorkspace");
    await p.waitForSelector(".named-space");
    assert.equal(await p.innerText("#statSites"),"5");
    assert.equal(await p.locator(".weather").count(),0);
    await p.click(".desk-undo");
    assert.equal(await p.innerText("#statSites"),"1");
    assert.equal(await p.locator(".named-space").count(),0);
    await p.click('[data-view=templates]');
    await p.click('[data-template-id=dev]');
    await p.check("#useLayout");
    await p.click("#adoptWorkspace");
    await p.waitForSelector(".home-grid .notes.span-8:first-child");
    await p.reload();
    assert.equal(await p.innerText("#statSites"),"6");
    assert.equal(await p.locator(".weather").count(),1);
    await p.click('[data-view=templates]');
    await p.click('[data-template-id=dev]');
    await p.click("#adoptWorkspace");
    assert.equal(await p.locator(".space-tab").count(),2);
    await p.click('[data-view=templates]');
    await p.click('[data-template-id=office]');
    await p.fill("#collectionName","项目开发");
    await p.click("#adoptWorkspace");
    await p.waitForSelector(".named-space");
    assert.equal(await p.innerText(".space-tab[aria-pressed=true]"),"项目开发 (2)");
    assert.equal(await p.locator(".space-tab").count(),3);
  });

  await fresh("workspace transfer shows a preview in a separate browser profile without exposing private content", async (p,c) => {
    const url = p.url();
    await p.click('[data-view=templates]');
    await p.click('[data-template-id=design]');
    await p.fill("#collectionName","画板 & 灵感 🎨");
    await p.click("#adoptWorkspace");
    await p.fill("#note","private-123");
    await p.fill("#todoInput","task-123");
    await p.press("#todoInput","Enter");
    for (const [title,address] of [
      ["参数页","https://docs.invalid/project?tab=1"],
      ["敏感地址","https://docs.invalid/?access_token=sample"],
      ["内网地址","http://127.0.0.1:8080/"],
    ]) {
      await p.click("#addSiteBtn");
      await p.fill("#fTitle",title);
      await p.fill("#fUrl",address);
      await p.click("#siteSaveBtn");
    }
    await p.click(".share-space");
    assert.equal(await p.locator("#shareWorkspace .transfer-row input:disabled").count(),2);
    assert.equal(await p.locator("#shareWorkspace .transfer-row input:checked").count(),5);
    await p.locator("#shareWorkspace .transfer-row input").first().uncheck();
    await p.click("[data-copy-share]");
    const share = await p.inputValue("#shareWorkspace .transfer-output");
    assert.ok(share.startsWith(url+"#share=BENTO1."));
    await p.click("[data-copy-code]");
    assert.equal(await p.inputValue("#shareWorkspace .transfer-output"),share.split("#share=")[1]);
    const decoded = JSON.parse(Buffer.from(share.split("BENTO1.")[1],"base64url").toString("utf8"));
    assert.equal(decoded[1].length,4);
    assert.doesNotMatch(JSON.stringify(decoded),/private-123|task-123|access_token|tab=1|127\.0\.0\.1|figma\.com|homeWidgets|pinned/);
    const recipient = await c.browser().newContext({locale:"zh-CN",serviceWorkers:"block"});
    try {
      recipient.setDefaultTimeout(10000);
      const requested = [];
      await recipient.route("**/*", r => {
        requested.push(r.request().url());
        return r.request().url().startsWith(url) ? r.continue() : r.abort();
      });
      const q = await recipient.newPage();
      await q.goto(share);
      await q.waitForSelector("#reviewWorkspace");
      assert.equal(q.url(),url);
      assert.equal(await q.evaluate(userState),null);
      assert.ok(requested.every(address=>address.startsWith(url) && !address.includes("BENTO1.")));
      assert.equal(await q.inputValue("#collectionName"), "画板 & 灵感 🎨");
      await q.click("#reviewWorkspace [data-cancel]");
      await q.click('[data-view=templates]');
      await q.click('[data-library=import]');
      await q.fill(".transfer-input","BENTO1.bad-code");
      await q.click("#importShare [type=submit]");
      await q.waitForSelector("#importShare .desk-error");
      await q.fill(".transfer-input",share);
      await q.click("#importShare [type=submit]");
      await q.click("#adoptWorkspace");
      await q.waitForSelector(".named-space");
      await q.reload();
      assert.equal(await q.innerText("#statSites"),"4");
      assert.equal(await q.inputValue("#note"),"");
    } finally { await recipient.close(); }
  });

  await fresh("quick capture works via paste, rejects unsafe data and keeps in-field editing native", async p => {
    const url = p.url();
    await p.evaluate(paste,"https://example.invalid/ReadMe?lang=zh#start\n开发文档");
    assert.equal(await p.inputValue("#fTitle"),"开发文档");
    assert.equal(await p.inputValue("#fUrl"),"https://example.invalid/ReadMe?lang=zh#start");
    await p.press("#fTitle","Escape");
    assert.equal(await p.evaluate(userState),null);
    await p.goto(url+"#save=url=javascript%3Aalert(1)&title=bad");
    await p.waitForFunction(()=>!location.hash);
    assert.equal(await p.locator("#siteDlg[open]").count(),0);
    const bad = Buffer.from(JSON.stringify(["test",[["ref","javascript:alert(1)"]]])).toString("base64url");
    await p.goto(url+"#share=BENTO1."+bad);
    await p.waitForFunction(()=>!location.hash);
    assert.equal(await p.locator("#reviewWorkspace[open]").count(),0);
    await p.evaluate(paste,"https://example.invalid/ReadMe\n开发文档");
    await p.click("#siteSaveBtn");
    await p.evaluate(paste,"https://example.invalid/ReadMe");
    await p.waitForSelector("#alreadySaved");
    await p.keyboard.press("Escape");
    await p.click('[data-view="home"]');
    await p.locator("#note").evaluate(el => {
      const clip = new DataTransfer();
      clip.setData("text/plain","https://notes.invalid/");
      el.dispatchEvent(new ClipboardEvent("paste",{bubbles:true,clipboardData:clip}));
    });
    assert.equal(await p.locator("#siteDlg[open]").count(),0);
    assert.equal(await p.innerText("#statSites"),"1");
  });

  await fresh("bookmark-bar shortcut sends the page title and address to Bento only on click", async (p,c) => {
    const url = p.url();
    await p.click(".capture-nav");
    const href = await p.getAttribute(".capture-link","href");
    assert.match(href,/^javascript:/);
    const page = await c.newPage();
    const address = url+"test-article?a=b#note";
    await page.route(url+"test-article**",r=>r.fulfill({contentType:"text/html; charset=utf-8",body:"<!doctype html><title>笔记 &amp; 计划</title>"}));
    await page.goto(address);
    assert.equal(await page.title(),"笔记 & 计划");
    await page.evaluate(href => {
      const link = document.createElement("a");
      link.href=href;
      link.textContent="收藏到 Bento";
      document.body.append(link);
    },href);
    const target = c.waitForEvent("page");
    await page.click("a");
    const captured = await target;
    await captured.waitForSelector("#siteDlg[open]");
    assert.equal(captured.url(),url);
    assert.equal(await captured.inputValue("#fTitle"),"笔记 & 计划");
    assert.equal(await captured.inputValue("#fUrl"),address);
    assert.equal(await captured.evaluate(userState),null);
    await captured.click("#siteSaveBtn");
    await captured.reload();
    assert.equal(allCount(await captured.evaluate(userState)),1);
  });

  await fresh("standalone copies a portable code and keeps its own profile", async (p,c) => {
    const q=await c.newPage();
    const address=p.url()+"standalone.html";
    await q.route(address,r=>r.fulfill({contentType:"text/html",body:buildPreview()}));
    await q.goto(address);
    await q.click('[data-view=templates]');
    await q.click('[data-template-id=ai]');
    await q.click("#adoptWorkspace");
    await q.click(".share-space");
    await q.click("[data-copy-share]");
    const code = await q.inputValue(".transfer-output");
    assert.ok(code.startsWith("BENTO1."));
    assert.ok(!code.includes("file:"));
    assert.equal(await p.evaluate(userState),null);
    await p.evaluate(paste,code);
    await p.click("#adoptWorkspace");
    assert.equal(await p.innerText("#statSites"),"5");
    assert.equal(await p.innerText(".space-tab[aria-pressed=true]"),"AI 工作流");
    await q.keyboard.press("Escape");
    await q.click(".capture-nav");
    const script=await q.getAttribute(".capture-link","href");
    assert.ok(!decodeURIComponent(script).includes("standalone.html"));
  });

  await fresh("public entry points work before sign-in, fit narrow screens and respect language", async p => {
    const url=p.url();
    const fits = () => p.evaluate(()=>["#viewScroll",".toolbar",".catalog-filter",".template-head","dialog[open]"].every(s => {
      const r = document.querySelector(s);
      return !r || (r.scrollWidth <= r.clientWidth + 1 && r.getBoundingClientRect().right <= innerWidth + 1);
    }));
    await p.goto(url+"#explore=learn");
    await p.waitForSelector('.catalog-filter [data-group="learn"][aria-pressed="true"]');
    await p.click("#langBtn");
    assert.match(await p.innerText(".discover-hero h1"),/Find your next tool/);
    for(const width of [1280,1024,910,768,430,390,360,320]){
      await p.setViewportSize({width,height:780});
      await p.waitForFunction(w => window.innerWidth === w,width);
      assert.ok(await fits(),"overflow at "+width);
    }
    await p.click(".discover-actions [data-go=templates]");
    assert.ok(await fits());
    await p.click('[data-template-id=learn]');
    assert.ok(await fits());
    await p.keyboard.press("Escape");
    await p.goto(url+"#tool=github");
    await p.waitForSelector("#siteDlg[open]");
    assert.equal(await p.inputValue("#fUrl"),"https://github.com/");
    await p.keyboard.press("Escape");
    await p.goto(url+"#template=office");
    await p.waitForSelector("#reviewWorkspace");
    assert.equal(await p.inputValue("#collectionName"),"Daily work");
  });

  await fresh("static categories expose all public URLs and application deep links", async p => {
    const base=p.url();
    await p.goto(base + "explore/");
    assert.equal(await p.locator("li .tool").count(),catalog.tools.length);
    for (const cat of catalog.categories) {
      await p.goto(base+"explore/"+cat.id+"/");
      assert.equal(await p.locator("li .tool").count(),catalog.tools.filter(t => t.category===cat.id).length);
      assert.equal(await p.getAttribute('link[rel=canonical]','href'),catalog.origin+"explore/"+cat.id+"/");
      const schema=JSON.parse(await p.locator('script[type="application/ld+json"]').textContent());
      assert.equal(schema.mainEntity.numberOfItems,await p.locator("li").count());
    }
    await p.locator("li a.save").first().click();
    await p.waitForSelector("#siteDlg[open]");
    assert.equal(await p.inputValue("#fTitle"),catalog.tools.find(t=>t.category===catalog.categories.at(-1).id).name);
    assert.equal(await p.evaluate(userState),null);
  });
}
