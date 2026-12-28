(() => {
  'use strict';

  const players = new WeakMap();
  const ticks = seconds => Math.round(seconds * 100);
  const format = seconds => (ticks(seconds) / 100).toFixed(2);
  const outside = (position, range) => position < range.start || position >= range.end;

  function createLoop(root, toggle) {
    const preset = JSON.parse(toggle.dataset.loop);
    const text = root.querySelector('.audio-loop-text');
    const timeline = root.querySelector('.audio-timeline');
    const selection = timeline.querySelector('.audio-selection');
    const handles = selection.querySelectorAll('.audio-boundary');
    const lockable = root.querySelectorAll('.audio-position, .audio-play, .audio-version, .audio-loop');
    // 同步组以播放器为键，从头切换以各自媒体为键。重复引用不共享读者的修改。
    const saved = new Map();
    let detail;
    let key;
    let active = false;
    let range = null;
    let drag = null;
    let duration = 0;

    function draw(value) {
      selection.hidden = !value;
      if (!value) return;
      handles.forEach((handle, index) => {
        handle.hidden = duration <= 0.25;
        const seconds = index ? value.end : value.start;
        handle.setAttribute('aria-valuemin', String(index ? value.start + 0.25 : 0));
        handle.setAttribute('aria-valuemax', String(index ? duration : value.end - 0.25));
        handle.setAttribute('aria-valuenow', String(seconds));
        handle.setAttribute('aria-valuetext', format(seconds) + ' 秒');
        handle.dataset.time = format(seconds) + ' s';
      });
      selection.style.left = value.start / duration * 100 + '%';
      selection.style.width = (value.end - value.start) / duration * 100 + '%';
    }

    function describe() {
      if (!range) {
        text.textContent = '播放后读取时长';
        return;
      }
      const { start, end } = range;
      const marks = JSON.parse(detail.transport.media.dataset.markers || '[]');
      const mark = marks.find(item => item.start === start && item.end === end);
      const label = range.whole ? '整段' : range.label || mark?.label || '选区';
      const note = range.invalid ? '预设超出可用范围，已改为' : '';
      text.textContent = note + label + ' · ' + format(start) + ' – ' + format(end) + ' 秒';
    }

    function apply() {
      const { transport } = detail;
      duration = transport.duration;
      const choice = saved.get(key) || preset;
      range = null;
      if (active && duration > 0) {
        const invalid = choice.invalid || choice.end > duration;
        range = invalid || choice.end == null
          ? { start: 0, end: duration, whole: true, invalid }
          : choice;
      }
      toggle.setAttribute('aria-pressed', String(active));
      text.toggleAttribute('data-notice', active && (!range || !!range.invalid));
      if (active) describe();
      else text.textContent = '';
      draw(range);
      if (transport.sync) {
        transport.setLoop(range);
      } else {
        transport.media.loop = !!range?.whole;
        if (range && outside(transport.position, range)) transport.seek(range.start, true);
      }
      transport.updateTimeline();
    }

    function bind(next) {
      const { transport, ownsPlayback } = next;
      if (detail?.transport === transport) {
        // A/B 同位置切换只替换标记名称，不重置时钟、循环边界或播放位置。
        if (active) describe();
        return;
      }
      if (drag) finish(false);
      const previous = detail?.transport;
      const oldKey = key;
      key = transport.sources?.length === 2 ? root : transport.media;
      if (previous?.media !== transport.media) active = false;
      else if (saved.has(oldKey)) saved.set(key, saved.get(oldKey));
      detail = next;
      const { media, signal } = transport;
      const playback = transport.sync ? transport : media;
      transport.beforeSeek = seconds => {
        if (range && outside(seconds, range)) {
          active = false;
          apply();
        }
      };
      transport.refreshLoop = () => {
        if (duration !== transport.duration && !drag?.draft) apply();
      };
      playback.addEventListener('durationchange', transport.refreshLoop, { signal });
      if (!transport.sync) {
        // 原生分段播放仅作基础回绕，后台标签页仍由 timeupdate 或 ended 兜底。
        transport.checkLoop = () => {
          if (!range || range.whole || media.paused || media.seeking || !ownsPlayback()) return;
          if (media.currentTime >= range.end) transport.seek(range.start);
        };
        media.addEventListener('timeupdate', transport.checkLoop, { signal });
        media.addEventListener('ended', () => {
          if (!range || !ownsPlayback() || drag?.draft) return;
          transport.seek(range.start);
          transport.play();
        }, { signal });
        signal.addEventListener('abort', () => { media.loop = false; }, { once: true });
      }
      toggle.hidden = false;
      apply();
    }

    function move(index, value) {
      // 只量化正在拖动的一端。文件真实终点和作者给定的另一端保持原精度。
      const { start, end } = range;
      if (!index) {
        const latest = Math.floor(end * 100 + 1e-7) - 25;
        return { start: Math.max(0, Math.min(latest, value)) / 100, end };
      }
      const earliest = Math.ceil(start * 100 - 1e-7) + 25;
      const next = Math.max(earliest, value);
      return { start, end: next >= ticks(duration) ? duration : next / 100 };
    }

    function save(value) {
      if (value.start === 0 && value.end === duration) saved.set(key, {});
      else if (value.start === preset.start && value.end === preset.end) saved.delete(key);
      else saved.set(key, value);
    }

    function finish(commit, event) {
      if (!drag) return;
      const { handle, id, draft, resume } = drag;
      drag = null;
      if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
      if (!draft) {
        // 扩展的触控区也覆盖了一小段波形。轻点边线旁的空白仍按普通进度条定位。
        if (commit && range) {
          const box = timeline.getBoundingClientRect();
          const x = event.clientX - box.left;
          const edge = handle === handles[0] ? range.start : range.end;
          if (x >= 0 && x <= box.width && Math.abs(x - edge / duration * box.width) > 5) {
            const slider = timeline.querySelector('.audio-position');
            slider.focus({ preventScroll: true });
            detail.transport.seek(x / box.width * duration);
            detail.transport.updateTimeline();
          }
        }
        return;
      }
      handle.removeAttribute('data-dragging');
      detail.transport.editing = false;
      lockable.forEach(button => { button.disabled = false; });
      if (commit) save(draft);
      apply();
      resume();
    }

    toggle.addEventListener('click', () => {
      active = !active;
      apply();
    });
    root.addEventListener('keydown', event => {
      if (drag && event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        finish(false);
      }
    });

    handles.forEach((handle, index) => {
      handle.addEventListener('pointerdown', event => {
        if (drag || !range || !event.isPrimary || event.button !== 0) return;
        handle.setPointerCapture(event.pointerId);
        handle.focus({ preventScroll: true });
        drag = { handle, id: event.pointerId, x: event.clientX, y: event.clientY };
      });
      handle.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId || drag.handle !== handle || !range) return;
        const dx = event.clientX - drag.x;
        if (!drag.draft) {
          // 确认横向拖动后才暂停。轻触或上下滚动不会打断试听。
          const threshold = event.pointerType === 'touch' ? 6 : 3;
          if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
          drag.resume = detail.pauseForEdit();
          detail.transport.editing = true;
          lockable.forEach(button => { button.disabled = true; });
          handle.setAttribute('data-dragging', '');
        }
        const width = timeline.getBoundingClientRect().width;
        const origin = index ? range.end : range.start;
        drag.draft = move(index, ticks(origin + dx / width * duration));
        draw(drag.draft);
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        handle.addEventListener(type, event => {
          if (drag?.id === event.pointerId && drag.handle === handle) finish(type === 'pointerup', event);
        });
      }
      handle.addEventListener('keydown', event => {
        if (drag || !range) return;
        const step = event.shiftKey ? 10 : 1;
        const value = ticks(index ? range.end : range.start);
        const next = {
          ArrowLeft: value - step, ArrowDown: value - step,
          ArrowRight: value + step, ArrowUp: value + step,
          Home: 0, End: ticks(duration)
        }[event.key];
        if (!Number.isFinite(next)) return;
        event.preventDefault();
        save(move(index, next));
        apply();
      });
    });
    return bind;
  }

  document.addEventListener('docx:audio-ready', ({ target, detail }) => {
    const toggle = target.querySelector('.audio-loop');
    if (!toggle) return;
    if (!players.has(target)) players.set(target, createLoop(target, toggle));
    players.get(target)(detail);
  });
})();
