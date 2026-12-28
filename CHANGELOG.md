# 更新日志 | Changelog

> 本文件为**版本索引**：每次改动一行一条，细节请跳转到对应的 spec / troubleshooting / roadmap。
>
> - 详细技术方案 → `specs/<feature-vX.Y.Z>/spec.md`
> - Bug 根因与规则 → `docs/troubleshooting.md`
> - 待办规划 → `docs/roadmap.md`

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 规范，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)：`主版本号.次版本号.修订号`。

- **Major**：不兼容的重大改版（如主题整体重构）
- **Minor**：新增功能，向下兼容（如加了暗色模式、TOC 等）
- **Patch**：小修复、样式微调、文案修改

---

## [Unreleased] - 待办

计划项已迁移到 [`docs/roadmap.md`](./docs/roadmap.md)。

---

## [1.3.0] - 第四批 G～H 本地验收

- 完成 [G 音频结构化数据与 H 本地验收](./specs/audio-v1.3.0/spec.md#12-第四批-音频结构化数据与整体验收)。文章和作品自动关联公开音频，支持同页去重和[本机检查](./docs/runbooks/new-post.md#检查音频结构化数据)，修复[纯音频作品的视频提示](./docs/troubleshooting.md#4-纯音频作品误报缺少视频发布日期)。

- [循环交互简化](./specs/audio-v1.3.0/spec.md#114-f--循环与选区)。用纯图标开关替代文字按钮，桌面和触屏直接拖动两端，松手生效，保留键盘微调和[边界附近的点按定位](./docs/troubleshooting.md#12-拖动循环边界时误触波形)。
- 完成 [F 区间循环](./specs/audio-v1.3.0/spec.md#1110-f-本地验收记录)，支持[整段、预设与自定义选区](./docs/runbooks/new-post.md#循环试听)，同步换版保持循环位置，从头换版分开记忆。修复[波形重复与游标滞后](./docs/troubleshooting.md#11-开启循环后波形重复或游标滞后)。
- 完成 [E2 同位置切换](./specs/audio-v1.3.0/spec.md#119-e2-本地验收记录)，支持[对齐短音频](./docs/runbooks/new-post.md#在同一位置切换)的共享时钟和 8 毫秒交叉淡化，加入[原生回退](./docs/troubleshooting.md#9-同步试听退回从头切换)并修复[波形闪动](./docs/troubleshooting.md#10-同步切换时波形短暂变成细线)。
- 完成 [E1 从头切换](./specs/audio-v1.3.0/spec.md#118-e1-本地验收记录)，文章和作品支持[对比两个版本](./docs/runbooks/new-post.md#对比两个版本)，共用音量、切换波形，支持单侧失败重试与[无脚本回退](./docs/troubleshooting.md#8-禁用脚本后出现多余的播放控件)。
- 完成[交互波形 D](./specs/audio-v1.3.0/spec.md#10-第二批-d-交互波形)，支持悬停读时、拖动定位、时间点与区间标注，附带 [WAV 峰值生成工具](./docs/runbooks/new-post.md#给音频添加波形)和[波形降级说明](./docs/troubleshooting.md#7-音频可播放但只显示细进度条)。
- 完成[音频系统 A～C](./specs/audio-v1.3.0/spec.md)，文章与作品共用正文播放器、Markdown 标记和资源表，支持[本机分段播放](./docs/troubleshooting.md#6-本机音频可以播放但无法定位)。

---

## [1.2.1] - 本地预览

- 修复[未发布作品和未来内容提前展示](./docs/troubleshooting.md#4-未发布的作品仍出现在列表和搜索中)，完善[存储容错、系统主题跟随和键盘切换](./docs/troubleshooting.md#4-禁用存储后菜单和目录失效)。

---

## [1.2.0] - 2026-12-27 已部署至 GitHub Pages

- 完成[移动端专项第二批](./specs/mobile-v1.2.0/spec.md#11-第二批验收记录)，优化作品、关于页、加载和触屏看图，新增本机 `/__mobile/` 预览。[横屏与搜索排查记录](./docs/troubleshooting.md#11-横屏视频或关闭键超出屏幕)
- 完成[移动端专项检查第一批](./specs/mobile-v1.2.0/spec.md)，调整横屏搜索、侧栏、触控范围、列表和安全区。[移动端排查记录](./docs/troubleshooting.md#8-横屏搜索结果被键盘遮挡)
- 完成 [SEO 第二批](./specs/seo-v1.2.0/spec.md#9-第二批实施规格)，加入分享卡片、JSON-LD、本机预览和语义化页面结构。全站默认分享图留空，收录仍关闭。
- 新增[SEO 第一批](./specs/seo-v1.2.0/spec.md)，区分页面标题、摘要和规范网址，生成 robots.txt。默认全站请求不收录，暂不发布站点地图。
- 文章 SEO 字段与站内检索、续读标识分开处理。[搜索摘要排查记录](./docs/troubleshooting.md#3-搜索摘要干扰站内搜索)
- 新增[全站搜索](./specs/search-v1.2.0/spec.md)，支持文章、作品和工具，首次打开时加载索引。修复[打开搜索时导航横移](./docs/troubleshooting.md#5-搜索弹窗导致导航横移)。
- 文章页新增带可选封面的相关阅读、折叠系列目录、上下章和本地续读。[阅读体验规格](./specs/reading-v1.2.0/spec.md)
- 修复打开章节链接时浏览器自动滚动覆盖续读位置的问题。[锚点与续读](./docs/troubleshooting.md#2-章节链接覆盖续读位置)

- 文章页增加手填更新时间和文末文章链接复制。调整正文宽度、标题与列表间距、引用、代码语言、表格滚动和图注。[写作说明](./docs/runbooks/new-post.md)
- 移除随机图请求，默认保留无封面样式。支持按文章、分类或全站配置图片，手机侧栏可单独配置。[封面用法](./docs/runbooks/new-post.md#注意事项)
- 导航栏按窗口宽度调整高度，统一文章、About 和作品详情页的顶部留白。[导航适配](./docs/troubleshooting.md#响应式与移动端)
- 优化手机首页卡片、归档与作品工具栏、分类与标签、About 弹窗和文章排版。窄屏可在正文前展开目录。[移动端排查记录](./docs/troubleshooting.md#响应式与移动端)
- 修复文章头部的分类链接。[分类链接排查记录](./docs/troubleshooting.md#2-文章头部分类链接返回-404)

---

## [1.1.4] - 随 v1.2.0 发布

- 修复 SHOWREEL 无作品时的 404，并合并列表与详情的重复加载。[排查记录](./docs/troubleshooting.md#hexo-generator)
- 将分享地址统一到 `docxaudioblog.top`，保留两个访问入口。[域名说明](./docs/troubleshooting.md#站点域名与分享)
- 修复 FIRST 文章中图片语法示例触发的无效请求。[排查记录](./docs/troubleshooting.md#4-markdown-图片示例产生无效请求)
- 同步 [SHOWREEL 规格及实施清单](./specs/showreel-feature-v1.1.0/spec.md)。

---

## [1.1.3] - 2026-09-20

### 🎉 新增 (Added)
- About 页专业化改版（Hero / 工作经历时间线 / 参与作品长条卡片 + Modal / 技能栈网格），内容由 `source/about/index.md` front-matter 驱动

### 🔄 变更 (Changed)
- 联系方式模块下沉：删除页面末尾"联系方式"独立区块，邮箱统一迁移到 Hero 区

### 🔧 修复 (Fixed)
- Modal 打开抖动 + fixed header 右缩进 → [troubleshooting](./docs/troubleshooting.md#1-modal-打开时页面抖动--fixed-header-右缩进高危)
- Modal 打开时页面变白（深色模式下背景穿透）→ [troubleshooting](./docs/troubleshooting.md#2-modal-打开时页面变白深色模式)
- Modal 内容无法滚动 → [troubleshooting](./docs/troubleshooting.md#3-modal-内容无法滚动)
- 毛玻璃背景首次加载延迟 → [troubleshooting](./docs/troubleshooting.md#4-毛玻璃背景backdrop-filter首次加载延迟)
- 深色模式下工作经历黑字看不清 → [troubleshooting](./docs/troubleshooting.md#2-深色模式下工作经历about-页时间线黑字看不清)
- 时间线圆点未穿过竖轴中心 → [troubleshooting](./docs/troubleshooting.md#4-时间线圆点未穿过竖轴中心)

### 📝 文档 (Docs)
- `PROJECT_STRUCTURE.md` About 页描述扩写为五段式模块说明
- `Rules.md` 新增例外条款：页面私有 JSON 数据岛 + IIFE 交互脚本允许内联在 EJS 模板末尾（现已迁移到 `docs/conventions/ejs-guidelines.md`）

---

## [1.1.2] - 2026-04-27

### ✨ 优化 (Changed)
- 文章详情页标题区收紧 + 三档响应式补齐（桌面 140/96、平板 116/72、移动 104/56）
- 标题区四元素（tag / h1 / 头像 / 字数）左基准线严格对齐；tag 胶囊瘦身
- 中文全角开括号标题智能首行缩进（`text-indent: -0.5em`）

### 🔧 修复 (Fixed)
- EJS 属性输出转义陷阱（`<%= %>` vs `<%- %>`）→ [troubleshooting](./docs/troubleshooting.md#1-ejs-属性输出转义陷阱高危)

---

## [1.1.1] - 2026-04-27

### 🔧 修复 (Fixed)
- SHOWREEL 详情页视频被 fixed header 遮挡（三档避让 padding）→ [troubleshooting](./docs/troubleshooting.md#3-showreel-详情页视频被-fixed-header-遮挡)
- 文章详情页 banner 强制使用第三方随机图（改为 `page.cover || theme.default_cover`）
- 移动端侧边栏菜单右侧被裁切 → [troubleshooting](./docs/troubleshooting.md#1-移动端侧边栏菜单右侧被裁切)
- 移动端侧边栏菜单链接 `display: grid` 误用 → [troubleshooting](./docs/troubleshooting.md#2-移动端侧边栏菜单链接-display-grid-误用导致省略号失效)
- 暗色模式下移动端汉堡按钮显示为蓝色实心方块 → [troubleshooting](./docs/troubleshooting.md#1-深色模式下移动端汉堡按钮显示为蓝色实心方块)

### ✨ 优化 (Changed)
- 侧边栏主题切换按钮由居中改为靠右对齐
- 侧边栏菜单项新增 hover 效果（亮色/暗色统一）
- 全站图标 hover 风格统一：footer 与侧边栏底部社交图标去除变蓝 filter；暗色下侧边栏底部图标补 `filter: invert(1)`

---

## [1.1.0] - 2026-04-27

### 🎉 新增 (Added)
- **🎬 SHOWREEL 音效作品展示模块** → [spec](./specs/showreel-feature-v1.1.0/spec.md)
  - `/showreel/` 列表页 + `/showreel/<slug>/` 详情页
  - 视频源抽象：B 站 iframe / mp4，架构预留扩展
  - `source/_showreel/` 内容管理 + `hexo new showreel "标题"` 命令
  - 自定义 Generator `scripts/showreel.js`
- **🏷️ CATEGORIES 页 Tab 化改造**：合并"分类 / 标签"为同页 Tab，支持 `#tags` hash 直达
- **💬 公共评论 Partial** `_partial/comment.ejs`：文章页与作品页共享

### 🔄 变更 (Changed)
- 顶部导航重排：移除独立 `TAGS`，新增 `SHOWREEL`

### 🔧 修复 (Fixed)
- Giscus 暗色模式首次加载不同步 → [troubleshooting](./docs/troubleshooting.md#1-暗色模式下-giscus-首次加载不同步)
- Windows 下 CRLF/BOM 导致 SHOWREEL front-matter 解析失败 → [troubleshooting](./docs/troubleshooting.md#1-windows-下-crlf--bom-导致-showreel-front-matter-解析失败)

---

## [1.0.1] - 2026-04-23

### 🔧 修复 (Fixed)
- **404 页面本地化**：移除外部 CDN 图片依赖，改为纯 CSS 实现（渐变数字 + 文案 + 返回首页按钮），支持暗色模式 + 响应式；新增 `source/404.md` 入口修复原项目 `404.ejs` 从未被 Hexo 渲染的问题

---

## [1.0.0] - 2026-04-23

首个正式版本，博客具备完整的阅读、互动与个性化体验。

### 🎉 新增 (Added)
- **暗色模式**：深蓝黑色系配色，跟随系统偏好，localStorage 持久化，Giscus 主题同步
- **文章目录 (TOC)**：悬浮左侧，滚动高亮，折叠展开，宽屏（≥1500px）自动显示
- **关于页面 (About)**：个人简介 / 技能栈 / 正在做什么 / 联系方式 / 关于博客
- **代码块一键复制**：右上角复制按钮 + Toast 反馈
- **字数统计 & 阅读时间**：显示在文章标题下方
- **图片懒加载**：`marked.lazyload: true`
- **底部社交图标**：GitHub / B站 / 邮箱（本地 SVG，无外部依赖）
- **通用 Toast 组件**：全局 `showToast()`，主题自适应

### ⚡ 优化 (Changed)
- Logo 图片压缩：1058 KB → 118 KB（-88.84%）
- 导航栏视觉修复：纯色背景，滚动缩小无白色缝隙

### 🔥 移除 (Removed)
- 阅读进度条

---

## 维护约定

1. **每次功能改动后**，在本文件顶部追加新版本块（一行一条，细节链接外部）
2. 版本块包含：版本号、日期、分类（新增 / 优化 / 修复 / 移除）
3. **未完成的想法**写入 [`docs/roadmap.md`](./docs/roadmap.md)
4. **Bug 根因与规则**写入 [`docs/troubleshooting.md`](./docs/troubleshooting.md)
5. **大改动**先在 [`specs/`](./specs/) 建 spec，本文条目链接到 spec
