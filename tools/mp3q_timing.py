"""Dijalankan saat build di GitHub: ambil waktu tiap ayat untuk qari yang rekamannya satu file per surah
(mp3quran.net), supaya aplikasi bisa memutar per ayat dan menyorot kata tanpa memotong file.
Kalau gagal, aplikasi mengambil waktunya langsung dari mp3quran saat dibutuhkan."""
import json, os, urllib.request, time
QARI = {'oosi': 225}
os.makedirs('www/data/timing', exist_ok=True)
for qid, read in QARI.items():
    out, bad = {}, 0
    for s in range(1, 115):
        for attempt in range(3):
            try:
                req = urllib.request.Request('https://mp3quran.net/api/v3/ayat_timing?surah=%d&read=%d' % (s, read), headers={'User-Agent': 'FaMa-build'})
                with urllib.request.urlopen(req, timeout=60) as r:
                    arr = json.load(r)
                v = {}
                for x in arr:
                    a = int(x.get('ayah', 0))
                    if a > 0:
                        v[a] = [int(x['start_time']), int(x['end_time'])]
                out[s] = [v.get(a) for a in range(1, max(v) + 1)] if v else []
                break
            except Exception as e:
                if attempt == 2:
                    bad += 1
                    print('::warning::Waktu ayat %s surah %d gagal: %s' % (qid, s, e))
                time.sleep(1.5)
    if bad < 5:
        json.dump({'s': out}, open('www/data/timing/%s.json' % qid, 'w'), separators=(',', ':'))
    print('Waktu ayat', qid, 'tersimpan:', len(out) - bad, 'surah')
