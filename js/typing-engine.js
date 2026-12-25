/* ══════════════════════════════════════════════════════════════
   KeyDrift v2.0.0 — js/typing-engine.js
   Supports Time, Words, Sentence, Paragraph, Quote, Zen, Custom,
   Exam, Practice & Daily modes with Difficulty & Word Categories.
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
      exam: null,
      customText: '',
      fixedText: '',
      fixedWords: null,
      label: ''
    };

    let words = [], typedWords = [], wordEls = [];
    let curWordIdx = 0, started = false, finished = false;
    let startTs = 0, elapsedSec = 0, tickTimer = null;
    let tabArmed = false, tabTimer = null, lineOffset = 0;
    let sessionWeak = {}, timeline = [], lastSampleSec = 0, lastWordText = '';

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
        updateCaret();
      });
      inp.addEventListener('blur', () => {
        els.stage.classList.remove('focused');
        if (started && !finished && els.focusOverlay) els.focusOverlay.hidden = false;
      });
      inp.addEventListener('keydown', onKeyDown);
      inp.addEventListener('input', onInput);
      inp.addEventListener('paste', (e) => e.preventDefault());
      window.addEventListener('resize', () => { if (words.length) { updateScroll(); updateCaret(); } });
    }

    function focusInput() {
      if (finished || !els.input) return;
      try { els.input.focus({ preventScroll: true }); } catch (e) { els.input.focus(); }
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
        const s = KD.Data.SENTENCES[Math.floor(Math.random() * KD.Data.SENTENCES.length)];
        config.label = 'Sentence';
        return s.split(/\s+/);
      }
      if (config.mode === 'paragraph') {
        const p = KD.Data.PARAGRAPHS[Math.floor(Math.random() * KD.Data.PARAGRAPHS.length)];
        config.label = 'Paragraph';
        return p.split(/\s+/);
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
      return KD.Data.generateWords(config.lang, Math.max(80, Math.round((config.durationSec / 60) * 140)), opts);
    }

    function renderWordSpan(idx) {
      const target = words[idx], typed = typedWords[idx] || '', wEl = wordEls[idx];
      if (!wEl) return;
      wEl.textContent = '';
      let hasError = false;
      for (let i = 0; i < target.length; i++) {
        const sp = document.createElement('span');
        sp.className = 'ch';
        sp.textContent = target[i];
        if (i < typed.length) {
          if (typed[i] === target[i]) sp.classList.add('correct');
          else { sp.classList.add('incorrect'); hasError = true; }
        } else if (idx < curWordIdx) { sp.classList.add('missed'); hasError = true; }
        wEl.appendChild(sp);
      }
      if (typed.length > target.length) {
        hasError = true;
        for (let i = target.length; i < typed.length; i++) {
          const ex = document.createElement('span');
          ex.className = 'ch extra';
          ex.textContent = typed[i];
          wEl.appendChild(ex);
        }
      }
      wEl.classList.toggle('word-error', idx < curWordIdx && hasError);
    }

    function appendMoreWords(extraCount = 35) {
      const more = KD.Data.generateWords(config.lang, extraCount, {
        punct: config.punct, nums: config.nums, difficulty: config.difficulty, category: config.category
      });
      const base = words.length;
      more.forEach((w, off) => {
        const idx = base + off;
        words.push(w); typedWords.push('');
        const wEl = document.createElement('span');
        wEl.className = 'word'; wEl.dataset.index = String(idx);
        wordEls.push(wEl); els.track.appendChild(wEl);
        renderWordSpan(idx);
      });
    }

    function renderAllWords() {
      els.track.textContent = '';
      wordEls = [];
      for (let i = 0; i < words.length; i++) {
        const wEl = document.createElement('span');
        wEl.className = 'word'; wEl.dataset.index = String(i);
        wordEls.push(wEl); els.track.appendChild(wEl);
        renderWordSpan(i);
      }
      lineOffset = 0;
      els.track.style.transform = 'translateY(0px)';
    }

    function load(nextConfig, reuseLastWords = false) {
      clearTimers();
      config = Object.assign({}, config, nextConfig || {});
      words = (reuseLastWords && lastWordText) ? lastWordText.split(' ') : buildWordList();
      lastWordText = words.join(' ');
      typedWords = words.map(() => '');
      curWordIdx = 0; started = false; finished = false; startTs = 0; elapsedSec = 0;
      sessionWeak = {}; timeline = []; lastSampleSec = 0;

      if (els.input) els.input.value = '';
      if (els.focusOverlay) els.focusOverlay.hidden = true;
      if (els.lockIndicator) els.lockIndicator.hidden = !config.backspaceLock;
      if (els.stage) els.stage.classList.toggle('has-lock', !!config.backspaceLock);
      if (els.bsHint) els.bsHint.hidden = !config.backspaceLock;

      renderAllWords();
      updateCaret();
      if (callbacks.onReset) callbacks.onReset(getSnapshot());
    }

    function startClock() {
      if (started) return;
      started = true;
      startTs = performance.now();
      tickTimer = setInterval(onTick, 100);
      if (els.caret) els.caret.classList.remove('blink');
      if (callbacks.onStart) callbacks.onStart();
    }

    function computeCounts() {
      let correct = 0, incorrect = 0, extra = 0, missed = 0, totalTyped = 0, passageChars = 0;
      for (let i = 0; i < words.length; i++) {
        const t = words[i], ty = typedWords[i] || '';
        passageChars += t.length + (i < words.length - 1 ? 1 : 0);
        if (i > curWordIdx) continue;
        totalTyped += ty.length;
        const ml = Math.min(t.length, ty.length);
        for (let k = 0; k < ml; k++) { if (ty[k] === t[k]) correct++; else incorrect++; }
        if (ty.length > t.length) extra += ty.length - t.length;
        if (i < curWordIdx) {
          if (ty.length < t.length) missed += t.length - ty.length;
          totalTyped += 1; correct += 1;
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
        mode: config.mode, durationSec: config.durationSec, elapsedSec, progressPct,
        started, finished, totalChars: totalWordChars, curWordIdx, totalWords: words.length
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
      if (finished) return;
      if (e.key === 'Tab') {
        e.preventDefault();
        tabArmed = true; clearTimeout(tabTimer);
        tabTimer = setTimeout(() => { tabArmed = false; }, 1600);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (tabArmed) { tabArmed = false; if (callbacks.onRestart) callbacks.onRestart(); }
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
          const prevIdx = curWordIdx - 1;
          curWordIdx = prevIdx;
          els.input.value = typedWords[prevIdx] || '';
          renderWordSpan(prevIdx); renderWordSpan(prevIdx + 1);
          updateScroll(); updateCaret();
          if (KD.Sound) KD.Sound.playKey('backspace');
          if (callbacks.onUpdate) callbacks.onUpdate(getSnapshot());
        } else if (els.input.value.length > 0 && KD.Sound) KD.Sound.playKey('backspace');
      }
    }

    function commitWord() {
      const target = words[curWordIdx], typed = typedWords[curWordIdx] || '';
      if (!started && !typed.length) return;
      if (typed.length < target.length) {
        for (let i = typed.length; i < target.length; i++) recordCharKey(target[i], '');
      }
      const prev = curWordIdx;
      curWordIdx++;
      renderWordSpan(prev);
      els.input.value = '';
      if (KD.Sound) KD.Sound.playKey('space');
      if ((config.mode === 'time' || config.mode === 'zen') && words.length - curWordIdx < 24) appendMoreWords(35);
      if (config.mode !== 'time' && config.mode !== 'zen' && curWordIdx >= words.length) { finishTest(); return; }
      updateScroll(); updateCaret();
      if (callbacks.onUpdate) callbacks.onUpdate(getSnapshot());
    }

    function onInput() {
      if (finished) { els.input.value = ''; return; }
      let val = els.input.value;
      const prevVal = typedWords[curWordIdx] || '';
      if (config.backspaceLock && val.length < prevVal.length) {
        els.input.value = prevVal;
        if (KD.Sound) KD.Sound.playKey('error');
        return;
      }
      val = val.replace(/\r?\n/g, '');
      if (val.includes(' ')) {
        const wordPart = val.split(' ')[0];
        if (!started && wordPart.length > 0) startClock();
        const target = words[curWordIdx] || '';
        for (let i = prevVal.length; i < wordPart.length; i++) recordCharKey(target[i], wordPart[i]);
        typedWords[curWordIdx] = wordPart;
        renderWordSpan(curWordIdx);
        commitWord();
        return;
      }
      if (!started && val.length > 0) startClock();
      const target = words[curWordIdx] || '';
      if (val.length > prevVal.length) {
        let hadErr = false;
        for (let i = prevVal.length; i < val.length; i++) {
          const ch = val[i], exp = target[i];
          if (exp !== undefined) { recordCharKey(exp, ch); if (ch !== exp) hadErr = true; }
          else hadErr = true;
        }
        if (KD.Sound) KD.Sound.playKey(hadErr ? 'error' : 'char');
      }
      typedWords[curWordIdx] = val;
      renderWordSpan(curWordIdx);
      updateScroll(); updateCaret();
      if (config.mode !== 'time' && config.mode !== 'zen' && curWordIdx === words.length - 1 && val === target) {
        finishTest(); return;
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
      if (!config.practiceMode && (config.mode === 'time' || config.mode === 'exam') && elapsedSec >= config.durationSec) {
        elapsedSec = config.durationSec;
        finishTest(); return;
      }
      if (callbacks.onUpdate) callbacks.onUpdate(getSnapshot());
    }

    function updateScroll() {
      const wEl = wordEls[curWordIdx];
      if (!wEl || !els.track) return;
      const lineH = parseFloat(getComputedStyle(els.track).lineHeight) || 40;
      const targetOff = Math.max(0, wEl.offsetTop - lineH);
      if (Math.abs(targetOff - lineOffset) > 2) {
        lineOffset = targetOff;
        els.track.style.transform = `translateY(${-lineOffset}px)`;
      }
    }

    function updateCaret() {
      const caret = els.caret, wEl = wordEls[curWordIdx];
      if (!caret || !wEl) return;
      const typed = typedWords[curWordIdx] || '';
      const chars = wEl.querySelectorAll('.ch');
      const isBlock = caret.classList.contains('caret-block');
      const isUnder = caret.classList.contains('caret-underline');
      let left = 0, top = 0, width = isBlock || isUnder ? 12 : 2.5, height = 28;
      if (!chars.length) { left = wEl.offsetLeft; top = wEl.offsetTop - lineOffset; }
      else if (typed.length < chars.length) {
        const ch = chars[typed.length];
        left = wEl.offsetLeft + ch.offsetLeft; top = wEl.offsetTop + ch.offsetTop - lineOffset;
        height = ch.offsetHeight || 28; if (isBlock || isUnder) width = ch.offsetWidth || 12;
      } else {
        const last = chars[chars.length - 1];
        left = wEl.offsetLeft + last.offsetLeft + last.offsetWidth; top = wEl.offsetTop + last.offsetTop - lineOffset;
        height = last.offsetHeight || 28; if (isBlock || isUnder) width = last.offsetWidth || 12;
      }
      if (isUnder) top += height - 3;
      caret.style.height = `${height}px`;
      caret.style.width = `${width}px`;
      caret.style.transform = `translate(${left}px, ${top}px)`;
      if (!started) caret.classList.add('blink');
    }

    function finishTest() {
      if (finished) return;
      finished = true;
      if (started) elapsedSec = Math.max(elapsedSec, (performance.now() - startTs) / 1000);
      if (!config.practiceMode && (config.mode === 'time' || config.mode === 'exam')) elapsedSec = Math.min(elapsedSec, config.durationSec);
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
        exam: examReport, isDaily: !!config.isDaily, dailyDateKey: config.dailyDateKey || '', wordText: lastWordText
      });
      if (callbacks.onUpdate) callbacks.onUpdate(result);
      if (callbacks.onComplete) callbacks.onComplete(result);
    }

    function abort() { clearTimers(); started = false; finished = false; if (els.input) els.input.value = ''; }

    return { bind, load, focusInput, finishTest, abort, isActive: () => started && !finished, isFinished: () => finished, getConfig: () => Object.assign({}, config), getSnapshot };
  }

  KD.TypingEngine = createTypingEngine();
})(window.KeyDrift);
