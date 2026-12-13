/* FaMa: penampil 3D makhraj huruf.
   Model kepala: BodyParts3D (c) The Database Center for Life Science (CC BY-SA 2.1 JP), lewat Z-Anatomy (CC BY-SA 4.0),
   diadaptasi oleh Makhraj Explorer (makhraj.app) dan dipotong separuh untuk FaMa. Model turunan ini berlisensi CC BY-SA 4.0.
   Penampilnya ditulis sendiri dengan WebGL 1 agar ringan di HP: kepala potong-samping, bisa diputar dan diperbesar,
   tempat makhraj menyala, dan aliran napas bergerak. */
(function () {
  'use strict';
  var SRC = 'vendor/kepala/fama-kepala.bin';
  var CREDIT = 'Model kepala 3D: BodyParts3D © DBCLS (CC BY-SA 2.1 JP) lewat Z-Anatomy (CC BY-SA 4.0), diadaptasi oleh Makhraj Explorer (makhraj.app) dan FaMa. Lisensi model: CC BY-SA 4.0.';

  /* warna tiap jaringan */
  var COL = {
    bone: [0.93, 0.89, 0.81], cartilage: [0.84, 0.89, 0.91], tooth: [0.99, 0.98, 0.95], gum: [0.91, 0.60, 0.64],
    velum: [0.88, 0.50, 0.56], tongue: [0.86, 0.45, 0.52], mucosa: [0.90, 0.57, 0.60], nose: [0.92, 0.64, 0.64],
    larynx: [0.78, 0.38, 0.45], throat: [0.80, 0.42, 0.48], muscle: [0.79, 0.40, 0.46], lips: [0.86, 0.47, 0.52]
  };
  var AREA = { jauf: [0.72, 0.53, 0.16], halq: [0.71, 0.28, 0.42], lisan: [0.42, 0.33, 0.76], syafatain: [0.25, 0.47, 0.30], khaisyum: [0.18, 0.48, 0.54] };

  /* Titik makhraj [y, z, x] pada model (x = 0 di garis tengah, nilai negatif ke samping), bagian yang ikut menyala, dan jalur napas. */
  var MK = {
    jauf: { p: [[1.85, 0.5, 0], [0.6, -2.35, 0], [-2.6, -2.6, 0]], g: ['tongue', 'velum', 'mucosa', 'throat'], r: 1.35, flow: 'mulut' },
    aqshahalq: { p: [[-4.7, -2.7, 0]], g: ['larynx', 'mucosa', 'cartilage', 'throat'], r: 0.95, flow: 'mulut' },
    wasathalq: { p: [[-2.9, -2.45, 0]], g: ['mucosa', 'cartilage', 'throat'], r: 0.95, flow: 'mulut' },
    adnahalq: { p: [[-0.9, -2.55, 0]], g: ['mucosa', 'throat', 'tongue', 'velum'], r: 0.95, flow: 'mulut' },
    aqshalisan: { p: [[1.5, -0.8, 0]], g: ['tongue', 'velum'], r: 1.0, flow: 'mulut' },
    aqshalisan2: { p: [[1.75, 0.1, 0]], g: ['tongue', 'velum'], r: 0.9, flow: 'mulut' },
    wasathlisan: { p: [[1.9, 2.2, 0]], g: ['tongue', 'bone', 'gum'], r: 0.9, flow: 'mulut' },
    hafahlisan: { p: [[1.0, 1.6, -1.4]], g: ['tongue', 'tooth', 'gum'], r: 0.95, flow: 'mulut' },
    lam: { p: [[1.35, 3.3, -0.6]], g: ['tongue', 'gum'], r: 0.7, flow: 'mulut' },
    nun: { p: [[1.3, 3.7, 0]], g: ['tongue', 'gum'], r: 0.55, flow: 'mulut' },
    ra: { p: [[1.45, 3.45, 0]], g: ['tongue', 'gum'], r: 0.55, flow: 'mulut' },
    nithiyah: { p: [[1.15, 4.05, 0]], g: ['tongue', 'gum', 'tooth'], r: 0.5, flow: 'mulut' },
    asaliyah: { p: [[0.35, 4.2, 0]], g: ['tongue', 'tooth'], r: 0.5, flow: 'mulut' },
    litsawiyah: { p: [[0.3, 4.8, 0]], g: ['tongue', 'tooth'], r: 0.5, flow: 'mulut' },
    fa: { p: [[0.1, 5.15, 0]], g: ['lips', 'tooth'], r: 0.55, flow: 'mulut' },
    syafatain: { p: [[0.2, 5.6, 0]], g: ['lips'], r: 0.75, flow: 'mulut' },
    khaisyum: { p: [[4.2, 3.0, 0], [3.7, 0.8, 0]], g: ['nose', 'mucosa'], r: 1.4, flow: 'hidung' }
  };
  /* jalur aliran napas [y, z] dari batang tenggorok, lewat rongga yang kosong */
  var FLOW = {
    mulut: [[-9.5, -3.4], [-6.6, -2.9], [-5.0, -2.6], [-3.0, -2.5], [-1.0, -2.45], [0.8, -2.1], [1.85, -1.0], [1.85, 1.0], [1.65, 3.0], [1.0, 4.25], [0.2, 5.0], [0.2, 6.8]],
    hidung: [[-9.5, -3.4], [-6.6, -2.9], [-5.0, -2.6], [-3.0, -2.5], [-1.0, -2.45], [1.0, -2.45], [3.0, -2.4], [4.1, -1.0], [4.2, 3.0], [3.4, 6.0], [2.9, 8.2]]
  };

  var DATA = null, LOADING = null;
  function load() {
    if (DATA) return Promise.resolve(DATA);
    if (LOADING) return LOADING;
    LOADING = fetch(SRC).then(function (r) { if (!r.ok) throw new Error('model'); return r.arrayBuffer(); }).then(function (buf) {
      var n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n;
      head.parts.forEach(function (p) {
        p.q = new Int16Array(buf, base + p.vo, p.nv * 3);
        p.i = new Uint16Array(buf, base + p.io, p.ni);
        p.n = normals(p.q, p.i);
      });
      DATA = head; return head;
    });
    LOADING.catch(function () { LOADING = null; });
    return LOADING;
  }
  function normals(q, I) {
    var N = new Float32Array(q.length), out = new Int8Array(q.length);
    for (var t = 0; t < I.length; t += 3) {
      var a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      var ux = q[c] - q[b], uy = q[c + 1] - q[b + 1], uz = q[c + 2] - q[b + 2], vx = q[a] - q[b], vy = q[a + 1] - q[b + 1], vz = q[a + 2] - q[b + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
    }
    for (var i = 0; i < N.length; i += 3) { var l = Math.sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]) || 1; out[i] = Math.round(N[i] / l * 127); out[i + 1] = Math.round(N[i + 1] / l * 127); out[i + 2] = Math.round(N[i + 2] / l * 127); }
    return out;
  }

  /* ---------- matriks kecil ---------- */
  function persp(f, asp, n, fa) { var t = 1 / Math.tan(f / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]; }
  function lookAt(e, c, u) {
    var z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cross(u, z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
  }
  function mul(a, b) { var o = new Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  var VS = 'attribute vec3 aQ;attribute vec3 aN;uniform mat4 uVP;uniform vec3 uO;uniform float uS;varying vec3 vP;varying vec3 vN;' +
    'void main(){vP=uO+aQ*uS;vN=aN/127.0;gl_Position=uVP*vec4(vP,1.0);}';
  var FS = 'precision mediump float;varying vec3 vP;varying vec3 vN;uniform vec3 uC;uniform vec3 uE;uniform vec3 uHP[3];uniform float uHR;uniform float uHon;uniform vec3 uHC;uniform float uPulse;uniform float uLat;' +
    'float dd(vec3 h){vec3 q=vP-h;return uLat>0.5?length(q):length(q.yz)+max(0.0,-vP.x-2.2)*0.6;}' +
    'void main(){if(vP.x>0.0)discard;vec3 c=uC;' +
    'float d=min(dd(uHP[0]),min(dd(uHP[1]),dd(uHP[2])));float h=uHon*(1.0-smoothstep(uHR*0.35,uHR,d));' +
    'if(!gl_FrontFacing){vec3 s=c*0.86;gl_FragColor=vec4(mix(s,uHC,h*(0.75+0.2*uPulse)),1.0);return;}' +
    'vec3 n=normalize(vN);vec3 v=normalize(uE-vP);vec3 l1=normalize(vec3(0.6,0.8,0.5));vec3 l2=normalize(vec3(0.4,-0.2,-0.8));' +
    'float df=max(dot(n,l1),0.0)*0.62+max(dot(n,l2),0.0)*0.22+0.34;float sp=pow(max(dot(reflect(-l1,n),v),0.0),24.0)*0.18;float rim=pow(1.0-max(dot(n,v),0.0),3.0)*0.12;' +
    'vec3 o=c*df+vec3(sp+rim);o=mix(o,uHC*(0.8+0.3*df),h*(0.78+0.2*uPulse));gl_FragColor=vec4(o,1.0);}';
  var PVS = 'attribute vec4 aP;uniform mat4 uVP;uniform float uPx;varying float vA;void main(){gl_Position=uVP*vec4(aP.xyz,1.0);vA=aP.w;gl_PointSize=uPx*(0.55+0.45*aP.w)/gl_Position.w;}';
  var PFS = 'precision mediump float;varying float vA;uniform vec3 uFC;void main(){vec2 q=gl_PointCoord-0.5;float r=dot(q,q);if(r>0.25)discard;gl_FragColor=vec4(uFC,vA*(1.0-r*3.2));}';

  function sh(gl, t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
  function prog(gl, v, f) { var p = gl.createProgram(); gl.attachShader(p, sh(gl, gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl, gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }

  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HOME = { yaw: 0.3, pitch: 0.05, dist: 27, tx: 0, ty: -0.8, tz: 1.0 };

  /* mount(el): pasang penampil ke elemen; kembalikan {set, resize, reset, destroy} */
  function mount(el, opt) {
    opt = opt || {};
    var host = el; host.innerHTML = '<div class="k3v"></div>'; el = host.firstChild;
    el.innerHTML = '<canvas class="k3vc" role="img" aria-label="Kepala 3D potong samping"></canvas><div class="k3vlab" hidden><i></i><span><b class="ar"></b><small></small></span></div>' +
      '<div class="k3vmsg" role="status">Memuat model 3D…</div><button class="k3vreset" type="button" aria-label="Kembalikan tampilan" hidden><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>' +
      '<div class="k3vhint" aria-hidden="true">Geser untuk memutar · cubit untuk memperbesar</div>';
    var cv = el.querySelector('canvas'), lab = el.querySelector('.k3vlab'), msg = el.querySelector('.k3vmsg'), rbtn = el.querySelector('.k3vreset');
    var gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }) || cv.getContext('experimental-webgl');
    var api = { set: function () {}, resize: function () {}, reset: function () {}, destroy: function () { host.innerHTML = ''; } };
    if (!gl) { msg.textContent = 'HP ini belum bisa menampilkan 3D.'; return api; }
    var cam = { yaw: HOME.yaw, pitch: HOME.pitch, dist: HOME.dist, tx: HOME.tx, ty: HOME.ty, tz: HOME.tz }, goal = null;
    var cur = null, label = null, P, PP, parts = [], flowBuf, flowN = 70, flowPath = null, flowLen = 0, t0 = performance.now(), raf = 0, alive = true, ready = false, visible = true, hl = 0;
    var drag = null, pinch = null, moved = false;
    try { P = prog(gl, VS, FS); PP = prog(gl, PVS, PFS); } catch (e) { msg.textContent = 'HP ini belum bisa menampilkan 3D.'; return api; }
    var L = { q: gl.getAttribLocation(P, 'aQ'), n: gl.getAttribLocation(P, 'aN'), vp: gl.getUniformLocation(P, 'uVP'), o: gl.getUniformLocation(P, 'uO'), s: gl.getUniformLocation(P, 'uS'), c: gl.getUniformLocation(P, 'uC'), e: gl.getUniformLocation(P, 'uE'),
      hp: gl.getUniformLocation(P, 'uHP'), hr: gl.getUniformLocation(P, 'uHR'), hon: gl.getUniformLocation(P, 'uHon'), lat: gl.getUniformLocation(P, 'uLat'), hc: gl.getUniformLocation(P, 'uHC'), pu: gl.getUniformLocation(P, 'uPulse') };
    var LP = { p: gl.getAttribLocation(PP, 'aP'), vp: gl.getUniformLocation(PP, 'uVP'), px: gl.getUniformLocation(PP, 'uPx'), fc: gl.getUniformLocation(PP, 'uFC') };
    flowBuf = gl.createBuffer(); var flowArr = new Float32Array(flowN * 4);

    load().then(function (d) {
      if (!alive) return;
      d.parts.forEach(function (p) {
        var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, p.q, gl.STATIC_DRAW);
        var nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, p.n, gl.STATIC_DRAW);
        var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, p.i, gl.STATIC_DRAW);
        parts.push({ vb: vb, nb: nb, ib: ib, ni: p.ni, g: p.group, c: COL[p.group] || [0.85, 0.6, 0.6] });
      });
      ready = true; msg.hidden = true; rbtn.hidden = false; resize(); if (cur) apply(cur, label); loop();
    }).catch(function () { msg.textContent = 'Model 3D belum bisa dimuat. Coba buka lagi halaman ini.'; });

    function resize() {
      var r = el.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
      kick();
    }
    function eye() { var cp = Math.cos(cam.pitch); return [cam.tx + cam.dist * cp * Math.cos(cam.yaw), cam.ty + cam.dist * Math.sin(cam.pitch), cam.tz + cam.dist * cp * Math.sin(cam.yaw)]; }
    function vpm() { var e = eye(); return { m: mul(persp(0.62, cv.width / cv.height, 1, 80), lookAt(e, [cam.tx, cam.ty, cam.tz], [0, 1, 0])), e: e }; }
    function path(name) {
      var pts = FLOW[name].map(function (p) { return [0.06, p[0], p[1]]; }), seg = [], tot = 0;
      for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], l = Math.sqrt(dot([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]])); seg.push([a, b, tot, l]); tot += l; }
      flowPath = seg; flowLen = tot;
    }
    function at(s) { for (var i = 0; i < flowPath.length; i++) { var g = flowPath[i]; if (s <= g[2] + g[3] || i === flowPath.length - 1) { var f = Math.min(1, (s - g[2]) / g[3]); return [g[0][0] + (g[1][0] - g[0][0]) * f, g[0][1] + (g[1][1] - g[0][1]) * f, g[0][2] + (g[1][2] - g[0][2]) * f]; } } return [0, 0, 0]; }
    function apply(id, lb) {
      var m = MK[id]; if (!m) return;
      cur = id; label = lb; hl = 0; path(m.flow);
      if (!ready) return;
      var pts = m.p.map(function (p) { return [p[2] || 0, p[0], p[1]]; }); while (pts.length < 3) pts.push(pts[0]);
      api._pts = pts; api._m = m;
      var c = pts[0];
      goal = { yaw: m.p[0][2] ? 0.62 : HOME.yaw, pitch: HOME.pitch, dist: id === 'jauf' ? 26 : id === 'aqshahalq' || id === 'khaisyum' ? 24 : 22, tx: c[0] * 0.3, ty: c[1] * 0.45 + HOME.ty * 0.55, tz: c[2] * 0.45 + HOME.tz * 0.55 };
      kick();
    }
    function frame(now) {
      raf = 0; if (!alive || !ready) return;
      if (goal) { var k = RM ? 1 : 0.12, done = true; ['yaw', 'pitch', 'dist', 'tx', 'ty', 'tz'].forEach(function (key) { var dv = goal[key] - cam[key]; if (Math.abs(dv) > 0.002) done = false; cam[key] += dv * k; }); if (done) goal = null; }
      if (hl < 1) hl = Math.min(1, hl + (RM ? 1 : 0.06));
      var t = (now - t0) / 1000, pulse = RM ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.2);
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
      var V = vpm(), m = api._m, pts = api._pts || [[0, -99, 0], [0, -99, 0], [0, -99, 0]];
      gl.useProgram(P); gl.uniformMatrix4fv(L.vp, false, V.m); gl.uniform3fv(L.o, DATA.o); gl.uniform1f(L.s, DATA.step); gl.uniform3fv(L.e, V.e);
      gl.uniform3fv(L.hp, [].concat(pts[0], pts[1], pts[2])); gl.uniform1f(L.hr, m ? m.r : 1); gl.uniform1f(L.lat, m && m.p[0][2] ? 1 : 0); gl.uniform1f(L.pu, pulse);
      var hc = m ? AREA[areaOf(cur)] : [0, 0, 0]; gl.uniform3fv(L.hc, hc);
      gl.enableVertexAttribArray(L.q); gl.enableVertexAttribArray(L.n);
      parts.forEach(function (p) {
        gl.bindBuffer(gl.ARRAY_BUFFER, p.vb); gl.vertexAttribPointer(L.q, 3, gl.SHORT, false, 6, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, p.nb); gl.vertexAttribPointer(L.n, 3, gl.BYTE, false, 3, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, p.ib);
        gl.uniform3fv(L.c, p.c); gl.uniform1f(L.hon, m && m.g.indexOf(p.g) >= 0 ? hl : 0);
        gl.drawElements(gl.TRIANGLES, p.ni, gl.UNSIGNED_SHORT, 0);
      });
      gl.disableVertexAttribArray(L.n);
      /* aliran napas */
      if (flowPath) {
        for (var i = 0; i < flowN; i++) {
          var s = ((i / flowN) + (RM ? 0 : t * 0.16)) % 1, p = at(s * flowLen), fade = Math.min(1, s * 6, (1 - s) * 5);
          flowArr[i * 4] = p[0]; flowArr[i * 4 + 1] = p[1]; flowArr[i * 4 + 2] = p[2]; flowArr[i * 4 + 3] = 0.85 * fade;
        }
        gl.useProgram(PP); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        gl.bindBuffer(gl.ARRAY_BUFFER, flowBuf); gl.bufferData(gl.ARRAY_BUFFER, flowArr, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(LP.p); gl.vertexAttribPointer(LP.p, 4, gl.FLOAT, false, 16, 0);
        gl.uniformMatrix4fv(LP.vp, false, V.m); gl.uniform1f(LP.px, cv.height * 0.33); gl.uniform3fv(LP.fc, cur === 'khaisyum' ? [0.18, 0.62, 0.70] : [0.24, 0.66, 0.78]);
        gl.drawArrays(gl.POINTS, 0, flowN); gl.depthMask(true); gl.disableVertexAttribArray(LP.p);
      }
      /* penanda titik makhraj: lingkaran berdenyut, selalu terlihat */
      if (m) {
        var uniq = m.p.length, mk = new Float32Array(uniq * 8);
        for (var j = 0; j < uniq; j++) { var q2 = pts[j]; mk.set([q2[0] + 0.1, q2[1], q2[2], 0.35 * hl, q2[0] + 0.12, q2[1], q2[2], 0.95 * hl], j * 8); }
        gl.useProgram(PP); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
        gl.bindBuffer(gl.ARRAY_BUFFER, flowBuf); gl.enableVertexAttribArray(LP.p); gl.uniformMatrix4fv(LP.vp, false, V.m); gl.uniform3fv(LP.fc, hc);
        for (var j2 = 0; j2 < uniq; j2++) {
          gl.bufferData(gl.ARRAY_BUFFER, mk.subarray(j2 * 8, j2 * 8 + 4), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(LP.p, 4, gl.FLOAT, false, 16, 0);
          gl.uniform1f(LP.px, cv.height * (1.6 + 1.2 * pulse) * m.r); gl.drawArrays(gl.POINTS, 0, 1);
          gl.bufferData(gl.ARRAY_BUFFER, mk.subarray(j2 * 8 + 4, j2 * 8 + 8), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(LP.p, 4, gl.FLOAT, false, 16, 0);
          gl.uniform1f(LP.px, cv.height * 0.55); gl.drawArrays(gl.POINTS, 0, 1);
        }
        gl.disableVertexAttribArray(LP.p); gl.enable(gl.DEPTH_TEST);
      }
      /* label makhraj */
      if (label && pts) {
        var c = pts[0], v = V.m, x = v[0] * c[0] + v[4] * c[1] + v[8] * c[2] + v[12], y = v[1] * c[0] + v[5] * c[1] + v[9] * c[2] + v[13], w = v[3] * c[0] + v[7] * c[1] + v[11] * c[2] + v[15];
        var r = cv.getBoundingClientRect(), sx = (x / w * 0.5 + 0.5) * r.width, sy = (0.5 - y / w * 0.5) * r.height;
        lab.hidden = false; lab.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px)'; lab.classList.toggle('left', sx > r.width * 0.5);
        lab.style.setProperty('--hc', 'rgb(' + hc.map(function (z) { return Math.round(z * 255); }).join(',') + ')');
      }
      if (!RM || goal || hl < 1) kick();
    }
    function kick() { if (!raf && alive && visible) raf = requestAnimationFrame(frame); }
    function loop() { kick(); }
    function areaOf(id) { return id === 'jauf' ? 'jauf' : /halq/.test(id) ? 'halq' : id === 'fa' || id === 'syafatain' ? 'syafatain' : id === 'khaisyum' ? 'khaisyum' : 'lisan'; }

    /* sentuhan: geser untuk memutar, cubit atau roda untuk memperbesar, ketuk dua kali untuk kembali */
    function clamp() { cam.yaw = Math.max(-1.15, Math.min(1.25, cam.yaw)); cam.pitch = Math.max(-0.7, Math.min(0.8, cam.pitch)); cam.dist = Math.max(9, Math.min(34, cam.dist)); }
    cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); goal = null; moved = false; drag = drag || {}; drag[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(drag); if (ids.length === 2) { var a = drag[ids[0]], b = drag[ids[1]]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    cv.addEventListener('pointermove', function (e) {
      if (!drag || !drag[e.pointerId]) return;
      var o = drag[e.pointerId], dx = e.clientX - o[0], dy = e.clientY - o[1]; drag[e.pointerId] = [e.clientX, e.clientY];
      var ids = Object.keys(drag);
      if (ids.length >= 2 && pinch) { var a = drag[ids[0]], b = drag[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); cam.dist *= pinch / d; pinch = d; }
      else { cam.yaw -= dx * 0.008; cam.pitch += dy * 0.006; }
      if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
      clamp(); kick(); el.classList.add('used');
    });
    function up(e) { if (drag) { delete drag[e.pointerId]; if (!Object.keys(drag).length) { drag = null; pinch = null; } } }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function (e) { e.preventDefault(); cam.dist *= e.deltaY > 0 ? 1.08 : 0.93; clamp(); kick(); }, { passive: false });
    cv.addEventListener('dblclick', function () { reset(); });
    rbtn.addEventListener('click', reset);
    function reset() { if (cur) { var c = cur; cur = null; apply(c, label); } else goal = Object.assign({}, HOME); kick(); }
    var ro = window.ResizeObserver ? new ResizeObserver(resize) : null; if (ro) ro.observe(el); else window.addEventListener('resize', resize);
    var io = window.IntersectionObserver ? new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) kick(); }) : null; if (io) io.observe(el);
    function vis() { visible = !document.hidden; if (visible) kick(); }
    document.addEventListener('visibilitychange', vis);
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); alive = false; msg.hidden = false; msg.textContent = 'Tampilan 3D terhenti. Buka lagi halaman ini.'; });

    api.set = function (id, lb) {
      label = lb || null;
      if (lb) { lab.querySelector('b').textContent = lb.ar || ''; lab.querySelector('small').textContent = lb.t || ''; } else lab.hidden = true;
      apply(id, lb);
    };
    api.resize = resize; api.reset = reset;
    api.destroy = function () { alive = false; if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (io) io.disconnect(); document.removeEventListener('visibilitychange', vis); var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); host.innerHTML = ''; };
    return api;
  }

  window.FaMaKepala = { mount: mount, load: load, CREDIT: CREDIT, has: function (id) { return !!MK[id]; } };
})();
