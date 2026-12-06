/* FaMa: karakter Fa dan Ma yang bisa bergerak.
   Digambar sebagai SVG berlapis (badan, lengan atas, kerudung, lengan bawah, tangan, properti)
   supaya setiap fitur punya pose sendiri dan gerakannya halus. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', uid = 0;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SKIN = { base: '#F2DAC8', shade: '#DFBFA8', hi: '#FBEBDD' };
  var LOOK = {
    fa: { veil: ['#B3C4AF', '#93A790', '#CEDBCB'], sleeve: ['#A3B6A0', '#879A84'], dress: ['#A8BAA4', '#8EA08B', '#BFCEBC'], shoe: '#8E9C8C', long: true },
    ma: { veil: ['#D4A1A6', '#B9858C', '#E7BEC1'], sleeve: ['#D9A7AA', '#BE8D92'], dress: ['#ECE0D0', '#D5C3AE', '#F7EEE3'], shoe: '#C9B39C', glasses: '#B6A3E2', gold: '#D2A64A' }
  };

  /* Pose: lengan [sudut bahu, sudut siku, tangan, putar tangan, lapisan lengan bawah]
     sudut 0 = lurus ke bawah, positif = menjauh dari badan. */
  /* [sudut lengan atas, sudut lengan bawah (absolut), bentuk tangan, putar tangan, lapisan] */
  var POSES = {
    rest:   { l: [6, 2, 'rest', 0, 'under'], r: [6, 2, 'rest', 0, 'under'], head: 0 },
    quran:  { l: [8, -112, 'hold', 0], r: [8, -112, 'hold', 0], head: -2, prop: 'quran' },
    wave:   { l: [6, 2, 'rest', 0, 'under'], r: [42, 160, 'open', 0], head: 5 },
    listen: { l: [6, 2, 'rest', 0, 'under'], r: [95, -140, 'cup', 0], head: 7 },
    cheer:  { l: [150, 170, 'open', 0], r: [150, 170, 'open', 0], head: 0 },
    wag:    { l: [6, 2, 'rest', 0, 'under'], r: [22, 176, 'point', 0], head: -4 },
    dua:    { l: [22, -155, 'palm', 0], r: [22, -155, 'palm', 0], head: -6 },
    tasbih: { l: [10, -100, 'hold', 0], r: [10, -122, 'pinch', 0], head: -8, prop: 'tasbih' },
    read:   { l: [12, -108, 'hold', 0], r: [12, -108, 'hold', 0], head: -12, prop: 'book' },
    point:  { l: [6, 2, 'rest', 0, 'under'], r: [66, 78, 'point', 0], head: 7 },
    clap:   { l: [16, -125, 'open', 0], r: [16, -125, 'open', 0], head: 3 }
  };

  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function rad(d) { return d * Math.PI / 180; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function copyPose(p) { return { l: p.l.slice(), r: p.r.slice(), head: p.head || 0, prop: p.prop || null }; }

  function Character(host, who, poseName, opts) {
    opts = opts || {};
    this.who = who === 'ma' ? 'ma' : 'fa';
    this.L = LOOK[this.who];
    this.id = 'fm' + (++uid);
    this.pose = copyPose(POSES[poseName] || POSES.rest);
    this.base = poseName;
    this.body = { y: 0, sy: 1, rot: 0 };
    this.anim = null; this.t0 = performance.now();
    this.vbw = poseName === 'point' ? 250 : 200;
    this.svg = el('svg', { viewBox: (poseName === 'point' ? '0' : '0') + ' 0 ' + this.vbw + ' 420', preserveAspectRatio: 'xMidYMax meet', 'class': 'fmchar', role: 'img', 'aria-label': opts.label || (this.who === 'fa' ? 'Fa' : 'Ma') });
    if (opts.height) { this.svg.style.height = opts.height + 'px'; this.svg.style.width = Math.round(opts.height * this.vbw / 420) + 'px'; }
    this.build();
    host.appendChild(this.svg);
    this.draw();
    var me = this;
    this.loop = function (now) { if (!me.svg.isConnected) { me.dead = true; return; } me.frame(now); me.raf = requestAnimationFrame(me.loop); };
    this.raf = requestAnimationFrame(this.loop);
  }

  Character.prototype.grad = function (defs, id, stops, x1, y1, x2, y2) {
    var g = el('linearGradient', { id: this.id + id, x1: x1, y1: y1, x2: x2, y2: y2 }, defs);
    stops.forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1] }, g); });
    return 'url(#' + this.id + id + ')';
  };
  Character.prototype.rgrad = function (defs, id, stops, cx, cy, r) {
    var g = el('radialGradient', { id: this.id + id, cx: cx, cy: cy, r: r }, defs);
    stops.forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1] }, g); });
    return 'url(#' + this.id + id + ')';
  };

  Character.prototype.build = function () {
    var s = this.svg, L = this.L, fa = this.who === 'fa';
    var d = el('defs', {}, s);
    var f = el('filter', { id: this.id + 'sh', x: '-20%', y: '-20%', width: '140%', height: '140%' }, d);
    el('feDropShadow', { dx: 0, dy: 2.2, stdDeviation: 2.2, 'flood-color': '#2A2240', 'flood-opacity': 0.18 }, f);
    this.fShadow = 'url(#' + this.id + 'sh)';
    this.gVeil = this.rgrad(d, 'gv', [[0, L.veil[2]], [0.55, L.veil[0]], [1, L.veil[1]]], '38%', '22%', '85%');
    this.gDress = this.grad(d, 'gd', [[0, L.dress[1]], [0.3, L.dress[2]], [0.62, L.dress[0]], [1, L.dress[1]]], 0, 0, 1, 0);
    this.gFace = this.rgrad(d, 'gf', [[0, SKIN.hi], [0.6, SKIN.base], [1, SKIN.shade]], '40%', '35%', '70%');
    this.gSkin = this.rgrad(d, 'gs', [[0, SKIN.hi], [0.7, SKIN.base], [1, SKIN.shade]], '35%', '30%', '80%');

    this.root = el('g', {}, s);
    this.shadow = el('ellipse', { cx: 100, cy: 404, rx: 62, ry: 9, fill: '#2A2240', opacity: 0.13 }, this.root);
    this.fig = el('g', {}, this.root);
    var g = this.fig;
    // sepatu
    this.shoes = el('g', {}, g);
    el('ellipse', { cx: 84, cy: 392, rx: 15, ry: 8, fill: L.shoe }, this.shoes);
    el('ellipse', { cx: 116, cy: 392, rx: 15, ry: 8, fill: L.shoe }, this.shoes);
    el('ellipse', { cx: 81, cy: 389, rx: 7, ry: 2.6, fill: '#fff', opacity: 0.25 }, this.shoes);
    el('ellipse', { cx: 113, cy: 389, rx: 7, ry: 2.6, fill: '#fff', opacity: 0.25 }, this.shoes);
    // gamis / rok
    el('path', { d: fa ? 'M72 168 C70 230 52 330 42 380 Q100 396 158 380 C148 330 130 230 128 168 Z' : 'M70 196 C66 260 50 340 44 381 Q100 396 156 381 C150 340 134 260 130 196 Z', fill: this.gDress, filter: this.fShadow }, g);
    el('path', { d: fa ? 'M88 250 C86 300 80 345 76 384 M113 250 C115 300 121 345 125 384' : 'M90 262 C88 310 83 350 80 386 M111 262 C113 310 118 350 121 386', stroke: L.dress[1], 'stroke-width': 1.6, fill: 'none', opacity: 0.55, 'stroke-linecap': 'round' }, g);
    // properti di belakang lengan (tidak ada) lalu lengan atas
    this.armU = { l: this.armGroup(g, 'u'), r: this.armGroup(g, 'u') };
    this.foreUnder = { l: this.armGroup(g, 'f'), r: this.armGroup(g, 'f') };
    // kepala + kerudung
    this.headG = el('g', {}, g);
    var h = this.headG;
    if (fa) {
      // khimar panjang seperti jubah
      el('path', { d: 'M100 10 C56 10 46 52 48 94 C46 120 34 150 28 232 Q48 250 74 244 Q100 268 126 244 Q152 250 172 232 C166 150 154 120 152 94 C154 52 144 10 100 10 Z', fill: this.gVeil, filter: this.fShadow }, h);
      el('path', { d: 'M56 120 C46 160 38 200 34 230 M144 120 C154 160 162 200 166 230', stroke: L.veil[1], 'stroke-width': 1.8, fill: 'none', opacity: 0.6, 'stroke-linecap': 'round' }, h);
      el('path', { d: 'M74 244 Q100 268 126 244', stroke: L.veil[1], 'stroke-width': 1.4, fill: 'none', opacity: 0.5 }, h);
    } else {
      el('path', { d: 'M100 8 C58 8 50 50 52 94 C50 118 44 150 48 206 Q72 214 100 238 Q128 214 152 206 C156 150 150 118 148 94 C150 50 142 8 100 8 Z', fill: this.gVeil, filter: this.fShadow }, h);
      el('path', { d: 'M62 132 C56 160 52 186 52 204 M138 132 C144 160 148 186 148 204', stroke: L.veil[1], 'stroke-width': 1.6, fill: 'none', opacity: 0.55, 'stroke-linecap': 'round' }, h);
    }
    // lingkar wajah (lipatan kerudung)
    el('ellipse', { cx: 100, cy: 75, rx: 33, ry: 39, fill: L.veil[1], opacity: 0.32 }, h);
    el('ellipse', { cx: 100, cy: 76, rx: 27, ry: 32.5, fill: this.gFace }, h);
    el('ellipse', { cx: 91, cy: 63, rx: 10, ry: 7.5, fill: '#fff', opacity: 0.2 }, h);
    // jahitan kerudung di atas dahi
    el('path', { d: 'M72 56 C80 38 120 38 128 56', stroke: L.veil[2], 'stroke-width': 3, fill: 'none', opacity: 0.6, 'stroke-linecap': 'round' }, h);
    if (!fa) {
      el('path', { d: 'M78 112 Q100 152 122 112', stroke: L.gold, 'stroke-width': 1.3, fill: 'none' }, h);
      el('circle', { cx: 100, cy: 133, r: 3.6, fill: L.gold }, h);
      el('circle', { cx: 99, cy: 132, r: 1.2, fill: '#FFF3C9' }, h);
      var gl = el('g', { stroke: L.glasses, 'stroke-width': 2.6, fill: 'rgba(255,255,255,.22)' }, h);
      el('rect', { x: 74.5, y: 64, width: 22, height: 15, rx: 7, ry: 7 }, gl);
      el('rect', { x: 103.5, y: 64, width: 22, height: 15, rx: 7, ry: 7 }, gl);
      el('path', { d: 'M96.5 69.5 Q100 67 103.5 69.5', fill: 'none' }, gl);
      el('path', { d: 'M74.5 70 L70 68 M125.5 70 L130 68', fill: 'none' }, gl);
    }
    this.armUO = { l: this.armGroup(g, 'u'), r: this.armGroup(g, 'u') };
    this.armF = { l: this.armGroup(g, 'f'), r: this.armGroup(g, 'f') };
    this.propG = el('g', {}, g);
    this.hands = { l: el('g', {}, g), r: el('g', {}, g) };
    this.handKind = { l: null, r: null };
    this.propKind = null;
  };

  Character.prototype.armGroup = function (parent, kind) {
    var g = el('g', {}, parent), L = this.L;
    var w = kind === 'u' ? 22 : 19;
    return {
      g: g,
      base: el('path', { fill: 'none', stroke: L.sleeve[1], 'stroke-width': w + 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g),
      top: el('path', { fill: 'none', stroke: L.sleeve[0], 'stroke-width': w - 1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g),
      hi: el('path', { fill: 'none', stroke: '#fff', 'stroke-opacity': 0.16, 'stroke-width': 3.2, 'stroke-linecap': 'round' }, g)
    };
  };

  Character.prototype.limb = function (side, a) {
    var sgn = side === 'l' ? -1 : 1, fa = this.who === 'fa';
    var sx = 100 + sgn * (fa ? 31 : 30), sy = fa ? 142 : 140;
    var u = 56, f = 50;
    var t1 = rad(a[0]), t2 = rad(a[1]);
    var ex = sx + sgn * Math.sin(t1) * u, ey = sy + Math.cos(t1) * u;
    var wx = ex + sgn * Math.sin(t2) * f, wy = ey + Math.cos(t2) * f;
    return { sx: sx, sy: sy, ex: ex, ey: ey, wx: wx, wy: wy, dir: Math.atan2(wy - ey, wx - ex), sgn: sgn };
  };

  function setArm(a, d, off) {
    a.base.setAttribute('d', d); a.top.setAttribute('d', d);
    a.hi.setAttribute('d', off);
  }

  Character.prototype.drawHand = function (side, kind, p) {
    var g = this.hands[side];
    if (this.handKind[side] !== kind) {
      while (g.firstChild) g.removeChild(g.firstChild);
      this.handKind[side] = kind;
      var fill = this.gSkin, sh = SKIN.shade;
      var cuff = el('ellipse', { cx: 0, cy: -1, rx: 6.8, ry: 3, fill: this.L.sleeve[1] }, g);
      if (kind === 'rest' || kind === 'hold' || kind === 'pinch') {
        el('path', { d: 'M-6.5 0 C-7.5 8 -6 15 0 16.5 C6 15 7.5 8 6.5 0 Z', fill: fill, stroke: sh, 'stroke-width': 0.8 }, g);
        el('ellipse', { cx: -6, cy: 6, rx: 2.6, ry: 4.6, fill: fill, stroke: sh, 'stroke-width': 0.7, transform: 'rotate(18 -6 6)' }, g);
      } else if (kind === 'open' || kind === 'palm') {
        el('path', { d: 'M-7 0 C-8.5 6 -8.5 13 -6.5 19 Q-5 21.5 -3.4 19 L-2.6 13 L-2 21.5 Q0 23.5 2 21.5 L2.6 13 L3.6 20.5 Q5.4 22.5 6.8 19.8 C8 13 8.4 6 7 0 Z', fill: fill, stroke: sh, 'stroke-width': 0.8 }, g);
        el('ellipse', { cx: -8.5, cy: 7, rx: 2.5, ry: 5, fill: fill, stroke: sh, 'stroke-width': 0.7, transform: 'rotate(30 -8.5 7)' }, g);
        if (kind === 'palm') el('path', { d: 'M-3 7 Q0 10 3 7', stroke: sh, 'stroke-width': 0.8, fill: 'none' }, g);
      } else if (kind === 'point') {
        el('path', { d: 'M-6.5 0 C-7.5 7 -6 12 0 13 C6 12 7.5 7 6.5 0 Z', fill: fill, stroke: sh, 'stroke-width': 0.8 }, g);
        el('rect', { x: -2.6, y: 9, width: 5.2, height: 15, rx: 2.6, fill: fill, stroke: sh, 'stroke-width': 0.8 }, g);
        el('ellipse', { cx: -6, cy: 5, rx: 2.4, ry: 4.2, fill: fill, stroke: sh, 'stroke-width': 0.7, transform: 'rotate(24 -6 5)' }, g);
      } else if (kind === 'cup' || kind === 'chin') {
        el('path', { d: 'M-6 0 C-9 7 -8 15 -2 18 C4 18 8 12 7 0 Z', fill: fill, stroke: sh, 'stroke-width': 0.8 }, g);
        el('path', { d: 'M-4 13 Q1 15 5 10', stroke: sh, 'stroke-width': 0.8, fill: 'none' }, g);
      }
      cuff.parentNode.appendChild(cuff);
    }
    var deg = p.dir * 180 / Math.PI - 90 + (p.rot || 0);
    var flip = p.sgn < 0 ? ' scale(-1 1)' : '';
    g.setAttribute('transform', 'translate(' + p.wx.toFixed(2) + ' ' + p.wy.toFixed(2) + ') rotate(' + deg.toFixed(2) + ') scale(1.45)' + flip);
  };

  Character.prototype.drawProp = function (kind, lp, rp) {
    var g = this.propG;
    if (this.propKind !== kind) {
      while (g.firstChild) g.removeChild(g.firstChild);
      this.propKind = kind;
      if (kind === 'quran') {
        el('rect', { x: -21, y: -28, width: 42, height: 56, rx: 3, fill: '#22366A', stroke: '#152450', 'stroke-width': 1.2 }, g);
        el('rect', { x: -17, y: -24, width: 34, height: 48, rx: 2, fill: 'none', stroke: '#D9B45A', 'stroke-width': 1.4 }, g);
        el('path', { d: 'M0 -14 L10 0 L0 14 L-10 0 Z', fill: '#2E4B8F', stroke: '#D9B45A', 'stroke-width': 1.4 }, g);
        el('circle', { cx: 0, cy: 0, r: 4.2, fill: '#D9B45A' }, g);
        el('rect', { x: 19, y: -26, width: 3, height: 52, fill: '#EFE6CF' }, g);
      } else if (kind === 'book') {
        el('path', { d: 'M0 -2 C-12 -8 -26 -8 -36 -4 L-36 30 C-26 26 -12 26 0 32 Z', fill: '#FBF6EA', stroke: '#D9C9A3', 'stroke-width': 1.2 }, g);
        el('path', { d: 'M0 -2 C12 -8 26 -8 36 -4 L36 30 C26 26 12 26 0 32 Z', fill: '#FFFBF2', stroke: '#D9C9A3', 'stroke-width': 1.2 }, g);
        for (var i = 0; i < 4; i++) {
          el('path', { d: 'M-30 ' + (4 + i * 6) + ' Q-18 ' + (1 + i * 6) + ' -6 ' + (5 + i * 6), stroke: '#8A7E6A', 'stroke-width': 1, fill: 'none', opacity: 0.6 }, g);
          el('path', { d: 'M6 ' + (5 + i * 6) + ' Q18 ' + (1 + i * 6) + ' 30 ' + (4 + i * 6), stroke: '#8A7E6A', 'stroke-width': 1, fill: 'none', opacity: 0.6 }, g);
        }
        el('path', { d: 'M-36 30 C-24 27 -12 27 0 34 C12 27 24 27 36 30 L36 33 C24 30 12 31 0 37 C-12 31 -24 30 -36 33 Z', fill: '#22366A' }, g);
      } else if (kind === 'tasbih') {
        this.beads = el('g', {}, g);
        for (var j = 0; j < 17; j++) {
          var a = j / 17 * Math.PI * 2;
          el('circle', { cx: (Math.sin(a) * 9).toFixed(2), cy: (Math.cos(a) * 14 + 12).toFixed(2), r: 2.8, fill: j === 0 ? '#C9963A' : '#7A5A9E', stroke: '#4B3470', 'stroke-width': 0.5 }, this.beads);
        }
        el('path', { d: 'M0 26 L0 36', stroke: '#C9963A', 'stroke-width': 1.6 }, g);
        el('circle', { cx: 0, cy: 38, r: 2.6, fill: '#C9963A' }, g);
      }
    }
    if (!kind) return;
    var cx = (lp.wx + rp.wx) / 2, cy = (lp.wy + rp.wy) / 2;
    if (kind === 'quran') g.setAttribute('transform', 'translate(' + cx.toFixed(2) + ' ' + (cy + 8).toFixed(2) + ') scale(1.3)');
    else if (kind === 'book') g.setAttribute('transform', 'translate(' + cx.toFixed(2) + ' ' + (cy - 2).toFixed(2) + ') scale(1.15)');
    else if (kind === 'tasbih') g.setAttribute('transform', 'translate(' + (rp.wx - 4).toFixed(2) + ' ' + (rp.wy + 6).toFixed(2) + ')');
  };

  Character.prototype.draw = function () {
    var P = this.pose, me = this, lp = {}, fa = this.who === 'fa';
    ['l', 'r'].forEach(function (s) {
      var a = P[s], p = me.limb(s, a);
      var nx = -Math.sin(p.dir) * 2.5, ny = Math.cos(p.dir) * 2.5;
      var over = a[0] > 70;
      setArm(over ? me.armU[s] : me.armUO[s], '', '');
      setArm(over ? me.armUO[s] : me.armU[s], 'M' + p.sx.toFixed(2) + ' ' + p.sy.toFixed(2) + ' L' + p.ex.toFixed(2) + ' ' + p.ey.toFixed(2), 'M' + (p.sx - 2).toFixed(2) + ' ' + (p.sy + 3).toFixed(2) + ' L' + (p.ex - 2).toFixed(2) + ' ' + p.ey.toFixed(2));
      var fd = 'M' + p.ex.toFixed(2) + ' ' + p.ey.toFixed(2) + ' L' + p.wx.toFixed(2) + ' ' + p.wy.toFixed(2);
      var fo = 'M' + (p.ex + nx).toFixed(2) + ' ' + (p.ey + ny).toFixed(2) + ' L' + (p.wx + nx).toFixed(2) + ' ' + (p.wy + ny).toFixed(2);
      var under = a[4] === 'under';
      setArm(under ? me.foreUnder[s] : me.armF[s], fd, fo);
      setArm(under ? me.armF[s] : me.foreUnder[s], '', '');
      p.rot = a[3]; me.drawHand(s, a[2], p);
      me.hands[s].style.display = '';
      lp[s] = p;
    });
    // tangan pemegang mushaf tersembunyi di balik sampul, tangan lain tetap
    this.drawProp(P.prop, lp.l, lp.r);
    if (P.prop === 'quran' || P.prop === 'book') { this.propG.parentNode.appendChild(this.propG); this.hands.l.parentNode.insertBefore(this.hands.l, this.propG); this.hands.r.parentNode.insertBefore(this.hands.r, this.propG); }
    else { this.propG.parentNode.insertBefore(this.propG, this.hands.l); }
    var b = this.body;
    this.headG.setAttribute('transform', 'rotate(' + (P.head || 0).toFixed(2) + ' 100 126)');
    this.fig.setAttribute('transform', 'translate(0 ' + b.y.toFixed(2) + ') rotate(' + b.rot.toFixed(2) + ' 100 395) translate(100 395) scale(' + (2 - b.sy).toFixed(4) + ' ' + b.sy.toFixed(4) + ') translate(-100 -395)');
    var lift = Math.min(1, Math.max(0, -b.y / 30));
    this.shadow.setAttribute('rx', (62 - lift * 18).toFixed(2));
    this.shadow.setAttribute('opacity', (0.13 - lift * 0.06).toFixed(3));
  };

  Character.prototype.setPose = function (name, ms) {
    var to = POSES[name]; if (!to) return;
    this.base = name;
    this.tween(copyPose(to), ms == null ? 450 : ms);
  };

  Character.prototype.tween = function (to, ms, done) {
    var from = copyPose(this.pose), me = this, t0 = performance.now();
    if (reduce) ms = Math.min(ms, 120);
    this.tw = { from: from, to: to, t0: t0, ms: ms, done: done };
  };

  Character.prototype.applyTween = function (now) {
    var tw = this.tw; if (!tw) return;
    var t = Math.min(1, (now - tw.t0) / Math.max(1, tw.ms)), k = ease(t), P = this.pose;
    ['l', 'r'].forEach(function (s) {
      for (var i = 0; i < 2; i++) P[s][i] = lerp(tw.from[s][i], tw.to[s][i], k);
      P[s][3] = lerp(tw.from[s][3], tw.to[s][3], k);
      P[s][2] = k < 0.5 ? tw.from[s][2] : tw.to[s][2];
      P[s][4] = k < 0.5 ? tw.from[s][4] : tw.to[s][4];
    });
    P.head = lerp(tw.from.head, tw.to.head, k);
    P.prop = k < 0.5 ? tw.from.prop : tw.to.prop;
    if (t >= 1) { this.tw = null; if (tw.done) tw.done(); }
  };

  /* Gerakan sekali jalan: hop (lompat senang), wag (telunjuk menggeleng), nod (mengangguk), count (hitung tasbih) */
  Character.prototype.play = function (name) {
    this.act = { name: name, t0: performance.now() };
    if (name === 'hop') this.tween(copyPose(POSES.cheer), 260);
    if (name === 'wag') this.tween(copyPose(POSES.wag), 220);
  };

  Character.prototype.frame = function (now) {
    var t = (now - this.t0) / 1000, b = this.body, P = this.pose;
    this.applyTween(now);
    b.y = 0; b.sy = 1; b.rot = 0;
    var extraHead = 0;
    if (!reduce) {
      b.sy = 1 + Math.sin(t * 2.1) * 0.006;
      extraHead = Math.sin(t * 0.9) * 1.6;
      b.rot = Math.sin(t * 0.7) * 0.5;
    }
    var save = { r1: P.r[1], r0: P.r[0], l1: P.l[1], head: P.head };
    if (!this.tw && !reduce) {
      if (this.base === 'wave') P.r[1] = 160 + Math.sin(t * 7) * 18;
      if (this.base === 'listen') extraHead += Math.sin(t * 1.4) * 1.5;
      if (this.base === 'tasbih' && this.beads) this.beads.setAttribute('transform', 'rotate(' + (Math.sin(t * 1.2) * 6).toFixed(2) + ' 0 12)');
      if (this.base === 'dua') { P.l[1] = -155 + Math.sin(t * 1.3) * 2; P.r[1] = -155 + Math.sin(t * 1.3) * 2; }
    }
    var A = this.act;
    if (A) {
      var e = (now - A.t0) / 1000;
      if (A.name === 'hop') {
        var d = 0.95;
        if (e < 0.12) { b.sy = 1 - 0.07 * (e / 0.12); }
        else if (e < 0.62) { var u = (e - 0.12) / 0.5; b.y = -34 * Math.sin(u * Math.PI); b.sy = 1 + 0.04 * Math.sin(u * Math.PI); P.l[1] = 170 + Math.sin(u * Math.PI * 2) * 10; P.r[1] = P.l[1]; }
        else if (e < 0.78) { var v = (e - 0.62) / 0.16; b.sy = 1 - 0.06 * Math.sin(v * Math.PI); }
        if (e > d) { this.act = null; this.setPose(this.home || 'rest', 380); }
      } else if (A.name === 'wag') {
        var w = Math.min(1, e / 1.2);
        P.r[1] = 176 + Math.sin(e * 16) * 14 * (1 - w * 0.5);
        extraHead += Math.sin(e * 8) * 4 * (1 - w);
        if (e > 1.3) { this.act = null; this.setPose(this.home || 'rest', 380); }
      } else if (A.name === 'nod') {
        extraHead += -Math.sin(Math.min(1, e / 0.6) * Math.PI * 2) * 5;
        if (e > 0.6) this.act = null;
      } else if (A.name === 'count') {
        if (this.beads) this.beads.setAttribute('transform', 'rotate(' + (-21 * Math.min(1, e / 0.18)).toFixed(2) + ' 0 12)');
        P.r[1] = -122 - Math.sin(Math.min(1, e / 0.25) * Math.PI) * 8;
        if (e > 0.25) this.act = null;
      }
    }
    P.head = save.head + extraHead;
    this.draw();
    P.head = save.head; P.r[1] = save.r1; P.l[1] = save.l1;
  };

  /* API: FaMaChar.mount(host, 'fa'|'ma', pose, {height,label}) -> karakter */
  window.FaMaChar = {
    poses: Object.keys(POSES),
    mount: function (host, who, pose, opts) {
      var c = new Character(host, who, pose, opts); c.home = pose; return c;
    },
    /* Pasang semua <span data-char="fa:quran:180"> di dalam elemen */
    hydrate: function (root) {
      var out = [];
      (root || document).querySelectorAll('[data-char]:not([data-on])').forEach(function (n) {
        var p = n.getAttribute('data-char').split(':');
        n.setAttribute('data-on', '1');
        var c = window.FaMaChar.mount(n, p[0], p[1] || 'rest', { height: +p[2] || 160, label: n.getAttribute('aria-label') });
        n._char = c; out.push(c);
      });
      return out;
    }
  };
})();
