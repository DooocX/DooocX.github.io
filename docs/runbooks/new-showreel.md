# Runbook — 发布一个新的 SHOWREEL 作品

## 步骤

1. **生成作品骨架**
   ```bash
   hexo new showreel "作品标题"
   ```
   会在 `source/_showreel/` 下生成 `.md` 文件，模板见 `scaffolds/showreel.md`。

2. **填写 front-matter**
   ```yaml
   ---
   title: 作品标题
   # seo_title: 作品搜索标题（可选，留空使用 title）
   date: 2026-04-27 11:20:00     # 改为作品页发布时间，默认按上海时间
   # published: false            # 暂不发布时取消注释
   cover: https://cdn.docxaudioblog.top/showreel/xxx-cover.png    # 16:9 封面
   duration: "2:35"                                                # 时长角标
   tools:                                                          # 工具标签
     - Wwise
     - Unity
   description: 一句话描述，兼作作品列表简介和搜索摘要
   # share_image: /images/covers/share.webp  # 可独立指定分享图
   video:
     # upload_date: "2025-04-02T15:00:00+08:00"  # 改为视频实际首次发布时间
     type: bilibili        # bilibili | mp4
     bvid: BVxxxxxxxx      # type=bilibili 时必填
     # src: /video/xxx.mp4  # type=mp4 时必填
   ---
   ```

3. **撰写创作说明**
   Markdown 正文部分描述创作思路、技术方案、工具使用等。
   正文也可以单独插入一行 `{% audio sword-swing %}`，前后各留一个空行。与博客共用[音频资源表和标记](./new-post.md#插入音频)，原有视频配置保持不变。
   如需波形或标注某个瞬态，按[给音频添加波形](./new-post.md#给音频添加波形)配置对应资源即可。
   如需从头试听两套方案，按[对比两个版本](./new-post.md#对比两个版本)登记资源组，正文引用组 ID 即可。
   原声与处理版已对齐时可选择[在同一位置切换](./new-post.md#在同一位置切换)，使用相同的正文标记。
   需要反复试听一段声音时，在单条音频或对比组上[配置循环试听](./new-post.md#循环试听)。
   含音频的作品页自动生成音频结构化数据。符合条件的视频与音频会同时关联到该作品页，见[音频检查](./new-post.md#检查音频结构化数据)。

4. **本地预览**
   ```bash
   hexo clean
   hexo server
   ```
   - 列表页：http://localhost:4000/showreel/
   - 详情页：http://localhost:4000/showreel/<slug>/

5. **部署 + 提交**
   见 `docs/runbooks/deploy.md`。

## 视频源说明

本机使用 `hexo s` 后可查看[结构化数据](http://localhost:4000/__seo/#data)。作品需要标题、简介、视频缩略图、有效的 B 站编号或 MP4 地址，以及 `video.upload_date` 才输出 VideoObject。视频发布时间与作品页日期独立，缺少时仍保留播放器、分享和面包屑。可选时长采用 `MM:SS` 或 `HH:MM:SS`。

| type | 必填字段 | 说明 |
|---|---|---|
| `bilibili` | `video.bvid` | B 站 iframe 嵌入，封面右下角自动带 Bilibili 角标 |
| `mp4` | `video.src` | 本地或 CDN 的 mp4 直链，`<video>` 播放 |

未来扩展 `youtube` / `cos` 等仅需在 `themes/Quiet/layout/_partial/showreel_player.ejs` 新增分支（见 `specs/showreel-feature-v1.1.0/spec.md`）。

## 背后逻辑（一般不动）

- 内容目录 `source/_showreel/` 是下划线前缀，Hexo 默认不渲染
- 自定义 generator `scripts/showreel.js` 扫描该目录、解析 front-matter、渲染 Markdown、生成列表页与详情页、计算邻接导航（上一部/下一部）
- 若要修改扫描逻辑或路由结构，必须先更新 `specs/showreel-feature-v1.1.0/spec.md`

## 注意事项

- `published: false` 或尚未到期的作品不会进入列表、详情、相邻导航和站内搜索。恢复发布或到期后重新运行 `hexo g`，检查后再部署。作品页的 `date` 与视频的 `video.upload_date` 分别管理。

- Windows 下新建 md 后，generator 会自动归一化 CRLF/BOM，无需手动处理（见 `docs/troubleshooting.md#hexo-generator`）
- 详情页顶部已内置对 fixed header 的避让 padding，无需在作品内容中额外处理
