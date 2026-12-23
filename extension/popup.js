const $ = (id) => document.getElementById(id);

function msg(text, cls) {
  const el = $("msg");
  el.textContent = text;
  el.className = "msg" + (cls ? " " + cls : "");
}

function fmtTime(ms) {
  if (!ms) return "";
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

async function refresh() {
  try {
    const res = await chrome.runtime.sendMessage({ type: "GET_STATUS" });
    if (!res || !res.ok) throw new Error("status failed");
    $("total").textContent = res.total;
    $("pending").textContent = res.pending;
    $("synced").textContent = res.synced || 0;
    $("autoSync").checked = !!res.autoSync;
    if (res.lastSync) msg(`上次同步 ${fmtTime(res.lastSync)}`, "ok");
    else if ($("msg").textContent.startsWith("正在")) msg("准备就绪");
  } catch (err) {
    msg("读取状态失败，请刷新扩展", "err");
  }
}

$("autoSync").addEventListener("change", async (e) => {
  const res = await chrome.runtime.sendMessage({ type: "SET_AUTO", enabled: e.target.checked });
  if (res && res.ok) msg(e.target.checked ? "已开启自动捕捉新收藏" : "已关闭自动捕捉新收藏", "ok");
  else msg("设置失败", "err");
});

$("syncAll").addEventListener("click", async () => {
  const btn = $("syncAll");
  btn.disabled = true;
  msg("正在读取书签并发送…");
  try {
    const res = await chrome.runtime.sendMessage({ type: "SYNC_ALL" });
    if (!res || !res.ok) throw new Error("sync failed");
    if (res.delivered) msg(`已导入 ${res.count} 个书签`, "ok");
    else if (res.deferred) msg("请先在 Bento 页面登录或选择游客模式", "err");
    else if (res.opened) msg(`已打开 Bento，页面加载后导入 ${res.total} 个书签`, "ok");
    else msg(`已排队 ${res.queue} 个书签，等待 Bento 页面导入`, "ok");
    await refresh();
  } catch (err) {
    msg("同步失败，请重试", "err");
  } finally {
    btn.disabled = false;
  }
});

$("openBento").addEventListener("click", () => {
  chrome.tabs.create({ url: "https://zsun17696-spec.github.io/Bento/" });
});

refresh();
setInterval(refresh, 2500);
