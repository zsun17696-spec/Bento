Bento 书签同步扩展 · 安装说明

1. 解压整个压缩包到任意文件夹（不要直接在压缩包里双击）。
2. 双击运行 install-extension.cmd：
   - 会自动把扩展文件复制到 %LOCALAPPDATA%\BentoExtension
   - 自动复制该路径到剪贴板
   - 自动打开 Chrome 的扩展页面 chrome://extensions/
3. 在扩展页面右上角打开「开发者模式」。
4. 点左上角「加载已解压的扩展程序」，在文件夹选择框的地址栏按 Ctrl+V 粘贴路径，回车后选择该文件夹。
5. 回到 Bento 页面刷新一次，点工具栏的 Bento 扩展图标 →「同步全部书签到 Bento」。

不想运行脚本也可以：解压后手动在 chrome://extensions/ 加载里面的 extension 文件夹。

说明：Chrome 出于安全限制不允许网页直接安装扩展，所以需要这一次手动加载；之后同步书签、自动捕捉新收藏都不需要再操作。
