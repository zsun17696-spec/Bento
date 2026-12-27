// Generate static, crawlable pages from the public directory only.
// Usage: node scripts/build-catalog.mjs [--check | --apply path-to-catalog-update.json]
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { strict as assert } from "node:assert";
import catalog from "../catalog.js";

const { categories, tools, featured, templates, origin } = catalog;
const root = fileURLToPath(new URL("../",import.meta.url));
const check = process.argv.includes("--check");
const read = path => readFileSync(join(root,path),"utf8").replace(/\r\n/g,"\n");
const escape = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const write = (path,text) => {
  const file = join(root,path);
  if (existsSync(file) && read(path) === text) return;
  if (check) throw new Error("Out of date: " + path + ". Run node scripts/build-catalog.mjs");
  mkdirSync(dirname(file),{recursive:true});
  writeFileSync(file,text);
};
// The local editor exports JSON. A download is inert until the owner applies
// it locally. Reject stale snapshots before modifying any tracked file.
const apply = process.argv[2] === "--apply";
let original;
if (apply) {
  assert.ok(!check && process.argv[3], "Choose the JSON file from the local catalog editor.");
  const update = JSON.parse(readFileSync(process.argv[3],"utf8").replace(/^\uFEFF/,""));
  assert.equal(update?.type,"bento.catalog.v1","Not a public catalog update.");
  assert.ok(JSON.stringify(update.base) === JSON.stringify({tools,featured}),
    "The catalog has changed since this draft. Reload the editor and review the new entries.");
  assert.ok(Array.isArray(update.tools) && update.tools.length && Array.isArray(update.featured));
  original = read("catalog.js");
  const clean = update.tools.map(({id,category,name,url,mark,color,description,en}) =>
    ({id,category,name,url,mark,color,description,en}));
  tools.splice(0,tools.length, ...clean);
  featured.splice(0,featured.length,...update.featured);
}
function ids(rows) {
  const values = rows.map(row => row.id);
  assert.ok(values.every(id => typeof id==="string" && /^[a-z0-9-]{1,64}$/.test(id)), "Use short lowercase IDs");
  assert.equal(values.length,new Set(values).size,"Duplicate ID");
  return new Set(values);
}
const groupIDs = ids(categories);
const toolIDs = ids(tools);
ids(templates);
const urls = new Set();
for (const t of tools) {
  assert.ok([t.name,t.mark,t.description,t.en,t.color,t.url].every(s => typeof s==="string" && s.trim().length &&
      !/[\u0000-\u001f\u007f]/.test(s)) && groupIDs.has(t.category), "Invalid tool: " + t.id);
  assert.ok(t.name.length <= 60 && t.mark.length <= 4 && t.description.length <= 100 && t.en.length <= 160, "Text too long: " + t.id);
  assert.match(t.color,/^#[a-f0-9]{6}$/i);
  const u = new URL(t.url);
  assert.ok(u.protocol === "https:" && !u.username && !u.password && !u.search && !u.hash &&
    u.hostname.includes(".") && !/^[\d.]+$|\.(?:internal|localhost|local)\.?$/.test(u.hostname),
    "Use a public HTTPS link without credentials or tracking parameters: " + t.id);
  assert.ok(!urls.has(u.href), "Duplicate URL: " + t.id);
  urls.add(u.href);
}
assert.equal(featured.length,new Set(featured).size,"Duplicate featured tool");
for (const id of featured) assert.ok(toolIDs.has(id), id);
for (const t of templates) {
  assert.ok(t.tools.length && groupIDs.has(t.category) && t.tools.every(id => toolIDs.has(id)), t.id);
  assert.equal(new Set(t.tools).size, t.tools.length);
  assert.deepEqual([...t.layout].sort(), ["hero","notes","recent","todo","weather"]);
}
if (apply) {
  // Only update the two editable arrays. The templates, site URL and
  // category definitions always come from the local checkout.
  const start = original.indexOf("  tools: [\n");
  const end = original.indexOf("  templates: [\n", start);
  assert.ok(start >= 0 && end > start,"Cannot identify the editable part of catalog.js.");
  const body = tools.map(t => "    " + JSON.stringify(t)).join(",\n");
  const replacement = "  tools: [\n" + body + "\n  ],\n  featured: " + JSON.stringify(featured) + ",\n";
  const backup = "_archive/catalog-" + Date.now() + ".js";
  write(backup,original);
  write("catalog.js",original.slice(0,start) + replacement + original.slice(end));
  console.log("Previous local catalog saved in " + backup);
}
const sitemap = [origin];
function directoryPage(category) {
  const subset = category ? tools.filter(t => t.category === category.id) : tools;
  const base = category ? "../../" : "../";
  const path = "explore/" + (category ? category.id + "/" : "");
  const url = new URL(path, origin).href;
  const label = category ? category.name + "工具" : "精选工具目录";
  const description = (category?.intro || "发现 AI、办公、开发、设计和学习网站。") +
    "在 Bento 浏览 " + subset.length + " 个工具，选择喜欢的网站加入个人工作台。";
  const title = category ? label + "导航 · Bento" : "Bento 精选工具目录 · AI、办公、开发、设计与学习";
  const template = templates.find(t => t.category === category?.id);
  const structured = {
    "@context":"https://schema.org","@type":"CollectionPage",url,name:title,description,inLanguage:"zh-CN",
    mainEntity:{"@type":"ItemList",numberOfItems:subset.length,
      itemListElement:subset.map((item,i)=>({"@type":"ListItem",position:i+1,name:item.name,url:item.url}))}
  };
  const nav = [{id:"",name:"全部工具"}, ...categories].map(c =>
    `<a href="${base}explore/${c.id ? c.id + "/" : ""}"${(category?.id || "") === c.id ? ' aria-current="page"' : ""}>${escape(c.name)}</a>`
  ).join("\n");
  const sections = (category ? [category] : categories).map(group => {
    const cards = subset.filter(t => t.category === group.id);
    return `<section>
  <h2><a href="${base}explore/${group.id}/">${escape(group.name)} <span>${cards.length} 个工具</span></a></h2>
  <ul>${cards.map(t => `<li>
    <a class="tool" href="${escape(t.url)}" rel="noopener noreferrer" target="_blank"><span class="mark" aria-hidden="true" style="background:${t.color}">${escape(t.mark)}</span>
      <span><b>${escape(t.name)}</b><small>${escape(new URL(t.url).hostname.replace(/^www\./,""))}</small></span></a>
    <p>${escape(t.description)}</p>
    <a class="save" href="${base}#tool=${t.id}" aria-label="收藏 ${escape(t.name)} 到 Bento">＋ 加入我的收藏</a>
  </li>`).join("\n")}</ul>
</section>`;
  }).join("\n");
  const html = `<!doctype html>
<!-- Generated by scripts/build-catalog.mjs from catalog.js. -->
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${escape(title)}">
<meta property="og:site_name" content="Bento">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${origin}icons/bento-social.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}icons/icon-192.png" type="image/png">
<link rel="stylesheet" href="${base}explore/catalog.css">
<script type="application/ld+json">${JSON.stringify(structured).replace(/</g,"\\u003c")}</script>
</head>
<body>
<header>
  <a class="brand" href="${base}"><img src="${base}icons/icon-192.png" width="32" height="32" alt="">Bento</a>
  <a href="${base}#explore=${category?.id || "all"}">前往发现广场 ↗</a>
</header>
<main>
  <div class="banner">
    <h1>${escape(label)}</h1>
    <p>${escape(description)}</p>
    <a href="${base}#template=${template?.id || "all"}">${template ? "预览「" + escape(template.name) + "」工作区" : "浏览工作区模板"} →</a>
  </div>
  <nav aria-label="工具分类">
    ${nav}
  </nav>
  ${sections}
</main>
<footer><a href="${base}">Bento · 个人工作台</a><a href="${base}explore/">全部分类</a></footer>
</body></html>
`;
  write(path + "index.html",html);
  sitemap.push(url);
}
directoryPage(null);
categories.forEach(directoryPage);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map(url => "  <url><loc>" + escape(url) + "</loc></url>").join("\n")}
</urlset>
`);

// A public update should invalidate the cache even for returning visitors.
const revision = createHash("sha256").update(read("catalog.js")).digest("hex").slice(0,12);
const sw = read("sw.js");
assert.match(sw,/const CACHE = "bento-v\d+(?:-[a-f0-9]+)?"/);
write("sw.js",sw.replace(/(const CACHE = "bento-v\d+)(?:-[a-f0-9]+)?"/,(_,version) => version+"-"+revision+'"'));
console.log(`${check ? "Checked" : "Built"} ${tools.length} tools, ${templates.length} templates and ${sitemap.length} public URLs.`);
