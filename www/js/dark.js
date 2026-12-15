/* Mode gelap FaMa.
   Warna di app.css dan di gaya bawaan elemen dipetakan otomatis:
   latar terang menjadi gelap, teks gelap menjadi terang, hue tetap sama
   sehingga palet lavender, sage, dan rose tetap terasa. */
(function () {
  var FG = /^(color|fill|stroke|caret-color|text-decoration-color|-webkit-text-fill-color|--gk)$/;
  var VARS = '--lav:#3A2F5C;--lav2:#4A3D75;--tint:#2B2340;--pur:#7C68D6;--pur2:#B7A8F2;--ink:#ECE7F7;--ink2:#CFC6E6;--mute:#A79FBF;' +
    '--cream:#15111D;--white:#211B2C;--line:#3A3152;--sage:#5E7A5D;--sageT:#1E2A21;--sageD:#9CC7A3;' +
    '--rose:#7A4E55;--roseT:#35232A;--roseD:#E8AEB3;--gold:#CFAE62;--red:#F07A8A;--redT:#3D1E24;color-scheme:dark';

  function hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6;
    }
    return [h, s, l];
  }
  function rgb(h, s, l) {
    if (!s) { var v = Math.round(l * 255); return [v, v, v]; }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    function f(t) { t = t < 0 ? t + 1 : t > 1 ? t - 1 : t; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
    return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
  }
  /* kind: 'bg' latar/garis, 'fg' teks/ikon, 'auto' atribut svg (pastel sangat terang dianggap latar) */
  function mapRGB(r, g, b, kind) {
    var x = hsl(r, g, b), l = x[2];
    if (kind === 'auto') kind = l > 0.85 && l < 0.99 ? 'bg' : 'fg';
    if (kind === 'bg') { if (l <= 0.5) return null; x[2] = 0.10 + (1 - l) * 0.5; x[1] *= 0.55; }
    else { if (l >= 0.62) return null; x[2] = 0.93 - l * 0.45; x[1] *= 0.85; }
    return rgb(x[0], x[1], x[2]);
  }
  function hex(c) { return '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); }
  function mapVal(v, kind) {
    if (!v || v.indexOf('var(') === 0 && v.indexOf('#') < 0 && v.indexOf('rgb') < 0) return v;
    return v.replace(/#([0-9a-f]{3,8})\b|rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[,/]\s*([\d.]+%?))?\s*\)/gi, function (m, hx, r, g, b, a) {
      var c, al = null;
      if (hx) {
        if (hx.length === 3 || hx.length === 4) hx = hx.split('').map(function (z) { return z + z; }).join('');
        if (hx.length !== 6 && hx.length !== 8) return m;
        c = [parseInt(hx.slice(0, 2), 16), parseInt(hx.slice(2, 4), 16), parseInt(hx.slice(4, 6), 16)];
        if (hx.length === 8) al = parseInt(hx.slice(6), 16) / 255;
      } else { c = [+r, +g, +b]; if (a != null) al = /%$/.test(a) ? parseFloat(a) / 100 : +a; }
      var o = mapRGB(c[0], c[1], c[2], kind);
      if (!o) return m;
      return al == null ? hex(o) : 'rgba(' + o.join(',') + ',' + al + ')';
    });
  }
  var hasColor = /#[0-9a-f]{3,8}\b|rgba?\(/i;

  /* lembar gaya gelap dibuat dari aturan app.css */
  function buildSheet() {
    var out = [];
    function walk(rules, wrap) {
      for (var i = 0; i < rules.length; i++) {
        var r = rules[i];
        if (r.type === 4) { var inner = []; walkInto(r.cssRules, inner); if (inner.length) out.push('@media ' + r.media.mediaText + '{' + inner.join('') + '}'); continue; }
        if (r.type !== 1) continue;
        var decl = ruleDecl(r); if (decl) out.push(sel(r.selectorText) + '{' + decl + '}');
      }
    }
    function walkInto(rules, arr) {
      for (var i = 0; i < rules.length; i++) { var r = rules[i]; if (r.type !== 1) continue; var d = ruleDecl(r); if (d) arr.push(sel(r.selectorText) + '{' + d + '}'); }
    }
    function ruleDecl(r) {
      if (/^\s*:root\s*$/.test(r.selectorText)) return '';
      var s = r.style, d = '';
      for (var j = 0; j < s.length; j++) {
        var p = s[j], v = s.getPropertyValue(p);
        if (!hasColor.test(v)) continue;
        var nv = mapVal(v, FG.test(p) ? 'fg' : 'bg');
        if (nv !== v) d += p + ':' + nv + (s.getPropertyPriority(p) ? ' !important' : '') + ';';
      }
      return d;
    }
    function sel(t) {
      return t.split(',').map(function (x) {
        x = x.trim();
        /* :where() tidak menambah spesifisitas, jadi aturan keadaan (dipilih, ditekan) tetap menang */
        if (/^html\b/.test(x)) return x.replace(/^html/, ':where(html.dark)');
        return ':where(html.dark) ' + x;
      }).join(',');
    }
    for (var k = 0; k < document.styleSheets.length; k++) {
      var sh = document.styleSheets[k];
      if (!sh.href || !/app\.css/.test(sh.href)) continue;
      try { walk(sh.cssRules); } catch (e) { /* lembar gaya lain tidak bisa dibaca */ }
    }
    return 'html.dark{' + VARS + '}' + out.join('\n') +
      /* kartu dan permukaan putih yang memakai var tetap mengikuti variabel */
      '\nhtml.dark .nbar{background:rgba(33,27,44,.74);border-color:rgba(255,255,255,.08);box-shadow:0 10px 28px rgba(0,0,0,.45)}html.lite.dark .nbar{background:#211B2C}html.dark .nfab{box-shadow:0 10px 24px rgba(0,0,0,.4)}' +
      '\nhtml.dark .player,html.dark .pager,html.dark .exitp{--cream:#ECE7F7;--ink:#2B2340;background:#2B2340;color:#ECE7F7;box-shadow:0 0 0 1px #3A3152}' +
      '\nhtml.dark .rkpage{background:#221C36;box-shadow:0 0 0 1px #3A3157}html.dark .rkhd{color:#B9A8E3}html.dark .rkband{background:linear-gradient(90deg,#4E7353,#3F5F45)}html.dark .rkjuz button[aria-selected="true"]{color:#15111D}' +
      '\nhtml.dark .pager .iconbtn,html.dark .player .iconbtn{background:rgba(255,255,255,.1)}' +
      '\nhtml.dark .mpage.plain.night{background:#221C36;box-shadow:0 0 0 1px #3A3157}html.dark .mpage.plain.night .mhd{border-bottom-color:#3A3157;color:#B9A8E3}' +
      '\nhtml.dark ::placeholder{color:#8E86A6}';
  }

  /* gaya bawaan elemen (style="...") dan warna ikon svg */
  function fixEl(el) {
    if (el.nodeType !== 1 || el.closest('.pic,[data-nodark],.nav,.pager,.player,.toast,.exitp')) return;
    var s = el.style;
    if (s && s.length && hasColor.test(el.getAttribute('style') || '')) {
      if (el.__lightStyle == null) el.__lightStyle = el.getAttribute('style');
      for (var j = 0; j < s.length; j++) {
        var p = s[j], v = s.getPropertyValue(p);
        if (!hasColor.test(v)) continue;
        var nv = mapVal(v, FG.test(p) ? 'fg' : 'bg');
        if (nv !== v) s.setProperty(p, nv, s.getPropertyPriority(p));
      }
    }
    if (el instanceof SVGElement) {
      ['stroke', 'fill', 'stop-color'].forEach(function (a) {
        var v = el.getAttribute(a);
        if (v && hasColor.test(v)) { var nv = mapVal(v, 'auto'); if (nv !== v) { el.__lightAttr = el.__lightAttr || {}; if (!(a in el.__lightAttr)) el.__lightAttr[a] = v; el.setAttribute(a, nv); } }
      });
    }
  }
  function fixTree(root) {
    if (root.nodeType !== 1) return;
    fixEl(root);
    var all = root.querySelectorAll('[style],svg,svg *');
    for (var i = 0; i < all.length; i++) fixEl(all[i]);
  }

  var obs = null, styleEl = null, mode = 'light', mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function isDark() { return mode === 'dark' || (mode === 'auto' && mq && mq.matches); }
  function apply() {
    var on = isDark(), html = document.documentElement;
    html.classList.toggle('dark', on);
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = on ? '#15111D' : '#CBBDEB';
    try { if (window.FaMaNative && window.FaMaNative.setTheme) window.FaMaNative.setTheme(on ? 'dark' : 'light'); } catch (e) { /* abaikan */ }
    if (on) {
      if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'darkcss'; styleEl.textContent = buildSheet(); document.head.appendChild(styleEl); }
      fixTree(document.body);
      if (!obs) {
        obs = new MutationObserver(function (ms) {
          ms.forEach(function (m) {
            if (m.type === 'attributes') fixEl(m.target);
            else for (var i = 0; i < m.addedNodes.length; i++) fixTree(m.addedNodes[i]);
          });
        });
        obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
      }
    } else {
      if (obs) { obs.disconnect(); obs = null; }
      /* kembali ke terang: pulihkan warna asli di tempat, tanpa menggambar ulang layar */
      var all = document.querySelectorAll('[style],svg,svg *');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el.__lightStyle != null) {
          var tmp = document.createElement('div'); tmp.setAttribute('style', el.__lightStyle);
          for (var j = 0; j < tmp.style.length; j++) { var pp = tmp.style[j], v = tmp.style.getPropertyValue(pp); if (hasColor.test(v)) el.style.setProperty(pp, v, tmp.style.getPropertyPriority(pp)); }
          el.__lightStyle = null;
        }
        if (el.__lightAttr) { for (var a in el.__lightAttr) el.setAttribute(a, el.__lightAttr[a]); el.__lightAttr = null; }
      }
    }
  }
  window.FaMaTheme = {
    set: function (m) { mode = m || 'light'; apply(); },
    dark: isDark,
    mapVal: mapVal
  };
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (mode === 'auto') apply(); });
  /* pasang sedini mungkin supaya tidak berkedip terang */
  try { var st = JSON.parse(localStorage.getItem('fama.v1') || '{}'); mode = st.theme || 'light'; } catch (e) { /* abaikan */ }
  if (document.body) apply(); else document.addEventListener('DOMContentLoaded', apply);
})();
