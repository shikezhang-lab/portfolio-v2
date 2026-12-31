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

  async function loadJSON(url) {
    var r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('加载失败: ' + url);
    return r.json();
  }

  function renderHome(site, idx) {
    document.title = site.name + ' · 作品集';

    var m = site.appMetrics;
    var nums = [
      { v: m.liveApps, l: '上架 App' },
      { v: m.downloads, l: m.window + '下载' },
      { v: m.conversion, l: '转化率' },
      { v: String(idx.projects.length), l: '项目' }
    ];

    document.getElementById('hero').innerHTML =
      '<div class="name">' + esc(site.name) + '</div>' +
      '<div class="title">' + esc(site.title) + '</div>' +
      '<p class="tagline">' + rich(site.tagline) + '</p>' +
      '<div class="big-nums">' + nums.map(function (n) {
        return '<div class="big-num"><div class="v">' + esc(n.v) + '</div><div class="l">' + esc(n.l) + '</div></div>';
      }).join('') + '</div>' +
      '<div class="tags">' + site.abilities.map(function (a) {
        return '<span class="tag">' + esc(a) + '</span>';
      }).join('') + '</div>';

    var html = '';
    STATUS_ORDER.forEach(function (s) {
      var items = idx.projects.filter(function (p) { return p.status === s.key; });
      if (!items.length) return;
      html += '<div class="group"><div class="group-label">' + s.label + '</div>';
      items.forEach(function (p) {
        html += '<a class="project-card" href="project.html?slug=' + encodeURIComponent(p.slug) + '">' +
          '<div class="left"><div class="name">' + esc(p.name) + '</div><div class="one-liner">' + esc(p.oneLiner) + '</div></div>' +
          '<div class="metric"><div class="v">' + esc(p.metric.value) + '</div><div class="l">' + esc(p.metric.label) + '</div></div>' +
          '</a>';
      });
      html += '</div>';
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
    Promise.all([loadJSON('data/site.json'), loadJSON('data/projects.json')])
      .then(function (r) { renderHome(r[0], r[1]); })
      .catch(function (err) {
        document.body.innerHTML = '<p style="padding:40px;">数据加载失败：' + esc(err.message) + '</p>';
      });
  }
})();
