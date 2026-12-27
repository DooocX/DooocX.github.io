'use strict';

const list = document.getElementById('list');
const filters = document.getElementById('filters');
const count = document.getElementById('count');
const groups = ['全部', '首页', '文章', '作品集', '归档', '分类与标签', '其他'];
let filter = '全部';
let pages = [];

function element(tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function link(page) {
  const a = element('a', page.title);
  a.href = '/' + page.file.replace(/index\.html$/, '');
  return a;
}

function searchCard(page) {
  const card = element('article');
  const source = element('div', '', 'source');
  const icon = element('img');
  icon.src = '/image/logo.png';
  icon.alt = '';
  icon.width = icon.height = 30;
  const info = element('div', page.brand);
  info.append(element('small', page.canonical ? decodeURI(page.canonical) : '404 · 不纳入站点地图'));
  source.append(icon, info);
  const heading = element('h2');
  heading.append(link(page));
  card.append(source, heading, element('p', page.description));
  return card;
}

function shareCard(page) {
  const card = element('article');
  const a = link(page);
  const info = element('div', '', 'info');
  const domain = element('small', new URL(page.canonical).hostname);
  a.replaceChildren();
  if (page.image) {
    const img = element('img');
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => {
      img.remove();
      domain.append(' · 图片加载失败');
    }, { once: true });
    const url = new URL(page.image);
    img.src = url.origin === new URL(page.canonical).origin ? url.pathname + url.search : url.href;
    a.append(img);
  }
  info.append(element('h2', page.title), element('p', page.description), domain);
  a.append(info);
  card.append(a);
  return card;
}

function dataCard(page) {
  const card = element('article');
  const heading = element('h2');
  heading.append(link(page));
  card.append(heading);
  let graph;
  try {
    graph = JSON.parse(page.json)['@graph'];
    if (!Array.isArray(graph) || !graph.length) throw new Error();
  } catch {
    card.append(element('p', '未能解析 JSON-LD，请检查输出。'));
    return card;
  }
  const trail = graph.find(item => item['@type'] === 'BreadcrumbList');
  const types = graph.map(item => item['@type']);
  const tags = element('div', '', 'types');
  for (const type of types) tags.append(element('code', type));
  card.append(tags);
  if (trail) card.append(element('p', trail.itemListElement.map(item => item.name).join('  ›  ')));
  if (page.video && !types.includes('VideoObject')) {
    card.append(element('p', page.missingUpload
      ? '未生成 VideoObject。请补充视频首次发布时间 video.upload_date。'
      : '未生成 VideoObject。请核对视频地址、封面、简介和首次发布时间。', 'notice'));
  }
  const details = element('details');
  details.append(element('summary', '查看 JSON-LD'), element('pre', JSON.stringify(JSON.parse(page.json), null, 2)));
  card.append(details);
  return card;
}

function render() {
  const view = ['#share', '#data'].includes(location.hash) ? location.hash.slice(1) : 'search';
  for (const tab of document.querySelectorAll('.views a')) {
    tab.setAttribute('aria-current', tab.hash === '#' + view ? 'page' : 'false');
  }
  for (const btn of filters.children) btn.setAttribute('aria-pressed', String(filter === btn.textContent));
  const selected = pages.filter(page => (filter === '全部' || filter === page.type) && (view === 'search' || page.canonical));
  const priority = page => {
    if (view === 'share' && page.image) return page.type === '文章' ? 0 : 1;
    if (view === 'data' && page.video) return 0;
    if (page.type === '首页' || page.file === 'about/index.html') return 2;
    return 3 + groups.indexOf(page.type);
  };
  selected.sort((a, b) => priority(a) - priority(b) || a.file.localeCompare(b.file, 'zh-CN'));
  const caption = {
    search: '搜索摘要示意，点击标题查看本地页面。',
    share: '按当前分享元数据模拟，实际呈现由分享平台决定。',
    data: '本地检查 JSON-LD 与导航层级，展开可查阅具体字段。'
  };
  count.textContent = selected.length + ' 个页面 · ' + caption[view];
  list.className = view;
  list.replaceChildren(...selected.map({ search: searchCard, share: shareCard, data: dataCard }[view]));
}

fetch('/__seo/cards.json').then(response => response.json()).then(data => {
  pages = data;
  document.getElementById('status').textContent = pages.some(page => page.indexable) ? '已允许收录' : '暂不收录';
  for (const name of groups) {
    const btn = element('button', name);
    btn.onclick = () => { filter = name; render(); };
    filters.append(btn);
  }
  window.addEventListener('hashchange', render);
  render();
}).catch(() => { count.textContent = '加载失败，请刷新本机预览。'; });
