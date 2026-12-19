/* Pengenal suara: memakai jembatan Android (FaMaNative) di APK,
   atau webkitSpeechRecognition di Chrome. Otomatis menyambung lagi
   saat pengenal berhenti karena jeda, selama anak belum menekan jeda. */
(function (global) {
  'use strict';
  var LANG = 'ar-SA';
  var handlers = null, active = false, restartTimer = null, web = null, errRun = 0;

  function hasNative() { return !!(global.FaMaNative && global.FaMaNative.start); }
  function WebRec() { return global.SpeechRecognition || global.webkitSpeechRecognition; }

  function available() { return hasNative() || !!WebRec(); }

  function alts(p) {
    if (Array.isArray(p)) return p;
    p = String(p || '');
    if (p.charAt(0) === '[') { try { return JSON.parse(p); } catch (e) { /* teks biasa */ } }
    return [p];
  }
  function emit(type, a) {
    if (type === 'partial' && a && a.length && a[0]) errRun = 0;
    if (type === 'final') errRun = 0;
    if (handlers && handlers[type]) handlers[type](a);
  }

  function scheduleRestart() {
    clearTimeout(restartTimer);
    if (!active) { emit('end'); return; }
    restartTimer = setTimeout(function () { if (active) begin(); }, 250);
  }

  function begin() {
    if (hasNative()) { global.FaMaNative.start(LANG); return; }
    var R = WebRec();
    var me = new R(); web = me;
    me.lang = LANG; me.interimResults = true; me.continuous = true; me.maxAlternatives = 5;
    me.onresult = function (e) {
      if (me !== web) return;
      var interim = '';
      for (var i = e.resultIndex; i < e.results.length; i++) {
        var r = e.results[i], alts = [];
        for (var k = 0; k < r.length; k++) alts.push(r[k].transcript);
        if (r.isFinal) emit('final', alts); else interim += ' ' + r[0].transcript;
      }
      emit('partial', [interim.trim()]);
    };
    me.onerror = function (e) { if (me === web) handleError(e.error); };
    me.onend = function () { if (me === web) scheduleRestart(); };
    try { me.start(); } catch (err) { /* sudah berjalan */ }
  }

  function handleError(code) {
    var c = String(code);
    errRun++;
    if (errRun > 6) { active = false; errRun = 0; emit('error', 'lain'); return; }
    if (c === 'no-speech' || c === 'aborted' || c === '6' || c === '7' || c === '8' || c === '11') return; // jeda atau sibuk: sambung lagi
    var kind = (c === 'not-allowed' || c === 'service-not-allowed' || c === '9') ? 'izin'
      : (c === 'network' || c === '1' || c === '2') ? 'internet'
      : (c === 'language-not-supported' || c === '12' || c === '13') ? 'bahasa' : c === 'nosvc' ? 'layanan' : 'lain';
    if (kind !== 'lain') active = false;
    emit('error', kind);
  }

  function start(h) {
    handlers = h || {}; active = true; errRun = 0; begin();
  }
  function stop() {
    active = false; clearTimeout(restartTimer);
    if (hasNative()) global.FaMaNative.stop();
    else if (web) { var w = web; web = null; try { w.stop(); } catch (e) { /* abaikan */ } }
  }

  /* Dipanggil dari Java melalui evaluateJavascript. */
  function _native(type, payload) {
    if (type === 'partial') emit('partial', alts(payload));
    else if (type === 'final') { var f = alts(payload); if (f.length && f[0]) emit('final', f); scheduleRestart(); }
    else if (type === 'rms') emit('rms', +payload);
    else if (type === 'error') { handleError(payload); if (active) scheduleRestart(); else emit('end'); }
    else if (type === 'ready') emit('ready');
    else if (type === 'paused') { active = false; clearTimeout(restartTimer); emit('end'); }
  }

  global.FaMaSpeech = { available: available, start: start, stop: stop, isActive: function () { return active; }, _native: _native, native: hasNative };
})(window);
