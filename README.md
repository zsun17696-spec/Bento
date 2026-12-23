# Bento · 我的工具台

一个个人导航站 + 小工作台，纯静态、零构建，双击 `index.html` 就能用；也可以部署到 GitHub Pages 安装成 PWA。

![预览](./preview.png)

## 功能

- **网站收藏**：Bento 卡片布局，100 个 Chrome 书签已整理成 15 个分类
- **已整理 Chrome 书签**：`bookmarks.js` 首次打开自动导入一次，之后手动增删改不会被覆盖
- **编辑模式**：`Ctrl E` 后添加/编辑/删除分类和网站，跨分类拖拽排序，切换卡片宽度（3/4/6 列）
- **网站右键菜单**：打开、编辑、置顶、复制链接、删除
- **置顶与统计**：置顶到分类顶部；常用卡片按打开次数排序
- **聚合搜索**：模糊匹配 + 关键词高亮，可直接搜书签或用搜索引擎
  - `g 关键词` Google、`b 关键词` 必应、`bd 关键词` 百度、`gh 关键词` GitHub
  - `bili 关键词` 哔哩哔哩、`zh 关键词` 知乎、`npm`、`mdn`、`yt`
  - 直接输入网址会打开对应站点，回车提交
- **命令面板**：`Ctrl K` 模糊搜索全部书签 + 执行动作（切主题、加网站、导出、同步等）
- **添加网站**：点「抓标题」通过 Microlink 自动获取网页标题；自动检测重复链接
- **待办**：点击圆点切换优先级（普通/中/高），支持拖拽排序
- **便签**：自动保存
- **天气**：按城市名查询（Open-Meteo），显示当前天气 + 未来 6 小时
- **汇率**：USD / EUR / JPY / HKD 兑人民币（open.er-api.com，每小时缓存）
- **工具箱**：计算器、JSON 格式化/压缩、Base64 编解码、时间戳转换
- **专注计时**：25 分钟专注 / 5 分钟休息，结束提示音
- **外观**：深浅色切换、6 种主题色、舒适/紧凑密度、极光 / 每日壁纸 / 自定义壁纸 / 无背景
- **PWA**：可离线使用、可安装到桌面（需要部署在 http/https）
- **GitHub 同步**：在设置里填仓库 + Token，可上传/拉取 `bento-data.json`
- **数据管理**：导入 Chrome/Edge 书签 HTML、导出/导入 JSON、重新导入书签预设、清空数据
- **响应式**：桌面、平板、手机自适应

## 快捷键

| 操作 | 快捷键 |
| --- | --- |
| 命令面板 | `Ctrl K` |
| 聚焦搜索 | `/` |
| 编辑模式 | `Ctrl E` |
| 清空搜索 / 关闭弹窗 | `Esc` |
| 搜索前缀 | `g` / `b` / `gh` 等 |

## 使用与部署

- 在线地址：https://zsun17696-spec.github.io/Bento/
1. 本地：双击 `index.html`（建议 Chrome / Edge）
2. GitHub Pages：仓库 `Settings → Pages → Source 选 Deploy from a branch → main / (root)`，保存后访问 `https://<用户名>.github.io/<仓库名>/`
3. 部署到 Pages 后，可在手机/电脑浏览器里「安装为应用」；离线也能打开
4. 设为浏览器主页：把 Pages 地址或本地文件路径设为启动页

## 书签同步（Chrome）

Chrome 里新增书签后，重新生成数据并增量合并：

```bash
node scripts/sync-chrome-bookmarks.mjs            # 默认读取 Default 配置
node scripts/sync-chrome-bookmarks.mjs --profile "Profile 1"
```

然后刷新站点，点右上角 `⋯` → **重新导入书签预设**（只追加新链接，不会覆盖你的编辑）。

## GitHub 同步

1. GitHub → Settings → Developer settings → Fine-grained tokens → 生成 Token，只勾选该仓库的 **Contents: Read and write**
2. 站点右上角 `⋯` → **GitHub 同步**，填 `owner/repo`、分支（`main`）、文件路径（默认 `bento-data.json`）、Token
3. 点 **上传到仓库** 或 **从仓库拉取**；Token 只保存在本机浏览器的 localStorage

## 文件

- `index.html` — 页面结构
- `styles.css` — 样式
- `app.js` — 交互逻辑
- `bookmarks.js` — Chrome 书签预置数据（自动导入）
- `bento-bookmarks.json` — 同一份书签的 JSON 备份
- `manifest.json` / `sw.js` / `icons/` — PWA
- `scripts/sync-chrome-bookmarks.mjs` — Chrome 书签整理脚本
- `preview.png` — 截图
- `_archive/` — 旧的主题文件（已在 `.gitignore` 中忽略）

## 数据与隐私

- 数据默认只存在浏览器本地 `localStorage`（键 `bento-home-v1`）
- 清缓存/换浏览器会丢，建议在 `⋯ → 导出数据` 备份，或用 GitHub 同步
- 外部请求：Open-Meteo 天气、open.er-api 汇率、Microlink 抓标题、picsum 壁纸、各站点 favicon；没有统计/埋点
- 未包含：拼音首字母搜索（需要引入拼音字典）、批量死链检测（跨域无法可靠判断，需要后端）
