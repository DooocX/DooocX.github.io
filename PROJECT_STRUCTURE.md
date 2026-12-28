# 项目结构

> 本文件是**目录结构索引**，仅描述"文件在哪里 + 做什么"。
> 版本演进请看 [`CHANGELOG.md`](./CHANGELOG.md)，待办计划请看 [`docs/roadmap.md`](./docs/roadmap.md)。

---

## 项目概览

基于 **Hexo 7.3.0** 的个人博客与游戏音频作品集，使用 **Quiet** 主题（深度定制），部署到 **GitHub Pages**（`DooocX.github.io`）。

---

## 目录结构

```
DooocX.github.io/
├── README.md                    # 项目门面
├── AGENTS.md                    # AI 协作入口地图
├── CHANGELOG.md                 # 版本索引
├── PROJECT_STRUCTURE.md         # 本文件
├── Rules.md                     # 规范指路 stub → docs/conventions/
├── _config.yml                  # Hexo 主配置（含 marked.lazyload 与 seo.indexing）
├── package.json                 # 项目依赖
├── .editorconfig                # 编辑器统一配置
├── .gitignore                   # Git 忽略规则
│
├── docs/                        # 文档中心
│   ├── conventions/             #   编码规范（按领域拆分）
│   │   ├── coding-style.md      #     通用编码风格（缩进/命名/注释/JS）
│   │   ├── git-workflow.md      #     Git 分支与提交
│   │   ├── directory-structure.md  #  目录组织原则
│   │   ├── css-guidelines.md    #     CSS/Less 规范
│   │   └── ejs-guidelines.md    #     EJS 模板规范
│   ├── runbooks/                #   操作手册
│   │   ├── new-post.md          #     发布新文章
│   │   ├── new-showreel.md      #     发布新 SHOWREEL 作品
│   │   ├── deploy.md            #     部署上线
│   │   └── image-hosting.md     #     七牛云图床使用
│   ├── troubleshooting.md       #   踩坑手册（症状/根因/修复/规则）
│   └── roadmap.md               #   待办与规划
│
├── specs/                       # 功能规格文档
│   ├── README.md                #   spec 索引
│   ├── _template/spec.md        #   标准 spec 模板
│   ├── audio-v1.3.0/spec.md     #   正文音频、波形、A/B 对比、循环方案与验收记录
│   ├── reading-v1.2.0/spec.md   #   相关阅读、系列目录与续读
│   ├── search-v1.2.0/spec.md    #   全站搜索入口、索引与键盘操作
│   ├── seo-v1.2.0/spec.md       #   搜索、分享、结构化数据、页面语义与收录控制
│   ├── mobile-v1.2.0/spec.md    #   移动端检查范围、测试尺寸和验收记录
│   └── showreel-feature-v1.1.0/spec.md
│
├── .github/                     # GitHub 配置
│   └── dependabot.yml           #   自动依赖更新
│
├── tools/audio-peaks.js         # 本地 WAV 转峰值 JSON，使用 Node 内置模块分块处理
├── tools/local-preview.js       # 两个工具共用的本机访问检查与资源白名单
├── tools/mobile-preview/        # 移动端布局预览，仅通过 hexo s 访问
│   ├── server.js                #   页面列表及工具资源
│   ├── index.html               #   设备与网页预览界面
│   ├── preview.js               #   尺寸、方向、主题隔离、页面记忆与溢出检查
│   └── preview.less             #   工具布局和响应式样式
├── tools/seo-preview/           # 仅本机 hexo s 使用的预览工具
│   ├── server.js                #   SEO 预览数据接口
│   ├── index.html               #   三个预览区的入口
│   ├── report.js                #   筛选页面、模拟分享卡片、检查 JSON-LD 与音频引用
│   └── report.less              #   预览工具的深浅主题与响应式布局
├── scaffolds/                   # hexo new 使用的模板
│   ├── post.md                  #   新文章模板
│   ├── page.md                  #   新页面模板
│   ├── draft.md                 #   草稿模板
│   └── showreel.md              #   新作品模板
│
├── scripts/                     # Hexo 扩展脚本（自动加载）
│   ├── audio.js                 #   音频标记、对比组与循环预设、波形资源与许可、索引文本和本地分段请求
│   ├── search.js                #   生成 search.json，收录文章及 SHOWREEL 作品
│   ├── seo.js                   #   搜索与分享元数据、JSON-LD、音频去重与关联、robots.txt 和可选站点地图
│   └── showreel.js              #   SHOWREEL Generator：扫描 _showreel/ → 生成列表页与详情页
│
├── source/                      # 内容源文件
│   ├── _data/audio.yml          #   文章和作品共用的单条音频与对比组
│   ├── _posts/                  #   博客文章
│   ├── _showreel/               #   作品（下划线目录，由 generator 处理）
│   ├── about/index.md           #   关于页（front-matter 驱动：experiences / works / skills / email）
│   ├── categories/index.md      #   分类页（Tab 化，含标签）
│   ├── tags/index.md            #   独立标签页（保留可访问，导航已移除）
│   ├── links/index.md           #   友链页
│   └── 404.md                   #   404 入口
│
└── themes/Quiet/                # Quiet 主题
    ├── _config.yml              #   主题配置（唯一配置入口）
    ├── scripts/headings.js      #   规范正文标题层级，保留锚点和 Markdown 排版
    ├── scripts/reading.js       #   按分类与标签推荐文章，排序系列，生成续读版本标识
    ├── layout/                  #   EJS 模板
    │   ├── layout.ejs           #     根布局（主题初始化脚本）
    │   ├── index.ejs            #     首页
    │   ├── post.ejs             #     文章详情
    │   ├── archive.ejs          #     归档 / 分类归档
    │   ├── about.ejs            #     关于页（Hero / 时间线 / 作品卡片 + Modal / 技能栈；含 works JSON 数据岛 + IIFE）
    │   ├── categories.ejs       #     分类列表（Tab 化：分类 + 标签）
    │   ├── tags.ejs             #     标签列表（独立页保留）
    │   ├── tag.ejs              #     单标签文章列表
    │   ├── links.ejs            #     友链
    │   ├── 404.ejs              #     404 页面
    │   ├── showreel.ejs         #     SHOWREEL 作品列表页
    │   ├── showreel_post.ejs    #     SHOWREEL 作品详情页
    │   ├── _partial/            #     局部模板
    │   │   ├── head.ejs         #       HTML <head>、搜索摘要、规范网址和收录指令
    │   │   ├── header.ejs       #       导航栏（全站搜索与暗色切换按钮）
    │   │   ├── foot.ejs         #       页脚
    │   │   ├── home.ejs         #       首页文章列表
    │   │   ├── cover.ejs        #       首页、文章和分类卡片共用的可选封面，未配置时不输出图片
    │   │   ├── post_head.ejs    #       文章头部（字数、阅读时间、手填更新日期）
    │   │   ├── post_content.ejs #       文章目录、正文、复制文章链接与评论
    │   │   ├── audio.ejs        #       在文章和作品正文中插入可回退的音频控件
    │   │   ├── post_paging.ejs  #       上下篇或系列上下章
    │   │   ├── post_series.ejs  #       折叠式系列目录与当前章节
    │   │   ├── post_related.ejs #       相关阅读封面卡片或纯文字列表
    │   │   ├── comment.ejs      #       Giscus 评论公共 partial（文章/作品共享）
    │   │   ├── showreel_player.ejs  #   视频播放器抽象（bilibili / mp4 分支）
    │   │   └── showreel_paging.ejs  #   作品邻接导航
    │   └── _widget/             #     可复用小组件
    │       ├── analytics.ejs    #       百度统计（已禁用）
    │       ├── comment.ejs      #       Giscus（已迁至 _partial/comment.ejs）
    │       ├── gotop.ejs        #       回到顶部
    │       ├── grouping.ejs     #       按年份分组
    │       ├── header_body.ejs  #       页面 banner
    │       ├── search.ejs       #       全站搜索弹窗和结果列表
    │       └── sidebar.ejs      #       移动端侧边栏（含暗色切换入口）
    └── source/                  #   主题静态资源
        ├── css/
        │   ├── index.less       #     样式入口（仅 @import）
        │   ├── public/          #     基础层
        │   │   ├── _variables.less     # 设计令牌系统
        │   │   ├── _mixins.less        # Mixin 工具库
        │   │   ├── article_content.less # 文章正文排版
        │   │   ├── animation.less      # 内容进场动画
        │   │   ├── dark-mode.less      # 暗色模式全局覆盖
        │   │   ├── code-copy.less      # 代码块语言标识和复制按钮
        │   │   ├── mobile.less         # 触控范围、轻按反馈、移动端文字对比度
        │   │   └── toast.less          # 全局 Toast 提示组件
        │   ├── pages/           #     页面级样式（home / post / about / archive / categories / tags / tag / links / showreel / showreel_post）
        │   │   └── reading.less #       系列目录、续读、翻页与相关阅读
        │   ├── widget/          #     组件样式（header / footer / sidebar / gotop / grouping / header_body / toc）
        │   │   ├── audio.less   #       按需加载的音频控件、深浅主题和触屏布局
        │   │   ├── audio-wave.less #    波形、作者标记和时间提示
        │   │   ├── audio-loop.less #    循环图标、选区高亮、拖动边界与时间提示
        │   │   ├── gallery.less #       灯箱安全区、关闭与重试
        │   │   └── search.less  #       搜索入口、结果和深浅模式
        │   ├── highlight/       #     代码高亮（Atom One Dark）
        │   └── plugin/          #     第三方插件样式（Fancybox / Giscus）
        ├── js/
        │   ├── audio.js         #     A/B 从头切换、播放互斥、定位、音量与共享时间轴接口
        │   ├── audio-sync.js    #     Web Audio 同位置切换、交叉淡化、短音频循环与资源释放
        │   ├── audio-loop.js    #     选区编辑、版本间范围记忆与原生分段回绕
        │   ├── audio-wave.js    #     波形延迟加载、峰值复用、换版清理与降级
        │   ├── index.js         #     主脚本（文章分享、代码复制、Toast、暗色模式等）
        │   ├── gallery.js       #     正文图片灯箱绑定、触摸操作和图片重试
        │   ├── reading.js       #     文章页本地续读与推荐封面加载失败处理
        │   ├── search.js        #     按需加载搜索索引、匹配、高亮、键盘导航
        │   ├── fancybox.umd.js  #     Fancybox 图片灯箱
        │   └── hljs.min.js      #     highlight.js 代码高亮
        └── image/
            ├── favicon.ico      #     网站图标
            ├── logo.png         #     网站 Logo
            ├── pattern.png      #     侧边栏背景纹理
            └── icon-*.svg       #     底部社交图标（GitHub / B站 / 邮箱）
```

---

## 插件依赖

| 插件 | 用途 |
|---|---|
| `hexo-deployer-git` | Git 一键部署 |
| `hexo-generator-archive/category/index/tag` | 页面生成器 |
| `hexo-renderer-ejs` | EJS 模板渲染 |
| `hexo-renderer-less` | Less CSS 编译 |
| `hexo-renderer-marked` | Markdown 渲染（含图片懒加载） |
| `hexo-server` | 本地开发服务器 |
| `wavesurfer.js` | 8.1.7，使用已计算的峰值绘制正文波形，复用原生音频 |

---

## 主题配置要点

- **首页布局**：`block-card`（图文块状卡片）
- **导航栏**：HOME → SHOWREEL → ARCHIVE → CATEGORIES → LINKS → ABOUT + 全站搜索 + 暗色模式切换
- **全站搜索**　按 Ctrl / Cmd + K，或点击放大镜。支持文章正文、分类、标签、作品和工具，首次打开加载索引。SHOWREEL 页内筛选独立保留。
- **SHOWREEL 模块**：音效作品展示，`source/_showreel/` 管理，支持 B 站 iframe / mp4
- **分类/标签合并**：`/categories` 页内 Tab 切换，支持 `#tags` hash 直达
- **暗色模式**：跟随系统偏好 + 手动切换 + localStorage 持久化
- **代码高亮**：highlight.js（Atom One Dark，仅文章页加载）
- **图片灯箱**：Fancybox（仅文章页加载）
- **评论系统**：Giscus（基于 GitHub Discussions，主题跟随暗色模式）
- **代码复制**：代码块右上角一键复制按钮
- **字数统计**：文章头部显示字数与预计阅读时间
- **图片懒加载**：`marked.lazyload: true` 自动为图片加 `loading="lazy"`
- **图床**：七牛云 CDN `cdn.docxaudioblog.top`（详见 [`docs/runbooks/image-hosting.md`](./docs/runbooks/image-hosting.md)）

---

## 架构特性

### 设计令牌系统
- 所有颜色、间距、断点等值集中在 `_variables.less`
- 通用 mixin 集中在 `_mixins.less`（响应式断点、过渡动画、flex 布局等）
- 暗色模式使用 `[data-theme="dark"]` CSS 选择器覆盖，不破坏 LESS 变量体系

### 性能优化
- 移除 jQuery，使用原生 ES6+ DOM API
- JS 脚本 `defer` 非阻塞加载
- Fancybox / highlight.js 仅在文章详情页按需加载
- scroll 事件使用 `requestAnimationFrame` 节流
- 图片懒加载（`loading="lazy"`）减少首屏加载负担

### 本机移动端预览

- 运行 `hexo s` 后打开 [移动端预览](http://localhost:4000/__mobile/)。自定义端口时保留路径，页面或设备偏好仅存于本机浏览器。点击刷新会重新读取页面列表。
- 预览检查的是网页布局。模拟触摸或物理设备仍需浏览器开发者工具或真机。工具不会生成到 `public`。

### SEO
- 默认关闭外部收录。根配置 `seo.indexing` 为布尔值 `true` 时才输出正式站点地图，详见[收录控制](./docs/runbooks/deploy.md#搜索引擎收录)。
- 文章与作品支持可选 `seo_title`、`description`，原始标题和站内链接保持独立。
- 启动 `hexo s` 后在本机访问 [SEO 预览](http://localhost:4000/__seo/)，可查看搜索结果、分享卡片与 JSON-LD。使用自定义端口时，保留 `/__seo/` 路径即可。此工具不写入 `public`。
- 音频解析完成后，SEO 从公开的 `page.audioParts` 生成 AudioObject。可直接访问[含音频页面](http://localhost:4000/__seo/#audio)检查去重、时长、格式及关联。
- `<html lang="zh-CN">` 语言标识
- Open Graph / Twitter Card meta 标签
- 语义化 viewport（允许用户缩放）

---

## 相关文档

- 编码规范：[`docs/conventions/`](./docs/conventions/)
- 操作手册：[`docs/runbooks/`](./docs/runbooks/)
- 踩坑手册：[`docs/troubleshooting.md`](./docs/troubleshooting.md)
- 待办规划：[`docs/roadmap.md`](./docs/roadmap.md)
- 功能规格：[`specs/`](./specs/)
