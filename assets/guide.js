/* 工程材料基础复习站：讲义渲染（考试地图 / 复习计划 / 全书主线 / 11 章 / 易混 / 公式 / B站清单） */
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
    searchable.push({ el, text: String(text || '').toLowerCase() });
    return el;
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
        td.appendChild(make('span', '', value));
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
    items.forEach(text => ul.appendChild(make('li', '', text)));
    box.appendChild(ul);
    return box;
  }

  function buildCard(title, items) {
    const card = make('div', 'info-card');
    card.appendChild(make('h3', '', title));
    const ul = make('ul');
    items.forEach(text => ul.appendChild(make('li', '', text)));
    card.appendChild(ul);
    return card;
  }

  /* ---------------------------------------------------------- 考试地图 */
  function renderMap() {
    const box = $('sec-map');
    box.appendChild(make('p', 'lead-text', data.map.lead));
    const table = buildTable('11 章优先级与最常见考法', data.map.cols, data.map.rows);
    box.appendChild(register(table, '考试地图 ' + JSON.stringify(data.map.rows)));
    box.appendChild(make('p', 'note-box', data.map.boundary));
    const grid = make('div', 'card-grid');
    data.map.must.forEach(group => {
      const card = buildCard(group.title, group.items);
      grid.appendChild(register(card, group.title + JSON.stringify(group.items)));
    });
    box.appendChild(grid);
  }

  /* ---------------------------------------------------------- 复习计划 */
  function renderPlan() {
    const box = $('sec-plan');
    const seven = buildTable('7 天复习计划', data.plan.cols, data.plan.rows);
    box.appendChild(register(seven, '7 天计划 ' + JSON.stringify(data.plan.rows)));
    const grid = make('div', 'card-grid');
    data.plan.three.forEach(group => {
      const card = buildCard(group.title, group.items);
      grid.appendChild(register(card, group.title + JSON.stringify(group.items)));
    });
    box.appendChild(grid);
    const daily = buildTable('每天 90 分钟怎么分', data.plan.daily.cols, data.plan.daily.rows);
    box.appendChild(register(daily, '每天 90 分钟 ' + JSON.stringify(data.plan.daily.rows)));
    const avoid = buildList('不要这样复习', data.plan.avoid, 'note-list warn-list');
    box.appendChild(register(avoid, '不要这样复习 ' + JSON.stringify(data.plan.avoid)));
  }

  /* ---------------------------------------------------------- 全书主线 */
  function renderMainline() {
    const box = $('sec-mainline');
    box.appendChild(make('p', 'lead-text', data.mainline.intro));
    const chain = make('div', 'chain');
    data.mainline.chain.forEach((node, i) => {
      if (i) chain.appendChild(make('span', 'chain-arrow', '→'));
      chain.appendChild(make('span', 'chain-node', node));
    });
    box.appendChild(chain);
    box.appendChild(make('p', 'note-box', data.mainline.line));

    const grid = make('div', 'card-grid');
    data.mainline.three.forEach(item => {
      const card = make('div', 'info-card');
      card.appendChild(make('h3', '', item.title));
      card.appendChild(make('p', '', item.text));
      const link = make('a', 'card-chapter-link', `对应第 ${item.chapter} 章 →`);
      link.href = `quiz.html?ch=${item.chapter}`;
      card.appendChild(link);
      grid.appendChild(register(card, item.title + item.text));
    });
    box.appendChild(grid);

    const skeleton = buildList('答题万能骨架（选材 + 工艺路线 + 组织大题）', data.mainline.skeleton, 'note-list');
    box.appendChild(register(skeleton, '答题万能骨架 ' + JSON.stringify(data.mainline.skeleton)));

    const qGrid = make('div', 'card-grid');
    data.mainline.questions.forEach(q => {
      const card = make('div', 'info-card');
      card.appendChild(make('h3', '', q.title));
      card.appendChild(make('p', '', q.text));
      qGrid.appendChild(register(card, q.title + q.text));
    });
    box.appendChild(qGrid);
    box.appendChild(make('p', 'note-box', data.mainline.tail));
  }

  /* ---------------------------------------------------------- 11 章讲义 */
  function renderChapters() {
    const box = $('chapter-guide-list');
    const toc = $('chapter-toc');
    data.chapters.forEach(chapter => {
      const details = make('details', 'difficulty-card chapter-card');
      details.id = `guide-ch-${chapter.no}`;
      const summary = make('summary');
      summary.appendChild(make('span', 'card-index', String(chapter.no).padStart(2, '0')));
      const titleBox = make('span', 'card-title');
      titleBox.appendChild(make('span', 'chapter-title-main', `第 ${chapter.no} 章　${chapter.name}`));
      titleBox.appendChild(make('span', 'chapter-title-sub', `${chapter.stars} · ${chapter.title}`));
      summary.appendChild(titleBox);
      summary.appendChild(make('span', 'card-toggle', '+'));
      details.appendChild(summary);

      const body = make('div', 'difficulty-body');
      body.appendChild(make('p', 'chapter-line', chapter.line));
      body.appendChild(make('p', 'chapter-exam', `最常见考法：${chapter.exam}`));

      const figures = [];
      if (chapter.figure) figures.push(chapter.figure);
      if (Array.isArray(chapter.figures)) figures.push(...chapter.figures);
      figures.forEach(fig => {
        const figure = make('figure', 'guide-figure');
        const link = make('a', 'guide-figure-link');
        link.href = fig.src;
        link.target = '_blank';
        link.rel = 'noopener';
        link.setAttribute('aria-label', `放大查看：${fig.caption}`);
        const img = make('img');
        img.src = fig.src;
        img.alt = fig.caption;
        img.loading = 'lazy';
        link.appendChild(img);
        figure.appendChild(link);
        figure.appendChild(make('figcaption', '', fig.caption));
        body.appendChild(figure);
      });

      chapter.tables.forEach(table => {
        const card = buildTable(table.title, table.cols, table.rows);
        body.appendChild(register(card, table.title + JSON.stringify(table.rows)));
      });

      if (chapter.must.length) body.appendChild(register(buildList('必背清单', chapter.must, 'note-list must-list'), '必背 ' + JSON.stringify(chapter.must)));
      if (chapter.traps.length) body.appendChild(register(buildList('高频陷阱', chapter.traps, 'note-list warn-list'), '陷阱 ' + JSON.stringify(chapter.traps)));
      if (chapter.selfTest.length) body.appendChild(register(buildList('一分钟自测', chapter.selfTest, 'note-list'), '自测 ' + JSON.stringify(chapter.selfTest)));

      const link = make('a', 'card-chapter-link', `练第 ${chapter.no} 章的题 →`);
      link.href = `quiz.html?ch=${chapter.no}`;
      body.appendChild(link);
      details.appendChild(body);
      box.appendChild(details);

      const tocLink = make('a', 'toc-chip', `${String(chapter.no).padStart(2, '0')} ${chapter.name}`);
      tocLink.href = `#guide-ch-${chapter.no}`;
      tocLink.addEventListener('click', () => { details.open = true; });
      toc.appendChild(tocLink);

      const fullText = [
        `第${chapter.no}章 ${chapter.name} ${chapter.title} ${chapter.line} ${chapter.exam}`,
        JSON.stringify(chapter.tables),
        JSON.stringify(chapter.must),
        JSON.stringify(chapter.traps),
        JSON.stringify(chapter.selfTest),
        JSON.stringify(figures)
      ].join(' ');
      register(details, fullText);
      details.addEventListener('toggle', updateExpandLabel);
    });
  }

  function updateExpandLabel() {
    const cards = [...document.querySelectorAll('.chapter-card')];
    $('btn-expand-all').textContent = cards.some(x => !x.open) ? '全部展开' : '全部收起';
  }

  /* ---------------------------------------------------------- 易混对照 */
  function renderConfusions() {
    const card = buildTable('易混概念对照表', data.confusions.cols, data.confusions.rows);
    $('sec-confusions').appendChild(register(card, '易混 ' + JSON.stringify(data.confusions.rows)));
  }

  /* ---------------------------------------------------------- 公式速查 */
  function renderFormulas() {
    const box = $('sec-formulas');
    const grid = make('div', 'card-grid');
    const mech = buildCard(data.formulas.mech_title, data.formulas.mech);
    grid.appendChild(register(mech, data.formulas.mech_title + JSON.stringify(data.formulas.mech)));
    const craft = buildCard(data.formulas.craft_title, data.formulas.craft);
    grid.appendChild(register(craft, data.formulas.craft_title + JSON.stringify(data.formulas.craft)));
    box.appendChild(grid);
    const table = buildTable('关键数据速查', data.formulas.cols, data.formulas.rows);
    box.appendChild(register(table, '数据 ' + JSON.stringify(data.formulas.rows)));
    box.appendChild(register(make('p', 'note-box warn-box', data.formulas.units), data.formulas.units));
  }

  /* ---------------------------------------------------------- B站清单 */
  function renderBilibili() {
    const box = $('sec-bilibili');
    box.appendChild(make('p', 'lead-text', data.bilibili.lead));
    [data.bilibili.primary, data.bilibili.extra].forEach(item => {
      const card = make('div', 'info-card');
      card.appendChild(make('h3', '', item.title));
      const dl = make('dl');
      [['来源', item.source], ['对应本册', item.match], ['适合', item.fit]].forEach(([label, value]) => {
        dl.appendChild(make('dt', '', label));
        dl.appendChild(make('dd', '', value));
      });
      card.appendChild(dl);
      box.appendChild(register(card, item.title + item.source + item.match + item.fit));
    });
    const grid = make('div', 'card-grid');
    grid.appendChild(register(buildCard('这样看才有效', data.bilibili.good), JSON.stringify(data.bilibili.good)));
    grid.appendChild(register(buildCard('不要这样看', data.bilibili.bad), JSON.stringify(data.bilibili.bad)));
    box.appendChild(grid);
    box.appendChild(register(make('p', 'note-box', data.bilibili.note), data.bilibili.note));
    box.appendChild(make('p', 'note-box strong-box', data.bilibili.closing));
  }

  /* ---------------------------------------------------------- 搜索 */
  function filterGuide() {
    const q = $('guide-search').value.trim().toLowerCase();
    let visible = 0;
    searchable.forEach(item => {
      const match = !q || item.text.includes(q);
      item.el.hidden = !match;
      if (match) {
        visible += 1;
        if (q && item.el.tagName === 'DETAILS') item.el.open = true;
      }
    });
    $('search-count').textContent = q ? `${visible} 项` : '';
    $('guide-no-results').hidden = !q || visible > 0;
    if (!q) {
      document.querySelectorAll('.chapter-card').forEach(x => { x.hidden = false; });
    }
  }

  $('guide-search').addEventListener('input', filterGuide);
  $('btn-expand-all').addEventListener('click', () => {
    const cards = [...document.querySelectorAll('.chapter-card')];
    const shouldOpen = cards.some(x => !x.open);
    cards.forEach(x => { x.open = shouldOpen; });
    updateExpandLabel();
  });

  renderMap();
  renderPlan();
  renderMainline();
  renderChapters();
  renderConfusions();
  renderFormulas();
  renderBilibili();
  updateExpandLabel();
})();
