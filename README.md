# Bento · 我的工具台

macOS 风格的悬浮玻璃窗口 + 个人导航站。纯静态、零构建，在线访问：

**https://zsun17696-spec.github.io/Bento/**

![预览](./preview.png)

## 布局与交互

- 全屏自适应布局（适配浏览器），深色/浅色通透玻璃材质；右上角 `EN / 中` 一键切换中英文，语言随数据保存
- 左侧毛玻璃侧边栏：首页 / 全部网站 / 工具（待办、便签、专注、工具箱、汇率）/ 分类分组（AI、开发、网络、生活，可折叠）+ 顶部筛选框（输入即定位网站和分类）；底部有 GitHub 源码链接和设置入口
- 首页：顶部「常用」条（置顶优先 + 按打开次数，最多 8 个）+ 时钟/天气/待办摘要/便签/最近打开
- 分类页：Launchpad 大图标网格；编辑模式可拖拽排序、拖到侧边栏分类移动、置顶；右键菜单（macOS 风格）
- 全部网站：按分类分组的大图标网格，支持模糊搜索与高亮；手机端长按同样弹菜单

## 功能

- 100 个 Chrome 书签已整理成 15 个分类，首次自动导入；主界面「导入书签」按钮支持 Chrome 导出 HTML 与本地 Bookmarks 文件（去重 + 规则归类）
- 搜索：模糊匹配、高亮、前缀引擎（`g` `b` `bd` `gh` `bili` `zh` `npm` `mdn` `yt`）、直接打开网址；`Ctrl+K` 命令面板
- 天气（当前 + 6 小时预报）、汇率、待办（优先级 + 拖拽）、便签、番茄钟、工具箱（计算器 / JSON / Base64 / 时间戳）
- 外观：深浅色（View Transitions 圆形扩散）、6 种主题色、舒适/紧凑密度、极光 / 每日壁纸 / 自定义壁纸（本地图片压缩存 IndexedDB，可拖图进窗口）/ 无背景
- 快捷添加：自动抓标题 + 重复链接提醒
- PWA：可安装、离线可用；新版本会提示「点击刷新」
- GitHub 同步：设置里填仓库 + Token 上传/拉取 `bento-data.json`（默认 `zsun17696-spec/Bento`）

## 快捷键

| 操作 | 快捷键 |
| --- | --- |
| 命令面板 | `Ctrl K` |
| 聚焦搜索 | `/` |
| 编辑模式 | `Ctrl E` |
| 清空搜索 / 关闭弹窗 | `Esc` |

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
- `preview.png` — 截图；`_archive/` — 旧主题文件（未跟踪）

## 说明

- 数据存在浏览器本地 `localStorage`（键 `bento-home-v1`），本地壁纸存 IndexedDB
- 建议定期导出数据或使用 GitHub 同步
- 未包含：拼音首字母搜索、批量死链检测
