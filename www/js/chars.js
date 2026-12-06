/* FaMa: karakter Fa dan Ma dari render 3D milik FaMa Universe.
   Tiap pose adalah gambar terpisah; gerakan (bernapas, lompat, menggeleng) memakai CSS. */
(function () {
  'use strict';
  /* [lebar, tinggi, faktor tinggi terhadap badan] */
  var IMG = {
    'fa-mushaf': [241, 612, 1.02], 'fa-sorak': [260, 645, 1.075], 'fa-ingat': [263, 667, 1.1117], 'fa-peluk': [250, 612, 1.02],
    'ma-berdiri': [219, 610, 1.0167], 'ma-telunjuk': [236, 609, 1.015], 'ma-peluk': [235, 610, 1.0167], 'ma-samping': [184, 604, 1.0067]
  };
  /* nama pose -> gambar per karakter */
  var POSE = {
    mushaf: { fa: 'fa-mushaf', ma: 'ma-berdiri' }, berdiri: { fa: 'fa-mushaf', ma: 'ma-berdiri' },
    sorak: { fa: 'fa-sorak', ma: 'ma-berdiri' }, ingat: { fa: 'fa-ingat', ma: 'ma-telunjuk' },
    telunjuk: { fa: 'fa-ingat', ma: 'ma-telunjuk' }, peluk: { fa: 'fa-peluk', ma: 'ma-peluk' },
    samping: { fa: 'fa-mushaf', ma: 'ma-samping' }
  };
  var ALIAS = { quran: 'mushaf', rest: 'berdiri', wave: 'berdiri', listen: 'berdiri', cheer: 'sorak', wag: 'telunjuk', point: 'ingat', dua: 'samping', tasbih: 'peluk', read: 'mushaf', clap: 'sorak' };
  function src(who, pose) { pose = ALIAS[pose] || pose; var p = POSE[pose] || POSE.berdiri; return p[who] || p.fa; }

  function Character(host, who, pose, opts) {
    opts = opts || {};
    this.who = who === 'ma' ? 'ma' : 'fa';
    this.host = host; this.home = pose;
    this.h = opts.height || 160;
    host.classList.add('fmc');
    this.img = document.createElement('img');
    this.img.alt = ''; this.img.decoding = 'async'; this.img.draggable = false;
    host.insertBefore(this.img, host.firstChild);
    this.show(pose);
  }
  Character.prototype.show = function (pose) {
    var k = src(this.who, pose), m = IMG[k];
    var hh = Math.round(this.h * m[2] / 1.02), ww = Math.round(hh * m[0] / m[1]);
    this.img.src = 'img/' + k + '.webp';
    this.img.width = ww; this.img.height = hh;
    this.host.style.width = ww + 'px'; this.host.style.height = hh + 'px';
    this.cur = pose;
  };
  Character.prototype.setPose = function (pose) { this.home = pose; if (!this.busy) this.show(pose); };
  Character.prototype.anim = function (cls, ms, done) {
    var h = this.host, me = this;
    h.classList.remove('hop', 'wag', 'nod'); void h.offsetWidth; h.classList.add(cls);
    clearTimeout(this.t); this.busy = true;
    this.t = setTimeout(function () { h.classList.remove(cls); me.busy = false; if (done) done(); }, ms);
  };
  Character.prototype.play = function (name) {
    var me = this;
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
    preload: function () { Object.keys(IMG).forEach(function (k) { var i = new Image(); i.src = 'img/' + k + '.webp'; }); }
  };
})();
