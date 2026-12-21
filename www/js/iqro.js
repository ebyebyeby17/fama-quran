/* FaMa: Belajar Membaca (jalur Iqro), Latih Menulis huruf, Balon Huruf, dan Pasang Huruf.
   Urutan materi mengikuti cara belajar Iqro (huruf berharakat fathah, huruf sambung, kasrah dan dhammah, tanwin dan sukun,
   mad, tasydid dan alif lam), tetapi soal dan contohnya disusun sendiri oleh FaMa, bukan salinan halaman buku Iqro.
   Suara contoh memakai suara bahasa Arab bawaan HP (sementara, sampai rekaman sendiri tersedia). */
(function () {
  'use strict';
  var F, st, $app, K;
  function E() { F = window.FAMA; st = F.st(); $app = F.app; K = window.FaMaBelajar.kit; }
  var R = window.FAMA_ROUTES = window.FAMA_ROUTES || {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(n, s, c, f) { return F.ic(n, s, c, f); }
  function q(s) { return $app.querySelector(s); }
  function qa(s) { return Array.prototype.slice.call($app.querySelectorAll(s)); }
  function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  var timers = [], raf = 0;
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function stop() { if (RESIZE) { window.removeEventListener('resize', RESIZE); RESIZE = null; } timers.forEach(clearTimeout); timers = []; if (raf) cancelAnimationFrame(raf); raf = 0; if (F) F.ttsStop(); }
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- huruf dan cara membacanya ---------- */
  /* [huruf, bunyi konsonan latin, huruf tebal (fathah dibaca "o")] */
  var LT = [['ا', '', 0], ['ب', 'b', 0], ['ت', 't', 0], ['ث', 'ts', 0], ['ج', 'j', 0], ['ح', 'h', 0], ['خ', 'kh', 1], ['د', 'd', 0], ['ذ', 'dz', 0], ['ر', 'r', 1],
    ['ز', 'z', 0], ['س', 's', 0], ['ش', 'sy', 0], ['ص', 'sh', 1], ['ض', 'dh', 1], ['ط', 'th', 1], ['ظ', 'zh', 1], ['ع', '\u2018', 0], ['غ', 'gh', 1], ['ف', 'f', 0],
    ['ق', 'q', 1], ['ك', 'k', 0], ['ل', 'l', 0], ['م', 'm', 0], ['ن', 'n', 0], ['و', 'w', 0], ['ه', 'h', 0], ['ء', '\u2019', 0], ['ي', 'y', 0]];
  var LBY = {}; LT.forEach(function (x) { LBY[x[0]] = x; });
  var NAMA = { 'ا': 'Alif', 'ب': 'Ba', 'ت': 'Ta', 'ث': 'Tsa', 'ج': 'Jim', 'ح': 'Ha', 'خ': 'Kho', 'د': 'Dal', 'ذ': 'Dzal', 'ر': 'Ro', 'ز': 'Zai', 'س': 'Sin', 'ش': 'Syin', 'ص': 'Shod', 'ض': 'Dhod', 'ط': 'Tho', 'ظ': 'Zho', 'ع': '\u2018Ain', 'غ': 'Ghoin', 'ف': 'Fa', 'ق': 'Qof', 'ك': 'Kaf', 'ل': 'Lam', 'م': 'Mim', 'ن': 'Nun', 'و': 'Wawu', 'ه': 'Ha', 'ء': 'Hamzah', 'ي': 'Ya' };
  var NONJOIN = 'اأإدذرزو';
  var MARK = { a: '\u064E', i: '\u0650', u: '\u064F', '': '\u0652', an: '\u064B', in: '\u064D', un: '\u064C', aa: '\u064E', ii: '\u0650', uu: '\u064F' };
  /* satu suku kata: [huruf, harakat, tasydid, khusus] ; khusus: 'al' alif lam tanpa hamzah, 'sil' lam diam (syamsiyah) */
  function sArab(s) {
    var L = s[0], v = s[1], out;
    if (s[3] === 'al') return 'ا\u064E';
    if (s[3] === 'sil') return 'ل';
    if (L === 'ا') out = v === 'i' || v === 'ii' || v === 'in' ? 'إ' : 'أ'; else out = L;
    if (s[2]) out += '\u0651';
    out += MARK[v] == null ? '' : MARK[v];
    if (v === 'an' && L !== 'ء') out += 'ا';
    if (v === 'aa') out += 'ا'; else if (v === 'ii') out += 'ي\u0652'; else if (v === 'uu') out += 'و\u0652';
    return out;
  }
  function sLatin(s, first) {
    var x = LBY[s[0]] || ['', '', 0], C = x[1], hv = x[2], v = s[1];
    if (s[3] === 'al') return 'a';
    if (s[3] === 'sil') return '';
    if (s[0] === 'ا' && first) C = '';
    var vv = { a: hv ? 'o' : 'a', aa: hv ? 'oo' : 'aa', i: 'i', ii: 'ii', u: 'u', uu: 'uu', an: hv ? 'on' : 'an', in: 'in', un: 'un', '': '' }[v];
    return (s[2] ? C.charAt(0) : '') + C + vv;
  }
  /* token: {s:[suku kata], sp: dipisah spasi (jilid 1), ar, lt, parts: [{ar, lt}]} */
  function tok(syls, spaced, ltOverride) {
    var parts = syls.map(function (s, i) { return { ar: sArab(s), lt: sLatin(s, i === 0) }; });
    var ar = parts.map(function (p) { return p.ar; }).join(spaced ? ' ' : '');
    var lt = ltOverride || (spaced ? parts.map(function (p) { return p.lt; }).join(' - ') : syls.reduce(function (o, s, i) {
      var l = parts[i].lt;
      if (s[2] && i > 0 && syls[i - 1][3] === 'sil') return o + LBY[s[0]][1] + '-' + l.slice(1);
      return o + l;
    }, ''));
    return { s: syls, sp: spaced, ar: ar, lt: lt, parts: parts.filter(function (p) { return p.ar; }) };
  }
  function word(ar, lt) { return { s: null, sp: false, ar: ar, lt: lt, parts: [{ ar: ar, lt: lt }] }; }

  /* ---------- kurikulum: 6 jilid ---------- */
  var ORDER = 'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن و ه ء ي'.split(' ');
  var J1G = [['ا', 'ب'], ['ت', 'ث'], ['ج', 'ح'], ['خ', 'د'], ['ذ', 'ر'], ['ز', 'س'], ['ش', 'ص'], ['ض', 'ط'], ['ظ', 'ع'], ['غ', 'ف'], ['ق', 'ك'], ['ل', 'م'], ['ن', 'و'], ['ه', 'ء', 'ي']];
  var QAM = 'ا ب ج ح خ ع غ ف ق ك م و ه ي'.split(' '), SYM = 'ت ث د ذ ر ز س ش ص ض ط ظ ل ن'.split(' ');
  var KATA = [['أَحَدٌ', 'ahadun'], ['قُلْ', 'qul'], ['هُوَ', 'huwa'], ['لَمْ', 'lam'], ['يَلِدْ', 'yalid'], ['وَلَمْ', 'walam'], ['يُوْلَدْ', 'yuulad'], ['كُفُوًا', 'kufuwan'], ['الصَّمَدُ', 'ash-shomadu'], ['النَّاسِ', 'an-naasi'],
    ['مَلِكِ', 'maliki'], ['الْفَلَقِ', 'al-falaqi'], ['خَلَقَ', 'kholaqo'], ['شَرِّ', 'syarri'], ['غَاسِقٍ', 'ghoosiqin'], ['وَقَبَ', 'waqoba'], ['حَاسِدٍ', 'haasidin'], ['حَسَدَ', 'hasada'], ['الْكَوْثَرَ', 'al-kautsaro'], ['فَصَلِّ', 'fasholli'],
    ['وَانْحَرْ', 'wanhar'], ['الْعَصْرِ', 'al-\u2018ashri'], ['خُسْرٍ', 'khusrin'], ['تَبَّتْ', 'tabbat'], ['يَدَا', 'yadaa'], ['لَهَبٍ', 'lahabin'], ['وَتَبَّ', 'watabba'], ['نَصْرُ', 'nashru'], ['الْفَتْحُ', 'al-fathu'], ['دِيْنِ', 'diini']];
  function rnd(set, n) { var o = []; for (var i = 0; i < n; i++) o.push(pick(set)); return o; }
  function uniqT(list) { var seen = {}, o = []; list.forEach(function (t) { if (!seen[t.ar]) { seen[t.ar] = 1; o.push(t); } }); return o; }
  var JILID = [
    { t: 'Jilid 1', d: 'Huruf berharakat fathah', n: 15 },
    { t: 'Jilid 2', d: 'Huruf sambung', n: 10 },
    { t: 'Jilid 3', d: 'Kasrah dan dhammah', n: 10 },
    { t: 'Jilid 4', d: 'Tanwin dan sukun', n: 10 },
    { t: 'Jilid 5', d: 'Bacaan panjang (mad)', n: 8 },
    { t: 'Jilid 6', d: 'Tasydid, alif lam, dan kata Al-Qur\'an', n: 10 }
  ];
  /* materi level: {judul, kenal: [token yang diperkenalkan], pool: [token soal]} */
  function level(j, l) {
    var i, pool = [], kenal = [], judul = '';
    if (j === 1) {
      var known = [], neu;
      if (l <= 14) { for (i = 0; i < l; i++) known = known.concat(J1G[i]); neu = J1G[l - 1]; judul = neu.map(function (x) { return NAMA[x]; }).join(' dan '); }
      else { known = ORDER.slice(); neu = shuf(ORDER).slice(0, 4); judul = 'Ulang semua huruf'; }
      kenal = neu.map(function (x) { return tok([[x, 'a']], true); });
      pool = kenal.slice();
      for (i = 0; i < 14; i++) { var n = 2 + (i % 2), sy = [[pick(neu), 'a']]; while (sy.length < n) sy.push([pick(Math.random() < 0.55 ? neu : known), 'a']); pool.push(tok(shuf(sy), true)); }
    } else if (j === 2) {
      var base = ORDER.slice(1), set = base.slice(((l - 1) * 3) % base.length, ((l - 1) * 3) % base.length + 6).concat(['ب', 'ك', 'ل', 'م', 'ن']);
      judul = 'Huruf sambung, bagian ' + l;
      for (i = 0; i < 16; i++) pool.push(tok(rnd(set, 2 + (i % 3 === 0 ? 1 : i % 2)).map(function (x) { return [x, 'a']; }), false));
      kenal = pool.slice(0, 4);
    } else if (j === 3) {
      var vv = l <= 4 ? 'i' : l <= 8 ? 'u' : null, grp = ORDER.slice(((l - 1) % 4) * 7, ((l - 1) % 4) * 7 + 7);
      if (!vv) grp = ORDER.slice();
      judul = vv === 'i' ? 'Kasrah (bunyi i)' : vv === 'u' ? 'Dhammah (bunyi u)' : 'Fathah, kasrah, dhammah';
      kenal = grp.slice(0, 4).map(function (x) { return tok([[x, vv || 'a']], true); });
      if (!vv) kenal = [tok([['ب', 'a']], true), tok([['ب', 'i']], true), tok([['ب', 'u']], true)];
      pool = kenal.slice();
      for (i = 0; i < 14; i++) pool.push(tok(rnd(grp, 2 + (i % 2)).map(function (x, k) { return [x, vv ? (k === 0 || Math.random() < 0.6 ? vv : 'a') : pick(['a', 'i', 'u'])]; }), false));
    } else if (j === 4) {
      var tv = [null, 'an', 'an', 'in', 'in', 'un', 'un', '', '', '', 'mix'][l];
      judul = { an: 'Fathatain (bunyi an)', in: 'Kasratain (bunyi in)', un: 'Dhammatain (bunyi un)', '': 'Sukun (huruf mati)', mix: 'Campuran tanwin dan sukun' }[tv];
      var g4 = ORDER.slice(1).filter(function (x) { return x !== 'ء'; });
      for (i = 0; i < 16; i++) {
        var w = rnd(g4, 1 + (i % 2)).map(function (x) { return [x, pick(['a', 'a', 'i', 'u'])]; }), last = pick(g4), e = tv === 'mix' ? pick(['an', 'in', 'un', '']) : tv;
        w.push([last, e]); if (e === '' && w.length < 2) w.unshift([pick(g4), 'a']);
        pool.push(tok(w, false));
      }
      kenal = tv === 'mix' ? pool.slice(0, 4) : ['ب', 'ك', 'م'].map(function (x) { return tok(tv === '' ? [['أ', 'a'], [x, '']] : [[x, tv]], false); });
      if (tv === '') kenal = [tok([['ا', 'a'], ['ب', '']], false), tok([['م', 'i'], ['ن', '']], false), tok([['ق', 'u'], ['ل', '']], false)];
    } else if (j === 5) {
      var mv = [null, 'aa', 'aa', 'aa', 'ii', 'ii', 'uu', 'uu', 'mix'][l];
      judul = { aa: 'Mad dengan alif (bunyi aa)', ii: 'Mad dengan ya (bunyi ii)', uu: 'Mad dengan wawu (bunyi uu)', mix: 'Campuran bacaan panjang' }[mv];
      var g5 = ORDER.slice(1).filter(function (x) { return 'اوي'.indexOf(x) < 0 && x !== 'ء'; });
      for (i = 0; i < 16; i++) { var w5 = rnd(g5, 2 + (i % 2)).map(function (x) { return [x, pick(['a', 'i', 'u'])]; }); w5[Math.floor(Math.random() * w5.length)][1] = mv === 'mix' ? pick(['aa', 'ii', 'uu']) : mv; pool.push(tok(w5, false)); }
      kenal = mv === 'mix' ? pool.slice(0, 4) : ['ب', 'ق', 'ن'].map(function (x) { return tok([[x, mv]], false); });
    } else {
      if (l <= 3) {
        judul = 'Tasydid (huruf dibaca dobel)';
        var g6 = ORDER.slice(1).filter(function (x) { return 'اءوي'.indexOf(x) < 0; });
        for (i = 0; i < 16; i++) pool.push(tok([[pick(g6), pick(['a', 'u'])], [pick(g6), pick(['a', 'i', 'u']), 1]].concat(i % 2 ? [[pick(g6), 'a']] : []), false));
      } else if (l <= 5) {
        judul = 'Alif lam qamariyah (lam dibaca)';
        for (i = 0; i < 16; i++) pool.push(tok([['ا', 'a', 0, 'al'], ['ل', '']].concat([[pick(QAM.filter(function (x) { return x !== 'ا'; })), pick(['a', 'i', 'u'])], [pick(ORDER.slice(1, 26)), pick(['u', 'i'])]]), false));
      } else if (l <= 7) {
        judul = 'Alif lam syamsiyah (lam tidak dibaca)';
        for (i = 0; i < 16; i++) pool.push(tok([['ا', 'a', 0, 'al'], ['ل', '', 0, 'sil'], [pick(SYM.filter(function (x) { return x !== 'ل'; })), pick(['a', 'i', 'u']), 1], [pick(ORDER.slice(1, 26)), pick(['u', 'i'])]], false));
      } else {
        judul = 'Kata dari Al-Qur\'an';
        pool = KATA.slice((l - 8) * 10, (l - 8) * 10 + 10).map(function (k) { return word(k[0], k[1]); });
      }
      kenal = pool.slice(0, 3);
    }
    pool = uniqT(pool);
    return { j: j, l: l, judul: judul, kenal: uniqT(kenal), pool: pool };
  }

  /* ---------- kemajuan dan hati ---------- */
  var HMAX = 5, HREG = 20 * 60000;
  function IQ() {
    st.iq = st.iq || { done: {}, h: HMAX, ht: Date.now(), last: null };
    var g = Math.floor((Date.now() - st.iq.ht) / HREG);
    if (g > 0 && st.iq.h < HMAX) { st.iq.h = Math.min(HMAX, st.iq.h + g); st.iq.ht = Date.now(); }
    if (st.iq.h >= HMAX) st.iq.ht = Date.now();
    return st.iq;
  }
  function doneCount(j) { var n = 0, d = IQ().done; for (var l = 1; l <= JILID[j - 1].n; l++) if (d[j + '-' + l]) n++; return n; }
  function nextLevel(j) { for (var l = 1; l <= JILID[j - 1].n; l++) if (!IQ().done[j + '-' + l]) return l; return JILID[j - 1].n; }
  function heartPill() { var h = IQ().h; return '<span class="iqheart" aria-label="' + h + ' hati">' + ic('heart', 16, '#E5484D', true) + '<b>' + h + '</b></span>'; }

  /* ---------- halaman: pilih jilid ---------- */
  function hub() {
    var tot = 0, dn = 0; JILID.forEach(function (J, i) { tot += J.n; dn += doneCount(i + 1); });
    var last = IQ().last;
    F.view('<div class="screen iqhub">' + F.topbar('Belajar Membaca', 'Jalur Iqro FaMa: 6 jilid, ' + tot + ' level', '#/', heartPill()) +
      '<section class="pad"><div class="iqhero"><div style="flex:1;min-width:0"><div class="khl">Kemajuanmu</div><div class="khn"><b>' + dn + '</b> dari ' + tot + ' level</div><div class="kbpr big"><i style="width:' + Math.round(dn / tot * 100) + '%"></i></div>' +
      (last ? '<a class="btn pur khgo" href="#/iqro/l/' + last[0] + '/' + nextLevel(last[0]) + '"><small>Lanjut</small>' + JILID[last[0] - 1].t + ' · Level ' + nextLevel(last[0]) + '</a>' : '<a class="btn pur khgo" href="#/iqro/l/1/1"><small>Mulai</small>Jilid 1 · Level 1</a>') +
      '</div><div class="khc">' + F.char('ma', 'mushaf', 128, 'Ma membaca') + '</div></div></section>' +
      '<div class="pad hsec"><h2>Pilih jilid</h2></div><section class="pad iqjl">' + JILID.map(function (J, i) {
        var d = doneCount(i + 1), full = d === J.n;
        return '<a class="iqj' + (full ? ' full' : '') + '" href="#/iqro/j/' + (i + 1) + '" style="--jc:' + JC[i] + '"><span class="iqjn">' + (i + 1) + '</span><b>' + J.t + '</b><small>' + J.d + '</small><span class="kbpr"><i style="width:' + Math.round(d / J.n * 100) + '%"></i></span><span class="iqjc">' + d + '/' + J.n + ' level</span><span class="iqjar ar" aria-hidden="true">' + JAR[i] + '</span></a>';
      }).join('') + '</section>' +
      '<section class="pad iqlinks"><a class="kbig" href="#/tulis">' + ic('edit', 24, '#8C4A52') + '<b>Latih Menulis</b><small>Lihat, jiplak, lalu tulis 28 huruf sendiri</small></a><a class="kbig" href="#/game">' + ic('game', 24, '#54409F') + '<b>Games huruf</b><small>Balon Huruf dan Pasang Huruf</small></a></section>' +
      '<p class="pad knote">Suara contoh memakai suara bahasa Arab bawaan HP untuk sementara.</p></div>' + F.nav(''));
  }
  var JC = ['#6A55C2', '#B4486A', '#3F5F45', '#B7862A', '#2F7A8A', '#8C4A52'], JAR = ['أَ بَ', 'كَتَبَ', 'بِ بُ', 'بً بْ', 'بَا', 'رَبَّ'];

  /* ---------- halaman: peta level satu jilid ---------- */
  function map(j) {
    var J = JILID[j - 1]; if (!J) { location.hash = '#/iqro'; return; }
    var nx = nextLevel(j), d = IQ().done, OFF = [0, 56, 80, 56, 0, -56, -80, -56];
    var nodes = ''; for (var l = 1; l <= J.n; l++) {
      var s = d[j + '-' + l] || 0, state = s ? 'done' : l === nx ? 'cur' : l < nx ? 'done' : 'lock';
      nodes += '<div class="kwn" style="--x:' + OFF[(l - 1) % 8] + 'px">' + (s ? '<span class="iqst" aria-hidden="true">' + [1, 2, 3].map(function (k) { return ic('star', 14, k <= s ? '#E2B33C' : '#DDD5EC', k <= s); }).join('') + '</span>' : '') +
        '<a class="kwnode iqn ' + state + '" href="#/iqro/l/' + j + '/' + l + '"' + (state === 'lock' ? ' data-lock aria-disabled="true"' : '') + ' aria-label="Level ' + l + (s ? ', ' + s + ' bintang' : state === 'cur' ? ', berikutnya' : state === 'lock' ? ', terkunci' : '') + '"><span class="kwnum">' + l + '</span></a></div>';
    }
    F.view('<div class="screen kwhub">' + F.topbar(J.t, J.d, '#/iqro', heartPill()) +
      '<section class="pad kwpath iqpath">' + nodes + '</section></div>' + F.nav(''));
    qa('.iqn:not([data-lock])').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var l = +a.getAttribute('href').split('/').pop(), L = level(j, l), s = d[j + '-' + l] || 0;
        F.openSheet('<div class="iqprev"><div class="iqpt">' + J.t + ' · Level ' + l + '</div><div class="iqpw ar">' + L.kenal.slice(0, 3).map(function (t) { return esc(t.ar); }).join(' · ') + '</div><h3>' + esc(L.judul) + '</h3>' +
          '<div class="iqpm"><span>' + [1, 2, 3].map(function (k) { return ic('star', 16, k <= s ? '#E2B33C' : '#DDD5EC', k <= s); }).join('') + '</span><span>10 soal</span><span>' + ic('heart', 14, '#E5484D', true) + ' +1 bila selesai</span></div>' +
          '<a class="btn pur block" href="#/iqro/l/' + j + '/' + l + '" data-close>' + ic('play', 16, '#fff', true) + (s ? 'Ulangi level' : 'Mulai belajar') + '</a></div>');
      });
    });
    qa('[data-lock]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); F.toast('Selesaikan level ' + nx + ' dulu, ya.'); }); });
    var c = q('.iqn.cur'); if (c && nx > 3) setTimeout(function () { c.scrollIntoView({ block: 'center' }); }, 60);
  }

  /* ---------- pelajaran: kenali materi, lalu 10 soal ---------- */
  function lesson(j, l) {
    var J = JILID[j - 1]; if (!J || l < 1 || l > J.n) { location.hash = '#/iqro'; return; }
    if (l > nextLevel(j) && !IQ().done[j + '-' + l]) { location.hash = '#/iqro/j/' + j; return; }
    var L = level(j, l);
    IQ().last = [j, l]; F.save();
    var k = 0;
    function kenal() {
      var t = L.kenal[k];
      F.view('<div class="screen full kq">' + K.gTop('#/iqro/j/' + j, { prog: 0 }) +
        '<div class="kuji"><span class="iqtag">Materi level ' + l + '</span><h2>' + esc(L.judul) + '</h2><p class="muted">Dengarkan dan baca contoh berikut</p></div>' +
        '<section class="pad"><button class="iqcard" data-say aria-label="Dengarkan ' + esc(t.lt) + '"><span class="ar">' + esc(t.ar) + '</span></button>' +
        '<div class="iqread">Dibaca: <b>' + esc(cap(t.lt)) + '</b></div><button class="iqhear" data-say>' + ic('vol', 16, '#3F5F45') + 'Sentuh untuk mendengar</button>' +
        (k === 0 ? '<p class="knote" style="margin-top:12px">' + esc(tipOf(j, l)) + '</p>' : '') + '</section>' +
        '<footer class="kfoot"><button class="btn pur block" data-act="nx">' + (k + 1 < L.kenal.length ? 'Contoh berikutnya' : 'Mulai latihan') + '</button></footer></div>');
      qa('[data-say]').forEach(function (b) { b.addEventListener('click', function () { say(t); }); });
      later(function () { say(t); }, 350);
      q('[data-act="nx"]').addEventListener('click', function () { if (k + 1 < L.kenal.length) { k++; kenal(); } else quiz(); });
    }
    function quiz() {
      if (IQ().h <= 0) return noHeart(j, l);
      var qs = makeQs(L), i = 0, wrong = 0, busy = false;
      function one() {
        var Q = qs[i]; busy = false;
        F.view('<div class="screen full kq iqq">' + topQ() + '<div class="kuji"><h2>' + esc(Q.title) + '</h2>' + Q.show + '</div><section class="pad" id="iqa">' + Q.body + '</section>' +
          (Q.check ? '<footer class="kfoot"><button class="btn pur block" data-act="cek" disabled>Periksa jawaban</button></footer>' : '') + '</div>');
        guardExit();
        qa('[data-say]').forEach(function (b) { b.addEventListener('click', function () { say(Q.t, b); }); });
        if (Q.auto) later(function () { say(Q.t, q('[data-say]')); }, 400);
        Q.bind(function (ok) {
          if (busy) return; busy = true;
          if (ok) { F.FX.ok(0); } else { F.FX.no(); wrong++; IQ().h = Math.max(0, IQ().h - 1); if (IQ().h < HMAX && IQ().h === HMAX - 1) IQ().ht = Date.now(); F.save(); var hp = q('.iqheart b'); if (hp) hp.textContent = IQ().h; }
          var nb = F.gSheet(ok, ok ? pick(['Masya Allah, hebat!', 'Benar!', 'Bagus sekali!']) : 'Yuk, perhatikan lagi', esc((ok ? 'Dibaca "' : 'Yang benar: "') + cap(Q.t.lt) + '"'), i + 1 < qs.length && IQ().h > 0 ? 'Lanjut' : 'Lihat hasil');
          if (!ok) say(Q.t);
          nb.addEventListener('click', function () { if (IQ().h <= 0) return finish(false); if (i + 1 < qs.length) { i++; one(); } else finish(true); });
        });
      }
      function topQ() {
        return '<header class="gqtop kgtop"><a class="gback" href="#/iqro/j/' + j + '" aria-label="Keluar">' + ic('close', 20, '#54409F') + '</a><div class="kgmid"><div class="iqlv">' + J.t + ' · Level ' + l + ' · ' + (i + 1) + '/' + qs.length + '</div><div class="kgbar"><i style="width:' + Math.round(i / qs.length * 100) + '%"></i></div></div>' + heartPill() + '</header>';
      }
      function finish(okAll) {
        var stars = !okAll ? 0 : wrong === 0 ? 3 : wrong <= 2 ? 2 : 1, key = j + '-' + l, prev = IQ().done[key] || 0;
        if (stars) { if (stars > prev) IQ().done[key] = stars; IQ().h = Math.min(HMAX, IQ().h + 1); F.markDay(); }
        var gain = Math.max(0, stars - prev); if (gain) st.stars += gain; F.save();
        var nl = l + 1 <= J.n ? l + 1 : null;
        K.result({ back: '#/iqro/j/' + j, backLabel: 'Kembali ke peta', title: stars === 3 ? 'Masya Allah, sempurna!' : stars ? 'Level selesai' : 'Hati habis', text: stars ? 'Kamu mendapat ' + stars + ' bintang dan 1 hati.' : 'Tidak apa-apa. Hati terisi lagi 1 setiap 20 menit, atau ulangi level yang sudah selesai.',
          stats: [[(qs.length - wrong) + '/' + qs.length, 'Benar'], [stars + '/3', 'Bintang'], [IQ().h + '', 'Hati', true]], score: stars ? 1 : 0, total: 1, who: 'ma',
          againLabel: stars && nl ? 'Level berikutnya' : 'Ulangi level', again: function () { location.hash = '#/iqro/l/' + j + '/' + (stars && nl ? nl : l); if (!stars || !nl) lesson(j, l); } });
      }
      one();
    }
    function guardExit() {
      var b = q('.gback'); if (!b) return;
      b.addEventListener('click', function (e) {
        e.preventDefault();
        F.openSheet('<div class="iqexit"><div class="iqexh">' + F.char('fa', 'pikir', 110, '') + '</div><h3>Keluar dari latihan?</h3><p class="muted">Kemajuan level ini belum tersimpan kalau kamu keluar sekarang.</p><button class="btn pur block" data-close>Lanjutkan belajar</button><a class="btn line block" href="#/iqro/j/' + j + '" data-close style="margin-top:10px">Keluar</a></div>');
      });
    }
    kenal();
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function tipOf(j, l) {
    if (j === 1) return 'Baca langsung tanpa dieja. Fathah (garis di atas) dibaca "a". Huruf tebal seperti Kho dan Ro dibaca lebih berat.';
    if (j === 2) return 'Huruf yang bersambung bentuknya berubah sedikit. Kenali titiknya untuk membedakan huruf.';
    if (j === 3) return 'Kasrah (garis di bawah) dibaca "i". Dhammah (seperti wawu kecil di atas) dibaca "u".';
    if (j === 4) return 'Tanwin (harakat dobel) dibaca dengan tambahan "n". Sukun (bulatan kecil) membuat huruf mati, dibaca menempel.';
    if (j === 5) return 'Fathah diikuti alif, kasrah diikuti ya mati, dan dhammah diikuti wawu mati dibaca panjang dua ketukan.';
    return l <= 3 ? 'Tasydid (seperti huruf w kecil) membuat huruf dibaca dobel.' : l <= 7 ? 'Alif lam di depan huruf qamariyah dibaca "al". Di depan huruf syamsiyah, lam tidak dibaca dan huruf sesudahnya bertasydid.' : 'Kata-kata ini ada di surah pendek Juz Amma.';
  }
  function say(t, el) { if (el) el.classList.add('playing'); F.sayAr(t.ar, function () { if (el) el.classList.remove('playing'); }); }
  function noHeart(j, l) {
    var wait = Math.max(0, HREG - (Date.now() - IQ().ht)), m = Math.ceil(wait / 60000);
    F.view('<div class="screen">' + F.topbar('Hati habis', 'Istirahat sebentar', '#/iqro/j/' + j) + '<section class="pad iqnoh">' + F.char('fa', 'sedih', 170, '') +
      '<h2>Hatimu habis</h2><p>1 hati terisi lagi dalam ' + m + ' menit. Sambil menunggu, ulangi level yang sudah selesai atau latih menulis huruf.</p>' +
      '<a class="btn pur block" href="#/tulis">Latih menulis</a><a class="btn line block" href="#/iqro/j/' + j + '" style="margin-top:10px">Kembali ke peta</a></section></div>');
  }

  /* jenis soal */
  var SHAPES = [['#F08A3E', '#B85A1A', 'circle'], ['#2FB36E', '#1E7A49', 'square'], ['#E9B21A', '#A67A0C', 'tri'], ['#7C4E3E', '#55322A', 'diamond']];
  function shapeSvg(k) { var s = SHAPES[k][2]; return '<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">' + (s === 'circle' ? '<circle cx="17" cy="17" r="14" fill="#fff"/>' : s === 'square' ? '<rect x="4" y="4" width="26" height="26" rx="6" fill="#fff"/>' : s === 'tri' ? '<path d="M17 4l14 25H3z" fill="#fff"/>' : '<path d="M17 2l15 15-15 15L2 17z" fill="#fff"/>') + '</svg>'; }
  function others(L, t, n, key) { key = key || 'ar'; var seen = {}; seen[t[key]] = 1; var o = []; shuf(L.pool).forEach(function (x) { if (!seen[x[key]] && o.length < n) { seen[x[key]] = 1; o.push(x); } }); return o; }
  function makeQs(L) {
    var types = ['dengar', 'latin', 'susunlatin', 'susunarab', 'kartu'], qs = [], pool = shuf(L.pool);
    for (var i = 0; i < 10; i++) {
      var t = pool[i % pool.length], ty = types[i % types.length];
      if ((ty === 'susunlatin' || ty === 'susunarab') && t.parts.length < 2) ty = i % 2 ? 'dengar' : 'latin';
      qs.push(QT[ty](L, t));
    }
    return shuf(qs);
  }
  function mcq(opts, ok, ar, cb) {
    return { body: '<div class="gopts' + (ar ? ' ar iqar' : '') + '" role="group" aria-label="Pilihan jawaban">' + opts.map(function (o, k) { return '<button class="gopt" data-o="' + k + '"><span class="gl">' + 'ABCD'[k] + '</span><span class="gt">' + esc(o) + '</span></button>'; }).join('') + '</div>',
      bind: function (done) { K.bindOpts(ok, function (right) { done(right); }); } };
  }
  var QT = {
    dengar: function (L, t) { var o = shuf([t].concat(others(L, t, 3))), m = mcq(o.map(function (x) { return x.ar; }), o.indexOf(t), true); return { t: t, title: 'Dengarkan baik-baik', auto: true, show: '<button class="iqplay" data-say aria-label="Putar suara">' + ic('vol', 34, '#fff') + '</button><p class="muted">Sentuh untuk putar ulang, lalu pilih tulisan Arab yang tepat</p>', body: m.body, bind: m.bind }; },
    latin: function (L, t) { var o = shuf([t].concat(others(L, t, 3, 'lt'))), m = mcq(o.map(function (x) { return cap(x.lt); }), o.indexOf(t), false); return { t: t, title: 'Bisa kamu baca?', show: '<div class="iqbig ar">' + esc(t.ar) + '</div>', body: m.body, bind: m.bind }; },
    susunlatin: function (L, t) { return susun(L, t, 'lt'); },
    susunarab: function (L, t) { return susun(L, t, 'ar'); },
    kartu: function (L, t) {
      var o = shuf([t].concat(others(L, t, 3))), sel = -1;
      return { t: t, title: 'Bunyikan bacaan ini', check: true, show: '<div class="iqbig ar">' + esc(t.ar) + '</div><p class="muted">Dengarkan tiap kartu, lalu pilih yang bunyinya cocok</p>',
        body: '<div class="iqcards" role="radiogroup" aria-label="Kartu suara">' + o.map(function (x, k) { return '<button class="iqsnd" role="radio" aria-checked="false" data-k="' + k + '" style="--c1:' + SHAPES[k][0] + ';--c2:' + SHAPES[k][1] + '" aria-label="Kartu suara ' + (k + 1) + '">' + ic('vol', 26, '#fff') + shapeSvg(k) + '</button>'; }).join('') + '</div>',
        bind: function (done) {
          qa('.iqsnd').forEach(function (b) { b.addEventListener('click', function () { sel = +b.dataset.k; qa('.iqsnd').forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); say(o[sel], b); q('[data-act="cek"]').disabled = false; }); });
          q('[data-act="cek"]').addEventListener('click', function () { if (sel < 0) return; this.disabled = true; qa('.iqsnd').forEach(function (x) { x.disabled = true; }); var ok = o[sel] === t; qa('.iqsnd')[o.indexOf(t)].classList.add('ok'); if (!ok) qa('.iqsnd')[sel].classList.add('no'); done(ok); });
        } };
    }
  };
  /* susun kepingan: latin (baca tulisan Arab) atau Arab (dengar suaranya) */
  function susun(L, t, key) {
    var parts = t.parts.map(function (p) { return p[key]; }), extra = [];
    shuf(L.pool).forEach(function (x) { x.parts.forEach(function (p) { if (extra.length < 3 && parts.indexOf(p[key]) < 0 && extra.indexOf(p[key]) < 0) extra.push(p[key]); }); });
    var chips = shuf(parts.concat(extra)), ans = [];
    var ar = key === 'ar';
    return { t: t, title: ar ? 'Dengar dan susun huruf Arab' : 'Bisa kamu baca?', auto: ar, check: true,
      show: ar ? '<button class="iqplay" data-say aria-label="Putar suara">' + ic('vol', 34, '#fff') + '</button><p class="muted">Dengarkan, lalu susun kepingan huruf Arabnya</p>' : '<div class="iqbig ar">' + esc(t.ar) + '</div>',
      body: '<div class="iqslot' + (ar ? ' ar' : '') + '" aria-live="polite"><span class="iqph">Pilih kepingan di bawah</span></div><div class="iqrow"><b>' + (ar ? 'Pilihan huruf Arab' : 'Pilihan bacaan') + '</b><button class="iqclr" data-clr>' + ic('repeat', 14, '#B85A1A') + 'Hapus</button></div>' +
        '<div class="iqchips' + (ar ? ' ar' : '') + '">' + chips.map(function (c, k) { return '<button class="iqchip" data-c="' + k + '">' + esc(ar ? c : cap(c)) + '</button>'; }).join('') + '</div>',
      bind: function (done) {
        var slot = q('.iqslot'), cek = q('[data-act="cek"]');
        function paint() {
          slot.innerHTML = ans.length ? ans.map(function (k, n) { return '<button class="iqpc" data-rm="' + n + '">' + esc(ar ? chips[k] : cap(chips[k])) + '<i aria-hidden="true">×</i></button>'; }).join('') : '<span class="iqph">Pilih kepingan di bawah</span>';
          qa('.iqchip').forEach(function (b) { b.disabled = ans.indexOf(+b.dataset.c) >= 0; });
          qa('[data-rm]').forEach(function (b) { b.addEventListener('click', function () { ans.splice(+b.dataset.rm, 1); paint(); }); });
          cek.disabled = ans.length !== parts.length;
        }
        qa('.iqchip').forEach(function (b) { b.addEventListener('click', function () { if (ans.length < parts.length) { ans.push(+b.dataset.c); F.FX.play('tap'); paint(); } }); });
        q('[data-clr]').addEventListener('click', function () { ans = []; paint(); });
        cek.addEventListener('click', function () {
          this.disabled = true; qa('.iqchip,.iqpc,[data-clr]').forEach(function (x) { x.disabled = true; });
          var ok = ans.map(function (k) { return chips[k]; }).join('|') === parts.join('|');
          slot.classList.add(ok ? 'ok' : 'no'); done(ok);
        });
        paint();
      } };
  }

  /* ====================================================================
     LATIH MENULIS: lihat bentuk, jiplak bayangan, tulis mandiri
     ==================================================================== */
  /* [huruf, jumlah titik, letak titik, cara menulis singkat] */
  var TL = [['ا', 0, '', 'Satu garis tegak dari atas ke bawah.'], ['ب', 1, 'bawah', 'Mangkuk lebar dari kanan ke kiri, satu titik di bawah.'], ['ت', 2, 'atas', 'Mangkuk lebar seperti Ba, dua titik di atas.'], ['ث', 3, 'atas', 'Mangkuk lebar, tiga titik di atas.'],
    ['ج', 1, 'tengah', 'Garis miring ke kiri, lalu lengkung besar ke bawah. Satu titik di dalam.'], ['ح', 0, '', 'Seperti Jim, tanpa titik.'], ['خ', 1, 'atas', 'Seperti Jim, satu titik di atas.'], ['د', 0, '', 'Garis miring ke bawah lalu belok ke kiri.'], ['ذ', 1, 'atas', 'Seperti Dal, satu titik di atas.'],
    ['ر', 0, '', 'Lengkung kecil turun ke kiri bawah garis.'], ['ز', 1, 'atas', 'Seperti Ro, satu titik di atas.'], ['س', 0, '', 'Tiga gigi kecil, lalu mangkuk.'], ['ش', 3, 'atas', 'Seperti Sin, tiga titik di atas.'], ['ص', 0, '', 'Lingkaran pipih, gigi kecil, lalu mangkuk.'],
    ['ض', 1, 'atas', 'Seperti Shod, satu titik di atas.'], ['ط', 0, '', 'Lingkaran pipih ke kanan, lalu garis tegak.'], ['ظ', 1, 'atas', 'Seperti Tho, satu titik di atas.'], ['ع', 0, '', 'Kepala kecil terbuka, lalu lengkung besar ke bawah.'], ['غ', 1, 'atas', 'Seperti Ain, satu titik di atas.'],
    ['ف', 1, 'atas', 'Kepala bulat kecil di kanan, garis panjang ke kiri. Satu titik di atas.'], ['ق', 2, 'atas', 'Kepala bulat, lalu mangkuk dalam. Dua titik di atas.'], ['ك', 0, '', 'Garis tegak, lalu dasar panjang ke kanan, dengan hamzah kecil di dalam.'], ['ل', 0, '', 'Garis tegak tinggi, lalu mangkuk ke kiri.'],
    ['م', 0, '', 'Lingkaran kecil, lalu ekor turun ke bawah.'], ['ن', 1, 'atas', 'Mangkuk bulat dalam, satu titik di atas.'], ['و', 0, '', 'Kepala bulat kecil, lalu ekor turun ke kiri.'], ['ه', 0, '', 'Lingkaran dengan lekukan di dalam.'], ['ء', 0, '', 'Seperti angka dua kecil, tidak menyentuh garis.'], ['ي', 2, 'bawah', 'Lengkung seperti huruf s, mangkuk ke kiri. Dua titik di bawah.']];
  var TBY = {}; TL.forEach(function (x, i) { TBY[i] = x; });
  function TW() { st.tulis = st.tulis || {}; return st.tulis; }
  function tulisHub() {
    var d = TW(), n = Object.keys(d).length;
    F.view('<div class="screen">' + F.topbar('Latih Menulis', n + ' dari 28 huruf sudah ditulis', '#/iqro') +
      '<p class="pad kintro">Pilih huruf. Ada 3 langkah: lihat bentuknya, jiplak bayangannya, lalu tulis sendiri tanpa contoh.</p>' +
      '<section class="pad twgrid">' + TL.map(function (t, i) { var s = d[t[0]] || 0; return '<a class="twl' + (s ? ' done' : '') + '" href="#/tulis/' + i + '"><span class="ar">' + t[0] + '</span><small>' + NAMA[t[0]] + '</small>' + (s ? '<i>' + ic('check', 12, '#fff') + '</i>' : '') + '</a>'; }).join('') + '</section></div>' + F.nav(''));
  }
  function tulis(idx) {
    var T = TBY[idx]; if (!T) { location.hash = '#/tulis'; return; }
    var step = 0, STEP = ['Lihat bentuk', 'Jiplak bayangan', 'Tulis mandiri'];
    var fontReady = document.fonts && document.fonts.load ? document.fonts.load('200px "KFGQPC Hafs"', T[0]) : Promise.resolve();
    function draw() {
      F.view('<div class="screen full kq twq">' + '<header class="gqtop kgtop"><a class="gback" href="#/tulis" aria-label="Keluar">' + ic('close', 20, '#54409F') + '</a><div class="kgmid"><div class="iqlv">' + NAMA[T[0]] + ' · Langkah ' + (step + 1) + ' dari 3: ' + STEP[step] + '</div><div class="twsteps">' + [0, 1, 2].map(function (k) { return '<i class="' + (k <= step ? 'on' : '') + '"></i>'; }).join('') + '</div></div>' + F.starPill(st.stars) + '</header>' +
        '<section class="pad twwrap"><div class="twpad"><canvas id="twc" aria-label="Kanvas menulis huruf ' + NAMA[T[0]] + '"></canvas>' +
        (step === 2 ? '<button class="twpeek" data-peek>Intip</button>' : step === 1 ? '<span class="twpeek ro">Mulai dari kanan</span>' : '') + '<button class="twsay" data-say aria-label="Dengar nama huruf">' + ic('vol', 18, '#54409F') + '</button></div><div class="twside">' +
        '<p class="twmsg" role="status" aria-live="polite">' + esc(step === 0 ? T[3] : step === 1 ? 'Jiplak bayangan huruf ' + NAMA[T[0]] + ' dengan jarimu.' : 'Tulis huruf ' + NAMA[T[0]] + ' tanpa bayangan.') + '</p>' +
        '<div class="twbtns">' + (step === 0 ? '<button class="btn soft" data-again>' + ic('repeat', 16, '#54409F') + 'Ulangi</button><button class="btn pur" data-next>Lanjut: jiplak</button>' : '<button class="btn soft" data-clear disabled>Hapus</button><button class="btn pur" data-check disabled>Periksa tulisan</button>') + '</div></div></section></div>');
      /* kanvas persegi yang selalu muat satu layar: di lanskap tombol pindah ke samping kanan */
      var cv = q('#twc'), wrap = q('.twwrap'), land = innerWidth > innerHeight && innerWidth >= 700;
      var top = q('.gqtop').getBoundingClientRect().bottom, side = q('.twside'), sideH = land ? 0 : side.getBoundingClientRect().height + 8;
      var availH = innerHeight - top - sideH - (land ? 28 : 24), availW = land ? wrap.clientWidth * 0.58 : wrap.clientWidth - (parseFloat(getComputedStyle(wrap).paddingLeft) || 0) * 2;
      var dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(Math.max(220, Math.min(availW, availH, 640))), H = W;
      cv.parentNode.style.width = W + 'px';
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
      var strokes = [], cur = null, peek = false;
      q('[data-say]').addEventListener('click', function () { F.sayAr(T[0] === 'ا' ? 'أَلِفْ' : T[0] + '\u064E'); });
      function glyph(c, alpha, color) { c.save(); c.globalAlpha = alpha; c.fillStyle = color; c.font = Math.round(W * 0.62) + 'px "KFGQPC Hafs"'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.direction = 'rtl'; c.fillText(T[0], W / 2, H * 0.66); c.restore(); }
      function base(c) { c.save(); c.strokeStyle = '#D8CFE8'; c.setLineDash([6, 6]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(16, H * 0.66); c.lineTo(W - 16, H * 0.66); c.stroke(); c.restore(); }
      function render(revealX) {
        ctx.clearRect(0, 0, W, H); base(ctx);
        if (step === 0) {
          ctx.save(); if (revealX != null) { ctx.beginPath(); ctx.rect(revealX, 0, W - revealX, H); ctx.clip(); } glyph(ctx, 1, '#2A2240'); ctx.restore();
          if (revealX != null && revealX > 0) { ctx.fillStyle = '#C2410C'; ctx.beginPath(); ctx.arc(revealX, H * 0.55, 7, 0, 7); ctx.fill(); }
          return;
        }
        if (step === 1 || peek) glyph(ctx, step === 1 ? 0.18 : 0.12, '#6A55C2');
        ctx.strokeStyle = '#2A2240'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = W * 0.05;
        strokes.forEach(function (s) { ctx.beginPath(); s.forEach(function (p, k) { if (k) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); if (s.length === 1) ctx.lineTo(s[0][0] + 0.1, s[0][1]); ctx.stroke(); });
      }
      fontReady.then(function () {
        if (step === 0) {
          var t0 = performance.now(), dur = RM ? 0 : 2200;
          (function anim(now) { var f = dur ? Math.min(1, (now - t0) / dur) : 1; render(W * (1 - f) - 2); if (f < 1) raf = requestAnimationFrame(anim); else { raf = 0; render(null); } })(t0);
          F.sayAr(T[0] === 'ا' ? 'أَلِفْ' : T[0] + '\u064E');
        } else render();
      });
      if (step === 0) {
        q('[data-again]').addEventListener('click', function () { draw(); });
        q('[data-next]').addEventListener('click', function () { step = 1; draw(); });
        return;
      }
      function pt(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
      cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); cur = [pt(e)]; strokes.push(cur); render(); upd(); });
      cv.addEventListener('pointermove', function (e) { if (!cur) return; cur.push(pt(e)); render(); });
      function end() { cur = null; upd(); }
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      function upd() { q('[data-clear]').disabled = !strokes.length; q('[data-check]').disabled = !strokes.length; }
      q('[data-clear]').addEventListener('click', function () { strokes = []; render(); upd(); q('.twmsg').className = 'twmsg'; q('.twmsg').textContent = step === 1 ? 'Jiplak bayangan huruf ' + NAMA[T[0]] + ' dengan jarimu.' : 'Tulis huruf ' + NAMA[T[0]] + ' tanpa bayangan.'; });
      var pk = q('[data-peek]'); if (pk) pk.addEventListener('click', function () { peek = true; render(); later(function () { peek = false; render(); }, 1400); });
      q('[data-check]').addEventListener('click', function () {
        var r = grade(strokes, step === 2), m = q('.twmsg');
        m.className = 'twmsg ' + (r.ok ? 'ok' : 'no'); m.textContent = r.msg;
        if (r.ok) {
          F.FX.ok(0);
          var b = q('.twbtns');
          if (step === 1) b.innerHTML = '<button class="btn soft" data-clear2>Hapus</button><button class="btn sage" data-go>Lanjut: tulis mandiri</button>';
          else { var prev = TW()[T[0]] || 0, s = r.stars; if (s > prev) { st.stars += s - prev; TW()[T[0]] = s; } F.markDay(); F.save(); b.innerHTML = '<a class="btn soft" href="#/tulis">Pilih huruf lain</a><a class="btn sage" href="#/tulis/' + ((idx + 1) % 28) + '">Huruf berikutnya</a>'; m.textContent = r.msg + ' ' + '★★★'.slice(0, s); }
          var go = q('[data-go]'); if (go) go.addEventListener('click', function () { step = 2; draw(); });
          var c2 = q('[data-clear2]'); if (c2) c2.addEventListener('click', function () { draw(); });
        } else F.FX.no();
      });
    }
    /* penilaian: bandingkan goresan anak dengan bentuk huruf dari fon, di kisi 64 x 64 */
    function grade(strokes, free) {
      var N = 64, cv = q('#twc'), W = parseFloat(cv.style.width), H = W, sc = N / W;
      var tc = document.createElement('canvas'); tc.width = N; tc.height = N; var t = tc.getContext('2d');
      t.font = Math.round(N * 0.62) + 'px "KFGQPC Hafs"'; t.textAlign = 'center'; t.textBaseline = 'alphabetic'; t.direction = 'rtl'; t.fillText(T[0], N / 2, N * 0.66);
      var TM = mask(t, N);
      var uc = document.createElement('canvas'); uc.width = N; uc.height = N; var u = uc.getContext('2d');
      var pts = []; strokes.forEach(function (s) { s.forEach(function (p) { pts.push(p); }); });
      var tx = 0, ty = 0, k = 1;
      if (free) {
        var tb = bbox(TM, N), ub = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; pts.forEach(function (p) { ub.x0 = Math.min(ub.x0, p[0] * sc); ub.y0 = Math.min(ub.y0, p[1] * sc); ub.x1 = Math.max(ub.x1, p[0] * sc); ub.y1 = Math.max(ub.y1, p[1] * sc); });
        var uw = Math.max(4, ub.x1 - ub.x0), uh = Math.max(4, ub.y1 - ub.y0), tw = tb.x1 - tb.x0 + 1, th = tb.y1 - tb.y0 + 1;
        k = Math.min(tw / uw, th / uh); if (!isFinite(k) || k <= 0) k = 1; k = Math.max(0.35, Math.min(3, k));
        tx = (tb.x0 + tb.x1) / 2 - (ub.x0 + ub.x1) / 2 * k; ty = (tb.y0 + tb.y1) / 2 - (ub.y0 + ub.y1) / 2 * k;
      }
      u.strokeStyle = '#000'; u.lineCap = 'round'; u.lineJoin = 'round'; u.lineWidth = Math.max(2, N * 0.05 * (free ? Math.min(1.4, k) : 1));
      strokes.forEach(function (s) { u.beginPath(); s.forEach(function (p, i) { var x = p[0] * sc * k + tx, y = p[1] * sc * k + ty; if (i) u.lineTo(x, y); else u.moveTo(x, y); }); if (s.length === 1) u.lineTo(s[0][0] * sc * k + tx + 0.3, s[0][1] * sc * k + ty); u.stroke(); });
      var UM = mask(u, N), Td = dil(TM, N, free ? 4 : 3), Ud = dil(UM, N, free ? 4 : 3);
      var tn = 0, cov = 0, un = 0, prec = 0;
      for (var i = 0; i < N * N; i++) { if (TM[i]) { tn++; if (Ud[i]) cov++; } if (UM[i]) { un++; if (Td[i]) prec++; } }
      var C = tn ? cov / tn : 0, P = un ? prec / un : 0, need = free ? [0.55, 0.6] : [0.7, 0.72];
      /* titik: bagian kecil yang terpisah dari badan huruf */
      var dots = blobs(UM, N), body = dots.sort(function (a, b) { return b.n - a.n; })[0], small = dots.filter(function (d) { return d !== body && d.n < (un * 0.18) && d.n >= 2; });
      var nm = NAMA[T[0]];
      if (C < need[0] || P < need[1]) return { ok: false, msg: C < need[0] ? 'Bentuknya belum lengkap. Ikuti lagi bentuk huruf ' + nm + '.' : 'Ada goresan yang keluar dari bentuk huruf. Coba lebih rapi.' };
      if (T[1] && !small.length) return { ok: false, msg: 'Titiknya belum ada. Huruf ' + nm + ' punya ' + T[1] + ' titik di ' + T[2] + '.' };
      if (!T[1] && small.length > 1) return { ok: false, msg: 'Huruf ' + nm + ' tidak punya titik.' };
      if (T[1] && body && T[2] !== 'tengah') {
        var above = small.filter(function (d) { return d.cy < body.cy; }).length, below = small.length - above;
        if ((T[2] === 'atas' && below > above) || (T[2] === 'bawah' && above > below)) return { ok: false, msg: 'Posisi titiknya terbalik. Untuk ' + nm + ', ' + T[1] + ' titik di ' + T[2] + '.' };
        if (T[1] === 3 && small.length === 1 && body.n > 0) { /* tiga titik sering tergores menyatu: diterima */ }
      }
      var s = C > 0.82 && P > 0.85 ? 3 : C > 0.68 ? 2 : 1;
      return { ok: true, stars: s, msg: free ? 'Masya Allah, luar biasa! Kamu sudah bisa menulis huruf ' + nm + ' sendiri.' : 'Masya Allah, rapi sekali! Jiplakanmu pas mengikuti bentuk huruf.' };
    }
    var rz = 0; RESIZE = function () { clearTimeout(rz); rz = setTimeout(function () { if (location.hash.indexOf('#/tulis/') === 0 && q('#twc')) draw(); }, 250); };
    window.addEventListener('resize', RESIZE);
    draw();
  }
  var RESIZE = null;
  function mask(c, N) { var d = c.getImageData(0, 0, N, N).data, m = new Uint8Array(N * N); for (var i = 0; i < N * N; i++) m[i] = d[i * 4 + 3] > 90 ? 1 : 0; return m; }
  function dil(m, N, r) { var o = new Uint8Array(N * N); for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (m[y * N + x]) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) { var X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && dx * dx + dy * dy <= r * r) o[Y * N + X] = 1; } return o; }
  function bbox(m, N) { var b = { x0: N, y0: N, x1: 0, y1: 0 }; for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (m[y * N + x]) { b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); } return b; }
  function blobs(m, N) {
    var seen = new Uint8Array(N * N), out = [];
    for (var i = 0; i < N * N; i++) if (m[i] && !seen[i]) {
      var st2 = [i], n = 0, sy = 0; seen[i] = 1;
      while (st2.length) { var p = st2.pop(), x = p % N, y = (p - x) / N; n++; sy += y; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var X = x + d[0], Y = y + d[1], j = Y * N + X; if (X >= 0 && Y >= 0 && X < N && Y < N && m[j] && !seen[j]) { seen[j] = 1; st2.push(j); } }); }
      out.push({ n: n, cy: sy / n });
    }
    return out;
  }

  /* ====================================================================
     BALON HURUF: pecahkan balon yang bunyinya disebut
     ==================================================================== */
  var BCOL = [['#F6B8C8', '#E58FA8'], ['#9FE3D3', '#6CC7B2'], ['#FFE29A', '#F2C65C'], ['#B9D3FF', '#8DB4F5'], ['#D9C6F5', '#B79BE6']];
  function balon() {
    var pool = ORDER.filter(function (x) { return x !== 'ء'; });
    var score = 0, combo = 0, lives = 3, target = null, balls = [], speed = 0.05, last = 0, alive = true, round = 0;
    F.view('<div class="bln" role="application" aria-label="Balon Huruf"><div class="blsky" aria-hidden="true"><i></i><i></i><i></i></div>' +
      '<header class="blhud"><a class="gback" href="#/game" aria-label="Keluar">' + ic('back', 20, '#54409F') + '</a><div class="blst"><div><small>Skor</small><b id="bsc">0</b></div><div><small>Combo</small><b id="bco" class="rose">x0</b></div><div><small>Nyawa</small><span id="bli">' + hearts(3) + '</span></div></div>' + '</header>' +
      '<div class="bltgt"><div><small>Pecahkan balon</small><b id="btg"></b></div><button class="blsay" data-say aria-label="Dengar lagi">' + ic('vol', 20, '#B0487A') + '</button></div>' +
      '<div class="blfield" id="bf"></div><div class="blhint">Ketuk balon yang benar</div></div>');
    var field = q('#bf');
    function hearts(n) { var h = ''; for (var i = 0; i < 3; i++) h += ic('heart', 16, i < n ? '#E5484D' : '#E7DFF0', i < n); return h; }
    function newTarget() {
      var L = pick(pool), v = pick(IQ().done['3-1'] ? ['a', 'i', 'u'] : ['a']);
      target = tok([[L, v]], true); round++;
      q('#btg').textContent = cap(target.lt).toUpperCase();
      F.sayAr(target.ar);
      var opts = [target]; while (opts.length < 4) { var o = tok([[pick(pool), v]], true); if (!opts.some(function (x) { return x.ar === o.ar || x.lt === o.lt; })) opts.push(o); }
      shuf(opts).forEach(function (o, i) { spawn(o, i); });
    }
    function spawn(t, i) {
      var el = document.createElement('button'), c = BCOL[(round + i) % BCOL.length], w = field.clientWidth;
      el.className = 'blb'; el.innerHTML = '<span class="ar">' + esc(t.ar) + '</span><i class="blstr"></i>'; el.style.setProperty('--b1', c[0]); el.style.setProperty('--b2', c[1]); el.setAttribute('aria-label', 'Balon ' + t.lt);
      var b = { el: el, t: t, x: 6 + i * (w - 100) / 3, y: field.clientHeight * (0.5 + (i % 2) * 0.2 + Math.random() * 0.06), sway: Math.random() * 6 };
      el.addEventListener('click', function () { hit(b); });
      field.appendChild(el); balls.push(b);
    }
    function clear() { balls.forEach(function (b) { b.el.remove(); }); balls = []; }
    function hit(b) {
      if (!alive || b.popped) return;
      if (b.t.ar === target.ar) {
        b.popped = true; combo++; var add = 10 + Math.max(0, combo - 1) * 2; score += add; F.FX.ok(combo);
        b.el.classList.add('pop'); float('+' + add + (combo > 1 ? ' · combo x' + combo : ''), b);
        q('#bsc').textContent = score; q('#bco').textContent = 'x' + combo; speed = Math.min(0.16, speed + 0.004);
        later(function () { clear(); newTarget(); }, 380);
      } else { miss(b); }
    }
    function miss(b) {
      combo = 0; lives--; F.FX.no(); q('#bco').textContent = 'x0'; q('#bli').innerHTML = hearts(lives);
      if (b) { b.el.classList.add('shake'); later(function () { b.el.classList.remove('shake'); }, 400); }
      if (lives <= 0) end();
    }
    function float(txt, b) { var f = document.createElement('div'); f.className = 'blplus'; f.textContent = txt; f.style.left = b.x + 'px'; f.style.top = b.y + 'px'; field.appendChild(f); later(function () { f.remove(); }, 900); }
    function tick(now) {
      if (!alive) return;
      var dt = last ? Math.min(50, now - last) : 16; last = now;
      var escaped = false;
      balls.forEach(function (b) { if (b.popped) return; b.y -= speed * dt; var x = b.x + Math.sin(now / 700 + b.sway) * 8; b.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px)'; if (b.t.ar === target.ar && b.y < -160) escaped = true; });
      if (escaped) { clear(); miss(null); if (alive) newTarget(); }
      raf = requestAnimationFrame(tick);
    }
    function end() {
      alive = false; if (raf) cancelAnimationFrame(raf); raf = 0;
      var B = st.gbest = st.gbest || {}, prev = B.balon || 0; B.balon = Math.max(prev, score); var earned = score >= 150 ? 3 : score >= 80 ? 2 : score >= 30 ? 1 : 0; st.stars += earned; F.markDay(); F.save();
      K.result({ back: '#/game', backLabel: 'Kembali ke Games', title: score > prev ? 'Rekor baru!' : 'Hebat!', text: 'Permainan selesai.', stats: [[score + '', 'Skor'], [B.balon + '', 'Terbaik'], ['+' + earned, 'Bintang', true]], score: 1, total: 1, who: 'fa', again: balon });
    }
    q('[data-say]').addEventListener('click', function () { if (target) F.sayAr(target.ar); });
    later(function () { newTarget(); raf = requestAnimationFrame(tick); }, 400);
  }

  /* ====================================================================
     PASANG HURUF: balik kartu, pasangkan huruf Arab dengan bacaannya
     ==================================================================== */
  function pasang() {
    var letters = shuf(ORDER.filter(function (x) { return x !== 'ء'; })).slice(0, 6), cards = [], open = [], moves = 0, found = 0, t0 = Date.now(), lock = false;
    letters.forEach(function (x, i) { var t = tok([[x, 'a']], true); cards.push({ id: i, kind: 'ar', label: t.ar, t: t }, { id: i, kind: 'lt', label: cap(t.lt), t: t }); });
    cards = shuf(cards);
    F.view('<div class="screen full kq">' + '<header class="gqtop kgtop"><a class="gback" href="#/game" aria-label="Keluar">' + ic('close', 20, '#54409F') + '</a><div class="kgmid"><div class="iqlv">Pasang Huruf · <span id="pmv">0</span> langkah</div><div class="kgbar"><i id="ppr" style="width:0%"></i></div></div>' + F.starPill(st.stars) + '</header>' +
      '<div class="kuji"><h2>Pasangkan huruf dengan bacaannya</h2><p class="muted">Buka dua kartu. Kalau cocok, kartunya tetap terbuka.</p></div>' +
      '<section class="pad pmgrid">' + cards.map(function (c, k) { return '<button class="pmc" data-k="' + k + '" aria-label="Kartu tertutup"><span class="pmf" aria-hidden="true">' + ic('star', 22, '#CBBDEB', true) + '</span><span class="pmb' + (c.kind === 'ar' ? ' ar' : '') + '">' + esc(c.label) + '</span></button>'; }).join('') + '</section></div>');
    qa('.pmc').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = +b.dataset.k, c = cards[k];
        if (lock || b.classList.contains('up') || b.classList.contains('ok')) return;
        b.classList.add('up'); b.setAttribute('aria-label', c.kind === 'ar' ? 'Huruf ' + c.t.lt : 'Bacaan ' + c.label); if (c.kind === 'ar') F.sayAr(c.t.ar); else F.FX.play('tap');
        open.push(k);
        if (open.length === 2) {
          moves++; q('#pmv').textContent = moves; lock = true;
          var a = cards[open[0]], d = cards[open[1]], ba = qa('.pmc')[open[0]], bd = qa('.pmc')[open[1]];
          if (a.id === d.id && a.kind !== d.kind) {
            later(function () { ba.classList.add('ok'); bd.classList.add('ok'); F.FX.ok(0); found++; q('#ppr').style.width = Math.round(found / 6 * 100) + '%'; open = []; lock = false; if (found === 6) later(end, 600); }, 350);
          } else later(function () { ba.classList.remove('up'); bd.classList.remove('up'); ba.setAttribute('aria-label', 'Kartu tertutup'); bd.setAttribute('aria-label', 'Kartu tertutup'); open = []; lock = false; }, 900);
        }
      });
    });
    function end() {
      var sec = Math.round((Date.now() - t0) / 1000), B = st.gbest = st.gbest || {}, prev = B.pasang; B.pasang = prev ? Math.min(prev, moves) : moves;
      var earned = moves <= 8 ? 3 : moves <= 12 ? 2 : 1; st.stars += earned; F.markDay(); F.save();
      K.result({ back: '#/game', backLabel: 'Kembali ke Games', title: !prev || moves < prev ? 'Rekor baru!' : 'Semua cocok!', text: '6 pasang dalam ' + moves + ' langkah dan ' + sec + ' detik. Makin sedikit langkah makin bagus.', stats: [[moves + '', 'Langkah'], [B.pasang + '', 'Terbaik'], ['+' + earned, 'Bintang', true]], score: 1, total: 1, who: 'ma', again: pasang });
    }
  }

  /* ---------- router ---------- */
  R.iqro = function (p) { E(); if (p[1] === 'j') map(+p[2] || 1); else if (p[1] === 'l') lesson(+p[2] || 1, +p[3] || 1); else hub(); };
  R.tulis = function (p) { E(); if (p[1] != null && p[1] !== '') tulis(+p[1]); else tulisHub(); };
  R.balon = function () { E(); balon(); };
  R.pasang = function () { E(); pasang(); };

  window.FaMaIqro = {
    stop: stop,
    /* ringkasan untuk Beranda dan tab Games */
    summary: function (s) {
      var iq = s.iq || { done: {} }, n = Object.keys(iq.done || {}).length, last = iq.last;
      return { n: n, text: last ? 'Lanjut Jilid ' + last[0] + ' · ' + n + ' level selesai' : 'Jilid 1 sampai 6, mulai dari huruf', tulis: Object.keys(s.tulis || {}).length };
    }
  };
})();
