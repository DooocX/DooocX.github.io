/**
 * Quiet 主题主脚本
 * - 暗色模式切换
 * - 导航栏滚动吸顶
 * - 移动端侧边栏开关
 * - 回到顶部按钮
 * - TOC 滚动高亮 & 平滑跳转
 * - 代码块一键复制
 */

(function () {
  'use strict';

  // 禁用存储或空间已满时，偏好只在当前页面生效，不中断其他交互。
  function readPreference(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function savePreference(key, value) {
    try { localStorage.setItem(key, value); } catch { /* 保留当前界面状态 */ }
  }

  // === 暗色模式 ===
  function initDarkMode() {
    const html = document.documentElement;
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const saved = readPreference('theme');
    let manual = saved === 'dark' || saved === 'light';
    const toggleBtns = document.querySelectorAll('#theme-toggle, #sidebar-theme-toggle');

    function updateIcons(theme) {
      toggleBtns.forEach(function (el) {
        el.setAttribute('aria-pressed', String(theme === 'dark'));
        const sun = el.querySelector('.icon-sun');
        const moon = el.querySelector('.icon-moon');
        if (sun && moon) {
          sun.style.display = theme === 'dark' ? 'none' : 'inline';
          moon.style.display = theme === 'dark' ? 'inline' : 'none';
        }
      });
    }

    function syncGiscus(theme) {
      var giscusTheme = theme === 'dark' ? 'dark' : 'light';
      var iframe = document.querySelector('iframe.giscus-frame');
      if (iframe) {
        iframe.contentWindow.postMessage(
          { giscus: { setConfig: { theme: giscusTheme } } },
          'https://giscus.app'
        );
      }
    }

    function setTheme(theme) {
      html.setAttribute('data-theme', theme);
      updateIcons(theme);
      syncGiscus(theme);
    }

    function toggleTheme() {
      const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
      manual = true;
      setTheme(next);
      savePreference('theme', next);
    }

    setTheme(manual ? saved : system.matches ? 'dark' : 'light');

    // 绑定切换按钮
    toggleBtns.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        toggleTheme();
      });
    });

    // 只有主动点击才保存偏好，系统切换不锁定后续主题。
    system.addEventListener('change', function (e) {
      if (!manual) setTheme(e.matches ? 'dark' : 'light');
    });

    // Giscus iframe 加载完成后同步主题
    // 放宽判定：任何来自 giscus 的 postMessage 都触发一次主题同步，
    // 确保 iframe 首次加载（首条 resize 事件）时就把当前 data-theme 推过去，
    // 解决"首次以暗色模式打开页面，评论区仍为白色"的问题。
    window.addEventListener('message', function (event) {
      if (event.origin !== 'https://giscus.app') return;
      if (event.data && event.data.giscus) {
        syncGiscus(html.getAttribute('data-theme') || 'light');
      }
    });
  }

  // === rAF 节流的滚动事件 ===
  let ticking = false;
  let headerHeight = 0;
  let compactHeader, showTop;
  const headerTopDom = document.getElementById('header-top');
  const goTopDom = document.getElementById('js-go_top');

  function syncHeader() {
    const styles = getComputedStyle(document.documentElement);
    // 滚动阈值只取导航本身的高度，安全区由 CSS 统一计算。
    headerHeight = parseFloat(styles.getPropertyValue('--header-base'));
    onScroll();
  }

  function onScroll() {
    var scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
    // 仅在越过阈值时写入 DOM。
    if (headerTopDom && compactHeader !== (scrollTop > headerHeight)) {
      compactHeader = scrollTop > headerHeight;
      headerTopDom.classList.toggle('header-move1', compactHeader);
      headerTopDom.classList.toggle('header-move2', !compactHeader);
    }

    // 回到顶部按钮显隐
    if (goTopDom && showTop !== (scrollTop > 500)) {
      showTop = scrollTop > 500;
      goTopDom.classList.toggle('visible', showTop);
    }
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      window.requestAnimationFrame(function () {
        onScroll();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });

  // === 移动端侧边栏 ===
  function initSidebar() {
    var toggleBtn = document.querySelector('.h-right-close');
    var sidebar = document.getElementById('sidebar');
    var shelter = document.getElementById('shelter');

    if (!toggleBtn || !sidebar || !shelter) return;

    function setOpen(open) {
      sidebar.inert = !open;
      sidebar.classList.toggle('active', open);
      shelter.classList.toggle('active', open);
      toggleBtn.setAttribute('aria-expanded', String(open));
      if (open) {
        sidebar.scrollTop = 0;
        sidebar.querySelector('a').focus({ preventScroll: true });
      } else {
        toggleBtn.focus({ preventScroll: true });
      }
    }

    toggleBtn.addEventListener('click', function () { setOpen(true); });
    shelter.addEventListener('click', function () { setOpen(false); });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !sidebar.inert) setOpen(false);
    });
    window.addEventListener('resize', function () {
      if (!sidebar.inert && !toggleBtn.offsetWidth) setOpen(false);
    });
  }

  // === 回到顶部 ===
  function initGoTop() {
    if (!goTopDom) return;

    goTopDom.addEventListener('click', function () {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  }

  // === TOC 滚动高亮 & 平滑跳转 ===
  function initToc() {
    var tocSidebar = document.getElementById('toc-sidebar');
    if (!tocSidebar) return;

    // 窄屏默认折叠，不覆盖用户在宽屏保存的侧栏偏好。
    var toggleBtn = document.getElementById('toc-toggle-btn');
    var minWidth = getComputedStyle(tocSidebar).getPropertyValue('--toc-min-width').trim();
    var wide = window.matchMedia('(min-width: ' + minWidth + ')');

    function setCollapsed(collapsed) {
      tocSidebar.classList.toggle('collapsed', collapsed);
      toggleBtn.setAttribute('aria-expanded', String(!collapsed));
    }

    function syncToc() {
      setCollapsed(!wide.matches || readPreference('tocCollapsed') === '1');
    }

    syncToc();
    wide.addEventListener('change', syncToc);
    requestAnimationFrame(function () {
      tocSidebar.classList.remove('toc-no-transition');
    });
    tocSidebar.addEventListener('click', function (event) {
      var collapsed = tocSidebar.classList.contains('collapsed');
      if (!toggleBtn.contains(event.target) && !(wide.matches && collapsed)) return;
      setCollapsed(!collapsed);
      if (wide.matches) savePreference('tocCollapsed', collapsed ? '0' : '1');
    });

    var tocLinks = tocSidebar.querySelectorAll('.toc-link');
    if (!tocLinks.length) return;

    // 平滑跳转
    tocLinks.forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var targetId = decodeURIComponent(this.getAttribute('href').slice(1));
        var target = document.getElementById(targetId);
        if (target) {
          // 目录收起后再定位，由根元素的 scroll-padding 避让导航。
          if (!wide.matches) setCollapsed(true);
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    // IntersectionObserver 滚动高亮
    var article = document.getElementById('article');
    if (!article) return;

    var headings = article.querySelectorAll('h1, h2, h3, h4, h5, h6');
    if (!headings.length) return;

    // 构建 id -> tocLink 映射
    var tocMap = {};
    tocLinks.forEach(function (link) {
      var href = decodeURIComponent(link.getAttribute('href').slice(1));
      tocMap[href] = link;
    });

    var currentActive = null;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var id = entry.target.id;
          if (tocMap[id]) {
            if (currentActive) currentActive.classList.remove('active');
            tocMap[id].classList.add('active');
            currentActive = tocMap[id];

            // 自动滚动 TOC 侧边栏让高亮项可见
            var inner = tocSidebar.querySelector('.toc-sidebar-content');
            if (inner && wide.matches && inner.clientHeight) {
              var linkTop = tocMap[id].getBoundingClientRect().top - inner.getBoundingClientRect().top + inner.scrollTop;
              var innerHeight = inner.clientHeight;
              if (linkTop < inner.scrollTop || linkTop > inner.scrollTop + innerHeight - 40) {
                inner.scrollTop = linkTop - innerHeight / 3;
              }
            }
          }
        }
      });
    }, {
      rootMargin: '-' + getComputedStyle(document.documentElement).scrollPaddingTop + ' 0px -60% 0px',
      threshold: 0
    });

    headings.forEach(function (heading) {
      if (heading.id && tocMap[heading.id]) {
        observer.observe(heading);
      }
    });
  }

  // === 通用 Toast 提示 ===
  var toastTimer = null;
  function showToast(message) {
    var existing = document.querySelector('.toast');
    if (existing) existing.remove();
    if (toastTimer) clearTimeout(toastTimer);

    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    document.body.appendChild(toast);

    // 触发过渡
    requestAnimationFrame(function () {
      toast.classList.add('show');
    });

    toastTimer = setTimeout(function () {
      toast.classList.remove('show');
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 300);
    }, 2000);
  }

  // === 邮箱点击：唤起 mailto + 同时复制到剪贴板 ===
  function initMailto() {
    var links = document.querySelectorAll('a.contact-mailto');
    links.forEach(function (link) {
      link.addEventListener('click', function () {
        // 不阻止默认行为，mailto: 会正常唤起邮件客户端
        var email = link.getAttribute('data-email');
        if (!email) return;

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(email).then(function () {
            showToast('邮箱已复制：' + email);
          }).catch(function () {
            fallbackCopyText(email, '邮箱已复制：' + email);
          });
        } else {
          fallbackCopyText(email, '邮箱已复制：' + email);
        }
      });
    });
  }

  function fallbackCopyText(text, toastMsg) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      showToast(toastMsg);
    } catch (e) {
      // 静默处理
    }
    document.body.removeChild(textarea);
  }

  // 本地预览和线上都使用构建时生成的正式地址。
  function initPostReading() {
    const article = document.querySelector('.post #article');
    const share = document.querySelector('.post-share-link');
    if (!article || !share) return;

    share.addEventListener('click', async () => {
      const ok = await copyText(share.dataset.url);
      showToast(ok ? '文章链接已复制' : '复制失败，请检查浏览器权限');
    });

    article.querySelectorAll('img[title]').forEach(img => {
      if (!img.title.trim()) return;
      const caption = document.createElement('span');
      caption.className = 'post-caption';
      caption.textContent = img.title;
      (img.closest('a') || img).after(caption);
    });

    // Hexo 高亮代码也使用 table，不能当作普通数据表格处理。
    article.querySelectorAll('table').forEach(table => {
      if (table.closest('.highlight, .post-table')) return;
      const wrapper = document.createElement('div');
      wrapper.className = 'post-table';
      wrapper.tabIndex = 0;
      wrapper.setAttribute('role', 'region');
      wrapper.setAttribute('aria-label', '文章表格，可横向滚动');
      table.before(wrapper);
      wrapper.appendChild(table);
    });
  }

  // 文章链接和代码块共享剪贴板降级逻辑。
  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // 权限受限时尝试旧版浏览器的复制命令。
      }
    }
    const previous = document.activeElement;
    const field = document.createElement('textarea');
    field.className = 'copy-buffer';
    field.value = text;
    document.body.appendChild(field);
    field.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
      previous?.focus({ preventScroll: true });
    }
  }

  function initCodeCopy() {
    const names = {
      cs: 'C#', csharp: 'C#', cpp: 'C++', js: 'JavaScript', ts: 'TypeScript',
      py: 'Python', python: 'Python', lua: 'Lua', ini: 'INI', bash: 'Bash',
      markdown: 'Markdown', plaintext: '纯文本', text: '纯文本'
    };
    document.querySelectorAll('#article pre > code').forEach(code => {
      const pre = code.parentElement;
      // Hexo 已经高亮的代码保留原有标记，复制时用真实换行。
      code.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
      if (!code.classList.contains('hljs') && typeof hljs !== 'undefined') {
        hljs.highlightElement(code);
      }

      const lang = [...code.classList].find(c => c.startsWith('language-'))?.slice(9)
        || [...(pre.closest('figure.highlight')?.classList || [])].find(c => c !== 'highlight');
      const tools = document.createElement('span');
      tools.className = 'code-tools';
      const label = document.createElement('span');
      label.textContent = names[lang] || lang || '纯文本';
      const btn = document.createElement('button');
      btn.className = 'code-copy-btn';
      btn.type = 'button';
      btn.textContent = '复制';
      btn.addEventListener('click', async () => {
        if (await copyText(code.textContent)) showCopied(btn);
        else showToast('复制失败，请检查浏览器权限');
      });
      tools.append(label, btn);
      pre.appendChild(tools);
    });
  }

  function showCopied(btn) {
    btn.textContent = '已复制';
    btn.classList.add('copied');
    setTimeout(function () {
      btn.textContent = '复制';
      btn.classList.remove('copied');
    }, 2000);
  }

  // === Categories Tab 切换 ===
  // 分类 / 标签 两个 Tab；支持 URL hash 直达（#categories / #tags）
  function initCategoriesTabs() {
    var navBtns = document.querySelectorAll('.cat-tab-nav-btn');
    var panels = document.querySelectorAll('.cat-tab-panel');
    if (navBtns.length === 0 || panels.length === 0) return;

    function activate(tabName, updateHash) {
      navBtns.forEach(function (btn) {
        var isActive = btn.dataset.tab === tabName;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      panels.forEach(function (p) {
        p.classList.toggle('active', p.dataset.panel === tabName);
      });
      if (updateHash && history && history.replaceState) {
        history.replaceState(null, '', '#' + tabName);
      }
    }

    // 初始化：URL hash 决定首屏 Tab，缺省为 categories
    var initialTab = (location.hash === '#tags') ? 'tags' : 'categories';
    activate(initialTab, false);

    // 绑定点击
    navBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activate(btn.dataset.tab, true);
      });
    });
  }

  // === Showreel 排序切换 ===
  function initShowreel() {
    var list = document.querySelector('.showreel-list');
    var sortBtns = document.querySelectorAll('.showreel-sort-btn');
    if (!list || sortBtns.length === 0) return;

    var cards = Array.prototype.slice.call(list.querySelectorAll('.showreel-card'));
    if (cards.length === 0) return;

    // 封面请求失败时让标题和标签占满卡片，保留时长。
    list.querySelectorAll('.showreel-card-cover > img').forEach(img => {
      const fallback = () => {
        const cover = img.parentElement;
        const date = cover.closest('.showreel-card').querySelector('time');
        const duration = cover.querySelector('.showreel-card-duration');
        if (duration) date.prepend(duration.textContent + ' · ');
        cover.remove();
      };
      if (img.complete && !img.naturalWidth) fallback();
      else img.addEventListener('error', fallback, { once: true });
    });

    var STORAGE_KEY = 'showreelSortType';

    var input = document.getElementById('showreel-search-input');
    var clearBtn = document.querySelector('.showreel-search-clear');
    var meta = document.getElementById('showreel-search-meta');
    var empty = document.getElementById('showreel-search-empty');
    var toggleBtn = document.querySelector('.showreel-search-toggle');
    var panel = document.getElementById('showreel-search-panel');

    function getCardDate(card) {
      var ts = Number(card.getAttribute('data-date'));
      return Number.isFinite(ts) ? ts : 0;
    }

    // ─── 搜索：标题关键词即时筛选 ───
    function updateMeta(keyword, visibleCount) {
      if (!meta) return;
      meta.textContent = keyword ? '找到 ' + visibleCount + ' 个作品' : '';
    }

    function setClearBtnVisible(visible) {
      if (clearBtn) clearBtn.style.visibility = visible ? 'visible' : 'hidden';
    }

    function applyFilter() {
      if (!input) return;
      var keyword = (input.value || '').trim().toLowerCase();
      var visibleCount = 0;

      cards.forEach(function (card) {
        var titleNode = card.querySelector('.showreel-card-title');
        var titleText = titleNode ? (titleNode.textContent || '').toLowerCase() : '';
        var matched = !keyword || titleText.indexOf(keyword) > -1;
        card.style.display = matched ? '' : 'none';
        if (matched) visibleCount += 1;
      });

      if (empty) empty.hidden = visibleCount !== 0;
      setClearBtnVisible(!!keyword);
      updateMeta(keyword, visibleCount);
    }

    var timer = null;
    function debouncedApplyFilter() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(applyFilter, 180);
    }

    function setPanelOpen(open) {
      if (!panel || !toggleBtn) return;
      panel.hidden = !open;
      toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    if (toggleBtn && panel) {
      toggleBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (panel.hidden) {
          setPanelOpen(true);
          if (input) input.focus();
        } else {
          setPanelOpen(false);
        }
      });
      panel.addEventListener('click', function (e) {
        e.stopPropagation();
      });
      document.addEventListener('click', function () {
        if (!panel.hidden) setPanelOpen(false);
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !panel.hidden) setPanelOpen(false);
      });
    }

    if (input) {
      input.addEventListener('input', debouncedApplyFilter);
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (!input || !input.value) return;
        input.value = '';
        applyFilter();
        input.focus();
      });
    }

    // ─── 排序：按卡片 data-date 重排 ───
    function applySort(sortType, save) {
      var sorted = cards.slice().sort(function (a, b) {
        var dateA = getCardDate(a);
        var dateB = getCardDate(b);
        if (sortType === 'date_asc') {
          return dateA - dateB;
        }
        return dateB - dateA;
      });

      var frag = document.createDocumentFragment();
      sorted.forEach(function (card) {
        frag.appendChild(card);
      });
      list.appendChild(frag);

      // 排序后保持当前搜索筛选
      applyFilter();

      sortBtns.forEach(function (btn) {
        var active = btn.dataset.sort === sortType;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      if (save) {
        savePreference(STORAGE_KEY, sortType);
      }
    }

    const savedSort = readPreference(STORAGE_KEY);
    var initialSort = savedSort === 'date_asc' ? 'date_asc' : 'date_desc';
    applySort(initialSort, false);

    sortBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sortType = btn.dataset.sort;
        if (!sortType) return;
        applySort(sortType, true);
      });
    });
  }

  // === Archive 搜索 + 排序（图标浮层筛选 + 时间线排序） ===
  function initArchive() {
    var input = document.getElementById('archive-search-input');
    var clearBtn = document.querySelector('.archive-search-clear');
    var meta = document.getElementById('archive-search-meta');
    var empty = document.getElementById('archive-search-empty');
    var toggleBtn = document.querySelector('.archive-search-toggle');
    var panel = document.getElementById('archive-search-panel');
    var grouping = document.querySelector('.archive .grouping');
    var sortBtns = document.querySelectorAll('.archive-sort-btn');

    if (!grouping) return;

    var STORAGE_KEY = 'archiveSortType';

    // 当前列表引用（排序后会重建，需要刷新）
    var yearBlocks = [];
    var allItems = [];

    function getYearBlocks() {
      var years = Array.prototype.slice.call(grouping.querySelectorAll('.grouping-year'));
      return years.map(function (yearEl) {
        var items = [];
        var node = yearEl.nextElementSibling;
        while (node && !node.classList.contains('grouping-year')) {
          if (node.classList.contains('grouping-item')) {
            items.push(node);
          }
          node = node.nextElementSibling;
        }
        return { yearEl: yearEl, items: items };
      });
    }

    function refreshRefs() {
      yearBlocks = getYearBlocks();
      allItems = [];
      yearBlocks.forEach(function (block) {
        allItems = allItems.concat(block.items);
      });
    }

    // ─── 排序：按所有文章 data-date 重排，并重建年份分组 ───
    function applySort(sortType, save) {
      var sortedItems = allItems.slice().sort(function (a, b) {
        var dateA = Number(a.getAttribute('data-date')) || 0;
        var dateB = Number(b.getAttribute('data-date')) || 0;
        return sortType === 'date_asc' ? dateA - dateB : dateB - dateA;
      });

      // 按年份聚合（年份顺序随排序方向变化）
      var groups = {};
      sortedItems.forEach(function (item) {
        var year = item.getAttribute('data-year');
        if (!groups[year]) groups[year] = [];
        groups[year].push(item);
      });

      var yearKeys = Object.keys(groups);
      yearKeys.sort(function (a, b) {
        return sortType === 'date_asc' ? Number(a) - Number(b) : Number(b) - Number(a);
      });

      // 重建 .grouping 内部 DOM
      grouping.innerHTML = '';
      yearKeys.forEach(function (year) {
        var p = document.createElement('p');
        p.className = 'grouping-year';
        p.setAttribute('data-year', year);
        var yearTime = document.createElement('time');
        yearTime.dateTime = year;
        yearTime.textContent = year;
        p.appendChild(yearTime);
        grouping.appendChild(p);
        groups[year].forEach(function (item) {
          grouping.appendChild(item);
        });
      });

      refreshRefs();
      applyFilter();

      sortBtns.forEach(function (btn) {
        var active = btn.dataset.sort === sortType;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      if (save) {
        savePreference(STORAGE_KEY, sortType);
      }
    }

    // ─── 筛选：标题关键词 ───
    var timer = null;

    function updateMeta(keyword, visibleCount) {
      if (!meta) return;
      meta.textContent = keyword ? '找到 ' + visibleCount + ' 篇文章' : '';
    }

    function setClearBtnVisible(visible) {
      if (clearBtn) clearBtn.style.visibility = visible ? 'visible' : 'hidden';
    }

    function applyFilter() {
      if (!input) return;
      var keyword = (input.value || '').trim().toLowerCase();
      var visibleCount = 0;

      allItems.forEach(function (item) {
        var titleNode = item.querySelector('span');
        var titleText = titleNode ? (titleNode.textContent || '').toLowerCase() : '';
        var matched = !keyword || titleText.indexOf(keyword) > -1;
        item.style.display = matched ? '' : 'none';
        if (matched) visibleCount += 1;
      });

      yearBlocks.forEach(function (block) {
        var hasVisible = block.items.some(function (item) {
          return item.style.display !== 'none';
        });
        block.yearEl.style.display = hasVisible ? '' : 'none';
      });

      if (empty) {
        empty.hidden = !(keyword && visibleCount === 0);
      }

      setClearBtnVisible(!!keyword);
      updateMeta(keyword, visibleCount);
    }

    function debouncedApplyFilter() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(applyFilter, 180);
    }

    // ─── 搜索浮层展开/收起 ───
    function setPanelOpen(open) {
      if (!panel || !toggleBtn) return;
      panel.hidden = !open;
      toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && input) input.focus();
    }

    if (toggleBtn && panel) {
      toggleBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        setPanelOpen(panel.hidden);
      });
      panel.addEventListener('click', function (e) {
        e.stopPropagation();
      });
      document.addEventListener('click', function () {
        if (!panel.hidden) setPanelOpen(false);
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !panel.hidden) setPanelOpen(false);
      });
    }

    if (input) {
      input.addEventListener('input', debouncedApplyFilter);
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (!input || !input.value) return;
        input.value = '';
        applyFilter();
        input.focus();
      });
    }

    // ─── 排序按钮 ───
    if (sortBtns.length) {
      const savedSort = readPreference(STORAGE_KEY);
      var initialSort = savedSort === 'date_asc' ? 'date_asc' : 'date_desc';

      sortBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var sortType = btn.dataset.sort;
          if (sortType) applySort(sortType, true);
        });
      });

      // 先填充引用，再执行排序（避免 applySort 用空 allItems 清空 DOM）
      refreshRefs();
      // 初始化排序（重建 DOM 后应用默认筛选）
      applySort(initialSort, false);
    } else {
      refreshRefs();
      applyFilter();
    }
  }

  // === 初始化 ===
  document.addEventListener('DOMContentLoaded', function () {
    initDarkMode();
    syncHeader();
    window.addEventListener('resize', () => requestAnimationFrame(syncHeader));
    initSidebar();
    initGoTop();
    initPostReading();
    initToc();
    initCodeCopy();
    initMailto();
    initCategoriesTabs();
    initShowreel();
    initArchive();
  });
})();
