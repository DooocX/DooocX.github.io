'use strict';

const { stripHTML, unescapeHTML } = require('hexo-util');

// 仅索引可阅读的文字，保留段落边界，避免把相邻段落拼成一个词。
function plainText(html) {
  const text = String(html || '')
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(?:br|p|div|li|h[1-6]|tr|td|pre)\b[^>]*>/gi, ' ');
  return unescapeHTML(stripHTML(text)).replace(/&nbsp;|\s+/g, ' ').trim();
}

hexo.extend.generator.register('search', async function (locals) {
  const root = this.config.root;
  const dates = new Intl.DateTimeFormat('sv-SE', { timeZone: this.config.timezone || undefined });
  const entries = [];
  function add(item, type, keywords) {
    const date = item.date.valueOf();
    if (date > Date.now()) return;
    const content = hexo.execFilterSync('audio_search_text', item.content || '', { args: [locals.data.audio] });
    entries.push({
      type,
      title: String(item.title || ''),
      path: root + item.path,
      date: Number.isFinite(date) ? dates.format(date) : '',
      keywords: [...new Set(keywords)].join(' · '),
      // 文章的 description 用于外部搜索摘要，作品的 description 则是公开展示的简介。
      text: plainText(type === 'post' ? content : [item.description, content].filter(Boolean).join(' '))
    });
  }
  for (const post of locals.posts.toArray()) {
    if (!post.published) continue;
    const topics = [...post.categories.toArray(), ...post.tags.toArray()];
    add(post, 'post', topics.map(topic => topic.name));
  }
  for (const work of await locals.showreelItems) {
    add(work, 'showreel', work.tools);
  }
  return { path: 'search.json', data: JSON.stringify(entries) };
});
