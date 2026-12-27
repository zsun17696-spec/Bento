// Run with Node and an optional local Playwright installation. This suite uses
// isolated browser profiles, static assets and fake responses only.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname } from "node:path";
import { test } from "node:test";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || "playwright");
const types = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".woff2": "font/woff2", ".json": "application/json", ".png": "image/png" };
const files = new Set(["index.html", "sw.js", "app.js", "styles.css", "bookmarks.js", "manifest.json",
  "icons/icon-192.png", "icons/icon-512.png", "fonts/Inter-latin.woff2"]);
let scans = 0;
const server = createServer(async (req, res) => {
  const name = req.url === "/" ? "index.html" : req.url.slice(1);
  res.setHeader("Cache-Control", "no-store");
  if (name === "api/chrome-bookmarks") {
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ count: ++scans }));
  }
  if (!files.has(name)) return res.writeHead(404).end();
  res.setHeader("Content-Type", types[extname(name)]);
  res.end(await readFile(new URL("../" + name, import.meta.url)));
});

await test("Bento", async (t) => {
  const browser = await chromium.launch();
  t.after(async () => { await browser.close(); server.close(); });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port + "/";
  async function check(name, verify, options = {}) {
    await t.test(name, async (sub) => {
      const c = await browser.newContext({ locale: "zh-CN", serviceWorkers: "block", ...options });
      sub.after(() => c.close());
      c.setDefaultTimeout(6000);
      const errors = [];
      c.on("page", page => page.on("pageerror", err => errors.push(err.message)));
      await c.route("**/*", route => route.request().url().startsWith(url) ? route.continue() : route.abort());
      const p = await c.newPage();
      await p.goto(url);
      await p.waitForSelector("#statSites");
      assert.equal(await p.isVisible("#authScreen"), false);
      await verify(p, c);
      assert.deepEqual(errors, []);
    });
  }

  await check("immediate note reload and changes from another tab", async (p, c) => {
    await p.fill("#note", "自动保存");
    await p.reload();
    assert.equal(await p.inputValue("#note"), "自动保存");
    const old = await c.newPage();
    await old.goto(url);
    const count = Number(await p.innerText("#statSites"));
    await p.click("#addSiteBtn");
    await p.fill("#fTitle", "新书签");
    await p.fill("#fUrl", "https://example.invalid/new");
    await p.click("#siteSaveBtn");
    await old.waitForFunction(n => Number(document.querySelector("#statSites").innerText) === n, count + 1);
    await old.evaluate(() => document.addEventListener("click", e => e.preventDefault(), { once: true }));
    await old.locator(".freq-main").first().click();
    await old.waitForFunction(() => Object.keys(JSON.parse(localStorage["bento-home-v1"]).hits).length > 0);
    await p.reload();
    assert.equal(Number(await p.innerText("#statSites")), count + 1);
    assert.equal(await p.locator(".freq-main").first().getAttribute("data-title"), "新书签");
  });

  await check("reject unrelated JSON and restore a previous backup", async p => {
    const count = await p.innerText("#statSites");
    const put = obj => p.setInputFiles("#jsonFile", { name: "test.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(obj)) });
    await p.fill("#note", "保留内容");
    await p.click("#menuBtn");
    await put({ roots: {} });
    await p.waitForSelector("#backupError");
    assert.equal(await p.innerText("#statSites"), count);
    p.on("dialog", dialog => dialog.accept());
    await put({ version: 2, categories: [], todos: [], note: "备份" });
    await p.waitForSelector(".welcome-card");
    assert.equal(await p.inputValue("#note"), "备份");
    await p.click("#menuBtn");
    await p.click("#restoreBackupBtn");
    await p.waitForSelector(".freq-main");
    assert.equal(await p.inputValue("#note"), "保留内容");
    assert.equal(await p.innerText("#statSites"), count);
  });

  await check("search intent, pinyin and large categories", async p => {
    await p.evaluate(() => {
      const data = JSON.parse(localStorage["bento-home-v1"]);
      const items = Array.from({ length: 300 }, (_, i) => ({
        id: "site-" + i, title: i === 299 ? "知乎" : "网站" + i, url: "https://example.invalid/" + i
      }));
      data.categories = [{ id: "test", name: "测试", items }];
      localStorage["bento-home-v1"] = JSON.stringify(data);
    });
    await p.reload();
    await p.evaluate(() => { window.open = link => { window.lastLink = link; }; });
    await p.fill("#search", "zh");
    assert.equal(await p.locator(".tile").count(), 1);
    assert.equal(await p.innerText(".tile-name"), "知乎");
    assert.equal(await p.locator(".tile").evaluate(el => getComputedStyle(el).animationDelay), "0s");
    await p.fill("#search", "g 知乎");
    await p.press("#search", "Enter");
    assert.equal(await p.evaluate(() => decodeURIComponent(window.lastLink)), "https://www.google.com/search?q=知乎");
    await p.fill("#search", "gh go");
    await p.press("#search", "Enter");
    assert.equal(await p.evaluate(() => window.lastLink), "https://github.com/search?q=go");
  });

  await check("mobile controls, home layout and first bookmark", async p => {
    for (const width of [320, 360, 390, 430, 768, 912, 1280]) {
      await p.setViewportSize({ width, height: 820 });
      await p.waitForFunction(() => matchMedia("(max-width: 900px)").matches === (innerWidth <= 900));
      const fits = await p.evaluate(() => [".toolbar", "#viewScroll"].every(sel => {
        const el = document.querySelector(sel);
        return el.scrollWidth <= el.clientWidth + 1;
      }));
      assert.ok(fits, "overflow at " + width);
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await p.tap("#moreBtn");
    await p.tap("#customHomeBtn");
    await p.locator(".home-widget-row input").nth(1).uncheck();
    await p.tap('#customHomeDlg [value="save"]');
    await p.waitForSelector(".weather", { state: "detached" });
    await p.reload();
    assert.equal(await p.locator(".weather").count(), 0);
    await p.tap("#sidebarToggle");
    await p.tap("#userBtn");
    await p.fill("#authName", "BentoTest");
    await p.fill("#authPass", "demo-pass");
    await p.fill("#authPass2", "demo-pass");
    await p.tap("#authSubmit");
    await p.tap("#obSkip");
    await p.tap('.welcome-card [data-act="add-site"]');
    await p.fill("#fTitle", "我的主页");
    await p.fill("#fUrl", "example.invalid");
    await p.tap("#siteSaveBtn");
    await p.reload();
    assert.equal(await p.innerText(".freq-main .freq-name"), "我的主页");
    assert.equal(await p.isVisible(".freq-remove"), false);
    await p.tap(".manage-freq");
    assert.equal(await p.isVisible(".freq-remove"), true);
  }, { isMobile: true, hasTouch: true });

  await check("sync confirms visibility and isolates a bookmarks-only upload", async p => {
    let uploaded;
    let visible = true;
    let warning = "";
    await p.route("https://api.github.com/**", async route => {
      const req = route.request();
      if (req.method() === "PUT") {
        const { content } = req.postDataJSON();
        uploaded = JSON.parse(Buffer.from(content, "base64").toString());
        return route.fulfill({ json: {} });
      }
      if (req.url().includes("/contents/")) {
        return route.fulfill({ status: 404, json: {} });
      }
      return route.fulfill({ json: visible ? { private: false } : {} });
    });
    await p.fill("#note", "不上传便签");
    await p.click("#menuBtn");
    assert.equal(await p.inputValue("#syncRepo"), "");
    await p.fill("#syncRepo", "demo/repo");
    await p.fill("#syncToken", "test-only");
    await p.check("#syncBookmarksOnly");
    p.once("dialog", d => { warning = d.message(); return d.dismiss(); });
    await p.click("#syncPush");
    await p.waitForFunction(() => document.querySelector("#syncMsg").textContent.includes("已取消"));
    assert.match(warning, /公开仓库/);
    assert.equal(uploaded, undefined);
    visible = false;
    await p.click("#syncPush");
    await p.waitForFunction(() => document.querySelector("#syncMsg").textContent.includes("已停止上传"));
    assert.equal(uploaded, undefined);
    visible = true;
    p.once("dialog", d => d.accept());
    await p.click("#syncPush");
    await p.waitForFunction(() => document.querySelector("#syncMsg").textContent.includes("已上传"));
    assert.deepEqual(Object.keys(uploaded).sort(), ["bookmarksOnly", "categories", "exportedAt", "version"]);
    assert.equal(uploaded.bookmarksOnly, true);
    assert.ok(uploaded.categories.length > 0);
  });

  await check("online scans bypass cache and the app still works offline", async (p, c) => {
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    const scan = () => p.evaluate(async () => (await (await fetch("/api/chrome-bookmarks")).json()).count);
    assert.equal(await scan(), 1);
    assert.equal(await scan(), 2);
    assert.equal(await p.evaluate(async () => !!await caches.match("/api/chrome-bookmarks")), false);
    assert.equal(await p.isVisible("#updatePill"), false);
    await c.setOffline(true);
    await p.reload();
    await p.waitForSelector(".freq-main");
  }, { serviceWorkers: "allow" });
});
