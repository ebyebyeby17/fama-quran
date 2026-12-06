/* FaMa Qur'an v1: aplikasi setor hafalan dengan suara untuk anak. */
(function () {
  'use strict';
  var $app = document.getElementById('app');
  var audio = document.getElementById('audio');
  var M = window.FaMaMatch, S = window.FaMaSpeech;

  /* ---------- penyimpanan di HP ---------- */
  var KEY = 'fama.v1';
  var DEF = { name: '', target: 5, qari: 'Husary_Muallim_128kbps', arSize: 28, onboarded: false, ayah: {}, days: {}, stars: 0, last: null, showTr: true, loc: null, adzan: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true }, lastPage: 1, pz: 1.4, adzanSound: 'madinah', remind: { pagi: true, petang: true, kahfi: true }, dz: {}, pageZoom: 1 };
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
    ['Alafasy_128kbps', 'Syaikh Mishary Alafasy'],
    ['Ayman_Sowaid_64kbps', 'Syaikh Ayman Suwaid']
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
  function getPage(p) { return cache['p' + p] ? Promise.resolve(cache['p' + p]) : getJSON('data/hal/' + p + '.json').then(function (d) { cache['p' + p] = d; return d; }); }
  function getMeta() { return cache.meta ? Promise.resolve(cache.meta) : getJSON('data/mushaf.json').then(function (d) { cache.meta = d; return d; }); }
  function getKata(n) { return cache['k' + n] ? Promise.resolve(cache['k' + n]) : getJSON('data/kata/' + n + '.json').then(function (d) { cache['k' + n] = d; return d; }); }
  function getTafsir(n) { return cache['t' + n] ? Promise.resolve(cache['t' + n]) : getJSON('data/tafsir/' + n + '.json').then(function (d) { cache['t' + n] = d; return d; }); }
  function getSurah(n) { return cache[n] ? Promise.resolve(cache[n]) : getJSON('data/surah/' + n + '.json').then(function (d) { cache[n] = d; return d; }); }

  /* ---------- bantuan tampilan ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var IC = {
    home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4Z"/>',
    book: '<path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5ZM12 6v14"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    scroll: '<path d="M8 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8"/><path d="M8 4a2 2 0 0 0-2 2v12a2 2 0 0 1-2 2h12"/><path d="M11 9h6M11 13h6"/>',
    next: '<path d="M5 12h14M13 6l6 6-6 6"/>', redo: '<path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v4.5h-4.5"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>', back: '<path d="m15 6-6 6 6 6"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12 5 5 9-10"/>',
    play: '<path d="M8 5v14l11-7Z"/>', pause: '<rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/>',
    prev: '<path d="M6 5h2v14H6zM20 5v14L9 12Z"/>', next: '<path d="M16 5h2v14h-2zM4 5v14l11-7Z"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3Z"/>',
    ear: '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0"/><path d="M10 9a2 2 0 0 1 4 0"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>', repeat: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5"/>',
    mosque: '<path d="M4 21V11l8-6 8 6v10M9 21v-5a3 3 0 0 1 6 0v5M12 2v3"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4Z"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4ZM10 21h4"/>',
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
    pages: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h4"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>'
  };
  function ic(n, size, color, fill) {
    size = size || 22; color = color || 'currentColor';
    var f = fill ? color : 'none';
    return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="' + f + '" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + IC[n] + '</svg>';
  }
  function logo(size) { return '<img src="img/logo-fama.png" alt="Logo FaMa" width="' + size + '" height="' + Math.round(size * 482 / 512) + '" style="display:block">'; }

  /* Karakter bergerak (js/chars.js). who: fa|ma, pose: lihat FaMaChar.poses */
  function char(who, pose, h, alt, extra) {
    return '<span class="fmc" style="height:' + h + 'px" data-char="' + who + ':' + pose + ':' + h + '" role="img" aria-label="' + esc(alt) + '">' + (extra || '') + '</span>';
  }
  var SOUND = '<svg class="wave" aria-hidden="true" width="26" height="44" viewBox="0 0 26 44" style="position:absolute;left:100%;top:4%;margin-left:2px"><path d="M4 12q7 10 0 20M13 5q13 17 0 34" stroke="#6A55C2" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>';
  var STARS = '<svg aria-hidden="true" width="120" height="80" viewBox="0 0 120 80" style="position:absolute;left:50%;top:-14px;margin-left:-60px;overflow:visible"><path class="tw" d="M14 30l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="#CFAE62"/><path class="tw" style="animation-delay:.3s" d="M104 14l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z" fill="#CFAE62"/><circle class="tw" style="animation-delay:.6s" cx="110" cy="56" r="4" fill="#B9A8E3"/></svg>';

  function nav(active) {
    var items = [['#/', 'Beranda', 'home'], ['#/surah', 'Mushaf', 'book'], null, ['#/ibadah', 'Ibadah', 'mosque'], ['#/atur', 'Atur', 'gear']];
    return '<nav class="nav" aria-label="Navigasi utama">' + items.map(function (it) {
      if (!it) return '<a class="fabwrap" href="#/setor"' + (active === '#/setor' ? ' aria-current="page"' : '') + '><span class="fab">' + ic('mic', 26, '#2A2240') + '</span>Setor</a>';
      return '<a href="' + it[0] + '"' + (it[0] === active ? ' aria-current="page"' : '') + '>' + ic(it[2], 22) + it[1] + '</a>';
    }).join('') + '</nav>';
  }
  function topbar(title, sub, backHref, right) {
    return '<header class="topbar"><a class="iconbtn" style="background:var(--tint)" href="' + (backHref || '#/') + '" aria-label="Kembali">' + ic('back', 22) + '</a><div style="flex:1;min-width:0"><h1>' + title + '</h1>' + (sub ? '<div class="muted" style="font-size:12px">' + sub + '</div>' : '') + '</div>' + (right || '') + '</header>';
  }
  function view(html) { stopAll(); document.querySelectorAll('.vidov').forEach(function (o) { o.remove(); }); $app.innerHTML = html; window.scrollTo(0, 0); hydrate(); }
  function hydrate() { if (window.FaMaChar) FaMaChar.hydrate($app); }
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
    var it = play.list[play.i];
    audio.src = Array.isArray(it) ? audioUrl(it[0], it[1]) : audioUrl(play.s, it);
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
  /* ---------- player mushaf: putar, jeda, berhenti, lanjut ke halaman berikutnya ---------- */
  var MP = { st: 'idle', page: 0, list: [], i: 0, keep: false, ui: null };
  function mpCur() { return MP.list[MP.i]; }
  function mpLoad() { var it = mpCur(); if (!it) return; audio.src = audioUrl(it[0], it[1]); }
  function mpPlay() {
    stopAudio();
    MP.st = 'play';
    audio.play().catch(function () { toast('Murottal butuh internet. Coba lagi saat tersambung.'); mpStop(); });
    mpUI();
  }
  function mpStart(page, list, i) { MP.page = page; MP.list = list; MP.i = i || 0; mpLoad(); mpPlay(); }
  function mpPause() { if (MP.st !== 'play') return; MP.st = 'pause'; try { audio.pause(); } catch (e) { /* abaikan */ } mpUI(); }
  function mpStop() { if (MP.st === 'idle') return; MP.st = 'idle'; try { audio.pause(); } catch (e) { /* abaikan */ } mpUI(); }
  function mpUI() { if (MP.ui) MP.ui(); }
  audio.addEventListener('ended', function () {
    if (MP.st !== 'play' || play) return;
    MP.i++;
    if (MP.i < MP.list.length) { mpLoad(); mpPlay(); return; }
    if (MP.page < 604) { MP.keep = true; MP.pending = MP.page + 1; turnTo(MP.page + 1, 1); }
    else mpStop();
  });
  audio.addEventListener('error', function () { if (MP.st === 'play' && !play) { toast('Murottal butuh internet. Coba lagi saat tersambung.'); mpStop(); } });
  var tick = null, bridgeOn = {};
  function stopAll() { if (location.hash.indexOf('#/tuhfah') !== 0 && TH.st !== 'idle') thStop(); if (MP.keep) MP.keep = false; else mpStop(); stopAudio(); if (S.isActive()) S.stop(); clearInterval(tick); stopCompass(); bridgeOn = {}; closeSheet(); if (window.FaMaNative && window.FaMaNative.stopPreview) window.FaMaNative.stopPreview(); }

  /* ---------- layar: pengenalan ---------- */
  function onboarding() {
    view('<div class="screen full">' +
      '<section style="height:430px;background:#EFE8E1;border-radius:0 0 40px 40px;position:relative;overflow:hidden">' +
      '<video id="intro" src="img/fama-intro.mp4" poster="img/fama-intro.jpg" muted playsinline preload="auto" width="1280" height="720" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" aria-label="Fa dan Ma menyapa"></video>' +
      '<button class="iconbtn" data-act="vid" aria-label="Jeda video" style="position:absolute;right:14px;bottom:14px;background:rgba(255,255,255,.85)">' + ic('pause', 18, '#2A2240', true) + '</button>' +
      '<span class="rise d2" style="position:absolute;left:16px;top:20px;padding:9px 14px;border-radius:16px;background:#fff;font-size:13px;font-weight:600">Setor pakai suara</span>' +
      '<span class="rise d4" style="position:absolute;right:16px;top:64px;padding:9px 14px;border-radius:16px;background:#fff;font-size:13px;font-weight:600">Dicek kata demi kata</span>' +
      '</section>' +
      '<section class="pad" style="padding-top:24px;display:flex;flex-direction:column;gap:12px;flex:1">' +
      '<h1 class="rise d1" style="font-size:30px;line-height:1.18;font-weight:800;letter-spacing:-.5px">Hafalan jadi seru,<br>setor bareng <span style="color:var(--pur)">Fa dan Ma</span></h1>' +
      '<p class="muted" style="margin:0;font-size:15px;line-height:1.5">Baca hafalanmu tanpa melihat. Fa dan Ma ikut mendengarkan dan menandai kata yang terlewat.</p>' +
      '<div><label class="lbl" for="nm">Nama panggilan (boleh dikosongkan)</label><input id="nm" type="text" maxlength="20" autocomplete="off" placeholder="Nama panggilanmu"></div>' +
      '<button class="btn ink block" data-act="start" style="margin:auto 0 20px">Ayo mulai</button>' +
      '</section></div>');
    var v = document.getElementById('intro');
    if (v && !matchMedia('(prefers-reduced-motion: reduce)').matches) v.play().catch(function () {});
  }

  /* ---------- layar: beranda ---------- */
  function gauge(done, target) {
    var n = Math.max(3, Math.min(target, 12)), cx = 140, cy = 140, r = 104, segs = '', step = 180 / n, sw = n > 8 ? 20 : 26, gap = (sw / 2 / r) * 180 / Math.PI + 2.5;
    var filled = Math.min(n, Math.round(done / target * n));
    for (var k = 0; k < n; k++) {
      var a0 = (180 - k * step - gap) * Math.PI / 180, a1 = (180 - (k + 1) * step + gap) * Math.PI / 180;
      segs += '<path style="animation:seg .35s ease-out ' + (0.2 + k * 0.07).toFixed(2) + 's both;transform-box:fill-box;transform-origin:center" d="M' + (cx + r * Math.cos(a0)).toFixed(1) + ' ' + (cy - r * Math.sin(a0)).toFixed(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + (cx + r * Math.cos(a1)).toFixed(1) + ' ' + (cy - r * Math.sin(a1)).toFixed(1) + '" stroke="' + (k < filled ? '#D9A0A4' : '#EEE8FA') + '" stroke-width="' + sw + '" stroke-linecap="round" fill="none"/>';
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
      : '<div class="card rise d2" style="margin:16px 20px 0"><b>Belum ada setoran</b><p class="muted" style="margin:4px 0 12px;font-size:14px">Pilih surah yang sedang kamu hafal, lalu setor dengan suaramu.</p><a class="btn pur block" href="#/surah?setor=1">Pilih surah</a></div>';
    var dueCard = dueN ? '<a class="card rise d3 row" href="#/koleksi" style="margin:10px 20px 0;color:var(--ink);background:var(--roseT);border-color:#EBC5C7"><span style="flex:1"><b>Ulang ' + dueN + ' ayat hari ini</b><br><span class="muted" style="font-size:12px">Supaya hafalan tetap kuat</span></span>' + ic('repeat', 22, '#8C4A52') + '</a>' : '';
    view('<div class="screen">' +
      '<section class="hero"><header class="row"><span style="width:46px;height:46px;border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;flex:none">' + logo(38) + '</span>' + '<div style="flex:1"><div style="font-size:13px;color:var(--ink2)">' + hi + '</div><h1 style="font-size:20px;font-weight:700">Yuk setor hari ini</h1></div></header>' +
      '<div style="position:relative;width:280px;height:160px;margin-top:14px">' + gauge(done, st.target) +
      '<div style="position:absolute;left:0;right:0;bottom:4px;text-align:center"><div style="font-size:12px;font-weight:600;color:var(--ink2)">Target hari ini</div><div style="font-size:38px;font-weight:800;line-height:1.1">' + done + '<span style="font-size:20px;font-weight:600;color:var(--ink2)"> / ' + st.target + ' ayat</span></div></div></div>' +
      '<div style="position:absolute;right:18px;top:56px">' + char('fa', 'mushaf', 178, 'Fa memegang mushaf') + '</div>' + week() + '</section>' +
      cont + dueCard + prayerCard() + dzikirCards() +
      '<nav class="tiles rise d4" aria-label="Pilihan" style="margin:18px 20px 0">' +
      tile('#/setor', 'Setor suara', 'mic', 'var(--roseT)') + tile('#/hal/' + (st.lastPage || 1), 'Mushaf', 'book', 'var(--tint)') + tile('#/koleksi', 'Koleksi', 'grid', 'var(--sageT)') + tile('#/tuhfah', 'Tuhfah', 'scroll', '#FFF4DA') +
      '</nav></div>' + nav('#/'));
  }
  function tile(href, label, icon, bg) {
    return '<a class="tile" href="' + href + '"><span class="ic" style="background:' + bg + (bg === '#fff' ? ';border:1.5px solid var(--line)' : '') + '">' + ic(icon, 26, '#2A2240') + '</span>' + label + '</a>';
  }

  /* ---------- layar: daftar surah ---------- */
  function surahList(q) {
    var forSetor = /setor=1/.test(q || '');
    loadingView('Memuat daftar surah…');
    Promise.all([getIndex(), getMeta()]).then(function (res) {
      var idx = res[0], meta = res[1], filter = 'all';
      view('<div class="screen">' + topbar(forSetor ? 'Pilih surah untuk disetor' : 'Mushaf', forSetor ? 'Ketuk surah yang mau disetor' : 'Mushaf Madinah · 604 halaman', '#/', forSetor ? '' : '<a class="btn soft" style="height:44px;font-size:13px;padding:0 12px" href="#/hal/' + (st.lastPage || 1) + '">' + ic('pages', 18) + 'Hal. ' + (st.lastPage || 1) + '</a>') +
        '<div class="pad"><label class="lbl" for="q" style="position:absolute;left:-9999px">Cari surah</label><input id="q" type="search" placeholder="Cari nama atau nomor surah" autocomplete="off"></div>' +
        '<div class="pad row" role="group" aria-label="Saring" style="margin-top:10px;gap:8px">' + (forSetor ? '' : '<button class="chip" data-f="all" aria-pressed="true">Surah</button><button class="chip" data-f="juz" aria-pressed="false">Juz</button>') + '</div>' +
        '<div class="pad list" id="lst" style="margin-top:12px"></div></div>' + nav('#/surah'));
      var $q = document.getElementById('q'), $l = document.getElementById('lst');
      function draw() {
        var t = $q.value.trim().toLowerCase();
        if (filter === 'juz' && !t) {
          $l.innerHTML = meta.juzPage.map(function (pg, i) { return '<a class="item" href="#/hal/' + pg + '"><span class="num">' + (i + 1) + '</span><span style="flex:1"><b>Juz ' + (i + 1) + '</b><br><span class="muted" style="font-size:12px">Mulai halaman ' + pg + '</span></span>' + ic('pages', 20, '#54409F') + '</a>'; }).join('');
          return;
        }
        var rows = idx.filter(function (r) {
          return !t || String(r[0]) === t || r[2].toLowerCase().indexOf(t) >= 0 || r[3].toLowerCase().indexOf(t) >= 0;
        });
        $l.innerHTML = rows.length ? rows.map(function (r) {
          var lc = lancarCount(r[0]);
          return '<a class="item" href="' + (forSetor ? '#/setor/' + r[0] : '#/hal/' + meta.surahPage[r[0] - 1]) + '"><span class="num">' + r[0] + '</span><span style="flex:1;min-width:0"><b>' + esc(r[2]) + '</b><br><span class="muted" style="font-size:12px">' + esc(r[3]) + ' · ' + r[4] + ' ayat' + (lc ? ' · ' + lc + ' lancar' : '') + ' · hal. ' + meta.surahPage[r[0] - 1] + '</span></span><span class="ar" style="font-size:24px;color:var(--pur2)">' + esc(r[1]) + '</span></a>';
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
        '<div class="pad row" style="gap:8px;margin-top:4px;flex-wrap:wrap"><a class="chip" style="display:inline-flex;align-items:center;gap:6px" href="#" data-act="topage">' + ic('pages', 16) + 'Halaman</a><button class="chip" data-act="tr" aria-pressed="' + st.showTr + '">Terjemah</button><button class="chip" data-act="rep" aria-pressed="false">Ulang 3x</button><button class="chip" data-act="font" aria-label="Ganti ukuran huruf Arab">Aa</button></div>' +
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
        var p = e.target.closest('[data-play]'), act = e.target.closest('[data-act]'), art = e.target.closest('.ayah');
        if (p) { from(+p.dataset.play); return; }
        if (!act && art) { openAyah(n, +art.id.slice(1)); return; }
        if (act && act.dataset.act === 'topage') { e.preventDefault(); getMeta().then(function (m) { location.replace('#/hal/' + m.surahPage[n - 1]); }); return; }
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
  function setorSetup(n, q) {
    loadingView('Menyiapkan setoran…');
    getSurah(n).then(function (s) {
      var first = 1, dari = +((q || '').match(/dari=(\d+)/) || [])[1];
      for (var a = 1; a <= s.count; a++) { var r = rec(n, a); if (!r || r.st !== 'lancar') { first = a; break; } if (a === s.count) first = 1; }
      if (dari >= 1 && dari <= s.count) first = dari;
      var to = Math.min(s.count, first + 4);
      var opts = function (sel) { var o = ''; for (var i = 1; i <= s.count; i++) o += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>Ayat ' + i + '</option>'; return o; };
      view('<div class="screen full focus">' + topbar('Setor ' + esc(s.latin), esc(s.arti) + ' · ' + s.count + ' ayat', '#/mushaf/' + n) +
        '<div class="pad" style="display:flex;flex-direction:column;gap:14px;margin-top:8px">' +
        '<div class="row" style="gap:10px"><div style="flex:1"><label class="lbl" for="fr">Dari</label><select id="fr">' + opts(first) + '</select></div><div style="flex:1"><label class="lbl" for="to">Sampai</label><select id="to">' + opts(to) + '</select></div></div>' +
        '<div class="card" style="font-size:14px;line-height:1.55"><b>Cara setor</b><br>1. Ketuk tombol mikrofon.<br>2. Baca ayat tanpa melihat mushaf.<br>3. Kata akan muncul satu per satu setelah kamu membacanya.<br>4. Butuh bantuan? Ketuk lampu untuk mengintip satu kata.</div>' +
        (S.available() ? '' : '<div class="card" role="alert" style="background:var(--roseT);border-color:#EBC5C7;font-size:14px;line-height:1.5"><b>Pengenal suara tidak tersedia di sini.</b> Kamu tetap bisa setor dengan mode tanpa suara: baca sendiri, lalu tandai lancar atau belum. Untuk cek suara, pakai aplikasi FaMa (APK) atau Chrome di Android.</div>') +
        '</div><div style="flex:1;display:flex;align-items:flex-end;justify-content:center;padding-top:10px">' + char('ma', 'berdiri', 210, 'Ma') + '</div>' +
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
      '<header class="topbar"><a class="iconbtn" href="#/setor" aria-label="Tutup setoran">' + ic('close', 22) + '</a><div style="flex:1;text-align:center"><h1>' + esc(sess.s.latin) + '</h1><div style="font-size:12px;color:var(--ink2)" id="sub"></div></div>' +
      '<button class="chip" data-act="peek" aria-pressed="false" style="height:44px;border:0">Intip teks</button></header>' +
      '<div class="prog" id="prog" aria-hidden="true" style="grid-template-columns:repeat(' + sess.items.length + ',1fr)"></div>' +
      '<section class="pad" style="margin-top:18px" aria-live="off"><div class="words ar" id="words"></div>' +
      '<p id="heardLine" class="muted" style="font-size:12px;margin:10px 0 0;min-height:18px" aria-live="polite"></p></section>' +
      '<div style="flex:1;position:relative;min-height:250px"><div id="maBox" style="position:absolute;left:22px;bottom:6px"></div><div class="bubble pop" id="bub" style="position:absolute;left:146px;right:18px;top:16px" aria-live="polite"></div>' +
      '</div>' +
      '<section class="dock">' + (hasVoice
        ? '<div class="stat" id="stat" aria-live="polite">Ketuk mikrofon untuk mulai</div>' +
          '<div class="ctl">' +
          '<button class="cbtn" data-act="help"><span class="cb">' + ic('bulb', 24, '#54409F') + '</span><span class="cl">Bantu kata</span></button>' +
          '<div class="cmid"><div class="mic" id="mic"><span class="lvl" id="lvl" aria-hidden="true"></span><button data-act="mic" aria-label="Mulai mendengarkan" id="micB">' + ic('mic', 32, '#2A2240') + '</button></div><span class="cl" id="micL">Mulai</span></div>' +
          '<button class="cbtn" data-act="nextA"><span class="cb">' + ic('next', 24, '#54409F') + '</span><span class="cl">Ayat berikut</span></button>' +
          '</div>' +
          '<div class="cmore"><button data-act="retry">' + ic('redo', 17, '#54409F') + 'Ulangi ayat</button><button data-act="listen">' + ic('ear', 17, '#54409F') + 'Dengar contoh</button></div>'
        : '<div style="font-size:14px;font-weight:600;color:var(--ink2);text-align:center">Mode tanpa suara: baca sendiri, lalu tandai.</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%"><button class="btn line" data-act="selfNo">Belum lancar</button><button class="btn ink" data-act="selfOk">Lancar</button></div>') +
      '</section></div>');
    sess.maOn = null; sess.lastHeard = Date.now(); sess.skip = 0; sess.prevStat = null;
    drawSetor();
    $app.querySelector('.screen').addEventListener('click', onSetorClick);
    tick = setInterval(function () {
      if (!sess || !sess.listening) return;
      if (Date.now() - sess.lastHeard > 7000) {
        var b = document.getElementById('bub');
        if (b) b.textContent = 'Ma belum mendengar suaramu. Dekatkan HP ke mulut dan baca sedikit lebih keras, ya.';
        sess.lastHeard = Date.now() - 3000;
      }
    }, 1000);
  }
  function curItem() { return sess.items[sess.idx]; }
  function heardText(it) { return (it.final + ' ' + it.partial).trim(); }
  function liveAlign(it) {
    var E = it.words.map(function (w) { return w.norm; });
    return M.align(E, M.tokens(heardText(it)), true);
  }
  /* Dari beberapa kemungkinan teks yang ditawarkan pengenal suara, pilih yang paling cocok dengan ayat. */
  function pickBest(it, alts, base) {
    var E = it.words.map(function (w) { return w.norm; }), best = alts[0] || '', bc = Infinity;
    alts.forEach(function (t) {
      var tok = M.tokens(t).slice(sess.skip).join(' ');
      var r = M.align(E, M.tokens(base + ' ' + tok), true), c = r.cost - r.reached * 0.2;
      if (c < bc) { bc = c; best = tok; }
    });
    return best;
  }
  function maReact(kind) {
    var c = maChar(); if (c) c.play(kind);
  }
  function maChar() { var n = document.querySelector('#maBox .fmc'); return n && n._char; }
  function isRead(s) { return s === 'ok' || s === 'khafi' || s === 'jali'; }
  function drawSetor() {
    var it = curItem(), r = liveAlign(it);
    document.getElementById('sub').textContent = 'Ayat ' + it.a + ' · ' + (sess.idx + 1) + ' dari ' + sess.items.length;
    document.getElementById('prog').innerHTML = sess.items.map(function (_, i) { return '<span class="' + (i < sess.idx ? 'done' : (i === sess.idx ? 'cur' : '')) + '"></span>'; }).join('');
    var nextShown = false;
    document.getElementById('words').innerHTML = it.words.map(function (w, i) {
      var s = r.status[i];
      if (isRead(s)) return '<span class="w' + (s === 'jali' ? ' jali' : '') + (it.help[i] ? ' help' : '') + (it.shown && it.shown[i] ? '' : ' pop') + '">' + esc(w.text) + '</span>';
      if (it.help[i]) return '<span class="w help">' + esc(w.text) + '</span>';
      var isNext = !nextShown && (s === 'belum' || s === undefined || s === 'terlewat'); if (isNext) nextShown = true;
      if (sess.peek) return '<span class="w peek' + (isNext ? ' next' : '') + '">' + esc(w.text) + '</span>';
      return '<span class="w hole' + (isNext ? ' next' : '') + '" style="width:' + Math.max(40, Math.min(110, w.norm.length * 13)) + 'px" aria-label="kata belum dibaca"></span>';
    }).join('');
    it.shown = r.status.map(isRead);
    var hl = document.getElementById('heardLine'); if (hl) hl.textContent = heardText(it) ? 'Terdengar: ' + heardText(it) : '';
    var on = sess.listening;
    var mb = document.getElementById('maBox');
    if (!mb.querySelector('img')) { mb.innerHTML = char('ma', 'berdiri', 230, 'Ma'); hydrate(); sess.maOn = on; }
    if (sess.maOn !== on) { sess.maOn = on; }
    mb.classList.toggle('on', !!on);
    var readN = r.status.filter(function (s) { return s === 'ok' || s === 'khafi'; }).length, jaliN = r.status.filter(function (s) { return s === 'jali'; }).length;
    var prev = sess.prevStat || { read: 0, jali: 0, idx: -1 };
    if (prev.idx === sess.idx && jaliN > prev.jali) { maReact('wag'); }
    sess.prevStat = { read: readN, jali: jaliN, idx: sess.idx };
    var msg = !on ? (readN ? 'Dijeda. Ketuk mikrofon untuk lanjut.' : 'Bismillah. Ketuk mikrofon, lalu baca ayat ' + it.a + '.')
      : jaliN > prev.jali && prev.idx === sess.idx ? 'Hmm, sepertinya ada kata yang berbeda. Coba ulangi pelan-pelan, ya.'
      : (readN === 0 ? 'Ma mendengarkan. Mulai baca ya.' : (readN < it.words.length / 2 ? 'Bagus, lanjutkan!' : 'Sedikit lagi, ayat ' + it.a + ' hampir selesai.'));
    document.getElementById('bub').textContent = msg;
    var mic = document.getElementById('mic'), micB = document.getElementById('micB'), stat = document.getElementById('stat');
    if (mic) {
      mic.querySelectorAll('.ring').forEach(function (x) { x.remove(); });
      if (on) { mic.insertAdjacentHTML('afterbegin', '<span class="ring" aria-hidden="true"></span><span class="ring b" aria-hidden="true"></span>'); }
      micB.innerHTML = on ? ic('pause', 28, '#F7F2EC', true) : ic('mic', 32, '#2A2240');
      mic.classList.toggle('on', !!on); var ml = document.getElementById('micL'); if (ml) ml.textContent = on ? 'Jeda' : (readN ? 'Lanjut' : 'Mulai');
      micB.setAttribute('aria-label', on ? 'Jeda' : 'Mulai mendengarkan');
      stat.textContent = on ? 'Ma sedang mendengarkan' : 'Ketuk mikrofon untuk mulai';
    }
    // Selesai otomatis: sebagian besar kata sudah terbaca dan kata terakhir sudah sampai.
    var n = it.words.length, last = r.status[n - 1];
    if (n && r.reached === n && (last === 'ok' || last === 'khafi') && readN >= Math.max(1, Math.floor(n * 0.8)) && heardText(it)) {
      clearTimeout(sess.autoT); sess.autoT = setTimeout(function () { if (sess && curItem() === it) finishAyah(true); }, 650);
    }
  }
  function resetItem(it) { it.final = ''; it.partial = ''; it.help = {}; it.shown = null; }
  function onSetorClick(e) {
    var b = e.target.closest('[data-act]'); if (!b || !sess) return;
    var k = b.dataset.act, it = curItem();
    if (k === 'mic') { if (sess.listening) pauseListen(); else startListen(); }
    else if (k === 'peek') { sess.peek = !sess.peek; b.setAttribute('aria-pressed', sess.peek); b.textContent = sess.peek ? 'Sembunyikan' : 'Intip teks'; drawSetor(); }
    else if (k === 'help') {
      var r = liveAlign(it), i = r.status.findIndex(function (s) { return s === 'belum' || s === undefined || s === 'terlewat'; });
      if (i >= 0) { it.help[i] = true; drawSetor(); }
    }
    else if (k === 'retry') { sess.skip = M.tokens(it.partial).length + sess.skip; resetItem(it); sess.prevStat = null; drawSetor(); document.getElementById('bub').textContent = 'Baik, kita ulangi ayat ' + it.a + ' dari awal.'; }
    else if (k === 'nextA') finishAyah(false);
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
    sess.listening = true; sess.lastHeard = Date.now(); sess.skip = 0; drawSetor();
    S.start({
      partial: function (alts) { if (!sess) return; var it = curItem(); var t = pickBest(it, alts, it.final); if (t) sess.lastHeard = Date.now(); it.partial = t; drawSetor(); },
      final: function (alts) { if (!sess) return; var it = curItem(); var t = pickBest(it, alts, it.final); sess.skip = 0; it.final = (it.final + ' ' + t).trim(); it.partial = ''; sess.lastHeard = Date.now(); drawSetor(); },
      rms: function (v) { var l = document.getElementById('lvl'); if (l) l.style.transform = 'scale(' + (1 + Math.max(0, Math.min(10, v)) * 0.05).toFixed(2) + ')'; },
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
  function judge(status) {
    var jali = status.filter(function (s) { return s === 'jali' || s === 'terlewat' || s === 'belum'; }).length;
    var khafi = status.filter(function (s) { return s === 'khafi' || s === 'dibantu'; }).length;
    return { lancar: jali === 0, jali: jali, khafi: khafi };
  }
  function finishAyah(auto) {
    clearTimeout(sess.autoT);
    var it = curItem(), E = it.words.map(function (w) { return w.norm; });
    var r = M.align(E, M.tokens(heardText(it)), false);
    r.status = r.status.map(function (s, i) { return it.help[i] && s !== 'ok' ? 'dibantu' : s; });
    it.res = r; it.judge = judge(r.status);
    maReact(it.judge.lancar ? 'hop' : 'wag');
    var b = document.getElementById('bub');
    if (b) b.textContent = it.judge.lancar ? (it.judge.khafi ? 'Lancar! Ada ' + it.judge.khafi + ' salah kecil, tidak apa-apa.' : 'Masya Allah, lancar!') : 'Ada ' + it.judge.jali + ' kata yang terlewat atau berbeda. Nanti kita ulang, ya.';
    if (auto && sess.listening) sess.skip = M.tokens(it.partial).length + sess.skip;
    setTimeout(nextAyah, auto ? 700 : 500);
  }
  function nextAyah() {
    if (!sess) return;
    if (sess.idx < sess.items.length - 1) {
      sess.idx++; sess.prevStat = null;
      var nit = curItem(); nit.final = ''; nit.partial = '';
      drawSetor();
    } else {
      if (sess.listening) { S.stop(); sess.listening = false; }
      sess.items.forEach(function (it) {
        if (!it.judge) it.judge = judge(it.res ? it.res.status : []);
        it.lancar = it.res && (it.res.self ? it.res.status.every(function (s) { return s === 'ok'; }) : it.judge.lancar);
        markAyah(sess.s.n, it.a, it.lancar);
      });
      save();
      location.hash = '#/hasil';
    }
  }

  /* ---------- layar: hasil ---------- */
  var LAB = { ok: 'benar', khafi: 'lahn khafi (salah kecil)', jali: 'lahn jali (kata berbeda)', terlewat: 'terlewat', help: 'dibantu' };
  function hasil() {
    if (!sess || !sess.items[0].res && !sess.items[0].lancar) { location.hash = '#/'; return; }
    var items = sess.items, ok = items.filter(function (x) { return x.lancar; }).length, total = items.length;
    var weak = items.filter(function (x) { return !x.lancar; }).map(function (x) { return x.a; });
    var tj = 0, tk = 0; items.forEach(function (x) { if (x.judge) { tj += x.judge.jali; tk += x.judge.khafi; } });
    var title = ok === total ? 'Masya Allah, semua ' + total + ' ayat lancar!' : (ok ? 'Masya Allah, ' + ok + ' dari ' + total + ' ayat lancar' : 'Tetap semangat, ayo ulangi lagi');
    var cards = items.map(function (it) {
      var r = it.res || { status: [], heard: [] };
      var words = it.words.map(function (w, i) {
        var s = r.status[i] || 'belum', cls = s === 'ok' ? 'ok' : s === 'dibantu' ? 'help' : s === 'khafi' ? 'khafi' : s === 'jali' ? 'jali' : 'terlewat';
        return '<button class="w ' + cls + ' pop" style="animation-delay:' + (0.3 + i * 0.04).toFixed(2) + 's;border-width:' + (cls === 'terlewat' ? 2 : 0) + 'px;font:inherit" data-w="' + it.a + ':' + i + '" aria-label="' + esc(w.text) + ', ' + LAB[cls] + '">' + esc(w.text) + '</button>';
      }).join('');
      var j = it.judge || { jali: 0, khafi: 0 };
      return '<section class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between;margin-bottom:10px"><b style="font-size:13px">Ayat ' + it.a + '</b><span style="font-size:12px;font-weight:700;color:' + (it.lancar ? 'var(--sageD)' : 'var(--roseD)') + '">' + (it.lancar ? 'Lancar' : 'Perlu diulang') + (j.jali || j.khafi ? ' · ' + (j.jali ? j.jali + ' jali' : '') + (j.jali && j.khafi ? ', ' : '') + (j.khafi ? j.khafi + ' khafi' : '') : '') + '</span></div><div class="words ar" style="font-size:calc(var(--ar-size) - 4px);gap:8px 6px">' + words + '</div></section>';
    }).join('');
    view('<div class="screen full">' + topbar('Hasil setoran', esc(sess.s.latin), '#/setor') +
      '<section style="position:relative;height:230px"><div class="glow" aria-hidden="true"></div><div style="position:absolute;left:0;right:0;top:60px;text-align:center"><div class="pop d2" style="font-size:64px;font-weight:800;line-height:1;color:var(--pur2)">+' + ok + '</div><div style="font-size:14px;font-weight:600;margin-top:4px">bintang baru</div></div>' +
      '<div style="position:absolute;right:20px;top:40px">' + char('fa', ok ? 'sorak' : 'mushaf', 200, ok ? 'Fa merayakan' : 'Fa menyemangati', ok ? STARS : '') + '</div></section>' +
      '<div class="pad" style="text-align:center"><h2 style="font-size:22px;font-weight:800">' + title + '</h2><p class="muted" style="margin:6px 0 0;font-size:14px">' + (weak.length ? 'Ayat ' + weak.join(', ') + ' kita ulang lagi, ya.' : 'Hafalanmu kuat. Fa ikut senang!') + '</p></div>' +
      '<section class="pad" style="margin-top:14px"><div class="row" style="gap:8px"><div class="stat" style="flex:1;background:var(--redT)"><b style="color:#8F1F33">' + tj + '</b><span>Lahn jali<br>kata salah atau terlewat</span></div><div class="stat" style="flex:1;background:#FFF1D6"><b style="color:#7A5300">' + tk + '</b><span>Lahn khafi<br>salah kecil, tetap lancar</span></div></div></section>' +
      '<div class="legend" style="margin-top:12px"><span><i class="sw" style="background:var(--sageT)"></i>Benar</span><span><i class="sw" style="background:#FFF1D6;box-shadow:inset 0 -3px 0 #B7791F"></i>Khafi</span><span><i class="sw" style="background:var(--redT);box-shadow:inset 0 -3px 0 var(--red)"></i>Jali</span><span><i class="sw" style="border:2px dashed var(--red)"></i>Terlewat</span><span><i class="sw" style="background:var(--tint);box-shadow:inset 0 -3px 0 var(--lav2)"></i>Dibantu</span></div>' +
      '<div class="pad">' + cards + '<p class="muted" style="font-size:11px;line-height:1.5;text-align:center;margin:12px 4px">Ayat dianggap lancar bila tidak ada lahn jali. Penilaian otomatis per kata; tajwid dan makhraj tetap disetor ke ustadz atau ustadzah.</p></div>' +
      '<div class="pad" style="display:grid;grid-template-columns:1fr 1.4fr;gap:10px;margin:8px 0 24px"><a class="btn line" href="#/setor">Selesai</a>' + (weak.length ? '<button class="btn ink" data-act="redo">Ulangi yang belum</button>' : '<a class="btn ink" href="#/koleksi">Lihat koleksi</a>') + '</div></div>');
    if (ok) setTimeout(function () { var fc = $app.querySelector('.fmc'); if (fc && fc._char) fc._char.play('hop'); }, 500);
    $app.querySelector('.screen').addEventListener('click', function (e) {
      var w = e.target.closest('[data-w]');
      if (w) {
        var p = w.dataset.w.split(':'), it = items.filter(function (x) { return x.a == p[0]; })[0], i = +p[1], r = it.res || {}, s = (r.status || [])[i], h = (r.heard || [])[i];
        var msg = s === 'ok' ? 'Benar.' : s === 'dibantu' ? 'Kata ini kamu intip. Coba hafalkan lagi.' : s === 'khafi' ? 'Lahn khafi: hampir benar, terdengar "' + (h || '?') + '". Ayat tetap lancar.' : s === 'jali' ? 'Lahn jali: terdengar "' + (h || '?') + '". Dengarkan contohnya lalu ulangi.' : 'Lahn jali: kata ini terlewat.';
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
        (tiles ? '<div class="grid2">' + tiles + '</div>' : '<div class="empty">' + char('fa', 'ingat', 160, 'Fa') + '<p>Koleksimu masih kosong. Setor ayat pertamamu, lalu surahnya akan muncul di sini.</p><a class="btn pur" href="#/surah?setor=1">Mulai setor</a></div>') + '</div></div>' + nav('#/koleksi'));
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
      '<div class="card" style="font-size:13px;line-height:1.6"><b>Tentang FaMa</b><br>Versi 1.4. Teks dan huruf Mushaf Madinah dari Kompleks Percetakan Al-Qur\'an Raja Fahd (KFGQPC), tata letak 15 baris dari data quran.com (proyek mushaf-layout). Terjemah dan tafsir ringkas Kementerian Agama RI melalui proyek terbuka quran-json. Tafsir Ibnu Katsir dibuka dari situs Daar Al-Atsar Indonesia. Terjemah per kata dari quran.com. Murottal dari everyayah.com. Dzikir dari proyek dua-dhikr. Rekaman adzan dari koleksi adhan-mp3. Matan Tuhfatul Athfal karya Syaikh Sulaiman Al-Jamzuri; rekaman dari koleksi Qurani di archive.org. Huruf Lexend (lisensi OFL). Hukum bacaan ditandai otomatis, tetap cek ke guru. Rekaman suara tidak disimpan, dan progres hafalan hanya tersimpan di HP ini.</div>' +
      '<button class="vidcard" data-act="video" aria-label="Putar video FaMa"><img src="img/fama-video-thumb.jpg" alt="" width="640" height="360"><span class="vplay">' + ic('play', 26, '#2A2240', true) + '</span><span class="vcap"><b>Video FaMa</b><span>Kenalan dengan Fa dan Ma</span></span></button>' +
      '<div class="card"><b style="display:block;margin-bottom:6px">Catatan versi</b>' + CHANGELOG.map(function (c, i) { return '<details class="cl"' + (i === 0 ? ' open' : '') + '><summary><span>Versi ' + c[0] + '</span><span class="muted">' + c[1] + '</span></summary><ul>' + c[2].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></details>'; }).join('') + '</div>' +
      '<button class="btn line" style="border-color:var(--red);color:var(--red)" data-act="reset">Hapus semua progres</button>' +
      '<div style="text-align:center;padding:10px 0 6px"><div style="display:flex;justify-content:center">' + logo(64) + '</div><div style="font-size:13px;color:var(--mute);margin-top:8px">Created by</div><div style="font-size:17px;font-weight:800;letter-spacing:.2px">FaMa Universe</div></div></div></div>' + nav('#/atur'));
    document.getElementById('nm').addEventListener('change', function (e) { st.name = e.target.value.trim(); save(); toast('Nama disimpan'); });
    document.getElementById('tg').addEventListener('change', function (e) { st.target = +e.target.value; save(); toast('Target disimpan'); });
    document.getElementById('qr').addEventListener('change', function (e) { st.qari = e.target.value; save(); playAyat(1, [1], 0, 1); toast('Contoh suara: ' + qariName()); });
    var testing = false;
    $app.querySelector('[data-act="video"]').addEventListener('click', playVideo);
    $app.querySelector('[data-act="test"]').addEventListener('click', function (e) {
      var b = e.currentTarget, out = document.getElementById('heard');
      if (!S.available()) { out.textContent = ''; toast('Pengenal suara tidak tersedia di sini.'); return; }
      if (testing) { S.stop(); testing = false; b.lastChild.textContent = 'Mulai tes'; return; }
      testing = true; b.lastChild.textContent = 'Berhenti'; out.textContent = '';
      var fin = '';
      S.start({
        partial: function (t) { out.textContent = (fin + ' ' + (t[0] || '')).trim(); },
        final: function (t) { fin = (fin + ' ' + (t[0] || '')).trim(); out.textContent = fin; },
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

  /* ---------- lokasi, jadwal sholat, adzan ---------- */
  var SH = window.FaMaSholat, TJ = window.FaMaTajwid;
  var CITIES = [['Jakarta', -6.2088, 106.8456], ['Bogor', -6.595, 106.8166], ['Depok', -6.4025, 106.7942], ['Tangerang', -6.1783, 106.6319], ['Bekasi', -6.2383, 106.9756], ['Bandung', -6.9175, 107.6191], ['Cirebon', -6.732, 108.5523], ['Semarang', -6.9667, 110.4167], ['Yogyakarta', -7.7956, 110.3695], ['Solo', -7.5755, 110.8243], ['Surabaya', -7.2575, 112.7521], ['Malang', -7.9666, 112.6326], ['Serang', -6.1149, 106.1503], ['Banda Aceh', 5.5483, 95.3238], ['Medan', 3.5952, 98.6722], ['Padang', -0.9471, 100.4172], ['Pekanbaru', 0.5071, 101.4478], ['Jambi', -1.6101, 103.6131], ['Palembang', -2.9761, 104.7754], ['Bengkulu', -3.7928, 102.2608], ['Bandar Lampung', -5.4292, 105.2625], ['Pangkalpinang', -2.1291, 106.1138], ['Batam', 1.0456, 104.0305], ['Pontianak', -0.0263, 109.3425], ['Palangka Raya', -2.2136, 113.9108], ['Banjarmasin', -3.3194, 114.5908], ['Balikpapan', -1.2379, 116.8529], ['Samarinda', -0.5022, 117.1536], ['Denpasar', -8.6705, 115.2126], ['Mataram', -8.5833, 116.1167], ['Kupang', -10.1772, 123.607], ['Makassar', -5.1477, 119.4327], ['Manado', 1.4748, 124.8421], ['Palu', -0.8917, 119.8707], ['Kendari', -3.9985, 122.513], ['Gorontalo', 0.5435, 123.0568], ['Ambon', -3.6954, 128.1814], ['Ternate', 0.7893, 127.3768], ['Jayapura', -2.5337, 140.7181], ['Sorong', -0.8762, 131.2558]];
  function distKm(a, b, c, d) { var r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.sqrt(x * x + y * y) * 6371; }
  function nearestCity(lat, lng) {
    var best = null, bd = 1e9;
    CITIES.forEach(function (c) { var d = distKm(lat, lng, c[1], c[2]); if (d < bd) { bd = d; best = c[0]; } });
    return bd < 60 ? 'Sekitar ' + best : lat.toFixed(3) + ', ' + lng.toFixed(3);
  }
  function setLoc(lat, lng, src) { st.loc = { lat: lat, lng: lng, name: nearestCity(lat, lng), src: src }; save(); syncAdzan(); }
  function askLocation(done) {
    if (window.FaMaNative && window.FaMaNative.getLocation) {
      bridgeOn.location = function (p) { var o = JSON.parse(p); setLoc(o.lat, o.lng, 'gps'); done(true); };
      bridgeOn['location-error'] = function (p) { done(false, p); };
      window.FaMaNative.getLocation();
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(function (pos) { setLoc(pos.coords.latitude, pos.coords.longitude, 'gps'); done(true); }, function () { done(false, 'izin'); }, { timeout: 15000, maximumAge: 600000 });
    } else done(false, 'tidak');
  }
  function todayTimes(day) { return st.loc ? SH.forDay(day || new Date(), st.loc.lat, st.loc.lng) : null; }
  function nextPrayer() {
    if (!st.loc) return null;
    var now = new Date(), list = todayTimes().filter(function (t) { return t.adzan; });
    var n = list.filter(function (t) { return t.at > now; })[0];
    if (!n) { var tm = new Date(); tm.setDate(tm.getDate() + 1); n = todayTimes(tm).filter(function (t) { return t.adzan; })[0]; }
    return n;
  }
  function countdown(t) {
    var m = Math.max(0, Math.round((t.at - new Date()) / 60000)), h = Math.floor(m / 60);
    return h ? h + ' jam ' + (m % 60) + ' menit lagi' : m + ' menit lagi';
  }
  function prayerCard() {
    var n = nextPrayer();
    if (!n) return '<a class="card rise d3 row" href="#/ibadah" style="margin:10px 20px 0;color:var(--ink)">' + ic('mosque', 22, '#54409F') + '<span style="flex:1"><b>Jadwal sholat dan kiblat</b><br><span class="muted" style="font-size:12px">Ketuk untuk mengatur lokasi</span></span></a>';
    return '<a class="card rise d3 row" href="#/ibadah" style="margin:10px 20px 0;color:var(--ink)">' + ic('mosque', 22, '#54409F') + '<span style="flex:1"><b>' + n.name + ' ' + n.label + '</b> <span class="muted" style="font-size:13px">' + esc(st.loc.name) + '</span><br><span class="muted" style="font-size:12px">' + countdown(n) + '</span></span></a>';
  }
  function syncAdzan() {
    if (!st.loc || !window.FaMaNative || !window.FaMaNative.scheduleAdzan) return;
    var out = [], now = Date.now(), snd = soundOf(st.adzanSound);
    var add = function (o) { if (o.t > now) out.push(o); };
    for (var i = 0; i < 7; i++) {
      var d = new Date(); d.setDate(d.getDate() + i);
      var tt = todayTimes(d), by = {};
      tt.forEach(function (t) {
        by[t.key] = t;
        if (t.adzan && st.adzan[t.key]) add({ t: t.at.getTime(), kind: 'adzan', sound: t.key === 'fajr' ? snd[3] : snd[0], title: 'Waktunya sholat ' + t.name, text: 'Allahu Akbar. Yuk ambil wudhu dan sholat tepat waktu.', route: '#/ibadah' });
      });
      if (st.remind.pagi) add({ t: by.fajr.at.getTime() + 30 * 60000, kind: 'dzikir', title: 'Dzikir pagi', text: 'Sudahkah membaca dzikir pagi hari ini?', route: '#/dzikir/pagi' });
      if (st.remind.petang) add({ t: by.asr.at.getTime() + 30 * 60000, kind: 'dzikir', title: 'Dzikir petang', text: 'Waktunya dzikir petang. Yuk dibaca bersama Ma.', route: '#/dzikir/petang' });
      if (st.remind.kahfi && d.getDay() === 4) add({ t: by.maghrib.at.getTime() + 10 * 60000, kind: 'kahfi', title: 'Malam Jumat: Surah Al-Kahfi', text: 'Yuk mulai membaca Surah Al-Kahfi malam ini.', route: '#/hal/293' });
    }
    out.sort(function (x, y) { return x.t - y.t; });
    try { window.FaMaNative.scheduleAdzan(JSON.stringify(out.slice(0, 60))); } catch (e) { /* abaikan */ }
  }


  /* ---------- kompas kiblat ---------- */
  var compassOn = false, webCompass = null;
  function startCompass(onHeading) {
    compassOn = true;
    if (window.FaMaNative && window.FaMaNative.startCompass) { bridgeOn.heading = function (h) { onHeading(+h); }; window.FaMaNative.startCompass(); return true; }
    webCompass = function (e) { var h = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute && e.alpha != null ? 360 - e.alpha : null); if (h != null) onHeading(h); };
    window.addEventListener('deviceorientationabsolute', webCompass); window.addEventListener('deviceorientation', webCompass);
    return 'ondeviceorientationabsolute' in window || 'ondeviceorientation' in window;
  }
  function stopCompass() {
    if (!compassOn) return; compassOn = false;
    if (window.FaMaNative && window.FaMaNative.stopCompass) window.FaMaNative.stopCompass();
    if (webCompass) { window.removeEventListener('deviceorientationabsolute', webCompass); window.removeEventListener('deviceorientation', webCompass); webCompass = null; }
  }

  /* ---------- dzikir pagi dan petang ---------- */
  /* Suara adzan: [id, nama, keterangan, id rekaman Subuh] */
  var SOUNDS = [
    ['madinah', 'Masjid Nabawi', 'Madinah', 'madinah_subuh'],
    ['surayhi', 'Syaikh Abdul Majid As-Surayhi', 'Muadzin Masjid Nabawi', 'madinah_subuh'],
    ['makkah', 'Syaikh Ali Ahmad Mulla', 'Muadzin Masjidil Haram', 'makkah_subuh'],
    ['alafasy', 'Syaikh Mishary Alafasy', 'Kuwait', 'alafasy_subuh']
  ];
  function soundOf(id) { return SOUNDS.filter(function (x) { return x[0] === id; })[0] || SOUNDS[0]; }
  function getDzikir() { return cache.dz ? Promise.resolve(cache.dz) : getJSON('data/dzikir.json').then(function (d) { cache.dz = d; return d; }); }
  function dzDay() { var k = today(); st.dz = st.dz || {}; if (!st.dz[k]) st.dz[k] = { pagi: {}, petang: {} }; return st.dz[k]; }
  function dzDone(kind, list) { var d = dzDay()[kind]; return list ? list.every(function (x, i) { return (d[i] || 0) >= x.n; }) : !!dzDay()[kind + 'Ok']; }
  function dzStreak() {
    var n = 0, d = new Date(), key = function (x) { return ymd(x); };
    var ok = function (k) { var v = (st.dz || {})[k]; return v && (v.pagiOk || v.petangOk); };
    if (!ok(key(d))) d.setDate(d.getDate() - 1);
    while (ok(key(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function timeWindows() {
    var now = new Date(), t = st.loc ? todayTimes() : null, by = {};
    if (t) t.forEach(function (x) { by[x.key] = x.at; });
    var at = function (k, h) { return by[k] || new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, 0); };
    var pagi = now >= at('fajr', 4) && now < new Date(now.getFullYear(), now.getMonth(), now.getDate(), 11, 0);
    var petang = now >= at('asr', 15) && now < at('isha', 19);
    var dow = now.getDay(), kahfi = (dow === 4 && now >= at('maghrib', 18)) || (dow === 5 && now < at('maghrib', 18));
    return { pagi: pagi, petang: petang, kahfi: kahfi };
  }
  function dzikirCards() {
    var w = timeWindows(), out = '';
    if (w.pagi && !dzDay().pagiOk) out += '<a class="card rise d3 row" href="#/dzikir/pagi" style="margin:10px 20px 0;color:var(--ink);background:#FFF7E6;border-color:#F1DFB5">' + ic('sun', 22, '#9A6A00') + '<span style="flex:1"><b>Dzikir pagi</b><br><span class="muted" style="font-size:12px">Belum dibaca hari ini</span></span>' + ic('back', 18, '#9A6A00') + '</a>';
    if (w.petang && !dzDay().petangOk) out += '<a class="card rise d3 row" href="#/dzikir/petang" style="margin:10px 20px 0;color:var(--ink);background:var(--tint)">' + ic('moon', 22, '#54409F') + '<span style="flex:1"><b>Dzikir petang</b><br><span class="muted" style="font-size:12px">Belum dibaca hari ini</span></span></a>';
    if (w.kahfi) out += '<a class="card rise d3 row" href="#/hal/293" style="margin:10px 20px 0;color:var(--ink);background:var(--sageT);border-color:#C9D9C6">' + ic('book', 22, '#3F5F45') + '<span style="flex:1"><b>Malam dan hari Jumat</b><br><span class="muted" style="font-size:12px">Yuk baca Surah Al-Kahfi</span></span></a>';
    return out;
  }
  function dzikir(kind) {
    kind = kind === 'petang' ? 'petang' : 'pagi';
    loadingView('Memuat dzikir…');
    getDzikir().then(function (all) {
      var list = all[kind], day = dzDay()[kind], showLatin = st.dzLatin !== false;
      function total() { return list.reduce(function (n, x, i) { return n + ((day[i] || 0) >= x.n ? 1 : 0); }, 0); }
      var cards = list.map(function (x, i) {
        var c = day[i] || 0, done = c >= x.n;
        return '<article class="card dz' + (done ? ' done' : '') + '" id="dz' + i + '"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px"><b style="font-size:15px;flex:1">' + (i + 1) + '. ' + esc(x.t) + '</b><span class="muted" style="font-size:12px;white-space:nowrap">' + esc(x.note) + '</span></div>' +
          '<p class="ar" style="font-size:calc(var(--ar-size) - 2px);line-height:2;margin:10px 0 6px;text-align:right">' + esc(x.ar) + '</p>' +
          '<p class="dzl" style="margin:0 0 6px;font-size:13px;font-style:italic;color:var(--ink2)"' + (showLatin ? '' : ' hidden') + '>' + esc(x.la) + '</p>' +
          '<p style="margin:0;font-size:14px;line-height:1.55">' + esc(x.id) + '</p>' +
          (x.fw ? '<details style="margin-top:8px;font-size:13px;color:var(--ink2)"><summary style="font-weight:600;color:var(--pur2)">Keutamaan</summary><p style="margin:6px 0 0;line-height:1.5">' + esc(x.fw) + '</p></details>' : '') +
          '<p class="muted" style="font-size:11px;margin:6px 0 0">' + esc(x.src) + '</p>' +
          '<button class="cnt" data-dz="' + i + '" aria-label="Hitung ' + esc(x.t) + ', ' + c + ' dari ' + x.n + '"><span class="cn">' + Math.min(c, x.n) + '</span><span class="ct">/ ' + x.n + '</span></button></article>';
      }).join('');
      view('<div class="screen" style="padding-bottom:40px">' + topbar(kind === 'pagi' ? 'Dzikir pagi' : 'Dzikir petang', kind === 'pagi' ? 'Setelah Subuh sampai sebelum Dzuhur' : 'Setelah Ashar sampai sebelum Isya', '#/ibadah', '<button class="chip" data-act="latin" aria-pressed="' + showLatin + '">Latin</button>') +
        '<section class="pad"><div style="background:' + (kind === 'pagi' ? '#FFF1D6' : 'var(--lav)') + ';border-radius:26px;padding:16px 18px;display:flex;align-items:flex-end;gap:10px;overflow:hidden"><div style="flex:1;padding-bottom:6px"><div style="font-size:13px;color:var(--ink2)">Selesai</div><div style="font-size:34px;font-weight:800;line-height:1.1"><span id="dzN">' + total() + '</span><span style="font-size:18px;color:var(--ink2)"> / ' + list.length + '</span></div><div class="bar" style="margin-top:8px;background:rgba(42,34,64,.12)"><i id="dzBar" style="width:' + Math.round(total() / list.length * 100) + '%"></i></div><div class="muted" style="font-size:12px;margin-top:8px">' + dzStreak() + ' hari rutin berdzikir</div></div>' + char(kind === 'pagi' ? 'fa' : 'ma', 'peluk', 150, kind === 'pagi' ? 'Fa berdzikir' : 'Ma berdzikir') + '</div></section>' +
        '<div class="pad" style="display:flex;flex-direction:column;gap:12px;margin-top:14px">' + cards + '</div>' +
        '<div class="pad" style="margin-top:16px"><button class="btn line block" data-act="reset">Mulai hitungan dari awal</button></div></div>');
      var root = document.querySelector('.screen');
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-dz]');
        if (b) {
          var i = +b.dataset.dz, x = list[i], c = (day[i] || 0);
          if (c >= x.n) return;
          c++; day[i] = c; b.querySelector('.cn').textContent = c; b.setAttribute('aria-label', 'Hitung ' + x.t + ', ' + c + ' dari ' + x.n);
          b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap');
          var dch = root.querySelector('.fmc'); if (dch && dch._char) dch._char.play(c >= x.n ? 'nod' : 'count');
          if (navigator.vibrate) navigator.vibrate(c >= x.n ? 40 : 10);
          if (c >= x.n) {
            document.getElementById('dz' + i).classList.add('done');
            var nx = document.getElementById('dz' + (i + 1)); if (nx) setTimeout(function () { nx.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 300);
          }
          var tt = total(); document.getElementById('dzN').textContent = tt; document.getElementById('dzBar').style.width = Math.round(tt / list.length * 100) + '%';
          if (tt === list.length && !dzDay()[kind + 'Ok']) { dzDay()[kind + 'Ok'] = true; st.stars++; toast('Masya Allah, dzikir ' + kind + ' selesai. +1 bintang'); }
          save(); return;
        }
        var a = e.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'latin') { st.dzLatin = !(st.dzLatin !== false); save(); a.setAttribute('aria-pressed', st.dzLatin); root.querySelectorAll('.dzl').forEach(function (p) { p.hidden = !st.dzLatin; }); }
        if (a.dataset.act === 'reset') confirmSheet('Mulai dari awal?', 'Hitungan dzikir ' + kind + ' hari ini akan kembali ke nol.', 'Mulai ulang', function () { dzDay()[kind] = {}; save(); dzikir(kind); });
      });
    }).catch(function () { errorView('Dzikir gagal dimuat.'); });
  }
  function pengingatCard() {
    var native = !!(window.FaMaNative && window.FaMaNative.scheduleAdzan);
    var r = st.remind;
    function tog(k, label, sub) { return '<li class="row" style="padding:6px 0"><span style="flex:1"><b style="font-size:14px">' + label + '</b><br><span class="muted" style="font-size:12px">' + sub + '</span></span><button class="sw2" role="switch" data-rem="' + k + '" aria-checked="' + !!r[k] + '" aria-label="' + label + '"><i></i></button></li>'; }
    var cur = soundOf(st.adzanSound)[0];
    return '<section class="card"><h2 style="font-size:17px;margin-bottom:4px">Suara adzan</h2><p class="muted" style="font-size:12.5px;margin:0 0 10px">Pilih muadzin. Saat Subuh otomatis memakai adzan Subuh (dengan "ash-shalatu khairum minan naum").</p>' +
      '<div class="snds" role="radiogroup" aria-label="Pilih suara adzan">' + SOUNDS.map(function (x) {
        return '<div class="snd' + (x[0] === cur ? ' on' : '') + '"><button class="sndpick" role="radio" aria-checked="' + (x[0] === cur) + '" data-snd="' + x[0] + '"><i class="rd"></i><span><b>' + x[1] + '</b><br><span class="muted">' + x[2] + '</span></span></button>' +
          '<button class="pv" data-pv="' + x[0] + '" aria-label="Dengar adzan ' + x[1] + '">' + ic('play', 14, '#54409F', true) + '<span>Adzan</span></button>' +
          '<button class="pv" data-pv="' + x[3] + '" aria-label="Dengar adzan Subuh ' + x[1] + '">' + ic('play', 14, '#54409F', true) + '<span>Subuh</span></button></div>';
      }).join('') + '</div></section>' +
      '<section class="card"><h2 style="font-size:17px;margin-bottom:6px">Pengingat</h2>' +
      '<ul style="list-style:none;margin:0;padding:0;border-top:1.5px solid #EFEAF8">' +
      tog('pagi', 'Pengingat dzikir pagi', '30 menit setelah Subuh') + tog('petang', 'Pengingat dzikir petang', '30 menit setelah Ashar') + tog('kahfi', 'Pengingat Surah Al-Kahfi', 'Kamis, 10 menit setelah Maghrib') +
      '</ul>' + (native ? '' : '<p class="muted" style="font-size:12px;margin:8px 0 0">Notifikasi hanya bekerja di aplikasi FaMa (APK).</p>') + '</section>';
  }
  var pvOn = null;
  function pvState(id) {
    pvOn = id || null;
    document.querySelectorAll('[data-pv]').forEach(function (b) {
      var on = b.dataset.pv === pvOn;
      b.classList.toggle('on', on);
      b.innerHTML = (on ? ic('stop', 14, '#F7F2EC', true) : ic('play', 14, '#54409F', true)) + '<span>' + (on ? 'Berhenti' : (b.dataset.pv.indexOf('_subuh') > 0 ? 'Subuh' : 'Adzan')) + '</span>';
    });
  }
  function previewSound(id) {
    if (!(window.FaMaNative && window.FaMaNative.previewAdzan)) { toast('Contoh suara adzan hanya bisa diputar di aplikasi FaMa (APK).'); return; }
    if (pvOn === id) { window.FaMaNative.stopPreview(); pvState(null); return; }
    window.FaMaNative.previewAdzan(id); pvState(id);
  }

  /* ---------- layar: Tuhfatul Athfal (teks, terjemah, audio per bait) ---------- */
  var tAudio = new Audio(); tAudio.preload = 'none';
  var TH = { st: 'idle', rid: null, tm: null, cur: 0, ui: null };
  function thStop() { TH.st = 'idle'; try { tAudio.pause(); } catch (e) { /* abaikan */ } TH.cur = 0; if (TH.ui) TH.ui(); }
  function getTuhfa() { return cache.tuhfa ? Promise.resolve(cache.tuhfa) : getJSON('data/tuhfa.json').then(function (d) { cache.tuhfa = d; return d; }); }
  function tuhfaTiming(base, rid) {
    var k = 'tm_' + rid; if (cache[k]) return Promise.resolve(cache[k]);
    function keep(v) { cache[k] = v; return v; }
    return getJSON('data/tuhfa/' + rid + '.json').then(function (d) { return keep(d.v); }).catch(function () {
      return fetch(base + 'tohfa_' + rid + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
        var v = []; (j.items || []).forEach(function (it) { if (it.type === 'verse' && it.verse_num) v[it.verse_num - 1] = [it.start_sec, it.end_sec]; });
        return keep(v.length > 50 ? v : null);
      }).catch(function () { return null; });
    });
  }
  function tuhfah() {
    loadingView('Membuka Tuhfatul Athfal…');
    getTuhfa().then(function (T) {
      var rid = st.tuhfaReader || T.readers[0][0], showTr = st.tuhfaTr !== false;
      var rname = function () { var r = T.readers.filter(function (x) { return x[0] === rid; })[0]; return r ? r[1] : ''; };
      var chips = T.ch.map(function (c, i) { return '<button class="chip" data-jump="' + i + '">' + (i + 1) + '. ' + esc(c.t) + '</button>'; }).join('');
      var body = T.ch.map(function (c, i) {
        return '<section class="thc" id="thc' + i + '"><div class="thh"><span class="thn">' + (i + 1) + '</span><div><div class="ar" style="font-size:20px;line-height:1.6;color:var(--pur2)">' + esc(c.ar) + '</div><div style="font-weight:700;font-size:14px">' + esc(c.t) + '</div></div></div>' +
          c.v.map(function (v) {
            return '<article class="bait" data-b="' + v[0] + '" tabindex="0" aria-label="Bait ' + v[0] + '"><span class="bn">' + v[0] + '</span>' +
              '<div class="sy ar"><p class="s1">' + esc(v[1]) + '</p><p class="s2">' + esc(v[2]) + '</p></div>' +
              '<p class="btr"' + (showTr ? '' : ' hidden') + '>' + esc(v[3]) + '</p></article>';
          }).join('') + '</section>';
      }).join('');
      view('<div class="screen" style="padding-bottom:110px">' + topbar('Tuhfatul Athfal', esc(T.author) + ' · 61 bait', '#/', '<button class="chip" data-act="tr" aria-pressed="' + showTr + '">Terjemah</button>') +
        '<section class="pad"><div class="thhero"><div style="flex:1;padding-bottom:6px"><b style="font-size:16px">Nazham tajwid untuk anak</b><p style="margin:6px 0 0;font-size:13px;line-height:1.5;color:var(--ink2)">Dengarkan, ikuti, lalu hafalkan bait demi bait. Ketuk satu bait untuk memutar dari bait itu.</p></div>' + char('ma', 'telunjuk', 132, 'Ma mengajar') + '</div></section>' +
        '<div class="thchips">' + chips + '</div>' +
        '<div class="pad">' + body + '</div>' +
        '<p class="muted" style="font-size:11.5px;text-align:center;margin:14px 24px 0">Rekaman dari koleksi Qurani di archive.org, diputar lewat internet. Terjemah bebas oleh FaMa.</p></div>' +
        '<nav class="pager" aria-label="Pemutar Tuhfatul Athfal"><button class="ppb" data-act="tpp" aria-label="Putar">' + ic('play', 22, '#2A2240', true) + '</button>' +
        '<button class="psb" data-act="tstop" aria-label="Berhenti" disabled>' + ic('stop', 16, '#F7F2EC', true) + '</button>' +
        '<button class="pinfo pread" data-act="reader" aria-label="Ganti pembaca"><b id="tnow">Putar dari awal</b><span id="trd">' + esc(rname()) + ' ▾</span></button>' +
        '<button class="psb rep" data-act="rep" aria-pressed="' + !!st.tuhfaRep + '" aria-label="Ulang bait yang sedang diputar">' + ic('redo', 17, '#F7F2EC') + '</button></nav>');
      var root = document.querySelector('.screen'), pager = document.querySelector('.pager');
      function baitEl(n) { return root.querySelector('.bait[data-b="' + n + '"]'); }
      function setCur(n) {
        if (n === TH.cur) return;
        var o = baitEl(TH.cur); if (o) o.classList.remove('pl');
        TH.cur = n; var b = baitEl(n);
        if (b) { b.classList.add('pl'); var r = b.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 130) b.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        TH.ui();
      }
      TH.ui = function () {
        if (!document.body.contains(pager)) { TH.ui = null; return; }
        var p1 = pager.querySelector('[data-act="tpp"]'), on = TH.st === 'play';
        p1.innerHTML = on ? ic('pause', 22, '#2A2240', true) : ic('play', 22, '#2A2240', true);
        p1.setAttribute('aria-label', on ? 'Jeda' : (TH.st === 'pause' ? 'Lanjutkan' : 'Putar'));
        p1.classList.toggle('on', on);
        pager.querySelector('[data-act="tstop"]').disabled = TH.st === 'idle';
        document.getElementById('tnow').textContent = TH.st === 'idle' ? 'Putar dari awal' : (TH.cur ? 'Bait ' + TH.cur : 'Pembukaan') + (TH.st === 'pause' ? ' · dijeda' : '');
        document.getElementById('trd').textContent = rname() + ' ▾';
        if (TH.st === 'idle') { var o = baitEl(TH.cur); if (o) o.classList.remove('pl'); root.querySelectorAll('.bait.pl').forEach(function (x) { x.classList.remove('pl'); }); }
      };
      function ensure(cb) {
        if (TH.rid === rid && tAudio.src) { cb(); return; }
        TH.rid = rid; TH.tm = null;
        tAudio.src = T.base + 'tohfa_' + rid + '.mp3';
        tuhfaTiming(T.base, rid).then(function (v) { if (TH.rid === rid) TH.tm = v; });
        cb();
      }
      function playFrom(n) {
        ensure(function () {
          var go = function () {
            if (n && TH.tm && TH.tm[n - 1]) { try { tAudio.currentTime = TH.tm[n - 1][0]; } catch (e) { /* abaikan */ } }
            else if (n && !TH.tm) toast('Waktu per bait belum termuat. Diputar dari awal.');
            TH.st = 'play'; tAudio.play().catch(function () { toast('Audio butuh internet. Coba lagi saat tersambung.'); thStop(); });
            TH.ui();
          };
          if (n && !TH.tm) tuhfaTiming(T.base, rid).then(function (v) { TH.tm = v; go(); }); else go();
        });
      }
      tAudio.ontimeupdate = function () {
        if (!TH.tm || TH.st === 'idle' || !TH.ui) return;
        var t = tAudio.currentTime, n = 0;
        for (var i = 0; i < TH.tm.length; i++) { var x = TH.tm[i]; if (x && t >= x[0] - 0.05) n = i + 1; }
        if (st.tuhfaRep && TH.cur && TH.tm[TH.cur - 1] && t >= TH.tm[TH.cur - 1][1] - 0.08) { tAudio.currentTime = TH.tm[TH.cur - 1][0]; return; }
        setCur(n);
      };
      tAudio.onended = function () { thStop(); };
      tAudio.onerror = function () { if (TH.st === 'play') { toast('Audio butuh internet. Coba lagi saat tersambung.'); thStop(); } };
      if (TH.st !== 'idle') TH.ui();
      root.addEventListener('click', function (e) {
        var j = e.target.closest('[data-jump]'); if (j) { document.getElementById('thc' + j.dataset.jump).scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
        if (e.target.closest('[data-act="tr"]')) { st.tuhfaTr = !(st.tuhfaTr !== false); save(); e.target.closest('[data-act="tr"]').setAttribute('aria-pressed', st.tuhfaTr); root.querySelectorAll('.btr').forEach(function (p) { p.hidden = !st.tuhfaTr; }); return; }
        var b = e.target.closest('.bait'); if (b) playFrom(+b.dataset.b);
      });
      pager.addEventListener('click', function (e) {
        var a = e.target.closest('[data-act]'); if (!a) return;
        var act = a.dataset.act;
        if (act === 'tpp') { if (TH.st === 'play') { TH.st = 'pause'; tAudio.pause(); TH.ui(); } else if (TH.st === 'pause' && TH.rid === rid) { TH.st = 'play'; tAudio.play().catch(function () { thStop(); }); TH.ui(); } else playFrom(0); }
        if (act === 'tstop') { thStop(); try { tAudio.currentTime = 0; } catch (x) { /* abaikan */ } }
        if (act === 'rep') { st.tuhfaRep = !st.tuhfaRep; save(); a.setAttribute('aria-pressed', st.tuhfaRep); toast(st.tuhfaRep ? 'Bait yang diputar akan diulang terus' : 'Ulang bait dimatikan'); }
        if (act === 'reader') {
          openSheet('<h2 style="font-size:18px;margin-bottom:10px">Pilih pembaca</h2><div class="snds" role="radiogroup" aria-label="Pembaca Tuhfatul Athfal">' + T.readers.map(function (r) {
            return '<div class="snd' + (r[0] === rid ? ' on' : '') + '"><button class="sndpick" role="radio" aria-checked="' + (r[0] === rid) + '" data-rd="' + r[0] + '"><i class="rd"></i><span><b>' + esc(r[1]) + '</b></span></button></div>';
          }).join('') + '</div>');
          sheetEl.addEventListener('click', function (ev) {
            var rb = ev.target.closest('[data-rd]'); if (!rb) return;
            var was = TH.st === 'play', at = TH.cur;
            rid = rb.dataset.rd; st.tuhfaReader = rid; save(); closeSheet();
            thStop(); TH.rid = null; TH.ui();
            if (was) playFrom(at);
          });
        }
      });
    }).catch(function () { errorView('Tuhfatul Athfal gagal dimuat.'); });
  }

  var CHANGELOG = [
    ['1.4', '7 Desember 2026', ['Karakter Fa dan Ma memakai render asli FaMa Universe, lengkap dengan gerakan', 'Pemutar mushaf baru: putar, jeda, berhenti; ayat yang dibaca diwarnai dan lanjut otomatis ke halaman berikutnya', 'Warna tajwid mengikuti mushaf tajwid cetak: abu-abu, hijau, biru, oranye, merah', 'Halaman mushaf bisa digeser mengikuti jari seperti membalik lembar', 'Fitur baru Tuhfatul Athfal: 61 bait, terjemah, dan 15 pilihan pembaca', 'Video pembuka baru dan animasi saat aplikasi dibuka', 'Catatan versi di menu Atur']],
    ['1.3', '6 Desember 2026', ['Mushaf tata letak Madinah 15 baris dan mode huruf besar', 'Tab ayat: per kata, terjemahan, tafsir Ibnu Katsir, tajwid', 'Tombol kembali langsung keluar dari mushaf', 'Pilihan muadzin dengan adzan Subuh masing-masing', 'Tombol setoran ditata ulang']],
    ['1.2', '6 Desember 2026', ['Setoran lebih fleksibel dengan pembagian lahn jali dan lahn khafi', 'Dzikir pagi dan petang dengan penghitung', 'Pengingat dzikir dan Surah Al-Kahfi malam Jumat', 'Zoom teks mushaf', 'Created by FaMa Universe']],
    ['1.1', '5 Desember 2026', ['Mushaf Madinah 604 halaman', 'Terjemah, arti per kata, hukum bacaan, dan tafsir', 'Qari Syaikh Ayman Suwaid', 'Jadwal sholat, notifikasi adzan, dan arah kiblat', 'Logo dan navigasi baru']],
    ['1.0', '5 Desember 2026', ['Rilis pertama: setor hafalan dengan suara, murojaah, dan koleksi surah']]
  ];
  function playVideo() {
    var ov = document.createElement('div'); ov.className = 'overlay vidov';
    ov.innerHTML = '<div class="vbox"><video src="img/fama-intro.mp4" poster="img/fama-intro.jpg" controls autoplay playsinline width="1280" height="720"></video><button class="iconbtn" style="background:#fff;margin:12px auto 0;display:flex" data-close aria-label="Tutup video">' + ic('close', 20) + '</button></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-close]')) { var v = ov.querySelector('video'); if (v) v.pause(); ov.remove(); } });
  }

  /* ---------- layar: ibadah (jadwal sholat, adzan, kiblat) ---------- */
  function ibadah() {
    var native = !!(window.FaMaNative && window.FaMaNative.scheduleAdzan);
    var cityOpts = '<option value="">Pilih kota terdekat</option>' + CITIES.map(function (c, i) { return '<option value="' + i + '">' + c[0] + '</option>'; }).join('');
    if (!st.loc) {
      view('<div class="screen"><header class="topbar" style="padding-left:20px"><h1 style="font-size:24px;font-weight:800">Ibadah</h1></header><div class="pad" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="card" style="text-align:center"><div style="display:flex;justify-content:center">' + char('fa', 'ingat', 170, 'Fa') + '</div><h2 style="font-size:18px;margin-top:10px">Jadwal sholat dan arah kiblat</h2><p class="muted" style="font-size:14px;line-height:1.5;margin:6px 0 14px">FaMa butuh lokasimu untuk menghitung waktu sholat dan arah kiblat. Lokasi hanya disimpan di HP ini.</p><button class="btn ink block" data-act="loc">' + ic('pin', 20, '#F7F2EC') + 'Pakai lokasi saya</button></div>' +
        '<div><label class="lbl" for="city">Atau pilih kota</label><select id="city">' + cityOpts + '</select></div><p id="locmsg" class="muted" role="status" style="font-size:13px;margin:0"></p></div></div>' + nav('#/ibadah'));
      bindLoc();
      return;
    }
    var list = todayTimes(), n = nextPrayer(), q = SH.qibla(st.loc.lat, st.loc.lng);
    var rows = list.map(function (t) {
      var isNext = n && t.key === n.key && t.at.toDateString() === n.at.toDateString();
      var bell = t.adzan ? '<button class="iconbtn" data-adzan="' + t.key + '" aria-pressed="' + !!st.adzan[t.key] + '" aria-label="Adzan ' + t.name + ' ' + (st.adzan[t.key] ? 'aktif' : 'mati') + '" style="background:' + (st.adzan[t.key] ? 'var(--tint)' : 'transparent') + '">' + ic('bell', 20, st.adzan[t.key] ? '#54409F' : '#A79FBF') + '</button>' : '<span style="width:44px"></span>';
      return '<li class="row" style="padding:8px 4px 8px 14px;border-radius:16px;' + (isNext ? 'background:var(--lav);' : '') + '"><span style="flex:1;font-weight:' + (isNext ? 700 : 500) + '">' + t.name + '</span><b style="font-size:17px;font-variant-numeric:tabular-nums">' + t.label + '</b>' + bell + '</li>';
    }).join('');
    view('<div class="screen"><header class="topbar" style="padding-left:20px"><h1 style="font-size:24px;font-weight:800;flex:1">Ibadah</h1><button class="btn soft" style="height:40px;font-size:13px;padding:0 12px" data-act="loc">' + ic('pin', 16) + esc(st.loc.name) + '</button></header>' +
      '<div class="pad" style="display:flex;flex-direction:column;gap:14px">' +
      (n ? '<section class="rise" style="background:var(--lav);border-radius:28px;padding:18px 20px;position:relative;overflow:hidden;min-height:176px"><div style="font-size:13px;font-weight:600;color:var(--ink2)">Menuju ' + n.name + '</div><div style="font-size:44px;font-weight:800;line-height:1.1">' + n.label + '</div><div id="cd" style="font-size:14px;color:var(--ink2)">' + countdown(n) + '</div><div style="position:absolute;right:10px;bottom:0;line-height:0">' + char('ma', 'samping', 158, 'Ma') + '</div></section>' : '') +
      '<section class="card" style="padding:8px"><ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px">' + rows + '</ul></section>' +
      '<p class="muted" style="font-size:12px;line-height:1.5;margin:0">Metode Kemenag RI (Subuh 20°, Isya 18°). Bisa berbeda 1 sampai 2 menit dengan jadwal masjid setempat. ' + (native ? 'Ketuk lonceng untuk menyalakan atau mematikan notifikasi adzan.' : 'Notifikasi adzan hanya ada di aplikasi FaMa (APK).') + '</p>' +
      '<section class="row" style="gap:10px"><a class="card" href="#/dzikir/pagi" style="flex:1;color:var(--ink);background:#FFF7E6;border-color:#F1DFB5">' + ic('sun', 24, '#9A6A00') + '<b style="display:block;margin-top:6px">Dzikir pagi</b><span class="muted" style="font-size:12px">' + (dzDay().pagiOk ? 'Sudah dibaca' : 'Belum dibaca') + '</span></a><a class="card" href="#/dzikir/petang" style="flex:1;color:var(--ink);background:var(--tint)">' + ic('moon', 24, '#54409F') + '<b style="display:block;margin-top:6px">Dzikir petang</b><span class="muted" style="font-size:12px">' + (dzDay().petangOk ? 'Sudah dibaca' : 'Belum dibaca') + '</span></a></section>' +
      '<a class="card row" href="#/hal/293" style="color:var(--ink);background:var(--sageT);border-color:#C9D9C6">' + ic('book', 22, '#3F5F45') + '<span style="flex:1"><b>Surah Al-Kahfi</b><br><span class="muted" style="font-size:12px">Disunnahkan dibaca malam dan hari Jumat</span></span></a>' +
      pengingatCard() +
      '<section class="card" style="text-align:center"><h2 style="font-size:18px">Arah kiblat</h2><p class="muted" style="font-size:13px;margin:4px 0 12px">' + Math.round(q) + '° dari utara, searah jarum jam</p>' +
      '<div style="position:relative;width:240px;height:240px;margin:0 auto">' +
      '<svg id="dial" aria-hidden="true" width="240" height="240" viewBox="0 0 240 240" style="position:absolute;inset:0;transition:transform .2s linear"><circle cx="120" cy="120" r="112" fill="#fff" stroke="#E4DDF2" stroke-width="3"/><text x="120" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#B3263E">U</text><text x="214" y="126" text-anchor="middle" font-size="13" fill="#6B6480">T</text><text x="120" y="222" text-anchor="middle" font-size="13" fill="#6B6480">S</text><text x="26" y="126" text-anchor="middle" font-size="13" fill="#6B6480">B</text>' +
      '<g transform="rotate(' + q.toFixed(1) + ' 120 120)"><path d="M120 34 L132 70 L120 62 L108 70 Z" fill="#6A55C2"/><rect x="108" y="16" width="24" height="18" rx="3" fill="#2A2240"/><rect x="108" y="20" width="24" height="3" fill="#CFAE62"/><line x1="120" y1="70" x2="120" y2="120" stroke="#6A55C2" stroke-width="4" stroke-linecap="round"/></g></svg>' +
      '<div style="position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:7px;background:#2A2240"></div></div>' +
      '<p id="cmsg" class="muted" role="status" style="font-size:13px;margin:12px 0">Letakkan HP mendatar, lalu ketuk mulai. Putar badan sampai Ka\'bah di atas.</p>' +
      '<button class="btn pur block" data-act="compass">' + ic('compass', 20, '#fff') + '<span>Mulai kompas</span></button></section>' +
      '<details class="card"><summary style="font-weight:600">Ganti lokasi</summary><div style="margin-top:10px"><label class="lbl" for="city">Pilih kota</label><select id="city">' + cityOpts + '</select><p id="locmsg" class="muted" role="status" style="font-size:13px"></p></div></details>' +
      '</div></div>' + nav('#/ibadah'));
    bindLoc();
    pvOn = null; bridgeOn.preview = function (pl) { pvState(pl && pl !== 'end' ? pl : null); };
    tick = setInterval(function () { var el = document.getElementById('cd'), nn = nextPrayer(); if (el && nn) el.textContent = countdown(nn); }, 30000);
    $app.querySelector('.screen').addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rem]');
      if (rm) { var rk = rm.dataset.rem; st.remind[rk] = !st.remind[rk]; save(); syncAdzan(); rm.setAttribute('aria-checked', st.remind[rk]); toast(st.remind[rk] ? 'Pengingat dinyalakan' : 'Pengingat dimatikan'); return; }
      var pv = e.target.closest('[data-pv]'); if (pv) { previewSound(pv.dataset.pv); return; }
      var sp = e.target.closest('[data-snd]');
      if (sp) { st.adzanSound = sp.dataset.snd; save(); syncAdzan(); document.querySelectorAll('.snd').forEach(function (r) { var on = r.querySelector('[data-snd]').dataset.snd === st.adzanSound; r.classList.toggle('on', on); r.querySelector('[data-snd]').setAttribute('aria-checked', on); }); toast('Suara adzan: ' + soundOf(st.adzanSound)[1]); return; }
      var b = e.target.closest('[data-adzan]');
      if (b) { var k = b.dataset.adzan; st.adzan[k] = !st.adzan[k]; save(); syncAdzan(); toast('Adzan ' + (st.adzan[k] ? 'dinyalakan' : 'dimatikan')); ibadah(); return; }
      var c = e.target.closest('[data-act="compass"]');
      if (c) {
        var label = c.querySelector('span'), msg = document.getElementById('cmsg');
        if (compassOn) { stopCompass(); label.textContent = 'Mulai kompas'; msg.textContent = 'Kompas berhenti.'; document.getElementById('dial').style.transform = ''; return; }
        var ok = startCompass(function (h) {
          var d = document.getElementById('dial'); if (!d) return;
          d.style.transform = 'rotate(' + (-h).toFixed(1) + 'deg)';
          var diff = Math.abs(((q - h) % 360 + 540) % 360 - 180);
          msg.textContent = diff < 5 ? 'Sudah menghadap kiblat.' : 'Putar ' + (((q - h) % 360 + 360) % 360 < 180 ? 'ke kanan' : 'ke kiri') + ' sekitar ' + Math.round(diff) + '°';
        });
        label.textContent = 'Hentikan kompas';
        if (!ok) msg.textContent = 'Sensor kompas tidak tersedia di HP ini.';
      }
    });
  }
  function bindLoc() {
    var msg = document.getElementById('locmsg');
    $app.querySelectorAll('[data-act="loc"]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (msg) msg.textContent = 'Mencari lokasi…'; toast('Mencari lokasi…');
        askLocation(function (ok, why) {
          if (ok) { toast('Lokasi diperbarui'); ibadah(); }
          else { var t = why === 'izin' ? 'Izin lokasi ditolak. Pilih kota di bawah.' : 'Lokasi belum ditemukan. Pastikan GPS menyala, atau pilih kota.'; if (msg) msg.textContent = t; toast(t); }
        });
      });
    });
    var sel = document.getElementById('city');
    if (sel) sel.addEventListener('change', function () { var c = CITIES[+sel.value]; if (!c) return; st.loc = { lat: c[1], lng: c[2], name: c[0], src: 'kota' }; save(); syncAdzan(); ibadah(); });
  }

  /* ---------- layar: mushaf per halaman (Mushaf Madinah) ---------- */
  /* ---------- layar: mushaf per halaman (15 baris Madinah) ---------- */
  var AR_DIG = '٠١٢٣٤٥٦٧٨٩';
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return AR_DIG[+d]; }); }
  function pageSurahs(pg) {
    var ss = [];
    pg.l.forEach(function (ln) { if (ln[0] === 'h') { if (ss.indexOf(ln[1]) < 0) ss.push(ln[1]); } else if (ln[0] !== 'b') ln.forEach(function (sg) { if (ss.indexOf(sg[0]) < 0) ss.push(sg[0]); }); });
    return ss;
  }
  /* Ganti halaman: halaman lama bergeser seperti lembar yang dibalik, halaman baru masuk dari sisi lain */
  var TURN = null, REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function turnTo(n, dir, fromX) {
    var mp = document.getElementById('mp');
    if (!mp || REDUCE) { location.replace('#/hal/' + n); return; }
    TURN = { dir: dir };
    mp.style.transition = 'transform .24s cubic-bezier(.4,0,.7,.2), opacity .24s ease, box-shadow .24s';
    mp.style.transform = 'translateX(' + (dir > 0 ? 70 : -70) + '%) rotateY(' + (dir > 0 ? -14 : 14) + 'deg)';
    mp.style.opacity = '0';
    if (navigator.vibrate) navigator.vibrate(8);
    setTimeout(function () { location.replace('#/hal/' + n); }, 200);
  }
  function halaman(p) {
    p = Math.max(1, Math.min(604, p));
    if (!TURN) loadingView('Membuka halaman ' + p + '…');
    getPage(p).then(function (pg) {
      var ss = pageSurahs(pg);
      return Promise.all([getIndex(), Promise.all(ss.map(getSurah))]).then(function (r) { return [pg, r[0], r[1]]; });
    }).then(function (res) {
      var pg = res[0], idx = res[1], sur = {}, tj = !!st.tajwidPage;
      res[2].forEach(function (s) { sur[s.n] = s; });
      st.lastPage = p; save();
      var words = {}; // kata per ayat, polos atau berwarna tajwid
      function wordsOf(s, a) {
        var k = s + ':' + a; if (words[k]) return words[k];
        var t = sur[s].ayat[a - 1];
        return (words[k] = tj ? TJ.wordsHTML(t).words : t.split(' ').map(esc));
      }
      var names = [], ayList = [], rulesSeen = {};
      pg.l.forEach(function (ln) { if (ln[0] !== 'h' && ln[0] !== 'b') ln.forEach(function (sg) { var nm = idx[sg[0] - 1][2]; if (names.indexOf(nm) < 0) names.push(nm); if (sg[3] > sg[2] && !ayList.some(function (x) { return x[0] === sg[0] && x[1] === sg[1]; })) ayList.push([sg[0], sg[1]]); }); });
      if (!names.length) names = ss.map(function (s) { return idx[s - 1][2]; });
      if (tj) ayList.forEach(function (x) { TJ.analyze(sur[x[0]].ayat[x[1] - 1]).rules.forEach(function (r) { rulesSeen[r.id] = r; }); });
      var center = p <= 2;
      var lines = pg.l.map(function (ln) {
        if (ln[0] === 'h') return '<div class="msh"><span class="ar">سُورَةُ ' + esc(idx[ln[1] - 1][1]) + '</span></div>';
        if (ln[0] === 'b') return '<div class="mbs ar">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>';
        var h = '';
        ln.forEach(function (sg) {
          var w = wordsOf(sg[0], sg[1]), at = ' data-s="' + sg[0] + '" data-a="' + sg[1] + '"';
          for (var i = sg[2]; i < sg[3]; i++) h += '<span class="wd"' + at + ' data-w="' + i + '">' + w[i] + '</span> ';
          if (sg[4]) h += '<span class="en"' + at + '>' + arNum(sg[1]) + '</span> ';
        });
        return '<div class="ml' + (center ? ' c' : '') + '">' + h + '</div> ';
      }).join('');
      var flow = st.pz > 1.001;
      var famSeen = {}; Object.keys(rulesSeen).forEach(function (k) { if (TJ.RULES[k].fam) famSeen[TJ.RULES[k].fam] = 1; });
      var legend = tj ? '<div class="tjleg" aria-label="Keterangan warna tajwid">' + Object.keys(TJ.FAM).filter(function (f) { return famSeen[f]; }).map(function (f) { return '<span><i style="background:' + TJ.COLORS[f] + '"></i>' + TJ.FAM[f] + '</span>'; }).join('') + '</div>' : '';
      view('<div class="screen" style="padding-bottom:100px">' +
        '<header class="topbar"><button class="iconbtn" style="background:var(--tint)" data-hback="#/surah" aria-label="Keluar dari mushaf">' + ic('back', 22) + '</button><div style="flex:1;min-width:0"><h1>' + esc(names.join(' · ')) + '</h1><div class="muted" style="font-size:12px">Halaman ' + p + ' · Juz ' + pg.j + '</div></div>' +
        '<a class="btn soft" style="height:44px;font-size:13px;padding:0 12px" href="#/mushaf/' + (ayList[0] ? ayList[0][0] : ss[0]) + '" data-rep="1">' + ic('list', 18) + 'Per ayat</a></header>' +
        '<div class="mtools"><button class="chip" data-act="tj" aria-pressed="' + tj + '">' + '<i class="tjdot" aria-hidden="true"></i>Tajwid</button>' +
        '<label class="pgsel"><span class="sr">Ke halaman</span><select id="pgsel">' + (function () { var o = ''; for (var i = 1; i <= 604; i++) o += '<option value="' + i + '"' + (i === p ? ' selected' : '') + '>Hal ' + i + '</option>'; return o; })() + '</select></label>' +
        '<div class="zoom"><button data-zoom="-1" aria-label="Perkecil huruf"' + (st.pz <= 1.001 ? ' disabled' : '') + '>A−</button><span id="zl">' + (flow ? Math.round(st.pz * 100) + '%' : '15 baris') + '</span><button data-zoom="1" aria-label="Perbesar huruf"' + (st.pz >= 1.999 ? ' disabled' : '') + '>A+</button></div></div>' +
        '<article class="mpage' + (flow ? ' flow' : '') + '" id="mp" aria-label="Mushaf halaman ' + p + '"><div class="mhd"><span>Juz ' + pg.j + '</span><span>' + esc(names.join(' · ')) + '</span></div><div class="mtext ar" id="mt">' + lines + '</div><div class="pnum">' + p + '</div></article>' +
        legend +
        '<p class="muted" style="text-align:center;font-size:12px;margin:10px 20px">Ketuk ayat untuk terjemahan, arti per kata, tafsir, dan tajwid. Geser kiri atau kanan untuk pindah halaman.</p></div>' +
        '<nav class="pager" aria-label="Pemutar murottal dan pindah halaman"><button class="iconbtn" data-pg="' + (p + 1) + '" aria-label="Halaman berikutnya"' + (p >= 604 ? ' disabled' : '') + '>' + ic('back', 22, '#F7F2EC') + '</button>' +
        '<button class="ppb" data-act="pp" aria-label="Putar">' + ic('play', 22, '#2A2240', true) + '</button>' +
        '<button class="psb" data-act="pstop" aria-label="Berhenti" disabled>' + ic('stop', 16, '#F7F2EC', true) + '</button>' +
        '<div class="pinfo" aria-live="polite"><b id="pnow">Putar halaman ini</b><span>' + esc(qariName()) + '</span></div>' +
        '<button class="iconbtn" data-pg="' + (p - 1) + '" aria-label="Halaman sebelumnya"' + (p <= 1 ? ' disabled' : '') + '>' + ic('back', 22, '#F7F2EC') + '</button></nav>');
      var root = document.querySelector('.screen'), pager = document.querySelector('.pager'), mp = document.getElementById('mp'), mt = document.getElementById('mt');
      pager.querySelectorAll('.iconbtn')[1].style.transform = 'scaleX(-1)';
      /* tampilan player: ayat yang dibaca diwarnai, kata yang sudah lewat lebih tegas */
      var hlKey = '', hlWords = [], hlCum = [];
      function hlClear() { root.querySelectorAll('.pl').forEach(function (x) { x.classList.remove('pl', 'dn'); }); hlKey = ''; hlWords = []; }
      function hlSet(it) {
        var k = it[0] + ':' + it[1]; if (k === hlKey) return;
        hlClear(); hlKey = k;
        var ns = root.querySelectorAll('[data-s="' + it[0] + '"][data-a="' + it[1] + '"]');
        ns.forEach(function (x) { x.classList.add('pl'); });
        hlWords = Array.prototype.filter.call(ns, function (x) { return x.classList.contains('wd'); });
        var tot = 0; hlCum = hlWords.map(function (x) { tot += Math.max(2, x.textContent.length); return tot; });
        hlCum = hlCum.map(function (c) { return c / (tot || 1); });
        if (hlWords[0]) { var r = hlWords[0].getBoundingClientRect(); if (r.top < 80 || r.bottom > innerHeight - 120) hlWords[0].scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      }
      function hlProgress() {
        if (!hlWords.length || !audio.duration) return;
        var f = audio.currentTime / audio.duration;
        hlWords.forEach(function (x, k) { x.classList.toggle('dn', (k ? hlCum[k - 1] : 0) < f); });
      }
      var raf = 0;
      function loop() { if (!document.body.contains(mp)) return; hlProgress(); if (MP.st === 'play') raf = requestAnimationFrame(loop); }
      MP.ui = function () {
        if (!document.body.contains(mp)) { MP.ui = null; return; }
        var ppb = pager.querySelector('.ppb'), psb = pager.querySelector('.psb'), now = document.getElementById('pnow');
        var on = MP.st !== 'idle' && MP.page === p, it = on ? mpCur() : null;
        ppb.innerHTML = MP.st === 'play' && on ? ic('pause', 22, '#2A2240', true) : ic('play', 22, '#2A2240', true);
        ppb.setAttribute('aria-label', MP.st === 'play' && on ? 'Jeda' : (MP.st === 'pause' && on ? 'Lanjutkan' : 'Putar'));
        ppb.classList.toggle('on', MP.st === 'play' && on);
        psb.disabled = !on;
        now.textContent = it ? 'QS ' + it[0] + ':' + it[1] + (MP.st === 'pause' ? ' · dijeda' : '') : 'Putar halaman ini';
        if (it) { hlSet(it); hlProgress(); } else hlClear();
        cancelAnimationFrame(raf); if (MP.st === 'play' && on) raf = requestAnimationFrame(loop);
      };
      if (MP.pending === p && MP.st === 'play') { MP.pending = 0; mpStart(p, ayList, 0); } else MP.ui();
      fitPage(mp, mt, flow);
      var onRs = function () { if (!document.body.contains(mt)) { window.removeEventListener('resize', onRs); return; } fitPage(mp, mt, st.pz > 1.001); };
      window.addEventListener('resize', onRs);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (document.body.contains(mt)) fitPage(mp, mt, st.pz > 1.001); });
      function goPage(n) { n = Math.max(1, Math.min(604, n)); if (n === p) return; if (MP.st !== 'idle') mpStop(); turnTo(n, n > p ? 1 : -1); }
      function mark(s, a) {
        root.querySelectorAll('.wd.on,.en.on').forEach(function (x) { x.classList.remove('on'); });
        if (s) root.querySelectorAll('[data-s="' + s + '"][data-a="' + a + '"]').forEach(function (x) { x.classList.add('on'); });
      }
      root.addEventListener('click', function (e) {
        var zb = e.target.closest('[data-zoom]');
        if (zb) { var Z = [1, 1.25, 1.4, 1.6, 1.8, 2], zi = Z.indexOf(st.pz); if (zi < 0) zi = 2; zi = Math.max(0, Math.min(Z.length - 1, zi + (+zb.dataset.zoom))); st.pz = Z[zi]; save(); halaman(p); return; }
        if (e.target.closest('[data-act="tj"]')) { st.tajwidPage = !st.tajwidPage; save(); halaman(p); return; }
        var a = e.target.closest('.wd,.en');
        if (a) { mark(a.dataset.s, a.dataset.a); openAyah(+a.dataset.s, +a.dataset.a, null, function () { mark(0, 0); }); }
      });
      pager.addEventListener('click', function (e) {
        var g = e.target.closest('[data-pg]'); if (g && !g.disabled) { goPage(+g.dataset.pg); return; }
        if (e.target.closest('[data-act="pp"]')) {
          if (MP.st === 'play') mpPause();
          else if (MP.st === 'pause' && MP.page === p) mpPlay();
          else if (ayList.length) { var sel = root.querySelector('.wd.on'); var si = 0; if (sel) ayList.forEach(function (x, k) { if (x[0] === +sel.dataset.s && x[1] === +sel.dataset.a) si = k; }); mpStart(p, ayList, si); }
          return;
        }
        if (e.target.closest('[data-act="pstop"]')) { mpStop(); return; }
      });
      document.getElementById('pgsel').addEventListener('change', function (e) { goPage(+e.target.value); });
      /* halaman mengikuti jari; dilepas melewati batas = pindah halaman */
      var sx = null, sy = null, drag = false, ddx = 0;
      mp.addEventListener('touchstart', function (e) { if (e.touches.length > 1) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; drag = false; ddx = 0; mp.style.transition = 'none'; }, { passive: true });
      mp.addEventListener('touchmove', function (e) {
        if (sx == null) return;
        var dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
        if (!drag) { if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.3) drag = true; else if (Math.abs(dy) > 12) { sx = null; return; } else return; }
        var edge = (dx > 0 && p >= 604) || (dx < 0 && p <= 1);
        ddx = edge ? dx * 0.25 : dx;
        var w = mp.offsetWidth || 360, k = Math.max(-1, Math.min(1, ddx / w));
        mp.style.transform = 'translateX(' + ddx.toFixed(1) + 'px) rotateY(' + (-k * 12).toFixed(2) + 'deg)';
        mp.style.boxShadow = '0 0 0 1px #EADFC6,' + (ddx > 0 ? -1 : 1) * 18 + 'px 10px 30px rgba(42,34,64,' + (Math.abs(k) * 0.25).toFixed(3) + ')';
      }, { passive: true });
      function snapBack() { mp.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1), box-shadow .28s'; mp.style.transform = ''; mp.style.boxShadow = ''; }
      mp.addEventListener('touchend', function () {
        if (sx == null) return; sx = null;
        if (!drag) return;
        var w = mp.offsetWidth || 360, n = p + (ddx > 0 ? 1 : -1);
        if (Math.abs(ddx) > w * 0.22 && n >= 1 && n <= 604) goPage(n); else snapBack();
      });
      mp.addEventListener('touchcancel', function () { if (drag) snapBack(); sx = null; });
      if (TURN) { var td = TURN.dir; TURN = null; mp.style.transition = 'none'; mp.style.transform = 'translateX(' + (td > 0 ? -38 : 38) + '%)'; mp.style.opacity = '0'; void mp.offsetWidth; mp.style.transition = 'transform .3s cubic-bezier(.2,.8,.2,1), opacity .25s ease'; mp.style.transform = ''; mp.style.opacity = ''; }
      [p + 1, p - 1].forEach(function (q) { if (q >= 1 && q <= 604) getPage(q).then(function (pg) { pageSurahs(pg).forEach(function (sn) { getSurah(sn); }); }).catch(function () {}); });
    }).catch(function (err) { console.error(err); errorView('Halaman mushaf gagal dimuat.'); });
  }
  /* Ukuran huruf dipaskan supaya baris terpanjang memenuhi lebar halaman */
  function fitPage(mp, mt, flow) {
    var lines = mt.querySelectorAll('.ml'); if (!lines.length) return;
    var avail = mt.clientWidth; if (!avail) return;
    mt.style.fontSize = '20px'; mp.classList.remove('flow'); mp.classList.add('measure');
    var max = 0, w = [];
    lines.forEach(function (l) { var x = l.scrollWidth; w.push(x); if (x > max) max = x; });
    mp.classList.remove('measure'); if (flow) mp.classList.add('flow');
    var fs = Math.max(14, Math.min(44, 20 * avail / (max * 1.02)));
    mt.style.fontSize = (flow ? fs * st.pz : fs).toFixed(2) + 'px';
    if (!flow) lines.forEach(function (l, i) { l.classList.toggle('short', w[i] < max * 0.72); });
  }

  /* ---------- lembar detail ayat ---------- */
  var sheetEl = null;
  var sheetClose = null;
  function closeSheet() { if (sheetEl) { sheetEl.remove(); sheetEl = null; document.removeEventListener('keydown', sheetKey); if (sheetClose) { var f = sheetClose; sheetClose = null; f(); } } }
  function sheetKey(e) { if (e.key === 'Escape') closeSheet(); }
  function openSheet(html) {
    closeSheet();
    sheetEl = document.createElement('div'); sheetEl.className = 'overlay';
    sheetEl.innerHTML = '<div class="sheet big" role="dialog" aria-modal="true"><div style="display:flex;justify-content:flex-end;margin-bottom:-8px"><button class="iconbtn" style="background:var(--tint)" data-close aria-label="Tutup">' + ic('close', 20) + '</button></div>' + html + '</div>';
    document.body.appendChild(sheetEl); document.addEventListener('keydown', sheetKey);
    sheetEl.addEventListener('click', function (e) { if (e.target === sheetEl || e.target.closest('[data-close]')) closeSheet(); });
  }
  function openReader(url, title) {
    if (window.FaMaNative && window.FaMaNative.openReader) { try { window.FaMaNative.openReader(url, title); return; } catch (e) { /* lanjut ke browser */ } }
    window.open(url, '_blank', 'noopener');
  }
  function openAyah(n, a, tab, onClose) {
    closeSheet(); sheetClose = onClose || null;
    getSurah(n).then(function (s) {
      var text = s.ayat[a - 1];
      sheetEl = document.createElement('div'); sheetEl.className = 'overlay';
      sheetEl.innerHTML = '<div class="sheet big" role="dialog" aria-modal="true" aria-labelledby="ayT"><div class="row" style="margin-bottom:8px"><h2 id="ayT" style="font-size:18px;flex:1">QS. ' + esc(s.latin) + ' : ' + a + '</h2><button class="iconbtn" style="background:var(--tint)" data-x="close" aria-label="Tutup">' + ic('close', 20) + '</button></div>' +
        '<p class="ar" id="ayTx" style="font-size:calc(var(--ar-size) + 2px);line-height:2.1;margin:0 0 10px;text-align:right">' + esc(text) + '</p>' +
        '<div role="tablist" class="tabs" aria-label="Isi ayat"><button role="tab" data-t="kata">Per kata</button><button role="tab" data-t="tr">Terjemahan</button><button role="tab" data-t="tafsir">Tafsir</button><button role="tab" data-t="tajwid">Tajwid</button></div>' +
        '<div id="tabc" role="tabpanel" style="margin-top:12px;font-size:15px;line-height:1.6"></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px"><button class="btn soft" data-x="play">' + ic('play', 18, '#54409F', true) + 'Putar ayat</button><a class="btn rose" href="#/setor/' + n + '?dari=' + a + '">' + ic('mic', 18, '#2A2240') + 'Setor ayat ini</a></div></div>';
      document.body.appendChild(sheetEl); document.addEventListener('keydown', sheetKey);
      var tc = sheetEl.querySelector('#tabc');
      function show(t) {
        sheetEl.querySelectorAll('[role="tab"]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.t === t ? 'true' : 'false'); });
        sheetEl.querySelector('#ayTx').innerHTML = esc(text);
        if (t === 'tr') tc.innerHTML = '<p style="margin:0">' + esc(s.id[a - 1]) + '</p><p class="muted" style="font-size:12px">Terjemah Kementerian Agama RI</p>';
        else if (t === 'kata') {
          tc.innerHTML = '<div class="loading" style="padding:16px"><span class="spin"></span></div>';
          getKata(n).then(function (k) {
            var w = k[a - 1] || [];
            tc.innerHTML = w.length ? '<div class="kata">' + w.map(function (x) { return '<div class="kw"><span class="ar">' + esc(x[0]) + '</span><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div><p class="muted" style="font-size:12px">Terjemah per kata dari quran.com. Dibaca dari kanan ke kiri.</p>' : '<p class="muted">Arti per kata belum tersedia untuk ayat ini.</p>';
          }).catch(function () { tc.innerHTML = '<p class="muted">Arti per kata gagal dimuat.</p>'; });
        } else if (t === 'tajwid') {
          var r = TJ.toHTML(text);
          sheetEl.querySelector('#ayTx').innerHTML = r.html;
          var seen = {}; r.rules.forEach(function (x) { seen[x.id] = 1; });
          tc.innerHTML = (r.rules.length ? '<ul class="tjlist">' + r.rules.map(function (x) { return '<li><i style="background:' + x.color + '"></i><span><b style="color:' + x.color + '">' + x.name + '</b><br>' + x.info + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">Tidak ada hukum bacaan yang ditandai di ayat ini.</p>') +
            '<details class="tjall"><summary>Arti setiap warna</summary><div class="tjleg" style="padding:10px 0 0">' + Object.keys(TJ.FAM).map(function (f) { return '<span><i style="background:' + TJ.COLORS[f] + '"></i>' + TJ.FAM[f] + '</span>'; }).join('') + '</div></details>' +
            '<p class="muted" style="font-size:12px;margin-top:10px">Warna ditandai otomatis. Tetap cek bacaan ke ustadz atau ustadzah.</p>';
        } else {
          var ik = 'https://daaralatsarindonesia.com/tafsir-' + ('00' + n).slice(-3) + '-' + ('00' + a).slice(-3);
          tc.innerHTML = '<button class="tafbtn" data-ik="' + ik + '"><span class="tafic">' + ic('book', 22, '#F7F2EC') + '</span><span style="flex:1;text-align:left"><b>Tafsir Ibnu Katsir</b><br><span style="font-size:12.5px;color:var(--ink2)">Bahasa Indonesia, QS. ' + esc(s.latin) + ' : ' + a + ' · perlu internet</span></span>' + ic('back', 18, '#54409F') + '</button>' +
            '<div class="loading" style="padding:16px"><span class="spin"></span></div>';
          getTafsir(n).then(function (tf) {
            var body = esc(tf[a - 1] || '').split(/\n+/).map(function (pp) { return '<p style="margin:0 0 10px">' + pp + '</p>'; }).join('');
            var ld = tc.querySelector('.loading'); if (!ld) return;
            ld.outerHTML = '<b style="font-size:13px;color:var(--ink2);display:block;margin-top:14px">Tafsir ringkas Kemenag RI (tanpa internet)</b><div style="max-height:38vh;overflow:auto;margin-top:6px">' + body + '</div>';
          }).catch(function () { var ld = tc.querySelector('.loading'); if (ld) ld.outerHTML = '<p class="muted">Tafsir Kemenag gagal dimuat.</p>'; });
        }
      }
      sheetEl.addEventListener('click', function (e) {
        var b = e.target.closest('[data-t]'); if (b) { show(b.dataset.t); return; }
        var ikb = e.target.closest('[data-ik]'); if (ikb) { openReader(ikb.dataset.ik, 'Tafsir Ibnu Katsir · ' + s.latin + ' ' + a); return; }
        var x = e.target.closest('[data-x]');
        if (e.target === sheetEl || (x && x.dataset.x === 'close')) { closeSheet(); return; }
        if (x && x.dataset.x === 'play') playAyat(n, [a], 0, 1);
        if (e.target.closest('a[href^="#/setor"]')) closeSheet();
      });
      show(tab || 'tr');
      sheetEl.querySelector('[data-x="close"]').focus();
    });
  }

  /* ---------- layar: pusat setor ---------- */
  function setorHub() {
    var due = dueList(), dueKeys = Object.keys(due), dueN = dueKeys.reduce(function (n, s) { return n + due[s].length; }, 0);
    getIndex().then(function (idx) {
      view('<div class="screen"><header class="topbar" style="padding-left:20px"><h1 style="font-size:24px;font-weight:800">Setor hafalan</h1></header>' +
        '<section class="pad"><div class="rise" style="background:var(--lav);border-radius:28px;padding:18px;display:flex;align-items:flex-end;gap:12px;overflow:hidden"><div style="flex:1;padding-bottom:6px"><b style="font-size:18px">Siap setor?</b><p style="margin:6px 0 14px;font-size:14px;color:var(--ink2);line-height:1.45">Baca tanpa melihat mushaf. Ma akan mendengarkan dan menandai setiap kata.</p>' +
        (st.last ? '<a class="btn ink" style="height:48px;font-size:15px" href="#/setor/' + st.last.s + '">' + ic('mic', 18, '#F7F2EC') + 'Lanjut ' + esc(st.last.latin) + '</a>' : '<a class="btn ink" style="height:48px;font-size:15px" href="#/surah?setor=1">' + ic('mic', 18, '#F7F2EC') + 'Pilih surah</a>') +
        '</div>' + char('ma', 'berdiri', 170, 'Ma siap mendengarkan') + '</div></section>' +
        '<div class="pad" style="margin-top:16px;display:flex;flex-direction:column;gap:10px">' +
        '<a class="item" href="#/surah?setor=1"><span class="num" style="background:var(--roseT)">' + ic('list', 18, '#8C4A52') + '</span><span style="flex:1"><b>Pilih surah lain</b><br><span class="muted" style="font-size:12px">Daftar 114 surah</span></span></a>' +
        '<a class="item" href="#/koleksi"><span class="num" style="background:var(--sageT)">' + ic('grid', 18, '#3F5F45') + '</span><span style="flex:1"><b>Koleksi hafalan</b><br><span class="muted" style="font-size:12px">' + lancarCount() + ' ayat lancar · ' + st.stars + ' bintang</span></span></a>' +
        '</div><div class="pad" style="margin-top:18px"><h2 style="font-size:16px;margin-bottom:10px">Perlu diulang hari ini' + (dueN ? ' (' + dueN + ' ayat)' : '') + '</h2>' +
        (dueKeys.length ? '<div class="list">' + dueKeys.map(function (k) { var r = idx[k - 1]; return '<button class="item" data-due="' + k + '" style="text-align:left;font:inherit"><span class="num" style="background:var(--roseT)">' + due[k].length + '</span><span style="flex:1"><b>' + esc(r[2]) + '</b><br><span class="muted" style="font-size:12px">Ayat ' + due[k].join(', ') + '</span></span>' + ic('mic', 20, '#6A55C2') + '</button>'; }).join('') + '</div>'
          : '<div class="card muted" style="font-size:14px">Belum ada yang perlu diulang. Ayat yang kurang lancar akan muncul di sini.</div>') +
        '</div></div>' + nav('#/setor'));
      $app.querySelectorAll('[data-due]').forEach(function (b) { b.addEventListener('click', function () { var k = +b.dataset.due; getSurah(k).then(function (d) { startSession(d, due[k]); }); }); });
    }).catch(function () { errorView('Gagal memuat.'); });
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
      case 'hal': halaman(+p[1] || 1); break;
      case 'setor': if (p[1]) setorSetup(+p[1], q); else setorHub(); break;
      case 'ibadah': ibadah(); break;
      case 'dzikir': dzikir(p[1]); break;
      case 'tuhfah': tuhfah(); break;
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
    var vb = e.target.closest('[data-act="vid"]');
    if (vb) { var v = document.getElementById('intro'); if (v.paused) { v.play(); vb.innerHTML = ic('pause', 18, '#2A2240', true); vb.setAttribute('aria-label', 'Jeda video'); } else { v.pause(); vb.innerHTML = ic('play', 18, '#2A2240', true); vb.setAttribute('aria-label', 'Putar video'); } }
  });
  /* Tombol kembali: keluar dari layar, bukan mundur halaman demi halaman */
  function goBack(fb) { if (history.length > 1) history.back(); else location.hash = fb || '#/'; }
  document.addEventListener('click', function (e) {
    var hb = e.target.closest('[data-hback]'); if (hb) { e.preventDefault(); goBack(hb.dataset.hback); return; }
    var rp = e.target.closest('a[data-rep]'); if (rp) { e.preventDefault(); location.replace(rp.getAttribute('href')); }
  });
  window.FaMaBack = function () {
    if (sheetEl) { closeSheet(); return true; }
    var ov = document.querySelector('.overlay'); if (ov) { ov.remove(); return true; }
    return false;
  };
  window.FaMaBridge = { event: function (type, payload) { if (bridgeOn[type]) bridgeOn[type](payload); } };
  window.addEventListener('hashchange', route);
  route();
  /* layar pembuka: minimal 1,6 detik supaya animasinya terlihat, lalu memudar */
  (function () {
    var sp = document.getElementById('splash'); if (!sp) return;
    if (window.FaMaChar) FaMaChar.preload();
    var t0 = window.performance ? performance.now() : 0, wait = Math.max(0, 1600 - t0);
    setTimeout(function () { sp.classList.add('out'); setTimeout(function () { sp.remove(); }, 500); }, wait);
  })();
  setTimeout(syncAdzan, 1500);

  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.FaMaNative) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* tidak wajib */ });
  }
})();
