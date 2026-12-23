(() => {
  const host = location.hostname;
  const isLocal = host === "127.0.0.1" || host === "localhost";
  if (isLocal && location.port !== "8787") return;

  const recent = new Map();

  function normKey(url) {
    return String(url || "").replace(/\/+$/, "").toLowerCase();
  }

  function pageReady() {
    const auth = document.getElementById("authScreen");
    return !auth || auth.hidden;
  }

  function dispatchItems(items) {
    window.dispatchEvent(new CustomEvent("bento-import-bookmarks", { detail: items }));
  }

  function freshItems(items) {
    const now = Date.now();
    const out = [];
    for (const item of items || []) {
      if (!item || !item.url) continue;
      const key = normKey(item.url);
      const last = recent.get(key);
      if (last && now - last < 15000) continue;
      recent.set(key, now);
      out.push(item);
    }
    return out;
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || msg.type !== "BENTO_IMPORT") return;
    if (!pageReady()) {
      sendResponse({ ok: false, deferred: true });
      return;
    }
    const items = msg.items || [];
    const fresh = freshItems(items);
    if (fresh.length) dispatchItems(fresh);
    sendResponse({ ok: true, urls: items.map((i) => i.url), count: fresh.length });
  });

  let pulling = false;
  async function pullPending() {
    if (pulling) return;
    pulling = true;
    try {
      const res = await chrome.runtime.sendMessage({ type: "BENTO_PULL" });
      if (res && Array.isArray(res.items) && res.items.length && pageReady()) {
        const fresh = freshItems(res.items);
        if (fresh.length) dispatchItems(fresh);
        await chrome.runtime.sendMessage({
          type: "BENTO_IMPORTED",
          urls: res.items.map((i) => i.url),
          count: fresh.length,
        });
      }
    } catch { /* extension context invalidated or background asleep */ }
    finally {
      pulling = false;
    }
  }

  setTimeout(pullPending, 400);
  window.addEventListener("load", () => setTimeout(pullPending, 400));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) pullPending();
  });
  setInterval(pullPending, 3000);
})();
