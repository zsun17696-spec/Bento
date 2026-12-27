/* Public share codes contain only the displayed name and selected pairs of
   titles and URLs. A code is portable text, never a credential or a secret. */
const BentoTransfer = (() => {
  "use strict";
  const prefix = "BENTO1.";
  const maxLength = 200000;

  function cleanLink(raw) {
    if (typeof raw !== "string" || raw.length > 4096 || !/^https?:\/\//i.test(raw)) return "";
    try {
      const u = new URL(raw);
      if (!u.hostname.includes(".") || u.username || u.password) return "";
      return u.href;
    } catch { return ""; }
  }

  function sharingRisk(raw) {
    const link = cleanLink(raw);
    if (!link) return "blocked";
    const u = new URL(link);
    const local = /^(?:0\.|127\.|169\.254\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.|192\.168\.)|\.(?:local|internal|localhost)\.?$/i;
    if (local.test(u.hostname)) return "blocked";
    const sensitive = /(?:^|[^a-z])(?:token|key|pass(?:word)?|signature|sig|secret|auth|session|code|jwt|credential)(?:$|[^a-z])/i;
    if ([...u.searchParams.keys()].some(key => sensitive.test(key)) || sensitive.test(u.hash)) return "blocked";
    return u.search || u.hash || u.protocol === "http:" ? "review" : "";
  }

  function pack(name, entries) {
    const items = entries.map(({title, url}) => [title.slice(0, 120), url]);
    const data = JSON.stringify([name.trim().slice(0, 32), items]);
    const bytes = new TextEncoder().encode(data);
    if (bytes.length > 150000) throw new Error("too large");
    let raw = "";
    for (const n of bytes) raw += String.fromCharCode(n);
    return prefix + btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function unpack(input) {
    if (typeof input !== "string" || input.length > maxLength + 512) return null;
    const str = input.trim();
    let code;
    try {
      if (/^https?:\/\//i.test(str)) code = new URL(str).hash.slice(1).replace(/^share=/, "");
      else code = str.replace(/^#?share=/, "");
      if (!code.startsWith(prefix) || !/^[\w-]+$/.test(code.slice(prefix.length))) return null;
      const bytes = Uint8Array.from(atob(code.slice(prefix.length).replace(/-/g,"+").replace(/_/g,"/")), c => c.charCodeAt(0));
      const raw = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(bytes));
      if (!Array.isArray(raw) || raw.length !== 2) return null;
      const [name, rows] = raw;
      if (typeof name !== "string" || !name.trim() || name.length > 32 || !Array.isArray(rows) || !rows.length) return null;
      const seen = new Set(), links = [];
      for (const row of rows) {
        if (!Array.isArray(row) || row.length !== 2 || typeof row[0] !== "string" || row[0].length > 120) return null;
        const url = cleanLink(row[1]);
        if (!url || sharingRisk(url) === "blocked") return null;
        if (!seen.has(url)) links.push({title: row[0].trim() || new URL(url).hostname, url});
        seen.add(url);
      }
      return {name:name.trim(), links};
    } catch { return null; }
  }

  // The script runs only on a click by the person who saved the bookmark.
  // It reads the visible page address and title, never the bookmarks database.
  function capturePage(base) {
    const u = new URL(location.href);
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return;
    const name = document.title.replace(/\s+/g, " ").slice(0,60);
    if (base) {
      const query = new URLSearchParams({url:u.href, title:name});
      window.open(base + "#save=" + query.toString(), "_blank", "noopener,noreferrer");
    } else {
      const text = u.href + "\n" + name;
      const manual = () => window.prompt("Bento · 复制后粘贴到工作台 / Copy into Bento", u.href);
      if (!navigator.clipboard) { manual(); return; }
      navigator.clipboard.writeText(text).then(
        () => window.alert("已复制网址和标题，请回到 Bento 粘贴。 / Paste into Bento."), manual
      );
    }
  }
  function bookmarklet(base) {
    const js = "(" + capturePage.toString() + ")(" + JSON.stringify(base) + ");void 0";
    return "javascript:" + encodeURIComponent(js);
  }
  return {cleanLink, sharingRisk, pack, unpack, bookmarklet, prefix};
})();

function createBentoTransfer(ctx) {
  "use strict";
  const { $, desk, esc, icon, copyText, toast, openSiteDialog, getState, lang, go, hostOf, allSites } = ctx;
  const { cleanLink, sharingRisk, pack, unpack, bookmarklet, prefix } = BentoTransfer;
  const tr = (zh,en) => lang() === "en" ? en : zh;
  const hosted = /^https?:$/.test(location.protocol) && !ctx.preview;
  const base = hosted ? new URL("./", location.href).href : "";
  const localHost = ["localhost","127.0.0.1","[::1]"].includes(location.hostname);
  const cancel = () => `<button class="btn ghost" type="button" data-cancel>${tr("取消","Cancel")}</button>`;

  function addressRow(item, index, disabled, checked, hint = "") {
    return `<label class="transfer-row" title="${esc(item.url)}">
      <input type="checkbox" data-i="${index}" ${disabled ? "disabled" : ""} ${checked ? "checked" : ""}>
      <span><b>${esc(item.title)}</b><small dir="ltr">${esc(item.url)}</small></span>
      ${hint ? `<em>${esc(hint)}</em>` : ""}</label>`;
  }

  async function showCopy(dialog, value, success) {
    const field = dialog.querySelector(".transfer-output");
    const msg = dialog.querySelector(".transfer-status");
    field.value = value;
    field.hidden = false;
    const ok = await copyText(value);
    msg.textContent = ok ? success : tr("已选中内容，请手动复制。","Text selected. Copy it manually.");
    if (!ok) { field.focus(); field.select(); }
  }

  function share(space = desk.activeSpace()) {
    if (!space) return;
    const entries = desk.entriesFor(space).map(({site}) => ({title:site.title, url:site.url}));
    if (!entries.length) { toast(tr("请先添加网站","Add sites first")); return; }
    const d = desk.dialog("shareWorkspace", tr("分享工作区","Share workspace"), `
      <p class="desk-desc">${tr("只分享名称和勾选的网址、标题。拿到分享内容的人都能查看，请确认没有私人信息。","Anyone with the share can read the name, titles and URLs you check. Review them for private information.")}</p>
      <label class="field"><span>${tr("分享名称","Share name")}</span>
        <input id="shareTitle" value="${esc(space.name)}" maxlength="32" autocomplete="off"></label>
      <div class="transfer-head"><b id="shareCount"></b><button type="button" data-clear>${tr("清空选择","Clear")}</button></div>
      <div class="transfer-list">${entries.map((item,i) => {
        const risk = sharingRisk(item.url);
        return addressRow(item, i, risk === "blocked", !risk, risk === "blocked" ?
          tr("不分享","Excluded") : risk ? tr("请核对","Review") : "");
      }).join("")}</div>
      <div class="transfer-status" role="status"></div>
      <textarea readonly class="transfer-output" aria-label="${tr("分享内容","Share text")}" hidden></textarea>
      <footer>${cancel()}
        <button class="btn" type="button" data-copy-code>${tr("复制分享码","Copy code")}</button>
        <button class="btn primary" type="button" data-copy-share></button>
      </footer>`);
    const copyCode = d.querySelector("[data-copy-code]");
    const copy = d.querySelector("[data-copy-share]");
    const selected = () => [...d.querySelectorAll(".transfer-row input:checked:enabled")].map(el => entries[el.dataset.i]);
    const title = $("shareTitle");
    let value = "", asURL = false;
    function update() {
      const picked = selected();
      d.querySelector("[data-clear]").textContent = picked.length ? tr("清空选择","Clear") : tr("选择常规链接","Select standard links");
      $("shareCount").textContent = tr(`已选 ${picked.length} / ${entries.length}`, `${picked.length} / ${entries.length} selected`);
      d.querySelector(".transfer-output").hidden = true;
      d.querySelector(".transfer-output").value = "";
      value = "";
      try { if (picked.length && title.value.trim()) value = pack(title.value, picked); } catch { /* size hint below */ }
      asURL = hosted && value.length + base.length < 7000;
      copyCode.hidden = !asURL;
      copyCode.disabled = !value;
      copyCode.classList.toggle("primary",localHost);
      copy.classList.toggle("primary",!asURL || !localHost);
      copy.textContent = asURL ? (localHost ? tr("复制本机链接","Local link") : tr("复制分享链接","Copy link")) : tr("复制分享码","Copy code");
      copy.disabled = !value;
      d.querySelector(".transfer-status").textContent = picked.length && title.value.trim() && !value
        ? tr("内容太长，请分批分享。","Too large. Select fewer sites.")
        : asURL && localHost ? tr("本机链接只用于本机测试。跨设备请复制分享码，在「工作区模板」中导入。","Use a code on another device. The local link is for testing here.")
        : asURL ? tr("链接是当前快照，不会同步后续修改。","This link contains a snapshot, not future edits.")
        : tr("将分享码粘贴到另一台设备的 Bento「工作区模板 → 导入分享」即可。","Paste this code in Bento under Templates → Import.");
    }
    d.querySelector("[data-clear]").onclick = () => {
      const clear = selected().length > 0;
      d.querySelectorAll(".transfer-row input:enabled").forEach(el => {
        el.checked = !clear && !sharingRisk(entries[el.dataset.i].url);
      });
      update();
    };
    d.addEventListener("input", update);
    copyCode.onclick = () => { if (value) showCopy(d,value,tr("已复制分享码","Code copied")); };
    copy.onclick = () => { if (value) showCopy(d, asURL ? base + "#share=" + value : value,
      asURL ? tr("已复制分享链接","Link copied") : tr("已复制分享码","Code copied")); };
    update();
  }

  function importDialog() {
    const d = desk.dialog("importShare", tr("导入分享的工作区","Import a workspace"), `
      <form>
        <label class="field"><span>${tr("粘贴 Bento 分享链接或分享码","Paste a Bento link or code")}</span>
        <textarea autofocus required class="transfer-input" maxlength="200512" placeholder="BENTO1.…"></textarea></label>
        <p class="desk-error" role="alert" hidden></p>
        <footer>${cancel()}<button class="btn primary" type="submit">${tr("查看内容","Preview")}</button></footer>
      </form>`);
    d.querySelector("form").onsubmit = e => {
      e.preventDefault();
      const incoming = unpack(d.querySelector("textarea").value);
      if (!incoming) {
        const err = d.querySelector(".desk-error");
        err.textContent = tr("无法读取这份分享，请核对内容是否完整。","Invalid share. Check the entire link or code.");
        err.hidden = false;
        return;
      }
      d.close();
      ctx.review(incoming);
    };
  }

  function quickAdd(raw, title = "") {
    const url = cleanLink(raw);
    if (!url) { toast(tr("仅支持有效的网页地址","Enter a valid web address")); return; }
    const existing = allSites().find(e => BentoDesk.urlKey(e.site.url) === url);
    if (existing) {
      desk.dialog("alreadySaved", tr("已在我的收藏中","Already saved"), `
        <p class="desk-desc">${esc(existing.site.title)} · ${esc(existing.cat.name)}</p>
        <p class="transfer-address">${esc(url)}</p><footer>${cancel()}
        <button class="btn primary" type="button" data-show>${tr("查看分类","View category")}</button></footer>`)
        .querySelector("[data-show]").onclick = e => {
          e.target.closest("dialog").close();
          go({type:"category",catId:existing.cat.id});
        };
      return;
    }
    openSiteDialog(null,null);
    $("fTitle").value = (String(title || "").trim() || hostOf(url)).slice(0,60);
    $("fUrl").value = url;
    $("fTitle").select();
  }

  function quickGuide() {
    const d = desk.dialog("quickCapture", tr("快捷收藏","Quick save"), `
      <p class="desk-desc">${tr("把下方按钮拖到浏览器的书签栏。以后浏览普通网页时，点击它就能取到网页标题和网址。","Drag the button to your bookmarks bar. Click it on a web page to get the page title and address.")}</p>
      <div class="quick-demo">
        <div class="quick-bar" aria-hidden="true">${icon("star")}<i></i><i></i><i></i></div>
        ${icon("up","quick-up")}
        <a class="capture-link" draggable="true">${icon("bookmark")}${tr("收藏到 Bento","Save to Bento")}</a>
      </div>
      <p class="desk-desc">${hosted ?
        tr("点击书签会打开 Bento，选择分类后再保存。此按钮不会读取其他书签。","Click the bookmark to open Bento, choose a category and save. It cannot read your other bookmarks.") :
        tr("本地预览会先复制网址和标题，请回到 Bento 按 Ctrl + V 确认收藏。部署到网站后可直接打开保存窗口。","In this preview it copies the URL and title. Paste into Bento to confirm. Hosted sites open the save dialog directly.")}</p>
      <p class="desk-desc">${tr("若浏览器限制脚本，直接复制网址，在 Bento 空白处按 Ctrl + V 也可以。","If a browser blocks the shortcut, copy the URL and paste it into Bento outside a text field.")}</p>
      <div class="transfer-status" role="status"></div>
      <textarea class="transfer-output" readonly aria-label="${tr("书签地址","Bookmark URL")}" hidden></textarea>
      <footer><button type="button" class="btn" data-copy-bookmark>${tr("复制书签地址","Copy bookmark URL")}</button>
        <button type="button" class="btn primary" data-cancel>${tr("完成","Done")}</button></footer>`);
    const link = d.querySelector(".capture-link");
    link.href = bookmarklet(base);
    link.onclick = e => { e.preventDefault(); d.querySelector(".transfer-status").textContent =
      tr("按住按钮拖到书签栏，或点击“复制书签地址”再新建书签。","Drag this to the bookmarks bar or copy the bookmark URL."); };
    d.querySelector("[data-copy-bookmark]").onclick = () => showCopy(d, bookmarklet(base),
      tr("已复制。请将它粘贴到新建书签的网址栏。","Copied. Paste into the URL field of a new bookmark."));
  }

  function busy() { return !$("authScreen").hidden || !!document.querySelector("dialog[open]"); }
  document.addEventListener("paste", e => {
    if (busy() || e.defaultPrevented || e.target.isContentEditable ||
        e.target.closest?.("input,textarea,select") || !e.clipboardData) return;
    const raw = e.clipboardData.getData("text/plain").trim();
    if (raw.startsWith(prefix) || /^https?:\/\/\S+?#share=BENTO1\./i.test(raw)) {
      const group = unpack(raw);
      if (group) { e.preventDefault(); ctx.review(group); }
      else toast(tr("分享码无效","Invalid share code"));
      return;
    }
    const [url,title,extra] = raw.split(/\r?\n/);
    if (extra !== undefined || /\s/.test(url) || !cleanLink(url)) return;
    e.preventDefault();
    quickAdd(url,title);
  });

  function route() {
    if (busy() || !location.hash) return;
    const match = location.hash.match(/^#(save|share|template|explore|tool)=(.*)$/);
    if (!match) return;
    // Consume the fragment before the dialog opens. No page ever autosaves it.
    try { history.replaceState(history.state, "", location.href.split("#")[0]); } catch { /* file URLs */ }
    const [,mode,value] = match;
    if (mode === "save") {
      const args = new URLSearchParams(value);
      quickAdd(args.get("url"),args.get("title"));
    } else if (mode === "share") {
      const incoming = unpack(value);
      if (incoming) ctx.review(incoming);
      else toast(tr("分享内容无效或不完整","Invalid or incomplete share"));
    } else ctx.navigate(mode,value);
  }
  window.addEventListener("hashchange", route);
  document.addEventListener("close", () => { if (location.hash) setTimeout(route,0); }, true);
  return {share, importDialog, quickGuide, quickAdd, route, addressRow};
}
