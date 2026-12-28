(() => {
  'use strict';

  // 同页重复引用只读取一份峰值。绘图不读取音频正文，也不新建 AudioContext。
  const files = new Map();
  const visible = new WeakSet();
  function peaksFor(url) {
    if (!files.has(url)) {
      const request = readPeaks(url);
      files.set(url, request);
      request.catch(() => files.delete(url));
    }
    return files.get(url);
  }

  async function readPeaks(url) {
    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok || Number(response.headers.get('Content-Length')) > 32768 ||
        response.headers.get('Content-Type')?.startsWith('audio/')) {
      throw new Error('峰值文件不可用');
    }
    const { duration, peaks } = await response.json();
    if (!Number.isFinite(duration) || duration <= 0 || !Array.isArray(peaks) ||
        peaks.length !== 2048 || !peaks.every(v => Number.isInteger(v) && v >= 0 && v <= 255)) {
      throw new Error('峰值格式错误');
    }
    // 只压缩绘制时的动态范围，让短促撞击之后的余响也能看清。
    const max = Math.max(1, ...peaks);
    return { duration, channel: Float32Array.from(peaks, v => Math.pow(v / max, 0.73)) };
  }

  function colors(host) {
    const style = getComputedStyle(host);
    const accent = style.getPropertyValue('--audio-accent').trim();
    return {
      waveColor: style.getPropertyValue('--wave-rest').trim(),
      progressColor: accent,
      cursorColor: accent
    };
  }

  function timestamp(seconds) {
    const ticks = Math.round(seconds * 100);
    if (ticks < 6000) return (ticks / 100).toFixed(2) + ' s';
    const rest = ((ticks % 6000) / 100).toFixed(2).padStart(5, '0');
    return Math.floor(ticks / 6000) + ':' + rest;
  }

  function decorate(host, slider, transport, wave, signal) {
    const duration = transport.duration;
    const marks = JSON.parse(transport.media.dataset.markers).filter(mark =>
      mark.start < duration && (mark.end == null || mark.end <= duration)
    );
    function layer(className, parent = host) {
      const span = document.createElement('span');
      span.className = className;
      parent.appendChild(span);
      return span;
    }
    for (const mark of marks) {
      const bar = layer('audio-mark');
      bar.style.left = mark.start / duration * 100 + '%';
      if (mark.end == null) bar.classList.add('is-point');
      else bar.style.width = (mark.end - mark.start) / duration * 100 + '%';
    }
    if (marks.length) {
      slider.setAttribute('aria-description', marks.map(mark =>
        mark.label + ' ' + timestamp(mark.start) + (mark.end == null ? '' : ' 至 ' + timestamp(mark.end))
      ).join('，'));
    }

    const overlay = layer('audio-preview');
    const guide = layer('audio-guide', overlay);
    const tip = layer('audio-tip', overlay);
    const label = layer('audio-tip-label', tip);
    const time = layer('audio-tip-time', tip);
    overlay.hidden = true;
    let dragging = null;
    const draw = fraction => wave.getRenderer().renderProgress(fraction, false);
    // 只预览游标。原生滑块负责写入媒体时间，垂直滚动取消时不会误跳。
    function inspect(event) {
      const captured = slider.hasPointerCapture(event.pointerId);
      if (slider.disabled || !event.isPrimary || (event.pointerType === 'touch' && !captured)) return;
      const rect = slider.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
      const fraction = x / rect.width;
      const seconds = fraction * transport.duration;
      const point = marks.find(mark => mark.end == null && Math.abs(mark.start / duration - fraction) * rect.width <= 5);
      const match = point || marks.find(mark => mark.end != null && mark.start <= seconds && seconds <= mark.end);
      label.textContent = match?.label || '';
      time.textContent = timestamp(seconds);
      overlay.hidden = false;
      guide.style.left = x + 'px';
      const width = tip.offsetWidth;
      tip.style.left = Math.max(0, Math.min(x - width / 2, rect.width - width)) + 'px';
      if (captured) {
        dragging = fraction;
        draw(fraction);
      }
    }
    function leave(event) {
      overlay.hidden = !(event.type === 'lostpointercapture' && event.pointerType === 'mouse' && slider.matches(':hover'));
      if (dragging !== null) {
        dragging = null;
        draw(transport.position / transport.duration);
      }
    }
    slider.addEventListener('pointerdown', inspect, { signal });
    slider.addEventListener('pointermove', inspect, { signal });
    slider.addEventListener('pointerleave', event => {
      if (dragging === null) leave(event);
    }, { signal });
    for (const event of ['pointercancel', 'lostpointercapture', 'blur']) {
      slider.addEventListener(event, leave, { signal });
    }
    wave.on('timeupdate', () => {
      if (dragging !== null) draw(dragging);
    });
    if (transport.sync || transport.refreshLoop) {
      // 原生媒体还没有元数据时，选区起点只保存在播放器中。就绪后交还 WaveSurfer 绘制。
      const follow = fraction => {
        if (transport.sync || !transport.media.readyState) draw(fraction);
      };
      transport.drawProgress = follow;
      signal.addEventListener('abort', () => {
        if (transport.drawProgress === follow) delete transport.drawProgress;
      }, { once: true });
      wave.on('redrawcomplete', () => {
        if (!signal.aborted) draw(dragging ?? transport.position / transport.duration);
      });
    }
    draw(transport.position / duration);
  }

  async function mount({ timeline, transport, setPeakDuration, signal: lifetime }, host) {
    const { media } = transport;
    const slider = timeline.querySelector('.audio-position');
    const listeners = new AbortController();
    const { signal } = listeners;
    let wave;
    const theme = new MutationObserver(() => wave.setOptions(colors(host)));
    function fallback() {
      if (signal.aborted) return;
      listeners.abort();
      theme.disconnect();
      timeline.classList.remove('has-wave');
      slider.removeAttribute('aria-description');
      setPeakDuration(0);
      wave?.destroy();
      host.replaceChildren();
    }

    lifetime.addEventListener('abort', fallback, { once: true });
    try {
      // 第一次临近视口时预备两份小型峰值文件。换版沿用时间轴，不再等待下一帧的可见性通知。
      if (transport.sync && !visible.has(host)) {
        visible.add(host);
        for (const source of transport.sources) {
          if (source.dataset.peaks) peaksFor(source.dataset.peaks);
        }
      }
      const [{ default: WaveSurfer }, { channel, duration }] = await Promise.all([
        import('./vendor/wavesurfer.esm.js'), peaksFor(media.dataset.peaks)
      ]);
      if (signal.aborted || !host.isConnected || !host.clientHeight || media.error) return;
      // 允许编码填充带来的小量差异。若文件与峰值明显不匹配，保留正确的媒体时间。
      function checkDuration() {
        const actual = transport.sync ? transport.decodedDuration : media.duration;
        if ((transport.sync ? actual : media.readyState) && (!Number.isFinite(actual) ||
            Math.abs(actual - duration) > Math.max(0.1, duration * 0.005))) fallback();
      }
      checkDuration();
      if (signal.aborted) return;
      (transport.sync ? transport : media).addEventListener('durationchange', checkDuration, { signal });
      media.addEventListener('loadedmetadata', checkDuration, { signal });
      wave = WaveSurfer.create({
        container: host, media, peaks: [channel], duration,
        interact: false, dragToSeek: false, autoScroll: false, hideScrollbar: true,
        height: host.clientHeight, barWidth: 2, barGap: 1, barRadius: 1, barMinHeight: 2,
        cursorWidth: 1, ...colors(host)
      });
      wave.on('error', fallback);
      wave.once('ready', () => {
        if (signal.aborted) return;
        setPeakDuration(duration);
        decorate(host, slider, transport, wave, signal);
        timeline.classList.add('has-wave');
      });
      theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    } catch {
      fallback();
    }
  }

  const pending = new WeakMap();
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || !pending.has(target)) continue;
      observer.unobserve(target);
      mount(pending.get(target), target);
      pending.delete(target);
    }
  }, { rootMargin: '240px 0px' }) : null;

  document.addEventListener('docx:audio-ready', ({ detail }) => {
    const host = detail.timeline.querySelector('.audio-wave');
    if (!host || !detail.transport.media.dataset.peaks) return;
    if (!observer || visible.has(host)) return mount(detail, host);
    // 首次进入视口前也可能已经换版，只保留当前版本的绘制任务。
    detail.signal.addEventListener('abort', () => {
      if (pending.get(host) !== detail) return;
      pending.delete(host);
      observer.unobserve(host);
    }, { once: true });
    pending.set(host, detail);
    observer.observe(host);
  });
})();
