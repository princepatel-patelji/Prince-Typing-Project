/* ══════════════════════════════════════════════════════════════
   KeyDrift v3.0.0 — js/typing-engine.js
   ROOT-CAUSE FIXED Typing Engine:
   - Fixed double-offset caret jumping bug (uses exact bounding-box
     coordinates relative to .words-viewport, NEVER double-adds
     wEl.offsetLeft + ch.offsetLeft!).
   - Fixed fast-typing keystroke drop on space batches (processes
     ALL characters in order, e.g. "the qu" commits "the" AND keeps
     "qu" for the next word!).
   - In-place span class updates (zero DOM thrashing at 150+ WPM).
   - Locked hidden input selection to end + IME composition guard.
   - Safe auto-scroll without ever desyncing caret position.
   ══════════════════════════════════════════════════════════════ */
window.KeyDrift = window.KeyDrift || {};

(function (KD) {
  'use strict';

  function createTypingEngine() {
    let els = {};
    let callbacks = {};
    let config = {
      mode: 'time',
      durationSec: 30,
      wordCount: 25,
      lang: 'en200',
      difficulty: 'medium',
      category: 'common',
      punct: false,
      nums: false,
      backspaceLock: false,
      practiceMode: false,
      multiplayer: false,
      exam: null,
      customText: '',
      fixedText: '',
      fixedWords: null,
      label: ''
    };

    let words = [], typedWords = [], wordEls = [], wordSpanCache = [];
    let curWordIdx = 0, started = false, finished = false, locked = false;
    let isComposing = false;
    let startTs = 0, elapsedSec = 0, tickTimer = null;
    let tabArmed = false, tabTimer = null, lineOffset = 0;
    let sessionWeak = {}, timeline = [], lastSampleSec = 0, lastWordText = '';
    let clientRaceId = '';

    function genUuid() {
      if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = Math.random() * 16 | 0;
        return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
      });
    }

    function bind(elements, cbs) {
      els = elements;
      callbacks = cbs || {};
      const inp = els.input;
      if (!inp) return;

      els.stage.addEventListener('click', () => focusInput());
      els.stage.addEventListener('touchstart', () => focusInput(), { passive: true });
      inp.addEventListener('focus', () => {
        els.stage.classList.add('focused');
        if (els.focusOverlay) els.focusOverlay.hidden = true;
        pinInputCursorToEnd();
        updateCaret();
      });
      inp.addEventListener('blur', () => {
        els.stage.classList.remove('focused');
        if (started && !finished && !locked && els.focusOverlay) els.focusOverlay.hidden = false;
      });
      inp.addEventListener('compositionstart', () => { isComposing = true; });
      inp.addEventListener('compositionend', () => { isComposing = false; onInput(); });
      inp.addEventListener('keydown', onKeyDown);
      inp.addEventListener('input', onInput);
      inp.addEventListener('paste', (e) => e.preventDefault());
      inp.addEventListener('copy', (e) => e.preventDefault());
      inp.addEventListener('cut', (e) => e.preventDefault());
      window.addEventListener('resize', () => {
        if (words.length) { updateScroll(true); updateCaret(); }
      });
    }

    function pinInputCursorToEnd() {
      const inp = els.input;
      if (!inp) return;
      try {
        const len = inp.value.length;
        if (inp.selectionStart !== len || inp.selectionEnd !== len) {
          inp.setSelectionRange(len, len);
        }
      } catch (e) {}
    }

    function focusInput() {
      if (finished || locked || !els.input) return;
      try { els.input.focus({ preventScroll: true }); } catch (e) { els.input.focus(); }
      pinInputCursorToEnd();
      if (KD.Sound) KD.Sound.unlock();
    }

    function clearTimers() {
      if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
      if (tabTimer) { clearTimeout(tabTimer); tabTimer = null; }
      tabArmed = false;
    }

    function buildWordList() {
      if (Array.isArray(config.fixedWords) && config.fixedWords.length) return config.fixedWords.slice();
      if (config.fixedText && config.fixedText.trim()) return config.fixedText.trim().split(/\s+/);
      if (config.mode === 'sentence') {
        config.label = 'Sentence';
        return KD.Data.SENTENCES[Math.floor(Math.random() * KD.Data.SENTENCES.length)].split(/\s+/);
      }
      if (config.mode === 'paragraph') {
        config.label = 'Paragraph';
        return KD.Data.PARAGRAPHS[Math.floor(Math.random() * KD.Data.PARAGRAPHS.length)].split(/\s+/);
      }
      if (config.mode === 'quote') {
        const q = KD.Data.QUOTES[Math.floor(Math.random() * KD.Data.QUOTES.length)];
        config.label = q.author;
        return q.text.split(/\s+/);
      }
      if (config.mode === 'custom') {
        const clean = (config.customText || '').replace(/\s+/g, ' ').trim();
        return clean ? clean.split(' ') : ['Paste', 'or', 'type', 'custom', 'text', 'above', 'to', 'begin.'];
      }
      if (config.mode === 'exam') {
        const p = (config.exam && config.exam.passage) || KD.Data.EXAM_PASSAGES[0];
        return p.text.trim().split(/\s+/);
      }
      const opts = { punct: config.punct, nums: config.nums, difficulty: config.difficulty, category: config.category };
      if (config.mode === 'zen') return KD.Data.generateWords(config.lang, 80, opts);
      if (config.mode === 'words') return KD.Data.generateWords(config.lang, config.wordCount, opts);
      return KD.Data.generateWords(config.lang, Math.max(80, Math.round((config.durationSec / 60) * 150)), opts);
    }

    function createWordDom(idx) {
      const target = words[idx];
      const wEl = document.createElement('span');
      wEl.className = 'word';
      wEl.dataset.index = String(idx);
      const baseSpans = [];
      for (let i = 0; i < target.length; i++) {
        const sp = document.createElement('span');
        sp.className = 'ch';
        sp.textContent = target[i];
        wEl.appendChild(sp);
        baseSpans.push(sp);
      }
      wordSpanCache[idx] = { base: baseSpans, extra: [] };
      return wEl;
    }

    // Fast IN-PLACE DOM class updater (no rebuilding spans on every keystroke!)
    function updateWordDom(idx) {
      const target = words[idx];
      const typed = typedWords[idx] || '';
      const wEl = wordEls[idx];
      const cache = wordSpanCache[idx];
      if (!wEl || !cache) return;

      let hasError = false;
      for (let i = 0; i < target.length; i++) {
        const sp = cache.base[i];
        if (i < typed.length) {
          if (typed[i] === target[i]) {
            sp.className = 'ch correct';
          } else {
            sp.className = 'ch incorrect';
            hasError = true;
          }
        } else if (idx < curWordIdx) {
          sp.className = 'ch missed';
          hasError = true;
        } else {
          sp.className = 'ch';
        }
      }

      // Sync extra spans cleanly without touching base spans
      const neededExtra = Math.max(0, typed.length - target.length);
      if (neededExtra > 0) hasError = true;
      while (cache.extra.length > neededExtra) {
        const rem = cache.extra.pop();
        if (rem && rem.parentNode) rem.parentNode.removeChild(rem);
      }
      for (let i = 0; i < neededExtra; i++) {
        const ch = typed[target.length + i];
        if (cache.extra[i]) {
          if (cache.extra[i].textContent !== ch) cache.extra[i].textContent = ch;
        } else {
          const ex = document.createElement('span');
          ex.className = 'ch extra';
          ex.textContent = ch;
          wEl.appendChild(ex);
          cache.extra.push(ex);
        }
      }

      wEl.classList.toggle('word-error', idx < curWordIdx && hasError);
      wEl.classList.toggle('word-active', idx === curWordIdx);
    }

    function appendMoreWords(extraCount = 35) {
      const more = KD.Data.generateWords(config.lang, extraCount, {
        punct: config.punct, nums: config.nums, difficulty: config.difficulty, category: config.category
      });
      const base = words.length;
      more.forEach((w, off) => {
        const idx = base + off;
        words.push(w);
        typedWords.push('');
        const wEl = createWordDom(idx);
        wordEls.push(wEl);
        els.track.appendChild(wEl);
      });
    }

    function renderAllWords() {
      els.track.textContent = '';
      wordEls = [];
      wordSpanCache = [];
      const frag = document.createDocumentFragment();
      for (let i = 0; i < words.length; i++) {
        const wEl = createWordDom(i);
        wordEls.push(wEl);
        frag.appendChild(wEl);
      }
      els.track.appendChild(frag);
      for (let i = 0; i < words.length; i++) updateWordDom(i);
      lineOffset = 0;
      els.track.style.transform = 'translateY(0px)';
    }

    function load(nextConfig, reuseLastWords = false) {
      clearTimers();
      config = Object.assign({}, config, nextConfig || {});
      words = (reuseLastWords && lastWordText) ? lastWordText.split(' ') : buildWordList();
      lastWordText = words.join(' ');
      typedWords = words.map(() => '');
      curWordIdx = 0;
      started = false;
      finished = false;
      locked = !!config.startLocked;
      isComposing = false;
      startTs = 0;
      elapsedSec = 0;
      sessionWeak = {};
      timeline = [];
      lastSampleSec = 0;
      clientRaceId = genUuid();

      if (els.input) els.input.value = '';
      if (els.focusOverlay) els.focusOverlay.hidden = true;
      if (els.lockIndicator) els.lockIndicator.hidden = !config.backspaceLock;
      if (els.stage) els.stage.classList.toggle('has-lock', !!config.backspaceLock);
      if (els.bsHint) els.bsHint.hidden = !config.backspaceLock;

      renderAllWords();
      updateCaret();
      if (callbacks.onReset) callbacks.onReset(getSnapshot());
    }

    function unlockAndStart(startEpochMs) {
      locked = false;
      startTs = startEpochMs ? Math.max(0, performance.now() - Math.max(0, Date.now() - startEpochMs)) : performance.now();
      if (!started) {
        started = true;
        tickTimer = setInterval(onTick, 100);
        if (els.caret) els.caret.classList.remove('blink');
        if (callbacks.onStart) callbacks.onStart();
      }
      focusInput();
    }

    function startClock() {
      if (started || locked) return;
      started = true;
      startTs = performance.now();
      tickTimer = setInterval(onTick, 100);
      if (els.caret) els.caret.classList.remove('blink');
      if (callbacks.onStart) callbacks.onStart();
    }

    function computeCounts() {
      let correct = 0, incorrect = 0, extra = 0, missed = 0, totalTyped = 0, passageChars = 0;
      for (let i = 0; i < words.length; i++) {
        const t = words[i];
        const ty = typedWords[i] || '';
        passageChars += t.length + (i < words.length - 1 ? 1 : 0);
        if (i > curWordIdx) continue;
        totalTyped += ty.length;
        const ml = Math.min(t.length, ty.length);
        for (let k = 0; k < ml; k++) {
          if (ty[k] === t[k]) correct++;
          else incorrect++;
        }
        if (ty.length > t.length) extra += ty.length - t.length;
        if (i < curWordIdx) {
          if (ty.length < t.length) missed += t.length - ty.length;
          totalTyped += 1;
          correct += 1;
        }
      }
      return { correct, incorrect, extra, missed, totalTyped, passageChars };
    }

    function getSnapshot() {
      const counts = computeCounts();
      const metrics = KD.Stats.computeMetrics({ ...counts, elapsedSec });
      const totalWordChars = words.reduce((a, w) => a + w.length + 1, 0);
      const typedProgressChars = typedWords.slice(0, curWordIdx).reduce((a, _, i) => a + words[i].length + 1, 0) + (typedWords[curWordIdx] || '').length;
      const progressPct = totalWordChars > 0 ? Math.min(100, (typedProgressChars / totalWordChars) * 100) : 0;
      return Object.assign({}, counts, metrics, {
        clientRaceId,
        mode: config.mode,
        durationSec: config.durationSec,
        elapsedSec,
        progressPct,
        started,
        finished,
        totalChars: totalWordChars,
        curWordIdx,
        totalWords: words.length
      });
    }

    function recordCharKey(expected, actual) {
      if (!expected) return;
      const k = expected.toLowerCase();
      if (!sessionWeak[k]) sessionWeak[k] = { attempts: 0, errors: 0 };
      sessionWeak[k].attempts += 1;
      if (actual !== expected) sessionWeak[k].errors += 1;
    }

    function onKeyDown(e) {
      if (finished || locked) {
        if (e.key === 'Escape' && callbacks.onEscape) callbacks.onEscape(false);
        return;
      }

      // Prevent native arrow/Home/End keys from moving hidden-input cursor mid-word!
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
        e.preventDefault();
        pinInputCursorToEnd();
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        tabArmed = true;
        clearTimeout(tabTimer);
        tabTimer = setTimeout(() => { tabArmed = false; }, 1600);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (tabArmed) {
          tabArmed = false;
          if (callbacks.onRestart && !config.multiplayer) callbacks.onRestart();
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (callbacks.onEscape) callbacks.onEscape(started && !finished);
        return;
      }
      if (e.key === 'Backspace') {
        if (config.backspaceLock) {
          e.preventDefault();
          if (KD.Sound) KD.Sound.playKey('error');
          if (callbacks.onLockedBackspace) callbacks.onLockedBackspace();
          return;
        }
        if (els.input.value.length === 0 && curWordIdx > 0) {
          e.preventDefault();
          const oldIdx = curWordIdx;
          curWordIdx = curWordIdx - 1;
          els.input.value = typedWords[curWordIdx] || '';
          pinInputCursorToEnd();
          updateWordDom(curWordIdx);
          updateWordDom(oldIdx);
          updateScroll();
          updateCaret();
          if (KD.Sound) KD.Sound.playKey('backspace');
          if (callbacks.onUpdate) callbacks.onUpdate(getSnapshot());
        } else if (els.input.value.length > 0 && KD.Sound) {
          KD.Sound.playKey('backspace');
        }
      }
    }

    function advanceWordFromBuffer() {
      const target = words[curWordIdx] || '';
      const typed = typedWords[curWordIdx] || '';
      if (!started && !typed.length) return false;

      if (typed.length < target.length) {
        for (let i = typed.length; i < target.length; i++) recordCharKey(target[i], '');
      }
      const prev = curWordIdx;
      curWordIdx++;
      updateWordDom(prev);
      if (KD.Sound) KD.Sound.playKey('space');

      if ((config.mode === 'time' || config.mode === 'zen') && words.length - curWordIdx < 28) {
        appendMoreWords(40);
      }
      if (config.mode !== 'time' && config.mode !== 'zen' && curWordIdx >= words.length) {
        updateWordDom(prev);
        finishTest();
        return true;
      }
      updateWordDom(curWordIdx);
      return false;
    }

    function onInput() {
      if (isComposing) return;
      if (finished || locked) { els.input.value = ''; return; }

      let val = els.input.value.replace(/\r?\n/g, '');
      const prevVal = typedWords[curWordIdx] || '';

      if (config.backspaceLock && val.length < prevVal.length) {
        els.input.value = prevVal;
        pinInputCursorToEnd();
        if (KD.Sound) KD.Sound.playKey('error');
        return;
      }

      // Fast-typing safe batch space processor! Never drops characters typed after space!
      if (val.includes(' ')) {
        const segments = val.split(' ');
        // All segments except the final one are completed words followed by space
        for (let s = 0; s < segments.length - 1; s++) {
          const seg = segments[s];
          const curPrev = typedWords[curWordIdx] || '';
          if (!started && seg.length > 0) startClock();
          const target = words[curWordIdx] || '';
          for (let i = curPrev.length; i < seg.length; i++) {
            recordCharKey(target[i], seg[i]);
          }
          typedWords[curWordIdx] = seg;
          updateWordDom(curWordIdx);
          const didFinish = advanceWordFromBuffer();
          if (didFinish) {
            els.input.value = '';
            return;
          }
        }
        // Preserve any trailing characters typed right after the space for the new active word!
        const remainder = segments[segments.length - 1];
        if (remainder.length > 0) {
          const target = words[curWordIdx] || '';
          for (let i = 0; i < remainder.length; i++) {
            recordCharKey(target[i], remainder[i]);
          }
        }
        typedWords[curWordIdx] = remainder;
        els.input.value = remainder;
        pinInputCursorToEnd();
        updateWordDom(curWordIdx);
        updateScroll();
        updateCaret();
        if (config.mode !== 'time' && config.mode !== 'zen' && curWordIdx === words.length - 1 && remainder === (words[curWordIdx] || '')) {
          finishTest();
          return;
        }
        if (callbacks.onUpdate) callbacks.onUpdate(getSnapshot());
        return;
      }

      // Regular non-space typing inside current word
      if (!started && val.length > 0) startClock();
      const target = words[curWordIdx] || '';
      if (val.length > prevVal.length) {
        let hadErr = false;
        for (let i = prevVal.length; i < val.length; i++) {
          const ch = val[i];
          const exp = target[i];
          if (exp !== undefined) {
            recordCharKey(exp, ch);
            if (ch !== exp) hadErr = true;
          } else {
            hadErr = true;
          }
        }
        if (KD.Sound) KD.Sound.playKey(hadErr ? 'error' : 'char');
      }

      typedWords[curWordIdx] = val;
      updateWordDom(curWordIdx);
      updateScroll();
      updateCaret();

      if (config.mode !== 'time' && config.mode !== 'zen' && curWordIdx === words.length - 1 && val === target) {
        finishTest();
        return;
      }
      if (callbacks.onUpdate) callbacks.onUpdate(getSnapshot());
    }

    function onTick() {
      if (!started || finished) return;
      elapsedSec = (performance.now() - startTs) / 1000;
      const secInt = Math.floor(elapsedSec);
      if (secInt >= 1 && secInt > lastSampleSec) {
        lastSampleSec = secInt;
        const s = getSnapshot();
        timeline.push({ sec: secInt, wpm: s.netWpm, raw: s.rawWpm, errors: s.incorrect + s.extra });
      }
      if (!config.practiceMode && (config.mode === 'time' || config.mode === 'exam' || config.multiplayer) && elapsedSec >= config.durationSec) {
        elapsedSec = config.durationSec;
        finishTest();
        return;
      }
      if (callbacks.onUpdate) callbacks.onUpdate(getSnapshot());
    }

    function updateScroll(instant = false) {
      const wEl = wordEls[curWordIdx];
      if (!wEl || !els.track) return;
      const lineH = parseFloat(getComputedStyle(els.track).lineHeight) || 42;
      // Keep the active line comfortably on line 2 (index 1) with ZERO caret desync
      const targetOff = Math.max(0, wEl.offsetTop - lineH);
      if (Math.abs(targetOff - lineOffset) > 1.5 || instant) {
        lineOffset = targetOff;
        els.track.style.transform = `translateY(${-lineOffset}px)`;
      }
    }

    /**
     * ROOT-CAUSE FIX FOR CURSOR JUMPING:
     * Previously: `left = wEl.offsetLeft + ch.offsetLeft` DOUBLED coordinates
     * because `.word` has `position: static`, so `ch.offsetLeft` is already relative
     * to `.words-track`!
     * Now: We compute caret coordinates directly relative to `.words-track` using
     * exact single-origin offsets (`ch.offsetLeft`, `ch.offsetTop - lineOffset`),
     * with `getBoundingClientRect` fallback if a span ever changes offsetParent.
     */
    function updateCaret() {
      const caret = els.caret;
      const wEl = wordEls[curWordIdx];
      if (!caret || !wEl || !els.track) return;

      const typed = typedWords[curWordIdx] || '';
      const cache = wordSpanCache[curWordIdx];
      const allChs = cache ? cache.base.concat(cache.extra) : [];
      const isBlock = caret.classList.contains('caret-block');
      const isUnder = caret.classList.contains('caret-underline');

      const trackRect = els.track.getBoundingClientRect();
      let left = 0;
      let top = 0;
      let width = isBlock || isUnder ? 12 : 2.5;
      let height = 28;

      if (allChs.length === 0) {
        const wr = wEl.getBoundingClientRect();
        left = wr.left - trackRect.left;
        top = wr.top - trackRect.top - lineOffset;
        height = wr.height || 28;
      } else if (typed.length < allChs.length) {
        const ch = allChs[typed.length];
        if (ch.offsetParent === els.track) {
          left = ch.offsetLeft;
          top = ch.offsetTop - lineOffset;
        } else {
          const cr = ch.getBoundingClientRect();
          left = cr.left - trackRect.left;
          top = cr.top - trackRect.top - lineOffset;
        }
        height = ch.offsetHeight || 28;
        if (isBlock || isUnder) width = ch.offsetWidth || 12;
      } else {
        const last = allChs[allChs.length - 1];
        if (last.offsetParent === els.track) {
          left = last.offsetLeft + last.offsetWidth;
          top = last.offsetTop - lineOffset;
        } else {
          const cr = last.getBoundingClientRect();
          left = cr.right - trackRect.left;
          top = cr.top - trackRect.top - lineOffset;
        }
        height = last.offsetHeight || 28;
        if (isBlock || isUnder) width = last.offsetWidth || 12;
      }

      if (isUnder) top += Math.max(0, height - 3);
      caret.style.height = `${Math.round(height)}px`;
      caret.style.width = `${Math.round(width * 10) / 10}px`;
      caret.style.transform = `translate3d(${Math.round(left * 10) / 10}px, ${Math.round(top * 10) / 10}px, 0)`;
      if (!started) caret.classList.add('blink');
    }

    function finishTest() {
      if (finished) return;
      finished = true;
      locked = false;
      if (started) elapsedSec = Math.max(elapsedSec, (performance.now() - startTs) / 1000);
      if (!config.practiceMode && (config.mode === 'time' || config.mode === 'exam' || config.multiplayer)) {
        elapsedSec = Math.min(elapsedSec, config.durationSec);
      }
      clearTimers();

      const snap = getSnapshot();
      if (!timeline.length || timeline[timeline.length - 1].sec < Math.max(1, Math.round(elapsedSec))) {
        timeline.push({ sec: Math.max(1, Math.round(elapsedSec)), wpm: snap.netWpm, raw: snap.rawWpm, errors: snap.incorrect + snap.extra });
      }
      const consistency = KD.Stats.computeConsistency(timeline);
      const topWeakKeys = KD.Stats.getTopWeakKeys(sessionWeak, 3);
      let examReport = null;
      if (config.mode === 'exam') {
        examReport = KD.Stats.evaluateExam({
          netWpm: snap.netWpm, incorrect: snap.incorrect, extra: snap.extra, missed: snap.missed,
          passageChars: snap.passageChars,
          targetWpm: (config.exam && config.exam.targetWpm) || 35,
          tolerancePct: (config.exam && config.exam.tolerancePct) || 5
        });
      }
      if (KD.Sound) KD.Sound.playComplete();

      const result = Object.assign({}, snap, {
        consistency, timeline, sessionWeak, topWeakKeys,
        lang: config.lang, difficulty: config.difficulty, category: config.category,
        punct: config.punct, nums: config.nums, label: config.label,
        exam: examReport, isDaily: !!config.isDaily, dailyDateKey: config.dailyDateKey || '',
        multiplayer: !!config.multiplayer, wordText: lastWordText
      });
      if (callbacks.onUpdate) callbacks.onUpdate(result);
      if (callbacks.onComplete) callbacks.onComplete(result);
    }

    function abort() {
      clearTimers();
      started = false;
      finished = false;
      locked = false;
      if (els.input) els.input.value = '';
    }

    return {
      bind,
      load,
      unlockAndStart,
      focusInput,
      refreshCaret: () => { if (words.length) { updateScroll(true); updateCaret(); } },
      finishTest,
      abort,
      isActive: () => started && !finished,
      isFinished: () => finished,
      isLocked: () => locked,
      getConfig: () => Object.assign({}, config),
      getSnapshot
    };
  }

  KD.TypingEngine = createTypingEngine();
})(window.KeyDrift);
