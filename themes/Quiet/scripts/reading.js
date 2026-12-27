'use strict';

const { createHash } = require('node:crypto');

// 仅调整搜索标题或摘要时，保留读者上次的位置。
function readingVersion(page) {
  const raw = (page.raw || page.content || '').replace(/\r\n/g, '\n');
  const source = raw.replace(/^---\n[\s\S]*?\n---(?=\n|$)/, header =>
    header.replace(/^(?:seo_title|description|share_image):[^\n]*\n/gm, ''));
  return createHash('sha256').update(source).digest('hex').slice(0, 16);
}

// Hexo 每次重新生成时刷新 locals。同一轮渲染共用文章和系列索引。
hexo.locals.set('postReading', () => {
  const posts = new Map();
  const series = new Map();
  const byPath = (a, b) => a.path.localeCompare(b.path);
  const names = items => new Set(items.map(item => item.name));

  for (const post of hexo.locals.get('posts').toArray()) {
    if (!post.published || post.date.valueOf() > Date.now()) continue;
    const group = typeof post.series === 'string' ? post.series.trim() : '';
    const number = Number(post.series_order);
    const order = Number.isSafeInteger(number) && number > 0 ? number : Infinity;
    const item = {
      post, path: post.path, date: post.date.valueOf(), group, order,
      categories: names(post.categories.toArray()), tags: names(post.tags.toArray())
    };
    posts.set(item.path, item);
    if (!group) continue;
    if (!series.has(group)) series.set(group, []);
    series.get(group).push(item);
  }

  for (const [name, chapters] of series) {
    chapters.sort((a, b) => a.order - b.order || a.date - b.date || byPath(a, b));
    chapters.forEach((item, i) => {
      if (i && Number.isFinite(item.order) && item.order === chapters[i - 1].order) {
        hexo.log.warn(`[系列] 《${name}》序号 ${item.order} 重复：${chapters[i - 1].path}、${item.path}`);
      }
    });
  }

  function recommend(current) {
    const matches = [];
    for (const other of posts.values()) {
      if (other === current || (current.group && other.group === current.group)) continue;
      let score = [...other.categories].some(name => current.categories.has(name)) ? 3 : 0;
      for (const tag of other.tags) if (current.tags.has(tag)) score += 2;
      if (score) matches.push({ item: other, score });
    }
    matches.sort((a, b) => b.score - a.score || b.item.date - a.item.date || byPath(a.item, b.item));
    return matches.slice(0, 3).map(match => match.item.post);
  }

  return page => {
    const current = posts.get(page.path);
    const chapters = series.get(current?.group) || [];
    return {
      group: chapters.length > 1 ? current.group : '',
      chapters: chapters.map(item => item.post),
      index: chapters.indexOf(current),
      related: current && page.related !== false ? recommend(current) : [],
      version: readingVersion(page)
    };
  };
});
