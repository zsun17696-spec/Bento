# Bento · 我的工具台

苹果玻璃质感的全屏个人导航站。纯静态、零构建，在线访问：

**https://zsun17696-spec.github.io/Bento/**

![预览](./preview.png)

## 布局与交互

- 全屏自适应布局（适配浏览器），深色/浅色通透玻璃材质；右上角 `EN / 中` 一键切换中英文，语言随数据保存
- 左侧毛玻璃侧边栏：首页 / 全部网站 / 工具（待办、便签、专注、工具箱、汇率）/ 分类分组（AI、开发、网络、生活，可折叠）+ 顶部筛选框（输入即定位网站和分类）；分类列表底部有「＋ 新建分类」按钮，创建后自动展开所在分组并跳到该分类页，分类页可随时「编辑分类」改名或删除；点击左上角 Bento logo 返回首页；底部有扩展下载、GitHub 源码和设置入口
- 首页：顶部「常用」条（置顶优先 + 按打开次数，最多 8 个；末尾「＋ 添加常用」可搜索并手动加入/移出常用；支持拖拽调整顺序，悬停左上角 × 移除）+ 时钟/天气/待办摘要/便签/最近打开
- 分类页：Launchpad 大图标网格；网站方块无需编辑模式即可直接用鼠标拖拽排序、拖到左侧分类移动；编辑模式可添加/编辑/删除与置顶；右键菜单（macOS 风格）
- 设置、扩展引导、添加常用等弹窗支持点击周围空白处直接关闭
- 全部网站：按分类分组的大图标网格，支持模糊搜索与高亮；手机端长按同样弹菜单

## 功能

- 新手引导：新注册账号首次进入自动弹出 4 步引导（功能概览 → 导入/手动添加/装扩展 → 常用与分类 → 快捷键与设置），支持上一步/下一步/跳过、圆点跳转；设置 → 帮助 → 新手引导 或命令面板可随时重看
- 本地账号：注册 / 登录 / 退出登录 / 修改密码 / 删除账号（侧边栏头像或设置 → 账号），每个账号的书签、待办、便签、外观、壁纸彼此独立保存在当前浏览器；密码加盐哈希存储，不联网。新账号默认空白，首页有欢迎引导，点「导入书签」即可导入自己浏览器里的网站；已有本机数据在注册时可勾选「将本机现有收藏带入新账号」
- 100 个 Chrome 书签已整理成 15 个分类，首次以游客身份进入时自动导入；主界面「导入书签」按钮支持本地一键扫描 Chrome、Chrome 导出 HTML 与 Bookmarks 文件（去重 + 规则归类 + 通用域名规则自动分类）；设置里「整理未分类」可把「导入」分类中的网站按规则重新归类
- 搜索：模糊匹配、高亮、前缀引擎（`g` `b` `bd` `gh` `bili` `zh` `npm` `mdn` `yt`）、直接打开网址；结果支持 `↑↓` 选择、`Enter` 打开、`Ctrl+Enter` 用搜索引擎搜索；`Ctrl+K` 命令面板
- 天气（当前 + 6 小时预报）、汇率、待办（优先级 + 拖拽）、便签、番茄钟、工具箱（计算器 / JSON / Base64 / 时间戳）
- 外观：深浅色（View Transitions 圆形扩散）、6 种主题色、舒适/紧凑密度、玻璃三档（标准 / 通透 / 全透：全透会去掉卡片、侧边栏、工具栏背景与模糊，让壁纸直接透出）、极光 / 每日壁纸 / 自定义壁纸（本地图片压缩存 IndexedDB，可拖图进窗口，支持暗度与模糊滑杆）/ 无背景
- 快捷添加：自动抓标题 + 重复链接提醒
- PWA：可安装、离线可用；新版本会提示「点击刷新」
- GitHub 同步：设置里填仓库 + Token 上传/拉取 `bento-data.json`（默认 `zsun17696-spec/Bento`）；Token 只存当前浏览器会话（sessionStorage），关闭浏览器即清除

## 快捷键

| 操作 | 快捷键 |
| --- | --- |
| 命令面板 | `Ctrl K` |
| 聚焦搜索 | `/` |
| 编辑模式 | `Ctrl E` |
| 清空搜索 / 关闭弹窗 | `Esc` |

## 本地使用（一键扫描 Chrome 书签）

网页本身受浏览器安全限制不能直接读 Chrome 书签。双击 `start-local.cmd`（或运行 `node scripts/local-server.mjs`）会启动本地服务并打开 `http://127.0.0.1:8787/`：

- 点工具栏「导入书签」会直接扫描本机 Chrome 各配置的书签，自动去重 + 按规则归类并合并新收藏（本地服务没启动时会回退到选择 HTML / Bookmarks 文件）
- 设置 → 外观 → 背景 → 自定义 → 「选择本地图片」可直接选本地图片（自动压缩存 IndexedDB，刷新保留）；也可以把图片拖进窗口

## Chrome 扩展（推荐给所有人和一键同步）

`extension/` 是可直接加载的 Chrome Manifest V3 扩展：

- `chrome://extensions/` → 打开「开发者模式」→「加载已解压的扩展程序」→ 选择 `extension/`
- 点扩展图标 →「同步全部书签到 Bento」：不需要本地 Node 服务，不需要导出 HTML；会自动打开 Bento 或在已打开的 Bento 页面直接导入
- 开启「自动捕捉新收藏」后，Chrome 新增的书签会进入待导入队列（图标带角标），打开 Bento 页面时自动合并；自动去重 + 按文件夹/通用规则归类
- 扩展只在本机读取 `bookmarks`，直接写入 Bento 页面，不经过第三方服务器；详见 `extension/README.md`

## 书签增量同步

```bash
node scripts/sync-chrome-bookmarks.mjs            # 默认读取 Default 配置
node scripts/sync-chrome-bookmarks.mjs --profile "Profile 1"
```

刷新站点 → 设置 → **重新导入书签预设**（只追加新链接，不覆盖编辑）。

## 文件

- `index.html` / `styles.css` / `app.js` — 页面、样式、逻辑
- `bookmarks.js` — Chrome 书签预置；`bento-bookmarks.json` — JSON 备份
- `fonts/Inter-latin.woff2` — Inter 字体源文件（已内嵌进 CSS）
- `manifest.json` / `sw.js` / `icons/` — PWA
- `scripts/sync-chrome-bookmarks.mjs` — 书签整理脚本
- `scripts/local-server.mjs` / `start-local.cmd` — 本地托管 + 一键扫描 Chrome 书签服务
- `extension/` — Chrome 书签同步扩展（清单、后台、内容脚本、弹窗）
- `installer/` — Windows 一键准备脚本 `install-extension.cmd` 与安装说明
- `bento-extension.zip` — 扩展安装包（含 `install-extension.cmd`、`README.txt`、`extension/`）；网站侧边栏下载图标、登录页链接、设置 → 浏览器扩展、命令面板都会打开 3 步安装引导并下载
- `preview.png` — 截图；`_archive/` — 旧主题文件（未跟踪）

## 说明

- 数据存在浏览器本地 `localStorage`：游客数据 `bento-home-v1`，登录账号数据 `bento-state-<id>`，账号列表 `bento-users-v1`，当前会话 `bento-session-v1`；本地壁纸存 IndexedDB（按账号隔离）
- 账号是浏览器本地账号，换设备 / 清缓存不会自动同步；跨设备请用设置里的 GitHub 同步
- 建议定期导出数据或使用 GitHub 同步
- 未包含：拼音首字母搜索、批量死链检测
