(function (global) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  function node(name, attrs) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) if (attrs[k] != null && attrs[k] !== undefined) n.setAttribute(k, String(attrs[k]));
    return n;
  }

  function monotonePath(pts) {
    var n = pts.length;
    if (!n) return '';
    var f = function (v) { return v.toFixed(2); };
    if (n === 1) return 'M' + f(pts[0][0]) + ',' + f(pts[0][1]);
    if (n === 2) return 'M' + f(pts[0][0]) + ',' + f(pts[0][1]) + 'L' + f(pts[1][0]) + ',' + f(pts[1][1]);
    var dx = [], slope = [], i;
    for (i = 0; i < n - 1; i++) {
      dx[i] = pts[i + 1][0] - pts[i][0];
      slope[i] = dx[i] === 0 ? 0 : (pts[i + 1][1] - pts[i][1]) / dx[i];
    }
    var m = [slope[0]];
    for (i = 1; i < n - 1; i++) m[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
    m[n - 1] = slope[n - 2];
    for (i = 0; i < n - 1; i++) {
      if (slope[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      var a = m[i] / slope[i], b = m[i + 1] / slope[i], h = Math.hypot(a, b);
      if (h > 3) { m[i] = (3 / h) * a * slope[i]; m[i + 1] = (3 / h) * b * slope[i]; }
    }
    var d = 'M' + f(pts[0][0]) + ',' + f(pts[0][1]);
    for (i = 0; i < n - 1; i++) {
      var lo = Math.min(pts[i][1], pts[i + 1][1]), hi = Math.max(pts[i][1], pts[i + 1][1]);
      var clamp = function (v) { return Math.min(hi, Math.max(lo, v)); };
      var x1 = pts[i][0] + dx[i] / 3, y1 = clamp(pts[i][1] + (m[i] * dx[i]) / 3);
      var x2 = pts[i + 1][0] - dx[i] / 3, y2 = clamp(pts[i + 1][1] - (m[i + 1] * dx[i]) / 3);
      d += 'C' + f(x1) + ',' + f(y1) + ' ' + f(x2) + ',' + f(y2) + ' ' + f(pts[i + 1][0]) + ',' + f(pts[i + 1][1]);
    }
    return d;
  }

  function toCumulative(values) {
    return values.reduce(function (acc, v, i) { acc.push((i ? acc[i - 1] : 0) + v); return acc; }, []);
  }

  function niceTicks(max) {
    var cand = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1500, 2000];
    var target = Math.max(1, max / 5);
    var step = cand[cand.length - 1];
    for (var i = 0; i < cand.length; i++) { if (cand[i] >= target) { step = cand[i]; break; } }
    var ticks = [];
    for (var t = 0; t <= max + step; t += step) ticks.push(t);
    return ticks;
  }

  function drawChart(container, data, opts) {
    opts = opts || {};
    if (!data || !Array.isArray(data.dates) || !data.dates.length || !Array.isArray(data.series)) return;
    var cumulative = opts.cumulative !== false;
    var colors = opts.colors || ['#0A2E5C', '#5E8FBE', '#B4762F', '#D85A30', '#1D9E75'];
    var height = opts.height || 220;

    var series = data.series
      .filter(function (s) { return s && Array.isArray(s.values) && s.values.length; })
      .map(function (s, i) {
        var values = s.values.map(function (v) { return Number(v) || 0; });
        if (cumulative) values = toCumulative(values);
        return { key: s.key, name: s.name || s.key, values: values, color: colors[i % colors.length] };
      });
    if (!series.length) return;

    var N = data.dates.length;
    var maxVal = 0;
    series.forEach(function (s) { s.values.forEach(function (v) { if (v > maxVal) maxVal = v; }); });
    if (maxVal === 0) maxVal = 1;

    var W = container.clientWidth || 680;
    var padL = 40, padR = 12, padT = 12, padB = 26;
    var plotW = W - padL - padR, plotH = height - padT - padB;
    var xAt = function (k) { return padL + (N === 1 ? plotW / 2 : (k / (N - 1)) * plotW); };
    var yAt = function (v) { return padT + plotH - (v / maxVal) * plotH; };

    var svg = node('svg', { width: '100%', height: height, viewBox: '0 0 ' + W + ' ' + height, role: 'img' });

    niceTicks(maxVal).forEach(function (t) {
      var y = yAt(t);
      svg.appendChild(node('line', { x1: padL, y1: y, x2: W - padR, y2: y, stroke: '#E5E7EB', 'stroke-width': 0.5 }));
      var txt = node('text', { x: padL - 6, y: y + 3, 'text-anchor': 'end', 'font-size': 10, fill: '#9CA3AF' });
      txt.textContent = t;
      svg.appendChild(txt);
    });

    var labelCount = Math.min(5, N);
    for (var li = 0; li < labelCount; li++) {
      var idx = labelCount === 1 ? 0 : Math.round((li / (labelCount - 1)) * (N - 1));
      var x = xAt(idx);
      var lt = node('text', { x: x, y: height - 6, 'text-anchor': 'middle', 'font-size': 10, fill: '#9CA3AF' });
      lt.textContent = data.dates[idx] ? data.dates[idx].slice(5) : '';
      svg.appendChild(lt);
    }

    var geom = series.map(function (s) {
      var pts = s.values.map(function (v, k) { return [xAt(k), yAt(v)]; });
      return { s: s, d: monotonePath(pts) };
    });
    var baseY = padT + plotH;
    geom.slice().reverse().forEach(function (g) {
      var areaPath = g.d + 'L' + xAt(N - 1).toFixed(2) + ',' + baseY + 'L' + xAt(0).toFixed(2) + ',' + baseY + 'Z';
      svg.appendChild(node('path', { d: areaPath, fill: g.s.color, opacity: 0.08, stroke: 'none' }));
      svg.appendChild(node('path', { d: g.d, fill: 'none', stroke: g.s.color, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    });

    container.innerHTML = '';
    container.appendChild(svg);

    var legend = document.createElement('div');
    legend.className = 'chart-legend';
    series.forEach(function (s) {
      var item = document.createElement('span');
      item.className = 'chart-legend-item';
      var dot = document.createElement('i');
      dot.style.background = s.color;
      item.appendChild(dot);
      var label = document.createElement('span');
      label.textContent = s.name + ' · ' + s.values[s.values.length - 1];
      item.appendChild(label);
      legend.appendChild(item);
    });
    container.appendChild(legend);
  }

  global.ChartLib = { drawChart: drawChart, monotonePath: monotonePath, toCumulative: toCumulative };
})(window);
