/**
 * Export one Chrome profile as a local-only Bento import.
 * Run with: node scripts/sync-chrome-bookmarks.mjs [--profile "Profile 1"]
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const project = fs.realpathSync(fileURLToPath(new URL("../", import.meta.url)));
const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== "--profile" || !/^(?:Default|Profile \d+)$/.test(args[1]))) {
  throw new Error('请使用 --profile Default 或 --profile "Profile 1"。');
}
const home = os.homedir();
const profiles = process.platform === "win32"
  ? path.join(home, "AppData", "Local", "Google", "Chrome", "User Data")
  : process.platform === "darwin"
    ? path.join(home, "Library", "Application Support", "Google", "Chrome")
    : path.join(home, ".config", "google-chrome");
const src = path.join(profiles, args[1] || "Default", "Bookmarks");
if (!fs.existsSync(src)) throw new Error("未找到该 Chrome 配置的书签。");
const raw = JSON.parse(fs.readFileSync(src, "utf8"));
const seen = new Set();
const groups = new Map();
function visit(node, folder = "") {
  for (const item of node?.children || []) {
    if (item.type === "folder") {
      visit(item, item.name || folder);
      continue;
    }
    if (item.type !== "url" || !URL.canParse(item.url)) continue;
    const url = new URL(item.url);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) continue;
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_.*|gclid|fbclid|msclkid|token|access_token|userid|sessionid)$/i.test(key)) {
        url.searchParams.delete(key);
      }
    }
    if (seen.has(url.href)) continue;
    seen.add(url.href);
    const name = folder || "导入";
    if (!groups.has(name)) groups.set(name, { id: "group-" + groups.size, name, items: [] });
    groups.get(name).items.push({ id: "site-" + seen.size, title: item.name || url.hostname, url: url.href });
  }
}
for (const root of Object.values(raw.roots || {})) visit(root);
if (!seen.size) throw new Error("没有可导入的网页书签。");

// Resolve the directory before accepting it, including Windows junctions.
// The backup must never be created in the public site's working tree.
const parent = path.join(home, "Bento-backups");
fs.mkdirSync(parent, {recursive:true, mode:0o700});
const realParent = fs.realpathSync(parent);
const relative = path.relative(project, realParent);
if (!path.isAbsolute(relative) && relative.split(path.sep)[0] !== "..") {
  throw new Error("备份目录位于网站内，已停止导出。");
}
const dest = fs.mkdtempSync(path.join(realParent, "local-"));
const output = path.join(dest, "bento-bookmarks.json");
const backup = {version:1, exportedAt:new Date().toISOString(), categories:[...groups.values()]};
fs.writeFileSync(output, JSON.stringify(backup, null, 2), {mode:0o600, flag:"wx"});
console.log(`已在本机导出 ${seen.size} 个网站。请在 Bento 中选择「导入书签」。请勿将此文件公开。`);
console.log(output);
