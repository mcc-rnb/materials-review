/* 工程材料基础复习站：刷题引擎（客观题自动判分 + 主观题自评） */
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
  const questionTable = $('question-table');
  const questionSource = $('question-source');
  const feedback = $('feedback');
  const nextButton = $('btn-next');
  const multiButton = $('btn-confirm-multi');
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
  const selfGrade = $('self-grade');
  const selfCorrect = $('btn-self-correct');
  const selfWrong = $('btn-self-wrong');

  let mode = 'random', chapterNo = null, queue = [], index = 0, results = [];
  let answered = false, selected = new Set();

  function make(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function isObjective(item) { return item.type === 'single' || item.type === 'multi'; }
  function currentItem() { return queue[index]; }
  function scrollToQuestion() {
    if (card.hidden) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  function ensureOptionsVisible() {
    window.requestAnimationFrame(() => {
      if (card.hidden) return;
      const buttons = optionList.querySelectorAll('.option-button');
      if (!buttons.length) return;
      const lastBottom = buttons[buttons.length - 1].getBoundingClientRect().bottom;
      const nav = document.querySelector('.bottom-nav');
      const limit = window.innerHeight - (nav ? nav.getBoundingClientRect().height : 0) - 6;
      if (lastBottom > limit) scrollToQuestion();
    });
  }
  function chapterExists(no) { return Review.chapterMeta(no) !== null; }

  function readMode() {
    const params = new URLSearchParams(location.search);
    const raw = params.get('ch');
    const ch = raw === null ? null : Number(raw);
    const requested = params.get('mode');
    if (ch !== null && Number.isInteger(ch) && chapterExists(ch)) {
      if (ch === MOCK_CH) {
        mode = 'mock'; chapterNo = MOCK_CH;
      } else {
        mode = 'chapter'; chapterNo = ch;
      }
    } else if (requested === 'wrong') {
      mode = 'wrong'; chapterNo = null;
    } else if (requested === 'mock') {
      mode = 'mock'; chapterNo = MOCK_CH;
    } else if (requested === 'subjective') {
      mode = 'subjective'; chapterNo = null;
    } else {
      mode = 'random'; chapterNo = null;
    }
  }

  function buildQueue() {
    if (mode === 'mock') {
      return data.items.filter(x => x.ch === MOCK_CH);
    }
    if (mode === 'chapter') {
      const done = new Set(Review.getDoneIds());
      const excluded = new Set(Review.getExcludedIds());
      return data.items.filter(x => x.ch === chapterNo && !done.has(x.id) && !excluded.has(x.id));
    }
    if (mode === 'wrong') {
      return Review.shuffle(Review.getWrongIds().map(id => itemMap.get(id)).filter(Boolean));
    }
    if (mode === 'subjective') {
      return data.items.filter(x => !isObjective(x));
    }
    const excluded = new Set(Review.getExcludedIds());
    return Review.shuffle(data.items.filter(x => x.ch !== MOCK_CH && isObjective(x) && !excluded.has(x.id))).slice(0, 20);
  }

  function updateHeading() {
    if (mode === 'chapter') {
      $('quiz-title').textContent = Review.chapterFullTitle(chapterNo);
      $('quiz-mode-label').textContent = '章节练习 · 客观题自动判分，主观题自评';
    } else if (mode === 'wrong') {
      $('quiz-title').textContent = '错题重做';
      $('quiz-mode-label').textContent = '答对后自动移出';
    } else if (mode === 'subjective') {
      $('quiz-title').textContent = '简答 / 计算 / 画图专项';
      $('quiz-mode-label').textContent = '对照参考答案自评';
    } else if (mode === 'mock') {
      $('quiz-title').textContent = '工程材料基础 · 闭卷模拟卷';
      $('quiz-mode-label').textContent = '21 题 · 100 分 · 自评';
    } else {
      $('quiz-title').textContent = '随机 20 题';
      $('quiz-mode-label').textContent = '单选 / 多选 · 自动判分';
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
      $('empty-text').textContent = '返回首页选择章节练习或模拟卷。';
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
      $('empty-title').textContent = '本章题目都已剔除';
      $('empty-text').textContent = `本章 ${summary.excluded} 题都被标记为太简单并剔除。想重新练，就点下面的按钮恢复。`;
      action.href = `quiz.html?ch=${chapterNo}&restore=1`;
      action.textContent = '恢复全部剔除';
      delete action.dataset.confirmReset;
    } else {
      $('empty-title').textContent = '本章已经刷完了';
      $('empty-text').textContent = `本章 ${summary.total} 题全部做过${summary.excluded ? `（另有 ${summary.excluded} 题已剔除）` : ''}，累计正确率 ${summary.accuracy === null ? 0 : summary.accuracy}%。错题可以去错题本重做；想从头再来，就点下面的按钮。`;
      action.href = `quiz.html?ch=${chapterNo}&reset=1`;
      action.textContent = '重刷本章';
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
    if (answered) results.pop();
    Review.excludeQuestion(item.id);
    queue = queue.filter(x => x.id !== item.id);
    updateExcludedPanel();
    Review.toast('已剔除，可在页面顶部恢复');
    if (!queue.length) {
      showChapterComplete();
    } else {
      if (index >= queue.length) index = queue.length - 1;
      renderQuestion();
    }
  }

  function addOptionState(button, text) {
    button.querySelector('.option-state').textContent = text;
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
    const on = selected.has(letter);
    button.classList.toggle('selected', on);
    button.setAttribute('aria-pressed', String(on));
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
    empty.hidden = true;
    resultCard.hidden = true;
    card.hidden = false;
    optionList.replaceChildren();
    optionList.hidden = !isObjective(item);
    feedback.hidden = true;
    feedback.replaceChildren();
    nextButton.hidden = true;
    multiButton.hidden = item.type !== 'multi';
    excludeButton.hidden = mode !== 'chapter';
    afterAnswerTools.hidden = true;

    $('question-chapter').textContent = Review.chapterFullTitle(item.ch);
    $('question-type').textContent = `${Review.TYPE_LABELS[item.type] || item.type}${item.label ? ` · ${item.label}` : ''}${item.points ? ` · ${item.points}分` : ''}`;
    prompt.replaceChildren();
    Review.setMultiline(prompt, item.q);
    questionTable.textContent = '';
    if (item.table) {
      questionTable.textContent = item.table;
      questionTable.hidden = false;
    } else {
      questionTable.hidden = true;
    }
    if (item.source) {
      // 第 14 章（考前记忆清单自测）的 source 自带“记忆清单”前缀，其余题目来自手册
      const docName = Review.chapterMeta(item.ch)?.kind === 'checklist' ? '' : '手册 ';
      questionSource.textContent = `出处：${docName}${item.source}`;
      questionSource.hidden = false;
    } else {
      questionSource.hidden = true;
    }

    subjectivePanel.hidden = isObjective(item);
    referenceBox.hidden = true;
    referenceBody.replaceChildren();
    selfGrade.hidden = true;
    revealButton.hidden = false;
    revealButton.textContent = '查看参考答案';

    if (isObjective(item)) renderOptions(item);
    updateHeading();
    ensureOptionsVisible();
  }

  function answerText(item) {
    const letters = item.ans.split('');
    return letters.map(l => {
      const i = l.charCodeAt(0) - 65;
      return item.opts[i] ? `${l}. ${item.opts[i]}` : l;
    }).join('　');
  }

  function showFeedback(correct, item) {
    feedback.replaceChildren();
    feedback.className = `feedback ${correct ? 'good' : 'bad'}`;
    feedback.appendChild(make('strong', '', correct ? '回答正确' : '回答错误'));
    feedback.appendChild(make('p', '', `正确答案：${answerText(item)}`));
    feedback.hidden = false;
  }

  function showSubjectiveFeedback(correct, item) {
    feedback.replaceChildren();
    feedback.className = `feedback ${correct ? 'good' : 'bad'}`;
    feedback.appendChild(make('strong', '', correct ? '已标记为掌握' : '已加入错题本'));
    feedback.appendChild(make('p', '', item && item.type === 'draw'
      ? '画图 / 默写题请对照检查清单逐项核对，漏掉的点回头看讲义对应章节。'
      : '参考答案用于自评，关键词漏掉就按“还要再看”处理。'));
    feedback.hidden = false;
  }

  function finishAnswer(correct, subjective) {
    if (answered) return;
    answered = true;
    const item = currentItem();
    Review.recordAnswer(item.id, correct);
    results.push(correct);
    updateHeading();
    nextButton.textContent = index === queue.length - 1 ? '查看结果' : '下一题';
    nextButton.hidden = false;
    if (subjective) {
      showSubjectiveFeedback(correct, item);
      selfGrade.hidden = true;
      revealButton.hidden = true;
    } else {
      showFeedback(correct, item);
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
    const chosen = [...selected].sort();
    if (item.type === 'multi' && !chosen.length) {
      Review.toast('请先选择至少一项');
      return;
    }
    const correctLetters = item.ans.split('').sort();
    const correct = chosen.length === correctLetters.length && chosen.every((x, i) => x === correctLetters[i]);
    optionList.querySelectorAll('.option-button').forEach(button => {
      const letter = button.dataset.letter;
      const isAnswer = correctLetters.includes(letter);
      const isChosen = chosen.includes(letter);
      button.disabled = true;
      button.classList.remove('selected');
      if (isAnswer) {
        button.classList.add('correct');
        addOptionState(button, '正确答案');
      } else if (isChosen) {
        button.classList.add('wrong');
        addOptionState(button, '你的选择');
      }
    });
    multiButton.hidden = true;
    finishAnswer(correct, false);
  }

  function revealAnswer() {
    const item = currentItem();
    if (!item || isObjective(item) || answered) return;
    referenceBody.replaceChildren();
    Review.setMultiline(referenceBody, item.answer || '参考答案暂缺。');
    referenceBox.hidden = false;
    selfGrade.hidden = false;
    revealButton.hidden = true;
  }

  function showResult() {
    card.hidden = true;
    empty.hidden = true;
    resultCard.hidden = false;
    const correct = results.filter(Boolean).length;
    const wrong = results.length - correct;
    const totalPoints = queue.reduce((sum, item) => sum + (item.points || 0), 0);
    const earned = queue.reduce((sum, item, i) => sum + (results[i] ? (item.points || 0) : 0), 0);
    const score = mode === 'mock' && totalPoints
      ? Math.round(earned / totalPoints * 100)
      : (results.length ? Math.round(correct / results.length * 100) : 0);
    const totalWrong = Review.getWrongIds().length;

    if (mode === 'chapter') {
      const summary = Review.chapterSummary(chapterNo);
      $('quiz-position').textContent = `已做 ${summary.done} / ${summary.total}`;
    } else {
      $('quiz-position').textContent = `${queue.length} / ${queue.length}`;
    }
    $('quiz-progress').style.width = '100%';
    $('result-score').textContent = mode === 'mock' ? String(earned) : `${score}%`;
    $('result-score-label').textContent = mode === 'mock' ? `自评得分 / ${totalPoints}` : '正确率';
    $('result-kicker').textContent = mode === 'mock' ? '模拟卷完成' : mode === 'chapter' ? '章节完成' : mode === 'subjective' ? '专项完成' : '本组完成';
    $('result-correct').textContent = correct;
    $('result-wrong').textContent = wrong;
    $('result-total-wrong').textContent = totalWrong;
    $('result-title').textContent = mode === 'mock'
      ? (score >= 80 ? '模拟卷完成，状态不错' : score >= 60 ? '模拟卷完成，回头补易错点' : '模拟卷完成，先回讲义')
      : mode === 'subjective'
        ? '主观题专项完成'
        : (score >= 80 ? '这一组掌握得不错' : score >= 60 ? '继续巩固易混点' : '先回头看讲义，再练一组');

    if (mode === 'chapter') {
      const chapterSummary = Review.chapterSummary(chapterNo);
      $('result-note').textContent = `本次做了 ${results.length} 题，本章 ${chapterSummary.total} 题已全部刷完${chapterSummary.excluded ? `（另有 ${chapterSummary.excluded} 题已剔除）` : ''}；答错的题已进入错题本。`;
    } else if (mode === 'mock') {
      $('result-note').textContent = `本卷满分 ${totalPoints} 分，自评 ${earned} 分（${score}%）。单选/多选自动判定，简答/画图/计算对照参考答案自评；标记“还要再看”的题已进入错题本。`;
    } else if (mode === 'subjective') {
      $('result-note').textContent = `本次完成 ${results.length} 道简答/计算/画图题，已按参考答案自评；标记“还要再看”的题已进入错题本。`;
    } else {
      $('result-note').textContent = `本组共 ${results.length} 题，客观题自动判定；答错的题已进入错题本。`;
    }

    $('btn-again').textContent = mode === 'chapter' ? '重刷本章' : mode === 'mock' ? '重做本卷' : mode === 'subjective' ? '再练一遍' : '再来一组';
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

  multiButton.addEventListener('click', gradeObjective);
  excludeButton.addEventListener('click', excludeCurrent);
  excludeAfterButton.addEventListener('click', excludeCurrent);
  revealButton.addEventListener('click', revealAnswer);
  selfCorrect.addEventListener('click', () => finishAnswer(true, true));
  selfWrong.addEventListener('click', () => finishAnswer(false, true));
  restoreAllButton.addEventListener('click', () => {
    if (mode !== 'chapter') return;
    Review.restoreChapterExclusions(chapterNo);
    initQuiz();
    Review.toast('已恢复本章全部剔除');
  });
  nextButton.addEventListener('click', () => {
    if (!answered) return;
    if (index < queue.length - 1) {
      index += 1;
      renderQuestion();
    } else {
      showResult();
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  });
  $('btn-again').addEventListener('click', () => {
    if (mode === 'chapter' && !window.confirm('重刷本章会清空本章做题记录，确定吗？')) return;
    if (mode === 'chapter') Review.resetChapter(chapterNo);
    initQuiz();
    scrollToQuestion();
  });
  $('empty-action').addEventListener('click', event => {
    if (event.currentTarget.dataset.confirmReset === '1' && !window.confirm('重刷本章会清空本章做题记录，确定吗？')) event.preventDefault();
  });
  $('btn-do-wrong').addEventListener('click', event => {
    if (event.currentTarget.getAttribute('aria-disabled') === 'true') event.preventDefault();
  });
  initQuiz();
})();
