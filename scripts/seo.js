'use strict';

const { stripHTML, unescapeHTML, full_url_for } = require('hexo-util');

// 页面与站点地图共用规范网址。仅明确开启时，才允许搜索引擎收录。
const urls = new Set();
// 仅 hexo s 注册本机检查页，静态构建不会生成预览路由。
let preview;
hexo.extend.filter.register('server_middleware', app => {
  preview = new Map();
  require('../tools/seo-preview/server')(app, hexo, preview, sitemap);
  require('../tools/mobile-preview/server')(app, hexo, preview);
}, 1);
const enabled = () => hexo.config.seo?.indexing === true;
const absolute = path => full_url_for.call(hexo, path.replace(/(^|\/)index\.html$/, '$1'));
const clean = value => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';

function summary(html) {
  if (!html) return '';
  const body = String(html)
    .replace(/<(script|style|pre|figure)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(?:p|div|li|h[1-6]|tr|td)>|<br\s*\/?>/gi, ' ');
  const text = clean(unescapeHTML(stripHTML(body)).replace(/&nbsp;/g, ' '));
  const chars = Array.from(text);
  return chars.length > 150 ? chars.slice(0, 149).join('').trimEnd() + '…' : text;
}

function collection(page, label) {
  const names = page.posts.limit(3).toArray().map(post => '《' + post.title + '》');
  return names.length ? label + '，包括' + names.join('、') + '。' : label + '。';
}

// 分享资源只使用 HTTPS 或站内路径，不把预览端口写入页面。
function resource(input) {
  const value = clean(input);
  if (!value || value.startsWith('#')) return;
  try {
    const url = new URL(value, absolute(''));
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {
    // 无效图片继续尝试下一项。
  }
}

function shareImage(page) {
  const theme = hexo.theme.config;
  const category = page.category || page.categories?.data?.[0]?.name;
  return [page.share_image, page.cover, theme.category_covers?.[category], hexo.config.seo?.default_share_image]
    .map(resource).find(Boolean);
}

// 不采用 Hexo 从文件系统推断的修改时间，与正文显示的日期保持一致。
function updatedDate(page) {
  const header = (page.raw || '').split(/^---[ \t]*\r?$/m, 2)[1] || '';
  if (!/^updated:[ \t]*['"]?\d{4}-\d{1,2}-\d{1,2}\b/m.test(header)) return;
  if (page.updated?.isValid() && page.updated.isAfter(page.date, 'day')) return page.updated.format('YYYY-MM-DD');
}

function breadcrumbs(page, seo) {
  const items = [];
  const add = (name, path) => {
    const item = absolute(path);
    if (item !== seo.canonical && !items.some(entry => entry.item === item)) items.push({ name, item });
  };
  add('首页', '');
  if (page.__post) {
    const category = page.categories?.data?.[0];
    if (category) add(category.name, category.path);
    else add('文章归档', hexo.config.archive_dir + '/');
  } else if (page.__showreel_post) {
    add('SHOWREEL', 'showreel/');
  } else if (page.category) {
    add('文章分类', hexo.config.category_dir + '/');
  } else if (page.tag) {
    add('文章标签', hexo.config.tag_dir + '/');
  } else if (page.archive) {
    const dir = hexo.config.archive_dir + '/';
    add('文章归档', dir);
    if (page.month) add(page.year + ' 年', dir + page.year + '/');
  }
  items.push({ name: seo.title, item: seo.canonical });
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, ...item }))
  };
}

function videoObject(page, seo) {
  const video = page.video || {};
  const thumbnailUrl = resource(page.cover) || resource(page.share_image);
  const published = video.upload_date;
  if (!published || !thumbnailUrl || !clean(page.title) || !clean(page.description)) return;
  const date = new Date(published);
  if (!Number.isFinite(date.valueOf()) || date > Date.now()) return;
  const data = {
    '@type': 'VideoObject', name: page.title, description: seo.description,
    url: seo.canonical, thumbnailUrl, uploadDate: date.toISOString()
  };
  if (video.type === 'bilibili' && /^BV[a-zA-Z0-9]{10}$/.test(video.bvid)) {
    const query = new URLSearchParams({ bvid: video.bvid, page: video.page || 1 });
    data.embedUrl = 'https://player.bilibili.com/player.html?' + query;
  } else if (video.type === 'mp4' && resource(video.src)) {
    data.contentUrl = resource(video.src);
  } else return;
  const duration = /^(?:(\d+):)?(\d+):([0-5]\d)$/.exec(page.duration || '');
  if (duration) {
    const [, hours, minutes, seconds] = duration;
    data.duration = 'PT' + (hours ? Number(hours) + 'H' : '') + Number(minutes) + 'M' + Number(seconds) + 'S';
  }
  return data;
}

const audioFormats = new Map([
  ['mp3', 'audio/mpeg'], ['wav', 'audio/wav'], ['m4a', 'audio/mp4'], ['aac', 'audio/aac'],
  ['ogg', 'audio/ogg'], ['opus', 'audio/ogg'], ['flac', 'audio/flac'], ['webm', 'audio/webm']
]);

function audioDuration(value) {
  // 资源解析已校验 MM:SS 或 HH:MM:SS。未知时长不从播放器选区或页面时长推断。
  if (!value) return;
  const [s, m, h] = value.split(':').reverse().map(Number);
  if (s || m || h) return 'PT' + (h ? h + 'H' : '') + (m ? m + 'M' : '') + (s ? s + 'S' : '');
}

function publicLink(value) {
  if (!/^(?:\/(?!\/)|https:\/\/[^/])/i.test(value) || /[\s\\<>"]/.test(value)) return;
  const href = resource(value);
  if (!href) return;
  const url = new URL(href);
  if (/(^|\.)localhost\.?$|^127\.|^0\.0\.0\.0$|^\[::1\]$/i.test(url.hostname)) return;
  return url;
}

// 仅展开最终正文中的可用单条音频。重复引用可补齐缺项，已知值以首次为准。
function audioObjects(page, seo) {
  if (!(page.__post || page.__showreel_post) || !Array.isArray(page.audioParts) ||
      page.published === false || page.date > Date.now()) return [];
  const objects = new Map();
  let merged = 0;
  let skipped = 0;
  for (const part of page.audioParts) {
    if (part?.unavailable) skipped++;
    if (!part?.src && !part?.variants) continue;
    for (const track of part.variants || [part]) {
      const url = publicLink(track.src);
      if (!url) {
        skipped++;
        hexo.log.warn('[audio] %s · 无法生成公开音频地址，已略过 %s', seo.canonical, track.title);
        continue;
      }
      // 同一文件的片段共用实体，查询串可能决定实际文件，必须保留。
      url.hash = '';
      const contentUrl = url.href;
      let item = objects.get(contentUrl);
      if (!item) {
        const extension = /\.([a-z0-9]+)$/i.exec(url.pathname)?.[1].toLowerCase();
        item = {
          '@type': 'AudioObject', '@id': contentUrl + '#audio', name: track.title,
          contentUrl, encodingFormat: audioFormats.get(extension)
        };
        objects.set(contentUrl, item);
      } else merged++;
      item.description ||= track.description || undefined;
      item.duration ||= audioDuration(track.duration);
      if (track.creator) item.creator ||= { '@type': 'Person', name: track.creator };
      if (track.license) item.license ||= publicLink(track.license)?.href;
    }
  }
  if (preview && (objects.size || skipped)) seo.audio = { merged, skipped };
  return [...objects.values()];
}

function structuredData(page, seo) {
  const url = seo.canonical;
  const graph = [];
  if (page.__index && !page.prev) {
    graph.push({ '@type': 'WebSite', name: seo.brand, url, description: seo.description, inLanguage: hexo.config.language });
  } else {
    const objects = audioObjects(page, seo);
    const audio = objects.length ? objects.map(item => ({ '@id': item['@id'] })) : undefined;
    if (page.__post) {
      graph.push({
        '@type': 'BlogPosting', headline: seo.title, url, mainEntityOfPage: url,
        description: seo.description, image: seo.image,
        author: { '@type': 'Person', name: clean(page.aubot) || hexo.config.author, url: absolute('about/') },
        datePublished: page.date.format(), dateModified: seo.updated, audio
      });
    } else if (page.layout === 'about') {
      // 仅选取公开资料，不序列化邮箱和项目链接。
      graph.push({
        '@type': 'Person', name: clean(page.aubot) || hexo.config.author, url,
        image: resource(page.portrait), jobTitle: clean(page.describe).replace(/^[^\p{L}\p{N}]+/u, '') || undefined
      });
    } else if (page.__showreel_post) {
      const video = videoObject(page, seo);
      if (audio) {
        if (video) video['@id'] = url + '#video';
        graph.push({
          '@type': 'WebPage', '@id': url, url, name: seo.title, audio,
          video: video ? { '@id': video['@id'] } : undefined
        });
      }
      if (video) graph.push(video);
    }
    graph.push(...objects, breadcrumbs(page, seo));
  }
  // 防止字段中的标签提前结束 JSON 数据岛。
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

function metadata(page, path) {
  const config = hexo.config;
  const seo = config.seo || {};
  const brand = clean(seo.site_name) || config.title;
  const suffix = page.current > 1 ? ' · 第 ' + page.current + ' 页' : '';
  let title = clean(page.title);
  let description = '';
  if (page.__index) {
    title = clean(seo.home_title) || brand;
    description = config.description;
  } else if (page.archive) {
    const period = (page.year ? page.year + ' 年' : '') + (page.month ? ' ' + page.month + ' 月' : '');
    title = (period ? period + ' · ' : '') + '文章归档';
    description = collection(page, '浏览 DocX ' + (period || '历年') + '发布的文章');
  } else if (page.category || page.tag) {
    const name = page.category || page.tag;
    title = name + (page.category ? ' 分类' : ' 标签');
    description = collection(page, '查看「' + name + '」' + (page.category ? '分类下' : '标签下') + '的文章');
  } else if (page.__showreel_list) {
    title = 'SHOWREEL · 游戏音频作品集';
    description = '观看 DocX 的游戏音频作品，了解每部作品的声音设计思路、制作过程和使用的工具。';
  } else if (page.__post || page.__showreel_post) {
    description = summary(page.excerpt) || summary(page.summaryContent ?? page.content);
  } else {
    const pages = {
      about: ['关于 DocX', '了解 DocX 的游戏音频工作经历、技术方向与参与作品。'],
      categories: ['文章分类', '按分类浏览 DocX 的游戏音频文章，查找 Wwise 笔记、音效设计和工具分享。'],
      tags: ['文章标签', '按标签查找游戏音频技术笔记、工作流和插件使用经验。'],
      links: ['友情链接', '浏览 DocX 收藏的博客和推荐站点。'],
      '404': ['页面未找到', '当前地址没有对应的页面，请返回首页或使用站内搜索。']
    };
    [title, description] = pages[page.layout] || [title, summary(page.content)];
  }

  const name = clean(page.seo_title) || title || brand;
  const missing = path === '404.html' || page.layout === '404';
  const canIndex = !missing && page.published !== false && !(page.date > Date.now());
  const canonical = missing ? '' : absolute(path);
  if (canIndex) urls.add(canonical);
  return {
    brand,
    title: name + suffix,
    description: (clean(page.description) || description || config.description) + suffix,
    canonical,
    indexable: enabled() && canIndex
  };
}

hexo.extend.filter.register('before_generate', () => {
  urls.clear();
  preview?.clear();
});

hexo.extend.filter.register('template_locals', locals => {
  const page = locals.page;
  const seo = metadata(page, locals.path);
  if (seo.canonical) {
    seo.image = shareImage(page);
    if (page.__post) seo.updated = updatedDate(page);
    seo.json = structuredData(page, seo);
  }
  page.seoMeta = seo;
  if (preview) {
    const type = page.__post ? '文章' : page.__showreel_list || page.__showreel_post ? '作品集'
      : page.__index ? '首页' : page.archive ? '归档'
        : page.category || page.tag || ['categories', 'tags'].includes(page.layout) ? '分类与标签' : '其他';
    preview.set(locals.path, {
      ...seo, file: locals.path, type, video: Boolean(page.__showreel_post && page.video?.type !== 'none'),
      missingUpload: Boolean(page.__showreel_post && !page.video?.upload_date)
    });
  }
  return locals;
}, 40); // 在 audio.js 的正文拆分与公开性校验（优先级 30）之后生成 JSON-LD。

function sitemap() {
  const entries = [...urls].sort().map(url =>
    '  <url><loc>' + url.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</loc></url>'
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>', ''
  ].join('\n');
}

hexo.extend.filter.register('after_generate', () => {
  // 允许爬虫读取页面里的 noindex。站内搜索索引不参与网页抓取。
  const robots = ['User-agent: *', 'Disallow: ' + hexo.config.root + 'search.json'];
  if (enabled()) {
    hexo.route.set('sitemap.xml', sitemap());
    robots.push('Sitemap: ' + absolute('sitemap.xml'));
  }
  hexo.route.set('robots.txt', robots.join('\n') + '\n');
});
