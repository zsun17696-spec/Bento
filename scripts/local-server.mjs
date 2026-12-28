/**
 * 本地工具台服务：
 * - 托管站点（http://127.0.0.1:8787/）
 * - GET /api/chrome-bookmarks 读取本机 Chrome 各配置的书签，供页面「导入书签」一键扫描
 * 用法：双击 start-local.cmd 或 node scripts/local-server.mjs [--no-open] [--port 8787]
 */
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exec } from "node:child_process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const portIdx = args.indexOf("--port");
const PORT = Number(portIdx >= 0 ? args[portIdx + 1] : process.env.PORT || 8787);
const NO_OPEN = args.includes("--no-open");
const URL_BASE = `http://127.0.0.1:${PORT}`;
const localOrigins = new Set([URL_BASE, `http://localhost:${PORT}`]);
const allowedOrigins = new Set([...localOrigins, "https://zsun17696-spec.github.io"]);
// A checkout may also contain backups, reports, an archive and Git objects.
// Only serve resources actually used by the site or the public catalog editor.
const publicFiles = new Set([
  "index.html", "app.js", "styles.css", "sw.js", "manifest.json", "sitemap.xml",
  "desk-model.js", "desk.js", "desk.css", "catalog.js", "directory.js", "directory.css",
  "transfer.js", "fonts/Inter-latin.woff2", "bento-extension.zip",
  "icons/icon-192.png", "icons/icon-512.png", "icons/bento-social.png",
  "explore/index.html", "explore/catalog.css", "scripts/catalog-editor.html"
]);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".xml": "application/xml; charset=utf-8",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".zip": "application/zip",
};

function chromeUserDataDir() {
  if (process.platform === "win32") return path.join(os.homedir(), "AppData", "Local", "Google", "Chrome", "User Data");
  if (process.platform === "darwin") return path.join(os.homedir(), "Library", "Application Support", "Google", "Chrome");
  return path.join(os.homedir(), ".config", "google-chrome");
}

function readChromeBookmarks() {
  const base = chromeUserDataDir();
  const items = [];
  const profiles = [];
  const seen = new Set();
  if (!fs.existsSync(base)) return { profiles, items, error: "Chrome user data not found" };
  let dirs = [];
  try {
    dirs = fs.readdirSync(base).filter((n) => n === "Default" || /^Profile \d+$/.test(n));
  } catch {
    return { profiles, items, error: "Cannot read Chrome user data" };
  }
  dirs.sort((a, b) => (a === "Default" ? -1 : b === "Default" ? 1 : a.localeCompare(b)));
  for (const name of dirs) {
    const file = path.join(base, name, "Bookmarks");
    if (!fs.existsSync(file)) continue;
    let data;
    try {
      data = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      continue;
    }
    profiles.push(name);
    const roots = data && data.roots;
    if (!roots) continue;
    const walk = (node, folder) => {
      for (const c of node.children || []) {
        if (c.type === "folder") walk(c, c.name || folder);
        else if (c.type === "url" && typeof c.url === "string") {
          const url = c.url.trim();
          if (!/^https?:\/\//i.test(url)) continue;
          if (seen.has(url)) continue;
          seen.add(url);
          items.push({ title: String(c.name || url).slice(0, 120), url, folder: folder || "" });
        }
      }
    };
    for (const key of Object.keys(roots)) {
      const root = roots[key];
      if (root && Array.isArray(root.children)) walk({ children: root.children }, "");
    }
  }
  return { profiles, items };
}

function corsHeaders(req) {
  const origin = req.headers.origin;
  const h = {
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Access-Control-Allow-Private-Network": "true",
    Vary: "Origin",
  };
  if (origin && allowedOrigins.has(origin)) h["Access-Control-Allow-Origin"] = origin;
  return h;
}

function sendJson(req, res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...corsHeaders(req),
  });
  res.end(data);
}

const server = http.createServer((req, res) => {
  if (!localOrigins.has("http://" + req.headers.host)) {
    res.writeHead(403).end();
    return;
  }
  const u = new URL(req.url, URL_BASE);
  if (u.pathname === "/api/chrome-bookmarks") {
    const origin = req.headers.origin;
    if ((origin && !allowedOrigins.has(origin)) ||
        (!origin && req.headers["sec-fetch-site"] !== "same-origin")) {
      res.writeHead(403, {"Cache-Control":"no-store"}).end();
      return;
    }
    if (req.method === "OPTIONS") {
      res.writeHead(204, corsHeaders(req));
      res.end();
      return;
    }
    if (req.method !== "GET") {
      sendJson(req, res, 405, { error: "method not allowed" });
      return;
    }
    try {
      const result = readChromeBookmarks();
      sendJson(req, res, 200, { ok: true, ...result, count: result.items.length });
    } catch {
      sendJson(req, res, 500, { ok: false, error: "Could not read local bookmarks" });
    }
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(u.pathname);
  } catch {
    res.writeHead(400);
    res.end();
    return;
  }
  if (pathname.endsWith("/")) pathname += "index.html";
  const relative = pathname.slice(1);
  if (!publicFiles.has(relative) && !/^explore\/[a-z0-9-]+\/index\.html$/.test(relative)) {
    res.writeHead(404).end();
    return;
  }
  const file = path.resolve(path.join(ROOT, pathname));
  if (!file.startsWith(ROOT + path.sep) && file !== ROOT) {
    res.writeHead(403);
    res.end("forbidden");
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(data);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Bento 本地工具台已启动: ${URL_BASE}/`);
  console.log("导入书签按钮会直接扫描本机 Chrome 书签；关闭此窗口即停止服务。");
  if (!NO_OPEN && process.platform === "win32") {
    exec(`start "" "${URL_BASE}/"`);
  }
});
