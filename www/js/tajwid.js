/* Penanda hukum bacaan (tajwid) otomatis untuk teks Mushaf Madinah (KFGQPC Hafs).
   Mengenali hukum yang paling sering dipelajari anak. Dibuat otomatis: tetap cek ke guru. */
(function (global) {
  'use strict';
  var HARAKAT = /[\u064E\u064F\u0650]/, SHADDA = '\u0651', SUKUN = /\u06E1/;
  var TANWIN = /[\u064B\u064C\u064D\u0656\u0657\u065E\u08F0\u08F1\u08F2]/, MADDAH = '\u0653', IQLAB = /[\u06E2\u06ED]/;
  var SILENT_RE = /[\u06DF\u0652]/;
  function isLetter(c) { return /[\u0621-\u064A\u0671]/.test(c); }

  /* Warna mengikuti mushaf tajwid yang umum di Indonesia */
  var RULES = {
    silent: { name: 'Hamzah washal / tidak dibaca', color: '#8E8AA0', info: 'Huruf ini tidak dibaca saat bacaan disambung, misalnya alif washal dan lam syamsiyah.' },
    ghunnah: { name: 'Ghunnah', color: '#E8590C', info: 'Nun atau mim bertasydid. Dengungkan sekitar 2 harakat.' },
    ikhfa: { name: 'Ikhfa', color: '#9C36B5', info: 'Nun mati atau tanwin bertemu salah satu dari 15 huruf ikhfa. Dibaca samar sambil berdengung.' },
    ikhfaSyafawi: { name: 'Ikhfa syafawi', color: '#D6336C', info: 'Mim mati bertemu ب. Dibaca samar di bibir sambil berdengung.' },
    idgham: { name: 'Idgham bighunnah', color: '#0C8599', info: 'Nun mati atau tanwin bertemu ي ن م و. Huruf dimasukkan sambil berdengung.' },
    idghamBila: { name: 'Idgham bilaghunnah', color: '#2B8A3E', info: 'Nun mati atau tanwin bertemu ل atau ر. Dimasukkan tanpa dengung.' },
    idghamMimi: { name: 'Idgham mimi', color: '#5C940D', info: 'Mim mati bertemu م. Dua mim dilebur sambil berdengung.' },
    iqlab: { name: 'Iqlab', color: '#1C7ED6', info: 'Nun mati atau tanwin bertemu ب. Bunyi nun berubah menjadi mim dan berdengung.' },
    qalqalah: { name: 'Qalqalah', color: '#E03131', info: 'Huruf ق ط ب ج د yang mati. Dibaca memantul.' },
    madThabii: { name: "Mad thabi'i", color: '#5C7CFA', info: 'Mad asli: alif setelah fathah, waw setelah dhammah, ya setelah kasrah. Panjang 2 harakat.' },
    madJaiz: { name: 'Mad jaiz munfashil', color: '#3B5BDB', info: 'Tanda mad di akhir kata, lalu kata berikutnya diawali hamzah. Panjang 2, 4, atau 5 harakat.' },
    madWajib: { name: 'Mad wajib muttashil', color: '#2F44B5', info: 'Tanda mad bertemu hamzah dalam satu kata. Panjang 4 atau 5 harakat.' },
    madLazim: { name: 'Mad lazim', color: '#1B2A8C', info: 'Tanda mad bertemu huruf bertasydid atau sukun. Panjang 6 harakat.' }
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
      if (k.marks.indexOf(MADDAH) >= 0) {
        var nx = cs[i + 1] && !cs[i + 1].sp ? cs[i + 1] : null;
        var nextIsHamzaSameWord = j >= 0 && cs[j].word === k.word && 'ءأإؤئ'.indexOf(cs[j].base) >= 0;
        var endOfWord = !cs[i + 1] || cs[i + 1].sp;
        var nextWordHamza = endOfWord && j >= 0 && 'ءأإؤئ'.indexOf(cs[j].base) >= 0;
        if (nextIsHamzaSameWord) set(i, 'madWajib');
        else if (nextWordHamza) set(i, 'madJaiz');
        else if (j >= 0 && cs[j].word === k.word && (cs[j].marks.indexOf(SHADDA) >= 0 || SUKUN.test(cs[j].marks))) set(i, 'madLazim');
        else if (nx && (nx.marks.indexOf(SHADDA) >= 0 || SUKUN.test(nx.marks))) set(i, 'madLazim');
        else set(i, 'madThabii');
      }
      if (b === 'ٱ') set(i, 'silent');
      if (b === 'ل' && i > 0 && cs[i - 1].base === 'ٱ' && !cs[i].marks && j >= 0 && cs[j].marks.indexOf(SHADDA) >= 0) set(i, 'silent');
      // mad thabi'i: huruf mad tanpa harakat setelah harakat yang sesuai, atau alif kecil
      if (!k.marks && i > 0 && !cs[i - 1].sp && cs[i - 1].base) {
        var pm = cs[i - 1].marks;
        if ((b === 'ا' && pm.indexOf('\u064E') >= 0) || (b === 'و' && pm.indexOf('\u064F') >= 0) || ((b === 'ي' || b === 'ى') && pm.indexOf('\u0650') >= 0)) set(i, 'madThabii');
      }
      if (/[\u0670\u06E5\u06E6]/.test(k.marks) && k.marks.indexOf(MADDAH) < 0) set(i, 'madThabii');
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
  /* HTML per kata (dipisah spasi), untuk mewarnai halaman mushaf */
  function wordsHTML(text) {
    var r = analyze(text), out = [''];
    r.cs.forEach(function (k, i) {
      if (k.sp) { out.push(''); return; }
      var m = r.mark[i];
      out[out.length - 1] += m ? '<span style="color:' + RULES[m].color + '">' + esc(k.ch) + '</span>' : esc(k.ch);
    });
    return { words: out, rules: r.rules };
  }
  global.FaMaTajwid = { analyze: analyze, toHTML: toHTML, wordsHTML: wordsHTML, RULES: RULES };
})(typeof window !== 'undefined' ? window : globalThis);
