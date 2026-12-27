// 正文图片跟随原有阅读顺序。保留作者添加的链接和免灯箱标记。
(() => {
  'use strict';
  const article = document.getElementById('article');
  if (!article || !window.Fancybox) return;

  for (const img of article.querySelectorAll('img')) {
    if (img.closest('a, button, .nofancybox')) continue;
    const link = document.createElement('a');
    const src = img.dataset.src || img.src;
    link.href = src;
    link.className = 'fancybox';
    link.dataset.type = 'image';
    link.dataset.fancybox = 'article';
    link.setAttribute('aria-label', img.alt ? '放大查看 ' + img.alt : '放大查看图片');
    img.before(link);
    link.append(img);
    img.decoding = 'async';

    function failed() {
      link.hidden = true;
      delete link.dataset.fancybox;
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'gallery-retry';
      retry.textContent = (img.alt || '图片') + '加载失败，轻点重试';
      link.after(retry);
      retry.addEventListener('click', () => {
        retry.remove();
        link.hidden = false;
        link.dataset.fancybox = 'article';
        img.loading = 'eager';
        img.src = src;
      }, { once: true });
    }
    img.addEventListener('error', () => { if (!link.hidden) failed(); });
    if (img.complete && !img.naturalWidth) failed();
  }

  const touch = matchMedia('(pointer: coarse)').matches;
  Fancybox.bind('#article [data-fancybox="article"]', {
    Hash: false,
    Thumbs: false,
    dragToClose: true,
    closeButton: false,
    Toolbar: { display: ['counter', 'close'] },
    Carousel: { Navigation: !touch },
    Image: {
      fit: 'contain',
      zoom: !matchMedia('(prefers-reduced-motion: reduce)').matches,
      click: touch ? false : 'toggleZoom',
      doubleClick: touch ? 'toggleZoom' : false
    },
    l10n: { CLOSE: '关闭', NEXT: '下一张', PREV: '上一张', IMAGE_ERROR: '图片加载失败，请关闭后重试' }
  });
})();
