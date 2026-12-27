'use strict';

const devices = [
  ['小屏手机', 320, 568], ['iPhone SE', 375, 667], ['Android 标准屏', 360, 800],
  ['iPhone 14', 390, 844], ['iPhone 15 Pro', 393, 852], ['iPhone Pro Max', 430, 932],
  ['Android 大屏', 412, 915], ['iPad', 768, 1024], ['iPad Pro', 1024, 1366]
];
const $ = id => document.getElementById(id);
const frame = $('preview');
const viewport = document.querySelector('.viewport');
const screenBox = document.querySelector('.screen');
const storageKey = 'docx:mobile-preview';
const valid = n => Number.isInteger(n) && n >= 240 && n <= 4096;
let saved;
try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { /* 关闭存储时沿用默认值 */ }
let w = valid(saved?.w) ? saved.w : 393;
let h = valid(saved?.h) ? saved.h : 852;
let theme = saved?.theme === 'dark' ? 'dark' : 'light';
let fit = true;
let current = '/';
let pending;
let activeDocument;
const routes = new Set();

function remember() {
  try { localStorage.setItem(storageKey, JSON.stringify({ w, h, theme, current })); } catch { /* 本次使用仍可继续 */ }
}

function status(text, warn = false) {
  $('status').textContent = text;
  $('status').classList.toggle('warn', warn);
}

function checkWidth() {
  cancelAnimationFrame(pending);
  pending = requestAnimationFrame(() => {
    const doc = frame.contentDocument;
    if (!doc?.body || doc !== activeDocument) return;
    const delta = doc.documentElement.scrollWidth - doc.documentElement.clientWidth;
    status(delta > 0 ? '横向溢出 ' + delta + ' px' : '无横向溢出', delta > 0);
  });
}

function scaleFrame() {
  const style = getComputedStyle(viewport);
  const x = viewport.clientWidth - 2 * parseFloat(style.paddingLeft);
  const y = viewport.clientHeight - 2 * parseFloat(style.paddingTop);
  const scale = fit ? Math.max(.01, Math.min(1, x / w, y / h)) : 1;
  screenBox.style.width = (w * scale) + 'px';
  screenBox.style.height = (h * scale) + 'px';
  frame.style.transform = 'scale(' + scale + ')';
  $('zoom').textContent = fit ? '适应窗口 ' + Math.round(scale * 100) + '%' : '实际尺寸 100%';
  checkWidth();
}

function dimensions() {
  $('width').value = frame.width = w;
  $('height').value = frame.height = h;
  $('size').textContent = w + ' × ' + h;
  const preset = devices.find(([, a, b]) => a === Math.min(w, h) && b === Math.max(w, h));
  $('device').value = preset?.[0] || '自定义';
  $('portrait').setAttribute('aria-pressed', h >= w);
  $('landscape').setAttribute('aria-pressed', w > h);
  scaleFrame();
}

// 只改预览文档。框内的主题按钮也由预览工具接管，不写入网站的 theme 偏好。
function appearance() {
  $('light').setAttribute('aria-pressed', theme === 'light');
  $('dark').setAttribute('aria-pressed', theme === 'dark');
  const doc = frame.contentDocument;
  if (!doc) return;
  doc.documentElement.dataset.theme = theme;
  for (const button of doc.querySelectorAll('#theme-toggle, #sidebar-theme-toggle')) {
    button.setAttribute('aria-pressed', theme === 'dark');
  }
  for (const icon of doc.querySelectorAll('.icon-sun, .icon-moon')) {
    icon.style.display = icon.classList.contains('icon-moon') === (theme === 'dark') ? 'inline' : 'none';
  }
  doc.querySelector('iframe.giscus-frame')?.contentWindow.postMessage(
    { giscus: { setConfig: { theme } } }, 'https://giscus.app'
  );
}

function navigate(path) {
  if (!routes.has(path)) return;
  status('载入中…');
  if (!activeDocument) watchNavigation();
  frame.src = path;
}

const contentSize = new ResizeObserver(checkWidth);
const changes = new MutationObserver(checkWidth);

// 切页后尽早接管主题，不必等到图床、评论和播放器都加载完毕。
let watching;
function watchNavigation() {
  cancelAnimationFrame(watching);
  const previous = frame.contentDocument;
  function watch() {
    const doc = frame.contentDocument;
    if (!doc) return;
    if (previous === doc || doc.readyState === 'loading') {
      watching = requestAnimationFrame(watch);
      return;
    }
    connect();
  }
  watching = requestAnimationFrame(watch);
}

function connect() {
  const doc = frame.contentDocument;
  if (doc?.URL === 'about:blank') return;
  cancelAnimationFrame(watching);
  if (doc && doc === activeDocument) return;
  contentSize.disconnect();
  changes.disconnect();
  if (!doc?.body) return status('无法显示该页面', true);
  activeDocument = doc;
  // 系统配色改变后仍以预览器选择的主题为准。
  doc.defaultView.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    requestAnimationFrame(appearance);
  });
  doc.defaultView.addEventListener('pagehide', watchNavigation, { once: true });
  doc.documentElement.style.scrollbarWidth = 'none';
  let path = doc.location.pathname.replace(/\/index\.html$/, '/');
  if (routes.has(path + '/')) path += '/';
  if (!routes.has(path)) return status('页面未收录，请重新选择', true);
  current = path;
  $('page').value = path;
  $('original').href = path;
  doc.addEventListener('click', event => {
    if (!event.target.closest('#theme-toggle, #sidebar-theme-toggle')) return;
    event.preventDefault();
    event.stopPropagation();
    theme = theme === 'dark' ? 'light' : 'dark';
    appearance();
    remember();
  }, true);
  appearance();
  if (doc.readyState === 'interactive') doc.addEventListener('DOMContentLoaded', appearance, { once: true });
  remember();
  contentSize.observe(doc.body);
  changes.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'open', 'hidden'] });
  doc.addEventListener('load', checkWidth, true);
  doc.addEventListener('transitionend', checkWidth);
  checkWidth();
}
frame.addEventListener('load', connect);

for (const [name, width, height] of devices) {
  $('device').add(new Option(name + ' · ' + width + ' × ' + height, name));
}
$('device').add(new Option('自定义'));
$('device').onchange = () => {
  const preset = devices.find(([name]) => name === $('device').value);
  if (!preset) return $('width').select();
  const [, a, b] = preset;
  [w, h] = w > h ? [b, a] : [a, b];
  dimensions();
  remember();
};
for (const id of ['width', 'height']) {
  $(id).onchange = () => {
    const n = $(id).valueAsNumber;
    if (!valid(n)) {
      $(id).reportValidity();
      $(id).value = id === 'width' ? w : h;
      return;
    }
    if (id === 'width') w = n;
    else h = n;
    dimensions();
    remember();
  };
}
for (const id of ['portrait', 'landscape']) {
  $(id).onclick = () => {
    if ((id === 'landscape') !== (w > h)) [w, h] = [h, w];
    dimensions();
    remember();
  };
}
for (const id of ['light', 'dark']) {
  $(id).onclick = () => { theme = id; appearance(); remember(); };
}
$('zoom').onclick = () => { fit = !fit; scaleFrame(); };
$('page').onchange = () => navigate($('page').value);
$('reload').onclick = () => loadPages(current);
new ResizeObserver(scaleFrame).observe(viewport);

async function loadPages(path) {
  try {
    const response = await fetch('/__mobile/pages.json');
    if (!response.ok) throw new Error();
    const pages = await response.json();
    const groups = ['首页', '文章', '作品集', '归档', '分类与标签', '其他'];
    const list = document.createDocumentFragment();
    routes.clear();
    for (const name of groups) {
      const group = document.createElement('optgroup');
      group.label = name;
      for (const item of pages.filter(p => p.type === name).sort((a, b) => a.file.localeCompare(b.file))) {
        const url = new URL('/' + item.file.replace(/(^|\/)index\.html$/, '$1'), location.origin);
        if (url.origin !== location.origin) continue;
        routes.add(url.pathname);
        const title = url.pathname === '/' ? '首页' : item.title;
        group.append(new Option(title, url.pathname));
      }
      if (group.childElementCount) list.append(group);
    }
    if (!routes.size) throw new Error();
    $('page').replaceChildren(list);
    $('page').disabled = false;
    navigate(routes.has(path) ? path : '/');
  } catch {
    status('页面列表暂不可用，请刷新重试', true);
  }
}

dimensions();
appearance();
loadPages(saved?.current);
