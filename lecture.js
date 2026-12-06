// How computers learn: an animated lecture for kids.
// Plain JavaScript, no libraries. Every slide with a picture has a controller with
// an optional enter() and a frame(dt) that redraws its canvas.
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;

// ---------- languages ----------
// I18N.<code> comes from i18n/<code>.js. English first, the others sorted by
// the name they are shown with.
const LANG_KEY = 'eli5-lang';
const LANGS = Object.keys(I18N).sort((a, b) => a === 'en' ? -1 : b === 'en' ? 1 : I18N[a].name.localeCompare(I18N[b].name));
// the English texts of the page are the ones written in index.html
for (const el of $$('[data-i18n]')) if (!(el.dataset.i18n in I18N.en.t)) I18N.en.t[el.dataset.i18n] = el.innerHTML.trim();
for (const el of $$('[data-i18n-aria]')) if (!(el.dataset.i18nAria in I18N.en.t)) I18N.en.t[el.dataset.i18nAria] = el.getAttribute('aria-label');
let lang = 'en';
function t(key, p = {}) {
  const s = I18N[lang].t[key] ?? I18N.en.t[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (m, k) => k in p ? p[k] : m);
}
const sayers = new Set(), langHooks = [];
// fills el with fn() now and again whenever the language changes
function say(el, fn) { el._say = fn; sayers.add(el); el.innerHTML = fn(); }
function setLang(code) {
  if (!I18N[code]) code = 'en';
  lang = code;
  try { localStorage.setItem(LANG_KEY, code); } catch (e) { /* private mode */ }
  document.documentElement.lang = I18N[code].lang;
  for (const el of $$('[data-i18n]')) el.innerHTML = t(el.dataset.i18n);
  for (const el of $$('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
  for (const el of sayers) el.innerHTML = el._say();
  for (const f of langHooks) f();
}
function startLang() {
  let code = null;
  try { code = localStorage.getItem(LANG_KEY); } catch (e) { /* private mode */ }
  if (!I18N[code]) {
    const alias = { bs: 'bhs', hr: 'bhs', sr: 'bhs', sh: 'bhs', cnr: 'bhs' };
    for (const l of navigator.languages || [navigator.language || 'en']) {
      const c = l.toLowerCase().split('-')[0], m = alias[c] || c;
      if (I18N[m]) { code = m; break; }
    }
  }
  return I18N[code] ? code : 'en';
}

// ---------- colours (canvas cannot read light-dark(), so mirror the CSS here) ----------
let P = {};
function palette() {
  const t = document.documentElement.dataset.theme;
  const dark = t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  P = dark ? {
    dark, bg: '#11152a', ink: '#eef0fb', soft: '#a9b0cf', line: '#2c3354', card: '#1a1f38',
    tomato: '#ff7a5c', blue: '#7aa0ff', machine: '#3b63d9', sun: '#ffc23c', grass: '#3fae66',
    grassDeep: '#1f5a37', grassLight: '#7be09b', sky: '#1d2650', fog: 'rgba(26,31,56,', fish1: '#5b8cff', fish0: '#ff6b4a'
  } : {
    dark, bg: '#fffefa', ink: '#1c2340', soft: '#596080', line: '#e3dfd2', card: '#f5f1e6',
    tomato: '#e84a26', blue: '#2457d6', machine: '#2457d6', sun: '#ffb800', grass: '#3a9d5d',
    grassDeep: '#22693b', grassLight: '#8fdca8', sky: '#dfeeff', fog: 'rgba(245,241,230,', fish1: '#2457d6', fish0: '#e84a26'
  };
}

// ---------- drawing helpers ----------
function fit(cv) {
  const r = cv.getBoundingClientRect();
  if (r.width < 20 || r.height < 20) return null;
  const d = Math.min(devicePixelRatio || 1, 2);
  const W = Math.round(r.width * d), H = Math.round(r.height * d);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const c = cv.getContext('2d');
  c.setTransform(d, 0, 0, d, 0, 0);
  c.clearRect(0, 0, r.width, r.height);
  return { c, w: r.width, h: r.height };
}
const ease = t => t < .5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// numbers in the reader's language: 1.5 or 1,5; fixed = always show dec digits
const numFormats = {};
function fmt(n, dec = 1, fixed = false) {
  const key = lang + dec + fixed;
  const f = numFormats[key] || (numFormats[key] = new Intl.NumberFormat(I18N[lang].locale,
    { maximumFractionDigits: dec, minimumFractionDigits: fixed ? dec : 0, useGrouping: false }));
  const s = f.format(Math.abs(n));
  return (n < 0 && /[1-9]/.test(s) ? '−' : '') + s;
}
function T(c, s, x, y, size = 14, color = P.ink, align = 'left', weight = 600, base = 'alphabetic') {
  c.font = `${weight} ${size}px Fredoka, Nunito, sans-serif`;
  c.fillStyle = color; c.textAlign = align; c.textBaseline = base; c.fillText(s, x, y);
}
// like T, but shrinks the text so that it is at most maxW wide (translations differ in length)
function fitT(c, s, x, y, maxW, size = 14, color = P.ink, align = 'left', weight = 600, base = 'alphabetic') {
  c.font = `${weight} ${size}px Fredoka, Nunito, sans-serif`;
  const tw = c.measureText(s).width;
  T(c, s, x, y, tw > maxW ? size * maxW / tw : size, color, align, weight, base);
}
function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function line(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
function dot(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); }

// maps a box on screen to a range of numbers
function frame(box, xr, yr) {
  return {
    box, xr, yr,
    sx: x => box.x + (x - xr[0]) / (xr[1] - xr[0]) * box.w,
    sy: y => box.y + box.h - (y - yr[0]) / (yr[1] - yr[0]) * box.h,
  };
}
function axes(c, F, xs, ys, xl, yl) {
  const { box, xr, yr } = F;
  const xEvery = box.w / ((xr[1] - xr[0]) / xs) < 26 ? 2 : 1;
  c.lineWidth = 1; c.strokeStyle = P.line;
  let i = 0;
  for (let x = xr[0]; x <= xr[1] + 1e-9; x += xs, i++) {
    const px = F.sx(x); line(c, px, box.y, px, box.y + box.h);
    if (i % xEvery === 0) T(c, fmt(x), px, box.y + box.h + 18, 12, P.soft, 'center', 500);
  }
  for (let y = Math.ceil(yr[0] / ys) * ys; y <= yr[1] + 1e-9; y += ys) {
    const py = F.sy(y); line(c, box.x, py, box.x + box.w, py);
    T(c, fmt(y), box.x - 8, py + 4, 12, P.soft, 'right', 500);
  }
  c.strokeStyle = P.ink; c.lineWidth = 2;
  line(c, box.x, box.y + box.h, box.x + box.w, box.y + box.h); line(c, box.x, box.y, box.x, box.y + box.h);
  if (xl) T(c, xl, box.x + box.w, box.y + box.h + 36, 13, P.soft, 'right', 600);
  if (yl) T(c, yl, box.x, box.y - 10, 13, P.soft, 'left', 600);
}
function curvePath(c, F, f, a, b, n = 140) {
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const x = a + (b - a) * i / n, px = F.sx(x), py = F.sy(f(x));
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
}
// the graph of f drawn as a grassy landscape
function land(c, F, f, a, b) {
  const { box } = F;
  curvePath(c, F, f, a, b);
  c.lineTo(F.sx(b), box.y + box.h + 999); c.lineTo(F.sx(a), box.y + box.h + 999); c.closePath();
  const g = c.createLinearGradient(0, box.y, 0, box.y + box.h);
  g.addColorStop(0, P.grass); g.addColorStop(1, P.grassDeep);
  c.fillStyle = g; c.fill();
  curvePath(c, F, f, a, b);
  c.strokeStyle = P.grassLight; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke();
}
// our hero: a ball with eyes. (x, y) is the point it stands on.
function critter(c, x, y, r, color = P.tomato, look = 0) {
  const cy = y - r;
  c.save();
  c.beginPath(); c.ellipse(x, y, r * .9, r * .22, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,.18)'; c.fill();
  dot(c, x, cy, r, color);
  dot(c, x - r * .32, cy - r * .38, r * .3, 'rgba(255,255,255,.35)');
  for (const s of [-1, 1]) {
    dot(c, x + s * r * .34 + look * r * .12, cy - r * .05, r * .24, '#fff');
    dot(c, x + s * r * .34 + look * r * .24, cy - r * .03, r * .12, '#1c2340');
  }
  c.restore();
}
function arrow(c, x1, y1, x2, y2, color, w = 3) {
  const a = Math.atan2(y2 - y1, x2 - x1), hl = 10;
  c.strokeStyle = color; c.fillStyle = color; c.lineWidth = w; c.lineCap = 'round';
  line(c, x1, y1, x2 - Math.cos(a) * hl * .6, y2 - Math.sin(a) * hl * .6);
  c.beginPath(); c.moveTo(x2, y2);
  c.lineTo(x2 - Math.cos(a - .45) * hl, y2 - Math.sin(a - .45) * hl);
  c.lineTo(x2 - Math.cos(a + .45) * hl, y2 - Math.sin(a + .45) * hl); c.closePath(); c.fill();
}

// A walker that hops downhill: x_new = x − stepSize × (difference between the feet)
class Hopper {
  constructor(f, diff, lr, x0, dur = .45) { this.f = f; this.diff = diff; this.lr = lr; this.dur = dur; this.reset(x0); }
  reset(x0) { this.x = this.from = this.to = x0; this.t = 1; this.steps = 0; this.done = false; this.trail = [x0]; }
  next() { this.from = this.x; this.to = this.x - this.lr * this.diff(this.x); this.t = 0; this.steps++; }
  update(dt) {
    if (this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / this.dur);
    if (this.t === 1) { this.x = this.to; this.trail.push(this.x); }
  }
  get moving() { return this.t < 1; }
  pos(F) {
    const ax = F.sx(this.from), ay = F.sy(this.f(this.from)), bx = F.sx(this.to), by = F.sy(this.f(this.to));
    const t = ease(this.t), hop = Math.min(90, 10 + Math.abs(bx - ax) * .4);
    return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t - Math.sin(Math.PI * t) * hop, look: Math.sign(bx - ax) };
  }
}

// ---------- the number machine (slides 2 and 3) ----------
function gear(c, x, y, R, a, col) {
  const n = 9, st = TAU / n;
  c.save(); c.translate(x, y); c.rotate(a); c.beginPath();
  for (let i = 0; i < n; i++) {
    const b = i * st;
    for (const [k, rad] of [[0, R], [.12, R * 1.28], [.42, R * 1.28], [.54, R]]) c.lineTo(Math.cos(b + k * st) * rad, Math.sin(b + k * st) * rad);
  }
  c.closePath(); c.fillStyle = col; c.fill();
  dot(c, 0, 0, R * .35, P.card);
  c.restore();
}
function token(c, x, y, r, n, fill, ink) {
  dot(c, x, y + 3, r, 'rgba(0,0,0,.15)');
  dot(c, x, y, r, fill);
  const s = String(n);
  T(c, s, x, y + 1, r * (s.length > 2 ? .72 : s.length > 1 ? .9 : 1.05), ink, 'center', 600, 'middle');
}
class Machine {
  constructor(cv, label, f) { this.cv = cv; this.label = label; this.f = f; this.q = []; this.job = null; this.last = null; this.spin = 0; this.onOut = null; }
  feed(n) { this.q.push(n); }
  clear() { this.q = []; this.job = null; this.last = null; }
  frame(dt) {
    if (!this.job && this.q.length) { this.job = { n: this.q.shift(), t: 0 }; this.last = null; }
    let j = this.job, busy = false;
    if (j) {
      j.t += dt * 1.15;
      busy = j.t > 1 && j.t < 1.8;
      if (j.t >= 2.8) {
        const o = this.f(j.n); this.last = { n: j.n, o };
        if (this.onOut) this.onOut(j.n, o);
        this.job = j = null;
      }
    }
    this.spin += dt * (busy ? 7 : .8);
    const g = fit(this.cv); if (!g) return;
    const { c, w, h } = g;
    const mw = Math.min(w * .5, 360), mh = Math.min(h * .44, 210), mx = (w - mw) / 2, my = h * .5 - mh / 2;
    const r = Math.min(28, mh * .17, w * .05), belt = my + mh - r - 12;
    const sh = busy ? Math.sin(this.spin * 9) * 2 : 0;
    const xIn = Math.max(r + 8, w * .07), xOut = Math.min(w - r - 8, w * .93);

    // conveyor belt
    c.strokeStyle = P.soft; c.lineWidth = 4; c.setLineDash([10, 8]); c.lineDashOffset = -this.spin * 8;
    line(c, 8, belt + r + 6, w - 8, belt + r + 6); c.setLineDash([]);
    T(c, t('machine.in'), xIn, belt - r - 14, 16, P.soft, 'center');
    T(c, t('machine.out'), xOut, belt - r - 14, 16, P.soft, 'center');

    // numbers travelling (drawn first, so the machine hides them while they are inside)
    if (j && j.t < 1) token(c, xIn + (mx + mw * .3 - xIn) * ease(j.t), belt, r, j.n, P.sun, '#1c2340');
    else if (j && j.t >= 1.8) {
      const t = ease(Math.min(1, j.t - 1.8));
      token(c, mx + mw * .7 + (xOut - mx - mw * .7) * t, belt, r, this.f(j.n), P.tomato, '#fff');
    } else if (this.last) token(c, xOut, belt, r, this.last.o, P.tomato, '#fff');
    if (!j && !this.q.length && this.last) token(c, xIn, belt, r * .8, this.last.n, P.sun, '#1c2340');

    // gears on top
    gear(c, mx + mw * .27, my + sh, mh * .22, this.spin, P.soft);
    gear(c, mx + mw * .7, my - mh * .06 + sh, mh * .16, -this.spin * 1.4, P.soft);
    // body
    rr(c, mx, my + sh, mw, mh, 22); c.fillStyle = P.machine; c.fill();
    rr(c, mx + 6, my + sh + 6, mw - 12, mh * .35, 16); c.fillStyle = 'rgba(255,255,255,.10)'; c.fill();
    // mouths
    c.fillStyle = P.dark ? '#0b0e1f' : '#132a6b';
    rr(c, mx - 4, belt - r - 6 + sh, 16, r * 2 + 12, 6); c.fill();
    rr(c, mx + mw - 12, belt - r - 6 + sh, 16, r * 2 + 12, 6); c.fill();
    // lights
    for (let i = 0; i < 3; i++) dot(c, mx + mw / 2 + (i - 1) * 20, my + 18 + sh, 6,
      busy && Math.floor(this.spin * 1.5 + i) % 3 === 0 ? P.sun : 'rgba(255,255,255,.3)');
    // the rule
    const label = this.label === '?' ? '?' : t(this.label);   // label is a text key
    let fs = Math.min(34, mh * .22);
    c.font = `600 ${fs}px Fredoka, sans-serif`;
    const tw = c.measureText(label).width;
    if (tw > mw - 40) fs *= (mw - 40) / tw;
    T(c, label, w / 2, my + mh * .45 + sh, fs, '#fff', 'center', 600, 'middle');
  }
}

// ---------- slide controllers ----------
const ctl = {};

// 1. Title: the hero hops into the valley, again and again
ctl.start = (() => {
  const cv = $('#cv-start'), f = x => (x - 5) * (x - 5), df = x => 2 * (x - 5);
  const H = new Hopper(f, df, .13, 9.4, .4);
  let side = 1, wait = 0, timer = 0;
  return {
    frame(dt) {
      if (!reduce) {
        H.update(dt);
        if (!H.moving) {
          if (H.done) { wait += dt; if (wait > 1.6) { side = -side; H.reset(side > 0 ? 9.4 : .6); wait = 0; } }
          else if ((timer += dt) > .15) { timer = 0; if (Math.abs(df(H.x)) < .2) H.done = true; else H.next(); }
        }
      } else if (!H.done) { H.reset(5); H.done = true; }
      const g = fit(cv); if (!g) return;
      const { c, w, h } = g;
      const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, P.sky); sky.addColorStop(1, P.card);
      c.fillStyle = sky; c.fillRect(0, 0, w, h);
      dot(c, w * .82, h * .18, Math.min(w, h) * .07, P.sun);
      const F = frame({ x: -10, y: h * .2, w: w + 20, h: h * .72 }, [0, 10], [-1.5, 27]);
      land(c, F, f, 0, 10);
      // flag at the lowest point
      const fx = F.sx(5), fy = F.sy(0);
      c.strokeStyle = P.ink; c.lineWidth = 3; line(c, fx + 26, fy, fx + 26, fy - 56);
      c.beginPath(); c.moveTo(fx + 26, fy - 56); c.lineTo(fx + 60, fy - 47); c.lineTo(fx + 26, fy - 38); c.fillStyle = P.sun; c.fill();
      for (const x of H.trail) dot(c, F.sx(x), F.sy(f(x)) + 2, 3, 'rgba(255,255,255,.7)');
      const p = H.pos(F);
      critter(c, p.x, p.y, Math.min(30, w * .05), P.tomato, p.look);
      if (H.done) fitT(c, t('start.found'), w / 2, h * .12, w - 24, Math.min(28, w * .055), P.ink, 'center');
    }
  };
})();

// 2. Number machine
ctl.machine = (() => {
  const rules = [{ l: 'rule.x2p1', f: x => x * 2 + 1 }, { l: 'rule.p10', f: x => x + 10 }, { l: 'rule.sq', f: x => x * x }];
  const m = new Machine($('#cv-machine'), rules[0].l, rules[0].f);
  const io = $('#m-io'), num = $('#m-num');
  let n = 3, demo = false;
  m.onOut = (a, b) => {
    const li = document.createElement('li'); li.textContent = `${a} → ${b}`;
    io.prepend(li); while (io.children.length > 6) io.lastChild.remove();
  };
  $$('[data-rule]').forEach(b => b.addEventListener('click', () => {
    const r = rules[+b.dataset.rule];
    m.label = r.l; m.f = r.f; m.clear(); io.textContent = '';
    $$('[data-rule]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    m.feed(n);
  }));
  $('#m-minus').addEventListener('click', () => { n = Math.max(0, n - 1); num.textContent = n; });
  $('#m-plus').addEventListener('click', () => { n = Math.min(20, n + 1); num.textContent = n; });
  $('#m-go').addEventListener('click', () => m.feed(n));
  return {
    enter() { if (!demo) { demo = true; [1, 2, 3].forEach(x => m.feed(x)); } },
    frame(dt) { m.frame(dt); }
  };
})();

// 3. Mystery machine
ctl.guess = (() => {
  const pairs = [[1, 1], [2, 4], [3, 7], [5, 13]];
  const m = new Machine($('#cv-guess'), '?', x => x * 3 - 2);
  const opts = { a: { l: 'rule.p3', f: x => x + 3 }, b: { l: 'rule.x3m2', f: x => x * 3 - 2 }, c: { l: 'rule.x2p1', f: x => x * 2 + 1 } };
  let i = 0, idle = .5;
  $$('[data-guess]').forEach(b => b.addEventListener('click', () => {
    const o = opts[b.dataset.guess];
    const win = pairs.every(([a, r]) => o.f(a) === r);
    say($('#g-out'), () => `<table><tr><th>${t('guess.in')}</th><th>${t('guess.gives', { rule: t(o.l) })}</th><th>${t('guess.machine')}</th><th></th></tr>${
      pairs.map(([a, r]) => {
        const g = o.f(a), ok = g === r;
        return `<tr><td>${a}</td><td>${g}</td><td>${r}</td><td class="${ok ? 'ok' : 'bad'}">${t(ok ? 'guess.same' : 'guess.diff')}</td></tr>`;
      }).join('')}</table>`);
    say($('#g-msg'), () => t(win ? 'guess.win' : 'guess.lose'));
    if (win) m.label = 'rule.x3m2';
  }));
  return {
    frame(dt) {
      if (!m.job && !m.q.length && (idle += dt) > 1) { idle = 0; m.feed(pairs[i][0]); i = (i + 1) % pairs.length; }
      m.frame(dt);
    }
  };
})();

// 4. Functions draw pictures
ctl.picture = (() => {
  const cv = $('#cv-picture');
  const modes = [
    { f: x => 2 * x + 1, yr: [0, 22] },
    { f: x => (x - 5) * (x - 5), yr: [0, 26] },
  ];
  let mode = 0, clock = 0;
  $$('[data-plot]').forEach(b => b.addEventListener('click', () => {
    mode = +b.dataset.plot; clock = 0;
    $$('[data-plot]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  }));
  $('#p-again').addEventListener('click', () => { clock = 0; });
  const D = .55, T2 = 11 * D + .8, T3 = T2 + 1.3;
  return {
    enter() { clock = 0; },
    frame(dt) {
      clock += dt; if (reduce && dt) clock = 99;
      const g = fit(cv); if (!g) return;
      const { c, w, h } = g, M = modes[mode];
      const F = frame({ x: 50, y: 70, w: w - 76, h: h - 120 }, [0, 10], M.yr);
      axes(c, F, 1, 5, t('picture.axisX'), t('picture.axisY'));
      if (clock > T3 && mode === 1) {
        c.globalAlpha = Math.min(1, (clock - T3) * 1.5); land(c, F, M.f, 0, 10); c.globalAlpha = 1;
      }
      if (clock > T3) { curvePath(c, F, M.f, 0, 10); c.strokeStyle = P.blue; c.lineWidth = 4; c.stroke(); }
      const fine = Math.floor(clamp((clock - T2) / .012, 0, 100));
      for (let k = 0; k <= fine && clock > T2; k++) dot(c, F.sx(k / 10), F.sy(M.f(k / 10)), 3, P.blue);
      const shown = Math.min(10, Math.floor(clock / D));
      for (let i = 0; i <= shown; i++) {
        const px = F.sx(i), py = F.sy(M.f(i)), pop = clamp((clock - i * D) * 6, 0, 1);
        dot(c, px, py, 7 * pop, P.tomato);
      }
      let msg;
      if (clock < T2) {
        const i = shown, px = F.sx(i), py = F.sy(M.f(i));
        c.setLineDash([5, 5]); c.strokeStyle = P.tomato; c.lineWidth = 2;
        line(c, px, F.box.y + F.box.h, px, py); line(c, F.box.x, py, px, py); c.setLineDash([]);
        msg = t('picture.dot', { x: i, y: M.f(i) });
      } else if (clock < T3) msg = t('picture.many');
      else msg = t(mode === 1 ? 'picture.valley' : 'picture.line');
      fitT(c, msg, w / 2, 34, w - 24, Math.min(24, w * .05), P.ink, 'center');
      if (mode === 1 && clock > T3 + .6) critter(c, F.sx(5), F.sy(0), Math.min(20, w * .04));
    }
  };
})();

// 5. Kick the ball
ctl.kick = (() => {
  const cv = $('#cv-kick'), sl = $('#k-str'), out = $('#k-val'), msg = $('#k-msg');
  let goal = 14, tries = [], shot = null, rest = null, party = 0;
  const showStrength = () => { out.textContent = fmt(+sl.value); };
  sl.addEventListener('input', showStrength); langHooks.push(showStrength);
  say(msg, () => t('kick.start', { goal }));
  $('#k-go').addEventListener('click', () => { if (!shot) shot = { s: +sl.value, land: +sl.value * 2, t: 0 }; });
  $('#k-move').addEventListener('click', () => {
    let g; do g = 8 + Math.floor(Math.random() * 15); while (g === goal);
    goal = g; tries = []; rest = null; shot = null;
    const g2 = goal; say(msg, () => t('kick.moved', { goal: g2 }));
  });
  return {
    frame(dt) {
      if (shot) {
        shot.t += dt / 1.1;
        if (shot.t >= 1) {
          rest = shot.land; const miss = Math.abs(goal - rest);
          tries.push([shot.s, miss]);
          const sh = shot.s, land = rest, gl = goal;
          say(msg, () => miss === 0
            ? t('kick.hit', { s: fmt(sh) })
            : t('kick.miss', { s: fmt(sh), land, goal: gl, miss }) + ' ' + t(land < gl ? 'kick.soft' : 'kick.hard'));
          if (miss === 0) party = 2;
          shot = null;
        }
      }
      party = Math.max(0, party - dt);
      const g = fit(cv); if (!g) return;
      const { c, w, h } = g;
      // ---- the field ----
      const gy = h * .42, X = m => 56 + m / 26 * (w - 80);
      const sky = c.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, P.sky); sky.addColorStop(1, P.card);
      c.fillStyle = sky; c.fillRect(0, 0, w, gy);
      c.fillStyle = P.grass; c.fillRect(0, gy, w, h * .07);
      for (let m = 0; m <= 26; m += 2) {
        c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(X(m) - 1, gy, 2, 7);
        if (m % 4 === 0 || w > 600) T(c, m + ' m', X(m), gy + h * .07 - 5, 11, '#fff', 'center', 600);
      }
      // goal: post, crossbar and net
      const gx = X(goal), gh = Math.min(60, gy * .45);
      c.strokeStyle = P.dark ? 'rgba(255,255,255,.35)' : 'rgba(28,35,64,.25)'; c.lineWidth = 1;
      for (let k = 1; k <= 4; k++) line(c, gx + k * 5, gy - gh, gx + k * 5, gy);
      for (let k = 1; k <= 5; k++) line(c, gx, gy - gh + k * gh / 6, gx + 22, gy - gh + k * gh / 6);
      c.strokeStyle = P.dark ? '#fff' : P.ink; c.lineWidth = 4;
      line(c, gx, gy, gx, gy - gh); line(c, gx, gy - gh, gx + 24, gy - gh);
      T(c, t('kick.goal'), gx, gy - gh - 10, 13, P.ink, 'center');
      critter(c, 26, gy, 16, P.blue, 1);
      // ball
      const br = 8;
      let bx, by;
      if (shot) {
        const t = shot.t; bx = X(shot.land * t); by = gy - br - 4 * t * (1 - t) * Math.min(gy * .8, 20 + shot.land * 8);
      } else if (rest !== null) { bx = X(rest); by = gy - br; } else { bx = X(0) + 6; by = gy - br; }
      dot(c, bx, by, br, '#fff'); c.strokeStyle = '#1c2340'; c.lineWidth = 1.5; c.beginPath(); c.arc(bx, by, br, 0, TAU); c.stroke();
      dot(c, bx, by, 3, '#1c2340');
      if (!shot && rest !== null && rest !== goal) {
        const ay = gy - gh - 32;
        c.setLineDash([4, 4]); c.strokeStyle = P.tomato; c.lineWidth = 2; line(c, bx, by - 10, bx, ay); c.setLineDash([]);
        arrow(c, bx, ay, gx, ay, P.tomato, 2.5);
        T(c, t('kick.missedBy', { miss: Math.abs(goal - rest) }), (bx + gx) / 2, ay - 10, 14, P.tomato, 'center');
      }
      if (party > 0) {
        for (let k = 0; k < 14; k++) {
          const a = k / 14 * TAU, d = (2 - party) * 60;
          dot(c, gx + 10 + Math.cos(a) * d, gy - gh / 2 + Math.sin(a) * d * .7, 5 * party / 2 + 1, k % 2 ? P.sun : P.tomato);
        }
      }
      // ---- the miss chart ----
      const F = frame({ x: 50, y: h * .6, w: w - 76, h: h * .3 }, [0, 12], [0, 20]);
      T(c, t('kick.chart'), 50, h * .53, 16, P.ink, 'left');
      axes(c, F, 1, 5, t('kick.axisX'), '');
      T(c, t('kick.axisY'), 10, h * .6 - 10, 12, P.soft, 'left');
      tries.forEach(([s, m], i) => dot(c, F.sx(s), F.sy(m), i === tries.length - 1 ? 7 : 5, i === tries.length - 1 ? P.tomato : P.blue));
    }
  };
})();

// 6. The foggy valley
ctl.hiker = (() => {
  const cv = $('#cv-hiker'), info = $('#h-info');
  const f = x => (x - 5) * (x - 5);
  const diff = x => f(x + .1) - f(x - .1);          // right foot minus left foot
  const H = new Hopper(f, diff, .75, 8, .55);
  let auto = false, fog = true, timer = 0, shownAt = null;
  const autoBtn = $('#h-auto'), fogBtn = $('#h-fog');
  const isFlat = x => Math.abs(diff(x)) < .02;
  function step() { if (H.moving) return; if (isFlat(H.x)) { H.done = true; return; } H.next(); }
  function setAuto(v) { auto = v; autoBtn.setAttribute('aria-pressed', String(v)); }
  $('#h-step').addEventListener('click', () => { setAuto(false); step(); });
  autoBtn.addEventListener('click', () => setAuto(!auto));
  $('#h-new').addEventListener('click', () => {
    const x = Math.random() < .5 ? .5 + Math.random() * 1.8 : 8 + Math.random() * 1.6;
    H.reset(Math.round(x * 10) / 10); setAuto(false); shownAt = null;
  });
  fogBtn.addEventListener('click', () => { fog = !fog; fogBtn.setAttribute('aria-pressed', String(fog)); });
  function write() {
    const x = H.x, L = f(x - .1), R = f(x + .1), d = R - L;
    if (isFlat(x)) {
      const n = H.steps;
      say(info, () => t('hiker.feet', { xl: fmt(x - .1, 2), xr: fmt(x + .1, 2), l: fmt(L, 2, true), r: fmt(R, 2, true) }) + '<br>'
        + t('hiker.flat') + '<br>' + t('hiker.found', { x: fmt(x, 1), n, h: fmt(f(x), 2) }));
      H.done = true; setAuto(false); return;
    }
    say(info, () => t('hiker.at', { x: fmt(x, 2), h: fmt(f(x), 2, true) }) + '<br>'
      + t('hiker.feet', { xl: fmt(x - .1, 2), xr: fmt(x + .1, 2), l: fmt(L, 2, true), r: fmt(R, 2, true) }) + '<br>'
      + t(d > 0 ? 'hiker.goLeft' : 'hiker.goRight', { d: fmt(Math.abs(d), 2, true) }) + ' '
      + t('hiker.size', { d: fmt(Math.abs(d), 2, true), k: fmt(.75, 2), s: fmt(Math.abs(d) * .75, 2, true) }));
  }
  return {
    frame(dt) {
      H.update(dt);
      if (!H.moving && shownAt !== H.x + ':' + H.steps) { shownAt = H.x + ':' + H.steps; write(); }
      if (auto && !H.moving && (timer += dt) > .35) { timer = 0; step(); }
      const g = fit(cv); if (!g) return;
      const { c, w, h } = g;
      const F = frame({ x: 10, y: 30, w: w - 20, h: h - 60 }, [0, 10], [-2, 26]);
      c.fillStyle = P.sky; c.fillRect(0, 0, w, h);
      land(c, F, f, 0, 10);
      for (const x of H.trail) dot(c, F.sx(x), F.sy(f(x)) + 3, 3.5, 'rgba(255,255,255,.8)');
      const p = H.pos(F), r = Math.min(24, w * .045);
      if (!H.moving && !H.done) {
        const dir = diff(H.x) > 0 ? -1 : 1;
        arrow(c, p.x + dir * (r + 6), p.y - r * 2.6, p.x + dir * (r + 50), p.y - r * 2.6 + 18, P.tomato, 3);
        T(c, t('hiker.downhill'), p.x + dir * (r + 30), p.y - r * 2.6 - 10, 13, P.ink, 'center');
      }
      critter(c, p.x, p.y, r, P.tomato, p.look);
      if (fog) {
        const gr = c.createRadialGradient(p.x, p.y - r, r * 2.2, p.x, p.y - r, r * 6);
        gr.addColorStop(0, P.fog + '0)'); gr.addColorStop(1, P.fog + '.96)');
        c.fillStyle = gr; c.fillRect(0, 0, w, h);
        fitT(c, t('hiker.fog'), w / 2, 22, w - 24, 13, P.soft, 'center');
      }
    }
  };
})();

// 7. Four step sizes
ctl.steps = (() => {
  const cv = $('#cv-steps');
  const f = x => (x - 5) * (x - 5), df = x => 2 * (x - 5);
  const g2 = x => { const u = x - 5; return .012 * (u * u - 12) ** 2 + .3 * u + 1.5; };
  const dg2 = x => { const u = x - 5; return .048 * u * (u * u - 12) + .3; };
  const cfg = [
    { t: 'steps.tiny', f, df, lr: .03, x0: 1, yr: [-1, 27], end: 'steps.tinyEnd' },
    { t: 'steps.good', f, df, lr: .3, x0: 1, yr: [-1, 27], end: 'steps.goodEnd' },
    { t: 'steps.giant', f, df, lr: 1.15, x0: 3.2, yr: [-1, 27], end: 'steps.giantEnd' },
    { t: 'steps.two', f: g2, df: dg2, lr: .5, x0: 9.3, yr: [0, 4.4], end: 'steps.twoEnd' },
  ];
  const pan = cfg.map(k => ({ k, H: new Hopper(k.f, k.df, k.lr, k.x0, .38), timer: 0, wait: 0 }));
  return {
    frame(dt) {
      for (const p of pan) {
        const H = p.H; H.update(dt);
        if (H.moving || !dt) continue;
        if (H.done) { if ((p.wait += dt) > 2.4) { p.wait = 0; H.reset(p.k.x0); } continue; }
        if ((p.timer += dt) < .22) continue;
        p.timer = 0;
        const x = H.x;
        if (x < -.5 || x > 10.5 || Math.abs(p.k.df(x)) < .05 || H.steps >= 30) H.done = true; else H.next();
      }
      const g = fit(cv); if (!g) return;
      const { c, w, h } = g, gap = 12, pw = (w - gap * 3) / 2, ph = (h - gap * 3) / 2;
      pan.forEach((p, i) => {
        const x0 = gap + (i % 2) * (pw + gap), y0 = gap + Math.floor(i / 2) * (ph + gap);
        c.save(); rr(c, x0, y0, pw, ph, 16); c.fillStyle = P.sky; c.fill(); c.clip();
        const F = frame({ x: x0 - 4, y: y0 + 46, w: pw + 8, h: ph - 52 }, [0, 10], p.k.yr);
        land(c, F, p.k.f, 0, 10);
        for (const x of p.H.trail) if (x > -1 && x < 11) dot(c, F.sx(x), F.sy(p.k.f(x)) + 3, 3, 'rgba(255,255,255,.8)');
        const q = p.H.pos(F);
        critter(c, q.x, q.y, Math.min(16, pw * .06), P.tomato, q.look);
        const fs = Math.min(18, pw * .075);
        fitT(c, t(p.k.t), x0 + 12, y0 + 24, pw * .62, fs, P.ink, 'left');
        fitT(c, t('steps.count', { n: p.H.steps }), x0 + pw - 12, y0 + 24, pw * .3, fs * .8, P.soft, 'right', 500);
        if (p.H.done) {
          c.font = `600 ${fs * .85}px Fredoka, sans-serif`;
          const end = t(p.k.end), tw = Math.min(pw - 12, c.measureText(end).width + 20);
          rr(c, x0 + (pw - tw) / 2, y0 + 34, tw, fs * 1.6, 10); c.fillStyle = P.bg; c.fill();
          fitT(c, end, x0 + pw / 2, y0 + 34 + fs * .8, tw - 16, fs * .85, P.tomato, 'center', 600, 'middle');
        }
        c.restore();
      });
    }
  };
})();

// 8. One neuron
ctl.neuron = (() => {
  const cv = $('#cv-neuron'), v = {};
  const ids = ['n-sun', 'n-fr', 'n-ka', 'n-kb'], SCOUT = 40;
  function read() {
    ids.forEach(i => { v[i] = +$('#' + i).value; $('#' + i + '-v').textContent = fmt(v[i]); });
    const a = v['n-sun'] * v['n-ka'], b = v['n-fr'] * v['n-kb'], s = a + b;
    v.a = a; v.b = b; v.s = s;
    $('#n-calc').innerHTML = t('neuron.calc', { n: v['n-sun'], k: fmt(v['n-ka']), a: fmt(a), m: v['n-fr'], j: fmt(v['n-kb']), b: fmt(b) }) + '<br>'
      + t('neuron.total', { a: fmt(a), b: fmt(b), s: fmt(s) }) + ' → '
      + (s >= SCOUT ? t('neuron.floats') : t('neuron.sinks', { more: fmt(SCOUT - s) }));
  }
  ids.forEach(i => $('#' + i).addEventListener('input', read)); read(); langHooks.push(read);
  let clock = 0;
  function knob(c, x, y, r, val, max, label, above) {
    dot(c, x, y, r, P.bg); c.strokeStyle = P.ink; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    const a = -Math.PI * 1.25 + val / max * Math.PI * 1.5;
    c.strokeStyle = P.tomato; c.lineWidth = 4; c.lineCap = 'round'; line(c, x, y, x + Math.cos(a) * r * .75, y + Math.sin(a) * r * .75);
    dot(c, x, y, 4, P.ink);
    // the top dial has its labels above it, the bottom one below, so that they don't collide
    const d = above ? -1 : 1, near = y + d * (r + (above ? 8 : 18)), far = near + d * 17;
    T(c, t('neuron.knob'), x, above ? far : near, 12, P.soft, 'center', 600);
    T(c, label, x, above ? near : far, 15, P.ink, 'center');
  }
  return {
    frame(dt) {
      clock += dt;
      const g = fit(cv); if (!g) return;
      const { c, w, h } = g, narrow = w < 480;
      const ir = Math.min(36, w * .07), nr = Math.min(52, w * .09);
      const ins = [{ x: ir + 16, y: h * .22, n: v['n-sun'], k: v['n-ka'], max: 10, col: P.sun, lab: t('neuron.logsShort'), prod: v.a, sign: '+' },
                   { x: ir + 16, y: h * .62, n: v['n-fr'], k: v['n-kb'], max: 3, col: P.blue, lab: t('neuron.bottlesShort'), prod: v.b, sign: '+' }];
      const N = { x: w * (narrow ? .6 : .58), y: h * .42 };
      const outX = w - 12;
      ins.forEach((p, i) => {
        c.strokeStyle = P.soft; c.lineWidth = 3; line(c, p.x, p.y, N.x, N.y);
        for (let k = 0; k < 3; k++) {             // little signals running along the wire
          const s = (clock * .45 + k / 3) % 1, x = p.x + (N.x - p.x) * s, y = p.y + (N.y - p.y) * s;
          if (Math.hypot(x - p.x, y - p.y) > ir && Math.hypot(x - N.x, y - N.y) > nr) dot(c, x, y, 4, s < .5 ? p.col : P.tomato);
        }
        const kx = p.x + (N.x - p.x) * .5, ky = p.y + (N.y - p.y) * .5;
        knob(c, kx, ky, Math.min(22, w * .04), p.k, p.max, `× ${fmt(p.k)} kg`, i === 0);
        dot(c, p.x, p.y, ir, p.col);
        T(c, String(p.n), p.x, p.y + 1, ir * .9, i ? '#fff' : '#1c2340', 'center', 600, 'middle');
        fitT(c, p.lab, p.x, p.y + ir + 18, (p.x - 4) * 2, 14, P.ink, 'center');
        const ex = p.x + (N.x - p.x) * .8, ey = p.y + (N.y - p.y) * .8;
        T(c, p.sign + fmt(p.prod), ex, ey + (i ? 24 : -14), 16, P.tomato, 'center');
      });
      // the neuron
      const pulse = 1 + Math.sin(clock * 4) * .03;
      dot(c, N.x, N.y, nr * pulse, P.machine);
      fitT(c, t('neuron.addUp'), N.x, N.y - 8, nr * 1.7, nr * .32, '#fff', 'center', 600, 'middle');
      T(c, fmt(v.s), N.x, N.y + nr * .3, nr * .38, '#fff', 'center', 600, 'middle');
      // what comes out
      const ok = v.s >= SCOUT, lab = fmt(v.s) + ' kg', bw = narrow ? 82 : 104, bh = 44;
      const bx = Math.min(outX - bw, N.x + nr + 34);
      c.strokeStyle = P.soft; c.lineWidth = 3; line(c, N.x + nr, N.y, bx, N.y);
      rr(c, bx, N.y - bh / 2, bw, bh, 22); c.fillStyle = ok ? P.blue : P.tomato; c.fill();
      T(c, lab, bx + bw / 2, N.y + 1, narrow ? 15 : 18, '#fff', 'center', 600, 'middle');
      fitT(c, t('neuron.carries'), bx + bw / 2, N.y - bh / 2 - 10, Math.min(bw + 40, (w - bx - bw / 2) * 2 - 8), 12, P.soft, 'center', 600);
      // the raft in the stream, with a 40 kg scout on board
      const wy = h * .84, wx = N.x - nr, lr = Math.min(13, h * .032, (w - N.x + nr) / 20), n = v['n-sun'];
      const f = v.s > 0 ? SCOUT / v.s : 9;                     // how much of the raft's strength the scout uses
      const rx = (wx + w) / 2, rw = Math.max(1, n) * lr * 2;
      const cy = f <= 1 ? wy - lr + 2 * lr * f : Math.min(h - lr, wy + lr + Math.min(1, f - 1) * h * .09);
      for (let i = 0; i < n; i++) dot(c, rx - rw / 2 + lr + i * lr * 2, cy, lr, '#8a5a32');
      for (let i = 0; i < n; i++) dot(c, rx - rw / 2 + lr + i * lr * 2, cy, lr * .55, '#c99a63');
      critter(c, rx, cy - lr + (n ? 0 : lr), Math.min(16, h * .045), P.tomato, 0);
      c.fillStyle = P.dark ? 'rgba(80,140,255,.45)' : 'rgba(60,130,230,.38)'; c.fillRect(wx, wy, w - wx, h - wy);
      c.strokeStyle = P.dark ? '#7aa0ff' : '#3c82e6'; c.lineWidth = 2;
      c.beginPath(); for (let x = wx; x <= w; x += 4) { const y = wy + Math.sin(x * .08 + clock * 2) * 2; x === wx ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
      T(c, t(ok ? 'neuron.floatsShort' : 'neuron.sinksShort'), rx + rw / 2 + 24, wy - 12, 15, ok ? P.blue : P.tomato, 'left');
    }
  };
})();

// 9. Learning how much one log carries
ctl.learn = (() => {
  const cv = $('#cv-learn'), sl = $('#l-k'), kv = $('#l-kv'), msg = $('#l-msg'), table = $('#l-table'), autoBtn = $('#l-auto');
  const A = [1, 2, 4, 5], PR = [8, 16, 32, 40];
  const W = k => A.reduce((s, a, i) => s + (k * a - PR[i]) ** 2, 0) / A.length;
  const diff = k => W(k + .1) - W(k - .1);
  const H = new Hopper(W, diff, .1, 2, .5);
  let auto = false, timer = 0, shownAt = null;
  const isFlat = k => Math.abs(diff(k)) < .02;
  const setAuto = val => { auto = val; autoBtn.setAttribute('aria-pressed', String(val)); };
  function step() { if (H.moving) return; if (isFlat(H.x)) { H.done = true; setAuto(false); return; } H.next(); }
  $('#l-step').addEventListener('click', () => { setAuto(false); step(); });
  autoBtn.addEventListener('click', () => setAuto(!auto));
  $('#l-new').addEventListener('click', () => { setAuto(false); H.reset(Math.round((Math.random() < .5 ? .5 + Math.random() * 3.5 : 11.5 + Math.random() * 2.3) * 10) / 10); });
  sl.addEventListener('input', () => { setAuto(false); H.reset(+sl.value); });
  langHooks.push(() => { shownAt = null; });
  function write() {
    const k = H.x;
    sl.value = k; kv.textContent = fmt(k, 1);
    table.innerHTML = `<table><tr><th>${t('learn.thLogs')}</th><th>${t('learn.thStones')}</th><th>${t('learn.thGuess')}</th><th>${t('learn.thMiss')}</th></tr>${
      A.map((a, i) => `<tr><td>${a}</td><td>${PR[i]}</td><td>${fmt(a * k, 2)}</td><td>${fmt(Math.abs(a * k - PR[i]), 2)}</td></tr>`).join('')}</table>`;
    msg.innerHTML = t(isFlat(k) ? 'learn.done' : 'learn.state', { k: fmt(k, 2), w: fmt(W(k), 2), n: H.steps });
  }
  return {
    frame(dt) {
      H.update(dt);
      if (!H.moving && shownAt !== H.x + ':' + H.steps) { shownAt = H.x + ':' + H.steps; write(); }
      if (auto && !H.moving && (timer += dt) > .3) { timer = 0; step(); }
      const g = fit(cv); if (!g) return;
      const { c, w, h } = g, side = w > 640;
      const k = H.moving ? H.from + (H.to - H.from) * ease(H.t) : H.x;
      // left / top: the stone tests and the neuron's guess line
      const b1 = side ? { x: 50, y: 60, w: w / 2 - 80, h: h - 120 } : { x: 50, y: 50, w: w - 76, h: h / 2 - 100 };
      const F1 = frame(b1, [0, 6], [0, 50]);
      fitT(c, t('learn.left'), b1.x, b1.y - 30, b1.w, 15, P.ink);
      axes(c, F1, 1, 10, t('learn.axisX'), t('learn.axisY'));
      c.save(); rr(c, b1.x, b1.y, b1.w, b1.h, 0); c.clip();
      c.strokeStyle = P.blue; c.lineWidth = 3; line(c, F1.sx(0), F1.sy(0), F1.sx(6), F1.sy(6 * k));
      c.restore();
      A.forEach((a, i) => {
        c.strokeStyle = P.tomato; c.lineWidth = 2.5; c.setLineDash([4, 3]);
        line(c, F1.sx(a), F1.sy(PR[i]), F1.sx(a), F1.sy(clamp(a * k, 0, 50))); c.setLineDash([]);
        dot(c, F1.sx(a), F1.sy(clamp(a * k, 0, 50)), 4, P.blue);
        dot(c, F1.sx(a), F1.sy(PR[i]), 7, P.ink);
      });
      T(c, t('learn.legend'), b1.x + 8, b1.y + 16, 12, P.soft, 'left', 600);
      // right / bottom: the wrongness valley
      const b2 = side ? { x: w / 2 + 40, y: 60, w: w / 2 - 66, h: h - 120 } : { x: 50, y: h / 2 + 40, w: w - 76, h: h / 2 - 90 };
      const F2 = frame(b2, [0, 14], [-18, 460]);
      fitT(c, t('learn.right'), b2.x, b2.y - 30, b2.w, 15, P.ink);
      c.save(); rr(c, b2.x, b2.y, b2.w, b2.h, 0); c.clip(); land(c, F2, W, 0, 14); c.restore();
      axes(c, F2, 2, 100, t('learn.knobAxis'), t('learn.wrongAxis'));
      for (const x of H.trail) dot(c, F2.sx(x), F2.sy(W(x)) + 3, 3, 'rgba(255,255,255,.85)');
      const p = H.pos(F2);
      critter(c, p.x, p.y, Math.min(18, b2.w * .06), P.tomato, p.look);
    }
  };
})();

// 10. A network of neurons
ctl.network = (() => {
  const cv = $('#cv-network'), sizes = [3, 5, 5, 2];
  const Ws = [0, 1, 2].map(l => Array.from({ length: sizes[l] * sizes[l + 1] }, () => Math.random() * 2 - 1));
  const inL = ['network.in1', 'network.in2', 'network.in3'], outL = ['network.cat', 'network.dog'];
  let clock = 0;
  return {
    frame(dt) {
      clock += dt;
      const g = fit(cv); if (!g) return;
      const { c, w, h } = g;
      c.font = '600 14px Fredoka, sans-serif';
      const padL = Math.max(...inL.map(k => c.measureText(t(k)).width)) + 34;
      c.font = '600 16px Fredoka, sans-serif';
      const padR = Math.max(...outL.map(k => c.measureText(t(k)).width)) + 40;
      const xs = sizes.map((_, l) => padL + (w - padL - padR) * l / 3);
      const pos = sizes.map((n, l) => Array.from({ length: n }, (_, i) => ({ x: xs[l], y: h * (.5 + (i - (n - 1) / 2) * Math.min(.18, .8 / n)) })));
      const per = 2.6, ph = reduce ? -1 : (clock % per) / per * 4;
      for (let l = 0; l < 3; l++) {
        const m = sizes[l];
        pos[l + 1].forEach((b, j) => pos[l].forEach((a, i) => {
          const wt = Ws[l][j * m + i];
          c.strokeStyle = wt > 0 ? P.blue : P.tomato; c.globalAlpha = .55; c.lineWidth = .6 + Math.abs(wt) * 3.2;
          line(c, a.x, a.y, b.x, b.y); c.globalAlpha = 1;
          const s = ph - l;
          if (s > 0 && s < 1) dot(c, a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s, 3.2, P.sun);
        }));
      }
      const nr = Math.min(17, h * .04);
      pos.forEach((layer, l) => layer.forEach(n => {
        const lit = ph >= l && ph < l + .45;
        dot(c, n.x, n.y, nr + (lit ? 3 : 0), lit ? P.sun : P.bg);
        c.strokeStyle = P.ink; c.lineWidth = 2.5; c.beginPath(); c.arc(n.x, n.y, nr, 0, TAU); c.stroke();
      }));
      pos[0].forEach((n, i) => T(c, t(inL[i]), n.x - nr - 8, n.y + 5, 14, P.ink, 'right'));
      pos[3].forEach((n, i) => T(c, t(outL[i]), n.x + nr + 8, n.y + 5, 16, P.ink, 'left'));
      T(c, t('network.inTitle'), xs[0], h * .08, 13, P.soft, 'center');
      T(c, t('network.outTitle'), xs[3], h * .08, 13, P.soft, 'center');
    }
  };
})();

// 11. A real little network, learning live
ctl.demo = (() => {
  const cv = $('#cv-demo'), msg = $('#d-msg'), runBtn = $('#d-run');
  const sizes = [2, 8, 8, 1];
  let net, data = [], pattern = 'lake', run = false, rounds = 0, hist = [], paint = 1;
  const inp = new Float64Array(2);
  function newNet() {
    net = [];
    for (let i = 1; i < sizes.length; i++) {
      const n = sizes[i], m = sizes[i - 1], W = new Float64Array(n * m);
      for (let k = 0; k < W.length; k++) W[k] = (Math.random() * 2 - 1) * 1.6 / Math.sqrt(m);
      net.push({ n, m, W, b: new Float64Array(n).map(() => Math.random() * .4 - .2), a: new Float64Array(n), d: new Float64Array(n), gW: new Float64Array(n * m), gb: new Float64Array(n) });
    }
    rounds = 0; hist = [];
  }
  function forward(x, y) {
    inp[0] = x; inp[1] = y;
    let prev = inp;
    for (let li = 0; li < net.length; li++) {
      const L = net[li], last = li === net.length - 1;
      for (let j = 0; j < L.n; j++) {
        let s = L.b[j];
        for (let k = 0; k < L.m; k++) s += L.W[j * L.m + k] * prev[k];
        L.a[j] = last ? 1 / (1 + Math.exp(-s)) : Math.tanh(s);
      }
      prev = L.a;
    }
    return net[net.length - 1].a[0];
  }
  // one step downhill: work out, for every knob, which way lowers the wrongness of ALL fish, then turn it a bit
  function grads(x, y, label) {
    const p = forward(x, y), last = net.length - 1;
    net[last].d[0] = p - label;
    for (let li = last; li >= 0; li--) {
      const L = net[li], prev = li ? net[li - 1].a : inp;
      if (li) {
        const Q = net[li - 1];
        for (let k = 0; k < Q.n; k++) {
          let s = 0;
          for (let j = 0; j < L.n; j++) s += L.W[j * L.m + k] * L.d[j];
          Q.d[k] = s * (1 - Q.a[k] * Q.a[k]);
        }
      }
      for (let j = 0; j < L.n; j++) {
        L.gb[j] += L.d[j];
        for (let k = 0; k < L.m; k++) L.gW[j * L.m + k] += L.d[j] * prev[k];
      }
    }
  }
  function stepDownhill(lr) {
    for (const L of net) { L.gW.fill(0); L.gb.fill(0); }
    for (const d of data) grads(d.x, d.y, d.l);
    const k = lr / data.length;
    for (const L of net) {
      for (let i = 0; i < L.W.length; i++) L.W[i] -= k * L.gW[i];
      for (let j = 0; j < L.n; j++) L.b[j] -= k * L.gb[j];
    }
  }
  const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += Math.random(); return u - 3; };
  function makeData(p) {
    data = [];
    while (data.length < 150) {
      let x = Math.random() * 2 - 1, y = Math.random() * 2 - 1, l;
      if (p === 'lake') { const r = Math.hypot(x, y); if (Math.abs(r - .55) < .08) continue; l = r < .55 ? 1 : 0; }
      else if (p === 'corners') { if (Math.abs(x) < .1 || Math.abs(y) < .1) continue; l = x * y > 0 ? 1 : 0; }
      else { l = data.length % 2; x = clamp((l ? -.45 : .45) + gauss() * .25, -.97, .97); y = clamp((l ? -.35 : .4) + gauss() * .25, -.97, .97); }
      data.push({ x: x * .92, y: y * .92, l });
    }
  }
  function stats() {
    let ok = 0, wrong = 0;
    for (const d of data) { const p = forward(d.x, d.y); if ((p > .5) === (d.l === 1)) ok++; wrong += (p - d.l) ** 2; }
    return { ok, wrong: wrong / data.length };
  }
  const setRun = v => { run = v; runBtn.textContent = t(v ? 'demo.pause' : 'demo.start'); };
  langHooks.push(() => setRun(run));
  runBtn.addEventListener('click', () => setRun(!run));
  $('#d-new').addEventListener('click', () => { newNet(); setRun(false); });
  $$('[data-pat]').forEach(b => b.addEventListener('click', () => {
    pattern = b.dataset.pat; makeData(pattern); newNet(); setRun(false);
    $$('[data-pat]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  }));
  $$('[data-paint]').forEach(b => b.addEventListener('click', () => {
    paint = +b.dataset.paint;
    $$('[data-paint]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  }));
  let box = null;
  cv.addEventListener('pointerdown', e => {
    if (!box) return;
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    const x = (px - box.x) / box.s * 2 - 1, y = 1 - (py - box.y) / box.s * 2;
    if (Math.abs(x) <= 1 && Math.abs(y) <= 1) data.push({ x, y, l: paint });
  });
  const RES = 56, off = document.createElement('canvas'); off.width = off.height = RES;
  const octx = off.getContext('2d'), img = octx.createImageData(RES, RES);
  const STEPS = 1, LR = .3;
  makeData(pattern); newNet();
  return {
    frame(dt) {
      if (run && dt) {
        for (let e = 0; e < STEPS; e++) { stepDownhill(LR); rounds++; }
        hist.push(stats().wrong);
        if (hist.length > 600) hist = hist.filter((_, i) => i % 2 === 0);
      }
      const st = stats();
      msg.innerHTML = t('demo.msg', { n: rounds, ok: st.ok, all: data.length });
      const g = fit(cv); if (!g) return;
      const { c, w, h } = g;
      const chartH = 64, s = Math.max(60, Math.min(w - 24, h - chartH - 36));
      box = { x: (w - s) / 2, y: 12, s };
      // background = the network's guess for every spot
      const d = img.data, A = P.dark ? [36, 56, 120] : [196, 214, 255], B = P.dark ? [110, 44, 36] : [255, 209, 196], M = P.dark ? [40, 40, 52] : [246, 244, 238];
      for (let j = 0; j < RES; j++) for (let i = 0; i < RES; i++) {
        const p = forward(-1 + 2 * (i + .5) / RES, 1 - 2 * (j + .5) / RES), q = Math.abs(p - .5) * 2, C = p > .5 ? A : B, o = (j * RES + i) * 4;
        for (let k = 0; k < 3; k++) d[o + k] = M[k] + (C[k] - M[k]) * Math.min(1, q * 1.3);
        d[o + 3] = 255;
      }
      octx.putImageData(img, 0, 0);
      c.save(); rr(c, box.x, box.y, s, s, 18); c.clip();
      c.imageSmoothingEnabled = true; c.drawImage(off, box.x, box.y, s, s);
      for (const f of data) {
        const px = box.x + (f.x + 1) / 2 * s, py = box.y + (1 - f.y) / 2 * s, ok = (forward(f.x, f.y) > .5) === (f.l === 1);
        dot(c, px, py, 6.5, P.dark ? '#11152a' : '#fff');
        dot(c, px, py, 5, f.l ? P.fish1 : P.fish0);
        if (!ok) { c.strokeStyle = P.ink; c.lineWidth = 1.5; c.beginPath(); c.arc(px, py, 9.5, 0, TAU); c.stroke(); }
      }
      c.restore();
      if (!rounds) {
        c.font = '600 15px Fredoka, Nunito, sans-serif';
        const pw2 = Math.min(s - 20, c.measureText(t('demo.random')).width + 40);
        rr(c, w / 2 - pw2 / 2, box.y + s / 2 - 22, pw2, 44, 22); c.fillStyle = P.bg; c.fill();
        fitT(c, t('demo.random'), w / 2, box.y + s / 2 + 1, pw2 - 30, 15, P.ink, 'center', 600, 'middle');
      }
      // the wrongness line
      const cy = box.y + s + 26, cx = box.x, cw = s;
      T(c, t('demo.wrong'), cx, cy - 6, 12, P.soft, 'left', 600);
      c.strokeStyle = P.line; c.lineWidth = 1; line(c, cx, cy + chartH - 20, cx + cw, cy + chartH - 20);
      if (hist.length > 1) {
        const mx = Math.max(.3, ...hist);
        c.beginPath();
        hist.forEach((v, i) => { const x = cx + i / (hist.length - 1) * cw, y = cy + chartH - 20 - v / mx * (chartH - 24); i ? c.lineTo(x, y) : c.moveTo(x, y); });
        c.strokeStyle = P.tomato; c.lineWidth = 2.5; c.stroke();
      }
    }
  };
})();

// ---------- deck navigation ----------
const deck = $('#deck'), slides = $$('.slide'), bar = $('#bar'), count = $('#count'), part = $('#part');
let cur = -1;
function setCur(i) {
  if (i === cur) return;
  cur = i;
  bar.style.width = ((i + 1) / slides.length * 100) + '%';
  count.textContent = `${i + 1} / ${slides.length}`;
  part.textContent = t(slides[i].dataset.part);
  $('#prev').disabled = i === 0; $('#next').disabled = i === slides.length - 1;
  try { history.replaceState(null, '', '#' + slides[i].id); } catch (e) { /* sandboxed */ }
  const k = ctl[slides[i].id]; if (k && k.enter) k.enter();
}
function go(i) {
  i = clamp(i, 0, slides.length - 1);
  deck.scrollTo({ left: i * deck.clientWidth, behavior: reduce ? 'instant' : 'smooth' });
}
$('#prev').addEventListener('click', () => go(cur - 1));
$('#next').addEventListener('click', () => go(cur + 1));
deck.addEventListener('scroll', () => setCur(clamp(Math.round(deck.scrollLeft / deck.clientWidth), 0, slides.length - 1)), { passive: true });
document.addEventListener('keydown', e => {
  if (e.target.closest('input, textarea, select')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(cur + 1); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(cur - 1); }
});
function fromHash() {
  const i = slides.findIndex(s => '#' + s.id === location.hash);
  return i < 0 ? 0 : i;
}
window.addEventListener('hashchange', () => go(fromHash()));
const resizeObs = new ResizeObserver(() => { if (cur >= 0) deck.scrollTo({ left: cur * deck.clientWidth, behavior: 'instant' }); });
resizeObs.observe(deck);
// ---------- language picker: buttons on the first slide, a menu in the top bar ----------
const langMenu = $('#lang-menu'), langButtons = $('#lang-buttons');
langMenu.innerHTML = LANGS.map(c => `<option value="${c}" lang="${I18N[c].lang}">${I18N[c].name}</option>`).join('');
langButtons.innerHTML = LANGS.map(c => `<button type="button" data-lang="${c}" lang="${I18N[c].lang}">${I18N[c].name}</button>`).join('');
langMenu.addEventListener('change', () => setLang(langMenu.value));
langButtons.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
langHooks.push(() => {
  langMenu.value = lang;
  for (const b of langButtons.children) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  if (cur >= 0) part.textContent = t(slides[cur].dataset.part);
});
setLang(startLang());

const first = fromHash();
deck.scrollTo({ left: first * deck.clientWidth, behavior: 'instant' });
setCur(first);

// ---------- animation loop: the visible slide moves, its neighbours are drawn still ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  palette();
  for (let i = cur - 1; i <= cur + 1; i++) {
    const s = slides[i], k = s && ctl[s.id];
    if (!k) continue;
    try { k.frame(i === cur ? dt : 0); } catch (err) { console.error(s.id, err); }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
}
