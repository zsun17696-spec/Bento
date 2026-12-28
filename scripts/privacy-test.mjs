// Tests run inside a disposable home, including the local scan endpoint.
import assert from "node:assert/strict";
import {execFileSync, spawn} from "node:child_process";
import {once} from "node:events";
import {copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile} from "node:fs/promises";
import {createServer} from "node:net";
import {tmpdir} from "node:os";
import {basename, dirname, join, resolve} from "node:path";
import {createInterface} from "node:readline";
import {test} from "node:test";

async function sandbox(t) {
  const temp = resolve(tmpdir());
  const home = await mkdtemp(join(temp, "bento-test-home-"));
  t.after(async () => {
    assert.equal(dirname(home), temp);
    assert.ok(basename(home).startsWith("bento-test-home-"));
    await rm(home, {recursive:true, force:true});
  });
  const cwd = join(home, "site");
  const env = {...process.env, HOME:home, USERPROFILE:home};
  const options = {cwd, env, windowsHide:true, encoding:"utf8"};
  await mkdir(join(cwd, "scripts"), {recursive:true});
  // Never test against the developer's real browser profile.
  const user = execFileSync(process.execPath, ["-p", "require('node:os').homedir()"], options).trim();
  assert.equal(resolve(user), home);
  for (const file of ["local-server.mjs", "sync-chrome-bookmarks.mjs"]) {
    await copyFile(new URL(file, import.meta.url), join(cwd, "scripts", file));
  }
  const folder = process.platform === "win32" ? "AppData/Local/Google/Chrome/User Data"
    : process.platform === "darwin" ? "Library/Application Support/Google/Chrome" : ".config/google-chrome";
  const profile = join(home, folder, "Default");
  await mkdir(profile,{recursive:true});
  await writeFile(join(profile,"Bookmarks"), JSON.stringify({
    roots:{bookmark_bar:{children:[
      {type:"folder",name:"演示",children:[
        {type:"url",name:"演示页",url:"https://example.invalid/a?utm_source=test&token=demo"},
        {type:"url",name:"同一页",url:"https://example.invalid/a"},
        {type:"url",name:"内部页",url:"file:///example.invalid/a"}
      ]}
    ]}}
  }));
  return {cwd,home,options};
}

test("the Chrome export stays outside the site and emits no executable preset or link report", async t => {
  const {cwd,home,options}=await sandbox(t);
  const run=()=>execFileSync(process.execPath, ["scripts/sync-chrome-bookmarks.mjs"], options);
  assert.doesNotMatch(run(),/example\.invalid/);
  run();
  const base=join(home,"Bento-backups");
  const dirs=await readdir(base);
  assert.equal(dirs.length,2);
  for (const name of dirs) {
    const dir=join(base,name);
    assert.deepEqual(await readdir(dir),["bento-bookmarks.json"]);
    const data=JSON.parse(await readFile(join(dir,"bento-bookmarks.json"),"utf8"));
    assert.equal(data.categories[0].name,"演示");
    assert.deepEqual(data.categories[0].items.map(it=>it.url),["https://example.invalid/a"]);
  }
  assert.deepEqual(await readdir(cwd),["scripts"]);
  assert.deepEqual((await readdir(join(cwd,"scripts"))).sort(),["local-server.mjs","sync-chrome-bookmarks.mjs"]);
});

test("only the app and its public assets are served, not private files or arbitrary origins", {timeout:20000}, async t => {
  const {cwd,options}=await sandbox(t);
  const files=["index.html","explore/ai/index.html","styles.css","bento-extension.zip",
    "bookmarks.js","bento-bookmarks.json","bento-data.json","scripts/bookmarks-report.txt",
    "preview.png",".git/config","_archive/demo.html"];
  for(const f of files) {
    await mkdir(dirname(join(cwd,f)), {recursive:true});
    await writeFile(join(cwd,f),"test");
  }
  const probe=createServer();
  probe.listen(0,"127.0.0.1");
  await once(probe,"listening");
  const {port}=probe.address();
  await new Promise(resolve=>probe.close(resolve));
  const base="http://127.0.0.1:"+port;
  const server=spawn(process.execPath,["scripts/local-server.mjs","--no-open","--port",String(port)],options);
  const close=once(server,"exit");
  try {
    const lines=createInterface({input:server.stdout});
    await Promise.race([once(lines,"line"),close.then(()=>{throw Error("Local server exited");})]);
    const get=(file,headers={})=>fetch(base+"/"+file,{headers});
    for(const [i,f] of files.entries())assert.equal((await get(f)).status,i<4?200:404,f);
    assert.equal((await get("explore/ai/")).status,200);
    const api="api/chrome-bookmarks";
    assert.equal((await get(api,{Origin:"https://outside.invalid"})).status,403);
    assert.equal((await get(api)).status,403);
    const local=await get(api,{Origin:base});
    assert.equal(local.status,200);
    assert.equal(local.headers.get("cache-control"),"no-store");
    assert.equal((await local.json()).count,2);
  } finally {
    server.kill();
    await close;
  }
});
