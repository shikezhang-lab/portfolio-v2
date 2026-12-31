(function () {
  'use strict';

  var STATUS_ORDER = [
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

  function rich(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<span class="hl">$1</span>');
  }

  function fmt(v) {
    return (v === undefined || v === null || v === 0 || v === '') ? '—' : v;
  }

  async function loadJSON(url) {
    var r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('加载失败: ' + url);
    return r.json();
  }

  function kpiCards(items) {
    return '<div class="kpi-row">' + items.map(function (k) {
      return '<div class="kpi"><div class="v">' + esc(fmt(k.v)) + '</div><div class="l">' + esc(k.l) + '</div></div>';
    }).join('') + '</div>';
  }

  function renderHome(site, idx, asc, xhs) {
    document.title = site.name + ' · 作品集';

    document.getElementById('hero').innerHTML =
      '<div class="hero-top"><span class="name">' + esc(site.name) + '</span><span class="title">' + esc(site.title) + '</span></div>' +
      '<p class="tagline">' + rich(site.tagline) + '</p>';

    var t = asc.totals || {};
    var ascItems = [
      { v: asc.liveAppCount, l: '在架 App' },
      { v: t.downloadsWindow, l: '下载（' + (asc.windowDays || 90) + ' 天）' },
      { v: t.impressionsWindow, l: '曝光' },
      { v: (t.conversionPct != null ? t.conversionPct + '%' : '—'), l: '转化率' }
    ];
    var xhsItems = [
      { v: xhs.views, l: '曝光量' },
      { v: xhs.impressions, l: '累计曝光量' },
      { v: xhs.readSeconds, l: '阅读时长' },
      { v: xhs.likes, l: '点赞量' }
    ];

    document.getElementById('board').innerHTML =
      '<div class="board-card">' +
        '<div class="board-title">苹果商店数据看板</div>' +
        kpiCards(ascItems) +
        '<div class="chart-wrap" id="asc-chart"></div>' +
      '</div>' +
      '<div class="board-card">' +
        '<div class="board-title">小红书数据看板</div>' +
        kpiCards(xhsItems) +
        '<div class="chart-wrap" id="xhs-chart"></div>' +
        (xhs.updatedAt === '待补充' ? '<p class="board-note">数据待补充 · 从小红书创作服务平台导出后填入</p>' : '') +
      '</div>';

    if (asc.daily && asc.daily.dates && asc.daily.dates.length) {
      ChartLib.drawChart(document.getElementById('asc-chart'), asc.daily, { cumulative: true, colors: ['#0A2E5C', '#5E8FBE', '#B4762F'] });
    }
    if (xhs.daily && xhs.daily.dates && xhs.daily.dates.length) {
      ChartLib.drawChart(document.getElementById('xhs-chart'), xhs.daily, { cumulative: true, colors: ['#D85A30', '#0A2E5C'] });
    }

    var html = '';
    STATUS_ORDER.forEach(function (s) {
      var items = idx.projects.filter(function (p) { return p.status === s.key; });
      if (!items.length) return;
      html += '<div class="group"><div class="group-label">' + s.label + '</div>' +
        '<table class="ptable"><thead><tr><th>项目</th><th>概述</th><th>结果</th></tr></thead><tbody>';
      items.forEach(function (p) {
        html += '<tr>' +
          '<td class="name"><a href="project.html?slug=' + encodeURIComponent(p.slug) + '">' + esc(p.name) + '</a></td>' +
          '<td class="one-liner">' + esc(p.oneLiner) + '</td>' +
          '<td class="result">' + esc(p.result) + '</td>' +
          '</tr>';
      });
      html += '</tbody></table></div>';
    });
    document.getElementById('projects').innerHTML = html;
  }

  function renderProject(p) {
    document.title = p.name;

    var badge = '<span class="badge ' + esc(p.status) + '">' + esc(STATUS_LABEL[p.status] || p.status) + '</span>';

    var kpis = '<div class="big-nums">' + p.kpis.map(function (k) {
      return '<div class="big-num"><div class="v">' + esc(k.value) + '</div><div class="l">' + esc(k.label) + '</div></div>';
    }).join('') + '</div>';

    var how = '<div class="how-list">' + p.how.map(function (h) {
      return '<div class="how-item"><span class="act">' + esc(h.action) + '</span><span class="arrow">→</span><span class="res">' + esc(h.result) + '</span></div>';
    }).join('') + '</div>';

    var evidence = (p.evidence && p.evidence.length) ?
      '<div class="evidence">' + p.evidence.map(function (e) {
        return '<a href="' + esc(e.url) + '"' + (e.external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(e.label) + ' ↗</a>';
      }).join('') + '</div>' : '';

    var shots = (p.screenshots && p.screenshots.length) ?
      '<div class="screenshots">' + p.screenshots.map(function (s) {
        return '<figure><img src="' + esc(s.src) + '" alt="' + esc(s.alt) + '" loading="lazy"><figcaption>' + esc(s.caption) + '</figcaption></figure>';
      }).join('') + '</div>' : '';

    var appendix = (p.appendix && p.appendix.length) ?
      '<details class="appendix"><summary>附录 · 技术细节 / 完整证据</summary>' +
      p.appendix.map(function (a) {
        return '<div class="apx-item"><h4>' + esc(a.title) + '</h4><p>' + esc(a.text) + '</p></div>';
      }).join('') + '</details>' : '';

    document.getElementById('project').innerHTML =
      '<div class="project-hero">' +
        '<div class="crumbs">← <a href="index.html">返回首页</a></div>' +
        '<div class="name-row"><span class="name">' + esc(p.name) + '</span>' + badge + '</div>' +
        '<p class="headline">' + rich(p.headline) + '</p>' +
        kpis +
      '</div>' +
      '<div class="section"><div class="sec-title">▍ 为什么做 · 痛点</div><div class="sec-body">' + esc(p.why) + '</div></div>' +
      '<div class="section"><div class="sec-title">▍ 怎么做</div>' + how + '</div>' +
      '<div class="section"><div class="result-box"><div class="sec-title">▍ 结果</div><div class="result-text">' + rich(p.result) + '</div>' + evidence + shots + '</div></div>' +
      appendix;
  }

  if (page === 'project') {
    var slug = new URLSearchParams(location.search).get('slug') || 'dancelog';
    loadJSON('data/projects/' + slug + '.json').then(renderProject).catch(function (err) {
      document.getElementById('project').innerHTML = '<p>项目加载失败：' + esc(err.message) + '</p>';
    });
  } else {
    Promise.all([
      loadJSON('data/site.json'),
      loadJSON('data/projects.json'),
      loadJSON('data/asc-metrics.json'),
      loadJSON('data/xhs-metrics.json')
    ]).then(function (r) { renderHome(r[0], r[1], r[2], r[3]); })
      .catch(function (err) {
        document.body.innerHTML = '<p style="padding:40px;">数据加载失败：' + esc(err.message) + '</p>';
      });
  }
})();
