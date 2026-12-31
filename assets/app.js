(function () {
  'use strict';

  var STATUS_ORDER = [
    { key: 'case', label: '过往经历' },
    { key: 'live', label: '已上线' },
    { key: 'demo', label: 'Demo' },
    { key: 'wip', label: '进行中' }
  ];
  var STATUS_LABEL = {};
  STATUS_ORDER.forEach(function (s) { STATUS_LABEL[s.key] = s.label; });

  var page = document.body.getAttribute('data-page') || 'home';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function loadJSON(url) {
    var r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('加载失败: ' + url);
    return r.json();
  }

  function renderHome(site, idx) {
    document.title = site.name + ' · AI 产品经理作品集';

    var hero = document.getElementById('hero');
    hero.innerHTML =
      '<h1>' + esc(site.name) + '</h1>' +
      '<p class="sub">' + esc(site.title) + ' —— ' + esc(site.tagline) + '</p>' +
      '<div class="tags">' + site.abilities.map(function (a) {
        return '<span class="tag">' + esc(a) + '</span>';
      }).join('') + '</div>';

    var m = site.appMetrics;
    var appCards = [
      { label: '在架 App', value: m.liveApps },
      { label: '下载（' + m.window + '）', value: m.downloads },
      { label: '曝光', value: m.impressions },
      { label: '转化率', value: m.conversion }
    ].map(function (c) {
      return '<div class="metric"><div class="label">' + esc(c.label) + '</div><div class="value">' + esc(c.value) + '</div></div>';
    }).join('');

    var xhsCards = site.xhs.metrics.map(function (c) {
      return '<div class="metric"><div class="label">' + esc(c.label) + '</div><div class="value">' + esc(c.value) + '</div></div>';
    }).join('');

    var metrics = document.getElementById('metrics');
    metrics.innerHTML =
      '<div class="section-title">数据看板 · App Store</div>' +
      '<div class="metric-grid">' + appCards + '</div>' +
      '<p style="font-size:12px;color:var(--ink-3);margin:-16px 0 26px;">' + esc(m.note) + '</p>' +
      '<div class="section-title">' + esc(site.xhs.label) + '</div>' +
      '<div class="metric-grid">' + xhsCards + '</div>' +
      '<p style="font-size:12px;color:var(--ink-3);margin:-16px 0 26px;">' + esc(site.xhs.sub) + ' · ' + esc(site.xhs.note) + '</p>';

    var kanban = document.getElementById('kanban');
    var html = '<div class="section-title">项目看板</div>';
    STATUS_ORDER.forEach(function (s) {
      var items = idx.projects.filter(function (p) { return p.status === s.key; });
      if (!items.length) return;
      html += '<div class="kanban-group"><div class="group-label">' + s.label + '</div><div class="card-grid">';
      html += items.map(function (p) {
        return '<a class="card" href="project.html?slug=' + encodeURIComponent(p.slug) + '">' +
          '<div class="name">' + esc(p.name) + '</div>' +
          '<div class="one-liner">' + esc(p.oneLiner) + '</div>' +
          '<span class="platform-tag">' + esc(p.platform) + '</span>' +
          '<span class="kpi">' + esc(p.kpi) + '</span>' +
          '</a>';
      }).join('');
      html += '</div></div>';
    });
    kanban.innerHTML = html;
  }

  function renderProject(p) {
    document.title = p.name + ' · ' + p.oneLiner;

    var badge = '<span class="badge ' + esc(p.status) + '">' + esc(STATUS_LABEL[p.status] || p.status) + '</span>';

    var kpis = p.kpis.map(function (k) {
      return '<div class="metric"><div class="label">' + esc(k.label) + '</div><div class="value">' + esc(k.value) + '</div></div>';
    }).join('');

    var tags = p.abilities.map(function (a) {
      return '<span class="tag">' + esc(a) + '</span>';
    }).join('');

    var evidence = (p.evidence && p.evidence.length) ?
      '<div class="evidence">' + p.evidence.map(function (e) {
        return '<a href="' + esc(e.url) + '"' + (e.external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(e.label) + ' ↗</a>';
      }).join('') + '</div>' : '';

    var shots = (p.screenshots && p.screenshots.length) ?
      '<div class="screenshots">' + p.screenshots.map(function (s) {
        return '<figure><img src="' + esc(s.src) + '" alt="' + esc(s.alt) + '" loading="lazy"><figcaption>' + esc(s.caption) + '</figcaption></figure>';
      }).join('') + '</div>' : '';

    var process = '<ol class="process-list">' + p.process.map(function (s) {
      return '<li>' + esc(s) + '</li>';
    }).join('') + '</ol>';

    var ba = '<div class="before-after">' + p.optimization.map(function (o) {
      return '<div class="ba before"><span class="ba-label">之前</span>' + esc(o.before) + '</div>' +
             '<div class="ba after"><span class="ba-label">之后</span>' + esc(o.after) + '</div>';
    }).join('') + '</div>';

    var appendix = (p.appendix && p.appendix.length) ?
      '<details class="appendix"><summary>附录 · 技术细节 / 完整证据（默认收起）</summary>' +
      p.appendix.map(function (a) {
        return '<div class="apx-item"><h4>' + esc(a.title) + '</h4><p>' + esc(a.text) + '</p></div>';
      }).join('') + '</details>' : '';

    var modules = [
      { num: '1', label: '痛点', anchor: 'pain', title: '痛点 · 解决了什么问题', body: '<p class="pain-text">' + esc(p.pain) + '</p>' },
      { num: '2', label: '过程', anchor: 'process', title: '过程 · 我做了什么', body: process },
      { num: '3', label: '优化', anchor: 'opt', title: '优化 · 版本迭代 / 体验设计', body: ba },
      { num: '4', label: '结果', anchor: 'result', title: '结果 · 达成了什么', body: '<p class="result-text">' + esc(p.result) + '</p>' + evidence + shots }
    ];

    var nav = '<div class="module-nav">' + modules.map(function (m, i) {
      var arrow = i > 0 ? '<span class="arrow">→</span>' : '';
      return arrow + '<div class="step" data-anchor="' + m.anchor + '"><div class="dot">' + m.num + '</div>' + m.label + '</div>';
    }).join('') + '<span class="arrow">→</span><div class="step" data-anchor="appendix"><div class="dot">▸</div>附录</div></div>';

    var body = modules.map(function (m) {
      return '<section class="module" id="' + m.anchor + '"><div class="module-title"><span class="num">' + m.num + '</span><h2>' + esc(m.title) + '</h2></div>' + m.body + '</section>';
    }).join('');

    document.getElementById('project').innerHTML =
      '<div class="project-hero">' +
        '<h1>' + esc(p.name) + badge + '</h1>' +
        '<p class="one-liner">' + esc(p.oneLiner) + '</p>' +
        '<div class="tags">' + tags + '</div>' +
        '<div class="metric-grid" style="margin-top:16px;">' + kpis + '</div>' +
      '</div>' +
      '<p style="font-size:12px;color:var(--ink-3);margin-bottom:6px;">本页 5 个模块（固定顶部，点击跳转）</p>' +
      nav +
      body +
      (appendix ? '<section class="module" id="appendix" style="padding:0;border:none;">' + appendix + '</section>' : '');

    document.querySelectorAll('.module-nav .step').forEach(function (step) {
      step.addEventListener('click', function () {
        var target = document.getElementById(step.getAttribute('data-anchor'));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  if (page === 'project') {
    var slug = new URLSearchParams(location.search).get('slug') || 'dancelog';
    loadJSON('data/projects/' + slug + '.json').then(renderProject).catch(function (err) {
      document.getElementById('project').innerHTML = '<p>项目加载失败：' + esc(err.message) + '</p>';
    });
  } else {
    Promise.all([loadJSON('data/site.json'), loadJSON('data/projects.json')])
      .then(function (r) { renderHome(r[0], r[1]); })
      .catch(function (err) {
        document.body.innerHTML = '<p style="padding:40px;">数据加载失败：' + esc(err.message) + '</p>';
      });
  }
})();
