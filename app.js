(() => {
  "use strict";

  /* ── storage ─────────────────────────────────────────── */
  const KEY = "bento-home-v1";
  const store = (() => {
    try {
      const t = "__bento_test__";
      localStorage.setItem(t, "1");
      localStorage.removeItem(t);
      return localStorage;
    } catch {
      const m = new Map();
      return {
        getItem: (k) => (m.has(k) ? m.get(k) : null),
        setItem: (k, v) => m.set(k, String(v)),
        removeItem: (k) => m.delete(k),
      };
    }
  })();

  const uid = () => Math.random().toString(36).slice(2, 9);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const ENGINES = [
    { id: "bing", label: "必应", url: "https://www.bing.com/search?q=", aliases: ["b", "bing", "bi"] },
    { id: "google", label: "Google", url: "https://www.google.com/search?q=", aliases: ["g", "google"] },
    { id: "baidu", label: "百度", url: "https://www.baidu.com/s?wd=", aliases: ["bd", "baidu"] },
    { id: "github", label: "GitHub", url: "https://github.com/search?q=", aliases: ["gh", "github"] },
    { id: "bilibili", label: "哔哩哔哩", url: "https://search.bilibili.com/all?keyword=", aliases: ["bili", "b站"] },
    { id: "zhihu", label: "知乎", url: "https://www.zhihu.com/search?q=", aliases: ["zh", "zhihu"] },
    { id: "npm", label: "npm", url: "https://www.npmjs.com/search?q=", aliases: ["npm"] },
    { id: "mdn", label: "MDN", url: "https://developer.mozilla.org/zh-CN/search?q=", aliases: ["mdn"] },
    { id: "youtube", label: "YouTube", url: "https://www.youtube.com/results?search_query=", aliases: ["yt", "youtube"] },
  ];

  const ACCENTS = {
    indigo: { name: "靛蓝", dark: "#8f9fff", light: "#5b5bd6" },
    violet: { name: "紫罗兰", dark: "#c4a7e7", light: "#7c3aed" },
    teal: { name: "青绿", dark: "#5ee3b0", light: "#0f766e" },
    rose: { name: "玫瑰", dark: "#ff9ab8", light: "#be185d" },
    amber: { name: "琥珀", dark: "#ffc46b", light: "#b45309" },
    sky: { name: "天蓝", dark: "#7dd3fc", light: "#0369a1" },
  };
  const ACCENT_IDS = Object.keys(ACCENTS);

  const SEED = {
    version: 2,
    theme: null,
    accent: "indigo",
    density: "comfortable",
    wallpaper: "aurora",
    wallpaperUrl: "",
    engine: "bing",
    name: "liam",
    city: "北京",
    note: "",
    categories: [
      {
        id: "ai", name: "AI 工具", items: [
          { id: uid(), title: "ChatGPT", url: "https://chatgpt.com" },
          { id: uid(), title: "Claude", url: "https://claude.ai" },
          { id: uid(), title: "Gemini", url: "https://gemini.google.com" },
          { id: uid(), title: "DeepSeek", url: "https://chat.deepseek.com" },
          { id: uid(), title: "Kimi", url: "https://kimi.moonshot.cn" },
          { id: uid(), title: "豆包", url: "https://www.doubao.com" },
        ],
      },
      {
        id: "dev", name: "开发", items: [
          { id: uid(), title: "GitHub", url: "https://github.com" },
          { id: uid(), title: "Stack Overflow", url: "https://stackoverflow.com" },
          { id: uid(), title: "MDN", url: "https://developer.mozilla.org" },
          { id: uid(), title: "npm", url: "https://www.npmjs.com" },
          { id: uid(), title: "Command Code", url: "https://commandcode.ai" },
        ],
      },
      {
        id: "design", name: "设计", items: [
          { id: uid(), title: "Figma", url: "https://www.figma.com" },
          { id: uid(), title: "Dribbble", url: "https://dribbble.com" },
          { id: uid(), title: "Behance", url: "https://www.behance.net" },
          { id: uid(), title: "站酷", url: "https://www.zcool.com.cn" },
        ],
      },
      {
        id: "learn", name: "学习", items: [
          { id: uid(), title: "掘金", url: "https://juejin.cn" },
          { id: uid(), title: "知乎", url: "https://www.zhihu.com" },
          { id: uid(), title: "阮一峰的网络日志", url: "https://www.ruanyifeng.com/blog/" },
          { id: uid(), title: "LeetCode", url: "https://leetcode.cn" },
        ],
      },
      {
        id: "life", name: "生活", items: [
          { id: uid(), title: "Bilibili", url: "https://www.bilibili.com" },
          { id: uid(), title: "小红书", url: "https://www.xiaohongshu.com" },
          { id: uid(), title: "淘宝", url: "https://www.taobao.com" },
          { id: uid(), title: "豆瓣", url: "https://www.douban.com" },
        ],
      },
    ],
    todos: [{ id: uid(), text: "把常用网站整理进来", done: false }],
    hits: {},
  };

  function normalizeState(raw) {
    const s = raw && typeof raw === "object" ? raw : {};
    return {
      version: 2,
      theme: s.theme === "light" || s.theme === "dark" ? s.theme : null,
      accent: ACCENT_IDS.includes(s.accent) ? s.accent : "indigo",
      density: s.density === "compact" ? "compact" : "comfortable",
      wallpaper: ["aurora", "daily", "custom", "none"].includes(s.wallpaper) ? s.wallpaper : "aurora",
      wallpaperUrl: typeof s.wallpaperUrl === "string" ? s.wallpaperUrl : "",
      engine: ENGINES.some((e) => e.id === s.engine) ? s.engine : "bing",
      name: typeof s.name === "string" && s.name.trim() ? s.name.trim().slice(0, 16) : "liam",
      city: typeof s.city === "string" && s.city.trim() ? s.city.trim() : "北京",
      note: typeof s.note === "string" ? s.note : "",
      categories: Array.isArray(s.categories)
        ? s.categories
            .filter((c) => c && typeof c.name === "string")
            .map((c) => ({
              id: typeof c.id === "string" ? c.id : uid(),
              name: String(c.name).slice(0, 20),
              size: [3, 4, 6].includes(c.size) ? c.size : null,
              items: Array.isArray(c.items)
                ? c.items
                    .filter((i) => i && typeof i.url === "string")
                    .map((i) => ({
                      id: typeof i.id === "string" ? i.id : uid(),
                      title: String(i.title || hostOf(i.url)),
                      url: String(i.url),
                      pinned: !!i.pinned,
                    }))
                : [],
            }))
        : SEED.categories,
      todos: Array.isArray(s.todos)
        ? s.todos
            .filter((t) => t && typeof t.text === "string")
            .map((t) => ({ id: t.id || uid(), text: t.text, done: !!t.done, priority: Math.min(2, Math.max(0, Number(t.priority) || 0)) }))
        : SEED.todos,
      hits: s.hits && typeof s.hits === "object" ? s.hits : {},
      sync: {
        repo: s.sync && typeof s.sync.repo === "string" && s.sync.repo.trim() ? s.sync.repo.trim() : "zsun17696-spec/Bento",
        branch: s.sync && typeof s.sync.branch === "string" && s.sync.branch.trim() ? s.sync.branch.trim() : "main",
        path: s.sync && typeof s.sync.path === "string" && s.sync.path.trim() ? s.sync.path.trim() : "bento-data.json",
      },
    };
  }

  let state = (() => {
    try {
      const raw = store.getItem(KEY);
      return raw ? normalizeState(JSON.parse(raw)) : normalizeState(SEED);
    } catch {
      return normalizeState(SEED);
    }
  })();

  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { store.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
    }, 120);
  }

  /* ── helpers ─────────────────────────────────────────── */
  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
  }
  function safeUrl(input) {
    let s = String(input || "").trim();
    if (!s) return null;
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = "https://" + s;
    try {
      const u = new URL(s);
      if (u.protocol !== "http:" && u.protocol !== "https:") return null;
      if (!u.hostname.includes(".")) return null;
      return u.href;
    } catch { return null; }
  }
  function looksLikeUrl(s) {
    return !/\s/.test(s) && (/^https?:\/\//i.test(s) || /^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(s));
  }
  function catHue(name) {
    let h = 0;
    for (const ch of name) h = (h * 31 + (ch.codePointAt(0) || 0)) % 360;
    return h;
  }
  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2200);
  }
  function download(name, text, type) {
    const blob = new Blob([text], { type: type || "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function normKey(url) {
    return String(url || "").replace(/\/+$/, "").toLowerCase();
  }
  function fuzzyIndexes(hay, needle) {
    let i = 0;
    const idxs = [];
    for (let j = 0; j < hay.length && i < needle.length; j++) {
      if (hay[j] === needle[i]) { idxs.push(j); i++; }
    }
    return i === needle.length ? idxs : null;
  }
  function highlightText(text, q) {
    if (!q) return esc(text);
    const lower = text.toLowerCase();
    const at = lower.indexOf(q);
    if (at >= 0) return esc(text.slice(0, at)) + "<mark>" + esc(text.slice(at, at + q.length)) + "</mark>" + esc(text.slice(at + q.length));
    const idxs = q.length >= 2 ? fuzzyIndexes(lower, q) : null;
    if (!idxs) return esc(text);
    let out = "";
    let last = 0;
    for (const i of idxs) {
      out += esc(text.slice(last, i)) + "<mark>" + esc(text[i]) + "</mark>";
      last = i + 1;
    }
    return out + esc(text.slice(last));
  }
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch { /* fall through */ }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove();
    return ok;
  }
  async function fetchTimeout(url, opts = {}, ms = 12000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      return await fetch(url, { ...opts, signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
  }
  function b64Encode(text) {
    const bytes = new TextEncoder().encode(text);
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin);
  }
  function b64Decode(b64) {
    const bin = atob(b64.trim());
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  /* ── theme ───────────────────────────────────────────── */
  const themeBtn = document.getElementById("themeBtn");
  const themeIcon = document.getElementById("themeIcon");
  const SUN = '<circle cx="12" cy="12" r="4.2"/><path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" stroke-linecap="round"/>';
  const MOON = '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" stroke-linejoin="round"/>';
  const previewTheme = (() => {
    const v = new URLSearchParams(location.search).get("theme");
    return v === "light" || v === "dark" ? v : null;
  })();
  function resolveTheme() {
    const saved = state.theme || previewTheme;
    return saved || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  }
  function applyAccent() {
    const a = ACCENTS[state.accent] || ACCENTS.indigo;
    const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    const c = a[theme];
    document.documentElement.style.setProperty("--accent", c);
    document.documentElement.style.setProperty("--accent-soft", `color-mix(in srgb, ${c} 16%, transparent)`);
  }
  function applyDensity() {
    document.body.classList.toggle("compact", state.density === "compact");
  }
  function wallpaperUrl() {
    const wp = state.wallpaper || "aurora";
    if (wp === "daily") {
      const seed = new Date().toISOString().slice(0, 10);
      return `https://picsum.photos/seed/bento-${seed}/1920/1080`;
    }
    if (wp === "custom" && state.wallpaperUrl) return state.wallpaperUrl;
    return "";
  }
  let wpToken = 0;
  function applyWallpaper() {
    const wp = state.wallpaper || "aurora";
    const url = wallpaperUrl();
    const el = document.getElementById("wallpaper");
    const orbs = document.getElementById("orbs");
    const token = ++wpToken;
    orbs.style.display = wp === "none" ? "none" : "";
    if (!url) {
      el.classList.remove("on");
      el.style.backgroundImage = "";
      document.body.classList.remove("has-wallpaper");
      return;
    }
    el.style.backgroundImage = `url("${url.replace(/"/g, "%22")}")`;
    el.classList.add("on");
    document.body.classList.add("has-wallpaper");
    const probe = new Image();
    probe.onerror = () => {
      if (token !== wpToken) return;
      el.classList.remove("on");
      el.style.backgroundImage = "";
      document.body.classList.remove("has-wallpaper");
      toast("壁纸加载失败，已恢复默认背景");
    };
    probe.src = url;
  }
  function applyTheme() {
    const theme = resolveTheme();
    document.documentElement.dataset.theme = theme;
    themeIcon.innerHTML = theme === "dark" ? MOON : SUN;
    themeBtn.title = theme === "dark" ? "切换到浅色" : "切换到深色";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#07080b" : "#f1f0eb");
    applyAccent();
    const row = document.getElementById("accentRow");
    if (row) renderAccentRow(row);
  }
  function toggleTheme() {
    const current = document.documentElement.dataset.theme;
    state.theme = current === "dark" ? "light" : "dark";
    applyTheme();
    save();
  }
  function toggleDensity() {
    state.density = state.density === "compact" ? "comfortable" : "compact";
    applyDensity();
    renderDensitySeg();
    save();
    toast(state.density === "compact" ? "已切换为紧凑模式" : "已切换为舒适模式");
  }
  function cycleWallpaper() {
    const order = ["aurora", "daily", "custom", "none"];
    const i = order.indexOf(state.wallpaper || "aurora");
    state.wallpaper = order[(i + 1) % order.length];
    applyWallpaper();
    renderWallpaperSeg();
    save();
    toast("背景已切换");
  }
  themeBtn.addEventListener("click", toggleTheme);
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => { if (!state.theme) applyTheme(); });

  /* ── clock ───────────────────────────────────────────── */
  const WEEK = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  function tick() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    document.getElementById("clock").innerHTML = `${hh}:${mm}<small>:${String(now.getSeconds()).padStart(2, "0")}</small>`;
    document.getElementById("date").textContent = `${now.getMonth() + 1} 月 ${now.getDate()} 日 · ${WEEK[now.getDay()]}`;
    const h = now.getHours();
    const greet = h < 5 ? "夜深了" : h < 9 ? "早上好" : h < 12 ? "上午好" : h < 14 ? "中午好" : h < 18 ? "下午好" : "晚上好";
    document.getElementById("greeting").innerHTML = `${greet}，<b>${esc(state.name)}</b>`;
  }
  tick();
  setInterval(tick, 1000);

  /* ── categories ──────────────────────────────────────── */
  const catMount = document.getElementById("catMount");

  function faviconHTML(url, title) {
    const host = hostOf(url);
    const letter = esc((host || title || "?").trim()[0].toUpperCase());
    const hue = catHue(host || title || "?");
    return `<img src="https://${esc(host)}/favicon.ico" alt="" loading="lazy"
       data-host="${esc(host)}" data-step="0" onerror="favFail(this)"
       onload="this.nextElementSibling.style.display='none'">
      <span class="fav" style="background:linear-gradient(145deg,hsl(${hue} 62% 55%),hsl(${(hue + 40) % 360} 62% 48%))">${letter}</span>`;
  }

  window.favFail = function (img) {
    const host = img.dataset.host;
    const step = Number(img.dataset.step || 0);
    if (step === 0) {
      img.dataset.step = "1";
      img.src = `https://icons.duckduckgo.com/ip3/${host}.ico`;
    } else if (step === 1) {
      img.dataset.step = "2";
      img.src = `https://www.google.com/s2/favicons?domain=${host}&sz=64`;
    } else {
      img.style.display = "none";
      img.nextElementSibling.style.display = "grid";
    }
  };

  const PIN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 4h6l-1 6 4 4H6l4-4-1-6ZM12 14v6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function siteHTML(catId, site) {
    const host = hostOf(site.url);
    return `<div class="site${site.pinned ? " pinned" : ""}" data-id="${site.id}" data-cat="${catId}" data-url="${esc(site.url)}"
        data-title="${esc(site.title)}"
        data-search="${esc((site.title + " " + host).toLowerCase())}" draggable="false">
      <a class="site-main" href="${esc(site.url)}" target="_blank" rel="noopener noreferrer" data-url="${esc(site.url)}" title="${esc(site.title)} · ${esc(site.url)}">
        ${faviconHTML(site.url, site.title)}
        <span class="pin-mark" title="已置顶">${PIN_SVG}</span>
        <span class="name">${esc(site.title)}</span>
        <span class="host">${esc(host)}</span>
      </a>
      <button class="row-btn" data-act="edit-site" title="编辑">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m4 16-.8 4.8L8 20 19 9a2.1 2.1 0 0 0-3-3L4 16Z" stroke-linejoin="round"/></svg>
      </button>
      <button class="row-btn del" data-act="del-site" title="删除">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>`;
  }

  function categoryHTML(cat) {
    const hue = catHue(cat.name);
    const size = cat.size || (cat.items.length >= 5 ? 4 : 3);
    const span = `span-${size}`;
    return `<section class="card cat ${span}" data-cat="${cat.id}">
      <div class="card-head">
        <span class="cat-dot" style="background:hsl(${hue} 65% 58%);color:hsl(${hue} 65% 58%)"></span>
        <div class="card-title">${esc(cat.name)} <span>${cat.items.length}</span></div>
        <div class="cat-actions">
          <button class="row-btn" data-act="size-cat" title="切换卡片宽度">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button class="row-btn" data-act="edit-cat" title="重命名 / 删除">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m4 16-.8 4.8L8 20 19 9a2.1 2.1 0 0 0-3-3L4 16Z" stroke-linejoin="round"/></svg>
          </button>
          <button class="row-btn" data-act="add-site" title="添加网站">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
          </button>
        </div>
      </div>
      <div class="sites">${cat.items.map((s) => siteHTML(cat.id, s)).join("")}</div>
      <button class="cat-add" data-act="add-site">+ 添加网站</button>
    </section>`;
  }

  function renderCategories() {
    catMount.innerHTML = state.categories.map(categoryHTML).join("");
    if (document.body.classList.contains("editing")) {
      catMount.querySelectorAll(".site").forEach((s) => s.setAttribute("draggable", "true"));
    }
    document.getElementById("statSites").textContent = state.categories.reduce((n, c) => n + c.items.length, 0);
    document.getElementById("statCats").textContent = state.categories.length;
    applySearchFilter();
  }

  /* ── search ──────────────────────────────────────────── */
  const searchInput = document.getElementById("search");
  const engineLabel = document.getElementById("engineLabel");
  const engineBtn = document.getElementById("engineBtn");

  function currentEngine() {
    return ENGINES.find((e) => e.id === state.engine) || ENGINES[0];
  }
  function renderEngine() {
    engineLabel.textContent = currentEngine().label;
    searchInput.placeholder = `搜索网站，或输入关键词用${currentEngine().label}搜索`;
  }
  engineBtn.addEventListener("click", () => {
    const i = ENGINES.findIndex((e) => e.id === state.engine);
    state.engine = ENGINES[(i + 1) % ENGINES.length].id;
    renderEngine();
    save();
    searchInput.focus();
  });

  function matchSite(text, q) {
    if (!q) return true;
    if (text.includes(q)) return true;
    return q.length >= 2 && !!fuzzyIndexes(text, q);
  }
  function applySearchFilter() {
    const q = searchInput.value.trim().toLowerCase();
    let total = 0;
    document.querySelectorAll("#catMount .cat").forEach((card) => {
      let shown = 0;
      card.querySelectorAll(".site").forEach((row) => {
        const hit = !q || matchSite(row.dataset.search || "", q);
        row.classList.toggle("hidden", !hit);
        if (hit) {
          const nameEl = row.querySelector(".name");
          if (nameEl) nameEl.innerHTML = highlightText(row.dataset.title || "", q);
          shown++;
        }
      });
      total += shown;
      card.classList.toggle("empty", !!q && shown === 0);
    });
    document.getElementById("noResults").classList.toggle("hidden", !q || total > 0);
  }
  searchInput.addEventListener("input", applySearchFilter);

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { searchInput.value = ""; applySearchFilter(); searchInput.blur(); return; }
    if (e.key !== "Enter") return;
    const raw = searchInput.value.trim();
    if (!raw) return;
    const parts = raw.split(/\s+/);
    const first = parts[0].toLowerCase();
    const eng = ENGINES.find((x) => x.aliases.includes(first));
    let target;
    if (eng && parts.length > 1) {
      target = eng.url + encodeURIComponent(raw.slice(parts[0].length).trim());
    } else if (looksLikeUrl(raw)) {
      target = safeUrl(raw) || currentEngine().url + encodeURIComponent(raw);
    } else {
      target = currentEngine().url + encodeURIComponent(raw);
    }
    window.open(target, "_blank", "noopener");
  });

  /* ── hit tracking / recent ───────────────────────────── */
  function recordHit(url) {
    const h = state.hits[url] || { count: 0, last: 0 };
    h.count += 1;
    h.last = Date.now();
    state.hits[url] = h;
    save();
    renderRecent();
  }

  function allSites() {
    const out = [];
    for (const c of state.categories) for (const s of c.items) out.push({ cat: c.name, site: s });
    return out;
  }

  function renderRecent() {
    const rows = allSites()
      .map((x) => ({ ...x, hit: state.hits[x.site.url] || { count: 0, last: 0 } }))
      .filter((x) => x.hit.count > 0)
      .sort((a, b) => b.hit.count - a.hit.count || b.hit.last - a.hit.last)
      .slice(0, 6);
    const mount = document.getElementById("recentList");
    if (!rows.length) {
      const picks = [];
      for (let depth = 0; picks.length < 6; depth++) {
        let any = false;
        for (const c of state.categories) {
          if (!c.items[depth]) continue;
          picks.push({ cat: c.name, site: c.items[depth] });
          any = true;
          if (picks.length === 6) break;
        }
        if (!any) break;
      }
      mount.innerHTML =
        '<div class="empty-note" style="grid-column:1/-1;padding:0 2px 6px">还没有打开记录，先试试这些：</div>' +
        picks
          .map(
            (r, i) => `<a class="recent-row" href="${esc(r.site.url)}" target="_blank" rel="noopener noreferrer" data-url="${esc(r.site.url)}">
              <span class="rank">${i + 1}</span>
              ${faviconHTML(r.site.url, r.site.title)}
              <span class="name">${esc(r.site.title)}</span>
              <span class="count">${esc(r.cat)}</span>
            </a>`
          )
          .join("");
      return;
    }
    mount.innerHTML = rows
      .map(
        (r, i) => `<a class="recent-row" href="${esc(r.site.url)}" target="_blank" rel="noopener noreferrer" data-url="${esc(r.site.url)}">
          <span class="rank">${i + 1}</span>
          ${faviconHTML(r.site.url, r.site.title)}
          <span class="name">${esc(r.site.title)}</span>
          <span class="count">${r.hit.count}</span>
        </a>`
      )
      .join("");
  }

  /* ── todos ───────────────────────────────────────────── */
  const todoForm = document.getElementById("todoForm");
  const todoInput = document.getElementById("todoInput");

  function renderTodos() {
    const mount = document.getElementById("todoList");
    const left = state.todos.filter((t) => !t.done).length;
    document.getElementById("todoCount").textContent = state.todos.length ? `${left} / ${state.todos.length}` : "0";
    document.getElementById("statTodos").textContent = left;
    if (!state.todos.length) {
      mount.innerHTML = '<div class="empty-note">没有待办，添加一条试试。</div>';
      return;
    }
    mount.innerHTML = state.todos
      .map(
        (t) => `<div class="todo-item ${t.done ? "done" : ""}" data-id="${t.id}" draggable="true">
          <button class="todo-check" data-act="toggle-todo" title="${t.done ? "标记为未完成" : "完成"}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m4 12 5 5L20 6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button class="todo-prio${t.priority ? " p" + t.priority : ""}" data-act="prio-todo" title="点击切换优先级"></button>
          <span class="todo-text">${esc(t.text)}</span>
          <button class="todo-del" data-act="del-todo" title="删除">×</button>
        </div>`
      )
      .join("");
  }

  const todoListEl = document.getElementById("todoList");
  let todoDragId = null;
  todoListEl.addEventListener("dragstart", (e) => {
    const item = e.target.closest(".todo-item");
    if (!item) return;
    todoDragId = item.dataset.id;
    item.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", todoDragId); } catch { /* ignore */ }
  });
  todoListEl.addEventListener("dragend", () => {
    todoDragId = null;
    todoListEl.querySelectorAll(".dragging,.drop-before").forEach((el) => el.classList.remove("dragging", "drop-before"));
  });
  todoListEl.addEventListener("dragover", (e) => {
    if (!todoDragId) return;
    e.preventDefault();
    todoListEl.querySelectorAll(".drop-before").forEach((el) => el.classList.remove("drop-before"));
    const rows = [...todoListEl.querySelectorAll(".todo-item:not(.dragging)")];
    const after = rows.find((r) => {
      const b = r.getBoundingClientRect();
      return e.clientY < b.top + b.height / 2;
    });
    if (after) after.classList.add("drop-before");
  });
  todoListEl.addEventListener("drop", (e) => {
    if (!todoDragId) return;
    e.preventDefault();
    const target = todoListEl.querySelector(".drop-before");
    const beforeId = target ? target.dataset.id : null;
    const from = state.todos.findIndex((x) => x.id === todoDragId);
    if (from < 0) return;
    const [item] = state.todos.splice(from, 1);
    const at = beforeId ? state.todos.findIndex((x) => x.id === beforeId) : -1;
    if (at < 0) state.todos.push(item);
    else state.todos.splice(at, 0, item);
    todoDragId = null;
    renderTodos();
    save();
  });

  todoForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = todoInput.value.trim();
    if (!text) return;
    state.todos.unshift({ id: uid(), text, done: false, priority: 0 });
    todoInput.value = "";
    renderTodos();
    save();
  });

  /* ── notes ───────────────────────────────────────────── */
  const noteEl = document.getElementById("note");
  const savedHint = document.getElementById("savedHint");
  noteEl.value = state.note;
  let noteTimer = null;
  noteEl.addEventListener("input", () => {
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      state.note = noteEl.value;
      save();
      savedHint.classList.add("show");
      setTimeout(() => savedHint.classList.remove("show"), 1200);
    }, 400);
  });

  /* ── weather ─────────────────────────────────────────── */
  const WICONS = {
    sun: '<circle cx="16" cy="16" r="6"/><path d="M16 4v2M16 26v2M4 16h2M26 16h2M7.5 7.5l1.4 1.4M23.1 23.1l1.4 1.4M7.5 24.5l1.4-1.4M23.1 8.9l1.4-1.4" stroke-linecap="round"/>',
    cloud: '<path d="M11 22h11a4 4 0 0 0 .6-7.95A6.5 6.5 0 0 0 10 12.5 4.8 4.8 0 0 0 11 22Z" stroke-linejoin="round"/>',
    partly: '<circle cx="12" cy="12" r="3.6"/><path d="M12 4v1.6M4 12h1.6M5.6 5.6 6.8 6.8M18.4 5.6l-1.2 1.2" stroke-linecap="round"/><path d="M15 23h8a3.4 3.4 0 0 0 .4-6.8A5.4 5.4 0 0 0 13.6 15 4 4 0 0 0 15 23Z" stroke-linejoin="round"/>',
    rain: '<path d="M11 16h10a4 4 0 0 0 .6-7.95A6.4 6.4 0 0 0 9.8 6.6 4.7 4.7 0 0 0 11 16Z" stroke-linejoin="round"/><path d="M12 20l-1.5 3M17 20l-1.5 3M22 20l-1.5 3" stroke-linecap="round"/>',
    snow: '<path d="M11 15h11a4 4 0 0 0 .6-7.95A6.5 6.5 0 0 0 10 11.5 4.6 4.6 0 0 0 11 15Z" stroke-linejoin="round"/><path d="M11 20h.01M15 22h.01M19 20h.01M13 24h.01M17 24h.01" stroke-linecap="round" stroke-width="2.4"/>',
    storm: '<path d="M11 14h10a4 4 0 0 0 .6-7.95A6.4 6.4 0 0 0 9.8 4.6 4.7 4.7 0 0 0 11 14Z" stroke-linejoin="round"/><path d="m15 17-3 5h5l-2 4" stroke-linecap="round" stroke-linejoin="round"/>',
    fog: '<path d="M6 14h20M4 19h18M8 24h16" stroke-linecap="round"/>',
  };
  const WCODE = [
    [0, "晴", "sun"], [1, "大致晴", "partly"], [2, "多云", "partly"], [3, "阴", "cloud"],
    [45, "有雾", "fog"], [48, "雾凇", "fog"],
    [51, "小毛雨", "rain"], [53, "毛毛雨", "rain"], [55, "浓毛雨", "rain"],
    [56, "冻毛雨", "rain"], [57, "冻毛雨", "rain"],
    [61, "小雨", "rain"], [63, "中雨", "rain"], [65, "大雨", "rain"],
    [66, "冻雨", "rain"], [67, "冻雨", "rain"],
    [71, "小雪", "snow"], [73, "中雪", "snow"], [75, "大雪", "snow"], [77, "雪粒", "snow"],
    [80, "阵雨", "rain"], [81, "阵雨", "rain"], [82, "强阵雨", "rain"],
    [85, "阵雪", "snow"], [86, "强阵雪", "snow"],
    [95, "雷暴", "storm"], [96, "雷暴冰雹", "storm"], [99, "强雷暴冰雹", "storm"],
  ];
  function weatherInfo(code) {
    const hit = WCODE.find(([c]) => c === code);
    return hit ? { label: hit[1], icon: hit[2] } : { label: "未知", icon: "cloud" };
  }

  const weatherBody = document.getElementById("weatherBody");
  const weatherCity = document.getElementById("weatherCity");
  let weatherLoading = false;

  async function loadWeather(force) {
    if (weatherLoading) return;
    weatherLoading = true;
    const city = state.city || "北京";
    weatherCity.textContent = city;
    const cacheKey = "bento-weather-v2:" + city;
    if (!force) {
      try {
        const cached = JSON.parse(store.getItem(cacheKey) || "null");
        if (cached && Date.now() - cached.at < 30 * 60 * 1000) {
          paintWeather(cached.data, city);
          weatherLoading = false;
          return;
        }
      } catch { /* ignore */ }
    }
    try {
      const geoRes = await fetchTimeout(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh&format=json`);
      const geo = await geoRes.json();
      const place = geo && geo.results && geo.results[0];
      if (!place) throw new Error("city");
      const wRes = await fetchTimeout(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
          `&current=temperature_2m,weather_code,relative_humidity_2m&hourly=temperature_2m,weather_code` +
          `&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`
      );
      const w = await wRes.json();
      const hourly = [];
      const times = (w.hourly && w.hourly.time) || [];
      const nowMs = Date.now();
      for (let i = 0; i < times.length && hourly.length < 6; i++) {
        const t = new Date(times[i]).getTime();
        if (t >= nowMs - 30 * 60 * 1000) {
          hourly.push({
            label: `${new Date(times[i]).getHours()}时`,
            temp: Math.round(w.hourly.temperature_2m[i]),
            code: w.hourly.weather_code[i],
          });
        }
      }
      const data = {
        temp: Math.round(w.current.temperature_2m),
        code: w.current.weather_code,
        humidity: w.current.relative_humidity_2m,
        max: Math.round(w.daily.temperature_2m_max[0]),
        min: Math.round(w.daily.temperature_2m_min[0]),
        hourly,
      };
      try { store.setItem(cacheKey, JSON.stringify({ at: Date.now(), data })); } catch { /* ignore */ }
      paintWeather(data, place.name || city);
    } catch {
      weatherBody.innerHTML = `<div class="empty-note">天气加载失败，检查网络后<button id="weatherRetry" style="color:var(--accent)">重试</button></div>`;
      const retry = document.getElementById("weatherRetry");
      if (retry) retry.addEventListener("click", () => loadWeather(true));
    } finally {
      weatherLoading = false;
    }
  }

  function paintWeather(d, name) {
    const info = weatherInfo(d.code);
    const hours = Array.isArray(d.hourly) ? d.hourly : [];
    const hoursHtml = hours.length
      ? `<div class="weather-hours">${hours
          .map((h) => {
            const hi = weatherInfo(h.code).icon;
            return `<div class="weather-hour"><span>${esc(h.label)}</span><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6">${WICONS[hi] || WICONS.cloud}</svg><b>${h.temp}°</b></div>`;
          })
          .join("")}</div>`
      : "";
    weatherCity.textContent = name;
    weatherBody.innerHTML = `
      <div class="weather-main">
        <svg class="weather-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6">${WICONS[info.icon] || WICONS.cloud}</svg>
        <div>
          <div class="weather-temp">${d.temp}<sup>°C</sup></div>
          <div class="weather-desc">${esc(info.label)} · 湿度 ${d.humidity}%</div>
        </div>
      </div>
      ${hoursHtml}
      <div class="weather-foot"><span>最高 ${d.max}° · 最低 ${d.min}°</span><span>${esc(name)}</span></div>`;
  }

  document.getElementById("weatherRefresh").addEventListener("click", () => loadWeather(true));

  /* ── dialogs / CRUD ──────────────────────────────────── */
  const siteDlg = document.getElementById("siteDlg");
  const catDlg = document.getElementById("catDlg");
  const menuDlg = document.getElementById("menuDlg");
  const siteForm = document.getElementById("siteForm");
  const catForm = document.getElementById("catForm");
  let editingSite = null; // {catId, siteId}
  let editingCat = null; // catId

  function fillCategorySelect(selected) {
    const sel = document.getElementById("fCat");
    sel.innerHTML = state.categories.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
    if (selected) sel.value = selected;
  }

  function openSiteDialog(catId, site) {
    editingSite = site ? { catId, siteId: site.id } : null;
    document.getElementById("siteDlgTitle").textContent = site ? "编辑网站" : "添加网站";
    document.getElementById("fTitle").value = site ? site.title : "";
    document.getElementById("fUrl").value = site ? site.url : "";
    fillCategorySelect(catId);
    siteDlg.showModal();
    setTimeout(() => document.getElementById("fTitle").focus(), 30);
  }

  siteForm.addEventListener("submit", (e) => {
    if (e.submitter && e.submitter.value === "cancel") return;
    e.preventDefault();
    const title = document.getElementById("fTitle").value.trim();
    const url = safeUrl(document.getElementById("fUrl").value);
    const catId = document.getElementById("fCat").value;
    if (!title) { toast("请填写名称"); return; }
    if (!url) { toast("网址格式不正确"); return; }
    const cat = state.categories.find((c) => c.id === catId);
    if (!cat) return;
    const isOwn = (c, i) => editingSite && c.id === editingSite.catId && i.id === editingSite.siteId;
    const dupCat = state.categories.find((c) => c.items.some((i) => normKey(i.url) === normKey(url) && !isOwn(c, i)));
    if (dupCat && !confirm(`链接已存在于「${dupCat.name}」，仍要保存？`)) return;
    if (editingSite) {
      const from = state.categories.find((c) => c.id === editingSite.catId);
      const site = from && from.items.find((i) => i.id === editingSite.siteId);
      if (site) {
        site.title = title;
        site.url = url;
        if (from.id !== catId) {
          from.items = from.items.filter((i) => i.id !== site.id);
          cat.items.push(site);
        }
      }
    } else {
      cat.items.push({ id: uid(), title, url });
    }
    siteDlg.close();
    renderCategories();
    renderRecent();
    save();
    toast(editingSite ? "已保存" : "已添加");
  });

  document.getElementById("fetchTitleBtn").addEventListener("click", async () => {
    const url = safeUrl(document.getElementById("fUrl").value);
    const btn = document.getElementById("fetchTitleBtn");
    if (!url) { toast("先填写正确的网址"); return; }
    btn.disabled = true;
    btn.textContent = "获取中…";
    try {
      const res = await fetchTimeout(`https://api.microlink.io/?url=${encodeURIComponent(url)}`, { headers: { Accept: "application/json" } }, 9000);
      const j = await res.json();
      const t = j && j.data && j.data.title;
      if (!t) throw new Error("no title");
      document.getElementById("fTitle").value = String(t).slice(0, 60);
      toast("已获取标题");
    } catch {
      document.getElementById("fTitle").value = document.getElementById("fTitle").value.trim() || hostOf(url);
      toast("获取失败，已用域名代替");
    } finally {
      btn.disabled = false;
      btn.textContent = "抓标题";
    }
  });

  function openCatDialog(cat) {
    editingCat = cat ? cat.id : null;
    document.getElementById("catDlgTitle").textContent = cat ? "编辑分类" : "新建分类";
    document.getElementById("fCatName").value = cat ? cat.name : "";
    document.getElementById("catDeleteBtn").style.display = cat ? "" : "none";
    catDlg.showModal();
    setTimeout(() => document.getElementById("fCatName").focus(), 30);
  }

  catForm.addEventListener("submit", (e) => {
    if (e.submitter && e.submitter.value === "cancel") return;
    e.preventDefault();
    const name = document.getElementById("fCatName").value.trim();
    if (!name) { toast("请填写分类名称"); return; }
    if (editingCat) {
      const cat = state.categories.find((c) => c.id === editingCat);
      if (cat) cat.name = name;
    } else {
      state.categories.push({ id: uid(), name, items: [] });
    }
    catDlg.close();
    renderCategories();
    save();
  });

  document.getElementById("catDeleteBtn").addEventListener("click", () => {
    const cat = state.categories.find((c) => c.id === editingCat);
    if (!cat) return;
    if (!confirm(`删除分类「${cat.name}」及其中的 ${cat.items.length} 个网站？`)) return;
    state.categories = state.categories.filter((c) => c.id !== cat.id);
    catDlg.close();
    renderCategories();
    renderRecent();
    save();
    toast("分类已删除");
  });

  /* ── edit mode ───────────────────────────────────────── */
  const editBtn = document.getElementById("editBtn");
  const addCatBtn = document.getElementById("addCatBtn");
  function setEditing(on) {
    document.body.classList.toggle("editing", on);
    editBtn.classList.toggle("on", on);
    addCatBtn.classList.toggle("hidden", !on);
    document.querySelectorAll(".site").forEach((s) => s.setAttribute("draggable", on ? "true" : "false"));
    if (!on) document.querySelectorAll(".site").forEach((s) => s.classList.remove("drop-before", "dragging"));
  }
  editBtn.addEventListener("click", () => setEditing(!document.body.classList.contains("editing")));
  addCatBtn.addEventListener("click", () => openCatDialog(null));

  /* ── event delegation ────────────────────────────────── */
  document.addEventListener("click", (e) => {
    const actEl = e.target.closest("[data-act]");
    if (actEl) {
      const act = actEl.dataset.act;
      const catCard = actEl.closest(".cat");
      const siteRow = actEl.closest(".site");
      const catId = catCard ? catCard.dataset.cat : null;
      if (act === "add-site" && catId) { openSiteDialog(catId, null); return; }
      if (act === "size-cat" && catId) {
        const cat = state.categories.find((c) => c.id === catId);
        if (cat) {
          const cur = cat.size || (cat.items.length >= 5 ? 4 : 3);
          cat.size = cur === 3 ? 4 : cur === 4 ? 6 : 3;
          renderCategories();
          save();
          toast(`卡片宽度：${cat.size}/12`);
        }
        return;
      }
      if (act === "edit-cat" && catId) { openCatDialog(state.categories.find((c) => c.id === catId)); return; }
      if (act === "edit-site" && siteRow) {
        const cat = state.categories.find((c) => c.id === catId);
        const site = cat && cat.items.find((i) => i.id === siteRow.dataset.id);
        if (site) openSiteDialog(catId, site);
        return;
      }
      if (act === "del-site" && siteRow) {
        const cat = state.categories.find((c) => c.id === catId);
        if (cat) {
          cat.items = cat.items.filter((i) => i.id !== siteRow.dataset.id);
          renderCategories();
          renderRecent();
          save();
          toast("已删除");
        }
        return;
      }
      if (act === "toggle-todo") {
        const item = actEl.closest(".todo-item");
        const t = state.todos.find((x) => x.id === item.dataset.id);
        if (t) { t.done = !t.done; renderTodos(); save(); }
        return;
      }
      if (act === "prio-todo") {
        const item = actEl.closest(".todo-item");
        const t = state.todos.find((x) => x.id === item.dataset.id);
        if (t) { t.priority = (t.priority + 1) % 3; renderTodos(); save(); }
        return;
      }
      if (act === "del-todo") {
        const item = actEl.closest(".todo-item");
        state.todos = state.todos.filter((x) => x.id !== item.dataset.id);
        renderTodos();
        save();
        return;
      }
    }
    const link = e.target.closest("a.site-main, a.recent-row");
    if (link && link.dataset.url) recordHit(link.dataset.url);
  });

  /* ── drag & drop ─────────────────────────────────────── */
  let dragInfo = null;
  catMount.addEventListener("dragstart", (e) => {
    const row = e.target.closest(".site");
    if (!row || !document.body.classList.contains("editing")) { e.preventDefault(); return; }
    dragInfo = { catId: row.dataset.cat, siteId: row.dataset.id };
    row.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", row.dataset.id); } catch { /* ignore */ }
  });
  catMount.addEventListener("dragend", () => {
    dragInfo = null;
    catMount.querySelectorAll(".dragging,.drop-before").forEach((el) => el.classList.remove("dragging", "drop-before"));
    catMount.querySelectorAll(".drop-end").forEach((el) => el.classList.remove("drop-end"));
  });
  catMount.addEventListener("dragover", (e) => {
    if (!dragInfo) return;
    const list = e.target.closest(".sites");
    if (!list) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    catMount.querySelectorAll(".drop-before,.drop-end").forEach((el) => el.classList.remove("drop-before", "drop-end"));
    const rows = [...list.querySelectorAll(".site:not(.dragging)")];
    const after = rows.find((r) => {
      const box = r.getBoundingClientRect();
      return e.clientY < box.top + box.height / 2;
    });
    if (after) after.classList.add("drop-before");
    else list.classList.add("drop-end");
  });
  catMount.addEventListener("drop", (e) => {
    if (!dragInfo) return;
    const list = e.target.closest(".sites");
    if (!list) return;
    e.preventDefault();
    const catCard = list.closest(".cat");
    const toCatId = catCard.dataset.cat;
    const marker = list.querySelector(".drop-before");
    const beforeId = marker ? marker.dataset.id : null;

    const from = state.categories.find((c) => c.id === dragInfo.catId);
    const to = state.categories.find((c) => c.id === toCatId);
    if (!from || !to) return;
    const idx = from.items.findIndex((i) => i.id === dragInfo.siteId);
    if (idx < 0) return;
    const [item] = from.items.splice(idx, 1);
    const at = beforeId ? to.items.findIndex((i) => i.id === beforeId) : -1;
    if (at < 0) to.items.push(item);
    else to.items.splice(at, 0, item);
    dragInfo = null;
    renderCategories();
    save();
  });

  /* ── import / export ─────────────────────────────────── */
  function folderNameFor(dl) {
    const prev = dl.previousElementSibling;
    if (prev) {
      if (prev.tagName === "H3") return prev.textContent.trim();
      if (prev.tagName === "DT") {
        const h = prev.querySelector(":scope > H3");
        if (h) return h.textContent.trim();
      }
    }
    if (dl.parentElement && dl.parentElement.tagName === "DT") {
      const h = dl.parentElement.querySelector(":scope > H3");
      if (h) return h.textContent.trim();
    }
    return "";
  }

  function importBookmarkHTML(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const anchors = [...doc.querySelectorAll("a[href]")];
    if (!anchors.length) { toast("没有找到书签"); return; }
    const mapped = new Map();
    let skipped = 0;
    for (const a of anchors) {
      const url = safeUrl(a.getAttribute("href"));
      if (!url) { skipped++; continue; }
      const path = [];
      let el = a;
      while (el) {
        if (el.tagName === "DL") {
          const name = folderNameFor(el);
          if (name) path.unshift(name);
        }
        el = el.parentElement;
      }
      const clean = path.filter((p) => !/^(书签栏|Bookmarks bar|Bookmarks Toolbar|其他书签|Other bookmarks|收藏夹栏)$/i.test(p));
      const folder = (clean[clean.length - 1] || "导入").slice(0, 20);
      if (!mapped.has(folder)) mapped.set(folder, []);
      mapped.get(folder).push({ title: (a.textContent || "").trim() || hostOf(url), url });
    }

    let added = 0;
    let dup = 0;
    for (const [folder, items] of mapped) {
      let cat = state.categories.find((c) => c.name.toLowerCase() === folder.toLowerCase());
      if (!cat) {
        cat = { id: uid(), name: folder, items: [] };
        state.categories.push(cat);
      }
      const seen = new Set(cat.items.map((i) => i.url));
      for (const item of items) {
        if (seen.has(item.url)) { dup++; continue; }
        seen.add(item.url);
        cat.items.push({ id: uid(), title: item.title.slice(0, 80), url: item.url });
        added++;
      }
    }
    renderCategories();
    save();
    toast(`导入完成：新增 ${added} 个网站${dup ? `，跳过 ${dup} 个重复` : ""}${skipped ? `，忽略 ${skipped} 个无效链接` : ""}`);
  }

  document.getElementById("importBmBtn").addEventListener("click", () => document.getElementById("bmFile").click());
  document.getElementById("bmFile").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const text = await file.text();
    menuDlg.close();
    importBookmarkHTML(text);
  });

  document.getElementById("exportBtn").addEventListener("click", () => {
    const payload = { ...state, exportedAt: new Date().toISOString() };
    download(`bento-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2));
    toast("已导出 JSON 备份");
  });

  document.getElementById("importJsonBtn").addEventListener("click", () => document.getElementById("jsonFile").click());
  document.getElementById("jsonFile").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!confirm("导入会替换当前所有数据，确定继续？")) return;
    try {
      const data = JSON.parse(await file.text());
      state = normalizeState(data);
      refreshAll();
      loadWeather(true);
      save();
      menuDlg.close();
      toast("已导入备份");
    } catch {
      toast("文件不是有效的备份");
    }
  });

  document.getElementById("resetBtn").addEventListener("click", () => {
    if (!confirm("确定清空所有收藏、待办和便签？此操作不可撤销。")) return;
    store.removeItem(KEY);
    state = normalizeState(SEED);
    refreshAll();
    save();
    menuDlg.close();
    toast("已恢复初始数据");
  });

  document.getElementById("cityInput").value = state.city;
  document.getElementById("citySave").addEventListener("click", () => {
    const city = document.getElementById("cityInput").value.trim();
    if (!city) return;
    state.city = city;
    save();
    loadWeather(true);
    menuDlg.close();
    toast(`天气城市已切换到 ${city}`);
  });

  document.getElementById("nameSave").addEventListener("click", () => {
    const name = document.getElementById("nameInput").value.trim();
    if (!name) return;
    state.name = name.slice(0, 16);
    save();
    tick();
    menuDlg.close();
    toast("称呼已更新");
  });
  document.getElementById("menuClose").addEventListener("click", () => menuDlg.close());

  /* ── context menu ────────────────────────────────────── */
  const ctxMenu = document.getElementById("ctxMenu");
  let ctxTarget = null;
  function hideCtx() {
    ctxMenu.classList.add("hidden");
    ctxTarget = null;
  }
  function showCtx(x, y, catId, siteId) {
    const cat = state.categories.find((c) => c.id === catId);
    const site = cat && cat.items.find((i) => i.id === siteId);
    if (!site) return;
    ctxTarget = { catId, siteId };
    ctxMenu.innerHTML = `
      <button data-ctx="open">打开链接</button>
      <button data-ctx="edit">编辑</button>
      <button data-ctx="pin">${site.pinned ? "取消置顶" : "置顶"}</button>
      <button data-ctx="copy">复制链接</button>
      <div class="sep"></div>
      <button data-ctx="del" class="danger">删除</button>`;
    ctxMenu.classList.remove("hidden");
    const rect = ctxMenu.getBoundingClientRect();
    ctxMenu.style.left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8)) + "px";
    ctxMenu.style.top = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8)) + "px";
  }
  document.addEventListener("contextmenu", (e) => {
    const row = e.target.closest(".site");
    if (!row) return;
    e.preventDefault();
    showCtx(e.clientX, e.clientY, row.dataset.cat, row.dataset.id);
  });
  ctxMenu.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-ctx]");
    if (!btn || !ctxTarget) return;
    const { catId, siteId } = ctxTarget;
    const cat = state.categories.find((c) => c.id === catId);
    const site = cat && cat.items.find((i) => i.id === siteId);
    const act = btn.dataset.ctx;
    hideCtx();
    if (!cat || !site) return;
    if (act === "open") {
      recordHit(site.url);
      window.open(site.url, "_blank", "noopener");
    } else if (act === "edit") {
      openSiteDialog(catId, site);
    } else if (act === "pin") {
      site.pinned = !site.pinned;
      cat.items = [...cat.items.filter((i) => i.pinned), ...cat.items.filter((i) => !i.pinned)];
      renderCategories();
      save();
      toast(site.pinned ? "已置顶" : "已取消置顶");
    } else if (act === "copy") {
      const ok = await copyText(site.url);
      toast(ok ? "已复制链接" : "复制失败");
    } else if (act === "del") {
      cat.items = cat.items.filter((i) => i.id !== siteId);
      renderCategories();
      renderRecent();
      save();
      toast("已删除");
    }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest("#ctxMenu")) hideCtx(); });
  document.addEventListener("scroll", hideCtx, true);

  /* ── appearance settings ─────────────────────────────── */
  function renderAccentRow(row) {
    const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    row.innerHTML = ACCENT_IDS.map((id) => {
      const a = ACCENTS[id];
      return `<button class="accent-dot${state.accent === id ? " on" : ""}" data-accent="${id}" title="${esc(a.name)}" style="background:${a[theme]}"></button>`;
    }).join("");
  }
  document.getElementById("accentRow").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-accent]");
    if (!btn) return;
    state.accent = btn.dataset.accent;
    applyAccent();
    renderAccentRow(document.getElementById("accentRow"));
    save();
  });
  function renderDensitySeg() {
    document.querySelectorAll("#densitySeg button").forEach((b) => b.classList.toggle("on", b.dataset.density === state.density));
  }
  document.getElementById("densitySeg").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-density]");
    if (!btn) return;
    state.density = btn.dataset.density;
    applyDensity();
    renderDensitySeg();
    save();
  });
  function renderWallpaperSeg() {
    document.querySelectorAll("#wallpaperSeg button").forEach((b) => b.classList.toggle("on", b.dataset.wp === (state.wallpaper || "aurora")));
    document.getElementById("wpUrlRow").classList.toggle("hidden", state.wallpaper !== "custom");
  }
  document.getElementById("wallpaperSeg").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-wp]");
    if (!btn) return;
    state.wallpaper = btn.dataset.wp;
    applyWallpaper();
    renderWallpaperSeg();
    save();
  });
  document.getElementById("wpUrlSave").addEventListener("click", () => {
    const v = document.getElementById("wpUrlInput").value.trim();
    if (!v) { toast("请输入图片地址"); return; }
    state.wallpaperUrl = v;
    state.wallpaper = "custom";
    applyWallpaper();
    renderWallpaperSeg();
    save();
    toast("壁纸已应用");
  });

  /* ── pomodoro ────────────────────────────────────────── */
  const pomo = { mode: "focus", total: 25 * 60, left: 25 * 60, running: false, timer: null };
  function renderPomo() {
    const mm = String(Math.floor(pomo.left / 60)).padStart(2, "0");
    const ss = String(pomo.left % 60).padStart(2, "0");
    document.getElementById("pomoTime").textContent = `${mm}:${ss}`;
    document.getElementById("pomoMode").textContent = pomo.mode === "focus" ? "专注 25 分钟" : "休息 5 分钟";
    document.getElementById("pomoBar").style.width = `${Math.round(((pomo.total - pomo.left) / pomo.total) * 100)}%`;
    document.getElementById("pomoToggle").textContent = pomo.running ? "暂停" : pomo.left < pomo.total ? "继续" : "开始";
    document.getElementById("pomoSwitch").textContent = pomo.mode === "focus" ? "休息 5 分钟" : "开始专注";
    document.getElementById("pomoCard").classList.toggle("running", pomo.running);
  }
  function pomoStop() {
    clearInterval(pomo.timer);
    pomo.timer = null;
    pomo.running = false;
  }
  function pomoBeep() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = 880;
      g.gain.value = 0.08;
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.35);
      setTimeout(() => ctx.close(), 800);
    } catch { /* ignore */ }
  }
  function togglePomodoro() {
    if (pomo.running) {
      pomoStop();
      renderPomo();
      return;
    }
    if (pomo.left <= 0) pomo.left = pomo.total;
    pomo.running = true;
    pomo.timer = setInterval(() => {
      pomo.left -= 1;
      if (pomo.left <= 0) {
        pomo.left = 0;
        pomoStop();
        pomoBeep();
        toast(pomo.mode === "focus" ? "专注结束，休息一下" : "休息结束");
      }
      renderPomo();
    }, 1000);
    renderPomo();
  }
  function resetPomodoro() {
    pomoStop();
    pomo.left = pomo.total;
    renderPomo();
  }
  function switchPomodoro() {
    pomoStop();
    pomo.mode = pomo.mode === "focus" ? "break" : "focus";
    pomo.total = pomo.mode === "focus" ? 25 * 60 : 5 * 60;
    pomo.left = pomo.total;
    renderPomo();
  }
  document.getElementById("pomoToggle").addEventListener("click", togglePomodoro);
  document.getElementById("pomoReset").addEventListener("click", resetPomodoro);
  document.getElementById("pomoSwitch").addEventListener("click", switchPomodoro);
  renderPomo();

  /* ── toolbox ─────────────────────────────────────────── */
  const toolTabs = document.getElementById("toolTabs");
  toolTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tool]");
    if (!btn) return;
    toolTabs.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === btn));
    document.querySelectorAll(".tool-pane").forEach((p) => p.classList.toggle("hidden", p.dataset.pane !== btn.dataset.tool));
  });
  function calcEval() {
    const raw = document.getElementById("calcInput").value.trim();
    const out = document.getElementById("calcResult");
    if (!raw) { out.textContent = "= 0"; return; }
    const expr = raw.replace(/[×xX]/g, "*").replace(/÷/g, "/").replace(/\^/g, "**").replace(/，/g, ",");
    if (!/^[0-9+\-*/().,%\s]+$/.test(expr)) { out.textContent = "不支持的表达式"; return; }
    try {
      const val = Function(`"use strict"; return (${expr})`)();
      if (typeof val !== "number" || !isFinite(val)) throw new Error("nan");
      out.textContent = "= " + Number(val.toPrecision(12));
    } catch {
      out.textContent = "算式有误";
    }
  }
  document.getElementById("calcInput").addEventListener("input", calcEval);
  document.getElementById("calcInput").addEventListener("keydown", (e) => { if (e.key === "Enter") calcEval(); });
  document.getElementById("jsonFormat").addEventListener("click", () => {
    const el = document.getElementById("jsonInput");
    const msg = document.getElementById("jsonMsg");
    try { el.value = JSON.stringify(JSON.parse(el.value), null, 2); msg.textContent = "已格式化"; msg.className = "tool-msg ok"; }
    catch { msg.textContent = "JSON 无效"; msg.className = "tool-msg err"; }
  });
  document.getElementById("jsonMinify").addEventListener("click", () => {
    const el = document.getElementById("jsonInput");
    const msg = document.getElementById("jsonMsg");
    try { el.value = JSON.stringify(JSON.parse(el.value)); msg.textContent = "已压缩"; msg.className = "tool-msg ok"; }
    catch { msg.textContent = "JSON 无效"; msg.className = "tool-msg err"; }
  });
  document.getElementById("jsonCopy").addEventListener("click", async () => {
    const ok = await copyText(document.getElementById("jsonInput").value);
    const msg = document.getElementById("jsonMsg");
    msg.textContent = ok ? "已复制" : "复制失败";
    msg.className = "tool-msg " + (ok ? "ok" : "err");
  });
  document.getElementById("b64Encode").addEventListener("click", () => {
    const el = document.getElementById("b64Input");
    const msg = document.getElementById("b64Msg");
    try { el.value = b64Encode(el.value); msg.textContent = "已编码"; msg.className = "tool-msg ok"; }
    catch { msg.textContent = "编码失败"; msg.className = "tool-msg err"; }
  });
  document.getElementById("b64Decode").addEventListener("click", () => {
    const el = document.getElementById("b64Input");
    const msg = document.getElementById("b64Msg");
    try { el.value = b64Decode(el.value); msg.textContent = "已解码"; msg.className = "tool-msg ok"; }
    catch { msg.textContent = "不是有效的 Base64"; msg.className = "tool-msg err"; }
  });
  document.getElementById("b64Copy").addEventListener("click", async () => {
    const ok = await copyText(document.getElementById("b64Input").value);
    const msg = document.getElementById("b64Msg");
    msg.textContent = ok ? "已复制" : "复制失败";
    msg.className = "tool-msg " + (ok ? "ok" : "err");
  });
  function fmtDateTime(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
  function tsConvert() {
    const raw = document.getElementById("tsInput").value.trim();
    const out = document.getElementById("tsResult");
    if (!raw) {
      out.textContent = `${fmtDateTime(Date.now())}  ·  ${Math.floor(Date.now() / 1000)}`;
      return;
    }
    let ms = NaN;
    if (/^\d{10}$/.test(raw)) ms = Number(raw) * 1000;
    else if (/^\d{13}$/.test(raw)) ms = Number(raw);
    else ms = Date.parse(raw.replace(/\//g, "-"));
    if (!isFinite(ms)) { out.textContent = "无法识别的时间格式"; return; }
    out.textContent = `${fmtDateTime(ms)}  ·  ${Math.floor(ms / 1000)}`;
  }
  document.getElementById("tsConvert").addEventListener("click", tsConvert);
  document.getElementById("tsInput").addEventListener("keydown", (e) => { if (e.key === "Enter") tsConvert(); });

  /* ── currency ────────────────────────────────────────── */
  const FX_KEY = "bento-fx-v1";
  async function loadFx(force) {
    const body = document.getElementById("fxBody");
    if (!force) {
      try {
        const cached = JSON.parse(store.getItem(FX_KEY) || "null");
        if (cached && Date.now() - cached.at < 60 * 60 * 1000) { paintFx(cached.rates); return; }
      } catch { /* ignore */ }
    }
    try {
      const res = await fetchTimeout("https://open.er-api.com/v6/latest/USD", {}, 12000);
      const j = await res.json();
      if (!j || !j.rates || !j.rates.CNY) throw new Error("bad");
      const rates = { CNY: j.rates.CNY, EUR: j.rates.EUR, JPY: j.rates.JPY, HKD: j.rates.HKD };
      try { store.setItem(FX_KEY, JSON.stringify({ at: Date.now(), rates })); } catch { /* ignore */ }
      paintFx(rates);
    } catch {
      body.innerHTML = '<div class="empty-note">汇率加载失败，<button id="fxRetry" style="color:var(--accent)">重试</button></div>';
      const retry = document.getElementById("fxRetry");
      if (retry) retry.addEventListener("click", () => loadFx(true));
    }
  }
  function paintFx(r) {
    const cny = r.CNY;
    const rows = [
      ["1 USD", `¥${cny.toFixed(3)}`],
      ["1 EUR", `¥${(cny / r.EUR).toFixed(3)}`],
      ["100 JPY", `¥${((cny / r.JPY) * 100).toFixed(2)}`],
      ["1 HKD", `¥${(cny / r.HKD).toFixed(3)}`],
    ];
    document.getElementById("fxBody").innerHTML = rows
      .map(([cur, val]) => `<div class="fx-row"><span class="cur">${cur}</span><span class="val">${val}</span></div>`)
      .join("");
  }
  document.getElementById("fxRefresh").addEventListener("click", () => loadFx(true));

  /* ── GitHub sync ─────────────────────────────────────── */
  const SYNC_TOKEN_KEY = "bento-sync-token";
  function syncMsg(text, cls) {
    const el = document.getElementById("syncMsg");
    el.textContent = text || "";
    el.className = "tool-msg" + (cls ? " " + cls : "");
  }
  function syncFields() {
    return {
      repo: document.getElementById("syncRepo").value.trim() || state.sync.repo,
      branch: document.getElementById("syncBranch").value.trim() || state.sync.branch || "main",
      path: document.getElementById("syncPath").value.trim().replace(/^\/+/, "") || state.sync.path || "bento-data.json",
      token: document.getElementById("syncToken").value.trim(),
    };
  }
  function saveSyncFields() {
    const f = syncFields();
    state.sync = { repo: f.repo, branch: f.branch, path: f.path };
    try { if (f.token) store.setItem(SYNC_TOKEN_KEY, f.token); } catch { /* ignore */ }
    save();
  }
  function syncHeaders(token) {
    const h = { Accept: "application/vnd.github+json" };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }
  async function syncPush() {
    const f = syncFields();
    if (!f.repo || !f.token) { syncMsg("需要仓库和 Token", "err"); toast("先填写仓库和 Token"); return; }
    if (!/^[\w.-]+\/[\w.-]+$/.test(f.repo)) { syncMsg("仓库格式应为 owner/repo", "err"); return; }
    saveSyncFields();
    syncMsg("上传中…");
    try {
      const api = `https://api.github.com/repos/${f.repo}/contents/${encodeURIComponent(f.path).replace(/%2F/g, "/")}`;
      let sha;
      const getRes = await fetch(`${api}?ref=${encodeURIComponent(f.branch)}`, { headers: syncHeaders(f.token) });
      if (getRes.ok) {
        const cur = await getRes.json();
        sha = cur.sha;
      } else if (getRes.status !== 404) {
        throw new Error((await getRes.json()).message || "读取失败");
      }
      const payload = { ...state, exportedAt: new Date().toISOString() };
      const body = {
        message: `chore: sync bento data ${new Date().toISOString().slice(0, 16)}`,
        content: b64Encode(JSON.stringify(payload, null, 2)),
        branch: f.branch,
      };
      if (sha) body.sha = sha;
      const putRes = await fetch(api, {
        method: "PUT",
        headers: { ...syncHeaders(f.token), "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const putJson = await putRes.json();
      if (!putRes.ok) throw new Error(putJson.message || "上传失败");
      syncMsg("已上传 " + new Date().toLocaleTimeString(), "ok");
      toast("已上传到 GitHub");
    } catch (err) {
      syncMsg(err.message || "上传失败", "err");
    }
  }
  document.getElementById("syncPush").addEventListener("click", syncPush);
  async function syncPull() {
    const f = syncFields();
    if (!f.repo) { syncMsg("需要仓库名", "err"); return; }
    saveSyncFields();
    syncMsg("拉取中…");
    try {
      const api = `https://api.github.com/repos/${f.repo}/contents/${encodeURIComponent(f.path).replace(/%2F/g, "/")}?ref=${encodeURIComponent(f.branch)}`;
      const res = await fetch(api, { headers: syncHeaders(f.token) });
      if (!res.ok) throw new Error((await res.json()).message || "拉取失败");
      const j = await res.json();
      const data = JSON.parse(b64Decode(j.content || ""));
      if (!confirm("拉取会替换当前所有数据，确定继续？")) { syncMsg("已取消"); return; }
      state = normalizeState(data);
      saveSyncFields();
      refreshAll();
      syncMsg("已拉取 " + new Date().toLocaleTimeString(), "ok");
      menuDlg.close();
      toast("已从 GitHub 拉取");
    } catch (err) {
      syncMsg(err.message || "拉取失败", "err");
    }
  }
  document.getElementById("syncPull").addEventListener("click", syncPull);

  /* ── reimport preset / refresh ───────────────────────── */
  function reloadPreset() {
    const preset = window.BENTO_PRESET;
    if (!preset || !Array.isArray(preset.categories)) { toast("没有找到预置书签"); return; }
    const existingKeys = new Set();
    for (const c of state.categories) for (const i of c.items) existingKeys.add(normKey(i.url));
    let added = 0;
    for (const pc of preset.categories) {
      if (!pc || !Array.isArray(pc.items)) continue;
      let cat = state.categories.find((c) => c.id === pc.id || c.name === pc.name);
      if (!cat) {
        cat = { id: pc.id || uid(), name: String(pc.name || "未分类").slice(0, 20), items: [] };
        state.categories.push(cat);
      }
      for (const raw of pc.items) {
        const url = safeUrl(raw && raw.url);
        if (!url || existingKeys.has(normKey(url))) continue;
        existingKeys.add(normKey(url));
        cat.items.push({ id: raw.id || uid(), title: String(raw.title || hostOf(url)).slice(0, 80), url });
        added++;
      }
    }
    renderCategories();
    save();
    toast(added ? `已新增 ${added} 个书签` : "没有新的书签需要导入");
  }
  document.getElementById("reloadPresetBtn").addEventListener("click", () => {
    menuDlg.close();
    reloadPreset();
  });

  function refreshAll() {
    noteEl.value = state.note;
    applyTheme();
    applyDensity();
    applyWallpaper();
    renderEngine();
    renderCategories();
    renderTodos();
    renderRecent();
    loadWeather(false);
    loadFx(false);
    renderAccentRow(document.getElementById("accentRow"));
    renderDensitySeg();
    renderWallpaperSeg();
    document.getElementById("syncRepo").value = state.sync.repo;
    document.getElementById("syncBranch").value = state.sync.branch;
    document.getElementById("syncPath").value = state.sync.path;
    document.getElementById("syncToken").value = store.getItem(SYNC_TOKEN_KEY) || "";
  }

  function openMenu() {
    document.getElementById("cityInput").value = state.city;
    document.getElementById("nameInput").value = state.name;
    document.getElementById("syncRepo").value = state.sync.repo;
    document.getElementById("syncBranch").value = state.sync.branch;
    document.getElementById("syncPath").value = state.sync.path;
    document.getElementById("syncToken").value = store.getItem(SYNC_TOKEN_KEY) || "";
    document.getElementById("wpUrlInput").value = state.wallpaperUrl || "";
    renderAccentRow(document.getElementById("accentRow"));
    renderDensitySeg();
    renderWallpaperSeg();
    syncMsg("");
    menuDlg.showModal();
  }
  document.getElementById("menuBtn").addEventListener("click", openMenu);

  /* ── command palette ─────────────────────────────────── */
  const cmdk = document.getElementById("cmdk");
  const cmdkInput = document.getElementById("cmdkInput");
  const cmdkList = document.getElementById("cmdkList");
  let cmdkResults = [];
  let cmdkActive = 0;
  const ACTION_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="5" width="16" height="14" rx="3"/><path d="m8 9.5 2 2-2 2M12.5 13.5H16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function actionList() {
    return [
      { kind: "action", title: "切换深浅色", meta: "外观", run: toggleTheme },
      { kind: "action", title: "切换紧凑 / 舒适密度", meta: "外观", run: toggleDensity },
      { kind: "action", title: "切换背景", meta: "外观", run: cycleWallpaper },
      { kind: "action", title: "切换编辑模式", meta: "操作", run: () => setEditing(!document.body.classList.contains("editing")) },
      { kind: "action", title: "添加网站", meta: "操作", run: () => openSiteDialog((state.categories[0] || {}).id, null) },
      { kind: "action", title: "新建分类", meta: "操作", run: () => openCatDialog(null) },
      { kind: "action", title: "聚焦顶部搜索框", meta: "操作", run: () => searchInput.focus() },
      { kind: "action", title: "导出 JSON 备份", meta: "数据", run: () => document.getElementById("exportBtn").click() },
      { kind: "action", title: "导入书签 HTML", meta: "数据", run: () => document.getElementById("bmFile").click() },
      { kind: "action", title: "重新导入书签预设", meta: "数据", run: reloadPreset },
      { kind: "action", title: "上传数据到 GitHub", meta: "同步", run: syncPush },
      { kind: "action", title: "从 GitHub 拉取数据", meta: "同步", run: syncPull },
      { kind: "action", title: "开始 / 暂停专注计时", meta: "工具", run: togglePomodoro },
      { kind: "action", title: "刷新天气与汇率", meta: "工具", run: () => { loadWeather(true); loadFx(true); } },
      { kind: "action", title: "打开设置", meta: "操作", run: openMenu },
    ];
  }
  function renderCmdk(qRaw) {
    const q = qRaw.trim().toLowerCase();
    const actions = actionList()
      .filter((a) => !q || matchSite((a.title + " " + a.meta).toLowerCase(), q))
      .slice(0, q ? 8 : 5);
    const sites = allSites()
      .map((x) => ({
        kind: "site",
        title: x.site.title,
        meta: x.cat,
        url: x.site.url,
        run: () => {
          recordHit(x.site.url);
          window.open(x.site.url, "_blank", "noopener");
        },
      }))
      .filter((s) => !q || matchSite((s.title + " " + s.meta + " " + hostOf(s.url)).toLowerCase(), q))
      .slice(0, q ? 14 : 6);
    if (q) {
      sites.sort((a, b) => (a.title.toLowerCase().includes(q) ? 0 : 1) - (b.title.toLowerCase().includes(q) ? 0 : 1));
    }
    cmdkResults = [...actions, ...sites];
    if (!cmdkResults.length) {
      cmdkList.innerHTML = '<div class="cmdk-empty">没有匹配的结果</div>';
      return;
    }
    cmdkActive = Math.min(cmdkActive, cmdkResults.length - 1);
    cmdkList.innerHTML = cmdkResults
      .map((r, i) => {
        const icon = r.kind === "site" ? faviconHTML(r.url, r.title) : ACTION_ICON;
        return `<div class="cmdk-item${i === cmdkActive ? " active" : ""}" data-i="${i}">
          <span class="cmdk-icon">${icon}</span>
          <span class="cmdk-name">${highlightText(r.title, q)}</span>
          ${r.kind === "action" ? '<span class="cmdk-kind">动作</span>' : ""}
          <span class="cmdk-meta">${esc(r.meta || "")}</span>
        </div>`;
      })
      .join("");
    const active = cmdkList.querySelector(".cmdk-item.active");
    if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest" });
  }
  function runCmdk(i) {
    const item = cmdkResults[i];
    if (!item) return;
    cmdk.close();
    setTimeout(() => item.run(), 0);
  }
  function openCmdk(prefill) {
    cmdkInput.value = prefill || "";
    cmdkActive = 0;
    renderCmdk(cmdkInput.value);
    cmdk.showModal();
    setTimeout(() => { cmdkInput.focus(); cmdkInput.select(); }, 30);
  }
  cmdkInput.addEventListener("input", () => { cmdkActive = 0; renderCmdk(cmdkInput.value); });
  cmdkInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      cmdkActive = Math.min(cmdkResults.length - 1, cmdkActive + 1);
      renderCmdk(cmdkInput.value);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      cmdkActive = Math.max(0, cmdkActive - 1);
      renderCmdk(cmdkInput.value);
    } else if (e.key === "Enter") {
      e.preventDefault();
      runCmdk(cmdkActive);
    }
  });
  cmdkList.addEventListener("mousemove", (e) => {
    const item = e.target.closest(".cmdk-item");
    if (!item) return;
    const i = Number(item.dataset.i);
    if (i !== cmdkActive) {
      cmdkActive = i;
      cmdkList.querySelectorAll(".cmdk-item").forEach((el) => el.classList.toggle("active", Number(el.dataset.i) === i));
    }
  });
  cmdkList.addEventListener("click", (e) => {
    const item = e.target.closest(".cmdk-item");
    if (item) runCmdk(Number(item.dataset.i));
  });
  document.getElementById("cmdkBtn").addEventListener("click", () => openCmdk(""));

  /* ── global shortcuts ────────────────────────────────── */
  document.addEventListener("keydown", (e) => {
    const meta = e.ctrlKey || e.metaKey;
    if (meta && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdk.open) {
        cmdkInput.focus();
        cmdkInput.select();
      } else {
        openCmdk("");
      }
      return;
    }
    if (meta && e.key.toLowerCase() === "e") {
      e.preventDefault();
      setEditing(!document.body.classList.contains("editing"));
      return;
    }
    if (e.key === "/" && document.activeElement !== searchInput && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
      e.preventDefault();
      searchInput.focus();
    }
    if (e.key === "Escape") {
      if (document.activeElement === searchInput) {
        searchInput.value = "";
        applySearchFilter();
        searchInput.blur();
      }
      document.querySelectorAll("dialog[open]").forEach((d) => d.close());
    }
  });

  /* ── first-run bookmark preset ───────────────────────── */
  function applyPresetBookmarks() {
    const preset = window.BENTO_PRESET;
    if (!preset || !Array.isArray(preset.categories)) return 0;
    const MARK = "bento-preset-applied";
    try { if (store.getItem(MARK)) return 0; } catch { /* ignore */ }
    if (state.categories.some((c) => String(c.id).startsWith("bm-"))) {
      try { store.setItem(MARK, "1"); } catch { /* ignore */ }
      return 0;
    }
    const SEED_IDS = new Set(["ai", "dev", "design", "learn", "life"]);
    const kept = state.categories.filter((c) => !SEED_IDS.has(c.id));
    const seen = new Set();
    const cats = [];
    for (const src of [...preset.categories, ...kept]) {
      if (!src || !Array.isArray(src.items)) continue;
      const items = [];
      for (const raw of src.items) {
        const url = safeUrl(raw && raw.url);
        if (!url) continue;
        const key = url.replace(/\/+$/, "").toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        items.push({ id: raw.id || uid(), title: String(raw.title || hostOf(url)).slice(0, 80), url });
      }
      if (items.length) cats.push({ id: src.id || uid(), name: String(src.name || "未分类").slice(0, 20), items });
    }
    if (!cats.length) return 0;
    state.categories = cats;
    try { store.setItem(MARK, "1"); } catch { /* ignore */ }
    save();
    return seen.size;
  }

  /* ── boot ────────────────────────────────────────────── */
  const presetCount = applyPresetBookmarks();
  applyTheme();
  applyDensity();
  applyWallpaper();
  renderEngine();
  renderCategories();
  renderTodos();
  renderRecent();
  loadWeather(false);
  loadFx(false);
  renderDensitySeg();
  renderWallpaperSeg();
  if (presetCount) setTimeout(() => toast(`已把 ${presetCount} 个书签整理进来`), 700);
  if (/^https?:$/.test(location.protocol)) {
    const manifestLink = document.createElement("link");
    manifestLink.rel = "manifest";
    manifestLink.href = "./manifest.json";
    document.head.appendChild(manifestLink);
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      });
    }
  }
})();