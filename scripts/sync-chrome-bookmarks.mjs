/**
 * 把 Chrome 书签整理成 Bento 可用的数据文件。
 * 用法：node scripts/sync-chrome-bookmarks.mjs [--profile Default]
 * 输出：bookmarks.js 和 bento-bookmarks.json（位于项目根目录）
 * 生成后刷新站点，在 设置 → 重新导入书签预设 即可增量合并。
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_JSON = path.join(OUT_DIR, "bento-bookmarks.json");
const OUT_REPORT = path.join(OUT_DIR, "scripts", "bookmarks-report.txt");
const profileIdx = process.argv.indexOf("--profile");
const profile = profileIdx > 0 ? process.argv[profileIdx + 1] : "Default";
const BOOKMARKS = path.join(os.homedir(), "AppData", "Local", "Google", "Chrome", "User Data", profile, "Bookmarks");

const raw = JSON.parse(fs.readFileSync(BOOKMARKS, "utf8"));
const flat = [];
(function walk(node) {
  for (const c of node.children || []) {
    if (c.type === "folder") walk(c);
    else if (c.type === "url") flat.push({ name: c.name, url: c.url });
  }
})(raw.roots.bookmark_bar);
(function walkOther(node) {
  for (const c of node.children || []) {
    if (c.type === "folder") walkOther(c);
    else if (c.type === "url") flat.push({ name: c.name, url: c.url });
  }
})(raw.roots.other);

const TRACKING = new Set([
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id",
  "gclid", "gbraid", "gad_source", "gad_campaignid", "gad_sourceid", "wbraid",
  "bd_vid", "clickid", "msclkid", "yclid", "fbclid", "spm", "scm", "pvid",
  "channel", "keyword", "matchtype", "planid", "unitid", "creative", "keywordid", "equipment_type", "userid", "longtail",
  "cid", "ac", "ls", "lk", "pli", "showQuickFrame", "new", "icon_type",
  "spm_id_from", "vd_source", "from_source", "token", "userId", "client", "sourceType", "org_id",
]);

function normalizeUrl(input) {
  try {
    const u = new URL(input);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (/^(127\.0\.0\.1|localhost)$/i.test(u.hostname)) return null;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)) return null;
    for (const key of [...u.searchParams.keys()]) {
      if (TRACKING.has(key) || /^utm_/i.test(key)) u.searchParams.delete(key);
    }
    u.hash = u.hash.replace(/#+$/, "");
    if (!u.pathname) u.pathname = "/";
    return u.toString();
  } catch {
    return null;
  }
}

const SKIP = [
  /^file:/i,
  /127\.0\.0\.1/i,
  /^https?:\/\/103\.26\.8\.236/i,
  /www\.aliyun\.com\/activity/i,
  /qoder\.cn\/pricing/i,
  /qoder\.com\/account\/plan/i,
  /huggingface\.co\/welcome/i,
  /huggingface\.co\/Sentinel7/i,
  /teamorouter\.cn\/\?org_id/i,
];

// 按域名/路径规则归类 [匹配片段, 分类, 显示名称]
const RULES = [
  ["pinia.vuejs.org", "前端 · 文档", "Pinia"],
  ["vuejs.org", "前端 · 文档", "Vue 3 文档"],
  ["element-plus.org", "前端 · 文档", "Element Plus"],
  ["axios-http.cn", "前端 · 文档", "Axios 文档"],
  ["vitejs.dev", "前端 · 文档", "Vite 配置"],
  ["echarts.apache.org", "前端 · 文档", "ECharts"],
  ["prazdevs.github.io", "前端 · 文档", "Pinia 持久化"],
  ["reactbits.dev", "前端 · 文档", "React Bits"],

  ["mvnrepository.com", "后端 · 工具", "Maven 仓库"],
  ["github.com/alibaba", "后端 · 工具", "Spring Cloud Alibaba"],
  ["quanxiaoha.com", "后端 · 工具", "IDEA 激活教程"],
  ["gitee.com", "后端 · 工具", "Gitee"],
  ["rust-lang.org", "后端 · 工具", "Rust 语言"],
  ["learn.microsoft.com", "后端 · 工具", "WSL 容器"],
  ["1ms.run", "后端 · 工具", "毫秒镜像"],
  ["gh-proxy.com", "后端 · 工具", "GitHub 加速"],
  ["ollama.com", "后端 · 工具", "Ollama 设置"],

  ["platform.deepseek.com", "AI 官方平台", "DeepSeek 开放平台"],
  ["api-docs.deepseek.com", "AI 官方平台", "DeepSeek API 文档"],
  ["platform.openai.com", "AI 官方平台", "OpenAI 平台"],
  ["platform.xiaomimimo.com", "AI 官方平台", "小米 MiMo"],
  ["platform.qianwenai.com", "AI 官方平台", "千问 AI 平台"],
  ["huggingface.co", "AI 官方平台", "Hugging Face"],

  ["openrouter.ai", "API 聚合 · 中转", "OpenRouter"],
  ["cloud.siliconflow.cn", "API 聚合 · 中转", "硅基流动"],
  ["teamorouter.com", "API 聚合 · 中转", "TeamoRouter"],
  ["teamorouter.cn", "API 聚合 · 中转", "TeamoRouter 控制台"],
  ["quickrouter.ai", "API 聚合 · 中转", "QuickRouter"],
  ["api.foo", "API 聚合 · 中转", "api.foo"],
  ["modelgo.ai", "API 聚合 · 中转", "ModelGo"],
  ["tavily.com", "API 聚合 · 中转", "Tavily"],
  ["agnes-ai.com", "API 聚合 · 中转", "Agnes AI"],

  ["chat.deepseek.com", "AI 对话", "DeepSeek 对话"],
  ["gemini.google.com", "AI 对话", "Gemini"],
  ["stepfun.com", "AI 对话", "阶跃星辰"],

  ["qwen.ai", "AI 评测 · 资讯", "Qwen4-Max 发布"],
  ["modeldial.com", "AI 评测 · 资讯", "ModelDial 编程榜"],
  ["artificialanalysis.ai", "AI 评测 · 资讯", "AI 模型排行榜"],
  ["aihot.news", "AI 评测 · 资讯", "AI HOT 资讯"],
  ["aigc.izzi.cn", "AI 评测 · 资讯", "AI 智能体榜"],
  ["openclaw.ai", "AI 评测 · 资讯", "OpenClaw 博客"],
  ["pathunfold.com", "AI 评测 · 资讯", "用 AI 发电社群"],

  ["qoder.cn", "AI 编程", "Qoder 用量"],
  ["workbuddy.cn", "AI 编程", "WorkBuddy"],
  ["codebuddy.cn", "AI 编程", "CodeBuddy"],
  ["commandcode.ai", "AI 编程", "Command Code 用量"],
  ["calicat.cn", "AI 编程", "Calicat"],
  ["petdex.dev", "AI 编程", "Petdex"],
  ["ccswitch.io", "AI 编程", "CC Switch"],
  ["goal.rpcx.io", "AI 编程", "Goal Workflow"],

  ["payprm.com", "AI 充值 · 会员", "PAYPRM 代充"],
  ["priceai.cc", "AI 充值 · 会员", "ChatGPT 代充比价"],
  ["shuita.xyz", "AI 充值 · 会员", "水獭拼车"],
  ["haoyue.ai", "AI 充值 · 会员", "皓月 AI 充值"],
  ["shop.zynexus.top", "AI 充值 · 会员", "Zynexus 商城"],
  ["lanhuai.top", "AI 充值 · 会员", "蓝狐 AI 充值"],
  ["zyycc.xyz", "AI 充值 · 会员", "AI 卡密商城"],
  ["16688.com.cn", "AI 充值 · 会员", "欧一 16688"],
  ["shenqi92.live", "AI 充值 · 会员", "Ultra 20X 拼车"],
  ["nikoers.com", "AI 充值 · 会员", "NikoCard"],

  ["wzyp.cn/shop/TRA2MUHI", "AI 小店 · 账号", "链动小铺 · 商家店"],
  ["wzyp.cn/shop/NikoAI", "AI 小店 · 账号", "链动小铺 · NikoAI"],
  ["wzyp.cn", "AI 小店 · 账号", "链动小铺"],
  ["zzaibox.cn/item/1039", "AI 小店 · 账号", "Gemini Pro 代开通"],
  ["zzaibox.cn", "AI 小店 · 账号", "赵赵 AI 小窝"],
  ["smsbee.cc", "AI 小店 · 账号", "AI 登录自助"],
  ["code.shoestravel.xin", "AI 小店 · 账号", "TravelToken 密钥"],
  ["batch.1key.me", "AI 小店 · 账号", "1key 批量注册"],

  ["yuncping.com", "机场 · 代理", "机场排行"],
  ["ipfoxy.net", "机场 · 代理", "IPFoxy"],
  ["andycloud.cc", "机场 · 代理", "AnDy Cloud"],
  ["huarun.win", "机场 · 代理", "华润 · 代理商店"],
  ["thordata.com", "机场 · 代理", "Thordata 代理"],
  ["yiduocloud.com", "机场 · 代理", "一朵云"],
  ["xn--4kqk567ddjrx7n.com", "机场 · 代理", "二猫云机场"],
  ["paofu.cloud", "机场 · 代理", "泡芙云"],
  ["xn--mes358aby2apfg.com", "机场 · 代理", "赔钱机场"],

  ["ip.net.coffee", "网络 · 云服务", "IP 查询"],
  ["tailscale.com", "网络 · 云服务", "Tailscale"],
  ["ippure.com", "网络 · 云服务", "IPPure 检测"],
  ["speedtest.net", "网络 · 云服务", "Speedtest"],
  ["ecs.console.aliyun.com", "网络 · 云服务", "阿里云 ECS"],
  ["autodl.com", "网络 · 云服务", "AutoDL 算力"],
  ["botcf.com", "网络 · 云服务", "Bot Compute Fabric"],

  ["weread.qq.com", "学习", "微信读书"],
  ["leonwang.cc", "学习", "雅思核心词汇"],
  ["ai.codenice.cn", "学习", "青戈 AI 小栈"],
  ["deeplearning.ai", "学习", "MCP 课程"],
  ["my.feishu.cn", "学习", "DeepSeek 接入 QQ"],
  ["linux.do", "学习", "LINUX DO"],

  ["podcasts.apple.com", "影音", "Apple 播客"],
  ["youtube.com", "影音", "YouTube"],
  ["kanju3.ai", "影音", "看剧 AI"],
  ["bilibili.com/video", "影音", "B站 · Agent 技术演进"],
  ["bilibili.com/opus", "影音", "B站 · AI 学习路线"],

  ["pixso.cn", "设计", "Pixso"],
  ["stitch.withgoogle.com/projects", "设计", "Stitch 项目"],
  ["stitch.withgoogle.com", "设计", "Stitch"],

  ["mail.google.com", "常用", "Gmail"],
  ["mp.weixin.qq.com", "常用", "微信小程序后台"],
];

const CATEGORY_ORDER = [
  "AI 对话", "AI 官方平台", "API 聚合 · 中转", "AI 编程", "AI 评测 · 资讯",
  "AI 充值 · 会员", "AI 小店 · 账号", "机场 · 代理",
  "前端 · 文档", "后端 · 工具", "网络 · 云服务",
  "学习", "影音", "设计", "常用",
];

const groups = new Map();
for (const c of CATEGORY_ORDER) groups.set(c, []);
const skipped = [];
const seen = new Map();

for (const item of flat) {
  const url0 = String(item.url || "");
  if (SKIP.some((re) => re.test(url0))) { skipped.push({ ...item, why: "skip-rule" }); continue; }
  const url = normalizeUrl(url0);
  if (!url) { skipped.push({ ...item, why: "invalid-url" }); continue; }
  const u = new URL(url);
  const matchTarget = (u.hostname + u.pathname).toLowerCase();
  const rule = RULES.find(([needle]) => matchTarget.includes(needle.toLowerCase()));
  if (!rule) { skipped.push({ ...item, why: "no-rule" }); continue; }
  const key = (u.hostname + u.pathname).toLowerCase().replace(/\/+$/, "");
  if (seen.has(key)) { skipped.push({ ...item, why: "duplicate of " + seen.get(key) }); continue; }
  seen.set(key, url);
  groups.get(rule[1]).push({ title: rule[2], url });
}

const categories = CATEGORY_ORDER.map((name, i) => ({
  id: "bm-" + i,
  name,
  items: groups.get(name).map((it, j) => ({ id: `bm-${i}-${j}`, title: it.title, url: it.url })),
})).filter((c) => c.items.length);

const state = {
  version: 1,
  theme: null,
  engine: "bing",
  name: "liam",
  city: "北京",
  note: "",
  categories,
  todos: [],
  hits: {},
  exportedAt: new Date().toISOString(),
};

fs.writeFileSync(OUT_JSON, JSON.stringify(state, null, 2), "utf8");
const preset = { version: new Date().toISOString().slice(0, 10), categories: state.categories };
fs.writeFileSync(
  path.join(OUT_DIR, "bookmarks.js"),
  `/* 由 Chrome 书签整理生成 ${new Date().toISOString()} */\nwindow.BENTO_PRESET = ${JSON.stringify(preset)};\n`,
  "utf8"
);

const lines = [];
lines.push(`原始书签: ${flat.length}`);
lines.push(`保留: ${categories.reduce((n, c) => n + c.items.length, 0)}`);
lines.push(`跳过: ${skipped.length}`);
lines.push("");
for (const c of categories) {
  lines.push(`## ${c.name} (${c.items.length})`);
  for (const i of c.items) lines.push(`  ${i.title}  —  ${i.url}`);
  lines.push("");
}
lines.push("## 跳过明细");
for (const s of skipped) lines.push(`  [${s.why}] ${s.name} — ${s.url}`);
fs.writeFileSync(OUT_REPORT, lines.join("\n"), "utf8");

console.log(lines.slice(0, 3).join("\n"));
console.log("json:", OUT_JSON);
console.log("report:", OUT_REPORT);
