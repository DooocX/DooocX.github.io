'use strict';

const path = require('path');
const fs = require('fs');
const { escapeHTML } = require('hexo-util');

// hexo s 的默认路由没有文件长度和 Range 支持，浏览器可能把本地音频当作直播流。
// 复用 hexo-server 的静态文件服务，只接管已生成路由的音频文件。
hexo.extend.filter.register('server_middleware', app => {
  if (hexo.env.args?.static || hexo.env.args?.s) return;
  const serve = require('serve-static')(hexo.source_dir, { index: false, redirect: false });
  app.use(hexo.config.root, (req, res, next) => {
    const pathname = req.url.split('?')[0];
    if (!/\.(?:mp3|wav|m4a|aac|ogg|opus|flac|webm)$/i.test(pathname)) return next();
    let file;
    try {
      file = decodeURIComponent(pathname.slice(1));
    } catch {
      res.statusCode = 400;
      return res.end();
    }
    if (!hexo.route.list().includes(file)) return next();
    serve(req, res, next);
  });
}, 2);

// 文章可能长期留在 Hexo 数据库里。只缓存标记，每轮生成再查询资源表。
const marker = /<docx-audio data-id="([a-z0-9!-]*)"><\/docx-audio>/g;
const audioId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function placeholder(value) {
  const id = value.trim();
  const key = !id || audioId.test(id) ? id : '!';
  return '<docx-audio data-id="' + key + '"></docx-audio>';
}

hexo.extend.tag.register('audio', args => placeholder(args.join(' ')));

// 作品不执行 Nunjucks。只处理 Markdown 生成的独立段落，保留代码和其他模板示例。
hexo.extend.filter.register('showreel_content', html =>
  html.replace(/<p>\s*\{%\s*audio\b([^{}<>\n]*?)%\}\s*<\/p>/g, (_, id) => placeholder(id))
);

// 代码示例在文章中可能被 Hexo 编码为数字实体。写法留在正文，摘要与字数忽略它。
function withoutExamples(html) {
  return html.replace(/(?:\{|&#123;)%\s*audio\b[^%<>\n]*%(?:\}|&#125;)/g, '');
}

hexo.extend.filter.register('after_post_render', post => {
  if (typeof post.excerpt === 'string') post.excerpt = withoutExamples(post.excerpt.replace(marker, ''));
  return post;
}, 20);

hexo.extend.filter.register('template_locals', locals => {
  const { page } = locals;
  if ((page.__post || page.__showreel_post) && page.content?.includes('audio')) {
    page.summaryContent = withoutExamples(page.content.replace(marker, ''));
  }
  return locals;
}, 5);

// Hexo 对空 YAML 会跳过数据库更新，清空资源表时显式覆盖上一轮条目。
const tablePath = path.join(hexo.source_dir, '_data', 'audio.yml');
hexo.extend.filter.register('after_render:json', (data, file) => {
  if (data == null && file.path && path.normalize(file.path) === tablePath) return {};
  return data;
});

function validSource(src) {
  if (typeof src !== 'string' || /[\s\\<>"\u0000-\u001f]/.test(src)) return false;
  if (!/^(?:\/(?!\/)|https:\/\/[^/])/i.test(src)) return false;
  try {
    const url = new URL(src, 'https://localhost');
    return !url.username && !url.password && !url.pathname.endsWith('/');
  } catch {
    return false;
  }
}

function validPeaks(url) {
  return validSource(url) && /\.json$/i.test(new URL(url, 'https://localhost').pathname);
}

// 只发布浏览器需要的 ESM 文件和许可。没有公开波形的站点无需复制库。
hexo.extend.generator.register('audio_wave_vendor', ({ data }) => {
  const enabled = Object.values(data.audio || {}).some(entry =>
    entry && (entry.published === undefined || entry.published === true) && validPeaks(entry.peaks)
  );
  if (!enabled) return [];
  const dist = path.dirname(require.resolve('wavesurfer.js'));
  return [
    { path: 'js/vendor/wavesurfer.esm.js', data: fs.readFileSync(path.join(dist, 'wavesurfer.esm.js')) },
    { path: 'js/vendor/wavesurfer.LICENSE.txt', data: fs.readFileSync(path.join(dist, '..', 'LICENSE')) }
  ];
});

function waveOptions(entry, id, warn) {
  if (entry.peaks == null) return {};
  if (!validPeaks(entry.peaks)) {
    warn(id + ' 的峰值地址无效，保留普通进度条');
    return {};
  }
  const markers = [];
  const items = Array.isArray(entry.markers) ? entry.markers : [];
  for (const item of items) {
    if (!Number.isFinite(item?.start) || item.start < 0 || typeof item.label !== 'string' || !item.label.trim()) continue;
    if (item.end != null && (!Number.isFinite(item.end) || item.end <= item.start)) continue;
    markers.push({ start: item.start, end: item.end, label: item.label.trim() });
  }
  if (entry.markers != null && (!Array.isArray(entry.markers) || items.length !== markers.length)) {
    warn(id + ' 已忽略格式错误的波形标记');
  }
  return { peaks: entry.peaks, markers };
}

// 对比组只允许引用单条资源。模板和索引共用这里的公开状态与错误回退规则。
function resolveComparison(entry, id, table, warn) {
  const { compare } = entry;
  if (['src', 'peaks', 'duration', 'markers'].some(key => Object.hasOwn(entry, key))) {
    warn(id + ' 的音频地址、时长、波形和标记应配置在各版本上，已忽略组内这些字段');
  }
  if (!['restart', 'sync'].includes(compare?.mode)) {
    warn(id + ' 的 compare.mode 应为 restart 或 sync，将从头切换');
  }
  const variants = [];
  let invalid = false;
  for (const key of ['a', 'b']) {
    const item = compare?.[key];
    const childId = item?.audio;
    const problem = reason => {
      invalid = true;
      warn(id + ' 的版本 ' + key.toUpperCase() + ' · ' + reason);
    };
    if (typeof childId !== 'string' || !audioId.test(childId)) {
      problem('缺少有效的 audio 资源 ID');
      continue;
    }
    if (table[childId]?.published === false) continue;
    if (childId === id || table[childId]?.compare !== undefined) {
      problem('不能引用自身或其他对比组 ' + childId);
      continue;
    }
    if (typeof item.label !== 'string' || !item.label.trim()) {
      problem('缺少版本名称 label');
      continue;
    }
    if (variants.length && childId === compare.a.audio) {
      problem('两版使用了相同的资源 ID ' + childId);
      continue;
    }
    const track = resolveTrack(childId, table, problem);
    if (track) variants.push({ ...track, label: key.toUpperCase() + ' ' + item.label.trim() });
  }
  if (!variants.length) return invalid ? { unavailable: true } : null;
  if (variants.length === 1) return variants[0];
  return {
    title: entry.title.trim(),
    description: typeof entry.description === 'string' ? entry.description.trim() : '',
    mode: compare.mode === 'sync' ? 'sync' : 'restart',
    variants
  };
}

function resolveTrack(id, table, warn) {
  if (!id || id === '!') return warn(id ? 'ID 格式无效' : '缺少 ID');
  const entry = table && Object.hasOwn(table, id) && table[id];
  if (!entry) return warn('资源表中没有 ' + id);
  if (entry.published === false) return null;
  if (entry.published !== undefined && entry.published !== true) return warn(id + ' 的 published 应为布尔值');
  if (typeof entry.title !== 'string' || !entry.title.trim()) return warn(id + ' 缺少标题');
  if (entry.compare !== undefined) return resolveComparison(entry, id, table, warn);
  if (!validSource(entry.src)) return warn(id + ' 的音频地址无效');
  const duration = typeof entry.duration === 'string' && /^(?:\d{2}:)?[0-5]\d:[0-5]\d$/.test(entry.duration)
    ? entry.duration : '';
  return {
    title: entry.title.trim(),
    src: entry.src,
    description: typeof entry.description === 'string' ? entry.description.trim() : '',
    creator: typeof entry.creator === 'string' ? entry.creator.trim() : '',
    license: typeof entry.license === 'string' ? entry.license.trim() : '',
    duration,
    ...waveOptions(entry, id, warn)
  };
}

// 索引先于模板生成。只拼入已公开的可见文本，地址和控件都不进入索引。
hexo.extend.filter.register('audio_search_text', (html, table) =>
  withoutExamples(html).replace(marker, (_, id) => {
    const track = resolveTrack(id, table, () => null);
    return track?.title ? ' ' + escapeHTML(track.title + ' ' + track.description) + ' ' : ' ';
  })
);

// 循环只读取正文引用的条目，组内的单条资源可以另有自己的循环配置。
function loopOptions(value, id, warn) {
  if (value == null || value === false) return null;
  if (value === true) return {};
  const { start, end, label } = value;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end - start < 0.25 - 1e-9) {
    warn(id + ' 的循环范围无效，回退为整段循环');
    return { invalid: true };
  }
  return { start, end, label: typeof label === 'string' ? label.trim() : '' };
}

// 在标题层级规范化之后拆分正文。保留 page.content 给目录、字数和 SEO 摘要。
hexo.extend.filter.register('template_locals', locals => {
  const { page, site } = locals;
  if (!(page.__post || page.__showreel_post) || !page.content?.includes('<docx-audio ')) return locals;
  const warn = reason => {
    const source = page.source || '_showreel/' + page.slug + '.md';
    hexo.log.warn('[audio] ' + source + ' · ' + reason);
    return { unavailable: true };
  };
  page.audioParts = page.content.split(marker).map((part, index) => {
    if (index % 2 === 0) return part;
    const track = resolveTrack(part, site.data.audio, warn);
    if (track?.title) track.loop = loopOptions(site.data.audio[part].loop, part, warn);
    return track;
  });
  page.hasAudio = page.audioParts.some(part => part?.src || part?.variants);
  page.hasSyncAudio = page.audioParts.some(part => part?.mode === 'sync');
  page.hasLoopAudio = page.audioParts.some(part => part?.loop);
  page.hasWaveform = page.audioParts.some(part => part?.peaks || part?.variants?.some(v => v.peaks));
  return locals;
}, 30);
