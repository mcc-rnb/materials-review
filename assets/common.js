/* 化工工艺学期末复习站：共享状态、题库工具与离线缓存 */
(function () {
  'use strict';

  const STORE_KEY = 'chemTechReview.v1';
  const MOCK_CH = 8;
  const TYPE_LABELS = { single: '单项选择', multi: '多项选择', fill: '填空', short: '简答', calc: '计算' };
  let toastTimer = null;

  function freshStore() { return { version: 1, stats: {}, wrong: [], excluded: [] }; }
  function loadStore() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (!parsed || typeof parsed !== 'object') return freshStore();
      return {
        version: 1,
        stats: parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {},
        wrong: Array.isArray(parsed.wrong) ? [...new Set(parsed.wrong.filter(x => typeof x === 'string'))] : [],
        excluded: Array.isArray(parsed.excluded) ? [...new Set(parsed.excluded.filter(x => typeof x === 'string'))] : []
      };
    } catch (e) { return freshStore(); }
  }
  let store = loadStore();

  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* 存储不可用时仍可当次答题 */ }
  }
  function recordAnswer(id, correct) {
    const old = store.stats[id] || { attempts: 0, correct: 0, lastCorrect: null, lastAt: null };
    old.attempts += 1;
    if (correct) old.correct += 1;
    old.lastCorrect = !!correct;
    old.lastAt = Date.now();
    store.stats[id] = old;
    const wrong = new Set(store.wrong);
    if (correct) wrong.delete(id); else wrong.add(id);
    store.wrong = [...wrong];
    saveStore();
  }
  function getWrongIds() {
    const valid = new Set((window.QUIZ_DATA?.items || []).map(x => x.id));
    return store.wrong.filter(id => valid.has(id));
  }
  function getDoneIds() {
    return Object.keys(store.stats).filter(id => (store.stats[id]?.attempts || 0) > 0);
  }
  function getExcludedIds() {
    const valid = new Set((window.QUIZ_DATA?.items || []).map(x => x.id));
    return store.excluded.filter(id => valid.has(id));
  }
  function excludeQuestion(id) {
    if (!store.excluded.includes(id)) store.excluded.push(id);
    delete store.stats[id];
    store.wrong = store.wrong.filter(x => x !== id);
    saveStore();
  }
  function restoreQuestion(id) {
    store.excluded = store.excluded.filter(x => x !== id);
    saveStore();
  }
  function restoreChapterExclusions(ch) {
    const ids = new Set(chapterItems(ch).map(x => x.id));
    store.excluded = store.excluded.filter(id => !ids.has(id));
    saveStore();
  }
  function resetChapter(ch) {
    const ids = new Set(chapterItems(ch).map(x => x.id));
    Object.keys(store.stats).forEach(id => { if (ids.has(id)) delete store.stats[id]; });
    store.wrong = store.wrong.filter(id => !ids.has(id));
    saveStore();
  }
  function chapterItems(ch) {
    return (window.QUIZ_DATA?.items || []).filter(x => x.ch === Number(ch));
  }
  function chapterSummary(ch) {
    const all = chapterItems(ch);
    const excludedSet = new Set(getExcludedIds());
    const items = all.filter(item => !excludedSet.has(item.id));
    let attempts = 0, correct = 0, done = 0;
    items.forEach(item => {
      const s = store.stats[item.id];
      if (!s) return;
      if (s.attempts > 0) done += 1;
      attempts += s.attempts || 0;
      correct += s.correct || 0;
    });
    return { total: items.length, done, attempts, correct, accuracy: attempts ? Math.round(correct / attempts * 100) : null, excluded: all.length - items.length };
  }
  function overallSummary() {
    // 首页“题库总数 / 已做题”只统计专题练习题，不把模拟卷里的重复题算两遍
    const items = (window.QUIZ_DATA?.items || []).filter(x => x.ch !== MOCK_CH);
    const done = items.filter(x => store.stats[x.id]?.attempts > 0).length;
    return { done, total: items.length, wrong: getWrongIds().length, excluded: getExcludedIds().length };
  }
  function reviseAnswer(id, correct) {
    // 用户手动改判（如填空被严格匹配判错后点“算我对”）：修正对错记录但不重复累计答题次数
    const old = store.stats[id];
    if (old && old.lastCorrect !== !!correct) {
      old.correct = Math.max(0, (old.correct || 0) + (correct ? 1 : -1));
      old.lastCorrect = !!correct;
    }
    const wrong = new Set(store.wrong);
    if (correct) wrong.delete(id); else wrong.add(id);
    store.wrong = [...wrong];
    saveStore();
  }
  function clearStore() { store = freshStore(); saveStore(); }
  function weakIdsForChapter(ch) {
    const wrong = new Set(getWrongIds());
    return chapterItems(ch)
      .map(item => {
        const s = store.stats[item.id] || { attempts: 0, correct: 0 };
        const misses = Math.max(0, (s.attempts || 0) - (s.correct || 0));
        return { id: item.id, wrong: wrong.has(item.id), misses, attempted: (s.attempts || 0) > 0 };
      })
      .filter(x => x.wrong || x.misses > 0)
      .sort((a, b) => Number(b.wrong) - Number(a.wrong) || b.misses - a.misses)
      .slice(0, 8).map(x => x.id);
  }
  function shuffle(input) {
    const arr = [...input];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function chapterMeta(no) {
    return (window.QUIZ_DATA?.chapters || []).find(c => c.no === Number(no)) || null;
  }
  function chapterLabel(no) {
    return chapterMeta(no)?.label || `第${no}章`;
  }
  function chapterName(no) {
    const meta = chapterMeta(no);
    return meta ? (meta.name || meta.title) : `第${no}章`;
  }
  function chapterFullTitle(no) {
    const meta = chapterMeta(no);
    if (!meta) return `第${no}章`;
    return meta.display || `${meta.label} ${meta.name}`;
  }
  function setMultiline(el, text) {
    el.replaceChildren();
    String(text || '').split(/\n+/).forEach(line => {
      if (!line.trim()) return;
      const p = document.createElement('p');
      p.textContent = line.trim();
      el.appendChild(p);
    });
  }
  function toast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    clearTimeout(toastTimer);
    el.textContent = message;
    el.hidden = false;
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  /* ---------------- 填空自动判分 ---------------- */
  const SUB_MAP = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9' };
  function canon(s) {
    return String(s == null ? '' : s)
      .replace(/[₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹]/g, ch => SUB_MAP[ch] || ch)
      .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .toLowerCase()
      // 只保留中英文与数字：空格、括号、破折号、波浪号、箭头两侧符号等差异自动抹平
      .replace(/[^\u3400-\u9fffA-Za-z0-9]/g, '');
  }
  function answerKeys(text) {
    const raw = String(text == null ? '' : text);
    const stripped = raw.replace(/（[^）]*）|\([^)]*\)/g, '');
    const keys = new Set([canon(raw)]);
    if (stripped && stripped !== raw) keys.add(canon(stripped));
    return [...keys].filter(Boolean);
  }
  function isFillCorrect(input, item) {
    const userKeys = answerKeys(input);
    if (!userKeys.length || userKeys.every(k => !k)) return false;
    const accepted = item.accept && item.accept.length ? item.accept : [item.answerText];
    for (const ans of accepted) {
      const cand = answerKeys(ans);
      if (userKeys.some(k => k && cand.includes(k))) return true;
      // “固定”与“固定床层”、“铂”与“铂Pt”这类只多一个单位/后缀的情况不强行放行，保持严格
    }
    return false;
  }

  /* ---------------- 轻量 Markdown 渲染（仅 **粗体**，全部用文本节点防注入） ---------------- */
  function renderInline(el, text) {
    const parts = String(text == null ? '' : text).split('**');
    parts.forEach((part, i) => {
      if (!part) return;
      if (i % 2 === 1) {
        const st = document.createElement('strong');
        st.textContent = part;
        el.appendChild(st);
      } else {
        el.appendChild(document.createTextNode(part));
      }
    });
  }
  function renderLines(el, text) {
    el.replaceChildren();
    String(text || '').split(/\n+/).forEach(line => {
      if (!line.trim()) return;
      const p = document.createElement('p');
      renderInline(p, line.trim());
      el.appendChild(p);
    });
  }

  window.Review = {
    STORE_KEY, MOCK_CH, TYPE_LABELS, recordAnswer, reviseAnswer, getWrongIds, getDoneIds, getExcludedIds, excludeQuestion, restoreQuestion, restoreChapterExclusions, resetChapter, chapterItems, chapterSummary,
    overallSummary, clearStore, weakIdsForChapter, shuffle, chapterMeta,
    chapterLabel, chapterName, chapterFullTitle, setMultiline, toast, isFillCorrect, renderInline, renderLines
  };  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
