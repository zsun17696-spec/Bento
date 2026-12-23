const BENTO_URL = "https://zsun17696-spec.github.io/Bento/";
const SETTINGS_KEY = "settings";
const PENDING_KEY = "pendingImport";
const META_KEY = "meta";
const ROOT_NAMES = /^(书签栏|Bookmarks bar|Bookmarks Toolbar|其他书签|Other bookmarks|收藏夹栏|收藏夹|移动设备书签|Mobile bookmarks)$/i;
const BENTO_PATTERNS = [
  /^https:\/\/zsun17696-spec\.github\.io\/Bento\//i,
  /^http:\/\/(127\.0\.0\.1|localhost):8787\//i,
];

function normKey(url) {
  return String(url || "").replace(/\/+$/, "").toLowerCase();
}

function flattenTree(nodes, folder, out) {
  for (const node of nodes || []) {
    if (node.url) {
      const url = String(node.url).trim();
      if (/^https?:\/\//i.test(url)) {
        out.push({ title: String(node.title || node.name || url).slice(0, 100), url, folder: folder || "" });
      }
    } else if (Array.isArray(node.children)) {
      const name = String(node.title || node.name || "");
      const nextFolder = !name || ROOT_NAMES.test(name) ? folder : name;
      flattenTree(node.children, nextFolder, out);
    }
  }
  return out;
}

async function readAllBookmarks() {
  const tree = await chrome.bookmarks.getTree();
  const flat = flattenTree(tree, "", []);
  const seen = new Set();
  const out = [];
  for (const item of flat) {
    const key = normKey(item.url);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

function mergeItems(a, b) {
  const seen = new Set();
  const out = [];
  for (const item of [...a, ...b]) {
    if (!item || !item.url) continue;
    const key = normKey(item.url);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

async function getState() {
  const data = await chrome.storage.local.get([SETTINGS_KEY, PENDING_KEY, META_KEY]);
  return {
    settings: { autoSync: true, ...(data[SETTINGS_KEY] || {}) },
    pending: Array.isArray(data[PENDING_KEY]) ? data[PENDING_KEY] : [],
    meta: { lastSync: 0, synced: 0, ...(data[META_KEY] || {}) },
  };
}

async function setPending(pending) {
  await chrome.storage.local.set({ [PENDING_KEY]: pending });
  await updateBadge(pending.length);
}

async function updateBadge(n) {
  try {
    await chrome.action.setBadgeText({ text: n ? String(n) : "" });
    await chrome.action.setBadgeBackgroundColor({ color: "#5b5bd6" });
  } catch { /* ignore */ }
}

async function findBentoTabs() {
  const tabs = await chrome.tabs.query({});
  return tabs.filter((t) => t.id && t.url && BENTO_PATTERNS.some((re) => re.test(t.url)));
}

async function tryDeliverPending() {
  const st = await getState();
  const pending = st.pending;
  if (!pending.length) return { ok: true, delivered: false, count: 0 };
  const tabs = await findBentoTabs();
  tabs.sort((a, b) => Number(b.active) - Number(a.active));
  for (const tab of tabs) {
    try {
      const res = await chrome.tabs.sendMessage(tab.id, { type: "BENTO_IMPORT", items: pending });
      if (res && res.ok) {
        const keys = new Set((res.urls || []).map(normKey));
        const st2 = await getState();
        const remaining = st2.pending.filter((it) => !keys.has(normKey(it.url)));
        await setPending(remaining);
        await chrome.storage.local.set({
          [META_KEY]: {
            ...st2.meta,
            lastSync: Date.now(),
            synced: (st2.meta.synced || 0) + (Number(res.count) || 0),
          },
        });
        return { ok: true, delivered: true, count: Number(res.count) || 0, tabId: tab.id };
      }
      if (res && res.deferred) return { ok: false, deferred: true, reason: "auth", tabId: tab.id };
    } catch { /* tab has no content script yet */ }
  }
  return { ok: false, delivered: false, reason: "no-tab" };
}

async function syncAll() {
  const items = await readAllBookmarks();
  const st = await getState();
  const pending = mergeItems(st.pending, items);
  await setPending(pending);
  const tabs = await findBentoTabs();
  let opened = false;
  if (!tabs.length) {
    await chrome.tabs.create({ url: BENTO_URL, active: true });
    opened = true;
  } else {
    try { await chrome.tabs.update(tabs[0].id, { active: true }); } catch { /* ignore */ }
  }
  const res = await tryDeliverPending();
  return {
    ok: true,
    total: items.length,
    queue: pending.length,
    delivered: !!res.delivered,
    count: res.count || 0,
    deferred: !!res.deferred,
    opened,
  };
}

async function handleMessage(msg) {
  switch (msg && msg.type) {
    case "GET_STATUS": {
      const [items, st] = await Promise.all([readAllBookmarks(), getState()]);
      return {
        ok: true,
        autoSync: st.settings.autoSync,
        pending: st.pending.length,
        total: items.length,
        lastSync: st.meta.lastSync || 0,
        synced: st.meta.synced || 0,
      };
    }
    case "SET_AUTO": {
      const st = await getState();
      st.settings.autoSync = !!msg.enabled;
      await chrome.storage.local.set({ [SETTINGS_KEY]: st.settings });
      return { ok: true, autoSync: st.settings.autoSync };
    }
    case "SYNC_ALL":
      return syncAll();
    case "BENTO_PULL": {
      const st = await getState();
      return { ok: true, items: st.pending, autoSync: st.settings.autoSync };
    }
    case "BENTO_IMPORTED": {
      const st = await getState();
      const keys = new Set((msg.urls || []).map(normKey));
      const remaining = st.pending.filter((it) => !keys.has(normKey(it.url)));
      await setPending(remaining);
      await chrome.storage.local.set({
        [META_KEY]: {
          ...st.meta,
          lastSync: Date.now(),
          synced: (st.meta.synced || 0) + (Number(msg.count) || 0),
        },
      });
      return { ok: true, pending: remaining.length };
    }
    default:
      return { ok: false, error: "unknown message" };
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  handleMessage(msg, sender)
    .then(sendResponse)
    .catch((err) => sendResponse({ ok: false, error: String((err && err.message) || err) }));
  return true;
});

chrome.bookmarks.onCreated.addListener(async (id, bookmark) => {
  if (!bookmark || !bookmark.url || !/^https?:\/\//i.test(bookmark.url)) return;
  try {
    const st = await getState();
    if (!st.settings.autoSync) return;
    let folder = "";
    if (bookmark.parentId) {
      try {
        const parents = await chrome.bookmarks.get(bookmark.parentId);
        const parent = parents && parents[0];
        if (parent && parent.title && !ROOT_NAMES.test(parent.title)) folder = parent.title;
      } catch { /* ignore */ }
    }
    const item = {
      title: String(bookmark.title || bookmark.url).slice(0, 100),
      url: bookmark.url,
      folder,
    };
    const next = mergeItems(st.pending, [item]);
    await setPending(next);
    await tryDeliverPending();
  } catch { /* ignore */ }
});

getState().then((st) => updateBadge(st.pending.length)).catch(() => {});
