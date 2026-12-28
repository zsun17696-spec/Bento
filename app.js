(() => {
  "use strict";

  /* ══════════ storage / constants ══════════ */
  const KEY = "bento-home-v1";
  // Some browsers share one storage area between file:// documents.
  // The bundled preview must never read, migrate or replace the normal profile.
  const scope = document.documentElement.hasAttribute("data-bento-preview") ? "bento-discover-preview-v1:" : "";
  const store = (() => {
    try {
      // A full quota can still be read. Never hide existing data behind an empty fallback.
      localStorage.getItem(scope + KEY);
      if (!scope) return localStorage;
      return {
        getItem: key => localStorage.getItem(scope + key),
        setItem: (key, value) => localStorage.setItem(scope + key, value),
        removeItem: key => localStorage.removeItem(scope + key)
      };
    } catch {
      const m = new Map();
      return {
        volatile: true,
        getItem: (k) => (m.has(k) ? m.get(k) : null),
        setItem: (k, v) => m.set(k, String(v)),
        removeItem: (k) => m.delete(k),
      };
    }
  })();

  const uid = () => Math.random().toString(36).slice(2, 9);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (id) => document.getElementById(id);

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

  const ICONS = {
    compass: '<circle cx="12" cy="12" r="9"/><path d="m16.5 7.5-2.9 6.1-6.1 2.9 2.9-6.1z"/>',
    spark: '<path d="M10 4c0 5-3 8-8 8 5 0 8 3 8 8 0-5 3-8 8-8-5 0-8-3-8-8ZM19 2v6M16 5h6"/>',
    work: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12c6 2 12 2 18 0M12 12v3"/>',
    bookmark: '<path d="M7 3.5h10a1.5 1.5 0 0 1 1.5 1.5v16L12 16.5 5.5 21V5A1.5 1.5 0 0 1 7 3.5Z"/>',
    share: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    up: '<path d="M12 21V3m-7 7 7-7 7 7"/>',
    launch: '<path d="M13 4h7v7M20 4 10 14M17 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h5"/>',
    folder: '<path d="M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    tick: '<path d="m5 12 4 4L19 6" stroke-width="2.3"/>',
    history: '<path d="M3 11a9 9 0 1 1 2.6 7.4M3 5v6h6m3-4v5l3.5 2"/>',
    list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.4M3 12h.4M3 19h.4"/>',
    duplicate: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2"/>',
    cloudOff: '<path d="M2 2l20 20M6.2 6.2A6 6 0 0 0 5 12a4 4 0 0 0 .4 8H17m3.7-1.9A5.5 5.5 0 0 0 16 9.5 6.2 6.2 0 0 0 9 4"/>',
    home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-9.5Z" stroke-linejoin="round"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
    check: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8.5 12.2 2.4 2.4 4.8-5" stroke-linecap="round" stroke-linejoin="round"/>',
    note: '<path d="M6 3.5h9l3.5 3.5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Z" stroke-linejoin="round"/><path d="M14.5 3.5V7H18M8 11h8M8 15h6" stroke-linecap="round"/>',
    timer: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4.5l2.6 1.6M9.5 3h5M12 3v2.5M18.5 6.5l1.5-1.5" stroke-linecap="round"/>',
    toolbox: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V5.6A1.6 1.6 0 0 1 10.6 4h2.8A1.6 1.6 0 0 1 15 5.6v1.9M3.5 12.5h17M10 12.5v2h4v-2" stroke-linecap="round" stroke-linejoin="round"/>',
    fx: '<circle cx="12" cy="12" r="8"/><path d="M8.8 8.8h6.4M15.2 8.8 8.8 15.2M8.8 15.2h6.4" stroke-linecap="round"/>',
    chev: '<path d="m8 10 4 4 4-4" stroke-linecap="round" stroke-linejoin="round"/>',
    chat: '<path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6A2.5 2.5 0 0 1 16.5 15H11l-4 3.5V15H7.5A2.5 2.5 0 0 1 5 12.5v-6Z" stroke-linejoin="round"/><path d="M8.5 8.5h7M8.5 11h4.5" stroke-linecap="round"/>',
    platform: '<path d="M4 7.5 12 4l8 3.5-8 3.5-8-3.5Z" stroke-linejoin="round"/><path d="m4 12 8 3.5 8-3.5M4 16.5 12 20l8-3.5" stroke-linejoin="round"/>',
    api: '<path d="M9 5c-1.8 0-2.5 1-2.5 2.5v2.2c0 1-.6 1.6-1.5 1.8.9.2 1.5.8 1.5 1.8v2.2C6.5 17 7.2 18 9 18M15 5c1.8 0 2.5 1 2.5 2.5v2.2c0 1 .6 1.6 1.5 1.8-.9.2-1.5.8-1.5 1.8v2.2c0 1.3-.7 2.3-2.5 2.3" stroke-linecap="round"/>',
    code: '<path d="m9 8-4 4 4 4M15 8l4 4-4 4M13.5 5l-3 14" stroke-linecap="round" stroke-linejoin="round"/>',
    chart: '<path d="M4 19V5M4 19h16M8 15v-3M12 15V8M16 15v-5" stroke-linecap="round"/>',
    wallet: '<rect x="3.5" y="6" width="17" height="13" rx="2.5"/><path d="M3.5 10h17M15 14h2.5" stroke-linecap="round"/>',
    shop: '<path d="M4.5 8.5 6 4h12l1.5 4.5M4.5 8.5h15v10a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-10Z" stroke-linejoin="round"/><path d="M9 12.5a3 3 0 0 0 6 0" stroke-linecap="round"/>',
    plane: '<path d="M20 5.5c-5 1.5-8.5 4.5-11 8.5l-4 1 2.5 2.5 2 2.5 1-4c4-2.5 7-6 9.5-10.5Z" stroke-linejoin="round"/>',
    layout: '<rect x="4" y="4.5" width="16" height="15" rx="2.5"/><path d="M4 9.5h16M9.5 9.5v10" stroke-linecap="round"/>',
    server: '<rect x="4" y="4.5" width="16" height="6" rx="2"/><rect x="4" y="13.5" width="16" height="6" rx="2"/><path d="M7.5 7.5h.01M7.5 16.5h.01M11 7.5h6M11 16.5h6" stroke-linecap="round"/>',
    cloud: '<path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6.5 6.5 0 0 0 6 9.5 4.8 4.8 0 0 0 7 18.5Z" stroke-linejoin="round"/>',
    book: '<path d="M4.5 5.5A2 2 0 0 1 6.5 3.5H19v14H6.5a2 2 0 0 0-2 2v-14Z" stroke-linejoin="round"/><path d="M4.5 17.5a2 2 0 0 1 2-2H19v4H6.5a2 2 0 0 1-2-2Z" stroke-linejoin="round"/>',
    play: '<circle cx="12" cy="12" r="8"/><path d="m10 8.8 5 3.2-5 3.2V8.8Z" stroke-linejoin="round"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2.2-1 2.2-2 0-1.2-.9-1.7-.9-2.7 0-.9.7-1.6 1.8-1.6h1.4a3.5 3.5 0 0 0 3.5-3.5c0-3.8-3.4-7.2-8-7.2Z" stroke-linejoin="round"/><circle cx="8" cy="10" r="1"/><circle cx="11.5" cy="7.5" r="1"/><circle cx="15.5" cy="9" r="1"/><circle cx="8.5" cy="14" r="1"/>',
    star: '<path d="m12 4 2.4 5 5.4.7-4 3.8 1 5.5-4.8-2.6L7.2 19l1-5.5-4-3.8 5.4-.7L12 4Z" stroke-linejoin="round"/>',
    pin: '<path d="M9 4h6l-1 6 4 4H6l4-4-1-6ZM12 14v6" stroke-linecap="round" stroke-linejoin="round"/>',
    edit: '<path d="m4 16-.8 4.8L8 20 19 9a2.1 2.1 0 0 0-3-3L4 16Z" stroke-linejoin="round"/><path d="m14.5 6.5 3 3" stroke-linecap="round"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke-linecap="round" stroke-linejoin="round"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7" stroke-linecap="round"/><path d="M20 4v7h-7" stroke-linecap="round" stroke-linejoin="round"/>',
    plus: '<path d="M12 5v14M5 12h14" stroke-linecap="round"/>',
  };
  function icon(name, cls) {
    const inner = ICONS[name] || ICONS.grid;
    return `<svg${cls ? ` class="${cls}"` : ""} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  }
  const PIN_SVG = icon("pin");

  function catIconKey(name) {
    if (/对话/.test(name)) return "chat";
    if (/官方平台|平台/.test(name)) return "platform";
    if (/API/i.test(name)) return "api";
    if (/编程/.test(name)) return "code";
    if (/评测|资讯/.test(name)) return "chart";
    if (/充值|会员/.test(name)) return "wallet";
    if (/小店|账号/.test(name)) return "shop";
    if (/机场|代理/.test(name)) return "plane";
    if (/前端/.test(name)) return "layout";
    if (/后端/.test(name)) return "server";
    if (/网络|云/.test(name)) return "cloud";
    if (/学习/.test(name)) return "book";
    if (/影音/.test(name)) return "play";
    if (/设计/.test(name)) return "palette";
    if (/常用/.test(name)) return "star";
    return "grid";
  }

  const SEED = {
    version: 2, theme: null, accent: "indigo", density: "comfortable", wallpaper: "aurora", wallpaperUrl: "", wallpaperLocal: false,
    engine: "bing", lang: "zh", name: "访客", city: "北京", note: "",
    sidebarCollapsed: [],
    categories: [],
    todos: [],
    hits: {},
  };

  const CAT_GROUP_DEFS = [
    { key: "ai", label: "AI", match: (n) => /AI|API/i.test(n) },
    { key: "dev", label: "开发", match: (n) => /前端|后端/.test(n) },
    { key: "net", label: "网络", match: (n) => /机场|代理|网络/.test(n) },
    { key: "life", label: "生活", match: () => true },
  ];
  function allGroupDefs() {
    return [
      ...CAT_GROUP_DEFS.map((d) => ({ key: d.key, label: d.label, builtin: true })),
      ...(state.groups || []).map((g) => ({ key: g.id, label: g.label, builtin: false })),
    ];
  }
  function categoryGroupKey(cat) {
    const defs = allGroupDefs();
    if (cat.group && defs.some((d) => d.key === cat.group)) return cat.group;
    const hit = CAT_GROUP_DEFS.find((d) => d.match(cat.name));
    return hit ? hit.key : "life";
  }

  const HOME_WIDGETS = { hero: "时钟与统计", weather: "天气", todo: "待办", notes: "便签", recent: "最近打开" };
  function normalizeHomeWidgets(raw) {
    // Keep the saved order and append widgets introduced since the last backup.
    const remaining = new Set(Object.keys(HOME_WIDGETS));
    const widgets = [];
    for (const item of Array.isArray(raw) ? raw : []) {
      if (item && remaining.delete(item.id)) {
        widgets.push({
          id: item.id, visible: item.visible !== false,
          span: [4,6,8,12].includes(item.span) ? item.span : 0,
          height: Number.isInteger(item.height) && item.height >= 180 && item.height <= 560 ? item.height : 0,
        });
      }
    }
    for (const id of remaining) widgets.push({ id, visible: true, span: 0, height: 0 });
    return widgets;
  }

  function normalizeState(raw) {
    const s = raw && typeof raw === "object" ? raw : {};
    const normalized = {
      version: 2, linkKeyVersion: 2,
      theme: s.theme === "light" || s.theme === "dark" ? s.theme : null,
      accent: ACCENT_IDS.includes(s.accent) ? s.accent : "indigo",
      density: s.density === "compact" ? "compact" : "comfortable",
      glass: ["standard", "clear", "full"].includes(s.glass) ? s.glass : "standard",
      onboarded: s.onboarded === undefined ? true : !!s.onboarded,
      wallpaper: ["aurora", "daily", "custom", "none"].includes(s.wallpaper) ? s.wallpaper : "aurora",
      wallpaperUrl: typeof s.wallpaperUrl === "string" ? s.wallpaperUrl : "",
      wallpaperLocal: !!s.wallpaperLocal,
      wallpaperScrim: Number.isFinite(Number(s.wallpaperScrim)) ? Math.min(85, Math.max(0, Math.round(Number(s.wallpaperScrim)))) : 72,
      wallpaperBlur: Number.isFinite(Number(s.wallpaperBlur)) ? Math.min(24, Math.max(0, Math.round(Number(s.wallpaperBlur)))) : 0,
      engine: ENGINES.some((e) => e.id === s.engine) ? s.engine : "bing",
      lang: s.lang === "en" ? "en" : "zh",
      name: typeof s.name === "string" && s.name.trim() ? s.name.trim().slice(0, 16) : "访客",
      city: typeof s.city === "string" && s.city.trim() ? s.city.trim() : "北京",
      note: typeof s.note === "string" ? s.note : "",
      homeWidgets: normalizeHomeWidgets(s.homeWidgets),
      workspaces: BentoDesk.spacesFrom(s.workspaces),
      sidebarCollapsed: Array.isArray(s.sidebarCollapsed) ? s.sidebarCollapsed.filter((x) => typeof x === "string") : [],
      groups: Array.isArray(s.groups)
        ? s.groups
            .filter((g) => g && typeof g.id === "string" && typeof g.label === "string" && g.label.trim())
            .map((g) => ({ id: g.id, label: g.label.trim().slice(0, 12) }))
        : [],
      freqOrder: Array.isArray(s.freqOrder) ? s.freqOrder.filter((x) => typeof x === "string") : [],
      freqHidden: Array.isArray(s.freqHidden) ? s.freqHidden.filter((x) => typeof x === "string") : [],
      categories: Array.isArray(s.categories)
        ? s.categories
            .filter((c) => c && typeof c.name === "string")
            .map((c) => ({
              id: typeof c.id === "string" ? c.id : uid(),
              name: String(c.name).slice(0, 20),
              group: typeof c.group === "string" ? c.group : "",
              items: Array.isArray(c.items)
                ? c.items.filter((i) => i && typeof i.url === "string").map((i) => ({
                    id: typeof i.id === "string" ? i.id : uid(),
                    title: String(i.title || hostOf(i.url)),
                    url: String(i.url),
                    pinned: !!i.pinned,
                  }))
                : [],
            }))
        : SEED.categories,
      todos: Array.isArray(s.todos)
        ? s.todos.filter((t) => t && typeof t.text === "string").map((t) => ({ id: t.id || uid(), text: t.text, done: !!t.done, priority: Math.min(2, Math.max(0, Number(t.priority) || 0)) }))
        : SEED.todos,
      hits: s.hits && typeof s.hits === "object" ? s.hits : {},
      sync: {
        repo: s.sync && typeof s.sync.repo === "string" && s.sync.repo.trim() ? s.sync.repo.trim() : "",
        branch: s.sync && typeof s.sync.branch === "string" && s.sync.branch.trim() ? s.sync.branch.trim() : "main",
        path: s.sync && typeof s.sync.path === "string" && s.sync.path.trim() ? s.sync.path.trim() : "bento-data.json",
      },
    };
    if (s.linkKeyVersion !== 2) BentoDesk.migrateFrequent(normalized);
    return normalized;
  }

  const USERS_KEY = "bento-users-v1";
  const SESSION_KEY = "bento-session-v1";
  function loadUsers() {
    try {
      const raw = JSON.parse(store.getItem(USERS_KEY) || "[]");
      return Array.isArray(raw) ? raw.filter((u) => u && typeof u.id === "string" && typeof u.name === "string" && u.name.trim()) : [];
    } catch { return []; }
  }
  let users = loadUsers();
  function saveUsers(next) {
    try {
      store.setItem(USERS_KEY, JSON.stringify(next));
      users = next;
      return true;
    } catch { return false; }
  }
  function userStateKey(id) { return "bento-state-" + id; }
  function freshState(name) {
    return normalizeState({
      version: 2, theme: null, accent: "indigo", density: "comfortable", glass: "standard", onboarded: false,
      wallpaper: "aurora", wallpaperUrl: "", wallpaperLocal: false,
      engine: "bing", lang: "zh", name: String(name || "user").slice(0, 16), city: "北京", note: "",
      sidebarCollapsed: [], categories: [], todos: [], hits: {},
    });
  }
  function randSalt() {
    const a = new Uint8Array(12);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
    return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function hashPass(pass, salt) {
    const text = `${salt}:${pass}`;
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
        return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
      }
    } catch { /* fallback below */ }
    let h1 = 0x811c9dc5;
    let h2 = 0x90c7f3a1;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0;
    }
    return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  }
  // A fresh browser opens the guest workspace. Respect an explicit sign-out.
  const INITIAL_SESSION = store.getItem(SESSION_KEY) || (users.length ? null : "guest");
  let currentUser = users.find((u) => u.id === INITIAL_SESSION) || null;
  function wallpaperKey() { return currentUser ? "wallpaper-" + currentUser.id : "wallpaper"; }
  function storageKey() { return currentUser ? userStateKey(currentUser.id) : KEY; }
  function backupKey() { return storageKey() + "-before-replace"; }
  let savedRaw = store.getItem(storageKey());
  function loadState(raw) {
    if (raw) {
      try { return normalizeState(JSON.parse(raw)); } catch { /* use a fresh view */ }
    }
    return currentUser ? freshState(currentUser.name) : normalizeState(SEED);
  }
  let state = loadState(savedRaw);
  let baseline = JSON.stringify(state);
  let saveTimer = null, dirty = false, noteDirty = false, refreshPending = false;
  function changeOwner(nextState) {
    desk.reset();
    discardDrafts();
    clearTimeout(saveTimer);
    dirty = noteDirty = refreshPending = false;
    savedRaw = store.getItem(storageKey());
    state = nextState || loadState(savedRaw);
    baseline = JSON.stringify(state);
    restorePomo();
  }

  // Three-way merge only when another page has committed since our last read.
  // Arrays of entities are keyed by stable IDs, not their changing positions.
  function mergeChanges(base, mine, theirs) {
    const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
    const isRecord = (v) => v && typeof v === "object" && !Array.isArray(v);
    function merge(b, m, t, field) {
      if (same(b, m)) return t;
      if (same(b, t)) return m;
      if (field === "hits") {
        const hits = { ...t };
        for (const [url, hit] of Object.entries(m)) {
          const added = hit.count - (b[url]?.count || 0);
          if (added > 0) hits[url] = { count: (t[url]?.count || 0) + added, last: Math.max(t[url]?.last || 0, hit.last) };
        }
        return hits;
      }
      if (same(m, t)) return m;
      if (field === "note") return [t, m].filter(Boolean).join("\n\n");
      if ([b, m, t].every(Array.isArray)) {
        const byId = (items) => new Map(items.map((row) => [row.id || row, row]));
        const [before, local, remote] = [b, m, t].map(byId);
        const ids = new Set([...local.keys(), ...remote.keys()]);
        return [...ids].map((id) => merge(before.get(id), local.get(id), remote.get(id))).filter((row) => row !== undefined);
      }
      if ([b, m, t].every(isRecord)) {
        const result = { ...t };
        for (const key of Object.keys(m)) result[key] = merge(b[key], m[key], t[key], key);
        return result;
      }
      // Retain an edited row if its counterpart was deleted concurrently.
      return m === undefined ? t : m;
    }
    return merge(base, mine, theirs);
  }
  function refreshSharedView() {
    if (!refreshPending || dirty || document.querySelector("dialog[open]") ||
        document.activeElement?.matches("input, textarea, select, [contenteditable=true]")) return;
    refreshPending = false;
    if (view.type === "category" && !state.categories.some((cat) => cat.id === view.catId)) view = { type: "home" };
    refreshAll();
  }
  function readSharedState() {
    if (dirty) return;
    const raw = store.getItem(storageKey());
    if (!raw || raw === savedRaw) return;
    // Keep the prior baseline while the textarea still holds the previous value.
    if (document.activeElement?.id === "note") return;
    try { state = normalizeState(JSON.parse(raw)); } catch { return; }
    savedRaw = raw;
    baseline = JSON.stringify(state);
    refreshPending = true;
    refreshSharedView();
  }
  window.addEventListener("storage", (e) => {
    if (e.key === scope + storageKey()) readSharedState();
    if (e.key === scope + backupKey()) updateRestoreButton();
  });
  window.addEventListener("pageshow", readSharedState);
  document.addEventListener("focusout", (e) => {
    if (e.target.id === "note") setTimeout(readSharedState, 0);
    if (refreshPending) setTimeout(refreshSharedView, 0);
  });
  document.addEventListener("close", refreshSharedView, true);

  function flushSave() {
    clearTimeout(saveTimer);
    if (!dirty) return true;
    const key = storageKey();
    let next = state, serialized;
    try {
      const latest = store.getItem(key);
      if (savedRaw !== latest) {
        if (!latest) throw new Error("Removed in another tab");
        next = mergeChanges(JSON.parse(baseline), state, normalizeState(JSON.parse(latest)));
      }
      serialized = JSON.stringify(next);
      store.setItem(key, serialized);
    } catch {
      if (noteDirty) showNoteStatus("未保存", true);
      toast("本地保存失败，请先导出备份");
      return false;
    }
    const mergedNote = noteDirty && next.note !== state.note;
    if (next !== state) refreshPending = true;
    state = next;
    savedRaw = baseline = serialized;
    dirty = false;
    if (mergedNote) {
      const note = $("note");
      if (note) note.value = state.note;
      toast("便签有同时编辑，已保留两份内容");
    }
    if (noteDirty) showNoteStatus(store.volatile ? "仅本页有效" : "已保存", store.volatile);
    noteDirty = false;
    refreshSharedView();
    return true;
  }
  function save(delay = 120) {
    dirty = true;
    clearTimeout(saveTimer);
    const key = storageKey();
    saveTimer = setTimeout(() => {
      const commit = () => { if (storageKey() === key) flushSave(); };
      if (navigator.locks) navigator.locks.request(scope + key, commit).catch(commit);
      else commit();
    }, delay);
  }
  // A closing tab cannot wait for the debounce timer or an async lock.
  window.addEventListener("pagehide", flushSave);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushSave();
    else readSharedState();
  });

  /* ══════════ helpers ══════════ */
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
  function typedUrl(s) {
    if (!s || /\s/.test(s)) return "";
    const explicit = /^https?:\/\//i.test(s);
    const host = s.split(/[:/?#]/, 1)[0].toLowerCase();
    const domain = /^(?:[\p{L}\p{N}-]+\.)+\p{L}[\p{L}\p{N}-]*$/u.test(host);
    const ipv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host);
    if (!explicit && !domain && !ipv4 && host !== "localhost") return "";
    try {
      const scheme = host === "localhost" ? "http://" : "https://";
      return new URL(explicit ? s : scheme + s).href;
    } catch { return ""; }
  }
  function catHue(name) {
    let h = 0;
    for (const ch of name) h = (h * 31 + (ch.codePointAt(0) || 0)) % 360;
    return h;
  }
  function toast(msg) {
    const el = $("toast");
    setText(el, msg);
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
  function normKey(url) { return BentoDesk.urlKey(url); }
  function fuzzyIndexes(hay, needle) {
    let i = 0;
    const idxs = [];
    for (let j = 0; j < hay.length && i < needle.length; j++) {
      if (hay[j] === needle[i]) { idxs.push(j); i++; }
    }
    return i === needle.length ? idxs : null;
  }
  // Use the browser's pinyin collation boundaries, caching only individual Han characters.
  const initialForHan = (() => {
    if (!globalThis.Intl?.Collator?.supportedLocalesOf("zh-CN").length) return (ch) => ch;
    const { compare } = new Intl.Collator("zh-CN-u-co-pinyin");
    const starts = "吖丷嚓咑妸发旮哈丌咔垃呣拏喔妑七呥仨他屲夕丫帀";
    const letters = "abcdefghjklmnopqrstwxyz";
    const cache = new Map();
    return (ch) => {
      if (!cache.has(ch)) {
        let lo = 0, hi = starts.length;
        while (hi - lo > 1) {
          const mid = (hi + lo) >> 1;
          if (compare(ch, starts[mid]) < 0) hi = mid;
          else lo = mid;
        }
        cache.set(ch, letters[lo]);
      }
      return cache.get(ch);
    };
  })();
  function initialsFor(text, q) {
    return /^[a-z]{2,}$/.test(q) && /[\u4e00-\u9fff]/.test(text)
      ? text.replace(/[\u4e00-\u9fff]/g, initialForHan) : "";
  }
  function matchSite(text, q) {
    if (!q) return true;
    if (text.includes(q)) return true;
    return q.length >= 2 && (initialsFor(text, q).includes(q) || !!fuzzyIndexes(text, q));
  }
  // A typed query may visit the same thousands of sites on every keystroke.
  const indexedSites = new WeakMap();
  function siteRank(site, q) {
    let row = indexedSites.get(site);
    if (!row || row.label !== site.title || row.url !== site.url) {
      row = { label: site.title, url: site.url, title: site.title.toLowerCase(), host: hostOf(site.url).toLowerCase() };
      indexedSites.set(site, row);
    }
    const {title, host} = row;
    if (title === q) return 0;
    const initials = /^[a-z]{2,}$/.test(q) ? (row.initials ??= initialsFor(title, q)) : "";
    if (initials === q) return 1;
    if (title.startsWith(q)) return 2;
    if (initials.startsWith(q)) return 3;
    if (title.includes(q)) return 4;
    if (host.startsWith(q)) return 5;
    if (initials.includes(q)) return 6;
    if (host.includes(q)) return 7;
    if (q.length >= 2 && fuzzyIndexes(title, q)) return 8;
    if (q.length >= 2 && fuzzyIndexes(host, q)) return 9;
    return Infinity;
  }
  function rankedSites(q, includeCategory = false, rows = allSites()) {
    if (!q) return rows;
    for (const row of rows) {
      row.rank = siteRank(row.site, q);
      if (includeCategory && !Number.isFinite(row.rank)) {
        const name = row.cat.name;
        if (matchSite((name + " " + (EN[name] || "")).toLowerCase(), q)) row.rank = 10;
      }
    }
    return rows.filter((x) => Number.isFinite(x.rank)).sort((a, b) => a.rank - b.rank);
  }
  function highlightText(text, q) {
    if (!q) return esc(text);
    const lower = text.toLowerCase();
    let at = lower.indexOf(q);
    if (at < 0) at = initialsFor(lower, q).indexOf(q);
    if (at >= 0) return esc(text.slice(0, at)) + "<mark>" + esc(text.slice(at, at + q.length)) + "</mark>" + esc(text.slice(at + q.length));
    const idxs = q.length >= 2 ? fuzzyIndexes(lower, q) : null;
    if (!idxs) return esc(text);
    let out = "";
    let last = 0;
    for (const i of idxs) { out += esc(text.slice(last, i)) + "<mark>" + esc(text[i]) + "</mark>"; last = i + 1; }
    return out + esc(text.slice(last));
  }
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch { /* fall through */ }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    (document.querySelector("dialog[open]") || document.body).appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove();
    return ok;
  }
  async function fetchTimeout(url, opts = {}, ms = 12000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try { return await fetch(url, { ...opts, signal: ctrl.signal }); } finally { clearTimeout(timer); }
  }
  function b64Encode(text) {
    const bytes = new TextEncoder().encode(text);
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin);
  }
  function b64Decode(b64) {
    const bin = atob(String(b64 || "").trim());
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  function fmtDateTime(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
  /* IndexedDB (for local wallpaper) */
  function idbOpen() {
    return new Promise((res, rej) => {
      const req = indexedDB.open(scope + "bento-db", 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains("kv")) req.result.createObjectStore("kv"); };
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
  }
  async function idbGet(key) {
    try {
      const db = await idbOpen();
      return await new Promise((res) => {
        const r = db.transaction("kv", "readonly").objectStore("kv").get(key);
        r.onsuccess = () => res(r.result ?? null);
        r.onerror = () => res(null);
      });
    } catch { return null; }
  }
  async function idbSet(key, val) {
    try {
      const db = await idbOpen();
      return await new Promise((res) => {
        const tx = db.transaction("kv", "readwrite");
        tx.objectStore("kv").put(val, key);
        tx.oncomplete = () => res(true);
        tx.onerror = () => res(false);
      });
    } catch { return false; }
  }
  async function idbDel(key) {
    try {
      const db = await idbOpen();
      return await new Promise((res) => {
        const tx = db.transaction("kv", "readwrite");
        tx.objectStore("kv").delete(key);
        tx.oncomplete = () => res(true);
        tx.onerror = () => res(false);
      });
    } catch { return false; }
  }

  /* ══════════ i18n ══════════ */
  let lang = state.lang === "en" ? "en" : "zh";
  const EN = {
    "加入工作区": "Add to workspace", "从工作区移除": "Remove from workspace", "删除原书签": "Delete bookmark",
    "添加到工作区": "Add to workspace", "工作区没有网站": "This workspace is empty",
    "撤销 / 重做": "Undo / redo", "多选时全选": "Select all in selection mode",
    "已调整组件顺序": "Widgets reordered", "已调整网站顺序": "Bookmarks reordered",
    "组件": "Widget", "宽度": "Width", "高度": "Height", "顺序": "Order",
    "自动": "Auto", "全宽": "Full", "拖动调整大小，点击设置": "Drag to resize or click for options",
    "同一行按最高的组件对齐。窄窗口会自动调整列数。": "Cards in a row share the tallest height. Narrow windows adapt automatically.",
    "已更新首页布局": "Home layout updated", "已调整组件大小": "Widget resized",
    "移除工作区快捷方式": "Remove shortcut",
    "我的工具台": "My Workspace", "工作台": "Workspace", "网站视图": "Site view",
    "清空搜索": "Clear search", "网格视图": "Grid view", "列表视图": "List view",
    "常用网站": "Frequent sites", "复制便签": "Copy note", "天气暂不可用": "Weather unavailable",
    "按顺序打开常用网站": "Open a frequent site by position", "切换侧边栏": "Toggle sidebar",
    "更多操作": "More actions", "管理": "Manage", "新建网站": "New site", "访客": "Guest",
    "添加第一个网站": "Add your first site", "固定到首页常用": "Pin to Frequent",
    "打开过的网站会按时间出现在这里。": "Sites you open will appear here, most recent first.",
    "上传包含书签、便签、待办、访问记录和偏好设置。建议使用你自己的私有仓库。": "Uploads include bookmarks, notes, tasks, history and preferences. Use your own private repository.",
    "仅上传书签": "Upload bookmarks only", "正在检查仓库…": "Checking repository…",
    "无法确认仓库可见性，已停止上传": "Unable to verify repository visibility. Upload stopped.",
    "导入浏览器书签（本地一键扫描，或选择 HTML / Bookmarks 文件）": "Import bookmarks from this computer or a file",
    "首页": "Home", "全部网站": "All sites", "工具": "Tools", "待办": "Todos", "便签": "Notes", "专注": "Focus", "工具箱": "Toolbox", "汇率": "Rates",
    "开发": "Development", "网络": "Network", "生活": "Life",
    "筛选分类或网站…": "Filter categories or sites…",
    "导入书签": "Import bookmarks", "切换中英文": "Switch language",
    "菜单": "Menu", "设置": "Settings", "导航": "View", "搜索": "Search", "命令面板": "Command palette",
    "筛选分类或网站": "Filter categories or sites", "打开导航": "Open navigation",
    "收起侧边栏": "Collapse sidebar", "展开侧边栏": "Expand sidebar", "浏览分类": "Browse categories",
    "编辑模式 (Ctrl+E)": "Edit mode (Ctrl+E)", "新建分类": "New category", "命令面板 (Ctrl+K)": "Command palette (Ctrl+K)",
    "导入浏览器书签（HTML 或 Chrome Bookmarks 文件）": "Import browser bookmarks (HTML or Chrome Bookmarks file)",
    "切换默认搜索引擎": "Switch default search engine",
    "必应": "Bing", "百度": "Baidu", "哔哩哔哩": "Bilibili", "知乎": "Zhihu",
    "GitHub 源码": "GitHub source", "新版本已就绪 · 点击刷新": "New version ready · Click to refresh",
    "全部": "All", "展开": "Open",
    "常用": "Frequent", "置顶优先 · 按打开次数": "Pinned first · by open count",
    "还没有记录，先试试这些": "No history yet — try these", "还没有收藏网站": "No bookmarks yet",
    "天气": "Weather", "刷新天气": "Refresh weather",
    "布局预览": "Layout preview", "在预览中拖动排序，点击组件可设置尺寸。": "Drag to reorder. Click a widget to set its size.",
    "未勾选组件": "No widgets selected", "自定义首页": "Customize home", "时钟与统计": "Clock and stats", "恢复默认": "Reset",
    "拖动排序，点击自定义首页": "Drag to reorder or click to customize home",
    "上移": "Move up", "下移": "Move down",
    "收藏网站": "Sites", "分类": "Categories",
    "点击文字编辑，拖动行可排序": "Click the text to edit. Drag a row to reorder.",
    "编辑待办": "Edit task", "添加待办": "Add task", "已更新待办": "Task updated", "已调整待办顺序": "Tasks reordered",
    "添加一件要做的事，回车确认": "Add a todo and press Enter", "没有待办，添加一条试试。": "No todos yet. Add one.",
    "已保存": "Saved", "随手记点什么……内容会自动保存在本地": "Write something… saved locally",
    "最近打开": "Recent", "按次数": "By opens", "还没有打开记录，先试试这些：": "Nothing opened yet — try these:",
    "网站": "Sites", "没有匹配的网站": "No matching sites", "分类不存在": "Category not found",
    "添加网站": "Add site", "编辑分类": "Edit category",
    "这个分类还没有网站，点右上角「添加网站」。": "No sites in this category yet. Use \"Add site\".",
    "点击圆点切换优先级 · 拖拽排序": "Click the dot to change priority · drag to reorder",
    "圆点：普通 → 中 → 高 优先级": "Dot: normal → medium → high", "自动保存": "Auto-saved",
    "25 分钟专注 / 5 分钟休息": "25 min focus / 5 min break",
    "专注 25 分钟": "Focus 25 min", "休息 5 分钟": "Break 5 min",
    "开始": "Start", "暂停": "Pause", "继续": "Resume", "开始专注": "Start focus", "重置": "Reset",
    "专注结束，休息一下": "Focus finished — take a break", "休息结束": "Break finished",
    "计算器 · JSON · Base64 · 时间戳": "Calculator · JSON · Base64 · Timestamp",
    "计算器": "Calculator", "时间戳": "Timestamp",
    "输入算式，如 (1280*1.08)/3，回车计算": "Expression, e.g. (1280*1.08)/3, press Enter",
    "不支持的表达式": "Unsupported expression", "算式有误": "Invalid expression",
    "粘贴 JSON 文本…": "Paste JSON…", "格式化": "Format", "压缩": "Minify", "复制": "Copy",
    "已格式化": "Formatted", "已压缩": "Minified", "JSON 无效": "Invalid JSON", "已复制": "Copied", "复制失败": "Copy failed",
    "输入要编码或解码的文本…": "Text to encode or decode…", "编码": "Encode", "解码": "Decode",
    "已编码": "Encoded", "已解码": "Decoded", "不是有效的 Base64": "Invalid Base64",
    "时间戳或日期，如 1735689600 / 2025-01-01": "Timestamp or date, e.g. 1735689600 / 2025-01-01",
    "转换": "Convert", "无法识别的时间格式": "Unrecognized time format",
    "兑人民币 · 每小时更新": "Against CNY · updated hourly", "刷新": "Refresh",
    "汇率加载失败，": "Failed to load rates.", "天气加载失败，": "Failed to load weather.", "重试": "Retry",
    "晴": "Clear", "大致晴": "Mostly clear", "多云": "Partly cloudy", "阴": "Overcast", "有雾": "Fog", "雾凇": "Rime fog",
    "小毛雨": "Light drizzle", "毛毛雨": "Drizzle", "浓毛雨": "Heavy drizzle", "冻毛雨": "Freezing drizzle",
    "小雨": "Light rain", "中雨": "Rain", "大雨": "Heavy rain", "冻雨": "Freezing rain",
    "小雪": "Light snow", "中雪": "Snow", "大雪": "Heavy snow", "雪粒": "Snow grains",
    "阵雨": "Showers", "强阵雨": "Heavy showers", "阵雪": "Snow showers", "强阵雪": "Heavy snow showers",
    "雷暴": "Thunderstorm", "雷暴冰雹": "Thunderstorm with hail", "强雷暴冰雹": "Severe thunderstorm with hail", "未知": "Unknown",
    "打开链接": "Open link", "编辑": "Edit", "置顶": "Pin", "取消置顶": "Unpin", "复制链接": "Copy link", "删除": "Delete",
    "已置顶": "Pinned", "已取消置顶": "Unpinned", "已删除": "Deleted", "已复制链接": "Link copied", "已添加": "Added", "分类已删除": "Category deleted",
    "读取失败": "Read failed", "点击切换优先级": "Click to change priority", "标记为未完成": "Mark as undone",
    "名称": "Name", "网址": "URL", "取消": "Cancel", "保存": "Save", "抓标题": "Fetch title", "获取中…": "Fetching…",
    "已获取标题": "Title fetched", "获取失败，已用域名代替": "Failed — using domain", "先填写正确的网址": "Enter a valid URL first",
    "例如 GitHub": "e.g. GitHub", "请填写名称": "Please enter a name", "网址格式不正确": "Invalid URL",
    "分类名称": "Category name", "例如 设计": "e.g. Design", "删除分类": "Delete category", "请填写分类名称": "Please enter a category name",
    "称呼": "Name", "怎么称呼你": "What should we call you?", "称呼已更新": "Name updated",
    "天气城市": "Weather city", "例如 杭州": "e.g. Hangzhou",
    "外观": "Appearance", "主题色": "Accent", "密度": "Density", "舒适": "Comfortable", "紧凑": "Compact",
    "背景": "Background", "极光": "Aurora", "每日壁纸": "Daily wallpaper", "自定义": "Custom", "无": "None",
    "选择本地图片": "Choose local image", "也可以把图片直接拖到窗口里": "Or drag an image into the window",
    "已使用本地图片 · 可拖入新图替换": "Local image active · drag a new one to replace",
    "或输入图片 URL": "Or paste an image URL", "应用": "Apply",
    "数据": "Data", "导入浏览器书签": "Import browser bookmarks", "HTML 或 Bookmarks 文件": "HTML or Bookmarks file",
    "导出数据": "Export data", "JSON 备份": "JSON backup", "导入备份": "Import backup", "替换当前数据": "Replaces current data",
    "清空所有数据": "Clear all data",
    "GitHub 同步": "GitHub sync", "上传到仓库": "Upload to repo", "从仓库拉取": "Pull from repo",
    "分支，如 main": "Branch, e.g. main", "文件路径，如 bento-data.json": "File path, e.g. bento-data.json",
    "GitHub Token（contents 读写权限）": "GitHub token (contents read/write)",
    "Token 只保存在当前浏览器会话里，关闭浏览器即清除；建议用只授权该仓库的 Fine-grained token。": "The token is kept for this browser session only and cleared when the browser closes. Use a fine-grained token scoped to this repo.",
    "发现广场": "Discover", "工作区模板": "Workspace templates", "我的收藏": "My bookmarks",
    "粘贴网址或分享码": "Paste a link or share code", "快捷收藏": "Quick save", "从发现广场挑选": "Find tools", "导入分享": "Import workspace",
    "选择工作区模板": "Choose a template", "从公开工具库挑选": "Browse the public directory",
    "合并旧版预设": "Merge legacy bookmarks", "选择预设文件": "Choose preset file",
    "从发现广场挑选工具，或粘贴网址加入收藏。": "Choose tools from Discover or paste a URL to save it.",
    "尚未收藏网站": "No bookmarks yet", "工具库": "Directory", "免扩展收藏": "Quick save",
    "快捷键": "Shortcuts", "快捷键 (?)": "Shortcuts (?)", "搜索书签或动作": "Search bookmarks or commands", "搜索结果": "Search results", "收藏此网址": "Bookmark this URL", "聚焦搜索": "Focus search", "编辑模式": "Edit mode", "清空搜索 / 关闭弹窗": "Clear search / close dialog", "搜索前缀": "Search prefix", "完成": "Done",
    "搜索书签，或输入动作…": "Search bookmarks or run actions…",
    "↑↓ 选择": "↑↓ Select", "↵ 打开": "↵ Open", "Esc 关闭": "Esc Close",
    "动作": "Action", "没有匹配的结果": "No results",
    "打开首页": "Open Home", "打开全部网站": "Open All sites", "打开待办": "Open Todos", "打开便签": "Open Notes", "打开专注计时": "Open Focus timer", "打开工具箱": "Open Toolbox", "打开汇率": "Open Rates",
    "切换深浅色": "Toggle light / dark", "切换紧凑 / 舒适密度": "Toggle compact / comfortable density", "切换背景": "Cycle background", "切换编辑模式": "Toggle edit mode",
    "导出 JSON 备份": "Export JSON backup", "上传数据到 GitHub": "Upload data to GitHub", "从 GitHub 拉取数据": "Pull data from GitHub", "刷新天气与汇率": "Refresh weather & rates", "打开设置": "Open settings",
    "操作": "Action", "同步": "Sync",
    "已导出 JSON 备份": "JSON backup exported", "已导入备份": "Backup imported", "文件不是有效的备份": "Invalid backup file",
    "恢复上次替换前的数据": "Restore the previous copy", "仅此浏览器": "This browser only",
    "已恢复上次替换前的数据": "Previous copy restored", "已替换书签，其他数据已保留": "Bookmarks replaced, other data kept",
    "保存中…": "Saving…", "未保存": "Not saved", "仅本页有效": "This page only",
    "本地保存失败，请先导出备份": "Could not save locally. Export a backup first.",
    "便签有同时编辑，已保留两份内容": "Another tab edited the note. Both versions were kept.",
    "无法保存还原副本，未替换数据": "Could not save a recovery copy. No data was replaced.",
    "数据已在其他标签页更新，请重试": "Data changed in another tab. Please try again.",
    "正在扫描本地浏览器书签…": "Scanning local browser bookmarks…", "本地浏览器里没有找到书签": "No bookmarks found in the local browser",
    "登录": "Sign in", "注册": "Register", "注册并登录": "Register & sign in", "退出登录": "Sign out", "账号": "Account",
    "登录 / 注册": "Sign in / Register", "登录以管理你的收藏": "Sign in to manage your bookmarks",
    "用户名": "Username", "输入本地用户名": "Enter a local username", "密码": "Password", "至少 4 位": "At least 4 characters",
    "确认密码": "Confirm password", "再输入一次": "Enter it again", "将本机现有收藏带入新账号": "Copy existing local bookmarks into the new account",
    "或": "or", "先不登录，使用本机数据": "Continue with local data without signing in",
    "账号仅保存在当前浏览器本地（无需服务器）。登录后可一键导入本机浏览器书签。": "Accounts stay in this browser only (no server). After signing in, one-click import your local browser bookmarks.",
    "本地账号 · 数据保存在本机": "Local account · stored in this browser", "游客模式 · 仅保存在本机": "Guest mode · stored in this browser", "游客": "Guest",
    "每个账号的数据独立保存在当前浏览器；退出后可切换或注册其他账号。": "Each account keeps separate data in this browser. Sign out to switch or register another account.",
    "请输入用户名": "Please enter a username", "用户名至少 2 个字符": "Username must be at least 2 characters",
    "密码至少 4 位": "Password must be at least 4 characters", "两次输入的密码不一致": "Passwords do not match", "用户名已存在": "Username already exists",
    "用户不存在，请先注册": "User not found — register first", "密码不正确": "Incorrect password",
    "已退出登录": "Signed out", "已清空当前账号数据": "Current account data cleared",
    "添加常用": "Add frequent", "手动添加常用": "Add a frequent site", "搜索网站…": "Search sites…", "已加入": "Added", "添加": "Add",
    "已加入常用": "Added to Frequent", "已从常用移除": "Removed from Frequent",
    "还没有网站，先导入书签或手动添加": "No sites yet — import bookmarks or add manually",
    "欢迎使用 Bento": "Welcome to Bento", "还没有网站。导入你浏览器里的书签，或手动添加常用网站。": "No sites yet. Import bookmarks from your browser, or add a frequent site manually.",
    "导入浏览器书签": "Import browser bookmarks", "还没有网站，先点工具栏「导入书签」或添加网站。": "No sites yet. Use \"Import bookmarks\" or add a site first.",
    "导入浏览器书签（本地一键扫描，或选择 HTML / Bookmarks 文件）": "Import browser bookmarks (one-click local scan, or choose an HTML / Bookmarks file)",
    "显示名称": "Display name", "本地扫描或选择文件": "Local scan or choose file",
    "浏览器扩展": "Browser extension", "下载 Chrome 扩展": "Download Chrome extension", "解压后加载": "Unzip, then load unpacked",
    "下载 Chrome 扩展 · 一键同步书签": "Download Chrome extension · one-click bookmark sync",
    "3 步安装引导": "3-step install guide",
    "安装 Chrome 扩展": "Install Chrome extension",
    "装好后可一键同步 Chrome 书签，并自动捕捉新收藏。只需手动加载一次。": "One-click sync Chrome bookmarks and auto-capture new ones. Just load it once manually.",
    "下载扩展压缩包": "Download extension zip", "复制扩展路径": "Copy extension path", "复制 chrome://extensions/": "Copy chrome://extensions/",
    "下载并解压": "Download and unzip",
    "下载 bento-extension.zip 并解压，双击运行里面的 install-extension.cmd：它会自动复制扩展文件、复制路径并打开扩展页面。": "Download and unzip bento-extension.zip, then run install-extension.cmd: it copies the extension files, copies the path and opens the extensions page.",
    "打开开发者模式": "Enable Developer mode",
    "在打开的 chrome://extensions/ 页面右上角，打开「开发者模式」开关。": "On the chrome://extensions/ page, turn on the Developer mode switch at the top right.",
    "加载扩展": "Load the extension",
    "点左上角「加载已解压的扩展程序」，在文件夹选择框地址栏按 Ctrl+V 粘贴路径回车，选择该文件夹；然后刷新 Bento 页面，点工具栏的 Bento 图标即可同步。": "Click Load unpacked at the top left, press Ctrl+V in the folder dialog to paste the path and press Enter; then refresh Bento and click the Bento icon in the toolbar to sync.",
    "不想运行脚本也可以：解压后手动选择里面的 extension 文件夹加载。Chrome 不允许网页直接安装扩展，所以需要这一次手动加载。": "You can skip the script: unzip and manually load the extension folder. Chrome does not allow websites to install extensions directly, so this one manual load is required.",
    "已开始下载扩展压缩包": "Extension zip download started", "已复制扩展路径": "Extension path copied", "已复制扩展页面地址": "Extensions page address copied",
    "更新": "Update", "打包扩展程序": "Pack extension", "开发者模式": "Developer mode", "加载已解压的扩展程序": "Load unpacked",
    "下载并解压 → 运行 install-extension.cmd → 在 chrome://extensions 开启开发者模式并加载扩展；之后点扩展图标即可一键同步书签、自动捕捉新收藏。": "Download and unzip → run install-extension.cmd → enable Developer mode and load the extension at chrome://extensions; then click the extension icon to sync bookmarks and auto-capture new ones.",
    "暗度": "Dim", "模糊": "Blur",
    "玻璃": "Glass", "标准": "Standard", "通透": "Clear", "全透": "Full clear",
    "切换界面透明度": "Cycle glass transparency",
    "已切换为全透模式": "Full transparent mode on", "已切换为通透模式": "Clear mode on", "已切换为标准模式": "Standard mode on",
    "新手引导": "Getting started", "重新查看": "View again", "跳过引导": "Skip tour", "上一步": "Back", "下一步": "Next", "开始使用": "Get started",
    "帮助": "Help", "我的收藏": "My Favorites", "返回首页": "Back to Home",
    "新建自定义分类": "New custom category", "分类已创建": "Category created",
    "新建大分类": "New group", "大分类名称": "Group name", "例如 学习 / 娱乐 / 工作": "e.g. Study / Fun / Work",
    "所属大分类": "Group", "自动（按名称归类）": "Auto (by name)", "大分类已创建": "Group created",
    "请填写大分类名称": "Please enter a group name", "大分类名称已存在": "Group already exists",
    "新建小分类": "New category", "新建分类或大分类": "New category or group", "在此分组新建分类": "New category in this group",
    "这是你的个人浏览器主页：把常用网站、待办、便签和工具放在一起，打开浏览器就能直达。": "Your personal browser home: keep favorite sites, todos, notes and tools together for one-click access.",
    "分类整理": "Organized", "网站按分类存放，搜索和侧边栏筛选秒找。": "Sites are grouped by category, with instant search and sidebar filtering.",
    "常用直达": "Frequent shortcuts", "首页常用条，一键打开最常去的网站。": "The Frequent bar on home opens your go-to sites in one click.",
    "工具一体": "Built-in tools", "时钟、天气、待办、便签、番茄钟、汇率和工具箱。": "Clock, weather, todos, notes, focus timer, exchange rates and toolbox.",
    "导入你的网站": "Bring in your sites", "先把你浏览器里的网站带进来，选一种方式开始：": "Bring in the sites from your browser — pick a way to start:",
    "一键导入浏览器书签": "Import browser bookmarks", "自动读取 Chrome 书签并归类，重复的会跳过": "Reads Chrome bookmarks automatically and categorizes them, skipping duplicates",
    "手动添加网站": "Add a site manually", "从零开始，先添加最常用的几个": "Start from scratch and add your most-used sites first",
    "安装 Chrome 扩展": "Install Chrome extension", "之后新收藏自动同步，一键同步全部书签": "Auto-sync new bookmarks and sync all bookmarks in one click",
    "也可以先跳过，稍后在工具栏「导入书签」或设置里操作。": "You can skip for now and use Import bookmarks in the toolbar or Settings later.",
    "常用与分类": "Frequent & categories", "常用条": "Frequent bar",
    "：点「管理」选择常用网站，拖拽调整顺序，在管理模式下移除。": ": select Manage to add or remove sites. Drag to reorder.",
    "：按 Ctrl E 添加或编辑网站与分类，拖拽整理位置。": ": press Ctrl E to add or edit sites and categories, drag to arrange.",
    "侧边栏筛选": "Sidebar filter", "：输入关键词，快速定位网站或分类。": ": type a keyword to quickly find sites or categories.",
    "更高效地使用": "Work faster", "命令面板，搜网站或执行动作": "Command palette — search sites or run actions",
    "聚焦搜索框": "Focus the search box", "切换编辑模式": "Toggle edit mode", "用搜索引擎搜索关键词": "Search the web with the engine",
    "：主题色、玻璃透明度（含全透）、壁纸与暗度模糊都能改。": ": accent color, glass transparency (including full clear), wallpaper, dim and blur.",
    "：导出 JSON 备份、GitHub 同步，换设备也不丢。": ": export JSON backup and GitHub sync keep data safe across devices.",
    "这条引导可随时在 设置 → 帮助 → 新手引导 里重看。": "You can replay this guide anytime in Settings → Help → Getting started.",
    "整理未分类": "Tidy uncategorized", "按规则归类「导入」": "Auto-sort \"Import\"", "没有需要整理的网站": "Nothing to tidy",
    "从常用移除": "Remove from Frequent", "已调整常用顺序": "Frequent order updated",
    "Ctrl+Enter 用搜索引擎搜索": "Ctrl+Enter to search with the engine",
    "修改密码": "Change password", "当前密码": "Current password", "新密码": "New password", "确认新密码": "Confirm new password",
    "请输入当前密码": "Enter your current password", "当前密码不正确": "Current password is incorrect", "密码已修改": "Password changed",
    "删除账号": "Delete account", "账号已删除": "Account deleted",
    "确定清空所有收藏、待办和便签？此操作不可撤销。": "Clear all bookmarks, todos and notes? This cannot be undone.",
    "已恢复初始数据": "Data reset", "没有找到书签": "No bookmarks found", "文件是空的": "File is empty",
    "没有新的书签需要导入": "No new bookmarks to import", "没有找到预置书签": "No preset found",
    "图片读取失败": "Failed to read image", "壁纸加载失败，已恢复默认背景": "Wallpaper failed — restored default",
    "壁纸已保存到本地": "Wallpaper saved locally", "壁纸已应用（未能持久化）": "Wallpaper applied (not persisted)", "壁纸已应用": "Wallpaper applied",
    "图片地址不正确": "Invalid image URL", "请选择图片文件": "Please choose an image",
    "背景已切换": "Background changed", "紧凑模式": "Compact mode", "舒适模式": "Comfortable mode",
    "上传中…": "Uploading…", "拉取中…": "Pulling…", "已取消": "Cancelled", "上传失败": "Upload failed", "拉取失败": "Pull failed",
    "需要仓库和 Token": "Repo and token required", "先填写仓库和 Token": "Enter repo and token first", "仓库格式应为 owner/repo": "Repo must be owner/repo",
    "需要仓库名": "Repo name required", "已上传到 GitHub": "Uploaded to GitHub", "已从 GitHub 拉取": "Pulled from GitHub",
    "导入会替换当前所有数据，确定继续？": "Import will replace all data. Continue?",
    "拉取会替换当前所有数据，确定继续？": "Pull will replace all data. Continue?",
    "靛蓝": "Indigo", "紫罗兰": "Violet", "青绿": "Teal", "玫瑰": "Rose", "琥珀": "Amber", "天蓝": "Sky",
  };
  const EN_PATTERNS = [
    [/^(\d+) 个网站$/, "$1 sites"],
    [/^(\d+) 个网站 · 拖拽排序，拖到左侧分类可移动$/, "$1 sites · drag to reorder, drop on a sidebar category to move"],
    [/^(\d+) 个网站 · (\d+) 个分类$/, "$1 sites · $2 categories"],
    [/^还有 (\d+) 条…$/, "$1 more…"],
    [/^(\d+)时$/, "$1:00"],
    [/^(.+) · 湿度 (\d+)%$/, (m, a, b) => `${EN[a] || a} · Humidity ${b}%`],
    [/^最高 (-?\d+)° · 最低 (-?\d+)°$/, "High $1° · Low $2°"],
    [/^已移动到「(.+)」$/, (m, a) => `Moved to "${a}"`],
    [/^链接已存在于「(.+)」，仍要保存？$/, (m, a) => `Link already exists in "${a}". Save anyway?`],
    [/^删除分类「(.+)」及其中的 (\d+) 个网站？$/, (m, a, b) => `Delete category "${a}" and its ${b} sites?`],
    [/^已把 (\d+) 个书签整理进来$/, "Imported $1 bookmarks"],
    [/^已新增 (\d+) 个书签$/, "Added $1 bookmarks"],
    [/^导入完成：新增 (\d+) 个网站(?:，跳过 (\d+) 个重复)?(?:，忽略 (\d+) 个无效链接)?$/, (m, a, b, c) => `Imported: ${a} new sites${b ? `, skipped ${b} duplicates` : ""}${c ? `, ignored ${c} invalid links` : ""}`],
    [/^天气城市已切换到 (.+)$/, "Weather city set to $1"],
    [/^已上传 (.+)$/, "Uploaded $1"],
    [/^已拉取 (.+)$/, "Pulled $1"],
    [/^已登录：(.+)$/, "Signed in: $1"],
    [/^注册成功，欢迎 (.+)$/, "Registered — welcome, $1"],
    [/^已登录，欢迎回来 (.+)$/, "Signed in — welcome back, $1"],
    [/^已整理 (\d+) 个网站$/, "Tidied $1 sites"],
    [/^(\d+)\/(\d+) · ↑↓ 选择$/, "$1/$2 · ↑↓ select"],
    [/^删除账号「(.+)」及其所有数据？此操作不可撤销。$/, (m, a) => `Delete account "${a}" and all its data? This cannot be undone.`],
  ];
  function trText(s) {
    if (lang !== "en" || s === undefined || s === null) return s;
    const str = String(s);
    const m = str.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m) return str;
    const key = m[2];
    if (!key) return str;
    let out = null;
    if (Object.prototype.hasOwnProperty.call(EN, key)) out = EN[key];
    else {
      for (const [re, rep] of EN_PATTERNS) {
        if (re.test(key)) { out = key.replace(re, rep); break; }
      }
    }
    if (out === null || out === undefined) return str;
    return m[1] + out + m[3];
  }
  const TL = trText;
  const textOrig = new WeakMap();
  const attrOrig = new WeakMap();
  function setText(el, zh) {
    if (!el) return;
    const s = String(zh);
    el.textContent = lang === "en" ? trText(s) : s;
    const tn = el.firstChild;
    if (tn && tn.nodeType === 3) textOrig.set(tn, { zh: s });
  }
  function translateDOM(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        const p = n.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(p.tagName)) return NodeFilter.FILTER_REJECT;
        if (p.closest("[data-no-i18n], option")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let n;
    while ((n = walker.nextNode())) {
      let rec = textOrig.get(n);
      if (!rec) { rec = { zh: n.nodeValue }; textOrig.set(n, rec); }
      n.nodeValue = lang === "en" ? trText(rec.zh) : rec.zh;
    }
    root.querySelectorAll("input, textarea, button, a, [title], [aria-label], [placeholder]").forEach((el) => {
      if (el.hasAttribute("data-attr-manual")) return;
      let rec = attrOrig.get(el);
      if (!rec) {
        rec = { title: el.getAttribute("title"), placeholder: el.getAttribute("placeholder"), aria: el.getAttribute("aria-label") };
        attrOrig.set(el, rec);
      }
      for (const [attr, key] of [["title", "title"], ["placeholder", "placeholder"], ["aria-label", "aria"]]) {
        const orig = rec[key];
        if (orig === null || orig === undefined) continue;
        el.setAttribute(attr, lang === "en" ? trText(orig) : orig);
      }
    });
  }

  /* ══════════ view / runtime state ══════════ */
  let view = { type: "home" };
  let searchOrigin = null;
  // Unsubmitted text never goes to storage or to exported/synced backups.
  const draftInputs = ["todoInput", "calcInput", "jsonInput", "b64Input", "tsInput"];
  let drafts = Object.create(null);
  let todoFilter = "all", todoLimit = 100;
  function discardDrafts() {
    drafts = Object.create(null);
    todoFilter = "all";
    todoLimit = 100;
    viewEl.removeAttribute("data-owner");
    searchOrigin = null;
  }
  function preserveDrafts() {
    if (viewEl.dataset.owner !== storageKey()) return;
    for (const name of draftInputs) {
      const input = $(name);
      if (input) drafts[name] = input.value;
    }
    const tab = viewEl.querySelector("#toolTabs .on");
    if (tab) drafts.tool = tab.dataset.tool;
  }
  function restoreDrafts() {
    viewEl.dataset.owner = storageKey();
    for (const name of draftInputs) {
      const input = $(name);
      if (input && drafts[name]) input.value = drafts[name];
    }
    if (view.type === "toolbox" && drafts.tool) {
      toolTab(drafts.tool);
      if (drafts.calcInput) calcEval();
      if (drafts.tsInput) tsConvert();
    }
  }
  let editing = false;
  let sideQuery = "";
  let weatherData = null;
  let weatherError = false;
  let fxRates = null;
  let fxError = false;
  let localWallpaper = null;
  let wpToken = 0;

  const viewEl = $("view");
  const viewScroll = $("viewScroll");
  const sideNav = $("sideNav");
  const searchInput = $("search");
  const sideFilter = $("sideFilter");

  /* ══════════ theme / appearance ══════════ */
  const themeIcon = $("themeIcon");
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
  function applyGlass() {
    document.body.dataset.glass = state.glass || "standard";
  }
  function wallpaperUrl() {
    const wp = state.wallpaper || "aurora";
    if (wp === "daily") return `https://picsum.photos/seed/bento-${new Date().toISOString().slice(0, 10)}/1920/1200`;
    if (wp === "custom") {
      if (state.wallpaperLocal) return localWallpaper || "";
      return state.wallpaperUrl || "";
    }
    return "";
  }
  function applyWallpaper() {
    const wp = state.wallpaper || "aurora";
    const url = wallpaperUrl();
    const el = $("wallpaper");
    const orbs = $("orbs");
    const token = ++wpToken;
    const scrim = Math.min(85, Math.max(0, Number(state.wallpaperScrim ?? 72)));
    const blur = Math.min(24, Math.max(0, Number(state.wallpaperBlur ?? 0)));
    el.style.setProperty("--wp-scrim", String(scrim / 100));
    el.style.setProperty("--wp-blur", `${blur}px`);
    el.style.setProperty("--wp-scale", blur > 0 ? "1.06" : "1");
    orbs.style.display = wp === "none" ? "none" : "";
    if (!url) {
      el.classList.remove("on");
      el.style.backgroundImage = "";
      document.body.classList.remove("has-wallpaper");
      if (wp === "custom" && state.wallpaperLocal) {
        idbGet(wallpaperKey()).then((data) => {
          if (token !== wpToken) return;
          if (data) { localWallpaper = data; applyWallpaper(); }
        });
      }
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
    $("themeBtn").title = lang === "en" ? (theme === "dark" ? "Switch to light" : "Switch to dark") : (theme === "dark" ? "切换到浅色" : "切换到深色");
    $("themeBtn").setAttribute("aria-label", $("themeBtn").title);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#05060a" : "#e6eaf1");
    applyAccent();
    const row = $("accentRow");
    if (row) renderAccentRow(row);
  }
  function toggleTheme(e) {
    const targetState = state;
    const apply = () => {
      if (state !== targetState) return;
      const current = document.documentElement.dataset.theme;
      state.theme = current === "dark" ? "light" : "dark";
      applyTheme();
      save();
    };
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const btn = smallScreen.matches ? $("moreBtn") : $("themeBtn");
      const rect = btn.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const vt = document.startViewTransition(apply);
      vt.ready.then(() => {
        document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 420, easing: "cubic-bezier(.22,1,.36,1)", pseudoElement: "::view-transition-new(root)" });
      });
    } else {
      apply();
    }
  }
  function toggleDensity() {
    state.density = state.density === "compact" ? "comfortable" : "compact";
    applyDensity();
    renderDensitySeg();
    save();
    toast(state.density === "compact" ? "紧凑模式" : "舒适模式");
  }
  function cycleGlass() {
    const order = ["standard", "clear", "full"];
    state.glass = order[(order.indexOf(state.glass || "standard") + 1) % order.length];
    applyGlass();
    renderGlassSeg();
    save();
    toast(state.glass === "full" ? "已切换为全透模式" : state.glass === "clear" ? "已切换为通透模式" : "已切换为标准模式");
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
  $("themeBtn").addEventListener("click", toggleTheme);
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => { if (!state.theme) applyTheme(); });

  async function processWallpaperFile(file) {
    if (!file || !/^image\//.test(file.type)) { toast("请选择图片文件"); return; }
    try {
      const url = URL.createObjectURL(file);
      const img = await new Promise((res, rej) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => rej(new Error("img"));
        im.src = url;
      });
      const max = 1920;
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      const scale = Math.min(1, max / Math.max(w, h));
      w = Math.max(1, Math.round(w * scale));
      h = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.84);
      localWallpaper = dataUrl;
      const ok = await idbSet(wallpaperKey(), dataUrl);
      state.wallpaper = "custom";
      state.wallpaperLocal = true;
      state.wallpaperUrl = "";
      applyWallpaper();
      renderWallpaperSeg();
      save();
      toast(ok ? "壁纸已保存到本地" : "壁纸已应用（未能持久化）");
    } catch {
      toast("图片读取失败");
    }
  }

  /* Toolbar controls share one menu on small screens. */
  const smallScreen = matchMedia("(max-width: 900px)");
  const desk = createBentoDesk({
    $, esc, icon, uid, store, owner: storageKey, getState: () => state, getView: () => view,
    language: () => lang, allSites, rerender, renderView, refreshDock, go, hostOf,
    save, copyText, recordHit, toast, rankedSites, setFrequent, readSharedState,
    listing: () => listing
  });
  const directory = createBentoDirectory({
    $, desk, esc, icon, uid, getView: () => view, getState: () => state, go, allSites,
    lang: () => lang, toast, hostOf, matchSite, copyText, renderSidebar, readSharedState, setSidebar,
    openSiteDialog, typedUrl, renderView, preview: !!scope
  });
  const moreMenu = $("moreMenu");
  const hideShortcutKeys = () => document.body.classList.remove("show-home-keys");
  window.addEventListener("blur", hideShortcutKeys);
  document.addEventListener("keyup", e => { if (e.key === "Alt") hideShortcutKeys(); });
  const customizeHome = $("customHomeBtn");
  function positionHomeControl() {
    const slot = !smallScreen.matches && $("homeControls");
    if (slot) slot.append(customizeHome);
    else if (!moreMenu.contains(customizeHome)) moreMenu.insertBefore(customizeHome, $("cmdkBtn"));
  }
  smallScreen.addEventListener("change", positionHomeControl);
  const engineMenu = $("engineMenu");
  function closeToolbarMenus(restoreFocus = false) {
    const opener = !engineMenu.classList.contains("hidden") ? $("engineBtn")
      : moreMenu.classList.contains("expanded") ? $("moreBtn") : null;
    engineMenu.classList.add("hidden");
    moreMenu.classList.remove("expanded");
    $("engineBtn").setAttribute("aria-expanded", "false");
    $("moreBtn").setAttribute("aria-expanded", "false");
    if (opener && restoreFocus) opener.focus();
  }
  function openEngineMenu() {
    const opening = engineMenu.classList.contains("hidden");
    closeToolbarMenus();
    if (!opening) return;
    engineMenu.innerHTML = ENGINES.map(engine =>
      `<button type="button" data-engine="${engine.id}" aria-pressed="${engine.id === currentEngine().id}">
        <span>${esc(TL(engine.label))}</span><kbd>${engine.aliases[0]}</kbd>
      </button>`
    ).join("");
    $("engineBtn").setAttribute("aria-expanded", "true");
    engineMenu.classList.remove("hidden");
    const edge = $("engineBtn").getBoundingClientRect().right - engineMenu.offsetParent.getBoundingClientRect().left;
    engineMenu.style.left = Math.max(8, edge - engineMenu.offsetWidth) + "px";
    engineMenu.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }
  engineMenu.addEventListener("click", (e) => {
    const option = e.target.closest("[data-engine]");
    if (!option) return;
    state.engine = option.dataset.engine;
    renderEngine();
    if (searchInput.value.trim()) applySearchFilter();
    save();
    closeToolbarMenus();
    searchInput.focus();
  });
  $("moreBtn").addEventListener("click", () => {
    const opening = !moreMenu.classList.contains("expanded");
    closeToolbarMenus();
    if (!opening) return;
    moreMenu.classList.add("expanded");
    $("moreBtn").setAttribute("aria-expanded", "true");
    moreMenu.querySelector("button").focus({ preventScroll: true });
  });
  moreMenu.addEventListener("click", (e) => {
    if (smallScreen.matches && e.target.closest("button")) closeToolbarMenus();
  });
  function dismissToolbarPopup(e) {
    if ($("engineBtn").getAttribute("aria-expanded") === "true" && !e.target.closest("#engineMenu, #engineBtn")) closeToolbarMenus();
    if (moreMenu.classList.contains("expanded") && !e.target.closest("#moreBtn, #moreMenu")) closeToolbarMenus();
  }
  document.addEventListener("pointerdown", dismissToolbarPopup);
  document.addEventListener("focusin", dismissToolbarPopup);
  window.addEventListener("resize", () => closeToolbarMenus());
  document.addEventListener("keydown", (e) => {
    const popup = !engineMenu.classList.contains("hidden") ? engineMenu
      : moreMenu.classList.contains("expanded") ? moreMenu : null;
    if (!popup) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeToolbarMenus(true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const items = [...popup.querySelectorAll("button")].filter(b => b.offsetWidth && !b.disabled);
      const i = items.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : -1);
      items[(i + items.length) % items.length]?.focus();
    }
  });
  function setSidebar(open) {
    const shown = smallScreen.matches && open;
    document.body.classList.toggle("side-open", shown);
    $("sidebarToggle").setAttribute("aria-expanded", String(shown));
    $("sidebar").inert = smallScreen.matches && !shown;
    document.querySelector(".content").inert = shown;
  }
  smallScreen.addEventListener("change", () => { setSidebar(false); closeToolbarMenus(); renderSidebar(); });
  setSidebar(false);
  $("sidebarToggle").addEventListener("click", () => {
    setSidebar(true);
    $("brandHomeBtn").focus({ preventScroll: true });
  });
  $("sidebarBackdrop").addEventListener("click", () => setSidebar(false));
  $("brandHomeBtn").addEventListener("click", () => go({ type: "home" }));

  /* ══════════ clock ══════════ */
  const WEEK = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  const WEEK_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTH_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function tick() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const clock = $("clock");
    if (clock) clock.innerHTML = `${hh}:${mm}<small>:${String(now.getSeconds()).padStart(2, "0")}</small>`;
    const date = $("date");
    if (date) {
      date.textContent = lang === "en"
        ? `${WEEK_EN[now.getDay()]}, ${MONTH_EN[now.getMonth()]} ${now.getDate()}`
        : `${now.getMonth() + 1} 月 ${now.getDate()} 日 · ${WEEK[now.getDay()]}`;
    }
    const h = now.getHours();
    const greet = lang === "en"
      ? (h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening")
      : (h < 5 ? "夜深了" : h < 9 ? "早上好" : h < 12 ? "上午好" : h < 14 ? "中午好" : h < 18 ? "下午好" : "晚上好");
    const displayName = !currentUser && state.name === "访客" ? TL(state.name) : state.name;
    const greeting = $("greeting");
    if (greeting) greeting.innerHTML = lang === "en" ? `${greet}, <b>${esc(displayName)}</b>` : `${greet}，<b>${esc(displayName)}</b>`;
    const sideName = $("sideName");
    if (sideName && sideName.textContent !== displayName) sideName.textContent = displayName;
    const sideAvatar = $("sideAvatar");
    const initial = (displayName.trim()[0] || "G").toUpperCase();
    if (sideAvatar && sideAvatar.textContent !== initial) sideAvatar.textContent = initial;
  }
  tick();
  setInterval(() => { if (!document.hidden && $("clock")) tick(); }, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });

  /* ══════════ data helpers ══════════ */
  function allSites() {
    const out = [];
    for (const cat of state.categories) for (const site of cat.items) out.push({ cat, catId: cat.id, site });
    return out;
  }
  function faviconHTML(url, title) {
    const host = hostOf(url);
    const letter = esc(Array.from((title || host || "?").trim())[0]?.toUpperCase() || "?");
    const hue = catHue(host || title || "?");
    return `<span class="fav-box" aria-hidden="true"><img class="fav-img" src="https://${esc(host)}/favicon.ico" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"
       data-host="${esc(host)}" onerror="favFail(this)"
       onload="favOk(this)"><span class="fav" style="background:linear-gradient(145deg,hsl(${hue} 62% 55%),hsl(${(hue + 40) % 360} 62% 48%))">${letter}</span></span>`;
  }
  window.favOk = function (img) {
    img.classList.add("ok");
    const fb = img.nextElementSibling;
    if (fb) fb.style.display = "none";
  };
  window.favFail = function (img) {
    img.style.display = "none";
    const fb = img.nextElementSibling;
    if (fb) fb.style.display = "grid";
  };

  function recordHit(url) {
    const h = state.hits[url] || { count: 0, last: 0 };
    h.count += 1;
    h.last = Date.now();
    state.hits[url] = h;
    save();
    if ($("recentList")) renderRecent();
  }

  /* ══════════ sidebar ══════════ */
  const VIEW_LABELS = { home: "首页", explore: "发现广场", templates: "工作区模板", all: "我的收藏", todos: "待办", notes: "便签", pomodoro: "专注", toolbox: "工具箱", fx: "汇率" };

  // This is a device layout preference, separate from the user's category groups.
  const RAIL_KEY = "bento-nav-rail";
  const collapseBtn = $("sidebarCollapseBtn");
  let preferRail = store.getItem(RAIL_KEY) === "1";
  function toggleNavRail() {
    if (smallScreen.matches) return;
    preferRail = !preferRail;
    try { store.setItem(RAIL_KEY, preferRail ? "1" : "0"); } catch { /* keep this page's preference */ }
    hideSideAddMenu();
    const returnFocus = $("sidebar").contains(document.activeElement);
    renderSidebar();
    if (returnFocus) collapseBtn.focus({ preventScroll: true });
  }
  collapseBtn.addEventListener("click", toggleNavRail);
  sideNav.addEventListener("click", (e) => {
    if (!e.target.closest(".rail-categories")) return;
    sideFilter.value = sideQuery = "";
    toggleNavRail();
    const target = sideNav.querySelector('.nav-group:not(.collapsed) [data-view="category"].active') || $("sideAddCat");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest" });
  });

  function sideMatches() {
    const q = sideQuery.trim().toLowerCase();
    return q ? rankedSites(q).slice(0, 8) : [];
  }
  function navItemHTML({ viewType, label, iconName, count, active, catId, hue, rawLabel }) {
    const style = hue !== undefined ? ` style="--hue:${hue}"` : "";
    const name = esc(rawLabel ? label : TL(label));
    return `<button class="nav-item${active ? " active" : ""}" data-view="${viewType}"${catId ? ` data-cat="${catId}"` : ""} data-attr-manual title="${name}" aria-label="${name}"${active ? ' aria-current="page"' : ""}>
      <span class="nav-ico${catId ? " cat-ico" : ""}"${style}>${icon(iconName)}</span>
      <span class="nav-label"${rawLabel ? " data-no-i18n" : ""}>${esc(label)}</span>
      ${count !== undefined && count !== null ? `<span class="nav-count">${count}</span>` : ""}
    </button>`;
  }
  function renderSidebar() {
    const rail = preferRail && !smallScreen.matches;
    document.body.classList.toggle("nav-rail", rail);
    const action = TL(rail ? "展开侧边栏" : "收起侧边栏");
    collapseBtn.setAttribute("aria-expanded", String(!rail));
    collapseBtn.setAttribute("aria-label", action);
    collapseBtn.title = action + (/Mac/.test(navigator.platform) ? " (⌘+\\)" : " (Ctrl+\\)");
    const q = rail ? "" : sideQuery.trim().toLowerCase();
    const total = state.categories.reduce((n, c) => n + c.items.length, 0);
    const openTodos = state.todos.filter((t) => !t.done).length;
    const isActive = (type, catId) => view.type === type && (type !== "category" || view.catId === catId);
    let html = `<div class="nav-top">`;
    html += navItemHTML({ viewType: "home", label: "工作台", iconName: "home", active: isActive("home") });
    html += navItemHTML({ viewType: "explore", label: "发现广场", iconName: "compass", active: isActive("explore") });
    html += navItemHTML({ viewType: "templates", label: "工作区模板", iconName: "layout", active: isActive("templates") });
    html += navItemHTML({ viewType: "all", label: "我的收藏", iconName: "bookmark", count: total, active: isActive("all") });
    html += `<button type="button" class="nav-item capture-nav" data-library="quick" aria-label="快捷收藏" title="快捷收藏">
      <span class="nav-ico">${icon("plus")}</span><span class="nav-label">快捷收藏</span><kbd class="desktop-ui">Ctrl V</kbd></button>`;
    html += `</div>`;
    if (q) {
      const matches = sideMatches();
      html += `<div class="nav-results"><div class="nav-results-head">网站</div>` +
        (matches.length
          ? matches.map(({ cat, site }) => `<a class="nav-result" href="${esc(site.url)}" target="_blank" rel="noopener noreferrer" data-open-site data-cat="${cat.id}" data-id="${site.id}" data-url="${esc(site.url)}">
              <span class="nav-result-icon">${faviconHTML(site.url, site.title)}</span>
              <span class="nav-result-name" data-no-i18n>${highlightText(site.title, q)}</span>
              <span class="nav-result-cat" data-no-i18n>${esc(cat.name)}</span>
            </a>`).join("")
          : `<div class="nav-empty">没有匹配的网站</div>`) +
        `</div>`;
    }
    const collapsed = new Set(state.sidebarCollapsed || []);
    const group = (key, label, items, alwaysShow, rawLabel) => {
      if (!items.length && !alwaysShow) return "";
      return `<div class="nav-group${collapsed.has(key) ? " collapsed" : ""}" data-group="${key}">
        <div class="nav-group-head">
          <button class="nav-group-toggle" type="button" data-act="toggle-group" data-group="${key}"><span class="chev">${icon("chev")}</span><span${rawLabel ? " data-no-i18n" : ""}>${esc(label)}</span><span class="group-count">${items.length}</span></button>
          ${key === "tools" ? "" : `<button class="group-add" type="button" data-add-cat-group="${key}" title="在此分组新建分类" aria-label="在此分组新建分类">${icon("plus")}</button>`}
        </div>
        <div class="nav-group-items">${items.join("")}</div>
      </div>`;
    };

    const toolDefs = [
      { view: "todos", label: "待办", iconName: "check", count: openTodos },
      { view: "notes", label: "便签", iconName: "note" },
      { view: "pomodoro", label: "专注", iconName: "timer", count: pomo.running ? pomoLabel() : "" },
      { view: "toolbox", label: "工具箱", iconName: "toolbox" },
      { view: "fx", label: "汇率", iconName: "fx" },
    ];
    const tools = toolDefs
      .filter((t) => matchSite(t.label.toLowerCase(), q))
      .map((t) => navItemHTML({ viewType: t.view, label: t.label, iconName: t.iconName, count: t.count, active: isActive(t.view) }));
    // A collapsed tools group or a previous filter must not remove the rail's shortcuts.
    if (rail) {
      sideNav.innerHTML = html +
        `<button type="button" class="nav-item rail-categories${view.type === "category" ? " active" : ""}" title="浏览分类" aria-label="浏览分类">
          <span class="nav-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg></span>
        </button>
        <div class="rail-tools">${tools.join("")}</div>`;
      translateDOM(sideNav);
      return;
    }
    html += group("tools", "工具", tools);

    if (!q) {
      html += `<div class="side-cat-head"><span class="side-cat-title">分类</span><button class="side-cat-add" id="sideAddCat" type="button" title="新建分类或大分类" aria-label="新建分类或大分类">${icon("plus")}</button></div>`;
    }
    for (const def of allGroupDefs()) {
      const mine = state.categories.filter((c) => categoryGroupKey(c) === def.key && matchSite(c.name.toLowerCase(), q));
      const items = mine.map((c) => navItemHTML({
        viewType: "category",
        label: c.name,
        iconName: catIconKey(c.name),
        count: c.items.length,
        active: isActive("category", c.id),
        catId: c.id,
        hue: catHue(c.name),
        rawLabel: true,
      }));
      html += group(def.key, def.label, items, !def.builtin && !q, !def.builtin);
    }
    sideNav.innerHTML = html;
    translateDOM(sideNav);
  }

  /* ══════════ view router ══════════ */
  function viewTitleText() {
    if (view.type === "category") {
      const c = state.categories.find((x) => x.id === view.catId);
      return c ? c.name : "分类";
    }
    return VIEW_LABELS[view.type] || "Bento";
  }
  function go(next, { top = 0, painted = 0 } = {}) {
    hideShortcutKeys();
    if (!next || !next.type) return;
    if (next.type === "category" && !state.categories.some((c) => c.id === next.catId)) return;
    desk.leaveView();
    view = next;
    if (view.type === "home") {
      try { store.setItem(storageKey() + "-visited-home", "1"); } catch { /* optional */ }
    }
    searchOrigin = null;
    searchInput.value = "";
    searchActive = -1;
    sideQuery = "";
    if (sideFilter) sideFilter.value = "";
    setSidebar(false);
    renderSidebar();
    renderView(painted);
    viewScroll.scrollTop = top;
    hideCtx();
  }
  function rerender() {
    renderSidebar();
    renderView();
  }

  function frequentSites() {
    const hidden = new Set(state.freqHidden || []);
    const order = new Map(state.freqOrder.map((url, i) => [url, i]));
    const orderIdx = row => order.get(row.link) ?? Infinity;
    const all = allSites()
      .map(x => ({ ...x, link: normKey(x.site.url), hit: state.hits[x.site.url] || { count: 0, last: 0 } }))
      .filter(x => !hidden.has(x.link));
    const chosen = [];
    const used = new Set();
    const addPinned = (x) => {
      const k = x.link;
      if (used.has(k)) return;
      used.add(k);
      chosen.push(x);
    };
    const push = (x) => {
      if (chosen.length >= 8) return;
      const k = x.link;
      if (used.has(k)) return;
      used.add(k);
      chosen.push(x);
    };
    all.filter((x) => x.site.pinned).sort((a, b) => (orderIdx(a) - orderIdx(b)) || (b.hit.count - a.hit.count) || (b.hit.last - a.hit.last)).forEach(addPinned);
    all.filter((x) => !x.site.pinned && x.hit.count > 0).sort((a, b) => (b.hit.count - a.hit.count) || (b.hit.last - a.hit.last)).forEach(push);
    for (let depth = 0; chosen.length < 8; depth++) {
      let any = false;
      for (const c of state.categories) {
        const site = c.items[depth];
        if (!site) continue;
        any = true;
        const k = normKey(site.url);
        if (used.has(k) || hidden.has(k)) continue;
        used.add(k);
        chosen.push({ cat: c, catId: c.id, site, hit: state.hits[site.url] || { count: 0, last: 0 } });
        if (chosen.length >= 8) break;
      }
      if (!any) break;
    }
    return chosen;
  }
  function setFrequent(input, on, hide = !on) {
    const sites = Array.isArray(input) ? input : [input];
    const keys = new Set(sites.map(site => normKey(site.url)));
    for (const site of sites) site.pinned = on;
    state.freqOrder = state.freqOrder.filter(link => !keys.has(link));
    if (on) state.freqOrder = state.freqOrder.concat([...keys]);
    state.freqHidden = hide ? [...new Set([...state.freqHidden, ...keys])]
      : state.freqHidden.filter(link => !keys.has(link));
  }

  function tileHTML(cat, site, i, q = "") {
    const host = hostOf(site.url);
    return `<div class="tile spot${site.pinned ? " pinned" : ""}" data-cat="${cat.id}" data-id="${site.id}" data-url="${esc(site.url)}" data-title="${esc(site.title)}"
        draggable="true" style="--i:${i}">
      <a class="tile-main" href="${esc(site.url)}" target="_blank" rel="noopener noreferrer" data-open-site data-cat="${cat.id}" data-id="${site.id}" data-url="${esc(site.url)}" title="${esc(site.title)} · ${esc(site.url)}">
        <span class="tile-icon">${faviconHTML(site.url, site.title)}</span>
        <span class="tile-name" data-no-i18n>${highlightText(site.title, q)}</span>
        <span class="tile-host" data-no-i18n>${esc(host)}</span>
      </a>
      ${site.pinned ? `<span class="tile-pin" title="${TL("已置顶")}">${PIN_SVG}</span>` : ""}
      <span class="tile-actions">
        <button class="mini-act" data-act="edit-site" title="${TL("编辑")}">${icon("edit")}</button>
        <button class="mini-act del" data-act="del-site" title="${TL("删除")}">${icon("trash")}</button>
      </span>
    </div>`;
  }

  // Keep the workbench in reach even after pinning a large selection.
  const dock = { key: "", limit: 8 };
  function homeDockHTML() {
    const space = desk.activeSpace();
    const key = storageKey() + "/" + (space?.id || "");
    if (dock.key !== key) { dock.key = key; dock.limit = 8; }
    const freq = space ? desk.entriesFor(space) : frequentSites();
    if (freq.length <= 8) dock.limit = 8;
    const total = state.categories.reduce((n, c) => n + c.items.length, 0);
    const removeLabel = space ? "从工作区移除" : "从常用移除";
    const freqHtml = freq.slice(0, dock.limit).map(({ cat, site }, i) => `<div class="freq-tile spot" data-cat="${cat.id}" data-id="${site.id}" data-url="${esc(site.url)}" data-title="${esc(site.title)}" draggable="true">
      <a class="freq-main" href="${esc(site.url)}" target="_blank" rel="noopener noreferrer" data-open-site data-cat="${cat.id}" data-id="${site.id}" data-url="${esc(site.url)}" data-title="${esc(site.title)}" title="${esc(site.title)} · ${esc(site.url)}">
        <span class="freq-ico">${faviconHTML(site.url, site.title)}${i < 8 ? `<kbd class="freq-key desktop-ui" aria-hidden="true">${i + 1}</kbd>` : ""}</span>
        <span class="freq-name" data-no-i18n>${esc(site.title)}</span>
        ${space ? `<span class="space-host" data-no-i18n>${esc(hostOf(site.url))}</span>` : ""}
        ${!space && site.pinned ? `<span class="freq-pin">${PIN_SVG}</span>` : ""}
      </a>
      <button class="freq-remove" type="button" data-act="unpin-freq" data-cat="${cat.id}" data-id="${site.id}" title="${removeLabel}" aria-label="${removeLabel}">×</button>
    </div>`).join("");
    const addTile = `<button class="freq-tile freq-add spot" type="button" data-act="add-frequent" title="手动添加常用">
        <span class="freq-add-ico">${icon("plus")}</span>
        <span class="freq-name">添加常用</span>
      </button>`;
    const welcome = total ? "" : `<section class="card spot welcome-card anim" style="--i:1">
        <div>
          <h3>欢迎使用 Bento</h3>
          <p>从发现广场挑选工具，或粘贴网址加入收藏。</p>
        </div>
        <div class="welcome-actions">
          <button class="btn" type="button" data-go="explore">从发现广场挑选</button>
          <button class="btn primary" type="button" data-act="add-site">添加第一个网站</button>
          <button class="btn" type="button" data-act="import-browser">导入书签</button>
        </div>
      </section>`;
    if (!total && !space && !state.workspaces.length) return welcome;
    const hotkeys = freq.length ? `<span class="desk-hotkey desktop-ui" title="${TL("按顺序打开常用网站")}">Alt + ${freq.length > 1 ? "1–" + Math.min(freq.length, 8) : "1"}</span>` : "";
    const actions = space ? desk.spaceActions(freq.length) : `<div class="space-actions">
      <button class="manage-freq" data-act="manage-frequent" aria-pressed="${editing}">${editing ? "完成" : "管理"}</button>
      <button class="add-freq-link desktop-ui" type="button" data-act="add-frequent">${icon("plus")}添加常用</button>
      <button class="btn ghost sm" data-go="all">我的收藏${icon("chev")}</button>
    </div>`;
    const list = space && !freq.length
      ? `<button class="space-empty" type="button" data-desk="edit-space">${icon("plus")}添加到工作区</button>`
      : `<div class="freq-row${freq.length ? "" : " is-empty"}${space && freq.length <= 4 ? " short-space" : ""}">${freqHtml}${space ? "" : addTile}</div>`;
    const rest = freq.length - dock.limit;
    const pages = freq.length > 8 ? `<div class="dock-pages" data-no-i18n>
      ${rest > 0 ? `<button type="button" data-act="more-shortcuts">${lang === "en" ? "Show more" : "展开更多"} · ${rest}</button>` : ""}
      ${dock.limit > 8 ? `<button type="button" data-act="less-shortcuts">${lang === "en" ? "Collapse" : "收起"}</button>` : ""}
    </div>` : "";
    return `<section class="freq-section${space ? " named-space" : ""}">
      <div class="section-head">${desk.workspaceTabs(hotkeys)}${actions}</div>
      ${!total && !space ? welcome : list}${pages}
    </section>`;
  }
  function refreshDock() {
    const mount = $("homeDock");
    if (!mount) return;
    mount.innerHTML = homeDockHTML();
    translateDOM(mount);
  }
  function homeHTML() {
    return `<div id="homeDock">${homeDockHTML()}</div>
      <div class="workspace-head desktop-ui"><h2>工作台</h2><div id="homeControls">
        <button class="toolbar-btn help-btn" type="button" data-desk="help" aria-label="快捷键" title="快捷键 (?)" aria-keyshortcuts="?">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true">
            <rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.3m3.55 0h.3m3.55 0h.3m3.55 0h.3M6 12h.3m3.55 0h.3m3.55 0h.3m3.55 0h.3M8 15h8"/>
          </svg>
        </button>
      </div></div>
      <div class="home-grid">${homeWidgetsHTML()}</div>`;
  }

  function homeWidgetsHTML() {
    const cards = {
      hero: `
          <div class="clock-info">
            <div class="hello" id="greeting"></div>
            <div class="clock" id="clock"></div>
            <div class="date" id="date"></div>
          </div>
          <div class="hero-stats">
            <div class="stat"><b id="statSites">0</b>收藏网站</div>
            <div class="stat"><b id="statCats">0</b>分类</div>
            <div class="stat"><b id="statTodos">0</b>待办</div>
          </div>
      `,
      weather: `
          <div class="card-head">
            <div class="card-title">${icon("cloud", "widget-icon desktop-ui")}天气 <span id="weatherCity">${esc(state.city)}</span></div>
            <button class="spacer mini-btn" data-act="weather-refresh" title="刷新天气">${icon("refresh")}</button>
          </div>
          <div id="weatherBody"><div class="weather-skeleton"></div></div>
      `,
      todo: `
          <div class="card-head"><div class="card-title">${icon("check", "widget-icon desktop-ui")}待办 <span id="todoCount">0</span></div><button class="mini-link" data-go="todos">全部</button></div>
          <div class="todo-list" id="todoList"></div>
          <form class="todo-add" id="todoForm">${icon("plus")}<input id="todoInput" aria-label="添加待办" type="text" placeholder="添加一件要做的事，回车确认" autocomplete="off" /></form>
      `,
      notes: `
          <div class="card-head"><div class="card-title">${icon("note", "widget-icon desktop-ui")}便签</div><span class="spacer saved-hint" id="savedHint">已保存</span><button class="mini-link" data-go="notes">展开</button></div>
          <textarea id="note" aria-label="便签" placeholder="随手记点什么……内容会自动保存在本地"></textarea>
          <div class="note-footer desktop-ui">
            <span id="noteLength" data-no-i18n></span>
            <button type="button" data-act="copy-note">${icon("duplicate")}复制便签</button>
          </div>
      `,
      recent: `
          <div class="card-head"><div class="card-title">${icon("history", "widget-icon desktop-ui")}最近打开</div></div>
          <div id="recentList"></div>
      `,
    };
    const visible = state.homeWidgets.filter(widget => widget.visible);
    const spans = BentoDesk.columns(visible);
    return visible.map(({ id, height }, i) => {
      const label = TL(HOME_WIDGETS[id]) + " · " + TL("拖动排序，点击自定义首页");
      const grip = visible.length < 2 ? "" : `<button type="button" class="widget-grip" draggable="true" title="${label}" aria-label="${label}">
        <svg width="20" height="12" viewBox="0 0 20 12" fill="currentColor" aria-hidden="true">
          <circle cx="4" cy="3" r="1.5"/><circle cx="10" cy="3" r="1.5"/><circle cx="16" cy="3" r="1.5"/>
          <circle cx="4" cy="9" r="1.5"/><circle cx="10" cy="9" r="1.5"/><circle cx="16" cy="9" r="1.5"/>
        </svg>
      </button>`;
      const handle = `<button class="widget-size" type="button" title="${TL("拖动调整大小，点击设置")}" aria-label="${TL(HOME_WIDGETS[id])} · ${TL("拖动调整大小，点击设置")}">
        <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
          <path d="m3 13 10-10m-4 10 4-4"/>
        </svg>
      </button>`;
      return `<section class="card spot ${id} span-${spans[i]} anim" data-widget-id="${id}" data-height="${height}"
        style="--i:${i + 1};--card-height:${height}px">${grip}${cards[id]}${handle}</section>`;
    }).join("");
  }

  function applyWidgetLayout(list) {
    const visible = list.filter(item => item.visible);
    const spans = BentoDesk.columns(visible);
    const cards = viewEl.querySelectorAll(".home-grid > [data-widget-id]");
    if (cards.length !== visible.length) return;
    cards.forEach((card, i) => {
      card.classList.remove("span-4", "span-6", "span-8", "span-12");
      card.classList.add("span-" + spans[i]);
      card.dataset.height = visible[i].height;
      card.style.setProperty("--card-height", visible[i].height + "px");
    });
  }

  function moveWidget(source, target) {
    const visible = state.homeWidgets.filter(w => w.visible);
    const from = visible.findIndex(w => w.id === source.dataset.widgetId);
    const to = visible.findIndex(w => w.id === target.dataset.widgetId);
    if (from < 0 || to < 0 || from === to) return;
    const ticket = desk.begin(["homeWidgets"]);
    state.homeWidgets = BentoDesk.moveVisible(state.homeWidgets, from, to);
    save();
    desk.remember(ticket, TL("已调整组件顺序"));

    // Keep the live inputs, drafts and textarea selection instead of rerendering.
    source.classList.remove("anim");
    if (from < to) target.after(source);
    else target.before(source);
    applyWidgetLayout(state.homeWidgets);
  }

  viewEl.addEventListener("click", e => {
    if (e.target.closest(".widget-grip")) openCustomHome(e.target.closest("[data-widget-id]").dataset.widgetId);
  });
  viewEl.addEventListener("pointerdown", e => {
    const grip = e.target.closest(".widget-grip");
    if (grip) grip.draggable = e.pointerType === "mouse";
  });
  viewEl.addEventListener("dragstart", e => {
    const grip = e.target.closest(".widget-grip");
    if (!grip || !grip.draggable || smallScreen.matches) return;
    const source = grip.closest("[data-widget-id]");
    const grid = source.parentElement;
    const box = source.getBoundingClientRect();
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("application/x-bento-widget", source.dataset.widgetId);
    e.dataTransfer.setDragImage(source, e.clientX - box.left, e.clientY - box.top);
    source.classList.add("widget-dragging");

    const drag = new AbortController();
    const options = { signal: drag.signal };
    let active = null;
    const highlight = card => {
      if (card === active) return;
      active?.classList.remove("widget-drop-target");
      active = card;
      active?.classList.add("widget-drop-target");
    };
    const finish = () => {
      drag.abort();
      highlight(null);
      source.classList.remove("widget-dragging");
    };
    grid.addEventListener("dragover", event => {
      const card = event.target.closest("[data-widget-id]");
      highlight(card === source ? null : card);
      if (!active) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
    }, options);
    grid.addEventListener("dragleave", event => {
      if (!grid.contains(event.relatedTarget)) highlight(null);
    }, options);
    grid.addEventListener("drop", event => {
      event.preventDefault();
      const target = event.target.closest("[data-widget-id]");
      finish();
      if (target && target !== source && !smallScreen.matches) moveWidget(source, target);
    }, options);
    grip.addEventListener("dragend", finish, options);
  });

  // Preview the size on the live grid. A pointer cancellation or Escape never
  // writes a draft to storage, and a resize does not recreate input elements.
  viewEl.addEventListener("pointerdown", e => {
    const handle = e.target.closest(".widget-size");
    if (!handle || e.button !== 0 || !e.isPrimary || smallScreen.matches) return;
    const card = handle.closest("[data-widget-id]");
    const grid = card.parentElement;
    const start = card.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
    const pitch = (grid.clientWidth + gap) / 12;
    const items = normalizeHomeWidgets(state.homeWidgets);
    const target = items.find(item => item.id === card.dataset.widgetId);
    if (!target) return;
    const initial = JSON.stringify(state.homeWidgets);
    const original = { ...target };
    const key = storageKey();
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let dragged = false;
    const badge = document.createElement("div");
    badge.className = "resize-label";
    handle.setPointerCapture(e.pointerId);
    function finish(commit) {
      controller.abort();
      if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
      badge.remove();
      document.body.classList.remove("sizing-widget");
      card.classList.remove("is-sizing");
      if (!grid.isConnected || key !== storageKey()) return;
      if (!commit || JSON.stringify(state.homeWidgets) !== initial) {
        applyWidgetLayout(state.homeWidgets);
        return;
      }
      if (!dragged) { openCustomHome(target.id); return; }
      if (target.span === original.span && target.height === original.height) return;
      const ticket = desk.begin(["homeWidgets"]);
      state.homeWidgets = items;
      save();
      desk.remember(ticket, TL("已调整组件大小"));
      renderTodos();
      renderRecent();
    }
    handle.addEventListener("pointermove", ev => {
      if (ev.pointerId !== e.pointerId) return;
      const dx = ev.clientX - e.clientX, dy = ev.clientY - e.clientY;
      if (!dragged && Math.hypot(dx,dy) < 6) return;
      if (!dragged) {
        dragged = true;
        document.body.classList.add("sizing-widget");
        card.classList.add("is-sizing");
        document.body.append(badge);
      }
      const columns = (start.width + gap + dx) / pitch;
      const canChangeWidth = grid.closest(".content").clientWidth > 915;
      target.span = Math.abs(dx) >= 12 && canChangeWidth
        ? [4,6,8,12].reduce((a,b) => Math.abs(columns-a) <= Math.abs(columns-b) ? a : b)
        : original.span;
      target.height = Math.abs(dy) >= 10
        ? Math.max(180, Math.min(560, Math.round((start.height + dy) / 10) * 10))
        : original.height;
      applyWidgetLayout(items);
      badge.textContent = `${Math.round(card.offsetWidth)} × ${Math.round(card.offsetHeight)}`;
      badge.style.left = Math.max(8, Math.min(innerWidth - 126, ev.clientX + 12)) + "px";
      badge.style.top = Math.max(8, Math.min(innerHeight - 52, ev.clientY + 14)) + "px";
    }, options);
    handle.addEventListener("pointerup", () => finish(true), options);
    handle.addEventListener("lostpointercapture", () => finish(false), options);
    window.addEventListener("blur", () => finish(false), options);
    window.addEventListener("resize", () => finish(false), options);
    document.addEventListener("keydown", ev => {
      if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); finish(false); }
    }, { ...options, capture: true });
  });
  viewEl.addEventListener("click", e => {
    const handle = e.target.closest(".widget-size");
    if (handle && !e.detail) openCustomHome(handle.closest("[data-widget-id]").dataset.widgetId);
  });

  function openCustomHome(focusWidget) {
    let draft = normalizeHomeWidgets(state.homeWidgets);
    const before = JSON.stringify(draft);
    const dialog = document.createElement("dialog");
    dialog.id = "customHomeDlg";
    dialog.className = "menu-dlg";
    dialog.setAttribute("aria-labelledby", "customHomeTitle");
    dialog.innerHTML = `<form class="dlg-body" method="dialog">
      <div class="dlg-title" id="customHomeTitle">自定义首页</div>
      <div class="widget-table-head desktop-ui"><span>组件</span><span>宽度</span><span>高度</span><span>顺序</span></div>
      <div class="home-widget-list"></div>
      <div class="widget-preview desktop-ui">
        <h3>布局预览</h3>
        <div class="widget-map" data-no-i18n></div>
        <p>在预览中拖动排序，点击组件可设置尺寸。</p>
      </div>
      <p class="size-help desktop-ui">同一行按最高的组件对齐。窄窗口会自动调整列数。</p>
      <div class="dlg-actions">
        <button class="btn ghost" type="button" data-defaults>恢复默认</button>
        <button class="btn" type="button" value="cancel">取消</button>
        <button class="btn primary" value="save">保存</button>
      </div>
    </form>`;
    const list = dialog.querySelector(".home-widget-list");
    const map = dialog.querySelector(".widget-map");
    function paintMap() {
      const visible = draft.filter(w => w.visible);
      const narrow = document.querySelector(".content").clientWidth <= 915;
      const spans = BentoDesk.columns(visible);
      map.innerHTML = visible.map(({id,height},i) => {
        const single = i === visible.length - 1 && i % 2 === 0;
        const width = narrow ? (single || spans[i] > 6 ? 12 : 6) : spans[i];
        const label = TL(HOME_WIDGETS[id]);
        return `<button type="button" draggable="true" data-preview="${id}" data-slot="${i}"
          style="grid-column:span ${width};min-height:${Math.round((height || 228) / 5)}px"
          title="${esc(label)}" aria-label="${esc(label)}">${esc(label)}</button>`;
      }).join("") || `<span class="widget-map-empty">${TL("未勾选组件")}</span>`;
      highlight(document.activeElement);
    }
    function highlight(el) {
      const i = el?.closest(".home-widget-row")?.dataset.index;
      for (const tile of map.querySelectorAll("button")) {
        tile.classList.toggle("active", tile.dataset.preview === draft[i]?.id);
      }
    }
    list.addEventListener("focusin", e => highlight(e.target));
    list.addEventListener("focusout", () => highlight(null));
    map.onclick = e => {
      const tile = e.target.closest("[data-preview]");
      if (tile) list.children[draft.findIndex(w => w.id === tile.dataset.preview)].querySelector("select").focus();
    };
    let from = -1;
    const clearTarget = () => map.querySelector(".target")?.classList.remove("target");
    map.ondragstart = e => {
      const item = e.target.closest("[data-slot]");
      if (!item) return;
      from = Number(item.dataset.slot);
      e.dataTransfer.setData("application/x-bento-preview", String(from));
      e.dataTransfer.effectAllowed = "move";
    };
    map.ondragover = e => {
      if (from < 0) return;
      e.preventDefault();
      clearTarget();
      e.target.closest("[data-slot]")?.classList.add("target");
    };
    map.ondrop = e => {
      if (from < 0) return;
      e.preventDefault();
      const row = e.target.closest("[data-slot]");
      if (row) {
        draft = BentoDesk.moveVisible(draft, from, Number(row.dataset.slot));
        renderRows();
      }
      from = -1;
      clearTarget();
    };
    map.ondragend = () => { from = -1; clearTarget(); };
    function renderRows() {
      list.innerHTML = draft.map(({ id, visible, span, height }, i) => {
        const name = TL(HOME_WIDGETS[id]);
        const move = (step) => {
          const label = TL(step < 0 ? "上移" : "下移") + " · " + name;
          const path = step < 0 ? "m5 15 7-7 7 7" : "m5 9 7 7 7-7";
          return `<button class="mini-btn" type="button" data-move="${step}" aria-label="${label}" title="${label}" ${draft[i + step] ? "" : "disabled"}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>
          </button>`;
        };
        return `<div class="home-widget-row" data-index="${i}">
          <label><input type="checkbox" ${visible ? "checked" : ""}><span>${name}</span></label>
          <select class="desktop-ui" data-size="span" aria-label="${name} · ${TL("宽度")}">
            ${[0,4,6,8,12].map((n,j) => `<option value="${n}" ${n === span ? "selected" : ""}>${[TL("自动"),"1/3","1/2","2/3",TL("全宽")][j]}</option>`).join("")}
          </select>
          <select class="desktop-ui" data-size="height" aria-label="${name} · ${TL("高度")}">
            ${[...new Set([0,200,260,340,440,height])].sort((a,b) => a-b).map(n =>
              `<option value="${n}" ${n === height ? "selected" : ""}>${n ? n+" px" : TL("自动")}</option>`).join("")}
          </select>
          <div class="widget-order">${move(-1)}${move(1)}</div>
        </div>`;
      }).join("");
      paintMap();
    }
    list.addEventListener("change", (e) => {
      const item = draft[e.target.closest(".home-widget-row").dataset.index];
      if (e.target.dataset.size) item[e.target.dataset.size] = Number(e.target.value);
      else item.visible = e.target.checked;
      paintMap();
    });
    list.addEventListener("click", (e) => {
      const button = e.target.closest("[data-move]");
      if (!button) return;
      const i = Number(button.closest(".home-widget-row").dataset.index);
      const step = Number(button.dataset.move);
      const next = i + step;
      [draft[i], draft[next]] = [draft[next], draft[i]];
      renderRows();
      const focusStep = draft[next + step] ? step : -step;
      list.children[next].querySelector(`[data-move="${focusStep}"]`).focus();
    });
    dialog.querySelector("[data-defaults]").addEventListener("click", () => {
      draft = normalizeHomeWidgets();
      renderRows();
    });
    dialog.querySelector('[value="cancel"]').onclick = () => dialog.close("cancel");
    window.addEventListener("resize", paintMap);
    dialog.addEventListener("click", e => {
      if (e.target === dialog && JSON.stringify(draft) === before) dialog.close();
    });
    dialog.addEventListener("close", () => {
      window.removeEventListener("resize", paintMap);
      dialog.remove();
      if (dialog.returnValue !== "save" || JSON.stringify(draft) === before) return;
      readSharedState();
      if (JSON.stringify(state.homeWidgets) !== before) {
        toast(lang === "en" ? "Layout changed in another tab. Reopen the editor." : "其他标签页已更新布局，请重新打开设置");
        return;
      }
      const ticket = desk.begin(["homeWidgets"]);
      state.homeWidgets = draft;
      save();
      if (view.type === "home") renderView();
      desk.remember(ticket, TL("已更新首页布局"));
    });
    document.body.append(dialog);
    renderRows();
    translateDOM(dialog);
    dialog.showModal();
    const index = draft.findIndex(w => w.id === focusWidget);
    if (index >= 0) list.children[index].querySelector("select").focus();
  }
  $("customHomeBtn")?.addEventListener("click", () => openCustomHome());

  const freqDlg = $("freqDlg");
  function freqPickRowsHTML(qRaw) {
    const q = String(qRaw || "").trim().toLowerCase();
    const rows = rankedSites(q, true);
    if (!q) rows.sort((a, b) => Number(!!b.site.pinned) - Number(!!a.site.pinned));
    if (!rows.length) {
      return `<div class="empty-note">${esc(q ? "没有匹配的网站" : "还没有网站，先点工具栏「导入书签」或添加网站。")}</div>`;
    }
    return rows.map(({ cat, site }) => `<button class="freq-pick${site.pinned ? " on" : ""}" type="button" data-cat="${cat.id}" data-id="${site.id}">
        <span class="freq-pick-ico">${faviconHTML(site.url, site.title)}</span>
        <span class="freq-pick-text"><span class="freq-pick-name" data-no-i18n>${esc(site.title)}</span><span class="freq-pick-host" data-no-i18n>${esc(hostOf(site.url))} · ${esc(cat.name)}</span></span>
        <span class="freq-pick-state">${site.pinned ? "已加入" : "添加"}</span>
      </button>`).join("");
  }
  function renderFreqPicker() {
    const list = $("freqPickList");
    if (!list) return;
    list.innerHTML = freqPickRowsHTML($("freqSearch") ? $("freqSearch").value : "");
    translateDOM(list);
  }
  function openFreqPicker() {
    if (!$("freqSearch")) return;
    $("freqSearch").value = "";
    renderFreqPicker();
    translateDOM(freqDlg);
    freqDlg.showModal();
    $("freqSearch").focus();
  }
  $("freqCreate").addEventListener("click", () => {
    const text = $("freqSearch").value.trim();
    freqDlg.close();
    openSiteDialog(null, null, true);
    if (typedUrl(text)) $("fUrl").value = text;
    else $("fTitle").value = text.slice(0, 60);
  });
  if ($("freqSearch")) $("freqSearch").addEventListener("input", renderFreqPicker);
  if ($("freqClose")) $("freqClose").addEventListener("click", () => freqDlg.close());
  if ($("freqPickList")) $("freqPickList").addEventListener("click", (e) => {
    const row = e.target.closest(".freq-pick");
    if (!row) return;
    const cat = state.categories.find((c) => c.id === row.dataset.cat);
    const site = cat && cat.items.find((i) => i.id === row.dataset.id);
    if (!cat || !site) return;
    setFrequent(site, !site.pinned);
    save();
    renderFreqPicker();
    if (view.type === "home" || view.type === "all" || view.type === "category") renderView();
    toast(site.pinned ? "已加入常用" : "已从常用移除");
  });

  // The preferred desktop layout is local to this browser.
  const layoutKey = "bento-desktop-site-layout";
  viewEl.dataset.layout = store.getItem(layoutKey) === "list" ? "list" : "grid";
  function siteLayoutControls() {
    return `<div class="site-layout desktop-ui" role="group" aria-label="网站视图">
      ${["grid", "list"].map(key => {
        const label = key === "grid" ? "网格视图" : "列表视图";
        return `<button type="button" data-layout="${key}" title="${label}" aria-label="${label}" aria-pressed="${viewEl.dataset.layout === key}">${icon(key)}</button>`;
      }).join("")}
    </div>`;
  }
  viewEl.addEventListener("click", e => {
    const button = e.target.closest("button[data-layout]");
    if (!button) return;
    const mode = button.dataset.layout;
    viewEl.dataset.layout = mode;
    button.parentElement.querySelectorAll("button").forEach(el => el.setAttribute("aria-pressed", String(el === button)));
    try { store.setItem(layoutKey, mode); } catch { /* the current view still works */ }
  });

  // The filtered data set is independent of the DOM. Keep full counts, group
  // selection and keyboard navigation while only building the visible batch.
  let listing = null;
  const moreObserver = typeof IntersectionObserver === "undefined" ? null :
    new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.target === $("moreSites")) paintMore();
      }
    }, { root: viewScroll, rootMargin: "0px 0px 240px" });

  function prepareListing(groups, q, single) {
    const rows = [];
    const byCategory = new Map();
    for (const [cat, items] of groups) {
      byCategory.set(cat.id, [cat, items]);
      for (const site of items) rows.push({cat,site});
    }
    if (!rows.length) desk.stopSelecting();
    const key = JSON.stringify([view.type, view.catId, q, groups.size]);
    const keep = key === listing?.key ? listing.painted : 0;
    listing = { key, groups: [...groups], byCategory, rows, q, single, index: 0, offset: 0, painted: 0, keep };
    return rows.length;
  }
  function libraryBody() {
    return `<div id="siteCollection" class="all-groups${listing.q ? " searching" : ""}"></div>
      <button type="button" class="more-sites" id="moreSites" data-no-i18n hidden></button>`;
  }
  function paintMore(first = false) {
    const list = listing;
    const mount = $("siteCollection");
    if (!list || !mount) return;
    let budget = list.q ? 48 : 84;
    if (first) budget = Math.max(budget, list.keep);
    while (budget > 0 && list.index < list.groups.length) {
      const [cat, items] = list.groups[list.index];
      if (!list.offset) {
        const grid = `<div class="tile-grid" data-cat="${esc(cat.id)}"></div>`;
        mount.insertAdjacentHTML("beforeend", list.single ? grid : `<section class="all-group" data-cat="${esc(cat.id)}">
          <div class="group-head"><span class="group-ico" style="--hue:${catHue(cat.name)}">${icon(catIconKey(cat.name))}</span>
          <h3 data-no-i18n>${esc(cat.name)}</h3><span class="group-count">${items.length}</span></div>${grid}</section>`);
      }
      const grid = list.single ? mount.lastElementChild : mount.lastElementChild.lastElementChild;
      const batch = items.slice(list.offset, list.offset + budget);
      grid.insertAdjacentHTML("beforeend", batch.map((site,i) => tileHTML(cat,site,i,list.q)).join(""));
      list.offset += batch.length;
      list.painted += batch.length;
      budget -= Math.max(1, batch.length);
      if (list.offset >= items.length) { list.index++; list.offset = 0; }
    }
    const more = $("moreSites");
    moreObserver?.unobserve(more);
    more.hidden = list.index === list.groups.length;
    if (!more.hidden) {
      more.textContent = (lang === "en" ? "Show more" : "显示更多") + " · " + list.painted + " / " + list.rows.length;
      more.onclick = () => paintMore();
      moreObserver?.observe(more);
    }
    desk.bindSelection(!first);
  }

  function categoryViewHTML(catId) {
    const cat = state.categories.find((c) => c.id === catId);
    if (!cat) return `<div class="empty-note">分类不存在</div>`;
    const hue = catHue(cat.name);
    prepareListing(new Map([[cat, cat.items]]), "", true);
    return `<div class="view-head anim" style="--i:0">
        <span class="view-icon" style="--hue:${hue}">${icon(catIconKey(cat.name))}</span>
        <div class="view-head-text"><h2 data-no-i18n>${esc(cat.name)}</h2><span>${cat.items.length} 个网站 · 拖拽排序，拖到左侧分类可移动</span></div>
        <div class="view-head-actions">
          ${desk.libraryTools(cat.items.length)}
          ${siteLayoutControls()}
          <button class="btn primary" data-act="add-site" data-cat="${cat.id}">${icon("plus")} 添加网站</button>
          <button class="btn ghost" data-act="edit-cat" data-cat="${cat.id}">编辑分类</button>
        </div>
      </div>
      ${desk.selectionBar()}
      ${cat.items.length
        ? libraryBody()
        : `<div class="empty-note">这个分类还没有网站，点右上角「添加网站」。</div>`}`;
  }

  function allHTML() {
    const intent = searchIntent(searchInput.value.trim());
    const q = intent.filter;
    const duplicates = desk.duplicateFilter(q);
    // Rank matches before building cards. Keep each category intact for drag and drop.
    const matches = new Map();
    if (q) {
      for (const { cat, site } of rankedSites(q)) {
        if (!matches.has(cat)) matches.set(cat, []);
        matches.get(cat).push(site);
      }
    } else {
      for (const cat of state.categories) {
        const items = duplicates ? cat.items.filter(site => duplicates.has(desk.siteKey(cat, site))) : cat.items;
        if (items.length || !duplicates) matches.set(cat, items);
      }
    }
    const total = prepareListing(matches, q, false);
    const title = q ? (lang === "en" ? "Search results" : "搜索结果") : "我的收藏";
    const canBookmark = intent.url && safeUrl(intent.url) && !listing.rows.some(row => normKey(row.site.url) === intent.url);
    return `<div class="view-head${q ? "" : " anim"}" style="--i:0">
        <span class="view-icon all-icon">${icon("grid")}</span>
        <div class="view-head-text"><h2>${title}</h2><span>${total} 个网站 · ${matches.size} 个分类</span></div>
        ${desk.libraryTools(total, !q)}
        ${siteLayoutControls()}
      </div>
      ${desk.selectionBar()}
      ${q ? `<div class="search-actions"><a class="btn search-action" data-no-i18n href="${esc(intent.target)}" target="_blank" rel="noopener noreferrer">
        <span>${esc(intent.label)}</span></a>
        ${canBookmark ? `<button class="btn" data-act="bookmark-search">${icon("plus")}收藏此网址</button>` : ""}</div>` : ""}
      ${libraryBody()}
      ${!q && !total ? `<div class="catalog-empty">${icon("bookmark")}<h3>尚未收藏网站</h3>
        <button class="btn primary" type="button" data-go="explore">从发现广场挑选</button></div>` : ""}
      <div class="empty-note${q && !total && !intent.direct ? "" : " hidden"}" id="noResults">没有找到匹配的网站</div>`;
  }

  function renderView(restoreItems = 0) {
    preserveDrafts();
    moreObserver?.disconnect();
    if (!["all","category"].includes(view.type)) listing = null;
    setText($("viewTitle"), viewTitleText());
    if (view.type === "explore") viewEl.innerHTML = directory.exploreHTML();
    else if (view.type === "templates") viewEl.innerHTML = directory.templateHTML();
    else if (view.type === "home") viewEl.innerHTML = homeHTML();
    else if (view.type === "all") viewEl.innerHTML = allHTML();
    else if (view.type === "category") viewEl.innerHTML = categoryViewHTML(view.catId);
    else viewEl.innerHTML = otherViewHTML(view.type);
    restoreDrafts();
    positionHomeControl();
    viewEl.classList.remove("selecting");
    const hero = viewEl.querySelector(".home-grid .hero");
    if (hero) hero.prepend($("clockLandscape").content.cloneNode(true));

    if (view.type === "home") {
      tick();
      updateStats();
      renderTodos();
      renderNotes();
      renderRecent();
      paintWeatherState();
    } else if (view.type === "all" || view.type === "category") {
      // The collection is inserted after the static labels have been localized.
    } else if (view.type === "todos") {
      renderTodos();
    } else if (view.type === "notes") {
      renderNotes();
    } else if (view.type === "pomodoro") {
      renderPomo();
    } else if (view.type === "fx") {
      paintFxState();
    }
    if (view.type !== "all") {
      searchActive = -1;
      const sh = $("searchHint");
      if (sh) sh.classList.add("hidden");
    }
    translateDOM(viewEl);
    if ($("siteCollection")) {
      if (restoreItems > 0) listing.keep = Math.max(listing.keep, restoreItems);
      paintMore(true);
    }
    if (view.type === "all") paintSearchNav();
    directory.updateSearch();
  }

  function updateStats() {
    const ss = $("statSites"), sc = $("statCats"), st = $("statTodos");
    if (ss) ss.textContent = state.categories.reduce((n, c) => n + c.items.length, 0);
    if (sc) sc.textContent = state.categories.length;
    if (st) st.textContent = state.todos.filter((t) => !t.done).length;
  }

  /* ══════════ search (toolbar) ══════════ */
  function currentEngine() { return ENGINES.find((e) => e.id === state.engine) || ENGINES[0]; }
  function renderEngine() {
    setText($("engineLabel"), currentEngine().label);
    searchInput.placeholder = lang === "en" ? "Search bookmarks or web" : "搜索书签或网页";
    searchInput.setAttribute("aria-label", searchInput.placeholder);
  }
  $("engineBtn").addEventListener("click", () => openEngineMenu());

  function searchIntent(raw) {
    // A bare alias ("zh") is still a bookmark query. Only "zh <terms>" switches engines.
    const parts = raw.match(/^(\S+)\s+(.+)$/);
    const prefix = parts && ENGINES.find((e) => e.aliases.includes(parts[1].toLowerCase()));
    const engine = prefix || currentEngine();
    const terms = prefix ? parts[2] : raw;
    const url = prefix ? "" : typedUrl(raw);
    const name = TL(engine.label);
    const label = url
      ? (lang === "en" ? `Open ${raw}` : `打开网址 ${raw}`)
      : (lang === "en" ? `Search ${name} for “${terms}”` : `用${name}搜索「${terms}」`);
    const web = engine.url + encodeURIComponent(terms);
    return {
      filter: (url ? hostOf(url) : terms).toLowerCase(),
      direct: !!(url || prefix), url, target: url || web, web, label,
      hint: url ? (lang === "en" ? "Open URL" : "打开网址") : name,
    };
  }
  let searchActive = -1;
  function searchTiles() {
    if (view.type !== "all") return [];
    return viewEl.querySelectorAll(".all-group .tile");
  }
  function paintSearchNav(scroll = false) {
    const raw = searchInput.value.trim();
    const hint = $("searchHint");
    viewEl.querySelector(".tile.search-active")?.classList.remove("search-active");
    if (!raw || view.type !== "all" || desk.selecting) {
      searchActive = -1;
      hint.classList.add("hidden");
      return;
    }
    const intent = searchIntent(raw);
    const tiles = searchTiles();
    if (searchActive < 0 && !intent.direct) searchActive = 0;
    searchActive = Math.min(searchActive, tiles.length - 1);
    const active = tiles[searchActive];
    if (active) {
      active.classList.add("search-active");
      if (scroll) active.scrollIntoView({ block: "nearest" });
      setText(hint, `${searchActive + 1}/${listing.rows.length} · ↑↓ 选择`);
    } else {
      setText(hint, `↵ ${intent.hint}`);
    }
    hint.classList.remove("hidden");
  }
  function applySearchFilter() {
    if (view.type !== "all") return;
    searchActive = -1;
    renderView();
    viewScroll.scrollTop = 0;
  }
  function clearSearch() {
    desk.leaveView();
    searchInput.value = "";
    if (directory.isExplore()) { directory.onQuery(); return; }
    if (searchOrigin) {
      const { previous, top, painted } = searchOrigin;
      const valid = previous.type !== "category" || state.categories.some(cat => cat.id === previous.catId);
      if (valid) go(previous, {top, painted});
      else go({ type: "home" });
    } else applySearchFilter();
  }
  $("clearSearch").addEventListener("click", () => {
    clearSearch();
    searchInput.focus();
  });
  searchInput.addEventListener("input", () => {
    if (directory.isExplore()) { directory.onQuery(); return; }
    desk.leaveView();
    if (!searchInput.value && searchOrigin) { clearSearch(); return; }
    if (searchInput.value.trim() && !smallScreen.matches && !searchOrigin) {
      searchOrigin = { previous: view, top: viewScroll.scrollTop, painted: listing?.painted || 0 };
    }
    if (searchInput.value.trim() && view.type !== "all") {
      view = { type: "all" };
      renderSidebar();
    }
    applySearchFilter();
  });
  function composing(e) {
    if (!e.isComposing && e.keyCode !== 229) return false;
    e.stopPropagation();
    return true;
  }
  searchInput.addEventListener("keydown", (e) => {
    if (composing(e) || directory.searchKey(e)) return;
    const raw = searchInput.value.trim();
    if (e.key === "Escape") {
      if (desk.selecting) return;
      e.preventDefault();
      clearSearch();
      searchInput.blur();
      return;
    }
    if (!raw) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (desk.selecting) return;
      if (e.key === "ArrowDown" && listing && searchActive === listing.painted - 1 && listing.painted < listing.rows.length) paintMore();
      const tiles = searchTiles();
      if (!tiles.length) return;
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      // Do not wrap to the end of an arbitrary batch as if it was the last result.
      if (step < 0 && searchActive <= 0 && tiles.length < listing.rows.length) searchActive = 0;
      else if (searchActive < 0) searchActive = step > 0 ? 0 : tiles.length - 1;
      else searchActive = (searchActive + step + tiles.length) % tiles.length;
      paintSearchNav(true);
      return;
    }
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (desk.selecting) return;
    const forceWeb = e.ctrlKey || e.metaKey;
    const active = !forceWeb && viewEl.querySelector(".tile.search-active");
    if (active) {
      recordHit(active.dataset.url);
      window.open(active.dataset.url, "_blank", "noopener");
      return;
    }
    const intent = searchIntent(raw);
    window.open(forceWeb ? intent.web : intent.target, "_blank", "noopener");
  });

  /* sidebar filter */
  sideFilter.addEventListener("input", () => { sideQuery = sideFilter.value; renderSidebar(); });
  sideFilter.addEventListener("keydown", (e) => {
    if (composing(e)) return;
    if (e.key === "Escape") { sideFilter.value = ""; sideQuery = ""; renderSidebar(); sideFilter.blur(); return; }
    if (e.key !== "Enter") return;
    const q = sideQuery.trim().toLowerCase();
    if (!q) return;
    const match = sideMatches()[0];
    if (match) {
      recordHit(match.site.url);
      window.open(match.site.url, "_blank", "noopener");
      return;
    }
    const cat = state.categories.find((c) => matchSite(c.name.toLowerCase(), q));
    if (cat) go({ type: "category", catId: cat.id });
    else go({ type: "all" });
  });

  /* ══════════ pointer spotlight ══════════ */
  let spotEl = null;
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const el = e.target.closest(".spot");
    if (el !== spotEl) spotEl = el;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, { passive: true });

  /* ══════════ tool / notes / todo views ══════════ */
  function otherViewHTML(type) {
    if (type === "todos") {
      return `<div class="view-head anim" style="--i:0">
          <span class="view-icon" style="--hue:150">${icon("check")}</span>
          <div class="view-head-text"><h2>待办</h2><span>点击文字编辑，拖动行可排序</span></div>
        </div>
        <section class="card spot todo-page anim" style="--i:1">
          <div class="todo-tabs" id="todoFilters" data-no-i18n></div>
          <form class="todo-add" id="todoForm">${icon("plus")}<input id="todoInput" aria-label="添加待办" type="text" placeholder="添加一件要做的事，回车确认" autocomplete="off" /></form>
          <div class="todo-list full" id="todoList"></div>
          <div class="todo-hint">圆点：普通 → 中 → 高 优先级</div>
        </section>`;
    }
    if (type === "notes") {
      return `<div class="view-head anim" style="--i:0">
          <span class="view-icon" style="--hue:45">${icon("note")}</span>
          <div class="view-head-text"><h2>便签</h2><span>自动保存</span></div>
        </div>
        <section class="card spot notes-page anim" style="--i:1">
          <div class="card-head"><div class="card-title">便签</div><span class="spacer saved-hint" id="savedHint">已保存</span></div>
          <textarea id="note" aria-label="便签" placeholder="随手记点什么……内容会自动保存在本地"></textarea>
          <div class="note-footer">
            <span id="noteLength" data-no-i18n></span>
            <button type="button" data-act="copy-note">${icon("duplicate")}复制便签</button>
          </div>
        </section>`;
    }
    if (type === "pomodoro") {
      return `<div class="view-head anim" style="--i:0">
          <span class="view-icon" style="--hue:268">${icon("timer")}</span>
          <div class="view-head-text"><h2>专注</h2><span>25 分钟专注 / 5 分钟休息</span></div>
        </div>
        <section class="card spot pomo-page anim" id="pomoCard" style="--i:1">
          <div class="pomo-time" id="pomoTime">25:00</div>
          <div class="pomo-mode" id="pomoMode">专注 25 分钟</div>
          <div class="pomo-bar"><i id="pomoBar"></i></div>
          <div class="pomo-actions">
            <button class="btn primary" data-act="pomo-toggle" id="pomoToggle">开始</button>
            <button class="btn" data-act="pomo-switch" id="pomoSwitch">休息 5 分钟</button>
            <button class="btn ghost" data-act="pomo-reset" id="pomoReset">重置</button>
          </div>
        </section>`;
    }
    if (type === "toolbox") {
      return `<div class="view-head anim" style="--i:0">
          <span class="view-icon" style="--hue:205">${icon("toolbox")}</span>
          <div class="view-head-text"><h2>工具箱</h2><span>计算器 · JSON · Base64 · 时间戳</span></div>
        </div>
        <section class="card spot toolbox-page anim" style="--i:1">
          <div class="card-head">
            <div class="card-title">工具箱</div>
            <div class="tool-tabs" id="toolTabs">
              <button data-tool="calc" class="on">计算器</button>
              <button data-tool="json">JSON</button>
              <button data-tool="b64">Base64</button>
              <button data-tool="ts">时间戳</button>
            </div>
          </div>
          <div class="tool-pane" data-pane="calc">
            <input id="calcInput" placeholder="输入算式，如 (1280*1.08)/3，回车计算" autocomplete="off" />
            <div class="tool-result" id="calcResult">= 0</div>
          </div>
          <div class="tool-pane hidden" data-pane="json">
            <textarea id="jsonInput" placeholder="粘贴 JSON 文本…"></textarea>
            <div class="tool-row">
              <button class="btn" data-act="json-format">格式化</button>
              <button class="btn" data-act="json-minify">压缩</button>
              <button class="btn" data-act="json-copy">复制</button>
              <span class="tool-msg" id="jsonMsg"></span>
            </div>
          </div>
          <div class="tool-pane hidden" data-pane="b64">
            <textarea id="b64Input" placeholder="输入要编码或解码的文本…"></textarea>
            <div class="tool-row">
              <button class="btn" data-act="b64-encode">编码</button>
              <button class="btn" data-act="b64-decode">解码</button>
              <button class="btn" data-act="b64-copy">复制</button>
              <span class="tool-msg" id="b64Msg"></span>
            </div>
          </div>
          <div class="tool-pane hidden" data-pane="ts">
            <div class="tool-row">
              <input id="tsInput" placeholder="时间戳或日期，如 1735689600 / 2025-01-01" autocomplete="off" />
              <button class="btn primary" data-act="ts-convert">转换</button>
            </div>
            <div class="tool-result mono" id="tsResult">—</div>
          </div>
        </section>`;
    }
    if (type === "fx") {
      return `<div class="view-head anim" style="--i:0">
          <span class="view-icon" style="--hue:150">${icon("fx")}</span>
          <div class="view-head-text"><h2>汇率</h2><span>兑人民币 · 每小时更新</span></div>
          <div class="view-head-actions"><button class="btn" data-act="fx-refresh">${icon("refresh")} 刷新</button></div>
        </div>
        <section class="card spot fx-page anim" style="--i:1">
          <div id="fxBody"><div class="weather-skeleton"></div></div>
        </section>`;
    }
    return `<div class="empty-note">没有这个页面</div>`;
  }

  function renderTodos() {
    const mount = $("todoList");
    if (!mount) return;
    const left = state.todos.filter((t) => !t.done).length;
    const c = $("todoCount");
    if (c) c.textContent = state.todos.length ? `${left} / ${state.todos.length}` : "0";
    const st = $("statTodos");
    if (st) st.textContent = left;
    const filters = $("todoFilters");
    const done = state.todos.length - left;
    const en = lang === "en";
    if (filters) {
      filters.innerHTML = [
        ["all", en ? "All" : "全部", state.todos.length],
        ["open", en ? "To do" : "待完成", left],
        ["done", en ? "Done" : "已完成", done]
      ].map(([key,name,count]) => `<button type="button" data-todo-filter="${key}" aria-pressed="${todoFilter === key}">${name} · ${count}</button>`).join("") +
        (done && todoFilter !== "open" ? `<button type="button" data-act="clear-completed">${en ? "Clear completed" : "清理已完成"}</button>` : "");
    }
    const visible = filters && todoFilter !== "all" ? state.todos.filter(t => t.done === (todoFilter === "done")) : state.todos;
    if (!visible.length) {
      const msg = !state.todos.length ? "没有待办，添加一条试试。" :
        todoFilter === "open" ? (en ? "All done" : "待办已全部完成") : (en ? "No completed tasks" : "还没有已完成的待办");
      mount.innerHTML = `<div class="empty-note">${msg}</div>`;
      translateDOM(mount);
      return;
    }
    const height = smallScreen.matches ? 0 : Number(mount.closest(".todo")?.dataset.height || 0);
    const limit = view.type === "home" ? Math.max(4, Math.floor((height - 110) / 33)) : todoLimit;
    const list = visible.slice(0, limit);
    mount.innerHTML = list.map((t) => `<div class="todo-item ${t.done ? "done" : ""}" data-id="${esc(t.id)}" draggable="true">
        <button class="todo-check" aria-pressed="${t.done}" aria-label="${esc(t.text)}" data-act="toggle-todo" title="${t.done ? "标记为未完成" : "完成"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m4 12 5 5L20 6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button class="todo-prio${t.priority ? " p" + t.priority : ""}" data-act="prio-todo" title="点击切换优先级"></button>
        <button class="todo-text" data-no-i18n data-act="edit-todo" title="${esc(t.text)}">${esc(t.text)}</button>
        <button class="todo-del" data-act="del-todo" title="删除">×</button>
      </div>`).join("");
    if (visible.length > limit) {
      const label = en ? "Show more" : "显示更多";
      const action = filters ? 'data-act="more-todos"' : 'data-go="todos"';
      mount.insertAdjacentHTML("beforeend", `<button class="todo-more mini-link" ${action}>${label} · ${visible.length-limit}</button>`);
    }
    translateDOM(mount);
  }

  function editTodo(button, task) {
    const row = button.closest(".todo-item");
    const input = document.createElement("input");
    input.className = "todo-edit";
    input.value = task.text;
    input.setAttribute("aria-label", TL("编辑待办"));
    input.autocomplete = "off";
    const previous = task.text;
    row.draggable = false;
    button.hidden = true;
    button.after(input);
    function finish(commit, focus = false) {
      if (!input.isConnected) return;
      input.removeEventListener("blur", saveOnBlur);
      input.remove();
      button.hidden = false;
      row.draggable = true;
      const text = input.value.trim();
      if (commit && text && text !== previous) {
        const current = state.todos.find(t => t.id === task.id);
        if (!current || current.text !== previous) {
          renderTodos();
          toast(lang === "en" ? "Task changed elsewhere" : "这条待办已在其他页面更新");
          return;
        }
        const ticket = desk.begin(["todos"]);
        current.text = text;
        button.textContent = button.title = text;
        row.querySelector(".todo-check").setAttribute("aria-label",text);
        save();
        desk.remember(ticket, TL("已更新待办"));
      }
      if (focus) button.focus({preventScroll:true});
    }
    const saveOnBlur = () => finish(true);
    input.addEventListener("blur", saveOnBlur);
    input.addEventListener("keydown", e => {
      if (composing(e) || !["Enter","Escape"].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      finish(e.key === "Enter", true);
    });
    input.focus();
    input.select();
  }

  function clearCompleted() {
    const en = lang === "en";
    const completed = state.todos.filter(t => t.done);
    if (!completed.length) return;
    desk.confirmAction(en ? "Clear completed tasks?" : "清理已完成的待办？",
      en ? `Remove ${completed.length} completed tasks. Unfinished ones will stay.`
        : `将移除 ${completed.length} 条已完成的待办，未完成的会保留。`,
      en ? "Clear" : "确认清理", () => {
        readSharedState();
        const ids = new Map(completed.map(t => [t.id, t.text]));
        const keep = state.todos.filter(t => !t.done || ids.get(t.id) !== t.text);
        if (keep.length === state.todos.length) return;
        desk.change(["todos"], () => {
          state.todos = keep;
          todoFilter = "all";
        }, en ? "Completed tasks cleared" : "已清理已完成的待办");
      });
  }

  let noteStatusTimer = null;
  function showNoteStatus(message, warning = false) {
    clearTimeout(noteStatusTimer);
    const hint = $("savedHint");
    if (!hint) return;
    hint.setAttribute("role", "status");
    setText(hint, message);
    hint.style.color = warning ? "var(--red)" : "";
    hint.classList.add("show");
    if (!warning) noteStatusTimer = setTimeout(() => hint.classList.remove("show"), 1200);
  }
  function updateNoteFooter() {
    if (!$("noteLength")) return;
    const size = Array.from(state.note).length;
    $("noteLength").textContent = lang === "en" ? `${size} characters` : `${size} 字`;
    viewEl.querySelector('[data-act="copy-note"]').disabled = !size;
  }
  function renderNotes() {
    updateNoteFooter();
    const ta = $("note");
    if (ta) ta.value = state.note;
    const hint = $("savedHint");
    if (hint) hint.classList.remove("show");
    if (noteDirty) showNoteStatus("未保存", true);
  }
  function handleNoteInput(ta) {
    state.note = ta.value;
    updateNoteFooter();
    noteDirty = true;
    showNoteStatus("保存中…");
    save(350);
  }

  function renderRecent() {
    const mount = $("recentList");
    if (!mount) return;
    const rows = allSites()
      .map((x) => ({ ...x, hit: state.hits[x.site.url] || { count: 0, last: 0 } }))
      .filter((x) => x.hit.count > 0)
      .sort((a, b) => b.hit.last - a.hit.last)
      .slice(0, !smallScreen.matches && Number(mount.closest(".recent")?.dataset.height || 0) >= 300 ? 12 : 6);
    if (!rows.length) {
      mount.innerHTML = `<div class="recent-empty">${icon("history", "desktop-ui")}<span>打开过的网站会按时间出现在这里。</span></div>`;
      translateDOM(mount);
      return;
    }
    const today = new Date().toDateString();
    const time = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
    const day = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "zh-CN", { month: "numeric", day: "numeric" });
    mount.innerHTML = rows.map((r, i) => {
      const date = new Date(r.hit.last);
      const stamp = !Number.isFinite(date.getTime()) ? "" : date.toDateString() === today ? time.format(date) : day.format(date);
      return `<a class="recent-row" href="${esc(r.site.url)}" target="_blank" rel="noopener noreferrer" data-open-site data-url="${esc(r.site.url)}" title="${esc(r.site.title)} · ${esc(r.site.url)}">
        <span class="rank">${i + 1}</span>${faviconHTML(r.site.url, r.site.title)}<span class="name" data-no-i18n>${esc(r.site.title)}</span>
        <time class="count" title="${date.toLocaleString()}">${stamp}</time></a>`;
    }).join("");
    translateDOM(mount);
  }

  /* ══════════ weather ══════════ */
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
    [51, "小毛雨", "rain"], [53, "毛毛雨", "rain"], [55, "浓毛雨", "rain"], [56, "冻毛雨", "rain"], [57, "冻毛雨", "rain"],
    [61, "小雨", "rain"], [63, "中雨", "rain"], [65, "大雨", "rain"], [66, "冻雨", "rain"], [67, "冻雨", "rain"],
    [71, "小雪", "snow"], [73, "中雪", "snow"], [75, "大雪", "snow"], [77, "雪粒", "snow"],
    [80, "阵雨", "rain"], [81, "阵雨", "rain"], [82, "强阵雨", "rain"], [85, "阵雪", "snow"], [86, "强阵雪", "snow"],
    [95, "雷暴", "storm"], [96, "雷暴冰雹", "storm"], [99, "强雷暴冰雹", "storm"],
  ];
  function weatherInfo(code) {
    const hit = WCODE.find(([c]) => c === code);
    return hit ? { label: hit[1], icon: hit[2] } : { label: "未知", icon: "cloud" };
  }
  let weatherLoading = false, weatherCity = "", weatherRequest = 0, weatherAt = 0;
  const weatherFresh = 30 * 60 * 1000;
  const weatherMaxAge = 6 * 60 * 60 * 1000;
  function paintWeatherState() {
    const body = $("weatherBody");
    if (!body) return;
    const city = state.city || "北京";
    if (weatherCity !== city || (weatherData && !weatherLoading && !weatherError && Date.now() - weatherAt >= weatherFresh)) {
      loadWeather(false);
      return;
    }
    body.setAttribute("aria-busy", String(weatherLoading));
    const refresh = body.closest(".weather")?.querySelector('button[data-act="weather-refresh"]');
    if (refresh) refresh.disabled = weatherLoading;
    const cityEl = $("weatherCity");
    if (cityEl) cityEl.textContent = city;
    if (weatherData && Date.now() - weatherAt < weatherMaxAge) {
      paintWeather(weatherData, weatherData.name || city);
      return;
    }
    if (weatherError) {
      body.innerHTML = `<div class="empty-note weather-error">${icon("cloudOff", "desktop-ui")}<span>天气暂不可用</span><button class="mini-link" data-act="weather-refresh">重试</button></div>`;
      translateDOM(body);
      return;
    }
    body.innerHTML = '<div class="weather-skeleton"></div>';
    if (!weatherLoading) loadWeather(false);
  }
  async function loadWeather(force) {
    const city = state.city || "北京";
    if (weatherLoading && weatherCity === city) return;
    if (!force && !state.homeWidgets.some(w => w.id === "weather" && w.visible)) return;
    const request = ++weatherRequest;
    const current = () => request === weatherRequest && (state.city || "北京") === city;
    const cacheKey = "bento-weather-v3:" + city;
    weatherLoading = true;
    weatherError = false;
    if (weatherCity !== city) { weatherData = null; weatherAt = 0; }
    weatherCity = city;
    try {
      const cached = JSON.parse(store.getItem(cacheKey) || "null");
      const age = Date.now() - cached?.at;
      if (age >= 0 && age < weatherMaxAge && Number.isFinite(cached?.data?.temp)) {
        weatherData = cached.data;
        weatherAt = cached.at;
        if (!force && age < weatherFresh) {
          weatherLoading = false;
          paintWeatherState();
          return;
        }
      }
    } catch { /* incomplete cache */ }
    paintWeatherState();
    try {
      const geoRes = await fetchTimeout(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh&format=json`);
      const geo = await geoRes.json();
      if (!current()) return;
      const place = geo && geo.results && geo.results[0];
      if (!place) throw new Error("city");
      const wRes = await fetchTimeout(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
          `&current=temperature_2m,weather_code,relative_humidity_2m&hourly=temperature_2m,weather_code` +
          `&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`
      );
      const w = await wRes.json();
      if (!current()) return;
      if (!Number.isFinite(w.current?.temperature_2m) || !w.daily) throw new Error("forecast");
      const hourly = [];
      const times = (w.hourly && w.hourly.time) || [];
      const nowMs = Date.now();
      for (let i = 0; i < times.length && hourly.length < 6; i++) {
        const t = new Date(times[i]).getTime();
        if (t >= nowMs - 30 * 60 * 1000) {
          hourly.push({ label: `${new Date(times[i]).getHours()}时`, temp: Math.round(w.hourly.temperature_2m[i]), code: w.hourly.weather_code[i] });
        }
      }
      weatherData = {
        name: place.name || city,
        temp: Math.round(w.current.temperature_2m),
        code: w.current.weather_code,
        humidity: w.current.relative_humidity_2m,
        max: Math.round(w.daily.temperature_2m_max[0]),
        min: Math.round(w.daily.temperature_2m_min[0]),
        hourly,
      };
      weatherAt = Date.now();
      try { store.setItem(cacheKey, JSON.stringify({ at: weatherAt, data: weatherData })); } catch { /* ignore */ }
    } catch {
      if (current()) weatherError = true;
    } finally {
      if (request === weatherRequest) {
        weatherLoading = false;
        paintWeatherState();
      }
    }
  }
  window.addEventListener("online", () => { if (weatherError && $("weatherBody")) loadWeather(true); });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && $("weatherBody") && !weatherLoading && Date.now() - weatherAt >= weatherFresh) loadWeather(false);
  });
  function paintWeather(d, name) {
    const body = $("weatherBody");
    if (!body) return;
    const cityEl = $("weatherCity");
    if (cityEl) cityEl.textContent = name;
    const info = weatherInfo(d.code);
    const stale = weatherError || Date.now() - weatherAt >= weatherFresh;
    const stamp = new Date(weatherAt).toLocaleTimeString(lang === "en" ? "en-GB" : "zh-CN", {hour:"2-digit",minute:"2-digit",hour12:false});
    const cacheHint = stale ? `<div class="weather-cache" data-no-i18n><span>${lang === "en" ? "Cached at" : "上次更新"} ${esc(stamp)}</span>
      ${weatherLoading ? (lang === "en" ? "Refreshing…" : "正在刷新…") : `<button class="mini-link" data-act="weather-refresh">${TL("重试")}</button>`}</div>` : "";
    const hours = !stale && Array.isArray(d.hourly) ? d.hourly : [];
    const hoursHtml = hours.length
      ? `<div class="weather-hours">${hours.map((h) => `<div class="weather-hour"><span>${esc(h.label)}</span><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6">${WICONS[weatherInfo(h.code).icon] || WICONS.cloud}</svg><b>${esc(h.temp)}°</b></div>`).join("")}</div>`
      : "";
    body.innerHTML = `
      <div class="weather-main">
        <svg class="weather-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6">${WICONS[info.icon] || WICONS.cloud}</svg>
        <div>
          <div class="weather-temp">${d.temp}<sup>°C</sup></div>
          <div class="weather-desc">${esc(info.label)} · 湿度 ${esc(d.humidity)}%</div>
        </div>
      </div>
      ${cacheHint || hoursHtml}
      <div class="weather-foot"><span>最高 ${esc(d.max)}° · 最低 ${esc(d.min)}°</span><span>${esc(name)}</span></div>`;
    translateDOM(body);
  }

  /* ══════════ fx ══════════ */
  const FX_KEY = "bento-fx-v1";
  let fxLoading = false;
  function paintFxState() {
    const body = $("fxBody");
    if (!body) return;
    if (fxRates) { paintFx(fxRates); return; }
    if (fxError) {
      body.innerHTML = '<div class="empty-note">汇率加载失败，<button class="mini-link" data-act="fx-refresh">重试</button></div>';
      translateDOM(body);
      return;
    }
    body.innerHTML = '<div class="weather-skeleton"></div>';
    if (!fxLoading) loadFx(false);
  }
  async function loadFx(force) {
    if (fxLoading) return;
    fxLoading = true;
    if (!force) {
      try {
        const cached = JSON.parse(store.getItem(FX_KEY) || "null");
        if (cached && Date.now() - cached.at < 60 * 60 * 1000) {
          fxRates = cached.rates;
          fxError = false;
          paintFxState();
          fxLoading = false;
          return;
        }
      } catch { /* ignore */ }
    }
    try {
      const res = await fetchTimeout("https://open.er-api.com/v6/latest/USD", {}, 12000);
      const j = await res.json();
      if (!j || !j.rates || !j.rates.CNY) throw new Error("bad");
      fxRates = { CNY: j.rates.CNY, EUR: j.rates.EUR, JPY: j.rates.JPY, HKD: j.rates.HKD };
      fxError = false;
      try { store.setItem(FX_KEY, JSON.stringify({ at: Date.now(), rates: fxRates })); } catch { /* ignore */ }
      paintFxState();
    } catch {
      fxError = true;
      paintFxState();
    } finally {
      fxLoading = false;
    }
  }
  function paintFx(r) {
    const body = $("fxBody");
    if (!body) return;
    const cny = r.CNY;
    const rows = [
      ["1 USD", `¥${cny.toFixed(3)}`],
      ["1 EUR", `¥${(cny / r.EUR).toFixed(3)}`],
      ["100 JPY", `¥${((cny / r.JPY) * 100).toFixed(2)}`],
      ["1 HKD", `¥${(cny / r.HKD).toFixed(3)}`],
    ];
    body.innerHTML = rows.map(([cur, val]) => `<div class="fx-row"><span class="cur">${cur}</span><span class="val">${val}</span></div>`).join("");
    translateDOM(body);
  }

  /* ══════════ pomodoro ══════════ */
  const pomo = { mode: "focus", total: 1500, left: 1500, running: false, timer: null, end: 0 };
  function pomoLabel() {
    return `${String(Math.floor(pomo.left / 60)).padStart(2, "0")}:${String(pomo.left % 60).padStart(2, "0")}`;
  }
  function storePomo() {
    const {mode,left,end} = pomo;
    try {
      sessionStorage.setItem(scope + storageKey() + "-focus", JSON.stringify({mode, left, end}));
    } catch { /* timing still works in the current document */ }
  }
  function restorePomo() {
    pomoStop();
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(scope + storageKey() + "-focus")); } catch { /* optional */ }
    pomo.mode = saved?.mode === "break" ? "break" : "focus";
    pomo.total = pomo.mode === "focus" ? 1500 : 300;
    pomo.left = Number.isInteger(saved?.left) && saved.left >= 0 && saved.left <= pomo.total ? saved.left : pomo.total;
    if (Number.isFinite(saved?.end) && saved.end > 0) {
      pomo.end = saved.end;
      pomo.running = true;
      syncPomo(false);
    }
    renderPomo();
  }
  function renderPomo() {
    const label = pomoLabel();
    const badge = sideNav.querySelector('[data-view="pomodoro"] .nav-count');
    if (badge) badge.textContent = pomo.running ? label : "";
    document.title = (pomo.running ? label + " · " : "") + (lang === "en" ? "Bento · Tool directory and personal workspace" : "Bento 工具导航与个人工作台 · 书签管理、AI 与效率工具");
    const time = $("pomoTime");
    if (!time) return;
    time.textContent = label;
    const mode = $("pomoMode");
    if (mode) setText(mode, pomo.mode === "focus" ? "专注 25 分钟" : "休息 5 分钟");
    const bar = $("pomoBar");
    if (bar) bar.style.width = `${Math.round(((pomo.total - pomo.left) / pomo.total) * 100)}%`;
    const toggle = $("pomoToggle");
    if (toggle) setText(toggle, pomo.running ? "暂停" : pomo.left > 0 && pomo.left < pomo.total ? "继续" : "开始");
    const sw = $("pomoSwitch");
    if (sw) setText(sw, pomo.mode === "focus" ? "休息 5 分钟" : "开始专注");
    const card = $("pomoCard");
    if (card) card.classList.toggle("running", pomo.running);
  }
  function pomoStop() {
    clearTimeout(pomo.timer);
    pomo.end = 0;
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
  // Tabs can miss timer callbacks while the user is working elsewhere.
  // Always recalculate from the deadline instead of counting callbacks.
  function syncPomo(notify = true) {
    if (!pomo.running) return;
    clearTimeout(pomo.timer);
    const remaining = Math.max(0, pomo.end - Date.now());
    pomo.left = Math.min(pomo.total, Math.ceil(remaining / 1000));
    if (!pomo.left) {
      pomoStop();
      storePomo();
      if (notify) {
        pomoBeep();
        toast(pomo.mode === "focus" ? "专注结束，休息一下" : "休息结束");
      }
    } else pomo.timer = setTimeout(syncPomo, remaining % 1000 || 1000);
    renderPomo();
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) syncPomo(); });
  window.addEventListener("pageshow", () => syncPomo());
  function togglePomodoro() {
    if (pomo.running) {
      syncPomo();
      pomoStop();
      renderPomo();
    } else {
      if (pomo.left <= 0) pomo.left = pomo.total;
      pomo.end = Date.now() + pomo.left * 1000;
      pomo.running = true;
      syncPomo();
    }
    storePomo();
  }
  function resetPomodoro() { pomoStop(); pomo.left = pomo.total; storePomo(); renderPomo(); }
  function switchPomodoro() {
    pomo.mode = pomo.mode === "focus" ? "break" : "focus";
    pomo.total = pomo.mode === "focus" ? 25 * 60 : 5 * 60;
    resetPomodoro();
  }

  function toolTab(tool) {
    const tabs = $("toolTabs");
    if (!tabs) return;
    tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.tool === tool));
    viewEl.querySelectorAll(".tool-pane").forEach((p) => p.classList.toggle("hidden", p.dataset.pane !== tool));
  }
  function calcEval() {
    const input = $("calcInput");
    const out = $("calcResult");
    if (!input || !out) return;
    const raw = input.value.trim();
    if (!raw) { setText(out, "= 0"); return; }
    const expr = raw.replace(/[×xX]/g, "*").replace(/÷/g, "/").replace(/\^/g, "**").replace(/，/g, ",");
    if (!/^[0-9+\-*/().,%\s]+$/.test(expr)) { setText(out, "不支持的表达式"); return; }
    try {
      const val = Function(`"use strict"; return (${expr})`)();
      if (typeof val !== "number" || !isFinite(val)) throw new Error("nan");
      setText(out, "= " + Number(val.toPrecision(12)));
    } catch {
      setText(out, "算式有误");
    }
  }
  function tsConvert() {
    const input = $("tsInput");
    const out = $("tsResult");
    if (!input || !out) return;
    const raw = input.value.trim();
    if (!raw) { setText(out, `${fmtDateTime(Date.now())}  ·  ${Math.floor(Date.now() / 1000)}`); return; }
    let ms = NaN;
    if (/^\d{10}$/.test(raw)) ms = Number(raw) * 1000;
    else if (/^\d{13}$/.test(raw)) ms = Number(raw);
    else ms = Date.parse(raw.replace(/\//g, "-"));
    if (!isFinite(ms)) { setText(out, "无法识别的时间格式"); return; }
    setText(out, `${fmtDateTime(ms)}  ·  ${Math.floor(ms / 1000)}`);
  }

  /* ══════════ dialogs / CRUD ══════════ */
  const siteDlg = $("siteDlg");
  // Keep Cancel out of the form's implicit Enter submission path.
  for (const form of document.querySelectorAll('form[method=dialog]')) {
    form.querySelector('[value="cancel"]')?.addEventListener("click", () => form.closest("dialog").close("cancel"));
  }
  const catDlg = $("catDlg");
  const menuDlg = $("menuDlg");
  let editingSite = null;
  let editingCat = null;
  function fillCategorySelect(selected) {
    const sel = $("fCat");
    sel.innerHTML = state.categories.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
    if (selected) sel.value = selected;
  }
  function openSiteDialog(catId, site, pin = view.type === "home") {
    editingSite = site ? { catId, siteId: site.id } : null;
    setText($("siteDlgTitle"), site ? "编辑网站" : "添加网站");
    $("fTitle").value = site ? site.title : "";
    $("fUrl").value = site ? site.url : "";
    $("fPinRow").classList.toggle("hidden", !!site);
    const space = !site && view.type === "home" ? desk.activeSpace() : null;
    $("fSpaceRow").classList.toggle("hidden", !space);
    $("fSpace").checked = !!space;
    $("fSpace").value = space?.id || "";
    $("fSpaceRow").querySelector("span").textContent = space ? (lang === "en" ? `Add to “${space.name}”` : `加入「${space.name}」`) : "";
    $("fPin").checked = !site && !space && (pin || !state.categories.some(c => c.items.length));
    fillCategorySelect(catId || view.catId || state.categories[0]?.id);
    if (!state.categories.length) $("fCat").add(new Option(lang === "en" ? "My bookmarks" : "我的收藏", ""));
    siteDlg.showModal();
    $("fTitle").focus();
  }
  // A pasted address is enough to create a bookmark. A typed title always wins.
  $("fUrl").addEventListener("paste", e => {
    const field = $("fTitle");
    if (editingSite || field.value.trim() || !e.clipboardData) return;
    const url = typedUrl(e.clipboardData.getData("text/plain").trim());
    if (url && safeUrl(url)) field.value = hostOf(url).slice(0,60);
  });
  $("siteForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = $("fTitle").value.trim();
    const url = safeUrl($("fUrl").value);
    const catId = $("fCat").value;
    if (!title || !url) {
      const field = $(title ? "fUrl" : "fTitle");
      field.setCustomValidity(TL(title ? "网址格式不正确" : "请填写名称"));
      field.reportValidity();
      field.setCustomValidity("");
      return;
    }
    const ticket = desk.begin();
    let cat = state.categories.find((c) => c.id === catId);
    if (!cat && !state.categories.length && !editingSite) {
      cat = { id: uid(), name: $("fCat").selectedOptions[0].text, group: "", items: [] };
      state.categories.push(cat);
    }
    if (!cat) return;
    const isOwn = (c, i) => editingSite && c.id === editingSite.catId && i.id === editingSite.siteId;
    const dupCat = state.categories.find((c) => c.items.some((i) => normKey(i.url) === normKey(url) && !isOwn(c, i)));
    if (dupCat && !confirm(TL(`链接已存在于「${dupCat.name}」，仍要保存？`))) return;
    if (editingSite) {
      const from = state.categories.find((c) => c.id === editingSite.catId);
      const site = from && from.items.find((i) => i.id === editingSite.siteId);
      if (site) {
        const previous = site.url;
        site.title = title;
        site.url = url;
        desk.replaceLink(previous, url);
        if (from.id !== catId) {
          from.items = from.items.filter((i) => i.id !== site.id);
          cat.items.push(site);
        }
      }
    } else {
      const site = { id: uid(), title, url, pinned: false };
      cat.items.push(site);
      if ($("fPin").checked) setFrequent(site, true);
      const space = state.workspaces.find(w => w.id === $("fSpace").value);
      if ($("fSpace").checked && space) space.links = BentoDesk.uniqueLinks([...space.links, url]);
    }
    siteDlg.close();
    rerender();
    save();
    desk.remember(ticket, TL(editingSite ? "已保存" : "已添加"));
  });
  $("fetchTitleBtn").addEventListener("click", async () => {
    const url = safeUrl($("fUrl").value);
    const btn = $("fetchTitleBtn");
    if (!url) {
      $("fUrl").setCustomValidity(TL("先填写正确的网址"));
      $("fUrl").reportValidity();
      $("fUrl").setCustomValidity("");
      return;
    }
    btn.disabled = true;
    setText(btn, "获取中…");
    try {
      const res = await fetchTimeout(`https://api.microlink.io/?url=${encodeURIComponent(url)}`, { headers: { Accept: "application/json" } }, 9000);
      const j = await res.json();
      const t = j && j.data && j.data.title;
      if (!siteDlg.open || safeUrl($("fUrl").value) !== url) return;
      if (!t) throw new Error("no title");
      $("fTitle").value = String(t).slice(0, 60);
      toast("已获取标题");
    } catch {
      if (!siteDlg.open || safeUrl($("fUrl").value) !== url) return;
      $("fTitle").value = $("fTitle").value.trim() || hostOf(url);
      toast("获取失败，已用域名代替");
    } finally {
      btn.disabled = false;
      setText(btn, "抓标题");
    }
  });
  function fillCatGroupSelect(selected) {
    const sel = $("fCatGroup");
    if (!sel) return;
    const defs = allGroupDefs();
    const L = (s) => (lang === "en" ? trText(s) : s);
    sel.innerHTML = `<option value="">${esc(L("自动（按名称归类）"))}</option>` +
      defs.map((d) => `<option value="${esc(d.key)}">${esc(L(d.label))}</option>`).join("");
    sel.value = selected && defs.some((d) => d.key === selected) ? selected : "";
  }
  function openCatDialog(cat, presetGroup) {
    editingCat = cat ? cat.id : null;
    setText($("catDlgTitle"), cat ? "编辑分类" : "新建分类");
    $("fCatName").value = cat ? cat.name : "";
    fillCatGroupSelect(cat ? cat.group : (presetGroup || ""));
    $("catDeleteBtn").style.display = cat ? "" : "none";
    catDlg.showModal();
    $("fCatName").focus();
  }
  const groupDlg = $("groupDlg");
  function openGroupDialog() {
    $("fGroupName").value = "";
    translateDOM(groupDlg);
    groupDlg.showModal();
    $("fGroupName").focus();
  }
  $("groupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const label = $("fGroupName").value.trim();
    if (!label) { toast("请填写大分类名称"); return; }
    if (allGroupDefs().some((g) => g.label.toLowerCase() === label.toLowerCase())) { toast("大分类名称已存在"); return; }
    const g = { id: "g-" + uid(), label: label.slice(0, 12) };
    state.groups = [...(state.groups || []), g];
    groupDlg.close();
    const set = new Set(state.sidebarCollapsed || []);
    if (set.has(g.id)) { set.delete(g.id); state.sidebarCollapsed = [...set]; }
    renderSidebar();
    save();
    toast("大分类已创建");
  });
  function expandCategoryGroup(cat) {
    const key = categoryGroupKey(cat);
    const set = new Set(state.sidebarCollapsed || []);
    if (set.has(key)) {
      set.delete(key);
      state.sidebarCollapsed = [...set];
    }
  }
  $("catForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("fCatName").value.trim();
    if (!name) { toast("请填写分类名称"); return; }
    const groupVal = $("fCatGroup") ? $("fCatGroup").value : "";
    let created = null;
    if (editingCat) {
      const cat = state.categories.find((c) => c.id === editingCat);
      if (cat) {
        cat.name = name;
        cat.group = groupVal;
      }
    } else {
      created = { id: uid(), name, group: groupVal, items: [] };
      state.categories.push(created);
    }
    catDlg.close();
    if (created) {
      expandCategoryGroup(created);
      go({ type: "category", catId: created.id });
      save();
      toast("分类已创建");
      return;
    }
    const edited = state.categories.find((c) => c.id === editingCat);
    if (edited) expandCategoryGroup(edited);
    rerender();
    save();
  });
  $("catDeleteBtn").addEventListener("click", () => {
    const cat = state.categories.find((c) => c.id === editingCat);
    if (!cat) return;
    if (!confirm(TL(`删除分类「${cat.name}」及其中的 ${cat.items.length} 个网站？`))) return;
    const ticket = desk.begin();
    state.categories = state.categories.filter((c) => c.id !== cat.id);
    desk.prune();
    if (view.type === "category" && view.catId === cat.id) view = { type: "home" };
    catDlg.close();
    rerender();
    save();
    desk.remember(ticket, TL("分类已删除"));
  });

  /* ══════════ edit mode ══════════ */
  function setEditing(on, render = true) {
    editing = !!on;
    document.body.classList.toggle("editing", editing);
    $("editBtn").classList.toggle("on", editing);
    $("editBtn").setAttribute("aria-pressed", String(editing));
    setText($("editLabel"), editing ? "完成" : "编辑模式");
    $("addCatBtn").classList.toggle("hidden", !editing);
    if (render) renderView();
  }

  /* ══════════ context menu + long press ══════════ */
  const ctxMenu = $("ctxMenu");
  let ctxTarget = null;
  function hideCtx(restore = false) {
    const trigger = ctxTarget?.trigger;
    ctxMenu.classList.add("hidden");
    ctxTarget = null;
    if (restore && trigger?.isConnected) trigger.focus({preventScroll: true});
  }
  function showCtx(x, y, tile) {
    const {cat: catId, id: siteId} = tile.dataset;
    const cat = state.categories.find((c) => c.id === catId);
    const site = cat && cat.items.find((i) => i.id === siteId);
    if (!site) return;
    ctxTarget = { catId, siteId, trigger: tile.querySelector("a") };
    ctxMenu.innerHTML = `
      <button data-ctx="open">打开链接</button>
      <button data-ctx="edit">编辑</button>
      <button data-ctx="pin">${site.pinned ? "取消置顶" : "置顶"}</button>
      <button data-ctx="workspace">加入工作区</button>
      ${view.type === "home" && desk.activeSpace() ? '<button data-ctx="remove-shortcut">从工作区移除</button>' : ""}
      <button data-ctx="copy">复制链接</button>
      <div class="sep"></div>
      <button data-ctx="del" class="danger">${view.type === "home" && desk.activeSpace() ? "删除原书签" : "删除"}</button>`;
    ctxMenu.querySelectorAll("button").forEach(b => b.setAttribute("role","menuitem"));
    ctxMenu.setAttribute("aria-label", site.title);
    translateDOM(ctxMenu);
    ctxMenu.classList.remove("hidden");
    const rect = ctxMenu.getBoundingClientRect();
    ctxMenu.style.left = Math.max(8, Math.min(x, innerWidth - rect.width - 8)) + "px";
    ctxMenu.style.top = Math.max(8, Math.min(y, innerHeight - rect.height - 8)) + "px";
    ctxMenu.querySelector("button").focus({preventScroll:true});
  }
  document.addEventListener("keydown", e => {
    if (e.defaultPrevented || e.isComposing || desk.selecting || document.querySelector("dialog[open]")) return;
    const tile = e.target.closest(".tile, .freq-tile[data-id]");
    if (tile && (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10"))) {
      e.preventDefault();
      const box = tile.getBoundingClientRect();
      showCtx(box.left + 16, box.top + 24, tile);
      return;
    }
    if (!ctxTarget) return;
    if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      hideCtx(true);
      return;
    }
    if (!["ArrowDown","ArrowUp","Home","End"].includes(e.key)) return;
    e.preventDefault();
    const buttons = [...ctxMenu.querySelectorAll("button")];
    const current = buttons.indexOf(document.activeElement);
    const next = e.key === "Home" ? 0 : e.key === "End" ? buttons.length - 1
      : (current + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next].focus();
  });
  document.addEventListener("contextmenu", (e) => {
    const el = e.target.closest(".tile, .freq-tile");
    if (!el) return;
    e.preventDefault();
    showCtx(e.clientX, e.clientY, el);
  });
  ctxMenu.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-ctx]");
    if (!btn || !ctxTarget) return;
    const { catId, siteId } = ctxTarget;
    const cat = state.categories.find((c) => c.id === catId);
    const site = cat && cat.items.find((i) => i.id === siteId);
    const act = btn.dataset.ctx;
    hideCtx(true);
    if (!cat || !site) return;
    if (act === "workspace") desk.chooseWorkspace([{cat,site}]);
    else if (act === "remove-shortcut") desk.removeFromActive(site.url);
    else if (act === "open") { recordHit(site.url); window.open(site.url, "_blank", "noopener"); }
    else if (act === "edit") openSiteDialog(catId, site);
    else if (act === "pin") {
      const ticket = desk.begin();
      setFrequent(site, !site.pinned, false);
      cat.items = [...cat.items.filter((i) => i.pinned), ...cat.items.filter((i) => !i.pinned)];
      renderView();
      save();
      desk.remember(ticket, TL(site.pinned ? "已置顶" : "已取消置顶"));
    } else if (act === "copy") {
      const ok = await copyText(site.url);
      toast(ok ? "已复制链接" : "复制失败");
    } else if (act === "del") {
      desk.deleteSites([{ cat, site }]);
    }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest("#ctxMenu")) hideCtx(); });
  document.addEventListener("scroll", e => { if (ctxTarget && e.target !== ctxMenu) hideCtx(); }, true);
  window.addEventListener("resize", () => hideCtx());

  let lpTimer = null;
  let lpStart = null;
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || desk.selecting) return;
    const el = e.target.closest(".tile, .freq-tile");
    if (!el) return;
    lpStart = { x: e.clientX, y: e.clientY, el };
    lpTimer = setTimeout(() => {
      el.dataset.lp = "1";
      showCtx(lpStart.x, lpStart.y, el);
      if (navigator.vibrate) navigator.vibrate(10);
    }, 520);
  });
  document.addEventListener("pointermove", (e) => {
    if (!lpTimer || !lpStart) return;
    if (Math.hypot(e.clientX - lpStart.x, e.clientY - lpStart.y) > 10) {
      clearTimeout(lpTimer);
      lpTimer = null;
    }
  });
  function cancelLongPress() {
    clearTimeout(lpTimer);
    lpTimer = null;
    lpStart = null;
  }
  document.addEventListener("pointerup", cancelLongPress);
  document.addEventListener("pointercancel", cancelLongPress);
  document.addEventListener("click", (e) => {
    const el = e.target.closest(".tile, .freq-tile");
    if (el && el.dataset.lp === "1") {
      e.preventDefault();
      e.stopPropagation();
      delete el.dataset.lp;
    }
  }, true);

  /* ══════════ drag & drop ══════════ */
  let dragSite = null;
  let dragTodoId = null;
  let dragFreq = null;
  let freqDrop = null;
  let tileDrop = null;
  let sideDropCat = null;
  let todoDropBefore = null;
  function clearDragClasses() {
    document.querySelectorAll(".dragging,.drop-before,.drop-after,.drop-target").forEach((el) => el.classList.remove("dragging", "drop-before", "drop-after", "drop-target"));
  }
  document.addEventListener("dragstart", (e) => {
    const todo = e.target.closest(".todo-item");
    if (todo) {
      dragTodoId = todo.dataset.id;
      todo.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
      try { e.dataTransfer.setData("text/plain", dragTodoId); } catch { /* ignore */ }
      return;
    }
    const freqTile = e.target.closest(".freq-tile:not(.freq-add)");
    if (freqTile) {
      dragFreq = { catId: freqTile.dataset.cat, siteId: freqTile.dataset.id, url: freqTile.dataset.url };
      freqTile.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
      try { e.dataTransfer.setData("text/plain", freqTile.dataset.id); } catch { /* ignore */ }
      return;
    }
    const tile = e.target.closest(".tile");
    if (!tile) return;
    dragSite = { catId: tile.dataset.cat, siteId: tile.dataset.id };
    tile.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", tile.dataset.id); } catch { /* ignore */ }
  });
  document.addEventListener("dragend", () => {
    clearDragClasses();
    dragSite = null;
    dragTodoId = null;
    dragFreq = null;
    freqDrop = null;
    tileDrop = null;
    sideDropCat = null;
    todoDropBefore = null;
  });
  document.addEventListener("dragover", (e) => {
    if (dragTodoId) {
      const list = e.target.closest("#todoList");
      if (!list) return;
      e.preventDefault();
      todoDropBefore = null;
      document.querySelectorAll(".todo-item.drop-before").forEach((el) => el.classList.remove("drop-before"));
      const rows = [...list.querySelectorAll(".todo-item:not(.dragging)")];
      const after = rows.find((r) => {
        const b = r.getBoundingClientRect();
        return e.clientY < b.top + b.height / 2;
      });
      if (after) { after.classList.add("drop-before"); todoDropBefore = after.dataset.id; }
      return;
    }
    if (dragFreq) {
      const row = e.target.closest(".freq-row");
      if (!row) return;
      e.preventDefault();
      row.querySelectorAll(".freq-tile.drop-before,.freq-tile.drop-after").forEach((el) => el.classList.remove("drop-before", "drop-after"));
      const tiles = [...row.querySelectorAll(".freq-tile:not(.freq-add):not(.dragging)")];
      let nearest = null;
      let best = Infinity;
      for (const t of tiles) {
        const b = t.getBoundingClientRect();
        const d = Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2));
        if (d < best) { best = d; nearest = t; }
      }
      if (!nearest) return;
      const b = nearest.getBoundingClientRect();
      const before = e.clientX < b.left + b.width / 2;
      nearest.classList.add(before ? "drop-before" : "drop-after");
      freqDrop = { beforeId: before ? nearest.dataset.id : null, afterId: before ? null : nearest.dataset.id };
      return;
    }
    if (!dragSite) return;
    const navItem = e.target.closest('.nav-item[data-view="category"]');
    if (navItem && navItem.closest("#sideNav")) {
      e.preventDefault();
      document.querySelectorAll(".drop-target").forEach((el) => el.classList.remove("drop-target"));
      if (navItem.dataset.cat !== dragSite.catId) navItem.classList.add("drop-target");
      sideDropCat = navItem.dataset.cat;
      return;
    }
    const grid = e.target.closest(".tile-grid");
    if (!grid) return;
    e.preventDefault();
    document.querySelectorAll(".tile.drop-before,.tile.drop-after").forEach((el) => el.classList.remove("drop-before", "drop-after"));
    sideDropCat = null;
    const tiles = [...grid.querySelectorAll(".tile:not(.dragging)")];
    let nearest = null;
    let best = Infinity;
    for (const t of tiles) {
      const b = t.getBoundingClientRect();
      const d = Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2));
      if (d < best) { best = d; nearest = t; }
    }
    if (!nearest) return;
    const b = nearest.getBoundingClientRect();
    const before = !smallScreen.matches && viewEl.dataset.layout === "list"
      ? e.clientY < b.top + b.height / 2
      : e.clientX < b.left + b.width / 2;
    nearest.classList.add(before ? "drop-before" : "drop-after");
    tileDrop = { catId: grid.dataset.cat, beforeId: before ? nearest.dataset.id : null, afterId: before ? null : nearest.dataset.id };
  });
  document.addEventListener("drop", (e) => {
    const files = e.dataTransfer && e.dataTransfer.files;
    if (files && files.length) {
      e.preventDefault();
      const f = files[0];
      if (/^image\//.test(f.type)) processWallpaperFile(f);
      else f.text().then(importBookmarkText);
      clearDragClasses();
      dragSite = null;
      dragTodoId = null;
      return;
    }
    if (dragFreq) {
      if (!e.target.closest(".freq-row")) return;
      e.preventDefault();
      const space = desk.activeSpace();
      const entries = space ? desk.entriesFor(space) : frequentSites();
      const seq = entries.map(({site,cat}) => ({id: site.id, cat: cat.id, key: normKey(site.url)}));
      const dragKey = normKey(dragFreq.url);
      const rest = seq.filter(x => x.key !== dragKey);
      let at = Math.min(dock.limit - 1, rest.length);
      if (freqDrop && freqDrop.beforeId) {
        const i = rest.findIndex((x) => x.id === freqDrop.beforeId);
        if (i >= 0) at = i;
      } else if (freqDrop && freqDrop.afterId) {
        const i = rest.findIndex((x) => x.id === freqDrop.afterId);
        if (i >= 0) at = i + 1;
      }
      rest.splice(at, 0, { id: dragFreq.siteId, cat: dragFreq.catId, key: dragKey });
      if (desk.orderActive(rest.map(row => row.key))) {
        dragFreq = freqDrop = null;
        clearDragClasses();
        return;
      }
      const ticket = desk.begin(["categories", "freqOrder", "freqHidden"]);
      const hidden = new Set(state.freqHidden || []);
      for (const {site} of entries) {
        site.pinned = true;
        hidden.delete(normKey(site.url));
      }
      state.freqOrder = rest.map((x) => x.key);
      state.freqHidden = [...hidden];
      dragFreq = null;
      freqDrop = null;
      clearDragClasses();
      save();
      refreshDock();
      desk.remember(ticket, TL("已调整常用顺序"));
      return;
    }
    if (dragTodoId) {
      if (!e.target.closest("#todoList")) return;
      e.preventDefault();
      const ticket = desk.begin(["todos"]);
      const visible = new Set([...$("todoList").querySelectorAll(".todo-item")].map(el => el.dataset.id));
      const rows = state.todos.filter(t => visible.has(t.id));
      const from = rows.findIndex(t => t.id === dragTodoId);
      if (from >= 0) {
        const [item] = rows.splice(from, 1);
        const at = rows.findIndex(t => t.id === todoDropBefore);
        rows.splice(at < 0 ? rows.length : at, 0, item);
        let i = 0;
        state.todos = state.todos.map(t => visible.has(t.id) ? rows[i++] : t);
      }
      dragTodoId = null;
      todoDropBefore = null;
      clearDragClasses();
      renderTodos();
      save();
      desk.remember(ticket, TL("已调整待办顺序"));
      return;
    }
    if (!dragSite) return;
    e.preventDefault();
    const from = state.categories.find((c) => c.id === dragSite.catId);
    if (!from) return;
    const idx = from.items.findIndex((i) => i.id === dragSite.siteId);
    if (idx < 0) return;
    const ticket = desk.begin(["categories"]);
    const [item] = from.items.splice(idx, 1);
    let toCat = null;
    let beforeId = null;
    let afterId = null;
    if (sideDropCat) {
      toCat = state.categories.find((c) => c.id === sideDropCat);
    } else if (tileDrop) {
      toCat = state.categories.find((c) => c.id === tileDrop.catId);
      beforeId = tileDrop.beforeId;
      afterId = tileDrop.afterId;
    }
    if (!toCat) { from.items.splice(idx, 0, item); dragSite = null; clearDragClasses(); return; }
    if (toCat.id === from.id) {
      let at = -1;
      if (beforeId) at = toCat.items.findIndex((i) => i.id === beforeId);
      else if (afterId) { const ai = toCat.items.findIndex((i) => i.id === afterId); at = ai < 0 ? -1 : ai + 1; }
      if (at < 0) toCat.items.push(item);
      else toCat.items.splice(at, 0, item);
    } else {
      toCat.items.push(item);
    }
    dragSite = null;
    tileDrop = null;
    sideDropCat = null;
    clearDragClasses();
    rerender();
    save();
    desk.remember(ticket, TL(toCat.id === from.id ? "已调整网站顺序" : `已移动到「${toCat.name}」`));
  });

  /* ══════════ import / export ══════════ */
  // Classify by the public tool directory, never by a user's bookmark export.
  const importCategories = new Map(BentoCatalog.categories.map(c => [c.id, c.name]));
  const toolCategories = new Map(BentoCatalog.tools.map(tool => [
    new URL(tool.url).hostname.replace(/^www\./, ""), importCategories.get(tool.category)
  ]));
  const GENERIC_RULES = [
    [/(^|\.)(chatgpt\.com|chat\.openai\.com|claude\.ai|gemini\.google\.com|deepseek\.com|huggingface\.co|kimi\.moonshot\.cn|doubao\.com|coze\.cn|mistral\.ai|ollama\.com|openrouter\.ai|perplexity\.ai|midjourney\.com|runwayml\.com|cursor\.com|poe\.com)/, "AI 工具"],
    [/(^|\.)(github\.com|gitlab\.com|gitee\.com|stackoverflow\.com|stackexchange\.com|npmjs\.com|pypi\.org|developer\.mozilla\.org|devdocs\.io|docker\.com|kubernetes\.io|vercel\.com|netlify\.com|cloudflare\.com|codepen\.io|jsfiddle\.net|leetcode\.com|leetcode\.cn)/, "开发"],
    [/(^|\.)(figma\.com|sketch\.com|adobe\.com|canva\.com|pixso\.cn|dribbble\.com|behance\.net|unsplash\.com|iconfont\.cn|pinterest\.com|photopea\.com)/, "设计"],
    [/(^|\.)(youtube\.com|youtu\.be|netflix\.com|spotify\.com|music\.163\.com|bilibili\.com|iqiyi\.com|youku\.com|douyin\.com|tiktok\.com|twitch\.tv|v\.qq\.com|mgtv\.com|disneyplus\.com|podcasts\.apple\.com)/, "影音"],
    [/(^|\.)(zhihu\.com|juejin\.cn|csdn\.net|cnblogs\.com|medium\.com|coursera\.org|udemy\.com|mooc\.org|icourse163\.org|duolingo\.com|notion\.site|yuque\.com|feishu\.cn|wikipedia\.org|wikiwand\.com)/, "学习"],
    [/(^|\.)(taobao\.com|tmall\.com|jd\.com|pinduoduo\.com|amazon\.[a-z.]+|ebay\.com|1688\.com|xiaohongshu\.com|shopee\.[a-z.]+)/, "购物"],
    [/(^|\.)(aliyun\.com|tencentcloud\.com|aws\.amazon\.com|azure\.com|cloud\.google\.com|speedtest\.net|ipinfo\.io|ipify\.org|tailscale\.com|autodl\.com)/, "网络 · 云服务"],
    [/(^|\.)(weibo\.com|x\.com|twitter\.com|reddit\.com|discord\.com|telegram\.org|facebook\.com|instagram\.com|linkedin\.com|douban\.com|tieba\.baidu\.com)/, "社区 · 社交"],
    [/(^|\.)(deepl\.com|translate\.google\.com|grammarly\.com|tool\.lu|tinypng\.com|remove\.bg|squoosh\.app|json\.cn|regex101\.com|draw\.io|excalidraw\.com|miro\.com|trello\.com|todoist\.com|calendly\.com)/, "效率工具"],
    [/(^|\.)(news\.ycombinator\.com|36kr\.com|sspai\.com|theverge\.com|engadget\.com|techcrunch\.com|substack\.com)/, "阅读 · 资讯"],
    [/(^|\.)(google\.com\/maps|maps\.google|amap\.com|baidu\.com\/map|meituan\.com|dianping\.com|ctrip\.com|12306\.cn|booking\.com|airbnb\.com|weather\.com)/, "生活"],
  ];
  function ruleFor(url) {
    try {
      const u = new URL(url);
      const target = (u.hostname + u.pathname).toLowerCase();
      const category = toolCategories.get(u.hostname.replace(/^www\./, ""));
      if (category) return { category };
      for (const [re, cat] of GENERIC_RULES) {
        if (re.test(target)) return { category: cat };
      }
      return null;
    } catch { return null; }
  }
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
  function parseChromeJSON(data) {
    const items = [];
    const walk = (node, folder) => {
      for (const c of node.children || []) {
        if (c.type === "folder") walk(c, c.name || folder);
        else if (c.type === "url" && c.url) items.push({ title: c.name || hostOf(c.url), url: c.url, folder: folder || "" });
      }
    };
    const roots = data && data.roots;
    if (!roots) return items;
    for (const key of Object.keys(roots)) {
      const root = roots[key];
      if (root && Array.isArray(root.children)) walk({ children: root.children }, "");
    }
    return items;
  }
  function mergeBookmarks(items) {
    const existing = new Set();
    for (const c of state.categories) for (const i of c.items) existing.add(normKey(i.url));
    let added = 0;
    let dup = 0;
    let skipped = 0;
    const created = new Map();
    for (const raw of items) {
      const url = safeUrl(raw.url);
      if (!url) { skipped++; continue; }
      const k = normKey(url);
      if (existing.has(k)) { dup++; continue; }
      existing.add(k);
      const rule = ruleFor(url);
      let catName = raw.folder || "";
      const title = String(raw.title || hostOf(url)).slice(0, 80);
      if (!catName && rule) catName = rule.category;
      if (!catName) catName = "导入";
      catName = catName.slice(0, 20);
      let cat = state.categories.find((c) => c.name.toLowerCase() === catName.toLowerCase());
      if (!cat) {
        cat = created.get(catName);
        if (!cat) {
          cat = { id: uid(), name: catName, group: "", items: [] };
          state.categories.push(cat);
          created.set(catName, cat);
        }
      }
      cat.items.push({ id: uid(), title, url, pinned: false });
      added++;
    }
    if (added) { rerender(); save(); }
    toast(`导入完成：新增 ${added} 个网站${dup ? `，跳过 ${dup} 个重复` : ""}${skipped ? `，忽略 ${skipped} 个无效链接` : ""}`);
  }
  function importBookmarkText(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) { toast("文件是空的"); return; }
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        const data = JSON.parse(trimmed);
        const items = Array.isArray(data?.categories)
          ? data.categories.flatMap(c => Array.isArray(c?.items) ? c.items.filter(item => typeof item?.url === "string")
            .map(item => ({url:item.url,title:item.title,folder:String(c.name || "")})) : [])
          : parseChromeJSON(data);
        if (!items.length) { toast("没有找到书签"); return; }
        mergeBookmarks(items);
        return;
      } catch { /* fall through to html */ }
    }
    const doc = new DOMParser().parseFromString(trimmed, "text/html");
    const anchors = [...doc.querySelectorAll("a[href]")];
    if (!anchors.length) { toast("没有找到书签"); return; }
    const items = [];
    for (const a of anchors) {
      const path = [];
      let el = a;
      while (el) {
        if (el.tagName === "DL") {
          const name = folderNameFor(el);
          if (name) path.unshift(name);
        }
        el = el.parentElement;
      }
      const clean = path.filter((p) => !/^(书签栏|Bookmarks bar|Bookmarks Toolbar|其他书签|Other bookmarks|收藏夹栏|收藏夹)$/i.test(p));
      items.push({ title: (a.textContent || "").trim(), url: a.getAttribute("href"), folder: clean[clean.length - 1] || "" });
    }
    mergeBookmarks(items);
  }
  function tidyUncategorized() {
    let moved = 0;
    for (const cat of [...state.categories]) {
      if (cat.name !== "导入") continue;
      for (const site of [...cat.items]) {
        const rule = ruleFor(site.url);
        if (!rule) continue;
        const catName = rule.category.slice(0, 20);
        let target = state.categories.find((c) => c.name.toLowerCase() === catName.toLowerCase());
        if (!target) {
          target = { id: uid(), name: catName, group: "", items: [] };
          state.categories.push(target);
        }
        target.items.push(site);
        cat.items = cat.items.filter((i) => i.id !== site.id);
        moved++;
      }
      if (!cat.items.length) state.categories = state.categories.filter((c) => c.id !== cat.id);
    }
    if (view.type === "category" && !state.categories.some((c) => c.id === view.catId)) view = { type: "home" };
    if (moved) {
      rerender();
      save();
      toast(`已整理 ${moved} 个网站`);
    } else {
      toast("没有需要整理的网站");
    }
  }
  if ($("tidyBtn")) $("tidyBtn").addEventListener("click", () => { menuDlg.close(); tidyUncategorized(); });

  function pickFile(accept) {
    return new Promise((resolve) => {
      const holder = document.querySelector("dialog[open]") || document.body;
      const input = document.createElement("input");
      input.type = "file";
      if (accept) input.accept = accept;
      input.style.position = "fixed";
      input.style.left = "-9999px";
      input.style.opacity = "0";
      holder.appendChild(input);
      let done = false;
      const finish = (file) => {
        if (done) return;
        done = true;
        input.remove();
        resolve(file || null);
      };
      input.addEventListener("change", () => finish(input.files && input.files[0]));
      input.addEventListener("cancel", () => finish(null));
      input.click();
    });
  }
  async function fetchLocalBookmarks() {
    const urls = new Set();
    if (location.hostname === "127.0.0.1" || location.hostname === "localhost") {
      urls.add(new URL("/api/chrome-bookmarks", location.href).href);
    }
    urls.add("http://127.0.0.1:8787/api/chrome-bookmarks");
    for (const url of urls) {
      try {
        const res = await fetchTimeout(url, { headers: { Accept: "application/json" }, cache: "no-store" }, 2500);
        if (!res.ok) continue;
        const data = await res.json();
        if (data && Array.isArray(data.items)) return data;
      } catch { /* try next */ }
    }
    return null;
  }
  window.addEventListener("bento-import-bookmarks", (e) => {
    const items = e && e.detail;
    if (!Array.isArray(items) || !items.length) return;
    const authScreen = $("authScreen");
    if (authScreen && !authScreen.hidden) return;
    mergeBookmarks(items);
  });
  async function importFromBrowser() {
    const owner = storageKey();
    toast("正在扫描本地浏览器书签…");
    const data = await fetchLocalBookmarks();
    if (owner !== storageKey()) return;
    if (data) {
      if (!data.items.length) { toast("本地浏览器里没有找到书签"); return; }
      if (menuDlg.open) menuDlg.close();
      mergeBookmarks(data.items);
      return;
    }
    if (menuDlg.open) menuDlg.close();
    const f = await pickFile("");
    if (!f) return;
    const text = await f.text();
    if (owner === storageKey()) importBookmarkText(text);
  }

  const extDlg = $("extDlg");
  function openExtGuide() {
    if (!extDlg) return;
    translateDOM(extDlg);
    extDlg.showModal();
  }
  $("extSideLink").addEventListener("click", openExtGuide);
  $("authExtBtn").addEventListener("click", openExtGuide);
  $("extDownloadBtn").addEventListener("click", () => {
    if (menuDlg.open) menuDlg.close();
    openExtGuide();
  });
  $("extClose").addEventListener("click", () => extDlg.close());
  $("extZipBtn").addEventListener("click", () => toast("已开始下载扩展压缩包"));
  $("extCopyPath").addEventListener("click", async () => {
    const ok = await copyText("%LOCALAPPDATA%\\BentoExtension");
    toast(ok ? "已复制扩展路径" : "复制失败");
  });
  $("extCopyUrl").addEventListener("click", async () => {
    const ok = await copyText("chrome://extensions/");
    toast(ok ? "已复制扩展页面地址" : "复制失败");
  });

  /* ══════════ onboarding ══════════ */
  const onboardDlg = $("onboardDlg");
  const OB_STEPS = 4;
  let obStep = 0;
  function renderOnboarding() {
    if (!onboardDlg) return;
    onboardDlg.querySelectorAll(".ob-step").forEach((el) => el.classList.toggle("on", Number(el.dataset.step) === obStep));
    const label = $("obStepLabel");
    if (label) label.textContent = `${obStep + 1} / ${OB_STEPS}`;
    const bar = $("obBar");
    if (bar) bar.style.width = `${((obStep + 1) / OB_STEPS) * 100}%`;
    const prev = $("obPrev");
    if (prev) prev.disabled = obStep === 0;
    setText($("obNext"), obStep === OB_STEPS - 1 ? "开始使用" : "下一步");
    const dots = $("obDots");
    if (dots) dots.querySelectorAll("i").forEach((d, i) => d.classList.toggle("on", i === obStep));
  }
  function openOnboarding() {
    if (!onboardDlg) return;
    obStep = 0;
    renderOnboarding();
    translateDOM(onboardDlg);
    if (!onboardDlg.open) onboardDlg.showModal();
  }
  $("obPrev").addEventListener("click", () => {
    obStep = Math.max(0, obStep - 1);
    renderOnboarding();
  });
  $("obNext").addEventListener("click", () => {
    if (obStep >= OB_STEPS - 1) { onboardDlg.close(); return; }
    obStep += 1;
    renderOnboarding();
  });
  $("obSkip").addEventListener("click", () => onboardDlg.close());
  $("obDots").addEventListener("click", (e) => {
    const dots = [...$("obDots").querySelectorAll("i")];
    const idx = dots.indexOf(e.target);
    if (idx >= 0) { obStep = idx; renderOnboarding(); }
  });
  onboardDlg.addEventListener("close", () => {
    if (!state.onboarded) {
      state.onboarded = true;
      save();
    }
  });
  onboardDlg.addEventListener("click", (e) => {
    const choice = e.target.closest("[data-ob-action]");
    if (!choice) return;
    const act = choice.dataset.obAction;
    onboardDlg.close();
    if (act === "import") setTimeout(importFromBrowser, 80);
    else if (act === "add") setTimeout(() => {
      openSiteDialog(null, null, true);
    }, 80);
    else if (act === "extension") setTimeout(openExtGuide, 80);
  });
  $("onboardingBtn").addEventListener("click", () => {
    if (menuDlg.open) menuDlg.close();
    openOnboarding();
  });
  const sideAddMenu = $("sideAddMenu");
  function hideSideAddMenu() {
    if (sideAddMenu) sideAddMenu.classList.add("hidden");
  }
  function openSideAddMenu(anchor) {
    if (!sideAddMenu || !anchor) return;
    translateDOM(sideAddMenu);
    sideAddMenu.classList.remove("hidden");
    const r = anchor.getBoundingClientRect();
    const mw = sideAddMenu.offsetWidth || 150;
    const mh = sideAddMenu.offsetHeight || 80;
    let left = r.left;
    let top = r.bottom + 6;
    if (left + mw > innerWidth - 8) left = innerWidth - mw - 8;
    if (top + mh > innerHeight - 8) top = r.top - mh - 6;
    sideAddMenu.style.left = Math.max(8, left) + "px";
    sideAddMenu.style.top = Math.max(8, top) + "px";
  }
  if (sideAddMenu) {
    sideAddMenu.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-side-add]");
      if (!btn) return;
      hideSideAddMenu();
      if (btn.dataset.sideAdd === "cat") openCatDialog(null);
      else openGroupDialog();
    });
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#sideAddMenu") && !e.target.closest("#sideAddCat")) hideSideAddMenu();
  });
  window.addEventListener("resize", hideSideAddMenu);
  document.addEventListener("scroll", hideSideAddMenu, true);
  function exportData() {
    readSharedState();
    const payload = { ...state, exportedAt: new Date().toISOString() };
    download(`bento-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2));
    toast("已导出 JSON 备份");
  }
  function parseBackup(text) {
    // Support legacy v1 exports. Reject unrelated JSON before
    // normalizeState can silently turn missing collections into example data.
    const invalid = () => { throw new Error("文件不是有效的备份"); };
    let data;
    try { data = JSON.parse(text); } catch { invalid(); }
    const validRows = (rows, check) => {
      const ids = new Set();
      return Array.isArray(rows) && rows.every((row) => {
        if (!row || typeof row !== "object" || Array.isArray(row)) return false;
        if (row.id !== undefined) {
          if (typeof row.id !== "string" || !/^[\w.-]+$/.test(row.id) || ids.has(row.id)) return false;
          ids.add(row.id);
        }
        return check(row);
      });
    };
    const named = (s) => typeof s === "string" && !!s.trim();
    const siteOK = (s) => named(s.url) && /^https?:\/\//i.test(s.url) && safeUrl(s.url) &&
      (s.title === undefined || typeof s.title === "string");
    if (!data || ![1, 2].includes(data.version) ||
        !validRows(data.categories, (c) => named(c.name) && validRows(c.items, siteOK))) invalid();
    if (data.bookmarksOnly === true) return data;
    if (data.workspaces !== undefined && !validRows(data.workspaces, space =>
      space.id && named(space.name) && Array.isArray(space.links) && space.links.every(link => named(link) && BentoDesk.urlKey(link)))) invalid();
    if (typeof data.note !== "string" || !validRows(data.todos, (t) => typeof t.text === "string") ||
        (data.groups !== undefined && !validRows(data.groups, (g) => g.id && named(g.label))) ||
        (data.hits !== undefined && (!data.hits || typeof data.hits !== "object" || Array.isArray(data.hits) ||
          !Object.values(data.hits).every((h) => h && Number.isFinite(h.count) && Number.isFinite(h.last))))) invalid();
    return data;
  }
  function updateRestoreButton() {
    $("restoreBackupBtn").classList.toggle("hidden", !store.getItem(backupKey()));
  }
  function backupError(message) {
    toast(message);
    if (!menuDlg.open) return;
    let el = $("backupError");
    if (!el) {
      el = document.createElement("div");
      el.id = "backupError";
      el.className = "tool-msg err";
      el.setAttribute("role", "alert");
      $("importJsonBtn").after(el);
    }
    setText(el, message);
    el.scrollIntoView({ block: "nearest" });
  }
  function replaceFromBackup(data, mode, sync) {
    if (store.volatile || !flushSave()) throw new Error("无法保存还原副本，未替换数据");
    readSharedState();
    const only = data.bookmarksOnly === true;
    const next = normalizeState(only ? { ...state, categories: data.categories } : data);
    if (only) {
      const links = new Set(next.categories.flatMap(c => c.items.map(item => BentoDesk.urlKey(item.url))));
      for (const space of next.workspaces) space.links = space.links.filter(url => links.has(url));
    }
    if (sync) next.sync = { repo: sync.repo, branch: sync.branch, path: sync.path };
    const siteCount = (s) => s.categories.reduce((n, c) => n + c.items.length, 0);
    const en = lang === "en";
    const prompt = [
      only ? (en ? "Replace bookmarks only? Other data will be kept." : "只替换书签，其他数据保持不变。是否继续？")
        : mode === "restore" ? (en ? "Restore the previous copy?" : "恢复上次替换前的数据？")
        : (en ? "Replace your current data with this backup?" : "使用此备份替换当前数据？"),
      (en ? "Sites " : "收藏网站 ") + siteCount(state) + " → " + siteCount(next),
      ...(only ? [] : [
        (en ? "Todos " : "待办 ") + state.todos.length + " → " + next.todos.length,
        (en ? "Note characters " : "便签字数 ") + state.note.length + " → " + next.note.length,
      ]),
      en ? "Settings will keep one recovery copy in this browser." : "替换前的数据可在设置中恢复，仅保留最近一份。",
    ];
    if (!confirm(prompt.join("\n"))) return false;
    const key = storageKey(), snapshot = backupKey();
    const previous = store.getItem(snapshot);
    const serialized = JSON.stringify(next);
    if (store.getItem(key) !== savedRaw) throw new Error("数据已在其他标签页更新，请重试");
    try {
      store.setItem(snapshot, JSON.stringify(state));
      try {
        store.setItem(key, serialized);
      } catch (err) {
        if (previous === null) store.removeItem(snapshot);
        else store.setItem(snapshot, previous);
        throw err;
      }
    } catch {
      throw new Error("无法保存还原副本，未替换数据");
    }
    savedRaw = baseline = serialized;
    state = next;
    desk.reset();
    discardDrafts();
    if (sync) setSyncToken(sync.token);
    menuDlg.close();
    refreshPending = false;
    if (view.type === "category" && !state.categories.some((c) => c.id === view.catId)) view = { type: "home" };
    refreshAll();
    updateRestoreButton();
    toast(only ? "已替换书签，其他数据已保留" : mode === "restore" ? "已恢复上次替换前的数据" :
      mode === "pull" ? "已从 GitHub 拉取" : "已导入备份");
    return true;
  }
  $("exportBtn").addEventListener("click", exportData);
  $("importJsonBtn").addEventListener("click", () => $("jsonFile").click());
  $("jsonFile").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const key = storageKey();
    try {
      const data = parseBackup(await file.text());
      if (key === storageKey()) replaceFromBackup(data, "import");
    } catch (err) { backupError(err.message || "文件不是有效的备份"); }
  });
  $("restoreBackupBtn").addEventListener("click", () => {
    try { replaceFromBackup(parseBackup(store.getItem(backupKey())), "restore"); }
    catch (err) { backupError(err.message || "文件不是有效的备份"); }
  });
  $("resetBtn").addEventListener("click", () => {
    if (!confirm(TL("确定清空所有收藏、待办和便签？此操作不可撤销。"))) return;
    const next = currentUser ? freshState(currentUser.name) : normalizeState(SEED);
    next.onboarded = true;
    try {
      store.setItem(storageKey(), JSON.stringify(next));
      store.removeItem(backupKey());
    } catch { backupError("本地保存失败，请先导出备份"); return; }
    changeOwner(next);
    view = { type: "home" };
    refreshAll();
    menuDlg.close();
    toast(currentUser ? "已清空当前账号数据" : "已恢复初始数据");
  });

  /* ══════════ settings / appearance / sync ══════════ */
  const SYNC_TOKEN_KEY = "bento-sync-token";
  let syncTokenMem = "";
  function getSyncToken() {
    try { return sessionStorage.getItem(scope + SYNC_TOKEN_KEY) || ""; } catch { return syncTokenMem; }
  }
  function setSyncToken(v) {
    syncTokenMem = v || "";
    try {
      if (v) sessionStorage.setItem(scope + SYNC_TOKEN_KEY, v);
      else sessionStorage.removeItem(scope + SYNC_TOKEN_KEY);
    } catch { /* ignore */ }
  }
  try {
    const old = store.getItem(SYNC_TOKEN_KEY);
    if (old) { setSyncToken(old); store.removeItem(SYNC_TOKEN_KEY); }
  } catch { /* ignore */ }
  function syncMsg(text, cls) {
    const el = $("syncMsg");
    setText(el, text || "");
    el.className = "tool-msg" + (cls ? " " + cls : "");
  }
  function renderAccentRow(row) {
    const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    row.innerHTML = ACCENT_IDS.map((id) => {
      const a = ACCENTS[id];
      return `<button class="accent-dot${state.accent === id ? " on" : ""}" data-accent="${id}" title="${esc(a.name)}" style="background:${a[theme]}"></button>`;
    }).join("");
    translateDOM(row);
  }
  function updateSeg(seg) {
    if (!seg) return;
    const btn = seg.querySelector("button.on");
    if (!btn) return;
    seg.style.setProperty("--seg-x", btn.offsetLeft + "px");
    seg.style.setProperty("--seg-w", btn.offsetWidth + "px");
  }
  function updateAllSegs() {
    updateSeg($("densitySeg"));
    updateSeg($("glassSeg"));
    updateSeg($("wallpaperSeg"));
  }
  window.addEventListener("resize", updateAllSegs);
  function renderDensitySeg() {
    const seg = $("densitySeg");
    if (!seg) return;
    seg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.density === state.density));
    updateSeg(seg);
  }
  function renderGlassSeg() {
    const seg = $("glassSeg");
    if (!seg) return;
    seg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.glass === (state.glass || "standard")));
    updateSeg(seg);
  }
  function renderWallpaperSeg() {
    const seg = $("wallpaperSeg");
    if (!seg) return;
    seg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.wp === (state.wallpaper || "aurora")));
    const row = $("wpCustomRow");
    if (row) row.classList.toggle("hidden", state.wallpaper !== "custom");
    const msg = $("wpLocalMsg");
    if (msg) setText(msg, state.wallpaperLocal && localWallpaper ? "已使用本地图片 · 可拖入新图替换" : "也可以把图片直接拖到窗口里");
    const sliders = $("wpSliders");
    if (sliders) sliders.classList.toggle("hidden", !(state.wallpaper === "custom" || state.wallpaper === "daily"));
    const scEl = $("wpScrim");
    const blEl = $("wpBlur");
    if (scEl) scEl.value = String(state.wallpaperScrim);
    if (blEl) blEl.value = String(state.wallpaperBlur);
    if ($("wpScrimVal")) $("wpScrimVal").textContent = `${state.wallpaperScrim}%`;
    if ($("wpBlurVal")) $("wpBlurVal").textContent = `${state.wallpaperBlur}px`;
    updateSeg(seg);
  }
  $("accentRow").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-accent]");
    if (!btn) return;
    state.accent = btn.dataset.accent;
    applyAccent();
    renderAccentRow($("accentRow"));
    save();
  });
  $("densitySeg").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-density]");
    if (!btn) return;
    state.density = btn.dataset.density;
    applyDensity();
    renderDensitySeg();
    save();
  });
  $("glassSeg").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-glass]");
    if (!btn) return;
    state.glass = btn.dataset.glass;
    applyGlass();
    renderGlassSeg();
    save();
    toast(state.glass === "full" ? "已切换为全透模式" : state.glass === "clear" ? "已切换为通透模式" : "已切换为标准模式");
  });
  $("wallpaperSeg").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-wp]");
    if (!btn) return;
    state.wallpaper = btn.dataset.wp;
    applyWallpaper();
    renderWallpaperSeg();
    save();
  });
  $("wpLocalBtn").addEventListener("click", async () => {
    const f = await pickFile("image/*");
    if (f) processWallpaperFile(f);
  });
  $("wpUrlSave").addEventListener("click", () => {
    const v = safeUrl($("wpUrlInput").value);
    if (!v) { toast("图片地址不正确"); return; }
    state.wallpaperUrl = v;
    state.wallpaperLocal = false;
    state.wallpaper = "custom";
    applyWallpaper();
    renderWallpaperSeg();
    save();
    toast("壁纸已应用");
  });
  $("wpScrim").addEventListener("input", () => {
    state.wallpaperScrim = Number($("wpScrim").value);
    $("wpScrimVal").textContent = `${state.wallpaperScrim}%`;
    applyWallpaper();
    save();
  });
  $("wpBlur").addEventListener("input", () => {
    state.wallpaperBlur = Number($("wpBlur").value);
    $("wpBlurVal").textContent = `${state.wallpaperBlur}px`;
    applyWallpaper();
    save();
  });
  $("nameSave").addEventListener("click", () => {
    const name = $("nameInput").value.trim();
    if (!name) return;
    state.name = name.slice(0, 16);
    save();
    tick();
    renderSidebar();
    menuDlg.close();
    toast("称呼已更新");
  });
  $("citySave").addEventListener("click", () => {
    const city = $("cityInput").value.trim();
    if (!city) return;
    state.city = city;
    weatherData = null;
    weatherError = false;
    save();
    loadWeather(true);
    renderView();
    menuDlg.close();
    toast(`天气城市已切换到 ${city}`);
  });
  $("menuClose").addEventListener("click", () => menuDlg.close());

  function syncFields() {
    return {
      repo: $("syncRepo").value.trim(),
      branch: $("syncBranch").value.trim() || state.sync.branch || "main",
      path: $("syncPath").value.trim().replace(/^\/+/, "") || state.sync.path || "bento-data.json",
      token: $("syncToken").value.trim(),
    };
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
    if ($("syncPush").disabled) return;
    const owner = storageKey();
    const only = $("syncBookmarksOnly").checked;
    const en = lang === "en";
    $("syncPush").disabled = true;
    syncMsg("正在检查仓库…");
    try {
      const repo = "https://api.github.com/repos/" + f.repo;
      const info = await fetchTimeout(repo, { headers: syncHeaders(f.token), cache: "no-store" });
      const metadata = info.ok ? await info.json() : null;
      if (owner !== storageKey()) return;
      if (typeof metadata?.private !== "boolean") throw new Error(TL("无法确认仓库可见性，已停止上传"));
      const visibility = metadata.private ? (en ? "Private" : "私有仓库")
        : (en ? "Public — anyone can read the uploaded file" : "公开仓库，任何人都能查看上传内容");
      const contents = only ? (en ? "Bookmarks and categories only" : "仅书签和分类")
        : (en ? "Bookmarks, notes, tasks, history and preferences" : "书签、便签、待办、访问记录和偏好设置");
      const prompt = [visibility, f.repo + " (" + f.branch + ")", f.path, contents,
        en ? "Upload and replace the file at this path?" : "确定上传并覆盖此路径的文件？"].join("\n");
      if (!confirm(prompt)) { syncMsg("已取消"); return; }
      readSharedState();
      state.sync = { repo: f.repo, branch: f.branch, path: f.path };
      setSyncToken(f.token);
      save();
      const payload = only ? { version: 2, bookmarksOnly: true, categories: state.categories } : { ...state };
      payload.exportedAt = new Date().toISOString();
      const content = b64Encode(JSON.stringify(payload, null, 2));
      syncMsg("上传中…");
      const api = `https://api.github.com/repos/${f.repo}/contents/${encodeURIComponent(f.path).replace(/%2F/g, "/")}`;
      let sha;
      const getRes = await fetchTimeout(`${api}?ref=${encodeURIComponent(f.branch)}`, { headers: syncHeaders(f.token), cache: "no-store" });
      if (getRes.ok) { const cur = await getRes.json(); sha = cur.sha; }
      else if (getRes.status !== 404) throw new Error((await getRes.json()).message || "读取失败");
      if (owner !== storageKey()) return;
      const body = { message: `chore: sync bento data ${new Date().toISOString().slice(0, 16)}`, content, branch: f.branch };
      if (sha) body.sha = sha;
      const putRes = await fetchTimeout(api, { method: "PUT", headers: { ...syncHeaders(f.token), "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const putJson = await putRes.json();
      if (owner !== storageKey()) return;
      if (!putRes.ok) throw new Error(putJson.message || "上传失败");
      syncMsg("已上传 " + new Date().toLocaleTimeString(), "ok");
      toast("已上传到 GitHub");
    } catch (err) {
      if (owner !== storageKey()) return;
      syncMsg(err.message || "上传失败", "err");
      if (!menuDlg.open) toast(err.message || "上传失败");
    } finally {
      $("syncPush").disabled = false;
    }
  }
  async function syncPull() {
    const f = syncFields();
    if (!f.repo) { syncMsg("需要仓库名", "err"); return; }
    if (!/^[\w.-]+\/[\w.-]+$/.test(f.repo)) { syncMsg("仓库格式应为 owner/repo", "err"); return; }
    if ($("syncPull").disabled) return;
    $("syncPull").disabled = true;
    const owner = storageKey();
    syncMsg("拉取中…");
    try {
      const api = `https://api.github.com/repos/${f.repo}/contents/${encodeURIComponent(f.path).replace(/%2F/g, "/")}?ref=${encodeURIComponent(f.branch)}`;
      const res = await fetchTimeout(api, { headers: syncHeaders(f.token), cache: "no-store" });
      if (!res.ok) throw new Error((await res.json()).message || "拉取失败");
      const j = await res.json();
      if (owner !== storageKey()) return;
      const data = parseBackup(b64Decode(j.content || ""));
      if (!replaceFromBackup(data, "pull", f)) { syncMsg("已取消"); return; }
      syncMsg("已拉取 " + new Date().toLocaleTimeString(), "ok");
    } catch (err) {
      if (owner !== storageKey()) return;
      syncMsg(err.message || "拉取失败", "err");
      if (!menuDlg.open) toast(err.message || "拉取失败");
    } finally {
      $("syncPull").disabled = false;
    }
  }
  $("syncPush").addEventListener("click", syncPush);
  $("syncPull").addEventListener("click", syncPull);

  async function reloadPreset() {
    const owner = storageKey();
    const file = await pickFile(".json");
    if (file && owner === storageKey()) {
      const text = await file.text();
      if (owner === storageKey()) importBookmarkText(text);
    }
  }
  $("reloadPresetBtn").addEventListener("click", () => { menuDlg.close(); reloadPreset(); });

  function refreshAll() {
    if (state.lang !== lang) { lang = state.lang; applyLang(); }
    applyTheme();
    applyDensity();
    applyGlass();
    applyWallpaper();
    renderEngine();
    renderSidebar();
    renderView();
    $("nameInput").value = state.name;
    $("cityInput").value = state.city;
    $("syncRepo").value = state.sync.repo;
    $("syncBranch").value = state.sync.branch;
    $("syncPath").value = state.sync.path;
    $("syncToken").value = getSyncToken();
    $("wpUrlInput").value = state.wallpaperUrl || "";
    renderAccentRow($("accentRow"));
    renderDensitySeg();
    renderGlassSeg();
    renderWallpaperSeg();
    translateDOM(document.body);
    renderAccountUI();
  }

  function openMenu() {
    updateRestoreButton();
    $("backupError")?.remove();
    $("cityInput").value = state.city;
    $("nameInput").value = state.name;
    $("syncRepo").value = state.sync.repo;
    $("syncBranch").value = state.sync.branch;
    $("syncPath").value = state.sync.path;
    $("syncToken").value = getSyncToken();
    $("wpUrlInput").value = state.wallpaperUrl || "";
    renderAccentRow($("accentRow"));
    renderDensitySeg();
    renderGlassSeg();
    renderWallpaperSeg();
    syncMsg("");
    renderAccountUI();
    translateDOM(menuDlg);
    menuDlg.showModal();
    requestAnimationFrame(updateAllSegs);
  }

  /* ══════════ accounts (local, per-browser) ══════════ */
  const authEl = $("authScreen");
  const accountDlg = $("accountDlg");
  const passDlg = $("passDlg");
  let authMode = "login";
  function guestHasData() {
    try {
      const raw = store.getItem(KEY);
      if (!raw) return false;
      const s = normalizeState(JSON.parse(raw));
      return s.categories.some((c) => c.items.length > 0);
    } catch { return false; }
  }
  function authErr(msg) {
    setText($("authMsg"), msg || "");
  }
  function setAuthMode(mode) {
    authMode = mode === "register" ? "register" : "login";
    $("authTabs").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.authMode === authMode));
    $("authPass2Field").classList.toggle("hidden", authMode !== "register");
    $("authCarryField").classList.toggle("hidden", authMode !== "register" || !guestHasData());
    setText($("authSubmit"), authMode === "register" ? "注册并登录" : "登录");
    $("authPass").setAttribute("autocomplete", authMode === "register" ? "new-password" : "current-password");
    authErr("");
    translateDOM(authEl);
  }
  function showAuth(mode) {
    if (!authEl) return;
    setSidebar(false);
    authEl.hidden = false;
    $("appWindow").inert = true;
    $("updatePill").inert = true;
    setAuthMode(mode || (users.length ? "login" : "register"));
    document.body.classList.add("auth-open");
    setTimeout(() => { if (!authEl.hidden) $("authName").focus(); }, 40);
  }
  function hideAuth() {
    if (!authEl) return;
    authEl.hidden = true;
    $("appWindow").inert = false;
    $("updatePill").inert = false;
    document.body.classList.remove("auth-open");
    $("authForm").reset();
  }
  function renderAccountUI() {
    const logged = !!currentUser;
    const username = logged ? currentUser.name : "";
    setText($("menuAcctName"), logged ? `已登录：${username}` : "游客模式 · 仅保存在本机");
    $("menuAcctBtn").classList.toggle("hidden", logged);
    $("menuLogoutBtn").classList.toggle("hidden", !logged);
    const ub = $("userBtn");
    if (ub) {
      ub.title = logged ? (lang === "en" ? "Account" : "账号") : (lang === "en" ? "Sign in / Register" : "登录 / 注册");
      ub.setAttribute("aria-label", ub.title);
    }
    setText($("acctName"), logged ? username : "游客");
    setText($("acctKind"), logged ? "本地账号 · 数据保存在本机" : "游客模式 · 仅保存在本机");
    $("acctAvatar").textContent = ((logged ? username : "G").trim()[0] || "L").toUpperCase();
    $("logoutBtn").classList.toggle("hidden", !logged);
    $("changePassBtn").classList.toggle("hidden", !logged);
    $("deleteAcctBtn").classList.toggle("hidden", !logged);
    translateDOM(accountDlg);
  }
  function switchWorkspace(user, nextState) {
    setSyncToken("");
    $("syncBookmarksOnly").checked = false;
    currentUser = user;
    changeOwner(nextState);
    localWallpaper = null;
    setEditing(false, false);
    setSidebar(false);
    searchOrigin = null;
    searchInput.value = sideFilter.value = sideQuery = "";
    view = { type: "home" };
    viewScroll.scrollTop = 0;
    weatherData = null;
    weatherError = weatherLoading = false;
    weatherRequest++;
    weatherCity = "";
    for (const dlg of [accountDlg, menuDlg, passDlg]) {
      if (dlg.open) dlg.close();
    }
    refreshAll();
    tick();
    updateAllSegs();
  }
  function enterAccount(user, nextState, msg) {
    try { store.setItem(SESSION_KEY, user.id); } catch { /* ignore */ }
    hideAuth();
    switchWorkspace(user, nextState);
    directory.route();
    toast(msg || "已登录");
  }
  function logout() {
    if (!flushSave()) return;
    try { store.removeItem(SESSION_KEY); } catch { /* ignore */ }
    switchWorkspace(null);
    showAuth("login");
    toast("已退出登录");
  }
  $("authTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-auth-mode]");
    if (b) setAuthMode(b.dataset.authMode);
  });
  $("authForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("authName").value.trim();
    const pass = $("authPass").value;
    if (!name) { authErr("请输入用户名"); return; }
    if (name.length < 2) { authErr("用户名至少 2 个字符"); return; }
    if (pass.length < 4) { authErr("密码至少 4 位"); return; }
    if (!flushSave()) { authErr("本地保存失败，请先导出备份"); return; }
    users = loadUsers();
    if (authMode === "register") {
      if (pass !== $("authPass2").value) { authErr("两次输入的密码不一致"); return; }
      if (users.some((u) => u.name.toLowerCase() === name.toLowerCase())) { authErr("用户名已存在"); return; }
      const carry = guestHasData() && $("authCarry").checked;
      const salt = randSalt();
      const hash = await hashPass(pass, salt);
      const user = { id: uid(), name, salt, hash, createdAt: Date.now() };
      const nextState = carry ? normalizeState({ ...JSON.parse(JSON.stringify(state)), name }) : freshState(name);
      if (carry) nextState.name = name;
      else nextState.lang = state.lang;
      const isNewUser = !nextState.onboarded;
      try {
        store.setItem(userStateKey(user.id), JSON.stringify(nextState));
        if (!saveUsers([...users, user])) {
          store.removeItem(userStateKey(user.id));
          authErr("本地保存失败，请先导出备份");
          return;
        }
      } catch { authErr("本地保存失败，请先导出备份"); return; }
      enterAccount(user, nextState, `注册成功，欢迎 ${user.name}`);
      if (isNewUser) openOnboarding();
    } else {
      const user = users.find((u) => u.name.toLowerCase() === name.toLowerCase());
      if (!user) { authErr("用户不存在，请先注册"); return; }
      const hash = await hashPass(pass, user.salt);
      if (hash !== user.hash) { authErr("密码不正确"); return; }
      let saved = null;
      try {
        const raw = store.getItem(userStateKey(user.id));
        if (raw) saved = normalizeState(JSON.parse(raw));
      } catch { /* ignore */ }
      enterAccount(user, saved || freshState(user.name), `已登录，欢迎回来 ${user.name}`);
    }
  });
  $("authGuest").addEventListener("click", () => {
    try { store.setItem(SESSION_KEY, "guest"); } catch { /* ignore */ }
    hideAuth();
    if (!currentUser) {
      if (!flushSave()) return;
      changeOwner();
      refreshAll();
      tick();
      updateAllSegs();
      directory.route();
    }
  });
  $("userBtn").addEventListener("click", () => {
    if (!currentUser) { showAuth(users.length ? "login" : "register"); return; }
    renderAccountUI();
    accountDlg.showModal();
  });
  $("acctClose").addEventListener("click", () => accountDlg.close());
  $("logoutBtn").addEventListener("click", logout);
  $("menuAcctBtn").addEventListener("click", () => {
    menuDlg.close();
    showAuth(users.length ? "login" : "register");
  });
  $("menuLogoutBtn").addEventListener("click", () => {
    menuDlg.close();
    logout();
  });
  function passErr(msg) {
    setText($("passMsg"), msg || "");
  }
  $("changePassBtn").addEventListener("click", () => {
    if (!currentUser) return;
    accountDlg.close();
    $("passForm").reset();
    passErr("");
    translateDOM(passDlg);
    passDlg.showModal();
    $("passCur").focus();
  });
  $("passCancel").addEventListener("click", () => passDlg.close());
  $("passForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentUser) { passDlg.close(); return; }
    const cur = $("passCur").value;
    const np = $("passNew").value;
    if (!cur) { passErr("请输入当前密码"); return; }
    if (np.length < 4) { passErr("密码至少 4 位"); return; }
    if (np !== $("passNew2").value) { passErr("两次输入的密码不一致"); return; }
    const curHash = await hashPass(cur, currentUser.salt);
    if (curHash !== currentUser.hash) { passErr("当前密码不正确"); return; }
    const salt = randSalt();
    const hash = await hashPass(np, salt);
    const updated = { ...currentUser, salt, hash };
    if (!saveUsers(loadUsers().map((user) => user.id === updated.id ? updated : user))) {
      passErr("本地保存失败，请先导出备份");
      return;
    }
    currentUser = updated;
    passDlg.close();
    toast("密码已修改");
  });
  $("deleteAcctBtn").addEventListener("click", () => {
    if (!currentUser) return;
    const name = currentUser.name;
    if (!confirm(TL(`删除账号「${name}」及其所有数据？此操作不可撤销。`))) return;
    const id = currentUser.id;
    if (!saveUsers(loadUsers().filter((u) => u.id !== id))) {
      accountDlg.close();
      toast("本地保存失败，请先导出备份");
      return;
    }
    setSyncToken("");
    try {
      store.removeItem(userStateKey(id));
      store.removeItem(userStateKey(id) + "-active-space");
      store.removeItem(backupKey());
      store.removeItem(SESSION_KEY);
    } catch { /* ignore */ }
    idbDel("wallpaper-" + id);
    switchWorkspace(null);
    showAuth(users.length ? "login" : "register");
    toast("账号已删除");
  });

  /* ══════════ command palette ══════════ */
  const cmdk = $("cmdk");
  const cmdkInput = $("cmdkInput");
  const cmdkList = $("cmdkList");
  let cmdkResults = [];
  let cmdkActive = 0;
  const ACTION_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="5" width="16" height="14" rx="3"/><path d="m8 9.5 2 2-2 2M12.5 13.5H16" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function actionList() {
    return [
      { kind: "action", title: "打开首页", meta: "导航", run: () => go({ type: "home" }) },
      { kind: "action", title: "打开全部网站", meta: "导航", run: () => go({ type: "all" }) },
      { kind: "action", title: "打开待办", meta: "导航", run: () => go({ type: "todos" }) },
      { kind: "action", title: "打开便签", meta: "导航", run: () => go({ type: "notes" }) },
      { kind: "action", title: "打开专注计时", meta: "导航", run: () => go({ type: "pomodoro" }) },
      { kind: "action", title: "打开工具箱", meta: "导航", run: () => go({ type: "toolbox" }) },
      { kind: "action", title: "打开汇率", meta: "导航", run: () => go({ type: "fx" }) },
      { kind: "action", title: "切换深浅色", meta: "外观", run: () => toggleTheme() },
      { kind: "action", title: "自定义首页", meta: "外观", run: openCustomHome },
      { kind: "action", title: "切换紧凑 / 舒适密度", meta: "外观", run: toggleDensity },
      { kind: "action", title: "切换界面透明度", meta: "外观", run: cycleGlass },
      { kind: "action", title: "切换背景", meta: "外观", run: cycleWallpaper },
      { kind: "action", title: "切换编辑模式", meta: "操作", run: () => setEditing(!editing) },
      ...desk.actions(),
      { kind: "action", title: "添加网站", meta: "操作", run: () => openSiteDialog(null, null) },
      { kind: "action", title: "新建分类", meta: "操作", run: () => openCatDialog(null) },
      { kind: "action", title: "导入浏览器书签", meta: "数据", run: importFromBrowser },
      { kind: "action", title: "导出 JSON 备份", meta: "数据", run: exportData },
      ...directory.actions(),
      { kind: "action", title: "合并旧版预设", meta: "数据", run: reloadPreset },
      { kind: "action", title: "整理未分类", meta: "数据", run: tidyUncategorized },
      { kind: "action", title: "下载 Chrome 扩展", meta: "工具", run: openExtGuide },
      { kind: "action", title: "新手引导", meta: "帮助", run: openOnboarding },
      { kind: "action", title: "上传数据到 GitHub", meta: "同步", run: syncPush },
      { kind: "action", title: "从 GitHub 拉取数据", meta: "同步", run: syncPull },
      { kind: "action", title: "刷新天气与汇率", meta: "工具", run: () => { loadWeather(true); loadFx(true); } },
      { kind: "action", title: "打开设置", meta: "操作", run: openMenu },
    ];
  }
  function renderCmdk(qRaw) {
    const q = qRaw.trim().toLowerCase();
    const actions = actionList()
      .filter((a) => {
        if (!q) return true;
        const zh = (a.title + " " + a.meta).toLowerCase();
        const en = `${EN[a.title] || a.title} ${EN[a.meta] || a.meta}`.toLowerCase();
        return matchSite(zh, q) || matchSite(en, q);
      })
      .slice(0, q ? 8 : 6);
    const sites = rankedSites(q, true)
      .slice(0, q ? 14 : 6)
      .map((x) => ({
        kind: "site", title: x.site.title, meta: x.cat.name, url: x.site.url,
        run: () => { recordHit(x.site.url); window.open(x.site.url, "_blank", "noopener"); },
      }));
    // Put exact bookmark matches ahead of actions which merely mention
    // the same site, such as a settings action containing a service name.
    const publicMatches = directory.commandMatches(q,sites);
    const combined = [...sites,...publicMatches];
    const exact = combined.find(row => row.title.toLowerCase() === q || hostOf(row.url).toLowerCase() === q);
    cmdkResults = exact ? [exact, ...actions, ...combined.filter(item => item !== exact)] : [...actions, ...combined];
    cmdkInput.setAttribute("aria-expanded", String(!!cmdkResults.length));
    cmdkInput.removeAttribute("aria-activedescendant");
    if (!cmdkResults.length) {
      cmdkList.innerHTML = '<div class="cmdk-empty" role="status">没有匹配的结果</div>';
      translateDOM(cmdkList);
      return;
    }
    cmdkActive = Math.min(cmdkActive, cmdkResults.length - 1);
    cmdkList.innerHTML = cmdkResults.map((r, i) => {
      const isSite = r.kind === "site" || r.kind === "public";
      const ico = r.logo || (isSite ? faviconHTML(r.url, r.title) : ACTION_ICON);
      return `<div class="cmdk-item" role="option" aria-selected="false" id="cmdk-item-${i}" data-i="${i}">
        <span class="cmdk-icon">${ico}</span>
        <span class="cmdk-name"${isSite ? " data-no-i18n" : ""}>${highlightText(r.title, q)}</span>
        ${isSite ? "" : '<span class="cmdk-kind">动作</span>'}
        <span class="cmdk-meta"${isSite ? " data-no-i18n" : ""}>${esc(r.meta || "")}</span>
      </div>`;
    }).join("");
    translateDOM(cmdkList);
    selectCommand(cmdkActive);
  }
  function selectCommand(index, scroll = true) {
    if (!cmdkResults.length) return;
    const n = cmdkResults.length;
    cmdkActive = (index + n) % n;
    const previous = cmdkList.querySelector(".cmdk-item.active");
    previous?.classList.remove("active");
    previous?.setAttribute("aria-selected","false");
    const current = cmdkList.children[cmdkActive];
    current.classList.add("active");
    current.setAttribute("aria-selected","true");
    cmdkInput.setAttribute("aria-activedescendant", current.id);
    if (scroll) current.scrollIntoView({ block: "nearest" });
  }
  function runCmdk(i) {
    const item = cmdkResults[i];
    if (!item) return;
    cmdk.close();
    item.run();
  }
  function openCmdk(prefill) {
    cmdkInput.value = prefill || "";
    cmdkActive = 0;
    renderCmdk(cmdkInput.value);
    if (!cmdk.open) cmdk.showModal();
    cmdkInput.focus();
    cmdkInput.select();
  }
  cmdkInput.addEventListener("input", () => { cmdkActive = 0; renderCmdk(cmdkInput.value); });
  cmdkInput.addEventListener("keydown", (e) => {
    if (composing(e)) return;
    if (e.key === "ArrowDown") { e.preventDefault(); selectCommand(cmdkActive + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); selectCommand(cmdkActive - 1); }
    else if (e.key === "Enter") { e.preventDefault(); runCmdk(cmdkActive); }
  });
  $("cmdkHelp").addEventListener("click", () => { cmdk.close(); desk.showHelp(); });
  cmdk.addEventListener("close", () => cmdkInput.setAttribute("aria-expanded","false"));
  cmdkList.addEventListener("mousemove", (e) => {
    if (!e.movementX && !e.movementY) return;
    const item = e.target.closest(".cmdk-item");
    if (!item) return;
    const i = Number(item.dataset.i);
    if (i !== cmdkActive) selectCommand(i, false);
  });
  cmdkList.addEventListener("click", (e) => {
    const item = e.target.closest(".cmdk-item");
    if (item) runCmdk(Number(item.dataset.i));
  });

  /* ══════════ global events ══════════ */
  ["menuDlg", "extDlg", "freqDlg", "accountDlg", "passDlg", "groupDlg"].forEach((id) => {
    const d = $(id);
    if (d) d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  });
  document.addEventListener("click", (e) => {
    const groupAdd = e.target.closest("[data-add-cat-group]");
    if (groupAdd) { openCatDialog(null, groupAdd.dataset.addCatGroup); return; }
    const filter = e.target.closest("[data-todo-filter]");
    if (filter) {
      todoFilter = filter.dataset.todoFilter;
      todoLimit = 100;
      renderTodos();
      viewEl.querySelector('[data-todo-filter][aria-pressed=true]')?.focus({preventScroll:true});
      return;
    }
    const viewBtn = e.target.closest('[data-view]');
    if (viewBtn && viewBtn.closest("#sideNav")) {
      const t = viewBtn.dataset.view;
      if (t === "category") go({ type: "category", catId: viewBtn.dataset.cat });
      else go({ type: t });
      return;
    }
    const goBtn = e.target.closest("[data-go]");
    if (goBtn) { go({ type: goBtn.dataset.go }); return; }
    const openA = e.target.closest("[data-open-site]");
    if (openA) {
      const u = openA.dataset.url;
      if (u) recordHit(u);
      if (openA.closest(".nav-result")) {
        sideFilter.value = "";
        sideQuery = "";
        renderSidebar();
      }
      return;
    }
    const actEl = e.target.closest("[data-act]");
    if (actEl) {
      const act = actEl.dataset.act;
      if (act === "toggle-group") {
        const g = actEl.dataset.group;
        const set = new Set(state.sidebarCollapsed || []);
        if (set.has(g)) set.delete(g); else set.add(g);
        state.sidebarCollapsed = [...set];
        save();
        renderSidebar();
        return;
      }
      if (act === "more-shortcuts" || act === "less-shortcuts") {
        const more = act === "more-shortcuts";
        const previous = dock.limit;
        dock.limit = more ? previous + 24 : 8;
        refreshDock();
        const focus = more ? viewEl.querySelectorAll(".freq-main")[previous] : viewEl.querySelector(".dock-pages button");
        focus?.focus({preventScroll:true});
        if (!more) viewScroll.scrollTop = 0;
        return;
      }
      if (act === "unpin-freq") {
        const tile = actEl.closest(".freq-tile");
        if (!tile) return;
        const cat = state.categories.find((c) => c.id === tile.dataset.cat);
        const site = cat && cat.items.find((i) => i.id === tile.dataset.id);
        if (!cat || !site) return;
        if (desk.removeFromActive(site.url)) return;
        desk.change(["categories", "freqOrder", "freqHidden"], () => setFrequent(site, false), TL("已从常用移除"), refreshDock);
        return;
      }
      if (act === "copy-note") {
        copyText(state.note).then(ok => toast(ok ? "已复制" : "复制失败"));
        return;
      }
      if (act === "manage-frequent") { setEditing(!editing); return; }
      if (act === "bookmark-search" || act === "add-site") {
        const capture = searchIntent(searchInput.value.trim()).url;
        const fromSearch = capture && safeUrl(capture);
        openSiteDialog(actEl.dataset.cat || (fromSearch && searchOrigin?.previous.catId), null);
        if (fromSearch) {
          $("fUrl").value = capture;
          $("fTitle").value = hostOf(capture).slice(0, 60);
          $("fTitle").select();
        }
        return;
      }
      if (act === "edit-cat") { openCatDialog(state.categories.find((c) => c.id === actEl.dataset.cat)); return; }
      if (act === "edit-site" || act === "del-site") {
        const tile = actEl.closest(".tile");
        if (!tile) return;
        const catId = tile.dataset.cat;
        const siteId = tile.dataset.id;
        const cat = state.categories.find((c) => c.id === catId);
        if (act === "edit-site") {
          const site = cat && cat.items.find((i) => i.id === siteId);
          if (site) openSiteDialog(catId, site);
        } else if (cat) {
          const site = cat.items.find(i => i.id === siteId);
          if (site) desk.deleteSites([{ cat, site }]);
        }
        return;
      }
      if (act === "clear-completed") { clearCompleted(); return; }
      if (act === "more-todos") {
        const previous = todoLimit;
        todoLimit += 100;
        renderTodos();
        $("todoList").children[previous]?.querySelector(".todo-text")?.focus({preventScroll:true});
        return;
      }
      if (["toggle-todo", "prio-todo", "del-todo", "edit-todo"].includes(act)) {
        const item = actEl.closest(".todo-item");
        if (!item) return;
        const t = state.todos.find((x) => x.id === item.dataset.id);
        if (!t) return;
        if (act === "edit-todo") { editTodo(actEl, t); return; }
        const ticket = desk.begin(["todos"]);
        if (act === "toggle-todo") t.done = !t.done;
        else if (act === "prio-todo") t.priority = (t.priority + 1) % 3;
        else state.todos = state.todos.filter((x) => x.id !== item.dataset.id);
        renderTodos();
        renderSidebar();
        save();
        const message = act === "del-todo" ? TL("已删除")
          : act === "prio-todo" ? (lang === "en" ? "Priority updated" : "已调整优先级")
          : t.done ? (lang === "en" ? "Task completed" : "已完成待办") : (lang === "en" ? "Task reopened" : "已恢复待办");
        desk.remember(ticket, message);
        return;
      }
      if (act === "weather-refresh") { loadWeather(true); return; }
      if (act === "fx-refresh") { fxRates = null; fxError = false; loadFx(true); paintFxState(); return; }
      if (act === "pomo-toggle") { togglePomodoro(); return; }
      if (act === "pomo-reset") { resetPomodoro(); return; }
      if (act === "pomo-switch") { switchPomodoro(); return; }
      if (act === "json-format" || act === "json-minify" || act === "json-copy") {
        const el = $("jsonInput");
        const msg = $("jsonMsg");
        if (!el) return;
        if (act === "json-copy") {
          copyText(el.value).then((ok) => { if (msg) { setText(msg, ok ? "已复制" : "复制失败"); msg.className = "tool-msg " + (ok ? "ok" : "err"); } });
        } else {
          try {
            el.value = act === "json-format" ? JSON.stringify(JSON.parse(el.value), null, 2) : JSON.stringify(JSON.parse(el.value));
            if (msg) { setText(msg, act === "json-format" ? "已格式化" : "已压缩"); msg.className = "tool-msg ok"; }
          } catch {
            if (msg) { setText(msg, "JSON 无效"); msg.className = "tool-msg err"; }
          }
        }
        return;
      }
      if (act === "b64-encode" || act === "b64-decode" || act === "b64-copy") {
        const el = $("b64Input");
        const msg = $("b64Msg");
        if (!el) return;
        if (act === "b64-copy") {
          copyText(el.value).then((ok) => { if (msg) { setText(msg, ok ? "已复制" : "复制失败"); msg.className = "tool-msg " + (ok ? "ok" : "err"); } });
        } else {
          try {
            el.value = act === "b64-encode" ? b64Encode(el.value) : b64Decode(el.value);
            if (msg) { setText(msg, act === "b64-encode" ? "已编码" : "已解码"); msg.className = "tool-msg ok"; }
          } catch {
            if (msg) { setText(msg, "不是有效的 Base64"); msg.className = "tool-msg err"; }
          }
        }
        return;
      }
      if (act === "ts-convert") { tsConvert(); return; }
    }
    if (e.target.closest('[data-act="add-frequent"]')) { openFreqPicker(); return; }
    if (e.target.closest('[data-act="import-browser"]')) { importFromBrowser(); return; }
    const toolBtn = e.target.closest("[data-tool]");
    if (toolBtn) { toolTab(toolBtn.dataset.tool); return; }
    if (e.target.closest("#quickImportBtn") || e.target.closest("#importBmBtn")) { importFromBrowser(); return; }
    if (e.target.closest("#cmdkBtn")) { openCmdk(""); return; }
    if (e.target.closest("#addCatBtn")) { openCatDialog(null); return; }
    if (e.target.closest("#sideAddCat")) {
      const m = $("sideAddMenu");
      if (m && !m.classList.contains("hidden")) hideSideAddMenu();
      else openSideAddMenu(e.target.closest("#sideAddCat"));
      return;
    }
    if (e.target.closest("#editBtn")) { setEditing(!editing); return; }
    if (e.target.closest("#menuBtn")) { setSidebar(false); openMenu(); return; }
  });

  document.addEventListener("submit", (e) => {
    if (e.target.id !== "todoForm") return;
    e.preventDefault();
    const input = e.target.querySelector("input");
    const text = input ? input.value.trim() : "";
    if (!text) return;
    if (todoFilter === "done") todoFilter = "all";
    const ticket = desk.begin(["todos"]);
    state.todos.unshift({ id: uid(), text, done: false, priority: 0 });
    if (input) input.value = "";
    renderTodos();
    renderSidebar();
    save();
    desk.remember(ticket, lang === "en" ? "Task added" : "已添加待办");
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "calcInput") calcEval();
    else if (e.target.id === "note") handleNoteInput(e.target);
  });
  document.addEventListener("keydown", (e) => {
    if (e.target.id === "calcInput" && e.key === "Enter") calcEval();
    else if (e.target.id === "tsInput" && e.key === "Enter") tsConvert();
  });

  document.addEventListener("keydown", (e) => {
    if (authEl && !authEl.hidden) {
      if (!e.isComposing && e.key === "Escape" && !document.querySelector("dialog[open]")) $("authGuest").click();
      return;
    }
    if (e.defaultPrevented || e.isComposing || document.querySelector("dialog[open]:not(#cmdk)")) return;
    const focus = document.activeElement;
    const typing = focus?.matches("textarea, select, input:not([type=checkbox],[type=radio],[type=button])") || focus?.isContentEditable;
    const meta = e.ctrlKey || e.metaKey;
    if (desk.onKey(e, typing)) return;
    if (e.key === "Alt" && !typing && !smallScreen.matches && !cmdk.open && view.type === "home") {
      document.body.classList.add("show-home-keys");
    }
    if (meta && !e.altKey && !e.shiftKey && e.key === "\\" && !smallScreen.matches && !cmdk.open) {
      e.preventDefault();
      toggleNavRail();
      return;
    }
    if (!smallScreen.matches && !typing && !meta && !e.shiftKey && e.altKey &&
        view.type === "home" && !cmdk.open && /^Digit[1-8]$/.test(e.code)) {
      const link = viewEl.querySelectorAll(".freq-main")[Number(e.code.slice(-1)) - 1];
      if (link) { e.preventDefault(); if (!e.repeat) link.click(); }
      return;
    }
    if (meta && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdk.open) { cmdkInput.focus(); cmdkInput.select(); } else openCmdk("");
      return;
    }
    if (meta && e.key.toLowerCase() === "e") { e.preventDefault(); setEditing(!editing); return; }
    if (e.key === "/" && !typing) { e.preventDefault(); setSidebar(false); searchInput.focus(); searchInput.select(); return; }
    if (e.key === "Escape") {
      hideSideAddMenu();
      if (document.activeElement === searchInput) { clearSearch(); searchInput.blur(); }
      if (document.activeElement === sideFilter) { sideFilter.value = ""; sideQuery = ""; renderSidebar(); sideFilter.blur(); }
      document.querySelectorAll("dialog[open]").forEach((d) => d.close());
      setSidebar(false);
    }
  });

  function applyLang() {
    document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
    renderPomo();
    const label = $("langLabel");
    if (label) label.textContent = lang === "en" ? "中" : "EN";
    const lb = $("langBtn");
    if (lb) {
      lb.title = lang === "en" ? "Switch language" : "切换中英文";
      lb.setAttribute("aria-label", lb.title);
    }
    renderEngine();
    applyTheme();
    renderSidebar();
    renderView();
    renderDensitySeg();
    renderGlassSeg();
    renderWallpaperSeg();
    translateDOM(document.body);
    tick();
    if ($("todoList")) renderTodos();
    if ($("weatherBody")) paintWeatherState();
    if ($("fxBody")) paintFxState();
    if (cmdk.open) renderCmdk(cmdkInput.value);
    updateAllSegs();
    renderAccountUI();
    if (authEl && !authEl.hidden) setAuthMode(authMode);
  }
  $("langBtn").addEventListener("click", () => {
    lang = lang === "en" ? "zh" : "en";
    state.lang = lang;
    save();
    applyLang();
  });

  // First-time visitors browse public tools without writing a private profile.
  // Existing users, including visitors with the old preset, keep their home.
  if (!currentUser && INITIAL_SESSION === "guest" && !savedRaw && !store.getItem(KEY + "-visited-home")) {
    view = { type: "explore" };
  }
  $("addCatBtn").classList.add("hidden");
  document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
  document.title = lang === "en" ? "Bento · Tool directory and personal workspace" : "Bento 工具导航与个人工作台 · 书签管理、AI 与效率工具";
  $("langLabel").textContent = lang === "en" ? "中" : "EN";
  $("langBtn").title = lang === "en" ? "Switch language" : "切换中英文";
  $("langBtn").setAttribute("aria-label", $("langBtn").title);
  applyTheme();
  applyDensity();
  applyGlass();
  applyWallpaper();
  renderEngine();
  restorePomo();
  const hadController = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
  renderSidebar();
  renderView();
  updateAllSegs();
  translateDOM(document.body);
  renderAccountUI();
  if (!currentUser && INITIAL_SESSION !== "guest") showAuth(users.length ? "login" : "register");
  else {
    hideAuth();
    directory.route();
  }
  if (currentUser && state.onboarded === false && !document.querySelector("dialog[open]")) setTimeout(() => {
    if (!document.querySelector("dialog[open]")) openOnboarding();
  }, 500);
  /* PWA */
  if (!scope && /^https?:$/.test(location.protocol)) {
    const manifestLink = document.createElement("link");
    manifestLink.rel = "manifest";
    manifestLink.href = "./manifest.json";
    document.head.appendChild(manifestLink);
    if ("serviceWorker" in navigator) {
      const showUpdate = () => {
        const pill = $("updatePill");
        if (!pill || !pill.classList.contains("hidden")) return;
        pill.classList.remove("hidden");
        requestAnimationFrame(() => pill.classList.add("show"));
      };
      $("updatePill").addEventListener("click", () => location.reload());
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").then((reg) => {
          reg.addEventListener("updatefound", () => {
            const nw = reg.installing;
            if (!nw) return;
            nw.addEventListener("statechange", () => {
              if (nw.state === "installed" && navigator.serviceWorker.controller) showUpdate();
            });
          });
        }).catch(() => {});
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (hadController) showUpdate();
        });
      });
    }
  }
})();
