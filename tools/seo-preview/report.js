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

function durationLabel(value) {
  if (!value) return '时长未填';
  const parts = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value);
  if (!parts) return '时长格式异常';
  return parts.slice(1).map((n, i) => n ? n + ' ' + ['小时', '分', '秒'][i] : '').filter(Boolean).join(' ');
}

// 直接核对最终图谱，预览页只展示地址，不请求或解码音频。
function audioReport(card, page, graph) {
  const tracks = graph.filter(item => item['@type'] === 'AudioObject');
  if (!tracks.length && !page.audio) return;
  const { merged = 0, skipped = 0 } = page.audio || {};
  const parent = graph.find(item => ['BlogPosting', 'WebPage'].includes(item['@type']));
  const refs = Array.isArray(parent?.audio) ? parent.audio : [];
  const ids = new Set(refs.map(ref => ref['@id']));
  const files = new Set(tracks.map(item => item.contentUrl));
  const linked = tracks.length === refs.length && ids.size === refs.length && files.size === tracks.length &&
    tracks.every(item => item.name && /^https:\/\//.test(item.contentUrl) &&
      item['@id'] === item.contentUrl + '#audio' && ids.has(item['@id']));
  const missing = tracks.filter(item => !item.duration || !item.encodingFormat).length;
  const stats = [tracks.length + ' 个音频文件', '合并 ' + merged + ' 次重复引用'];
  if (tracks.length) stats.push(linked ? '页面关联正常' : '请核对地址、名称与引用');
  if (missing) stats.push(missing + ' 个文件缺少可选信息');
  card.append(element('p', stats.join(' · '), linked ? 'audio-stats' : 'notice'));
  if (skipped) card.append(element('p', '已跳过 ' + skipped + ' 项不可用资源，请检查构建日志。', 'notice'));
  if (!tracks.length) return;
  const list = element('ul', '', 'audio-files');
  for (const item of tracks) {
    const row = element('li');
    const label = element('div', item.name || '缺少名称');
    label.append(element('span', [durationLabel(item.duration), item.encodingFormat || '格式未知'].join(' · ')));
    row.append(label, element('small', item.contentUrl || '缺少地址'));
    list.append(row);
  }
  card.append(list);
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
  for (const type of new Set(types)) tags.append(element('code', type));
  card.append(tags);
  if (trail) card.append(element('p', trail.itemListElement.map(item => item.name).join('  ›  ')));
  audioReport(card, page, graph);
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
  const audioOnly = location.hash === '#audio';
  const view = audioOnly ? 'data' : ['#share', '#data'].includes(location.hash) ? location.hash.slice(1) : 'search';
  for (const tab of document.querySelectorAll('.views a')) {
    tab.setAttribute('aria-current', tab.hash === '#' + view ? 'page' : 'false');
  }
  for (const btn of filters.children) {
    const audio = btn.textContent === '含音频';
    if (audio) btn.hidden = view !== 'data';
    btn.setAttribute('aria-pressed', String(audioOnly ? audio : filter === btn.textContent));
  }
  const selected = pages.filter(page => (audioOnly ? page.audio : filter === '全部' || filter === page.type) &&
    (view === 'search' || page.canonical));
  const priority = page => {
    if (view === 'share' && page.image) return page.type === '文章' ? 0 : 1;
    if (view === 'data' && page.audio) return 0;
    if (view === 'data' && page.video) return 1;
    if (page.type === '首页' || page.file === 'about/index.html') return 2;
    return 3 + groups.indexOf(page.type);
  };
  selected.sort((a, b) => priority(a) - priority(b) || a.file.localeCompare(b.file, 'zh-CN'));
  const caption = {
    search: '搜索摘要示意，点击标题查看本地页面。',
    share: '按当前分享元数据模拟，实际呈现由分享平台决定。',
    data: '本地检查 JSON-LD 与导航层级，展开可查阅具体字段。'
  };
  count.textContent = audioOnly && !selected.length ? '当前没有引用音频的页面。' : selected.length + ' 个页面 · ' + caption[view];
  list.className = view;
  list.replaceChildren(...selected.map({ search: searchCard, share: shareCard, data: dataCard }[view]));
}

fetch('/__seo/cards.json').then(response => response.json()).then(data => {
  pages = data;
  document.getElementById('status').textContent = pages.some(page => page.indexable) ? '已允许收录' : '暂不收录';
  for (const name of [...groups, '含音频']) {
    const btn = element('button', name);
    btn.onclick = () => {
      if (name === '含音频') {
        location.hash = 'audio';
        return;
      }
      filter = name;
      if (location.hash === '#audio') location.hash = 'data';
      else render();
    };
    filters.append(btn);
  }
  window.addEventListener('hashchange', render);
  render();
}).catch(() => { count.textContent = '加载失败，请刷新本机预览。'; });
