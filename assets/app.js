(function () {
  'use strict';

  var STATUS_ORDER = [
    { key: 'live', label: 'App Store 已上线' },
    { key: 'demo', label: '内部工具 / 评测' },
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

  function rich(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<span class="hl">$1</span>');
  }

  async function loadJSON(url) {
    var r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('加载失败: ' + url);
    return r.json();
  }

  function renderNav(projects, activeSlug) {
    var onHome = !activeSlug;
    var html = '<a class="nav-current' + (onHome ? ' active' : '') + '" href="index.html">' + (onHome ? '项目档案' : '← 返回首页') + '</a>';
    STATUS_ORDER.forEach(function (s) {
      var items = projects.filter(function (p) { return p.status === s.key; });
      if (!items.length) return;
      html += '<div class="nav-group-label">' + s.label + '</div>';
      items.forEach(function (p) {
        var active = p.slug === activeSlug ? ' style="background:rgba(22,112,183,.12);font-weight:700;"' : '';
        html += '<a class="nav-item" href="project.html?slug=' + encodeURIComponent(p.slug) + '"' + active + '>' + esc(p.name) + '</a>';
      });
    });
    document.getElementById('nav').innerHTML = html;
  }

  function kpi(v, l) {
    return '<div class="kpi"><div class="v">' + esc(v) + '</div><div class="l">' + esc(l) + '</div></div>';
  }

  function renderHome(site, idx, asc, xhs) {
    document.title = site.lab + ' · 作品集';

    var pos =
      '<div class="positioning">' +
        '<div class="headline">' + esc(site.headline) + '</div>' +
        '<div class="claim">' + esc(site.claim) + '</div>' +
      '</div>';

    var buckets = '<div class="buckets">' + STATUS_ORDER.map(function (s) {
      var n = idx.projects.filter(function (p) { return p.status === s.key; }).length;
      return '<div class="bucket"><span class="bucket-name">' + s.label + '</span> <span class="bucket-count">' + n + '</span></div>';
    }).join('') + '</div>';

    var matrix = '<div class="matrix-wrap"><div class="section-title">项目档案</div>' +
      '<table class="matrix"><colgroup><col style="width:120px"><col style="width:30%"><col style="width:34%"><col style="width:150px"></colgroup><thead><tr><th>项目</th><th>痛点与方案</th><th>关键改动</th><th>真实结果</th></tr></thead><tbody>';
    idx.projects.forEach(function (p) {
      matrix += '<tr>' +
        '<td class="name"><a href="project.html?slug=' + encodeURIComponent(p.slug) + '">' + esc(p.name) + '</a></td>' +
        '<td class="problem">' + esc(p.problem) + '</td>' +
        '<td class="change">' + esc(p.change) + '</td>' +
        '<td class="result">' + esc(p.result) + '</td>' +
        '</tr>';
    });
    matrix += '</tbody></table></div>';

    var t = asc.totals || {};
    var ascCard = '<div class="board-card">' +
      '<div class="board-title">App Store 数据</div>' +
      '<p class="board-note">统计窗口 ' + (asc.windowDays || 90) + ' 天 · 截至 ' + esc(asc.dataThrough || '—') + ' · ' + (asc.liveAppCount || 0) + ' 款在架</p>' +
      '<div class="kpi-row">' +
        kpi(asc.liveAppCount, '在架 App') +
        kpi(t.downloadsWindow, '累计下载') +
        kpi(t.impressionsWindow, '累计曝光') +
      '</div>' +
      '<div class="chart-wrap" id="asc-chart"></div>' +
    '</div>';

    var xhsCard = '<div class="board-card board-xhs">' +
      '<div class="board-title">' + esc(xhs.label) + '</div>' +
      '<p class="board-note">' + esc(xhs.window) + '</p>' +
      '<div class="kpi-row">' + xhs.metrics.map(function (m) {
        return kpi(m.value, m.label);
      }).join('') + '</div>' +
      '<div class="chart-wrap" id="xhs-chart"></div>' +
      '<div class="compare-bar"><span class="compare-var">' + esc(xhs.comparison.variable) + '：' + esc(xhs.comparison.before) + ' → ' + esc(xhs.comparison.after) + '</span><span class="compare-delta">' + esc(xhs.comparison.delta) + '</span></div>' +
      '<p class="board-note note-small">' + esc(xhs.note) + '</p>' +
    '</div>';

    var board = '<div class="board-grid">' + ascCard + xhsCard + '</div>';

    document.getElementById('content').innerHTML = '<div class="content-inner">' + pos + buckets + matrix + board + '</div>';
    if (asc.daily && asc.daily.dates && asc.daily.dates.length) {
      ChartLib.drawChart(document.getElementById('asc-chart'), asc.daily, { cumulative: true, colors: ['#1670b7', '#536273'] });
    }
    if (xhs.daily && xhs.daily.dates && xhs.daily.dates.length) {
      ChartLib.drawChart(document.getElementById('xhs-chart'), xhs.daily, { cumulative: true, colors: ['#c0897a'], versionMark: xhs.versionMark });
    }
  }

  function blockTitle(num, title) {
    return '<div class="block-title"><span class="num">' + num + '</span>' + title + '</div>';
  }

  function renderProject(p) {
    document.title = p.name + ' · Shike Lab';

    var badge = '<span class="badge ' + esc(p.status) + '">' + esc(STATUS_LABEL[p.status] || p.status) + '</span>';

    var painBody = '<div class="field-list">' +
      '<div class="field"><span class="field-label">目标用户</span><span class="field-text">' + esc(p.pain.users) + '</span></div>' +
      '<div class="field"><span class="field-label">核心场景</span><span class="field-text">' + esc(p.pain.scenario) + '</span></div>' +
      '<div class="field"><span class="field-label">明确不做</span><span class="field-text">' + esc(p.pain.nonGoals) + '</span></div>' +
    '</div>';

    var aiBody = '<div class="field-list">' +
      '<div class="field"><span class="field-label">技术栈</span><span class="field-text">' + esc(p.aiNative.stack) + '</span></div>' +
      '<div class="field"><span class="field-label">确定性 vs 概率</span><span class="field-text">' + esc(p.aiNative.boundary) + '</span></div>' +
      '<div class="field"><span class="field-label">为什么不用纯提示词</span><span class="field-text">' + esc(p.aiNative.whyNotPrompt) + '</span></div>' +
    '</div>';

    var verBody = '<div class="version-list">' + p.versions.map(function (v) {
      return '<div class="version-item"><div class="v-tag">' + esc(v.version) + '</div><div class="v-change">' + esc(v.change) + '</div><div class="v-reason">' + esc(v.reason) + '</div></div>';
    }).join('') + '</div>';

    var datBody = '<div class="metric-row">' + p.data.metrics.map(function (m) {
      return '<div class="m"><div class="v">' + esc(m.value) + '</div><div class="l">' + esc(m.label) + '</div></div>';
    }).join('') + '</div>' +
      '<div class="limitation">' + esc(p.data.limitation) + '</div>';

    var evidence = (p.evidence && p.evidence.length) ?
      '<div class="evidence">' + p.evidence.map(function (e) {
        return '<a href="' + esc(e.url) + '"' + (e.external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(e.label) + ' ↗</a>';
      }).join('') + '</div>' : '';

    var shots = (p.screenshots && p.screenshots.length) ?
      '<div class="screenshots">' + p.screenshots.map(function (s) {
        return '<figure><img src="' + esc(s.src) + '" alt="' + esc(s.alt) + '" loading="lazy"><figcaption>' + esc(s.caption) + '</figcaption></figure>';
      }).join('') + '</div>' : '';

    var card1 = '<div class="bento-card">' +
      '<div class="block" id="block-1">' + blockTitle(1, '痛点与边界') + painBody + '</div>' +
      '<div class="block" id="block-2">' + blockTitle(2, 'AI 架构与兜底') + aiBody + '</div>' +
    '</div>';

    var card2 = '<div class="bento-card">' +
      '<div class="block" id="block-3">' + blockTitle(3, '版本迭代与取舍') + verBody + '</div>' +
    '</div>';

    var card3 = '<div class="bento-card">' +
      '<div class="block" id="block-4">' + blockTitle(4, '真实数据与归因') + datBody + '</div>' +
      '<div class="block" id="block-5">' + blockTitle(5, '下一步决策') + '<div class="nextstep">' + esc(p.nextStep) + '</div></div>' +
    '</div>';

    var card4 = '<div class="bento-card">' +
      '<div class="block-title"><span class="num">▸</span>截图与入口</div>' +
      shots + evidence +
    '</div>';

    var blockNav = '<div class="block-nav">' +
      '<a class="bn-item" data-target="block-1">① 痛点</a>' +
      '<a class="bn-item" data-target="block-2">② AI 架构</a>' +
      '<a class="bn-item" data-target="block-3">③ 版本</a>' +
      '<a class="bn-item" data-target="block-4">④ 数据</a>' +
      '<a class="bn-item" data-target="block-5">⑤ 下一步</a>' +
    '</div>';

    document.getElementById('project').innerHTML =
      '<div class="content-inner">' +
      '<div class="project-head">' +
        '<div class="name-row"><span class="name">' + esc(p.name) + '</span>' + badge + '</div>' +
        '<div class="headline">' + rich(p.headline) + '</div>' +
        blockNav +
      '</div>' +
      '<div class="bento">' +
        '<div class="bento-row">' + card1 + card2 + '</div>' +
        '<div class="bento-row">' + card3 + card4 + '</div>' +
      '</div>' +
      '</div>';

    document.querySelectorAll('.block-nav .bn-item').forEach(function (item) {
      item.addEventListener('click', function (e) {
        e.preventDefault();
        var target = document.getElementById(item.getAttribute('data-target'));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  if (page === 'project') {
    var slug = new URLSearchParams(location.search).get('slug') || 'dancelog';
    Promise.all([
      loadJSON('data/projects.json'),
      loadJSON('data/projects/' + slug + '.json')
    ]).then(function (r) {
      renderNav(r[0].projects, slug);
      renderProject(r[1]);
    }).catch(function (err) {
      document.getElementById('project').innerHTML = '<p>项目加载失败：' + esc(err.message) + '</p>';
    });
  } else {
    Promise.all([
      loadJSON('data/site.json'),
      loadJSON('data/projects.json'),
      loadJSON('data/asc-metrics.json'),
      loadJSON('data/xhs-metrics.json')
    ]).then(function (r) {
      renderNav(r[1].projects);
      renderHome(r[0], r[1], r[2], r[3]);
    }).catch(function (err) {
      document.getElementById('content').innerHTML = '<p style="padding:40px;">数据加载失败：' + esc(err.message) + '</p>';
    });
  }
})();
