/* FaMa: karakter Fa dan Ma dari render 3D milik FaMa Universe.
   Ukuran besar memakai klip animasi (diam, senang, sedih) dengan latar transparan.
   Ukuran kecil dan mode "kurangi gerakan" memakai gambar diam. */
(function () {
  'use strict';
  /* gambar diam: [lebar, tinggi, faktor tinggi terhadap badan] */
  var IMG = {
    'fa-mushaf': [241, 612, 1.02], 'fa-sorak': [260, 645, 1.075], 'fa-ingat': [263, 667, 1.1117], 'fa-peluk': [250, 612, 1.02],
    'ma-berdiri': [219, 610, 1.0167], 'ma-telunjuk': [236, 609, 1.015], 'ma-peluk': [235, 610, 1.0167], 'ma-samping': [184, 604, 1.0067]
  };
  var POSE = {
    mushaf: { fa: 'fa-mushaf', ma: 'ma-berdiri' }, berdiri: { fa: 'fa-mushaf', ma: 'ma-berdiri' },
    sorak: { fa: 'fa-sorak', ma: 'ma-berdiri' }, ingat: { fa: 'fa-ingat', ma: 'ma-telunjuk' },
    telunjuk: { fa: 'fa-ingat', ma: 'ma-telunjuk' }, peluk: { fa: 'fa-peluk', ma: 'ma-peluk' },
    samping: { fa: 'fa-mushaf', ma: 'ma-samping' }, senang: { fa: 'fa-sorak', ma: 'ma-telunjuk' }, sedih: { fa: 'fa-mushaf', ma: 'ma-berdiri' },
    pikir: { fa: 'fa-ingat', ma: 'ma-telunjuk' }, salam: { fa: 'fa-mushaf', ma: 'ma-berdiri' }
  };
  var ALIAS = { quran: 'mushaf', rest: 'berdiri', wave: 'berdiri', listen: 'berdiri', cheer: 'sorak', wag: 'telunjuk', point: 'ingat', dua: 'samping', tasbih: 'peluk', read: 'mushaf', clap: 'sorak', happy: 'senang', sad: 'sedih' };
  /* klip animasi: ukuran kanvas dan detik awal yang paling sesuai untuk tiap pose */
  var CLIP = { fa: [212, 480], ma: [228, 480] };
  /* klip tanpa kaki (badan terpotong di bawah): tinggi gambar = tinggi yang diminta */
  var CUT = { 'fa-salam': [280, 480], 'ma-pikir': [266, 480], 'ma-salam': [266, 480] };
  var BODY = 1.069; // tinggi kanvas klip dibanding tinggi badan
  var VPOSE = {
    fa: { salam: ['salam', 0], mushaf: ['diam', 0], berdiri: ['diam', 0], ingat: ['diam', 0], peluk: ['diam', 0], samping: ['diam', 0], telunjuk: ['diam', 0], sorak: ['senang', 4.8], senang: ['senang', 4.8], sedih: ['sedih', 0] },
    ma: { pikir: ['pikir', 0], salam: ['salam', 0], mushaf: ['diam', 0], berdiri: ['diam', 0], samping: ['diam', 0], peluk: ['diam', 0], telunjuk: ['diam', 1.2], ingat: ['diam', 1.2], sorak: ['senang', 0.6], senang: ['senang', 0.6], sedih: ['sedih', 0] }
  };
  /* Safari (iPad/iPhone) belum bisa menampilkan video WebM transparan; pakai gambar diam */
  var APPLE = /Apple/.test(navigator.vendor || '') && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MINV = 80; // di bawah tinggi ini cukup gambar diam
  function norm(pose) { return ALIAS[pose] || pose; }
  function src(who, pose) { var p = POSE[norm(pose)] || POSE.berdiri; return p[who] || p.fa; }

  /* hanya klip yang terlihat di layar yang diputar */
  var io = window.IntersectionObserver ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { var v = e.target; if (e.isIntersecting) { v._vis = true; if (v.paused && v.src) v.play().catch(function () {}); } else { v._vis = false; v.pause(); } });
  }) : null;

  function Character(host, who, pose, opts) {
    opts = opts || {};
    this.who = who === 'ma' ? 'ma' : 'fa';
    this.host = host; this.home = pose;
    this.h = opts.height || 160;
    this.useVid = !REDUCE && !APPLE && this.h >= MINV && !!document.createElement('video').canPlayType('video/webm; codecs="vp9"');
    host.classList.add('fmc');
    this.img = document.createElement('img');
    this.img.alt = ''; this.img.decoding = 'async'; this.img.draggable = false;
    host.insertBefore(this.img, host.firstChild);
    if (this.useVid) {
      var v = this.vid = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto';
      v.setAttribute('aria-hidden', 'true'); v.disablePictureInPicture = true;
      var me = this;
      v.addEventListener('playing', function () { host.classList.add('von'); });
      v.addEventListener('error', function () { me.useVid = false; host.classList.remove('vid', 'von'); v.remove(); me.show(me.cur || me.home); });
      host.insertBefore(v, this.img.nextSibling);
      host.classList.add('vid');
      if (io) io.observe(v);
    }
    this.show(pose);
  }
  Character.prototype.show = function (pose) {
    this.cur = pose;
    if (this.useVid) {
      var vp = VPOSE[this.who][norm(pose)] || VPOSE[this.who].berdiri, key = this.who + '-' + vp[0], cut = CUT[key], c = cut || CLIP[this.who];
      var hh = cut ? this.h : Math.round(this.h * BODY / 1.02), ww = Math.round(hh * c[0] / c[1]);
      this.host.classList.toggle('footless', !!cut);
      var name = 'img/' + key, v = this.vid, start = vp[1];
      this.img.src = name + '.webp'; this.img.width = ww; this.img.height = hh;
      v.width = ww; v.height = hh;
      this.host.style.width = ww + 'px'; this.host.style.height = hh + 'px';
      if (v._clip !== name) {
        v._clip = name; this.host.classList.remove('von');
        v.src = name + '.webm';
        var seek = function () { v.removeEventListener('loadedmetadata', seek); try { v.currentTime = start; } catch (e) { /* abaikan */ } if (v._vis !== false) v.play().catch(function () {}); };
        v.addEventListener('loadedmetadata', seek);
      } else {
        try { v.currentTime = start; } catch (e) { /* abaikan */ }
        if (v.paused && v._vis !== false) v.play().catch(function () {});
      }
      return;
    }
    var k = src(this.who, pose), m = IMG[k];
    var h2 = Math.round(this.h * m[2] / 1.02), w2 = Math.round(h2 * m[0] / m[1]);
    this.img.src = 'img/' + k + '.webp';
    this.img.width = w2; this.img.height = h2;
    this.host.style.width = w2 + 'px'; this.host.style.height = h2 + 'px';
  };
  Character.prototype.setPose = function (pose) { this.home = pose; if (!this.busy) this.show(pose); };
  Character.prototype.anim = function (cls, ms, done) {
    var h = this.host, me = this;
    h.classList.remove('hop', 'wag', 'nod'); void h.offsetWidth; h.classList.add(cls);
    clearTimeout(this.t); this.busy = true;
    this.t = setTimeout(function () { h.classList.remove(cls); me.busy = false; if (done) done(); }, ms);
  };
  /* reaksi: senang atau sedih. ms = lama reaksi; 0 berarti tetap sampai diganti */
  Character.prototype.react = function (mood, ms) {
    var me = this;
    clearTimeout(this.rt);
    this.show(mood);
    if (mood === 'senang') this.anim('hop', 950); else if (!this.useVid) this.anim('wag', 1500);
    if (ms) this.rt = setTimeout(function () { me.show(me.home); }, ms);
  };
  Character.prototype.play = function (name) {
    var me = this;
    if (this.useVid) {
      if (name === 'hop') this.react('senang', 4200);
      else if (name === 'wag') this.react('sedih', 4200);
      else this.anim('nod', 420);
      return;
    }
    if (name === 'hop') { if (this.who === 'fa' && this.home !== 'mushaf') this.show('sorak'); this.anim('hop', 950, function () { me.show(me.home); }); }
    else if (name === 'wag') { this.show('telunjuk'); this.anim('wag', 1500, function () { me.show(me.home); }); }
    else this.anim('nod', 420);
  };

  window.FaMaChar = {
    images: Object.keys(IMG),
    mount: function (host, who, pose, opts) { return new Character(host, who, pose, opts); },
    hydrate: function (root) {
      var out = [];
      (root || document).querySelectorAll('[data-char]:not([data-on])').forEach(function (n) {
        var p = n.getAttribute('data-char').split(':');
        n.setAttribute('data-on', '1');
        var c = new Character(n, p[0], p[1] || 'berdiri', { height: +p[2] || 160 });
        n._char = c; out.push(c);
      });
      return out;
    },
    preload: function () { Object.keys(IMG).forEach(function (k) { var i = new Image(); i.src = 'img/' + k + '.webp'; }); ['fa', 'ma'].forEach(function (w) { ['diam', 'senang', 'sedih', 'salam', 'pikir'].forEach(function (m) { if (w === 'fa' && m === 'pikir') return; var i = new Image(); i.src = 'img/' + w + '-' + m + '.webp'; }); }); }
  };
})();
