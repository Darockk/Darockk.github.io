/* Shared site code: theme, navigation, progress, canvas charts, widgets, publications. Exposes window.PS.
   No dependencies. Study guides load course.js, then math.js, then this file. Other pages need only this file. */
(function () {
  'use strict';

  /* ================= course (optional) ================= */
  var COURSE = window.COURSE || null, MODULES = COURSE ? COURSE.modules : [], ID = COURSE ? COURSE.courseId : null;
  if (COURSE && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(ID || '')) {
    console.error('course.js needs a courseId such as "la2" (lowercase letters, digits, hyphens). Progress will not be saved.');
    ID = null;
  }

  /* ================= safe storage (memory first, localStorage when allowed) ================= */
  var memory = {};
  var store = {
    get: function (k) {
      if (!k) return null;
      try { var v = window.localStorage.getItem(k); if (v !== null) return v; } catch (e) { /* blocked: use memory */ }
      return Object.prototype.hasOwnProperty.call(memory, k) ? memory[k] : null;
    },
    set: function (k, v) {
      if (!k) return;
      memory[k] = v;
      try { window.localStorage.setItem(k, v); } catch (e) { /* blocked: memory only */ }
    }
  };
  var root = document.documentElement;
  /* the theme belongs to the whole site; progress and sidebar state belong to one course */
  var KEY_THEME = 'site-theme', OLD_THEME = 'ps1-theme', KEY_DONE = ID ? ID + '-done' : null, KEY_TOC = ID ? ID + '-toc' : null;

  /* theme is applied immediately so the page never flashes the wrong colours */
  var theme = store.get(KEY_THEME) || store.get(OLD_THEME);
  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  root.setAttribute('data-theme', theme);

  function readDone(key) {
    try { var o = JSON.parse(store.get(key || KEY_DONE) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  function topicKey(n, id) { return 'm' + n + ':' + id; }
  function countDone(m) {
    var d = readDone();
    return m.topics.filter(function (t) { return d[topicKey(m.n, t[0])]; }).length;
  }

  /* ================= canvas helpers ================= */
  var renderers = [];
  function colors() {
    var cs = getComputedStyle(root), c = {};
    ['ink', 'muted', 'border', 'axis', 'card', 'blue', 'teal', 'amber', 'sunk'].forEach(function (k) {
      c[k] = cs.getPropertyValue('--' + k).trim();
    });
    return c;
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  /* o = { height: number | fn(width), label: string, draw: fn(ctx, w, h, colors) } */
  function canvas(host, o) {
    var box = el('div', 'cv'), cv = el('canvas'), last = 0;
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', o.label);
    box.appendChild(cv); host.appendChild(box);
    var api = { el: cv, box: box, w: 0, h: 0, redraw: render };
    function render() {
      var w = Math.max(240, Math.floor(box.clientWidth || 640));
      var h = typeof o.height === 'function' ? o.height(w) : o.height;
      var dpr = Math.max(1, window.devicePixelRatio || 1);
      last = w; api.w = w; api.h = h;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      var ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.font = '12.5px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
      o.draw(ctx, w, h, colors());
    }
    renderers.push(render);
    if (window.ResizeObserver) {
      new ResizeObserver(function () { if (Math.floor(box.clientWidth) !== last && box.clientWidth) render(); }).observe(box);
    } else window.addEventListener('resize', render);
    return api;
  }
  function redrawAll() { renderers.forEach(function (r) { r(); }); }

  function ticks(lo, hi, count) {
    var raw = (hi - lo) / Math.max(1, count), mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10 + 1e-9)), f = raw / mag;
    var step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag, out = [];
    for (var i = Math.ceil(lo / step - 1e-9); i * step <= hi + step * 1e-9; i++) out.push(+(i * step).toPrecision(12));
    return out;
  }
  /* o = { x:[lo,hi], y:[lo,hi], xlabel, ylabel, box:{l,r,t,b} margins, xticks, yticks, xfmt, yfmt } */
  function plot(ctx, w, h, c, o) {
    var m = o.box || {}, L = m.l === undefined ? 54 : m.l, R = w - (m.r === undefined ? 14 : m.r);
    var T = m.t === undefined ? 24 : m.t, B = h - (m.b === undefined ? 42 : m.b);
    var x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1];
    var p = { L: L, R: R, T: T, B: B };
    p.X = function (v) { return L + (v - x0) / (x1 - x0) * (R - L); };
    p.Y = function (v) { return B - (v - y0) / (y1 - y0) * (B - T); };
    p.invX = function (px) { return x0 + (px - L) / (R - L) * (x1 - x0); };
    p.text = function (s, x, y, color, align, weight) {
      ctx.save(); ctx.fillStyle = color || c.ink; ctx.textAlign = align || 'center';
      if (weight) ctx.font = weight + ' ' + ctx.font;
      ctx.fillText(s, x, y); ctx.restore();
    };
    p.line = function (xa, ya, xb, yb, color, width, dash) {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width || 1; ctx.setLineDash(dash || []);
      ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xb, yb); ctx.stroke(); ctx.restore();
    };
    p.clip = function (fn) { ctx.save(); ctx.beginPath(); ctx.rect(L, T - 2, R - L, B - T + 3); ctx.clip(); fn(); ctx.restore(); };
    function trace(f, a, b) {
      var n = Math.max(2, Math.ceil((p.X(b) - p.X(a)) * 1.5));
      for (var i = 0; i <= n; i++) {
        var v = a + (b - a) * i / n, y = Math.min(f(v), y1 + (y1 - y0) * 5);
        ctx.lineTo(p.X(v), p.Y(y));
      }
    }
    p.curve = function (f, color, dash, a, b, width) {
      p.clip(function () {
        ctx.strokeStyle = color; ctx.lineWidth = width || 2; ctx.setLineDash(dash || []); ctx.lineJoin = 'round';
        ctx.beginPath(); trace(f, a === undefined ? x0 : a, b === undefined ? x1 : b); ctx.stroke();
      });
    };
    p.area = function (f, a, b, color, alpha) {
      a = Math.max(a, x0); b = Math.min(b, x1);
      if (!(b > a)) return;
      p.clip(function () {
        ctx.fillStyle = color; ctx.globalAlpha = alpha === undefined ? 0.3 : alpha;
        ctx.beginPath(); ctx.moveTo(p.X(a), p.Y(0)); trace(f, a, b); ctx.lineTo(p.X(b), p.Y(0)); ctx.closePath(); ctx.fill();
      });
    };
    p.bar = function (x, hgt, wpx, color, alpha) {
      var yy = p.Y(hgt), hh = B - yy, r = Math.min(4, wpx / 2, hh);
      if (hh <= 0) return;
      ctx.save(); ctx.fillStyle = color; ctx.globalAlpha = alpha === undefined ? 1 : alpha;
      var l = p.X(x) - wpx / 2;
      ctx.beginPath(); ctx.moveTo(l, B); ctx.lineTo(l, yy + r); ctx.arcTo(l, yy, l + r, yy, r); ctx.lineTo(l + wpx - r, yy);
      ctx.arcTo(l + wpx, yy, l + wpx, yy + r, r); ctx.lineTo(l + wpx, B); ctx.closePath(); ctx.fill(); ctx.restore();
    };
    p.dot = function (x, y, r, color) {
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = c.card; ctx.stroke(); ctx.restore();
    };
    p.vline = function (v, color, label, row, dash) {
      if (v < x0 || v > x1) return;
      var x = p.X(v), y = T - 8 + (row || 0) * 15;
      p.line(x, y + 4, x, B, color, 1.6, dash);
      if (label) {
        var half = ctx.measureText(label).width / 2;
        p.text(label, Math.min(Math.max(x, half + 2), w - half - 2), y, c.ink, 'center');
      }
    };
    /* frame, grid, ticks and axis titles */
    var xt = o.xticks || ticks(x0, x1, Math.max(3, Math.floor((R - L) / 70)));
    var yt = o.yticks || ticks(y0, y1, Math.max(2, Math.floor((B - T) / 42)));
    var plain = function (v) { return String(v).replace('-', '−'); };
    yt.forEach(function (v) {
      p.line(L, p.Y(v), R, p.Y(v), c.border, 1);
      p.text((o.yfmt || plain)(v), L - 7, p.Y(v) + 4, c.muted, 'right');
    });
    xt.forEach(function (v) {
      p.line(p.X(v), B, p.X(v), B + 5, c.axis, 1);
      p.text((o.xfmt || plain)(v), p.X(v), B + 18, c.muted);
    });
    p.line(L, B, R, B, c.axis, 1.3);
    if (o.xlabel) p.text(o.xlabel, (L + R) / 2, B + 36, c.ink);
    if (o.ylabel) { ctx.save(); ctx.translate(13, (T + B) / 2); ctx.rotate(-Math.PI / 2); p.text(o.ylabel, 0, 0, c.ink); ctx.restore(); }
    return p;
  }

  /* pointer dragging: pick(x, y) returns a handle or null; move(handle, x, y) */
  function drag(cv, pick, move) {
    var active = null, node = cv.el;
    function pos(e) { var r = node.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    node.style.touchAction = 'pan-y';
    node.addEventListener('pointerdown', function (e) {
      var q = pos(e); active = pick(q[0], q[1]);
      if (active !== null) { node.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    node.addEventListener('pointermove', function (e) {
      var q = pos(e);
      if (active !== null) move(active, q[0], q[1]);
      else node.style.cursor = pick(q[0], q[1]) !== null ? 'grab' : '';
    });
    ['pointerup', 'pointercancel'].forEach(function (t) { node.addEventListener(t, function () { active = null; }); });
  }
  /* hover read-out: fn(x, y) returns text or null */
  function hover(cv, fn) {
    var tip = el('div', 'tip'); tip.hidden = true; cv.box.appendChild(tip);
    cv.el.addEventListener('pointermove', function (e) {
      var r = cv.el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = fn(x, y);
      tip.hidden = !s;
      if (s) {
        tip.textContent = s;
        tip.style.left = Math.max(0, Math.min(x + 12, cv.w - tip.offsetWidth - 2)) + 'px';
        tip.style.top = Math.max(0, y - 34) + 'px';
      }
    });
    cv.el.addEventListener('pointerleave', function () { tip.hidden = true; });
  }

  /* ================= widget controls ================= */
  function widget(id) {
    var host = document.getElementById(id), ctl = el('div', 'controls'), out;
    host.classList.add('widget'); host.innerHTML = ''; host.appendChild(ctl);
    var w = { host: host, controls: ctl };
    w.canvas = function (o) { return canvas(host, o); };
    w.slider = function (o) {
      var lab = el('label', 'ctl'), row = el('span', 'lab', '<span>' + o.label + '</span>'), val = el('output'), inp = el('input');
      inp.type = 'range'; inp.min = o.min; inp.max = o.max; inp.step = o.step; inp.value = o.value;
      row.appendChild(val); lab.appendChild(row); lab.appendChild(inp); ctl.appendChild(lab);
      function show() {
        var s = o.fmt ? o.fmt(+inp.value) : String(+inp.value).replace('-', '−');
        val.textContent = s; inp.setAttribute('aria-valuetext', s);
      }
      inp.addEventListener('input', function () { show(); if (o.on) o.on(+inp.value); });
      show();
      return { get: function () { return +inp.value; }, set: function (v) { inp.value = v; show(); }, row: lab, input: inp, show: show };
    };
    w.tabs = function (o) {
      var box = el('div', 'tabs'), set = el('span', 'set'), cur = o.value, bs = {};
      box.setAttribute('role', 'group'); box.setAttribute('aria-label', o.label);
      box.appendChild(el('span', 'lab', o.label));
      function mark() { Object.keys(bs).forEach(function (k) { bs[k].setAttribute('aria-pressed', String(k === String(cur))); }); }
      o.options.forEach(function (q) {
        var b = el('button', '', q[1]); b.type = 'button'; bs[q[0]] = b;
        b.addEventListener('click', function () { cur = q[0]; mark(); if (o.on) o.on(cur); });
        set.appendChild(b);
      });
      box.appendChild(set); ctl.appendChild(box); mark();
      return { get: function () { return cur; }, set: function (v) { cur = v; mark(); }, buttons: bs, row: box };
    };
    w.button = function (label, on, primary) {
      var b = el('button', 'btn' + (primary ? ' primary' : ''), label); b.type = 'button';
      b.addEventListener('click', on); ctl.appendChild(b); return b;
    };
    w.legend = function (items) {
      var c = el('div', 'legend');
      items.forEach(function (q) { c.appendChild(el('span', '', '<i style="background:var(--' + q[0] + ')"></i>' + q[1])); });
      host.appendChild(c); return c;
    };
    /* items: [label, value, tone?] */
    w.readout = function (items) {
      if (!out) { out = el('div', 'readout'); out.setAttribute('aria-live', 'polite'); host.appendChild(out); }
      out.innerHTML = items.map(function (q) { return '<div>' + q[0] + '<b class="' + (q[2] || '') + '">' + q[1] + '</b></div>'; }).join('');
    };
    return w;
  }

  /* ================= page chrome ================= */
  function updateProgress() {
    var d = readDone(), total = 0, done = 0;
    MODULES.forEach(function (m) {
      var k = countDone(m); total += m.topics.length; done += k;
      document.querySelectorAll('[data-count="' + m.n + '"]').forEach(function (e) { e.textContent = k + '/' + m.topics.length; });
      document.querySelectorAll('[data-node="' + m.n + '"]').forEach(function (e) {
        e.classList.toggle(e.tagName.toLowerCase() === 'text' ? 'on-done' : 'is-done', k === m.topics.length);
      });
    });
    document.querySelectorAll('[data-topic]').forEach(function (e) {
      var on = !!d[e.getAttribute('data-topic')];
      if (e.tagName === 'INPUT') e.checked = on; else e.classList.toggle('is-done', on);
    });
    var t = document.getElementById('overall-text'), b = document.getElementById('overall-bar');
    if (t) t.textContent = done + ' of ' + total + ' topics complete (' + Math.round(100 * done / total) + '%)';
    /* any page: data-progress="courseId" data-total="31", optionally data-part="m1" for one module; data-meter draws the bar */
    function seen(e, id) {
      var part = e.getAttribute('data-part'), n = +e.getAttribute('data-total');
      return [Math.min(n, Object.keys(readDone(id + '-done')).filter(function (k) { return !part || k.indexOf(part + ':') === 0; }).length), n];
    }
    document.querySelectorAll('[data-progress]').forEach(function (e) {
      var q = seen(e, e.getAttribute('data-progress')); e.textContent = q[0] + ' of ' + q[1] + ' topics done';
    });
    document.querySelectorAll('[data-meter]').forEach(function (e) {
      var q = seen(e, e.getAttribute('data-meter')), pc = 100 * q[0] / q[1];
      e.firstElementChild.style.width = pc + '%'; e.setAttribute('aria-valuenow', Math.round(pc));
    });
    if (b) { b.style.width = 100 * done / total + '%'; b.parentNode.setAttribute('aria-valuenow', Math.round(100 * done / total)); }
  }
  function doneBox(key, label) {
    var i = el('input'); i.type = 'checkbox'; i.setAttribute('data-topic', key);
    if (label) i.setAttribute('aria-label', label);
    i.addEventListener('change', function () {
      var d = readDone(); if (i.checked) d[key] = 1; else delete d[key];
      store.set(KEY_DONE, JSON.stringify(d)); updateProgress();
    });
    return i;
  }

  function buildSidebar(cur) {
    var side = document.getElementById('sidebar');
    if (!side) return;
    MODULES.forEach(function (m) {
      var box = el('div', 'toc-module'), a = el('a', '', '<span>' + m.n + '. ' + m.title + '</span><span class="count" data-count="' + m.n + '"></span>');
      a.href = m.file; box.appendChild(a);
      if (m.n === cur) {
        var ul = el('ul', 'toc-list');
        m.topics.forEach(function (t, i) {
          var li = el('li'), l = el('a', '', m.n + '.' + (i + 1) + ' ' + t[1]);
          l.href = '#' + t[0]; li.setAttribute('data-spy', t[0]);
          li.appendChild(doneBox(topicKey(m.n, t[0]), 'Mark complete: ' + t[1])); li.appendChild(l); ul.appendChild(li);
          var head = document.querySelector('#' + t[0] + ' .topic-head');
          if (head) { var lab = el('label', 'done'); lab.appendChild(doneBox(topicKey(m.n, t[0]))); lab.appendChild(document.createTextNode('Done')); head.appendChild(lab); }
        });
        document.querySelectorAll('.extra[id]').forEach(function (s) {
          var li = el('li', '', '<span class="noc"></span>'), l = el('a'); li.setAttribute('data-spy', s.id);
          l.href = '#' + s.id; l.textContent = s.querySelector('h2').textContent; li.appendChild(l); ul.appendChild(li);
        });
        box.appendChild(ul);
      }
      side.appendChild(box);
    });
    side.addEventListener('click', function (e) { if (e.target.closest('a')) root.classList.remove('toc-open'); });
  }

  /* ================= publications ================= */
  /* clipboard API where allowed, hidden textarea elsewhere (some file:// pages) */
  function copyText(text) {
    function legacy() {
      var t = el('textarea'), ok = false; t.value = text; t.setAttribute('readonly', ''); t.className = 'offscreen';
      document.body.appendChild(t); t.select();
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(t); return ok;
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, legacy);
    }
    return Promise.resolve(legacy());
  }
  function initPublications() {
    document.querySelectorAll('.pub .bib').forEach(function (d) {
      var b = el('button', 'btn', 'Copy BibTeX'); b.type = 'button'; b.setAttribute('aria-live', 'polite');
      b.addEventListener('click', function () {
        copyText(d.querySelector('pre').textContent.trim() + '\n').then(function (ok) {
          b.textContent = ok ? 'Copied' : 'Select and copy below'; if (!ok) d.open = true;
          setTimeout(function () { b.textContent = 'Copy BibTeX'; }, 2000);
        });
      });
      d.parentNode.insertBefore(b, d);
    });
    var host = document.getElementById('pub-filters'), list = document.getElementById('pub-list');
    if (!host || !list) return;
    var items = [].slice.call(list.querySelectorAll('.pub')), w = widget('pub-filters'), pick = { year: 'all', type: 'all' };
    host.classList.remove('widget');
    var count = el('p', 'pub-count'); count.setAttribute('aria-live', 'polite');
    function show() {
      var n = 0;
      items.forEach(function (p) {
        var on = ['year', 'type'].every(function (k) { return pick[k] === 'all' || p.getAttribute('data-' + k) === pick[k]; });
        p.hidden = !on; if (on) n += 1;
      });
      count.textContent = n ? 'Showing ' + n + ' of ' + items.length : 'Nothing matches both filters. Choose “All” in one of them.';
    }
    ['year', 'type'].forEach(function (k) {
      var seen = {}; items.forEach(function (p) { seen[p.getAttribute('data-' + k)] = 1; });
      var vals = Object.keys(seen).sort().reverse();
      w.tabs({ label: k === 'year' ? 'Year' : 'Type', value: 'all', options: [['all', 'All']].concat(vals.map(function (v) { return [v, v]; })), on: function (v) { pick[k] = v; show(); } });
    });
    host.appendChild(count); show();
  }

  function init() {
    var cur = +(document.body.getAttribute('data-module') || 0);
    buildSidebar(cur);
    initPublications();
    document.querySelectorAll('[data-print]').forEach(function (b) { b.hidden = false; b.addEventListener('click', function () { window.print(); }); });
    updateProgress();

    var tb = document.getElementById('theme-toggle');
    function label() { if (tb) tb.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode'; }
    label();
    if (tb) tb.addEventListener('click', function () {
      theme = theme === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', theme); store.set(KEY_THEME, theme); label(); redrawAll();
    });

    var toc = document.getElementById('toc-toggle'), small = window.matchMedia('(max-width: 1100px)');
    function expanded() {
      if (toc) toc.setAttribute('aria-expanded', String(small.matches ? root.classList.contains('toc-open') : !root.classList.contains('toc-closed')));
    }
    if (toc) {
      if (store.get(KEY_TOC) === 'closed') root.classList.add('toc-closed');
      toc.addEventListener('click', function () {
        if (small.matches) root.classList.toggle('toc-open');
        else store.set(KEY_TOC, root.classList.toggle('toc-closed') ? 'closed' : 'open');
        expanded();
      });
      expanded();
    }
    var scrim = document.querySelector('.scrim');
    if (scrim) scrim.addEventListener('click', function () { root.classList.remove('toc-open'); expanded(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { root.classList.remove('toc-open'); expanded(); } });

    /* scroll-spy and reading progress */
    var bar = document.querySelector('.readbar i'), secs = [].slice.call(document.querySelectorAll('.topic[id], .extra[id]')), queued = false, lastId = null;
    function onScroll() {
      queued = false;
      var max = root.scrollHeight - window.innerHeight, y = window.pageYOffset;
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
      var id = secs.length ? secs[0].id : null;
      secs.forEach(function (s) { if (s.getBoundingClientRect().top <= 140) id = s.id; });
      if (max > 0 && y >= max - 2 && secs.length) id = secs[secs.length - 1].id;
      if (id === lastId) return;
      lastId = id;
      document.querySelectorAll('[data-spy]').forEach(function (li) {
        var on = li.getAttribute('data-spy') === id;
        li.classList.toggle('active', on);
        var a = li.querySelector('a'); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        var side = document.getElementById('sidebar');
        if (on && side.clientHeight) {
          var t = li.offsetTop, b = t + li.offsetHeight;
          if (t < side.scrollTop + 40) side.scrollTop = t - 40;
          else if (b > side.scrollTop + side.clientHeight - 40) side.scrollTop = b - side.clientHeight + 40;
        }
      });
    }
    function queue() { if (!queued) { queued = true; window.requestAnimationFrame(onScroll); } }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    onScroll();

    /* quick checks: button text follows state */
    document.querySelectorAll('details.reveal').forEach(function (d) {
      var s = d.querySelector('summary');
      d.addEventListener('toggle', function () { s.textContent = d.open ? 'Hide answer' : 'Show answer'; });
    });
    /* print: light colours, all answers open; restore afterwards */
    var opened = [];
    window.addEventListener('beforeprint', function () {
      root.setAttribute('data-theme', 'light');
      opened = [].slice.call(document.querySelectorAll('details.reveal:not([open])'));
      opened.forEach(function (d) { d.open = true; });
      redrawAll();
    });
    window.addEventListener('afterprint', function () {
      root.setAttribute('data-theme', theme);
      opened.forEach(function (d) { d.open = false; });
      redrawAll();
    });
    /* progress made in another tab */
    window.addEventListener('storage', updateProgress);
    window.addEventListener('pageshow', updateProgress);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.PS = {
    MODULES: MODULES, courseId: ID, store: store,
    colors: colors, canvas: canvas, plot: plot, ticks: ticks, drag: drag, hover: hover, widget: widget, el: el, redrawAll: redrawAll
  };
  var M = window.PSMath || {};
  Object.keys(M).forEach(function (k) { window.PS[k] = M[k]; });
})();
