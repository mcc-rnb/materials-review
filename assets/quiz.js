/* 化工工艺学期末复习站：刷题引擎（单选/填空自动判分 + 简答得分点与计算步骤自评 + 100 分模拟卷） */
(function () {
  'use strict';
  const data = window.QUIZ_DATA;
  const MOCK_CH = Review.MOCK_CH;
  const itemMap = new Map(data.items.map(x => [x.id, x]));
  const $ = id => document.getElementById(id);
  const card = $('question-card');
  const empty = $('quiz-empty');
  const resultCard = $('result-card');
  const optionList = $('option-list');
  const prompt = $('question-prompt');
  const questionSource = $('question-source');
  const feedback = $('feedback');
  const nextButton = $('btn-next');
  const excludeButton = $('btn-exclude');
  const afterAnswerTools = $('after-answer-tools');
  const excludeAfterButton = $('btn-exclude-after');
  const excludedPanel = $('excluded-panel');
  const excludedCount = $('excluded-count');
  const excludedList = $('excluded-list');
  const restoreAllButton = $('btn-restore-all');
  const subjectivePanel = $('subjective-panel');
  const revealButton = $('btn-reveal-answer');
  const referenceBox = $('reference-answer');
  const referenceBody = $('reference-body');
  const pointsPanel = $('points-panel');
  const selfHint = $('self-hint');
  const selfGrade = $('self-grade');
  const scoreChips = $('score-chips');
  const selfCorrect = $('btn-self-correct');
  const selfWrong = $('btn-self-wrong');
  const fillPanel = $('fill-panel');
  const fillInput = $('fill-input');
  const fillButton = $('btn-confirm-fill');
  const statLabels = document.querySelectorAll('.result-stats small');

  let mode = 'random', chapterNo = null, kpId = null, queue = [], index = 0;
  let results = [], scores = [];
  let answered = false, selected = new Set(), currentPointsEarned = 0;

  function make(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function isObjective(item) { return item.type === 'single' || item.type === 'multi' || item.type === 'fill'; }
  function currentItem() { return queue[index]; }
  function scrollToQuestion() {
    if (card.hidden) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  function ensureOptionsVisible() {
    window.requestAnimationFrame(() => {
      if (card.hidden) return;
      const target = currentItem() && currentItem().type === 'fill' ? fillPanel : optionList;
      if (!target || target.hidden) return;
      const box = target.getBoundingClientRect();
      const nav = document.querySelector('.bottom-nav');
      const limit = window.innerHeight - (nav ? nav.getBoundingClientRect().height : 0) - 6;
      if (box.bottom > limit) scrollToQuestion();
    });
  }
  function chapterExists(no) { return Review.chapterMeta(no) !== null; }
  function kpTitleText(k) {
    const item = data.items.find(x => (x.kpIds || []).includes(k));
    return item ? item.topic : '';
  }

  function readMode() {
    const params = new URLSearchParams(location.search);
    const raw = params.get('ch');
    const ch = raw === null ? null : Number(raw);
    const requested = params.get('mode');
    kpId = params.get('k');
    if (ch !== null && Number.isInteger(ch) && chapterExists(ch)) {
      if (ch === MOCK_CH) { mode = 'mock'; chapterNo = MOCK_CH; }
      else { mode = 'chapter'; chapterNo = ch; }
    } else if (requested === 'wrong') { mode = 'wrong'; chapterNo = null; }
    else if (requested === 'mock') { mode = 'mock'; chapterNo = MOCK_CH; }
    else if (requested === 'subjective') { mode = 'subjective'; chapterNo = null; }
    else if (requested === 'fill') { mode = 'fill'; chapterNo = null; }
    else if (requested === 'kp' && kpId) { mode = 'kp'; chapterNo = null; }
    else { mode = 'random'; chapterNo = null; }
  }

  function buildQueue() {
    const notMock = x => x.ch !== MOCK_CH;
    if (mode === 'mock') return data.items.filter(x => x.ch === MOCK_CH);
    if (mode === 'chapter') {
      const done = new Set(Review.getDoneIds());
      const excluded = new Set(Review.getExcludedIds());
      return data.items.filter(x => x.ch === chapterNo && !done.has(x.id) && !excluded.has(x.id));
    }
    if (mode === 'wrong') {
      return Review.shuffle(Review.getWrongIds().map(id => itemMap.get(id)).filter(Boolean));
    }
    if (mode === 'subjective') return data.items.filter(x => notMock(x) && !isObjective(x));
    if (mode === 'fill') return data.items.filter(x => notMock(x) && x.type === 'fill');
    if (mode === 'kp') return data.items.filter(x => notMock(x) && (x.kpIds || []).includes(kpId));
    const excluded = new Set(Review.getExcludedIds());
    return Review.shuffle(data.items.filter(x => notMock(x) && isObjective(x) && !excluded.has(x.id))).slice(0, 20);
  }

  function updateHeading() {
    if (mode === 'chapter') {
      $('quiz-title').textContent = Review.chapterFullTitle(chapterNo);
      $('quiz-mode-label').textContent = '专题练习 · 单选/填空自动判分，简答/计算自评';
    } else if (mode === 'wrong') {
      $('quiz-title').textContent = '错题重做';
      $('quiz-mode-label').textContent = '答对后自动移出';
    } else if (mode === 'subjective') {
      $('quiz-title').textContent = '简答 / 计算专项';
      $('quiz-mode-label').textContent = '对照得分点与解题步骤自评';
    } else if (mode === 'fill') {
      $('quiz-title').textContent = '填空专项';
      $('quiz-mode-label').textContent = `${queue.length} 题 · 自动判分（多种写法可识别）`;
    } else if (mode === 'kp') {
      const t = kpTitleText(kpId);
      $('quiz-title').textContent = `知识点 ${kpId} · ${t}`;
      $('quiz-mode-label').textContent = `${queue.length} 道关联练习 · 可回讲义查该知识点`;
    } else if (mode === 'mock') {
      $('quiz-title').textContent = '化工工艺学 · 闭卷模拟卷';
      $('quiz-mode-label').textContent = '43 题 · 100 分 · 建议 150 分钟 · 单选填空自动、简答计算自评';
    } else {
      $('quiz-title').textContent = '随机 20 题';
      $('quiz-mode-label').textContent = '单选 / 填空 · 自动判分';
    }

    if (mode === 'chapter') {
      const summary = Review.chapterSummary(chapterNo);
      $('quiz-position').textContent = `已做 ${summary.done} / ${summary.total}`;
      $('quiz-progress').style.width = `${summary.total ? summary.done / summary.total * 100 : 0}%`;
      return;
    }
    const position = queue.length ? Math.min(index + 1, queue.length) : 0;
    $('quiz-position').textContent = `${position} / ${queue.length}`;
    $('quiz-progress').style.width = `${queue.length ? position / queue.length * 100 : 0}%`;
  }

  function showEmpty() {
    card.hidden = true;
    resultCard.hidden = true;
    empty.hidden = false;
    $('empty-action').href = 'index.html';
    $('empty-action').textContent = '返回首页';
    delete $('empty-action').dataset.confirmReset;
    if (mode === 'wrong') {
      $('empty-title').textContent = '错题本是空的';
      $('empty-text').textContent = '做错的题会自动收进错题本，以后再集中重做。';
    } else if (mode === 'subjective') {
      $('empty-title').textContent = '暂时没有主观题';
      $('empty-text').textContent = '返回首页选择专题练习或模拟卷。';
    } else if (mode === 'fill') {
      $('empty-title').textContent = '暂时没有填空题';
      $('empty-text').textContent = '返回首页选择其他练习方式。';
    } else if (mode === 'kp') {
      $('empty-title').textContent = '该知识点暂无关联练习题';
      $('empty-text').textContent = '可去讲义直接阅读该知识点的完整内容。';
      $('empty-action').href = 'guide.html';
      $('empty-action').textContent = '去讲义查看';
    } else if (mode === 'mock') {
      $('empty-title').textContent = '模拟卷暂时没有题目';
      $('empty-text').textContent = '返回首页重新进入模拟卷。';
    } else {
      $('empty-title').textContent = '暂时没有可练习的题';
      $('empty-text').textContent = '返回首页选择其他练习方式。';
    }
  }

  function showChapterComplete() {
    const summary = Review.chapterSummary(chapterNo);
    card.hidden = true;
    resultCard.hidden = true;
    empty.hidden = false;
    const action = $('empty-action');
    if (!summary.total) {
      $('empty-title').textContent = '本专题题目都已剔除';
      $('empty-text').textContent = `本专题 ${summary.excluded} 题都被标记并剔除。想重新练，点下面的按钮恢复。`;
      action.href = `quiz.html?ch=${chapterNo}&restore=1`;
      action.textContent = '恢复全部剔除';
      delete action.dataset.confirmReset;
    } else {
      $('empty-title').textContent = '本专题已经刷完了';
      $('empty-text').textContent = `本专题 ${summary.total} 题全部做过${summary.excluded ? `（另有 ${summary.excluded} 题已剔除）` : ''}，累计正确率 ${summary.accuracy === null ? 0 : summary.accuracy}%。错题可以去错题本重做；想从头再来，点下面的按钮。`;
      action.href = `quiz.html?ch=${chapterNo}&reset=1`;
      action.textContent = '重刷本专题';
      action.dataset.confirmReset = '1';
    }
    $('quiz-position').textContent = summary.total ? `已做 ${summary.done} / ${summary.total}` : `已剔除 ${summary.excluded} 题`;
    $('quiz-progress').style.width = '100%';
  }

  function updateExcludedPanel() {
    if (mode !== 'chapter') { excludedPanel.hidden = true; return; }
    const excludedSet = new Set(Review.getExcludedIds());
    const items = Review.chapterItems(chapterNo).filter(x => excludedSet.has(x.id));
    excludedPanel.hidden = items.length === 0;
    excludedCount.textContent = items.length;
    excludedList.replaceChildren();
    items.forEach(item => {
      const row = make('div', 'excluded-item');
      const text = item.q.replace(/\s+/g, ' ').trim();
      row.appendChild(make('p', '', text.length > 46 ? `${text.slice(0, 46)}…` : text));
      const button = make('button', 'text-button', '恢复');
      button.type = 'button';
      button.addEventListener('click', () => {
        Review.restoreQuestion(item.id);
        initQuiz();
        Review.toast('已恢复这道题');
      });
      row.appendChild(button);
      excludedList.appendChild(row);
    });
  }

  function excludeCurrent() {
    const item = currentItem();
    if (!item || mode !== 'chapter') return;
    if (answered) { results.pop(); scores.pop(); }
    Review.excludeQuestion(item.id);
    queue = queue.filter(x => x.id !== item.id);
    updateExcludedPanel();
    Review.toast('已剔除，可在页面顶部恢复');
    if (!queue.length) { showChapterComplete(); return; }
    if (index >= queue.length) index = queue.length - 1;
    renderQuestion();
  }

  function chooseSingle(letter) {
    if (answered) return;
    selected = new Set([letter]);
    optionList.querySelectorAll('.option-button').forEach(button => {
      const on = button.dataset.letter === letter;
      button.classList.toggle('selected', on);
      button.setAttribute('aria-pressed', String(on));
    });
    gradeObjective();
  }

  function toggleMulti(button) {
    if (answered) return;
    const letter = button.dataset.letter;
    if (selected.has(letter)) selected.delete(letter); else selected.add(letter);
    button.classList.toggle('selected', selected.has(letter));
    button.setAttribute('aria-pressed', String(selected.has(letter)));
  }

  function renderOptions(item) {
    optionList.replaceChildren();
    item.opts.forEach((text, i) => {
      const letter = String.fromCharCode(65 + i);
      const button = make('button', 'option-button');
      button.type = 'button';
      button.dataset.letter = letter;
      button.setAttribute('aria-pressed', 'false');
      button.appendChild(make('span', 'option-letter', letter));
      button.appendChild(make('span', 'option-text', text));
      button.appendChild(make('span', 'option-state'));
      button.addEventListener('click', () => item.type === 'single' ? chooseSingle(letter) : toggleMulti(button));
      optionList.appendChild(button);
    });
  }

  function renderQuestion() {
    const item = currentItem();
    if (!item) { showEmpty(); return; }
    answered = false;
    selected = new Set();
    currentPointsEarned = 0;
    empty.hidden = true;
    resultCard.hidden = true;
    card.hidden = false;
    optionList.replaceChildren();
    const obj = isObjective(item);
    optionList.hidden = !item.opts || !item.opts.length;
    fillPanel.hidden = item.type !== 'fill';
    fillInput.disabled = false;
    fillInput.value = '';
    feedback.hidden = true;
    feedback.replaceChildren();
    nextButton.hidden = true;
    excludeButton.hidden = mode !== 'chapter';
    afterAnswerTools.hidden = true;

    $('question-chapter').textContent = item.topic || Review.chapterFullTitle(item.ch);
    $('question-type').textContent = `${Review.TYPE_LABELS[item.type] || item.type}${item.label ? ` · ${item.label}` : ''}${item.points ? ` · ${item.points}分` : ''}`;
    prompt.replaceChildren();
    Review.setMultiline(prompt, item.q);
    if (item.source) {
      questionSource.textContent = `出处：${item.source}`;
      questionSource.hidden = false;
    } else {
      questionSource.hidden = true;
    }

    subjectivePanel.hidden = obj;
    referenceBox.hidden = true;
    referenceBody.replaceChildren();
    pointsPanel.replaceChildren();
    pointsPanel.hidden = true;
    scoreChips.replaceChildren();
    scoreChips.hidden = true;
    selfHint.textContent = '';
    selfGrade.hidden = true;
    selfCorrect.hidden = false;
    selfWrong.hidden = false;
    revealButton.hidden = false;
    revealButton.textContent = item.type === 'calc' ? '查看参考答案与解题步骤' : '查看参考答案与得分点';

    if (item.type === 'single' || item.type === 'multi') renderOptions(item);
    updateHeading();
    ensureOptionsVisible();
  }

  function answerText(item) {
    if (item.type === 'fill') {
      const main = item.answerText;
      const others = (item.accept || []).filter(x => x !== main && !(main === '铂' && x === '铂（Pt）'));
      return others.length ? `${main}（也可写：${others.join('、')}）` : main;
    }
    const letters = item.ans.split('');
    return letters.map(l => {
      const i = l.charCodeAt(0) - 65;
      return item.opts[i] ? `${l}. ${item.opts[i]}` : l;
    }).join('　');
  }

  function showFeedback(correct, item, headline) {
    feedback.replaceChildren();
    feedback.className = `feedback ${correct ? 'good' : 'bad'}`;
    feedback.appendChild(make('strong', '', headline || (correct ? '回答正确' : '回答错误')));
    feedback.appendChild(make('p', '', `正确答案：${answerText(item)}`));
    if (item.explain) feedback.appendChild(make('p', 'explain-line', `解析：${item.explain}`));
    if (!correct && item.type === 'fill') {
      const btn = make('button', 'inline-link-button', '判错了？算我对');
      btn.type = 'button';
      btn.id = 'btn-override-fill';
      btn.addEventListener('click', overrideFill);
      feedback.appendChild(btn);
    }
    feedback.hidden = false;
  }

  function overrideFill() {
    if (!answered) return;
    const item = currentItem();
    results[index] = true;
    scores[index] = item.points || 1;
    Review.reviseAnswer(item.id, true);
    feedback.className = 'feedback good';
    const strong = feedback.querySelector('strong');
    if (strong) strong.textContent = '已改判为正确（错题本已移除）';
    const btn = $('btn-override-fill');
    if (btn) btn.remove();
    Review.toast('已按“答对”记录');
  }

  function showSubjectiveFeedback(correct, item) {
    feedback.replaceChildren();
    feedback.className = `feedback ${correct ? 'good' : 'bad'}`;
    feedback.appendChild(make('strong', '', correct ? '已标记为掌握' : '已加入错题本'));
    const msg = mode === 'mock'
      ? `本题得 ${currentPointsEarned} / ${item.points} 分。${item.explain ? '提醒：' + item.explain : ''}`
      : (item.type === 'calc' ? '计算题建议对照“步骤对照”检查分步给分；漏掉关键步骤就按“还要再看”处理。' : '简答题按得分点给分，漏掉得分点就按“还要再看”处理。');
    feedback.appendChild(make('p', '', msg));
    feedback.hidden = false;
  }

  function finishAnswer(correct, subjective, earnedPoints) {
    if (answered) return;
    answered = true;
    const item = currentItem();
    Review.recordAnswer(item.id, correct);
    results.push(!!correct);
    currentPointsEarned = earnedPoints !== undefined ? earnedPoints : (correct ? (item.points || 1) : 0);
    scores.push(currentPointsEarned);
    updateHeading();
    nextButton.textContent = index === queue.length - 1 ? '查看结果' : '下一题';
    nextButton.hidden = false;
    if (subjective) {
      showSubjectiveFeedback(correct, item);
      selfGrade.hidden = true;
      scoreChips.hidden = true;
      revealButton.hidden = true;
    }
    excludeButton.hidden = true;
    afterAnswerTools.hidden = mode !== 'chapter';
    window.setTimeout(() => {
      if (nextButton.hidden) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      nextButton.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }, 140);
  }

  function gradeObjective() {
    const item = currentItem();
    if (answered || !item || !isObjective(item)) return;
    if (item.type === 'fill') {
      const val = fillInput.value;
      if (!val.trim()) { Review.toast('请先填写答案再提交'); return; }
      const correct = Review.isFillCorrect(val, item);
      fillInput.disabled = true;
      showFeedback(correct, item);
      finishAnswer(correct, false);
      return;
    }
    const chosen = [...selected].sort();
    if (item.type === 'multi' && !chosen.length) { Review.toast('请先选择至少一项'); return; }
    const correctLetters = item.ans.split('').sort();
    const correct = chosen.length === correctLetters.length && chosen.every((x, i) => x === correctLetters[i]);
    optionList.querySelectorAll('.option-button').forEach(button => {
      const letter = button.dataset.letter;
      const isAnswer = correctLetters.includes(letter);
      const isChosen = chosen.includes(letter);
      button.disabled = true;
      button.classList.remove('selected');
      if (isAnswer) { button.classList.add('correct'); button.querySelector('.option-state').textContent = '正确答案'; }
      else if (isChosen) { button.classList.add('wrong'); button.querySelector('.option-state').textContent = '你的选择'; }
    });
    showFeedback(correct, item);
    finishAnswer(correct, false);
  }

  function renderPointsChecklist(item) {
    const pts = item.type === 'short' ? (item.pointsList || []) : (item.steps || []);
    if (!pts.length) return;
    pointsPanel.replaceChildren();
    pointsPanel.appendChild(make('p', 'reference-kicker', item.type === 'short' ? '得分点对照 · 勾选你答到的点' : '步骤对照 · 勾选你做对的步骤'));
    const boxes = [];
    const hint = make('p', 'self-hint points-count', '');
    function updateHint() {
      const hit = boxes.filter(b => b.checked).length;
      const suggested = pts.length ? Math.round(hit / pts.length * item.points) : 0;
      hint.textContent = `已勾选 ${hit}/${pts.length} 项 → 建议本题约得 ${suggested} / ${item.points} 分（自评按钮不会自动改分，点右边分数即按该分记录）。`;
    }
    const ul = make('ul', 'point-list');
    pts.forEach(text => {
      const li = make('li');
      const label = make('label', 'point-item');
      const cb = make('input');
      cb.type = 'checkbox';
      cb.addEventListener('change', updateHint);
      boxes.push(cb);
      label.appendChild(cb);
      const span = make('span');
      Review.renderInline(span, text);
      label.appendChild(span);
      li.appendChild(label);
      ul.appendChild(li);
    });
    pointsPanel.appendChild(ul);
    pointsPanel.appendChild(hint);
    pointsPanel.hidden = false;
    updateHint();
  }

  function revealAnswer() {
    const item = currentItem();
    if (!item || isObjective(item) || answered) return;
    referenceBody.replaceChildren();
    if (item.type === 'calc') {
      referenceBody.appendChild(make('p', 'ref-result', `结果：${item.refAnswer}`));
    } else {
      Review.renderLines(referenceBody, item.refAnswer);
    }
    if (item.type === 'calc' && item.steps) {
      referenceBody.appendChild(make('p', 'ref-steps-title', '参考解题过程：'));
      const ol = make('ol', 'steps-list');
      item.steps.forEach(s => {
        const li = make('li');
        Review.renderInline(li, s);
        ol.appendChild(li);
      });
      referenceBody.appendChild(ol);
    }
    if (item.explain) {
      referenceBody.appendChild(make('p', 'ref-explain', `提示：${item.explain}`));
    }
    referenceBox.hidden = false;
    renderPointsChecklist(item);

    selfHint.textContent = mode === 'mock'
      ? `模拟卷给分：按你估的分直接点下面分数（满分 ${item.points} 分，达到 60% 记为掌握）。`
      : '自评标准：核心得分点答全了选“我答对了”；漏了关键得分点选“还要再看”（会自动进错题本）。';

    if (mode === 'mock') {
      selfGrade.hidden = true;
      scoreChips.replaceChildren();
      for (let v = 0; v <= item.points; v++) {
        const chip = make('button', 'score-chip', `${v}分`);
        chip.type = 'button';
        chip.addEventListener('click', () => finishAnswer(v >= Math.ceil(item.points * 0.6), true, v));
        scoreChips.appendChild(chip);
      }
      scoreChips.hidden = false;
    } else {
      scoreChips.hidden = true;
      selfCorrect.hidden = false;
      selfWrong.hidden = false;
      selfGrade.hidden = false;
    }
    revealButton.hidden = true;
  }

  function showResult() {
    card.hidden = true;
    empty.hidden = true;
    resultCard.hidden = false;
    const totalPoints = queue.reduce((sum, item) => sum + (item.points || 0), 0);
    const earned = scores.reduce((sum, s) => sum + s, 0);
    const fullMarks = results.filter((r, i) => r && scores[i] === (queue[i].points || 0)).length;
    const correct = results.filter(Boolean).length;
    const totalWrong = Review.getWrongIds().length;

    if (mode === 'chapter') {
      const summary = Review.chapterSummary(chapterNo);
      $('quiz-position').textContent = `已做 ${summary.done} / ${summary.total}`;
    } else {
      $('quiz-position').textContent = `${queue.length} / ${queue.length}`;
    }
    $('quiz-progress').style.width = '100%';

    if (mode === 'mock') {
      const score = totalPoints ? Math.round(earned / totalPoints * 100) : 0;
      $('result-score').textContent = String(earned);
      $('result-score-label').textContent = `自评得分 / ${totalPoints} 分`;
      $('result-kicker').textContent = '模拟卷完成';
      $('result-correct').textContent = fullMarks;
      $('result-wrong').textContent = queue.length - fullMarks;
      if (statLabels.length >= 2) { statLabels[0].textContent = '满分题数'; statLabels[1].textContent = '未满分题数'; }
      $('result-title').textContent = score >= 80 ? '模拟卷完成，状态不错' : score >= 60 ? '模拟卷完成，回头补易错点' : '模拟卷完成，先回讲义抓重点';
      $('result-note').textContent = `本卷满分 ${totalPoints} 分，你自评 ${earned} 分（${score}%）。单选与填空已自动判分；简答与计算按你点的分数计入（勾选得分点/步骤可辅助估分）。未掌握的题已进入错题本。`;
    } else {
      const rate = results.length ? Math.round(correct / results.length * 100) : 0;
      $('result-score').textContent = `${rate}%`;
      $('result-score-label').textContent = '正确率';
      $('result-kicker').textContent = mode === 'chapter' ? '专题完成' : '本组完成';
      $('result-correct').textContent = correct;
      $('result-wrong').textContent = results.length - correct;
      if (statLabels.length >= 2) { statLabels[0].textContent = '答对'; statLabels[1].textContent = '本组错题'; }
      $('result-title').textContent = mode === 'subjective' ? '主观专项完成' : mode === 'fill' ? '填空专项完成' : (rate >= 80 ? '这一组掌握得不错' : rate >= 60 ? '继续巩固易混点' : '先回头看讲义，再练一组');
      if (mode === 'chapter') {
        const chapterSummary = Review.chapterSummary(chapterNo);
        $('result-note').textContent = `本次做了 ${results.length} 题，本专题 ${chapterSummary.total} 题已全部刷完${chapterSummary.excluded ? `（另有 ${chapterSummary.excluded} 题已剔除）` : ''}；答错的题已进入错题本。`;
      } else if (mode === 'subjective') {
        $('result-note').textContent = `本次完成 ${results.length} 道简答/计算题，已按参考答案自评；标记“还要再看”的题已进入错题本。`;
      } else {
        $('result-note').textContent = `本组共 ${results.length} 题，单选与填空自动判分；答错的题已进入错题本。`;
      }
    }

    $('result-total-wrong').textContent = totalWrong;
    $('btn-again').textContent = mode === 'chapter' ? '重刷本专题' : mode === 'mock' ? '重做本卷' : mode === 'subjective' ? '再练一遍' : '再来一组';
    const wrongLink = $('btn-do-wrong');
    if (totalWrong) {
      wrongLink.textContent = '做错题';
      wrongLink.href = 'quiz.html?mode=wrong';
      wrongLink.removeAttribute('aria-disabled');
      wrongLink.classList.remove('disabled-link');
      wrongLink.tabIndex = 0;
    } else {
      wrongLink.textContent = '错题已清空';
      wrongLink.href = 'quiz.html?mode=wrong';
      wrongLink.setAttribute('aria-disabled', 'true');
      wrongLink.classList.add('disabled-link');
      wrongLink.tabIndex = -1;
    }
  }

  function initQuiz() {
    readMode();
    const params = new URLSearchParams(location.search);
    if (mode === 'chapter' && params.get('reset') === '1') {
      Review.resetChapter(chapterNo);
      history.replaceState(null, '', `quiz.html?ch=${chapterNo}`);
    }
    if (mode === 'chapter' && params.get('restore') === '1') {
      Review.restoreChapterExclusions(chapterNo);
      history.replaceState(null, '', `quiz.html?ch=${chapterNo}`);
    }
    queue = buildQueue();
    index = 0;
    results = [];
    scores = [];
    answered = false;
    selected = new Set();
    updateHeading();
    if (!queue.length) {
      if (mode === 'chapter' && Review.chapterItems(chapterNo).length) showChapterComplete();
      else showEmpty();
    } else {
      renderQuestion();
    }
    updateExcludedPanel();
  }

  fillButton.addEventListener('click', gradeObjective);
  fillInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); gradeObjective(); }
  });
  excludeButton.addEventListener('click', excludeCurrent);
  excludeAfterButton.addEventListener('click', excludeCurrent);
  revealButton.addEventListener('click', revealAnswer);
  selfCorrect.addEventListener('click', () => finishAnswer(true, true));
  selfWrong.addEventListener('click', () => finishAnswer(false, true));
  restoreAllButton.addEventListener('click', () => {
    if (mode !== 'chapter') return;
    Review.restoreChapterExclusions(chapterNo);
    initQuiz();
    Review.toast('已恢复本专题全部剔除');
  });
  nextButton.addEventListener('click', () => {
    if (!answered) return;
    if (index < queue.length - 1) { index += 1; renderQuestion(); }
    else { showResult(); window.scrollTo({ top: 0, behavior: 'auto' }); }
  });
  $('btn-again').addEventListener('click', () => {
    if (mode === 'chapter' && !window.confirm('重刷本专题会清空本专题做题记录，确定吗？')) return;
    if (mode === 'chapter') Review.resetChapter(chapterNo);
    initQuiz();
    scrollToQuestion();
  });
  $('empty-action').addEventListener('click', event => {
    if (event.currentTarget.dataset.confirmReset === '1' && !window.confirm('重刷本专题会清空本专题做题记录，确定吗？')) event.preventDefault();
  });
  $('btn-do-wrong').addEventListener('click', event => {
    if (event.currentTarget.getAttribute('aria-disabled') === 'true') event.preventDefault();
  });
  initQuiz();
})();
