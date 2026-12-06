/* Penanda hukum bacaan (tajwid) otomatis untuk teks Mushaf Madinah (KFGQPC Hafs).
   Mengenali hukum yang paling sering dipelajari anak. Dibuat otomatis: tetap cek ke guru. */
(function (global) {
  'use strict';
  var HARAKAT = /[\u064E\u064F\u0650]/, SHADDA = '\u0651', SUKUN = /\u06E1/;
  var TANWIN = /[\u064B\u064C\u064D\u0656\u0657\u065E\u08F0\u08F1\u08F2]/, MADDAH = '\u0653', IQLAB = /[\u06E2\u06ED]/;
  var SILENT_RE = /[\u06DF\u0652]/;
  function isLetter(c) { return /[\u0621-\u064A\u0671]/.test(c); }

  var RULES = {
    ghunnah: { name: 'Ghunnah', color: '#C2410C', info: 'Nun atau mim bertasydid. Dengungkan sekitar 2 harakat.' },
    idgham: { name: 'Idgham bighunnah', color: '#C2410C', info: 'Nun mati atau tanwin bertemu ي ن م و. Huruf dimasukkan sambil berdengung.' },
    idghamBila: { name: 'Idgham bilaghunnah', color: '#9A5B00', info: 'Nun mati atau tanwin bertemu ل atau ر. Dimasukkan tanpa dengung.' },
    ikhfa: { name: 'Ikhfa', color: '#15803D', info: 'Nun mati atau tanwin bertemu salah satu dari 15 huruf ikhfa. Dibaca samar sambil berdengung.' },
    iqlab: { name: 'Iqlab', color: '#1D4ED8', info: 'Nun mati atau tanwin bertemu ب. Bunyi nun berubah menjadi mim dan berdengung.' },
    ikhfaSyafawi: { name: 'Ikhfa syafawi', color: '#15803D', info: 'Mim mati bertemu ب. Dibaca samar di bibir sambil berdengung.' },
    idghamMimi: { name: 'Idgham mimi', color: '#C2410C', info: 'Mim mati bertemu م. Dua mim dilebur sambil berdengung.' },
    qalqalah: { name: 'Qalqalah', color: '#0E7490', info: 'Huruf ق ط ب ج د yang mati. Dibaca memantul.' },
    mad: { name: 'Mad panjang', color: '#B91C1C', info: 'Ada tanda mad (lengkung di atas huruf). Dibaca panjang 4 sampai 6 harakat.' },
    lamSyamsiyah: { name: 'Lam syamsiyah', color: '#7C7490', info: 'Lam pada "al" tidak dibaca, langsung masuk ke huruf berikutnya yang bertasydid.' }
  };

  /* Pecah teks menjadi klaster: huruf dasar + tanda-tandanya. */
  function clusters(text) {
    var out = [], word = 0;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (c === ' ' || c === ' ') { out.push({ sp: true, ch: c }); word++; continue; }
      if (isLetter(c) || !out.length || out[out.length - 1].sp) out.push({ base: c, marks: '', ch: c, word: word });
      else { out[out.length - 1].marks += c; out[out.length - 1].ch += c; }
    }
    return out;
  }
  function nextLetter(cs, i) {
    for (var j = i + 1; j < cs.length; j++) {
      var k = cs[j];
      if (k.sp || !k.base || !isLetter(k.base)) continue;
      if ((k.base === 'ا' || k.base === 'ى' || k.base === 'و' || k.base === 'ي') && !k.marks) continue;
      if (SILENT_RE.test(k.marks)) continue;
      return j;
    }
    return -1;
  }
  function noVowel(k) { return !HARAKAT.test(k.marks) && k.marks.indexOf(SHADDA) < 0 && !TANWIN.test(k.marks) && !SILENT_RE.test(k.marks); }

  function analyze(text) {
    var cs = clusters(text), mark = {}, found = {};
    function set(i, r) { if (i >= 0 && !mark[i]) mark[i] = r; found[r] = true; }
    var lastLetter = -1;
    cs.forEach(function (k, i) { if (k.base && isLetter(k.base)) lastLetter = i; });
    for (var i = 0; i < cs.length; i++) {
      var k = cs[i]; if (k.sp || !k.base) continue;
      var b = k.base, j = nextLetter(cs, i), nb = j >= 0 ? cs[j].base : '';
      var nunSakin = b === 'ن' && i !== lastLetter && (SUKUN.test(k.marks) || noVowel(k));
      var tanwin = TANWIN.test(k.marks);
      if ((nunSakin || tanwin) && j >= 0) {
        var sameWord = cs[j].word === k.word;
        if (IQLAB.test(k.marks) || nb === 'ب') { set(i, 'iqlab'); set(j, 'iqlab'); }
        else if (!sameWord && 'ينمو'.indexOf(nb) >= 0) { set(i, 'idgham'); set(j, 'idgham'); }
        else if (!sameWord && 'لر'.indexOf(nb) >= 0) { set(i, 'idghamBila'); }
        else if ('ءأإؤئهعحغخ'.indexOf(nb) < 0 && 'ينمولرا'.indexOf(nb) < 0) { set(i, 'ikhfa'); }
      }
      if (b === 'م' && (SUKUN.test(k.marks) || noVowel(k)) && i !== lastLetter && j >= 0) {
        if (nb === 'ب') { set(i, 'ikhfaSyafawi'); }
        else if (nb === 'م') { set(i, 'idghamMimi'); }
      }
      if ((b === 'ن' || b === 'م') && k.marks.indexOf(SHADDA) >= 0) set(i, 'ghunnah');
      if ('قطبجد'.indexOf(b) >= 0 && (SUKUN.test(k.marks) || (i === lastLetter && !TANWIN.test(k.marks)))) set(i, 'qalqalah');
      if (k.marks.indexOf(MADDAH) >= 0) set(i, 'mad');
      if (b === 'ل' && i > 0 && cs[i - 1].base === 'ٱ' && !cs[i].marks && j >= 0 && cs[j].marks.indexOf(SHADDA) >= 0) set(i, 'lamSyamsiyah');
    }
    return { cs: cs, mark: mark, rules: Object.keys(found).map(function (r) { return Object.assign({ id: r }, RULES[r]); }) };
  }

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toHTML(text) {
    var r = analyze(text), html = '';
    r.cs.forEach(function (k, i) {
      var m = r.mark[i];
      html += m ? '<span style="color:' + RULES[m].color + '">' + esc(k.ch) + '</span>' : esc(k.ch);
    });
    return { html: html, rules: r.rules };
  }
  global.FaMaTajwid = { analyze: analyze, toHTML: toHTML, RULES: RULES };
})(typeof window !== 'undefined' ? window : globalThis);
