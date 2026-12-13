"""Dijalankan saat build di GitHub: ambil penandaan tajwid resmi dan transliterasi Latin per kata
dari api.quran.com, lalu cocokkan ke teks mushaf FaMa (www/data/surah). Hasil: www/data/qc/<surah>.json
  tj: per ayat, daftar [kata, awal, akhir, kode hukum] (posisi huruf di teks FaMa)
  lt: per ayat, daftar Latin per kata (sejajar dengan kata FaMa) atau satu kalimat bila tidak sejajar
  tr: per ayat, arti per kata dalam bahasa Indonesia (sejajar dengan kata FaMa), atau null
Kalau gagal, aplikasi tetap memakai pewarna tajwid bawaan dan menyembunyikan Latin."""
import json, os, re, sys, time, urllib.request

API = 'https://api.quran.com/api/v4/verses/by_chapter/%d?language=id&words=true&word_fields=text_uthmani&fields=text_uthmani_tajweed&per_page=50&page=%d'
# hukum quran.com -> kode aturan FaMa (lihat RULES di js/tajwid.js)
MAP = {
    'ham_wasl': 'silent', 'slnt': 'silent', 'laam_shamsiyah': 'silent',
    'madda_permissible': 'madJaiz', 'madda_obligatory': 'madWajib', 'madda_necessary': 'madLazim',
    'qalaqah': 'qalqalah', 'qalqalah': 'qalqalah',
    'ikhafa': 'ikhfa', 'ikhafa_shafawi': 'ikhfaSyafawi', 'idgham_ghunnah': 'idgham', 'idgham_shafawi': 'idghamMimi',
    'iqlab': 'iqlab', 'ghunnah': 'ghunnah', 'idgham_wo_ghunnah': 'idghamBila',
    'idgham_mutajanisayn': 'idghamMutajanis', 'idgham_mutaqaribayn': 'idghamMutaqarib',
}
CODES = sorted(set(MAP.values()))
LET = re.compile('[ء-غف-يٱ]')


def get(url):
    for k in range(4):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'FaMa-Quran-build', 'Accept': 'application/json'})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:
            last = e
            time.sleep(1.5 * (k + 1))
    raise last


def tagged_chars(html):
    """Ubah HTML tajwid menjadi daftar (huruf, hukum) dan buang penanda akhir ayat."""
    html = re.sub(r'<span[^>]*class=["\']?end["\']?[^>]*>.*?</span>', '', html)
    out, cls, i = [], None, 0
    while i < len(html):
        if html[i] == '<':
            j = html.index('>', i)
            tag = html[i:j + 1]
            if tag.startswith('</'):
                cls = None
            else:
                m = re.search(r'class=["\']?([a-z_]+)', tag)
                cls = m.group(1) if m else None
            i = j + 1
            continue
        out.append((html[i], cls))
        i += 1
    return out


def split_words(chars):
    words, cur = [], []
    for c, k in chars:
        if c in '  ':
            if cur: words.append(cur); cur = []
        else:
            cur.append((c, k))
    if cur: words.append(cur)
    return words


def letters_of(seq):
    return [c for c in seq if LET.match(c)]


def clusters(chars):
    """Kelompokkan: huruf dasar + tanda-tandanya. Kembalikan [(huruf, [hukum...])]."""
    cl = []
    for c, k in chars:
        if LET.match(c) or not cl:
            cl.append([c, [k] if k else []])
        elif k:
            cl[-1][1].append(k)
    return [(c, ks) for c, ks in cl if LET.match(c)]


def our_clusters(word):
    """Posisi (awal, akhir) tiap klaster huruf pada kata FaMa."""
    pos, i = [], 0
    while i < len(word):
        if LET.match(word[i]):
            j = i + 1
            while j < len(word) and not LET.match(word[j]):
                j += 1
            pos.append((word[i], i, j))
            i = j
        else:
            i += 1
    return pos


def norm_letter(c):
    return {'ى': 'ي', 'ٱ': 'ا', 'أ': 'ا', 'إ': 'ا', 'آ': 'ا'}.get(c, c)


def main():
    os.makedirs('www/data/qc', exist_ok=True)
    stat = {'ayat': 0, 'tj': 0, 'lt': 0}
    for n in range(1, 115):
        ours = json.load(open('www/data/surah/%d.json' % n, encoding='utf-8'))
        verses, page = [], 1
        while True:
            j = get(API % (n, page))
            verses += j.get('verses', [])
            nxt = (j.get('pagination') or {}).get('next_page')
            if not nxt: break
            page = nxt
            time.sleep(0.05)
        verses.sort(key=lambda v: v['verse_number'])
        tj, lt, tr = [], [], []
        for v in verses:
            a = v['verse_number']
            if a > ours['count']: continue
            stat['ayat'] += 1
            our_words = ours['ayat'][a - 1].split(' ')
            our_lw = [i for i, w in enumerate(our_words) if LET.search(w)]
            # transliterasi per kata
            qw = [w for w in v.get('words', []) if w.get('char_type_name') == 'word']
            lat = [((w.get('transliteration') or {}).get('text') or '') for w in qw]
            if len(qw) == len(our_lw) and all(lat):
                row = [''] * len(our_words)
                for k, i in enumerate(our_lw): row[i] = lat[k]
                lt.append(row); stat['lt'] += 1
            else:
                lt.append(' '.join(x for x in lat if x))
            # arti per kata (bahasa Indonesia), sejajar dengan kata FaMa
            arti = [((w.get('translation') or {}).get('text') or '') for w in qw]
            if len(qw) == len(our_lw):
                row = [''] * len(our_words)
                for k, i in enumerate(our_lw): row[i] = arti[k]
                tr.append(row)
            else:
                tr.append(None)
            # tajwid
            spans = []
            qtw = [w for w in split_words(tagged_chars(v.get('text_uthmani_tajweed') or '')) if any(LET.match(c) for c, _ in w)]
            if len(qtw) == len(our_lw):
                good = True
                for k, i in enumerate(our_lw):
                    qc = clusters(qtw[k]); oc = our_clusters(our_words[i])
                    if [norm_letter(c) for c, _ in qc] != [norm_letter(c) for c, _, _ in oc]:
                        good = False; continue
                    for (c, ks), (_, s, e) in zip(qc, oc):
                        r = next((MAP[x] for x in ks if x in MAP), None)
                        if r:
                            if spans and spans[-1][0] == i and spans[-1][3] == CODES.index(r) and spans[-1][2] == s:
                                spans[-1][2] = e
                            else:
                                spans.append([i, s, e, CODES.index(r)])
                tj.append(spans)
                if good: stat['tj'] += 1
            else:
                tj.append(None)
        json.dump({'codes': CODES, 'tj': tj, 'lt': lt, 'tr': tr}, open('www/data/qc/%d.json' % n, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        time.sleep(0.05)
    print('::notice::quran.com: %(ayat)d ayat, tajwid cocok %(tj)d, Latin per kata %(lt)d' % stat)


if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print('::warning::Data quran.com gagal: ' + str(e))
        sys.exit(1)
