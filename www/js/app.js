/* FaMa Qur'an v1: aplikasi setor hafalan dengan suara untuk anak. */
(function () {
  'use strict';
  var $app = document.getElementById('app');
  var audio = document.getElementById('audio');
  var M = window.FaMaMatch, S = window.FaMaSpeech;

  /* ---------- penyimpanan di HP ---------- */
  var KEY = 'fama.v1';
  var DEF = { name: '', target: 5, qari: 'Husary_Muallim_128kbps', arSize: 28, onboarded: false, ayah: {}, days: {}, stars: 0, last: null, showTr: true, loc: null, adzan: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true }, lastPage: 1, pz: 1, adzanSound: 'madinah', remind: { pagi: true, petang: true, kahfi: true }, dz: {}, pageZoom: 1 };
  var st = load();
  if (!st.m15) { st.pz = 1; st.m15 = 1; try { localStorage.setItem("fama.v1", JSON.stringify(st)); } catch (e) { /* abaikan */ } }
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
    ['Ayman_Sowaid_64kbps', 'Syaikh Ayman Suwaid'],
    ['Ghamadi_40kbps', "Syaikh Sa'ad Al-Ghamidi"],
    ['Abdul_Basit_Murattal_192kbps', 'Syaikh Abdul Basith Abdus Samad'],
    ['oosi', 'Syaikh Abdulrahman Al-Ossi']
  ];
  /* qari yang rekamannya satu file per surah (mp3quran.net); batas tiap ayat dari data waktu ayat */
  var QSURAH = { oosi: { server: 'https://cdn.mp3quran.net/audio/abdulrahman-oosi/r1/', read: 225 } };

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
  var qcCache = {};
  function getQC(n) { return n in qcCache ? Promise.resolve(qcCache[n]) : getJSON('data/qc/' + n + '.json').then(function (d) { return (qcCache[n] = d); }, function () { return (qcCache[n] = null); }); }
  function qcTJ(n, a) { var d = qcCache[n]; return d && d.tj && d.tj[a - 1] ? { spans: d.tj[a - 1], codes: d.codes } : null; }
  function qcLatin(n, a) { var d = qcCache[n], v = d && d.lt ? d.lt[a - 1] : null; return v == null ? '' : (typeof v === 'string' ? v : v.filter(Boolean).join(' ')); }
  function qcLatinWords(n, a) { var d = qcCache[n], v = d && d.lt ? d.lt[a - 1] : null; return v && typeof v !== 'string' ? v.filter(Boolean) : null; }
  function getSurah(n) { return cache[n] ? Promise.resolve(cache[n]) : getJSON('data/surah/' + n + '.json').then(function (d) { cache[n] = d; return d; }); }

  /* ---------- bantuan tampilan ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var IC = {
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4Z"/>',
    book: '<path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5ZM12 6v14"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    scroll: '<path d="M8 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8"/><path d="M8 4a2 2 0 0 0-2 2v12a2 2 0 0 1-2 2h12"/><path d="M11 9h6M11 13h6"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 19h14"/>',
    vol: '<path d="M4 10v4h4l5 4V6L8 10Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
    mute: '<path d="M4 10v4h4l5 4V6L8 10Z"/><path d="m17 9 5 6M22 9l-5 6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    heart: '<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z"/>',
    flame: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 2 1.5 3 2.5 3-1-3 0-6 0-8Z"/>',
    puzzle: '<path d="M9 4h3a2 2 0 1 1 4 0h3v5a2 2 0 1 1 0 4v6h-5a2 2 0 1 0-4 0H5v-6a2 2 0 1 0 0-4V4h4Z"/>',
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
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', game: '<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="15.5" cy="11.5" r=".6"/><circle cx="17.5" cy="13.5" r=".6"/>', grid4: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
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
  /* gelombang suara diam di kartu Setor suara: pita meliuk sage (Fa), lavender, mawar (Ma), ungu tua; sama dengan gelombang di layar Setor */
  var WAVE_MINI = '<svg class="hswave" aria-hidden="true" width="160" height="34" viewBox="0 0 160 34"><path d="M0.0 16.3 L4.0 16.3 L8.0 16.5 L12.0 16.8 L16.0 17.5 L20.0 18.4 L24.0 19.7 L28.0 21.3 L32.0 23.0 L36.0 24.6 L40.0 25.8 L44.0 26.3 L48.0 25.8 L52.0 24.5 L56.0 22.3 L60.0 19.5 L64.0 16.4 L68.0 13.3 L72.0 10.4 L76.0 7.9 L80.0 6.0 L84.0 4.8 L88.0 4.4 L92.0 4.8 L96.0 6.0 L100.0 7.9 L104.0 10.4 L108.0 13.3 L112.0 16.2 L116.0 18.7 L120.0 20.6 L124.0 21.8 L128.0 22.2 L132.0 21.9 L136.0 21.3 L140.0 20.4 L144.0 19.5 L148.0 18.7 L152.0 18.0 L156.0 17.5 L160.0 17.2 L160.0 16.5 L156.0 16.4 L152.0 16.5 L148.0 16.6 L144.0 16.9 L140.0 17.3 L136.0 18.0 L132.0 19.0 L128.0 20.1 L124.0 21.2 L120.0 22.2 L116.0 22.9 L112.0 23.1 L108.0 22.7 L104.0 21.7 L100.0 20.3 L96.0 18.6 L92.0 16.7 L88.0 14.9 L84.0 13.1 L80.0 11.6 L76.0 10.5 L72.0 9.7 L68.0 9.4 L64.0 9.7 L60.0 10.4 L56.0 11.6 L52.0 13.1 L48.0 14.8 L44.0 16.5 L40.0 17.8 L36.0 18.8 L32.0 19.4 L28.0 19.5 L24.0 19.4 L20.0 19.0 L16.0 18.6 L12.0 18.2 L8.0 17.8 L4.0 17.5 L0.0 17.3Z" fill="rgba(111,174,122,.2)"/><path d="M0.0 16.3 L4.0 16.3 L8.0 16.5 L12.0 16.8 L16.0 17.5 L20.0 18.4 L24.0 19.7 L28.0 21.3 L32.0 23.0 L36.0 24.6 L40.0 25.8 L44.0 26.3 L48.0 25.8 L52.0 24.5 L56.0 22.3 L60.0 19.5 L64.0 16.4 L68.0 13.3 L72.0 10.4 L76.0 7.9 L80.0 6.0 L84.0 4.8 L88.0 4.4 L92.0 4.8 L96.0 6.0 L100.0 7.9 L104.0 10.4 L108.0 13.3 L112.0 16.2 L116.0 18.7 L120.0 20.6 L124.0 21.8 L128.0 22.2 L132.0 21.9 L136.0 21.3 L140.0 20.4 L144.0 19.5 L148.0 18.7 L152.0 18.0 L156.0 17.5 L160.0 17.2" fill="none" stroke="rgba(111,174,122,.18)" stroke-width="4" stroke-linecap="round"/><path d="M0.0 16.3 L4.0 16.3 L8.0 16.5 L12.0 16.8 L16.0 17.5 L20.0 18.4 L24.0 19.7 L28.0 21.3 L32.0 23.0 L36.0 24.6 L40.0 25.8 L44.0 26.3 L48.0 25.8 L52.0 24.5 L56.0 22.3 L60.0 19.5 L64.0 16.4 L68.0 13.3 L72.0 10.4 L76.0 7.9 L80.0 6.0 L84.0 4.8 L88.0 4.4 L92.0 4.8 L96.0 6.0 L100.0 7.9 L104.0 10.4 L108.0 13.3 L112.0 16.2 L116.0 18.7 L120.0 20.6 L124.0 21.8 L128.0 22.2 L132.0 21.9 L136.0 21.3 L140.0 20.4 L144.0 19.5 L148.0 18.7 L152.0 18.0 L156.0 17.5 L160.0 17.2" fill="none" stroke="rgb(111,174,122)" stroke-width="1.4" stroke-linecap="round"/><path d="M0.0 17.8 L4.0 17.9 L8.0 17.9 L12.0 17.6 L16.0 17.0 L20.0 16.0 L24.0 14.6 L28.0 13.0 L32.0 11.6 L36.0 10.7 L40.0 10.9 L44.0 12.3 L48.0 14.8 L52.0 18.2 L56.0 21.7 L60.0 24.8 L64.0 26.8 L68.0 27.6 L72.0 27.0 L76.0 25.0 L80.0 22.0 L84.0 18.4 L88.0 14.6 L92.0 11.1 L96.0 8.4 L100.0 7.0 L104.0 6.9 L108.0 8.3 L112.0 10.8 L116.0 13.9 L120.0 16.9 L124.0 19.2 L128.0 20.5 L132.0 20.9 L136.0 20.6 L140.0 19.8 L144.0 18.9 L148.0 18.0 L152.0 17.4 L156.0 16.9 L160.0 16.6 L160.0 16.5 L156.0 16.4 L152.0 16.3 L148.0 16.3 L144.0 16.6 L140.0 17.1 L136.0 17.9 L132.0 18.9 L128.0 20.0 L124.0 20.9 L120.0 21.3 L116.0 21.0 L112.0 19.9 L108.0 18.1 L104.0 16.0 L100.0 13.9 L96.0 12.1 L92.0 11.0 L88.0 10.6 L84.0 11.1 L80.0 12.4 L76.0 14.2 L72.0 16.4 L68.0 18.7 L64.0 20.8 L60.0 22.2 L56.0 22.9 L52.0 22.8 L48.0 21.8 L44.0 20.2 L40.0 18.5 L36.0 16.9 L32.0 15.8 L28.0 15.2 L24.0 15.1 L20.0 15.3 L16.0 15.7 L12.0 16.1 L8.0 16.5 L4.0 16.9 L0.0 17.1Z" fill="rgba(143,120,218,.2)"/><path d="M0.0 17.8 L4.0 17.9 L8.0 17.9 L12.0 17.6 L16.0 17.0 L20.0 16.0 L24.0 14.6 L28.0 13.0 L32.0 11.6 L36.0 10.7 L40.0 10.9 L44.0 12.3 L48.0 14.8 L52.0 18.2 L56.0 21.7 L60.0 24.8 L64.0 26.8 L68.0 27.6 L72.0 27.0 L76.0 25.0 L80.0 22.0 L84.0 18.4 L88.0 14.6 L92.0 11.1 L96.0 8.4 L100.0 7.0 L104.0 6.9 L108.0 8.3 L112.0 10.8 L116.0 13.9 L120.0 16.9 L124.0 19.2 L128.0 20.5 L132.0 20.9 L136.0 20.6 L140.0 19.8 L144.0 18.9 L148.0 18.0 L152.0 17.4 L156.0 16.9 L160.0 16.6" fill="none" stroke="rgba(143,120,218,.18)" stroke-width="4" stroke-linecap="round"/><path d="M0.0 17.8 L4.0 17.9 L8.0 17.9 L12.0 17.6 L16.0 17.0 L20.0 16.0 L24.0 14.6 L28.0 13.0 L32.0 11.6 L36.0 10.7 L40.0 10.9 L44.0 12.3 L48.0 14.8 L52.0 18.2 L56.0 21.7 L60.0 24.8 L64.0 26.8 L68.0 27.6 L72.0 27.0 L76.0 25.0 L80.0 22.0 L84.0 18.4 L88.0 14.6 L92.0 11.1 L96.0 8.4 L100.0 7.0 L104.0 6.9 L108.0 8.3 L112.0 10.8 L116.0 13.9 L120.0 16.9 L124.0 19.2 L128.0 20.5 L132.0 20.9 L136.0 20.6 L140.0 19.8 L144.0 18.9 L148.0 18.0 L152.0 17.4 L156.0 16.9 L160.0 16.6" fill="none" stroke="rgb(143,120,218)" stroke-width="1.4" stroke-linecap="round"/><path d="M0.0 17.1 L4.0 16.9 L8.0 16.5 L12.0 16.0 L16.0 15.3 L20.0 14.6 L24.0 13.8 L28.0 13.3 L32.0 13.2 L36.0 13.8 L40.0 15.0 L44.0 16.9 L48.0 19.3 L52.0 21.7 L56.0 23.8 L60.0 25.4 L64.0 26.2 L68.0 26.1 L72.0 25.1 L76.0 23.5 L80.0 21.2 L84.0 18.6 L88.0 15.8 L92.0 13.1 L96.0 10.9 L100.0 9.2 L104.0 8.4 L108.0 8.5 L112.0 9.5 L116.0 11.2 L120.0 13.2 L124.0 15.2 L128.0 16.9 L132.0 18.1 L136.0 18.7 L140.0 18.9 L144.0 18.8 L148.0 18.5 L152.0 18.2 L156.0 17.8 L160.0 17.5 L160.0 16.8 L156.0 16.9 L152.0 17.1 L148.0 17.3 L144.0 17.7 L140.0 18.2 L136.0 18.8 L132.0 19.4 L128.0 19.7 L124.0 19.8 L120.0 19.4 L116.0 18.6 L112.0 17.4 L108.0 15.9 L104.0 14.4 L100.0 13.0 L96.0 12.0 L92.0 11.5 L88.0 11.5 L84.0 11.9 L80.0 12.9 L76.0 14.2 L72.0 15.7 L68.0 17.3 L64.0 19.0 L60.0 20.3 L56.0 21.3 L52.0 21.8 L48.0 21.8 L44.0 21.2 L40.0 20.3 L36.0 19.2 L32.0 18.1 L28.0 17.2 L24.0 16.6 L20.0 16.3 L16.0 16.2 L12.0 16.2 L8.0 16.3 L4.0 16.5 L0.0 16.6Z" fill="rgba(223,138,156,.2)"/><path d="M0.0 17.1 L4.0 16.9 L8.0 16.5 L12.0 16.0 L16.0 15.3 L20.0 14.6 L24.0 13.8 L28.0 13.3 L32.0 13.2 L36.0 13.8 L40.0 15.0 L44.0 16.9 L48.0 19.3 L52.0 21.7 L56.0 23.8 L60.0 25.4 L64.0 26.2 L68.0 26.1 L72.0 25.1 L76.0 23.5 L80.0 21.2 L84.0 18.6 L88.0 15.8 L92.0 13.1 L96.0 10.9 L100.0 9.2 L104.0 8.4 L108.0 8.5 L112.0 9.5 L116.0 11.2 L120.0 13.2 L124.0 15.2 L128.0 16.9 L132.0 18.1 L136.0 18.7 L140.0 18.9 L144.0 18.8 L148.0 18.5 L152.0 18.2 L156.0 17.8 L160.0 17.5" fill="none" stroke="rgba(223,138,156,.18)" stroke-width="4" stroke-linecap="round"/><path d="M0.0 17.1 L4.0 16.9 L8.0 16.5 L12.0 16.0 L16.0 15.3 L20.0 14.6 L24.0 13.8 L28.0 13.3 L32.0 13.2 L36.0 13.8 L40.0 15.0 L44.0 16.9 L48.0 19.3 L52.0 21.7 L56.0 23.8 L60.0 25.4 L64.0 26.2 L68.0 26.1 L72.0 25.1 L76.0 23.5 L80.0 21.2 L84.0 18.6 L88.0 15.8 L92.0 13.1 L96.0 10.9 L100.0 9.2 L104.0 8.4 L108.0 8.5 L112.0 9.5 L116.0 11.2 L120.0 13.2 L124.0 15.2 L128.0 16.9 L132.0 18.1 L136.0 18.7 L140.0 18.9 L144.0 18.8 L148.0 18.5 L152.0 18.2 L156.0 17.8 L160.0 17.5" fill="none" stroke="rgb(223,138,156)" stroke-width="1.4" stroke-linecap="round"/><path d="M0.0 16.7 L4.0 16.9 L8.0 17.3 L12.0 17.8 L16.0 18.5 L20.0 19.0 L24.0 19.2 L28.0 18.8 L32.0 17.6 L36.0 15.8 L40.0 13.7 L44.0 11.8 L48.0 10.7 L52.0 11.0 L56.0 12.7 L60.0 15.4 L64.0 18.5 L68.0 21.4 L72.0 23.5 L76.0 24.3 L80.0 23.7 L84.0 21.9 L88.0 19.1 L92.0 15.9 L96.0 13.0 L100.0 10.9 L104.0 10.1 L108.0 10.7 L112.0 12.5 L116.0 15.0 L120.0 17.4 L124.0 19.2 L128.0 20.1 L132.0 20.0 L136.0 19.4 L140.0 18.5 L144.0 17.6 L148.0 17.0 L152.0 16.6 L156.0 16.4 L160.0 16.5 L160.0 16.8 L156.0 16.7 L152.0 16.5 L148.0 16.3 L144.0 16.3 L140.0 16.5 L136.0 17.0 L132.0 17.8 L128.0 18.7 L124.0 19.6 L120.0 20.0 L116.0 19.8 L112.0 18.8 L108.0 17.3 L104.0 15.5 L100.0 13.9 L96.0 12.9 L92.0 12.7 L88.0 13.3 L84.0 14.6 L80.0 16.4 L76.0 18.4 L72.0 20.0 L68.0 21.1 L64.0 21.3 L60.0 20.8 L56.0 19.5 L52.0 17.8 L48.0 16.1 L44.0 14.8 L40.0 14.2 L36.0 14.3 L32.0 15.0 L28.0 15.8 L24.0 16.6 L20.0 17.2 L16.0 17.5 L12.0 17.6 L8.0 17.6 L4.0 17.4 L0.0 17.2Z" fill="rgba(106,85,194,.2)"/><path d="M0.0 16.7 L4.0 16.9 L8.0 17.3 L12.0 17.8 L16.0 18.5 L20.0 19.0 L24.0 19.2 L28.0 18.8 L32.0 17.6 L36.0 15.8 L40.0 13.7 L44.0 11.8 L48.0 10.7 L52.0 11.0 L56.0 12.7 L60.0 15.4 L64.0 18.5 L68.0 21.4 L72.0 23.5 L76.0 24.3 L80.0 23.7 L84.0 21.9 L88.0 19.1 L92.0 15.9 L96.0 13.0 L100.0 10.9 L104.0 10.1 L108.0 10.7 L112.0 12.5 L116.0 15.0 L120.0 17.4 L124.0 19.2 L128.0 20.1 L132.0 20.0 L136.0 19.4 L140.0 18.5 L144.0 17.6 L148.0 17.0 L152.0 16.6 L156.0 16.4 L160.0 16.5" fill="none" stroke="rgba(106,85,194,.18)" stroke-width="4" stroke-linecap="round"/><path d="M0.0 16.7 L4.0 16.9 L8.0 17.3 L12.0 17.8 L16.0 18.5 L20.0 19.0 L24.0 19.2 L28.0 18.8 L32.0 17.6 L36.0 15.8 L40.0 13.7 L44.0 11.8 L48.0 10.7 L52.0 11.0 L56.0 12.7 L60.0 15.4 L64.0 18.5 L68.0 21.4 L72.0 23.5 L76.0 24.3 L80.0 23.7 L84.0 21.9 L88.0 19.1 L92.0 15.9 L96.0 13.0 L100.0 10.9 L104.0 10.1 L108.0 10.7 L112.0 12.5 L116.0 15.0 L120.0 17.4 L124.0 19.2 L128.0 20.1 L132.0 20.0 L136.0 19.4 L140.0 18.5 L144.0 17.6 L148.0 17.0 L152.0 16.6 L156.0 16.4 L160.0 16.5" fill="none" stroke="rgb(106,85,194)" stroke-width="1.4" stroke-linecap="round"/></svg>';
  /* Gelombang suara Setor: pita-pita cahaya yang meliuk, tingginya mengikuti kerasnya suara anak.
     Android memberi level suara (rmsdB) kira-kira 25 kali per detik; gambar dihaluskan 60 kali per detik
     (naik cepat, turun pelan) supaya geraknya mulus. Saat diam, pita merapat jadi garis tipis yang tenang.
     Warna: sage (Fa), lavender, mawar (Ma), dan ungu tua FaMa. Tanpa shadowBlur supaya ringan di HP murah. */
  var VW = (function () {
    var cv = null, ctx = null, box = null, raf = 0, phase = 'idle', t0 = 0, loud = 0, loudT = 0, lastLv = 0, W = 0, H = 0, vis = 0, tt = 0, lastNow = 0;
    // [warna, frekuensi, kecepatan, tinggi relatif, geser fase]
    var R = [['111,174,122', 1.6, 1.1, 0.95, 0.0], ['143,120,218', 2.3, 1.5, 0.8, 1.7], ['223,138,156', 1.9, 1.3, 0.7, 3.4], ['106,85,194', 2.8, 1.8, 0.55, 5.1]];
    function reduce() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
    function size() { if (!cv) return; var d = Math.min(window.devicePixelRatio || 1, 2), r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); }
    window.addEventListener('resize', size);
    // ujung kiri dan kanan meruncing, tengah paling tinggi
    function env(u) { var x = u * 4 - 2; return Math.pow(4 / (4 + Math.pow(x, 4)), 1.6); }
    function frame(now) {
      if (!cv || !cv.isConnected) { raf = 0; cv = null; return; }
      if (phase === 'idle') { ctx.clearRect(0, 0, W, H); raf = 0; if (box) box.classList.remove('on'); return; }
      raf = requestAnimationFrame(frame);
      var dtf = Math.min(50, now - (lastNow || now)); lastNow = now;
      var dt = now - t0, rm = reduce();
      if (now - lastLv > 160) loudT *= 0.9;
      var want = phase === 'listen' || phase === 'open' ? loudT : 0;
      loud += (want - loud) * (want > loud ? 0.3 : 0.08);
      var visT = phase === 'close' ? 0 : 1; vis += (visT - vis) * (rm ? 1 : 0.12);
      if (phase === 'open' && dt > 400) { phase = 'listen'; t0 = now; }
      if (phase === 'close' && dt > 600) { phase = 'idle'; }
      tt += dtf / 1000 * (rm ? 0 : 0.8 + loud * 2.2);   // makin keras suara, pita bergerak makin lincah
      ctx.clearRect(0, 0, W, H);
      var cy = H / 2, amp = (H / 2 - 4) * (0.1 + 0.9 * loud) * vis, steps = 64;
      for (var r = 0; r < R.length; r++) {
        var c = R[r], top = [], bot = [];
        for (var i = 0; i <= steps; i++) {
          var u = i / steps, e = env(u), x = u * W, ph = u * Math.PI * 2 * c[1] + tt * c[2] * 3 + c[4];
          var y1 = Math.sin(ph) * amp * c[3] * e, y2 = Math.sin(ph + 1.3) * amp * c[3] * e * 0.6;
          top.push(x, cy - y1); bot.push(x, cy - y2);
        }
        ctx.beginPath(); ctx.moveTo(top[0], top[1]);
        for (i = 2; i < top.length; i += 2) ctx.lineTo(top[i], top[i + 1]);
        for (i = bot.length - 2; i >= 0; i -= 2) ctx.lineTo(bot[i], bot[i + 1]);
        ctx.closePath(); ctx.fillStyle = 'rgba(' + c[0] + ',' + (0.2 * vis).toFixed(3) + ')'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(top[0], top[1]);
        for (i = 2; i < top.length; i += 2) ctx.lineTo(top[i], top[i + 1]);
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(' + c[0] + ',' + (0.16 * vis).toFixed(3) + ')'; ctx.lineWidth = 7; ctx.stroke();
        ctx.strokeStyle = 'rgba(' + c[0] + ',' + (0.95 * vis).toFixed(3) + ')'; ctx.lineWidth = 2; ctx.stroke();
      }
    }
    return {
      attach: function (c) { cv = c; box = c ? c.parentNode : null; if (!c) return; ctx = c.getContext('2d'); phase = 'idle'; loud = loudT = vis = 0; size(); },
      open: function () { if (!cv || phase === 'open' || phase === 'listen') return; if (box) box.classList.add('on'); size(); phase = 'open'; t0 = performance.now(); lastNow = 0; if (!raf) raf = requestAnimationFrame(frame); },
      close: function () { if (phase === 'open' || phase === 'listen') { phase = 'close'; t0 = performance.now(); loudT = 0; } },
      /* rmsdB Android: sekitar 0 sampai 2 saat diam, 4 sampai 10 saat membaca */
      db: function (v) { loudT = Math.max(0, Math.min(1, (v - 1.5) / 7)); lastLv = performance.now(); },
      pulse: function () { loudT = Math.max(loudT, 0.7); lastLv = performance.now(); }
    };
  })();
  var SOUND = '<svg class="wave" aria-hidden="true" width="26" height="44" viewBox="0 0 26 44" style="position:absolute;left:100%;top:4%;margin-left:2px"><path d="M4 12q7 10 0 20M13 5q13 17 0 34" stroke="#6A55C2" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>';
  var STARS = '<svg aria-hidden="true" width="120" height="80" viewBox="0 0 120 80" style="position:absolute;left:50%;top:-14px;margin-left:-60px;overflow:visible"><path class="tw" d="M14 30l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="#CFAE62"/><path class="tw" style="animation-delay:.3s" d="M104 14l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z" fill="#CFAE62"/><circle class="tw" style="animation-delay:.6s" cx="110" cy="56" r="4" fill="#B9A8E3"/></svg>';

  /* Navigasi bawah: 4 tab di bilah kaca + tombol Setor terpisah. Kapsul tab bergeser dengan gerak pegas. */
  var NAV_TABS = [['#/', 'Beranda', 'home'], ['#/surah', 'Mushaf', 'book'], ['#/ibadah', 'Ibadah', 'mosque'], ['#/atur', 'Atur', 'gear']];
  function navIndex(h) { for (var i = 0; i < NAV_TABS.length; i++) if (NAV_TABS[i][0] === h) return i; return -1; }
  function isTabRoot(h) { return h === '#/surah' || h === '#/ibadah' || h === '#/atur' || h === '#/setor'; }
  function nav(active) {
    var i = navIndex(active);
    return '<nav class="nav" aria-label="Navigasi utama"><div class="nbar" data-i="' + i + '" style="--i:' + Math.max(0, i) + '">' + (i >= 0 ? '<span class="npill" aria-hidden="true"></span>' : '') +
      NAV_TABS.map(function (it) { return '<a class="ntab" href="' + it[0] + '"' + (it[0] === active ? ' aria-current="page"' : '') + '>' + ic(it[2], 22) + '<span>' + it[1] + '</span></a>'; }).join('') +
      '</div><a class="nfab" href="#/setor"' + (active === '#/setor' ? ' aria-current="page"' : '') + '>' + ic('mic', 24, '#2A2240') + '<span>Setor</span></a></nav>';
  }
  /* HP dengan RAM kecil: bilah navigasi memakai warna solid, tanpa efek kaca */
  try { if (navigator.deviceMemory && navigator.deviceMemory <= 3) document.documentElement.classList.add('lite'); } catch (e) { /* abaikan */ }
  var lastNavI = -1;
  /* setelah layar baru dipasang: kapsul berangkat dari tab lama, layar tab masuk dari arah tab yang dituju */
  function navMotion() {
    var nb = $app.querySelector('.nbar'), ni = nb ? +nb.dataset.i : -1;
    if (nb && ni >= 0 && lastNavI >= 0 && ni !== lastNavI) {
      nb.classList.add('still'); nb.style.setProperty('--i', lastNavI); void nb.offsetWidth;
      nb.classList.remove('still'); nb.style.setProperty('--i', ni);
      var sc = $app.querySelector('.screen'); if (sc) { sc.style.setProperty('--dir', ni > lastNavI ? 1 : -1); sc.classList.add('tabin'); }
    }
    if (ni >= 0 || !nb) lastNavI = ni;
  }
  function topbar(title, sub, backHref, right) {
    return '<header class="topbar"><a class="iconbtn" style="background:var(--tint)" href="' + (backHref || '#/') + '" aria-label="Kembali">' + ic('back', 22) + '</a><div style="flex:1;min-width:0"><h1>' + title + '</h1>' + (sub ? '<div class="muted" style="font-size:12px">' + sub + '</div>' : '') + '</div>' + (right || '') + '</header>';
  }
  function view(html) { stopAll(); document.querySelectorAll('.vidov,#mmini').forEach(function (o) { o.remove(); }); $app.innerHTML = html; window.scrollTo(0, 0); hydrate(); navMotion(); }
  function hydrate() { if (window.FaMaChar) FaMaChar.hydrate($app); }
  /* layar memuat tetap menampilkan navbar kalau sedang membuka tab utama, supaya navbar tidak berkedip hilang */
  function loadingView(text) {
    var h = location.hash || '#/', withNav = h === '#/' || isTabRoot(h);
    $app.innerHTML = '<div class="loading" role="status"><span class="spin" aria-hidden="true"></span>' + text + '</div>' + (withNav ? nav(h) : '');
    if (withNav) navMotion();
  }
  function errorView(text) {
    $app.innerHTML = '<div class="screen"><div class="empty" role="alert"><p>' + text + '</p><button class="btn ink" data-act="reload">Coba lagi</button></div></div>' + nav('');
  }
  var toastTimer;
  /* pesan singkat muncul di tengah atas seperti "pulau": mengembang dari kapsul kecil lalu mengecil dan hilang */
  function toast(text) {
    var old = document.querySelector('.toast'); if (old) old.remove();
    var kind = /bintang/i.test(text) ? ['star', '#F2C14E', true] : /lokasi/i.test(text) ? ['pin', '#B9A8E3'] : /gagal|butuh internet|belum/i.test(text) ? ['bell', '#F0A3AC'] : null;
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
    t.innerHTML = (kind ? '<span class="tic">' + ic(kind[0], 16, kind[1], kind[2]) + '</span>' : '') + '<span class="ttx"></span>';
    t.querySelector('.ttx').textContent = text;
    document.body.appendChild(t); clearTimeout(toastTimer);
    var ms = Math.min(5000, 2200 + text.length * 35);
    toastTimer = setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 380); }, ms);
    t.addEventListener('click', function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 380); });
  }
  /* langkah kedua: ketik HAPUS supaya tidak terhapus karena salah pencet */
  function resetSheet(onOk) {
    var o = document.createElement('div'); o.className = 'overlay';
    o.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rsT"><h2 id="rsT" style="font-size:20px">Yakin ingin menghapus?</h2><p class="muted" style="font-size:14px;line-height:1.5;margin-bottom:12px">Hafalan ' + esc(st.name || 'anak') + ' sebanyak <b style="color:var(--ink)">' + Object.keys(st.ayah || {}).length + ' ayat</b> dan <b style="color:var(--ink)">' + (st.stars || 0) + ' bintang</b> akan hilang. Ketik <b style="color:var(--ink)">HAPUS</b> untuk memastikan.</p><label class="lbl" for="rsI">Ketik HAPUS</label><input id="rsI" type="text" autocomplete="off" autocapitalize="characters" placeholder="HAPUS"><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px"><button class="btn line" data-x="no">Batal</button><button class="btn" data-x="ok" disabled style="background:#B3261E;color:#fff">Hapus permanen</button></div></div>';
    var inp = o.querySelector('#rsI'), ok = o.querySelector('[data-x="ok"]');
    function close() { o.remove(); document.removeEventListener('keydown', key); }
    function key(e) { if (e.key === 'Escape') close(); }
    inp.addEventListener('input', function () { ok.disabled = inp.value.trim().toUpperCase() !== 'HAPUS'; });
    o.addEventListener('click', function (e) {
      var b = e.target.closest('[data-x]');
      if (e.target === o || (b && b.dataset.x === 'no')) close();
      else if (b && b.dataset.x === 'ok' && !ok.disabled) { close(); onOk(); }
    });
    document.addEventListener('keydown', key); document.body.appendChild(o); setTimeout(function () { inp.focus(); }, 250);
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
  /* ---------- sumber audio per ayat: file per ayat, atau potongan dari file satu surah ---------- */
  var SEG = { url: '', start: 0, end: 0, fired: false, seek: false }, segTok = 0, TMC = {};
  function loadTiming(id) {
    if (TMC[id]) return TMC[id];
    var q = QSURAH[id];
    TMC[id] = fetch('data/timing/' + id + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { return j.s; }).catch(function () {
      /* cadangan: ambil langsung dari mp3quran per surah saat dibutuhkan */
      var per = {};
      return { lazy: function (sn) { if (per[sn]) return per[sn]; return (per[sn] = fetch('https://mp3quran.net/api/v3/ayat_timing?surah=' + sn + '&read=' + q.read).then(function (r) { return r.json(); }).then(function (arr) { var out = []; arr.forEach(function (x) { if (x.ayah > 0) out[x.ayah - 1] = [x.start_time, x.end_time]; }); return out; })); } };
    });
    return TMC[id];
  }
  function segFor(sn, a) {
    var q = QSURAH[st.qari];
    if (!q) return Promise.resolve({ url: audioUrl(sn, a), start: 0, end: 0 });
    return loadTiming(st.qari).then(function (tm) { return tm.lazy ? tm.lazy(sn) : tm[sn]; }).then(function (arr) {
      var t = arr && arr[a - 1];
      if (!t) throw new Error('waktu ayat tidak ada');
      return { url: q.server + pad3(sn) + '.mp3', start: t[0] / 1000, end: t[1] / 1000 };
    });
  }
  /* pasang ayat ke pemutar; file yang sama tidak dimuat ulang, cukup lompat ke awal ayat */
  function setAyahSrc(sn, a) {
    var tok = ++segTok;
    return segFor(sn, a).then(function (g) {
      if (tok !== segTok) throw 'stale';
      var same = SEG.url === g.url && audio.getAttribute('src') === g.url;
      SEG = { url: g.url, start: g.start, end: g.end, fired: false, seek: !same && g.start > 0 };
      if (!same) { audio.src = g.url; applySpeed(); }
      else if (Math.abs(audio.currentTime - g.start) > 0.35 || audio.ended) { try { audio.currentTime = g.start; } catch (e) { /* abaikan */ } }
      return same;
    });
  }
  function segDur() { return SEG.end ? SEG.end - SEG.start : audio.duration; }
  function segPos() { return audio.currentTime - (SEG.end ? SEG.start : 0); }
  function segRestart() { SEG.fired = false; try { audio.currentTime = SEG.end ? SEG.start : 0; } catch (e) { /* abaikan */ } }
  audio.addEventListener('loadedmetadata', function () { if (SEG.seek) { SEG.seek = false; try { audio.currentTime = SEG.start; } catch (e) { /* abaikan */ } } });
  /* akhir ayat pada file satu surah: kirim tanda "selesai" seperti file per ayat */
  audio.addEventListener('ended', function (e) { if (e.isTrusted && SEG.end && SEG.fired) e.stopImmediatePropagation(); });
  setInterval(function () {
    if (!SEG.end || audio.paused || SEG.fired) return;
    if (audio.currentTime >= SEG.end - 0.04) { SEG.fired = true; audio.dispatchEvent(new Event('ended')); }
  }, 50);
  audio.addEventListener('seeking', function () { if (SEG.end && audio.currentTime < SEG.end - 0.1) SEG.fired = false; });
  function MUR() { var m = st.mur || (st.mur = {}); if (!m.rep) m.rep = 1; if (!m.rrep) m.rrep = 1; if (!m.speed) m.speed = 1; if (m.follow == null) m.follow = true; if (m.next == null) m.next = true; return m; }
  function applySpeed() { try { audio.defaultPlaybackRate = MUR().speed; audio.playbackRate = MUR().speed; } catch (e) { /* abaikan */ } }
  audio.addEventListener('play', applySpeed);
  /* terjemahan dibacakan suara HP (TextToSpeech Android) */
  var ttsCb = null;
  function ttsSay(text, done) {
    if (!(window.FaMaNative && window.FaMaNative.speak)) { done(); return; }
    ttsCb = function (r) { if (r === 'na' && !ttsSay.warned) { ttsSay.warned = true; toast('Suara bahasa Indonesia belum terpasang di HP. Pasang di Pengaturan HP, Text-to-speech.'); } done(); };
    try { window.FaMaNative.speak(text); } catch (e) { ttsCb = null; done(); }
  }
  /* membacakan huruf atau suku kata Arab (jalur Iqro): suara HP bahasa Arab, cadangan speechSynthesis di iPad dan browser */
  function sayAr(text, done) {
    done = done || function () {};
    ttsStop();
    if (window.FaMaNative && window.FaMaNative.speakLang) {
      ttsCb = function (r) { if (r === 'na' && !sayAr.warned) { sayAr.warned = true; toast('Suara bahasa Arab belum terpasang di HP. Pasang di Pengaturan HP, bagian Text-to-speech, lalu unduh bahasa Arab.'); } done(r); };
      try { window.FaMaNative.speakLang(text, 'ar'); } catch (e) { ttsCb = null; done('na'); }
      return;
    }
    if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
      var u = new SpeechSynthesisUtterance(text); u.lang = 'ar-SA'; u.rate = 0.8;
      var v = speechSynthesis.getVoices().filter(function (x) { return /^ar/i.test(x.lang); })[0]; if (v) u.voice = v;
      else if (!sayAr.warned) { sayAr.warned = true; toast('Perangkat ini belum punya suara bahasa Arab, jadi bacaan mungkin tidak tepat.'); }
      u.onend = function () { done('done'); }; u.onerror = function () { done('na'); };
      speechSynthesis.speak(u); return;
    }
    done('na');
  }
  /* petunjuk saat pengenal suara belum siap: tidak ada layanannya, atau belum mendukung bahasa Arab */
  function voiceHelp(kind) {
    var N = window.FaMaNative || {}, svc = '';
    try { svc = N.voiceService ? N.voiceService() : ''; } catch (e) { svc = ''; }
    var g = /google/i.test(svc), name = !svc ? '' : g ? 'Google' : /samsung|bixby/i.test(svc) ? 'Samsung' : /huawei|hms/i.test(svc) ? 'Huawei' : /xiaomi|miui/i.test(svc) ? 'Xiaomi' : svc.split('/')[0];
    var steps = [
      ['Pasang atau perbarui aplikasi Google', 'Pengenal suara yang dipakai FaMa ada di aplikasi Google.', N.openStore ? '<button class="btn soft ksm" data-vh="store">Buka Play Store</button>' : ''],
      ['Pilih Google sebagai input suara', name && !g ? 'Sekarang perangkat memakai pengenal suara ' + esc(name) + ', yang belum mendukung bahasa Arab.' : 'Di pengaturan, bagian input suara atau pengenalan ucapan, pilih Google.', N.openVoiceSettings ? '<button class="btn soft ksm" data-vh="set">Buka pengaturan</button>' : ''],
      ['Tambahkan bahasa Arab', 'Buka aplikasi Google, ketuk foto profil, lalu Setelan, Suara (Voice), Bahasa. Centang Arab (Arab Saudi). Supaya bisa tanpa internet, unduh juga Arab di Pengenalan ucapan offline.', ''],
      ['Sambungkan internet, lalu coba lagi', 'Tutup FaMa sebentar, buka lagi, lalu ketuk mikrofon.', '']
    ];
    openSheet('<div class="vhelp"><h3>' + (kind === 'layanan' ? 'Pengenal suara belum terpasang' : 'Bahasa Arab belum tersedia untuk input suara') + '</h3><p class="muted">FaMa butuh pengenal suara Google dengan bahasa Arab untuk mendengar bacaanmu. Ikuti langkah ini sekali saja.</p>' +
      '<ol class="vhl">' + steps.map(function (x, i) { return '<li><span class="vhn">' + (i + 1) + '</span><div><b>' + x[0] + '</b><p>' + x[1] + '</p>' + x[2] + '</div></li>'; }).join('') + '</ol>' +
      '<button class="btn pur block" data-close>Mengerti</button></div>');
    var st2 = document.querySelector('[data-vh="store"]'); if (st2) st2.addEventListener('click', function () { N.openStore('com.google.android.googlequicksearchbox'); });
    var se = document.querySelector('[data-vh="set"]'); if (se) se.addEventListener('click', function () { N.openVoiceSettings(); });
  }
  /* hari ini dihitung hari mengaji (untuk streak), walau belum ada ayat lancar */
  function markDay() { if (st.days[today()] === undefined) { st.days[today()] = 0; save(); } }
  function ttsStop() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* abaikan */ } ttsCb = null; try { if (window.FaMaNative && window.FaMaNative.stopSpeak) window.FaMaNative.stopSpeak(); } catch (e) { /* abaikan */ } }
  function sayTr(sn, a, done) { getSurah(sn).then(function (d) { ttsSay(d.id[a - 1] || '', done); }, done); }
  /* opt: { rep: ulang tiap ayat, rrep: ulang seluruh daftar, tr: bacakan terjemahan, onEnd: dipanggil bila daftar habis } */
  function playAyat(s, list, i, rep, onAyah, opt) {
    opt = opt || {};
    play = { s: s, list: list, i: i || 0, rep: rep || 1, left: rep || 1, onAyah: onAyah, rleft: opt.rrep || 1, tr: !!opt.tr, onEnd: opt.onEnd, pl: !!opt.pl };
    startAudio();
  }
  function startAudio() {
    if (!play) return;
    var it = play.list[play.i], pl = play;
    setAyahSrc(Array.isArray(it) ? it[0] : play.s, Array.isArray(it) ? it[1] : it).then(function () {
      if (play !== pl) return;
      SEG.fired = false;
      audio.play().catch(function () { toast('Murottal butuh internet. Coba lagi saat tersambung.'); stopAudio(); });
    }, function (e) { if (e !== 'stale' && play === pl) { toast('Murottal butuh internet. Coba lagi saat tersambung.'); var cb = pl.onAyah; stopAudio(); if (cb) cb(null, false); } });
    if (play.onAyah) play.onAyah(play.list[play.i], true);
  }
  audio.addEventListener('ended', function () {
    if (!play) return;
    play.left--;
    if (play.left > 0) { startAudio(); return; }
    var pl = play, it = pl.list[pl.i], sn = Array.isArray(it) ? it[0] : pl.s, an = Array.isArray(it) ? it[1] : it;
    function adv() {
      if (play !== pl) return;
      pl.i++; pl.left = pl.rep;
      if (pl.i >= pl.list.length && pl.rleft > 1) { pl.rleft--; pl.i = 0; }
      if (pl.i < pl.list.length) startAudio();
      else if (pl.onEnd) { var oe = pl.onEnd; play = null; oe(); }
      else { var cb = pl.onAyah; stopAudio(); if (cb) cb(null, false); }
    }
    if (pl.tr) sayTr(sn, an, adv); else adv();
  });
  audio.addEventListener('error', function () { if (play) { toast('Murottal butuh internet. Coba lagi saat tersambung.'); var cb = play.onAyah; stopAudio(); if (cb) cb(null, false); } });
  function stopAudio() { play = null; ttsStop(); try { audio.pause(); } catch (e) { /* abaikan */ } }
  /* ---------- player mushaf: putar, jeda, berhenti, lanjut ke halaman berikutnya ---------- */
  var MP = { st: 'idle', page: 0, list: [], i: 0, keep: false, ui: null };
  function mpCur() { return MP.list[MP.i]; }
  function mpLoad() {
    var it = mpCur(); if (!it) return Promise.resolve(); MP.left = MUR().rep;
    return setAyahSrc(it[0], it[1]).then(function (same) {
      if (same && MP.seekW) { var w = MP.seekW; MP.seekW = 0; try { audio.currentTime = SEG.start + wordTime(it[0], it[1], w, segDur()); } catch (e) { /* abaikan */ } }
      SEG.fired = false;
    });
  }
  function mpPlay() {
    stopAudio();
    MP.st = 'play';
    audio.play().catch(function () { toast('Murottal butuh internet. Coba lagi saat tersambung.'); mpStop(); });
    mpUI();
  }
  function mpStart(page, list, i, w) {
    MP.page = page; MP.list = list; MP.i = i || 0; MP.seekW = w || 0; MP.st = 'play'; mpUI();
    var tok = MP.tok = (MP.tok || 0) + 1;
    mpLoad().then(function () { if (MP.tok === tok && MP.st === 'play') mpPlay(); }, function (e) { if (e !== 'stale') { toast('Murottal butuh internet. Coba lagi saat tersambung.'); mpStop(); } });
  }
  /* perkiraan waktu mulai tiap kata dalam satu ayat: sebanding dengan panjang huruf (tanpa harakat) */
  function ayWeights(s0, a0) {
    var d = cache[s0]; if (!d) return null;
    var k = s0 + ':' + a0; ayWeights.c = ayWeights.c || {}; if (ayWeights.c[k]) return ayWeights.c[k];
    var ws = d.ayat[a0 - 1].split(' ').filter(function (x) { return /[ء-يٱ]/.test(x); }).map(function (x) { return x.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').length + 1.5; });
    var tot = ws.reduce(function (a, b) { return a + b; }, 0), cum = 0;
    return (ayWeights.c[k] = ws.map(function (x) { var f = cum / tot; cum += x; return f; }).concat([1]));
  }
  var LEAD = 0.25, TAIL = 0.45;
  function wordTime(s0, a0, w, dur) { var c = ayWeights(s0, a0); if (!c || !dur || !w) return 0; var f = c[Math.min(w, c.length - 1)]; return Math.max(0, LEAD + f * Math.max(0.5, dur - LEAD - TAIL)); }
  function wordAt(s0, a0, t, dur) { var c = ayWeights(s0, a0); if (!c || !dur) return 0; var f = (t - LEAD) / Math.max(0.5, dur - LEAD - TAIL), w = 0; while (w + 1 < c.length - 1 && c[w + 1] <= f) w++; return w; }
  audio.addEventListener('loadedmetadata', function () {
    if (MP.st === 'idle' || play || !MP.seekW) return;
    var it = mpCur(); if (!it) return; var w = MP.seekW; MP.seekW = 0; SEG.seek = false;
    try { audio.currentTime = (SEG.end ? SEG.start : 0) + wordTime(it[0], it[1], w, segDur()); } catch (e) { /* abaikan */ }
  });
  function mpPause() { if (MP.st !== 'play') return; MP.st = 'pause'; try { audio.pause(); } catch (e) { /* abaikan */ } mpUI(); }
  function mpStop() { if (MP.st === 'idle') return; MP.st = 'idle'; MP.said = false; ttsStop(); try { audio.pause(); } catch (e) { /* abaikan */ } mpUI(); }
  function mpUI() { if (MP.ui) MP.ui(); }
  audio.addEventListener('ended', function () {
    if (MP.st !== 'play' || play) return;
    if (MP.loop || --MP.left > 0) { segRestart(); audio.play().catch(function () {}); mpUI(); return; }
    var it0 = mpCur();
    if (MUR().tr && it0 && !MP.said) { MP.said = true; sayTr(it0[0], it0[1], function () { if (MP.st === 'play') { audio.dispatchEvent(new Event('ended')); } }); return; }
    MP.said = false;
    MP.i++;
    if (MP.i < MP.list.length) { mpStart(MP.page, MP.list, MP.i, 0); return; }
    if (MP.page < 604) { MP.keep = true; MP.pending = MP.page + 1; turnTo(MP.page + 1, 1); }
    else mpStop();
  });
  audio.addEventListener('error', function () { if (MP.st === 'play' && !play) { toast('Murottal butuh internet. Coba lagi saat tersambung.'); mpStop(); } });
  var tick = null, bridgeOn = {};
  function stopAll() { if (location.hash.indexOf('#/dzikir') !== 0 && !dzA.paused) dzA.pause(); if (location.hash.indexOf('#/tuhfah') !== 0 && TH.st !== 'idle') thStop(); if (MP.keep) MP.keep = false; else mpStop(); stopAudio(); if (S.isActive()) S.stop(); clearInterval(tick); stopCompass(); bridgeOn = {}; closeSheet(); if (window.FaMaBelajar) window.FaMaBelajar.stop(); if (window.FaMaIqro) window.FaMaIqro.stop(); if (window.FaMaNative && window.FaMaNative.stopPreview) window.FaMaNative.stopPreview(); }

  /* ---------- layar: pengenalan ---------- */
  function onboarding() {
    view('<div class="screen full onb">' +
      '<div class="onbv"><video id="intro" src="img/fama-intro.mp4" poster="img/fama-intro.jpg" muted playsinline preload="auto" width="1280" height="720" aria-label="Fa dan Ma membaca Al-Qur\'an"></video></div>' +
      '<section class="onbt">' +
      '<h1 class="rise d1">Hafalanmu,<br>Didengar Fa &amp; Ma</h1>' +
      '<p class="rise d2">Setor ayat pakai suaramu. Fa dan Ma ikut mendengarkan dan menandai kata yang terlewat.</p>' +
      '<div class="rise d3" style="width:100%;text-align:left"><label class="lbl" for="nm">Nama panggilan (boleh dikosongkan)</label><input id="nm" type="text" maxlength="20" autocomplete="off" placeholder="Nama panggilanmu"></div>' +
      '<button class="btn ink block rise d4" data-act="start">Ayo mulai</button>' +
      '</section></div>');
    var v = document.getElementById('intro');
    if (v && !matchMedia('(prefers-reduced-motion: reduce)').matches) { v.loop = false; v.play().catch(function () {}); }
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
      var on = st.days[k] !== undefined || ((st.misi || {})[k] || 0) >= 3, c = on ? 'day done' : (isT ? 'day today' : 'day');
      out += '<li' + (isT ? ' style="font-weight:700"' : '') + '><span class="' + c + '">' + (on ? ic('check', 16, '#fff') : (isT ? x.getDate() : '')) + '</span>' + names[i] + '</li>';
    }
    return '<ul class="week" aria-label="Hari aktif minggu ini">' + out + '</ul>';
  }
  /* ayat pendek pilihan hari ini, diambil bergiliran dari Juz 30 */
  function dayNo() { var d = new Date(); return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5) + d.getFullYear() * 400; }
  var AYAT_PILIH = [[1, 5], [2, 45], [2, 152], [2, 153], [2, 186], [2, 201], [3, 8], [3, 139], [4, 86], [7, 23], [13, 28], [14, 7], [14, 40], [16, 128], [17, 24], [17, 37], [18, 10], [20, 25], [20, 114], [21, 87], [21, 89], [21, 107], [23, 118], [25, 74], [26, 80], [28, 24], [29, 69], [31, 18], [33, 41], [35, 34], [39, 53], [40, 60], [49, 10], [49, 13], [55, 13], [59, 18], [67, 2], [93, 5], [94, 5], [94, 6], [96, 1], [97, 3], [103, 2], [108, 1], [112, 1], [112, 4]];
  function hijri(d) {
    try {
      var f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d), o = {};
      f.forEach(function (x) { o[x.type] = +x.value; }); return o.month ? { d: o.day, m: o.month } : null;
    } catch (e) { return null; }
  }
  /* [ayat, keterangan] untuk hari ini */
  function ayatHariIni() {
    var d = new Date(), dd = d.getDate(), mm = d.getMonth() + 1, h = hijri(d), n = dayNo();
    var G = { '1-1': [[59, 18], 'Tahun baru'], '2-5': [[96, 1], 'Hari Pendidikan Nasional'], '23-7': [[25, 74], 'Hari Anak Nasional'], '17-8': [[34, 15], 'Hari Kemerdekaan RI'], '25-11': [[96, 4], 'Hari Guru'], '22-12': [[17, 24], 'Hari Ibu'] };
    if (h) {
      if (h.m === 9) return [[[97, 1], [97, 3], [2, 183], [2, 185], [97, 5]][h.d % 5], 'Ramadhan ' + h.d];
      if (h.m === 12 && h.d === 9) return [[22, 27], 'Hari Arafah'];
      if (h.m === 12 && h.d === 10) return [[108, 2], 'Idul Adha'];
      if (h.m === 12 && h.d < 9) return [[89, 2], h.d + ' Dzulhijjah'];
      if (h.m === 10 && h.d === 1) return [[2, 185], 'Idul Fitri'];
      if (h.m === 1 && h.d === 1) return [[59, 18], 'Tahun baru Hijriah'];
      if (h.m === 3 && h.d === 12) return [[21, 107], 'Maulid Nabi'];
      if (h.m === 7 && h.d === 27) return [[17, 1], 'Isra Mi\'raj'];
    }
    if (G[dd + '-' + mm]) return G[dd + '-' + mm];
    if (d.getDay() === 5) return [[18, [10, 1, 2, 46, 109][Math.floor(n / 7) % 5]], 'Hari Jumat'];
    var x = (n * 2654435761) % 4294967296; return [AYAT_PILIH[x % AYAT_PILIH.length], ''];
  }
  var AYH = null;
  function homeAyah() {
    var box = document.getElementById('ayh'); if (!box) return;
    var pk = ayatHariIni(), sn = pk[0][0], a = pk[0][1];
    getSurah(sn).then(function (d) {
      if (a > d.count) a = 1;
      var dn = st.ayh && st.ayh.day === today();
      AYH = { s: sn, a: a, latin: d.latin, ar: d.ayat[a - 1], tr: d.id[a - 1], tag: pk[1] };
      box = document.getElementById('ayh'); if (!box) return;
      box.innerHTML = '<div class="hhl">' + (pk[1] ? '<span class="hhtag">' + esc(pk[1]) + '</span>' : 'Ayat hari ini · ') + 'QS ' + esc(d.latin) + ' : ' + a + '</div><p class="ar hhar">' + esc(d.ayat[a - 1]) + '</p><p class="hhtr">' + esc(d.id[a - 1]) + '</p>' +
        '<div class="hhbtns"><button class="hpill" data-act="ayh">' + ic('play', 14, '#54409F', true) + '<span>Dengar</span></button><button class="hpill" data-act="ayshare" aria-label="Bagikan ke status WhatsApp">' + ic('share', 15, '#54409F') + '<span>Bagikan</span></button><span class="hpill ghost' + (dn ? ' got' : '') + '" id="ayhs" aria-label="' + (dn ? 'Bintang sudah didapat' : 'Dengar sampai selesai untuk 1 bintang') + '">' + (dn ? ic('check', 14, '#3F5F45') : ic('star', 14, '#E2B33C', true) + '+1') + '</span></div>';
      box.querySelector('[data-act="ayshare"]').addEventListener('click', shareAyah);
      box.querySelector('[data-act="ayh"]').addEventListener('click', function () {
        var bt = this; bt.lastChild.textContent = 'Memutar…';
        playAyat(sn, [a], 0, 1, function (x, on) {
          if (on) return;
          bt.lastChild.textContent = 'Dengar';
          if (audio.ended && !(st.ayh && st.ayh.day === today())) {
            st.ayh = { day: today() }; st.stars++; save(); FX.play('star');
            var sp = document.getElementById('ayhs'); if (sp) { sp.className = 'hpill ghost got'; sp.innerHTML = ic('check', 14, '#3F5F45'); }
            var hs = document.querySelector('.hstars b'); if (hs) hs.textContent = st.stars;
            toast('Masya Allah, +1 bintang. Coba hafalkan ayat ini, ya.');
          }
        });
      });
    }).catch(function () { var b2 = document.getElementById('ayh'); if (b2) b2.innerHTML = '<div class="hhl">Ayat hari ini</div><p class="hhtr">Ayat belum bisa dimuat. Coba lagi nanti.</p>'; });
  }
  /* gambar 1080x1920 untuk status WhatsApp */
  function loadImg(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function wrapText(ctx, text, maxW, rtl) {
    var words = text.split(/\s+/), lines = [], cur = '';
    words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur); return lines;
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  var HMONTH = ['Muharram', 'Safar', 'Rabiul Awal', 'Rabiul Akhir', 'Jumadil Awal', 'Jumadil Akhir', 'Rajab', "Sya'ban", 'Ramadhan', 'Syawal', "Dzulqa'dah", 'Dzulhijjah'];
  function hijriText(d) {
    try {
      var o = {}; new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d).forEach(function (x) { o[x.type] = x.value; });
      return o.month ? o.day + ' ' + HMONTH[+o.month - 1] + ' ' + String(o.year).replace(/\D/g, '') + ' H' : '';
    } catch (e) { return ''; }
  }
  /* warna latar dan pose karakter berganti setiap hari */
  var ST_BG = [['#7C66D6', '#54409F'], ['#D9A0A4', '#9E5560'], ['#8FB08F', '#3F5F45'], ['#5A4E80', '#231C38'], ['#B9A8E3', '#6A55C2'], ['#D4AF62', '#8A5E0A'], ['#A58AD9', '#8C4A52']];
  var ST_POSE = [['fa-1', 'ma-40'], ['fa-140', 'ma-520'], ['fa-650', 'ma-650'], ['fa-1', 'ma-80'], ['fa-140', 'ma-600'], ['fa-1', 'ma-540'], ['fa-650', 'ma-600']];
  function makeStatus(A) {
    var W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d'), n = dayNo(), bg = ST_BG[n % 7], pose = ST_POSE[(n * 3 + 1) % 7], now = new Date();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    return Promise.all([document.fonts.load('64px "KFGQPC Hafs"'), document.fonts.load('800 40px Lexend'), document.fonts.load('600 40px Lexend'), document.fonts.load('500 40px Lexend'),
      loadImg('img/st/' + pose[0] + '.webp'), loadImg('img/st/' + pose[1] + '.webp'), loadImg('img/fama-wordmark.png')]).then(function (r) {
      var fa = r[4], ma = r[5], wm = r[6];
      var g = ctx.createLinearGradient(0, 0, W * 0.4, H); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      /* motif bintang segi delapan, sama dengan penanda ayat di aplikasi */
      ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 3;
      [[140, 330, 130], [970, 520, 96], [930, 1480, 150], [110, 1300, 90]].forEach(function (c) {
        for (var q = 0; q < 2; q++) { ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(q * Math.PI / 4); ctx.strokeRect(-c[2] / 2, -c[2] / 2, c[2], c[2]); ctx.restore(); }
      });
      var cx = 80, cw = W - 160, top = 250;
      /* tanggal Masehi, Hijriah, judul */
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.direction = 'ltr';
      ctx.globalAlpha = 0.92; ctx.font = '600 34px Lexend';
      ctx.fillText(now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), W / 2, top);
      var hj = hijriText(now); ctx.globalAlpha = 0.8; ctx.font = '500 30px Lexend'; if (hj) ctx.fillText(hj, W / 2, top + 44);
      ctx.globalAlpha = 1; ctx.font = '800 78px Lexend'; ctx.fillText('Ayat hari ini', W / 2, top + 140);
      var y0 = top + 176;
      if (A.tag) { ctx.font = '700 30px Lexend'; var tw = ctx.measureText(A.tag).width; ctx.fillStyle = 'rgba(255,255,255,.22)'; rr(ctx, W / 2 - tw / 2 - 24, y0, tw + 48, 54, 27); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(A.tag, W / 2, y0 + 37); y0 += 74; } else y0 += 14;
      /* kartu ayat: ukuran huruf menyesuaikan panjang ayat */
      var arSize = 66, trSize = 38, arL, trL;
      for (var tries = 0; tries < 6; tries++) {
        ctx.font = arSize + 'px "KFGQPC Hafs"'; ctx.direction = 'rtl'; arL = wrapText(ctx, A.ar, cw - 110);
        ctx.direction = 'ltr'; ctx.font = '500 ' + trSize + 'px Lexend'; trL = wrapText(ctx, A.tr, cw - 110);
        var est = 80 + arL.length * arSize * 1.9 + 40 + trL.length * trSize * 1.45 + 110;
        if (est <= 780) break; arSize -= 6; trSize -= 3;
      }
      var arLH = arSize * 1.9, trLH = trSize * 1.45, ch = 80 + arL.length * arLH + 40 + trL.length * trLH + 110;
      ctx.fillStyle = 'rgba(30,20,50,.22)'; rr(ctx, cx, y0 + 14, cw, ch, 52); ctx.fill();
      ctx.fillStyle = '#fff'; rr(ctx, cx, y0, cw, ch, 52); ctx.fill();
      var y = y0 + 64 + arSize * 0.8;
      ctx.fillStyle = '#2A2240'; ctx.direction = 'rtl'; ctx.font = arSize + 'px "KFGQPC Hafs"';
      arL.forEach(function (l) { ctx.fillText(l, W / 2, y); y += arLH; });
      ctx.fillStyle = '#EEE8FA'; rr(ctx, cx + 70, y - arSize * 0.55, cw - 140, 4, 2); ctx.fill();
      y += 30; ctx.direction = 'ltr'; ctx.fillStyle = '#4A3F6B'; ctx.font = '500 ' + trSize + 'px Lexend';
      trL.forEach(function (l) { ctx.fillText(l, W / 2, y); y += trLH; });
      ctx.font = '800 34px Lexend'; ctx.fillStyle = '#6A55C2'; ctx.fillText('QS ' + A.latin + ' : ' + A.a, W / 2, y + 36);
      /* Fa dan Ma berdiri berdampingan di tengah, di atas tulisan ajakan */
      var bannerY = H - 330, tagY = bannerY - 34, areaTop = y0 + ch + 40, areaBot = tagY - 50;
      var hgt = Math.max(300, Math.min(600, areaBot - areaTop));
      var dw = function (im) { return im ? hgt * im.width / im.height : 0; };
      var wf = dw(fa), wmA = dw(ma), gap = -hgt * 0.04, total = wf + wmA + gap, x = W / 2 - total / 2;
      ctx.fillStyle = 'rgba(20,10,40,.22)'; ctx.beginPath(); ctx.ellipse(W / 2, areaBot - 6, total * 0.55, 22, 0, 0, Math.PI * 2); ctx.fill();
      if (fa) ctx.drawImage(fa, x, areaBot - hgt, wf, hgt);
      if (ma) ctx.drawImage(ma, x + wf + gap, areaBot - hgt, wmA, hgt);
      ctx.fillStyle = '#fff'; ctx.font = '700 34px Lexend'; ctx.textAlign = 'center'; ctx.fillText('Yuk hafalkan bersama Fa & Ma', W / 2, tagY);
      /* identitas aplikasi: kapsul ringkas di tengah */
      var wmH = 74, wmW = wm ? wmH * wm.width / wm.height : 0, sub = 'Aplikasi hafalan Qur\'an anak';
      ctx.font = '600 26px Lexend'; var sw = ctx.measureText(sub).width, pw = 44 + wmW + 26 + 2 + 26 + sw + 44, px = W / 2 - pw / 2;
      ctx.fillStyle = 'rgba(255,255,255,.97)'; rr(ctx, px, bannerY, pw, 108, 54); ctx.fill();
      if (wm) ctx.drawImage(wm, px + 44, bannerY + 17, wmW, wmH);
      ctx.fillStyle = '#E4DDF2'; ctx.fillRect(px + 44 + wmW + 26, bannerY + 28, 2, 52);
      ctx.fillStyle = '#4A3F6B'; ctx.textAlign = 'left'; ctx.fillText(sub, px + 44 + wmW + 54, bannerY + 63);
      return cv.toDataURL('image/png');
    });
  }
  function shareAyah() {
    if (!AYH) return;
    openSheet('<h2 style="font-size:20px;margin:0 0 12px">Bagikan ke status</h2><div class="shprev" id="shp"><span class="muted">Menyiapkan gambar…</span></div><button class="btn pur block" id="shgo" style="margin-top:14px;height:54px;border-radius:18px" disabled>' + ic('share', 18, '#fff') + ' Bagikan ke WhatsApp</button><p class="muted" style="font-size:12px;text-align:center;margin:10px 0 0">Di WhatsApp, pilih <b>Status saya</b> untuk memasang di status.</p>');
    makeStatus(AYH).then(function (url) {
      var pv = document.getElementById('shp'), go = document.getElementById('shgo'); if (!pv) return;
      pv.innerHTML = '<img src="' + url + '" alt="Pratinjau gambar ayat hari ini untuk status">'; go.disabled = false;
      var text = 'Ayat hari ini: QS ' + AYH.latin + ' : ' + AYH.a + '\n' + AYH.tr + '\n\nDibagikan dari aplikasi FaMa Qur\'an';
      go.addEventListener('click', function () {
        if (window.FaMaNative && window.FaMaNative.shareImage) { window.FaMaNative.shareImage(url, text); return; }
        fetch(url).then(function (r) { return r.blob(); }).then(function (bl) {
          var f = new File([bl], 'fama-ayat.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], text: text }).catch(function () {});
          else { var aEl = document.createElement('a'); aEl.href = url; aEl.download = 'fama-ayat.png'; aEl.click(); }
        });
      });
    });
  }
  /* ikon bergambar untuk menu Lainnya: garis tinta dengan isian warna palet FaMa */
  var PIC = {"iqro": "<rect x=\"8\" y=\"12\" width=\"48\" height=\"38\" rx=\"6\" fill=\"{f}\"/><path d=\"M32 13v36\" fill=\"none\"/><path d=\"M15 27c0 4 3 6.5 7.5 6.5S29 31 29 28\" fill=\"none\" stroke-width=\"3\"/><circle cx=\"22\" cy=\"39\" r=\"2.2\" fill=\"#2A2240\"/><path d=\"M44 21v16\" fill=\"none\" stroke=\"{g}\" stroke-width=\"4.5\"/>", "tulis": "<path d=\"M10 52h44\" fill=\"none\" stroke=\"{g}\" stroke-width=\"5\"/><path d=\"M15 45l4-12 25-25 9 9-25 25z\" fill=\"{f}\"/><path d=\"m40 12 9 9M19 33l9 9\" fill=\"none\"/>", "tajwid": "<path d=\"M10 12h44a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H30l-10 9v-9H10a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z\" fill=\"{f}\"/><path d=\"M44 22c1 7-4 12-12 12s-12-4-12-9\" fill=\"none\" stroke-width=\"3\"/><circle cx=\"32\" cy=\"21\" r=\"2.6\" fill=\"#2A2240\"/><path d=\"M22 24c1 3 4 4 7 4\" fill=\"none\" stroke=\"{g}\" stroke-width=\"4\"/>", "kosakata": "<rect x=\"16\" y=\"7\" width=\"38\" height=\"28\" rx=\"6\" fill=\"{f}\"/><rect x=\"10\" y=\"15\" width=\"40\" height=\"30\" rx=\"6\" fill=\"#fff\"/><path d=\"M38 26c0 5-3.5 8-8.5 8S21 31 21 28\" fill=\"none\"/><circle cx=\"30\" cy=\"23\" r=\"2\" fill=\"#2A2240\"/><path d=\"M12 55h40\" fill=\"none\" stroke=\"{f}\" stroke-width=\"5\"/><path d=\"M12 55h20\" fill=\"none\" stroke=\"{g}\" stroke-width=\"5\"/>", "mic": "<path d=\"M14 24c-2 4-2 12 0 16M8 20c-3.5 7-3.5 17 0 24M50 24c2 4 2 12 0 16M56 20c3.5 7 3.5 17 0 24\" stroke=\"{f}\" fill=\"none\"/><rect x=\"24\" y=\"8\" width=\"16\" height=\"28\" rx=\"8\" fill=\"{f}\"/><path d=\"M18 30a14 14 0 0 0 28 0M32 44v9M24 54h16\" fill=\"none\"/>", "mushaf": "<path d=\"M8 15v27c9-1.5 17 0 24 4 7-4 15-5.5 24-4V15\" fill=\"{f}\"/><path d=\"M32 19c-6-4-12.5-5-19-4.5v26c6.5-.5 13 .5 19 4.5z\" fill=\"#fff\"/><path d=\"M32 19c6-4 12.5-5 19-4.5v26c-6.5-.5-13 .5-19 4.5z\" fill=\"#fff\"/><path d=\"M32 19v26\" fill=\"none\"/><path d=\"M17 23c4 0 7 .6 10 2M17 29c4 0 7 .6 10 2M47 23c-4 0-7 .6-10 2M47 29c-4 0-7 .6-10 2\" fill=\"none\" stroke-width=\"1.8\"/><path d=\"M14 47l36 12M50 47L14 59\" fill=\"none\" stroke=\"{g}\" stroke-width=\"3.4\"/><path d=\"M14 47l36 12M50 47L14 59\" fill=\"none\" stroke-width=\"1.4\" opacity=\".5\"/>", "list": "<path d=\"M8 18h26M8 32h26M8 46h26\" fill=\"none\" stroke-width=\"3.2\"/><path d=\"M52 13.5c.5 3 .4 6-.5 9M47.4 28.2c.9 2 2.8 2.5 4.2 1.3 1-.9 1.4-2 2.2-2M48 28.8c.8 2.6.9 5.2.4 7.8M46.4 42.4c.7 1.9 2 2.2 2.8 1 .5-.7.7-1.4 1.2-1.4s.7 1.4 1.5 1.6c.9.2 1.4-.7 2.1-1.9M46.9 43c.8 2.6.9 5.2.4 7.8\" fill=\"none\" stroke-width=\"2.6\"/>", "game": "<path d=\"M19 16h26c7.5 0 11.5 5 12.6 12.5l2.2 15c.9 6.5-6.6 9.6-10.6 4.8L43 41H21l-6.2 7.3c-4 4.8-11.5 1.7-10.6-4.8l2.2-15C7.5 21 11.5 16 19 16z\" fill=\"{f}\"/><path d=\"M20 24v12M14 30h12\" fill=\"none\" stroke-width=\"3\"/><circle cx=\"44\" cy=\"25\" r=\"2.6\" fill=\"{K}\"/><circle cx=\"50\" cy=\"31\" r=\"2.6\" fill=\"{K}\"/><circle cx=\"38\" cy=\"31\" r=\"2.6\" fill=\"{K}\"/><circle cx=\"44\" cy=\"37\" r=\"2.6\" fill=\"{K}\"/>", "kata": "<rect x=\"9\" y=\"10\" width=\"46\" height=\"22\" rx=\"7\" fill=\"#fff\"/><path d=\"M19 15v12M15.5 15h7M15.5 27h7\" fill=\"none\"/><path d=\"M29 18h18M29 24h12\" fill=\"none\" stroke-width=\"2.2\" opacity=\".5\"/><rect x=\"9\" y=\"38\" width=\"21\" height=\"16\" rx=\"6\" fill=\"{f}\"/><rect x=\"34\" y=\"38\" width=\"21\" height=\"16\" rx=\"6\" fill=\"#fff\"/><path d=\"M15 46l3 3 6-6\" fill=\"none\" stroke-width=\"2.8\"/><path d=\"M40 46h9\" fill=\"none\" stroke-width=\"2.2\" opacity=\".5\"/>", "tuhfah": "<path d=\"M12 44h40v7H14a2 2 0 0 1-2-2z\" fill=\"{g}\"/><path d=\"M15 51h37v6H17a2 2 0 0 1-2-2z\" fill=\"{f}\"/><path d=\"M32 16c-6-3.5-13-4.5-20-3.5v26c7-1 14 0 20 3.5z\" fill=\"#fff\"/><path d=\"M32 16c6-3.5 13-4.5 20-3.5v26c-7-1-14 0-20 3.5z\" fill=\"#fff\"/><path d=\"M32 16v26\" fill=\"none\"/><path d=\"M17 20c4.5 0 7.5.5 10.5 1.8M17 26c4.5 0 7.5.5 10.5 1.8M17 32c3 0 5.5.3 8 1M47 20c-4.5 0-7.5.5-10.5 1.8M47 26c-4.5 0-7.5.5-10.5 1.8M47 32c-3 0-5.5.3-8 1\" fill=\"none\" stroke-width=\"1.8\" stroke=\"{f}\"/><path d=\"M44 12v9l2.5-2 2.5 2v-9.6\" fill=\"{f}\" stroke-width=\"1.6\"/>", "pagi": "<path d=\"M20 34a12 12 0 0 1 24 0z\" fill=\"{f}\"/><path d=\"M32 10v5M16 17l3 3M48 17l-3 3M10 29h5M49 29h5M8 34h48\" fill=\"none\"/><path d=\"M14 40c4 6 32 6 36 0\" fill=\"none\" stroke-dasharray=\"1 4.2\" stroke-width=\"3.6\"/><path d=\"M32 46v7M29 54h6\" fill=\"none\"/>", "petang": "<path d=\"M38 8a16 16 0 1 0 12 26A13 13 0 0 1 38 8z\" fill=\"{f}\"/><path d=\"M49 9l1.6 3.4 3.6.4-2.7 2.5.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.5 3.6-.4z\" fill=\"#fff\" stroke-width=\"1.8\"/><path d=\"M14 42c4 6 32 6 36 0\" fill=\"none\" stroke-dasharray=\"1 4.2\" stroke-width=\"3.6\"/><path d=\"M32 48v6M29 55h6\" fill=\"none\"/>", "kiblat": "<circle cx=\"32\" cy=\"34\" r=\"20\" fill=\"{f}\"/><path d=\"M28 14v-3h8v3M30 11c0-3 4-3 4 0\" fill=\"none\"/><path d=\"M24 46V36c0-5 8-7 8-11 0 4 8 6 8 11v10z\" fill=\"#fff\" opacity=\".55\" stroke=\"none\"/><path d=\"M38 26l-4 12-8 4 4-12z\" fill=\"#fff\"/><circle cx=\"32\" cy=\"34\" r=\"1.8\" fill=\"{K}\"/>", "koleksi": "<path d=\"M26 12h20a3 3 0 0 1 3 3v34l-9-6\" fill=\"{f}\"/><path d=\"M16 18h20a3 3 0 0 1 3 3v33l-13-9-13 9V21a3 3 0 0 1 3-3z\" fill=\"#fff\"/><path d=\"M20 28h12\" fill=\"none\" stroke=\"{f}\"/>", "atur": "<path d=\"M29 8h6l1.4 6.2 4.6 2 5.4-3.4 4.2 4.2-3.4 5.4 2 4.6L56 29v6l-6.2 1.4-2 4.6 3.4 5.4-4.2 4.2-5.4-3.4-4.6 2L35 56h-6l-1.4-6.2-4.6-2-5.4 3.4-4.2-4.2 3.4-5.4-2-4.6L8 35v-6l6.2-1.4 2-4.6-3.4-5.4 4.2-4.2 5.4 3.4 4.6-2z\" fill=\"{f}\"/><circle cx=\"32\" cy=\"32\" r=\"8\" fill=\"#fff\"/>"};
  function pic(name, f, g, size) { size = size || 56; return '<svg class="pic" width="' + size + '" height="' + size + '" viewBox="0 0 64 64" fill="none" stroke="#2A2240" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + PIC[name].replace(/\{f\}/g, f).replace(/\{g\}/g, g || f).replace(/\{K\}/g, '#2A2240') + '</svg>'; }
  /* [tujuan, label, ikon, latar, isian, isian kedua, warna label] */
  function moreItems() {
    return [
      ['#/setor', 'Setor suara', 'mic', '#F6E3E2', '#D9A0A4', '', '#8C4A52'],
      ['#/hal/' + (st.lastPage || 1), 'Mushaf', 'mushaf', '#EEE8FA', '#CBBDEB', '#D9A0A4', '#54409F'],
      ['#/surah', 'Daftar surah', 'list', '#CBBDEB', '#B9A8E3', '', '#2A2240'],
      ['#/game', 'Game', 'game', '#E3ECE1', '#A9BFA8', '', '#3F5F45'],
      ['#/pilihkata', 'Pilih kata', 'kata', '#FBE9E2', '#EEC3B4', '', '#8C4A52'],
      ['#/iqro', 'Belajar Membaca', 'iqro', '#FBF0E6', '#F2C96B', '#B4486A', '#6B4F12'],
      ['#/tulis', 'Latih Menulis', 'tulis', '#F6E3E2', '#E8B4B8', '#8C4A52', '#8C4A52'],
      ['#/kelas', 'Kelas Tajwid', 'tajwid', '#EEE8FA', '#CBBDEB', '#D9A0A4', '#54409F'],
      ['#/kata', 'Kata Al-Qur\'an', 'kosakata', '#E3ECE1', '#A9BFA8', '#3F5F45', '#3F5F45'],
      ['#/tuhfah', 'Tuhfah', 'tuhfah', '#FBF6EE', '#CFAE62', '#E8D3A8', '#6B4F12'],
      ['#/dzikir/pagi', 'Dzikir pagi', 'pagi', '#FFF1D2', '#F2C96B', '', '#6B4F12'],
      ['#/dzikir/petang', 'Dzikir petang', 'petang', '#EEE8FA', '#CBBDEB', '', '#54409F'],
      ['#/ibadah', 'Sholat & kiblat', 'kiblat', '#E3ECE1', '#A9BFA8', '', '#3F5F45'],
      ['#/koleksi', 'Koleksi', 'koleksi', '#FBF0E6', '#E8C9A0', '', '#6B4F12'],
      ['#/atur', 'Pengaturan', 'atur', '#F6E3E2', '#E8B4B8', '', '#8C4A52']
    ];
  }
  function moreSheet() {
    openSheet('<div class="hmore"><div class="hmgrid">' + moreItems().map(function (x) { return '<a class="hmi" href="' + x[0] + '" style="background:' + x[3] + ';color:' + x[6] + '">' + pic(x[2], x[4], x[5] || x[4], 40) + '<span>' + x[1] + '</span></a>'; }).join('') + '</div><button class="hclose" data-close>Tutup ' + ic('close', 16, '#fff') + '</button></div>');
    document.querySelectorAll('.hmi').forEach(function (l) { l.addEventListener('click', function () { closeSheet(); }); });
  }
  /* Beranda konsep baru (pratinjau, belum dipakai): ringkasan hari ini, satu aksi utama, menu ikon, misi ringkas, ayat hari ini */
  function home2() {
    var hr = new Date().getHours(), salam = hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Selamat siang' : hr < 18 ? 'Selamat sore' : 'Selamat malam';
    var nm = st.name || 'Sahabat FaMa', ini = esc((st.name || 'F').trim().charAt(0).toUpperCase());
    var m = misi(), mn = m.filter(function (x) { return x.ok; }).length, sk = streak(), np = nextPrayer();
    var r = 15, C = 2 * Math.PI * r, ring = '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="' + r + '" fill="none" stroke="#EEE8FA" stroke-width="5"/><circle cx="20" cy="20" r="' + r + '" fill="none" stroke="#6A55C2" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + (C * mn / 5).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 20 20)"/></svg>';
    var dz = dzDay(), dzHref = '#/dzikir/' + (dz.pagiOk ? 'petang' : (hr >= 14 ? 'petang' : 'pagi'));
    var iq = window.FaMaIqro ? window.FaMaIqro.summary(st) : { n: 0 };
    var tiles = [
      ['#/hal/' + (st.lastPage || 1), 'Mushaf', 'mushaf', '#EEE8FA', '#CBBDEB', '#54409F'],
      ['#/iqro', 'Iqro', 'iqro', '#FBF0E6', '#F2C96B', '#B4486A'],
      ['#/tulis', 'Menulis', 'tulis', '#F6E3E2', '#E8B4B8', '#8C4A52'],
      ['#/kelas', 'Tajwid', 'tajwid', '#EEE8FA', '#CBBDEB', '#D9A0A4'],
      ['#/kata', 'Kata Qur\'an', 'kosakata', '#E3ECE1', '#A9BFA8', '#3F5F45'],
      ['#/game', 'Games', 'game', '#EAF3FB', '#B9D3FF', '#2F6FA8'],
      [dzHref, 'Dzikir', hr >= 14 ? 'petang' : 'pagi', '#FFF4DA', '#F2C96B', '#9A6A00'],
      ['more', 'Lainnya', 'list', '#F2EFEA', '#D8D0C4', '#6B6480']
    ];
    var todo = m.filter(function (x) { return !x.ok; }), show = (todo.length ? todo : m).slice(0, 2);
    function mrow(x) { return '<li><a class="mrow' + (x.ok ? ' ok' : '') + '" href="' + x.href + '"><span class="mic" style="background:' + x.c[0] + '">' + ic(x.icon, 19, x.c[1]) + '</span><span style="flex:1;min-width:0"><b>' + esc(x.t) + '</b><span>' + esc(x.sub) + '</span></span><span class="mck" aria-label="' + (x.ok ? 'Selesai' : 'Belum') + '">' + (x.ok ? ic('check', 16, '#fff') : '') + '</span></a></li>'; }
    view('<div class="screen hhome h2">' +
      '<header class="hhead"><a class="hav" href="#/atur" aria-label="Pengaturan profil">' + ini + '</a><div style="flex:1;min-width:0"><div class="hsal">' + salam + '!</div><h1>' + esc(nm) + '</h1></div><a class="hbell' + (NOTIF().on ? '' : ' off') + '" href="#/notif" aria-label="Notifikasi">' + ic('bell', 20, NOTIF().on ? '#54409F' : '#6B6480') + (notifUnread() ? '<i class="hbdot">' + Math.min(9, notifUnread()) + '</i>' : '') + '</a><a class="hstars" href="#/game" aria-label="' + st.stars + ' bintang">' + ic('star', 17, '#fff', true) + '<b>' + st.stars + '</b></a></header>' +
      '<div class="hcols"><div class="hcol">' +
      '<section class="pad"><div class="h2sum" role="group" aria-label="Ringkasan hari ini">' +
        '<button class="h2c" data-act="streak"><span class="h2ci' + (sk ? ' fire' : '') + '">' + ic('flame', 20, sk ? '#fff' : '#B8A9A0') + '</span><b>' + sk + ' hari</b><small>Streak</small></button>' +
        '<button class="h2c" data-act="misi">' + ring + '<b>' + mn + '/5</b><small>Misi</small></button>' +
        '<a class="h2c" href="#/ibadah"><span class="h2ci sky">' + ic('mosque', 20, '#2F6FA8') + '</span><b>' + (np ? np.name + ' ' + np.label : 'Atur lokasi') + '</b><small>' + (np ? countdown(np) : 'Jadwal sholat') + '</small></a>' +
      '</div></section>' +
      '<section class="pad"><a class="hset h2set" href="' + (st.last ? '#/setor/' + st.last.s : '#/setor') + '"><span class="hsic">' + ic('mic', 28, '#2A2240') + '</span><span class="hstx"><b>Setor suara</b><span>' + (st.last ? 'Lanjut ' + esc(st.last.latin) + ' ' + st.last.from + '–' + st.last.to : 'Pilih surah, lalu baca hafalanmu') + '</span>' + WAVE_MINI + '</span><span class="hsch">' + char('ma', 'telunjuk', 132, '') + '</span></a></section>' +
      '<nav class="pad h2grid" aria-label="Menu">' + tiles.map(function (t) {
        var inner = '<span class="h2ti" style="background:' + t[3] + '">' + pic(t[2], t[4], t[5], 36) + '</span><span class="h2tl">' + t[1] + '</span>';
        return t[0] === 'more' ? '<button class="h2t" data-act="more">' + inner + '</button>' : '<a class="h2t" href="' + t[0] + '">' + inner + '</a>';
      }).join('') + '</nav>' +
      '</div><div class="hcol">' +
      '<section class="pad" id="h2misi"><div class="hmisi h2misi"><div class="row" style="gap:12px">' + ring + '<div style="flex:1;min-width:0"><b style="font-size:16px">Misi hari ini</b><div class="muted" style="font-size:12.5px">' + (mn === 5 ? 'Masya Allah, semua selesai!' : 'Tinggal ' + (5 - mn) + ' misi lagi') + '</div></div><button class="h2more" data-act="mall" aria-expanded="false">Lihat semua</button></div>' +
        '<ul class="mlist" id="h2ml">' + show.map(mrow).join('') + '</ul></div></section>' +
      '<section class="pad"><div class="hhab h2ayh"><div id="ayh" style="flex:1;min-width:0"><div class="hhl">Ayat hari ini</div><p class="hhtr">Memuat…</p></div></div></section>' +
      '</div></div></div>' + nav('#/'));
    $app.querySelector('[data-act="more"]').addEventListener('click', moreSheet);
    $app.querySelector('[data-act="mall"]').addEventListener('click', function () {
      var open = this.getAttribute('aria-expanded') === 'true';
      document.getElementById('h2ml').innerHTML = (open ? show : m).map(mrow).join('');
      this.setAttribute('aria-expanded', open ? 'false' : 'true'); this.textContent = open ? 'Lihat semua' : 'Sembunyikan';
    });
    $app.querySelector('[data-act="misi"]').addEventListener('click', function () { var e = document.getElementById('h2misi'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $app.querySelector('[data-act="streak"]').addEventListener('click', function () { openSheet(streakCard().replace('class="hstk"', 'class="hstk" style="margin:0;border:0;padding:0"') + '<p class="muted" style="font-size:13px;margin:12px 0 0">Hari dihitung saat kamu setor, belajar membaca, menulis huruf, bermain game huruf, atau menyelesaikan pelajaran.</p>'); });
    homeAyah(); pushWidget();
  }
  function home() {
    if (st.home2 || /beranda=baru/.test(location.search)) return home2();
    var done = st.days[today()] || 0, due = dueList(), dueN = Object.keys(due).reduce(function (n, s) { return n + due[s].length; }, 0);
    var hr = new Date().getHours(), salam = hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Selamat siang' : hr < 18 ? 'Selamat sore' : 'Selamat malam';
    var nm = st.name || 'Sahabat FaMa', ini = esc((st.name || 'F').trim().charAt(0).toUpperCase());
    var dg = dailyGame(), dDone = st.daily && st.daily.day === today(), pct = Math.min(1, done / (st.target || 5));
    var cont = st.last
      ? '<a class="card row" href="#/setor/' + st.last.s + '" style="color:var(--ink)"><span class="num ar" style="width:56px;height:56px;border-radius:18px;font-size:20px;font-weight:400">' + esc(st.last.name) + '</span><span style="flex:1"><span class="muted" style="font-size:12px;font-weight:600">Lanjutkan setoran</span><br><b style="font-size:16px">' + esc(st.last.latin) + ' ' + st.last.from + ' sampai ' + st.last.to + '</b></span>' + ic('mic', 22, '#6A55C2') + '</a>'
      : '<div class="card"><b>Belum ada setoran</b><p class="muted" style="margin:4px 0 12px;font-size:14px">Pilih surah yang sedang kamu hafal, lalu setor dengan suaramu.</p><a class="btn pur block" href="#/surah?setor=1">Pilih surah</a></div>';
    var dueCard = dueN ? '<a class="card row" href="#/koleksi" style="color:var(--ink);background:var(--roseT);border-color:#EBC5C7"><span style="flex:1"><b>Ulang ' + dueN + ' ayat hari ini</b><br><span class="muted" style="font-size:12px">Supaya hafalan tetap kuat</span></span>' + ic('repeat', 22, '#8C4A52') + '</a>' : '';
    view('<div class="screen hhome">' +
      '<header class="hhead"><a class="hav" href="#/atur" aria-label="Pengaturan profil">' + ini + '</a><div style="flex:1;min-width:0"><div class="hsal">' + salam + '!</div><h1>' + esc(nm) + '</h1></div><a class="hbell' + (NOTIF().on ? '' : ' off') + '" href="#/notif" aria-label="Notifikasi' + (notifUnread() ? ', ' + notifUnread() + ' belum dibaca' : '') + '">' + ic('bell', 20, NOTIF().on ? '#54409F' : '#6B6480') + (notifUnread() ? '<i class="hbdot">' + Math.min(9, notifUnread()) + '</i>' : '') + '</a><a class="hstars" href="#/game" aria-label="' + st.stars + ' bintang, buka game">' + ic('star', 17, '#fff', true) + '<b>' + st.stars + '</b></a></header>' +
      '<div class="hcols"><div class="hcol">' +
      '<section class="pad"><div class="hhab rise"><div id="ayh" style="flex:1;min-width:0"><div class="hhl">Ayat hari ini</div><p class="hhtr">Memuat…</p></div><div class="hhchar">' + duoOr('home', 168, char('fa', 'salam', 170, 'Fa melambaikan tangan')) + '</div></div></section>' +
      '<nav class="pad hcats rise d2" aria-label="Menu utama">' +
        '<a class="hset" href="#/setor"><span class="hsic">' + ic('mic', 28, '#2A2240') + '</span><span class="hstx"><b>Setor suara</b><span>' + 'Pilih surah, lalu baca hafalanmu. Ma ikut mendengarkan.' + '</span>' + WAVE_MINI + '</span><span class="hsch">' + char('ma', 'telunjuk', 150, '') + '</span></a>' +
        '<a class="hmini" href="#/hal/' + (st.lastPage || 1) + '">' + ic('book', 26, '#54409F') + '<b>Mushaf</b><span>Lanjut halaman ' + (st.lastPage || 1) + '</span></a>' +
        '<button class="hmini sage" data-act="more">' + ic('grid', 26, '#3F5F45') + '<b>Lainnya</b><span>Game, kiblat, dzikir</span></button>' +
      '</nav>' +
      '<section class="pad rise d3">' + streakCard() + '</section>' +
      '<section class="pad rise d3">' + misiCard() + '</section>' +
      '</div><div class="hcol">' +
      (function () { var sm = window.FaMaBelajar ? window.FaMaBelajar.summary(st) : { kelas: '', kata: '' };
        var iq = window.FaMaIqro ? window.FaMaIqro.summary(st) : { text: '', tulis: 0 };
        return '<div class="pad hsec rise d4"><h2>Belajar</h2></div><nav class="pad hbel rise d4" aria-label="Belajar">' +
          '<a class="hbl" href="#/iqro" style="--hc:#FBF0E6;--hb:#EBD7BE">' + pic('iqro', '#F2C96B', '#B4486A', 44) + '<b>Belajar Membaca</b><span>' + esc(iq.text) + '</span></a>' +
          '<a class="hbl" href="#/tulis" style="--hc:#F6E3E2;--hb:#EBC5C7">' + pic('tulis', '#E8B4B8', '#8C4A52', 44) + '<b>Latih Menulis</b><span>' + (iq.tulis ? iq.tulis + ' dari 28 huruf' : 'Lihat, jiplak, lalu tulis huruf') + '</span></a>' +
          '<a class="hbl" href="#/kelas" style="--hc:#EEE8FA;--hb:#D9CFF2">' + pic('tajwid', '#CBBDEB', '#D9A0A4', 44) + '<b>Kelas Tajwid</b><span>' + esc(sm.kelas) + '</span></a>' +
          '<a class="hbl" href="#/kata" style="--hc:#E3ECE1;--hb:#C9D9C6">' + pic('kosakata', '#A9BFA8', '#3F5F45', 44) + '<b>Kata Al-Qur\'an</b><span>' + esc(sm.kata) + '</span></a></nav>' +
          '<section class="pad rise d4"><a class="hgames" href="#/game"><span class="hgic">' + ic('game', 26, '#fff') + '</span><span style="flex:1;min-width:0"><b>Games</b><span>Balon Huruf, Pasang Huruf, dan permainan ayat</span></span><span class="hgar ar" aria-hidden="true">بَ تَ</span></a></section>'; })() +
      '<div class="pad hsec rise d4"><h2>Untuk kamu hari ini</h2></div>' +
      '<div class="pad hlist rise d4">' + prayerCard() + dzikirCards() + '</div>' +
      '</div></div></div>' + nav('#/'));
    $app.querySelector('[data-act="more"]').addEventListener('click', moreSheet);
    homeAyah(); pushWidget();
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

  /* ---------- layar: Mushaf (progres tahsin + daftar surah dan juz) ---------- */
  function readStats() {
    var R = st.readPg || {}, n = Object.keys(R).length, td = today(), todayN = 0;
    Object.keys(R).forEach(function (k) { if (R[k] === td) todayN++; });
    var days = {}; Object.keys(R).forEach(function (k) { days[R[k]] = 1; });
    var streak = 0, d = new Date(); if (!days[ymd(d)]) d.setDate(d.getDate() - 1);
    while (days[ymd(d)]) { streak++; d.setDate(d.getDate() - 1); }
    return { n: n, pct: Math.round(n / 604 * 1000) / 10, today: todayN, streak: streak, R: R };
  }
  function ring(pct, size, sw) {
    var r = (size - sw) / 2, c = 2 * Math.PI * r, off = c * (1 - Math.min(100, pct) / 100);
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="' + sw + '"/><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="#54409F" stroke-width="' + sw + '" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>';
  }
  /* cari ayat berdasarkan kata di terjemahan atau teks Arab (semua 114 surah, tanpa internet) */
  var srchTok = 0;
  function normAr(t) { return (window.FaMaMatch ? FaMaMatch.normalize(t) : t); }
  function ayatSearch(t, hasSurah) {
    var tok = ++srchTok, lst = document.getElementById('lst'); if (!lst) return;
    var box = document.getElementById('srch');
    if (!box) { box = document.createElement('section'); box.id = 'srch'; box.className = 'pad srch'; lst.parentNode.insertBefore(box, hasSurah ? lst.nextSibling : lst); }
    if (!hasSurah) lst.innerHTML = '';
    box.innerHTML = '<div class="srh">Ayat yang memuat “' + esc(t) + '”</div><div class="loading" style="padding:14px"><span class="spin"></span></div>';
    clearTimeout(window.__st);
    window.__st = setTimeout(function () {
      var all = []; for (var i = 1; i <= 114; i++) all.push(i);
      Promise.all([getIndex()].concat(all.map(getSurah))).then(function (r) {
        if (tok !== srchTok) return;
        var idx = r[0], isAr = /[\u0600-\u06FF]/.test(t), nt = isAr ? normAr(t) : t, hits = [], total = 0;
        r.slice(1).forEach(function (d) {
          d.ayat.forEach(function (ar, i) {
            var ok = isAr ? normAr(ar).indexOf(nt) >= 0 : d.id[i].toLowerCase().indexOf(nt) >= 0;
            if (ok) { total++; if (hits.length < 60) hits.push([d.n, i + 1, d.latin, d.id[i]]); }
          });
        });
        var mk = function (txt) { var lo = txt.toLowerCase(), k = lo.indexOf(t), a0 = Math.max(0, k - 50), cut = (a0 ? '…' : '') + txt.slice(a0, k + t.length + 90) + (k + t.length + 90 < txt.length ? '…' : ''); return k < 0 || isAr ? esc(txt.slice(0, 150)) + (txt.length > 150 ? '…' : '') : esc(cut).replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), function (m) { return '<mark>' + m + '</mark>'; }); };
        box.innerHTML = '<div class="srh">' + (total ? total + ' ayat memuat “' + esc(t) + '”' + (total > hits.length ? ' (ditampilkan ' + hits.length + ')' : '') : 'Tidak ada ayat yang memuat “' + esc(t) + '”') + '</div>' +
          hits.map(function (h) { return '<a class="srow" href="#/mushaf/' + h[0] + '?a=' + h[1] + '"><span class="srn">' + h[0] + ':' + h[1] + '</span><span style="flex:1;min-width:0"><b>' + esc(h[2]) + ' ayat ' + h[1] + '</b><span>' + mk(h[3]) + '</span></span></a>'; }).join('');
      }).catch(function () { box.innerHTML = '<div class="srh">Pencarian gagal. Coba lagi.</div>'; });
    }, 250);
  }
  function mushafHome() {
    loadingView('Memuat mushaf…');
    Promise.all([getIndex(), getMeta()]).then(function (res) {
      var idx = res[0], meta = res[1], tab = st.mtab || 'surah', S = readStats();
      var lp = st.lastPage || 1, lastS = 1;
      meta.surahPage.forEach(function (pg, i) { if (pg <= lp) lastS = i + 1; });
      function pagesOf(s) { var a = meta.surahPage[s - 1], b = s < 114 ? meta.surahPage[s] : 605; return [a, Math.max(a, b - (b > a ? 1 : 0))]; }
      function frac(a, b) { var n = 0; for (var p = a; p <= b; p++) if (S.R[p]) n++; return n / (b - a + 1); }
      var hero = '<section class="mhero" id="mhero"><div class="mhx">' +
        '<div class="mring">' + ring(S.pct, 92, 9) + '<span><b>' + (S.pct < 10 ? S.pct.toFixed(1) : Math.round(S.pct)) + '%</b><i>khatam</i></span></div>' +
        '<div style="flex:1;min-width:0"><div class="mlab">Progres tahsin</div><div class="mbig">' + S.n + ' <small>/ 604 halaman</small></div>' +
        '<div class="mchips"><span>' + ic('book', 13, '#54409F') + S.today + ' hlm hari ini</span><span>' + ic('flame', 13, '#54409F') + S.streak + ' hari rutin</span></div></div></div>' +
        '<div class="mcont"><div style="flex:1;min-width:0"><div class="mlab">Terakhir dibaca</div><b class="mlast">' + esc(idx[lastS - 1][2]) + ' · hlm ' + lp + '</b></div><a class="btn ink" href="#/hal/' + lp + '" style="height:44px;font-size:14px;padding:0 16px">Lanjutkan</a></div>' +
        '</section><div class="mmini" id="mmini" aria-hidden="true"><span class="mmr">' + ring(S.pct, 36, 5) + '</span><span style="flex:1;min-width:0"><b>' + S.n + '/604 hlm</b> · ' + esc(idx[lastS - 1][2]) + ' hlm ' + lp + '</span><a class="btn ink" href="#/hal/' + lp + '" style="height:36px;font-size:13px;padding:0 12px">Lanjut</a></div>';
      view('<div class="screen" style="padding-bottom:110px"><header class="topbar" style="padding-left:20px"><h1 style="font-size:24px;font-weight:800;flex:1">Mushaf</h1></header>' +
        '<div class="pad">' + hero + '</div>' +
        '<div class="pad" style="margin-top:14px"><label class="sr" for="q">Cari surah atau ayat</label><input id="q" type="search" placeholder="Cari surah, atau kata di ayat (mis. sabar)" autocomplete="off"></div>' +
        '<div class="pad"><div class="seg" role="tablist" aria-label="Tampilan"><button role="tab" data-tab="surah" aria-selected="' + (tab === 'surah') + '">Surah</button><button role="tab" data-tab="juz" aria-selected="' + (tab === 'juz') + '">Juz</button></div></div>' +
        '<div class="pad mgrid" id="lst"></div></div>' + nav('#/surah'));
      var $q = document.getElementById('q'), $l = document.getElementById('lst');
      function draw() {
        var t = $q.value.trim().toLowerCase();
        if (tab === 'juz' && !t) {
          $l.className = 'pad mgrid j';
          $l.innerHTML = meta.juzPage.map(function (pg, i) {
            var end = i < 29 ? meta.juzPage[i + 1] - 1 : 604, f = frac(pg, end);
            return '<a class="mcard" href="#/hal/' + pg + '"><span class="mnum">' + (i + 1) + '</span><b>Juz ' + (i + 1) + '</b><span class="ar mjar">' + JUZN[i] + '</span><span class="mbar"><i style="width:' + Math.round(f * 100) + '%"></i></span></a>';
          }).join('');
          return;
        }
        $l.className = 'pad mgrid';
        var rows = idx.filter(function (r) { return !t || String(r[0]) === t || r[2].toLowerCase().indexOf(t) >= 0 || r[3].toLowerCase().indexOf(t) >= 0; });
        if (t.length >= 3 && !/^\d+$/.test(t)) { ayatSearch(t, rows.length); if (!rows.length) return; }
        else { var sr = document.getElementById('srch'); if (sr) sr.remove(); }
        $l.innerHTML = rows.length ? rows.map(function (r) {
          var pr = pagesOf(r[0]), f = frac(pr[0], pr[1]);
          return '<a class="mcard" href="#/hal/' + meta.surahPage[r[0] - 1] + '"><span class="mtop"><span class="mnum">' + r[0] + '</span><span class="ar msar">' + esc(r[1]) + '</span></span><b>' + esc(r[2]) + '</b><span class="mmeta">' + esc(r[3]) + ' · ' + r[4] + ' ayat</span><span class="mbar"><i style="width:' + Math.round(f * 100) + '%"></i></span></a>';
        }).join('') : '<div class="empty" style="grid-column:1/-1">Surah tidak ditemukan. Coba ketik nama lain, misalnya "Mulk" atau nomor "67".</div>';
      }
      $q.addEventListener('input', draw);
      $app.querySelectorAll('[data-tab]').forEach(function (b) {
        b.addEventListener('click', function () { tab = st.mtab = b.dataset.tab; save(); $app.querySelectorAll('[data-tab]').forEach(function (x) { x.setAttribute('aria-selected', x === b); }); draw(); });
      });
      draw();
      var h = document.getElementById('mhero');
      var mini = document.getElementById('mmini');
      document.body.appendChild(mini);
      var onS = function () {
        if (!document.body.contains(h)) { window.removeEventListener('scroll', onS); if (mini.parentNode) mini.remove(); return; }
        var show = h.getBoundingClientRect().bottom < 40;
        mini.classList.toggle('on', show); mini.setAttribute('aria-hidden', !show);
      };
      window.addEventListener('scroll', onS, { passive: true }); onS();
    }).catch(function () { errorView('Mushaf gagal dimuat.'); });
  }

  /* ---------- pengaturan murottal ---------- */
  var MUR_GO = null; /* {list, i, rleft} lanjutan pemutaran setelah pindah surah */
  function murSheet(cur) {
    var m = MUR();
    getIndex().then(function (idx) {
      if (!m.from) m.from = [cur || 1, 1];
      if (!m.to) m.to = [cur || 1, idx[(cur || 1) - 1][4]];
      var sOpt = function (sel) { return idx.map(function (r) { return '<option value="' + r[0] + '"' + (r[0] === sel ? ' selected' : '') + '>' + r[0] + '. ' + esc(r[2]) + '</option>'; }).join(''); };
      var step = function (id, label, sub, val) { return '<div class="murow"><div style="flex:1;min-width:0"><b>' + label + '</b><span id="' + id + 's">' + sub + '</span></div><button class="mstep" data-st="' + id + '" data-d="-1" aria-label="Kurangi">' + ic('minus', 18, '#54409F') + '</button><output id="' + id + 'v">' + val + '</output><button class="mstep" data-st="' + id + '" data-d="1" aria-label="Tambah">' + ic('plus', 18, '#54409F') + '</button></div>'; };
      var tog = function (k, label, sub) { return '<div class="murow"><div style="flex:1;min-width:0"><b>' + label + '</b><span>' + sub + '</span></div><button class="sw2" role="switch" data-mt="' + k + '" aria-checked="' + !!m[k] + '" aria-label="' + label + '"><i></i></button></div>'; };
      var repTxt = function (n) { return n > 1 ? 'Diulang ' + n + ' kali' : 'Tanpa ulangan'; };
      openSheet('<h2 style="font-size:20px;margin:0 0 12px">Pengaturan murottal</h2>' +
        '<div class="mursec">Qari</div><div class="murq" role="radiogroup" aria-label="Qari">' + QARI.map(function (q) { return '<button role="radio" data-q="' + q[0] + '" aria-checked="' + (q[0] === st.qari) + '"><i></i><span><b>' + esc(q[1].replace(/ \(.*\)$/, '')) + '</b><small>Riwayat Hafs' + (/\(/.test(q[1]) ? ' · ' + q[1].replace(/^.*\((.*)\)$/, '$1') : ' · Murottal') + '</small></span></button>'; }).join('') + '</div>' +
        '<div class="murline"></div>' +
        step('rp', 'Ulangi tiap ayat', repTxt(m.rep), m.rep + '×') +
        step('rr', 'Ulangi seluruh rentang', m.rrep > 1 ? 'Rentang diputar ' + m.rrep + ' kali' : 'Berlaku saat memutar rentang', m.rrep + '×') +
        '<div class="mursec" style="margin-top:12px">Susun rentang sendiri</div>' +
        '<div class="murrng"><label><span>Dari</span><select id="mfS">' + sOpt(m.from[0]) + '</select><input id="mfA" type="number" inputmode="numeric" min="1" value="' + m.from[1] + '" aria-label="Ayat awal"></label>' +
        '<label><span>Sampai</span><select id="mtS">' + sOpt(m.to[0]) + '</select><input id="mtA" type="number" inputmode="numeric" min="1" value="' + m.to[1] + '" aria-label="Ayat akhir"></label></div>' +
        '<button class="btn pur block" data-mgo style="height:50px;border-radius:16px;margin-top:10px">' + ic('play', 16, '#fff', true) + ' Putar rentang</button>' +
        '<div class="murline"></div><div class="mursec">Playlist surah</div><p class="muted" style="font-size:12.5px;margin:-2px 0 10px;line-height:1.5">Susun surah apa saja dengan urutan bebas. Atur berapa kali tiap surah diulang.</p><div id="plbox"></div>' +
        '<div class="murline"></div>' +
        step('sp', 'Kecepatan baca', m.speed === 1 ? 'Normal' : m.speed < 1 ? 'Lebih pelan, bagus untuk menghafal' : 'Lebih cepat', m.speed.toFixed(2).replace('.', ',') + '×') +
        '<div class="murline"></div>' +
        tog('follow', 'Ikuti bacaan', 'Daftar bergulir sendiri ke ayat yang sedang dibacakan') +
        tog('next', 'Lanjut ke surah berikutnya', 'Bacaan tidak berhenti di akhir surah') +
        tog('tr', 'Bacakan terjemahan', 'Dibacakan suara HP sesudah tiap ayat'));
      var sh = sheetEl, PL = plGet();
      var PRESET = [['Tiga Qul', [[112, 3], [113, 3], [114, 3]]], ['Sebelum tidur', [[32, 1], [67, 1]]], ['Malam Jumat', [[18, 1]]], ['Juz 30 pendek', [[93, 1], [94, 1], [95, 1], [97, 1], [103, 1], [108, 1], [110, 1], [112, 1], [113, 1], [114, 1]]]];
      function plRender() {
        var box = sh.querySelector('#plbox'); if (!box) return;
        var tot = PL.items.reduce(function (n, x) { return n + idx[x.s - 1][4] * x.rep; }, 0);
        box.innerHTML = (PL.items.length ? '<ol class="plist">' + PL.items.map(function (x, i) {
          return '<li><span class="plno">' + (i + 1) + '</span><span class="plnm"><b>' + esc(idx[x.s - 1][2]) + '</b><small>' + idx[x.s - 1][4] + ' ayat</small></span>' +
            '<span class="plrep"><button data-pl="dn" data-i="' + i + '" aria-label="Kurangi ulangan ' + esc(idx[x.s - 1][2]) + '">' + ic('minus', 14, '#54409F') + '</button><output>' + x.rep + '×</output><button data-pl="up" data-i="' + i + '" aria-label="Tambah ulangan ' + esc(idx[x.s - 1][2]) + '">' + ic('plus', 14, '#54409F') + '</button></span>' +
            '<span class="plmv"><button data-pl="mu" data-i="' + i + '" aria-label="Naikkan"' + (i ? '' : ' disabled') + '>' + ic('chevron', 14, '#54409F') + '</button><button data-pl="md" data-i="' + i + '" aria-label="Turunkan"' + (i < PL.items.length - 1 ? '' : ' disabled') + '>' + ic('chevron', 14, '#54409F') + '</button></span>' +
            '<button class="plx" data-pl="rm" data-i="' + i + '" aria-label="Hapus ' + esc(idx[x.s - 1][2]) + '">' + ic('close', 14, '#8C4A52') + '</button></li>';
        }).join('') + '</ol>' : '<div class="plpre"><span>Coba mulai dari:</span>' + PRESET.map(function (p0, k) { return '<button class="chip" data-pre="' + k + '">' + p0[0] + '</button>'; }).join('') + '</div>') +
          '<div class="pladd"><select id="plAdd" aria-label="Pilih surah">' + sOpt(PL.last || 1) + '</select><button class="btn soft" data-pl="add" style="height:46px;border-radius:14px;padding:0 14px">' + ic('plus', 16) + 'Tambah</button></div>' +
          (PL.items.length ? '<div class="murow" style="margin-top:6px"><div style="flex:1;min-width:0"><b>Ulangi playlist</b><span>' + (PL.loop ? (PL.loop > 1 ? 'Diputar ' + PL.loop + ' kali' : 'Sekali putar') : 'Terus berulang sampai dihentikan') + '</span></div><button class="mstep" data-pl="ldn" aria-label="Kurangi">' + ic('minus', 18, '#54409F') + '</button><output>' + (PL.loop ? PL.loop + '×' : '∞') + '</output><button class="mstep" data-pl="lup" aria-label="Tambah">' + ic('plus', 18, '#54409F') + '</button></div>' +
            '<div class="row" style="gap:8px;margin-top:10px"><button class="btn line" data-pl="clr" style="height:50px;border-radius:16px;padding:0 14px">Kosongkan</button><button class="btn pur" data-pl="go" style="flex:1;height:50px;border-radius:16px">' + ic('play', 16, '#fff', true) + ' Putar playlist · ' + tot + ' ayat</button></div>' : '');
      }
      plRender();
      sh.addEventListener('click', function (e) {
        var pb = e.target.closest('[data-pl],[data-pre]');
        if (pb) {
          var k3 = pb.dataset.pl, i3 = +pb.dataset.i, it3 = PL.items[i3];
          if (pb.dataset.pre != null) PL.items = PRESET[+pb.dataset.pre][1].map(function (x) { return { s: x[0], rep: x[1] }; });
          else if (k3 === 'add') { var sv = +sh.querySelector('#plAdd').value; if (PL.items.length >= 40) { toast('Playlist paling banyak 40 surah.'); return; } PL.items.push({ s: sv, rep: 1 }); PL.last = Math.min(114, sv + 1); toast(idx[sv - 1][2] + ' ditambahkan'); }
          else if (k3 === 'up') it3.rep = Math.min(20, it3.rep + 1);
          else if (k3 === 'dn') it3.rep = Math.max(1, it3.rep - 1);
          else if (k3 === 'rm') PL.items.splice(i3, 1);
          else if (k3 === 'mu' && i3 > 0) PL.items.splice(i3 - 1, 0, PL.items.splice(i3, 1)[0]);
          else if (k3 === 'md' && i3 < PL.items.length - 1) PL.items.splice(i3 + 1, 0, PL.items.splice(i3, 1)[0]);
          else if (k3 === 'lup') PL.loop = PL.loop === 0 ? 0 : PL.loop >= 10 ? 0 : PL.loop + 1;
          else if (k3 === 'ldn') PL.loop = PL.loop === 0 ? 10 : Math.max(1, PL.loop - 1);
          else if (k3 === 'clr') PL.items = [];
          else if (k3 === 'go') { plPlay(PL, idx); closeSheet(); return; }
          save(); FX.play('tap'); plRender(); return;
        }
        var q = e.target.closest('[data-q]');
        if (q) { st.qari = q.dataset.q; save(); if (QSURAH[st.qari]) loadTiming(st.qari); sh.querySelectorAll('[data-q]').forEach(function (b) { b.setAttribute('aria-checked', b === q); }); var ps = document.getElementById('plS'); if (ps) ps.textContent = qariName(); toast('Qari: ' + qariName()); return; }
        var b = e.target.closest('[data-st]');
        if (b) {
          var d = +b.dataset.d, k = b.dataset.st;
          if (k === 'rp') { m.rep = Math.max(1, Math.min(10, m.rep + d)); sh.querySelector('#rpv').textContent = m.rep + '×'; sh.querySelector('#rps').textContent = repTxt(m.rep); if (play) play.rep = m.rep; }
          if (k === 'rr') { m.rrep = Math.max(1, Math.min(10, m.rrep + d)); sh.querySelector('#rrv').textContent = m.rrep + '×'; sh.querySelector('#rrs').textContent = m.rrep > 1 ? 'Rentang diputar ' + m.rrep + ' kali' : 'Berlaku saat memutar rentang'; }
          if (k === 'sp') { m.speed = Math.max(0.5, Math.min(2, Math.round((m.speed + d * 0.25) * 100) / 100)); sh.querySelector('#spv').textContent = m.speed.toFixed(2).replace('.', ',') + '×'; sh.querySelector('#sps').textContent = m.speed === 1 ? 'Normal' : m.speed < 1 ? 'Lebih pelan, bagus untuk menghafal' : 'Lebih cepat'; applySpeed(); }
          save(); FX.play('tap'); return;
        }
        var t = e.target.closest('[data-mt]');
        if (t) { var k2 = t.dataset.mt; m[k2] = !m[k2]; t.setAttribute('aria-checked', m[k2]); if (k2 === 'tr' && play) play.tr = m.tr; save(); return; }
        if (e.target.closest('[data-mgo]')) {
          var fs = +sh.querySelector('#mfS').value, fa = +sh.querySelector('#mfA').value || 1, ts = +sh.querySelector('#mtS').value, ta = +sh.querySelector('#mtA').value || 1;
          fa = Math.max(1, Math.min(idx[fs - 1][4], fa)); ta = Math.max(1, Math.min(idx[ts - 1][4], ta));
          if (ts < fs || (ts === fs && ta < fa)) { toast('Ayat akhir harus sesudah ayat awal.'); return; }
          var list = []; for (var x = fs; x <= ts; x++) { var a0 = x === fs ? fa : 1, a1 = x === ts ? ta : idx[x - 1][4]; for (var y = a0; y <= a1; y++) list.push([x, y]); }
          if (list.length > 2000) { toast('Rentang terlalu panjang. Pilih paling banyak sekitar 2000 ayat.'); return; }
          m.from = [fs, fa]; m.to = [ts, ta]; save();
          MUR_GO = { list: list, i: 0, rleft: m.rrep, range: true };
          closeSheet();
          if (location.hash === '#/mushaf/' + fs) { var ev = new Event('murgo'); document.dispatchEvent(ev); } else location.hash = '#/mushaf/' + fs;
        }
      });
    });
  }

  /* playlist: daftar surah dengan ulangan sendiri-sendiri, urutan bebas */
  function plGet() { var p0 = st.plist || (st.plist = { items: [], loop: 1 }); if (p0.loop == null) p0.loop = 1; return p0; }
  var PL_ON = null;
  function plPlay(P, idx) {
    var list = [], marks = [];
    P.items.forEach(function (x, k) { for (var r = 0; r < x.rep; r++) for (var a = 1; a <= idx[x.s - 1][4]; a++) { list.push([x.s, a]); marks.push(k); } });
    if (!list.length) return;
    if (list.length > 6000) { toast('Playlist terlalu panjang. Kurangi ulangan atau surahnya.'); return; }
    PL_ON = { marks: marks, n: P.items.length, names: P.items.map(function (x) { return idx[x.s - 1][2]; }) };
    MUR_GO = { list: list, i: 0, rleft: P.loop || 9999, range: true, pl: true };
    var fs = list[0][0];
    if (location.hash === '#/mushaf/' + fs) document.dispatchEvent(new Event('murgo')); else location.hash = '#/mushaf/' + fs;
  }

  /* ---------- layar: mushaf per ayat ---------- */
  function ayahMark(a) { return '<span class="amk" aria-label="akhir ayat ' + a + '"><svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18.0 1.5 L23.1 5.8 L29.7 6.3 L30.2 12.9 L34.5 18.0 L30.2 23.1 L29.7 29.7 L23.1 30.2 L18.0 34.5 L12.9 30.2 L6.3 29.7 L5.8 23.1 L1.5 18.0 L5.8 12.9 L6.3 6.3 L12.9 5.8Z" stroke-linejoin="round"/><circle cx="18" cy="18" r="10.5"/></svg><b>' + a + '</b></span>'; }
  function mushaf(n, q) {
    loadingView('Memuat surah…');
    var goA = +((/(?:^|[?&])a=(\d+)/.exec(q || '') || [])[1] || 0);
    markRead('s' + n);
    Promise.all([getSurah(n), getIndex(), getQC(n)]).then(function (res) {
      var s = res[0], idx = res[1], rep = 1;
      var tabs = ''; for (var k = Math.max(1, n - 4); k <= Math.min(114, n + 4); k++) tabs += '<a href="#/mushaf/' + k + '"' + (k === n ? ' class="on" aria-current="page"' : '') + '>' + esc(idx[k - 1][2]) + '</a>';
      var bism = (n !== 1 && n !== 9) ? '<div class="aybs ar">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</div>' : '';
      view('<div id="mu"><div class="screen" style="padding-bottom:130px">' + topbar(esc(s.latin), esc(s.arti) + ' · ' + s.count + ' ayat', '#/surah', '<a class="btn rose" style="height:44px;font-size:14px;padding:0 14px" href="#/setor/' + n + '">' + ic('mic', 18, '#2A2240') + 'Setor</a>') +
        '<nav class="stabs" aria-label="Surah lain">' + tabs + '</nav>' +
        '<div class="aytools"><a class="chip" href="#" data-act="topage">' + ic('pages', 16) + 'Halaman</a><button class="chip" data-act="lt" aria-pressed="' + (st.showLt !== false) + '">Latin</button><button class="chip" data-act="tr" aria-pressed="' + st.showTr + '">Terjemah</button><button class="chip" data-act="tj" aria-pressed="' + !!st.ayTj + '">Tajwid</button><button class="chip" data-act="night" aria-pressed="' + !!st.night + '" aria-label="Mode malam">' + ic('moon', 16) + '</button><button class="chip" data-act="mur">' + ic('ear', 16) + 'Murottal</button><button class="chip" data-act="font" aria-label="Ganti ukuran huruf Arab">Aa</button></div>' +
        '<div class="pad" id="ayat">' + bism + s.ayat.map(function (t, i) {
          var a = i + 1, r = rec(n, a), stt = r ? (r.st === 'lancar' ? '<span class="aystat ok">' + ic('check', 13, '#3F5F45') + 'Lancar</span>' : '<span class="aystat">Sedang dihafal</span>') : '';
          var lat = qcLatin(n, a);
          return '<article class="ayc" id="a' + a + '"><p class="ar" data-raw="' + a + '">' + (st.ayTj ? TJ.toHTML(t, qcTJ(n, a)).html : esc(t)) + ' ' + ayahMark(a) + '</p>' + (lat ? '<p class="aylt"' + (st.showLt === false ? ' hidden' : '') + '>' + esc(lat) + '</p>' : '') + '<div class="aytr"' + (st.showTr ? '' : ' hidden') + '>' + esc(s.id[i]) + '</div>' +
            '<div class="ayft">' + stt + '<span style="flex:1"></span><button class="aybtn" data-play="' + a + '" aria-label="Putar ayat ' + a + '">' + ic('play', 16, '#54409F', true) + '</button><button class="aybtn" data-more="' + a + '" aria-label="Pilihan ayat ' + a + '">' + ic('more', 20, '#54409F') + '</button></div></article>';
        }).join('') + '</div></div>' +
        '<section class="player pl2" id="pl" aria-label="Pemutar murottal"><div style="flex:1;min-width:0;line-height:1.35"><b id="plT">Murottal ' + esc(s.latin) + '</b><span id="plS">' + esc(qariName()) + '</span></div>' +
        '<button class="iconbtn" data-act="prev" aria-label="Ayat sebelumnya">' + ic('prev', 18, '#54409F', true) + '</button>' +
        '<button class="iconbtn ppb2" data-act="pp" id="ppB" aria-label="Putar">' + ic('play', 20, '#fff', true) + '</button>' +
        '<button class="iconbtn" data-act="next" aria-label="Ayat berikutnya">' + ic('next', 18, '#54409F', true) + '</button>' +
        '<button class="iconbtn" data-act="mur" aria-label="Pengaturan murottal">' + ic('list', 18, '#54409F') + '</button></section></div>');
      var on0 = $app.querySelector('.stabs .on'); if (on0) on0.scrollIntoView({ inline: 'center', block: 'nearest' });
      if (st.night || isDarkUI()) document.getElementById('mu').classList.add('night');
      if (goA) setTimeout(function () { var el = document.getElementById('a' + goA); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('found'); setTimeout(function () { el.classList.remove('found'); }, 2400); } }, 80);
      var cur = 1, all = s.ayat.map(function (_, i) { return i + 1; });
      function onAyah(a, on) {
        $app.querySelectorAll('.ayc.playing').forEach(function (x) { x.classList.remove('playing'); });
        var pp = document.getElementById('ppB');
        if (a) {
          cur = a; var el = document.getElementById('a' + a); if (el) { el.classList.add('playing'); if (MUR().follow) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
          var plTxt = ''; if (PL_ON && play && play.pl) { var mk = PL_ON.marks[play.i]; plTxt = 'Playlist ' + (mk + 1) + '/' + PL_ON.n + ' · '; }
          document.getElementById('plT').textContent = plTxt + 'Ayat ' + a + (MUR().rep > 1 ? ' · ulang ' + MUR().rep + 'x' : '') + (MUR().speed !== 1 ? ' · ' + MUR().speed + '×' : '');
        }
        if (pp) { pp.innerHTML = on ? ic('pause', 20, '#fff', true) : ic('play', 20, '#fff', true); pp.setAttribute('aria-label', on ? 'Jeda' : 'Putar'); }
        syncAyBtns(on);
      }
      /* tombol putar di tiap ayat ikut berubah: ayat yang sedang diputar menampilkan jeda */
      function syncAyBtns(on) {
        $app.querySelectorAll('#ayat [data-play]').forEach(function (b) {
          var me = +b.dataset.play === cur && !!play, playingNow = me && on;
          var want = playingNow ? 'pause' : 'play';
          if (b.dataset.ic !== want) { b.dataset.ic = want; b.innerHTML = ic(want, 16, '#54409F', true); }
          b.classList.toggle('on', me);
          b.setAttribute('aria-label', (playingNow ? 'Jeda ayat ' : me ? 'Lanjutkan ayat ' : 'Putar ayat ') + b.dataset.play);
        });
      }
      /* jeda betul-betul berhenti di titik itu; putar lagi meneruskan */
      function togglePause() {
        if (!play) return false;
        if (audio.paused) { audio.play().catch(function () {}); onAyah(cur, true); }
        else { audio.pause(); onAyah(cur, false); }
        return true;
      }
      var goNext = function () {
        if (MUR().next && n < 114) { MUR_GO = { list: null, i: 0, nextSurah: n + 1 }; location.hash = '#/mushaf/' + (n + 1); }
        else onAyah(null, false);
      };
      function playList(list, i, rleft, isRange, isPl) {
        playAyat(n, list, i, MUR().rep, function (it, on) {
          var sn = it ? it[0] : n, a = it ? it[1] : null;
          if (it && sn !== n) {
            if (MUR().follow) { MUR_GO = { list: list, i: play ? play.i : 0, rleft: play ? play.rleft : 1, range: isRange, pl: isPl }; location.hash = '#/mushaf/' + sn; return; }
            onAyah(null, true); return;
          }
          onAyah(a, on);
        }, { rrep: rleft || 1, tr: MUR().tr, onEnd: isRange ? null : goNext, pl: !!isPl });
        if (!isPl) PL_ON = null;
      }
      function from(a) { playList(all.map(function (x) { return [n, x]; }), a - 1, 1, false); }
      function resume() {
        var g = MUR_GO; MUR_GO = null; if (!g) return;
        if (g.nextSurah === n) { from(1); return; }
        if (g.list) playList(g.list, g.i, g.rleft, g.range, g.pl);
      }
      setTimeout(resume, 120);
      document.addEventListener('murgo', function h() { document.removeEventListener('murgo', h); if (document.getElementById('mu')) resume(); });
      document.getElementById('mu').addEventListener('click', function (e) {
        var p = e.target.closest('[data-play]'), mo = e.target.closest('[data-more]'), act = e.target.closest('[data-act]'), art = e.target.closest('.ayc');
        if (p) { if (+p.dataset.play === cur && play) togglePause(); else from(+p.dataset.play); return; }
        if (mo) { ayahMenu(n, +mo.dataset.more); return; }
        if (!act && art && !e.target.closest('a')) { ayahMenu(n, +art.id.slice(1)); return; }
        if (act && act.dataset.act === 'topage') { e.preventDefault(); getMeta().then(function (m) { location.replace('#/hal/' + m.surahPage[n - 1]); }); return; }
        if (!act) return;
        var k = act.dataset.act;
        if (k === 'pp') { if (!togglePause()) from(cur); }
        else if (k === 'prev') from(Math.max(1, cur - 1));
        else if (k === 'next') from(Math.min(s.count, cur + 1));
        else if (k === 'mur') murSheet(n);
        else if (k === 'tr') { st.showTr = !st.showTr; save(); act.setAttribute('aria-pressed', st.showTr); $app.querySelectorAll('.aytr').forEach(function (x) { x.hidden = !st.showTr; }); }
        else if (k === 'lt') { st.showLt = st.showLt === false; save(); act.setAttribute('aria-pressed', st.showLt); $app.querySelectorAll('.aylt').forEach(function (x) { x.hidden = !st.showLt; }); }
        else if (k === 'tj') { st.ayTj = !st.ayTj; save(); act.setAttribute('aria-pressed', st.ayTj); $app.querySelectorAll('#ayat p.ar[data-raw]').forEach(function (x) { var a2 = +x.dataset.raw, t2 = s.ayat[a2 - 1]; x.innerHTML = (st.ayTj ? TJ.toHTML(t2, qcTJ(n, a2)).html : esc(t2)) + ' ' + ayahMark(a2); }); if (st.ayTj) toast('Warna tajwid menyala'); }
        else if (k === 'night') { st.night = !st.night; save(); act.setAttribute('aria-pressed', st.night); document.getElementById('mu').classList.toggle('night', st.night); }
        else if (k === 'font') { st.arSize = st.arSize >= 36 ? 24 : st.arSize + 4; save(); document.documentElement.style.setProperty('--ar-size', st.arSize + 'px'); toast('Ukuran huruf Arab: ' + st.arSize); }
      });
    }).catch(function () { errorView('Surah gagal dimuat.'); });
  }
  /* lembar pilihan per ayat: ringkasan ayat dan tombol fitur */
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).catch(function () { return fallback(); });
    return Promise.resolve(fallback());
    function fallback() { var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { /* abaikan */ } ta.remove(); }
  }
  function amBtn(b, state) {
    if (!b || !document.body.contains(b)) return;
    var on = state === 'play';
    b.innerHTML = '<span>' + ic(on ? 'pause' : 'play', 22, '#54409F', true) + '</span>' + (on ? 'Jeda' : state === 'pause' ? 'Lanjutkan' : 'Putar');
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  }
  function ayahMenu(n, a, onClose) {
    closeSheet(); sheetClose = onClose || null;
    getSurah(n).then(function (s) {
      var text = s.ayat[a - 1], tr = s.id[a - 1], r = rec(n, a);
      var acts = [['play', 'Putar', 'play', true], ['setor', 'Setor', 'mic'], ['kata', 'Per kata', 'list'], ['tr', 'Terjemah', 'book'], ['tafsir', 'Tafsir', 'scroll'], ['tajwid', 'Tajwid', 'bulb'], ['copy', 'Salin', 'copy'], ['share', 'Bagikan', 'share']];
      sheetEl = document.createElement('div'); sheetEl.className = 'overlay';
      sheetEl.innerHTML = '<div class="sheet big amenu" role="dialog" aria-modal="true" aria-labelledby="amT"><div class="row" style="margin-bottom:12px"><h2 id="amT" style="font-size:22px;flex:1">' + esc(s.latin) + ' : ' + a + '</h2><button class="iconbtn" style="background:var(--tint)" data-x="close" aria-label="Tutup">' + ic('close', 20) + '</button></div>' +
        '<div class="amcard"><p class="ar">' + esc(text) + ' ' + ayahMark(a) + '</p><div class="aytr">' + esc(tr) + '</div>' + (r ? '<div style="margin-top:10px">' + (r.st === 'lancar' ? '<span class="aystat ok">' + ic('check', 13, '#3F5F45') + 'Sudah lancar</span>' : '<span class="aystat">Sedang dihafal</span>') + '</div>' : '') + '</div>' +
        '<div class="amacts" role="group" aria-label="Pilihan">' + acts.map(function (x) { return '<button data-am="' + x[0] + '"><span>' + ic(x[2], 22, '#54409F', x[3]) + '</span>' + x[1] + '</button>'; }).join('') + '</div></div>';
      document.body.appendChild(sheetEl); document.addEventListener('keydown', sheetKey);
      if (play && play.menu === n + ':' + a) amBtn(sheetEl.querySelector('[data-am="play"]'), audio.paused ? 'pause' : 'play');
      var ref = 'QS. ' + s.latin + ' : ' + a, full = text + '\n\n' + tr + '\n(' + ref + ')';
      sheetEl.addEventListener('click', function (e) {
        var x = e.target.closest('[data-x]'); if (e.target === sheetEl || x) { closeSheet(); return; }
        var b = e.target.closest('[data-am]'); if (!b) return;
        var k = b.dataset.am;
        if (k === 'play') {
          /* tombol putar di lembar ayat: putar, jeda, lanjut; ikon dan tulisannya ikut berubah */
          var mine = play && play.menu === n + ':' + a;
          if (mine && !audio.paused) { audio.pause(); amBtn(b, 'pause'); }
          else if (mine && audio.paused) { audio.play().catch(function () {}); amBtn(b, 'play'); }
          else {
            if (MP.st !== 'idle') mpStop();
            playAyat(n, [a], 0, MUR().rep, function (it, on) { amBtn(b, it && on ? 'play' : 'idle'); }, { tr: MUR().tr });
            if (play) play.menu = n + ':' + a;
          }
          return;
        }
        else if (k === 'setor') { sheetClose = null; closeSheet(); location.hash = '#/setor/' + n + '?dari=' + a; }
        else if (k === 'copy') copyText(full).then(function () { toast('Ayat disalin'); });
        else if (k === 'share') { if (navigator.share) navigator.share({ title: ref, text: full }).catch(function () {}); else copyText(full).then(function () { toast('Ayat disalin. Tempel di aplikasi chat untuk membagikan.'); }); }
        else { var cb = sheetClose; sheetClose = null; closeSheet(); openAyah(n, a, k, cb); }
      });
      sheetEl.querySelector('[data-x="close"]').focus();
    });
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
      '<div style="flex:1;position:relative;min-height:250px"><div id="maBox" style="position:absolute;left:22px;bottom:6px;z-index:1"></div><div class="bubble pop" id="bub" style="position:absolute;left:146px;right:18px;top:16px" aria-live="polite"></div>' +
      '</div>' +
      '<section class="dock">' + (hasVoice
        ? '<div class="vbox"><canvas id="vcv" aria-hidden="true"></canvas><div class="stat" id="stat" aria-live="polite">Ketuk mikrofon untuk mulai</div></div>' +
          '<div class="ctl">' +
          '<button class="cbtn" data-act="help"><span class="cb">' + ic('bulb', 24, '#54409F') + '</span><span class="cl">Bantu kata</span></button>' +
          '<div class="cmid"><div class="mic" id="mic"><button data-act="mic" aria-label="Mulai mendengarkan" id="micB">' + ic('mic', 32, '#2A2240') + '</button></div><span class="cl" id="micL">Mulai</span></div>' +
          '<button class="cbtn" data-act="nextA"><span class="cb">' + ic('next', 24, '#54409F') + '</span><span class="cl">Ayat berikut</span></button>' +
          '</div>' +
          '<div class="cmore"><button data-act="retry">' + ic('redo', 17, '#54409F') + 'Ulangi ayat</button><button data-act="listen">' + ic('ear', 17, '#54409F') + 'Dengar contoh</button></div>'
        : '<div style="font-size:14px;font-weight:600;color:var(--ink2);text-align:center">Mode tanpa suara: baca sendiri, lalu tandai.</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%"><button class="btn line" data-act="selfNo">Belum lancar</button><button class="btn ink" data-act="selfOk">Lancar</button></div>') +
      '</section></div>');
    sess.maOn = null; sess.lastHeard = Date.now(); sess.skip = 0; sess.prevStat = null;
    VW.attach(document.getElementById('vcv'));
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
  /* bintang kecil terbang dari tombol jawaban ke penghitung bintang */
  function starFly(from) {
    var pill = $app.querySelector('.gqtop .gpill'); if (!pill) return;
    var b = pill.querySelector('b'); if (b) b.textContent = st.stars;
    var bump = function () { pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump'); FX.play('star'); };
    if (REDUCE || !from) { bump(); return; }
    var a = from.getBoundingClientRect(), z = pill.getBoundingClientRect(), el = document.createElement('div');
    el.className = 'gfly'; el.innerHTML = ic('star', 26, '#E2B33C', true) + '<b>+1</b>';
    el.style.left = (a.left + a.width / 2 - 13) + 'px'; el.style.top = (a.top + a.height / 2 - 13) + 'px';
    document.body.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.style.transform = 'translate(' + (z.left + 10 - a.left - a.width / 2) + 'px,' + (z.top + 6 - a.top - a.height / 2) + 'px) scale(.7)'; el.style.opacity = '.4'; }); });
    setTimeout(function () { el.remove(); bump(); }, 620);
  }
  function streakPop(n) {
    if (!(n === 3 || n === 5 || n === 7 || n === 10)) return;
    var el = document.createElement('div'); el.className = 'gcombo'; el.setAttribute('role', 'status');
    el.innerHTML = ic('flame', 30, '#fff', true) + '<b>' + n + 'x beruntun!</b><span>' + (n >= 7 ? 'Luar biasa!' : n >= 5 ? 'Hebat sekali!' : 'Pertahankan!') + '</span>';
    $app.querySelector('.screen').appendChild(el);
    setTimeout(function () { el.remove(); }, 1400);
  }
  function soundBtn() { var on = st.gsound !== false; return '<button class="gsnd" data-act="snd" aria-pressed="' + on + '" aria-label="' + (on ? 'Matikan suara game' : 'Nyalakan suara game') + '">' + ic(on ? 'vol' : 'mute', 20, '#54409F') + '</button>'; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act="snd"]'); if (!b) return;
    st.gsound = st.gsound === false; save();
    b.outerHTML = soundBtn(); if (st.gsound) FX.play('pop');
  });
  document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('.gopt:not(:disabled)')) FX.play('tap'); }, true);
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
    if (on) VW.open(); else VW.close();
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
      partial: function (alts) { if (!sess) return; VW.pulse(); var it = curItem(); var t = pickBest(it, alts, it.final); if (t) sess.lastHeard = Date.now(); it.partial = t; drawSetor(); },
      final: function (alts) { if (!sess) return; var it = curItem(); var t = pickBest(it, alts, it.final); sess.skip = 0; it.final = (it.final + ' ' + t).trim(); it.partial = ''; sess.lastHeard = Date.now(); drawSetor(); },
      rms: function (v) { VW.db(v); },
      error: function (kind) {
        if (!sess) return;
        var m = { izin: 'FaMa belum diizinkan memakai mikrofon. Izinkan di pengaturan HP, lalu coba lagi.', internet: 'Cek suara butuh internet. Sambungkan HP ke internet, lalu ketuk mikrofon lagi.', bahasa: 'Pengenal suara bahasa Arab belum tersedia di HP ini. Buka aplikasi Google, lalu tambahkan bahasa Arab untuk input suara.' }[kind];
        if (kind === 'bahasa' || kind === 'layanan') { m = kind === 'layanan' ? 'Pengenal suara belum terpasang di perangkat ini.' : 'Pengenal suara belum mendukung bahasa Arab.'; voiceHelp(kind); }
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
    view('<div class="screen full hasilin">' + topbar('Hasil setoran', esc(sess.s.latin), '#/setor') +
      '<section class="hres"><div class="glow" aria-hidden="true"></div><div class="hresn"><div class="pop d2" style="font-size:64px;font-weight:800;line-height:1;color:var(--pur2)">+' + ok + '</div><div style="font-size:14px;font-weight:600;margin-top:4px">bintang baru</div></div>' +
      '<div class="hresc">' + char('fa', ok ? 'senang' : 'mushaf', 170, ok ? 'Fa merayakan' : 'Fa menyemangati', ok ? STARS : '') + '</div></section>' +
      '<div class="pad" style="text-align:center"><h2 style="font-size:22px;font-weight:800">' + title + '</h2><p class="muted" style="margin:6px 0 0;font-size:14px">' + (weak.length ? 'Ayat ' + weak.join(', ') + ' kita ulang lagi, ya.' : 'Hafalanmu kuat. Fa ikut senang!') + '</p></div>' +
      '<section class="pad" style="margin-top:14px"><div class="row" style="gap:8px"><div class="stat" style="flex:1;background:var(--redT)"><b style="color:#8F1F33">' + tj + '</b><span>Lahn jali<br>kata salah atau terlewat</span></div><div class="stat" style="flex:1;background:#FFF1D6"><b style="color:#7A5300">' + tk + '</b><span>Lahn khafi<br>salah kecil, tetap lancar</span></div></div></section>' +
      '<div class="legend" style="margin-top:12px"><span><i class="sw" style="background:var(--sageT)"></i>Benar</span><span><i class="sw" style="background:#FFF1D6;box-shadow:inset 0 -3px 0 #B7791F"></i>Khafi</span><span><i class="sw" style="background:var(--redT);box-shadow:inset 0 -3px 0 var(--red)"></i>Jali</span><span><i class="sw" style="border:2px dashed var(--red)"></i>Terlewat</span><span><i class="sw" style="background:var(--tint);box-shadow:inset 0 -3px 0 var(--lav2)"></i>Dibantu</span></div>' +
      '<div class="pad">' + cards + '<p class="muted" style="font-size:11px;line-height:1.5;text-align:center;margin:12px 4px">Ayat dianggap lancar bila tidak ada lahn jali. Penilaian otomatis per kata; tajwid dan makhraj tetap disetor ke ustadz atau ustadzah.</p></div>' +
      '<div class="pad" style="display:grid;grid-template-columns:1fr 1.4fr;gap:10px;margin:8px 0 24px"><a class="btn line" href="#/setor">Selesai</a>' + (weak.length ? '<button class="btn ink" data-act="redo">Ulangi yang belum</button>' : '<a class="btn ink" href="#/koleksi">Lihat koleksi</a>') + '</div></div>');
    setTimeout(function () {
      if (ok) { FX.play('tring'); FX.buzz('20,60,20,60,40'); confetti(document.body); var fc = $app.querySelector('.hresc .fmc'); if (fc && fc._char) fc._char.anim('hop', 950); }
      else FX.play('soft');
    }, 450);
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
        (tiles ? '<div class="grid2">' + tiles + '</div>' : '<div class="empty">' + duoOr('koleksi', 170, char('fa', 'ingat', 160, 'Fa')) + '<p>Koleksimu masih kosong. Setor ayat pertamamu, lalu surahnya akan muncul di sini.</p><a class="btn pur" href="#/surah?setor=1">Mulai setor</a></div>') + '</div></div>' + nav('#/koleksi'));
      $app.querySelectorAll('[data-due]').forEach(function (b) {
        b.addEventListener('click', function () { var s = +b.dataset.due; getSurah(s).then(function (d) { startSession(d, due[s]); }); });
      });
    }).catch(function () { errorView('Koleksi gagal dimuat.'); });
  }

  /* ---------- layar: pengaturan ---------- */
  /* ---------- pembaruan aplikasi dari rilis GitHub ---------- */
  var UPD = { rel: null, perm: null };
  function appInfo() { try { return JSON.parse(window.FaMaNative.appInfo()); } catch (e) { return null; } }
  function updVer() { var a = window.FaMaNative && window.FaMaNative.appInfo ? appInfo() : null; return a && a.name ? 'Terpasang versi ' + a.name + ' (FaMa ' + APPV + ')' : 'FaMa ' + APPV; }
  function updUI(msg, btn, kind) {
    var m = document.getElementById('updm'), b = document.getElementById('updbtn'); if (!m) return;
    m.hidden = !msg; m.textContent = msg || ''; m.className = 'updmsg' + (kind ? ' ' + kind : '');
    if (btn === null) b.style.display = 'none'; else { b.style.display = ''; b.textContent = btn; b.disabled = false; }
  }
  /* Cek versi di GitHub; bila ada yang baru, file APK dibuka di browser HP.
     Browser yang mengunduh dan memanggil pemasang Android, sama seperti memasang dari tautan biasa. */
  /* Unduhan lewat pengunduh Android, kemajuannya dipantau di kartu ini (setiap 0,7 detik). */
  var updTimer = null;
  function updBrowser() {
    if (!UPD.rel || !window.FaMaNative.openUrl) return;
    window.FaMaNative.openUrl(UPD.rel.url); UPD.stage = 'browser';
    updUI('Unduhan dibuka di browser. Setelah selesai, ketuk notifikasi unduhan, lalu ketuk Update.', 'Buka di browser lagi', 'ok');
  }
  function updTrack(dl) {
    try { localStorage.setItem('fama.dl', JSON.stringify(dl)); } catch (e) { /* abaikan */ }
    UPD.rel = UPD.rel || { url: dl.url, tag: dl.tag }; UPD.stage = 'prog';
    var bar = document.getElementById('updb'); if (bar) bar.hidden = false;
    updUI('Menyiapkan unduhan ' + dl.tag + '…', null, 'ok');
    clearInterval(updTimer);
    function tick() {
      var bar = document.getElementById('updb'); if (!bar) { clearInterval(updTimer); updTimer = null; return; }
      var o = {}; try { o = JSON.parse(window.FaMaNative.downloadStatus(dl.id) || '{}'); } catch (e) { o = {}; }
      var mb = function (x) { return (x / 1048576).toFixed(1); }, slow = Date.now() - dl.t0 > 25000;
      if (o.s === 8) {
        clearInterval(updTimer); updTimer = null; bar.firstChild.style.width = '100%';
        try { localStorage.removeItem('fama.dl'); } catch (e) { /* abaikan */ }
        UPD.stage = 'open';
        updUI('Unduhan selesai. Ketuk tombol di bawah, lalu ketuk berkas "FaMa-Quran-' + dl.tag + '.apk" dan pilih Update. Data hafalan tetap aman.', 'Buka Unduhan untuk memasang', 'ok');
        return;
      }
      if (o.s === 16 || o.s === 0) {
        clearInterval(updTimer); updTimer = null; bar.hidden = true;
        try { localStorage.removeItem('fama.dl'); } catch (e) { /* abaikan */ }
        UPD.stage = 'browser';
        updUI('Unduhan gagal' + (o.r ? ' (kode ' + o.r + ')' : '') + '. Coba unduh lewat browser.', 'Unduh lewat browser', 'warn');
        return;
      }
      var pct = o.t > 0 ? Math.max(3, Math.round(o.d / o.t * 100)) : 3;
      bar.firstChild.style.width = pct + '%';
      var msg = o.s === 2 ? 'Mengunduh ' + dl.tag + ': ' + pct + '% (' + mb(o.d || 0) + ' dari ' + (o.t > 0 ? mb(o.t) : '…') + ' MB)'
        : o.s === 4 ? (o.r === 2 || o.r === 3 ? 'Menunggu internet tersambung…' : 'Unduhan tertunda, mencoba lagi…')
        : 'Menunggu pengunduh Android mulai…';
      if ((o.s === 1 || o.s === 4) && slow && !(o.d > 0)) { UPD.stage = 'browser'; updUI(msg + ' Kalau tidak bergerak, unduh lewat browser.', 'Unduh lewat browser', 'warn'); }
      else updUI(msg, null, 'ok');
    }
    tick(); updTimer = setInterval(tick, 700);
  }
  function updClick() {
    var nat = window.FaMaNative && (window.FaMaNative.downloadApk || window.FaMaNative.openUrl);
    if (UPD.stage === 'dl' && UPD.rel && nat) {
      /* pengunduh bawaan Android; bila gagal, cadangannya browser */
      var id = -1; try { id = window.FaMaNative.downloadApk ? +window.FaMaNative.downloadApk(UPD.rel.url, UPD.rel.file, UPD.rel.tag) : -1; } catch (e) { id = -1; }
      if (id > 0 && window.FaMaNative.downloadStatus) { updTrack({ id: id, tag: UPD.rel.tag, url: UPD.rel.url, t0: Date.now() }); return; }
      updBrowser(); return;
    }
    if (UPD.stage === 'browser') { updBrowser(); return; }
    if (UPD.stage === 'open') { try { window.FaMaNative.openDownloads(); } catch (e) { /* abaikan */ } return; }
    var b = document.getElementById('updbtn'); b.disabled = true; b.textContent = 'Memeriksa…';
    fetch('https://api.github.com/repos/ebyebyeby17/fama-quran/releases/latest', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      var asset = (j.assets || []).filter(function (x) { return /\.apk$/i.test(x.name); })[0], n = +(String(j.tag_name).split('.').pop()) || 0;
      var mine = appInfo(), cur = mine ? +mine.code || +(String(mine.name).split('.').pop()) : 0;
      if (!asset) throw 0;
      if (n <= cur) { updUI('Alhamdulillah, FaMa sudah versi terbaru (' + j.tag_name + ').', 'Cek lagi', 'ok'); UPD.stage = null; return; }
      UPD.rel = { url: asset.browser_download_url, file: asset.name, tag: j.tag_name }; UPD.stage = 'dl';
      updUI('Versi baru ' + j.tag_name + ' tersedia (' + (asset.size / 1048576).toFixed(1) + ' MB). Data hafalan tidak akan hilang.', nat ? 'Unduh pembaruan' : null);
    }).catch(function () { updUI('Belum bisa memeriksa. Pastikan HP tersambung ke internet.', 'Coba lagi', 'warn'); UPD.stage = null; });
  }
  function atur() {
    view('<div class="screen sform"><div class="onbv sm"><video id="aturv" src="img/fama-intro.mp4" poster="img/fama-intro.jpg" muted playsinline preload="auto" width="1280" height="720" aria-label="Fa dan Ma membaca Al-Qur\'an"></video></div>' +
      '<div class="atit"><h1>Pengaturan</h1><p>Atur FaMa sesuai kebutuhanmu</p></div><div class="pad" style="display:flex;flex-direction:column;gap:16px">' +
      '<div><label class="lbl" for="nm">Nama panggilan</label><input id="nm" type="text" maxlength="20" value="' + esc(st.name) + '" placeholder="Nama panggilanmu"></div>' +
      '<div><label class="lbl" for="tg">Target setor per hari</label><p class="muted" style="font-size:12px;margin:-2px 0 8px">Jumlah ayat lancar saat Setor suara. Dipakai di Misi hari ini dan widget.</p><select id="tg">' + [3, 5, 7, 10, 15].map(function (v) { return '<option value="' + v + '"' + (v === st.target ? ' selected' : '') + '>' + v + ' ayat</option>'; }).join('') + '</select></div>' +
      '<div class="card"><b>Tes mikrofon</b><p class="muted" style="font-size:13px;margin:4px 0 10px">Ketuk, lalu baca "بِسْمِ اللّٰهِ". Teks yang terdengar muncul di bawah.</p><button class="btn soft block" data-act="test">' + ic('mic', 18) + '<span>Mulai tes</span></button><p class="ar" id="heard" style="min-height:36px;font-size:22px;margin:10px 0 0" aria-live="polite"></p></div>' +
      (!(window.FaMaNative && window.FaMaNative.appInfo) ? '' : '<div class="card upd" id="upd"><div class="row"><span class="updic">' + ic('download', 22, '#54409F') + '</span><span style="flex:1;min-width:0"><b>Pembaruan aplikasi</b><br><span class="muted" style="font-size:12.5px" id="updv">' + updVer() + '</span></span></div><p class="updmsg" id="updm" aria-live="polite" hidden></p><div class="updbar" id="updb" hidden><i></i></div><button class="btn pur block" data-act="upd" id="updbtn" style="margin-top:12px;height:50px;border-radius:16px">Cek pembaruan</button></div>') +
      '<div class="card"><b>Game</b><div class="row" style="margin-top:10px"><span style="flex:1;font-size:14px">Suara benar dan salah</span><button class="sw2" role="switch" data-gset="gsound" aria-checked="' + (st.gsound !== false) + '" aria-label="Suara game"><i></i></button></div><div class="row" style="margin-top:12px"><span style="flex:1;font-size:14px">Getar saat menjawab</span><button class="sw2" role="switch" data-gset="ghaptic" aria-checked="' + (st.ghaptic !== false) + '" aria-label="Getar game"><i></i></button></div></div>' +
      '<section class="card"><b style="font-size:16px">Tampilan</b><p class="muted" style="font-size:12.5px;margin:2px 0 10px">Mode gelap lebih nyaman di tempat redup dan malam hari.</p><div class="seg3" role="radiogroup" aria-label="Tema tampilan">' + [['light', 'Terang', 'sun'], ['dark', 'Gelap', 'moon'], ['auto', 'Ikuti HP', 'phone']].map(function (x) { var on = (st.theme || 'light') === x[0]; return '<button role="radio" aria-checked="' + on + '" data-theme="' + x[0] + '">' + ic(IC[x[2]] ? x[2] : 'sun', 18) + '<span>' + x[1] + '</span></button>'; }).join('') + '</div></section>' +
      notifCard() +
      '<div style="text-align:center;margin-top:6px"><button class="resetb" data-act="reset">' + ic('trash', 15, '#B3261E') + '<span>Hapus semua progres</span></button></div>' +
      '<div style="text-align:center;padding:10px 0 6px"><div style="display:flex;justify-content:center">' + logo(64) + '</div><div style="font-size:13px;color:var(--mute);margin-top:8px">Created by</div><div style="font-size:17px;font-weight:800;letter-spacing:.2px">FaMa Universe</div><div style="font-size:13px;color:var(--mute);margin-top:2px">V ' + APPV + '</div><p style="font-size:10.5px;color:var(--mute);line-height:1.45;margin:10px 18px 0">Model kepala 3D makhraj: BodyParts3D © DBCLS (CC BY-SA 2.1 JP) lewat Z-Anatomy (CC BY-SA 4.0), diadaptasi Makhraj Explorer (makhraj.app) dan FaMa, CC BY-SA 4.0. Huruf Allo © Josh Puckett (OFL).</p></div></div></div>' + nav('#/atur'));
    document.getElementById('nm').addEventListener('change', function (e) { st.name = e.target.value.trim(); save(); toast('Nama disimpan'); });
    try { var pend = JSON.parse(localStorage.getItem('fama.dl') || 'null'); if (pend && pend.id && window.FaMaNative && window.FaMaNative.downloadStatus) updTrack(pend); } catch (e) { /* abaikan */ }
    document.getElementById('tg').addEventListener('change', function (e) { st.target = +e.target.value; save(); toast('Target disimpan'); });
    var testing = false;
    var av = document.getElementById('aturv'); if (av && !matchMedia('(prefers-reduced-motion: reduce)').matches) { av.loop = false; av.play().catch(function () {}); }
    pvOn = null; bridgeOn.preview = function (pl) { pvState(pl && pl !== 'end' ? pl : null); };
    $app.querySelector('.screen').addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rem]');
      if (rm) { var rk = rm.dataset.rem; st.remind[rk] = !st.remind[rk]; save(); syncAdzan(); rm.setAttribute('aria-checked', st.remind[rk]); toast(st.remind[rk] ? 'Pengingat dinyalakan' : 'Pengingat dimatikan'); return; }
      if (e.target.closest('[data-act="upd"]')) { updClick(); return; }
      var nb = e.target.closest('[data-nf]');
      if (nb) {
        var nk = nb.dataset.nf, nf = NOTIF(); nf[nk] = !nf[nk]; save(); syncAdzan();
        if (nk === 'on') { var nc = document.getElementById('notifc'); nc.outerHTML = notifCard(); toast(nf.on ? 'Notifikasi dinyalakan' : 'Semua notifikasi dimatikan'); }
        else nb.setAttribute('aria-checked', nf[nk]);
        return;
      }
      var th = e.target.closest('[data-theme]');
      if (th) { st.theme = th.dataset.theme; save(); th.parentNode.querySelectorAll('[data-theme]').forEach(function (x) { x.setAttribute('aria-checked', x === th); }); if (window.FaMaTheme) window.FaMaTheme.set(st.theme); FX.play('tap'); return; }
      var nt = e.target.closest('[data-act="ntog"]');
      if (nt) { notifOpen = !notifOpen; var card = document.getElementById('notifc'); card.classList.toggle('open', notifOpen); nt.setAttribute('aria-expanded', notifOpen); document.getElementById('nbody').hidden = !notifOpen; return; }
      if (e.target.closest('[data-act="atest"]')) { try { window.FaMaNative.testAdzan(); } catch (er) { /* abaikan */ } toast('Adzan akan berbunyi 10 detik lagi. Coba kunci lalu buka layar.'); return; }
      if (e.target.closest('[data-act="ntest"]')) { try { window.FaMaNative.testNotif('Contoh pengingat FaMa', NMSG.mulk[0]); } catch (er) { /* abaikan */ } toast('Notifikasi contoh dikirim'); return; }
      var gs = e.target.closest('[data-gset]');
      if (gs) { var gk = gs.dataset.gset; st[gk] = st[gk] === false; save(); gs.setAttribute('aria-checked', st[gk]); if (gk === 'gsound' && st[gk]) FX.play('ok'); if (gk === 'ghaptic' && st[gk]) FX.buzz('30'); return; }
      var pv = e.target.closest('[data-pv]'); if (pv) previewSound(pv.dataset.pv);
    });
    $app.querySelector('[data-act="test"]').addEventListener('click', function (e) {
      var b = e.currentTarget, out = document.getElementById('heard');
      if (!S.available()) { out.textContent = ''; toast('Pengenal suara tidak tersedia di sini.'); return; }
      if (testing) { S.stop(); testing = false; b.lastChild.textContent = 'Mulai tes'; return; }
      testing = true; b.lastChild.textContent = 'Berhenti'; out.textContent = '';
      var fin = '';
      S.start({
        partial: function (t) { out.textContent = (fin + ' ' + (t[0] || '')).trim(); },
        final: function (t) { fin = (fin + ' ' + (t[0] || '')).trim(); out.textContent = fin; },
        error: function (k) { testing = false; b.lastChild.textContent = 'Mulai tes'; if (k === 'bahasa' || k === 'layanan') { voiceHelp(k); return; } toast({ izin: 'Mikrofon belum diizinkan.', internet: 'Butuh internet.' }[k] || 'Pengenal suara bermasalah.'); },
        end: function () { testing = false; b.lastChild.textContent = 'Mulai tes'; }
      });
    });
    $app.querySelector('[data-act="reset"]').addEventListener('click', function () {
      confirmSheet('Hapus semua progres?', 'Semua catatan hafalan, bintang, dan hari rutin di HP ini akan hilang dan tidak bisa dikembalikan.', 'Lanjut', function () {
        resetSheet(function () {
          var keep = { name: st.name, qari: st.qari, target: st.target, onboarded: true, notif: st.notif, mur: st.mur, loc: st.loc, adzan: st.adzan };
          st = Object.assign({}, DEF, keep); save(); toast('Progres sudah dihapus'); atur();
        });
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
  function locName(o) {
    var kel = (o.kel || '').trim(), kec = (o.kec || '').trim(), kota = (o.kota || '').trim();
    var parts = []; if (kel) parts.push(kel); if (kec && kec !== kel) parts.push(kec);
    return { name: parts.length ? parts.join(', ') : (kota || ''), area: [kota, o.prov].filter(function (x, i, a) { return x && a.indexOf(x) === i && parts.indexOf(x) < 0; }).join(', ') };
  }
  function setLoc(lat, lng, src, o) {
    o = o || {};
    var nm = locName(o);
    st.loc = { lat: lat, lng: lng, name: nm.name || nearestCity(lat, lng), area: nm.area, acc: o.acc || 0, src: src }; save(); syncAdzan();
    if (!nm.name && src === 'gps') reverseGeo(lat, lng);
  }
  /* cadangan bila Geocoder HP kosong: OpenStreetMap Nominatim */
  function reverseGeo(lat, lng) {
    fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&accept-language=id&lat=' + lat + '&lon=' + lng).then(function (r) { return r.json(); }).then(function (j) {
      var a = j.address || {}; if (!st.loc || st.loc.lat !== lat) return;
      var nm = locName({ kel: a.village || a.suburb || a.neighbourhood || a.hamlet || '', kec: a.city_district || a.district || a.municipality || a.town || '', kota: a.city || a.county || a.regency || '', prov: a.state || '' });
      if (!nm.name) return;
      st.loc.name = nm.name; st.loc.area = nm.area; save();
      var pill = document.querySelector('.locpill span'); if (pill) pill.textContent = nm.name;
    }).catch(function () {});
  }
  function askLocation(done) {
    if (window.FaMaNative && window.FaMaNative.getLocation) {
      bridgeOn.location = function (p) { var o = JSON.parse(p); setLoc(o.lat, o.lng, 'gps', o); done(true); };
      bridgeOn['location-error'] = function (p) { done(false, p); };
      window.FaMaNative.getLocation();
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(function (pos) { setLoc(pos.coords.latitude, pos.coords.longitude, 'gps', { acc: Math.round(pos.coords.accuracy) }); done(true); }, function () { done(false, 'izin'); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    } else done(false, 'tidak');
  }
  /* setiap aplikasi dibuka atau kembali dari latar belakang: perbarui lokasi diam-diam (hanya bila izin sudah ada dan lokasi berasal dari GPS) */
  var locAutoAt = 0;
  function locAuto() {
    if (!st.loc || st.loc.src !== 'gps' || Date.now() - locAutoAt < 3 * 60000) return;
    locAutoAt = Date.now();
    if (window.FaMaNative && window.FaMaNative.refreshLocation) { try { window.FaMaNative.refreshLocation(); } catch (e) { /* abaikan */ } return; }
    if (navigator.permissions && navigator.geolocation) navigator.permissions.query({ name: 'geolocation' }).then(function (r) {
      if (r.state === 'granted') navigator.geolocation.getCurrentPosition(function (pos) { locAutoGot(JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude, acc: Math.round(pos.coords.accuracy) })); }, function () {}, { timeout: 15000, maximumAge: 120000 });
    }).catch(function () {});
  }
  function locKm(a, b, c, d) { var x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180, h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) * Math.sin(y / 2); return 2 * 6371 * Math.asin(Math.sqrt(h)); }
  function locAutoGot(p) {
    var o; try { o = JSON.parse(p); } catch (e) { return; }
    if (!st.loc || st.loc.src !== 'gps' || o.lat == null) return;
    var km = locKm(st.loc.lat, st.loc.lng, o.lat, o.lng), old = st.loc.name;
    if (km < 0.3) return;
    setLoc(o.lat, o.lng, 'gps', o);
    if (km >= 3) toast('Lokasi diperbarui: ' + (st.loc.name || 'lokasi baru'));
    var r = (location.hash || '#/').split('?')[0];
    if ((r === '#/' || r === '#' || r === '#/ibadah' || r === '#/kiblat') && !document.querySelector('.overlay') && !sheetEl && (old !== st.loc.name || km >= 1)) route();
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
  function cdParts(t) {
    var sec = Math.max(0, Math.floor((t.at - new Date()) / 1000)), p2 = function (x) { return (x < 10 ? '0' : '') + x; };
    return [p2(Math.floor(sec / 3600)), p2(Math.floor(sec / 60) % 60), p2(sec % 60)];
  }
  function cdHTML(t) { var c = cdParts(t); return '<span class="cdb"><b>' + c[0] + '</b><i>jam</i></span><span class="cdb"><b>' + c[1] + '</b><i>menit</i></span><span class="cdb"><b>' + c[2] + '</b><i>detik</i></span>'; }
  function prayerCard() {
    var n = nextPrayer();
    if (!n) return '<a class="card rise d3 row" href="#/ibadah" style="margin:10px 20px 0;color:var(--ink)">' + ic('mosque', 22, '#54409F') + '<span style="flex:1"><b>Jadwal sholat dan kiblat</b><br><span class="muted" style="font-size:12px">Ketuk untuk mengatur lokasi</span></span></a>';
    return '<a class="card rise d3 row" href="#/ibadah" style="margin:10px 20px 0;color:var(--ink)">' + ic('mosque', 22, '#54409F') + '<span style="flex:1"><b>' + n.name + ' ' + n.label + '</b> <span class="muted" style="font-size:13px">' + esc(st.loc.name) + '</span><br><span class="muted" style="font-size:12px">' + countdown(n) + '</span></span></a>';
  }
  function pushWidget() {
    if (!window.FaMaNative || !window.FaMaNative.updateWidget) return;
    var days = [];
    if (st.loc) for (var i = 0; i < 2; i++) { var d = new Date(); d.setDate(d.getDate() + i); var o = {}; todayTimes(d).forEach(function (t) { o[t.key] = t.at.getTime(); }); days.push(o); }
    try { window.FaMaNative.updateWidget(JSON.stringify({ loc: st.loc ? st.loc.name : '', city: st.loc ? ((st.loc.area || '').split(',')[0].trim() || st.loc.name) : '', days: days, done: st.days[today()] || 0, goal: st.target || 5 })); } catch (e) { /* abaikan */ }
  }
  /* ---------- notifikasi: pengaturan dan kalimat pengingat ---------- */
  function NOTIF() {
    if (!st.notif) { var r = st.remind || {}; st.notif = { on: true, pagi: r.pagi !== false, petang: r.petang !== false, kahfi: r.kahfi !== false, jumat: true, mulk: true, siap: true }; }
    if (st.notif.siap === undefined) st.notif.siap = true;
    return st.notif;
  }
  var NMSG = {
    siap: ['5 menit lagi {n}. Yuk ambil wudhu dan siapkan tempat sholat.', 'Sebentar lagi {n}. Matikan dulu gimnya, yuk bersiap menghadap Allah.', 'Menjelang {n}. Rapikan pakaian, gelar sajadah, dan tenangkan hati.', '{n} sebentar lagi masuk. Wudhu dulu, yuk, biar sholatnya tepat waktu.'],
    pagi: ['Selamat pagi! Dzikir pagi adalah pelindung kecil untuk harimu. Yuk dibaca bersama Fa.', 'Sebelum sibuk, sapa Allah dulu, yuk. Dzikir pagi sudah menunggumu.', 'Hati yang tenang dimulai dari dzikir pagi. Luangkan sepuluh menit saja, ya.', 'Pagi yang baik adalah pagi yang dibuka dengan mengingat Allah. Yuk dzikir pagi.'],
    petang: ['Sore yang lelah jadi ringan dengan dzikir petang. Yuk dibaca bersama Ma.', 'Matahari mulai turun. Waktunya dzikir petang supaya malammu terjaga.', 'Sebentar saja, yuk dzikir petang. Allah dekat dengan hamba yang mengingat-Nya.', 'Tutup harimu dengan indah. Dzikir petang menunggumu.'],
    kahfi: ['Malam Jumat sudah tiba. Yuk mulai Surah Al-Kahfi, cahaya yang menerangimu sampai Jumat berikutnya.', 'Malam yang istimewa. Buka mushaf, yuk mulai Surah Al-Kahfi bersama keluarga.'],
    kahfi2: ['Jumat berkah! Sudah selesai Al-Kahfi? Lanjutkan bacaannya selepas Subuh ini, ya.', 'Hari Jumat, hari terbaik dalam sepekan. Yuk tuntaskan Surah Al-Kahfi pagi ini.'],
    jumat: ['Ada satu waktu di hari Jumat ketika doa dikabulkan, di akhir waktu setelah Ashar. Yuk angkat tangan dan berdoa.', 'Waktu mustajab sedang berjalan. Sebut semua harapanmu, doakan juga ayah, ibu, dan guru.'],
    mulk: ['Sebelum tidur, yuk baca Surah Al-Mulk, surah yang menjadi pelindung bagi yang rajin membacanya. Selamat beristirahat.', 'Malam sudah larut. Tutup harimu dengan Surah Al-Mulk, lalu tidur dengan tenang.', 'Tiga puluh ayat penenang sebelum tidur. Yuk baca Al-Mulk bersama Fa dan Ma.']
  };
  var notifOpen = false;
  function notifCard() {
    var nf = NOTIF(), native = !!(window.FaMaNative && window.FaMaNative.scheduleAdzan);
    var tog = function (k, label, sub) { return '<li class="row nrow' + (nf.on ? '' : ' off') + '"><span style="flex:1;min-width:0"><b>' + label + '</b><span>' + sub + '</span></span><button class="sw2" role="switch" data-nf="' + k + '" aria-checked="' + !!nf[k] + '" aria-label="' + label + '"' + (nf.on ? '' : ' disabled') + '><i></i></button></li>'; };
    var aktif = ['siap', 'pagi', 'petang', 'kahfi', 'jumat', 'mulk'].filter(function (k) { return nf[k]; }).length, open = !!notifOpen;
    return '<section class="card ncard' + (open ? ' open' : '') + '" id="notifc"><div class="row" style="gap:12px"><button class="nhead" data-act="ntog" aria-expanded="' + open + '" aria-controls="nbody"><span class="updic">' + ic('bell', 22, '#54409F') + '</span><span style="flex:1;min-width:0;text-align:left"><b style="font-size:16px">Notifikasi</b><br><span class="muted" style="font-size:12.5px">' + (nf.on ? aktif + ' dari 6 pengingat menyala' : 'Semua notifikasi dimatikan') + '</span></span><span class="nchev">' + ic('chevron', 18, '#6B6480') + '</span></button><button class="sw2" role="switch" data-nf="on" aria-checked="' + nf.on + '" aria-label="Semua notifikasi"><i></i></button></div>' +
      '<div class="nbody" id="nbody"' + (open ? '' : ' hidden') + '><ul class="nlist">' +
      tog('siap', 'Bersiap sholat', '5 menit sebelum waktu sholat, untuk wudhu dan bersiap') + tog('pagi', 'Dzikir pagi', '30 menit setelah Subuh') + tog('petang', 'Dzikir petang', '30 menit setelah Ashar') +
      tog('kahfi', 'Surah Al-Kahfi', 'Kamis selepas Maghrib, diingatkan lagi Jumat selepas Subuh') +
      tog('jumat', 'Doa di waktu mustajab', 'Jumat, satu jam sebelum Maghrib') + tog('mulk', 'Surah Al-Mulk sebelum tidur', 'Setiap hari pukul 21.00') + '</ul>' +
      '<p class="muted" style="font-size:12px;margin:10px 0 0">Adzan per waktu sholat diatur di menu Ibadah' + (nf.on ? '' : ', dan ikut mati selama notifikasi dimatikan') + '.</p>' +
      '<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><span style="font-size:13px;font-weight:700;flex:1 1 100%">Contoh suara adzan</span><button class="pv" data-pv="fama">' + ic('play', 14, '#54409F', true) + '<span>Adzan</span></button><button class="pv" data-pv="fama_subuh">' + ic('play', 14, '#54409F', true) + '<span>Subuh</span></button></div>' +
      (native && window.FaMaNative.testAdzan ? '<button class="btn line block" data-act="atest" style="margin-top:12px;height:46px;border-radius:14px">' + ic('clock', 16) + ' Coba adzan (bunyi 10 detik lagi)</button>' : '') +
      (native ? '<button class="btn line block" data-act="ntest" style="margin-top:12px;height:46px;border-radius:14px">' + ic('bell', 16) + ' Coba notifikasi</button>' : '<p class="muted" style="font-size:12px;margin:8px 0 0">Notifikasi hanya bekerja di aplikasi FaMa (APK).</p>') + '</div></section>';
  }
  function notifHist() { try { return JSON.parse(window.FaMaNative && window.FaMaNative.notifHistory ? window.FaMaNative.notifHistory() : '[]'); } catch (e) { return []; } }
  function notifUnread() { var seen = st.notifSeen || 0; return notifHist().filter(function (x) { return x.t > seen; }).length; }
  function notifUpcoming() {
    if (!st.loc || !NOTIF().on) return [];
    var out = [], now = Date.now(), nf = NOTIF();
    for (var i = 0; i < 2; i++) {
      var d = new Date(); d.setDate(d.getDate() + i);
      var by = {}; todayTimes(d).forEach(function (t) { by[t.key] = t; if (t.adzan && nf.siap) out.push({ t: t.at.getTime() - 3e5, kind: 'siap', title: '5 menit lagi ' + t.name, route: '#/' }); if (t.adzan && st.adzan[t.key]) out.push({ t: t.at.getTime(), kind: 'adzan', title: 'Adzan ' + t.name, route: '#/' }); });
      var x = new Date(d); x.setHours(21, 0, 0, 0);
      if (nf.pagi) out.push({ t: by.fajr.at.getTime() + 18e5, kind: 'dzikir', title: 'Dzikir pagi', route: '#/dzikir/pagi' });
      if (nf.petang) out.push({ t: by.asr.at.getTime() + 18e5, kind: 'dzikir', title: 'Dzikir petang', route: '#/dzikir/petang' });
      if (nf.kahfi && d.getDay() === 4) out.push({ t: by.maghrib.at.getTime() + 6e5, kind: 'kahfi', title: 'Surah Al-Kahfi (malam Jumat)', route: '#/mushaf/18' });
      if (nf.kahfi && d.getDay() === 5) out.push({ t: by.fajr.at.getTime() + 27e5, kind: 'kahfi', title: 'Surah Al-Kahfi (Jumat pagi)', route: '#/mushaf/18' });
      if (nf.jumat && d.getDay() === 5) out.push({ t: Math.max(by.asr.at.getTime() + 9e5, by.maghrib.at.getTime() - 36e5), kind: 'doa', title: 'Doa di waktu mustajab', route: '#/' });
      if (nf.mulk) out.push({ t: x.getTime(), kind: 'mulk', title: 'Surah Al-Mulk sebelum tidur', route: '#/mushaf/67' });
    }
    return out.filter(function (o) { return o.t > now; }).sort(function (a, b) { return a.t - b.t; }).slice(0, 4);
  }
  var NKIND = { siap: ['clock', '#E3ECE1', '#3F5F45'], adzan: ['compass', '#E3ECE1', '#3F5F45'], dzikir: ['sun', '#FFF1D2', '#9A6A00'], kahfi: ['book', '#EEE8FA', '#54409F'], doa: ['star', '#FFF4DA', '#9A6A00'], mulk: ['moon', '#EEE8FA', '#54409F'], pengingat: ['bell', '#F6E3E2', '#8C4A52'] };
  function notifPage() {
    var hist = notifHist(), seen = st.notifSeen || 0, up = notifUpcoming();
    var hm = function (t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2); };
    var dayLbl = function (t) { var d = new Date(t), a = ymd(d); return a === today() ? 'Hari ini' : a === addDays(-1) ? 'Kemarin' : a === addDays(1) ? 'Besok' : d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }); };
    var row = function (x, isNew) { var k = NKIND[x.kind] || NKIND.pengingat, r = x.kind === 'adzan' ? '#/' : x.kind === 'kahfi' ? '#/mushaf/18' : (x.route || '#/'); return '<a class="nitem' + (isNew ? ' new' : '') + '" href="' + esc(r) + '"><span class="nic" style="background:' + k[1] + '">' + ic(k[0], 20, k[2]) + '</span><span style="flex:1;min-width:0"><b>' + esc(x.title) + '</b>' + (x.text ? '<span>' + esc(x.text) + '</span>' : '') + '</span><time>' + hm(x.t) + '</time></a>'; };
    var groups = '', last = '';
    hist.forEach(function (x) { var l = dayLbl(x.t); if (l !== last) { groups += '<div class="nday">' + l + '</div>'; last = l; } groups += row(x, x.t > seen); });
    view('<div class="screen" style="padding-bottom:110px">' + topbar('Notifikasi', NOTIF().on ? 'Pengingat ibadah dari FaMa' : 'Notifikasi sedang dimatikan', '#/', '<a class="iconbtn" href="#/atur?notif=1" aria-label="Pengaturan notifikasi" style="background:var(--tint)">' + ic('gear', 20) + '</a>') +
      (up.length ? '<div class="pad"><div class="nday">Akan datang</div>' + up.map(function (x) { var k = NKIND[x.kind] || NKIND.pengingat; return '<a class="nitem soon" href="' + x.route + '"><span class="nic" style="background:' + k[1] + '">' + ic(k[0], 20, k[2]) + '</span><span style="flex:1;min-width:0"><b>' + esc(x.title) + '</b><span>' + dayLbl(x.t) + '</span></span><time>' + hm(x.t) + '</time></a>'; }).join('') + '</div>' : '') +
      '<div class="pad">' + (hist.length ? groups + '<button class="btn line block" data-act="nclear" style="margin-top:14px;height:46px;border-radius:14px">Hapus riwayat</button>' :
        '<div class="nempty">' + char('ma', 'salam', 150, 'Ma') + '<b>Belum ada notifikasi</b><span>' + (window.FaMaNative && window.FaMaNative.notifHistory ? 'Pengingat dzikir, Al-Kahfi, Al-Mulk, dan adzan yang sudah tampil akan tercatat di sini.' : 'Notifikasi hanya ada di aplikasi FaMa (APK).') + '</span></div>') + '</div></div>' + nav('#/'));
    st.notifSeen = Date.now(); save();
    var cb = $app.querySelector('[data-act="nclear"]'); if (cb) cb.addEventListener('click', function () { try { window.FaMaNative.clearNotifHistory(); } catch (e) { /* abaikan */ } notifPage(); });
  }
  function syncAdzan() {
    pushWidget();
    if (!st.loc || !window.FaMaNative || !window.FaMaNative.scheduleAdzan) return;
    var out = [], now = Date.now();
    if (!NOTIF().on) { try { window.FaMaNative.scheduleAdzan('[]'); } catch (e) { /* abaikan */ } return; }
    var add = function (o) { if (o.t > now) out.push(o); };
    for (var i = 0; i < 7; i++) {
      var d = new Date(); d.setDate(d.getDate() + i);
      var tt = todayTimes(d), by = {};
      tt.forEach(function (t) {
        by[t.key] = t;
        if (t.adzan && NOTIF().siap) add({ t: t.at.getTime() - 5 * 60000, kind: 'siap', title: '5 menit lagi ' + t.name, text: NMSG.siap[(Math.floor(d.getTime() / 864e5) + t.at.getHours()) % NMSG.siap.length].replace('{n}', t.name), route: '#/' });
        if (t.adzan && st.adzan[t.key]) add({ t: t.at.getTime(), kind: 'adzan', sound: t.key === 'fajr' ? 'fama_subuh' : 'fama', title: 'Waktunya sholat ' + t.name, text: 'Allahu Akbar. Yuk ambil wudhu dan sholat tepat waktu.', route: '#/' });
      });
      var nf = NOTIF(), dn = Math.floor(d.getTime() / 864e5), msg = function (k) { var a = NMSG[k]; return a[dn % a.length]; };
      var at = function (h, m) { var x = new Date(d); x.setHours(h, m, 0, 0); return x.getTime(); };
      if (nf.pagi) add({ t: by.fajr.at.getTime() + 30 * 60000, kind: 'dzikir', title: 'Dzikir pagi', text: msg('pagi'), route: '#/dzikir/pagi' });
      if (nf.petang) add({ t: by.asr.at.getTime() + 30 * 60000, kind: 'dzikir', title: 'Dzikir petang', text: msg('petang'), route: '#/dzikir/petang' });
      if (nf.kahfi && d.getDay() === 4) add({ t: by.maghrib.at.getTime() + 10 * 60000, kind: 'kahfi', title: 'Malam Jumat: Surah Al-Kahfi', text: msg('kahfi'), route: '#/mushaf/18' });
      if (nf.kahfi && d.getDay() === 5) add({ t: by.fajr.at.getTime() + 45 * 60000, kind: 'kahfi', title: 'Jumat berkah: Al-Kahfi', text: msg('kahfi2'), route: '#/mushaf/18' });
      if (nf.jumat && d.getDay() === 5) add({ t: Math.max(by.asr.at.getTime() + 15 * 60000, by.maghrib.at.getTime() - 60 * 60000), kind: 'doa', title: 'Waktu mustajab hari Jumat', text: msg('jumat'), route: '#/' });
      if (nf.mulk) add({ t: at(21, 0), kind: 'mulk', title: 'Sebelum tidur: Surah Al-Mulk', text: msg('mulk'), route: '#/mushaf/67' });
    }
    out.sort(function (x, y) { return x.t - y.t; });
    try { window.FaMaNative.scheduleAdzan(JSON.stringify(out.slice(0, 120))); } catch (e) { /* abaikan */ }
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
  function dzDay() {
    var k = today(); st.dz = st.dz || {};
    if (!st.dz[k]) { st.dz[k] = { pagi: {}, petang: {} }; var ks = Object.keys(st.dz).sort(); while (ks.length > 400) delete st.dz[ks.shift()]; }
    return st.dz[k];
  }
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
    if (false && w.pagi && !dzDay().pagiOk) out += '<a class="card rise d3 row" href="#/dzikir/pagi" style="margin:10px 20px 0;color:var(--ink);background:#FFF7E6;border-color:#F1DFB5">' + ic('sun', 22, '#9A6A00') + '<span style="flex:1"><b>Dzikir pagi</b><br><span class="muted" style="font-size:12px">Belum dibaca hari ini</span></span>' + ic('back', 18, '#9A6A00') + '</a>';
    if (false && w.petang && !dzDay().petangOk) out += '<a class="card rise d3 row" href="#/dzikir/petang" style="margin:10px 20px 0;color:var(--ink);background:var(--tint)">' + ic('moon', 22, '#54409F') + '<span style="flex:1"><b>Dzikir petang</b><br><span class="muted" style="font-size:12px">Belum dibaca hari ini</span></span></a>';
    if (w.kahfi) out += '<a class="card rise d3 row" href="#/mushaf/18" style="margin:10px 20px 0;color:var(--ink);background:var(--sageT);border-color:#C9D9C6">' + ic('book', 22, '#3F5F45') + '<span style="flex:1"><b>Malam dan hari Jumat</b><br><span class="muted" style="font-size:12px">Yuk baca Surah Al-Kahfi</span></span></a>';
    return out;
  }
  /* audio dzikir: diunduh sekali dari CDN, lalu disimpan agar bisa diputar tanpa internet */
  var DZA = { pagi: { f: 'dzikir-pagi.ogg', dur: 2644, t: 'Dzikir pagi' }, petang: { f: 'dzikir-petang.ogg', dur: 1822, t: 'Dzikir petang (irama kurdi)' } };
  var DZ_SRC = ['https://cdn.jsdelivr.net/gh/ebyebyeby17/fama-quran@main/media/', 'https://raw.githubusercontent.com/ebyebyeby17/fama-quran/main/media/'];
  var dzA = new Audio(); dzA.preload = 'none'; var dzKind = null, dzUrl = null;
  function fmtT(x) { x = Math.max(0, Math.floor(x || 0)); var m = Math.floor(x / 60), s2 = x % 60; return m + ':' + (s2 < 10 ? '0' : '') + s2; }
  function spdLbl(v) { return (v === 1 ? '1' : String(v).replace('.', ',')) + '×'; }
  function dzAudioCard(kind) {
    var a = DZA[kind];
    return '<section class="pad"><div class="dza" id="dza"><button class="dzpp" data-act="dzpp" aria-label="Putar audio dzikir">' + ic('play', 24, '#fff', true) + '</button>' +
      '<div style="flex:1;min-width:0"><b>Dengarkan ' + a.t.replace(/\b\w/g, function (m) { return m.toUpperCase(); }) + '</b><span class="dzsub" id="dzs">Muzammil Hasballah · ' + Math.round(a.dur / 60) + ' menit</span>' +
      '<input type="range" id="dzr" min="0" max="' + a.dur + '" value="0" step="1" aria-label="Posisi audio"><div class="dzt"><span id="dzc">0:00</span><span>' + fmtT(a.dur) + '</span></div></div>' +
      '<button class="dzspd" data-act="dzspd" aria-label="Kecepatan putar ' + (st.dzSpeed || 1) + ' kali">' + spdLbl(st.dzSpeed || 1) + '</button></div></section>';
  }
  function dzGetUrl(kind) {
    var f = DZA[kind].f;
    if (!('caches' in window)) return Promise.resolve(DZ_SRC[0] + f);
    return caches.open('fama-audio').then(function (c) {
      return c.match(f).then(function (hit) {
        if (hit) return hit.blob().then(function (b) { return URL.createObjectURL(b); });
        /* putar langsung dari internet, sambil disimpan di belakang layar */
        var tryF = function (i) { return fetch(DZ_SRC[i] + f).then(function (r) { if (!r.ok) throw 0; return r; }).catch(function () { if (i + 1 < DZ_SRC.length) return tryF(i + 1); throw 0; }); };
        tryF(0).then(function (r) { return c.put(f, r); }).then(function () { var s3 = document.getElementById('dzs'); if (s3 && dzKind === kind) s3.textContent = 'Muzammil Hasballah · tersimpan, bisa tanpa internet'; }).catch(function () {});
        return DZ_SRC[0] + f;
      });
    });
  }
  function dzBind(kind) {
    var box = document.getElementById('dza'); if (!box) return;
    var pp = box.querySelector('[data-act="dzpp"]'), rg = document.getElementById('dzr'), cur = document.getElementById('dzc'), drag = false;
    function ui() { var on = !dzA.paused && dzKind === kind; pp.innerHTML = ic(on ? 'pause' : 'play', 24, '#fff', true); pp.setAttribute('aria-label', on ? 'Jeda audio dzikir' : 'Putar audio dzikir'); box.classList.toggle('on', on); }
    if ('caches' in window) caches.open('fama-audio').then(function (c) { return c.match(DZA[kind].f); }).then(function (h) { var s3 = document.getElementById('dzs'); if (h && s3) s3.textContent = 'Muzammil Hasballah · tersimpan, bisa tanpa internet'; }).catch(function () {});
    dzA.ontimeupdate = function () { if (dzKind !== kind || drag) return; rg.value = Math.floor(dzA.currentTime); cur.textContent = fmtT(dzA.currentTime); };
    dzA.onplay = dzA.onpause = dzA.onended = ui;
    dzA.onerror = function () { if (dzKind === kind) { toast('Audio dzikir butuh internet untuk pertama kali. Sambungkan HP, lalu coba lagi.'); ui(); } };
    rg.addEventListener('input', function () { drag = true; cur.textContent = fmtT(rg.value); });
    rg.addEventListener('change', function () { drag = false; if (dzKind === kind) dzA.currentTime = +rg.value; });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var k = b.dataset.act;
      if (k === 'dzpp') {
        stopAudio();
        if (dzKind === kind && dzUrl) { if (dzA.paused) dzA.play().catch(function () {}); else dzA.pause(); return; }
        dzKind = kind; pp.innerHTML = '<span class="spin" aria-hidden="true"></span>';
        dzGetUrl(kind).then(function (u) { dzUrl = u; dzA.src = u; dzA.currentTime = +rg.value || 0; dzA.playbackRate = st.dzSpeed || 1; dzA.defaultPlaybackRate = st.dzSpeed || 1; return dzA.play(); }).catch(function () { dzA.onerror(); });
      }
      else if (k === 'dzspd') {
        var L = [1, 1.25, 1.5, 2, 0.75], cur0 = st.dzSpeed || 1, nx = L[(L.indexOf(cur0) + 1) % L.length];
        st.dzSpeed = nx; save(); dzA.playbackRate = nx; b.textContent = spdLbl(nx); b.setAttribute('aria-label', 'Kecepatan putar ' + nx + ' kali');
      }
    });
    ui();
  }
  /* tombol hitung selebar kartu: tiap ketukan mengisi satu bagian; dibaca 1x langsung penuh */
  function dzCounter(i, x, c) {
    c = Math.min(c, x.n);
    var seg = x.n <= 12, done = c >= x.n;
    var bar = seg ? '<span class="dzseg">' + Array.apply(null, Array(x.n)).map(function (_, k) { return '<i' + (k < c ? ' class="on"' : '') + '></i>'; }).join('') + '</span>'
      : '<span class="dzfill"><i style="width:' + (100 * c / x.n).toFixed(1) + '%"></i></span>';
    return '<div class="dzfoot"><button class="dzfoc" data-focus="' + i + '" aria-label="Mode fokus ' + esc(x.t) + '">' + ic('expand', 18, '#54409F') + '</button><button class="dzcnt' + (done ? ' done' : '') + '" data-dz="' + i + '" aria-label="Hitung ' + esc(x.t) + ', ' + c + ' dari ' + x.n + '">' +
      '<span class="dzrow"><span class="dzhint">' + (done ? ic('check', 16, '#fff') + 'Selesai' : (c ? 'Ketuk lagi' : 'Ketuk untuk menghitung')) + '</span><span class="dznum"><b class="cn">' + c + '</b>/' + x.n + '</span></span>' + bar + '</button></div>';
  }
  function dzikir(kind) {
    kind = kind === 'petang' ? 'petang' : 'pagi';
    loadingView('Memuat dzikir…');
    getDzikir().then(function (all) {
      var list = all[kind], day = dzDay()[kind], dayKey = today(), showLatin = true;
      function total() { return list.reduce(function (n, x, i) { return n + ((day[i] || 0) >= x.n ? 1 : 0); }, 0); }
      var cards = list.map(function (x, i) {
        var c = day[i] || 0, done = c >= x.n;
        return '<article class="card dz' + (done ? ' done' : '') + '" id="dz' + i + '"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px"><b style="font-size:15px;flex:1">' + (i + 1) + '. ' + esc(x.t) + '</b><span class="muted" style="font-size:12px;white-space:nowrap">' + esc(x.note) + '</span></div>' +
          '<p class="ar" style="font-size:calc(var(--ar-size) - 2px);line-height:2;margin:10px 0 6px;text-align:right">' + esc(x.ar) + '</p>' +
          '<p class="dzl" style="margin:0 0 6px;font-size:13px;font-style:italic;color:var(--ink2)"' + (showLatin ? '' : ' hidden') + '>' + esc(x.la) + '</p>' +
          '<p style="margin:0;font-size:14px;line-height:1.55">' + esc(x.id) + '</p>' +
          (x.fw ? '<details style="margin-top:8px;font-size:13px;color:var(--ink2)"><summary style="font-weight:600;color:var(--pur2)">Keutamaan</summary><p style="margin:6px 0 0;line-height:1.5">' + esc(x.fw) + '</p></details>' : '') +
          '<p class="muted" style="font-size:11px;margin:6px 0 0">' + esc(x.src) + '</p>' +
          dzCounter(i, x, c) + '</article>';
      }).join('');
      view('<div class="screen" style="padding-bottom:40px">' + topbar(kind === 'pagi' ? 'Dzikir pagi' : 'Dzikir petang', kind === 'pagi' ? 'Setelah Subuh sampai sebelum Dzuhur' : 'Setelah Ashar sampai sebelum Isya', '#/ibadah', '<button class="iconbtn dzth" data-act="theme" aria-label="' + (isDarkUI() ? 'Ganti ke tampilan terang' : 'Ganti ke tampilan gelap') + '">' + ic(isDarkUI() ? 'sun' : 'moon', 20) + '</button>') +
        '<section class="pad"><div style="background:' + (kind === 'pagi' ? '#FFF1D6' : 'var(--lav)') + ';border-radius:26px;padding:16px 18px;display:flex;align-items:flex-end;gap:10px;overflow:hidden"><div style="flex:1;padding-bottom:6px"><div style="font-size:13px;color:var(--ink2)">Selesai</div><div style="font-size:34px;font-weight:800;line-height:1.1"><span id="dzN">' + total() + '</span><span style="font-size:18px;color:var(--ink2)"> / ' + list.length + '</span></div><div class="bar" style="margin-top:8px;background:rgba(42,34,64,.12)"><i id="dzBar" style="width:' + Math.round(total() / list.length * 100) + '%"></i></div><div class="muted" style="font-size:12px;margin-top:8px">' + dzStreak() + ' hari rutin berdzikir</div></div>' + duoOr('dzikir', 150, char(kind === 'pagi' ? 'fa' : 'ma', 'peluk', 150, kind === 'pagi' ? 'Fa berdzikir' : 'Ma berdzikir')) + '</div></section>' +
        dzAudioCard(kind) +
        '<div class="pad" style="display:flex;flex-direction:column;gap:12px;margin-top:14px">' + cards + '</div>' +
        '<div class="pad" style="margin-top:16px"><button class="btn line block" data-act="reset">Mulai hitungan dari awal</button></div></div>');
      var root = document.querySelector('.screen');
      dzBind(kind);
      function paintCard(i, pop) {
        var x = list[i], c = day[i] || 0, card = document.getElementById('dz' + i); if (!card) return;
        var old = card.querySelector('.dzfoot'), w = document.createElement('div'); w.innerHTML = dzCounter(i, x, c); old.replaceWith(w.firstChild);
        card.classList.toggle('done', c >= x.n);
        if (pop) { var ons = card.querySelectorAll('.dzseg i.on'); if (ons.length) ons[ons.length - 1].classList.add('pop'); }
        var tt = total(); document.getElementById('dzN').textContent = tt; document.getElementById('dzBar').style.width = Math.round(tt / list.length * 100) + '%';
      }
      /* satu hitungan: bunyi tik seperti tasbih digital, getar, dan bintang saat semua selesai */
      function countOne(i, pop) {
        var x = list[i], c = day[i] || 0;
        if (c >= x.n) return null;
        c++; day[i] = c; var done = c >= x.n;
        FX.play(done ? 'ok' : 'tick', c);
        var dch = root.querySelector('.fmc'); if (dch && dch._char) dch._char.play(done ? 'nod' : 'count');
        if (navigator.vibrate) navigator.vibrate(done ? 40 : 10);
        paintCard(i, pop);
        var tt = total();
        if (tt === list.length && !dzDay()[kind + 'Ok']) { dzDay()[kind + 'Ok'] = true; st.stars++; toast('Masya Allah, dzikir ' + kind + ' selesai. +1 bintang'); }
        save(); return { c: c, done: done };
      }
      /* mode fokus: satu bacaan memenuhi layar, ketuk di mana saja untuk menghitung */
      function focusMode(i) {
        var o = document.createElement('div'); o.className = 'dzfocus'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Mode fokus dzikir');
        function draw(anim) {
          var x = list[i], c = Math.min(day[i] || 0, x.n), done = c >= x.n, R = 54, C = 2 * Math.PI * R;
          o.innerHTML = '<div class="dzfhd"><button class="iconbtn" data-f="x" aria-label="Tutup mode fokus">' + ic('close', 20) + '</button><span>' + (i + 1) + ' dari ' + list.length + '</span><span style="display:flex;gap:6px"><button class="iconbtn" data-f="prev" aria-label="Bacaan sebelumnya"' + (i ? '' : ' disabled') + '>' + ic('back', 18) + '</button><button class="iconbtn" data-f="next" aria-label="Bacaan berikutnya"' + (i < list.length - 1 ? '' : ' disabled') + '>' + ic('chevron', 18) + '</button></span></div>' +
            '<div class="dzfbody"><b class="dzft">' + esc(x.t) + '</b><p class="ar dzfar">' + esc(x.ar) + '</p><p class="dzfla">' + esc(x.la) + '</p></div>' +
            '<div class="dzftap' + (done ? ' done' : '') + '" data-f="tap" role="button" aria-label="Ketuk untuk menghitung, ' + c + ' dari ' + x.n + '"><svg width="136" height="136" viewBox="0 0 136 136" aria-hidden="true"><circle cx="68" cy="68" r="' + R + '" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="12"/><circle class="dzfring" cx="68" cy="68" r="' + R + '" fill="none" stroke="currentColor" stroke-opacity="' + (c ? 1 : 0) + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + (C * c / x.n).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 68 68)"/></svg><span class="dzfn' + (anim ? ' pop' : '') + '">' + (done ? ic('check', 40, 'currentColor') : '<b>' + c + '</b><small>dari ' + x.n + '</small>') + '</span></div>' +
            '<p class="dzfhint">' + (done ? (i < list.length - 1 ? 'Selesai. Lanjut ke bacaan berikutnya…' : 'Masya Allah, semua selesai') : 'Ketuk di mana saja untuk menghitung') + '</p>';
        }
        function close() { o.remove(); document.removeEventListener('keydown', key); var card = document.getElementById('dz' + i); if (card) card.scrollIntoView({ block: 'center' }); }
        function key(e) { if (e.key === 'Escape') close(); }
        o.addEventListener('click', function (e) {
          var f = e.target.closest('[data-f]'), a = f ? f.dataset.f : 'tap';
          if (a === 'x') return close();
          if (a === 'prev') { if (i > 0) { i--; draw(); } return; }
          if (a === 'next') { if (i < list.length - 1) { i++; draw(); } return; }
          var r2 = countOne(i, false); if (!r2) return;
          draw(true);
          if (r2.done && i < list.length - 1) setTimeout(function () { if (document.body.contains(o) && (day[i] || 0) >= list[i].n) { i++; draw(); } }, 900);
        });
        document.addEventListener('keydown', key);
        draw(); document.body.appendChild(o);
      }
      /* tekan lama untuk mengurangi satu hitungan bila salah ketuk */
      var lpT = 0;
      root.addEventListener('pointerdown', function (e) {
        var b = e.target.closest('[data-dz]'); if (!b) return;
        clearTimeout(lpT);
        lpT = setTimeout(function () {
          var i = +b.dataset.dz, x = list[i], c = day[i] || 0; if (!c) return;
          c--; day[i] = c; save(); paintCard(i, false);
          var fr = document.querySelector('#dz' + i + ' [data-dz]'); if (fr) fr.dataset.undo = '1';
          if (navigator.vibrate) navigator.vibrate([20, 40, 20]); toast('Hitungan dikurangi satu');
        }, 650);
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { root.addEventListener(ev, function () { clearTimeout(lpT); }); });
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-dz]');
        /* layar dibiarkan terbuka sampai lewat tengah malam: mulai hitungan hari baru */
        if (b && dayKey !== today()) { toast('Hari sudah berganti. Hitungan dzikir dimulai dari nol.'); dzikir(kind); return; }
        if (b) {
          if (b.dataset.undo) { delete b.dataset.undo; return; }
          var r1 = countOne(+b.dataset.dz, true);
          if (r1 && r1.done) { var nx = document.getElementById('dz' + (+b.dataset.dz + 1)); if (nx) setTimeout(function () { nx.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 300); }
          return;
        }
        var fb = e.target.closest('[data-focus]'); if (fb) { focusMode(+fb.dataset.focus); return; }
        var a = e.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'theme') { var dk = !isDarkUI(); st.theme = dk ? 'dark' : 'light'; save(); if (window.FaMaTheme) window.FaMaTheme.set(st.theme); a.innerHTML = ic(dk ? 'sun' : 'moon', 20); a.setAttribute('aria-label', dk ? 'Ganti ke tampilan terang' : 'Ganti ke tampilan gelap'); return; }
        if (a.dataset.act === 'reset') confirmSheet('Mulai dari awal?', 'Hitungan dzikir ' + kind + ' hari ini akan kembali ke nol.', 'Mulai ulang', function () { dzDay()[kind] = {}; save(); dzikir(kind); });
      });
    }).catch(function () { errorView('Dzikir gagal dimuat.'); });
  }
  function pengingatCard() {
    var native = !!(window.FaMaNative && window.FaMaNative.scheduleAdzan), r = st.remind;
    function tog(k, label, sub) { return '<li class="row" style="padding:6px 0"><span style="flex:1"><b style="font-size:14px">' + label + '</b><br><span class="muted" style="font-size:12px">' + sub + '</span></span><button class="sw2" role="switch" data-rem="' + k + '" aria-checked="' + !!r[k] + '" aria-label="' + label + '"><i></i></button></li>'; }
    return '<section class="card"><h2 style="font-size:17px;margin-bottom:4px">Suara adzan</h2><p class="muted" style="font-size:12.5px;margin:0 0 10px">Dengarkan contoh suara adzan FaMa. Adzan per waktu sholat dinyalakan atau dimatikan di menu Ibadah.</p>' +
      '<div class="row" style="gap:8px;margin-bottom:10px"><button class="pv" data-pv="fama">' + ic('play', 14, '#54409F', true) + '<span>Adzan</span></button><button class="pv" data-pv="fama_subuh">' + ic('play', 14, '#54409F', true) + '<span>Subuh</span></button><span class="muted" style="font-size:12px">Dengar contoh</span></div>' +
      '</section>';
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
        '<section class="pad"><div class="thhero"><div style="flex:1;padding-bottom:6px"><b style="font-size:16px">Nazham tajwid untuk anak</b><p style="margin:6px 0 0;font-size:13px;line-height:1.5;color:var(--ink2)">Dengarkan, ikuti, lalu hafalkan bait demi bait. Ketuk satu bait untuk memutar dari bait itu.</p></div>' + duoOr('tuhfah', 140, char('ma', 'telunjuk', 132, 'Ma mengajar')) + '</div></section>' +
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

  var APPV = '5.10';


  /* ---------- layar: ibadah (jadwal sholat, adzan, kiblat) ---------- */
  function ibadah() {
    var native = !!(window.FaMaNative && window.FaMaNative.scheduleAdzan);
    var cityOpts = '<option value="">Pilih kota terdekat</option>' + CITIES.map(function (c, i) { return '<option value="' + i + '">' + c[0] + '</option>'; }).join('');
    if (!st.loc) {
      view('<div class="screen sform"><header class="topbar" style="padding-left:20px"><h1 style="font-size:24px;font-weight:800">Ibadah</h1></header><div class="pad" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="card" style="text-align:center"><div style="display:flex;justify-content:center">' + duoOr('ibadah2', 170, char('ma', 'berdiri', 170, 'Ma')) + '</div><h2 style="font-size:18px;margin-top:10px">Jadwal sholat dan arah kiblat</h2><p class="muted" style="font-size:14px;line-height:1.5;margin:6px 0 14px">FaMa butuh lokasimu untuk menghitung waktu sholat dan arah kiblat. Lokasi hanya disimpan di HP ini.</p><button class="btn ink block" data-act="loc">' + ic('pin', 20, '#F7F2EC') + 'Pakai lokasi saya</button></div>' +
        '<div><label class="lbl" for="city">Atau pilih kota</label><select id="city">' + cityOpts + '</select></div><p id="locmsg" class="muted" role="status" style="font-size:13px;margin:0"></p></div></div>' + nav('#/ibadah'));
      bindLoc();
      return;
    }
    var list = todayTimes(), n = nextPrayer(), q = SH.qibla(st.loc.lat, st.loc.lng);
    var rows = list.map(function (t) {
      var isNext = n && t.key === n.key && t.at.toDateString() === n.at.toDateString();
      var sw = t.adzan ? '<button class="sw2 sm" role="switch" data-adzan="' + t.key + '" aria-checked="' + !!st.adzan[t.key] + '" aria-label="Adzan ' + t.name + '"><i></i></button>' : '<span class="swgap"></span>';
      return '<li class="pt' + (isNext ? ' nx' : '') + '"><span class="pn">' + t.name + '</span><b>' + t.label + '</b>' + sw + '</li>';
    }).join('');
    var sub = [st.loc.area, st.loc.acc ? 'akurasi ±' + st.loc.acc + ' m' : ''].filter(Boolean).join(' · ');
    view('<div class="screen"><header class="topbar" style="padding-left:20px"><h1 style="font-size:24px;font-weight:800;flex:1">Ibadah</h1><button class="locpill" data-act="loc" aria-label="Perbarui lokasi">' + ic('pin', 15, '#54409F') + '<span>' + esc(st.loc.name) + '</span></button></header>' +
      '<div class="pad" style="display:flex;flex-direction:column;gap:12px">' +
      (n ? '<section class="ihero rise"><div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:600;color:var(--ink2)">Menuju ' + n.name + '</div><div style="font-size:44px;font-weight:800;line-height:1.1">' + n.label + '</div><div class="cdrow" id="cd" role="timer" aria-label="' + countdown(n) + '">' + cdHTML(n) + '</div>' + (sub ? '<div class="isub">' + esc(sub) + '</div>' : '') + '</div><div class="lively" style="line-height:0;align-self:flex-end">' + duoOr('ibadah', 156, char('ma', 'berdiri', 150, 'Ma')) + '</div></section>' : '') +
      '<section class="card ptimes"><ul>' + rows + '</ul></section>' +
      '<p class="kemenag">Metode Kemenag RI (Subuh 20°, Isya 18°). Bisa berbeda 1–2 menit dengan jadwal masjid setempat.' + (native ? '' : ' Notifikasi adzan hanya ada di aplikasi FaMa (APK).') + '</p>' +
      '<section class="row" style="gap:10px"><a class="card" href="#/dzikir/pagi" style="flex:1;color:var(--ink);background:#FFF7E6;border-color:#F1DFB5">' + ic('sun', 24, '#9A6A00') + '<b style="display:block;margin-top:6px">Dzikir pagi</b><span class="muted" style="font-size:12px">' + (dzDay().pagiOk ? 'Sudah dibaca' : 'Belum dibaca') + '</span></a><a class="card" href="#/dzikir/petang" style="flex:1;color:var(--ink);background:var(--tint)">' + ic('moon', 24, '#54409F') + '<b style="display:block;margin-top:6px">Dzikir petang</b><span class="muted" style="font-size:12px">' + (dzDay().petangOk ? 'Sudah dibaca' : 'Belum dibaca') + '</span></a></section>' +
      '<a class="card row" href="#/mushaf/18" style="color:var(--ink);background:var(--sageT);border-color:#C9D9C6">' + ic('book', 22, '#3F5F45') + '<span style="flex:1"><b>Surah Al-Kahfi</b><br><span class="muted" style="font-size:12px">Disunnahkan dibaca malam dan hari Jumat</span></span></a>' +
      '<section class="card" style="text-align:center"><h2 style="font-size:18px">Arah kiblat</h2><p class="muted" style="font-size:13px;margin:4px 0 10px">' + Math.round(q) + '° dari utara, searah jarum jam</p>' + compassSVG(q) +
      '<p id="cmsg" class="muted" role="status" style="font-size:13px;margin:12px 0">Letakkan HP mendatar, lalu ketuk mulai. Putar badan sampai Ka\'bah tepat di atas.</p>' +
      '<button class="btn pur block" data-act="compass">' + ic('compass', 20, '#fff') + '<span>Mulai kompas</span></button></section>' +
      '<details class="card"><summary style="font-weight:600">Pilih kota secara manual</summary><div style="margin-top:10px"><label class="lbl" for="city">Kota</label><select id="city">' + cityOpts + '</select><p id="locmsg" class="muted" role="status" style="font-size:13px"></p></div></details>' +
      '<p class="muted" style="font-size:12px;text-align:center;margin:0">Pengingat dzikir dan Al-Kahfi ada di menu Atur.</p>' +
      '</div></div>' + nav('#/ibadah'));
    bindLoc();
    var lastNext = n && n.key;
    tick = setInterval(function () {
      var el = document.getElementById('cd'), nn = nextPrayer(); if (!el || !nn) return;
      if (nn.key !== lastNext) { ibadah(); return; }
      var c = cdParts(nn), bs = el.querySelectorAll('.cdb b');
      for (var k = 0; k < 3; k++) if (bs[k].textContent !== c[k]) { bs[k].textContent = c[k]; if (k === 2 && !REDUCE) { bs[k].classList.remove('tk'); void bs[k].offsetWidth; bs[k].classList.add('tk'); } }
      if (c[2] === '00') el.setAttribute('aria-label', countdown(nn));
    }, 1000);
    $app.querySelector('.screen').addEventListener('click', function (e) {
      var b = e.target.closest('[data-adzan]');
      if (b) { var k = b.dataset.adzan; st.adzan[k] = !st.adzan[k]; save(); syncAdzan(); b.setAttribute('aria-checked', st.adzan[k]); toast('Adzan ' + b.getAttribute('aria-label').replace('Adzan ', '') + (st.adzan[k] ? ' dinyalakan' : ' dimatikan')); return; }
      var c = e.target.closest('[data-act="compass"]');
      if (c) {
        var label = c.querySelector('span'), msg = document.getElementById('cmsg'), dial = document.getElementById('dial'), wrap = document.getElementById('cmp');
        if (compassOn) { stopCompass(); label.textContent = 'Mulai kompas'; msg.textContent = 'Kompas berhenti.'; dial.style.transform = ''; wrap.classList.remove('ok'); return; }
        var ok = startCompass(function (h) {
          if (!document.body.contains(dial)) return;
          dial.style.transform = 'rotate(' + (-h).toFixed(1) + 'deg)';
          var diff = Math.abs(((q - h) % 360 + 540) % 360 - 180);
          wrap.classList.toggle('ok', diff < 5);
          msg.textContent = diff < 5 ? 'Sudah menghadap kiblat.' : 'Putar ' + (((q - h) % 360 + 360) % 360 < 180 ? 'ke kanan' : 'ke kiri') + ' sekitar ' + Math.round(diff) + '°';
        });
        label.textContent = 'Hentikan kompas';
        if (!ok) msg.textContent = 'Sensor kompas tidak tersedia di HP ini.';
      }
    });
  }
  /* Kompas kiblat: piringan berputar mengikuti utara; Ka'bah di tepi piringan, garis putus-putus ke tengah */
  function compassSVG(q) {
    var t = '';
    for (var i = 0; i < 72; i++) { var a = i * 5, big = a % 30 === 0; t += '<line x1="150" y1="' + (big ? 26 : 30) + '" x2="150" y2="40" stroke="#2A2240" stroke-width="' + (big ? 3 : 1.6) + '" stroke-linecap="round" transform="rotate(' + a + ' 150 150)"/>'; }
    var L = [['U', 0], ['T', 90], ['S', 180], ['B', 270]].map(function (x) {
      return '<text x="150" y="70" text-anchor="middle" font-size="22" font-weight="800" fill="' + (x[0] === 'U' ? '#B3263E' : '#2A2240') + '" font-family="Lexend,sans-serif" transform="rotate(' + x[1] + ' 150 150)">' + x[0] + '</text>';
    }).join('');
    var grid = '';
    for (var g = 0; g < 9; g++) { grid += '<line x1="' + (78 + g * 18) + '" y1="70" x2="' + (78 + g * 18) + '" y2="230"/><line x1="70" y1="' + (78 + g * 18) + '" x2="230" y2="' + (78 + g * 18) + '"/>'; }
    var kaaba = '<g transform="translate(150 22)"><g transform="rotate(' + (-q).toFixed(1) + ')"><rect x="-15" y="-15" width="30" height="30" rx="4" fill="#1F1A2E"/><rect x="-15" y="-7" width="30" height="5" fill="#E2B33C"/><path d="M-6 15 v-8 a6 6 0 0 1 12 0 v8" fill="#3A3150"/><rect x="-15" y="-15" width="30" height="30" rx="4" fill="none" stroke="#fff" stroke-width="2"/></g></g>';
    return '<div class="cmp" id="cmp"><svg id="dial" viewBox="0 0 300 300" aria-hidden="true">' +
      '<circle cx="150" cy="150" r="140" fill="#fff" stroke="#3E9A5E" stroke-width="12"/>' + t + L +
      '<clipPath id="cc"><circle cx="150" cy="150" r="80"/></clipPath><circle cx="150" cy="150" r="80" fill="#DDF0E3"/><g clip-path="url(#cc)" stroke="#fff" stroke-width="6" opacity=".75">' + grid + '</g>' +
      '<g transform="rotate(' + q.toFixed(1) + ' 150 150)"><line x1="150" y1="44" x2="150" y2="104" stroke="#D6282B" stroke-width="3.5" stroke-dasharray="7 6" stroke-linecap="round"/>' + kaaba + '</g></svg>' +
      '<div class="cptr" aria-hidden="true"></div><img class="clogo" src="img/logo-fama.png" alt="" width="92" height="92"></div>';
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
    if (sel) sel.addEventListener('change', function () { var c = CITIES[+sel.value]; if (!c) return; st.loc = { lat: c[1], lng: c[2], name: c[0], area: 'Dipilih manual', src: 'kota' }; save(); syncAdzan(); ibadah(); });
  }

  /* ---------- layar: mushaf per halaman (Mushaf Madinah) ---------- */
  /* ---------- huruf mushaf Madinah cetakan 1405 H (satu font per halaman, KFGQPC) ----------
     Diunduh sekali saat halaman dibuka lalu disimpan di HP, jadi berikutnya bisa dibaca tanpa internet. */
  var QPC_SRC = ['https://cdn.jsdelivr.net/gh/zonetecde/mushaf-layout@3006b52dda1e8be4272c59b3b4174b415d5c5943/fonts/QPC1/', 'https://raw.githubusercontent.com/zonetecde/mushaf-layout/3006b52dda1e8be4272c59b3b4174b415d5c5943/fonts/QPC1/'];
  var qpcDone = {}, qpcWait = {};
  function qpcReady(p) { return !!qpcDone[p]; }
  function qpcName(p) { return 'p' + ('00' + p).slice(-3) + '.woff2'; }
  function qpcBuf(p) {
    var file = qpcName(p), key = 'https://fama.local/qpc1/' + file;
    var fromNet = function (i) {
      if (i >= QPC_SRC.length) return Promise.reject(new Error('offline'));
      return fetch(QPC_SRC[i] + file).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(function () { return fromNet(i + 1); });
    };
    if (!window.caches) return fromNet(0);
    return caches.open('fama-qpc1').then(function (c) {
      return c.match(key).then(function (hit) {
        if (hit) return hit.arrayBuffer();
        return fromNet(0).then(function (buf) { c.put(key, new Response(buf.slice(0), { headers: { 'Content-Type': 'font/woff2' } })).catch(function () {}); return buf; });
      });
    });
  }
  function qpcFont(p) {
    if (qpcDone[p]) return Promise.resolve();
    if (qpcWait[p]) return qpcWait[p];
    return (qpcWait[p] = qpcBuf(p).then(function (buf) {
      var f = new FontFace('qpc' + p, buf); return f.load();
    }).then(function (f) { document.fonts.add(f); qpcDone[p] = 1; }).catch(function (e) { delete qpcWait[p]; throw e; }));
  }
  var JUZN = ['الأَوَّلُ', 'الثَّانِي', 'الثَّالِثُ', 'الرَّابِعُ', 'الخَامِسُ', 'السَّادِسُ', 'السَّابِعُ', 'الثَّامِنُ', 'التَّاسِعُ', 'العَاشِرُ', 'الحَادِي عَشَرَ', 'الثَّانِي عَشَرَ', 'الثَّالِثَ عَشَرَ', 'الرَّابِعَ عَشَرَ', 'الخَامِسَ عَشَرَ', 'السَّادِسَ عَشَرَ', 'السَّابِعَ عَشَرَ', 'الثَّامِنَ عَشَرَ', 'التَّاسِعَ عَشَرَ', 'العِشْرُونَ', 'الحَادِي وَالعِشْرُونَ', 'الثَّانِي وَالعِشْرُونَ', 'الثَّالِثُ وَالعِشْرُونَ', 'الرَّابِعُ وَالعِشْرُونَ', 'الخَامِسُ وَالعِشْرُونَ', 'السَّادِسُ وَالعِشْرُونَ', 'السَّابِعُ وَالعِشْرُونَ', 'الثَّامِنُ وَالعِشْرُونَ', 'التَّاسِعُ وَالعِشْرُونَ', 'الثَّلَاثُونَ'];
  function JUZ_AR(j) { return 'الجُزْءُ ' + (JUZN[j - 1] || j); }

  /* ---------- layar: mushaf per halaman (15 baris Madinah) ---------- */
  var AR_DIG = '٠١٢٣٤٥٦٧٨٩';
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return AR_DIG[+d]; }); }
  /* bingkai nama surah: garis ganda, ujung berpola anyaman, tengah lonjong putih */
  function mshSVG() {
    return '<svg class="mshb" viewBox="0 0 320 36" preserveAspectRatio="none" aria-hidden="true"><rect x="1" y="1" width="318" height="34" rx="2" fill="#FFFEFB" stroke="#2A2240" stroke-width="1.6"/><rect x="4" y="4" width="312" height="28" fill="none" stroke="#2A2240" stroke-width=".6"/>' +
      [6, 242].map(function (x) { var h = '<rect x="' + x + '" y="6" width="72" height="24" fill="none" stroke="#2A2240" stroke-width=".6"/>'; for (var i = 0; i < 12; i++) for (var j = 0; j < 4; j++) h += '<path d="M' + (x + 3 + i * 6) + ' ' + (9 + j * 6) + 'l3 -3 3 3 -3 3z" fill="none" stroke="#2A2240" stroke-width=".55"/>'; return h; }).join('') +
      '<rect x="84" y="6.5" width="152" height="23" rx="11.5" fill="#FFFEFB" stroke="#2A2240" stroke-width="1.1"/><rect x="87" y="9" width="146" height="18" rx="9" fill="none" stroke="#2A2240" stroke-width=".5"/></svg>';
  }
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
  function isDarkUI() { return !!(window.FaMaTheme && window.FaMaTheme.dark()); }
  /* ---------- klip berdua Fa & Ma: tempatnya bergiliran setiap aplikasi dibuka ---------- */
  var DUO = { 'duo-salam': ['Fa melambai, Ma memegang mushaf', 404], 'duo-mushaf': ['Fa memegang mushaf, Ma menyapa', 388],
    'duo-hijau': ['Fa memegang mushaf, Ma bercerita', 472], 'duo-biru': ['Fa memegang mushaf, Ma menyapa dengan senyum', 420] };
  var DUO_SLOTS = ['home', 'setor', 'ibadah', 'tuhfah', 'koleksi', 'dzikir'], DUO_MAP = null;
  /* tiap kunjungan: tiga klip mengisi tiga tempat berbeda; tempat dan klipnya bergeser setiap kali aplikasi dibuka */
  function duoMap() {
    if (DUO_MAP) return DUO_MAP;
    var r = (st.duoRot || 0) + 1; st.duoRot = r; save();
    var n = DUO_SLOTS.length, clips = Object.keys(DUO); DUO_MAP = {};
    for (var k = 0; k < 3; k++) DUO_MAP[DUO_SLOTS[(r + k * 2) % n]] = clips[(r + k) % clips.length];
    return DUO_MAP;
  }
  function duoClip(name, h) {
    var d = DUO[name], w = Math.round(h * d[1] / 480);
    var still = REDUCE || (/Apple/.test(navigator.vendor || '') && !/CriOS|FxiOS/.test(navigator.userAgent)) || !document.createElement('video').canPlayType('video/webm; codecs="vp9"');
    return '<span class="duo" role="img" aria-label="' + d[0] + '" style="width:' + w + 'px;height:' + h + 'px">' + (still ? '<img src="img/' + name + '.webp" alt="" width="' + w + '" height="' + h + '">' :
      '<video src="img/' + name + '.webm" poster="img/' + name + '.webp" width="' + w + '" height="' + h + '" autoplay loop muted playsinline disablepictureinpicture aria-hidden="true"></video>') + '</span>';
  }
  /* di tempat yang sedang kebagian giliran, klip berdua menggantikan karakter biasa */
  function duoOr(slot, h, fallback) { var m = duoMap()[slot]; return m ? duoClip(m, h) : fallback; }
  function markRead(key) { if (!st.read || st.read.day !== today()) st.read = { day: today(), k: [] }; if (st.read.k.indexOf(key) < 0) { st.read.k.push(key); save(); } }
  function readToday() { return st.read && st.read.day === today() ? st.read.k.length : 0; }
  /* Misi hari ini: lima kegiatan nyata, dicentang otomatis dari pemakaian aplikasi */
  function misi() {
    var done = st.days[today()] || 0, tg = st.target || 5, due = dueList(), dueN = Object.keys(due).reduce(function (n, x) { return n + due[x].length; }, 0);
    var dz = dzDay(), dzN = (dz.pagiOk ? 1 : 0) + (dz.petangOk ? 1 : 0), dg = dailyGame(), gOk = !!(st.daily && st.daily.day === today()), rd = readToday();
    var setorHref = st.last ? '#/setor/' + st.last.s : '#/surah?setor=1', dzHref = '#/dzikir/' + (dz.pagiOk ? 'petang' : (new Date().getHours() >= 14 ? 'petang' : 'pagi'));
    return [
      { ok: done >= tg, icon: 'mic', c: ['#F6E3E2', '#8C4A52'], t: 'Setor ' + tg + ' ayat lancar', sub: done ? done + ' dari ' + tg + ' ayat' : (st.last ? 'Lanjut ' + st.last.latin + ' ' + st.last.from + '–' + st.last.to : 'Pilih surah yang sedang dihafal'), href: setorHref },
      { ok: dueN === 0, icon: 'repeat', c: ['#EEE8FA', '#54409F'], t: dueN ? 'Ulang ' + dueN + ' ayat' : 'Hafalan terjaga', sub: dueN ? 'Supaya hafalan tetap kuat' : 'Tidak ada ayat yang perlu diulang', href: '#/koleksi' },
      { ok: rd >= 1, icon: 'book', c: ['#E3ECE1', '#3F5F45'], t: 'Baca mushaf', sub: rd ? rd + ' halaman atau surah dibuka' : 'Lanjut halaman ' + (st.lastPage || 1), href: '#/hal/' + (st.lastPage || 1) },
      { ok: dzN === 2, icon: dz.pagiOk ? 'moon' : 'sun', c: ['#FFF4DA', '#9A6A00'], t: 'Dzikir pagi dan petang', sub: dzN + ' dari 2 selesai', href: dzHref },
      { ok: gOk, icon: 'puzzle', c: ['#FBF0E6', '#6B4F12'], t: 'Tantangan: ' + dg[1], sub: gOk ? 'Selesai, +3 bintang' : '10 soal, bonus 3 bintang', href: '#/game/' + dg[0] + '?harian=1' }
    ];
  }
  /* kartu streak ngaji: hari beruntun dan 7 hari pekan ini (Senin sampai Ahad) */
  function streakCard() {
    var sk = streak(), d = new Date(), dow = (d.getDay() + 6) % 7, mon = new Date(d); mon.setDate(d.getDate() - dow);
    var NM = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'AHD'], dots = '';
    for (var i = 0; i < 7; i++) {
      var x = new Date(mon); x.setDate(mon.getDate() + i); var k = ymd(x), on = st.days[k] !== undefined || ((st.misi || {})[k] || 0) >= 3, isT = i === dow;
      dots += '<span class="skd' + (on ? ' on' : '') + (isT ? ' t' : '') + (i > dow ? ' f' : '') + '"><small>' + NM[i] + '</small><i>' + (on ? ic('flame', 13, '#fff') : '') + '</i></span>';
    }
    var todayOn = st.days[today()] !== undefined;
    return '<div class="hstk"><div class="hstkh"><span class="hstkf' + (sk ? ' on' : '') + '">' + ic('flame', 22, sk ? '#fff' : '#B8A9A0') + '</span><div style="flex:1;min-width:0"><b>' + (sk ? sk + ' hari beruntun' : 'Streak ngaji') + '</b><span>' + (todayOn ? 'Api hari ini sudah menyala. Sampai jumpa besok!' : sk ? 'Ngaji hari ini supaya apinya tidak padam.' : 'Ngaji hari ini untuk menyalakan api pertamamu.') + '</span></div></div></div>';
  }
  function misiCard() {
    var m = misi(), n = m.filter(function (x) { return x.ok; }).length, k = today();
    st.misi = st.misi || {}; if ((st.misi[k] || 0) !== n) { st.misi[k] = n; var ks = Object.keys(st.misi).sort(); while (ks.length > 60) delete st.misi[ks.shift()]; save(); }
    var r = 20, C = 2 * Math.PI * r, ring = '<svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="' + r + '" fill="none" stroke="#EEE8FA" stroke-width="6"/><circle cx="27" cy="27" r="' + r + '" fill="none" stroke="#6A55C2" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + (C * n / 5).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 27 27)"/><text x="27" y="32" text-anchor="middle" font-family="Lexend" font-weight="800" font-size="15" fill="#2A2240">' + n + '/5</text></svg>';
    var sk = streak();
    return '<div class="hmisi"><div class="row" style="gap:12px">' + ring + '<div style="flex:1;min-width:0"><b style="font-size:16px">Misi hari ini</b><div class="muted" style="font-size:12.5px">' + (n === 5 ? 'Masya Allah, semua misi selesai!' : n ? 'Tinggal ' + (5 - n) + ' misi lagi' : 'Ayo mulai dari yang paling mudah') + '</div></div>' + '' + '</div>' +
      '<ul class="mlist">' + m.map(function (x) { return '<li><a class="mrow' + (x.ok ? ' ok' : '') + '" href="' + x.href + '"><span class="mic" style="background:' + x.c[0] + '">' + ic(x.icon, 19, x.c[1]) + '</span><span style="flex:1;min-width:0"><b>' + esc(x.t) + '</b><span>' + esc(x.sub) + '</span></span><span class="mck" aria-label="' + (x.ok ? 'selesai' : 'belum') + '">' + (x.ok ? ic('check', 15, '#fff') : '') + '</span></a></li>'; }).join('') + '</ul>' + week() + '</div>';
  }
  function halaman(p) {
    p = Math.max(1, Math.min(604, p));
    if (!TURN) loadingView('Membuka halaman ' + p + '…');
    getPage(p).then(function (pg) {
      var ss = pageSurahs(pg);
      return Promise.all([getIndex(), Promise.all(ss.map(getSurah)), st.tajwidPage ? Promise.all(ss.map(getQC)) : null]).then(function (r) { return [pg, r[0], r[1]]; });
    }).then(function (res) {
      var pg = res[0], idx = res[1], sur = {}, tj = !!st.tajwidPage;
      res[2].forEach(function (s) { sur[s.n] = s; });
      st.lastPage = p; markRead('h' + p); save();
      clearTimeout(window.__rd); window.__rd = setTimeout(function () { if (location.hash === '#/hal/' + p) { st.readPg = st.readPg || {}; if (!st.readPg[p]) { st.readPg[p] = today(); save(); } } }, 12000);
      var words = {}; // kata per ayat, polos atau berwarna tajwid
      function wordsOf(s, a) {
        var k = s + ':' + a; if (words[k]) return words[k];
        var t = sur[s].ayat[a - 1];
        return (words[k] = tj ? TJ.wordsHTML(t, qcTJ(s, a)).words : t.split(' ').map(esc));
      }
      var names = [], ayList = [], rulesSeen = {};
      pg.l.forEach(function (ln) { if (ln[0] !== 'h' && ln[0] !== 'b') ln.forEach(function (sg) { var nm = idx[sg[0] - 1][2]; if (names.indexOf(nm) < 0) names.push(nm); if (sg[3] > sg[2] && !ayList.some(function (x) { return x[0] === sg[0] && x[1] === sg[1]; })) ayList.push([sg[0], sg[1]]); }); });
      if (!names.length) names = ss.map(function (s) { return idx[s - 1][2]; });
      if (tj) ayList.forEach(function (x) { TJ.rulesOf(sur[x[0]].ayat[x[1] - 1], qcTJ(x[0], x[1])).forEach(function (r) { rulesSeen[r.id] = r; }); });
      var center = p <= 2;
      var lines = pg.l.map(function (ln) {
        if (ln[0] === 'h') return '<div class="msh">' + mshSVG() + '<span class="ar">سُورَةُ ' + esc(idx[ln[1] - 1][1]) + '</span></div>';
        if (ln[0] === 'b') return '<div class="mbs ar">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>';
        var h = '';
        ln.forEach(function (sg) {
          var w = wordsOf(sg[0], sg[1]), at = ' data-s="' + sg[0] + '" data-a="' + sg[1] + '"';
          for (var i = sg[2]; i < sg[3]; i++) h += '<span class="wd"' + at + ' data-w="' + i + '">' + w[i] + '</span> ';
          if (sg[4]) h += '<span class="en"' + at + '>' + arNum(sg[1]) + '</span> ';
        });
        return '<div class="ml' + (center ? ' c' : '') + '">' + h + '</div> ';
      }).join('');
      var flow = st.pz > 1.001, wantGlyph = !tj && !flow && pg.g;
      var firstW = {}; pg.l.forEach(function (ln) { if (ln[0] !== 'h' && ln[0] !== 'b') ln.forEach(function (sg) { var k = sg[0] + ':' + sg[1]; if (firstW[k] == null || sg[2] < firstW[k]) firstW[k] = sg[2]; }); });
      function glyphLines() {
        var cnt = {};
        return pg.l.map(function (ln, li) {
          if (ln[0] === 'h') return '<div class="msh">' + mshSVG() + '<span class="ar">سُورَةُ ' + esc(idx[ln[1] - 1][1]) + '</span></div>';
          if (ln[0] === 'b') return '<div class="mbs qb">' + esc(pg.g[li] || '') + '</div>';
          return '<div class="ml g' + (center ? ' c' : '') + '" style="font-family:qpc' + p + '">' + (pg.g[li] || []).map(function (w) { var k = w[0] + ':' + w[1]; if (/^[\s]*$/.test(w[2])) return ''; var isEnd = false; cnt[k] = cnt[k] || 0; var wi2 = (firstW[k] || 0) + cnt[k]; var tot = (sur[w[0]] && sur[w[0]].ayat[w[1] - 1].split(' ').filter(function (x) { return /[ء-يٱ]/.test(x); }).length) || 999; if (wi2 >= tot) isEnd = true; else cnt[k]++; return isEnd ? '<span class="en" data-s="' + w[0] + '" data-a="' + w[1] + '">' + esc(w[2]) + '</span>' : '<span class="wd" data-s="' + w[0] + '" data-a="' + w[1] + '" data-w="' + wi2 + '">' + esc(w[2]) + '</span>'; }).join(' ') + '</div> ';
        }).join('');
      }
      var useGlyph = wantGlyph && qpcReady(p);
      var famSeen = {}; Object.keys(rulesSeen).forEach(function (k) { if (TJ.RULES[k].fam) famSeen[TJ.RULES[k].fam] = 1; });
      var legend = tj ? '<div class="tjleg" aria-label="Keterangan warna tajwid">' + Object.keys(TJ.FAM).filter(function (f) { return famSeen[f]; }).map(function (f) { return '<span><i style="background:' + TJ.COLORS[f] + '"></i>' + TJ.FAM[f] + '</span>'; }).join('') + '</div>' : '';
      view('<div class="screen" style="padding-bottom:150px">' +
        '<header class="topbar"><button class="iconbtn" style="background:var(--tint)" data-hback="#/surah" aria-label="Keluar dari mushaf">' + ic('back', 22) + '</button><div style="flex:1;min-width:0"><h1>' + esc(names.join(' · ')) + '</h1><div class="muted" style="font-size:12px">Halaman ' + p + ' · Juz ' + pg.j + '</div></div>' +
        '<a class="btn soft" style="height:44px;font-size:13px;padding:0 12px" href="#/mushaf/' + (ayList[0] ? ayList[0][0] : ss[0]) + '" data-rep="1">' + ic('list', 18) + 'Per ayat</a></header>' +
        '<div class="mtools"><button class="chip" data-act="tj" aria-pressed="' + tj + '">' + '<i class="tjdot" aria-hidden="true"></i>Tajwid</button><button class="chip" data-act="night" aria-pressed="' + !!st.night + '" aria-label="Mode malam">' + ic('moon', 16) + '</button>' +
        '<label class="pgsel"><span class="sr">Ke halaman</span><select id="pgsel">' + (function () { var o = ''; for (var i = 1; i <= 604; i++) o += '<option value="' + i + '"' + (i === p ? ' selected' : '') + '>Hal ' + i + '</option>'; return o; })() + '</select></label>' +
        '<div class="zoom"><button data-zoom="-1" aria-label="Perkecil huruf"' + (st.pz <= 1.001 ? ' disabled' : '') + '>A−</button><span id="zl">' + (flow ? Math.round(st.pz * 100) + '%' : '15 baris') + '</span><button data-zoom="1" aria-label="Perbesar huruf"' + (st.pz >= 1.999 ? ' disabled' : '') + '>A+</button></div></div>' +
        '<article class="mpage plain' + (flow ? ' flow' : '') + (st.night || isDarkUI() ? ' night' : '') + '" id="mp" aria-label="Mushaf halaman ' + p + '"><div class="mpt" aria-hidden="true"><span>' + esc(idx[(ayList[0] ? ayList[0][0] : ss[0]) - 1][2]) + '</span><span>Juz ' + pg.j + '</span></div><div class="mtext ar" id="mt">' + (useGlyph ? glyphLines() : lines) + '</div><div class="mpb">' + p + '</div></article>' +
        legend +
        '<p class="muted" style="text-align:center;font-size:12px;margin:10px 20px;line-height:1.5">Ketuk kata untuk memilih titik mulai, lalu tekan putar. Ketuk dua kali untuk pilihan lainnya. Geser untuk pindah halaman.</p></div>' +
        '<nav class="pager" aria-label="Pemutar murottal dan pindah halaman"><button class="iconbtn" data-pg="' + (p + 1) + '" aria-label="Halaman berikutnya"' + (p >= 604 ? ' disabled' : '') + '>' + ic('back', 22, '#F7F2EC') + '</button>' +
        '<button class="psb sm" data-act="pprev" aria-label="Ayat sebelumnya">' + ic('prev', 14, '#F7F2EC', true) + '</button>' +
        '<button class="ppb" data-act="pp" aria-label="Putar">' + ic('play', 22, '#2A2240', true) + '</button>' +
        '<button class="psb sm" data-act="pnext" aria-label="Ayat berikutnya">' + ic('next', 14, '#F7F2EC', true) + '</button>' +
        '<div class="pinfo" aria-live="polite"><b id="pnow">Putar halaman ini</b><span id="psub">' + esc(qariName()) + '</span></div>' +
        '<button class="psb sm rep" data-act="ploop" aria-pressed="' + !!MP.loop + '" aria-label="Ulangi ayat ini terus">' + ic('repeat', 15, '#F7F2EC') + '</button>' +
        '<button class="psb sm" data-act="pmur" aria-label="Pengaturan murottal">' + ic('list', 15, '#F7F2EC') + '</button>' +
        '<button class="iconbtn" data-pg="' + (p - 1) + '" aria-label="Halaman sebelumnya"' + (p <= 1 ? ' disabled' : '') + '>' + ic('back', 22, '#F7F2EC') + '</button></nav>');
      var root = document.querySelector('.screen'), pager = document.querySelector('.pager'), mp = document.getElementById('mp'), mt = document.getElementById('mt');
      pager.querySelectorAll('.iconbtn')[1].style.transform = 'scaleX(-1)';
      /* tampilan player: ayat yang dibaca diwarnai, kata yang sedang dibaca disorot, kata yang sudah lewat lebih tegas */
      var hlKey = '', hlWords = [], cursor = null, lastTap = { k: '', t: 0 };
      function hlClear() { root.querySelectorAll('.pl,.cw,.dn').forEach(function (x) { x.classList.remove('pl', 'dn', 'cw'); }); hlKey = ''; hlWords = []; }
      function hlSet(it) {
        var k = it[0] + ':' + it[1]; if (k === hlKey) return;
        hlClear(); hlKey = k;
        var ns = root.querySelectorAll('[data-s="' + it[0] + '"][data-a="' + it[1] + '"]');
        ns.forEach(function (x) { x.classList.add('pl'); });
        hlWords = Array.prototype.filter.call(ns, function (x) { return x.classList.contains('wd'); });
        if (hlWords[0] && MUR().follow) { var r = hlWords[0].getBoundingClientRect(); if (r.top < 80 || r.bottom > innerHeight - 120) hlWords[0].scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      }
      var lastW = -1;
      function hlProgress() {
        var it = mpCur(); if (!hlWords.length || !audio.duration || !it) return;
        var w = wordAt(it[0], it[1], segPos(), segDur());
        if (w === lastW) return; lastW = w;
        hlWords.forEach(function (x) { var k = +x.dataset.w; x.classList.toggle('dn', k < w); x.classList.toggle('cw', k === w); });
        var sub = document.getElementById('psub'); if (sub && MP.st !== 'idle') sub.textContent = 'Kata ' + (w + 1) + ' · ' + qariName();
      }
      var raf = 0;
      function loop() { if (!document.body.contains(mp)) return; hlProgress(); if (MP.st === 'play') raf = requestAnimationFrame(loop); }
      function setCursor(s0, a0, w0) {
        cursor = s0 ? { s: s0, a: a0, w: w0 || 0 } : null;
        root.querySelectorAll('.wd.on,.en.on,.wd.sel').forEach(function (x) { x.classList.remove('on', 'sel'); });
        if (!cursor) return;
        root.querySelectorAll('[data-s="' + s0 + '"][data-a="' + a0 + '"]').forEach(function (x) { x.classList.add('on'); if (x.classList.contains('wd') && +x.dataset.w === cursor.w) x.classList.add('sel'); });
      }
      function idxOf(s0, a0) { var r = -1; ayList.forEach(function (x, k) { if (x[0] === s0 && x[1] === a0) r = k; }); return r; }
      /* ayat yang mulai di halaman sebelumnya tetap bisa diputar dari kata yang diketuk */
      function listWith(s0, a0) { var k = idxOf(s0, a0); if (k >= 0) return [ayList, k]; return [[[s0, a0]].concat(ayList), 0]; }
      function startAt(s0, a0, w0) { var L0 = listWith(s0, a0); lastW = -1; mpStart(p, L0[0], L0[1], w0); }
      MP.ui = function () {
        if (!document.body.contains(mp)) { MP.ui = null; return; }
        var ppb = pager.querySelector('.ppb'), now = document.getElementById('pnow'), sub = document.getElementById('psub');
        var on = MP.st !== 'idle' && MP.page === p, it = on ? mpCur() : null;
        ppb.innerHTML = MP.st === 'play' && on ? ic('pause', 22, '#2A2240', true) : ic('play', 22, '#2A2240', true);
        ppb.setAttribute('aria-label', MP.st === 'play' && on ? 'Jeda' : (MP.st === 'pause' && on ? 'Lanjutkan' : 'Putar'));
        ppb.classList.toggle('on', MP.st === 'play' && on);
        var lb = pager.querySelector('[data-act="ploop"]'); lb.setAttribute('aria-pressed', !!MP.loop);
        if (it) now.textContent = 'QS ' + it[0] + ':' + it[1] + (MP.loop ? ' · diulang' : '') + (MP.st === 'pause' ? ' · dijeda' : '');
        else if (cursor) now.textContent = 'Mulai dari QS ' + cursor.s + ':' + cursor.a + (cursor.w ? ' kata ' + (cursor.w + 1) : '');
        else now.textContent = 'Putar halaman ini';
        if (!it && sub) sub.textContent = qariName();
        if (it) { hlSet(it); lastW = -1; hlProgress(); } else hlClear();
        cancelAnimationFrame(raf); if (MP.st === 'play' && on) raf = requestAnimationFrame(loop);
      };
      if (MP.pending === p && MP.st === 'play') { MP.pending = 0; mpStart(p, ayList, 0); } else MP.ui();
      fitPage(mp, mt, flow);
      if (wantGlyph && !useGlyph) qpcFont(p).then(function () {
        if (!document.body.contains(mt) || st.tajwidPage || st.pz > 1.001) return;
        mt.innerHTML = glyphLines(); fitPage(mp, mt, false);
        if (cursor) setCursor(cursor.s, cursor.a, cursor.w); if (MP.ui) { hlKey = ''; MP.ui(); }
      }).catch(function () {});
      [p + 1, p - 1].forEach(function (q) { if (q >= 1 && q <= 604 && !st.tajwidPage && st.pz <= 1.001) qpcFont(q).catch(function () {}); });
      var onRs = function () { if (!document.body.contains(mt)) { window.removeEventListener('resize', onRs); return; } fitPage(mp, mt, st.pz > 1.001); };
      window.addEventListener('resize', onRs);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (document.body.contains(mt)) fitPage(mp, mt, st.pz > 1.001); });
      function goPage(n) { n = Math.max(1, Math.min(604, n)); if (n === p) return; if (MP.st !== 'idle') mpStop(); turnTo(n, n > p ? 1 : -1); }
      function mark(s0, a0) { if (!s0) { if (!cursor || MP.st === 'idle') setCursor(null); } }
      root.addEventListener('click', function (e) {
        var zb = e.target.closest('[data-zoom]');
        if (zb) { var Z = [1, 1.25, 1.4, 1.6, 1.8, 2], zi = Z.indexOf(st.pz); if (zi < 0) zi = 2; zi = Math.max(0, Math.min(Z.length - 1, zi + (+zb.dataset.zoom))); st.pz = Z[zi]; save(); halaman(p); return; }
        if (e.target.closest('[data-act="tj"]')) { st.tajwidPage = !st.tajwidPage; save(); halaman(p); return; }
        var nb = e.target.closest('[data-act="night"]'); if (nb) { st.night = !st.night; save(); nb.setAttribute('aria-pressed', st.night); var mp0 = document.getElementById('mp'); if (mp0) mp0.classList.toggle('night', st.night); return; }
        var a = e.target.closest('.wd,.en');
        if (a) {
          var s0 = +a.dataset.s, a0 = +a.dataset.a, w0 = a.classList.contains('wd') ? +a.dataset.w || 0 : 0, k0 = s0 + ':' + a0, now0 = Date.now();
          /* ketuk dua kali di ayat yang sama: buka pilihan lanjutan */
          if (lastTap.k === k0 && now0 - lastTap.t < 380) { lastTap = { k: '', t: 0 }; ayahMenu(s0, a0); return; }
          lastTap = { k: k0, t: now0 };
          setCursor(s0, a0, w0);
          var it0 = MP.page === p ? mpCur() : null;
          if (MP.st === 'play') {
            /* sedang diputar: langsung lompat ke kata yang diketuk */
            if (it0 && it0[0] === s0 && it0[1] === a0 && audio.duration) { try { audio.currentTime = (SEG.end ? SEG.start : 0) + wordTime(s0, a0, w0, segDur()); } catch (e2) { /* abaikan */ } lastW = -1; hlProgress(); }
            else startAt(s0, a0, w0);
          } else if (MP.st === 'pause' && MP.page === p) { MP.st = 'idle'; try { audio.pause(); } catch (e3) { /* abaikan */ } MP.ui(); }
          else MP.ui();
          return;
        }
        if (e.target.closest('#mp') && MP.st !== 'play' && cursor) { setCursor(null); if (MP.st === 'pause') MP.st = 'idle'; MP.ui(); }
      });
      pager.addEventListener('click', function (e) {
        var g = e.target.closest('[data-pg]'); if (g && !g.disabled) { goPage(+g.dataset.pg); return; }
        if (e.target.closest('[data-act="pp"]')) {
          if (MP.st === 'play') mpPause();
          else if (MP.st === 'pause' && MP.page === p) mpPlay();
          else if (cursor) startAt(cursor.s, cursor.a, cursor.w);
          else if (ayList.length) startAt(ayList[0][0], ayList[0][1], 0);
          return;
        }
        var nv = e.target.closest('[data-act="pprev"],[data-act="pnext"]');
        if (nv) {
          var dir = nv.dataset.act === 'pnext' ? 1 : -1, ci = MP.st !== 'idle' && MP.page === p ? MP.i : (cursor ? Math.max(0, idxOf(cursor.s, cursor.a)) : -1);
          var L1 = MP.st !== 'idle' && MP.page === p ? MP.list : ayList, ni = ci + dir;
          if (ni < 0) { if (MP.st === 'play' && segPos() > 2) { segRestart(); } else if (p > 1) goPage(p - 1); return; }
          if (ni >= L1.length) { if (p < 604) { if (MP.st === 'play') { MP.keep = true; MP.pending = p + 1; turnTo(p + 1, 1); } else goPage(p + 1); } return; }
          var t1 = L1[ni]; setCursor(t1[0], t1[1], 0);
          if (MP.st === 'play') { lastW = -1; mpStart(p, L1, ni, 0); } else { if (MP.st === 'pause') MP.st = 'idle'; MP.ui(); }
          FX.buzz && FX.buzz('8');
          return;
        }
        if (e.target.closest('[data-act="ploop"]')) { MP.loop = !MP.loop; toast(MP.loop ? 'Ayat ini akan diulang terus' : 'Ulangi ayat dimatikan'); MP.ui(); return; }
        if (e.target.closest('[data-act="pmur"]')) { var fs0 = (ayList[0] || [ss[0]])[0]; murSheet(fs0); return; }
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
    Promise.all([getSurah(n), getQC(n)]).then(function (rr) {
      var s = rr[0], text = s.ayat[a - 1];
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
            var lw = qcLatinWords(n, a); if (lw && lw.length !== w.length) lw = null;
            tc.innerHTML = w.length ? '<div class="kpk" role="list">' + w.map(function (x, i) { return '<button class="kc' + (i ? '' : ' on') + '" role="listitem" data-kw="' + i + '"><span class="ar">' + esc(x[0]) + '</span>' + (lw ? '<span class="lt">' + esc(lw[i]) + '</span>' : '') + '<span class="id">' + esc(x[1]) + '</span></button>'; }).join('') + '</div><div class="kd" id="kd"></div><p class="muted" style="font-size:12px">Terjemah per kata dari quran.com. Dibaca dari kanan ke kiri.</p>' : '<p class="muted">Arti per kata belum tersedia untuk ayat ini.</p>';
          var kd = function (i) { var x = w[i], el = tc.querySelector('#kd'); if (!el || !x) return; tc.querySelectorAll('.kc').forEach(function (c) { c.classList.toggle('on', +c.dataset.kw === i); }); el.innerHTML = '<div class="ar">' + esc(x[0]) + '</div>' + (lw ? '<div class="lt">' + esc(lw[i]) + '</div>' : '') + '<div class="id">' + esc(x[1]) + '</div>'; };
            kd(0); tc.querySelectorAll('.kc').forEach(function (c) { c.addEventListener('click', function () { kd(+c.dataset.kw); }); });
          }).catch(function () { tc.innerHTML = '<p class="muted">Arti per kata gagal dimuat.</p>'; });
          return;
        } else if (t === 'tajwid') {
          var r = TJ.toHTML(text, qcTJ(n, a));
          sheetEl.querySelector('#ayTx').innerHTML = r.html;
          var seen = {}; r.rules.forEach(function (x) { seen[x.id] = 1; });
          tc.innerHTML = (r.rules.length ? '<ul class="tjlist">' + r.rules.map(function (x) { return '<li><i style="background:' + x.color + '"></i><span><b style="color:' + x.color + '">' + x.name + '</b><br>' + x.info + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">Tidak ada hukum bacaan yang ditandai di ayat ini.</p>') +
            '<details class="tjall"><summary>Arti setiap warna</summary><div class="tjleg" style="padding:10px 0 0">' + Object.keys(TJ.FAM).map(function (f) { return '<span><i style="background:' + TJ.COLORS[f] + '"></i>' + TJ.FAM[f] + '</span>'; }).join('') + '</div></details>' +
            '<p class="muted" style="font-size:12px;margin-top:10px">' + (r.src === 'qc' ? 'Penandaan hukum dari Quran.com.' : 'Warna ditandai otomatis.') + ' Tetap cek bacaan ke ustadz atau ustadzah.</p>';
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
        '</div>' + duoOr('setor', 168, char('ma', 'berdiri', 170, 'Ma siap mendengarkan')) + '</div></section>' +
        '<div class="pad" style="margin-top:16px;display:flex;flex-direction:column;gap:10px">' +
        '<a class="item" href="#/surah?setor=1"><span class="num" style="background:var(--roseT)">' + ic('list', 18, '#8C4A52') + '</span><span style="flex:1"><b>Pilih surah lain</b><br><span class="muted" style="font-size:12px">Daftar 114 surah</span></span></a>' +
        '<a class="item" href="#/game"><span class="num" style="background:#EFEAFB">' + ic('puzzle', 18, '#54409F') + '</span><span style="flex:1"><b>Game ayat dan murojaah pilih kata</b><br><span class="muted" style="font-size:12px">Lengkapi ayat, sambung ayat, tebak surah</span></span></a>' +
        '<a class="item" href="#/koleksi"><span class="num" style="background:var(--sageT)">' + ic('grid', 18, '#3F5F45') + '</span><span style="flex:1"><b>Koleksi hafalan</b><br><span class="muted" style="font-size:12px">' + lancarCount() + ' ayat lancar · ' + st.stars + ' bintang</span></span></a>' +
        '</div><div class="pad" style="margin-top:18px"><h2 style="font-size:16px;margin-bottom:10px">Perlu diulang hari ini' + (dueN ? ' (' + dueN + ' ayat)' : '') + '</h2>' +
        (dueKeys.length ? '<div class="list">' + dueKeys.map(function (k) { var r = idx[k - 1]; return '<button class="item" data-due="' + k + '" style="text-align:left;font:inherit"><span class="num" style="background:var(--roseT)">' + due[k].length + '</span><span style="flex:1"><b>' + esc(r[2]) + '</b><br><span class="muted" style="font-size:12px">Ayat ' + due[k].join(', ') + '</span></span>' + ic('mic', 20, '#6A55C2') + '</button>'; }).join('') + '</div>'
          : '<div class="card muted" style="font-size:14px">Belum ada yang perlu diulang. Ayat yang kurang lancar akan muncul di sini.</div>') +
        '</div></div>' + nav('#/setor'));
      $app.querySelectorAll('[data-due]').forEach(function (b) { b.addEventListener('click', function () { var k = +b.dataset.due; getSurah(k).then(function (d) { startSession(d, due[k]); }); }); });
    }).catch(function () { errorView('Gagal memuat.'); });
  }


  /* ---------- umpan balik: suara dibuat langsung (tanpa file) dan getar ---------- */
  var FX = (function () {
    var ctx = null, master = null;
    function ac() {
      if (st.gsound === false) return null;
      if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination); }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function tone(f, at, dur, type, vol, f2) {
      var c = ac(); if (!c) return;
      var t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
    }
    function bell(f, at, dur, vol) { tone(f, at, dur, 'sine', vol); tone(f * 2, at, dur * 0.6, 'sine', (vol || 0.2) * 0.25); }
    var N = function (semi) { return 523.25 * Math.pow(2, semi / 12); }; // C5
    var S = {
      tap: function () { tone(700, 0, 0.045, 'triangle', 0.07); },
      ok: function () { bell(N(4), 0, 0.18, 0.22); bell(N(9), 0.09, 0.3, 0.22); tone(N(16), 0.18, 0.25, 'sine', 0.06); },
      no: function () { tone(311, 0, 0.16, 'triangle', 0.2, 233); tone(233, 0.13, 0.26, 'triangle', 0.18, 175); },
      pop: function () { tone(880, 0, 0.06, 'sine', 0.16, 1320); },
      streak: function (n) { var b = Math.min(n, 8); [0, 4, 7, 12].forEach(function (x, i) { bell(N(x + b), i * 0.07, 0.22, 0.16); }); },
      star: function () { tone(N(19), 0, 0.12, 'sine', 0.1); tone(N(24), 0.06, 0.18, 'sine', 0.08); },
      tick: function (i) { tone(N(i % 12), 0, 0.07, 'triangle', 0.1); },
      win: function () { [0, 4, 7, 12].forEach(function (x, i) { bell(N(x), i * 0.12, 0.3, 0.2); }); [0, 4, 7].forEach(function (x) { bell(N(x + 12), 0.5, 0.9, 0.12); }); },
      done: function () { [0, 7, 12].forEach(function (x, i) { bell(N(x), i * 0.1, 0.3, 0.18); }); },
      tring: function () { [24, 28, 31, 36].forEach(function (x, i) { bell(N(x), i * 0.055, 0.9, 0.13); }); tone(N(43), 0.24, 1.1, 'sine', 0.04); [0, 7, 12].forEach(function (x) { bell(N(x + 12), 0.3, 1.2, 0.07); }); },
      soft: function () { [7, 4, 0].forEach(function (x, i) { bell(N(x), i * 0.16, 0.34, 0.14); }); }
    };
    function haptic(pat) {
      if (st.ghaptic === false) return;
      var str = String(pat);
      try { if (window.FaMaNative && window.FaMaNative.haptic) { window.FaMaNative.haptic(str); return; } } catch (e) { /* lanjut */ }
      if (navigator.vibrate) navigator.vibrate(str.split(',').map(Number));
    }
    return {
      play: function (k, a) { try { if (S[k]) S[k](a); } catch (e) { /* tanpa suara */ } },
      buzz: haptic,
      ok: function (streak) { this.play(streak >= 3 ? 'streak' : 'ok', streak); haptic(streak >= 3 ? '18,50,18' : '18'); },
      no: function () { this.play('no'); haptic('40,60,40'); }
    };
  })();

  /* ---------- latihan: game ayat dan murojaah pilih kata ---------- */
  var JUZ30 = [1].concat((function () { var a = []; for (var i = 78; i <= 114; i++) a.push(i); return a; })());
  function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function arWords(t) { return t.split(' ').filter(function (w) { return /[ء-يٱ]/.test(w); }); }
  function nrm(w) { return window.FaMaMatch ? FaMaMatch.normalize(w) : w; }
  function myScope() {
    var s = Object.keys(st.ayah || {}).map(function (k) { return +k.split(':')[0]; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    return s.length >= 2 ? s : null;
  }
  /* [id, judul, ajakan, karakter, pose, warna kartu, warna tegas] */
  var GAMES = [
    ['lengkapi', 'Lengkapi Ayat', 'Cari kata yang hilang', 'ma', 'telunjuk', '#E9E2FB', '#6A55C2'],
    ['sambung', 'Sambung Ayat', 'Ayat apa sesudahnya?', 'fa', 'mushaf', '#FBE7E8', '#B0606A'],
    ['tebak', 'Tebak Surah', 'Ayat ini dari surah apa?', 'ma', 'berdiri', '#E1EEDF', '#3F7A4F'],
    ['pilihkata', 'Pilih Kata', 'Susun ayat dari ingatan', 'fa', 'ingat', '#FFF1D6', '#9A6A00'],
    ['rangkai', 'Rangkai Surah', 'Susun surah kata demi kata, ada 3 hati', 'ma', 'pikir', '#E3ECE1', '#3F5F45'],
    ['suaraayat', 'Sambung Ayat Suara', 'Dengar, lalu baca ayat sesudahnya', 'ma', 'telunjuk', '#DCD3F3', '#54409F'],
    ['suarakata', 'Sambung Kata Suara', 'Lanjutkan ayat dengan suaramu', 'fa', 'sorak', '#F6E3E2', '#8C4A52']
  ];
  function gInfo(id) { return GAMES.filter(function (g) { return g[0] === id; })[0]; }
  function gStat(id) { st.gstat = st.gstat || {}; return st.gstat[id] || (st.gstat[id] = { played: 0, best: (st.best || {})[id] || 0 }); }
  function dailyGame() { var d = new Date(), n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); return GAMES[n % 3]; }
  function starPill(n) { return '<span class="gpill" aria-label="' + n + ' bintang">' + ic('star', 16, '#E2B33C', true) + '<b>' + n + '</b></span>'; }
  function gRing(pct, size, col) {
    var sw = 5, r = (size - sw) / 2, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, pct)));
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="#EEE8F7" stroke-width="' + sw + '"/><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>';
  }
  function gameMenu() {
    if (st.gscope === 'all') { st.gscope = 'juz'; st.gjuz = JUZ_START.map(function (x, i) { return i + 1; }); save(); }
    var mine = myScope(), scope = st.gscope === 'mine' && mine ? 'mine' : 'juz';
    var dg = dailyGame(), dDone = st.daily && st.daily.day === today(), B = st.gbest || {}, KB = (st.kelas || {}).best || {}, WB = (st.kata || {}).best || {};
    /* kartu permainan: tanda jenis, rekor, judul, keterangan, tombol, dan gambar */
    function card(o) {
      return '<a class="gbig" href="' + o.href + '" style="--gc:' + o.bg + ';--gk:' + o.k + '"><span class="gbt"><span class="gbrow"><span class="gbtag">' + o.tag + '</span>' + (o.best ? '<span class="gbbest">' + ic('star', 12, '#B7862A', true) + o.best + '</span>' : '') + '</span>' +
        '<b>' + o.t + '</b><span class="gbs">' + o.s + '</span><span class="gbbtn">' + ic('play', 13, '#fff', true) + 'Main sekarang</span></span><span class="gbart" aria-hidden="true">' + o.art + '</span></a>';
    }
    function tiles(a, b) { return '<span class="gbtile t1 ar">' + a + '</span><span class="gbtile t2 ar">' + b + '</span>'; }
    var huruf = [
      card({ href: '#/balon', tag: 'Huruf', t: 'Balon Huruf', s: 'Dengar bunyinya, pecahkan balon yang tepat', best: B.balon ? 'Terbaik ' + B.balon : '', bg: '#EAF3FB', k: '#2F6FA8', art: '<span class="gbbal b1 ar">زَ</span><span class="gbbal b2 ar">بَ</span><span class="gbbal b3 ar">تَ</span>' }),
      card({ href: '#/pasang', tag: 'Huruf', t: 'Pasang Huruf', s: 'Balik kartu, pasangkan huruf dengan bacaannya', best: B.pasang ? 'Terbaik ' + B.pasang + ' langkah' : '', bg: '#FBF0E6', k: '#9A5B1E', art: tiles('قَ', 'Qo') })
    ];
    var ayat = GAMES.map(function (g) {
      var sg = gStat(g[0]), href = g[0] === 'pilihkata' ? '#/pilihkata' : g[0] === 'rangkai' ? '#/rangkai' : '#/game/' + g[0];
      var best = g[0] === 'rangkai' ? (sg.played ? sg.played + ' level' : '') : g[0] === 'pilihkata' ? (sg.played ? sg.played + ' ayat' : '') : (sg.played ? 'Terbaik ' + sg.best + '/10' : '');
      return card({ href: href, tag: 'Ayat', t: g[1], s: g[2], best: best, bg: g[5], k: g[6], art: char(g[3], g[4], 112, '') });
    });
    var lain = [
      card({ href: '#/kelas/arena', tag: 'Tajwid', t: 'Arena Tajwid', s: '7 permainan hukum bacaan, makhraj, dan sifat', best: KB.warnai ? 'Terbaik ' + KB.warnai : '', bg: '#EEE8FA', k: '#54409F', art: tiles('نْ', 'مْ') }),
      card({ href: '#/kelas/main/duel', tag: 'Tajwid', t: 'Duel Kilat', s: '60 detik, sendiri atau berdua di satu HP', best: KB.duel ? 'Terbaik ' + KB.duel : '', bg: '#FCEEF0', k: '#B4486A', art: tiles('قْ', 'بْ') }),
      card({ href: '#/kata/main', tag: 'Kata', t: 'Main Kata Al-Qur\'an', s: 'Pasangkan, kilat 60 detik, dengar dan pilih', best: WB.kilat ? 'Terbaik ' + WB.kilat : '', bg: '#E3ECE1', k: '#3F5F45', art: tiles('رَبّ', 'Tuhan') })
    ];
    view('<div class="screen ghub" style="padding-bottom:110px">' +
      '<header class="ghead"><a class="gback" href="#/" aria-label="Kembali">' + ic('back', 22, '#54409F') + '</a><div style="flex:1;min-width:0"><div class="ghi">Asah kemampuan' + (st.name ? ', ' + esc(st.name) : '') + '</div><h1>Games</h1></div>' + starPill(st.stars) + '</header>' +
      '<section class="pad"><a class="gdaily" href="#/game/' + dg[0] + '?harian=1"><div class="gdtxt"><span class="gtag">' + (dDone ? ic('check', 13, '#fff') + 'Selesai hari ini' : 'Tantangan hari ini') + '</span><b>' + dg[1] + '</b><span>10 soal dari ' + (scope === 'mine' ? 'hafalanmu' : juzLabel()) + '. Selesaikan untuk bonus 3 bintang.</span><span class="gbtn">' + (dDone ? 'Main lagi' : 'Mulai') + '</span></div><div class="gdchar">' + char('fa', 'sorak', 168, 'Fa bersorak') + '</div></a></section>' +
      '<div class="pad"><div class="gsec">Permainan huruf</div><div class="gbigs">' + huruf.join('') + '</div></div>' +
      '<div class="pad"><div class="gsec">Permainan ayat</div><button class="jzpick" data-act="juz" aria-haspopup="dialog"><span class="jzic">' + pic('list', '#B9A8E3', '', 34) + '</span><span style="flex:1;min-width:0;text-align:left"><b>' + juzLabel() + '</b><span>Ayat diambil dari sini. Ketuk untuk memilih juz</span></span><span style="display:flex;transform:rotate(180deg)">' + ic('back', 20, '#54409F') + '</span></button><div class="gbigs" style="margin-top:12px">' + ayat.join('') + '</div></div>' +
      '<div class="pad"><div class="gsec">Tajwid dan kata</div><div class="gbigs">' + lain.join('') + '</div></div>' +
      '</div>' + nav('#/'));
    $app.querySelector('[data-act="juz"]').addEventListener('click', juzSheet);
  }
  /* awal tiap juz: [surah, ayat] (mushaf Madinah) */
  var JUZ_START = [[1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41], [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56], [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1]];
  var AYC = null; /* jumlah ayat per surah, dari indeks */
  function gJuz() { var j = (st.gjuz || [30]).filter(function (x) { return x >= 1 && x <= 30; }); return j.length ? j.sort(function (a, b) { return a - b; }) : [30]; }
  function juzLabel() {
    if (st.gscope === 'mine' && myScope()) return 'Hafalanku';
    var j = gJuz(); if (j.length === 30) return 'Semua juz (1 sampai 30)';
    var parts = [], i = 0;
    while (i < j.length) { var k = i; while (k + 1 < j.length && j[k + 1] === j[k] + 1) k++; parts.push(k > i + 1 ? j[i] + ' sampai ' + j[k] : k === i + 1 ? j[i] + ', ' + j[k] : '' + j[i]); i = k + 1; }
    return 'Juz ' + parts.join(', ');
  }
  /* rentang ayat yang boleh dipakai: {surah: [dari, sampai]} */
  var RNG = {};
  function scopeList() {
    RNG = {};
    var m = myScope(); if (st.gscope === 'mine' && m) return m;
    var out = [];
    gJuz().forEach(function (j) {
      var a = JUZ_START[j - 1], b = j < 30 ? JUZ_START[j] : [115, 1];
      for (var sn = a[0]; sn <= Math.min(114, b[0]); sn++) {
        var lo = sn === a[0] ? a[1] : 1, hi = sn === b[0] ? b[1] - 1 : (AYC ? AYC[sn - 1] : 999);
        if (hi < lo) continue;
        if (RNG[sn]) { RNG[sn][0] = Math.min(RNG[sn][0], lo); RNG[sn][1] = Math.max(RNG[sn][1], hi); } else { RNG[sn] = [lo, hi]; out.push(sn); }
      }
    });
    return out;
  }
  function pickA(sn, count) { var r = RNG[sn] || [1, count], lo = Math.max(1, r[0]), hi = Math.min(count, r[1]); return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function juzSheet() {
    var sel = {}, mine = myScope(), useMine = st.gscope === 'mine' && !!mine;
    gJuz().forEach(function (j) { sel[j] = 1; });
    openSheet('<h2 style="font-size:20px;margin:0 0 4px">Pilih juz</h2><p class="muted" style="font-size:13px;margin:0 0 14px">Boleh pilih lebih dari satu. Soal diambil dari juz yang dipilih.</p>' +
      (mine ? '<button class="jzmine" data-mine aria-pressed="' + useMine + '">' + ic('star', 18, '#E2B33C', true) + '<span style="flex:1;text-align:left"><b>Hafalanku</b><br><span class="muted" style="font-size:12px">Hanya dari ayat yang pernah kamu setor</span></span><i class="jzck"></i></button>' : '') +
      '<div class="jzgrid" role="group" aria-label="Daftar juz">' + JUZ_START.map(function (x, i) { return '<button data-jz="' + (i + 1) + '" aria-pressed="' + (!useMine && !!sel[i + 1]) + '"><b>' + (i + 1) + '</b></button>'; }).join('') + '</div>' +
      '<div class="row" style="gap:10px;margin-top:14px"><button class="btn line" data-jall style="flex:1;height:48px">Pilih semua</button><button class="btn line" data-jclr style="flex:1;height:48px">Kosongkan</button></div>' +
      '<button class="btn pur block" data-jok style="margin-top:12px;height:54px;border-radius:18px">Simpan</button>');
    var sh = sheetEl;
    function paint() {
      sh.querySelectorAll('[data-jz]').forEach(function (b) { b.setAttribute('aria-pressed', !useMine && !!sel[b.dataset.jz]); });
      var mb = sh.querySelector('[data-mine]'); if (mb) mb.setAttribute('aria-pressed', useMine);
      var n = Object.keys(sel).length, ok = sh.querySelector('[data-jok]');
      ok.disabled = !useMine && !n; ok.textContent = useMine ? 'Simpan: Hafalanku' : n ? 'Simpan: ' + n + ' juz' : 'Pilih minimal 1 juz';
    }
    sh.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.jz) { useMine = false; var j = +b.dataset.jz; if (sel[j]) delete sel[j]; else sel[j] = 1; FX.play('tap'); }
      else if (b.hasAttribute('data-mine')) { useMine = !useMine; FX.play('tap'); }
      else if (b.hasAttribute('data-jall')) { useMine = false; for (var i = 1; i <= 30; i++) sel[i] = 1; }
      else if (b.hasAttribute('data-jclr')) { useMine = false; sel = {}; }
      else if (b.hasAttribute('data-jok')) {
        st.gscope = useMine ? 'mine' : 'juz'; if (!useMine) st.gjuz = Object.keys(sel).map(Number);
        save(); closeSheet(); gameMenu(); return;
      } else return;
      paint();
    });
    paint();
  }
  function makeQ(type, surahs, data, idx) {
    for (var tries = 0; tries < 40; tries++) {
      var s = pick(surahs), d = data[s]; if (!d) continue;
      var a = pickA(s, d.count), text = d.ayat[a - 1], ws = arWords(text);
      if (type === 'lengkapi') {
        if (ws.length < 3) continue;
        var cand = ws.map(function (w, i) { return i; }).filter(function (i) { return nrm(ws[i]).length >= 3; });
        if (!cand.length) continue;
        var wi = pick(cand), ans = ws[wi], seen = {}; seen[nrm(ans)] = 1;
        var pool = shuf([].concat.apply([], d.ayat.map(arWords))).filter(function (w) { var k = nrm(w); if (seen[k] || k.length < 2) return false; seen[k] = 1; return true; }).slice(0, 3);
        if (pool.length < 3) continue;
        return { s: s, a: a, show: ws.map(function (w, i) { return i === wi ? '<span class="gap">?</span>' : esc(w); }).join(' '), opts: shuf([ans].concat(pool)), ans: ans, ar: true, prompt: 'Kata apa yang hilang?' };
      }
      if (type === 'sambung') {
        if (a >= d.count || d.count < 4) continue;
        var nxt = d.ayat[a], others = shuf(d.ayat.map(function (t, i) { return i; }).filter(function (i) { return i !== a && i !== a - 1; })).slice(0, 3);
        var cut = function (t) { var w = arWords(t); return w.slice(0, 6).join(' ') + (w.length > 6 ? ' …' : ''); };
        return { s: s, a: a, show: esc(text), opts: shuf([cut(nxt)].concat(others.map(function (i) { return cut(d.ayat[i]); }))), ans: cut(nxt), ar: true, play: [s, a + 1], prompt: 'Ayat sesudahnya adalah…' };
      }
      if (type === 'tebak') {
        var rest = shuf(surahs.filter(function (x) { return x !== s; })).slice(0, 3);
        if (rest.length < 3) rest = shuf(JUZ30.filter(function (x) { return x !== s; })).slice(0, 3);
        var nm = function (x) { return idx[x - 1][2]; };
        return { s: s, a: a, show: esc(text), opts: shuf([nm(s)].concat(rest.map(nm))), ans: nm(s), ar: false, play: [s, a], prompt: 'Ayat ini dari surah apa?' };
      }
    }
    return null;
  }
  /* kerangka layar soal, dipakai semua permainan */
  function qShell(o) {
    return '<div class="screen gplay"><header class="gqtop"><a class="gback" href="' + o.back + '" aria-label="Keluar">' + ic('close', 20, '#54409F') + '</a>' +
      soundBtn() + '<div class="gqring" aria-label="Soal ' + o.step + ' dari ' + o.total + '">' + gRing(o.total ? (o.step - 1) / o.total : 0, 58, '#6A55C2') + '<b>' + o.step + '<small>/' + o.total + '</small></b></div>' + starPill(o.stars) + '</header>' +
      '<section class="gstage"><div class="gsthead"><div style="flex:1;min-width:0"><div class="gstep">' + esc(o.title) + (o.streak >= 2 ? ' · <span class="gstreak">' + ic('flame', 13, '#FFD58A') + o.streak + 'x beruntun</span>' : '') + '</div><h2>' + esc(o.prompt) + '</h2>' + (o.listen ? '<button class="glisten" data-act="dengar">' + ic('play', 13, '#54409F', true) + 'Dengar ayat</button>' : '') + '</div><div class="gma" id="gma">' + char(o.who || 'ma', 'pikir', 118, 'Ma sedang berpikir') + '</div></div>' +
      '<div class="gayah ar' + (o.pk ? ' pkb' : '') + '">' + o.body + '</div></section>' +
      '<div class="gopts' + (o.ar ? ' ar' : '') + '" role="group" aria-label="Pilihan jawaban">' + o.opts + '</div>' + (o.extra || '') + '</div>';
  }
  function optBtns(opts, attr) { return opts.map(function (t, k) { return '<button class="gopt" ' + attr + '="' + k + '"><span class="gl">' + 'ABCD'[k] + '</span><span class="gt">' + esc(t) + '</span></button>'; }).join(''); }
  function gSheet(ok, title, sub, btn) {
    var el = document.createElement('div'); el.className = 'gsheet ' + (ok ? 'ok' : 'no');
    el.innerHTML = '<div class="gsi">' + ic(ok ? 'check' : 'close', 22, '#fff') + '</div><div style="flex:1;min-width:0"><b>' + title + '</b><span>' + sub + '</span></div><button class="gnext" data-act="lanjut">' + btn + '</button>';
    $app.querySelector('.screen').appendChild(el);
    requestAnimationFrame(function () { el.classList.add('in'); });
    return el.querySelector('[data-act="lanjut"]');
  }
  function confetti(host) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var cols = ['#6A55C2', '#D9A0A4', '#E2B33C', '#A9BFA8', '#CBBDEB'], h = '';
    for (var i = 0; i < 36; i++) h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + cols[i % 5] + ';animation-delay:' + (Math.random() * 0.8).toFixed(2) + 's;animation-duration:' + (1.6 + Math.random() * 1.4).toFixed(2) + 's;transform:rotate(' + Math.round(Math.random() * 360) + 'deg)"></i>';
    var c = document.createElement('div'); c.className = 'confetti' + (host === document.body ? ' fixed' : ''); c.innerHTML = h; host.appendChild(c);
    setTimeout(function () { c.remove(); }, 3600);
  }
  function maReact(kind) { var mc = $app.querySelector('#gma .fmc'); if (!mc || !mc._char) return; var c = mc._char; if (c.useVid && kind !== 'nod') c.react(kind === 'hop' ? 'senang' : 'sedih', kind === 'hop' && $app.querySelector('.pkb') ? 2600 : 0); else c.play(kind); }
  function gResult(o) {
    var tier = o.score === o.total ? ['Sempurna!', 'Semua jawaban benar. Masya Allah, hafalanmu kuat sekali.'] : o.score >= o.total * 0.7 ? ['Hebat!', 'Sedikit lagi sempurna. Ulangi ayat yang tadi keliru, ya.'] : o.score >= o.total * 0.4 ? ['Bagus!', 'Kamu sudah di jalan yang benar. Main lagi supaya makin hafal.'] : ['Ayo coba lagi', 'Tidak apa-apa. Ulangi hafalannya dulu, lalu main lagi.'];
    var good = o.score >= o.total * 0.7;
    view('<div class="screen gres"><div class="gburst" aria-hidden="true"></div><header class="gqtop"><a class="gback" href="#/game" aria-label="Tutup">' + ic('close', 20, '#54409F') + '</a><span></span>' + starPill(st.stars) + '</header>' +
      '<div class="grchar">' + char('fa', good ? 'senang' : (o.score < o.total * 0.4 ? 'sedih' : 'mushaf'), 230, good ? 'Fa senang' : 'Fa') + '</div>' +
      '<section class="grcard"><h1>' + tier[0] + '</h1><p>' + tier[1] + '</p>' +
      '<div class="grstats"><div><b>' + o.score + '/' + o.total + '</b><span>Benar</span></div><div><b>' + o.best + 'x</b><span>Beruntun</span></div><div><b class="gold">+' + o.earned + '</b><span>Bintang</span></div></div>' +
      (o.daily ? '<div class="grbonus">' + ic('star', 15, '#E2B33C', true) + 'Bonus tantangan harian +3</div>' : '') +
      '<button class="btn pur block" data-act="again" style="height:54px;border-radius:18px">Main lagi</button><a class="btn line block" href="#/game" style="height:50px;border-radius:18px;margin-top:10px">Pilih permainan lain</a></section></div>');
    var sb = $app.querySelector('.grstats b'), k = 0;
    if (sb && !REDUCE && o.score > 0) { sb.textContent = '0/' + o.total; var iv = setInterval(function () { k++; sb.textContent = k + '/' + o.total; FX.play('tick', k + 2); if (k >= o.score) { clearInterval(iv); fin(); } }, 110); } else fin();
    function fin() {
      FX.play(good ? 'win' : 'soft'); FX.buzz(good ? '20,60,20,60,40' : '20');
      if (good) { var fc = $app.querySelector('.grchar .fmc'); if (fc && fc._char) fc._char.anim('hop', 950); confetti($app.querySelector('.screen')); }
    }
    document.querySelector('[data-act="again"]').addEventListener('click', o.again);
  }
  /* ---------- game suara: anak menyambung ayat atau kata dengan membaca ---------- */
  function voiceGame(type, q0) {
    var g = gInfo(type), isAyat = type === 'suaraayat', surahs = scopeList(), ROUNDS = 6;
    if (!S.available()) {
      view('<div class="screen ghub"><header class="ghead"><a class="gback" href="#/game" aria-label="Kembali">' + ic('back', 22, '#54409F') + '</a><div style="flex:1"><div class="ghi">' + g[1] + '</div><h1>Butuh pengenal suara</h1></div></header><div class="pad"><div class="card" role="alert" style="background:var(--roseT);border-color:#EBC5C7;line-height:1.55">Pengenal suara tidak tersedia di sini. Mainkan game ini di aplikasi FaMa (APK) di HP Android. Sementara itu, coba game pilihan ganda.</div><a class="btn pur block" href="#/game" style="margin-top:14px;height:52px;border-radius:18px">Pilih game lain</a></div></div>');
      return;
    }
    loadingView('Menyiapkan soal…');
    var need = shuf(surahs).slice(0, 8);
    Promise.all([getIndex()].concat(need.map(getSurah))).then(function (res) {
      var idx = res[0], data = {}; res.slice(1).forEach(function (d) { data[d.n] = d; });
      var qs = [], used = {};
      for (var t = 0; t < 80 && qs.length < ROUNDS; t++) {
        var sn = pick(need), d = data[sn]; if (!d) continue;
        var a = pickA(sn, d.count), key = sn + ':' + a; if (used[key]) continue;
        if (isAyat) {
          if (a >= d.count) continue;
          var tw = M.splitAyah(d.ayat[a]); if (tw.length < 2 || tw.length > 14) continue;
          used[key] = 1; qs.push({ s: sn, a: a, ta: a + 1, show: esc(d.ayat[a - 1]), words: tw, prompt: 'Baca ayat sesudahnya' });
        } else {
          var all = M.splitAyah(d.ayat[a - 1]); if (all.length < 4 || all.length > 16) continue;
          var cut = Math.max(1, Math.min(all.length - 2, Math.floor(all.length / 2)));
          used[key] = 1; qs.push({ s: sn, a: a, ta: a, show: all.slice(0, cut).map(function (w) { return esc(w.text || w.raw || w.w || ''); }).join(' ') + ' <span class="gap">…</span>', words: all.slice(cut), prompt: 'Lanjutkan ayat ini' });
        }
      }
      if (!qs.length) { errorView('Soal belum bisa dibuat. Coba pilih sumber ayat lain.'); return; }
      var i = 0, score = 0, streak = 0, best = 0, earned = 0, daily = /harian=1/.test(q0 || '') && dailyGame()[0] === type;
      function wordTxt(w) { return w.text || w.raw || w.w || ''; }
      function show() {
        var q = qs[i], E = q.words.map(function (w) { return w.norm; });
        var heard = { fin: '', part: '' }, done = false, listening = false, hint = 0, silence = null, res = null;
        var slots = q.words.map(function (w, k) { return '<span class="vs" data-k="' + k + '"><i>' + (k + 1) + '</i><b class="ar">' + esc(wordTxt(w)) + '</b></span>'; }).join(' ');
        view(qShell({ back: '#/game', step: i + 1, total: qs.length, stars: st.stars, streak: streak, title: g[1] + ' · QS ' + idx[q.s - 1][2], prompt: q.prompt, listen: isAyat, body: q.show, opts: '', ar: true,
          extra: '<section class="vcard"><div class="vlbl">' + (isAyat ? 'Ayat ' + q.ta + ' · ' + q.words.length + ' kata' : 'Sisa ' + q.words.length + ' kata') + '</div><div class="vslots ar" id="vsl">' + slots + '</div><div class="vheard" id="vhd" aria-live="polite">Ketuk mikrofon, lalu baca dengan jelas.</div></section>' +
            '<div class="vmicrow"><button class="vtool" data-act="bantu">' + ic('bulb', 18, '#54409F') + 'Bantu</button><button class="vmic" id="vmic" data-act="mic" aria-label="Mulai membaca"><span class="vlvl" id="vlvl"></span>' + ic('mic', 34, '#fff') + '</button><button class="vtool" data-act="cek">' + ic('check', 18, '#54409F') + 'Selesai</button></div>' }));
        var $mic = document.getElementById('vmic'), $hd = document.getElementById('vhd');
        if (isAyat) setTimeout(function () { if (!done && !listening && qs[i] === q) playAyat(q.s, [q.a], 0, 1); }, 450);
        function align() { return M.align(E, M.tokens((heard.fin + ' ' + heard.part).trim()), true); }
        function paint() {
          res = align();
          $app.querySelectorAll('.vs').forEach(function (el) {
            var k = +el.dataset.k, stt = res.status[k], on = k < hint || stt === 'ok' || stt === 'khafi';
            el.classList.toggle('on', on); el.classList.toggle('hint', k < hint && !(stt === 'ok' || stt === 'khafi'));
          });
          var okN = res.status.filter(function (x) { return x === 'ok' || x === 'khafi'; }).length;
          if (heard.fin || heard.part) $hd.textContent = okN + ' dari ' + E.length + ' kata cocok';
          if (okN >= E.length) judge();
        }
        function bestAlt(alts, base) {
          var b = alts[0] || '', bc = Infinity;
          alts.forEach(function (t) { var r = M.align(E, M.tokens(base + ' ' + t), true), c = r.cost - r.reached * 0.2; if (c < bc) { bc = c; b = t; } });
          return b;
        }
        function arm() { clearTimeout(silence); silence = setTimeout(function () { if (listening && !done) judge(); }, 6500); }
        function startMic() {
          stopAudio(); listening = true; $mic.classList.add('on'); $mic.setAttribute('aria-label', 'Berhenti'); $hd.textContent = 'Ma mendengarkan…'; FX.play('pop'); arm();
          S.start({
            partial: function (alts) { if (done) return; heard.part = bestAlt(alts, heard.fin); arm(); paint(); },
            final: function (alts) { if (done) return; heard.fin = (heard.fin + ' ' + bestAlt(alts, heard.fin)).trim(); heard.part = ''; arm(); paint(); },
            rms: function (v) { var l = document.getElementById('vlvl'); if (l) l.style.transform = 'scale(' + (1 + Math.max(0, Math.min(10, v)) * 0.06).toFixed(2) + ')'; },
            error: function (kind) {
              var m = { izin: 'FaMa belum diizinkan memakai mikrofon. Izinkan di pengaturan HP.', internet: 'Pengenal suara butuh internet. Sambungkan HP ke internet.', bahasa: 'Tambahkan bahasa Arab untuk input suara di aplikasi Google.' }[kind] || 'Pengenal suara bermasalah. Ketuk mikrofon lagi.';
              stopMic(); $hd.textContent = m; if (kind === 'bahasa' || kind === 'layanan') voiceHelp(kind);
            },
            end: function () { if (listening && !done) stopMic(); }
          });
        }
        function stopMic() { listening = false; clearTimeout(silence); if (S.isActive()) S.stop(); if ($mic) { $mic.classList.remove('on'); $mic.setAttribute('aria-label', 'Mulai membaca'); } }
        function judge() {
          if (done) return; done = true; stopMic();
          res = align();
          var okN = res.status.filter(function (x) { return x === 'ok'; }).length, kh = res.status.filter(function (x) { return x === 'khafi'; }).length;
          var pts = (okN + kh * 0.6) / E.length - hint * 0.15 / E.length * 2, ok = pts >= 0.6 && (heard.fin || heard.part);
          $app.querySelectorAll('.vs').forEach(function (el) { el.classList.add('on'); var k = +el.dataset.k; el.classList.toggle('bad', !(res.status[k] === 'ok' || res.status[k] === 'khafi')); });
          if (ok) { score++; streak++; best = Math.max(best, streak); earned++; st.stars++; save(); maReact('hop'); FX.ok(streak); starFly($mic); streakPop(streak); }
          else { streak = 0; maReact('wag'); FX.no(); }
          var nb = gSheet(ok, ok ? (streak >= 3 ? streak + 'x beruntun! +1 bintang' : 'Benar! +1 bintang') : 'Belum tepat', ok ? 'Bacaanmu cocok ' + Math.round(Math.min(1, pts) * 100) + '%' : 'Kata yang merah belum terdengar. Dengar dulu jawabannya.', i + 1 < qs.length ? 'Lanjut' : 'Lihat hasil');
          var sh = nb.parentNode, lb = document.createElement('button'); lb.className = 'gans'; lb.setAttribute('aria-label', 'Dengar jawaban'); lb.innerHTML = ic('play', 18, ok ? '#1E6B3A' : '#8C2638', true);
          sh.insertBefore(lb, nb); lb.addEventListener('click', function () { playAyat(q.s, [q.ta], 0, 1); });
          nb.addEventListener('click', function () { stopAudio(); i++; if (i < qs.length) show(); else finish(); });
        }
        $app.querySelector('.screen').addEventListener('click', function (e) {
          var b = e.target.closest('[data-act]'); if (!b || done) return;
          var k = b.dataset.act;
          if (k === 'mic') { if (listening) { stopMic(); if (heard.fin || heard.part) judge(); else $hd.textContent = 'Ketuk mikrofon, lalu baca dengan jelas.'; } else startMic(); }
          else if (k === 'cek') judge();
          else if (k === 'bantu') { if (hint < E.length - 1) { hint++; FX.play('tap'); paint(); $hd.textContent = 'Kata ke-' + hint + ' dibuka. Baca dari awal, ya.'; } }
          else if (k === 'dengar') { if (listening) stopMic(); playAyat(q.s, [q.a], 0, 1); }
        });
      }
      function finish() {
        var s2 = gStat(type), norm10 = Math.round(score / qs.length * 10); s2.played++; if (norm10 > s2.best) s2.best = norm10;
        if (daily && !(st.daily && st.daily.day === today())) { st.daily = { day: today(), type: type }; st.stars += 3; earned += 3; } else daily = false;
        save();
        gResult({ score: score, total: qs.length, best: best, earned: earned, daily: daily, again: function () { voiceGame(type, q0); } });
      }
      show();
    }).catch(function () { errorView('Soal gagal dimuat.'); });
  }
  function gamePlay(type, q0) {
    if (type === 'suaraayat' || type === 'suarakata') { voiceGame(type, q0); return; }
    var g = gInfo(type); if (!g || type === 'pilihkata') { gameMenu(); return; }
    var daily = /harian=1/.test(q0 || '') && dailyGame()[0] === type, surahs = scopeList();
    loadingView('Menyiapkan soal…');
    var need = shuf(surahs).slice(0, type === 'tebak' ? 14 : 8);
    Promise.all([getIndex()].concat(need.map(getSurah))).then(function (res) {
      var idx = res[0], data = {}; res.slice(1).forEach(function (d) { data[d.n] = d; });
      var qs = [], i = 0, score = 0, streak = 0, best = 0, earned = 0;
      for (var k = 0; k < 10; k++) { var q = makeQ(type, need, data, idx); if (q) qs.push(q); }
      if (!qs.length) { errorView('Soal belum bisa dibuat. Coba pilih sumber ayat lain.'); return; }
      function show() {
        var q = qs[i];
        view(qShell({ back: '#/game', step: i + 1, total: qs.length, stars: st.stars, streak: streak, title: g[1], prompt: q.prompt, listen: !!q.play, body: q.show, opts: optBtns(q.opts, 'data-k'), ar: q.ar }));
        var done = false;
        $app.querySelector('.screen').addEventListener('click', function (e) {
          if (e.target.closest('[data-act="dengar"]')) { if (type === 'sambung' && !done) playAyat(q.s, [q.a], 0, 1); else playAyat(q.play[0], [q.play[1]], 0, 1); return; }
          var b = e.target.closest('.gopt'); if (!b || done) return;
          done = true;
          var ok = q.opts[+b.dataset.k] === q.ans;
          $app.querySelectorAll('.gopt').forEach(function (x) { x.disabled = true; if (q.opts[+x.dataset.k] === q.ans) x.classList.add('ok'); });
          if (ok) { score++; streak++; best = Math.max(best, streak); earned++; st.stars++; save(); maReact('hop'); FX.ok(streak); b.classList.add('pop'); starFly(b); streakPop(streak); }
          else { streak = 0; b.classList.add('no'); maReact('wag'); FX.no(); var stg = $app.querySelector('.gstage'); if (stg && !REDUCE) { stg.classList.remove('shake'); void stg.offsetWidth; stg.classList.add('shake'); } }
          if (type === 'lengkapi') { var gp = $app.querySelector('.gap'); if (gp) gp.outerHTML = '<span class="gap fill">' + esc(q.ans) + '</span>'; }
          var nb = gSheet(ok, ok ? (streak >= 3 ? streak + 'x beruntun! +1 bintang' : 'Benar! +1 bintang') : 'Belum tepat', 'QS ' + esc(idx[q.s - 1][2]) + ' : ' + q.a + (ok ? '' : ' · jawaban benar ditandai hijau'), i + 1 < qs.length ? 'Lanjut' : 'Lihat hasil');
          nb.addEventListener('click', function () { i++; if (i < qs.length) show(); else finish(); });
        });
      }
      function finish() {
        var s = gStat(type); s.played++; if (score > s.best) s.best = score;
        st.best = st.best || {}; st.best[type] = s.best;
        if (daily && !(st.daily && st.daily.day === today())) { st.daily = { day: today(), type: type }; st.stars += 3; earned += 3; } else daily = false;
        save();
        gResult({ score: score, total: qs.length, best: best, earned: earned, daily: daily, again: function () { gamePlay(type, q0); } });
      }
      show();
    }).catch(function () { errorView('Soal gagal dimuat.'); });
  }

  /* Murojaah pilih kata: ayat disusun kata demi kata, tiap langkah memilih dari 4 kata */
  function pilihKata(s, from) {
    if (!s) {
      getIndex().then(function (idx) {
        var mine = myScope() || [], list = mine.concat(JUZ30.filter(function (x) { return mine.indexOf(x) < 0; }));
        view('<div class="screen ghub" style="padding-bottom:110px"><header class="ghead"><a class="gback" href="#/game" aria-label="Kembali">' + ic('back', 22, '#54409F') + '</a><div style="flex:1;min-width:0"><div class="ghi">Pilih Kata</div><h1>Surah mana yang mau diulang?</h1></div>' + starPill(st.stars) + '</header>' +
          '<div class="pad"><input id="q" type="search" placeholder="Cari surah" autocomplete="off" aria-label="Cari surah"></div><div class="pad mgrid" id="lst"></div></div>' + nav('#/setor'));
        var $q = document.getElementById('q'), $l = document.getElementById('lst');
        function draw() {
          var t = $q.value.trim().toLowerCase(), rows = t ? idx.filter(function (r) { return String(r[0]) === t || r[2].toLowerCase().indexOf(t) >= 0; }) : list.map(function (n) { return idx[n - 1]; });
          $l.innerHTML = rows.map(function (r) { return '<a class="mcard" href="#/pilihkata/' + r[0] + '"><span class="mtop"><span class="mnum">' + r[0] + '</span><span class="ar msar">' + esc(r[1]) + '</span></span><b>' + esc(r[2]) + '</b><span class="mmeta">' + r[4] + ' ayat' + (mine.indexOf(r[0]) >= 0 ? ' · hafalanku' : '') + '</span></a>'; }).join('');
        }
        $q.addEventListener('input', draw); draw();
      });
      return;
    }
    loadingView('Menyiapkan murojaah…');
    Promise.all([getSurah(s), getIndex()]).then(function (res) {
      var d = res[0], a = Math.max(1, Math.min(d.count, from || 1)), wi = 0, wrong = 0, right = 0, ws = [], streak = 0;
      var pool = []; d.ayat.forEach(function (t) { arWords(t).forEach(function (w) { pool.push(w); }); });
      function opts() {
        var ans = ws[wi], seen = {}; seen[nrm(ans)] = 1;
        var near = arWords(d.ayat[a - 1]).concat(a < d.count ? arWords(d.ayat[a]) : []);
        var cand = shuf(near).concat(shuf(pool)).filter(function (w) { var k = nrm(w); if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 3);
        return shuf([ans].concat(cand));
      }
      function render(react) {
        ws = arWords(d.ayat[a - 1]);
        var built = ws.slice(0, wi).map(function (w) { return '<span class="pk">' + esc(w) + '</span>'; }).join(' ') + (wi < ws.length ? ' <span class="pk next">' + (wi + 1) + '</span>' : '');
        var o = wi < ws.length ? opts() : [], fin = wi >= ws.length;
        view(qShell({ back: '#/pilihkata', step: a, total: d.count, stars: st.stars, streak: streak, title: d.latin + ' · ayat ' + a, prompt: fin ? 'Ayat ' + a + ' tersusun!' : 'Kata ke-' + (wi + 1) + ' dari ' + ws.length, body: built, pk: true, opts: optBtns(o, 'data-w'), ar: true,
          extra: '<div class="gtools">' + (fin ? (a < d.count ? '<button class="btn pur block" data-act="next" style="height:54px;border-radius:18px">Ayat berikutnya</button>' : '<a class="btn pur block" href="#/game" style="height:54px;border-radius:18px">Selesai, kembali ke game</a>') : '<button data-act="intip">' + ic('bulb', 17, '#54409F') + 'Intip</button><button data-act="dengar">' + ic('play', 14, '#54409F', true) + 'Dengar</button><span class="gscore">' + ic('check', 14, '#2E7D4F') + right + '<i></i>' + ic('close', 12, '#B3263E') + wrong + '</span>') + '</div>' }));
        if (react) maReact(react);
        if (fin) { var s2 = gStat('pilihkata'); s2.played++; st.stars++; save(); }
        $app.querySelector('.screen').addEventListener('click', function (e) {
          var b = e.target.closest('.gopt');
          if (b) {
            if (o[+b.dataset.w] === ws[wi]) { right++; streak++; wi++; if (wi >= ws.length) { FX.play('done'); FX.buzz('18,50,18'); } else { FX.play('pop'); FX.buzz('12'); } render(wi >= ws.length ? 'hop' : null); if (streak >= 3) streakPop(streak); }
            else { wrong++; streak = 0; b.classList.add('no'); b.disabled = true; maReact('wag'); FX.no(); var gs = $app.querySelector('.gscore'); if (gs) gs.innerHTML = ic('check', 14, '#2E7D4F') + right + '<i></i>' + ic('close', 12, '#B3263E') + wrong; }
            return;
          }
          if (e.target.closest('[data-act="intip"]')) { wrong++; streak = 0; wi++; render(); return; }
          if (e.target.closest('[data-act="dengar"]')) { playAyat(s, [a], 0, 1); return; }
          if (e.target.closest('[data-act="next"]')) { a++; wi = 0; render(); }
        });
      }
      render();
    }).catch(function () { errorView('Surah gagal dimuat.'); });
  }

  /* ---------- Rangkai Surah: susun satu surah kata demi kata, lengkap dengan letak ayatnya ---------- */
  var RK_MAXW = 38, RK_HEART = 3;
  function rkLevels(d) {
    var lv = [], cur = null;
    d.ayat.forEach(function (t, i) {
      var n = arWords(t).length;
      if (!cur || (cur.w + n > RK_MAXW && cur.w > 0)) { cur = { from: i + 1, to: i + 1, w: 0 }; lv.push(cur); }
      cur.to = i + 1; cur.w += n;
    });
    return lv;
  }
  function rkSave(s) { st.rk = st.rk || {}; return st.rk[s] || (st.rk[s] = { n: 0, lv: {} }); }
  function rkDone(s) { var r = (st.rk || {})[s]; return r ? Object.keys(r.lv).length : 0; }
  function rkStars(s) { var r = (st.rk || {})[s], t = 0; if (r) Object.keys(r.lv).forEach(function (k) { t += r.lv[k]; }); return t; }
  function rkHearts(n, max) { var h = ''; for (var i = 0; i < max; i++) h += '<i class="rkh' + (i < n ? '' : ' off') + '">' + ic('heart', 22, i < n ? '#E5484D' : '#D9D2EA', i < n) + '</i>'; return h; }

  function rangkaiHome(jz) {
    jz = jz || st.rkJuz || 30; st.rkJuz = jz; save();
    getIndex().then(function (idx) {
      var a = JUZ_START[jz - 1], b = jz < 30 ? JUZ_START[jz] : [115, 1], list = [];
      for (var sn = a[0]; sn <= Math.min(114, b[0]); sn++) if (!(sn === b[0] && b[1] === 1)) list.push(sn);
      var tot = Object.keys(st.rk || {}).reduce(function (n, k) { return n + rkDone(+k); }, 0);
      view('<div class="screen ghub" style="padding-bottom:110px"><header class="ghead"><a class="gback" href="#/game" aria-label="Kembali">' + ic('back', 22, '#54409F') + '</a><div style="flex:1;min-width:0"><div class="ghi">Rangkai Surah</div><h1>Susun surah kata demi kata</h1></div>' + starPill(st.stars) + '</header>' +
        '<section class="pad"><div class="rkintro"><div style="flex:1;min-width:0"><b>Cara main</b><span>Ketuk kata berikutnya sampai surah tersusun lengkap. Salah pilih, satu hati berkurang. Kamu punya ' + RK_HEART + ' hati di tiap level.</span>' + (tot ? '<span class="rktot">' + ic('check', 14, '#3F5F45') + tot + ' level selesai</span>' : '') + '</div>' + char('ma', 'pikir', 104, 'Ma berpikir') + '</div></section>' +
        '<div class="pad"><div class="gsec">Pilih juz</div><div class="rkjuz" role="tablist" aria-label="Juz">' + JUZ_START.map(function (x, i) { var j = 30 - i; return '<button role="tab" data-jz="' + j + '" aria-selected="' + (j === jz) + '">' + j + '</button>'; }).join('') + '</div></div>' +
        '<div class="pad"><div class="gsec">Pilih surah</div><div class="mgrid">' + list.map(function (n) {
          var r = idx[n - 1], dn = rkDone(n), all = (st.rk && st.rk[n] && st.rk[n].n) || 0, full = all && dn >= all;
          return '<a class="mcard rkcard' + (full ? ' full' : '') + '" href="#/rangkai/' + n + '"><span class="mtop"><span class="mnum">' + n + '</span><span class="ar msar">' + esc(r[1]) + '</span></span><b>' + esc(r[2]) + '</b><span class="mmeta">' + (dn ? dn + (all ? '/' + all : '') + ' level · ' + rkStars(n) + ' bintang' : r[4] + ' ayat · belum dimainkan') + '</span>' + (all ? '<span class="mbar"><i style="width:' + Math.round(100 * dn / all) + '%"></i></span>' : '') + '</a>';
        }).join('') + '</div></div></div>' + nav('#/setor'));
      var cur = $app.querySelector('.rkjuz [aria-selected="true"]'); if (cur) cur.scrollIntoView({ inline: 'center', block: 'nearest' });
      $app.querySelector('.rkjuz').addEventListener('click', function (e) { var b = e.target.closest('[data-jz]'); if (b) { FX.play('tap'); rangkaiHome(+b.dataset.jz); } });
    });
  }

  function rangkaiLevels(s) {
    loadingView('Menyiapkan level…');
    getSurah(s).then(function (d) {
      var lv = rkLevels(d), sv = rkSave(s); sv.n = lv.length; save();
      var next = 0; while (next < lv.length && sv.lv[next + 1]) next++;
      if (next >= lv.length) next = 0;
      view('<div class="screen ghub" style="padding-bottom:110px"><header class="ghead"><a class="gback" href="#/rangkai" aria-label="Kembali">' + ic('back', 22, '#54409F') + '</a><div style="flex:1;min-width:0"><div class="ghi">Rangkai Surah</div><h1>' + esc(d.latin) + '</h1></div>' + starPill(st.stars) + '</header>' +
        '<section class="pad"><div class="rksum"><span class="ar rksar">سُورَةُ ' + esc(d.name) + '</span><span>' + d.count + ' ayat · ' + lv.length + ' level · ' + rkDone(s) + ' selesai</span><a class="btn pur block" href="#/rangkai/' + s + '/' + (next + 1) + '" style="height:52px;border-radius:18px;margin-top:12px">' + (rkDone(s) ? (rkDone(s) >= lv.length ? 'Main lagi dari level 1' : 'Lanjut level ' + (next + 1)) : 'Mulai level 1') + '</a></div></section>' +
        '<div class="pad"><div class="gsec">Semua level</div><div class="rklv">' + lv.map(function (L, i) {
          var stars = sv.lv[i + 1] || 0;
          return '<a class="rklvb' + (stars ? ' done' : '') + (i === next ? ' cur' : '') + '" href="#/rangkai/' + s + '/' + (i + 1) + '"><b>' + (i + 1) + '</b><span>Ayat ' + L.from + (L.to > L.from ? '–' + L.to : '') + '</span><span class="rkst" aria-label="' + stars + ' bintang">' + [1, 2, 3].map(function (k) { return ic('star', 13, k <= stars ? '#E2B33C' : '#D9D2EA', true); }).join('') + '</span></a>';
        }).join('') + '</div></div></div>' + nav('#/setor'));
    }).catch(function () { errorView('Surah gagal dimuat. Periksa internet, lalu coba lagi.'); });
  }

  function rangkaiPlay(s, lvn) {
    loadingView('Menyiapkan level…');
    getSurah(s).then(function (d) {
      var lv = rkLevels(d); lvn = Math.max(1, Math.min(lv.length, lvn || 1));
      var L = lv[lvn - 1], words = [], pool = [];
      for (var a = L.from; a <= L.to; a++) arWords(d.ayat[a - 1]).forEach(function (w, k, arr) { words.push({ w: w, a: a, last: k === arr.length - 1 }); });
      d.ayat.forEach(function (t) { arWords(t).forEach(function (w) { pool.push(w); }); });
      var hearts = RK_HEART, wi = 0, streak = 0, best = 0, mist = 0, over = false, hinted = 0;
      var bism = L.from === 1 && s !== 1 && s !== 9;
      var text = words.map(function (o, i) { return '<span class="rkw h" data-i="' + i + '"><i></i></span>' + (o.last ? '<span class="rkm" data-a="' + o.a + '">' + arNum(o.a) + '</span>' : ''); }).join(' ');
      view('<div class="screen rkplay"><header class="rktop"><a class="gback" href="#/rangkai/' + s + '" aria-label="Keluar">' + ic('close', 20, '#54409F') + '</a>' +
        '<div class="rkmid"><div class="rkhearts" aria-label="Sisa nyawa">' + rkHearts(hearts, RK_HEART) + '</div><div class="rkbar" aria-hidden="true"><i style="width:0%"></i></div></div>' + soundBtn() + starPill(st.stars) + '</header>' +
        '<section class="rkpage" aria-label="' + esc(d.latin) + ' level ' + lvn + '"><div class="rkhd"><span>' + esc(d.latin) + '</span><span>Level ' + lvn + ' dari ' + lv.length + '</span></div><div class="rkband ar">سُورَةُ ' + esc(d.name) + '</div>' + (bism ? '<div class="rkbism ar">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>' : '') +
        '<div class="rktext ar" id="rkt">' + text + '</div></section>' +
        '<div class="rkpanel"><div class="rkph"><span><b>Ketuk kata berikutnya</b><span id="rkinfo"></span></span><button class="rkhint" data-act="hint" aria-label="Bantuan, pakai 1 bintang">' + ic('bulb', 18, '#9A6A00') + '<span>1</span>' + ic('star', 12, '#E2B33C', true) + '</button></div><div class="rkopts ar" id="rko" role="group" aria-label="Pilihan kata"></div></div></div>');
      var $t = document.getElementById('rkt'), $o = document.getElementById('rko'), $info = document.getElementById('rkinfo'), cur = [];
      function choices() {
        var ans = words[wi].w, seen = {}; seen[nrm(ans)] = 1;
        var near = words.slice(wi + 1, wi + 12).map(function (o) { return o.w; });
        var simil = pool.filter(function (w) { return nrm(w).charAt(0) === nrm(ans).charAt(0); });
        var c = shuf(near).concat(shuf(simil), shuf(pool)).filter(function (w) { var k = nrm(w); if (seen[k] || k.length < 1) return false; seen[k] = 1; return true; }).slice(0, 5);
        return shuf([ans].concat(c));
      }
      function paint() {
        var spans = $t.querySelectorAll('.rkw');
        spans.forEach(function (sp) { sp.classList.remove('cur'); });
        if (wi < words.length) {
          var c = spans[wi]; c.classList.add('cur');
          var top = c.offsetTop - $t.clientHeight / 2; $t.scrollTo({ top: Math.max(0, top), behavior: REDUCE ? 'auto' : 'smooth' });
          cur = choices();
          $o.innerHTML = cur.map(function (w, k) { return '<button class="rkopt" data-k="' + k + '">' + esc(w) + '</button>'; }).join('');
          $info.textContent = 'Ayat ' + words[wi].a + ' · kata ' + (wi + 1) + ' dari ' + words.length;
        }
        $app.querySelector('.rkbar i').style.width = (100 * wi / words.length).toFixed(1) + '%';
        var hb = $app.querySelector('.rkhint'); if (hb) hb.disabled = st.stars < 1 || over;
      }
      function reveal() {
        var sp = $t.querySelectorAll('.rkw')[wi]; sp.classList.remove('h', 'cur'); sp.textContent = words[wi].w; sp.classList.add('in');
        var o = words[wi]; wi++;
        if (o.last) { var m = $t.querySelector('.rkm[data-a="' + o.a + '"]'); if (m) m.classList.add('lit'); }
        return o;
      }
      function lose(btn) {
        hearts--; mist++; streak = 0; btn.classList.add('no'); btn.disabled = true; FX.no(); FX.buzz('40,60,40');
        var hs = $app.querySelectorAll('.rkh'); var h = hs[hearts]; if (h) { h.outerHTML = '<i class="rkh off broke">' + ic('heart', 22, '#D9D2EA') + '</i>'; }
        var pg = $app.querySelector('.rkpage'); pg.classList.remove('shake'); void pg.offsetWidth; pg.classList.add('shake');
        if (hearts <= 0) { over = true; setTimeout(gameOver, 500); }
      }
      function gameOver() {
        var o = document.createElement('div'); o.className = 'overlay';
        o.innerHTML = '<div class="sheet rkover" role="dialog" aria-modal="true" aria-labelledby="rkoT">' + char('fa', 'sedih', 150, 'Fa sedih') + '<h2 id="rkoT">Hatimu habis</h2><p class="muted">Tidak apa-apa. Kamu sudah sampai kata ke-' + (wi + 1) + ' dari ' + words.length + '. Ulangi pelan-pelan, ya.</p>' +
          (st.stars >= 5 ? '<button class="btn pur block" data-x="refill" style="height:52px;border-radius:18px">' + ic('heart', 18, '#fff', true) + ' Isi 3 hati (5 bintang)</button>' : '') +
          '<button class="btn ' + (st.stars >= 5 ? 'line' : 'pur') + ' block" data-x="retry" style="height:50px;border-radius:18px;margin-top:10px">Ulangi level</button><a class="btn line block" href="#/rangkai/' + s + '" data-x="out" style="height:50px;border-radius:18px;margin-top:10px">Pilih level</a></div>';
        document.body.appendChild(o); FX.play('soft');
        o.addEventListener('click', function (e) {
          var b = e.target.closest('[data-x]'); if (!b) return;
          o.remove();
          if (b.dataset.x === 'refill') { st.stars -= 5; save(); hearts = RK_HEART; over = false; $app.querySelector('.rkhearts').innerHTML = rkHearts(hearts, RK_HEART); var sp = $app.querySelector('.gpill b'); if (sp) sp.textContent = st.stars; paint(); }
          else if (b.dataset.x === 'retry') rangkaiPlay(s, lvn);
        });
      }
      function finish() {
        var stars = hearts >= RK_HEART && !hinted ? 3 : hearts >= 2 ? 2 : 1, sv = rkSave(s), prev = sv.lv[lvn] || 0;
        sv.n = lv.length; sv.lv[lvn] = Math.max(prev, stars);
        var earned = Math.max(0, stars - prev) + 1; st.stars += earned; var gs = gStat('rangkai'); gs.played++; save();
        FX.play('done'); FX.buzz('20,60,20,60,40');
        setTimeout(function () {
          var last = lvn >= lv.length;
          view('<div class="screen gres"><div class="gburst" aria-hidden="true"></div><header class="gqtop"><a class="gback" href="#/rangkai/' + s + '" aria-label="Tutup">' + ic('close', 20, '#54409F') + '</a><span></span>' + starPill(st.stars) + '</header>' +
            '<div class="grchar">' + char('fa', 'senang', 210, 'Fa senang') + '</div>' +
            '<section class="grcard"><div class="rkbig" aria-label="' + stars + ' dari 3 bintang">' + [1, 2, 3].map(function (k) { return '<i class="' + (k <= stars ? 'on' : '') + '" style="animation-delay:' + (k * 0.18) + 's">' + ic('star', 44, k <= stars ? '#E2B33C' : '#D9D2EA', true) + '</i>'; }).join('') + '</div>' +
            '<h1>' + (stars === 3 ? 'Sempurna!' : stars === 2 ? 'Hebat!' : 'Alhamdulillah, selesai!') + '</h1><p>' + esc(d.latin) + ' ayat ' + L.from + (L.to > L.from ? '–' + L.to : '') + ' tersusun lengkap.' + (last ? ' Surah ini sudah selesai kamu rangkai!' : '') + '</p>' +
            '<div class="grstats"><div><b>' + hearts + '/' + RK_HEART + '</b><span>Sisa hati</span></div><div><b>' + best + 'x</b><span>Beruntun</span></div><div><b class="gold">+' + earned + '</b><span>Bintang</span></div></div>' +
            (last ? '<a class="btn pur block" href="#/rangkai" style="height:54px;border-radius:18px">Pilih surah lain</a>' : '<a class="btn pur block" href="#/rangkai/' + s + '/' + (lvn + 1) + '" style="height:54px;border-radius:18px">Level berikutnya</a>') +
            '<div class="row" style="gap:10px;margin-top:10px"><button class="btn line" data-act="dengar" style="flex:1;height:50px;border-radius:18px">' + ic('play', 14, '#54409F', true) + ' Dengar</button><a class="btn line" href="#/rangkai/' + s + '/' + lvn + '?ulang=' + Date.now() + '" style="flex:1;height:50px;border-radius:18px">Ulangi</a></div></section></div>');
          FX.play('win'); confetti($app.querySelector('.screen'));
          var fc = $app.querySelector('.grchar .fmc'); if (fc && fc._char) fc._char.anim('hop', 950);
          var listOf = []; for (var a2 = L.from; a2 <= L.to; a2++) listOf.push(a2);
          $app.querySelector('[data-act="dengar"]').addEventListener('click', function () { playAyat(s, listOf, 0, 1); });
        }, 700);
      }
      $o.addEventListener('click', function (e) {
        var b = e.target.closest('.rkopt'); if (!b || over || b.disabled) return;
        if (cur[+b.dataset.k] === words[wi].w) {
          var o = reveal(); streak++; best = Math.max(best, streak);
          if (wi >= words.length) { $app.querySelector('.rkbar i').style.width = '100%'; $o.innerHTML = ''; finish(); return; }
          if (o.last) { FX.play('star'); FX.buzz('14,40,14'); } else { FX.play('pop'); FX.buzz('10'); }
          if (streak > 0 && streak % 10 === 0) streakPop(streak);
          paint();
        } else lose(b);
      });
      $app.querySelector('[data-act="hint"]').addEventListener('click', function () {
        if (st.stars < 1 || over || wi >= words.length) return;
        st.stars--; hinted++; save(); var sp = $app.querySelector('.gpill b'); if (sp) sp.textContent = st.stars;
        var k = cur.indexOf(words[wi].w), b = $o.querySelector('[data-k="' + k + '"]'); if (b) b.classList.add('hintme');
        FX.play('tap'); var hb = $app.querySelector('.rkhint'); if (hb) hb.disabled = st.stars < 1;
      });
      paint();
    }).catch(function () { errorView('Surah gagal dimuat. Periksa internet, lalu coba lagi.'); });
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
      case 'surah': if (/setor=1/.test(q || '')) surahList(q); else mushafHome(); break;
      case 'mushaf': mushaf(+p[1] || 1, q); break;
      case 'hal': halaman(+p[1] || 1); break;
      case 'setor': if (p[1]) setorSetup(+p[1], q); else setorHub(); break;
      case 'ibadah': ibadah(); break;
      case 'dzikir': dzikir(p[1]); break;
      case 'tuhfah': tuhfah(); break;
      case 'game': if (p[1]) gamePlay(p[1], q); else gameMenu(); break;
      case 'rangkai': if (p[2]) rangkaiPlay(+p[1], +p[2]); else if (p[1]) rangkaiLevels(+p[1]); else rangkaiHome(); break;
      case 'pilihkata': pilihKata(+p[1] || 0, +((q.match(/dari=(\d+)/) || [])[1]) || 1); break;
      case 'latih': setorScreen(); break;
      case 'hasil': hasil(); break;
      case 'koleksi': koleksi(); break;
      case 'notif': notifPage(); break;
      case 'atur': if (/notif=1/.test(q)) notifOpen = true; atur(); if (/notif=1/.test(q)) setTimeout(function () { var nc = document.getElementById('notifc'); if (nc) { nc.scrollIntoView({ block: 'center' }); nc.classList.add('found'); setTimeout(function () { nc.classList.remove('found'); }, 2200); } }, 150); break;
      default: if (window.FAMA_ROUTES && window.FAMA_ROUTES[p[0]]) window.FAMA_ROUTES[p[0]](p, q); else home();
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
    var rp = e.target.closest('a[data-rep]'); if (rp) { e.preventDefault(); location.replace(rp.getAttribute('href')); return; }
    /* tab utama tidak ditumpuk: pindah antar-tab mengganti riwayat, jadi tombol back selalu kembali ke Beranda */
    var nt = e.target.closest('.nav a'); if (nt && isTabRoot(location.hash)) { var to = nt.getAttribute('href'); e.preventDefault(); if (to !== location.hash) location.replace(to); }
  });
  var exitAt = 0;
  function exitHint() {
    var el = document.getElementById('exitp');
    if (!el) { el = document.createElement('div'); el.id = 'exitp'; el.className = 'exitp'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.innerHTML = '<img src="img/logo-fama.png" alt="" width="30" height="28"><span><b>Mau keluar dari FaMa?</b><br>Tekan kembali sekali lagi</span><i></i>';
    el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
    clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove('in'); }, 2000);
  }
  window.FaMaBack = function () {
    if (sheetEl) { closeSheet(); return true; }
    var ov = document.querySelector('.overlay'); if (ov) { ov.remove(); return true; }
    var h = location.hash;
    if (h === '' || h === '#' || h === '#/') {
      if (Date.now() - exitAt < 2000) { if (window.FaMaNative && window.FaMaNative.exitApp) window.FaMaNative.exitApp(); return true; }
      exitAt = Date.now(); exitHint(); if (typeof FX !== 'undefined') FX.buzz('15'); return true;
    }
    if (isTabRoot(h)) { location.replace('#/'); return true; }
    return false;
  };
  /* alat bantu untuk modul belajar.js (Kelas Tajwid dan Kata Al-Qur'an) */
  window.FAMA = { st: function () { return st; }, save: save, view: view, ic: ic, topbar: topbar, nav: nav, loadingView: loadingView, errorView: errorView, FX: FX, toast: toast,
    getJSON: getJSON, getSurah: getSurah, getQC: getQC, starPill: starPill, confetti: confetti, openSheet: openSheet, closeSheet: closeSheet, char: char, app: $app,
    soundBtn: soundBtn, audioUrl: audioUrl, on: function (t, f) { bridgeOn[t] = f; }, gSheet: gSheet, pic: pic, sayAr: sayAr, ttsStop: ttsStop, today: today, markDay: markDay };
  window.FaMaBridge = { event: function (type, payload) { if (type === 'location-auto') { locAutoGot(payload); return; } if (type === 'tts') { var c = ttsCb; ttsCb = null; if (c) c(payload); return; } if (bridgeOn[type]) bridgeOn[type](payload); } };
  /* ketuk notifikasi: langsung ke halaman yang dimaksud */
  window.FaMaGo = function (r) {
    if (!r || r.charAt(0) !== '#') return;
    if (sheetEl) closeSheet();
    var ov = document.querySelector('.overlay'); if (ov) ov.remove();
    if (location.hash === r) route(); else location.hash = r;
  };
  function takeRoute() { try { var r = window.FaMaNative && window.FaMaNative.takeRoute ? window.FaMaNative.takeRoute() : ''; if (r && r !== location.hash) { history.replaceState(null, '', r); } } catch (e) { /* abaikan */ } }
  var shownDay = today(), hiddenAt = 0;
  document.addEventListener('visibilitychange', function () { if (document.hidden) hiddenAt = Date.now(); else if (hiddenAt && Date.now() - hiddenAt > 30 * 60000) DUO_MAP = null; if (!document.hidden) { locAuto(); if (shownDay !== today()) { shownDay = today(); var h0 = (location.hash || '#/').split('?')[0]; if (/^#\/(dzikir|ibadah)?$|^#\/dzikir\//.test(h0) || h0 === '#' ) { if (!document.querySelector('.overlay')) route(); } } try { var r = window.FaMaNative && window.FaMaNative.takeRoute ? window.FaMaNative.takeRoute() : ''; if (r) window.FaMaGo(r); } catch (e) { /* abaikan */ } } });
  window.addEventListener('hashchange', route);
  /* pesan "Mau keluar" langsung hilang begitu pindah layar */
  window.addEventListener('hashchange', function () { var ep = document.getElementById('exitp'); if (ep) { clearTimeout(ep._t); ep.classList.remove('in'); } exitAt = 0; });
  takeRoute();
  route();
  setTimeout(locAuto, 1500);
  /* layar pembuka: minimal 1,9 detik supaya animasinya selesai, lalu logo membesar dan memudar */
  (function () {
    var sp = document.getElementById('splash'); if (!sp) return;
    if (window.FaMaChar) FaMaChar.preload();
    var t0 = window.performance ? performance.now() : 0, wait = Math.max(0, 1900 - t0);
    setTimeout(function () { sp.classList.add('out'); setTimeout(function () { sp.remove(); }, 500); }, wait);
  })();
  setTimeout(syncAdzan, 1500);

  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.FaMaNative) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* tidak wajib */ });
  }
})();
