/* Pencocokan bacaan: menormalkan teks Arab lalu menyelaraskan kata yang diharapkan
   dengan kata yang terdengar. Dipakai di layar setor dan hasil. */
(function (global) {
  'use strict';

  var MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
  var MUQATTAAT = ['الم', 'المص', 'الر', 'المر', 'كهيعص', 'طه', 'طسم', 'طس', 'يس', 'ص', 'حم', 'عسق', 'ق', 'ن'];

  function normalize(word) {
    return String(word || '')
      .replace(MARKS, '')
      .replace(/ءا/g, 'ا')
      .replace(/[ٱأإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[^ء-ي]/g, '');
  }

  /* Memecah teks ayat menjadi kata tampilan + bentuk normalnya.
     Tanda waqaf yang berdiri sendiri digabung ke kata sebelumnya. */
  function splitAyah(text) {
    var raw = String(text || '').trim().split(/\s+/);
    var words = [];
    raw.forEach(function (tok) {
      var n = normalize(tok);
      if (!n) {
        if (words.length) words[words.length - 1].text += ' ' + tok;
        return;
      }
      words.push({ text: tok, norm: n });
    });
    return words;
  }

  function tokens(heard) {
    return String(heard || '').split(/\s+/).map(normalize).filter(Boolean);
  }

  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length, prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur = [i];
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  /* Kerangka kata tanpa huruf panjang (ا و ي) setelah huruf pertama:
     menolong saat pengenal suara menulis ejaan berbeda, misalnya الرحمان dan الرحمن. */
  function skel(w) { return w.charAt(0) + w.slice(1).replace(/[اويء]/g, ''); }
  function sim(a, b) {
    if (!a || !b) return 0;
    var s1 = 1 - lev(a, b) / Math.max(a.length, b.length);
    var ka = skel(a), kb = skel(b);
    var s2 = ka && kb ? (1 - lev(ka, kb) / Math.max(ka.length, kb.length)) * 0.95 : 0;
    return Math.max(s1, s2);
  }

  var DEL = 1, INS = 0.6;
  /* ok: benar. khafi: lahn khafi (salah kecil, ayat tetap lancar). jali: lahn jali (kata berbeda). */
  function subCost(s) { return s >= 0.8 ? 0 : (s >= 0.45 ? 0.35 : 1.3); }
  function subStatus(s) { return s >= 0.8 ? 'ok' : (s >= 0.45 ? 'khafi' : 'jali'); }

  /* Menyelaraskan kata ayat (E) dengan kata terdengar (H).
     partial=true: kata ayat yang belum dibaca di akhir tidak dihitung terlewat. */
  function align(E, H, partial) {
    var n = E.length, m = H.length, i, j;
    var dp = [], bt = [];
    for (i = 0; i <= n; i++) { dp[i] = []; bt[i] = []; }
    dp[0][0] = 0;
    for (i = 0; i <= n; i++) {
      for (j = 0; j <= m; j++) {
        if (i === 0 && j === 0) continue;
        var best = Infinity, op = null, c;
        if (i > 0 && j > 0) {
          var auto = MUQATTAAT.indexOf(E[i - 1]) >= 0;
          var s1 = auto ? 1 : sim(E[i - 1], H[j - 1]);
          c = dp[i - 1][j - 1] + subCost(s1);
          if (c < best) { best = c; op = ['s', s1]; }
        }
        if (i > 0 && j > 1) {
          var s2 = sim(E[i - 1], H[j - 2] + H[j - 1]);
          c = dp[i - 1][j - 2] + 0.1;
          if (s2 >= 0.72 && c < best) { best = c; op = ['m', s2]; }
        }
        if (i > 1 && j > 0) {
          var s3 = sim(E[i - 2] + E[i - 1], H[j - 1]);
          c = dp[i - 2][j - 1] + 0.1;
          if (s3 >= 0.72 && c < best) { best = c; op = ['p', s3]; }
        }
        if (i > 0) {
          c = dp[i - 1][j] + DEL;
          if (c < best) { best = c; op = ['d']; }
        }
        if (j > 0) {
          c = dp[i][j - 1] + INS;
          if (c < best) { best = c; op = ['i']; }
        }
        dp[i][j] = best; bt[i][j] = op;
      }
    }
    var endI = n;
    if (partial) {
      var bestEnd = Infinity;
      for (i = 0; i <= n; i++) {
        var adj = dp[i][m] - i * 0.001;
        if (adj <= bestEnd) { bestEnd = adj; endI = i; }
      }
    }
    var status = new Array(n), heardFor = new Array(n), extra = 0;
    for (i = endI; i < n; i++) status[i] = 'belum';
    i = endI; j = m;
    while (i > 0 || j > 0) {
      var o = bt[i][j];
      if (!o) break;
      if (o[0] === 's') { status[i - 1] = subStatus(o[1]); heardFor[i - 1] = H[j - 1]; i--; j--; }
      else if (o[0] === 'm') { status[i - 1] = subStatus(o[1]); heardFor[i - 1] = H[j - 2] + ' ' + H[j - 1]; i--; j -= 2; }
      else if (o[0] === 'p') { var st = subStatus(o[1]); status[i - 1] = st; status[i - 2] = st; heardFor[i - 1] = H[j - 1]; heardFor[i - 2] = H[j - 1]; i -= 2; j--; }
      else if (o[0] === 'd') { status[i - 1] = 'terlewat'; i--; }
      else { extra++; j--; }
    }
    return { status: status, heard: heardFor, extra: extra, reached: endI, cost: partial ? dp[endI][m] - endI * 0.3 : dp[n][m] };
  }

  global.FaMaMatch = { normalize: normalize, splitAyah: splitAyah, tokens: tokens, align: align, sim: sim };
})(typeof window !== 'undefined' ? window : globalThis);
