/* Waktu sholat (metode Kemenag RI: Subuh 20°, Isya 18°, Ashar Syafi'i,
   ihtiyath 2 menit) dan arah kiblat. Perhitungan astronomi standar. */
(function (global) {
  'use strict';
  var rad = Math.PI / 180, deg = 180 / Math.PI;
  function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }
  function sin(d) { return Math.sin(d * rad); } function cos(d) { return Math.cos(d * rad); } function tan(d) { return Math.tan(d * rad); }
  function asin(x) { return Math.asin(x) * deg; } function acos(x) { return Math.acos(Math.max(-1, Math.min(1, x))) * deg; }
  function atan2(y, x) { return Math.atan2(y, x) * deg; } function acot(x) { return Math.atan(1 / x) * deg; }

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function sun(jd) {
    var D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
    var L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * D;
    var RA = atan2(cos(e) * sin(L), cos(L)) / 15, eqt = q / 15 - fix(RA, 24);
    return { dec: asin(sin(e) * sin(L)), eqt: eqt };
  }

  /* Mengembalikan jam desimal (waktu lokal) untuk tanggal tertentu. */
  function times(date, lat, lng, tz) {
    var jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
    function mid(t) { return fix(12 - sun(jd + t / 24).eqt, 24); }
    function angleTime(angle, t, ccw) {
      var s = sun(jd + t / 24), noon = mid(t);
      var x = acos((-sin(angle) - sin(s.dec) * sin(lat)) / (cos(s.dec) * cos(lat))) / 15;
      return noon + (ccw ? -x : x);
    }
    function asrTime(t) {
      var s = sun(jd + t / 24), a = -acot(1 + tan(Math.abs(lat - s.dec)));
      return angleTime(a, t, false);
    }
    var base = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 18 }, r = {};
    for (var k = 0; k < 2; k++) {
      r.fajr = angleTime(20, base.fajr, true);
      r.sunrise = angleTime(0.833, base.sunrise, true);
      r.dhuha = angleTime(-4.5, base.sunrise, true);
      r.dhuhr = mid(base.dhuhr);
      r.asr = asrTime(base.asr);
      r.maghrib = angleTime(0.833, base.maghrib, false);
      r.isha = angleTime(18, base.isha, false);
      base = Object.assign({}, r);
    }
    var adj = tz - lng / 15, out = {};
    Object.keys(r).forEach(function (n) { out[n] = r[n] + adj; });
    out.fajr += 2 / 60; out.dhuhr += 3 / 60; out.asr += 2 / 60; out.maghrib += 2 / 60; out.isha += 2 / 60; out.sunrise -= 2 / 60; out.dhuha += 2 / 60;
    out.imsak = out.fajr - 10 / 60;
    return out;
  }
  function toDate(day, hours) {
    var d = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0, 0);
    return new Date(d.getTime() + Math.round(hours * 60) * 60000);
  }
  function hhmm(d) { return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  var NAMES = [['imsak', 'Imsak', false], ['fajr', 'Subuh', true], ['sunrise', 'Syuruk', false], ['dhuha', 'Dhuha', false], ['dhuhr', 'Dzuhur', true], ['asr', 'Ashar', true], ['maghrib', 'Maghrib', true], ['isha', 'Isya', true]];
  function forDay(day, lat, lng) {
    var tz = -day.getTimezoneOffset() / 60, t = times(day, lat, lng, tz);
    if (day.getDay() === 5) NAMES[4][1] = 'Jumat'; else NAMES[4][1] = 'Dzuhur';
    return NAMES.map(function (n) { var d = toDate(day, t[n[0]]); return { key: n[0], name: n[1], adzan: n[2], at: d, label: hhmm(d) }; });
  }
  function qibla(lat, lng) {
    var kl = 21.4225, kg = 39.8262, dl = kg - lng;
    return fix(atan2(sin(dl), cos(lat) * tan(kl) - sin(lat) * cos(dl)), 360);
  }
  global.FaMaSholat = { forDay: forDay, qibla: qibla, hhmm: hhmm };
})(typeof window !== 'undefined' ? window : globalThis);
