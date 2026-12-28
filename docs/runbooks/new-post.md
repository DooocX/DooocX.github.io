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
   - 音频在资源表里登记一次，文章或作品里用 `{% audio sword-swing %}` 独立成段。见下方[插入音频](#插入音频)。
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

## 插入音频

1. 将可公开的文件放到 `source/audio/`，也可以使用七牛等服务的公开 HTTPS 音频直链。路径中的空格请写成 `%20`。
2. 在 [audio.yml](../../source/_data/audio.yml) 登记一条资源。首次填写时用以下内容替换末尾的 `{}`。示例需要自行提供对应文件。

   ```yaml
   sword-swing:
     title: 剑刃挥动
     src: /audio/sfx/sword-swing.mp3
     description: 留意金属摩擦后的短尾音。
     duration: "00:08"
     published: true
   ```

3. 在文章或作品正文插入以下标记，前后各留一个空行。反引号和围栏代码块中的标记会保留为示例。

   ```markdown
   先听一下起音。

   {% audio sword-swing %}

   接下来听尾音。
   ```

4. 使用 `hexo g`、`hexo s`，打开详情页检查播放、定位和深色主题。首次加入音频脚本后，已运行的服务需要重启。此后修改资源表可直接刷新预览。

ID 使用小写英文、数字和短横线。更换文件或标题时保留 ID，所有引用一起更新。`title`、`src` 必填，其他字段可省略。`duration` 写成带引号的 `MM:SS` 或 `HH:MM:SS`。未填写时先使用可用的波形时长，读取到媒体元数据后以实际时长为准。

`published: false` 会隐藏播放器、对应搜索文字和音频结构化数据。请使用 YAML 布尔值。静态文件仍可能被直接访问，私有母带请保存在站点和公开仓库之外。

### 检查音频结构化数据

Hexo 自动把正文中引用的公开音频写入页面的 JSON-LD。文章与作品使用相同规则。每个文件在同页只登记一次。A/B 组读取各子项的标题、地址和完整时长，循环范围不影响时长。站内路径会补全为正式域名，构建时无需下载或解码音频。

- 可选的 `creator` 填公开的个人创作者姓名，`license` 填对应的公开 HTTPS 许可链接或站内根路径，均写在单条资源的 `title` 同级。没有明确资料时省略。已填写的公开字段会出现在网页源代码中。
- 使用可长期访问的文件地址。查询串会保留，地址的片段标识不参与文件去重。不同条目指向同一文件时按正文顺序采用首个有效值，后续条目可补齐缺项。
- 运行 `hexo s`，打开[音频检查](http://localhost:4000/__seo/#audio)。检查文件数量、合并次数、名称、地址、时长和格式，点击「查看 JSON-LD」核对实际内容。沿用自定义端口时替换 4000 即可。
- 「时长未填」表示构建时缺少有效正时长，即使浏览器播放后可读到时长也会保留提示。「格式未知」表示后缀不足以确认格式。两者都不阻断播放。预览只检查数据关系，文件能否播放仍需打开正文验证。

### 给音频添加波形

正文仍然写 `{% audio sword-swing %}`。文章和 SHOWREEL 共用以下步骤。

1. 在 VSCode 的项目根目录终端，用与试听文件起止一致的 WAV 预先生成波形。工具支持 8、16、24、32 位整数 PCM 和 32 位浮点 RIFF WAV，无需安装额外的解码工具。例如母带位于项目外时可运行以下命令。

   ```powershell
   node tools/audio-peaks.js "D:\Audio\sword-swing.wav" "source/audio/sfx/sword-swing.peaks.json"
   ```

   省略输出路径会写在 WAV 旁边。工具默认不覆盖已有文件。重新剪辑后请同步更新峰值，确认要替换时在命令末尾加 `--force`。

2. 在 `source/_data/audio.yml` 对应条目中增加 `peaks`。只有想标注重点时才加 `markers`。时间以秒为单位，只有 `start` 表示一个时刻，另有 `end` 表示区间。

   ```yaml
   sword-swing:
     title: 剑刃挥动
     src: /audio/sfx/sword-swing.mp3
     peaks: /audio/sfx/sword-swing.peaks.json
     markers:
       - { start: 0.70, label: 金属碰撞 }
       - { start: 0.95, end: 2.20, label: 余响 }
   ```

3. 使用原有 `hexo g`、`hexo s`。在正文中悬停或拖动到标记位置，检查声音与提示是否对齐。试听音频也可使用七牛 HTTPS 地址，峰值建议保存在本站。跨域峰值文件需允许站点通过 CORS 读取。

没有匹配的 WAV 时可先省略 `peaks`，原有细进度条仍可用。MP3 等压缩音频可作为播放源，峰值工具只读取 WAV。新电脑按项目锁文件安装依赖即可，写作和预览时无需额外运行打包器。

### 对比两个版本

想让读者从起音开始比较两套设计时，在 `source/_data/audio.yml` 中登记两个单条资源，再用独立的组 ID 引用它们。已有资源只需新增最后一段。请替换示例路径，首次添加时删除文件末尾的空表 `{}`。

```yaml
sword-single:
  title: 单次挥刃
  src: /audio/sfx/sword-single.wav
  duration: "00:04"
sword-double:
  title: 双连击
  src: /audio/sfx/sword-double.wav
  duration: "00:06"
sword-compare:
  title: 剑刃的轻与重
  description: 留意两次碰撞之间的间隔。
  compare:
    mode: restart
    a: { label: 单次挥刃, audio: sword-single }
    b: { label: 双连击, audio: sword-double }
```

文章或作品正文中将以下标记单独成段，前后各空一行。

```markdown
{% audio sword-compare %}
```

- A、B 前缀由播放器添加。`label` 只填简短名称。`audio` 填两个不同的单条资源 ID，不嵌套其他对比组。要显示不同的波形、标记或时长，请分别配置在两个单条资源上。
- `restart` 适合节奏或长度不同的设计。播放中切换从新版本的 0 秒播放，暂停中切换停在 0 秒。音量、静音保持不变。重选当前版本不会打断播放。
- 如果某版隐藏或配置有误，页面仅展示可用的单条音频。若实际播放时地址失效，按控件提示重试，或切回可用版本。
- 使用原有 `hexo g`、`hexo s` 验证。注意先重启正在运行的旧版预览服务。此后只改资源表即可刷新，无需重写正文。

### 在同一位置切换

比较同一次挥刃的原声和混响版时，先从工程中导出两份**起点、终点和长度完全相同**的文件。保留混响尾音所需的时间，给较短的一版补静音。关闭会分别裁去首尾静音的导出选项。建议使用同一采样率的 WAV。

```yaml
sword-dry:
  title: 挥刃原声
  src: /audio/sfx/sword-dry.wav
  duration: "00:04"
sword-room:
  title: 石厅混响
  src: /audio/sfx/sword-room.wav
  duration: "00:04"
sword-space:
  title: 挥刃与金属碰撞
  description: 在原声和混响之间切换，留意碰撞后的余响。
  compare:
    mode: sync
    a: { label: 原声, audio: sword-dry }
    b: { label: 石厅混响, audio: sword-room }
```

在正文中单独写一行 `{% audio sword-space %}`。两版均可单独[添加波形和标记](#给音频添加波形)。已有的对比组若满足对齐要求，只需将 `compare.mode` 改为 `sync`。

- 每条音频最长 30 秒。建议填好时长。未填且没有可用峰值时，播放器会在首次试听时先读取元数据。跨域音频要允许来自站点的 CORS 读取，峰值文件的跨域配置需单独检查。
- 读者点击播放后才会获取并解码两版音频。播放中切换保留进度，暂停中切换保持原位置。默认保留原始响度，音量和静音共用。若要比较音色，可先在工程里匹配两版响度。
- 检查时可以在同一瞬态附近反复换版。播放器会核对解码帧数，但无法自动识别两条音频内部的时间偏移。若显示「当前从头切换」，见[同步试听排查](../troubleshooting.md#9-同步试听退回从头切换)。

### 循环试听

在 `source/_data/audio.yml` 的单条音频或对比组上增加 `loop`，与 `title` 同级。正文标记不变。省略或填写 `false` 隐藏按钮，填写 `true` 预选整段。也可以在上面的对比组中指定一个区间。

```yaml
sword-space:
  title: 挥刃与金属碰撞
  loop: { start: 0.95, end: 2.20, label: 金属余响 }
  compare:
    mode: sync
    a: { label: 原声, audio: sword-dry }
    b: { label: 石厅混响, audio: sword-room }
```

- 起止单位为秒，至少相隔 0.25 秒。省略 `label` 时优先沿用当前版本起止相同的标记名称。超出实际时长时提示并回退整段。短于 0.25 秒的素材只能循环整段。
- 对比组使用组上的配置，子项配置仅在单独引用时生效。`sync` 切换保留范围和位置。`restart` 切换时关闭循环，从头试听，再次开启时恢复该版本的范围。
- 循环默认关闭。点播放器右侧的双箭头图标，直接拖动波形或进度条上的左右边界，松手生效。拖动中按 Esc 可撤销本次修改。键盘用 Tab 选中边界，方向键微调 0.01 秒，按住 Shift 时每步 0.10 秒。
- 再点图标可从当前位置继续播放，点选区外的进度条或波形会退出循环并定位。修改只在本页当前播放器内保留，刷新后恢复作者预设。
- 试听时留意尾音回到起点时的接缝。尽量选取两端都安静的片段。短音频在 Web Audio 可用时按缓冲区循环，长于 30 秒、无法跨域解码或浏览器不支持时采用原生定位，可能有短暂停顿。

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
