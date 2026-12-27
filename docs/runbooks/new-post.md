# Runbook — 发布一篇新博客文章

## 步骤

1. **生成文章骨架**
   ```bash
   hexo new post "文章标题"
   ```
   会在 `source/_posts/` 下生成一个 `.md` 文件，front-matter 模板见 `scaffolds/post.md`。

2. **填写 front-matter**
   - `title`：文章标题
   - `seo_title` 可选，控制浏览器标签页和搜索标题。省略时使用原始标题，系统不会追加站名。正文和站内搜索继续使用 `title`。
   - `description` 可选，用一两句话说明文章解决的问题。省略时依次采用 `excerpt`、正文纯文本或站点简介。首页仍使用 `excerpt`。
   - `share_image` 可选，填 HTTPS 图片链接或站内路径，例如 `share_image: "/images/covers/share.webp"`。只影响分享图和结构化数据。省略时按文章封面、首个分类封面、根配置的 `seo.default_share_image` 依次查找。都为空时使用文字卡片。
   - `date` 默认自动填写，按上海时间判断是否到期。未来文章在到期后重新运行 `hexo g` 才会生成，仍需部署才会上线。
   - `updated`（可选）：实质更新后取消模板中的注释，填入日期，例如 `updated: 2026-08-12`。仅晚于发布日期时显示，修改文件时间不会触发。
   - `categories`：分类（单选，推荐取自 `Wwise / 音效设计 / 工具 / Markdown` 等）
   - `tags`：标签（多个）
   - 同系列文章填写相同的 `series`，如 `series: Wwise 101`，再用 `series_order: 1` 等正整数指定顺序。至少发布两篇后，文章开头会出现系列目录，文末改为上下章。缺少序号的文章排在末尾。
   - 文末按分类和标签自动推荐最多三篇其他文章，同系列章节除外。可用 `related: false` 隐藏当前文章的推荐区。
   - `cover`（可选）：将 PicGo 上传后复制的图片链接填入引号，例如 `cover: "https://cdn.docxaudioblog.top/2026/08/cover.webp"`。留空即可沿用默认样式。

3. **撰写正文**
   - 图片上传：见 `docs/runbooks/image-hosting.md`（PicGo → 七牛云 CDN）
   - 引用格式：`![描述](https://cdn.docxaudioblog.top/<path>/<file>.png)`
   - 图片说明使用 Markdown 图片标题，例如 `![事件列表](/images/events.png "Wwise 的事件列表")`。省略引号中的标题就不展示图注。
   - 方括号内填写图片传达的信息。正文标题照常写，模板会为页面主标题保留 H1，并保留原章节链接。
   - 代码围栏首行标明语言，例如 `csharp`、`lua`、`python` 或 `bash`。未指定时按纯文本显示。
   - 点击文末的「复制文章链接」即可复制正式地址。预览未部署的文章时，复制的地址需发布后才能在线访问。

4. **本地预览**
   ```bash
   hexo clean
   hexo server
   ```
   打开 http://localhost:4000 检查排版、封面、图片是否正常。

5. **部署**
   见 `docs/runbooks/deploy.md`。

6. **提交**
   ```bash
   git add source/_posts/<文章>.md
   git commit -m "content: 添加《文章标题》"
   git push origin hexo
   ```

## 注意事项

- 运行 `hexo s` 后，在本机打开 [分享卡片](http://localhost:4000/__seo/#share) 或 [结构化数据](http://localhost:4000/__seo/#data)。预览不需要开放收录。文章的修改日期只接受晚于发布日期的手填 `updated`。

- 相关阅读沿用文章封面规则。若想全站切换为纯文字推荐，将 `themes/Quiet/_config.yml` 中的 `related_covers` 设为 `false`，重启预览服务。首页和文章头图不受影响。
- 续读记录只保存在当前浏览器和站点来源下，保留 30 天。测试时读到正文中段，离开后再打开不带章节锚点的文章地址，在页首点击「继续阅读」。读完或文章内容更新后记录失效。

- 首页与文章详情优先使用文章的 `cover`，再查首个分类的封面，最后查通用封面。全部留空时首页只显示文字，文章页使用主题渐变。
- 分类卡片保留原纹理。若要给同一分类统一配图，在 `themes/Quiet/_config.yml` 的 `category_covers` 下按分类名填写链接。通用封面用 `default_cover`，手机侧栏单独用 `sidebar_cover`。
- 本地图片也可放进 `source/images/covers/`，例如 `source/images/covers/wwise.webp` 对应 `/images/covers/wwise.webp`。
- 文章文件名可以是中文（现有文章即为中文命名），Hexo 会自动生成 URL slug
- 图片链接必须带 `https://` 协议头，否则会被 Markdown 当相对路径导致图裂
- 中文全角开括号（`【『「《〈（［｛`）开头的标题会自动加 `text-indent: -0.5em` 视觉修正（见 v1.1.2）
