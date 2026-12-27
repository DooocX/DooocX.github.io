(() => {
  'use strict';

  // 封面失效时保留可访问的标题和日期。
  document.querySelectorAll('.related-card .cover-image').forEach(img => {
    if (img.complete && !img.naturalWidth) img.remove();
    else img.addEventListener('error', () => img.remove(), { once: true });
  });

  const post = document.querySelector('.post[data-reading-version]');
  const article = post?.querySelector('#article');
  const resume = post?.querySelector('.post-resume');
  if (!article || !resume || !post.dataset.readingVersion) return;

  const prefix = 'quiet:reading:';
  const path = location.pathname.replace(/\/index\.html$/, '/');
  const key = prefix + path;
  const version = post.dataset.readingVersion;
  const lifetime = 30 * 24 * 60 * 60 * 1000;
  const headings = Array.from(article.querySelectorAll('h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]'));
  const fraction = n => Number.isFinite(n) && n >= 0 && n <= 1;
  const offset = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const top = el => el.getBoundingClientRect().top;

  function readPosition() {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const record = JSON.parse(raw);
      const age = Date.now() - record.time;
      if (record.version === version && age >= 0 && age < lifetime &&
          fraction(record.ratio) && fraction(record.within) && typeof record.id === 'string') {
        return record;
      }
      localStorage.removeItem(key);
    } catch {
      // 关闭站点存储或记录损坏时，仍可正常浏览文章。
    }
  }

  // 使用章节起点与下一标题之间的比例适应不同屏宽。
  function range(index, rect) {
    const start = top(headings[index]);
    const end = headings[index + 1] ? top(headings[index + 1]) : rect.bottom;
    return { start, length: Math.max(1, end - start) };
  }

  function savePosition() {
    const rect = article.getBoundingClientRect();
    const line = offset();
    const distance = rect.height - (innerHeight - line);
    if (distance <= 0) return;
    const ratio = (line - rect.top) / distance;
    if (ratio < 0.1) return;

    try {
      if (ratio > 0.95) {
        localStorage.removeItem(key);
        resume.hidden = true;
        return;
      }
      let index = headings.length - 1;
      while (index >= 0 && top(headings[index]) > line) index--;
      const section = index >= 0 && range(index, rect);
      const within = section ? Math.min(1, (line - section.start) / section.length) : 0;
      localStorage.setItem(key, JSON.stringify({
        version, time: Date.now(), ratio, within, id: headings[index]?.id || ''
      }));
    } catch {
      // 隐私模式或空间不足不影响阅读。
    }
  }

  const saved = readPosition();
  if (saved && !location.hash) {
    const index = headings.findIndex(heading => heading.id === saved.id);
    const title = headings[index]?.textContent.trim();
    resume.querySelector('.post-resume-context').textContent = title ? '上次阅读至「' + title + '」' : '上次未读完';
    resume.hidden = false;
    resume.addEventListener('click', () => {
      resume.hidden = true;
      const rect = article.getBoundingClientRect();
      const line = offset();
      const section = index >= 0 && range(index, rect);
      const target = section
        ? section.start + section.length * saved.within
        : rect.top + Math.max(0, rect.height - innerHeight + line) * saved.ratio;
      window.scrollTo({
        top: scrollY + target - line,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      });
    });
  }

  // 打开章节链接时，浏览器自动定位产生的滚动不应覆盖上次的记录。
  let pending;
  let followingAnchor = Boolean(location.hash);
  window.addEventListener('hashchange', () => {
    followingAnchor = Boolean(location.hash);
    if (followingAnchor) {
      resume.hidden = true;
      clearTimeout(pending);
      pending = null;
    }
  });
  const startReading = () => { followingAnchor = false; };
  for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
    window.addEventListener(event, startReading, { passive: true });
  }
  function flush() {
    if (!pending) return;
    clearTimeout(pending);
    pending = null;
    savePosition();
  }
  window.addEventListener('scroll', () => {
    if (followingAnchor) return;
    clearTimeout(pending);
    pending = setTimeout(flush, 200);
  }, { passive: true });
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush();
  });
})();
