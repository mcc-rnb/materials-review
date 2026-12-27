/* 化工工艺学复习站：讲义渲染（考试地图 / 今晚冲刺计划 / 7 个专题 31 条知识点 / 公式数字速查 / 易混对照） */
(function () {
  'use strict';
  const data = window.GUIDE_DATA;
  const searchable = [];
  const $ = id => document.getElementById(id);

  function make(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function register(el, text) {
    el.dataset.si = '1';
    searchable.push({ el, text: String(text || '').toLowerCase() });
    return el;
  }
  function paraWithBold(text, className) {
    const p = make('p', className);
    Review.renderInline(p, text);
    return p;
  }
  function buildTable(title, cols, rows) {
    const card = make('section', 'comparison-card');
    if (title) card.appendChild(make('h3', '', title));
    const scroll = make('div', 'table-scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', (title || '表格') + '，可横向滚动');
    const table = make('table');
    table.dataset.cols = String(cols.length);
    const thead = make('thead');
    const headRow = make('tr');
    cols.forEach(col => {
      const th = make('th');
      th.scope = 'col';
      th.appendChild(make('span', '', col));
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);
    const tbody = make('tbody');
    rows.forEach(row => {
      const tr = make('tr');
      row.forEach(value => {
        const td = make('td');
        td.appendChild(make('span'));
        Review.renderInline(td.querySelector('span'), value);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    scroll.appendChild(table);
    card.appendChild(scroll);
    return card;
  }
  function buildList(title, items, className) {
    const box = make('div', className || 'note-list');
    if (title) box.appendChild(make('h4', '', title));
    const ul = make('ul');
    items.forEach(text => {
      const li = make('li');
      Review.renderInline(li, text);
      ul.appendChild(li);
    });
    box.appendChild(ul);
    return box;
  }
  function buildCard(title, items, className) {
    const card = make('div', className || 'info-card');
    card.appendChild(make('h3', '', title));
    const ul = make('ul');
    items.forEach(text => {
      const li = make('li');
      Review.renderInline(li, text);
      ul.appendChild(li);
    });
    card.appendChild(ul);
    return card;
  }

  /* 考试地图 */
  function renderExam() {
    const box = $('sec-exam');
    box.appendChild(paraWithBold(data.exam.lead, 'lead-text'));
    box.appendChild(register(buildTable('正式卷题型与分值（闭卷 A 卷 150 分钟）', data.exam.cols, data.exam.rows), '考试地图 ' + JSON.stringify(data.exam.rows)));
    box.appendChild(register(make('p', 'note-box', data.exam.note), data.exam.note));
    const grid = make('div', 'card-grid');
    data.exam.must.forEach(g => {
      grid.appendChild(register(buildCard(g.title, g.items), g.title + JSON.stringify(g.items)));
    });
    box.appendChild(grid);
  }

  /* 冲刺计划 */
  function renderPlan() {
    const box = $('sec-plan');
    box.appendChild(paraWithBold(data.plan.lead, 'lead-text'));
    const grid = make('div', 'card-grid');
    data.plan.blocks.forEach(g => {
      grid.appendChild(register(buildCard(g.title, g.items), g.title + JSON.stringify(g.items)));
    });
    box.appendChild(grid);
    box.appendChild(register(buildList('这三个坑别踩', data.plan.avoid, 'note-list warn-list'), '注意 ' + JSON.stringify(data.plan.avoid)));
  }

  /* 7 个专题知识点 */
  function renderChapters() {
    const box = $('chapter-guide-list');
    const toc = $('chapter-toc');
    data.chapters.forEach(chapter => {
      const details = make('details', 'difficulty-card chapter-card');
      details.id = `guide-ch-${chapter.no}`;
      const summary = make('summary');
      summary.appendChild(make('span', 'card-index', String(chapter.no).padStart(2, '0')));
      const titleBox = make('span', 'card-title');
      titleBox.appendChild(make('span', 'chapter-title-main', `专题 ${chapter.no} · ${chapter.name}`));
      titleBox.appendChild(make('span', 'chapter-title-sub', `${chapter.title} · ${chapter.kps.length} 条知识点`));
      summary.appendChild(titleBox);
      summary.appendChild(make('span', 'card-toggle', '+'));
      details.appendChild(summary);

      const body = make('div', 'difficulty-body');
      body.appendChild(make('p', 'chapter-exam', `本专题主线：${chapter.line}　｜　${chapter.summary}`));

      chapter.kps.forEach(kp => {
        const card = make('div', 'kp-card');
        const head = make('div', 'kp-head');
        head.appendChild(make('span', 'kp-id', kp.id));
        const t = make('span', 'kp-title');
        Review.renderInline(t, kp.title);
        head.appendChild(t);
        head.appendChild(make('span', 'kp-tag' + (kp.isExtra ? ' tag-extra' : ''), kp.importance));
        if (kp.isExtra) head.appendChild(make('span', 'kp-tag tag-extra', kp.scope));
        card.appendChild(head);

        const content = make('div', 'kp-content');
        Review.renderLines(content, kp.md);
        card.appendChild(content);

        const foot = make('div', 'kp-foot');
        foot.appendChild(make('span', 'kp-source', `出处：${kp.source}`));
        if (kp.qCount > 0) {
          const link = make('a', 'kp-practice-link', `练关联题（${kp.qCount} 题）→`);
          link.href = `quiz.html?mode=kp&k=${encodeURIComponent(kp.id)}`;
          foot.appendChild(link);
        }
        card.appendChild(foot);
        body.appendChild(register(card, `${chapter.name} ${kp.id} ${kp.title} ${kp.md} ${kp.source} ${kp.scope} ${kp.importance}`));
      });

      const link = make('a', 'card-chapter-link', `去刷专题 ${chapter.no}「${chapter.name}」的题 →`);
      link.href = `quiz.html?ch=${chapter.no}`;
      body.appendChild(link);
      details.appendChild(body);
      box.appendChild(details);
      details.dataset.chapterText = `专题 ${chapter.no} ${chapter.name} ${chapter.title} ${chapter.line}`;

      const tocLink = make('a', 'toc-chip', `${String(chapter.no).padStart(2, '0')} ${chapter.name}`);
      tocLink.href = `#guide-ch-${chapter.no}`;
      tocLink.addEventListener('click', () => { details.open = true; });
      toc.appendChild(tocLink);

      details.addEventListener('toggle', updateExpandLabel);
    });
  }

  function updateExpandLabel() {
    const cards = [...document.querySelectorAll('.chapter-card')];
    $('btn-expand-all').textContent = cards.some(x => !x.open) ? '全部展开' : '全部收起';
  }

  /* 公式与数字速查 */
  function renderFormulas() {
    const box = $('sec-formulas');
    box.appendChild(paraWithBold(data.formulas.lead, 'lead-text'));
    box.appendChild(register(buildTable('核心公式与规则', data.formulas.cols, data.formulas.rows), '公式 ' + JSON.stringify(data.formulas.rows)));
    box.appendChild(register(buildTable('必背数字', ['项目', '数值'], data.formulas.numbers), '数字 ' + JSON.stringify(data.formulas.numbers)));
  }

  /* 易混对照 */
  function renderConfusions() {
    $('sec-confusions').appendChild(register(buildTable('易混概念对照表', data.confusions.cols, data.confusions.rows), '易混 ' + JSON.stringify(data.confusions.rows)));
  }

  /* 搜索 */
  function filterGuide() {
    const q = $('guide-search').value.trim().toLowerCase();
    // 专题内部所有知识点卡片
    document.querySelectorAll('.chapter-card').forEach(details => {
      const matchChapter = q && (details.dataset.chapterText || '').toLowerCase().includes(q);
      let anyVisible = false;
      details.querySelectorAll('.kp-card').forEach(card => {
        const item = searchable.find(s => s.el === card);
        const match = !q || matchChapter || (item && item.text.includes(q));
        card.hidden = !match;
        if (match) anyVisible = true;
      });
      details.hidden = !anyVisible;
      details.open = Boolean(q && anyVisible); // 搜索时展开命中专题，清空后收起，状态始终确定
    });

    // 非专题卡片（考试地图、计划、公式、易混）
    searchable.forEach(s => {
      if (s.el.classList.contains('kp-card')) return;
      const match = !q || s.text.includes(q);
      s.el.hidden = !match;
    });

    document.querySelectorAll('.section-block').forEach(sec => {
      if (sec.id === 'block-chapters') {
        const chShown = [...sec.querySelectorAll('.chapter-card')].filter(el => !el.hidden).length;
        sec.hidden = Boolean(q) && chShown === 0;
      } else {
        const shown = [...sec.querySelectorAll('[data-si]')].filter(el => !el.hidden).length;
        sec.hidden = Boolean(q) && shown === 0;
      }
    });
    const totalMatches = [...document.querySelectorAll('[data-si]')].filter(el => !el.hidden).length;
    $('search-count').textContent = q ? `${totalMatches} 项` : '';
    $('guide-no-results').hidden = !q || totalMatches > 0;
    updateExpandLabel();
  }

  $('guide-search').addEventListener('input', filterGuide);
  $('btn-expand-all').addEventListener('click', () => {
    const cards = [...document.querySelectorAll('.chapter-card')];
    const shouldOpen = cards.some(x => !x.open);
    cards.forEach(x => { x.open = shouldOpen; });
    updateExpandLabel();
  });

  renderExam();
  renderPlan();
  renderChapters();
  renderFormulas();
  renderConfusions();
  updateExpandLabel();
})();
