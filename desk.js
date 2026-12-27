/* Interactive bookmark collections. The host supplies the current account
   and its persistence functions; no copy of a user's state survives logout. */
function createBentoDesk(ctx) {
  "use strict";
  const {
    $, esc, icon, uid, store, owner, getState, getView, allSites, rerender, go,
    save, copyText, recordHit, toast, rankedSites, setFrequent
  } = ctx;
  const { urlKey, uniqueLinks, groupByLink, siteKey, duplicateInfo } = BentoDesk;
  const tr = (zh, en) => ctx.language() === "en" ? en : zh;
  const page = $("view");
  const stars = ["categories", "freqOrder", "freqHidden"];
  const library = [...stars, "workspaces"];
  const choiceKey = () => owner() + "-active-space";
  let activeID = store.getItem(choiceKey()) || "";
  let selecting = false, duplicatesOnly = false, lastChecked = null;
  let duplicateRows = null;
  const selected = new Map();
  const undoStack = [], redoStack = [];
  let noticeTimer = null;
  const notice = document.createElement("div");
  notice.className = "desk-notice";
  notice.hidden = true;
  notice.dataset.noI18n = "";
  document.body.append(notice);

  function setChoice(id) {
    activeID = id || "";
    try {
      if (activeID) store.setItem(choiceKey(), activeID);
      else store.removeItem(choiceKey());
    } catch { /* keep the choice for this tab */ }
  }
  function activeSpace() {
    return getState().workspaces.find(space => space.id === activeID);
  }
  function entriesFor(space) {
    const index = groupByLink(allSites());
    return space.links.map(url => index.get(url)?.[0]).filter(Boolean);
  }
  function stopSelecting() {
    selecting = false;
    lastChecked = null;
    selected.clear();
  }
  function leaveView() {
    stopSelecting();
    duplicatesOnly = false;
    duplicateRows = null;
  }
  function reset() {
    leaveView();
    dismissNotice();
    undoStack.length = redoStack.length = 0;
    activeID = store.getItem(choiceKey()) || "";
    document.querySelectorAll("dialog.desk-dialog").forEach(d => d.close());
  }

  /* Short-lived undo records only hold the fields changed by each operation.
     A stale history item must not overwrite newer changes from a second tab. */
  function snapshot(fields) {
    const s = getState();
    return Object.fromEntries(fields.map(field => [field, JSON.stringify(s[field])]));
  }
  function begin(fields = library) {
    return { before: snapshot(fields), owner: owner(), from: activeID };
  }
  function dismissNotice() {
    clearTimeout(noticeTimer);
    notice.hidden = true;
    notice.replaceChildren();
  }
  function armTimer() {
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(dismissNotice, 7500);
  }
  notice.addEventListener("pointerenter", () => clearTimeout(noticeTimer));
  notice.addEventListener("pointerleave", armTimer);
  notice.addEventListener("focusin", () => clearTimeout(noticeTimer));
  notice.addEventListener("focusout", armTimer);
  function showNotice(message, redo = false) {
    dismissNotice();
    notice.innerHTML = `<span role="status">${esc(message)}</span>
      <button type="button" class="desk-undo">${redo ? tr("重做", "Redo") : tr("撤销", "Undo")}</button>
      <button type="button" class="desk-dismiss" aria-label="${tr("关闭", "Dismiss")}">×</button>`;
    notice.querySelector(".desk-undo").onclick = () => undo(redo);
    notice.querySelector(".desk-dismiss").onclick = dismissNotice;
    notice.hidden = false;
    armTimer();
  }
  function remember(record, message) {
    if (!record || record.owner !== owner()) return;
    const after = snapshot(Object.keys(record.before));
    let bytes = 0;
    for (const key of Object.keys(after)) {
      if (record.before[key] === after[key]) {
        delete record.before[key];
        delete after[key];
      } else bytes += record.before[key].length + after[key].length;
    }
    if (!bytes) return;
    redoStack.length = 0;
    undoStack.push({ ...record, after, to: activeID, bytes });
    while (undoStack.length > 1 && (undoStack.length > 12 || undoStack.reduce((n, r) => n + r.bytes, 0) > 4000000)) undoStack.shift();
    showNotice(message);
  }
  function undo(redo = false) {
    const [source, destination] = redo ? [redoStack, undoStack] : [undoStack, redoStack];
    const item = source.at(-1);
    if (!item || item.owner !== owner()) return;
    ctx.readSharedState();
    const s = getState();
    const expected = redo ? item.before : item.after;
    if (Object.entries(expected).some(([field, value]) => JSON.stringify(s[field]) !== value)) {
      source.length = 0;
      dismissNotice();
      toast(tr("内容已有更新，已保留最新改动", "The data changed. Your newer edits were kept."));
      return;
    }
    destination.push(source.pop());
    const target = redo ? item.after : item.before;
    for (const [field, value] of Object.entries(target)) s[field] = JSON.parse(value);
    if (item.from !== item.to && activeID === (redo ? item.from : item.to)) setChoice(redo ? item.to : item.from);
    save();
    stopSelecting();
    const view = getView();
    if (view.type === "category" && !s.categories.some(cat => cat.id === view.catId)) go({ type: "home" });
    else rerender();
    showNotice(redo ? tr("已重做", "Redone") : tr("已撤销", "Undone"), !redo);
  }
  function change(fields, mutate, message, after = rerender) {
    const ticket = begin(fields);
    mutate();
    stopSelecting();
    save();
    after();
    remember(ticket, message);
  }

  function dialog(id, title, contents, wide = false) {
    if ($(id) && !$(id).open) $(id).remove();
    const d = document.createElement("dialog");
    d.id = id;
    d.className = "desk-dialog" + (wide ? " wide" : "");
    d.dataset.noI18n = "";
    d.setAttribute("aria-labelledby", id + "-title");
    d.innerHTML = `<div class="desk-dialog-body">
      <header><h2 id="${id}-title">${esc(title)}</h2>
      <button type="button" class="desk-close" aria-label="${tr("关闭", "Close")}">×</button></header>
      ${contents}
    </div>`;
    d.querySelector(".desk-close").onclick = () => d.close();
    d.querySelectorAll("[data-cancel]").forEach(btn => btn.onclick = () => d.close());
    d.addEventListener("click", e => { if (e.target === d && !d.dataset.edited) d.close(); });
    d.addEventListener("close", () => d.remove(), { once: true });
    document.body.append(d);
    d.showModal();
    return d;
  }
  const cancel = () => `<button type="button" class="btn ghost" data-cancel>${tr("取消", "Cancel")}</button>`;
  function confirmAction(title, detail, label, onAccept, dangerous = true) {
    const d = dialog("confirmDesk", title, `<p class="desk-desc">${esc(detail)}</p>
      <footer>${cancel()}<button class="btn ${dangerous ? "desk-danger" : "primary"}" data-accept>${esc(label)}</button></footer>`);
    d.querySelector("[data-cancel]").focus();
    d.querySelector("[data-accept]").onclick = () => { d.close(); onAccept(); };
  }
  function announceCopy(entries) {
    copyText(uniqueLinks(entries.map(e => e.site.url)).join("\n")).then(ok => toast(ok ? "已复制" : "复制失败"));
  }
  function pickSpace(id, focus = false) {
    setChoice(id);
    if (getView().type !== "home") go({ type: "home" });
    else ctx.refreshDock();
    const current = page.querySelector('.space-tab[aria-pressed="true"]');
    if (focus) current?.focus({ preventScroll: true });
    current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  /* A workspace references bookmarks by URL. Renaming, moving or removing
     duplicate copies does not create a second set of bookmarks. */
  function replaceLink(previous, next) {
    const key = urlKey(previous), replacement = urlKey(next);
    if (!key || !replacement || key === replacement) return;
    if (allSites().some(e => urlKey(e.site.url) === key)) return;
    const s = getState();
    const replace = links => links.includes(key) ? uniqueLinks(links.map(u => u === key ? replacement : u)) : links;
    for (const space of s.workspaces) space.links = replace(space.links);
    s.freqOrder = replace(s.freqOrder);
    s.freqHidden = replace(s.freqHidden);
  }
  function prune() {
    const s = getState();
    const sites = allSites();
    const links = new Set(sites.map(e => urlKey(e.site.url)));
    for (const space of s.workspaces) space.links = space.links.filter(link => links.has(link));
    s.freqHidden = s.freqHidden.filter(link => links.has(link));
    s.freqOrder = s.freqOrder.filter(link => links.has(link));
  }
  function workspaceTabs(hotkeys) {
    const list = getState().workspaces;
    const active = activeSpace();
    const tab = (id, label) => `<button class="space-tab" type="button" data-space="${esc(id)}"
      title="${esc(label)}" aria-pressed="${(active?.id || "") === id}">${esc(label)}</button>`;
    return `<div class="space-switch${list.length ? " has-spaces" : ""}" role="group" aria-label="${tr("切换工作区", "Switch workspace")}" data-no-i18n>
      ${tab("", tr("常用网站", "Frequent"))}${hotkeys}
      ${list.map(space => tab(space.id, space.name)).join("")}
      <button class="new-space" type="button" data-desk="new-space" aria-label="${tr("新建工作区", "New workspace")}"
        title="${tr("把常一起打开的网站放到一组", "Save sites you use together")}">${icon("plus")}<span>${tr("新建工作区", "New workspace")}</span></button>
    </div>`;
  }
  function spaceActions(count) {
    return `<div class="space-actions" data-no-i18n>
      <button type="button" class="btn ghost sm share-space" data-library="share" ${count ? "" : "disabled"}>${icon("share")}${tr("分享","Share")}</button>
      <button type="button" class="btn ghost sm" data-desk="edit-space">${icon("edit")}${tr("编辑工作区", "Edit")}</button>
      <button type="button" class="btn primary sm open-workspace" data-desk="open-space" ${count ? "" : "disabled"}>
        ${icon("launch")}${tr("打开全部", "Open all")} (${count})
      </button>
    </div>`;
  }
  function orderActive(keys) {
    const space = activeSpace();
    if (!space) return false;
    change(["workspaces"], () => { space.links = uniqueLinks(keys); }, tr("已调整工作区顺序", "Workspace reordered"), ctx.refreshDock);
    return true;
  }
  function removeFromActive(url) {
    const space = activeSpace();
    if (!space) return false;
    change(["workspaces"], () => {
      space.links = space.links.filter(link => link !== urlKey(url));
    }, tr("已从工作区移除，书签仍保留", "Removed from workspace. Bookmark kept."), ctx.refreshDock);
    return true;
  }
  function openSpace(space) {
    const entries = entriesFor(space);
    const launch = () => {
      const pending = [];
      for (const entry of entries) {
        const url = urlKey(entry.site.url);
        if (!url) continue;
        // Users' browsers can limit new tabs to one per gesture. Stop trying
        // at the first blocked tab and present ordinary links for the rest.
        if (pending.length) { pending.push(entry); continue; }
        let tab;
        try {
          tab = window.open("about:blank", "_blank");
          if (!tab) { pending.push(entry); continue; }
          tab.opener = null;
          tab.location.replace(url);
          recordHit(entry.site.url);
        } catch {
          if (tab && !tab.closed) tab.close();
          pending.push(entry);
        }
      }
      const opened = entries.length - pending.length;
      if (!pending.length) { toast(tr(`已打开 ${opened} 个网站`, `Opened ${opened} sites`)); return; }
      const d = dialog("pendingLinks", tr("还有网站未打开", "Sites still to open"), `
        <p class="desk-desc">${tr(`已打开 ${opened} 个。浏览器限制了新标签页，可单独点击剩余网站。`,
          `Opened ${opened}. Your browser limited new tabs. Open the remaining links individually.`)}</p>
        <div class="pending-links">${pending.map(({site}) => `<a href="${esc(site.url)}" target="_blank" rel="noopener noreferrer">
          <span>${esc(site.title)}</span>${icon("launch")}</a>`).join("")}</div>
        <footer><button type="button" class="btn" data-copy>${tr("复制剩余链接", "Copy remaining links")}</button>
        <button type="button" class="btn primary" data-cancel>${tr("完成", "Done")}</button></footer>`);
      d.querySelectorAll("a").forEach((a, i) => a.addEventListener("click", () => {
        recordHit(pending[i].site.url);
        pending[i].opened = true;
        a.classList.add("visited");
        if (pending.every(item => item.opened)) d.close();
      }));
      const copy = d.querySelector("[data-copy]");
      copy.onclick = async () => {
        const ok = await copyText(pending.filter(e => !e.opened).map(e => e.site.url).join("\n"));
        copy.textContent = ok ? tr("已复制", "Copied") : tr("复制失败，点击重试", "Copy failed. Retry");
        setTimeout(() => { copy.textContent = tr("复制剩余链接", "Copy remaining links"); }, 2200);
      };
    };
    if (entries.length > 8) {
      confirmAction(tr("打开整个工作区？", "Open this workspace?"),
        tr(`将尝试打开 ${entries.length} 个标签页，可能会占用较多内存。`, `This will open ${entries.length} tabs and may use a lot of memory.`),
        tr("打开全部", "Open all"), launch, false);
    } else if (entries.length) launch();
  }

  function openSpaceEditor(space = null, preset = []) {
    const original = space && JSON.stringify(space);
    const entries = allSites();
    const sites = groupByLink(entries);
    const initial = space ? space.links : preset.map(e => e.site.url);
    let chosen = uniqueLinks(initial).filter(link => sites.has(link));
    const getEntry = url => sites.get(url)[0];
    const name = space?.name || "";
    const d = dialog("spaceEditor", space ? tr("编辑工作区", "Edit workspace") : tr("新建工作区", "New workspace"), `
      <p class="desk-desc">${tr("选一组常一起用的网站，回到首页就能一键打开。", "Choose existing bookmarks to launch together from Home.")}</p>
      <form id="spaceForm">
        <label class="field"><span>${tr("工作区名称", "Workspace name")}</span>
          <input type="text" id="spaceName" maxlength="32" autocomplete="off" autofocus required
            placeholder="${tr("例如  日常办公、项目开发", "For example, Daily work")}" value="${esc(name)}">
        </label>
        <div class="space-columns">
          <section class="space-library">
            <div class="picker-filter">
              <input type="search" id="spaceFilter" aria-label="${tr("搜索书签", "Search bookmarks")}"
                placeholder="${tr("搜索名称、域名或拼音", "Search name or domain")}" autocomplete="off">
              <select id="spaceCategory" aria-label="${tr("筛选分类", "Filter categories")}">
                <option value="">${tr("全部分类", "All categories")}</option>
                ${getState().categories.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}
              </select>
            </div>
            <div class="picker-head"><span id="availableCount"></span>
              <button type="button" data-pick-all></button>
            </div>
            <div class="pick-rows" id="spaceChoices"></div>
          </section>
          <section class="space-picked">
            <div class="picker-head"><b id="pickedCount"></b><span>${tr("拖动可排序", "Drag to reorder")}</span></div>
            <div class="pick-rows" id="spacePicked"></div>
          </section>
        </div>
        <p class="desk-error" role="alert" hidden></p>
        <footer>
          ${space ? `<button type="button" class="desk-remove" data-remove-space>${tr("删除工作区", "Delete workspace")}</button>` : ""}
          ${cancel()}<button type="submit" class="btn primary" id="spaceSave">${space ? tr("保存", "Save") : tr("创建工作区", "Create workspace")}</button>
        </footer>
      </form>`, true);
    const search = $("spaceFilter"), category = $("spaceCategory"), title = $("spaceName");
    const choices = $("spaceChoices"), picked = $("spacePicked");
    const all = d.querySelector("[data-pick-all]");
    const error = d.querySelector(".desk-error");
    let results = [];
    const pageSize = 64;
    let availableLimit = pageSize, pickedLimit = pageSize;
    function loadMoreLabel(count) {
      return count > 0 ? '<button type="button" class="picker-more">' + tr("显示更多", "Show more") + " · " + count + "</button>" : "";
    }
    function loadMore(panel, focus = false) {
      const before = panel.children.length - 1;
      if (!panel.lastElementChild?.classList.contains("picker-more")) return;
      if (panel === picked) {
        pickedLimit += pageSize;
        paintPicked();
      } else {
        availableLimit += pageSize;
        paintAvailable();
      }
      if (focus) panel.children[before]?.querySelector("input, button:enabled")?.focus();
    }
    for (const panel of [choices, picked]) {
      panel.addEventListener("scroll", () => {
        if (panel.scrollHeight - panel.scrollTop - panel.clientHeight < 100 &&
            !panel.querySelector(":focus-visible")) loadMore(panel);
      }, { passive: true });
      panel.addEventListener("click", e => {
        if (e.target.closest(".picker-more")) loadMore(panel, true);
      });
    }
    const changed = () => { d.dataset.edited = "yes"; error.hidden = true; };
    function fail(text) { error.hidden = false; error.textContent = text; }
    function textOf({site,cat}) {
      return `<span class="pick-text"><b>${esc(site.title)}</b><small>${esc(cat.name)} · ${esc(ctx.hostOf(site.url))}</small></span>`;
    }
    function canPickAll(set) {
      return results.length > 0 && results.every(e => set.has(urlKey(e.site.url)));
    }
    function paintChecks() {
      const selectedSet = new Set(chosen);
      $("pickedCount").textContent = tr(`已选 ${chosen.length} 个网站`, `${chosen.length} selected`);
      all.textContent = canPickAll(selectedSet) ? tr("取消全选", "Deselect all") : tr("全选当前", "Select all");
      all.disabled = !results.length;
      choices.querySelectorAll("input").forEach(input => {
        input.checked = selectedSet.has(urlKey(results[input.dataset.i].site.url));
      });
    }
    function paintPicked() {
      paintChecks();
      const top = picked.scrollTop;
      picked.innerHTML = chosen.length ? chosen.slice(0,pickedLimit).map((url,i) => {
        const entry = getEntry(url);
        return `<div class="pick-chosen" draggable="true" data-idx="${i}" title="${esc(entry.site.title)} · ${esc(url)}">
          <span class="pick-pos">${i + 1}</span>${textOf(entry)}
          <button type="button" data-step="-1" aria-label="${tr("上移", "Move up")}" ${i === 0 ? "disabled" : ""}>${icon("chev")}</button>
          <button type="button" data-step="1" aria-label="${tr("下移", "Move down")}" ${i === chosen.length - 1 ? "disabled" : ""}>${icon("chev")}</button>
          <button type="button" data-step="0" aria-label="${tr("移除", "Remove")} ${esc(entry.site.title)}">×</button>
        </div>`;
      }).join("") + loadMoreLabel(chosen.length - pickedLimit) : `<div class="desk-empty">${icon("layout")}<span>${tr("勾选书签加入工作区", "Select bookmarks for this workspace")}</span></div>`;
      picked.scrollTop = top;
    }
    function paintChoices() {
      const q = search.value.trim().toLowerCase();
      const unique = new Map();
      for (const entry of rankedSites(q, true, entries)) {
        const {site,cat} = entry;
        if (category.value && cat.id !== category.value) continue;
        const link = urlKey(site.url);
        if (!link || unique.has(link)) continue;
        unique.set(link, entry);
      }
      results = [...unique.values()];
      $("availableCount").textContent = tr(`${results.length} 个网站`, `${results.length} sites`);
      availableLimit = pageSize;
      choices.scrollTop = 0;
      paintAvailable();
    }
    function paintAvailable() {
      const top = choices.scrollTop;
      choices.innerHTML = results.slice(0,availableLimit).map((entry,i) =>
        `<label class="pick-choice" title="${esc(entry.site.title)} · ${esc(entry.site.url)}"><input type="checkbox" data-i="${i}">${textOf(entry)}</label>`
      ).join("") + loadMoreLabel(results.length - availableLimit) || `<div class="desk-empty">${tr("没有匹配的书签", "No matching bookmarks")}</div>`;
      choices.scrollTop = top;
      paintChecks();
    }
    function move(from, to) {
      if (from === to || from < 0 || to < 0 || from >= chosen.length || to >= chosen.length) return;
      const [link] = chosen.splice(from, 1);
      chosen.splice(to, 0, link);
      if (to >= pickedLimit) pickedLimit += pageSize;
      changed();
      paintPicked();
      picked.children[to].scrollIntoView({ block: "nearest" });
    }
    title.addEventListener("input", changed);
    search.addEventListener("input", paintChoices);
    category.addEventListener("change", paintChoices);
    search.addEventListener("keydown", e => {
      if (e.isComposing) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        choices.querySelector("input")?.focus();
        return;
      }
      if (e.key !== "Enter") return;
      e.preventDefault();
      choices.querySelector("input")?.click();
      search.focus();
    });
    choices.onkeydown = e => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const row = e.target.closest(".pick-choice");
      if (!row) return;
      e.preventDefault();
      const next = e.key === "ArrowDown" ? row.nextElementSibling : row.previousElementSibling;
      if (!next) { if (e.key === "ArrowUp") search.focus(); return; }
      if (next.classList.contains("picker-more")) loadMore(choices, true);
      else next.querySelector("input")?.focus();
    };
    choices.onchange = e => {
      const link = urlKey(results[e.target.dataset.i].site.url);
      const idx = chosen.indexOf(link);
      if (e.target.checked && idx < 0) chosen.push(link);
      if (!e.target.checked && idx >= 0) chosen.splice(idx, 1);
      changed();
      paintPicked();
      if (e.target.checked && chosen.length <= pickedLimit) picked.scrollTop = picked.scrollHeight;
    };
    all.onclick = () => {
      const set = new Set(chosen);
      const remove = canPickAll(set);
      for (const entry of results) {
        const link = urlKey(entry.site.url);
        if (remove) set.delete(link);
        else set.add(link);
      }
      chosen = [...set];
      changed();
      paintPicked();
    };
    let dragged = -1;
    picked.ondragstart = e => {
      dragged = Number(e.target.closest(".pick-chosen").dataset.idx);
      e.dataTransfer.setData("application/x-bento-workspace", String(dragged));
      e.dataTransfer.effectAllowed = "move";
    };
    function clearDrop() {
      picked.querySelector(".pick-target")?.classList.remove("pick-target");
    }
    picked.ondragover = e => {
      if (dragged < 0) return;
      e.preventDefault();
      clearDrop();
      e.target.closest(".pick-chosen")?.classList.add("pick-target");
    };
    picked.ondrop = e => {
      if (dragged < 0) return;
      e.preventDefault();
      clearDrop();
      const row = e.target.closest(".pick-chosen");
      if (row) move(dragged, Number(row.dataset.idx));
      dragged = -1;
    };
    picked.ondragend = () => { dragged = -1; clearDrop(); };
    picked.onclick = e => {
      const btn = e.target.closest("[data-step]");
      if (!btn) return;
      const i = Number(btn.closest(".pick-chosen").dataset.idx);
      const step = Number(btn.dataset.step);
      if (step) move(i, i + step);
      else { changed(); chosen.splice(i, 1); paintPicked(); }
      const next = picked.children[Math.min(chosen.length-1, i + step)];
      const control = next?.querySelector(`[data-step="${step}"]:enabled`) || next?.querySelector("button:enabled");
      (control || search).focus();
    };
    function stale() {
      ctx.readSharedState();
      const current = getState().workspaces.find(s => s.id === space?.id);
      return !!space && JSON.stringify(current) !== original;
    }
    d.querySelector("[data-remove-space]")?.addEventListener("click", () => {
      confirmAction(tr("删除此工作区？", "Delete workspace?"),
        tr(`将删除「${name}」的分组，原书签和分类都会保留。`, `Delete “${name}” and keep its bookmarks and categories.`),
        tr("删除工作区", "Delete workspace"), () => {
          if (stale()) return fail(tr("工作区已有更新，请重新打开", "Workspace changed. Reopen this editor."));
          d.close();
          change(["workspaces"], () => {
            getState().workspaces = getState().workspaces.filter(s => s.id !== space.id);
            if (activeID === space.id) setChoice("");
          }, tr("已删除工作区，原书签仍保留", "Workspace deleted. Bookmarks kept."));
        });
    });
    d.querySelector("form").onsubmit = e => {
      e.preventDefault();
      const value = title.value.trim();
      if (!value) { title.focus(); return fail(tr("请填写名称", "Enter a name")); }
      if (!chosen.length) return fail(tr("请至少选择一个网站", "Select at least one site"));
      if (stale()) return fail(tr("工作区已有更新，请重新打开", "Workspace changed. Reopen this editor."));
      const list = getState().workspaces;
      if (list.some(s => s.id !== space?.id && s.name.toLowerCase() === value.toLowerCase())) {
        title.focus();
        return fail(tr("这个名称已经用过了，请换一个名称", "This name is already in use"));
      }
      const current = groupByLink(allSites());
      if (chosen.some(link => !current.has(link))) return fail(tr("部分书签已经变化，请重新选择", "Some bookmarks changed. Reopen the editor."));
      d.close();
      const id = space?.id || uid();
      change(["workspaces"], () => {
        const next = { id, name: value, links: [...chosen] };
        if (space) list[list.findIndex(s => s.id === id)] = next;
        else list.push(next);
        setChoice(id);
      }, space ? tr("工作区已更新", "Workspace updated") : tr("工作区已创建", "Workspace created"), () => pickSpace(id));
    };
    paintChoices();
    paintPicked();
  }

  function chooseWorkspace(entries) {
    if (!entries.length) return;
    const links = uniqueLinks(entries.map(e => e.site.url));
    const list = getState().workspaces;
    if (!list.length) { openSpaceEditor(null, entries); return; }
    const d = dialog("workspacePicker", tr("加入工作区", "Add to workspace"), `
      <div class="desk-options">${list.map(space => {
        const existing = new Set(space.links);
        const count = links.filter(url => !existing.has(url)).length;
        return `<button type="button" data-dest="${esc(space.id)}" ${count ? "" : "disabled"}>
          ${icon("layout")}<b>${esc(space.name)}</b>
          <small>${count ? tr(`新增 ${count} 个`, `Add ${count}`) : tr("已全部加入", "Already added")}</small>
        </button>`;
      }).join("")}</div>
      <footer><button type="button" class="btn primary" data-create>${icon("plus")}${tr("新建工作区", "New workspace")}</button></footer>`);
    d.querySelector("[data-create]").onclick = () => { d.close(); openSpaceEditor(null, entries); };
    d.querySelector(".desk-options").onclick = e => {
      const btn = e.target.closest("[data-dest]");
      if (!btn) return;
      d.close();
      if (!checkUnchanged(entries)) return;
      const space = getState().workspaces.find(w => w.id === btn.dataset.dest);
      if (!space) return;
      change(["workspaces"], () => {
        space.links = uniqueLinks([...space.links, ...links]);
        prune();
      }, tr(`已加入「${space.name}」`, `Added to “${space.name}”`));
    };
  }

  // Selection is scoped to what the user can see. A filter or navigation
  // change always clears it. A re-render keeps only still-valid identities.
  function visibleSites() {
    return [...page.querySelectorAll(".tile")];
  }
  const tileKey = tile => JSON.stringify([tile.dataset.cat, tile.dataset.id]);
  function selectedSites() {
    return allSites().filter(({cat, site}) => selected.get(siteKey(cat, site)) === site.url);
  }
  function selectTile(tile, on) {
    const key = tileKey(tile);
    if (on) selected.set(key, tile.dataset.url);
    else selected.delete(key);
    tile.classList.toggle("checked", on);
    tile.querySelector(".site-select")?.setAttribute("aria-pressed", String(on));
  }
  function updateSelection() {
    const bar = $("selectionBar");
    if (!bar) return;
    const rows = ctx.listing().rows;
    const count = selected.size;
    const all = count > 0 && count === rows.length;
    $("selectionCount").textContent = tr(`已选 ${count} / ${rows.length}`, `${count} / ${rows.length} selected`);
    $("selectVisible").textContent = all ? tr("取消全选", "Deselect all") : tr("全选", "Select all");
    bar.querySelectorAll("[data-needs-selection]").forEach(btn => btn.disabled = !count);
    const filled = count > 0 && rows.every(({cat,site}) => !selected.has(siteKey(cat,site)) || site.pinned);
    $("bulkPin").lastElementChild.textContent = filled ? tr("取消置顶", "Unpin") : tr("置顶", "Pin");
    for (const group of page.querySelectorAll(".all-group")) {
      const check = group.querySelector(".group-select");
      if (!check) continue;
      const category = ctx.listing().byCategory.get(group.dataset.cat);
      if (!category) continue;
      const [cat, items] = category;
      const n = items.filter(site => selected.has(siteKey(cat,site))).length;
      check.checked = n > 0 && n === items.length;
      check.indeterminate = n > 0 && n < items.length;
    }
  }
  function selectAll() {
    const rows = ctx.listing().rows;
    const on = rows.length !== selected.size;
    selected.clear();
    if (on) for (const {cat,site} of rows) selected.set(siteKey(cat,site),site.url);
    visibleSites().forEach(tile => selectTile(tile, on));
    lastChecked = null;
    updateSelection();
  }
  function selectOne(tile, range) {
    const tiles = visibleSites();
    const start = lastChecked ? tiles.findIndex(item => tileKey(item) === lastChecked) : -1;
    const end = tiles.indexOf(tile);
    const key = tileKey(tile);
    if (range && start !== -1) {
      tiles.slice(Math.min(start, end), Math.max(start, end) + 1).forEach(t => selectTile(t, true));
    } else {
      selectTile(tile, !selected.has(key));
      lastChecked = key;
    }
    updateSelection();
  }
  function libraryTools(count, canFilter = false) {
    const extras = canFilter ? (duplicateRows?.extras.size || 0) : 0;
    return `<div class="library-tools" data-no-i18n>
      ${extras ? `<button type="button" class="btn duplicate-filter" data-desk="duplicates" aria-pressed="${duplicatesOnly}">
        ${icon("duplicate")}${tr("重复链接", "Duplicates")} · ${extras}</button>` : ""}
      ${count ? `<button type="button" class="btn" data-desk="select" aria-pressed="${selecting}">
        ${icon("check")}${selecting ? tr("完成", "Done") : tr("多选", "Select")}</button>` : ""}
    </div>`;
  }
  function duplicateFilter(q) {
    if (q) duplicatesOnly = false;
    duplicateRows = !q ? duplicateInfo(allSites()) : null;
    if (!duplicateRows?.extras.size) duplicatesOnly = false;
    return duplicatesOnly ? duplicateRows.all : null;
  }
  function selectionBar() {
    const duplicateHelp = duplicatesOnly ? `<div class="dup-help" data-no-i18n>
      <span>${tr("只比较完整网址。每组优先保留已置顶的网站，否则保留第一项。", "Exact URL matches only. Keep a pinned copy or the first copy in each group.")}</span>
      <button type="button" data-desk="extras">${tr("选中多余项", "Select extra copies")}</button>
    </div>` : "";
    if (!selecting) return duplicateHelp;
    const action = (id, glyph, zh, en) => `<button type="button" data-desk="${id}" data-needs-selection disabled
      ${id === "pin" ? 'id="bulkPin"' : ""}>${icon(glyph)}<span>${tr(zh,en)}</span></button>`;
    return duplicateHelp + `<div id="selectionBar" class="selection-bar" data-no-i18n>
      <span id="selectionCount" role="status"></span>
      <button type="button" id="selectVisible" data-desk="all">${tr("全选", "Select all")}</button>
      <div class="batch-actions">
        ${action("move", "folder", "移动", "Move")}
        ${action("add-space", "layout", "加入工作区", "Add to workspace")}
        ${action("pin", "pin", "置顶", "Pin")}
        ${action("copy", "duplicate", "复制链接", "Copy links")}
        ${action("delete", "trash", "删除", "Delete")}
      </div>
      <button type="button" class="end-selection" data-desk="select" aria-label="${tr("退出多选", "Exit selection")}">×</button>
    </div>`;
  }
  function bindSelection(append = false) {
    page.classList.toggle("selecting", selecting);
    if (!selecting) return;
    const tiles = visibleSites();
    if (!tiles.length) {
      stopSelecting();
      page.classList.remove("selecting");
      $("selectionBar")?.remove();
      return;
    }
    for (const tile of tiles) {
      const key = tileKey(tile);
      if (append && tile.querySelector(".site-select")) continue;
      tile.draggable = false;
      tile.querySelector(".tile-main").inert = true;
      const control = document.createElement("button");
      control.className = "site-select";
      control.type = "button";
      control.setAttribute("aria-label", tile.dataset.title);
      control.innerHTML = `<span>${icon("tick")}</span>`;
      tile.append(control);
      if (selected.get(key) !== tile.dataset.url) selected.delete(key);
      selectTile(tile, selected.has(key));
    }
    if (selected.size && !append) {
      const visible = new Map(ctx.listing().rows.map(({cat,site}) => [siteKey(cat,site),site.url]));
      for (const [key, url] of selected) if (visible.get(key) !== url) selected.delete(key);
    }
    for (const group of page.querySelectorAll(".all-group")) {
      if (!group.querySelector(".tile") || group.querySelector(".group-select")) continue;
      const check = document.createElement("input");
      check.type = "checkbox";
      check.className = "group-select";
      check.setAttribute("aria-label", tr("全选此分类", "Select group") + " " + group.querySelector("h3").textContent);
      check.onchange = () => {
        const [cat, items] = ctx.listing().byCategory.get(group.dataset.cat);
        for (const site of items) {
          if (check.checked) selected.set(siteKey(cat,site), site.url);
          else selected.delete(siteKey(cat,site));
        }
        group.querySelectorAll(".tile").forEach(t => selectTile(t, check.checked));
        lastChecked = null;
        updateSelection();
      };
      group.querySelector(".group-head").prepend(check);
    }
    updateSelection();
  }
  function toggleSelection() {
    if (selecting) stopSelecting();
    else selecting = true;
    ctx.renderView();
    const focusTarget = selecting ? $("selectVisible") : page.querySelector('[data-desk="select"]');
    focusTarget?.focus({ preventScroll: true });
  }
  function checkUnchanged(entries) {
    ctx.readSharedState();
    const current = new Map(allSites().map(({cat,site}) => [siteKey(cat,site),site]));
    if (!entries.length || entries.some(({cat,site}) => {
      const now = current.get(siteKey(cat,site));
      return !now || now.url !== site.url || now.title !== site.title;
    })) {
      stopSelecting();
      rerender();
      toast(tr("书签已有改动，请重新选择", "Bookmarks changed. Select them again."));
      return false;
    }
    return true;
  }
  function moveDialog(entries) {
    const s = getState();
    const d = dialog("moveDialog", tr("移动书签", "Move bookmarks"), `
      <p class="desk-desc">${tr(`为选中的 ${entries.length} 个网站选择目标分类。`, `Choose a category for ${entries.length} sites.`)}</p>
      <form>
        <label class="field"><span>${tr("目标分类", "Destination")}</span>
          <select id="moveTo">${s.categories.map(c =>
            `<option value="${esc(c.id)}" ${entries.every(e => e.cat.id === c.id) ? "disabled" : ""}>${esc(c.name)} (${c.items.length})</option>`
          ).join("")}<option value="">${tr("+ 新建分类", "+ New category")}</option></select>
        </label>
        <label class="field" id="newCategory"><span>${tr("分类名称", "Category name")}</span>
          <input maxlength="20" id="moveNewName" autocomplete="off" placeholder="${tr("例如 项目资料", "e.g. Project research")}"></label>
        <p class="desk-error" hidden role="alert"></p>
        <footer>${cancel()}<button type="submit" class="btn primary">${tr("确认移动", "Move")}</button></footer>
      </form>`);
    const input = $("moveNewName"), select = $("moveTo");
    const error = d.querySelector(".desk-error");
    select.onchange = () => {
      input.required = !select.value;
      $("newCategory").hidden = !!select.value;
      error.hidden = true;
      if (input.required) input.focus();
    };
    select.onchange();
    d.querySelector("form").onsubmit = e => {
      e.preventDefault();
      if (!checkUnchanged(entries)) { d.close(); return; }
      const list = getState().categories;
      const name = input.value.trim();
      const target = select.value ? list.find(c => c.id === select.value) : null;
      if (select.value && !target) {
        d.close();
        toast(tr("目标分类已变更，请重新选择", "The category changed. Choose another one."));
        return;
      }
      if (!target && (!name || list.some(c => c.name.toLowerCase() === name.toLowerCase()))) {
        error.textContent = tr("请使用未被占用的分类名称", "Enter a new category name");
        error.hidden = false;
        input.focus();
        return;
      }
      d.close();
      const rows = selectedSites().filter(row => row.cat !== target);
      if (!rows.length) return;
      const dest = target || { id: uid(), name, group: "", items: [] };
      change(["categories"], () => {
        if (!target) list.push(dest);
        const moving = new Set(rows.map(r => r.site));
        for (const c of list) c.items = c.items.filter(item => !moving.has(item));
        dest.items.push(...rows.map(r => r.site));
      }, tr(`已移动 ${rows.length} 个网站到「${dest.name}」`, `Moved ${rows.length} sites to “${dest.name}”`));
    };
  }
  function deleteSites(entries) {
    const n = entries.length;
    const perform = () => {
      if (!checkUnchanged(entries)) return;
      const keys = new Set(entries.map(({cat,site}) => siteKey(cat,site)));
      change(library, () => {
        for (const cat of getState().categories) cat.items = cat.items.filter(site => !keys.has(siteKey(cat,site)));
        prune();
      }, tr(`已删除 ${n} 个网站`, `Deleted ${n} bookmarks`));
    };
    if (n === 1) perform();
    else confirmAction(tr(`删除 ${n} 个网站？`, `Delete ${n} sites?`),
      tr("从收藏及关联工作区移除这些书签，原分类会保留。", "Remove these bookmarks from the library and workspaces. Categories will be kept."),
      tr("删除", "Delete"), perform);
  }

  function handleAction(action) {
    if (action === "help") return showHelp();
    if (action === "new-space") return openSpaceEditor();
    if (action === "edit-space") return openSpaceEditor(activeSpace());
    if (action === "open-space" && activeSpace()) return openSpace(activeSpace());
    if (action === "duplicates") {
      stopSelecting();
      duplicatesOnly = !duplicatesOnly;
      ctx.renderView();
      return;
    }
    if (action === "extras") {
      stopSelecting();
      selecting = true;
      ctx.renderView();
      for (const {cat,site} of ctx.listing().rows) {
        const key = siteKey(cat,site);
        if (duplicateRows.extras.has(key)) selected.set(key, site.url);
      }
      for (const tile of visibleSites()) selectTile(tile, selected.has(tileKey(tile)));
      updateSelection();
      return;
    }
    if (action === "select") return toggleSelection();
    if (action === "all") return selectAll();
    const rows = selectedSites();
    if (!rows.length) return;
    if (action === "move") moveDialog(rows);
    if (action === "add-space") chooseWorkspace(rows);
    if (action === "copy") announceCopy(rows);
    if (action === "delete") deleteSites(rows);
    if (action === "pin") {
      const on = !rows.every(e => e.site.pinned);
      if (!checkUnchanged(rows)) return;
      change(stars, () => setFrequent(selectedSites().map(row => row.site),on,false), on ? tr("已置顶到常用网站", "Pinned to Frequent") : tr("已取消置顶", "Unpinned"));
    }
  }
  page.addEventListener("click", e => {
    const tab = e.target.closest("[data-space]");
    if (tab) { pickSpace(tab.dataset.space, true); return; }
    const btn = e.target.closest("[data-desk]");
    if (btn) { handleAction(btn.dataset.desk); return; }
    const tile = e.target.closest(".tile");
    if (tile && selecting) {
      e.stopPropagation();
      e.preventDefault();
      selectOne(tile, e.shiftKey);
    }
  });
  page.addEventListener("contextmenu", e => {
    if (selecting && e.target.closest(".tile")) { e.preventDefault(); e.stopPropagation(); }
  });
  page.addEventListener("keydown", e => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const tab = e.target.closest("[data-space]");
    if (!tab) return;
    const tabs = [...page.querySelectorAll("[data-space]")];
    const step = e.key === "ArrowLeft" ? -1 : 1;
    e.preventDefault();
    pickSpace(tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length].dataset.space, true);
  });
  function showHelp() {
    const section = (title, rows) => `<section><h3>${title}</h3>
      ${rows.map(([action,keys]) => `<div><span>${action}</span><kbd>${keys}</kbd></div>`).join("")}
    </section>`;
    const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
    dialog("deskHelp", tr("快捷键与操作", "Keyboard & mouse"), `
      <div class="desk-help">
        ${section(tr("查找与打开", "Find & open"), [
          [tr("聚焦搜索", "Focus search"), "/"],
          [tr("选择结果并打开", "Choose and open a result"), "↑ ↓  /  Enter"],
          [tr("直接搜索网页", "Search the web"), mod + " + Enter"],
          [tr("命令面板", "Command palette"), mod + " + K"],
          [tr("粘贴网址或分享码", "Paste a URL or code"), mod + " + V"],
          [tr("打开首页前 8 个网站", "Open a Home shortcut"), "Alt + 1–8"],
          [tr("切换工作区标签", "Switch focused workspace tabs"), "← →"],
        ])}
        ${section(tr("整理与布局", "Organize & customize"), [
          [tr("收起或展开侧边栏", "Toggle sidebar"), mod + " + \\"],
          [tr("多选时连续选择", "Select a range"), tr("Shift + 点击", "Shift + Click")],
          [tr("多选时全选结果", "Select all results"), mod + " + A"],
          [tr("撤销 / 重做", "Undo / redo"), mod + " + Z / " + mod + " + Shift + Z"],
          [tr("取消操作或返回", "Cancel or go back"), "Esc"],
          [tr("打开本页帮助", "Show this guide"), "?"],
        ])}
      </div>
      <p class="desk-desc">${tr("拖动组件顶部的六个点可排序，拖动右下角可调整大小。输入文字时，撤销只影响当前输入框。",
        "Drag the six dots to reorder widgets, or the lower right corner to resize. When typing, undo applies only to the text field.")}</p>`, true);
  }

  function onKey(e, typing) {
    if ($("cmdk").open) return false;
    const meta = e.ctrlKey || e.metaKey;
    if (!typing && !meta && !e.altKey && ["?", "？"].includes(e.key)) {
      e.preventDefault();
      showHelp();
      return true;
    }
    if (!typing && meta && !e.altKey && e.key.toLowerCase() === "z") {
      if (!(e.shiftKey ? redoStack : undoStack).length) return false;
      e.preventDefault();
      undo(e.shiftKey);
      return true;
    }
    if (selecting && !typing && meta && e.key.toLowerCase() === "a") {
      e.preventDefault();
      selectAll();
      return true;
    }
    if (e.key === "Escape" && (selecting || duplicatesOnly)) {
      e.preventDefault();
      handleAction(selecting ? "select" : "duplicates");
      return true;
    }
    return false;
  }

  function actions() {
    const label = tr("工作区", "Workspace");
    return [
      { kind: "action", title: tr("快捷键与操作", "Keyboard & mouse"), meta: tr("帮助", "Help"), run: showHelp },
      ...getState().workspaces.map(space => ({
        kind: "action", title: space.name, meta: label, run: () => pickSpace(space.id)
      })),
      { kind: "action", title: tr("新建工作区", "New workspace"), meta: label, run: () => openSpaceEditor() },
    ];
  }

  return {
    activeSpace, entriesFor, workspaceTabs, spaceActions, orderActive, removeFromActive,
    pickSpace, chooseWorkspace, openSpaceEditor, replaceLink, prune, actions, showHelp, confirmAction, dialog,
    get selecting() { return selecting; },
    libraryTools, selectionBar, bindSelection, duplicateFilter, siteKey,
    reset, leaveView, stopSelecting, onKey, deleteSites, begin, remember, change, dismissNotice
  };
}
