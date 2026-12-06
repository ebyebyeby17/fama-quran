/* FaMa Qur'an v1: aplikasi setor hafalan dengan suara untuk anak. */
(function () {
  'use strict';
  var $app = document.getElementById('app');
  var audio = document.getElementById('audio');
  var M = window.FaMaMatch, S = window.FaMaSpeech;

  /* ---------- penyimpanan di HP ---------- */
  var KEY = 'fama.v1';
  var DEF = { name: '', target: 5, qari: 'Husary_Muallim_128kbps', arSize: 28, onboarded: false, ayah: {}, days: {}, stars: 0, last: null, showTr: true };
  var st = load();
  function load() {
    try { var o = JSON.parse(localStorage.getItem(KEY) || '{}'); return Object.assign({}, DEF, o); }
    catch (e) { return Object.assign({}, DEF); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { toast('Penyimpanan HP penuh, progres tidak tersimpan.'); } }
  document.documentElement.style.setProperty('--ar-size', st.arSize + 'px');

  var QARI = [
    ['Husary_Muallim_128kbps', 'Syaikh Husary (pelan, untuk belajar)'],
    ['Minshawy_Teacher_128kbps', 'Syaikh Minshawi (mode guru)'],
    ['Alafasy_128kbps', 'Syaikh Mishary Alafasy']
  ];

  /* ---------- tanggal ---------- */
  function ymd(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return ymd(d); }
  var today = function () { return ymd(); };

  /* ---------- data Qur'an ---------- */
  var cache = {}, indexData = null;
  function getJSON(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function getIndex() { return indexData ? Promise.resolve(indexData) : getJSON('data/index.json').then(function (d) { indexData = d; return d; }); }
  function getSurah(n) { return cache[n] ? Promise.resolve(cache[n]) : getJSON('data/surah/' + n + '.json').then(function (d) { cache[n] = d; return d; }); }

  /* ---------- bantuan tampilan ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var IC = {
    home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4Z"/>',
    book: '<path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5ZM12 6v14"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    back: '<path d="m15 6-6 6 6 6"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12 5 5 9-10"/>',
    play: '<path d="M8 5v14l11-7Z"/>', pause: '<rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/>',
    prev: '<path d="M6 5h2v14H6zM20 5v14L9 12Z"/>', next: '<path d="M16 5h2v14h-2zM4 5v14l11-7Z"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3Z"/>',
    ear: '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0"/><path d="M10 9a2 2 0 0 1 4 0"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>', repeat: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>'
  };
  function ic(n, size, color, fill) {
    size = size || 22; color = color || 'currentColor';
    var f = fill ? color : 'none';
    return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="' + f + '" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + IC[n] + '</svg>';
  }
  function logo(size) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 96 96" role="img" aria-label="Logo FaMa"><rect width="96" height="96" rx="26" fill="#6A55C2"/><path d="M26 80V46a22 22 0 0 1 44 0v34Z" fill="#F7F2EC"/><rect x="34.2" y="46" width="3.6" height="8" rx="1.8" fill="#2A2240"/><rect x="40.2" y="42" width="3.6" height="16" rx="1.8" fill="#2A2240"/><rect x="46.2" y="38" width="3.6" height="24" rx="1.8" fill="#D9A0A4"/><rect x="52.2" y="42" width="3.6" height="16" rx="1.8" fill="#2A2240"/><rect x="58.2" y="46" width="3.6" height="8" rx="1.8" fill="#2A2240"/><path d="M31 66l16 3.5v5L31 71ZM49 69.5 65 66v5l-16 3.5Z" fill="#2A2240"/></svg>';
  }
  var CH = { fa: ['img/fa.png', 295 / 800], ma: ['img/ma.png', 269 / 800], faf: ['img/fa-depan.png', 189 / 480], maf: ['img/ma-depan.png', 179 / 480] };
  function char(k, h, alt, cls, extra) {
    var w = Math.round(h * CH[k][1]);
    return '<span style="position:relative;display:inline-block;width:' + w + 'px;height:' + h + 'px" class="' + (cls == null ? 'bob' : cls) + '"><img class="char" src="' + CH[k][0] + '" alt="' + esc(alt) + '" width="' + w + '" height="' + h + '">' + (extra || '') + '</span>';
  }
  var SOUND = '<svg class="wave" aria-hidden="true" width="26" height="44" viewBox="0 0 26 44" style="position:absolute;left:100%;top:4%;margin-left:2px"><path d="M4 12q7 10 0 20M13 5q13 17 0 34" stroke="#6A55C2" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>';
  var STARS = '<svg aria-hidden="true" width="120" height="80" viewBox="0 0 120 80" style="position:absolute;left:50%;top:-14px;margin-left:-60px;overflow:visible"><path class="tw" d="M14 30l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="#CFAE62"/><path class="tw" style="animation-delay:.3s" d="M104 14l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z" fill="#CFAE62"/><circle class="tw" style="animation-delay:.6s" cx="110" cy="56" r="4" fill="#B9A8E3"/></svg>';

  function nav(active) {
    var items = [['#/', 'Beranda', 'home'], ['#/surah', 'Mushaf', 'book'], null, ['#/koleksi', 'Koleksi', 'grid'], ['#/atur', 'Atur', 'gear']];
    return '<nav class="nav" aria-label="Navigasi utama">' + items.map(function (it) {
      if (!it) return '<a class="fab" href="' + (st.last ? '#/setor/' + st.last.s : '#/surah') + '" aria-label="Setor hafalan">' + ic('mic', 26, '#2A2240') + '</a>';
      return '<a href="' + it[0] + '"' + (it[0] === active ? ' aria-current="page"' : '') + '>' + ic(it[2], 22) + it[1] + '</a>';
    }).join('') + '</nav>';
  }
  function topbar(title, sub, backHref, right) {
    return '<header class="topbar"><a class="iconbtn" style="background:var(--tint)" href="' + (backHref || '#/') + '" aria-label="Kembali">' + ic('back', 22) + '</a><div style="flex:1;min-width:0"><h1>' + title + '</h1>' + (sub ? '<div class="muted" style="font-size:12px">' + sub + '</div>' : '') + '</div>' + (right || '') + '</header>';
  }
  function view(html) { stopAll(); $app.innerHTML = html; window.scrollTo(0, 0); }
  function loadingView(text) { $app.innerHTML = '<div class="loading" role="status"><span class="spin" aria-hidden="true"></span>' + text + '</div>'; }
  function errorView(text) {
    $app.innerHTML = '<div class="screen"><div class="empty" role="alert"><p>' + text + '</p><button class="btn ink" data-act="reload">Coba lagi</button></div></div>' + nav('');
  }
  var toastTimer;
  function toast(text) {
    var old = document.querySelector('.toast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = text;
    document.body.appendChild(t); clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.remove(); }, 3200);
  }
  function confirmSheet(title, body, okText, onOk) {
    var o = document.createElement('div'); o.className = 'overlay';
    o.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="dlgT"><h2 id="dlgT" style="font-size:20px">' + title + '</h2><p class="muted" style="font-size:14px;line-height:1.5">' + body + '</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px"><button class="btn line" data-x="no">Batal</button><button class="btn ink" data-x="ok">' + okText + '</button></div></div>';
    function close() { o.remove(); document.removeEventListener('keydown', key); }
    function key(e) { if (e.key === 'Escape') close(); }
    o.addEventListener('click', function (e) {
      var b = e.target.closest('[data-x]');
      if (e.target === o || (b && b.dataset.x === 'no')) close();
      else if (b && b.dataset.x === 'ok') { close(); onOk(); }
    });
    document.addEventListener('keydown', key);
    document.body.appendChild(o); o.querySelector('[data-x="ok"]').focus();
  }

  /* ---------- progres ---------- */
  var GAP = [1, 2, 4, 7, 14, 30, 60];
  function rec(s, a) { return st.ayah[s + ':' + a]; }
  function markAyah(s, a, lancar) {
    var k = s + ':' + a, r = st.ayah[k] || { lvl: 0 };
    if (lancar) { r.lvl = Math.min((r.lvl || 0) + 1, GAP.length); r.st = 'lancar'; r.next = addDays(GAP[r.lvl - 1]); st.stars++; }
    else { r.lvl = 0; r.st = 'ulang'; r.next = today(); }
    r.last = today(); st.ayah[k] = r;
    if (lancar) st.days[today()] = (st.days[today()] || 0) + 1;
    else if (!st.days[today()]) st.days[today()] = 0;
  }
  function dueList() {
    var t = today(), out = {};
    Object.keys(st.ayah).forEach(function (k) {
      var r = st.ayah[k]; if (r.next && r.next <= t) { var p = k.split(':'); (out[p[0]] = out[p[0]] || []).push(+p[1]); }
    });
    Object.keys(out).forEach(function (s) { out[s].sort(function (a, b) { return a - b; }); });
    return out;
  }
  function streak() {
    var n = 0, d = new Date();
    if (st.days[ymd(d)] === undefined) d.setDate(d.getDate() - 1);
    while (st.days[ymd(d)] !== undefined) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function lancarCount(s) {
    return Object.keys(st.ayah).filter(function (k) { return st.ayah[k].st === 'lancar' && (!s || k.split(':')[0] == s); }).length;
  }

  /* ---------- audio murottal ---------- */
  var play = null; // {s, list:[ayat], i, rep, left, onAyah}
  function pad3(n) { return ('00' + n).slice(-3); }
  function audioUrl(s, a) { return 'https://everyayah.com/data/' + st.qari + '/' + pad3(s) + pad3(a) + '.mp3'; }
  function playAyat(s, list, i, rep, onAyah) {
    play = { s: s, list: list, i: i || 0, rep: rep || 1, left: rep || 1, onAyah: onAyah };
    startAudio();
  }
  function startAudio() {
    if (!play) return;
    audio.src = audioUrl(play.s, play.list[play.i]);
    audio.play().catch(function () { toast('Murottal butuh internet. Coba lagi saat tersambung.'); stopAudio(); });
    if (play.onAyah) play.onAyah(play.list[play.i], true);
  }
  audio.addEventListener('ended', function () {
    if (!play) return;
    play.left--;
    if (play.left > 0) { startAudio(); return; }
    play.i++; play.left = play.rep;
    if (play.i < play.list.length) startAudio();
    else { var cb = play.onAyah; stopAudio(); if (cb) cb(null, false); }
  });
  audio.addEventListener('error', function () { if (play) { toast('Murottal butuh internet. Coba lagi saat tersambung.'); var cb = play.onAyah; stopAudio(); if (cb) cb(null, false); } });
  function stopAudio() { play = null; try { audio.pause(); } catch (e) { /* abaikan */ } }
  function stopAll() { stopAudio(); if (S.isActive()) S.stop(); }

  /* ---------- layar: pengenalan ---------- */
  function onboarding() {
    view('<div class="screen full">' +
      '<section style="height:430px;background:var(--lav);border-radius:0 0 40px 40px;position:relative;overflow:hidden">' +
      '<svg aria-hidden="true" width="100%" height="430" viewBox="0 0 390 430" preserveAspectRatio="xMidYMax meet" style="position:absolute;left:0;top:0"><path d="M60 430V250a135 135 0 0 1 270 0v180" fill="#B9A8E3"/></svg>' +
      '<div style="position:absolute;left:50%;bottom:0;transform:translateX(-50%);display:flex;align-items:flex-end;gap:18px">' + char('fa', 240, 'Fa') + char('ma', 240, 'Ma') + '</div>' +
      '<span class="rise d2" style="position:absolute;left:20px;top:56px;padding:9px 14px;border-radius:16px;background:#fff;font-size:13px;font-weight:600">Setor pakai suara</span>' +
      '<span class="rise d4" style="position:absolute;right:20px;top:110px;padding:9px 14px;border-radius:16px;background:#fff;font-size:13px;font-weight:600">Dicek kata demi kata</span>' +
      '</section>' +
      '<section class="pad" style="padding-top:24px;display:flex;flex-direction:column;gap:12px;flex:1">' +
      '<h1 class="rise d1" style="font-size:30px;line-height:1.18;font-weight:800;letter-spacing:-.5px">Hafalan jadi seru,<br>setor bareng <span style="color:var(--pur)">Fa dan Ma</span></h1>' +
      '<p class="muted" style="margin:0;font-size:15px;line-height:1.5">Baca hafalanmu tanpa melihat. Fa dan Ma ikut mendengarkan dan menandai kata yang terlewat.</p>' +
      '<div><label class="lbl" for="nm">Nama panggilan (boleh dikosongkan)</label><input id="nm" type="text" maxlength="20" autocomplete="off" placeholder="Nama panggilanmu"></div>' +
      '<button class="btn ink block" data-act="start" style="margin:auto 0 20px">Ayo mulai</button>' +
      '</section></div>');
  }

  /* ---------- layar: beranda ---------- */
  function gauge(done, target) {
    var n = Math.max(3, Math.min(target, 12)), cx = 140, cy = 140, r = 104, segs = '', step = 180 / n, gap = Math.min(3.2, step / 5);
    var filled = Math.min(n, Math.round(done / target * n));
    for (var k = 0; k < n; k++) {
      var a0 = (180 - k * step - gap) * Math.PI / 180, a1 = (180 - (k + 1) * step + gap) * Math.PI / 180;
      segs += '<path style="animation:seg .35s ease-out ' + (0.2 + k * 0.07).toFixed(2) + 's both;transform-box:fill-box;transform-origin:center" d="M' + (cx + r * Math.cos(a0)).toFixed(1) + ' ' + (cy - r * Math.sin(a0)).toFixed(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + (cx + r * Math.cos(a1)).toFixed(1) + ' ' + (cy - r * Math.sin(a1)).toFixed(1) + '" stroke="' + (k < filled ? '#D9A0A4' : '#EEE8FA') + '" stroke-width="' + (n > 8 ? 28 : 34) + '" stroke-linecap="round" fill="none"/>';
    }
    return '<svg aria-hidden="true" width="280" height="160" viewBox="0 0 280 160">' + segs + '</svg>';
  }
  function week() {
    var d = new Date(), dow = (d.getDay() + 6) % 7, names = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'], out = '';
    for (var i = 0; i < 7; i++) {
      var x = new Date(); x.setDate(d.getDate() - dow + i); var k = ymd(x), isT = i === dow;
      var c = st.days[k] !== undefined ? 'day done' : (isT ? 'day today' : 'day');
      out += '<li' + (isT ? ' style="font-weight:700"' : '') + '><span class="' + c + '">' + (st.days[k] !== undefined ? ic('check', 16, '#fff') : (isT ? x.getDate() : '')) + '</span>' + names[i] + '</li>';
    }
    return '<ul class="week" aria-label="Setoran minggu ini">' + out + '</ul>';
  }
  function home() {
    var done = st.days[today()] || 0, due = dueList(), dueN = Object.keys(due).reduce(function (n, s) { return n + due[s].length; }, 0);
    var hi = st.name ? 'Assalamu\'alaikum, ' + esc(st.name) + '!' : 'Assalamu\'alaikum!';
    var cont = st.last
      ? '<a class="card rise d2 row" href="#/setor/' + st.last.s + '" style="margin:16px 20px 0;color:var(--ink)"><span class="num ar" style="width:58px;height:58px;border-radius:18px;font-size:20px;font-weight:400">' + esc(st.last.name) + '</span><span style="flex:1"><span class="muted" style="font-size:12px;font-weight:600">Lanjutkan setoran</span><br><b style="font-size:17px">' + esc(st.last.latin) + ' ' + st.last.from + ' sampai ' + st.last.to + '</b></span>' + ic('mic', 22, '#6A55C2') + '</a>'
      : '<div class="card rise d2" style="margin:16px 20px 0"><b>Belum ada setoran</b><p class="muted" style="margin:4px 0 12px;font-size:14px">Pilih surah yang sedang kamu hafal, lalu setor dengan suaramu.</p><a class="btn pur block" href="#/surah">Pilih surah</a></div>';
    var dueCard = dueN ? '<a class="card rise d3 row" href="#/koleksi" style="margin:10px 20px 0;color:var(--ink);background:var(--roseT);border-color:#EBC5C7"><span style="flex:1"><b>Ulang ' + dueN + ' ayat hari ini</b><br><span class="muted" style="font-size:12px">Supaya hafalan tetap kuat</span></span>' + ic('repeat', 22, '#8C4A52') + '</a>' : '';
    view('<div class="screen">' +
      '<section class="hero"><header class="row">' + logo(40) + '<div style="flex:1"><div style="font-size:13px;color:var(--ink2)">' + hi + '</div><h1 style="font-size:20px;font-weight:700">Yuk setor hari ini</h1></div></header>' +
      '<div style="position:relative;width:280px;height:160px;margin-top:14px">' + gauge(done, st.target) +
      '<div style="position:absolute;left:0;right:0;bottom:4px;text-align:center"><div style="font-size:12px;font-weight:600;color:var(--ink2)">Target hari ini</div><div style="font-size:38px;font-weight:800;line-height:1.1">' + done + '<span style="font-size:20px;font-weight:600;color:var(--ink2)"> / ' + st.target + ' ayat</span></div></div></div>' +
      '<div style="position:absolute;right:16px;top:70px">' + char('fa', 180, 'Fa menyemangati') + '</div>' + week() + '</section>' +
      cont + dueCard +
      '<nav class="tiles rise d4" aria-label="Pilihan" style="margin:18px 20px 0">' +
      tile('#/surah?setor=1', 'Setor suara', 'mic', 'var(--roseT)') + tile('#/surah', 'Mushaf', 'book', 'var(--tint)') + tile('#/koleksi', 'Koleksi', 'grid', 'var(--sageT)') + tile('#/atur', 'Atur', 'gear', '#fff') +
      '</nav></div>' + nav('#/'));
  }
  function tile(href, label, icon, bg) {
    return '<a class="tile" href="' + href + '"><span class="ic" style="background:' + bg + (bg === '#fff' ? ';border:1.5px solid var(--line)' : '') + '">' + ic(icon, 26, '#2A2240') + '</span>' + label + '</a>';
  }

  /* ---------- layar: daftar surah ---------- */
  function surahList(q) {
    var forSetor = /setor=1/.test(q || '');
    loadingView('Memuat daftar surah…');
    getIndex().then(function (idx) {
      var filter = 'juz30';
      view('<div class="screen">' + topbar(forSetor ? 'Pilih surah untuk disetor' : 'Mushaf', '114 surah', '#/') +
        '<div class="pad"><label class="lbl" for="q" style="position:absolute;left:-9999px">Cari surah</label><input id="q" type="search" placeholder="Cari nama atau nomor surah" autocomplete="off"></div>' +
        '<div class="pad row" role="group" aria-label="Saring" style="margin-top:10px;gap:8px"><button class="chip" data-f="juz30" aria-pressed="true">Juz 30</button><button class="chip" data-f="all" aria-pressed="false">Semua surah</button></div>' +
        '<div class="pad list" id="lst" style="margin-top:12px"></div></div>' + nav('#/surah'));
      var $q = document.getElementById('q'), $l = document.getElementById('lst');
      function draw() {
        var t = $q.value.trim().toLowerCase();
        var rows = idx.filter(function (r) {
          if (!t && filter === 'juz30' && r[0] < 78) return false;
          return !t || String(r[0]) === t || r[2].toLowerCase().indexOf(t) >= 0 || r[3].toLowerCase().indexOf(t) >= 0;
        });
        $l.innerHTML = rows.length ? rows.map(function (r) {
          var lc = lancarCount(r[0]);
          return '<a class="item" href="#/' + (forSetor ? 'setor' : 'mushaf') + '/' + r[0] + '"><span class="num">' + r[0] + '</span><span style="flex:1;min-width:0"><b>' + esc(r[2]) + '</b><br><span class="muted" style="font-size:12px">' + esc(r[3]) + ' · ' + r[4] + ' ayat' + (lc ? ' · ' + lc + ' lancar' : '') + '</span></span><span class="ar" style="font-size:22px;color:var(--pur2)">' + esc(r[1]) + '</span></a>';
        }).join('') : '<div class="empty">Surah tidak ditemukan. Coba ketik nama lain, misalnya "Mulk" atau nomor "67".</div>';
      }
      $q.addEventListener('input', draw);
      $app.querySelectorAll('[data-f]').forEach(function (b) {
        b.addEventListener('click', function () { filter = b.dataset.f; $app.querySelectorAll('[data-f]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); draw(); });
      });
      draw();
    }).catch(function () { errorView('Daftar surah gagal dimuat.'); });
  }

  /* ---------- layar: mushaf ---------- */
  function mushaf(n) {
    loadingView('Memuat surah…');
    getSurah(n).then(function (s) {
      var rep = 1;
      var bism = (n !== 1 && n !== 9) ? '<div class="ar" style="text-align:center;font-size:26px;color:var(--pur2);margin:14px 0 6px">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</div>' : '';
      view('<div id="mu"><div class="screen" style="padding-bottom:190px">' + topbar(esc(s.latin), esc(s.arti) + ' · ' + s.count + ' ayat', '#/surah', '<a class="btn rose" style="height:44px;font-size:14px;padding:0 14px" href="#/setor/' + n + '">' + ic('mic', 18, '#2A2240') + 'Setor</a>') +
        '<div class="pad row" style="gap:8px;margin-top:4px"><button class="chip" data-act="tr" aria-pressed="' + st.showTr + '">Terjemah</button><button class="chip" data-act="rep" aria-pressed="false">Ulang 3x</button><button class="chip" data-act="font" aria-label="Ganti ukuran huruf Arab">Aa</button></div>' +
        '<div class="pad" id="ayat">' + bism + s.ayat.map(function (t, i) {
          return '<article class="ayah" id="a' + (i + 1) + '"><div class="row" style="justify-content:space-between"><span class="num">' + (i + 1) + '</span><button class="iconbtn" style="background:var(--tint)" data-play="' + (i + 1) + '" aria-label="Putar ayat ' + (i + 1) + '">' + ic('play', 18, '#54409F', true) + '</button></div><p class="ar">' + esc(t) + '</p><p class="tr"' + (st.showTr ? '' : ' hidden') + '>' + esc(s.id[i]) + '</p></article>';
        }).join('') + '</div></div>' +
        '<section class="player" id="pl" aria-label="Pemutar murottal"><div class="row"><div style="flex:1;font-size:13px;line-height:1.4"><b id="plT">Murottal ' + esc(s.latin) + '</b><br><span style="color:var(--lav)" id="plS">' + esc(qariName()) + '</span></div>' +
        '<button class="iconbtn" style="background:rgba(247,242,236,.12)" data-act="prev" aria-label="Ayat sebelumnya">' + ic('prev', 18, '#F7F2EC', true) + '</button>' +
        '<button class="iconbtn" style="width:50px;height:50px;border-radius:18px;background:var(--lav)" data-act="pp" id="ppB" aria-label="Putar">' + ic('play', 20, '#2A2240', true) + '</button>' +
        '<button class="iconbtn" style="background:rgba(247,242,236,.12)" data-act="next" aria-label="Ayat berikutnya">' + ic('next', 18, '#F7F2EC', true) + '</button></div></section></div>');
      var cur = 1, all = s.ayat.map(function (_, i) { return i + 1; });
      function onAyah(a, on) {
        $app.querySelectorAll('.ayah.playing').forEach(function (x) { x.classList.remove('playing'); });
        var pp = document.getElementById('ppB');
        if (a) {
          cur = a; var el = document.getElementById('a' + a); if (el) { el.classList.add('playing'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
          document.getElementById('plT').textContent = 'Ayat ' + a + (rep > 1 ? ' · ulang 3x' : '');
        }
        if (pp) { pp.innerHTML = on ? ic('pause', 20, '#2A2240', true) : ic('play', 20, '#2A2240', true); pp.setAttribute('aria-label', on ? 'Jeda' : 'Putar'); }
      }
      function from(a) { playAyat(n, all, a - 1, rep, onAyah); }
      document.getElementById('mu').addEventListener('click', function (e) {
        var p = e.target.closest('[data-play]'), act = e.target.closest('[data-act]');
        if (p) { from(+p.dataset.play); return; }
        if (!act) return;
        var k = act.dataset.act;
        if (k === 'pp') { if (play) { stopAudio(); onAyah(null, false); } else from(cur); }
        else if (k === 'prev') from(Math.max(1, cur - 1));
        else if (k === 'next') from(Math.min(s.count, cur + 1));
        else if (k === 'rep') { rep = rep === 1 ? 3 : 1; act.setAttribute('aria-pressed', rep > 1); if (play) play.rep = play.left = rep; }
        else if (k === 'tr') { st.showTr = !st.showTr; save(); act.setAttribute('aria-pressed', st.showTr); $app.querySelectorAll('.tr').forEach(function (x) { x.hidden = !st.showTr; }); }
        else if (k === 'font') { st.arSize = st.arSize >= 36 ? 24 : st.arSize + 4; save(); document.documentElement.style.setProperty('--ar-size', st.arSize + 'px'); toast('Ukuran huruf Arab: ' + st.arSize); }
      });
    }).catch(function () { errorView('Surah gagal dimuat.'); });
  }
  function qariName() { var q = QARI.filter(function (x) { return x[0] === st.qari; })[0]; return q ? q[1] : st.qari; }

  /* ---------- layar: persiapan setor ---------- */
  function setorSetup(n) {
    loadingView('Menyiapkan setoran…');
    getSurah(n).then(function (s) {
      var first = 1;
      for (var a = 1; a <= s.count; a++) { var r = rec(n, a); if (!r || r.st !== 'lancar') { first = a; break; } if (a === s.count) first = 1; }
      var to = Math.min(s.count, first + 4);
      var opts = function (sel) { var o = ''; for (var i = 1; i <= s.count; i++) o += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>Ayat ' + i + '</option>'; return o; };
      view('<div class="screen full focus">' + topbar('Setor ' + esc(s.latin), esc(s.arti) + ' · ' + s.count + ' ayat', '#/mushaf/' + n) +
        '<div class="pad" style="display:flex;flex-direction:column;gap:14px;margin-top:8px">' +
        '<div class="row" style="gap:10px"><div style="flex:1"><label class="lbl" for="fr">Dari</label><select id="fr">' + opts(first) + '</select></div><div style="flex:1"><label class="lbl" for="to">Sampai</label><select id="to">' + opts(to) + '</select></div></div>' +
        '<div class="card" style="font-size:14px;line-height:1.55"><b>Cara setor</b><br>1. Ketuk tombol mikrofon.<br>2. Baca ayat tanpa melihat mushaf.<br>3. Kata akan muncul satu per satu setelah kamu membacanya.<br>4. Butuh bantuan? Ketuk lampu untuk mengintip satu kata.</div>' +
        (S.available() ? '' : '<div class="card" role="alert" style="background:var(--roseT);border-color:#EBC5C7;font-size:14px;line-height:1.5"><b>Pengenal suara tidak tersedia di sini.</b> Kamu tetap bisa setor dengan mode tanpa suara: baca sendiri, lalu tandai lancar atau belum. Untuk cek suara, pakai aplikasi FaMa (APK) atau Chrome di Android.</div>') +
        '</div><div style="flex:1;display:flex;align-items:flex-end;justify-content:center;padding-top:10px">' + char('ma', 200, 'Ma siap mendengarkan') + '</div>' +
        '<div class="dock"><button class="btn ink block" data-act="go">' + ic('mic', 20, '#F7F2EC') + 'Mulai setor</button></div></div>');
      document.querySelector('[data-act="go"]').addEventListener('click', function () {
        var f = +document.getElementById('fr').value, t = +document.getElementById('to').value;
        if (t < f) { var x = f; f = t; t = x; }
        var list = []; for (var i = f; i <= t; i++) list.push(i);
        st.last = { s: n, name: s.name, latin: s.latin, from: f, to: t }; save();
        startSession(s, list);
      });
    }).catch(function () { errorView('Surah gagal dimuat.'); });
  }

  /* ---------- layar: setor ---------- */
  var sess = null;
  function startSession(s, list) {
    sess = {
      s: s, list: list, idx: 0, listening: false, peek: false,
      items: list.map(function (a) { return { a: a, words: M.splitAyah(s.ayat[a - 1]), final: '', partial: '', help: {}, res: null }; })
    };
    location.hash = '#/latih';
  }
  function setorScreen() {
    if (!sess) { location.hash = '#/'; return; }
    var hasVoice = S.available();
    view('<div class="screen full focus">' +
      '<header class="topbar"><a class="iconbtn" href="#/" aria-label="Tutup setoran">' + ic('close', 22) + '</a><div style="flex:1;text-align:center"><h1>' + esc(sess.s.latin) + '</h1><div style="font-size:12px;color:var(--ink2)" id="sub"></div></div>' +
      '<button class="chip" data-act="peek" aria-pressed="false" style="height:44px;border:0">Intip teks</button></header>' +
      '<div class="prog" id="prog" aria-hidden="true" style="grid-template-columns:repeat(' + sess.items.length + ',1fr)"></div>' +
      '<section class="pad" style="margin-top:20px" aria-live="off"><div class="words ar" id="words"></div></section>' +
      '<div style="flex:1;position:relative;min-height:240px"><div id="maBox" style="position:absolute;left:24px;bottom:6px"></div><div class="bubble pop" id="bub" style="position:absolute;left:130px;right:20px;top:20px" aria-live="polite"></div></div>' +
      '<section class="dock">' + (hasVoice
        ? '<div style="font-size:14px;font-weight:600;color:var(--ink2)" id="stat" aria-live="polite">Ketuk mikrofon untuk mulai</div>' +
          '<div class="row" style="gap:24px"><button class="iconbtn" style="width:56px;height:56px;border-radius:20px;border:1.5px solid var(--line)" data-act="help" aria-label="Intip satu kata">' + ic('bulb', 23) + '</button>' +
          '<div class="mic" id="mic"><button data-act="mic" aria-label="Mulai mendengarkan" id="micB">' + ic('mic', 30, '#2A2240') + '</button></div>' +
          '<button class="iconbtn" style="width:56px;height:56px;border-radius:20px;background:var(--pur)" data-act="nextA" aria-label="Selesai ayat ini">' + ic('check', 24, '#fff') + '</button></div>' +
          '<div class="row" style="justify-content:space-between;width:100%;max-width:262px;font-size:12px;color:var(--mute)"><span>Intip 1 kata</span><span>Selesai ayat</span></div>' +
          '<button class="btn soft" style="height:40px;font-size:13px" data-act="listen">' + ic('ear', 18) + 'Dengar contoh bacaan</button>'
        : '<div style="font-size:14px;font-weight:600;color:var(--ink2);text-align:center">Mode tanpa suara: baca sendiri, lalu tandai.</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%"><button class="btn line" data-act="selfNo">Belum lancar</button><button class="btn ink" data-act="selfOk">Lancar</button></div>') +
      '</section></div>');
    drawSetor();
    $app.querySelector('.screen').addEventListener('click', onSetorClick);
  }
  function curItem() { return sess.items[sess.idx]; }
  function liveAlign(it) {
    var E = it.words.map(function (w) { return w.norm; });
    return M.align(E, M.tokens(it.final + ' ' + it.partial), true);
  }
  function drawSetor() {
    var it = curItem(), r = liveAlign(it);
    document.getElementById('sub').textContent = 'Ayat ' + it.a + ' · ' + (sess.idx + 1) + ' dari ' + sess.items.length;
    document.getElementById('prog').innerHTML = sess.items.map(function (_, i) { return '<span class="' + (i < sess.idx ? 'done' : (i === sess.idx ? 'cur' : '')) + '"></span>'; }).join('');
    var nextShown = false;
    document.getElementById('words').innerHTML = it.words.map(function (w, i) {
      var s = r.status[i];
      if (s && s !== 'belum' && s !== 'terlewat') return '<span class="w' + (it.help[i] ? ' help' : '') + (it.shown && it.shown[i] ? '' : ' pop') + '">' + esc(w.text) + '</span>';
      if (it.help[i]) return '<span class="w help">' + esc(w.text) + '</span>';
      var isNext = !nextShown && (s === 'belum' || s === undefined); if (isNext) nextShown = true;
      if (sess.peek) return '<span class="w peek' + (isNext ? ' next' : '') + '">' + esc(w.text) + '</span>';
      return '<span class="w hole' + (isNext ? ' next' : '') + '" style="width:' + Math.max(40, Math.min(110, w.norm.length * 13)) + 'px" aria-label="kata belum dibaca"></span>';
    }).join('');
    it.shown = r.status.map(function (s) { return s && s !== 'belum' && s !== 'terlewat'; });
    var on = sess.listening;
    if (sess.maOn !== on || !document.getElementById('maBox').firstChild) { sess.maOn = on; document.getElementById('maBox').innerHTML = char('ma', 210, on ? 'Ma mendengarkan' : 'Ma menunggu', '', on ? SOUND : ''); }
    var readN = r.status.filter(function (s) { return s && s !== 'belum' && s !== 'terlewat'; }).length;
    var msg = !on ? (readN ? 'Dijeda. Ketuk mikrofon untuk lanjut.' : 'Bismillah. Ketuk mikrofon, lalu baca ayat ' + it.a + '.')
      : (readN === 0 ? 'Ma mendengarkan. Mulai baca ya.' : (readN < it.words.length / 2 ? 'Bagus, lanjutkan!' : 'Sedikit lagi, ayat ' + it.a + ' hampir selesai.'));
    document.getElementById('bub').textContent = msg;
    var mic = document.getElementById('mic'), micB = document.getElementById('micB'), stat = document.getElementById('stat');
    if (mic) {
      mic.querySelectorAll('.ring').forEach(function (x) { x.remove(); });
      if (on) { mic.insertAdjacentHTML('afterbegin', '<span class="ring" aria-hidden="true"></span><span class="ring b" aria-hidden="true"></span>'); }
      micB.innerHTML = on ? ic('pause', 28, '#2A2240', true) : ic('mic', 30, '#2A2240');
      micB.setAttribute('aria-label', on ? 'Jeda' : 'Mulai mendengarkan');
      stat.textContent = on ? 'Ma sedang mendengarkan' : 'Ketuk mikrofon untuk mulai';
    }
    // selesai otomatis saat semua kata sudah terbaca
    if (r.reached === it.words.length && it.words.length && r.status[it.words.length - 1] !== 'terlewat' && (it.final + it.partial).trim()) {
      clearTimeout(sess.autoT); sess.autoT = setTimeout(function () { if (sess && curItem() === it) finishAyah(); }, 700);
    }
  }
  function onSetorClick(e) {
    var b = e.target.closest('[data-act]'); if (!b || !sess) return;
    var k = b.dataset.act, it = curItem();
    if (k === 'mic') { if (sess.listening) pauseListen(); else startListen(); }
    else if (k === 'peek') { sess.peek = !sess.peek; b.setAttribute('aria-pressed', sess.peek); b.textContent = sess.peek ? 'Sembunyikan' : 'Intip teks'; drawSetor(); }
    else if (k === 'help') {
      var r = liveAlign(it), i = r.status.findIndex(function (s) { return s === 'belum' || s === undefined || s === 'terlewat'; });
      if (i >= 0) { it.help[i] = true; drawSetor(); }
    }
    else if (k === 'nextA') finishAyah();
    else if (k === 'listen') {
      pauseListen();
      playAyat(sess.s.n, [it.a], 0, 1, function (a, on) { var t = document.getElementById('bub'); if (t) t.textContent = on ? 'Dengarkan baik-baik, lalu coba baca lagi.' : 'Sekarang giliranmu. Ketuk mikrofon.'; });
    }
    else if (k === 'selfOk' || k === 'selfNo') {
      it.res = { status: it.words.map(function () { return k === 'selfOk' ? 'ok' : 'belum'; }), heard: [], self: true };
      nextAyah();
    }
  }
  function startListen() {
    stopAudio();
    sess.listening = true; drawSetor();
    S.start({
      partial: function (t) { if (!sess) return; curItem().partial = t; drawSetor(); },
      final: function (t) { if (!sess) return; var it = curItem(); it.final = (it.final + ' ' + t).trim(); it.partial = ''; drawSetor(); },
      error: function (kind) {
        if (!sess) return;
        var m = { izin: 'FaMa belum diizinkan memakai mikrofon. Izinkan di pengaturan HP, lalu coba lagi.', internet: 'Cek suara butuh internet. Sambungkan HP ke internet, lalu ketuk mikrofon lagi.', bahasa: 'Pengenal suara bahasa Arab belum tersedia di HP ini. Buka aplikasi Google, lalu tambahkan bahasa Arab untuk input suara.' }[kind];
        if (!m && kind === 'lain') m = 'Pengenal suara sedang bermasalah. Ketuk mikrofon untuk mencoba lagi.';
        if (m) { sess.listening = false; S.stop(); drawSetor(); document.getElementById('bub').textContent = m; }
      },
      end: function () { if (sess && sess.listening) { sess.listening = false; drawSetor(); } }
    });
  }
  function pauseListen() { if (!sess) return; sess.listening = false; S.stop(); drawSetor(); }
  function finishAyah() {
    clearTimeout(sess.autoT);
    var it = curItem(), E = it.words.map(function (w) { return w.norm; });
    var r = M.align(E, M.tokens(it.final + ' ' + it.partial), false);
    r.status = r.status.map(function (s, i) { return it.help[i] ? 'dibantu' : s; });
    it.res = r; nextAyah();
  }
  function nextAyah() {
    if (sess.idx < sess.items.length - 1) {
      sess.idx++;
      var wasOn = sess.listening;
      if (wasOn) { S.stop(); sess.listening = false; }
      drawSetor();
      if (wasOn) setTimeout(function () { if (sess && !sess.listening) startListen(); }, 400);
    } else {
      if (sess.listening) { S.stop(); sess.listening = false; }
      sess.items.forEach(function (it) {
        it.lancar = it.res && it.res.status.every(function (s) { return s === 'ok'; });
        markAyah(sess.s.n, it.a, it.lancar);
      });
      save();
      location.hash = '#/hasil';
    }
  }

  /* ---------- layar: hasil ---------- */
  function hasil() {
    if (!sess || !sess.items[0].res && !sess.items[0].lancar) { location.hash = '#/'; return; }
    var items = sess.items, ok = items.filter(function (x) { return x.lancar; }).length, total = items.length;
    var weak = items.filter(function (x) { return !x.lancar; }).map(function (x) { return x.a; });
    var title = ok === total ? 'Masya Allah, semua ' + total + ' ayat lancar!' : (ok ? 'Masya Allah, ' + ok + ' dari ' + total + ' ayat lancar' : 'Tetap semangat, ayo ulangi lagi');
    var cards = items.map(function (it) {
      var r = it.res || { status: [], heard: [] };
      var words = it.words.map(function (w, i) {
        var s = r.status[i] || 'belum', cls = s === 'ok' ? 'ok' : (s === 'dibantu' ? 'help' : (s === 'mirip' || s === 'salah' ? 'salah' : 'terlewat'));
        var lab = { ok: 'benar', help: 'dibantu', salah: 'salah ucap', terlewat: 'terlewat' }[cls];
        return '<button class="w ' + cls + ' pop" style="animation-delay:' + (0.3 + i * 0.04).toFixed(2) + 's;border-width:' + (cls === 'terlewat' ? 2 : 0) + 'px;font:inherit" data-w="' + it.a + ':' + i + '" aria-label="' + esc(w.text) + ', ' + lab + '">' + esc(w.text) + '</button>';
      }).join('');
      return '<section class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between;margin-bottom:10px"><b style="font-size:13px">Ayat ' + it.a + '</b><span style="font-size:12px;font-weight:700;color:' + (it.lancar ? 'var(--sageD)' : 'var(--roseD)') + '">' + (it.lancar ? 'Lancar' : 'Perlu diulang') + '</span></div><div class="words ar" style="font-size:calc(var(--ar-size) - 4px);gap:8px 6px">' + words + '</div></section>';
    }).join('');
    view('<div class="screen full">' + topbar('Hasil setoran', esc(sess.s.latin), '#/') +
      '<section style="position:relative;height:230px"><div class="glow" aria-hidden="true"></div><div style="position:absolute;left:0;right:0;top:60px;text-align:center"><div class="pop d2" style="font-size:64px;font-weight:800;line-height:1;color:var(--pur2)">+' + ok + '</div><div style="font-size:14px;font-weight:600;margin-top:4px">bintang baru</div></div>' +
      '<div style="position:absolute;right:22px;top:56px">' + char('faf', 170, 'Fa merayakan', 'bob', ok ? STARS : '') + '</div></section>' +
      '<div class="pad" style="text-align:center"><h2 style="font-size:22px;font-weight:800">' + title + '</h2><p class="muted" style="margin:6px 0 0;font-size:14px">' + (weak.length ? 'Ayat ' + weak.join(', ') + ' kita ulang lagi, ya.' : 'Hafalanmu kuat. Fa ikut senang!') + '</p></div>' +
      '<div class="legend" style="margin-top:14px"><span><i class="sw" style="background:var(--sageT)"></i>Benar</span><span><i class="sw" style="background:var(--redT);box-shadow:inset 0 -3px 0 var(--red)"></i>Salah ucap</span><span><i class="sw" style="border:2px dashed var(--red)"></i>Terlewat</span><span><i class="sw" style="background:var(--tint);box-shadow:inset 0 -3px 0 var(--lav2)"></i>Dibantu</span></div>' +
      '<div class="pad">' + cards + '<p class="muted" style="font-size:11px;line-height:1.5;text-align:center;margin:12px 4px">Dicek per kata. Tajwid dan makhraj tetap disetor ke ustadz atau ustadzah.</p></div>' +
      '<div class="pad" style="display:grid;grid-template-columns:1fr 1.4fr;gap:10px;margin:8px 0 24px"><a class="btn line" href="#/">Selesai</a>' + (weak.length ? '<button class="btn ink" data-act="redo">Ulangi yang belum</button>' : '<a class="btn ink" href="#/koleksi">Lihat koleksi</a>') + '</div></div>');
    $app.querySelector('.screen').addEventListener('click', function (e) {
      var w = e.target.closest('[data-w]');
      if (w) {
        var p = w.dataset.w.split(':'), it = items.filter(function (x) { return x.a == p[0]; })[0], i = +p[1], r = it.res || {}, s = (r.status || [])[i];
        var msg = s === 'ok' ? 'Benar.' : s === 'dibantu' ? 'Kata ini kamu intip. Coba hafalkan lagi.' : s === 'terlewat' || !s || s === 'belum' ? 'Kata ini terlewat.' : 'Terdengar seperti "' + (r.heard[i] || '?') + '". Coba dengarkan contohnya.';
        toast(msg); return;
      }
      if (e.target.closest('[data-act="redo"]')) startSession(sess.s, weak);
    });
  }

  /* ---------- layar: koleksi ---------- */
  function koleksi() {
    loadingView('Memuat koleksi…');
    getIndex().then(function (idx) {
      var per = {};
      Object.keys(st.ayah).forEach(function (k) { var s = k.split(':')[0]; per[s] = per[s] || { lc: 0, any: 0 }; per[s].any++; if (st.ayah[k].st === 'lancar') per[s].lc++; });
      var due = dueList(), dueKeys = Object.keys(due);
      var tiles = Object.keys(per).sort(function (a, b) { return a - b; }).map(function (s, i) {
        var r = idx[s - 1], pct = Math.round(per[s].lc / r[4] * 100), dark = i === 0;
        return '<a class="stile rise" href="#/setor/' + s + '" style="background:' + (dark ? 'var(--ink)' : ['var(--roseT)', 'var(--tint)', 'var(--sageT)'][i % 3]) + ';color:' + (dark ? 'var(--cream)' : 'var(--ink)') + '"><span style="font-size:11px;opacity:.85">' + per[s].lc + ' / ' + r[4] + ' ayat lancar</span><b style="font-size:18px;margin-top:2px">' + esc(r[2]) + '</b><span class="ar" style="font-size:22px;margin-top:auto">' + esc(r[1]) + '</span><span class="bar" style="margin-top:8px;' + (dark ? 'background:rgba(247,242,236,.25)' : '') + '"><i style="width:' + pct + '%;' + (dark ? 'background:var(--rose)' : '') + '"></i></span></a>';
      }).join('');
      view('<div class="screen"><header class="topbar" style="padding-left:20px"><h1 style="font-size:24px;font-weight:800">Koleksi hafalan</h1></header>' +
        '<section class="pad stats"><div class="stat" style="background:var(--lav)"><b>' + streak() + '</b><span>hari rutin</span></div><div class="stat" style="background:var(--roseT)"><b>' + lancarCount() + '</b><span>ayat lancar</span></div><div class="stat card" style="padding:12px"><b style="color:#7A5C1E">' + st.stars + '</b><span>bintang</span></div></section>' +
        '<div class="pad" style="margin-top:18px"><h2 style="font-size:16px;margin-bottom:10px">Perlu diulang hari ini</h2>' +
        (dueKeys.length ? '<div class="list">' + dueKeys.map(function (s) { var r = idx[s - 1]; return '<button class="item" data-due="' + s + '" style="text-align:left;font:inherit"><span class="num" style="background:var(--roseT)">' + due[s].length + '</span><span style="flex:1"><b>' + esc(r[2]) + '</b><br><span class="muted" style="font-size:12px">Ayat ' + due[s].join(', ') + '</span></span>' + ic('mic', 20, '#6A55C2') + '</button>'; }).join('') + '</div>'
          : '<div class="card muted" style="font-size:14px">Tidak ada ayat yang perlu diulang hari ini. Ayat yang sudah lancar akan muncul lagi beberapa hari kemudian.</div>') + '</div>' +
        '<div class="pad" style="margin-top:18px"><h2 style="font-size:16px;margin-bottom:10px">Surah yang sedang dihafal</h2>' +
        (tiles ? '<div class="grid2">' + tiles + '</div>' : '<div class="empty">' + char('faf', 120, 'Fa', 'bob') + '<p>Koleksimu masih kosong. Setor ayat pertamamu, lalu surahnya akan muncul di sini.</p><a class="btn pur" href="#/surah?setor=1">Mulai setor</a></div>') + '</div></div>' + nav('#/koleksi'));
      $app.querySelectorAll('[data-due]').forEach(function (b) {
        b.addEventListener('click', function () { var s = +b.dataset.due; getSurah(s).then(function (d) { startSession(d, due[s]); }); });
      });
    }).catch(function () { errorView('Koleksi gagal dimuat.'); });
  }

  /* ---------- layar: pengaturan ---------- */
  function atur() {
    view('<div class="screen"><header class="topbar" style="padding-left:20px"><h1 style="font-size:24px;font-weight:800">Pengaturan</h1></header><div class="pad" style="display:flex;flex-direction:column;gap:16px">' +
      '<div><label class="lbl" for="nm">Nama panggilan</label><input id="nm" type="text" maxlength="20" value="' + esc(st.name) + '" placeholder="Nama panggilanmu"></div>' +
      '<div><label class="lbl" for="tg">Target ayat lancar per hari</label><select id="tg">' + [3, 5, 7, 10, 15].map(function (v) { return '<option value="' + v + '"' + (v === st.target ? ' selected' : '') + '>' + v + ' ayat</option>'; }).join('') + '</select></div>' +
      '<div><label class="lbl" for="qr">Suara murottal</label><select id="qr">' + QARI.map(function (q) { return '<option value="' + q[0] + '"' + (q[0] === st.qari ? ' selected' : '') + '>' + q[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="card"><b>Tes mikrofon</b><p class="muted" style="font-size:13px;margin:4px 0 10px">Ketuk, lalu baca "بِسْمِ اللّٰهِ". Teks yang terdengar muncul di bawah.</p><button class="btn soft block" data-act="test">' + ic('mic', 18) + '<span>Mulai tes</span></button><p class="ar" id="heard" style="min-height:36px;font-size:22px;margin:10px 0 0" aria-live="polite"></p></div>' +
      '<div class="card" style="font-size:13px;line-height:1.6"><b>Tentang FaMa</b><br>Versi 1.0. Teks Qur\'an dan terjemah dari Kementerian Agama RI melalui proyek terbuka quran-json (lisensi MIT). Murottal dari everyayah.com. Huruf Lexend dan Amiri Quran (lisensi OFL). Rekaman suara tidak disimpan, dan progres hafalan hanya tersimpan di HP ini.</div>' +
      '<button class="btn line" style="border-color:var(--red);color:var(--red)" data-act="reset">Hapus semua progres</button></div></div>' + nav('#/atur'));
    document.getElementById('nm').addEventListener('change', function (e) { st.name = e.target.value.trim(); save(); toast('Nama disimpan'); });
    document.getElementById('tg').addEventListener('change', function (e) { st.target = +e.target.value; save(); toast('Target disimpan'); });
    document.getElementById('qr').addEventListener('change', function (e) { st.qari = e.target.value; save(); playAyat(1, [1], 0, 1); toast('Contoh suara: ' + qariName()); });
    var testing = false;
    $app.querySelector('[data-act="test"]').addEventListener('click', function (e) {
      var b = e.currentTarget, out = document.getElementById('heard');
      if (!S.available()) { out.textContent = ''; toast('Pengenal suara tidak tersedia di sini.'); return; }
      if (testing) { S.stop(); testing = false; b.lastChild.textContent = 'Mulai tes'; return; }
      testing = true; b.lastChild.textContent = 'Berhenti'; out.textContent = '';
      var fin = '';
      S.start({
        partial: function (t) { out.textContent = (fin + ' ' + t).trim(); },
        final: function (t) { fin = (fin + ' ' + t).trim(); out.textContent = fin; },
        error: function (k) { testing = false; b.lastChild.textContent = 'Mulai tes'; toast({ izin: 'Mikrofon belum diizinkan.', internet: 'Butuh internet.', bahasa: 'Bahasa Arab belum tersedia untuk input suara.' }[k] || 'Pengenal suara bermasalah.'); },
        end: function () { testing = false; b.lastChild.textContent = 'Mulai tes'; }
      });
    });
    $app.querySelector('[data-act="reset"]').addEventListener('click', function () {
      confirmSheet('Hapus semua progres?', 'Semua catatan hafalan, bintang, dan hari rutin di HP ini akan hilang dan tidak bisa dikembalikan.', 'Hapus', function () {
        var keep = { name: st.name, qari: st.qari, target: st.target, onboarded: true };
        st = Object.assign({}, DEF, keep); save(); toast('Progres sudah dihapus');
      });
    });
  }

  /* ---------- router ---------- */
  function route() {
    var h = location.hash.replace(/^#\/?/, ''), q = '';
    if (h.indexOf('?') >= 0) { q = h.split('?')[1]; h = h.split('?')[0]; }
    var p = h.split('/');
    if (!st.onboarded) { onboarding(); return; }
    if (p[0] !== 'latih' && sess && sess.listening) { sess.listening = false; S.stop(); }
    switch (p[0]) {
      case '': home(); break;
      case 'surah': surahList(q); break;
      case 'mushaf': mushaf(+p[1] || 1); break;
      case 'setor': setorSetup(+p[1] || 1); break;
      case 'latih': setorScreen(); break;
      case 'hasil': hasil(); break;
      case 'koleksi': koleksi(); break;
      case 'atur': atur(); break;
      default: home();
    }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act="start"]');
    if (b) { var nm = document.getElementById('nm'); st.name = nm ? nm.value.trim() : ''; st.onboarded = true; save(); location.hash = '#/'; route(); }
    if (e.target.closest('[data-act="reload"]')) route();
  });
  window.addEventListener('hashchange', route);
  route();

  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.FaMaNative) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* tidak wajib */ });
  }
})();
