"""Dijalankan saat build (sesudah qurancom.py): menyusun daftar kata Al-Qur'an yang paling sering muncul,
untuk fitur Kata Al-Qur'an. Sumber: teks mushaf FaMa (www/data/surah) dan arti per kata dari Quran.com (www/data/qc).
Hasil: www/data/kata.json
  total: jumlah seluruh kata dalam Al-Qur'an
  w: [teks berharakat, jumlah kemunculan, arti, latin, [surah, ayat, indeks kata, nomor kata], kunci]
Kata dikelompokkan menurut bentuk tulisannya tanpa harakat, sehingga ٱللَّهِ ٱللَّهُ ٱللَّهَ dihitung satu kata."""
import json, os, re, sys
from collections import Counter, defaultdict

LET = re.compile('[ء-غف-يٱ]')
MARK = re.compile('[ً-ٰٟۖ-ۭـ]')
TOP = 600

# arti yang lebih pas untuk anak, dipakai bila arti otomatis kurang tepat
OVERRIDE_RAW = {
    'مِن': 'dari', 'مَن': 'siapa / orang yang', 'فِي': 'di dalam', 'مَا': 'apa / tidak', 'ٱللَّه': 'Allah', 'لَا': 'tidak / jangan',
    'ٱلَّذِينَ': 'orang-orang yang', 'عَلَىٰ': 'atas', 'إِنَّ': 'sesungguhnya / jika', 'أَنَّ': 'bahwa', 'أَن': 'agar / bahwa',
    'إِلَىٰ': 'kepada', 'قَالَ': 'dia berkata', 'وَلَا': 'dan tidak', 'بِهِ': 'dengannya', 'كَانَ': 'adalah', 'هُوَ': 'dia (laki-laki)',
    'لَهُمۡ': 'bagi mereka', 'قُلۡ': 'katakanlah', 'يَوۡم': 'hari', 'ٱلۡأَرۡض': 'bumi', 'ٱلسَّمَآء': 'langit', 'ٱلنَّاس': 'manusia',
    'إِلَّا': 'kecuali', 'وَمَا': 'dan tidak / dan apa', 'رَبِّ': 'Tuhan', 'رَبِّكَ': 'Tuhanmu', 'رَبِّهِمۡ': 'Tuhan mereka',
}


def bare(w):
    """kunci kata: huruf tanpa harakat, kecuali harakat huruf pertama (supaya مِن 'dari' dan مَن 'siapa' terpisah)"""
    w = w.replace('\u0640', '')
    m = re.match('([ء-يٱ])([\u0651\u0670]*)([\u064E\u064F\u0650])?', w)
    v = (m.group(3) or '') if m else ''
    b = MARK.sub('', w).replace('ٱ', 'ا').replace('ى', 'ي')
    b = re.sub('[^ء-ي]', '', b)
    return b[:1] + v + b[1:]


OVERRIDE = {}


def clean_tr(t):
    t = re.sub(r'\(.*?\)|\[.*?\]', '', t or '').strip(' ,.;:')
    return re.sub(r'\s+', ' ', t)


def main():
    for k, v in OVERRIDE_RAW.items(): OVERRIDE[bare(k)] = v
    cnt, forms, mean, lat, exs = Counter(), defaultdict(Counter), defaultdict(Counter), defaultdict(Counter), {}
    total = 0
    juz30 = set(range(78, 115))
    for n in range(1, 115):
        s = json.load(open('www/data/surah/%d.json' % n, encoding='utf-8'))
        qp = 'www/data/qc/%d.json' % n
        q = json.load(open(qp, encoding='utf-8')) if os.path.exists(qp) else {}
        for a, text in enumerate(s['ayat'], 1):
            ws = text.split(' ')
            lws = [i for i, w in enumerate(ws) if LET.search(w)]
            tr = (q.get('tr') or [None] * 999)[a - 1] if q.get('tr') and a - 1 < len(q['tr']) else None
            lt = q['lt'][a - 1] if q.get('lt') and a - 1 < len(q['lt']) and isinstance(q['lt'][a - 1], list) else None
            for k, i in enumerate(lws):
                w = ws[i]; key = bare(w)
                if len(key) < 1: continue
                total += 1; cnt[key] += 1
                forms[key][MARK.sub(lambda m: m.group(0) if m.group(0) not in 'ۖۗۘۙۚۛۜ' else '', w)] += 1
                if tr and tr[i]: mean[key][clean_tr(tr[i]).lower()] += 1
                if lt and lt[i]: lat[key][lt[i]] += 1
                # contoh: utamakan juz 30 dan ayat pendek
                score = (0 if n in juz30 else 1, len(lws))
                if key not in exs or score < exs[key][0]: exs[key] = (score, [n, a, i, k + 1])
    out = []
    for key, c in cnt.most_common():
        if len(out) >= TOP: break
        m = OVERRIDE.get(key) or (mean[key].most_common(1)[0][0] if mean[key] else '')
        if not m: continue
        ar = forms[key].most_common(1)[0][0]
        out.append([ar, c, m, lat[key].most_common(1)[0][0] if lat[key] else '', exs[key][1], key])
    json.dump({'total': total, 'w': out}, open('www/data/kata.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    cov = sum(x[1] for x in out) / max(1, total)
    print('::notice::Kata Al-Qur\'an: %d kata, mencakup %.1f%% dari %d kata' % (len(out), cov * 100, total))


if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print('::warning::Kata Al-Qur\'an gagal: ' + str(e))
        sys.exit(1)
