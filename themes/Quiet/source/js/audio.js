(() => {
  'use strict';

  // 发出播放请求时就占用播放权，等待网络期间也可以被其他播放器取消。
  let owner = null;
  let playSequence = 0;
  function claim(transport) {
    if (owner !== transport) {
      owner?.pause();
      playSequence++;
    }
    owner = transport;
  }
  const clamp = (value, max) => Math.min(Math.max(value, 0), max);
  const known = seconds => Number.isFinite(seconds) && seconds > 0;

  function clock(seconds) {
    const units = [Math.floor(seconds / 60) % 60, Math.floor(seconds % 60)];
    if (seconds >= 3600) units.unshift(Math.floor(seconds / 3600));
    return units.map(n => String(n).padStart(2, '0')).join(':');
  }

  function fill(slider, percent) {
    slider.style.setProperty('--fill', percent + '%');
  }

  // 滑块与波形共用同一个媒体元素。所有定位都以秒为单位。
  function createTransport(media, getHint, showError, signal) {
    let pending = null;
    let request = 0;
    media.addEventListener('loadedmetadata', () => {
      if (pending !== null && known(media.duration)) {
        media.currentTime = clamp(pending, media.duration);
      }
      pending = null;
    }, { signal });
    return {
      media,
      signal,
      get duration() {
        if (known(media.duration)) return media.duration;
        return media.readyState ? 0 : getHint();
      },
      get position() { return pending ?? media.currentTime; },
      seek(seconds, defer = false) {
        if (signal.aborted || !Number.isFinite(seconds) || !known(this.duration) || media.error) return;
        const target = clamp(seconds, this.duration);
        this.beforeSeek?.(target);
        if (known(media.duration)) {
          pending = null;
          media.currentTime = target;
        } else {
          // 仅有预估时长时，首次定位才请求元数据，暂停状态下也能先选位置。
          pending = target;
          if (!defer) media.preload = 'metadata';
        }
      },
      play() {
        if (signal.aborted) return;
        claim(this);
        const current = ++request;
        if (media.error) {
          pending = null;
          media.load();
        }
        if (media.ended) media.currentTime = 0;
        media.play().catch(error => {
          if (!signal.aborted && current === request && error.name !== 'AbortError') showError();
        });
      },
      pause() {
        if (signal.aborted) return;
        if (owner === this) owner = null;
        request++;
        media.pause();
      }
    };
  }

  function mountTimeline(root, transport) {
    const { signal } = transport;
    // 同步组的进度和事件来自共享时钟，两条原生媒体始终保持暂停。
    const media = transport.sync ? transport : transport.media;
    const slider = root.querySelector('.audio-position');
    const elapsed = root.querySelector('.audio-elapsed');
    const total = root.querySelector('.audio-total');
    let drag = null;
    let frame = 0;

    function update() {
      const duration = transport.duration;
      const seconds = drag ? drag.target : transport.position;
      const time = clock(seconds);
      const length = known(duration) ? clock(duration) : '--:--';
      if (elapsed.textContent !== time || total.textContent !== length || !slider.hasAttribute('aria-valuetext')) {
        elapsed.textContent = time;
        total.textContent = length;
        slider.setAttribute('aria-valuetext', time + ' / ' + length);
      }
      const disabled = !known(duration) || !!media.error || !!transport.editing;
      if (slider.disabled !== disabled) slider.disabled = disabled;
      if (Number(slider.max) !== duration) slider.max = duration;
      slider.value = seconds;
      const progress = known(duration) ? clamp(seconds / duration, 1) : 0;
      fill(slider, progress * 100);
      transport.drawProgress?.(progress);
    }

    // 短音效只靠 timeupdate 会明显跳格。仅播放时跟随当前帧，暂停、缓冲时停止。
    function follow() {
      transport.checkLoop?.();
      if (!drag) update();
      if (!media.paused && (transport.sync || media.readyState >= 3)) frame = requestAnimationFrame(follow);
    }

    // 拖动期间仅预览。纵向滚动触发 pointercancel，不向音频写入位置。
    function preview(event) {
      if (drag?.id !== event.pointerId) return;
      const rect = slider.getBoundingClientRect();
      drag.target = clamp((event.clientX - rect.left) / rect.width, 1) * transport.duration;
      update();
    }
    slider.addEventListener('pointerdown', event => {
      if (slider.disabled || !event.isPrimary || event.button !== 0) return;
      event.preventDefault();
      slider.focus({ preventScroll: true });
      slider.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, playing: !media.paused };
      preview(event);
    }, { signal });
    slider.addEventListener('pointermove', preview, { signal });
    slider.addEventListener('pointerup', event => {
      if (drag?.id !== event.pointerId) return;
      preview(event);
      // 拖动短片段期间可能自然播完，切换到别的播放器则不能抢回播放权。
      const resume = drag.playing && media.ended && owner === transport;
      transport.seek(drag.target);
      if (resume && drag.target < transport.duration) transport.play();
      drag = null;
      update();
    }, { signal });
    slider.addEventListener('lostpointercapture', () => {
      drag = null;
      update();
    }, { signal });
    // 方向键按 0.1 秒细调，原生 Home / End 可到达非整秒的结尾。
    slider.addEventListener('keydown', event => {
      const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
      if (!step || event.altKey || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      transport.seek(transport.position + step * 0.1);
      update();
    }, { signal });
    slider.addEventListener('input', () => {
      if (!drag) transport.seek(slider.valueAsNumber);
      update();
    }, { signal });
    media.addEventListener('playing', () => {
      cancelAnimationFrame(frame);
      follow();
    }, { signal });
    for (const event of ['pause', 'waiting', 'error']) {
      media.addEventListener(event, () => {
        cancelAnimationFrame(frame);
        update();
      }, { signal });
    }
    for (const event of ['durationchange', 'loadedmetadata', 'timeupdate', 'seeked', 'ended', 'error', 'emptied']) {
      media.addEventListener(event, update, { signal });
    }
    signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true });
    transport.updateTimeline = update;
    update();
    return update;
  }

  function mountVolume(root, media, signal, sync) {
    const mute = root.querySelector('.audio-mute');
    const level = root.querySelector('.audio-level');
    function update() {
      const silent = media.muted || !media.volume;
      sync?.setLevel(silent ? 0 : media.volume);
      mute.toggleAttribute('data-muted', silent);
      mute.setAttribute('aria-label', silent ? '取消静音' : '静音');
      level.value = silent ? 0 : Math.round(media.volume * 100);
      level.setAttribute('aria-valuetext', level.value + '%');
      fill(level, level.value);
    }
    mute.addEventListener('click', () => {
      if (!media.volume) {
        media.volume = 1;
        media.muted = false;
      } else {
        media.muted = !media.muted;
      }
    }, { signal });
    level.addEventListener('input', () => {
      media.volume = level.valueAsNumber / 100;
      media.muted = false;
    }, { signal });
    media.addEventListener('volumechange', update, { signal });
    update();
  }

  function enhance(root) {
    const sources = root.querySelectorAll('audio');
    const versions = root.querySelector('.audio-versions');
    const choices = root.querySelectorAll('.audio-version');
    const controls = root.querySelector('.audio-controls');
    const button = root.querySelector('.audio-play');
    const status = root.querySelector('.audio-status');
    const title = root.querySelector('.audio-title').textContent;
    const timeline = root.querySelector('.audio-timeline');
    const loop = root.querySelector('.audio-loop');
    const nativeOnly = new Set();
    let current;
    let controller;
    let fallbackNotice = '';

    function showVersion(media) {
      const name = versions ? title + ' ' + media.getAttribute('aria-label') : title;
      timeline.querySelector('.audio-position').setAttribute('aria-label', name + ' 播放进度');
      choices.forEach((choice, i) => choice.setAttribute('aria-pressed', String(sources[i] === media)));
      return name;
    }

    function ready(transport, signal, setPeakDuration) {
      root.dispatchEvent(new CustomEvent('docx:audio-ready', {
        bubbles: true,
        detail: {
          transport, timeline, signal, setPeakDuration,
          ownsPlayback: () => owner === transport,
          // 编辑中其他播放器即使已经暂停，也不能被原播放器抢回播放权。
          pauseForEdit() {
            const sequence = playSequence;
            const playback = transport.sync ? transport : transport.media;
            const resume = owner === transport && !playback.paused;
            transport.pause();
            return () => {
              if (resume && sequence === playSequence && !transport.signal.aborted) transport.play();
            };
          }
        }
      }));
    }

    function hint(media) {
      return media.dataset.duration.split(':').reduce((s, n) => s * 60 + Number(n), 0) || 0;
    }

    // 每次只把一个音源接到控件上。切换时旧版本的异步回调、波形和指针事件一并失效。
    function select(media, { resume = false, restore = null, failedVersion = '', offset = 0 } = {}) {
      if (current?.media === media) return;
      if (current) {
        current.pause();
        controller.abort();
        if (media.volume !== current.media.volume) media.volume = current.media.volume;
        if (media.muted !== current.media.muted) media.muted = current.media.muted;
        if (!failedVersion && media.readyState && !media.error) media.currentTime = 0;
      }
      controller = new AbortController();
      const { signal } = controller;
      const pair = versions?.dataset.mode === 'sync';
      if (pair || (loop && !nativeOnly.has(media))) {
        setupBuffered(pair, media, { resume, restore, failedVersion, offset });
        return;
      }
      const name = showVersion(media);
      const notice = failedVersion ? failedVersion + ' 加载失败，重新选择该版本可重试。' : fallbackNotice;
      const duration = hint(media);
      let peakDuration = 0;
      function state(value, action, message = '') {
        button.dataset.state = value;
        button.setAttribute('aria-label', action + ' ' + name);
        status.textContent = message || notice;
      }
      function fail() {
        if (signal.aborted) return;
        // 播放中切换失败时，原版本从暂停处继续。其他播放器接管后不再恢复。
        if (restore && owner === transport) {
          select(restore.media, { resume: true, offset: restore.position, failedVersion: media.getAttribute('aria-label') });
          return;
        }
        state('error', '重试', '音频加载失败，点击重试。');
      }
      const transport = createTransport(media, () => peakDuration || duration, fail, signal);
      current = transport;
      const updateTimeline = mountTimeline(root, transport);
      mountVolume(root, media, signal);

      button.addEventListener('click', () => {
        restore = null;
        if (media.paused || media.error) transport.play();
        else transport.pause();
      }, { signal });
      media.addEventListener('play', () => {
        if (media.paused) return;
        // 浏览器的媒体快捷键也可能触发播放。
        claim(transport);
        state('playing', '暂停', media.readyState < 3 ? '正在加载…' : '');
      }, { signal });
      media.addEventListener('waiting', () => {
        if (!media.paused) state('playing', '暂停', '正在缓冲…');
      }, { signal });
      media.addEventListener('playing', () => {
        if (media.paused) return;
        restore = null;
        state('playing', '暂停');
      }, { signal });
      media.addEventListener('pause', () => {
        if (media.paused && !media.error) state('paused', '播放');
      }, { signal });
      media.addEventListener('ended', () => {
        if (media.ended) state('ended', '重新播放');
      }, { signal });
      media.addEventListener('error', fail, { signal });
      state('paused', '播放');
      ready(transport, signal, seconds => {
        if (signal.aborted) return;
        peakDuration = known(seconds) ? seconds : 0;
        transport.refreshLoop?.();
        updateTimeline();
      });
      if (offset > 0) transport.seek(offset, true);
      if (resume) transport.play();
      else if (media.error) fail();
    }

    // 同步组换版只更新增益与视图，播放、音量和时间轴的生命周期属于整组。
    function setupBuffered(pair, initial, options) {
      const { signal } = controller;
      const tracks = pair ? Array.from(sources) : [initial];
      const lengths = tracks.map(hint);
      let view;
      // 单条循环也会在从头换版时销毁，随播放控制器一起清掉旧波形。
      signal.addEventListener('abort', () => view?.abort(), { once: true });
      function fallback(reason) {
        const media = current?.media || initial;
        const resume = current ? owner === current && !current.paused : options.resume;
        const offset = current?.position ?? options.offset;
        controller.abort();
        if (owner === current) owner = null;
        current = null;
        if (pair) {
          media.volume = initial.volume;
          media.muted = initial.muted;
          fallbackNotice = reason + '，当前从头切换。';
          versions.dataset.mode = 'restart';
          versions.setAttribute('aria-label', '切换版本，从头试听');
        }
        nativeOnly.add(media);
        select(media, { ...options, resume, offset });
      }
      // 上一版本已停止并解除绑定。同步初始化失败时应回退到本次选中的版本。
      current = null;
      const detail = { sources: tracks, lengths, signal, claim, fallback };
      document.dispatchEvent(new CustomEvent('docx:audio-sync', { detail }));
      const sync = detail.transport;
      if (!sync) return fallback(detail.reason || '同步试听不可用');
      current = sync;
      const update = mountTimeline(root, sync);
      mountVolume(root, initial, signal, sync);

      function refresh() {
        const name = showVersion(sync.media);
        button.dataset.state = sync.ended ? 'ended' : sync.paused ? 'paused' : 'playing';
        const action = sync.ended ? '重新播放' : sync.paused ? '播放' : '暂停';
        button.setAttribute('aria-label', action + ' ' + name);
        const message = options.failedVersion ? options.failedVersion + ' 加载失败，重新选择该版本可重试。' : fallbackNotice;
        status.textContent = sync.loading ? (pair ? '正在准备两个版本…' : '正在加载…') : message;
      }
      function renderVersion() {
        view?.abort();
        view = new AbortController();
        const { signal: viewSignal } = view;
        refresh();
        ready(sync, viewSignal, seconds => {
          if (viewSignal.aborted || !known(seconds)) return;
          lengths[sync.index] = seconds;
          sync.refreshLoop?.();
          update();
        });
      }
      button.addEventListener('click', () => sync.paused ? sync.play() : sync.pause(), { signal });
      for (const event of ['waiting', 'playing', 'pause', 'ended', 'seeked']) {
        sync.addEventListener(event, refresh, { signal });
      }
      sync.addEventListener('versionchange', renderVersion, { signal });
      renderVersion();
      if (options.offset > 0) sync.seek(options.offset);
      if (options.resume) sync.play();
    }

    select(sources[0]);
    choices.forEach((choice, i) => choice.addEventListener('click', () => {
      if (current.sync && current.sources.length === 2) return current.switchTo(sources[i]);
      const prior = current.sync ? current : current.media;
      const resume = !prior.paused && !prior.error && !prior.ended;
      const restore = resume && (current.nodes || prior.readyState >= 3)
        ? { media: current.media, position: current.position } : null;
      select(sources[i], { resume, restore });
    }));
    root.querySelectorAll('audio, .audio-native-label').forEach(node => { node.hidden = true; });
    sources.forEach(media => { media.controls = false; });
    controls.hidden = false;
    if (versions) versions.hidden = false;
  }

  document.querySelectorAll('.audio-player').forEach(root => {
    try {
      enhance(root);
    } catch (error) {
      console.warn('音频控件初始化失败，使用浏览器播放器。', error);
    }
  });
})();
