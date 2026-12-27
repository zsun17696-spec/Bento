/* The catalog is editorial content. Only explicit saves cross into a user's library. */
function createBentoDirectory(ctx) {
  "use strict";
  const { $, desk, esc, icon, uid, getView, getState, go, allSites, lang, toast, hostOf,
    matchSite, copyText, renderSidebar, readSharedState, setSidebar } = ctx;
  const { urlKey } = BentoDesk;
  const {tools, templates, categories, featured} = BentoCatalog;
  const byId = new Map(tools.map(item => [item.id, item]));
  const groups = new Map(categories.map(item => [item.id, item]));
  const order = [...new Set([...featured.map(id => byId.get(id)), ...tools])].filter(Boolean);
  const tr = (zh,en) => lang() === "en" ? en : zh;
  const label = row => tr(row.name, row.en);
  const isExplore = () => getView().type === "explore";
  const search = $("search");
  const page = $("view");
  const transfer = createBentoTransfer({...ctx, review, navigate});
  let active = 0;

  function navigate(mode,value) {
    if (mode === "explore") go({type:"explore", group:groups.has(value) ? value : ""});
    if (mode === "template") {
      go({type:"templates"});
      const template = templates.find(t => t.id === value);
      if (template) reviewTemplate(template);
    }
    if (mode === "tool") {
      const item = byId.get(value);
      go({type:"explore", group:item?.category || ""});
      if (item) transfer.quickAdd(item.url,item.name);
    }
  }
  function mark(tool) {
    return `<span class="catalog-mark" aria-hidden="true" style="--mark:${tool.color}" data-count="${tool.mark.length}">${esc(tool.mark)}</span>`;
  }
  function saveButton(tool, saved) {
    const hint = saved ? tr("查看已收藏的网站","View saved bookmark") : tr("加入我的收藏","Save to my bookmarks");
    return `<button type="button" class="catalog-save" data-library="save" data-tool-id="${tool.id}"
        aria-label="${esc(hint)} · ${esc(tool.name)}" title="${esc(hint)}" data-saved="${saved}">
        ${icon(saved ? "tick" : "bookmark")}<span>${saved ? tr("已收藏","Saved") : tr("收藏","Save")}</span></button>`;
  }
  function card(tool, saved) {
    return `<article class="catalog-card" data-entry="${tool.id}">
      <a class="catalog-open" href="${esc(tool.url)}" target="_blank" rel="noopener noreferrer">
        <span class="catalog-name">${mark(tool)}<span><b>${esc(tool.name)}</b><small>${esc(hostOf(tool.url))}</small></span></span>
        <span class="catalog-desc">${esc(tr(tool.description,tool.en))}</span>
        <span class="catalog-out">${icon("launch")}</span>
      </a>
      <div class="catalog-foot">
        <button type="button" data-library="filter" data-group="${tool.category}" class="catalog-tag">${esc(label(groups.get(tool.category)))}</button>
        ${saveButton(tool,saved)}
      </div></article>`;
  }

  function ranked(query,latest) {
    const q = query.trim().toLowerCase();
    const base = latest ? [...tools].reverse() : order;
    if (!q) return base;
    return base.map(item => {
      const g = groups.get(item.category);
      const name = item.name.toLowerCase();
      const haystack = [item.description,item.en,hostOf(item.url),g.name,g.en].join(" ").toLowerCase();
      const rank = name === q ? 0 : name.startsWith(q) ? 1 : name.includes(q) ? 2 :
        haystack.includes(q) ? 3 : matchSite(name,q) || matchSite(item.description,q) ? 4 : Infinity;
      return {item,rank};
    }).filter(r => Number.isFinite(r.rank)).sort((a,b) => a.rank - b.rank).map(r => r.item);
  }

  function queryAddress() {
    const raw = search.value.trim();
    const url = ctx.typedUrl(raw);
    if (!url || (!/^https?:\/\//i.test(raw) && tools.some(t=>t.name.toLowerCase()===raw.toLowerCase()))) return "";
    return BentoTransfer.cleanLink(url);
  }
  function results() {
    const view = getView();
    const keys = new Set(allSites().map(({site}) => urlKey(site.url)));
    const matches = ranked(search.value,view.latest).filter(item =>
      (!view.group || item.category === view.group) && (!view.unsaved || !keys.has(urlKey(item.url))));
    const count = tr(`${matches.length} 个工具`, `${matches.length} tools`);
    const label = view.latest ? tr("最近收录","Recent additions") : tr("编辑精选","Editor's picks");
    const address = queryAddress();
    return `${address ? `<div class="catalog-address"><span dir="ltr">${esc(address)}</span>
      <button class="btn" type="button" data-library="capture-query">${icon("bookmark")}${tr("收藏此网址","Bookmark this URL")}</button></div>` : ""}
     <div class="catalog-subhead">
       <h2>${search.value.trim() ? tr("搜索结果","Search results") : label}<span role="status">${count}</span></h2>
       <div class="catalog-options">
         <label><input type="checkbox" id="unsavedOnly" ${view.unsaved ? "checked":""}>${tr("只看未收藏","Unsaved only")}</label>
         <select id="publicOrder" aria-label="${tr("工具排序","Sort tools")}">
           <option value="picks">${tr("精选优先","Featured")}</option>
           <option value="new" ${view.latest ? "selected":""}>${tr("最新收录","Newest")}</option>
         </select>
       </div>
     </div>
     ${matches.length ? `<div class="catalog-grid">${matches.map(t => card(t,keys.has(urlKey(t.url)))).join("")}</div>` :
       `<div class="catalog-empty">${icon("compass")}<h3>${tr("没有符合条件的工具","No matching tools")}</h3>
         <button type="button" class="btn" data-library="reset">${tr("清除筛选","Clear filters")}</button></div>`}`;
  }
  function exploreHTML() {
    const view = getView();
    const tabs = [{id:"",name:"全部",en:"All",icon:"grid"},...categories];
    const group = view.group || "";
    return `<div class="directory${search.value.trim() ? " is-filtering" : ""}" data-no-i18n>
      <section class="discover-hero">
        <div class="discover-copy">
          <h1>${tr("发现好用的工具","Find your next tool")}</h1>
          <p>${tr("收藏喜欢的网站，搭建自己的工作台。","Save useful sites and build your own workspace.")}</p>
          <div class="discover-actions">
            <button class="btn" data-go="templates">${icon("layout")}${tr("浏览工作区模板","Browse templates")}</button>
            <button class="btn" data-library="quick">${icon("bookmark")}${tr("免扩展收藏","Quick save")}</button>
          </div>
        </div>
        ${$("discoveryArt").innerHTML}
      </section>
      <div class="catalog-filter" role="group" aria-label="${tr("公开工具分类","Public categories")}">
        ${tabs.map(t => `<button type="button" data-library="filter" data-group="${t.id}" aria-pressed="${group === t.id}">
            ${icon(t.icon)}${esc(label(t))}</button>`).join("")}
      </div>
      <div id="catalogResults">${results()}</div>
      <footer class="catalog-tail">
        <span>${tr("公开工具与个人收藏分开保存","Your bookmarks stay separate from this directory")}</span>
        ${ctx.preview ? "" : `<a href="./explore/">${tr("浏览分类目录","Category directory")} ${icon("launch")}</a>`}
        <button data-go="all">${tr("我的收藏","My bookmarks")} ${icon("arrow")}</button>
      </footer></div>`;
  }
  function templateHTML() {
    return `<div class="directory" data-no-i18n>
      <header class="template-head"><div><h1>${tr("工作区模板","Workspace templates")}</h1>
        <p>${tr("选一套常用网站，一次加入工作台。你可以随时增减和排序。","Start with a set of sites. Add, remove or reorder them at any time.")}</p></div>
        <button type="button" class="btn" data-library="import">${icon("share")}${tr("导入分享","Import")}</button>
      </header>
      <section class="template-grid">
      ${templates.map(t => `<article class="template-card" data-kind="${t.category}">
        <div class="template-info">
          <h2>${icon(groups.get(t.category).icon)}${esc(label(t))}</h2>
          <p>${esc(tr(t.description,t.detail))}</p>
          <div class="template-sites">${t.tools.map(id => {
            const tool = byId.get(id);
            return `<span title="${esc(tool.name)}">${mark(tool)}</span>`;
          }).join("")}</div>
          <button type="button" class="btn" data-library="template" data-template-id="${t.id}">${tr("预览模板","Preview")}${icon("arrow")}</button>
        </div>
        <div aria-hidden="true" class="template-sketch">${sketch(t)}</div>
      </article>`).join("")}
      <article class="template-card build-own">
        ${icon("plus")}<h2>${tr("从自己的收藏开始","Build your own")}</h2>
        <p>${tr("组合常用网站，分享给你的朋友或同事。","Group your own sites and share them with others.")}</p>
        <button type="button" class="btn" data-library="create">${allSites().length ? tr("新建工作区","New workspace") : tr("挑选网站","Choose tools")}</button>
      </article>
      </section>
    </div>`;
  }
  function layout(t) {
    const wide = t.layout[0] === "notes" || t.layout[1] === "notes";
    return t.layout.map((id,i) => ({id, visible:true, height:0,
      span:wide && i < 2 ? (id === "notes" ? 8 : 4) : 0}));
  }
  function sketch(t,showLabels = false) {
    const widgets = layout(t), spans = BentoDesk.columns(widgets);
    const names = {todo:tr("待办","Todos"),hero:tr("时钟","Clock"),weather:tr("天气","Weather"),notes:tr("便签","Notes"),recent:tr("最近打开","Recent")};
    const icons = {todo:"check",hero:"timer",weather:"cloud",notes:"note",recent:"history"};
    return `<div class="template-map">${widgets.map(({id},i) =>
      `<span style="grid-column:span ${spans[i]}">${showLabels ? names[id] : icon(icons[id])}</span>`
    ).join("")}</div>`;
  }

  function ensureSite(item, index, fallback = "") {
    const url = urlKey(item.url);
    if (!url || index.has(url)) return;
    const state = getState();
    const group = groups.get(item.category);
    const name = (group ? label(group) : fallback || tr("工作区收藏","Workspace bookmarks")).slice(0,20);
    let cat = state.categories.find(c => c.name === name);
    if (!cat) {
      const groupKey = group ? ({ai:"ai",dev:"dev"}[group.id] || "life") : "";
      cat = {id:uid(),name,group:groupKey,items:[]};
      state.categories.push(cat);
    }
    const site = {id:uid(), title:item.title || item.name, url, pinned:false};
    cat.items.push(site);
    index.add(url);
  }
  function save(item,button) {
    if (!item) return;
    readSharedState();
    const index = new Set(allSites().map(({site}) => urlKey(site.url)));
    if (index.has(urlKey(item.url))) {
      transfer.quickAdd(item.url,item.name);
      return;
    }
    desk.change(["categories"], () => ensureSite(item,index), tr(`已收藏 ${item.name}`, `Saved ${item.name}`), () => {
      renderSidebar();
      if (!isExplore()) return;
      if (getView().unsaved) refresh();
      else if (button?.isConnected) {
        const footer = button.parentElement;
        button.outerHTML = saveButton(item,true);
        footer.querySelector("button.catalog-save")?.focus({preventScroll:true});
      } else refresh();
    });
  }
  function reviewTemplate(t) {
    review({name:label(t), links:t.tools.map(id => ({...byId.get(id),title:byId.get(id).name}))},t);
  }
  function review(incoming,template = null) {
    const {name,links} = incoming;
    const index = new Set(allSites().map(({site}) => urlKey(site.url)));
    const title = template ? tr("预览工作区","Preview workspace") : tr("收到一个工作区","Shared workspace");
    const dialog = desk.dialog("reviewWorkspace",title,`
      <form>
        <p class="desk-desc">${template
          ? tr("按需勾选网站。已有书签会直接复用，保留你的标题和原分类。","Choose sites. Existing names and categories are preserved.")
          : tr("请核对每个网址，确认后才会收藏。不会自动打开任何外部网站。","Check each address. Nothing opens automatically.")}</p>
        <label class="field"><span>${tr("工作区名称","Workspace name")}</span>
          <input id="collectionName" value="${esc(name)}" required maxlength="32" autocomplete="off"></label>
        <div class="transfer-head"><strong id="reviewCount"></strong>
          <button type="button" id="toggleCollection"></button></div>
        <div class="transfer-list">
          ${links.map((item,i) => transfer.addressRow(item,i,false,true,index.has(urlKey(item.url)) ? tr("已收藏","Saved") : "")).join("")}
        </div>
        ${template ? `<label class="layout-opt" data-kind="${template.id}">
            <span><input id="useLayout" type="checkbox">${tr("同时应用下方组件布局","Apply this widget layout too")}</span>
            ${sketch(template,true)}</label>` : ""}
        <p class="transfer-status" role="status"></p>
        <footer><button class="btn ghost" type="button" data-cancel>${tr("取消","Cancel")}</button>
          <button type="submit" class="btn primary" id="adoptWorkspace">${tr("加入工作台","Add to home")}</button></footer>
      </form>`);
    const inputs = [...dialog.querySelectorAll(".transfer-row input")];
    const input = $("collectionName");
    const selection = () => inputs.filter(el => el.checked).map(el => links[el.dataset.i]);
    function calculate() {
      const selected = selection();
      const count = selected.filter(item => !index.has(urlKey(item.url))).length;
      $("reviewCount").textContent = tr(`已选 ${selected.length} 个 · 新增 ${count} 个书签`,`${selected.length} selected · ${count} new`);
      $("toggleCollection").textContent = inputs.every(i => i.checked) ? tr("取消全选","Deselect all") : tr("全选","Select all");
      const same = getState().workspaces.find(w => w.name.toLowerCase() === input.value.trim().toLowerCase());
      const equal = same && JSON.stringify(same.links) === JSON.stringify(selected.map(item => urlKey(item.url)));
      dialog.querySelector(".transfer-status").textContent = same ? (equal ?
        tr("这套工作区已存在，将直接打开。","This workspace already exists. It will be opened.") :
        tr("已有同名工作区，将另存一份。","The name is in use. A new copy will be created.")) : "";
      $("adoptWorkspace").disabled = !selected.length || !input.value.trim();
    }
    $("toggleCollection").onclick = () => {
      const check = !inputs.every(el => el.checked);
      inputs.forEach(i => { i.checked = check; });
      calculate();
    };
    dialog.addEventListener("input",calculate);
    calculate();
    dialog.querySelector("form").onsubmit = e => {
      e.preventDefault();
      const picked = selection(), requested = input.value.trim();
      if (!requested || !picked.length) return;
      readSharedState();
      const s = getState();
      const urls = BentoDesk.uniqueLinks(picked.map(i => i.url));
      const existing = s.workspaces.find(w => w.name.toLowerCase() === requested.toLowerCase() &&
        JSON.stringify(w.links) === JSON.stringify(urls));
      const apply = template && $("useLayout").checked;
      const id = existing?.id || uid();
      let next = requested;
      if (!existing) {
        for (let n = 2; s.workspaces.some(w => w.name.toLowerCase() === next.toLowerCase()); n++) {
          const suffix = " (" + n + ")";
          next = requested.slice(0,32-suffix.length) + suffix;
        }
      }
      const current = new Set(allSites().map(({site}) => urlKey(site.url)));
      dialog.close();
      desk.change(["categories","workspaces",...(apply ? ["homeWidgets"] : [])], () => {
        for (const item of picked) ensureSite(item,current,next);
        if (!existing) s.workspaces.push({id,name:next,links:urls});
        if (apply) s.homeWidgets = layout(template);
      }, tr(`已添加「${next}」`, `Added “${next}”`), () => {
        if (getView().type === "home") { renderSidebar(); ctx.renderView(); }
        desk.pickSpace(id,true);
      });
    };
  }
  function refresh(focus) {
    const container = $("catalogResults");
    if (!container || !isExplore()) return;
    page.querySelector(".directory").classList.toggle("is-filtering", !!search.value.trim());
    container.innerHTML = results();
    active = 0;
    syncKeys();
    if (focus) $(focus)?.focus({preventScroll:true});
  }
  function syncKeys() {
    if (!isExplore()) return;
    const cards = page.querySelectorAll(".catalog-card");
    const use = search.value.trim() && cards.length;
    cards.forEach((el,i) => el.classList.toggle("catalog-active",!!use && active === i));
    const hint = $("searchHint");
    hint.classList.toggle("hidden",!use);
    if (use) hint.textContent = tr(`${active+1}/${cards.length} · ↑↓ 选择`, `${active+1}/${cards.length} · ↑↓ Select`);
  }
  function updateSearch() {
    const exploring = isExplore();
    $("engineBtn").hidden = exploring;
    $("engineBtn").classList.toggle("hidden",exploring);
    search.placeholder = exploring ? tr("搜索工具名称、用途或域名","Search tools by name, use or domain") :
      tr("搜索书签或网页","Search bookmarks or web");
    search.setAttribute("aria-label",search.placeholder);
    if (exploring) { active = 0; syncKeys(); }
  }
  function onQuery() { refresh(); $("viewScroll").scrollTop = 0; }
  function searchKey(e) {
    if (!isExplore() || !search.value.trim()) return false;
    const cards = [...page.querySelectorAll(".catalog-card")];
    if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && cards[active]) {
      e.preventDefault();
      cards[active].querySelector("a").click();
      return true;
    }
    if (cards.length && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      active = (active + (e.key === "ArrowUp" ? -1 : 1) + cards.length) % cards.length;
      syncKeys();
      cards[active].scrollIntoView({block:"nearest"});
      return true;
    }
    return false;
  }
  page.addEventListener("change", e => {
    if (!isExplore()) return;
    if (e.target.id === "publicOrder") getView().latest = e.target.value === "new";
    else if (e.target.id === "unsavedOnly") getView().unsaved = e.target.checked;
    else return;
    refresh(e.target.id);
  });
  document.addEventListener("click", e => {
    const btn = e.target.closest("[data-library]");
    if (!btn) return;
    setSidebar(false);
    const action = btn.dataset.library;
    if (action === "quick") transfer.quickGuide();
    if (action === "capture-query") transfer.quickAdd(queryAddress());
    if (action === "share") transfer.share();
    if (action === "import") transfer.importDialog();
    if (action === "create") {
      if (allSites().length) desk.openSpaceEditor();
      else go({type:"explore"});
    }
    if (action === "template") {
      const t = templates.find(item => item.id === btn.dataset.templateId);
      if (t) reviewTemplate(t);
    }
    if (action === "filter") {
      getView().group = btn.dataset.group;
      const tabs = page.querySelectorAll(".catalog-filter button");
      tabs.forEach(el => el.setAttribute("aria-pressed",String(el.dataset.group === btn.dataset.group)));
      refresh();
      if (btn.classList.contains("catalog-tag")) {
        $("viewScroll").scrollTop = 0;
        [...tabs].find(el => el.dataset.group === btn.dataset.group)?.focus({preventScroll:true});
      }
    }
    if (action === "save") save(byId.get(btn.dataset.toolId),btn);
    if (action === "reset") go({type:"explore"});
  });

  function commandMatches(q, personal) {
    if (!q) return [];
    const shown = new Set(personal.map(r => urlKey(r.url)));
    return ranked(q,false).filter(t => !shown.has(urlKey(t.url))).slice(0,6).map(t => ({
      kind:"public", title:t.name, url:t.url, meta:tr("发现广场","Discover") + " · " + label(groups.get(t.category)),
      logo: mark(t), run: () => window.open(t.url, "_blank", "noopener,noreferrer")
    }));
  }
  function actions() {
    const meta = tr("导航","Navigation");
    return [
      {kind:"action",title:tr("发现广场","Discover"),meta,run:()=>go({type:"explore"})},
      {kind:"action",title:tr("工作区模板","Workspace templates"),meta,run:()=>go({type:"templates"})},
      {kind:"action",title:tr("快捷收藏","Quick save"),meta,run:transfer.quickGuide},
      {kind:"action",title:tr("导入分享","Import workspace"),meta,run:transfer.importDialog},
      ...(desk.activeSpace() ? [{kind:"action",title:tr("分享工作区","Share workspace"),meta,run:()=>transfer.share()}] : []),
    ];
  }
  return {exploreHTML, templateHTML, updateSearch, onQuery, searchKey, commandMatches, actions, route:transfer.route, isExplore};
}
