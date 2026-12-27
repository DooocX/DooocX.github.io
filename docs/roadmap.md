# 待办与规划 (Roadmap)

> 记录未来计划推进的改进项。落地后应从本文档移除，并在 `CHANGELOG.md` 顶部追加对应版本条目。

---

## 优先级 P2（功能扩展）

### 4. SHOWREEL 视频源扩展

- 当前仅支持 `bilibili` 与 `mp4` 两种源
- 计划支持 `youtube` / 自建 CDN（如腾讯云 COS）
- 扩展点：`_partial/showreel_player.ejs` 新增分支即可

---

## 优先级 P3（运维与工程化）

### 5. 旧文章图片链接迁移

- 旧文章仍使用 `https://cdn.jsdelivr.net/gh/DooocX/DocX_Images/...` 链接
- 计划：写批量替换脚本把旧链接迁移到七牛云 `cdn.docxaudioblog.top`
- 优先级低：jsDelivr 目前仍可访问，不迁移不影响功能

### 6. PicGo 图片上传优化

- 计划写 PicGo 插件实现"上传前自动 `path=YYYY/MM/` + 时间戳命名"
- 或改用自定义 rename 插件（`picgo-plugin-rename-file`）

### 7. 部署自动化

- 当前部署依赖本地 `hexo clean && hexo deploy`
- 可考虑 GitHub Actions：推送 `hexo` 分支后自动构建并部署到 `main`
- 收益：跨设备发文、避免本地 Node 版本差异
