/* Penanda hukum bacaan (tajwid) otomatis untuk teks Mushaf Madinah (KFGQPC Hafs).
   Mengenali hukum yang paling sering dipelajari anak. Dibuat otomatis: tetap cek ke guru. */
(function (global) {
  'use strict';
  var HARAKAT = /[\u064E\u064F\u0650]/, SHADDA = '\u0651', SUKUN = /\u06E1/;
  var TANWIN = /[\u064B\u064C\u064D\u0656\u0657\u065E\u08F0\u08F1\u08F2]/, MADDAH = '\u0653', IQLAB = /[\u06E2\u06ED]/;
  var SILENT_RE = /[\u06DF\u0652]/;
  function isLetter(c) { return /[\u0621-\u064A\u0671]/.test(c); }

  /* Warna mengikuti mushaf tajwid yang umum di Indonesia */
  /* Warna mengikuti pola mushaf tajwid cetak (gaya Dar al-Ma'rifah):
     abu-abu = tidak dibaca, hijau = dengung, biru = qalqalah, oranye-merah-merah tua = panjang mad */
  var C = { abu: '#9C96AA', hijau: '#178A3F', biru: '#1971C2', oranye: '#E8590C', merah: '#D6282B', merahtua: '#8F1B1B' };
  var FAM = {
    abu: 'Tidak dibaca', hijau: 'Dengung (ghunnah)', biru: 'Qalqalah (memantul)',
    oranye: 'Mad jaiz: 2, 4, atau 5 harakat', merah: 'Mad wajib: 4 atau 5 harakat', merahtua: 'Mad lazim: 6 harakat'
  };
  var RULES = {
    silent: { name: 'Tidak dibaca', fam: 'abu', info: 'Alif washal dan lam syamsiyah tidak dibaca saat bacaan disambung.' },
    ghunnah: { name: 'Ghunnah', fam: 'hijau', info: 'Nun atau mim bertasydid. Dengungkan sekitar 2 harakat.' },
    ikhfa: { name: 'Ikhfa', fam: 'hijau', info: 'Nun mati atau tanwin bertemu salah satu dari 15 huruf ikhfa. Dibaca samar sambil berdengung.' },
    ikhfaSyafawi: { name: 'Ikhfa syafawi', fam: 'hijau', info: 'Mim mati bertemu ب. Dibaca samar di bibir sambil berdengung.' },
    idgham: { name: 'Idgham bighunnah', fam: 'hijau', info: 'Nun mati atau tanwin bertemu ي ن م و. Huruf dimasukkan sambil berdengung.' },
    idghamMimi: { name: 'Idgham mimi', fam: 'hijau', info: 'Mim mati bertemu م. Dua mim dilebur sambil berdengung.' },
    iqlab: { name: 'Iqlab', fam: 'hijau', info: 'Nun mati atau tanwin bertemu ب. Bunyi nun berubah menjadi mim dan berdengung.' },
    idghamBila: { name: 'Idgham bilaghunnah', fam: 'abu', info: 'Nun mati atau tanwin bertemu ل atau ر. Nunnya tidak dibaca dan tidak berdengung.' },
    qalqalah: { name: 'Qalqalah', fam: 'biru', info: 'Huruf ق ط ب ج د yang mati. Dibaca memantul.' },
    madJaiz: { name: 'Mad jaiz (boleh dipanjangkan)', fam: 'oranye', info: 'Mad jaiz munfashil: tanda mad di akhir kata lalu kata berikutnya diawali hamzah, 2, 4, atau 5 harakat. Mad aridh lissukun: mad sebelum huruf terakhir saat berhenti, 2, 4, atau 6 harakat.' },
    madWajib: { name: 'Mad wajib muttashil', fam: 'merah', info: 'Tanda mad bertemu hamzah dalam satu kata. Panjang 4 atau 5 harakat.' },
    madLazim: { name: 'Mad lazim', fam: 'merahtua', info: 'Tanda mad bertemu huruf bertasydid atau sukun. Panjang 6 harakat.' },
    idghamMutajanis: { name: 'Idgham mutajanisain', fam: 'abu', info: 'Dua huruf yang makhrajnya sama tetapi sifatnya berbeda. Huruf pertama dilebur ke huruf kedua.' },
    idghamMutaqarib: { name: 'Idgham mutaqaribain', fam: 'abu', info: 'Dua huruf yang makhrajnya berdekatan. Huruf pertama dilebur ke huruf kedua.' },
    madThabii: { name: "Mad thabi'i", fam: null, info: '' }
  };
  Object.keys(RULES).forEach(function (k) { RULES[k].color = RULES[k].fam ? C[RULES[k].fam] : null; });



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
    return { cs: cs, mark: mark, rules: Object.keys(found).filter(function (r) { return RULES[r].color; }).map(function (r) { return Object.assign({ id: r }, RULES[r]); }) };
  }

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* q = penandaan dari Quran.com: { spans: [[kata, awal, akhir, kode]], codes: [...] } */
  function fromQ(text, q) {
    var words = text.split(' '), found = {}, out = words.map(function (w, i) {
      var sp = q.spans.filter(function (x) { return x[0] === i; }).sort(function (a, b) { return a[1] - b[1]; }), h = '', at = 0;
      sp.forEach(function (x) {
        var r = q.codes[x[3]], R = RULES[r]; if (!R || !R.color) return;
        found[r] = 1; h += esc(w.slice(at, x[1])) + '<span style="color:' + R.color + '">' + esc(w.slice(x[1], x[2])) + '</span>'; at = x[2];
      });
      return h + esc(w.slice(at));
    });
    return { words: out, rules: Object.keys(found).map(function (r) { return Object.assign({ id: r }, RULES[r]); }) };
  }
  function toHTML(text, q) {
    if (q) { var f = fromQ(text, q); return { html: f.words.join(' '), rules: f.rules, src: 'qc' }; }
    var r = analyze(text), html = '';
    r.cs.forEach(function (k, i) {
      var m = r.mark[i];
      html += m && RULES[m].color ? '<span style="color:' + RULES[m].color + '">' + esc(k.ch) + '</span>' : esc(k.ch);
    });
    return { html: html, rules: r.rules };
  }
  /* HTML per kata (dipisah spasi), untuk mewarnai halaman mushaf */
  function wordsHTML(text, q) {
    if (q) { var f = fromQ(text, q); return { words: f.words, rules: f.rules, src: 'qc' }; }
    var r = analyze(text), out = [''];
    r.cs.forEach(function (k, i) {
      if (k.sp) { out.push(''); return; }
      var m = r.mark[i];
      out[out.length - 1] += m && RULES[m].color ? '<span style="color:' + RULES[m].color + '">' + esc(k.ch) + '</span>' : esc(k.ch);
    });
    return { words: out, rules: r.rules };
  }
  function rulesOf(text, q) { return q ? fromQ(text, q).rules : analyze(text).rules; }
  global.FaMaTajwid = { analyze: analyze, rulesOf: rulesOf, toHTML: toHTML, wordsHTML: wordsHTML, RULES: RULES, COLORS: C, FAM: FAM };
})(typeof window !== 'undefined' ? window : globalThis);
