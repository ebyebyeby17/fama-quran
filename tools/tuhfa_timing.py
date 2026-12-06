"""Dijalankan saat build di GitHub: ambil waktu per bait Tuhfatul Athfal dari archive.org
(koleksi qurani-tohfat-alatfal) supaya bait yang sedang dibaca bisa diwarnai tanpa internet.
Kalau gagal, aplikasi tetap jalan dan mengambil waktunya langsung saat dibuka."""
import json, os, sys, urllib.request
base = 'https://archive.org/download/qurani-tohfat-alatfal/'
data = json.load(open('www/data/tuhfa.json', encoding='utf-8'))
os.makedirs('www/data/tuhfa', exist_ok=True)
ok = 0
for rid, _ in data['readers']:
    try:
        with urllib.request.urlopen(base + 'tohfa_' + rid + '.json', timeout=60) as r:
            j = json.load(r)
        v = {}
        for it in j.get('items', []):
            if it.get('type') == 'verse' and it.get('verse_num'):
                v[int(it['verse_num'])] = [round(it['start_sec'], 2), round(it['end_sec'], 2)]
        if len(v) >= 55:
            json.dump({'v': [v.get(n) for n in range(1, 62)]}, open('www/data/tuhfa/' + rid + '.json', 'w'), separators=(',', ':'))
            ok += 1
    except Exception as e:
        print('::warning::Waktu Tuhfah ' + rid + ' gagal: ' + str(e))
print('Waktu Tuhfah tersimpan untuk', ok, 'pembaca')
