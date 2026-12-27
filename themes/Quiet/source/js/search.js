(() => {
  'use strict';

  const trigger = document.getElementById('site-search-open');
  const dialog = document.getElementById('site-search');
  if (!trigger || !dialog) return;
  const input = dialog.querySelector('input');
  const status = dialog.querySelector('.search-message');
  const retry = dialog.querySelector('.search-retry');
  const results = dialog.querySelector('#search-results');
  let entries;
  let loading = false;
  let selected = -1;
  let links = [];

  function element(name, className, text) {
    const node = document.createElement(name);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // 查询词只按普通文本处理，索引中的 HTML 示例也按原文显示。
  function highlight(node, text, pattern) {
    let last = 0;
    for (const match of text.matchAll(pattern)) {
      node.append(text.slice(last, match.index), element('mark', '', match[0]));
      last = match.index + match[0].length;
    }
    node.append(text.slice(last));
  }

  function rank(entry, terms) {
    const fields = [entry.title, entry.keywords, entry.text].map(value => value.toLowerCase());
    let score = 0;
    for (const term of terms) {
      const field = fields.findIndex(value => value.includes(term));
      if (field < 0) return 0;
      score += [8, 4, 1][field];
    }
    return score;
  }

  function excerpt(entry, pattern) {
    const metadata = entry.keywords.search(pattern) >= 0;
    if (metadata && (entry.type === 'showreel' || entry.title.search(pattern) < 0)) {
      return entry.keywords;
    }
    const start = Math.max(0, entry.text.search(pattern) - 18);
    const end = start + 86;
    return (start ? '…' : '') + entry.text.slice(start, end) + (end < entry.text.length ? '…' : '');
  }

  function resultLink(entry, pattern) {
    const link = element('a', 'search-result');
    link.id = 'search-option-' + links.length;
    link.href = entry.path;
    link.tabIndex = -1;
    link.setAttribute('role', 'option');
    link.setAttribute('aria-selected', 'false');
    const title = element('strong', 'search-title');
    const date = element('time', 'search-date', entry.date);
    const snippet = element('span', 'search-excerpt');
    highlight(title, entry.title, pattern);
    highlight(snippet, excerpt(entry, pattern), pattern);
    link.append(title, date, snippet);
    links.push(link);
    return link;
  }

  function select(index) {
    links[selected]?.setAttribute('aria-selected', 'false');
    selected = index;
    const link = links[index];
    link.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', link.id);
    link.scrollIntoView({ block: 'nearest' });
  }

  function render() {
    selected = -1;
    links = [];
    results.replaceChildren();
    results.hidden = true;
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded', 'false');
    const terms = [...new Set(input.value.trim().toLowerCase().split(/\s+/).filter(Boolean))];
    if (!entries) {
      status.textContent = loading ? '正在加载搜索索引…' : '搜索暂时不可用';
      return;
    }
    status.textContent = '';
    if (!terms.length) return;

    const escaped = terms.sort((a, b) => b.length - a.length)
      .map(term => term.replace(/[.*+?^$()|[\]\\]/g, '\\$&'));
    const pattern = new RegExp(escaped.join('|'), 'gi');
    const matches = entries.map(entry => ({ entry, score: rank(entry, terms) }))
      .filter(item => item.score)
      .sort((a, b) => b.score - a.score || b.entry.date.localeCompare(a.entry.date));

    for (const [type, label] of [['post', '文章'], ['showreel', 'SHOWREEL']]) {
      const group = matches.filter(item => item.entry.type === type);
      if (!group.length) continue;
      const section = element('div', 'search-group');
      section.setAttribute('role', 'group');
      section.setAttribute('aria-label', label);
      const heading = element('div', 'search-label', label);
      heading.setAttribute('aria-hidden', 'true');
      section.append(heading);
      for (const item of group) section.append(resultLink(item.entry, pattern));
      results.append(section);
    }
    if (!links.length) {
      status.textContent = '没有找到相关内容，试试其他关键词';
      return;
    }
    results.hidden = false;
    results.scrollTop = 0;
    input.setAttribute('aria-expanded', 'true');
  }

  async function load() {
    if (entries || loading) return;
    loading = true;
    retry.hidden = true;
    render();
    try {
      const response = await fetch(dialog.dataset.index);
      if (!response.ok) throw new Error('索引请求失败');
      const data = await response.json();
      entries = data.filter(entry => entry && typeof entry.path === 'string' &&
        entry.path.startsWith('/') && new URL(entry.path, location.href).origin === location.origin &&
        ['title', 'keywords', 'text', 'date'].every(key => typeof entry[key] === 'string'));
    } catch {
      retry.hidden = false;
    } finally {
      loading = false;
      if (dialog.open) render();
    }
  }

  // 部分移动浏览器在软键盘弹出时仅缩小可视区域。
  function fitViewport() {
    const viewport = window.visualViewport;
    // 放大页面时允许自由平移，不让弹窗跟着视线移动。
    if (viewport && viewport.scale > 1) return;
    dialog.style.setProperty('--search-viewport', (viewport?.height || innerHeight) + 'px');
    dialog.style.setProperty('--search-top', (viewport?.offsetTop || 0) + 'px');
  }

  function open() {
    if (dialog.open) {
      input.focus();
      return;
    }
    if (document.querySelector('dialog[open], .work-modal.is-open, .sidebar.active, .fancybox__container')) return;
    dialog.classList.toggle('reserve-scrollbar', innerWidth > document.documentElement.clientWidth);
    fitViewport();
    window.visualViewport?.addEventListener('resize', fitViewport);
    window.visualViewport?.addEventListener('scroll', fitViewport);
    dialog.showModal();
    input.focus({ preventScroll: true });
    if (entries) render();
    else load();
  }

  trigger.addEventListener('click', open);
  retry.addEventListener('click', () => {
    input.focus();
    load();
  });
  dialog.querySelector('.search-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    window.visualViewport?.removeEventListener('resize', fitViewport);
    window.visualViewport?.removeEventListener('scroll', fitViewport);
    input.value = '';
    render();
  });
  results.addEventListener('click', event => {
    if (event.target.closest('a') && !event.ctrlKey && !event.metaKey) dialog.close();
  });
  input.addEventListener('input', event => {
    if (!event.isComposing) render();
  });
  input.addEventListener('compositionend', render);
  input.addEventListener('keydown', event => {
    if (event.isComposing || event.keyCode === 229 || !links.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const down = event.key === 'ArrowDown';
      const next = selected < 0 ? (down ? 0 : links.length - 1) : selected + (down ? 1 : -1);
      select((next + links.length) % links.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      links[Math.max(selected, 0)].click();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.isComposing || event.altKey || event.shiftKey) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      open();
    }
  });
})();
