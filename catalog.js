// This file is the public directory. Never populate it from a visitor's storage.
// Append tools in the order they are curated. Keep IDs stable for inbound links.
// After editing, run node scripts/build-catalog.mjs to refresh the public HTML.
const BentoCatalog = {
  origin: "https://zsun17696-spec.github.io/Bento/",
  categories: [
    {id:"ai", name:"AI 助手", en:"AI", icon:"spark", intro:"写作、检索、读文档和试用开源模型。"},
    {id:"office", name:"办公协作", en:"Productivity", icon:"work", intro:"从邮件、日程到文档协作，把日常办公集中在一起。"},
    {id:"dev", name:"开发编程", en:"Development", icon:"code", intro:"查文档、管代码、找依赖，快速打开开发工具。"},
    {id:"design", name:"设计创作", en:"Design", icon:"palette", intro:"从草图和原型到配色、图表与界面设计。"},
    {id:"learn", name:"学习阅读", en:"Learning", icon:"book", intro:"读书、听课、搜论文，整理你的学习资料。"}
  ],
  // Each tool has a short monogram for a fast, private, offline-first display.
  tools: [
    {id:"chatgpt", category:"ai", name:"ChatGPT", url:"https://chatgpt.com/", mark:"G", color:"#087d68", description:"梳理想法、分析文档，协助写作与编程", en:"Brainstorm, write, analyze files and code."},
    {id:"claude", category:"ai", name:"Claude", url:"https://claude.ai/", mark:"C", color:"#b95636", description:"阅读长文、改写草稿，讨论代码实现", en:"Read long texts, revise drafts and explore code."},
    {id:"deepseek", category:"ai", name:"DeepSeek", url:"https://chat.deepseek.com/", mark:"D", color:"#305ee6", description:"拆解问题，推理计算与编写代码", en:"Reason through problems and write code."},
    {id:"gemini", category:"ai", name:"Gemini", url:"https://gemini.google.com/app", mark:"✦", color:"#6453d8", description:"结合文字、图片和文件进行多模态对话", en:"Chat with text, images and files."},
    {id:"huggingface", category:"ai", name:"Hugging Face", url:"https://huggingface.co/", mark:"HF", color:"#a66b10", description:"查找开源模型、数据集与在线演示", en:"Find open models, datasets and demos."},
    {id:"notebooklm", category:"ai", name:"NotebookLM", url:"https://notebooklm.google.com/", mark:"N", color:"#425080", description:"将自己的资料整理成可问答的笔记本", en:"Ask questions about your own sources."},
    {id:"gmail", category:"office", name:"Gmail", url:"https://mail.google.com/", mark:"M", color:"#c74a43", description:"管理邮件、搜索往来记录和附件", en:"Organize email and find attachments."},
    {id:"notion", category:"office", name:"Notion", url:"https://www.notion.com/", mark:"N", color:"#343643", description:"用文档和数据库整理项目与知识", en:"Plan projects with docs and databases."},
    {id:"feishu", category:"office", name:"飞书", url:"https://www.feishu.cn/", mark:"飞", color:"#1477bd", description:"团队沟通、日程安排与协作文档", en:"Team conversations, calendars and documents."},
    {id:"docs", category:"office", name:"腾讯文档", url:"https://docs.qq.com/", mark:"文", color:"#1765c7", description:"在线协作编辑表格、文档和演示稿", en:"Work together on sheets, documents and slides."},
    {id:"calendar", category:"office", name:"Google 日历", url:"https://calendar.google.com/", mark:"31", color:"#2767ce", description:"安排会议、设定提醒，规划每周时间", en:"Schedule meetings and plan your week."},
    {id:"trello", category:"office", name:"Trello", url:"https://trello.com/", mark:"T", color:"#1670a6", description:"用看板追踪任务的进度和负责人", en:"Track tasks and assignments on boards."},
    {id:"github", category:"dev", name:"GitHub", url:"https://github.com/", mark:"GH", color:"#343345", description:"托管代码、协作评审，发现开源项目", en:"Host code, review changes and find projects."},
    {id:"mdn", category:"dev", name:"MDN Web Docs", url:"https://developer.mozilla.org/zh-CN/", mark:"M_", color:"#26669e", description:"查询 HTML、CSS 和 JavaScript 用法", en:"Look up HTML, CSS and JavaScript."},
    {id:"npm", category:"dev", name:"npm", url:"https://www.npmjs.com/", mark:"npm", color:"#bf3c39", description:"查找 JavaScript 工具包和版本信息", en:"Find JavaScript packages and versions."},
    {id:"vue", category:"dev", name:"Vue.js", url:"https://cn.vuejs.org/", mark:"V", color:"#158364", description:"阅读 Vue 指南、组件示例与 API", en:"Read Vue guides, component examples and APIs."},
    {id:"vite", category:"dev", name:"Vite", url:"https://vite.dev/", mark:"V", color:"#7540bc", description:"查阅前端构建配置和插件用法", en:"Look up build settings and plugins."},
    {id:"gitee", category:"dev", name:"Gitee", url:"https://gitee.com/", mark:"G", color:"#c53a3d", description:"管理代码仓库，追踪项目问题", en:"Manage repositories and track issues."},
    {id:"figma", category:"design", name:"Figma", url:"https://www.figma.com/", mark:"F", color:"#814aca", description:"协同设计产品界面和交互原型", en:"Design interfaces and prototypes together."},
    {id:"canva", category:"design", name:"Canva", url:"https://www.canva.com/", mark:"C", color:"#007c8e", description:"从模板开始制作海报、配图和演示稿", en:"Create posters, graphics and slides."},
    {id:"excalidraw", category:"design", name:"Excalidraw", url:"https://excalidraw.com/", mark:"Ex", color:"#6550c8", description:"在手绘白板上梳理流程与架构", en:"Sketch flows and architecture on a whiteboard."},
    {id:"stitch", category:"design", name:"Stitch", url:"https://stitch.withgoogle.com/", mark:"S", color:"#2267a6", description:"用文字和参考图探索界面方案", en:"Explore interface ideas from prompts and images."},
    {id:"echarts", category:"design", name:"Apache ECharts", url:"https://echarts.apache.org/", mark:"E", color:"#ab355b", description:"浏览交互式数据图表和配置示例", en:"Browse interactive charts and examples."},
    {id:"coolors", category:"design", name:"Coolors", url:"https://coolors.co/", mark:"Co", color:"#4055c6", description:"生成配色组合并保存色板", en:"Generate color combinations and save palettes."},
    {id:"weread", category:"learn", name:"微信读书", url:"https://weread.qq.com/", mark:"读", color:"#236bd6", description:"在电脑上阅读电子书，整理书摘", en:"Read ebooks and organize highlights."},
    {id:"scholar", category:"learn", name:"Google 学术", url:"https://scholar.google.com/", mark:"学", color:"#295baa", description:"查找学术文献和相关引用", en:"Look up academic papers and citations."},
    {id:"arxiv", category:"learn", name:"arXiv", url:"https://arxiv.org/", mark:"ar", color:"#a53a40", description:"浏览计算机、数学等领域的研究预印本", en:"Browse preprints in computing, math and more."},
    {id:"juejin", category:"learn", name:"掘金", url:"https://juejin.cn/", mark:"掘", color:"#2162cf", description:"阅读开发者实践文章和技术笔记", en:"Read articles and notes from developers."},
    {id:"coursera", category:"learn", name:"Coursera", url:"https://www.coursera.org/", mark:"C", color:"#1252ba", description:"查找大学与机构开设的在线课程", en:"Find courses from universities and organizations."},
    {id:"deeplearning", category:"learn", name:"DeepLearning.AI", url:"https://www.deeplearning.ai/", mark:"AI", color:"#ba3457", description:"学习机器学习和生成式 AI 课程", en:"Explore machine learning and generative AI courses."}
  ],
  featured: ["chatgpt","github","figma","notion","deepseek","excalidraw","weread","mdn","feishu","claude","calendar","stitch","scholar","docs","canva"],
  templates: [
    {id:"office", name:"日常办公", en:"Daily work", category:"office", description:"查邮件、排日程，集中处理团队文档。", detail:"Email, calendars and shared documents in one place.",
      tools:["gmail","calendar","feishu","docs","notion"], layout:["todo","hero","weather","notes","recent"]},
    {id:"dev", name:"项目开发", en:"Development", category:"dev", description:"从查接口到提交代码，常用文档随手可查。", detail:"Keep documentation, packages and code within reach.",
      tools:["github","mdn","npm","vue","vite","deepseek"], layout:["notes","todo","hero","recent","weather"]},
    {id:"design", name:"设计灵感", en:"Design studio", category:"design", description:"用白板记录想法，完成配色和原型。", detail:"Sketch, explore palettes and prototype interfaces.",
      tools:["figma","stitch","excalidraw","coolors","canva"], layout:["hero","notes","todo","recent","weather"]},
    {id:"learn", name:"学习研究", en:"Study & research", category:"learn", description:"检索资料、阅读论文，记录学习进度。", detail:"Search the literature, read and keep study notes.",
      tools:["scholar","arxiv","notebooklm","weread","coursera"], layout:["todo","notes","recent","hero","weather"]},
    {id:"ai", name:"AI 工作流", en:"AI workspace", category:"ai", description:"对照不同助手的回答，探索开源模型。", detail:"Compare assistants and discover open models.",
      tools:["chatgpt","claude","gemini","deepseek","huggingface"], layout:["recent","todo","weather","notes","hero"]}
  ]
};
if (typeof module !== "undefined" && module.exports) module.exports = BentoCatalog;
