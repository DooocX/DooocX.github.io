(() => {
  'use strict';

  // 同步组解码两版，独立循环只解码当前版本。整页最多保留最近一组。
  const maxSeconds = 30;
  const fadeSeconds = 0.008;
  const tooLong = '同步试听限 30 秒以内';
  const mismatch = '两版音频长度不同';
  let context;
  let cached;
  let active;
  let releaseTimer;

  function releaseAudio() {
    clearTimeout(releaseTimer);
    cached = null;
    context?.close();
    context = null;
  }

  function checkLength(seconds) {
    if (seconds > maxSeconds) throw new Error(tooLong);
    if (!Number.isFinite(seconds) || seconds <= 0) throw new Error();
  }

  // 未手填时长且没有可用峰值时，先读元数据，避免直接完整解码长音频。
  function metadata(url, signal) {
    return new Promise((resolve, reject) => {
      const probe = new Audio();
      function finish() {
        const seconds = probe.duration;
        probe.onloadedmetadata = probe.onerror = null;
        signal.removeEventListener('abort', finish);
        probe.removeAttribute('src');
        probe.load();
        if (signal.aborted || !seconds) reject(new Error());
        else resolve(seconds);
      }
      probe.preload = 'metadata';
      probe.onloadedmetadata = probe.onerror = finish;
      signal.addEventListener('abort', finish, { once: true });
      probe.src = url;
    });
  }

  async function loadBuffers(ctx, sources, lengths, signal) {
    const urls = sources.map(source => source.src);
    if (cached && cached.urls.length === urls.length && cached.urls.every((url, i) => url === urls[i])) {
      return cached.buffers;
    }
    cached = null;
    await Promise.all(sources.map(async (source, i) => {
      checkLength(lengths[i] || await metadata(source.src, signal));
    }));
    const buffers = await Promise.all(urls.map(async url => {
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error();
      const data = await response.arrayBuffer();
      if (signal.aborted) throw new Error();
      const buffer = await ctx.decodeAudioData(data);
      checkLength(buffer.duration);
      return buffer;
    }));
    // 同一个上下文已将两版转换到相同采样率。逐帧核对，避免裁掉尾音或按比例拉伸。
    if (buffers.length === 2 && buffers[0].length !== buffers[1].length) throw new Error(mismatch);
    if (!signal.aborted) cached = { urls, buffers };
    return buffers;
  }

  class SyncTransport extends EventTarget {
    constructor({ sources, lengths, signal, claim, fallback }) {
      super();
      this.sync = true;
      this.sources = sources;
      this.lengths = lengths;
      this.signal = signal;
      this.claim = claim;
      this.fallback = fallback;
      this.index = 0;
      this.level = 1;
      this.offset = 0;
      this.range = null;
      this.decodedDuration = 0;
      this.nodes = null;
      this.loading = null;
      signal.addEventListener('abort', () => this.pause(), { once: true });
    }

    get media() { return this.sources[this.index]; }
    get duration() { return this.decodedDuration || this.lengths[0] || this.lengths[1] || 0; }
    get paused() { return !this.loading && !this.nodes; }
    get ended() { return this.paused && this.duration > 0 && this.offset >= this.duration; }
    get position() {
      const elapsed = this.nodes ? Math.max(0, context.currentTime - this.started) : 0;
      const position = this.offset + elapsed;
      if (this.range && position >= this.range.end) {
        const { start, end } = this.range;
        return start + (position - start) % (end - start);
      }
      return Math.min(this.duration, position);
    }

    // 两路由同一音频时钟回绕，界面只读位置，不用定时器反复 seek。
    applyLoop(source) {
      if (this.range) {
        source.loopStart = this.range.start;
        source.loopEnd = this.range.end;
      }
      source.loop = !!this.range;
    }

    setLoop(range) {
      const position = this.position;
      this.range = range;
      if (range && (position < range.start || position >= range.end)) {
        this.seek(range.start);
        return;
      }
      // 关闭循环时从已回绕的位置继续播放，不能退回首次起播的绝对时钟。
      this.offset = position;
      if (this.nodes) {
        this.started = Math.max(this.started, context.currentTime);
        for (const { source } of this.nodes) this.applyLoop(source);
      }
    }

    setLevel(value) {
      this.level = value;
      if (this.nodes) this.master.gain.setTargetAtTime(value, context.currentTime, 0.003);
    }

    switchTo(media) {
      const index = this.sources.indexOf(media);
      if (index < 0 || index === this.index || this.signal.aborted) return;
      if (this.nodes) {
        const now = context.currentTime;
        // 计算上一次淡化的中间值。即使连续点击也从当前增益开始，两路之和保持为 1。
        const fraction = Math.min(1, (now - this.fadeStart) / fadeSeconds);
        const mix = this.fadeFrom + (this.index - this.fadeFrom) * fraction;
        this.fadeFrom = mix;
        this.fadeStart = now;
        this.nodes.forEach(({ gain }, i) => {
          const param = gain.gain;
          param.cancelScheduledValues(now);
          param.setValueAtTime(i ? mix : 1 - mix, now);
          param.linearRampToValueAtTime(i === index ? 1 : 0, now + fadeSeconds);
        });
      }
      this.index = index;
      this.dispatchEvent(new Event('versionchange'));
    }

    start(buffers) {
      this.master = context.createGain();
      this.master.gain.value = this.level;
      this.master.connect(context.destination);
      this.nodes = buffers.map((buffer, i) => {
        const source = context.createBufferSource();
        source.buffer = buffer;
        this.applyLoop(source);
        const gain = context.createGain();
        gain.gain.value = i === this.index ? 1 : 0;
        source.connect(gain).connect(this.master);
        return { source, gain };
      });
      this.nodes[0].source.onended = () => this.finish();
      this.fadeFrom = this.index;
      this.fadeStart = context.currentTime;
      this.started = context.currentTime + 0.005;
      for (const { source } of this.nodes) source.start(this.started, this.offset);
      this.dispatchEvent(new Event('playing'));
    }

    stopNodes() {
      if (!this.nodes) return;
      for (const { source, gain } of this.nodes) {
        source.onended = null;
        source.stop();
        source.disconnect();
        gain.disconnect();
      }
      this.master.disconnect();
      this.master = this.nodes = null;
    }

    async play() {
      if (this.signal.aborted || !this.paused) return;
      this.claim(this);
      active = this;
      clearTimeout(releaseTimer);
      if (this.ended) this.offset = 0;
      const job = new AbortController();
      this.loading = job;
      this.dispatchEvent(new Event('waiting'));
      // 浏览器可能一直挂起 resume，慢网期间仍允许用户主动取消。
      const timeout = setTimeout(() => {
        if (this.loading === job) this.fallback('同步准备超时');
      }, 15000);
      try {
        context ??= new AudioContext();
        const [, buffers] = await Promise.all([
          context.resume(), loadBuffers(context, this.sources, this.lengths, job.signal)
        ]);
        if (job.signal.aborted) return;
        this.decodedDuration = buffers[0].duration;
        this.dispatchEvent(new Event('durationchange'));
        if (this.offset >= this.duration) return this.finish();
        this.loading = null;
        this.start(buffers);
      } catch (error) {
        if (job.signal.aborted) return;
        const reason = [tooLong, mismatch].includes(error.message) ? error.message : '同步音频不可用';
        this.fallback(reason);
      } finally {
        clearTimeout(timeout);
      }
    }

    pause() {
      if (active !== this) return;
      this.offset = this.position;
      this.loading?.abort();
      this.loading = null;
      this.stopNodes();
      active = null;
      releaseTimer = setTimeout(releaseAudio, 60000);
      this.dispatchEvent(new Event('pause'));
    }

    finish() {
      this.pause();
      this.offset = this.duration;
      this.dispatchEvent(new Event('ended'));
    }

    seek(seconds) {
      if (this.signal.aborted || !Number.isFinite(seconds) || !this.duration) return;
      const target = Math.max(0, Math.min(this.duration, seconds));
      this.beforeSeek?.(target);
      this.offset = target;
      if (this.offset >= this.duration) this.finish();
      else if (this.nodes) {
        const buffers = this.nodes.map(node => node.source.buffer);
        this.stopNodes();
        this.start(buffers);
      }
      this.dispatchEvent(new Event('seeked'));
    }
  }

  // 即使此脚本被拦截，基础播放器仍能使用原生媒体从头切换。
  document.addEventListener('docx:audio-sync', ({ detail }) => {
    const { lengths } = detail;
    if (lengths.some(n => n > maxSeconds)) detail.reason = tooLong;
    else if (lengths.length === 2 && lengths.every(Boolean) && lengths[0] !== lengths[1]) detail.reason = mismatch;
    else if (window.AudioContext) detail.transport = new SyncTransport(detail);
  });

  window.addEventListener('pagehide', () => {
    active?.pause();
    releaseAudio();
  });
})();
