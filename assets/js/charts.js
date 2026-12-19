/* نمودارهای SVG بدون کتابخانه — مقیاس‌ها دقیق‌اند، افکت فقط تزئینی است */
(function (global) {
  "use strict";
  const CCC = (global.CCC = global.CCC || {});
  const E = () => CCC.engine;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const uid = (() => { let i = 0; return () => "g" + ++i; })();

  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
    return step * p;
  }

  function sparkline(values, opts) {
    const o = Object.assign({ w: 120, h: 34, stroke: "#C6A15B", fill: true }, opts || {});
    const v = (values || []).filter((x) => typeof x === "number");
    if (v.length < 2) return '<span class="muted small">داده کافی نیست</span>';
    const min = Math.min(...v), max = Math.max(...v);
    const span = max - min || 1;
    const pts = v.map((x, i) => [(i / (v.length - 1)) * o.w, o.h - 3 - ((x - min) / span) * (o.h - 6)]);
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const id = uid();
    const area = d + " L" + o.w + " " + o.h + " L0 " + o.h + " Z";
    return '<svg viewBox="0 0 ' + o.w + " " + o.h + '" width="' + o.w + '" height="' + o.h + '" role="img" aria-label="روند" style="overflow:visible">' +
      (o.fill ? '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + o.stroke + '" stop-opacity=".28"/><stop offset="1" stop-color="' + o.stroke + '" stop-opacity="0"/></linearGradient></defs><path d="' + area + '" fill="url(#' + id + ')"/>' : "") +
      '<path d="' + d + '" fill="none" stroke="' + o.stroke + '" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  }

  function lineChart(values, labels, opts) {
    const o = Object.assign({ w: 720, h: 240, stroke: "#C6A15B", unit: "" }, opts || {});
    const v = values || [];
    if (v.length < 2) return '<div class="empty">برای این بازه دادهٔ کافی نیست</div>';
    const pad = { t: 14, r: 10, b: 26, l: 54 };
    const iw = o.w - pad.l - pad.r, ih = o.h - pad.t - pad.b;
    const max = niceMax(Math.max(...v));
    const min = o.zero === false ? Math.min(...v) : 0;
    const span = max - min || 1;
    const X = (i) => pad.l + (i / (v.length - 1)) * iw;
    const Y = (x) => pad.t + ih - ((x - min) / span) * ih;
    const d = v.map((x, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(x).toFixed(1)).join(" ");
    const id = uid();
    const ticks = 4;
    let grid = "";
    for (let i = 0; i <= ticks; i++) {
      const y = pad.t + (ih / ticks) * i;
      const val = max - ((max - min) / ticks) * i;
      grid += '<line x1="' + pad.l + '" y1="' + y + '" x2="' + (o.w - pad.r) + '" y2="' + y + '" stroke="#2B2B33" stroke-width="1"/>' +
        '<text x="' + (pad.l - 8) + '" y="' + (y + 4) + '" fill="#74747E" font-size="10" text-anchor="end">' + esc(E().compact(val)) + "</text>";
    }
    let xl = "";
    const step = Math.max(1, Math.floor(v.length / 6));
    for (let i = 0; i < v.length; i += step) {
      xl += '<text x="' + X(i) + '" y="' + (o.h - 8) + '" fill="#74747E" font-size="10" text-anchor="middle">' + esc((labels || [])[i] || "") + "</text>";
    }
    const last = v[v.length - 1];
    return '<svg viewBox="0 0 ' + o.w + " " + o.h + '" width="100%" height="' + o.h + '" role="img" aria-label="نمودار خطی ' + esc(o.unit) + '">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + o.stroke + '" stop-opacity=".22"/><stop offset="1" stop-color="' + o.stroke + '" stop-opacity="0"/></linearGradient></defs>' +
      grid +
      '<path d="' + d + " L" + X(v.length - 1) + " " + (pad.t + ih) + " L" + pad.l + " " + (pad.t + ih) + ' Z" fill="url(#' + id + ')"/>' +
      '<path d="' + d + '" fill="none" stroke="' + o.stroke + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<circle cx="' + X(v.length - 1) + '" cy="' + Y(last) + '" r="3.4" fill="' + o.stroke + '"/>' +
      xl + "</svg>";
  }

  function bars(values, labels, opts) {
    const o = Object.assign({ h: 220, unit: "", color: "#C6A15B" }, opts || {});
    const v = values || [];
    if (!v.length) return '<div class="empty">داده‌ای نیست</div>';
    const max = niceMax(Math.max(...v));
    const id = uid();
    const bw = 100 / v.length;
    let s = '<div style="position:relative">' +
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="' + o.h + '" role="img" aria-label="نمودار ستونی ' + esc(o.unit) + '" style="display:block">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="' + o.color + '" stop-opacity=".55"/><stop offset=".45" stop-color="' + o.color + '" stop-opacity=".95"/><stop offset="1" stop-color="' + o.color + '" stop-opacity=".45"/></linearGradient></defs>';
    v.forEach((x, i) => {
      const hgt = (x / max) * 88;
      const x0 = i * bw + bw * 0.22;
      const w = bw * 0.56;
      s += '<rect x="' + x0.toFixed(2) + '" y="' + (90 - hgt).toFixed(2) + '" width="' + w.toFixed(2) + '" height="' + Math.max(0.6, hgt).toFixed(2) + '" rx="1.1" fill="url(#' + id + ')"/>';
      s += '<rect x="' + (x0 + w * 0.34).toFixed(2) + '" y="' + (90 - hgt).toFixed(2) + '" width="' + (w * 0.12).toFixed(2) + '" height="' + Math.max(0.6, hgt).toFixed(2) + '" fill="#fff" opacity=".07"/>';
    });
    s += '<line x1="0" y1="90" x2="100" y2="90" stroke="#3A3A44" stroke-width=".4"/></svg>';
    s += '<div style="display:flex;gap:2px;margin-top:6px">' + v.map((x, i) =>
      '<div style="flex:1;text-align:center;font-size:10px;color:#74747E;min-width:0;overflow:hidden">' + esc((labels || [])[i] || "") + "</div>").join("") + "</div>";
    s += '<div class="row small muted" style="justify-content:space-between;margin-top:4px"><span>بیشترین: ' + esc(E().compact(Math.max(...v))) + "</span><span>مقیاس خطی، صفر در پایه</span></div>";
    return s + "</div>";
  }

  function donut(items, opts) {
    const o = Object.assign({ size: 168, thick: 22 }, opts || {});
    const list = (items || []).filter((i) => i.value > 0);
    const total = E().sum(list.map((i) => i.value)) || 1;
    const r = (o.size - o.thick) / 2, c = o.size / 2, circ = 2 * Math.PI * r;
    let off = 0, s = '<svg viewBox="0 0 ' + o.size + " " + o.size + '" width="' + o.size + '" height="' + o.size + '" role="img" aria-label="نمودار حلقه‌ای">' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="#26262E" stroke-width="' + o.thick + '"/>';
    list.forEach((it) => {
      const frac = it.value / total;
      const len = frac * circ;
      s += '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="' + it.color + '" stroke-width="' + o.thick + '"' +
        ' stroke-dasharray="' + len.toFixed(2) + " " + (circ - len).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '"' +
        ' transform="rotate(-90 ' + c + " " + c + ')" stroke-linecap="butt"><title>' + esc(it.label) + ": " + esc(E().pct(frac * 100)) + "</title></circle>";
      off += len;
    });
    s += '<text x="' + c + '" y="' + (c - 2) + '" text-anchor="middle" fill="#F5F5F5" font-size="18" font-weight="700">' + esc(E().compact(total)) + "</text>" +
      '<text x="' + c + '" y="' + (c + 16) + '" text-anchor="middle" fill="#A0A0A8" font-size="10">مجموع</text></svg>';
    const legend = list.map((it) =>
      '<div class="row small" style="justify-content:space-between;gap:8px"><span class="row" style="gap:7px"><b style="width:8px;height:8px;border-radius:2px;background:' + it.color + ';display:inline-block"></b>' + esc(it.label) + "</span><b>" + esc(E().pct((it.value / total) * 100)) + "</b></div>").join("");
    return '<div class="row" style="gap:18px;align-items:center;flex-wrap:wrap"><div>' + s + '</div><div style="flex:1;min-width:140px;display:flex;flex-direction:column;gap:6px">' + legend + "</div></div>";
  }

  function ring(percent, label, sub) {
    const p = E().clamp(percent || 0, 0, 100);
    const size = 120, thick = 11, r = (size - thick) / 2, c = size / 2, circ = 2 * Math.PI * r;
    const len = (p / 100) * circ;
    return '<div style="display:flex;flex-direction:column;align-items:center;gap:4px">' +
      '<svg viewBox="0 0 ' + size + " " + size + '" width="' + size + '" height="' + size + '" role="img" aria-label="' + esc(label + " " + p.toFixed(1) + " درصد") + '">' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="#26262E" stroke-width="' + thick + '"/>' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="' + (p >= 100 ? "#4FA97A" : "#C6A15B") + '" stroke-width="' + thick + '"' +
      ' stroke-dasharray="' + len.toFixed(2) + " " + (circ - len).toFixed(2) + '" stroke-linecap="round" transform="rotate(-90 ' + c + " " + c + ')"/>' +
      '<text x="' + c + '" y="' + (c + 2) + '" text-anchor="middle" fill="#F5F5F5" font-size="20" font-weight="700">' + esc(E().fmt1(p)) + "٪</text>" +
      '<text x="' + c + '" y="' + (c + 20) + '" text-anchor="middle" fill="#A0A0A8" font-size="9.5">' + esc(label) + "</text></svg>" +
      (sub ? '<span class="small muted">' + esc(sub) + "</span>" : "") + "</div>";
  }

  function hbars(items) {
    const list = (items || []).slice();
    if (!list.length) return '<div class="empty">داده‌ای نیست</div>';
    const max = Math.max(...list.map((i) => i.value)) || 1;
    return '<div class="stack" style="gap:9px">' + list.map((it) =>
      '<div><div class="row small" style="justify-content:space-between"><span>' + esc(it.label) + '</span><b style="font-variant-numeric:tabular-nums">' + esc(it.display || E().compact(it.value)) + "</b></div>" +
      '<div class="bar ' + (it.cls || "") + '" style="margin-top:4px"><i style="width:' + ((it.value / max) * 100).toFixed(1) + '%"></i></div></div>').join("") + "</div>";
  }

  function compare(a, b, labels) {
    return hbars([
      { label: labels[0], value: a, display: E().compact(a) },
      { label: labels[1], value: b, display: E().compact(b), cls: "blue" },
    ]);
  }

  CCC.charts = { sparkline, lineChart, bars, donut, ring, hbars, compare, esc };
})(window);
