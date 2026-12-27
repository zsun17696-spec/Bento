// Bundle the checked-out static site without any browser state or credentials.
// Usage: node scripts/build-preview.mjs "C:/path/to/Bento-Workspace.html"
import { readFileSync, writeFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const asset = name => readFileSync(new URL(name, root));
const text = name => asset(name).toString("utf8");
const dataURL = (name, type) => "data:" + type + ";base64," + asset(name).toString("base64");
const mark = "<!-- Bento standalone preview -->";

export function buildPreview() {
  const icons = dataURL("icons/icon-192.png", "image/png");
  const zip = dataURL("bento-extension.zip", "application/zip");
  const html = text("index.html")
    .replace(/<!doctype html>/i, tag => tag + "\n" + mark)
    .replace(/<html(?=\s)/i, "<html data-bento-preview")
    .replaceAll("./icons/icon-192.png", icons)
    .replace('href="./bento-extension.zip"', 'href="' + zip + '"')
    .replace(/<link rel="stylesheet" href="\.\/([\w-]+\.css)"\s*\/?>/g,
      (_, name) => "<style>\n" + text(name) + "\n</style>")
    .replace(/<script src="\.\/([\w-]+\.js)"><\/script>/g,
      (_, name) => "<script>\n" + text(name).replace(/<\/script/gi, "<\\/script") + "\n</script>");
  if (/<(?:link rel="stylesheet" href|script src)="\.\//i.test(html) || !html.includes(mark) || !html.includes("<html data-bento-preview")) {
    throw new Error("Some preview assets could not be embedded. Check index.html.");
  }
  return html;
}

if (resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const output = process.argv[2];
  if (!output || extname(output).toLowerCase() !== ".html") {
    throw new Error("Choose a preview filename ending in .html");
  }
  const html = buildPreview();
  try {
    writeFileSync(output, html, { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    if (!readFileSync(output, "utf8").slice(0,120).includes(mark)) {
      throw new Error("Choose a different filename. An unrelated file already exists.");
    }
    writeFileSync(output, html);
  }
  console.log(resolve(output));
}
