import assert from "node:assert/strict";

// Only exercise isolated, disposable browser data. Network routes and fixture
// ownership live in smoke-test.mjs. Opening multiple tabs is simulated.
export async function deskChecks(check) {
  const library = () => JSON.parse(localStorage.getItem("bento-home-v1"));
  const pick = async (page, title) => {
    await page.fill("#spaceFilter", title);
    await page.locator("#spaceChoices .pick-choice").filter({hasText: title}).first().locator("input").check();
  };
  await check("workspaces reuse bookmarks, keep order and handle blocked tabs", async p => {
    const before = await p.evaluate(library);
    await p.click(".new-space");
    await p.fill("#spaceName", "项目开发");
    await pick(p, "Atlas");
    await pick(p, "Orchid");
    await p.locator('#spacePicked [data-step="-1"]').last().click();
    await p.click("#spaceSave");
    await p.waitForSelector(".named-space");
    const names = () => p.locator(".freq-main .freq-name").allTextContents();
    assert.deepEqual(await names(), ["Orchid", "Atlas"]);
    await p.reload();
    assert.deepEqual(await names(), ["Orchid", "Atlas"]);
    assert.deepEqual((await p.evaluate(library)).categories, before.categories);
    await p.evaluate(() => {
      window.testOpened = [];
      window.open = () => window.testOpened.length ? null :
        {location: {replace: url => window.testOpened.push(url)}};
    });
    const firstLink = await p.locator(".freq-main").first().getAttribute("href");
    await p.click('[data-desk="open-space"]');
    await p.waitForSelector("#pendingLinks");
    assert.deepEqual(await p.evaluate(() => window.testOpened), [firstLink]);
    assert.equal(await p.locator("#pendingLinks a").count(), 1);
    assert.equal(await p.locator("#pendingLinks a span").textContent(), "Atlas");
    await p.keyboard.press("Escape");
    await p.click("#addSiteBtn");
    assert.equal(await p.isChecked("#fSpace"), true);
    await p.fill("#fTitle","Project");
    await p.fill("#fUrl","example.invalid/first");
    await p.click("#siteSaveBtn");
    assert.deepEqual(await names(), ["Orchid", "Atlas", "Project"]);
    await p.locator(".freq-main").last().click({button: "right"});
    await p.click('[data-ctx="edit"]');
    await p.fill("#fUrl", "example.invalid/updated");
    await p.click("#siteSaveBtn");
    assert.equal(await p.locator(".freq-main").last().getAttribute("href"), "https://example.invalid/updated");
    await p.click('[data-desk="edit-space"]');
    await p.click("[data-remove-space]");
    await p.click("#confirmDesk [data-accept]");
    assert.equal(await p.locator(".space-tab").count(), 1);
    assert.equal(await p.innerText("#statSites"), "101");
    await p.click(".desk-undo");
    assert.deepEqual(await names(), ["Orchid", "Atlas", "Project"]);
    await p.click(".space-tab:first-child");
    await p.keyboard.press("Control+k");
    await p.fill("#cmdkInput","项目开发");
    await p.press("#cmdkInput","Enter");
    await p.waitForSelector(".named-space");
    assert.deepEqual(await names(), ["Orchid", "Atlas", "Project"]);
  });

  await check("multi-select, move, pin, copy, group, delete and guarded undo", async p => {
    await p.evaluate(() => {
      Object.defineProperty(navigator,"clipboard",{ value:{writeText: async str => {window.copied = str;}} });
    });
    await p.click('[data-view="all"]');
    await p.click('[data-desk="select"]');
    const tiles = p.locator(".site-select");
    await tiles.first().click();
    await tiles.nth(2).click({ modifiers: ["Shift"] });
    assert.equal(await p.locator(".tile.checked").count(), 3);
    assert.equal(await p.locator(".group-select").first().isChecked(), true);
    await p.click('[data-desk="copy"]');
    assert.equal(await p.evaluate(() => window.copied.split("\n").length), 3);
    await p.click('[data-desk="move"]');
    await p.selectOption("#moveTo", "");
    await p.fill("#moveNewName", "项目快捷入口");
    await p.click("#moveDialog [type=submit]");
    await p.waitForSelector(".desk-undo");
    await p.reload();
    const saved = await p.evaluate(library);
    assert.equal(saved.categories.at(-1).items.length, 3);
    assert.equal(saved.categories[0].items.length, 0);
    await p.click('[data-view="all"]');
    await p.click('[data-desk="select"]');
    const group = p.locator(".group-select").first();
    await group.check();
    await p.keyboard.press("Control+a");
    assert.match(await p.innerText("#selectionCount"), /100 \/ 100/);
    assert.equal(await p.evaluate(() => getSelection().toString()), "");
    await p.keyboard.press("Control+a");
    assert.equal(await p.locator(".tile.checked").count(), 0);
    await group.check();
    const count = await p.locator(".tile.checked").count();
    assert.ok(count > 1);
    await p.click('#bulkPin');
    assert.equal(await p.locator(".tile.pinned").count(), count);
    await p.keyboard.press("Control+z");
    assert.equal(await p.locator(".tile.pinned").count(), 0);
    await p.keyboard.press("Control+Shift+z");
    assert.equal(await p.locator(".tile.pinned").count(), count);
    await p.click('[data-desk="select"]');
    await tiles.first().click();
    await tiles.nth(1).click();
    await p.click('[data-desk="delete"]');
    await p.click('#confirmDesk [data-cancel]');
    assert.equal(await p.locator(".tile.checked").count(), 2);
    await p.click('[data-desk="delete"]');
    await p.click('#confirmDesk [data-accept]');
    assert.match(await p.innerText(".view-head-text"), /98 个网站/);
    await p.click(".desk-undo");
    assert.match(await p.innerText(".view-head-text"), /100 个网站/);
    await p.click('[data-desk="select"]');
    await tiles.first().click();
    await p.click('[data-desk="add-space"]');
    assert.equal(await p.locator("#spacePicked .pick-chosen").count(), 1);
    await p.fill("#spaceName","从书签创建");
    await p.click("#spaceSave");
    await p.waitForSelector(".named-space");
    assert.equal(await p.locator(".freq-main").count(), 1);
  });

  await check("large results stream in without limiting keyboard navigation or selection", async p => {
    await p.evaluate(() => {
      const s = JSON.parse(localStorage["bento-home-v1"]);
      s.categories = Array.from({ length: 6 }, (_, i) => ({
        name: "分类" + i, id: "c" + i,
        items: Array.from({ length: 120 }, (_, j) => ({
          id: "s" + i + "-" + j, title: "工作文档 " + i + "-" + j, url: "https://example.invalid/" + i + "/" + j
        }))
      }));
      localStorage["bento-home-v1"] = JSON.stringify(s);
    });
    await p.reload();
    await p.fill("#search", "工作");
    assert.equal(await p.locator(".tile").count(), 48);
    assert.match(await p.innerText("#searchHint"), /1\/720/);
    await p.evaluate(() => {
      const el = document.querySelector("#search");
      for (let i=0; i<49; i++) el.dispatchEvent(new KeyboardEvent("keydown", {key:"ArrowDown", bubbles:true}));
    });
    assert.match(await p.innerText("#searchHint"), /50\/720/);
    await p.click('[data-desk="select"]');
    await p.keyboard.press("Control+a");
    assert.match(await p.innerText("#selectionCount"), /720 \/ 720/);
    await p.evaluate(() => document.querySelector("#moreSites").scrollIntoView());
    await p.waitForFunction(() => document.querySelectorAll(".tile").length > 96);
    assert.equal(await p.locator(".tile:not(.checked)").count(), 0);
    await p.locator(".group-select").first().uncheck();
    assert.match(await p.innerText("#selectionCount"), /600 \/ 720/);
    await p.click('[data-desk="add-space"]');
    await p.waitForSelector("#spaceEditor");
    assert.match(await p.innerText("#pickedCount"), /600/);
    assert.equal(await p.locator(".pick-chosen").count(), 64);
    await p.locator("#spacePicked .picker-more").focus();
    await p.keyboard.press("Enter");
    assert.ok(await p.locator(".pick-chosen").count() >= 128);
    await p.fill("#spaceName","文档汇总");
    await p.click("#spaceSave");
    await p.waitForSelector(".named-space");
    assert.equal(await p.locator(".freq-main").count(), 8);
    assert.match(await p.innerText('[data-desk="open-space"]'),/600/);
    await p.click('[data-act="more-shortcuts"]');
    assert.equal(await p.locator(".freq-main").count(), 32);
    await p.click('[data-act="less-shortcuts"]');
    await p.waitForFunction(() => JSON.parse(localStorage["bento-home-v1"]).workspaces.length === 1);
    const original = (await p.evaluate(library)).workspaces[0].links;
    await p.locator(".freq-tile").nth(1).dragTo(p.locator(".freq-tile").first(), {targetPosition:{x:4,y:24}});
    await p.reload();
    const saved = await p.evaluate(library);
    assert.equal(saved.workspaces[0].links.length, 600);
    assert.equal(saved.workspaces[0].links[0], "https://example.invalid/1/1");
    assert.deepEqual(saved.workspaces[0].links.slice(2),original.slice(2));
    await p.fill("#search", "工作文档 5-119");
    assert.equal(await p.locator(".site-select").count(), 0);
    assert.equal(await p.innerText(".tile.search-active .tile-name"), "工作文档 5-119");
  });

  await check("duplicate review respects paths, fragments and the pinned copy", async p => {
    await p.evaluate(() => {
      const s = JSON.parse(localStorage["bento-home-v1"]);
      const base = "https://example.invalid";
      s.categories = [
        { id: "a", name:"文档", items:[
          {id:"one",title:"副本",url:base+"/ReadMe"},
          {id:"two",title:"小写",url:base+"/readme"},
          {id:"three",title:"片段",url:base+"/ReadMe#more"},
          {id:"four",title:"参数",url:base+"/ReadMe?tab=1"}
        ]},
        { id:"b", name:"置顶",items:[{id:"keep",title:"原始",url:base+"/ReadMe",pinned:true}]}
      ];
      s.workspaces = [{id:"desk",name:"文档",links:[base+"/ReadMe"]}];
      localStorage["bento-home-v1"]=JSON.stringify(s);
    });
    await p.reload();
    await p.click('[data-view=all]');
    await p.click('[data-desk="duplicates"]');
    assert.equal(await p.locator(".tile").count(),2);
    await p.click('[data-desk="extras"]');
    assert.equal(await p.innerText(".tile.checked .tile-name"),"副本");
    await p.click('[data-desk="delete"]');
    assert.equal(await p.locator(".tile").count(),4);
    assert.equal(await p.locator(".tile.pinned").count(),1);
    await p.click('[data-view="home"]');
    await p.click('[data-space="desk"]');
    assert.equal(await p.innerText(".freq-main .freq-name"),"原始");
    await p.click(".desk-undo");
    assert.equal(await p.innerText("#statSites"),"5");
  });

  await check("resize by menu and pointer, cancel, preserve drafts, and restore defaults", async p => {
    await p.setViewportSize({width:1440,height:900});
    await p.fill("#todoInput", "写入前的草稿");
    await p.click("#customHomeBtn");
    await p.locator('.home-widget-row [data-size="span"]').nth(3).selectOption("8");
    await p.locator('.home-widget-row [data-size="height"]').nth(3).selectOption("340");
    await p.click('#customHomeDlg [value="save"]');
    await p.waitForSelector(".notes.span-8");
    assert.ok(await p.locator(".notes").evaluate(el => el.offsetHeight >= 340));
    assert.equal(await p.inputValue("#todoInput"), "写入前的草稿");
    await p.click("#themeBtn");
    await p.waitForFunction(() => document.documentElement.dataset.theme === "dark");
    await p.click('[data-view="toolbox"]');
    await p.click('[data-tool="json"]');
    await p.fill("#jsonInput",'{"hello":true}');
    await p.fill("#search","git");
    await p.press("#search","Escape");
    assert.equal(await p.inputValue("#jsonInput"),'{"hello":true}');
    assert.equal(await p.isVisible("#jsonInput"),true);
    await p.click('[data-view="home"]');
    assert.equal(await p.inputValue("#todoInput"),"写入前的草稿");
    const drag = async cancel => {
      const handle = p.locator(".hero .widget-size");
      await handle.hover();
      const box = await handle.boundingBox();
      await p.mouse.down();
      await p.mouse.move(box.x + 225,box.y + 72,{steps:6});
      if (cancel) await p.keyboard.press("Escape");
      await p.mouse.up();
    };
    await drag(true);
    assert.equal(await p.isVisible(".hero.span-4"),true);
    await drag(false);
    assert.equal(await p.isVisible(".hero.span-6"),true);
    await p.reload();
    assert.equal(await p.isVisible(".hero.span-6"),true);
    await p.click("#customHomeBtn");
    await p.click("#customHomeDlg [data-defaults]");
    await p.click('#customHomeDlg [value=save]');
    await p.waitForSelector(".hero.span-4");
    assert.equal(await p.getAttribute(".notes","data-height"),"0");
  });

  await check("keyboard guide, command focus, link menus, direct bookmark and return position", async p => {
    await p.keyboard.press("Shift+?");
    await p.waitForSelector("#deskHelp");
    await p.keyboard.press("Escape");
    await p.keyboard.press("Control+k");
    await p.waitForSelector("#cmdkInput");
    await p.evaluate(() => { window.firstResult = document.querySelector(".cmdk-item"); });
    await p.press("#cmdkInput","ArrowDown");
    assert.equal(await p.getAttribute("#cmdkInput","aria-activedescendant"),"cmdk-item-1");
    assert.ok(await p.evaluate(() => window.firstResult === document.querySelector(".cmdk-item")));
    await p.click("#cmdkHelp");
    await p.waitForSelector("#deskHelp");
    await p.keyboard.press("Escape");
    const first = p.locator(".freq-main").first();
    await first.focus();
    await p.keyboard.press("Shift+F10");
    assert.equal(await p.evaluate(() => document.activeElement.dataset.ctx),"open");
    await p.keyboard.press("ArrowDown");
    assert.equal(await p.evaluate(() => document.activeElement.dataset.ctx),"edit");
    await p.keyboard.press("Escape");
    assert.ok(await first.evaluate(el => el === document.activeElement));
    await p.fill("#search","https://docs.example.invalid/ReadMe?q=abc#usage");
    await p.click('[data-act="bookmark-search"]');
    assert.equal(await p.inputValue("#fTitle"), "docs.example.invalid");
    assert.equal(await p.inputValue("#fUrl"), "https://docs.example.invalid/ReadMe?q=abc#usage");
    await p.click("#siteSaveBtn");
    assert.equal(await p.locator('[data-act="bookmark-search"]').count(),0);
    await p.press("#search","Escape");
    await p.click('[data-view="all"]');
    await p.locator("#moreSites").scrollIntoViewIfNeeded();
    await p.waitForFunction(() => document.querySelectorAll(".tile").length === 101);
    const top = await p.evaluate(() => {
      const el = document.querySelector("#viewScroll");
      el.scrollTop = el.scrollHeight - el.clientHeight - 120;
      return el.scrollTop;
    });
    await p.fill("#search","atlas");
    await p.press("#search","Escape");
    const after = await p.evaluate(() => document.querySelector("#viewScroll").scrollTop);
    assert.ok(Math.abs(after - top) <= 2);
  });

  await check("live layout map previews and cancels before committing changes", async p => {
    const ids = () => p.locator(".home-grid [data-widget-id]").evaluateAll(els => els.map(el => el.dataset.widgetId));
    const initial = await ids();
    await p.click("#customHomeBtn");
    await p.locator(".home-widget-row input").nth(1).uncheck();
    assert.equal(await p.locator(".widget-map button").count(), 4);
    await p.locator('[data-preview="notes"]').dragTo(p.locator('[data-preview="hero"]'));
    assert.equal(await p.locator(".widget-map button").first().getAttribute("data-preview"),"notes");
    assert.deepEqual(await ids(),initial);
    await p.click('#customHomeDlg [value="cancel"]');
    assert.deepEqual(await ids(),initial);
    await p.click("#customHomeBtn");
    await p.locator(".home-widget-row input").nth(1).uncheck();
    await p.locator('[data-preview="notes"]').dragTo(p.locator('[data-preview="hero"]'));
    await p.click('#customHomeDlg [value="save"]');
    await p.waitForSelector(".home-grid .notes:first-child");
    assert.deepEqual(await ids(),["notes","hero","todo","recent"]);
    await p.click(".desk-undo");
    assert.deepEqual(await ids(),initial);
  });

  await check("focus time follows its deadline, pauses and survives navigation and reload", async p => {
    await p.click('[data-view="pomodoro"]');
    await p.click("#pomoToggle");
    await p.click('[data-view="home"]');
    await p.evaluate(() => {
      const original = Date.now;
      Date.now = () => original() + 120000;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    assert.match(await p.title(), /^(23:00|22:5[5-9])/);
    assert.match(await p.innerText('[data-view="pomodoro"] .nav-count'), /^(23:00|22:5[5-9])/);
    await p.click('[data-view="pomodoro"]');
    await p.click("#pomoToggle");
    const paused = await p.innerText("#pomoTime");
    await p.reload();
    await p.click('[data-view="pomodoro"]');
    assert.equal(await p.innerText("#pomoTime"), paused);
    assert.equal(await p.innerText("#pomoToggle"), "继续");
    await p.click("#pomoToggle");
    await p.reload();
    assert.match(await p.title(), /^(23:00|22:5[0-9])/);
    await p.click('[data-view="pomodoro"]');
    await p.click('[data-act="pomo-reset"]');
    assert.equal(await p.innerText("#pomoTime"),"25:00");
    assert.match(await p.title(),/^Bento/);
  });

  await check("a weather refresh keeps recent values with a timestamp and discards expired data", async p => {
    const cache = age => p.evaluate(age => {
      localStorage["bento-weather-v3:北京"] = JSON.stringify({
        at: Date.now() - age * 60000,
        data: {name:"北京",temp:17,code:1,max:19,min:12,humidity:58,hourly:[{label:"16时",temp:18,code:1}]}
      });
    }, age);
    await cache(3);
    await p.reload();
    await p.waitForSelector(".weather-hour");
    await p.click('.mini-btn[data-act="weather-refresh"]');
    await p.waitForSelector(".weather-cache .mini-link");
    assert.match(await p.innerText(".weather-temp"), /17/);
    assert.equal(await p.locator(".weather-hour").count(),0);
    assert.match(await p.innerText(".weather-cache"),/上次更新/);
    await cache(120);
    await p.reload();
    await p.waitForSelector(".weather-cache .mini-link");
    await cache(400);
    await p.reload();
    await p.waitForSelector(".weather-error");
    assert.equal(await p.locator(".weather-temp").count(),0);
  });

  await check("tasks edit in place, preserve a cancelled edit, filter, clear and undo", async p => {
    await p.fill("#todoInput","完成周报");
    await p.press("#todoInput","Enter");
    await p.locator(".todo-text").first().click();
    await p.fill(".todo-edit","取消这次修改");
    await p.press(".todo-edit","Escape");
    assert.equal(await p.locator(".todo-text").first().innerText(),"完成周报");
    await p.locator(".todo-text").first().click();
    await p.fill(".todo-edit","提交周报");
    await p.press(".todo-edit","Enter");
    assert.equal(await p.locator(".todo-text").first().innerText(),"提交周报");
    await p.keyboard.press("Control+z");
    assert.equal(await p.locator(".todo-text").first().innerText(),"完成周报");
    await p.click('[data-view="todos"]');
    await p.locator(".todo-check").first().click();
    await p.click('[data-todo-filter="done"]');
    assert.equal(await p.locator(".todo-item:not(.done)").count(),0);
    const completed = await p.locator(".todo-item").count();
    assert.ok(completed > 0);
    await p.click('[data-act="clear-completed"]');
    await p.click("#confirmDesk [data-accept]");
    assert.equal(await p.locator(".todo-item.done").count(),0);
    await p.click(".desk-undo");
    assert.equal(await p.locator(".todo-item.done").count(), completed);
    await p.reload();
    await p.evaluate(() => {
      const s = JSON.parse(localStorage["bento-home-v1"]);
      s.todos = Array.from({length:230}, (_, i) => ({id:"item"+i,text:"任务 "+i,done:i%2===0}));
      localStorage["bento-home-v1"] = JSON.stringify(s);
    });
    await p.reload();
    await p.click('[data-view="todos"]');
    await p.click('[data-act="more-todos"]');
    await p.click('[data-act="more-todos"]');
    assert.equal(await p.locator(".todo-item").count(),230);
    assert.equal(await p.locator(".todo-text").last().innerText(),"任务 229");
    await p.click('[data-todo-filter="open"]');
    assert.equal(await p.locator(".todo-item.done").count(),0);
    await p.locator(".todo-text").first().click();
    await p.fill(".todo-edit","改好后点其他地方");
    await p.click("#todoInput");
    assert.equal(await p.locator(".todo-text").first().innerText(),"改好后点其他地方");
  });

  await check("Enter saves bookmarks and categories while cancellation never submits", async p => {
    await p.click("#addSiteBtn");
    await p.fill("#fTitle","键盘保存");
    await p.fill("#fUrl","https://docs.invalid/Save");
    await p.press("#fUrl","Enter");
    assert.equal(await p.innerText("#statSites"),"101");
    await p.click("#addSiteBtn");
    await p.fill("#fTitle","不保存");
    await p.click('#siteForm [value=cancel]');
    assert.equal(await p.innerText("#statSites"),"101");
    await p.click("#sideAddCat");
    await p.click('[data-side-add="group"]');
    await p.fill("#fGroupName","研发项目");
    await p.press("#fGroupName","Enter");
    await p.click("#sideAddCat");
    await p.click('[data-side-add="cat"]');
    assert.equal(await p.locator("#fCatGroup option").filter({hasText:"研发项目"}).count(),1);
    await p.fill("#fCatName","本周任务");
    await p.press("#fCatName","Enter");
    assert.equal(await p.innerText(".view-head h2"),"本周任务");
    await p.click('[data-act="edit-cat"]');
    await p.fill("#fCatName","仅草稿");
    await p.press("#fCatName","Escape");
    assert.equal(await p.innerText(".view-head h2"),"本周任务");
  });

  await check("old URL keys restore pinned order and hidden sites through edits and reloads", async p => {
    await p.evaluate(() => {
      const s = JSON.parse(localStorage["bento-home-v1"]);
      delete s.linkKeyVersion;
      const prefix = "https://work.invalid/";
      s.categories = [{ id:"docs", name:"文档", items: ["FAQ/", "ReadMe", "Private", "readme"].map((title,i) =>
        ({ id:"item"+i, title, url:prefix+title, pinned:i < 2 })) }];
      s.freqOrder = [prefix+"readme", prefix+"faq"];
      s.freqHidden = [prefix+"private"];
      s.workspaces = [{id:"project", name:"项目", links:[prefix+"ReadMe"]}];
      localStorage["bento-home-v1"] = JSON.stringify(s);
    });
    await p.reload();
    const titles = () => p.locator(".freq-main .freq-name").allTextContents();
    assert.deepEqual(await titles(), ["ReadMe","FAQ/","readme"]);
    await p.locator(".freq-main").first().click({button:"right"});
    await p.click('[data-ctx="edit"]');
    await p.fill("#fUrl", "https://work.invalid/NEW/#Usage");
    await p.click("#siteSaveBtn");
    await p.reload();
    assert.deepEqual(await titles(), ["ReadMe","FAQ/","readme"]);
    const state = await p.evaluate(library);
    assert.equal(state.linkKeyVersion, 2);
    assert.equal(state.freqOrder[0], "https://work.invalid/NEW/#Usage");
    assert.deepEqual(state.freqHidden, ["https://work.invalid/Private"]);
    assert.deepEqual(state.workspaces[0].links, ["https://work.invalid/NEW/#Usage"]);
  });

  await check("another tab can edit notes without blocking undo, and a conflicting edit stays intact", async (p,c) => {
    const other = await c.newPage();
    await other.goto(p.url());
    await p.click('[data-view="all"]');
    await p.click('[data-desk="select"]');
    await p.locator(".site-select").first().click();
    await p.click('[data-desk="delete"]');
    await other.waitForFunction(() => document.querySelector("#statSites").textContent === "99");
    await other.fill("#note", "保留其他页面的便签");
    await other.locator("#note").blur();
    await p.waitForFunction(() => JSON.parse(localStorage["bento-home-v1"]).note === "保留其他页面的便签");
    await p.keyboard.press("Control+z");
    await other.waitForFunction(() => document.querySelector("#statSites").textContent === "100");
    assert.equal(await other.inputValue("#note"),"保留其他页面的便签");
    await other.click("#addSiteBtn");
    await other.fill("#fTitle","同时添加的书签");
    await other.fill("#fUrl","https://work.invalid/shared");
    await other.click("#siteSaveBtn");
    await other.waitForFunction(() => JSON.parse(localStorage["bento-home-v1"]).categories.flatMap(c => c.items).length === 101);
    await p.waitForFunction(() => document.querySelector(".view-head-text span").textContent.includes("101"), null, {polling:100, timeout:12000});
    await p.keyboard.press("Control+Shift+z");
    await p.reload();
    assert.equal(await p.innerText("#statSites"),"101");
    assert.equal(await p.inputValue("#note"),"保留其他页面的便签");
  });
}
