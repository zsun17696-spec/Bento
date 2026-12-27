// Render the site's own HTML typography and vector illustration for link previews.
// Requires the same Playwright installation as the browser tests.
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";

const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || "playwright");
const root = new URL("../",import.meta.url);
const html = await readFile(new URL("index.html",root),"utf8");
const art = html.match(/<template id="discoveryArt">([\s\S]+?)<\/template>/)[1];
const browser = await chromium.launch();
try {
  const page = await browser.newPage({viewport:{width:1200,height:630},locale:"zh-CN"});
  await page.route("**/*", r => r.abort());
  await page.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
  <style>
    *{box-sizing:border-box} body{font-family:"Segoe UI","Microsoft YaHei",sans-serif;color:#fff;margin:0}
    main{position:relative;isolation:isolate;width:1200px;height:630px;overflow:hidden;padding:69px 70px;
      background:radial-gradient(ellipse at 86% 104%,#fab5aa,#9283d0 27%,transparent 59%),linear-gradient(132deg,#141936,#394295 55%,#505bb0)}
    .discovery-art{position:absolute;right:-228px;bottom:-2px;height:464px;z-index:-1;mask-image:linear-gradient(90deg,transparent 31%,black 49%)}
    .discovery-art [stroke-dasharray]{opacity:.6}
    header{display:flex;align-items:center;gap:20px;font-size:52px;font-weight:720;letter-spacing:-2px}
    .logo{display:grid;grid-template-columns:repeat(2,26px);gap:5px}
    i{display:block;border-radius:7px;background:#bdc7ff;height:26px}
    i:nth-child(2),i:nth-child(3){height:19px}
    i:last-child{margin-top:-7px}
    h1{font-size:69px;letter-spacing:-2px;margin:65px 0 20px;font-weight:740;line-height:1.32}
    p{font-size:29px;font-weight:480;margin:0;color:#e4e8ff}
    footer{position:absolute;bottom:67px;font-size:22px;color:#ebefff;letter-spacing:1px}
  </style><main>${art}
    <header><div class="logo"><i></i><i></i><i></i><i></i></div>Bento</header>
    <h1>发现好用的工具<br>搭建自己的工作台</h1>
    <p>工具导航 · 快捷收藏 · 工作区分享</p>
    <footer>AI ／ 办公 ／ 开发 ／ 设计 ／ 学习</footer>
  </main></html>`);
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:fileURLToPath(new URL("icons/bento-social.png",root))});
} finally { await browser.close(); }
