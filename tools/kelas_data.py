"""Menyusun data Kelas Tajwid (www/data/kelas.json): bab dan pelajaran hukum bacaan, makhraj, sifat huruf,
beserta contoh kata dari mushaf. Contoh diambil dari penandaan tajwid Quran.com (data/qc) bila ada,
dan dari pemeriksaan teks untuk hukum yang tidak ditandai warna (izhar, lam qamariyah, dan lain-lain).
Jalankan: python3 tools/kelas_data.py <folder data qc>"""
import json, re, sys, os

QC = sys.argv[1] if len(sys.argv) > 1 else 'www/data/qc'
SUR = 'www/data/surah'
LET = re.compile('[ء-غف-يٱ]')
SUK = 'ْۡ'                     # sukun (dua bentuk)
TAN = 'ًٌٍٖٗٞ'  # tanwin (termasuk tanwin bertumpuk/berurutan mushaf utsmani)
SHD = 'ّ'
HALQ = 'ءأإؤئهعحغخ'
YARMALUN = 'يرملون'
QAMARI = 'ابغحجكوخفعقيمهءأإ'

surah = {n: json.load(open('%s/%d.json' % (SUR, n), encoding='utf-8')) for n in range(1, 115)}
qc = {}
for n in range(1, 115):
    p = '%s/%d.json' % (QC, n)
    if os.path.exists(p): qc[n] = json.load(open(p, encoding='utf-8'))

# urutan surah sumber contoh: juz 30 dulu (akrab untuk anak), lalu Al-Fatihah, lalu sisanya
ORDER = [1] + list(range(78, 115)) + list(range(67, 78)) + list(range(2, 67))


def words(n, a):
    return surah[n]['ayat'][a - 1].split(' ')


def lw_index(ws):
    """indeks kata yang berisi huruf (tanda waqaf berdiri sendiri tidak dihitung)."""
    return [i for i, w in enumerate(ws) if LET.search(w)]


def word_no(n, a, i):
    """nomor kata (mulai 1) untuk audio per kata Quran.com"""
    return lw_index(words(n, a)).index(i) + 1


def ex(n, a, i, s=None, e=None):
    w = words(n, a)[i]
    return [n, a, i, s if s is not None else 0, e if e is not None else len(w)]


def giver(n, a, sp):
    """penanda pada huruf pemberi (nun/mim/tanwin), bukan huruf penerima di awal kata berikutnya; tidak di akhir ayat"""
    return sp[1] > 0 and not is_last(n, a, sp[0])


def jaiz_munfashil(n, a, sp):
    ws = words(n, a); i = sp[0]
    if sp[2] < len(ws[i]) - 2 or is_last(n, a, i): return False
    nx = next((w for w in ws[i + 1:] if LET.search(w)), '')
    return nx[:1] in 'ءأإ'


def from_qc(code, want=8, pick=None):
    out, seen = [], set()
    for n in ORDER:
        d = qc.get(n)
        if not d or code not in d['codes']: continue
        ci = d['codes'].index(code)
        for a, spans in enumerate(d['tj'], 1):
            if not spans: continue
            for sp in spans:
                if sp[3] != ci: continue
                w = words(n, a)[sp[0]]
                key = re.sub('[^ء-يٱ]', '', w)
                if key in seen: continue
                if pick and not pick(n, a, sp): continue
                seen.add(key); out.append([n, a, sp[0], sp[1], sp[2]])
                if len(out) >= want: return out
    return out


def scan(test, want=8):
    """test(n, a, ws, i) -> (awal, akhir) atau None"""
    out, seen = [], set()
    for n in ORDER:
        for a in range(1, surah[n]['count'] + 1):
            ws = words(n, a)
            for i, w in enumerate(ws):
                if not LET.search(w): continue
                r = test(n, a, ws, i)
                if not r: continue
                key = re.sub('[^ء-يٱ]', '', w)
                if key in seen: continue
                seen.add(key); out.append([n, a, i, r[0], r[1]])
                if len(out) >= want: return out
    return out


def clusters(w):
    out, i = [], 0
    while i < len(w):
        if LET.match(w[i]):
            j = i + 1
            while j < len(w) and not LET.match(w[j]): j += 1
            out.append((w[i], w[i + 1:j], i, j)); i = j
        else: i += 1
    return out


def next_letter(ws, i, k):
    """huruf sesudah klaster ke-k pada kata ke-i (bisa di kata berikutnya)"""
    cl = clusters(ws[i])
    if k + 1 < len(cl): return cl[k + 1][0]
    for j in range(i + 1, len(ws)):
        c2 = clusters(ws[j])
        if c2: return c2[0][0]
    return None


def izhar_halqi(n, a, ws, i):
    cl = clusters(ws[i])
    for k, (ch, mk, s, e) in enumerate(cl):
        nl = next_letter(ws, i, k)
        if nl is None or nl == 'ٱ': continue
        if ch == 'ن' and any(c in mk for c in SUK) and nl in HALQ: return (s, e)
        if any(c in mk for c in 'ًٌٍ') and k == len(cl) - 1 and nl in HALQ: return (s, e)
    return None


def izhar_syafawi(n, a, ws, i):
    cl = clusters(ws[i])
    for k, (ch, mk, s, e) in enumerate(cl):
        nl = next_letter(ws, i, k)
        if ch == 'م' and any(c in mk for c in SUK) and nl and nl not in 'مبٱ': return (s, e)
    return None


def lam_qamariyah(n, a, ws, i):
    w = ws[i]
    m = re.search('ٱل[' + SUK + ']([ء-ي])', w)
    if m and m.group(1) in QAMARI: return (m.start(), m.end())
    return None


def mad_thabii(n, a, ws, i):
    w = ws[i]
    for m in re.finditer('([ء-ي])َ(ا)(?![ٓٔ])|([ء-ي])ِ(ي)(?![ٓ' + SHD + 'َُِ])|([ء-ي])ُ(و)(?![ٓ' + SHD + 'َُِ])', w):
        if i == len(ws) - 1 and m.end() >= len(w) - 3: continue   # akhir ayat: jadi mad aridh
        return (m.start(), m.end())
    return None


def is_last(n, a, i):
    ws = words(n, a); lws = lw_index(ws)
    return i == lws[-1]


def aridh(n, a, ws, i):
    if not is_last(n, a, i): return None
    w = ws[i]; cl = clusters(w)
    if len(cl) < 2: return None
    ch, mk, s, e = cl[-2]
    if ch in 'اوي' and not any(c in mk for c in 'َُِ' + SHD) and len(cl) >= 3:
        pv = cl[-3][1]
        if (ch == 'ا' and 'َ' in pv) or (ch == 'ي' and 'ِ' in pv) or (ch == 'و' and 'ُ' in pv):
            return (cl[-3][2], cl[-1][3])
    return None


def iwadh(n, a, ws, i):
    if not is_last(n, a, i): return None
    w = ws[i]
    m = re.search('[ء-ي][' + SHD + ']?[ًٗ]ا?$|[ء-ي][' + SHD + ']?[ًٗ]ى?$', w)
    if m and not w.endswith('ةً') and not re.search('ة[ًٗ]', w): return (m.start(), len(w))
    return None


def lin(n, a, ws, i):
    if not is_last(n, a, i): return None
    cl = clusters(ws[i])
    if len(cl) < 3: return None
    ch, mk, s, e = cl[-2]
    if ch in 'وي' and any(c in mk for c in SUK) and 'َ' in cl[-3][1]: return (cl[-3][2], cl[-1][3])
    return None


def shilah(kubra):
    def t(n, a, ws, i):
        w = ws[i]
        m = re.search('ه[ُِ][ۥۦ](ٓ)?', w)
        if not m: return None
        if bool(m.group(1)) != kubra: return None
        if is_last(n, a, i): return None
        return (m.start(), m.end())
    return t


def badal(n, a, ws, i):
    w = ws[i]
    m = re.search('(ءَا|ءُو|ءِي|أُو|إِي)(?![َُِّْٓۡ۠])', w)
    if m: return (m.start(), m.end())
    return None


def muttashil(n, a, ws, i):
    m = re.search('[اويى][ٓ][ءأإؤئ]', ws[i])
    return (m.start(), m.end()) if m else None


def munfashil(n, a, ws, i):
    w = ws[i]
    if is_last(n, a, i) or not re.search('[اويىۥۦ][ٓ][ۖ-ۜ]?$', w): return None
    nx = next((x for x in ws[i + 1:] if LET.search(x)), '')
    if nx[:1] in 'ءأإ': return (max(0, len(w) - 3), len(w))
    return None


def lam_jalalah(tafkhim):
    def t(n, a, ws, i):
        w = ws[i]
        bare = re.sub('[^ء-يٱ]', '', w)
        if bare not in ('ٱلله', 'وٱلله', 'فٱلله', 'بٱلله', 'ٱللهم'): return None
        if w.startswith('بِ') or w.startswith('لِ'): kasra = True
        elif w.startswith('ٱ'):
            if i == 0: return None
            prev = re.sub('[^ء-يً-ْۡ]', '', words(n, a)[i - 1])
            kasra = prev.endswith('ِ') or prev.endswith('ٍ')
        else: kasra = False
        if kasra == tafkhim: return None
        m = re.search('ل' + SHD + '?[َٰ]*ه', w)
        return (m.start(), m.end()) if m else None
    return t


def ra(kind):
    def t(n, a, ws, i):
        w = ws[i]
        for ch, mk, s, e in clusters(w):
            if ch != 'ر': continue
            if kind == 'tafkhim' and ('َ' in mk or 'ُ' in mk): return (s, e)
            if kind == 'tarqiq' and 'ِ' in mk: return (s, e)
        return None
    return t


def qalqalah(kubra):
    return lambda n, a, sp: (is_last(n, a, sp[0]) and sp[2] >= len(words(n, a)[sp[0]]) - 1) == kubra


def waqaf(mark):
    def t(n, a, ws, i):
        if mark in ws[i] or (i + 1 < len(ws) and ws[i + 1] == mark):
            return (0, len(ws[i]))
        return None
    return t


def lazim_harfi(n, a, ws, i):
    if a != 1 or i != 0: return None
    w = ws[i]
    if 'ٓ' in w and len(lw_index(ws)) == 1: return (0, len(w))
    return None


def mutamatsil(n, a, ws, i):
    cl = clusters(ws[i])
    if not cl or i + 1 >= len(ws): return None
    ch, mk, s0, e0 = cl[-1]
    if ch in 'نماوي' or re.search('[\u064B-\u0652\u06E1\u0656\u0657\u065E]', mk): return None
    c2 = clusters(ws[i + 1])
    if c2 and c2[0][0] == ch and SHD in c2[0][1]: return (s0, e0)
    return None


B = []
def bab(id, judul, ar, ringkas, pel):
    B.append({'id': id, 't': judul, 'ar': ar, 'd': ringkas, 'p': pel})

def P(id, t, ar, kartu, huruf, contoh, warna, tips, uji_pilihan=None, harakat=None):
    return {'id': id, 't': t, 'ar': ar, 'k': kartu, 'h': huruf, 'c': contoh, 'w': warna, 'tip': tips, 'hk': harakat}

C = {}  # warna mengikuti pewarnaan tajwid FaMa
bab('nun', 'Nun sukun & tanwin', 'النُّونُ السَّاكِنَةُ وَالتَّنْوِينُ', 'Lima hukum saat نْ atau tanwin bertemu huruf hijaiyah.', [
    P('izhar', 'Izhar halqi', 'إِظْهَارٌ حَلْقِيٌّ', 'Nun sukun atau tanwin bertemu salah satu dari 6 huruf tenggorokan dibaca jelas, tanpa dengung.', 'ء ه ع ح غ خ', scan(izhar_halqi), '#3F5F45', 'Baca nun dengan jelas lalu langsung pindah ke huruf berikutnya. Jangan didengungkan.'),
    P('idgham', 'Idgham bighunnah', 'إِدْغَامٌ بِغُنَّةٍ', 'Nun sukun atau tanwin bertemu ي ن م و (dari dua kata) dimasukkan ke huruf berikutnya dengan dengung 2 harakat.', 'ي ن م و', from_qc('idgham', pick=giver), '#B4486A', 'Masukkan bunyi nun ke huruf sesudahnya, tahan dengungnya kira-kira 2 ketukan.'),
    P('idghambila', 'Idgham bilaghunnah', 'إِدْغَامٌ بِلَا غُنَّةٍ', 'Nun sukun atau tanwin bertemu ل atau ر dimasukkan sepenuhnya tanpa dengung.', 'ل ر', from_qc('idghamBila', pick=giver), '#8B8B8B', 'Nun hilang sama sekali; langsung baca lam atau ra dengan tasydid.'),
    P('iqlab', 'Iqlab', 'إِقْلَابٌ', 'Nun sukun atau tanwin bertemu ب berubah menjadi bunyi mim, disamarkan dengan dengung 2 harakat.', 'ب', from_qc('iqlab', pick=giver), '#2F7A8A', 'Bibir dirapatkan ringan seperti mengucap mim, dengungkan, lalu baca ba. Di mushaf ada tanda mim kecil.'),
    P('ikhfa', 'Ikhfa haqiqi', 'إِخْفَاءٌ حَقِيقِيٌّ', 'Nun sukun atau tanwin bertemu salah satu dari 15 huruf ikhfa dibaca samar dan berdengung 2 harakat.', 'ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك', from_qc('ikhfa', pick=giver), '#A0522D', 'Ujung lidah tidak menempel penuh; posisikan mulut ke huruf berikutnya sambil berdengung.'),
])
bab('mim', 'Mim sukun', 'الْمِيمُ السَّاكِنَةُ', 'Tiga hukum saat مْ bertemu huruf hijaiyah.', [
    P('ikhfasyafawi', 'Ikhfa syafawi', 'إِخْفَاءٌ شَفَوِيٌّ', 'Mim sukun bertemu ب dibaca samar di bibir dengan dengung 2 harakat.', 'ب', from_qc('ikhfaSyafawi', pick=giver), '#C06A2B', 'Bibir dirapatkan ringan, dengungkan, lalu lanjut ke ba.'),
    P('idghammimi', 'Idgham mimi', 'إِدْغَامٌ مِيمِيٌّ', 'Mim sukun bertemu mim dimasukkan menjadi satu mim bertasydid dengan dengung 2 harakat.', 'م', from_qc('idghamMimi', pick=giver), '#B4486A', 'Dua mim menyatu; tahan dengungnya kira-kira 2 ketukan.'),
    P('izharsyafawi', 'Izhar syafawi', 'إِظْهَارٌ شَفَوِيٌّ', 'Mim sukun bertemu selain م dan ب dibaca jelas tanpa dengung. Lebih jelas lagi bila bertemu و atau ف.', 'semua selain م ب', scan(izhar_syafawi), '#3F5F45', 'Rapatkan bibir sebentar, lalu lepaskan tanpa dengung.'),
])
bab('ghunnah', 'Ghunnah', 'الْغُنَّةُ', 'Nun dan mim bertasydid selalu didengungkan.', [
    P('ghunnah', 'Nun & mim tasydid', 'غُنَّةٌ مُشَدَّدَةٌ', 'Setiap نّ dan مّ wajib didengungkan 2 harakat.', 'نّ مّ', from_qc('ghunnah'), '#3D7A3D', 'Suara keluar dari hidung; tahan dua ketukan sebelum lanjut.'),
])
bab('qalqalah', 'Qalqalah', 'الْقَلْقَلَةُ', 'Huruf ق ط ب ج د yang mati dibaca memantul.', [
    P('qsughra', 'Qalqalah sughra', 'قَلْقَلَةٌ صُغْرَى', 'Huruf qalqalah sukun asli di tengah kata atau di tengah bacaan; pantulannya ringan.', 'ق ط ب ج د', from_qc('qalqalah', pick=qalqalah(False)), '#2F6FB0', 'Pantulkan sedikit, jangan sampai terdengar seperti berharakat.'),
    P('qkubra', 'Qalqalah kubra', 'قَلْقَلَةٌ كُبْرَى', 'Huruf qalqalah di akhir kata yang diwaqafkan (berhenti); pantulannya lebih kuat.', 'ق ط ب ج د', from_qc('qalqalah', pick=qalqalah(True)), '#2F6FB0', 'Saat berhenti di akhir ayat, pantulkan huruf terakhirnya dengan jelas.'),
])
bab('lam', 'Hukum lam', 'أَحْكَامُ اللَّامِ', 'Lam ta\'rif (ال) dan lam pada lafaz Allah.', [
    P('qamariyah', 'Alif lam qamariyah', 'اللَّامُ الْقَمَرِيَّةُ', 'ال bertemu salah satu dari 14 huruf qamariyah; lam dibaca jelas.', 'ا ب غ ح ج ك و خ ف ع ق ي م ه', scan(lam_qamariyah), '#3F5F45', 'Lam diberi tanda sukun dan dibaca jelas: al-qamar.'),
    P('syamsiyah', 'Alif lam syamsiyah', 'اللَّامُ الشَّمْسِيَّةُ', 'ال bertemu salah satu dari 14 huruf syamsiyah; lam tidak dibaca, huruf sesudahnya bertasydid.', 'ت ث د ذ ر ز س ش ص ض ط ظ ل ن', from_qc('silent', pick=lambda n, a, sp: words(n, a)[sp[0]][sp[1]:sp[1] + 1] == 'ل' and SHD in words(n, a)[sp[0]][sp[2]:sp[2] + 3]), '#8B8B8B', 'Lewati lam, langsung baca huruf bertasydid: asy-syams.'),
    P('jalalahtafkhim', 'Lafaz Allah tebal', 'تَفْخِيمُ لَامِ الْجَلَالَةِ', 'Lam pada lafaz Allah dibaca tebal bila sebelumnya fathah atau dhammah.', 'ٱللَّه', scan(lam_jalalah(True)), '#54409F', 'Bibir sedikit membulat, suara penuh: Allaah.'),
    P('jalalahtarqiq', 'Lafaz Allah tipis', 'تَرْقِيقُ لَامِ الْجَلَالَةِ', 'Lam pada lafaz Allah dibaca tipis bila sebelumnya kasrah.', 'ٱللَّه', scan(lam_jalalah(False)), '#8A7DC4', 'Suara ringan seperti lam biasa: bismillaahi.'),
])
bab('ra', 'Hukum ra', 'أَحْكَامُ الرَّاءِ', 'Ra dibaca tebal atau tipis.', [
    P('ratafkhim', 'Ra tebal (tafkhim)', 'تَفْخِيمُ الرَّاءِ', 'Ra berharakat fathah atau dhammah dibaca tebal.', 'رَ رُ', scan(ra('tafkhim')), '#54409F', 'Pangkal lidah sedikit terangkat, suara terdengar penuh.'),
    P('ratarqiq', 'Ra tipis (tarqiq)', 'تَرْقِيقُ الرَّاءِ', 'Ra berharakat kasrah dibaca tipis.', 'رِ', scan(ra('tarqiq')), '#8A7DC4', 'Suara ringan, ujung lidah di belakang gigi atas.'),
])
bab('mad', 'Mad (bacaan panjang)', 'الْمَدُّ', 'Panjang bacaan dihitung dengan harakat (ketukan).', [
    P('thabii', "Mad thabi'i", 'مَدٌّ طَبِيعِيٌّ', 'Huruf mad (ا و ي) sesudah harakat yang sesuai, tidak bertemu hamzah atau sukun. Panjang 2 harakat.', 'ـَا ـِي ـُو', scan(mad_thabii), '#6A55C2', 'Panjangkan tepat 2 ketukan, jangan kurang dan jangan lebih.', harakat='2'),
    P('wajib', 'Mad wajib muttashil', 'مَدٌّ وَاجِبٌ مُتَّصِلٌ', 'Huruf mad bertemu hamzah dalam satu kata. Panjang 4 atau 5 harakat.', 'mad + ء satu kata', scan(muttashil), '#9C1F2E', 'Tanda ٓ di atas huruf mad: panjangkan 4–5 ketukan.', harakat='4-5'),
    P('jaiz', 'Mad jaiz munfashil', 'مَدٌّ جَائِزٌ مُنْفَصِلٌ', 'Huruf mad di akhir kata bertemu hamzah di awal kata berikutnya. Panjang 2, 4, atau 5 harakat.', 'mad + ء beda kata', scan(munfashil), '#C0392B', 'Pilih satu panjang dan konsisten sepanjang bacaan.', harakat='2-5'),
    P('aridh', 'Mad aridh lissukun', 'مَدٌّ عَارِضٌ لِلسُّكُونِ', 'Huruf mad sebelum huruf terakhir yang diwaqafkan. Panjang 2, 4, atau 6 harakat.', 'akhir ayat', scan(aridh), '#6A55C2', 'Biasanya terjadi di akhir ayat saat berhenti, misalnya ٱلۡعَٰلَمِينَ.', harakat='2-6'),
    P('iwadh', 'Mad iwadh', 'مَدُّ الْعِوَضِ', 'Tanwin fathah di akhir kata yang diwaqafkan dibaca fathah panjang 2 harakat.', 'ـًا saat waqaf', scan(iwadh), '#6A55C2', 'Saat berhenti, tanwin "an" menjadi "aa".', harakat='2'),
    P('shilah', 'Mad shilah', 'مَدُّ الصِّلَةِ', 'Ha dhamir (هُۥ هِۦ) di antara dua huruf berharakat dibaca panjang. Sughra 2 harakat; kubra 4–5 harakat bila sesudahnya hamzah.', 'هُۥ هِۦ', scan(shilah(False), 5) + scan(shilah(True), 4), '#6A55C2', 'Lihat tanda waw atau ya kecil sesudah ha.', harakat='2 / 4-5'),
    P('lazim', 'Mad lazim', 'مَدٌّ لَازِمٌ', 'Huruf mad bertemu huruf bertasydid atau sukun asli. Panjang 6 harakat.', 'mad + ّ', from_qc('madLazim', 6) + scan(lazim_harfi, 3), '#7A1F2B', 'Panjangkan penuh 6 ketukan, contoh ٱلضَّآلِّينَ.', harakat='6'),
    P('badal', 'Mad badal', 'مَدُّ الْبَدَلِ', 'Hamzah bertemu huruf mad dalam satu kata, contoh ءَامَنُوا. Panjang 2 harakat.', 'ءَا ءُو ءِي', scan(badal), '#6A55C2', 'Baca seperti mad thabi\'i, 2 ketukan.', harakat='2'),
    P('lin', 'Mad lin', 'مَدُّ اللِّينِ', 'Waw atau ya sukun sesudah fathah sebelum huruf yang diwaqafkan. Panjang 2, 4, atau 6 harakat.', 'ـَوْ ـَيْ', scan(lin), '#6A55C2', 'Contoh terkenal: قُرَيۡشٍ dan خَوۡفٍۭ saat berhenti.', harakat='2-6'),
])
bab('idghamlain', 'Pertemuan dua huruf', 'الْإِدْغَامُ', 'Idgham karena huruf yang sama, semakhraj, atau berdekatan.', [
    P('mutamatsilain', 'Idgham mutamatsilain', 'إِدْغَامٌ مُتَمَاثِلَيْنِ', 'Dua huruf yang sama bertemu, yang pertama mati: dibaca menyatu.', 'contoh: دْ + د', scan(mutamatsil, 6), '#8B8B8B', 'Huruf pertama tidak dibaca terpisah.'),
    P('mutajanisain', 'Idgham mutajanisain', 'إِدْغَامٌ مُتَجَانِسَيْنِ', 'Dua huruf yang makhrajnya sama tetapi sifatnya berbeda, contoh ت + ط, د + ت.', 'ت ط د ث ذ ظ ب م', from_qc('idghamMutajanis'), '#8B8B8B', 'Masukkan huruf pertama ke huruf kedua.'),
    P('mutaqaribain', 'Idgham mutaqaribain', 'إِدْغَامٌ مُتَقَارِبَيْنِ', 'Dua huruf yang makhraj dan sifatnya berdekatan, contoh ل + ر, ق + ك.', 'ل ر ق ك', from_qc('idghamMutaqarib'), '#8B8B8B', 'Contoh terkenal: أَلَمۡ نَخۡلُقكُّم.'),
])
bab('waqaf', 'Waqaf (tanda berhenti)', 'الْوَقْفُ', 'Arti tanda kecil di atas ayat.', [
    P('waqaflazim', 'Waqaf lazim (مـ)', 'وَقْفٌ لَازِمٌ', 'Tanda ۘ: harus berhenti, karena bila disambung maknanya bisa keliru.', 'ۘ', scan(waqaf('ۘ'), 4), '#7A1F2B', 'Berhenti, lalu lanjut dari kata sesudahnya.'),
    P('waqafula', 'Lebih utama berhenti (قلى)', 'الْوَقْفُ أَوْلَى', 'Tanda ۗ: boleh terus, tetapi berhenti lebih utama.', 'ۗ', scan(waqaf('ۗ'), 5), '#2F6FB0', 'Kalau napas cukup, tetap lebih baik berhenti di sini.'),
    P('washlula', 'Lebih utama terus (صلى)', 'الْوَصْلُ أَوْلَى', 'Tanda ۖ: boleh berhenti, tetapi menyambung lebih utama.', 'ۖ', scan(waqaf('ۖ'), 5), '#3F5F45', 'Sambung bacaan bila napas cukup.'),
    P('jaizwaqaf', 'Boleh berhenti atau terus (ج)', 'الْوَقْفُ الْجَائِزُ', 'Tanda ۚ: berhenti atau terus sama baiknya.', 'ۚ', scan(waqaf('ۚ'), 5), '#6B6480', 'Pilih sesuai napasmu.'),
    P('muanaqah', "Waqaf mu'anaqah (∴ ∴)", 'وَقْفُ الْمُعَانَقَةِ', 'Tanda ۛ muncul dua kali berdekatan: berhenti di salah satunya saja.', 'ۛ … ۛ', scan(waqaf('ۛ'), 4), '#A0522D', 'Contoh terkenal di Al-Baqarah ayat 2.'),
])

# ---------- makhraj ----------
AREA = [
    ['jauf', 'Al-Jauf', 'الْجَوْفُ', 'rongga mulut', 'Rongga mulut dan tenggorokan. Tempat keluarnya huruf mad: alif, waw, dan ya yang dipanjangkan.'],
    ['halq', 'Al-Halq', 'الْحَلْقُ', 'tenggorokan', 'Tenggorokan, dibagi tiga: pangkal (paling dalam), tengah, dan ujung (dekat mulut).'],
    ['lisan', 'Al-Lisan', 'اللِّسَانُ', 'lidah', 'Lidah adalah makhraj terbanyak: 10 tempat untuk 18 huruf.'],
    ['syafatain', 'Asy-Syafatain', 'الشَّفَتَانِ', 'dua bibir', 'Dua bibir, untuk huruf ف و ب م.'],
    ['khaisyum', 'Al-Khaisyum', 'الْخَيْشُومُ', 'pangkal hidung', 'Rongga hidung. Tempat keluarnya ghunnah (dengung) pada nun dan mim.'],
]
M = [
    # id, area, nama, arab, huruf, keterangan, titik [x, y] pada gambar, contoh kata
    ['jauf', 'jauf', 'Al-Jauf', 'الْجَوْفُ', 'ا و ي', 'Huruf mad keluar dari rongga mulut, berhenti seiring habisnya suara.', [150, 150], ['قَالَ', 'قِيلَ', 'يَقُولُ']],
    ['aqshahalq', 'halq', 'Aqshal halq', 'أَقْصَى الْحَلْقِ', 'ء ه', 'Pangkal tenggorokan, bagian paling dalam dekat dada.', [228, 262], ['أَحَدٌ', 'هُوَ']],
    ['wasathalq', 'halq', 'Wasathul halq', 'وَسَطُ الْحَلْقِ', 'ع ح', 'Tenggorokan bagian tengah.', [226, 222], ['عَلِيمٌ', 'حَكِيمٌ']],
    ['adnahalq', 'halq', 'Adnal halq', 'أَدْنَى الْحَلْقِ', 'غ خ', 'Ujung tenggorokan, paling dekat ke mulut.', [222, 182], ['غَفُورٌ', 'خَلَقَ']],
    ['aqshalisan', 'lisan', 'Aqshal lisan', 'أَقْصَى اللِّسَانِ', 'ق', 'Pangkal lidah paling dalam bertemu langit-langit lunak.', [196, 140], ['قُلْ', 'رِزْقًا']],
    ['aqshalisan2', 'lisan', 'Pangkal lidah (sedikit ke depan)', 'أَقْصَى اللِّسَانِ', 'ك', 'Pangkal lidah sedikit lebih ke depan dari makhraj qaf, bertemu langit-langit keras.', [180, 134], ['كَانَ', 'رَبِّكَ']],
    ['wasathlisan', 'lisan', 'Wasathul lisan', 'وَسَطُ اللِّسَانِ', 'ج ش ي', 'Tengah lidah bertemu langit-langit atas.', [140, 128], ['جَنَّةٌ', 'شَيْءٌ']],
    ['hafahlisan', 'lisan', 'Tepi lidah', 'حَافَّةُ اللِّسَانِ', 'ض', 'Tepi lidah bertemu gigi geraham atas, boleh kiri atau kanan.', [158, 142], ['ٱلضَّآلِّينَ', 'أَرْضٌ']],
    ['lam', 'lisan', 'Ujung tepi lidah', 'أَدْنَى حَافَّةِ اللِّسَانِ', 'ل', 'Ujung tepi lidah sampai ujung lidah, bertemu gusi gigi depan atas.', [104, 128], ['لَهُ', 'قُلْ']],
    ['nun', 'lisan', 'Ujung lidah (nun)', 'طَرَفُ اللِّسَانِ', 'ن', 'Ujung lidah sedikit di bawah makhraj lam, bertemu gusi atas.', [98, 130], ['نَارٌ', 'مِنْ']],
    ['ra', 'lisan', 'Ujung lidah (ra)', 'طَرَفُ اللِّسَانِ', 'ر', 'Ujung lidah dengan sedikit punggungnya, dekat makhraj nun.', [102, 134], ['رَبِّ', 'ٱلرَّحۡمَٰنِ']],
    ['nithiyah', 'lisan', 'Ujung lidah + pangkal gigi seri atas', 'النِّطْعِيَّةُ', 'ط د ت', 'Ujung lidah bertemu pangkal gigi seri atas.', [88, 132], ['طَعَامِ', 'دِينٌ', 'تَوَّابٌ']],
    ['asaliyah', 'lisan', 'Ujung lidah + gigi seri bawah', 'الْأَسَلِيَّةُ', 'ص ز س', 'Ujung lidah di dekat gigi seri bawah; suara mendesis keluar di antara gigi.', [80, 160], ['صَبَرَ', 'زَكَّىٰهَا', 'سَلَٰمٌ']],
    ['litsawiyah', 'lisan', 'Ujung lidah + ujung gigi seri atas', 'اللِّثَوِيَّةُ', 'ظ ذ ث', 'Ujung lidah bertemu ujung gigi seri atas; lidah sedikit menjulur.', [76, 140], ['ظُلْمٌ', 'ذِكْرٌ', 'ثَوَابٌ']],
    ['fa', 'syafatain', 'Bibir bawah + gigi seri atas', 'بَطْنُ الشَّفَةِ السُّفْلَى', 'ف', 'Bagian dalam bibir bawah bertemu ujung gigi seri atas.', [62, 152], ['فِي', 'ٱلۡفَلَقِ']],
    ['syafatain', 'syafatain', 'Dua bibir', 'الشَّفَتَانِ', 'و ب م', 'Ba dan mim: kedua bibir rapat. Waw: kedua bibir membulat tidak rapat.', [56, 146], ['وَٱلۡعَصۡرِ', 'بِسۡمِ', 'مَلِكِ']],
    ['khaisyum', 'khaisyum', 'Al-Khaisyum', 'الْخَيْشُومُ', 'نّ مّ', 'Pangkal hidung. Dengung (ghunnah) keluar dari sini.', [110, 74], ['إِنَّ', 'ثُمَّ']],
]
# ---------- sifat huruf ----------
LET28 = 'ء ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي'.split()
def has(s, ch): return ch in s.replace(' ', '')
PAIR = [
    ['hams', 'Hams', 'الْهَمْسُ', 'Napas mengalir saat huruf diucapkan.', 'ف ح ث ه ش خ ص س ك ت', 'فَحَثَّهُ شَخْصٌ سَكَتَ',
     'jahr', 'Jahr', 'الْجَهْرُ', 'Napas tertahan, suara terdengar jelas.'],
    ['syiddah', 'Syiddah', 'الشِّدَّةُ', 'Suara tertahan sepenuhnya.', 'أ ج د ق ط ب ك ت', 'أَجِدْ قَطٍ بَكَتْ',
     'rakhawah', 'Rakhawah', 'الرَّخَاوَةُ', 'Suara mengalir.'],
    ['istila', "Isti'la", 'الِاسْتِعْلَاءُ', 'Pangkal lidah terangkat; huruf dibaca tebal.', 'خ ص ض غ ط ق ظ', 'خُصَّ ضَغْطٍ قِظْ',
     'istifal', 'Istifal', 'الِاسْتِفَالُ', 'Lidah turun; huruf dibaca tipis.'],
    ['ithbaq', 'Ithbaq', 'الْإِطْبَاقُ', 'Lidah menempel ke langit-langit.', 'ص ض ط ظ', 'ص ض ط ظ',
     'infitah', 'Infitah', 'الِانْفِتَاحُ', 'Lidah renggang dari langit-langit.'],
    ['idzlaq', 'Idzlaq', 'الْإِذْلَاقُ', 'Huruf yang ringan di ujung lidah atau bibir.', 'ف ر م ن ل ب', 'فِرَّ مِنْ لُبٍّ',
     'ishmat', 'Ishmat', 'الْإِصْمَاتُ', 'Huruf yang lebih berat diucapkan.'],
]
TAWASSUTH = 'ل ن ع م ر'
SINGLE = [
    ['shafir', 'Shafir', 'الصَّفِيرُ', 'Bunyi desis seperti siulan.', 'ص ز س'],
    ['qalqalah', 'Qalqalah', 'الْقَلْقَلَةُ', 'Memantul saat sukun.', 'ق ط ب ج د'],
    ['lin', 'Lin', 'اللِّينُ', 'Lunak: waw dan ya sukun sesudah fathah.', 'و ي'],
    ['inhiraf', 'Inhiraf', 'الِانْحِرَافُ', 'Bunyi condong ke makhraj lain.', 'ل ر'],
    ['takrir', 'Takrir', 'التَّكْرِيرُ', 'Lidah cenderung bergetar; jangan diulang berlebihan.', 'ر'],
    ['tafasysyi', 'Tafasysyi', 'التَّفَشِّي', 'Angin menyebar di dalam mulut.', 'ش'],
    ['istithalah', 'Istithalah', 'الِاسْتِطَالَةُ', 'Suara memanjang dari awal tepi lidah sampai ujungnya.', 'ض'],
]
def mk_of(ch):
    for m in M:
        if m[0] == 'jauf': continue
        if ch in m[4].replace('ّ', '').split() or (ch == 'ء' and m[0] == 'aqshahalq'): return m[0]
    return None
HURUF = []
for ch in LET28:
    s = []
    for p in PAIR:
        if p[0] == 'syiddah':
            s.append('syiddah' if (has(p[4], ch) or (ch == 'ء' and has(p[4], 'أ'))) else ('tawassuth' if has(TAWASSUTH, ch) else 'rakhawah'))
        else:
            s.append(p[0] if has(p[4], ch) else p[6])
    for x in SINGLE:
        if has(x[4], ch): s.append(x[0])
    HURUF.append([ch, mk_of(ch), s])

# nomor kata untuk audio per kata
for b in B:
    for p in b['p']:
        p['c'] = [c + [word_no(c[0], c[1], c[2])] for c in p['c']]

def bare(w): return re.sub('[^ء-ي]', '', re.sub('[ٱأإآ]', 'ا', w))
def find_word(w):
    t = bare(w)
    for n in ORDER:
        for a in range(1, surah[n]['count'] + 1):
            ws = words(n, a)
            for i, x in enumerate(ws):
                if bare(x) == t: return [x, n, a, i, word_no(n, a, i)]
    return [w]
for m in M: m[7] = [find_word(w) for w in m[7]]

out = {'bab': B, 'area': AREA, 'makhraj': M, 'pair': PAIR, 'tawassuth': TAWASSUTH, 'single': SINGLE, 'huruf': HURUF}
json.dump(out, open('www/data/kelas.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for b in B:
    for p in b['p']:
        print(b['id'], p['id'], len(p['c']), ' | '.join(words(c[0], c[1])[c[2]] + '(%d:%d)' % (c[0], c[1]) for c in p['c'][:4]))
