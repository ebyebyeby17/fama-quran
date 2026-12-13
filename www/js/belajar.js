/* FaMa: Kelas Tajwid dan Kata Al-Qur'an.
   Modul terpisah dari Tuhfah. Dimuat sebelum app.js; app.js mengisi window.FAMA (alat bantu) lalu
   memanggil window.FAMA_ROUTES[nama] untuk alamat #/kelas... dan #/kata... */
(function () {
  'use strict';
  var F, st, $app;
  function E() { F = window.FAMA; st = F.st(); $app = F.app; }
  var R = window.FAMA_ROUTES = window.FAMA_ROUTES || {};

  /* ---------- alat kecil ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(n, s, c, f) { return F.ic(n, s, c, f); }
  function pad3(n) { return ('00' + n).slice(-3); }
  function ymd(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return ymd(d); }
  function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function uniq(a) { var o = [], s = {}; a.forEach(function (x) { if (!s[x]) { s[x] = 1; o.push(x); } }); return o; }
  function num(n) { return Number(n).toLocaleString('id-ID'); }
  function pct(x) { return (Math.round(x * 1000) / 10).toLocaleString('id-ID'); }
  function q(sel) { return $app.querySelector(sel); }
  function qa(sel) { return Array.prototype.slice.call($app.querySelectorAll(sel)); }
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- suara: kata per kata (Quran.com) dan ayat penuh ---------- */
  var au = new Audio(), auEl = null, auWarn = 0;
  au.preload = 'none';
  function wbw(s, a, w) { return 'https://audio.qurancdn.com/wbw/' + pad3(s) + '_' + pad3(a) + '_' + pad3(w) + '.mp3'; }
  function auClear() { if (auEl) auEl.classList.remove('playing'); auEl = null; }
  function auStop() { try { au.pause(); } catch (e) { /* abaikan */ } au.onended = null; au.onerror = null; auClear(); }
  function playSrc(url, el, done) {
    auStop();
    auEl = el || null; if (auEl) auEl.classList.add('playing');
    au.onended = function () { auClear(); if (done) done(true); };
    au.onerror = function () { auClear(); if (Date.now() - auWarn > 20000) { auWarn = Date.now(); F.toast('Suara belum bisa diputar. Periksa internet, lalu coba lagi.'); } if (done) done(false); };
    au.src = url;
    var p = au.play(); if (p && p.catch) p.catch(function () { /* diputar setelah ketukan berikutnya */ });
  }
  function playWord(s, a, w, el, done) { playSrc(wbw(s, a, w), el, done); }
  function playAyah(s, a, el, done) { playSrc(F.audioUrl(s, a), el, done); }

  /* ---------- perekam untuk "Tiru & rekam" ---------- */
  var REC = { state: 'idle', url: null, mr: null, stream: null, t0: 0 };
  function nativeRec() { return !!(window.FaMaNative && window.FaMaNative.recStart); }
  function recOK() { return nativeRec() || !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); }
  function webRecStop() {
    if (REC.mr && REC.mr.state !== 'inactive') { try { REC.mr.stop(); } catch (e) { /* abaikan */ } }
    if (REC.stream) { REC.stream.getTracks().forEach(function (t) { t.stop(); }); REC.stream = null; }
  }
  function stop() {
    auStop(); timers.forEach(clearTimeout); timers = [];
    if (REC.state === 'rec') { if (nativeRec()) { try { FaMaNative.recStop(); } catch (e) { /* abaikan */ } } else webRecStop(); }
    if (nativeRec()) { try { FaMaNative.recStopPlay(); } catch (e) { /* abaikan */ } }
    REC.state = REC.url || REC.has ? 'done' : 'idle';
    if (duelTick) { clearInterval(duelTick); duelTick = null; }
    var fs = document.querySelector('.k3dfs'); if (fs) fs.remove();
  }
  var duelTick = null;

  /* ---------- data ---------- */
  var KD = null, KT = null, SUR = {};
  function kelasData() { return KD ? Promise.resolve(KD) : F.getJSON('data/kelas.json').then(function (d) { KD = d; prep(d); return d; }); }
  function kataData() { return KT ? Promise.resolve(KT) : F.getJSON('data/kata.json').then(function (d) { KT = d; return d; }); }
  function needS(list) { return Promise.all(uniq(list).map(function (n) { return F.getSurah(n).then(function (d) { SUR[n] = d; }); })); }
  var LES = [], LBY = {}, BBY = {}, MBY = {}, LETTERS = 'ء ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي'.split(' ');
  function prep(d) {
    LES = []; d.bab.forEach(function (b, bi) { BBY[b.id] = b; b.i = bi; b.p.forEach(function (p, pi) { p.bab = b; p.i = pi; LBY[p.id] = p; LES.push(p); }); });
    d.makhraj.forEach(function (m) { MBY[m[0]] = m; });
    K().tot = LES.length;
  }
  function K() { st.kelas = st.kelas || { p: {}, mk: {}, best: {} }; return st.kelas; }
  function W() { st.kata = st.kata || { l: 0, w: {}, best: {} }; return st.kata; }
  function save() { F.save(); }
  function addStars(n) { if (n > 0) { st.stars += n; save(); } }
  function letterSet(h) { var t = String(h || '').split(' '); return t.length && t.every(function (x) { return /^[ء-ي]$/.test(x); }) ? t.map(function (x) { return /[اأإ]/.test(x) ? 'ء' : x; }) : null; }

  /* ---------- teks Arab ---------- */
  var LET = /[ء-غـ-يٱ]/;
  function isWord(w) { return LET.test(w); }
  function clusters(w) {
    var out = []; for (var i = 0; i < w.length; i++) { var c = w[i]; if (/[ء-غف-يٱـ]/.test(c)) out.push({ c: c, m: '' }); else if (out.length) out[out.length - 1].m += c; }
    return out;
  }
  function nextW(ws, i) { for (var k = i + 1; k < ws.length; k++) if (isWord(ws[k])) return ws[k]; return ''; }
  function prevW(ws, i) { for (var k = i - 1; k >= 0; k--) if (isWord(ws[k])) return ws[k]; return ''; }
  function isLast(ws, i) { return !nextW(ws, i); }
  function hiW(w, s, e, col, cls) {
    if (s == null || e == null) return esc(w);
    return esc(w.slice(0, s)) + '<span class="khi' + (cls ? ' ' + cls : '') + '"' + (col ? ' style="color:' + col + '"' : '') + '>' + esc(w.slice(s, e)) + '</span>' + esc(w.slice(e));
  }
  function ex(p, c) {
    var s = SUR[c[0]]; if (!s) return null;
    var ws = s.ayat[c[1] - 1].split(' ');
    return { p: p, s: c[0], a: c[1], i: c[2], st: c[3], en: c[4], wn: c[5], w: ws[c[2]], ws: ws, name: s.latin, id: s.id[c[1] - 1] };
  }
  function exWord(e, cls) { return hiW(e.w, e.st, e.en, e.p.w, cls); }
  function ref(e) { return esc(e.name) + ' ' + e.s + ':' + e.a; }

  /* Pengenal sederhana untuk tiap hukum: dipakai agar jawaban benar lain pada ayat yang sama tetap diterima. */
  var V = 'َُِ', SUK = 'ْۡ', TAN = 'ًٌٍٖٗٞ';
  function has(m, set) { for (var i = 0; i < m.length; i++) if (set.indexOf(m[i]) >= 0) return true; return false; }
  function firstL(w) { var c = clusters(w); return c.length ? c[0] : null; }
  function sakinList(w, nx, letter) {
    var cs = clusters(w), out = [];
    cs.forEach(function (x, k) {
      var tan = letter === 'ن' && has(x.m, TAN + 'ۢ'), sak = x.c === letter && !has(x.m, V + 'ّ' + TAN);
      if (!tan && !sak) return;
      var j = k + 1; while (j < cs.length && /[اى]/.test(cs[j].c) && !has(cs[j].m, V + SUK + 'ّ')) j++;
      if (j < cs.length) out.push({ f: cs[j].c, inside: true, iq: x.m.indexOf('ۢ') >= 0 });
      else { var f = firstL(nx); if (f && f.c !== 'ٱ') out.push({ f: f.c, inside: false, iq: x.m.indexOf('ۢ') >= 0 }); }
    });
    return out;
  }
  var HALQ = 'ءأإؤئهعحغخ', IKHFA = 'تثجدذزسشصضطظفقك';
  function nunHas(rule) { return function (w, nx) { return sakinList(w, nx, 'ن').some(function (o) {
    if (rule === 'izhar') return HALQ.indexOf(o.f) >= 0;
    if (rule === 'idgham') return !o.inside && 'ينمو'.indexOf(o.f) >= 0;
    if (rule === 'idghambila') return !o.inside && 'لر'.indexOf(o.f) >= 0;
    if (rule === 'iqlab') return o.f === 'ب' || o.iq;
    return IKHFA.indexOf(o.f) >= 0; }); }; }
  function mimHas(rule) { return function (w, nx) { return sakinList(w, nx, 'م').some(function (o) {
    if (rule === 'ikhfasyafawi') return o.f === 'ب'; if (rule === 'idghammimi') return o.f === 'م'; return o.f !== 'ب' && o.f !== 'م'; }); }; }
  function pairHas(pairs) { return function (w, nx) {
    var cs = clusters(w), n1 = firstL(nx);
    for (var k = 0; k < cs.length; k++) {
      if (has(cs[k].m, V + TAN)) continue;
      var nb = k + 1 < cs.length ? cs[k + 1] : n1; if (!nb || nb.m.indexOf('ّ') < 0) continue;
      for (var j = 0; j < pairs.length; j++) if (cs[k].c === pairs[j][0] && nb.c === pairs[j][1]) return true;
    }
    return false; }; }
  function bareW(w) { return w.replace(/[^ء-يٱ]/g, ''); }
  function endsKasra(w) { var c = clusters(w), x = c[c.length - 1]; return !!x && has(x.m, 'ٍِٖ'); }
  var DET = {
    izhar: nunHas('izhar'), idgham: nunHas('idgham'), idghambila: nunHas('idghambila'), iqlab: nunHas('iqlab'), ikhfa: nunHas('ikhfa'),
    ikhfasyafawi: mimHas('ikhfasyafawi'), idghammimi: mimHas('idghammimi'), izharsyafawi: mimHas('izharsyafawi'),
    ghunnah: function (w) { return clusters(w).some(function (x) { return 'نم'.indexOf(x.c) >= 0 && x.m.indexOf('ّ') >= 0; }); },
    qsughra: function (w) { return clusters(w).some(function (x) { return 'قطبجد'.indexOf(x.c) >= 0 && has(x.m, SUK); }); },
    qkubra: function (w, nx, last) { var c = clusters(w).filter(function (x) { return !/[اى]/.test(x.c) || x.m; }); return last && !!c.length && 'قطبجد'.indexOf(c[c.length - 1].c) >= 0; },
    qamariyah: function (w) { return /ٱلۡ|^[وفبك]?[َِ]?لِلۡ/.test(w); },
    syamsiyah: function (w) { return /ٱل[ء-ي][ً-ِ]*ّ/.test(w) && !/^[وفب]?[َِ]?ٱللَّه/.test(w); },
    jalalahtafkhim: function (w, nx, last, pv) { var b = bareW(w); return b === 'وٱلله' || b === 'فٱلله' || ((b === 'ٱلله' || b === 'ٱللهم') && !endsKasra(pv)); },
    jalalahtarqiq: function (w, nx, last, pv) { var b = bareW(w); return b === 'بٱلله' || b === 'لله' || ((b === 'ٱلله' || b === 'ٱللهم') && !!pv && endsKasra(pv)); },
    ratafkhim: function (w) { return clusters(w).some(function (x) { return x.c === 'ر' && has(x.m, 'ًٌَُٗٞ'); }); },
    ratarqiq: function (w) { return clusters(w).some(function (x) { return x.c === 'ر' && has(x.m, 'ٍِٖ'); }); },
    thabii: function (w) { return /َ[اى]|ٰ|ِي(?![ً-ْۡ])|ُو(?![ً-ْۡ])/.test(w); },
    wajib: function (w) { return /ٓـ?[ء-ئٔ]/.test(w); },
    jaiz: function (w, nx) { return /ٓ[ۖ-ۜ]*$/.test(w) && /^[ءأإ]/.test(nx || ''); },
    aridh: function (w, nx, last) { return last && /[اويٰ]/.test(w); },
    iwadh: function (w, nx, last) { return last && /[ًٗ]/.test(w); },
    shilah: function (w) { return /ه[ُِ][ۥۦ]/.test(w); },
    lazim: function (w) { return /ٓ/.test(w); },
    badal: function (w) { return /(ءَا|ءُو|ءِي|أُو|إِي)(?![َُِّْٓۡ۠])/.test(w); },
    lin: function (w, nx, last) { return last && /َ[وي][ْۡ]/.test(w); },
    mutamatsilain: function (w, nx) { var c = clusters(w), x = c[c.length - 1], f = firstL(nx); return !!x && !!f && x.c === f.c && !has(x.m, V + TAN) && f.m.indexOf('ّ') >= 0; },
    mutajanisain: pairHas([['د', 'ت'], ['ت', 'د'], ['ت', 'ط'], ['ط', 'ت'], ['ث', 'ذ'], ['ذ', 'ظ'], ['ب', 'م']]),
    mutaqaribain: pairHas([['ل', 'ر'], ['ق', 'ك']]),
    waqaflazim: function (w) { return w.indexOf('ۘ') >= 0; }, waqafula: function (w) { return w.indexOf('ۗ') >= 0; },
    washlula: function (w) { return w.indexOf('ۖ') >= 0; }, jaizwaqaf: function (w) { return w.indexOf('ۚ') >= 0; },
    muanaqah: function (w) { return w.indexOf('ۛ') >= 0; }
  };
  function detect(id, ws, i) { var f = DET[id]; return !!f && f(ws[i], nextW(ws, i), isLast(ws, i), prevW(ws, i)); }

  /* ---------- tampilan bersama ---------- */
  var BACK_K = '#/kelas';
  function hearts(n, max) { var h = ''; for (var i = 0; i < max; i++) h += '<i class="rkh' + (i < n ? '' : ' off') + '">' + ic('heart', 22, i < n ? '#E5484D' : '#D9D2EA', i < n) + '</i>'; return h; }
  function gTop(back, o) {
    o = o || {};
    return '<header class="gqtop kgtop"><a class="gback" href="' + back + '" aria-label="Keluar">' + ic('close', 20, '#54409F') + '</a>' +
      '<div class="kgmid">' + (o.hearts != null ? '<div class="rkhearts" aria-label="Sisa nyawa ' + o.hearts + '">' + hearts(o.hearts, o.max || 3) + '</div>' : '') +
      '<div class="kgbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round((o.prog || 0) * 100) + '"><i style="width:' + Math.round((o.prog || 0) * 100) + '%"></i></div></div>' +
      F.soundBtn() + F.starPill(st.stars) + '</header>';
  }
  function setProg(x) { var b = q('.kgbar i'); if (b) b.style.width = Math.round(x * 100) + '%'; var pb = q('.kgbar'); if (pb) pb.setAttribute('aria-valuenow', Math.round(x * 100)); }
  function setHearts(n, max) { var h = q('.rkhearts'); if (h) { h.innerHTML = hearts(n, max || 3); h.setAttribute('aria-label', 'Sisa nyawa ' + n); var lost = h.querySelectorAll('.rkh')[n]; if (lost) lost.classList.add('broke'); } }
  function optHTML(opts, ar) { return '<div class="gopts' + (ar ? ' ar' : '') + '" role="group" aria-label="Pilihan jawaban">' + opts.map(function (t, k) { return '<button class="gopt" data-o="' + k + '"><span class="gl">' + 'ABCD'[k] + '</span><span class="gt">' + (ar ? t : esc(t)) + '</span></button>'; }).join('') + '</div>'; }
  /* pasang jawaban pilihan ganda: cb(benar, indeks) dipanggil sekali */
  function bindOpts(ok, cb) {
    var done = false;
    qa('.gopt').forEach(function (b) {
      b.addEventListener('click', function () {
        if (done) return; done = true;
        var k = +b.dataset.o, right = k === ok;
        qa('.gopt').forEach(function (x) { x.disabled = true; });
        b.classList.add(right ? 'ok' : 'no'); if (!right) { var c = q('.gopt[data-o="' + ok + '"]'); if (c) c.classList.add('ok'); }
        if (right) F.FX.ok(0); else F.FX.no();
        cb(right, k);
      });
    });
  }
  function result(o) {
    var good = o.score >= o.total * 0.7;
    F.view('<div class="screen gres"><div class="gburst" aria-hidden="true"></div><header class="gqtop"><a class="gback" href="' + o.back + '" aria-label="Tutup">' + ic('close', 20, '#54409F') + '</a><span></span>' + F.starPill(st.stars) + '</header>' +
      '<div class="grchar">' + F.char(o.who || 'ma', good ? 'senang' : 'mushaf', 210, good ? 'Ma senang' : 'Ma') + '</div>' +
      '<section class="grcard"><h1>' + esc(o.title) + '</h1><p>' + esc(o.text) + '</p>' +
      '<div class="grstats">' + o.stats.map(function (s) { return '<div><b' + (s[2] ? ' class="gold"' : '') + '>' + s[0] + '</b><span>' + s[1] + '</span></div>'; }).join('') + '</div>' +
      (o.extra || '') +
      '<button class="btn pur block" data-act="again" style="height:54px;border-radius:18px">' + (o.againLabel || 'Main lagi') + '</button>' +
      '<a class="btn line block" href="' + o.back + '" style="height:50px;border-radius:18px;margin-top:10px">' + (o.backLabel || 'Kembali') + '</a></section></div>');
    if (good) { F.confetti(q('.gres')); F.FX.play('win'); } else F.FX.play('soft');
    q('[data-act="again"]').addEventListener('click', o.again);
  }
  function beats(hk) {
    var m = String(hk).match(/\d+/g) || ['2'], lo = +m[0], hi = +m[m.length - 1], h = '';
    for (var i = 1; i <= 6; i++) h += '<i class="' + (i <= lo ? 'on' : i <= hi ? 'opt' : '') + '"></i>';
    return '<span class="kbeat" aria-hidden="true">' + h + '</span>';
  }
  function tapBeats(hk, el) {
    var lo = +((String(hk).match(/\d+/) || ['2'])[0]), cells = el ? el.querySelectorAll('i') : [];
    for (var i = 0; i < lo; i++) (function (i) { later(function () { F.FX.play('tick', i * 2); if (cells[i]) { cells[i].classList.add('hit'); later(function () { cells[i].classList.remove('hit'); }, 300); } }, i * 520); })(i);
  }

  /* ====================================================================
     KELAS TAJWID
     ==================================================================== */
  var AREA_COL = { jauf: '#B7862A', halq: '#B4486A', lisan: '#6A55C2', syafatain: '#3F5F45', khaisyum: '#2F7A8A' };
  function kelasHub() {
    F.loadingView('Membuka Kelas Tajwid…');
    kelasData().then(function (d) {
      var P = K().p, done = LES.filter(function (p) { return P[p.id]; }).length, nStar = LES.reduce(function (n, p) { return n + (P[p.id] || 0); }, 0);
      var nxt = LES.filter(function (p) { return !P[p.id]; })[0], mkN = Object.keys(K().mk).length;
      var babs = d.bab.map(function (b, i) {
        var bd = b.p.filter(function (p) { return P[p.id]; }).length, full = bd === b.p.length;
        return '<a class="kbab' + (full ? ' full' : '') + '" href="#/kelas/bab/' + b.id + '"><span class="kbn">' + (full ? ic('check', 18, '#fff') : i + 1) + '</span><span class="kbt"><b>' + esc(b.t) + '</b><small>' + esc(b.d) + '</small><span class="kbpr"><i style="width:' + Math.round(bd / b.p.length * 100) + '%"></i></span></span><span class="kbc">' + bd + '/' + b.p.length + '</span></a>';
      }).join('');
      F.view('<div class="screen khub">' + F.topbar('Kelas Tajwid', 'Makhraj, sifat huruf, dan hukum bacaan', '#/') +
        '<section class="pad"><div class="khero"><div class="khtx"><div class="khl">Kemajuanmu</div><div class="khn"><b>' + done + '</b> dari ' + LES.length + ' pelajaran</div>' +
        '<div class="kbpr big"><i style="width:' + Math.round(done / LES.length * 100) + '%"></i></div><div class="khs">' + ic('star', 14, '#B7862A', true) + nStar + ' bintang pelajaran</div>' +
        (nxt ? '<a class="btn pur khgo" href="#/kelas/p/' + nxt.id + '"><small>' + (done ? 'Lanjut' : 'Mulai') + '</small>' + esc(nxt.t) + '</a>' : '<a class="btn pur" href="#/kelas/ulang">Ulang cepat</a>') + '</div>' +
        '<div class="khc">' + F.char('fa', 'mushaf', 132, 'Fa membaca') + '</div></div></section>' +
        '<div class="pad hsec"><h2>Kenali huruf</h2></div>' +
        '<section class="pad kduo"><a class="kbig mk" href="#/kelas/makhraj">' + mouthMini() + '<b>Makhraj huruf</b><small>17 tempat keluarnya huruf' + (mkN ? ' · ' + mkN + ' sudah dibuka' : '') + '</small></a>' +
        '<a class="kbig sf" href="#/kelas/sifat"><span class="ksfl ar" aria-hidden="true">ق ص ش</span><b>Sifat huruf</b><small>Tebal, tipis, desis, memantul, dan lainnya</small></a></section>' +
        '<div class="pad hsec"><h2>Hukum bacaan</h2></div><section class="pad kbabs">' + babs + '</section>' +
        '<div class="pad hsec"><h2>Latihan</h2></div><section class="pad kduo">' +
        '<a class="kbig ar2" href="#/kelas/arena">' + ic('flame', 26, '#B4486A') + '<b>Arena tajwid</b><small>7 permainan, termasuk Duel Kilat untuk berdua</small></a>' +
        (done >= 2 ? '<a class="kbig ul" href="#/kelas/ulang">' + ic('repeat', 26, '#3F5F45') + '<b>Ulang cepat</b><small>8 soal dari pelajaran yang sudah selesai</small></a>' : '<div class="kbig ul off">' + ic('repeat', 26, '#6B6480') + '<b>Ulang cepat</b><small>Terbuka setelah 2 pelajaran selesai</small></div>') +
        '</section></div>' + F.nav(''));
    }).catch(function () { F.errorView('Kelas Tajwid gagal dimuat.'); });
  }
  function mouthMini() { return '<svg class="kmini" viewBox="40 40 220 220" width="64" height="64" aria-hidden="true">' + HEAD + '</svg>'; }

  function babPage(id) {
    kelasData().then(function () {
      var b = BBY[id]; if (!b) { location.hash = BACK_K; return; }
      var P = K().p;
      F.view('<div class="screen">' + F.topbar(esc(b.t), esc(b.d), BACK_K) +
        '<section class="pad list kless">' + b.p.map(function (p, i) {
          var s = P[p.id] || 0;
          return '<a class="item" href="#/kelas/p/' + p.id + '"><span class="kln" style="background:' + p.w + '">' + (i + 1) + '</span><span style="flex:1;min-width:0"><b>' + esc(p.t) + '</b><br><span class="ar kla">' + esc(p.ar) + '</span></span><span class="klst" aria-label="' + s + ' dari 3 bintang">' + [1, 2, 3].map(function (k) { return ic('star', 16, k <= s ? '#E2B33C' : '#DDD5EC', k <= s); }).join('') + '</span></a>';
        }).join('') + '</section></div>' + F.nav(''));
    });
  }

  /* ---------- pelajaran: Kartu, Dengar, Tiru, Cari, Uji ---------- */
  var STEPS = [['kartu', 'Kartu'], ['dengar', 'Dengar'], ['tiru', 'Tiru'], ['cari', 'Cari'], ['uji', 'Uji']];
  function lesson(id) {
    F.loadingView('Menyiapkan pelajaran…');
    kelasData().then(function () {
      var p = LBY[id]; if (!p) { location.hash = BACK_K; return; }
      return needS(p.c.map(function (c) { return c[0]; })).then(function () { runLesson(p); });
    }).catch(function () { F.errorView('Pelajaran gagal dimuat. Contoh ayat butuh data surah.'); });
  }
  function runLesson(p) {
    var exs = p.c.map(function (c) { return ex(p, c); }).filter(Boolean), step = 0, heard = {}, ti = 0;
    var back = '#/kelas/bab/' + p.bab.id;
    function frame(inner, foot) {
      F.view('<div class="screen full kles"><header class="topbar"><a class="iconbtn" style="background:var(--tint)" href="' + back + '" aria-label="Kembali">' + ic('back', 22) + '</a><div style="flex:1;min-width:0"><h1>' + esc(p.t) + '</h1><div class="muted" style="font-size:12px">' + esc(p.bab.t) + '</div></div></header>' +
        '<nav class="pad ksteps" aria-label="Langkah pelajaran">' + STEPS.map(function (s, i) { return '<button class="kstep' + (i === step ? ' cur' : i < step ? ' done' : '') + '" data-step="' + i + '"' + (i === step ? ' aria-current="step"' : '') + '><i>' + (i < step ? ic('check', 13, '#fff') : i + 1) + '</i>' + s[1] + '</button>'; }).join('') + '</nav>' +
        '<section class="pad kbody">' + inner + '</section>' + (foot ? '<footer class="kfoot">' + foot + '</footer>' : '') + '</div>');
      qa('[data-step]').forEach(function (b) { b.addEventListener('click', function () { var t = +b.dataset.step; if (t !== step) { step = t; show(); } }); });
      var nx = q('[data-act="next"]'); if (nx) nx.addEventListener('click', function () { step++; show(); });
    }
    function show() { [kartu, dengar, tiru, cari, uji][step](); }
    function wordBtn(e, big) { return '<button class="kword ar' + (big ? ' big' : '') + '" data-w="' + exs.indexOf(e) + '" aria-label="Dengarkan kata ' + esc(e.w) + '">' + exWord(e) + '</button>'; }
    function bindWords() { qa('[data-w]').forEach(function (b) { b.addEventListener('click', function () { var e = exs[+b.dataset.w]; heard[+b.dataset.w] = 1; playWord(e.s, e.a, e.wn, b); var r = b.closest('.kexr'); if (r) r.classList.add('heard'); }); }); }
    function kartu() {
      var L = letterSet(p.h), e = exs[0];
      frame('<article class="kcard" style="--kc:' + p.w + '"><div class="kcar ar">' + esc(p.ar) + '</div><h2>' + esc(p.t) + '</h2><p>' + esc(p.k) + '</p>' +
        (L ? '<div class="klbl">Hurufnya</div><div class="kletters ar">' + L.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' : '<div class="klbl">Ciri</div><div class="kpat ar">' + esc(p.h) + '</div>') +
        (p.hk ? '<div class="klbl">Panjang bacaan</div><div class="khk"><b>' + esc(p.hk) + ' harakat</b>' + beats(String(p.hk).split('/')[0]) + '<button class="btn soft ksm" data-act="beat">' + ic('play', 14, '#54409F', true) + 'Ketukan</button></div>' : '') +
        '</article>' +
        (e ? '<div class="kfirst"><div class="klbl">Contoh</div>' + wordBtn(e, true) + '<div class="muted kref">' + ref(e) + ' · ketuk kata untuk mendengar</div></div>' : '') +
        '<div class="ktip"><b>' + ic('bulb', 18, '#9A6A00') + 'Cara membaca</b><p>' + esc(p.tip) + '</p></div>',
        '<button class="btn pur block" data-act="next">Lanjut ke Dengar</button>');
      bindWords();
      var bt = q('[data-act="beat"]'); if (bt) bt.addEventListener('click', function () { tapBeats(String(p.hk).split('/')[0], q('.khk .kbeat')); });
    }
    function dengar() {
      frame('<p class="kintro">Ketuk tiap kata untuk mendengar bacaan qari. Bagian berwarna adalah tempat hukum <b>' + esc(p.t) + '</b>.</p>' +
        '<div class="kexs">' + exs.map(function (e, k) {
          var pv = prevW(e.ws, e.i), nx = nextW(e.ws, e.i);
          return '<div class="kexr' + (heard[k] ? ' heard' : '') + '"><div class="kctx ar">' + (pv ? '<span class="kdim">' + esc(pv) + '</span> ' : '') + wordBtn(e) + (nx ? ' <span class="kdim">' + esc(nx) + '</span>' : '') + '</div>' +
            '<div class="kexm"><span class="muted">' + ref(e) + '</span><button class="kayb" data-ay="' + k + '" aria-label="Putar ayat ' + e.s + ':' + e.a + '">' + ic('play', 14, '#54409F', true) + 'Ayat</button><i class="kchk" aria-hidden="true">' + ic('check', 14, '#fff') + '</i></div></div>';
        }).join('') + '</div>',
        '<button class="btn pur block" data-act="next">Lanjut ke Tiru</button>');
      bindWords();
      qa('[data-ay]').forEach(function (b) { b.addEventListener('click', function () { var e = exs[+b.dataset.ay]; if (b.classList.contains('playing')) { auStop(); return; } playAyah(e.s, e.a, b); }); });
    }
    function tiru() {
      var e = exs[ti % exs.length], can = recOK();
      frame('<p class="kintro">Dengarkan contoh, lalu rekam suaramu dan bandingkan. Ulangi sampai bacaanmu terdengar sama.</p>' +
        '<div class="ktiru"><div class="ktnav"><button class="iconbtn" data-tn="-1" aria-label="Contoh sebelumnya">' + ic('back', 20) + '</button><span class="muted">Contoh ' + (ti % exs.length + 1) + ' dari ' + exs.length + '</span><button class="iconbtn" data-tn="1" aria-label="Contoh berikutnya">' + ic('chevron', 20) + '</button></div>' +
        '<div class="ktw ar">' + exWord(e) + '</div><div class="muted kref">' + ref(e) + '</div>' +
        '<div class="ktbtns"><button class="ktb" data-t="dengar">' + ic('ear', 24, '#54409F') + '<span>Dengar contoh</span></button>' +
        (can ? '<button class="ktb rec" data-t="rekam">' + ic('mic', 24, '#B4486A') + '<span>Rekam</span></button><button class="ktb" data-t="putar" disabled>' + ic('play', 24, '#3F5F45', true) + '<span>Suaraku</span></button>' : '') + '</div>' +
        (can ? '<button class="btn soft block kcmp" data-t="banding" disabled>' + ic('repeat', 18, '#54409F') + 'Bandingkan: contoh lalu suaraku</button>' : '<p class="knote">Perekam suara belum tersedia di perangkat ini. Dengarkan contoh, lalu tirukan dengan suara keras.</p>') +
        '<p class="ktsay" role="status" aria-live="polite"></p></div>',
        '<button class="btn pur block" data-act="next">Lanjut ke Cari</button>');
      REC.has = false; if (REC.url) { URL.revokeObjectURL(REC.url); REC.url = null; } REC.state = 'idle';
      qa('[data-tn]').forEach(function (b) { b.addEventListener('click', function () { ti = (ti + +b.dataset.tn + exs.length) % exs.length; tiru(); }); });
      var say = q('.ktsay'), bRec = q('[data-t="rekam"]'), bPut = q('[data-t="putar"]'), bCmp = q('[data-t="banding"]');
      function setRec(on) {
        REC.state = on ? 'rec' : (REC.has ? 'done' : 'idle');
        if (!bRec) return;
        bRec.classList.toggle('on', on); bRec.querySelector('span').textContent = on ? 'Berhenti' : (REC.has ? 'Rekam ulang' : 'Rekam');
        bRec.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (bPut) bPut.disabled = on || !REC.has; if (bCmp) bCmp.disabled = on || !REC.has;
        say.textContent = on ? 'Merekam… baca kata di atas, lalu ketuk Berhenti.' : REC.has ? 'Rekaman siap. Ketuk Suaraku atau Bandingkan.' : '';
      }
      function playMine(done) {
        if (nativeRec()) { REC.after = done; try { FaMaNative.recPlay(); } catch (x) { if (done) done(); } return; }
        if (REC.url) playSrc(REC.url, bPut, function () { if (done) done(); });
      }
      F.on('rec', function (v) {
        if (v === 'start') setRec(true);
        else if (v === 'stop') { REC.has = true; setRec(false); }
        else if (v === 'short') { setRec(false); say.textContent = 'Rekaman terlalu singkat. Tahan sebentar sambil membaca, lalu ketuk Berhenti.'; }
        else if (v === 'izin') { setRec(false); say.textContent = 'Izinkan mikrofon supaya FaMa bisa merekam suaramu.'; }
        else if (v === 'play') { if (bPut) bPut.classList.add('playing'); }
        else if (v === 'end' || v === 'none' || v === 'error') { if (bPut) bPut.classList.remove('playing'); if (v === 'error') say.textContent = 'Perekam bermasalah. Coba sekali lagi.'; var f = REC.after; REC.after = null; if (f && v === 'end') f(); }
      });
      q('[data-t="dengar"]').addEventListener('click', function () { playWord(e.s, e.a, e.wn, this); });
      if (bRec) bRec.addEventListener('click', function () {
        auStop();
        if (REC.state === 'rec') { if (nativeRec()) FaMaNative.recStop(); else webRecStop(); return; }
        if (nativeRec()) { FaMaNative.recStart(); return; }
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
          var chunks = []; REC.stream = s; REC.mr = new MediaRecorder(s);
          REC.mr.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
          REC.mr.onstop = function () { if (REC.url) URL.revokeObjectURL(REC.url); REC.url = URL.createObjectURL(new Blob(chunks, { type: REC.mr.mimeType || 'audio/webm' })); REC.has = chunks.length > 0; setRec(false); };
          REC.mr.start(); setRec(true); later(function () { if (REC.state === 'rec') webRecStop(); }, 30000);
        }).catch(function () { say.textContent = 'Izinkan mikrofon supaya FaMa bisa merekam suaramu.'; });
      });
      if (bPut) bPut.addEventListener('click', function () { playMine(); });
      if (bCmp) bCmp.addEventListener('click', function () { say.textContent = 'Contoh…'; playWord(e.s, e.a, e.wn, q('[data-t="dengar"]'), function () { say.textContent = 'Suaramu…'; later(function () { playMine(function () { say.textContent = 'Sudah mirip? Kalau belum, rekam ulang.'; }); }, 350); }); });
    }
    function cari() {
      var pool = shuf(exs).slice(0, 3), r = 0, miss = 0;
      function one() {
        var e = pool[r], lo = Math.max(0, e.i - 4), hi = Math.min(e.ws.length, e.i + 5), solved = false;
        frame('<p class="kintro">Ketuk kata yang mengandung <b style="color:' + p.w + '">' + esc(p.t) + '</b>. Soal ' + (r + 1) + ' dari ' + pool.length + '.</p>' +
          '<div class="kayah ar" dir="rtl">' + (lo > 0 ? '<span class="kdim">…</span>' : '') + e.ws.slice(lo, hi).map(function (w, k) { var i = lo + k; return isWord(w) ? '<button class="kaw" data-i="' + i + '">' + esc(w) + '</button>' : '<span class="kdim">' + esc(w) + '</span>'; }).join(' ') + (hi < e.ws.length ? '<span class="kdim">…</span>' : '') + '</div>' +
          '<div class="muted kref" style="text-align:center">' + ref(e) + '</div><p class="ksay" role="status" aria-live="polite"></p>',
          '<button class="btn pur block" data-act="next" disabled>' + (r + 1 < pool.length ? 'Soal berikutnya' : 'Lanjut ke Uji') + '</button>');
        var nb = q('[data-act="next"]');
        nb.replaceWith(nb.cloneNode(true)); nb = q('[data-act="next"]');
        nb.addEventListener('click', function () { if (r + 1 < pool.length) { r++; one(); } else { step++; show(); } });
        qa('.kaw').forEach(function (b) {
          b.addEventListener('click', function () {
            if (solved) return;
            var i = +b.dataset.i, ok = i === e.i || detect(p.id, e.ws, i);
            if (ok) {
              solved = true; F.FX.ok(0);
              var tb = q('.kaw[data-i="' + e.i + '"]');
              b.classList.add('ok'); if (i === e.i) b.innerHTML = exWord(e); if (tb && tb !== b) { tb.classList.add('ok'); tb.innerHTML = exWord(e); }
              q('.ksay').textContent = i === e.i ? 'Benar! ' + p.tip : 'Benar, kata ini juga mengandung ' + p.t + '.';
              nb.disabled = false; nb.focus();
            } else { miss++; F.FX.no(); b.classList.add('no'); later(function () { b.classList.remove('no'); }, 450); q('.ksay').textContent = 'Belum tepat. Cari ciri: ' + p.h + '.'; }
          });
        });
      }
      one();
    }
    function uji() {
      var qs = ujiQs(p, exs), k = 0, score = 0;
      function one() {
        var Q = qs[k];
        frame('<div class="kuji"><div class="muted kun">Soal ' + (k + 1) + ' dari ' + qs.length + '</div><h2>' + esc(Q.prompt) + '</h2>' + (Q.show || '') + '</div>' + optHTML(Q.opts, Q.ar) + '<p class="ksay" role="status" aria-live="polite"></p>',
          '<button class="btn pur block" data-act="nextq" disabled>' + (k + 1 < qs.length ? 'Soal berikutnya' : 'Lihat hasil') + '</button>');
        var sw = q('[data-act="play"]'); if (sw) sw.addEventListener('click', function () { var e = Q.e; playWord(e.s, e.a, e.wn, sw); });
        var nb = q('[data-act="nextq"]');
        bindOpts(Q.ok, function (right) { if (right) score++; q('.ksay').textContent = right ? 'Benar!' : 'Jawaban yang benar: ' + (Q.ar ? '' : Q.opts[Q.ok]); nb.disabled = false; nb.focus(); });
        nb.addEventListener('click', function () { if (k + 1 < qs.length) { k++; one(); } else finish(); });
      }
      function finish() {
        var stars = score === qs.length ? 3 : score >= qs.length - 1 ? 2 : score >= 3 ? 1 : 0, prev = K().p[p.id] || 0, gain = Math.max(0, stars - prev);
        if (stars > prev) K().p[p.id] = stars;
        addStars(gain); save();
        var nxt = LES[LES.indexOf(p) + 1];
        result({ back: '#/kelas/bab/' + p.bab.id, backLabel: 'Kembali ke ' + p.bab.t, title: stars === 3 ? 'Sempurna!' : stars ? 'Pelajaran selesai' : 'Coba sekali lagi',
          text: stars ? (stars === 3 ? 'Kamu sudah paham ' + p.t + '.' : 'Ulangi Uji untuk meraih 3 bintang.') : 'Butuh 3 jawaban benar untuk menyelesaikan pelajaran ini. Lihat lagi kartu dan contohnya.',
          stats: [[score + '/' + qs.length, 'Benar'], [stars + '/3', 'Bintang'], ['+' + gain, 'Bintang baru', true]],
          againLabel: stars && nxt ? 'Pelajaran berikutnya' : 'Ulangi pelajaran', who: 'fa', score: score, total: qs.length,
          again: function () { if (stars && nxt) location.hash = '#/kelas/p/' + nxt.id; else { step = 0; show(); } } });
      }
      one();
    }
    show();
  }
  var HK_ALL = ['2', '4-5', '2-5', '2-6', '6'];
  function ujiQs(p, exs) {
    var qs = [], same = p.bab.p.filter(function (x) { return x !== p; });
    function others(n) { var o = shuf(same).concat(shuf(LES.filter(function (x) { return x.bab !== p.bab && x.bab.id !== 'waqaf'; }))); var seen = {}, out = []; o.forEach(function (x) { if (!seen[x.t] && x.t !== p.t && out.length < n) { seen[x.t] = 1; out.push(x); } }); return out; }
    function mk(prompt, show, correct, wrong, ar, e) { var opts = shuf([correct].concat(wrong.slice(0, 3))); return { prompt: prompt, show: show, opts: opts, ok: opts.indexOf(correct), ar: ar, e: e }; }
    function aQ(e) { return mk('Kata berwarna ini dibaca dengan hukum apa?', '<button class="kword ar big" data-act="play" aria-label="Dengarkan kata">' + exWord(e) + '</button><div class="muted kref">' + ref(e) + '</div>', p.t, others(3).map(function (x) { return x.t; }), false, e); }
    var E2 = shuf(exs);
    if (E2[0]) qs.push(aQ(E2[0]));
    var L = letterSet(p.h);
    if (L && L.length < 20) { var c = pick(L), w = shuf(LETTERS.filter(function (x) { return L.indexOf(x) < 0; })).slice(0, 3); qs.push(mk('Huruf mana yang termasuk huruf ' + p.t + '?', '', '<span class="kbigl">' + c + '</span>', w.map(function (x) { return '<span class="kbigl">' + x + '</span>'; }), true)); }
    if (p.hk && String(p.hk).indexOf('/') < 0) qs.push(mk('Berapa harakat panjang ' + p.t + '?', '', p.hk + ' harakat', shuf(HK_ALL.filter(function (h) { return h !== String(p.hk); })).map(function (h) { return h + ' harakat'; }), false));
    var tips = others(3).filter(function (x) { return x.tip !== p.tip; }).map(function (x) { return x.tip; });
    qs.push(mk('Bagaimana cara membaca ' + p.t + '?', '', p.tip, tips, false));
    if (E2[1]) qs.push(aQ(E2[1]));
    var i = 2; while (qs.length < 5 && E2[i]) qs.push(aQ(E2[i++]));
    return qs.slice(0, 5);
  }

  /* ---------- makhraj: gambar mulut dari samping (wajah menghadap kiri) ---------- */
  var HEAD =
    '<path class="mh-skin" d="M262 6C200 2 112 8 86 40c-10 12-14 26-16 38-2 10-12 20-24 32-6 6-6 12 2 14l8 2c-4 6-6 12-4 18 2 4 2 6-2 10 4 4 4 10 4 14 2 6 6 10 8 14 4 18 18 28 44 30l46 4c24 4 40 24 44 78h66V6z"/>' +
    '<path class="mh-nose" d="M54 118C76 86 116 62 172 66c28 2 44 20 46 46-30-8-74-8-118 0-18 4-34 8-46 6z"/>' +
    '<path class="mh-mouth" d="M78 140c30-18 92-24 132-8l22 24 6 136h-28l-4-84c-12-30-60-46-128-54z"/>' +
    '<path class="mh-tongue" d="M76 160c8-14 34-26 66-28 30-2 52 6 60 22 6 16 6 40 12 62l-24 4c-24-10-56-30-110-52-6-2-8-4-4-8z"/>' +
    '<path class="mh-pal" d="M76 134c20-14 54-20 90-16 22 2 38 10 44 26 2 6 0 10-6 8-4-2-4-6-6-10"/>' +
    '<path class="mh-teeth" d="M66 129q5-3 10 0l-1 13q-4 4-8 0zM68 169q4 2 9 0l-1-11q-4-3-7 0z"/>' +
    '<path class="mh-lips" d="M58 126c-6 4-8 10-6 16M60 152c-6 4-8 10-4 16"/>' +
    '<path class="mh-thr" d="M232 150l8 146M212 226l2 70"/><path class="mh-vf" d="M214 262h24"/>';
  /* ---------- animasi Makhraj 3D (makhraj3d.ebooksunnah.com) ----------
     Animasi milik Makhraj 3D, ditampilkan langsung dari situsnya (tidak disalin ke FaMa), jadi butuh internet. */
  var M3D = 'https://makhraj3d.ebooksunnah.com/', M3D_ID = { 'ء': 'hamzah', 'أ': 'hamzah', 'إ': 'hamzah', 'ب': 'ba', 'ت': 'ta', 'ث': 'tsa', 'ج': 'jim', 'ح': 'ha-h', 'خ': 'kha', 'د': 'dal', 'ذ': 'dzal', 'ر': 'ra', 'ز': 'zay', 'س': 'sin', 'ش': 'syin', 'ص': 'shad', 'ض': 'dhad', 'ط': 'tha', 'ظ': 'zha', 'ع': 'ain', 'غ': 'ghain', 'ف': 'fa', 'ق': 'qaf', 'ك': 'kaf', 'ل': 'lam', 'م': 'mim', 'ن': 'nun', 'ه': 'ha', 'و': 'wawu', 'ا': 'alif', 'ي': 'ya', 'ى': 'ya' };
  var M3D_CREDIT = 'Animasi: Makhraj 3D (makhraj3d.ebooksunnah.com) karya ms@ebooksunnah.com, dari ebook Makharijul Huruf dan Sifat-Sifatnya.';
  function m3dUrl(ch) { return M3D + '?huruf=' + (M3D_ID[ch] || 'alif'); }
  function firstLetter(str) { var m = String(str).match(/[ء-ي]/); return m ? m[0] : 'ا'; }
  function m3dInner(ch) {
    if (navigator.onLine === false) return '<div class="k3doff"><p>Animasi 3D butuh internet. Sambungkan HP ke internet, lalu ketuk Coba lagi.</p><button class="btn soft ksm" data-3dretry>Coba lagi</button></div>';
    return '<div class="k3dload" aria-hidden="true">Memuat animasi 3D…</div><iframe src="' + m3dUrl(ch) + '" title="Animasi makhraj huruf ' + esc(ch) + '" allow="fullscreen; autoplay" loading="eager" referrerpolicy="no-referrer"></iframe>';
  }
  function m3dCard(ch) {
    return '<div class="k3d" data-ch="' + esc(ch) + '"><div class="k3dbar"><span class="k3dt">Makhraj 3D · <b class="ar">' + esc(ch) + '</b></span>' +
      '<button class="iconbtn" data-3dfull aria-label="Layar penuh">' + ic('expand', 18, '#54409F') + '</button></div>' +
      '<div class="k3dbox">' + m3dInner(ch) + '</div><p class="k3dcr">' + esc(M3D_CREDIT) + ' <button class="k3dweb" data-3dweb>Buka di browser</button></p></div>';
  }
  function m3dBind(root) {
    root = root || $app;
    var card = root.querySelector('.k3d'); if (!card) return;
    var fr = card.querySelector('iframe'); if (fr) fr.addEventListener('load', function () { card.classList.add('ready'); });
    var rt = card.querySelector('[data-3dretry]'); if (rt) rt.addEventListener('click', function () { m3dSet(card.dataset.ch, true); });
    card.querySelector('[data-3dfull]').addEventListener('click', function () { m3dFull(card.dataset.ch); });
    card.querySelector('[data-3dweb]').addEventListener('click', function () { m3dWeb(card.dataset.ch); });
  }
  /* ganti huruf tanpa membangun ulang halaman */
  function m3dSet(ch, force) {
    var card = q('.k3d'); if (!card || (!force && card.dataset.ch === ch && card.querySelector('iframe'))) return;
    card.dataset.ch = ch; card.classList.remove('ready');
    card.querySelector('.k3dt b').textContent = ch;
    card.querySelector('.k3dbox').innerHTML = m3dInner(ch);
    var fr = card.querySelector('iframe'); if (fr) fr.addEventListener('load', function () { card.classList.add('ready'); });
    var rt = card.querySelector('[data-3dretry]'); if (rt) rt.addEventListener('click', function () { m3dSet(ch, true); });
  }
  function m3dWeb(ch) { var u = m3dUrl(ch); if (window.FaMaNative && window.FaMaNative.openUrl) window.FaMaNative.openUrl(u); else window.open(u, '_blank', 'noopener'); }
  function m3dFull(ch) {
    m3dClose();
    var d = document.createElement('div'); d.className = 'k3dfs'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Animasi makhraj 3D');
    d.innerHTML = '<div class="k3dfh"><button class="iconbtn" data-3dclose aria-label="Tutup">' + ic('close', 20, '#54409F') + '</button><span class="k3dt">Makhraj 3D · <b class="ar">' + esc(ch) + '</b></span><button class="k3dweb" data-3dweb>Buka di browser</button></div><div class="k3dbox">' + m3dInner(ch) + '</div><p class="k3dcr">' + esc(M3D_CREDIT) + '</p>';
    document.body.appendChild(d);
    d.querySelector('[data-3dclose]').addEventListener('click', m3dClose);
    d.querySelector('[data-3dweb]').addEventListener('click', function () { m3dWeb(ch); });
    var fr = d.querySelector('iframe'); if (fr) fr.addEventListener('load', function () { d.classList.add('ready'); });
    d.querySelector('[data-3dclose]').focus();
  }
  function m3dClose() { var d = document.querySelector('.k3dfs'); if (d) d.remove(); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') m3dClose(); });
  window.addEventListener('hashchange', m3dClose);

  function makhrajPage(qs) {
    kelasData().then(function (d) {
      var sel = MBY[(qs.match(/m=([a-z0-9]+)/) || [])[1]] || d.makhraj[0], area = sel[1];
      var areaOf = function (id) { return d.area.filter(function (a) { return a[0] === id; })[0]; };
      F.view('<div class="screen kmk">' + F.topbar('Makhraj huruf', '17 tempat keluarnya huruf hijaiyah', BACK_K, '<a class="btn soft ksm" href="#/kelas/makhraj/kuis">Kuis</a>') +
        '<section class="pad">' + m3dCard(firstLetter(sel[4])) + '</section>' +
        '<nav class="pad kareas" aria-label="Bagian">' + d.area.map(function (a) { return '<button class="chip" data-area="' + a[0] + '" style="--ac:' + AREA_COL[a[0]] + '">' + esc(a[1]) + '</button>'; }).join('') + '</nav>' +
        '<p class="pad kadesc"></p><div class="pad kmlist"></div><section class="pad"><article class="kmdet"></article></section></div>' + F.nav(''));
      m3dBind();
      function paint(letter) {
        K().mk[sel[0]] = 1; save();
        qa('[data-area]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.area === area ? 'true' : 'false'); });
        q('.kadesc').textContent = areaOf(area)[4];
        q('.kmlist').innerHTML = d.makhraj.filter(function (m) { return m[1] === area; }).map(function (m) { return '<button class="kmi' + (m === sel ? ' cur' : '') + '" data-m="' + m[0] + '" aria-pressed="' + (m === sel) + '"><span class="ar kmh">' + esc(m[4]) + '</span><span class="kmn">' + esc(m[2]) + '</span>' + (K().mk[m[0]] ? ic('check', 16, '#3F5F45') : '') + '</button>'; }).join('');
        var cur = letter || firstLetter(sel[4]);
        q('.kmdet').innerHTML = '<div class="kmt"><h2>' + esc(sel[2]) + '</h2><span class="ar">' + esc(sel[3]) + '</span></div><div class="muted" style="font-size:12.5px;margin-top:2px">' + esc(areaOf(sel[1])[1]) + '</div>' +
          '<div class="klbl">Hurufnya · ketuk untuk melihat animasinya</div><div class="kletters ar big">' + sel[4].split(' ').map(function (x) { return '<button class="kl3" data-l="' + esc(x) + '" aria-pressed="' + (firstLetter(x) === cur) + '" style="--kc:' + AREA_COL[sel[1]] + '">' + esc(x) + '</button>'; }).join('') + '</div>' +
          '<p>' + esc(sel[5]) + '</p>' +
          (sel[7] && sel[7].length ? '<div class="klbl">Contoh kata</div><div class="kmex">' + sel[7].map(function (w, k) { return w.length > 1 ? '<button class="kword ar" data-x="' + k + '" aria-label="Dengarkan ' + esc(w[0]) + '">' + esc(w[0]) + '</button>' : '<span class="kword ar">' + esc(w[0]) + '</span>'; }).join('') + '</div>' : '');
        m3dSet(cur);
        qa('[data-m]').forEach(function (b) { b.addEventListener('click', function () { sel = MBY[b.dataset.m]; F.FX.play('tap'); paint(); var c = q('.k3d'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' }); }); });
        qa('[data-l]').forEach(function (b) { b.addEventListener('click', function () { qa('[data-l]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); m3dSet(firstLetter(b.dataset.l)); F.FX.play('tap'); }); });
        qa('[data-x]').forEach(function (b) { b.addEventListener('click', function () { var w = sel[7][+b.dataset.x]; playWord(w[1], w[2], w[4], b); }); });
        history.replaceState(null, '', '#/kelas/makhraj?m=' + sel[0]);
      }
      qa('[data-area]').forEach(function (b) { b.addEventListener('click', function () { area = b.dataset.area; sel = d.makhraj.filter(function (m) { return m[1] === area; })[0]; F.FX.play('tap'); paint(); }); });
      paint();
    });
  }
  function makhrajKuis() {
    kelasData().then(function (d) {
      var letters = shuf(d.huruf.filter(function (h) { return MBY[h[1]]; })).slice(0, 8), k = 0, score = 0;
      function one() {
        var h = letters[k], m = MBY[h[1]], first = true;
        F.view('<div class="screen full kq">' + gTop('#/kelas/makhraj', { prog: k / letters.length }) +
          '<div class="pad kqh"><span class="kqbig ar">' + esc(h[0]) + '</span><div><h2>Dari mana huruf ini keluar?</h2><p class="muted" id="kqp">Langkah 1: pilih bagiannya.</p></div></div>' +
          '<div class="pad kqareas" role="group" aria-label="Bagian">' + d.area.map(function (a) { return '<button class="kqa" data-z="' + a[0] + '" style="--ac:' + AREA_COL[a[0]] + '"><b>' + esc(a[1]) + '</b><span class="ar">' + esc(a[2]) + '</span></button>'; }).join('') + '</div>' +
          '<div class="pad" id="kqo"></div><p class="pad ksay" role="status" aria-live="polite"></p><div class="pad" id="kqn"></div></div>');
        qa('.kqa').forEach(function (z) {
          z.addEventListener('click', function () {
            if (z.disabled) return;
            if (z.dataset.z === m[1]) {
              F.FX.ok(0); z.classList.add('ok'); q('.ksay').textContent = '';
              qa('.kqa').forEach(function (x) { x.disabled = true; });
              var opts = d.makhraj.filter(function (x) { return x[1] === m[1]; });
              if (opts.length === 1) { finishOne(); return; }
              var pickd = shuf(opts.filter(function (x) { return x !== m; })).slice(0, 3).concat([m]), names = shuf(pickd.map(function (x) { return x[2]; }));
              q('#kqp').textContent = 'Benar! Langkah 2: pilih tempat tepatnya.';
              q('#kqo').innerHTML = optHTML(names, false);
              bindOpts(names.indexOf(m[2]), function (right) { if (!right) first = false; finishOne(); });
            } else { first = false; F.FX.no(); z.classList.add('no'); later(function () { z.classList.remove('no'); }, 450); q('.ksay').textContent = 'Belum tepat. Coba bagian lain.'; }
          });
        });
        function finishOne() {
          if (first) score++;
          q('.ksay').innerHTML = '<b>' + esc(m[2]) + '</b> (' + esc(m[3]) + '). ' + esc(m[5]);
          q('#kqn').innerHTML = '<button class="btn soft block" data-3d>' + ic('play', 16, '#54409F', true) + 'Lihat animasi 3D huruf ' + esc(h[0]) + '</button><button class="btn pur block" data-nx style="margin-top:10px">' + (k + 1 < letters.length ? 'Huruf berikutnya' : 'Lihat hasil') + '</button>';
          q('[data-3d]').addEventListener('click', function () { m3dFull(firstLetter(h[0])); });
          var nb = q('[data-nx]'); nb.focus();
          nb.addEventListener('click', function () { if (k + 1 < letters.length) { k++; one(); } else done(); });
        }
      }
      function done() {
        var earned = score >= 7 ? 3 : score >= 5 ? 2 : score >= 3 ? 1 : 0; addStars(earned);
        K().best.mk = Math.max(K().best.mk || 0, score); save();
        result({ back: '#/kelas/makhraj', backLabel: 'Kembali ke makhraj', title: score === letters.length ? 'Sempurna!' : 'Kuis selesai', text: 'Jawaban dihitung benar bila bagian dan tempatnya tepat pada percobaan pertama.', stats: [[score + '/' + letters.length, 'Tepat'], [(K().best.mk || 0) + '', 'Terbaik'], ['+' + earned, 'Bintang', true]], score: score, total: letters.length, again: function () { makhrajKuis(); } });
      }
      one();
    });
  }

  /* ---------- sifat huruf ---------- */
  var SIFAT_NAME = {};
  function sifatPage() {
    kelasData().then(function (d) {
      d.pair.forEach(function (p) { SIFAT_NAME[p[0]] = p[1]; SIFAT_NAME[p[6]] = p[7]; }); d.single.forEach(function (s) { SIFAT_NAME[s[0]] = s[1]; });
      function rest(set) { var s = set.split(' ').map(function (x) { return /[اأإ]/.test(x) ? 'ء' : x; }); return LETTERS.filter(function (x) { return s.indexOf(x) < 0; }); }
      F.view('<div class="screen ksf">' + F.topbar('Sifat huruf', 'Cara huruf dibunyikan', BACK_K) +
        '<p class="pad kintro">Setiap huruf punya sifat. Sifat berpasangan saling berlawanan: tiap huruf pasti memiliki salah satunya.</p>' +
        '<div class="pad hsec"><h2>Sifat berpasangan</h2></div><section class="pad kpairs">' + d.pair.map(function (p, i) {
          var rs = p[0] === 'syiddah' ? rest(p[4] + ' ' + d.tawassuth).join(' ') : rest(p[4]).join(' ');
          return '<article class="kpair"><div class="kpt" role="tablist"><button role="tab" aria-selected="true" data-pp="' + i + ':0">' + esc(p[1]) + '</button><button role="tab" aria-selected="false" data-pp="' + i + ':1">' + esc(p[7]) + '</button></div>' +
            '<div class="kpb" data-pb="' + i + ':0"><div class="kpar ar">' + esc(p[2]) + '</div><p>' + esc(p[3]) + '</p><div class="kletters ar sm">' + p[4].split(' ').map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' + (p[5] !== p[4] ? '<div class="kmn2 ar">' + esc(p[5]) + '</div>' : '') + '</div>' +
            '<div class="kpb" data-pb="' + i + ':1" hidden><div class="kpar ar">' + esc(p[8]) + '</div><p>' + esc(p[9]) + '</p><div class="kletters ar sm">' + rs.split(' ').map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' + (p[0] === 'syiddah' ? '<p class="knote">Huruf <span class="ar">' + esc(d.tawassuth) + '</span> berada di tengah (tawassuth): tidak tertahan penuh, tidak mengalir penuh.</p>' : '') + '</div></article>';
        }).join('') + '</section>' +
        '<div class="pad hsec"><h2>Sifat tunggal</h2></div><section class="pad ksingles">' + d.single.map(function (s) { return '<article class="ksg"><div><b>' + esc(s[1]) + '</b> <span class="ar">' + esc(s[2]) + '</span></div><p>' + esc(s[3]) + '</p><div class="kletters ar sm">' + s[4].split(' ').map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div></article>'; }).join('') + '</section>' +
        '<div class="pad hsec"><h2>Kartu huruf</h2><p class="muted" style="margin:-4px 0 10px;font-size:13px">Ketuk huruf untuk melihat makhraj dan sifatnya.</p></div>' +
        '<section class="pad kgrid">' + d.huruf.map(function (h, i) { return '<button class="kgl ar" data-h="' + i + '">' + esc(h[0]) + '</button>'; }).join('') + '</section>' +
        '<section class="pad" style="margin-top:16px"><a class="btn soft block" href="#/kelas/main/cocok">' + ic('puzzle', 18, '#54409F') + 'Main Cocokkan Sifat</a></section></div>' + F.nav(''));
      qa('[data-pp]').forEach(function (b) { b.addEventListener('click', function () { var a = b.dataset.pp.split(':'); qa('[data-pp^="' + a[0] + ':"]').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); }); qa('[data-pb^="' + a[0] + ':"]').forEach(function (x) { x.hidden = x.dataset.pb !== b.dataset.pp; }); F.FX.play('tap'); }); });
      qa('[data-h]').forEach(function (b) {
        b.addEventListener('click', function () {
          var h = d.huruf[+b.dataset.h], m = MBY[h[1]];
          F.openSheet('<div class="khsheet"><div class="khbig ar">' + esc(h[0]) + '</div>' + (m ? '<button class="btn soft block" data-3dh="' + esc(h[0]) + '" style="margin-bottom:12px">' + ic('play', 16, '#54409F', true) + 'Lihat animasi 3D</button><h3>' + esc(m[2]) + ' <span class="ar">' + esc(m[3]) + '</span></h3><p>' + esc(m[5]) + '</p>' : '') +
            '<div class="klbl">Sifat</div><div class="ksch">' + h[2].map(function (s) { return '<span>' + esc(SIFAT_NAME[s] || s) + '</span>'; }).join('') + '</div>' +
            (m ? '<a class="btn soft block" href="#/kelas/makhraj?m=' + m[0] + '" data-close>Buka di halaman makhraj</a>' : '') + '</div>');
          var b3 = document.querySelector('[data-3dh]'); if (b3) b3.addEventListener('click', function () { var ch = firstLetter(b3.dataset['3dh']); F.closeSheet(); m3dFull(ch); });
        });
      });
    });
  }

  /* ---------- Arena tajwid ---------- */
  var GAMES = [
    ['warnai', 'Warnai Mushaf', 'Tebak hukum tiap bagian ayat sampai seluruh ayat berwarna.', 'book', '#6A55C2'],
    ['tebak', 'Tebak Hukum', 'Kata berwarna dari ayat asli, pilih hukumnya.', 'search', '#B4486A'],
    ['harakat', 'Hitung Harakat', 'Berapa ketukan bacaan mad ini?', 'repeat', '#B7862A'],
    ['tebal', 'Tebal atau Tipis', 'Huruf dan kata: dibaca tebal atau tipis?', 'mosque', '#2F7A8A'],
    ['pemburu', 'Pemburu Huruf', 'Temukan semua huruf dari kelompok yang diminta.', 'grid', '#3F5F45'],
    ['cocok', 'Cocokkan Sifat', 'Pasangkan nama sifat dengan hurufnya.', 'puzzle', '#8C4A52'],
    ['duel', 'Duel Kilat', '60 detik. Main sendiri atau berdua di satu HP.', 'flame', '#C0392B']
  ];
  function arena() {
    kelasData().then(function () {
      var B = K().best;
      F.view('<div class="screen">' + F.topbar('Arena tajwid', '3 nyawa tiap permainan, bintang untuk skor bagus', BACK_K) +
        '<section class="pad kgames">' + GAMES.map(function (g) {
          return '<a class="kgame" href="#/kelas/main/' + g[0] + '" style="--gc:' + g[4] + '"><span class="kgi">' + ic(g[3], 24, '#fff') + '</span><span style="flex:1;min-width:0"><b>' + g[1] + '</b><small>' + g[2] + '</small></span>' + (B[g[0]] ? '<span class="kgb">Terbaik ' + B[g[0]] + '</span>' : '') + '</a>';
        }).join('') + '</section></div>' + F.nav(''));
    });
  }
  /* kumpulan contoh acak dari pelajaran (surahnya dimuat dulu) */
  function examplePool(filter, n) {
    var all = []; LES.forEach(function (p) { if (filter(p)) p.c.forEach(function (c) { all.push([p, c]); }); });
    all = shuf(all).slice(0, n);
    return needS(all.map(function (x) { return x[1][0]; })).then(function () { return all.map(function (x) { return ex(x[0], x[1]); }).filter(Boolean); });
  }
  function noWaqaf(p) { return p.bab.id !== 'waqaf'; }
  function tebakQ(e, nOpt) {
    var wrong = shuf(e.p.bab.p.filter(function (x) { return x !== e.p; }).concat(shuf(LES.filter(function (x) { return x.bab !== e.p.bab && noWaqaf(x); })).slice(0, 4))).map(function (x) { return x.t; }).filter(function (t, i, a) { return t !== e.p.t && a.indexOf(t) === i; });
    var opts = shuf([e.p.t].concat(wrong.slice(0, (nOpt || 4) - 1)));
    return { prompt: 'Hukum apa pada bagian berwarna?', show: '<button class="kword ar big" data-act="play" aria-label="Dengarkan kata">' + exWord(e) + '</button><div class="muted kref">' + ref(e) + '</div>', opts: opts, ok: opts.indexOf(e.p.t), e: e };
  }
  function hkOf(e) { if (e.p.id === 'shilah') return /^[ءأإ]/.test(nextW(e.ws, e.i)) ? '4-5' : '2'; return String(e.p.hk); }
  function harakatQ(e, nOpt) {
    var c = hkOf(e), opts = shuf([c].concat(shuf(HK_ALL.filter(function (h) { return h !== c; })).slice(0, (nOpt || 4) - 1)));
    return { prompt: 'Berapa harakat bacaan berwarna?', show: '<button class="kword ar big" data-act="play" aria-label="Dengarkan kata">' + exWord(e) + '</button><div class="muted kref">' + esc(e.p.t) + ' · ' + ref(e) + '</div>', opts: opts.map(function (h) { return h + ' harakat'; }), ok: opts.indexOf(c), e: e };
  }
  var TEBAL = 'خ ص ض غ ط ق ظ'.split(' '), TIPIS = 'ب ت ث ج ح د ذ ز س ش ع ف ك م ن ه و ي ء'.split(' ');
  function tebalQ(e) {
    if (e) { var tb = /tafkhim/.test(e.p.id); return { prompt: 'Bagian berwarna dibaca…', show: '<button class="kword ar big" data-act="play" aria-label="Dengarkan kata">' + exWord(e) + '</button><div class="muted kref">' + ref(e) + '</div>', opts: ['Tebal', 'Tipis'], ok: tb ? 0 : 1, e: e, why: e.p.k }; }
    var t = Math.random() < 0.5, L = pick(t ? TEBAL : TIPIS);
    return { prompt: 'Huruf ini dibaca…', show: '<div class="kqbig ar solo">' + L + 'َ</div>', opts: ['Tebal', 'Tipis'], ok: t ? 0 : 1, why: t ? 'Huruf isti\'la: pangkal lidah terangkat, dibaca tebal.' : 'Huruf istifal: lidah turun, dibaca tipis.' };
  }
  function gameStart(id) {
    kelasData().then(function () {
      if (id === 'warnai') return warnai();
      if (id === 'pemburu') return pemburu();
      if (id === 'cocok') return cocok();
      if (id === 'duel') return duelMenu();
      var gen = id === 'harakat' ? examplePool(function (p) { return p.bab.id === 'mad'; }, 14).then(function (es) { return es.map(function (e) { return harakatQ(e); }); })
        : id === 'tebal' ? examplePool(function (p) { return /tafkhim|tarqiq/.test(p.id); }, 6).then(function (es) { var qs = es.map(function (e) { return tebalQ(e); }); for (var i = 0; i < 6; i++) qs.push(tebalQ()); return shuf(qs); })
        : examplePool(noWaqaf, 12).then(function (es) { return es.map(function (e) { return tebakQ(e); }); });
      F.loadingView('Menyiapkan permainan…');
      gen.then(function (qs) { quizGame(id, qs.slice(0, 10)); }).catch(function () { F.errorView('Permainan gagal dimuat.'); });
    });
  }
  /* permainan pilihan ganda dengan 3 nyawa (Tebak Hukum, Hitung Harakat, Tebal atau Tipis, Ulang cepat) */
  function quizGame(id, qs, opt) {
    opt = opt || {};
    var k = 0, score = 0, lives = opt.noHearts ? null : 3, streak = 0, back = opt.back || '#/kelas/arena', name = opt.title || (GAMES.filter(function (g) { return g[0] === id; })[0] || [0, ''])[1];
    function one() {
      var Q = qs[k];
      F.view('<div class="screen full kq">' + gTop(back, { hearts: lives, prog: k / qs.length }) +
        '<div class="kuji">' + '<div class="muted kun">' + esc(name) + ' · ' + (k + 1) + '/' + qs.length + '</div><h2>' + esc(Q.prompt) + '</h2>' + Q.show + '</div>' + optHTML(Q.opts, Q.ar) + '<p class="pad ksay" role="status" aria-live="polite"></p></div>');
      var sw = q('[data-act="play"]'); if (sw && Q.e) sw.addEventListener('click', function () { playWord(Q.e.s, Q.e.a, Q.e.wn, sw); });
      bindOpts(Q.ok, function (right) {
        if (right) { score++; streak++; } else { streak = 0; if (lives != null) { lives--; setHearts(lives); } }
        q('.ksay').textContent = right ? (Q.why || 'Benar!') : 'Jawaban: ' + Q.opts[Q.ok] + (Q.why ? '. ' + Q.why : '.');
        setProg((k + 1) / qs.length);
        later(function () { if (lives === 0 || k + 1 >= qs.length) end(); else { k++; one(); } }, right ? 1100 : 2100);
      });
    }
    function end() {
      var earned = score >= 9 ? 3 : score >= 6 ? 2 : score >= 3 ? 1 : 0; addStars(earned);
      K().best[id] = Math.max(K().best[id] || 0, score); save();
      result({ back: back, backLabel: opt.backLabel || 'Kembali ke Arena', title: lives === 0 ? 'Nyawa habis' : score === qs.length ? 'Sempurna!' : 'Selesai', text: lives === 0 ? 'Tidak apa-apa. Baca lagi pelajarannya, lalu coba lagi.' : 'Skor ' + score + ' dari ' + qs.length + '.', stats: [[score + '/' + qs.length, 'Benar'], [K().best[id] + '', 'Terbaik'], ['+' + earned, 'Bintang', true]], score: score, total: qs.length, again: function () { (opt.again || function () { gameStart(id); })(); } });
    }
    one();
  }

  /* Warnai Mushaf: tiap bagian bertanda di ayat ditebak hukumnya; bila benar, bagian itu berwarna */
  var CODE_L = { ghunnah: ['ghunnah', 'Ghunnah'], idgham: ['idgham', 'Idgham bighunnah'], idghamBila: ['idghambila', 'Idgham bilaghunnah'], idghamMimi: ['idghammimi', 'Idgham mimi'], idghamMutajanis: ['mutajanisain', 'Idgham mutajanisain'], idghamMutaqarib: ['mutaqaribain', 'Idgham mutaqaribain'], ikhfa: ['ikhfa', 'Ikhfa'], ikhfaSyafawi: ['ikhfasyafawi', 'Ikhfa syafawi'], iqlab: ['iqlab', 'Iqlab'], madLazim: ['lazim', 'Mad lazim'], madWajib: ['wajib', 'Mad wajib'], qalqalah: ['qsughra', 'Qalqalah'] };
  function warnai() {
    F.loadingView('Menyiapkan ayat…');
    var lives = 3, score = 0, total = 0, round = 0, ROUNDS = 3;
    function findAyah(tries) {
      var s = 78 + Math.floor(Math.random() * 37);
      return Promise.all([F.getSurah(s), F.getQC(s)]).then(function (r) {
        var d = r[0], qc = r[1]; SUR[s] = d;
        if (!qc || !qc.tj) throw 0;
        var cands = [];
        d.ayat.forEach(function (t, i) {
          var ws = t.split(' '), sp = (qc.tj[i] || []).filter(function (x) { return CODE_L[qc.codes[x[3]]]; });
          if (ws.length <= 14 && sp.length >= 2 && sp.length <= 5) cands.push({ s: s, a: i + 1, ws: ws, sp: sp.map(function (x) { return { i: x[0], st: x[1], en: x[2], code: qc.codes[x[3]] }; }) });
        });
        if (!cands.length) throw 0;
        return pick(cands);
      }).catch(function () { if (tries > 0) return findAyah(tries - 1); throw new Error('no'); });
    }
    function wordHTML(A, wi, solved, cur) {
      var w = A.ws[wi], parts = A.sp.map(function (x, k) { return [x, k]; }).filter(function (x) { return x[0].i === wi; }).sort(function (a, b) { return a[0].st - b[0].st; });
      if (!parts.length) return esc(w);
      var h = '', pos = 0;
      parts.forEach(function (pp) {
        var x = pp[0], k = pp[1]; if (x.st < pos) return;
        h += esc(w.slice(pos, x.st));
        var col = solved[k] ? LBY[CODE_L[x.code][0]].w : null;
        h += '<span class="khi' + (k === cur ? ' kcur' : '') + (solved[k] ? '' : ' kun2') + '"' + (col ? ' style="color:' + col + '"' : '') + '>' + esc(w.slice(x.st, x.en)) + '</span>'; pos = x.en;
      });
      return h + esc(w.slice(pos));
    }
    function play(A) {
      var solved = {}, cur = 0;
      A.sp.sort(function (a, b) { return a.i - b.i || a.st - b.st; });
      function draw() {
        var x = A.sp[cur], correct = CODE_L[x.code][1];
        var pool = shuf(Object.keys(CODE_L).filter(function (c) { return CODE_L[c][1] !== correct; }).map(function (c) { return CODE_L[c][1]; }));
        var opts = shuf([correct].concat(pool.slice(0, 3)));
        F.view('<div class="screen full kq">' + gTop('#/kelas/arena', { hearts: lives, prog: (round + cur / A.sp.length) / ROUNDS }) +
          '<div class="kuji"><div class="muted kun">Warnai Mushaf · ayat ' + (round + 1) + '/' + ROUNDS + ' · bagian ' + (cur + 1) + '/' + A.sp.length + '</div><h2>Hukum apa pada bagian yang bergaris?</h2>' +
          '<div class="kayah ar mushaf" dir="rtl">' + A.ws.map(function (w, i) { return isWord(w) ? '<span class="kaw0' + (A.sp[cur].i === i ? ' kcw' : '') + '">' + wordHTML(A, i, solved, cur) + '</span>' : '<span class="kdim">' + esc(w) + '</span>'; }).join(' ') + '</div><div class="muted kref" style="text-align:center">' + esc(SUR[A.s].latin) + ' ' + A.s + ':' + A.a + '</div></div>' +
          optHTML(opts) + '<p class="pad ksay" role="status" aria-live="polite"></p></div>');
        bindOpts(opts.indexOf(correct), function (right) {
          total++; if (right) score++; else { lives--; setHearts(lives); }
          solved[cur] = 1;
          var el = q('.kcur'); if (el) { el.classList.remove('kcur', 'kun2'); var cw = q('.kcw'); if (cw) cw.classList.remove('kcw'); el.style.color = LBY[CODE_L[x.code][0]].w; }
          q('.ksay').textContent = right ? 'Benar, ' + correct + '.' : 'Ini ' + correct + '.';
          later(function () {
            if (lives <= 0) return end();
            if (cur + 1 < A.sp.length) { cur++; draw(); }
            else { F.FX.play('done'); round++; if (round >= ROUNDS) end(); else next(); }
          }, right ? 1000 : 1900);
        });
      }
      draw();
    }
    function next() { findAyah(6).then(play).catch(function () { F.errorView('Data warna tajwid belum tersedia. Pastikan aplikasi sudah versi terbaru.'); }); }
    function end() {
      var r = total ? score / total : 0, earned = lives > 0 && r >= 0.9 ? 3 : r >= 0.7 ? 2 : r >= 0.4 ? 1 : 0; addStars(earned);
      K().best.warnai = Math.max(K().best.warnai || 0, score); save();
      result({ back: '#/kelas/arena', backLabel: 'Kembali ke Arena', title: lives <= 0 ? 'Nyawa habis' : 'Mushaf berwarna!', text: score + ' dari ' + total + ' bagian ditebak benar.', stats: [[score + '/' + total, 'Benar'], [K().best.warnai + '', 'Terbaik'], ['+' + earned, 'Bintang', true]], score: score, total: total || 1, again: warnai });
    }
    next();
  }

  /* Pemburu Huruf */
  function pemburu() {
    var d = KD, cats = [
      ['Huruf izhar halqi', LBY.izhar.h], ['Huruf qalqalah', 'ق ط ب ج د'], ['Huruf syamsiyah', LBY.syamsiyah.h], ['Huruf qamariyah', LBY.qamariyah.h],
      ['Huruf tebal (isti\'la)', d.pair.filter(function (p) { return p[0] === 'istila'; })[0][4]], ['Huruf shafir (berdesis)', 'ص ز س'], ['Huruf ikhfa haqiqi', LBY.ikhfa.h], ['Huruf idgham bighunnah', 'ي ن م و'],
      ['Huruf hams (napas mengalir)', d.pair.filter(function (p) { return p[0] === 'hams'; })[0][4]]
    ];
    var order = shuf(cats).slice(0, 5), r = 0, lives = 3, found = 0, misses = 0;
    function round() {
      var c = order[r], set = letterSet(c[1]), nIn = Math.min(set.length, 4 + Math.floor(Math.random() * 2)), ins = shuf(set).slice(0, nIn), outs = shuf(LETTERS.filter(function (x) { return set.indexOf(x) < 0; })).slice(0, 12 - nIn), tiles = shuf(ins.concat(outs)), left = ins.length;
      F.view('<div class="screen full kq">' + gTop('#/kelas/arena', { hearts: lives, prog: r / order.length }) +
        '<div class="kuji"><div class="muted kun">Pemburu Huruf · ' + (r + 1) + '/' + order.length + '</div><h2>Ketuk semua ' + esc(c[0]) + '</h2><p class="muted" id="pleft">Ada ' + left + ' huruf tersembunyi.</p></div>' +
        '<section class="pad khunt">' + tiles.map(function (t) { return '<button class="kht ar" data-l="' + t + '">' + t + '</button>'; }).join('') + '</section><p class="pad ksay" role="status" aria-live="polite"></p></div>');
      qa('.kht').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.disabled || lives <= 0) return;
          if (set.indexOf(b.dataset.l) >= 0) {
            b.disabled = true; b.classList.add('ok'); left--; found++; F.FX.ok(0);
            q('#pleft').textContent = left ? 'Tinggal ' + left + ' lagi.' : 'Semua ketemu!';
            if (!left) { F.FX.play('done'); later(function () { r++; if (r >= order.length) end(); else round(); }, 900); }
          } else {
            b.classList.add('no'); misses++; lives--; setHearts(lives); F.FX.no();
            later(function () { b.classList.remove('no'); }, 450);
            q('.ksay').textContent = b.dataset.l + ' bukan ' + c[0].replace(/^Huruf /, '') + '.';
            if (lives <= 0) later(end, 900);
          }
        });
      });
    }
    function end() {
      var earned = lives > 0 ? (misses === 0 ? 3 : misses === 1 ? 2 : 1) : 0; addStars(earned);
      K().best.pemburu = Math.max(K().best.pemburu || 0, found); save();
      result({ back: '#/kelas/arena', backLabel: 'Kembali ke Arena', title: lives > 0 ? 'Semua kelompok selesai!' : 'Nyawa habis', text: found + ' huruf ditemukan, ' + misses + ' ketukan keliru.', stats: [[found + '', 'Huruf'], [misses + '', 'Keliru'], ['+' + earned, 'Bintang', true]], score: lives > 0 ? 1 : 0, total: 1, again: pemburu });
    }
    round();
  }

  /* Cocokkan Sifat */
  function cocok() {
    var d = KD, groups = d.pair.map(function (p) { return [p[1], p[4]]; }).concat(d.single.map(function (s) { return [s[1], s[4]]; }));
    var rounds = [], g = shuf(groups); for (var i = 0; i + 4 <= g.length && rounds.length < 3; i += 4) rounds.push(g.slice(i, i + 4));
    var r = 0, lives = 3, misses = 0;
    function round() {
      var R4 = rounds[r], left = shuf(R4.map(function (x, k) { return k; })), right = shuf(R4.map(function (x, k) { return k; })), selL = null, matched = 0;
      F.view('<div class="screen full kq">' + gTop('#/kelas/arena', { hearts: lives, prog: r / rounds.length }) +
        '<div class="kuji"><div class="muted kun">Cocokkan Sifat · ' + (r + 1) + '/' + rounds.length + '</div><h2>Pasangkan sifat dengan hurufnya</h2><p class="muted">Ketuk nama sifat, lalu ketuk kelompok hurufnya.</p></div>' +
        '<section class="pad kmatch"><div class="kmc">' + left.map(function (k) { return '<button class="kmb" data-ml="' + k + '">' + esc(R4[k][0]) + '</button>'; }).join('') + '</div>' +
        '<div class="kmc">' + right.map(function (k) { return '<button class="kmb ar" data-mr="' + k + '">' + esc(R4[k][1]) + '</button>'; }).join('') + '</div></section><p class="pad ksay" role="status" aria-live="polite"></p></div>');
      qa('[data-ml]').forEach(function (b) { b.addEventListener('click', function () { if (b.disabled) return; qa('[data-ml]').forEach(function (x) { x.classList.toggle('sel', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); selL = +b.dataset.ml; F.FX.play('tap'); }); });
      qa('[data-mr]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.disabled) return;
          if (selL == null) { q('.ksay').textContent = 'Pilih nama sifat dulu di kolom kiri.'; return; }
          var lb = q('[data-ml="' + selL + '"]');
          if (+b.dataset.mr === selL) { b.disabled = lb.disabled = true; b.classList.add('ok'); lb.classList.add('ok'); lb.classList.remove('sel'); selL = null; matched++; F.FX.ok(0); if (matched === R4.length) { F.FX.play('done'); later(function () { r++; if (r >= rounds.length) end(); else round(); }, 800); } }
          else { misses++; lives--; setHearts(lives); F.FX.no(); b.classList.add('no'); later(function () { b.classList.remove('no'); }, 450); q('.ksay').textContent = 'Belum cocok. Lihat lagi hurufnya.'; if (lives <= 0) later(end, 800); }
        });
      });
    }
    function end() {
      var earned = lives > 0 ? (misses === 0 ? 3 : misses === 1 ? 2 : 1) : 0; addStars(earned);
      K().best.cocok = Math.max(K().best.cocok || 0, lives > 0 ? 3 - misses : 0); save();
      result({ back: '#/kelas/arena', backLabel: 'Kembali ke Arena', title: lives > 0 ? 'Semua cocok!' : 'Nyawa habis', text: misses ? misses + ' kali keliru. Buka halaman Sifat huruf untuk mengulang.' : 'Tanpa keliru sama sekali.', stats: [[(rounds.length * 4 - (lives > 0 ? 0 : 1)) + '', 'Pasangan'], [misses + '', 'Keliru'], ['+' + earned, 'Bintang', true]], score: lives > 0 ? 1 : 0, total: 1, again: cocok });
    }
    round();
  }

  /* Duel Kilat: 60 detik, dua pilihan. Sendiri (kejar skor terbaik) atau berdua di satu HP. */
  function duelMenu() {
    F.view('<div class="screen">' + F.topbar('Duel Kilat', '60 detik, jawab secepat mungkin', '#/kelas/arena') +
      '<section class="pad kduelm"><button class="kgame" data-dm="1" style="--gc:#6A55C2"><span class="kgi">' + ic('flame', 24, '#fff') + '</span><span style="flex:1"><b>Sendiri</b><small>Kejar skor terbaikmu' + (K().best.duel ? ': ' + K().best.duel : '') + '</small></span></button>' +
      '<button class="kgame" data-dm="2" style="--gc:#C0392B"><span class="kgi">' + ic('heart', 24, '#fff') + '</span><span style="flex:1"><b>Berdua</b><small>Letakkan HP di tengah. Yang lebih dulu benar dapat poin.</small></span></button></section>' +
      '<p class="pad kintro">Soal campuran: tebak hukum, hitung harakat, dan tebal atau tipis. Salah menjawab membuat giliranmu terkunci sebentar.</p></div>' + F.nav(''));
    qa('[data-dm]').forEach(function (b) { b.addEventListener('click', function () { F.loadingView('Menyiapkan soal…'); examplePool(noWaqaf, 40).then(function (es) { duel(+b.dataset.dm, es); }); }); });
  }
  function duelQ(es) {
    var t = Math.random(), e = pick(es);
    if (t < 0.25) return tebalQ();
    if (t < 0.45 && /mad/.test(e.p.bab.id)) return harakatQ(e, 2);
    if (t < 0.55) { var mt = es.filter(function (x) { return /tafkhim|tarqiq/.test(x.p.id); }); if (mt.length) return tebalQ(pick(mt)); }
    return tebakQ(e, 2);
  }
  function duel(mode, es) {
    var T = 60, left = T, sc = [0, 0], lock = [0, 0], Q = null, busy = false;
    function half(pl) {
      return '<div class="kdh p' + pl + '"><div class="kdsc"><b data-sc="' + pl + '">0</b><span>' + (mode === 2 ? 'Pemain ' + (pl + 1) : 'Skor') + '</span></div><div class="kdq" data-q="' + pl + '"></div><div class="kdo" data-o="' + pl + '"></div></div>';
    }
    F.view('<div class="kduel m' + mode + '"><header class="kdtop"><a class="gback" href="#/kelas/arena" aria-label="Keluar">' + F.ic('close', 20, '#54409F') + '</a><div class="kdtime" aria-live="off"><b>' + T + '</b> detik</div><span style="width:46px"></span></header>' +
      (mode === 2 ? half(1) : '') + half(0) + '</div>');
    function nextQ() {
      Q = duelQ(es); busy = false; lock = [0, 0];
      [0, 1].forEach(function (pl) {
        var qe = q('[data-q="' + pl + '"]'), oe = q('[data-o="' + pl + '"]'); if (!qe) return;
        qe.innerHTML = '<p>' + esc(Q.prompt) + '</p>' + Q.show.replace(/<button class="kword ar big" data-act="play"[^>]*>/, '<span class="kword ar big">').replace(/<\/button>/, '</span>');
        oe.innerHTML = Q.opts.map(function (o, k) { return '<button class="kdb" data-a="' + pl + ':' + k + '">' + esc(o) + '</button>'; }).join('');
      });
      qa('.kdb').forEach(function (b) { b.addEventListener('click', answer); });
    }
    function answer() {
      var a = this.dataset.a.split(':'), pl = +a[0], k = +a[1];
      if (busy || lock[pl]) return;
      if (k === Q.ok) {
        busy = true; sc[pl]++; q('[data-sc="' + pl + '"]').textContent = sc[pl]; this.classList.add('ok'); F.FX.ok(0);
        later(nextQ, 450);
      } else {
        lock[pl] = 1; this.classList.add('no'); F.FX.no();
        qa('[data-a^="' + pl + ':"]').forEach(function (x) { x.disabled = true; });
        if (mode === 1) later(function () { lock[0] = 0; nextQ(); }, 900);
        else if (lock[0] && lock[1]) later(nextQ, 700);
      }
    }
    nextQ();
    duelTick = setInterval(function () {
      left--; var tb = q('.kdtime b'); if (tb) tb.textContent = left;
      if (left <= 10 && left > 0) F.FX.play('tick', 12 - left);
      if (left <= 0) { clearInterval(duelTick); duelTick = null; over(); }
    }, 1000);
    function over() {
      if (mode === 1) {
        var prev = K().best.duel || 0, earned = sc[0] >= 25 ? 3 : sc[0] >= 15 ? 2 : sc[0] >= 8 ? 1 : 0; K().best.duel = Math.max(prev, sc[0]); addStars(earned); save();
        result({ back: '#/kelas/arena', backLabel: 'Kembali ke Arena', title: sc[0] > prev ? 'Rekor baru!' : 'Waktu habis', text: sc[0] + ' jawaban benar dalam 60 detik.', stats: [[sc[0] + '', 'Benar'], [K().best.duel + '', 'Terbaik'], ['+' + earned, 'Bintang', true]], score: sc[0] > prev ? 1 : 0, total: 1, again: function () { duel(1, es); } });
      } else {
        var w = sc[0] === sc[1] ? 'Seri!' : 'Pemain ' + (sc[0] > sc[1] ? 1 : 2) + ' menang!';
        result({ back: '#/kelas/arena', backLabel: 'Kembali ke Arena', title: w, text: 'Pemain 1: ' + sc[0] + ' · Pemain 2: ' + sc[1], stats: [[sc[0] + '', 'Pemain 1'], [sc[1] + '', 'Pemain 2'], [(sc[0] + sc[1]) + '', 'Total benar']], score: 1, total: 1, again: function () { duel(2, es); } });
      }
    }
  }

  /* Ulang cepat: soal dari pelajaran yang sudah selesai */
  function ulang() {
    kelasData().then(function () {
      var P = K().p, done = LES.filter(function (p) { return P[p.id] && noWaqaf(p); });
      if (done.length < 2) { location.hash = BACK_K; return; }
      F.loadingView('Menyiapkan soal…');
      examplePool(function (p) { return P[p.id] && noWaqaf(p); }, 8).then(function (es) {
        quizGame('ulang', es.map(function (e) { return tebakQ(e); }), { noHearts: true, back: BACK_K, backLabel: 'Kembali ke Kelas', title: 'Ulang cepat', again: ulang });
      });
    });
  }

  /* ====================================================================
     KATA AL-QUR'AN
     ==================================================================== */
  var PER = 5, INTV = [1, 2, 4, 7, 15, 30];
  function wAt(i) { var x = KT.w[i]; return { i: i, ar: x[0], n: x[1], m: x[2], lt: x[3], s: x[4][0], a: x[4][1], wi: x[4][2], wn: x[4][3], key: x[5] }; }
  function known() { return Object.keys(W().w); }
  function coverage() { var K2 = W().w, c = 0, n = 0; KT.w.forEach(function (x) { if (K2[x[5]]) { c += x[1]; n++; } }); return { n: n, c: c, p: c / KT.total }; }
  function dueList() { var t = ymd(), W2 = W().w, out = []; KT.w.forEach(function (x, i) { var r = W2[x[5]]; if (r && r[1] <= t) out.push(i); }); return out; }
  function kataHub() {
    F.loadingView('Membuka Kata Al-Qur\'an…');
    kataData().then(function () {
      var cv = coverage(); W().cov = cv.p; save();
      var nL = Math.ceil(KT.w.length / PER), cur = Math.min(W().l, nL - 1), due = dueList(), units = Math.ceil(nL / 5), showU = Math.min(units, Math.floor(cur / 5) + 2);
      var path = '', OFF = [0, 54, 76, 54, 0, -54, -76, -54];
      for (var u = 0; u < showU; u++) {
        path += '<div class="kwu"><div class="kwuh"><b>Bagian ' + (u + 1) + '</b><span>kata ' + (u * 25 + 1) + '–' + Math.min(KT.w.length, u * 25 + 25) + '</span></div>';
        for (var l = u * 5; l < Math.min(nL, u * 5 + 5); l++) {
          var stt = l < W().l ? 'done' : l === W().l ? 'cur' : 'lock', w0 = wAt(l * PER);
          path += '<div class="kwn" style="--x:' + OFF[l % 8] + 'px"><a class="kwnode ' + stt + '" href="' + (stt === 'lock' ? '#/kata' : '#/kata/b/' + l) + '"' + (stt === 'lock' ? ' data-lock aria-disabled="true"' : '') + ' aria-label="Pelajaran ' + (l + 1) + (stt === 'done' ? ', selesai' : stt === 'cur' ? ', berikutnya' : ', terkunci') + '">' + (stt === 'done' ? ic('check', 26, '#fff') : stt === 'lock' ? '<span class="kwnum">' + (l + 1) + '</span>' : '<span class="kwnum">' + (l + 1) + '</span>') + '</a>' + (stt !== 'lock' ? '<span class="kwlab ar">' + esc(w0.ar) + '</span>' : '') + '</div>';
        }
        path += '</div>';
      }
      if (showU < units) path += '<p class="kwmore">' + (units - showU) + ' bagian lagi terbuka bertahap. Total ' + num(KT.w.length) + ' kata.</p>';
      F.view('<div class="screen kwhub">' + F.topbar('Kata Al-Qur\'an', 'Kenali kata yang paling sering muncul', '#/') +
        '<section class="pad"><div class="kwhero"><div class="kwring">' + ring(cv.p * 100, 96, 10) + '<b>' + pct(cv.p) + '%</b></div><div style="flex:1;min-width:0">' +
        '<div class="kwk"><b>' + num(cv.n) + '</b> kata dikenal</div><p>' + (cv.n ? 'Kata-kata ini muncul ' + num(cv.c) + ' kali, sekitar ' + pct(cv.p) + '% dari ' + num(KT.total) + ' kata dalam Al-Qur\'an.' : '600 kata pertama mencakup lebih dari separuh kata dalam Al-Qur\'an. Mulai dari pelajaran 1.') + '</p></div></div></section>' +
        '<section class="pad kwact">' + (due.length ? '<a class="btn pur" href="#/kata/ulang">' + ic('repeat', 18, '#fff') + 'Ulang ' + due.length + ' kata hari ini</a>' : '<a class="btn pur" href="#/kata/b/' + cur + '">' + ic('play', 16, '#fff', true) + (W().l ? 'Lanjut pelajaran ' + (cur + 1) : 'Mulai pelajaran 1') + '</a>') +
        '<a class="btn soft" href="#/kata/main">' + ic('game', 18, '#54409F') + 'Main</a></section>' +
        '<section class="pad kwpath">' + path + '</section></div>' + F.nav(''));
      qa('.kwnode:not([data-lock])').forEach(function (a) {
        a.addEventListener('click', function (ev) {
          ev.preventDefault();
          var l = +a.getAttribute('href').split('/').pop(), ws = []; for (var i = l * PER; i < Math.min(KT.w.length, l * PER + PER); i++) ws.push(wAt(i));
          F.openSheet('<div class="kwprev"><div class="kwph"><span class="kwnum2">' + (l + 1) + '</span><div><b>Pelajaran ' + (l + 1) + '</b><br><span class="muted">Kata ' + (l * PER + 1) + '–' + (l * PER + ws.length) + (l < W().l ? ' · selesai' : '') + '</span></div></div>' +
            '<div class="kwchips">' + ws.map(function (w) { return '<span class="ar" title="' + esc(w.m) + '">' + esc(w.ar) + '</span>'; }).join('') + '</div>' +
            '<a class="btn pur block" href="#/kata/b/' + l + '" data-close>' + ic('play', 16, '#fff', true) + (l < W().l ? 'Ulangi pelajaran' : 'Mulai pelajaran') + '</a></div>');
        });
      });
      qa('[data-lock]').forEach(function (a) { a.addEventListener('click', function (ev) { ev.preventDefault(); F.toast('Selesaikan pelajaran ' + (W().l + 1) + ' dulu, ya.'); }); });
      var c = q('.kwnode.cur'); if (c && W().l > 2) setTimeout(function () { c.scrollIntoView({ block: 'center' }); }, 60);
    }).catch(function () { F.errorView('Daftar kata belum tersedia. Perbarui aplikasi ke versi terbaru.'); });
  }
  function ring(p, size, sw) { var r = (size - sw) / 2, c = 2 * Math.PI * r; return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="#fff" stroke-width="' + sw + '"/><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="#3F5F45" stroke-width="' + sw + '" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - Math.min(100, p) / 100)).toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>'; }
  function ayahCtx(w) {
    var s = SUR[w.s]; if (!s) return '';
    var ws = s.ayat[w.a - 1].split(' '), lo = Math.max(0, w.wi - 4), hi = Math.min(ws.length, w.wi + 5);
    return '<div class="kwayah ar" dir="rtl">' + (lo ? '… ' : '') + ws.slice(lo, hi).map(function (x, k) { return lo + k === w.wi ? '<mark>' + esc(x) + '</mark>' : esc(x); }).join(' ') + (hi < ws.length ? ' …' : '') + '</div><p class="kwtr">' + esc(s.id[w.a - 1]) + '</p><div class="muted kref">' + esc(s.latin) + ' ' + w.s + ':' + w.a + '</div>';
  }
  function meaningOpts(w, pool, n) { var seen = {}; seen[w.m] = 1; var o = []; shuf(pool).forEach(function (x) { if (!seen[x.m] && o.length < n) { seen[x.m] = 1; o.push(x); } }); return o; }
  function arOpts(w, pool, n) { var seen = {}; seen[w.key] = 1; var o = []; shuf(pool).forEach(function (x) { if (!seen[x.key] && o.length < n) { seen[x.key] = 1; o.push(x); } }); return o; }
  function wordQ(w, pool, type) {
    if (type === 'm') { var o = shuf([w].concat(meaningOpts(w, pool, 3))); return { t: type, w: w, prompt: 'Apa arti kata ini?', show: '<button class="kwbig ar" data-act="say" aria-label="Dengarkan kata">' + esc(w.ar) + '</button>', opts: o.map(function (x) { return x.m; }), ok: o.indexOf(w), ar: false }; }
    var o2 = shuf([w].concat(arOpts(w, pool, 3)));
    return { t: type, w: w, prompt: type === 'r' ? 'Mana kata yang berarti…' : 'Dengarkan, lalu pilih katanya', show: type === 'r' ? '<div class="kwmean">' + esc(w.m) + '</div>' : '<button class="kwsay" data-act="say" aria-label="Putar suara kata">' + ic('vol', 34, '#fff') + '</button>', opts: o2.map(function (x) { return esc(x.ar); }), ok: o2.indexOf(w), ar: true };
  }
  function poolAround(i, n) { var lo = Math.max(0, i - n), hi = Math.min(KT.w.length, i + n), out = []; for (var k = lo; k < hi; k++) out.push(wAt(k)); return out; }
  function kataLesson(l) {
    F.loadingView('Menyiapkan kata…');
    kataData().then(function () {
      var nL = Math.ceil(KT.w.length / PER); if (l > W().l || l >= nL) { location.hash = '#/kata'; return; }
      var words = []; for (var i = l * PER; i < Math.min(KT.w.length, l * PER + PER); i++) words.push(wAt(i));
      return needS(words.map(function (w) { return w.s; })).then(function () { learn(l, words); });
    }).catch(function () { F.errorView('Pelajaran kata gagal dimuat.'); });
  }
  function learn(l, words) {
    var k = 0;
    function card() {
      var w = words[k];
      F.view('<div class="screen full kq">' + gTop('#/kata', { prog: k / (words.length * 3) }) +
        '<section class="pad"><article class="kwcard"><div class="kwtag">Kata baru ' + (k + 1) + ' dari ' + words.length + '</div>' +
        '<button class="kwbig ar" data-act="say" aria-label="Dengarkan kata ' + esc(w.ar) + '">' + esc(w.ar) + '</button>' +
        '<div class="kwlt">' + esc(w.lt) + '</div><div class="kwm">' + esc(w.m) + '</div>' +
        '<div class="kwstats"><div><b>#' + (w.i + 1) + '</b><span>urutan tersering</span></div><div><b>' + num(w.n) + '×</b><span>dalam Al-Qur\'an</span></div><div><b>' + pct(w.n / KT.total) + '%</b><span>dari semua kata</span></div></div>' +
        '<div class="klbl">Dalam ayat</div>' + ayahCtx(w) + '</article></section>' +
        '<footer class="kfoot"><button class="btn pur block" data-act="nx">' + (k + 1 < words.length ? 'Kata berikutnya' : 'Mulai latihan') + '</button></footer></div>');
      var sb = q('[data-act="say"]'); sb.addEventListener('click', function () { playWord(w.s, w.a, w.wn, sb); });
      later(function () { playWord(w.s, w.a, w.wn, sb); }, 350);
      q('[data-act="nx"]').addEventListener('click', function () { if (k + 1 < words.length) { k++; card(); } else practice(); });
    }
    function practice() {
      var pool = words.concat(poolAround(l * PER, 30)), types = navigator.onLine === false ? ['m', 'r'] : ['m', 'r', 'l'], qs = [];
      words.forEach(function (w) { shuf(types).slice(0, 2).forEach(function (t) { qs.push(wordQ(w, pool, t)); }); });
      qs = shuf(qs);
      runWordQs(qs, { back: '#/kata', base: words.length, total: words.length * 3, requeue: true, done: function (score, total) {
        var first = l === W().l; if (first) W().l = l + 1;
        words.forEach(function (w) { if (!W().w[w.key]) W().w[w.key] = [1, addDays(1)]; });
        var before = W().cov || 0, cv = coverage(); W().cov = cv.p; addStars(first ? 2 : 0); save();
        result({ back: '#/kata', backLabel: 'Kembali ke peta', title: 'Pelajaran ' + (l + 1) + ' selesai', text: 'Sekarang kamu mengenal ' + num(cv.n) + ' kata, sekitar ' + pct(cv.p) + '% kata dalam Al-Qur\'an' + (cv.p > before ? ' (naik ' + pct(cv.p - before) + '%).' : '.'), stats: [[score + '/' + total, 'Benar'], [num(cv.n), 'Kata'], ['+' + (first ? 2 : 0), 'Bintang', true]], score: score, total: total, who: 'fa', againLabel: 'Pelajaran berikutnya', again: function () { location.hash = '#/kata/b/' + Math.min(W().l, Math.ceil(KT.w.length / PER) - 1); } });
      } });
    }
    card();
  }
  /* jalankan soal kata; yang salah diulang di akhir (sekali) */
  function runWordQs(qs, o) {
    var k = 0, score = 0, firstTotal = qs.length, again = {};
    function one() {
      var Q = qs[k];
      F.view('<div class="screen full kq">' + gTop(o.back, { hearts: o.hearts, prog: (o.base + k) / (o.base + qs.length) }) +
        '<div class="kuji"><div class="muted kun">' + (k + 1) + '/' + qs.length + '</div><h2>' + esc(Q.prompt) + '</h2>' + Q.show + '</div>' + optHTML(Q.opts, Q.ar) + '<p class="pad ksay" role="status" aria-live="polite"></p></div>');
      var sb = q('[data-act="say"]'); if (sb) { sb.addEventListener('click', function () { playWord(Q.w.s, Q.w.a, Q.w.wn, sb); }); if (Q.t === 'l') later(function () { playWord(Q.w.s, Q.w.a, Q.w.wn, sb); }, 300); }
      bindOpts(Q.ok, function (right) {
        if (right && !again[k]) score++;
        if (o.onAnswer) o.onAnswer(Q, right);
        if (!right && o.requeue && !Q.again) { var cp = Object.assign({}, Q, { again: true }); qs.push(cp); }
        q('.ksay').textContent = right ? Q.w.ar + ' = ' + Q.w.m : 'Yang benar: ' + Q.w.ar + ' = ' + Q.w.m;
        if (Q.t !== 'm' || right) later(function () { playWord(Q.w.s, Q.w.a, Q.w.wn); }, 200);
        later(function () { if (k + 1 < qs.length) { k++; one(); } else o.done(score, firstTotal); }, right ? 1200 : 2300);
      });
    }
    one();
  }
  function kataUlang() {
    kataData().then(function () {
      var due = shuf(dueList()).slice(0, 20); if (!due.length) { F.toast('Belum ada kata yang perlu diulang hari ini.'); location.hash = '#/kata'; return; }
      var words = due.map(wAt), pool = known().length > 8 ? KT.w.map(function (x, i) { return i; }).filter(function (i) { return W().w[KT.w[i][5]]; }).map(wAt) : words.concat(poolAround(0, 40));
      var qs = words.map(function (w) { return wordQ(w, pool, navigator.onLine === false ? 'm' : pick(['m', 'm', 'l', 'r'])); });
      var res = {};
      runWordQs(qs, { back: '#/kata', base: 0, requeue: false, onAnswer: function (Q, right) { if (res[Q.w.key] == null) res[Q.w.key] = right; }, done: function (score, total) {
        Object.keys(res).forEach(function (key) { var r = W().w[key] || [1, ymd()], box = res[key] ? Math.min(INTV.length, r[0] + 1) : 1; W().w[key] = [box, addDays(INTV[box - 1])]; });
        addStars(score >= total * 0.8 ? 1 : 0); save();
        result({ back: '#/kata', backLabel: 'Kembali ke peta', title: 'Ulangan selesai', text: 'Kata yang benar muncul lagi beberapa hari lagi. Yang keliru diulang besok.', stats: [[score + '/' + total, 'Benar'], [dueList().length + '', 'Sisa hari ini'], ['+' + (score >= total * 0.8 ? 1 : 0), 'Bintang', true]], score: score, total: total, who: 'fa', backLabel2: '', againLabel: 'Ulang lagi', again: kataUlang });
      } });
    });
  }
  function kataMain() {
    kataData().then(function () {
      var n = known().length, B = W().best;
      F.view('<div class="screen">' + F.topbar('Main kata', n >= PER ? 'Dari ' + n + ' kata yang sudah kamu kenal' : 'Selesaikan pelajaran 1 dulu', '#/kata') +
        '<section class="pad kgames">' +
        gameLink('#/kata/main/pasang', 'Pasangkan', 'Cocokkan kata Arab dengan artinya secepat mungkin.' + (B.pasang ? ' Terbaik ' + B.pasang + ' detik.' : ''), 'puzzle', '#3F5F45', n >= PER) +
        gameLink('#/kata/main/kilat', 'Kilat 60 detik', 'Tebak arti sebanyak mungkin.' + (B.kilat ? ' Terbaik ' + B.kilat + '.' : ''), 'flame', '#C0392B', n >= PER) +
        gameLink('#/kata/main/dengar', 'Dengar & pilih', '10 kata diputar, pilih tulisan Arabnya.' + (B.dengar ? ' Terbaik ' + B.dengar + '/10.' : ''), 'ear', '#6A55C2', n >= PER) +
        '</section>' + (n < PER ? '<div class="pad"><a class="btn pur block" href="#/kata/b/0">Mulai pelajaran 1</a></div>' : '') + '</div>' + F.nav(''));
    });
  }
  function gameLink(h, t, d, icn, col, on) { return on ? '<a class="kgame" href="' + h + '" style="--gc:' + col + '"><span class="kgi">' + ic(icn, 24, '#fff') + '</span><span style="flex:1;min-width:0"><b>' + t + '</b><small>' + d + '</small></span></a>' : '<div class="kgame off" style="--gc:#B8B0C9"><span class="kgi">' + ic(icn, 24, '#fff') + '</span><span style="flex:1;min-width:0"><b>' + t + '</b><small>' + d + '</small></span></div>'; }
  function knownWords() { return KT.w.map(function (x, i) { return i; }).filter(function (i) { return W().w[KT.w[i][5]]; }).map(wAt); }
  function pasang() {
    kataData().then(function () {
      var pool = knownWords(); if (pool.length < PER) { location.hash = '#/kata/main'; return; }
      var rounds = 3, r = 0, t0 = Date.now(), miss = 0;
      function round() {
        var ws = meaningUnique(shuf(pool)).slice(0, 5), L = shuf(ws), Rr = shuf(ws), sel = null, m = 0;
        F.view('<div class="screen full kq">' + gTop('#/kata/main', { prog: r / rounds }) +
          '<div class="kuji"><div class="muted kun">Pasangkan · ' + (r + 1) + '/' + rounds + '</div><h2>Ketuk kata, lalu artinya</h2></div>' +
          '<section class="pad kmatch"><div class="kmc">' + L.map(function (w) { return '<button class="kmb ar big" data-ml="' + w.key + '">' + esc(w.ar) + '</button>'; }).join('') + '</div><div class="kmc">' + Rr.map(function (w) { return '<button class="kmb" data-mr="' + w.key + '">' + esc(w.m) + '</button>'; }).join('') + '</div></section><p class="pad ksay" role="status" aria-live="polite"></p></div>');
        qa('[data-ml]').forEach(function (b) { b.addEventListener('click', function () { if (b.disabled) return; qa('[data-ml]').forEach(function (x) { x.classList.toggle('sel', x === b); }); sel = b.dataset.ml; var w = ws.filter(function (x) { return x.key === sel; })[0]; playWord(w.s, w.a, w.wn); }); });
        qa('[data-mr]').forEach(function (b) {
          b.addEventListener('click', function () {
            if (b.disabled) return; if (!sel) { q('.ksay').textContent = 'Ketuk kata Arab dulu.'; return; }
            var lb = q('[data-ml="' + sel + '"]');
            if (b.dataset.mr === sel) { b.disabled = lb.disabled = true; b.classList.add('ok'); lb.classList.add('ok'); lb.classList.remove('sel'); sel = null; m++; F.FX.ok(0); if (m === ws.length) later(function () { r++; if (r >= rounds) end(); else round(); }, 600); }
            else { miss++; F.FX.no(); b.classList.add('no'); later(function () { b.classList.remove('no'); }, 450); }
          });
        });
      }
      function end() {
        var sec = Math.round((Date.now() - t0) / 1000) + miss * 3, prev = W().best.pasang; W().best.pasang = prev ? Math.min(prev, sec) : sec; var earned = miss === 0 ? 2 : 1; addStars(earned); save();
        result({ back: '#/kata/main', backLabel: 'Pilih permainan lain', title: !prev || sec < prev ? 'Rekor baru!' : 'Selesai', text: '15 pasangan dalam ' + sec + ' detik' + (miss ? ' (termasuk tambahan 3 detik untuk tiap keliru).' : '.'), stats: [[sec + 's', 'Waktu'], [miss + '', 'Keliru'], ['+' + earned, 'Bintang', true]], score: 1, total: 1, who: 'fa', again: pasang });
      }
      round();
    });
  }
  function meaningUnique(ws) { var s = {}, o = []; ws.forEach(function (w) { if (!s[w.m]) { s[w.m] = 1; o.push(w); } }); return o; }
  function kilat() {
    kataData().then(function () {
      var pool = knownWords(); if (pool.length < PER) { location.hash = '#/kata/main'; return; }
      var big = pool.length >= 12 ? pool : pool.concat(poolAround(0, 30)), left = 60, sc = 0, busy = false;
      F.view('<div class="screen full kq">' + '<header class="gqtop kgtop"><a class="gback" href="#/kata/main" aria-label="Keluar">' + ic('close', 20, '#54409F') + '</a><div class="kdtime"><b>60</b> detik</div>' + F.starPill(st.stars) + '</header>' +
        '<div class="kuji"><div class="muted kun">Benar: <b id="ksc">0</b></div><h2>Apa artinya?</h2><div id="kkw"></div></div><div id="kko"></div></div>');
      function next() {
        var w = pick(pool), Q = wordQ(w, big, 'm'); busy = false;
        q('#kkw').innerHTML = '<div class="kwbig ar">' + esc(w.ar) + '</div>';
        q('#kko').innerHTML = optHTML(Q.opts);
        bindOpts(Q.ok, function (right) { if (right) { sc++; q('#ksc').textContent = sc; } later(next, right ? 350 : 900); });
      }
      next();
      duelTick = setInterval(function () {
        left--; var tb = q('.kdtime b'); if (tb) tb.textContent = left;
        if (left <= 0) { clearInterval(duelTick); duelTick = null; var prev = W().best.kilat || 0; W().best.kilat = Math.max(prev, sc); var earned = sc >= 20 ? 3 : sc >= 12 ? 2 : sc >= 6 ? 1 : 0; addStars(earned); save();
          result({ back: '#/kata/main', backLabel: 'Pilih permainan lain', title: sc > prev ? 'Rekor baru!' : 'Waktu habis', text: sc + ' arti benar dalam 60 detik.', stats: [[sc + '', 'Benar'], [W().best.kilat + '', 'Terbaik'], ['+' + earned, 'Bintang', true]], score: sc > prev ? 1 : 0, total: 1, who: 'fa', again: kilat }); }
      }, 1000);
    });
  }
  function dengarGame() {
    kataData().then(function () {
      var pool = knownWords(); if (pool.length < PER) { location.hash = '#/kata/main'; return; }
      var big = pool.length >= 12 ? pool : pool.concat(poolAround(0, 30)), lives = 3;
      var qs = shuf(pool).concat(shuf(pool)).slice(0, 10).map(function (w) { return wordQ(w, big, 'l'); });
      runWordQs(qs, { back: '#/kata/main', base: 0, hearts: null, requeue: false, done: function (score, total) {
        W().best.dengar = Math.max(W().best.dengar || 0, score); var earned = score >= 9 ? 2 : score >= 6 ? 1 : 0; addStars(earned); save();
        result({ back: '#/kata/main', backLabel: 'Pilih permainan lain', title: score === total ? 'Telingamu tajam!' : 'Selesai', text: score + ' dari ' + total + ' kata dikenali dari suaranya.', stats: [[score + '/' + total, 'Benar'], [W().best.dengar + '', 'Terbaik'], ['+' + earned, 'Bintang', true]], score: score, total: total, who: 'fa', again: dengarGame });
      } });
    });
  }

  /* ---------- router ---------- */
  R.kelas = function (p, qs) {
    E();
    var a = p[1];
    if (!a) kelasHub();
    else if (a === 'bab') babPage(p[2]);
    else if (a === 'p') lesson(p[2]);
    else if (a === 'makhraj') { if (p[2] === 'kuis') makhrajKuis(); else makhrajPage(qs || ''); }
    else if (a === 'sifat') sifatPage();
    else if (a === 'arena') arena();
    else if (a === 'main') gameStart(p[2]);
    else if (a === 'ulang') ulang();
    else kelasHub();
  };
  R.kata = function (p) {
    E();
    var a = p[1];
    if (!a) kataHub();
    else if (a === 'b') kataLesson(+p[2] || 0);
    else if (a === 'ulang') kataUlang();
    else if (a === 'main') { if (p[2] === 'pasang') pasang(); else if (p[2] === 'kilat') kilat(); else if (p[2] === 'dengar') dengarGame(); else kataMain(); }
    else kataHub();
  };

  /* ringkasan untuk kartu di Beranda (tanpa memuat data besar) */
  window.FaMaBelajar = {
    stop: stop,
    summary: function (s) {
      var k = s.kelas || { p: {} }, w = s.kata || { w: {} }, kd = Object.keys(k.p || {}).length, wn = Object.keys(w.w || {}).length;
      return { kelas: kd ? kd + ' dari ' + (k.tot || 34) + ' pelajaran' : 'Makhraj, sifat, hukum bacaan', kata: wn ? wn + ' kata · ' + pct(w.cov || 0) + '% Al-Qur\'an' : '600 kata paling sering muncul' };
    }
  };
})();
