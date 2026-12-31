(function () {
  'use strict';

  var STATUS_ORDER = [
    { key: 'live', label: 'App Store 已上线' },
    { key: 'demo', label: '内部工具 / 评测 Demo' },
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
    var html = '<div class="nav-current">数据总览</div>';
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

  function renderHome(site, idx, asc) {
    document.title = site.name + ' · 作品集';

    var pos =
      '<div class="positioning">' +
        '<div class="name">' + esc(site.name) + '</div>' +
        '<div class="title">' + esc(site.title) + '</div>' +
        '<div class="tagline">' + rich(site.tagline) + '</div>' +
        '<div class="boundary">' + esc(site.boundary) + '</div>' +
      '</div>';

    var buckets = '<div class="buckets">' + STATUS_ORDER.map(function (s) {
      var n = idx.projects.filter(function (p) { return p.status === s.key; }).length;
      return '<div class="bucket"><span class="bucket-name">' + s.label + '</span> <span class="bucket-count">' + n + '</span></div>';
    }).join('') + '</div>';

    var matrix = '<div class="matrix-wrap"><div class="section-title">项目矩阵</div>' +
      '<table class="matrix"><thead><tr><th>项目</th><th>验证假设</th><th>动作 / 版本</th><th>关键结果</th></tr></thead><tbody>';
    idx.projects.forEach(function (p) {
      matrix += '<tr>' +
        '<td class="name"><a href="project.html?slug=' + encodeURIComponent(p.slug) + '">' + esc(p.name) + '</a></td>' +
        '<td class="hypothesis">' + esc(p.hypothesis) + '</td>' +
        '<td class="version">' + esc(p.version) + '</td>' +
        '<td class="result">' + esc(p.result) + '</td>' +
        '</tr>';
    });
    matrix += '</tbody></table></div>';

    var t = asc.totals || {};
    var board = '<div class="board">' +
      '<div class="board-title">App Store 数据</div>' +
      '<p class="board-note">个人冷启动验证集 · 小样本仅作方向信号 · 近 ' + (asc.windowDays || 90) + ' 天</p>' +
      '<div class="kpi-row">' +
        kpi(asc.liveAppCount, '在架 App') +
        kpi(t.downloadsWindow, '累计下载') +
        kpi(t.impressionsWindow, '累计曝光') +
        kpi('—', '转化率（见项目页）') +
      '</div>' +
      '<div class="chart-wrap" id="asc-chart"></div>' +
    '</div>';

    document.getElementById('content').innerHTML = pos + buckets + matrix + board;
    if (asc.daily && asc.daily.dates && asc.daily.dates.length) {
      ChartLib.drawChart(document.getElementById('asc-chart'), asc.daily, { cumulative: true, colors: ['#1670b7', '#536273'] });
    }
  }

  function blockTitle(num, title) {
    return '<div class="block-title"><span class="num">' + num + '</span>' + title + '</div>';
  }

  function renderProject(p) {
    document.title = p.name;

    var badge = '<span class="badge ' + esc(p.status) + '">' + esc(STATUS_LABEL[p.status] || p.status) + '</span>';

    var pain = '<div class="block">' + blockTitle(1, '痛点与边界') +
      '<div class="pain-fields">' +
        '<div class="pf"><div class="pf-label">目标用户</div><div class="pf-text">' + esc(p.pain.users) + '</div></div>' +
        '<div class="pf"><div class="pf-label">核心场景</div><div class="pf-text">' + esc(p.pain.scenario) + '</div></div>' +
        '<div class="pf"><div class="pf-label">明确不做</div><div class="pf-text">' + esc(p.pain.nonGoals) + '</div></div>' +
      '</div></div>';

    var ai = '<div class="block">' + blockTitle(2, 'AI-native 架构') +
      '<div class="ainative-fields">' +
        '<div class="af"><span class="af-label">技术栈</span>' + esc(p.aiNative.stack) + '</div>' +
        '<div class="af"><span class="af-label">确定性 vs 概率</span>' + esc(p.aiNative.boundary) + '</div>' +
        '<div class="af"><span class="af-label">为什么不用纯 Prompt</span>' + esc(p.aiNative.whyNotPrompt) + '</div>' +
      '</div></div>';

    var ver = '<div class="block">' + blockTitle(3, '版本迭代轨迹') +
      '<div class="version-list">' + p.versions.map(function (v) {
        return '<div class="version-item"><div class="v-tag">' + esc(v.version) + '</div><div class="v-change">' + esc(v.change) + '</div><div class="v-reason">' + esc(v.reason) + '</div></div>';
      }).join('') + '</div></div>';

    var dat = '<div class="block">' + blockTitle(4, '真实数据与归因') +
      '<div class="metric-row">' + p.data.metrics.map(function (m) {
        return '<div class="m"><div class="v">' + esc(m.value) + '</div><div class="l">' + esc(m.label) + '</div></div>';
      }).join('') + '</div>' +
      '<div class="limitation">' + esc(p.data.limitation) + '</div></div>';

    var next = '<div class="block">' + blockTitle(5, '下一步决策') +
      '<div class="nextstep">' + esc(p.nextStep) + '</div></div>';

    var evidence = (p.evidence && p.evidence.length) ?
      '<div class="evidence">' + p.evidence.map(function (e) {
        return '<a href="' + esc(e.url) + '"' + (e.external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(e.label) + ' ↗</a>';
      }).join('') + '</div>' : '';

    var shots = (p.screenshots && p.screenshots.length) ?
      '<div class="screenshots">' + p.screenshots.map(function (s) {
        return '<figure><img src="' + esc(s.src) + '" alt="' + esc(s.alt) + '" loading="lazy"><figcaption>' + esc(s.caption) + '</figcaption></figure>';
      }).join('') + '</div>' : '';

    document.getElementById('project').innerHTML =
      '<div class="project-hero">' +
        '<div class="crumbs">← <a href="index.html">返回首页</a></div>' +
        '<div class="name-row"><span class="name">' + esc(p.name) + '</span>' + badge + '</div>' +
        '<div class="headline">' + rich(p.headline) + '</div>' +
      '</div>' +
      pain + ai + ver + dat + next + evidence + shots;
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
      loadJSON('data/asc-metrics.json')
    ]).then(function (r) {
      renderNav(r[1].projects);
      renderHome(r[0], r[1], r[2]);
    }).catch(function (err) {
      document.getElementById('content').innerHTML = '<p style="padding:40px;">数据加载失败：' + esc(err.message) + '</p>';
    });
  }
})();
