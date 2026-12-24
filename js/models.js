/* Models for the money room: coins, gold bar, jar, the postman's cap and bag, and the tools they are made with (cats: cats3d.js).
   Bodies are sculpted, not stacked from balls: each one is a distance function (blobs melted together, bits carved out) turned into a smooth mesh
   once at start-up (net), with its colours painted per point. Same joints and names as the old models, so the animations keep working. */
(function (G) {
  'use strict';
  var Ga = G.Gaji, T = G.THREE, X = {}; if (!T) return; Ga.Models = X;
  var V3 = T.Vector3, PI = Math.PI, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function lin(h) { return new T.Color(h).convertSRGBToLinear(); }
  function rgb(h) { var c = lin(h); return [c.r, c.g, c.b]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function noise(x, y, z) { var n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5; return n - Math.floor(n); }

  /* ---------- sculpting ---------- */
  function smin(a, b, k) { var h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }
  function smax(a, b, k) { return -smin(-a, -b, k); }
  function ell(x, y, z, cx, cy, cz, rx, ry, rz) { x -= cx; y -= cy; z -= cz; var a = x / rx, b = y / ry, c = z / rz, k0 = sqrt(a * a + b * b + c * c); a /= rx; b /= ry; c /= rz; var k1 = sqrt(a * a + b * b + c * c); return k1 < 1e-6 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1; }
  function cap(x, y, z, a, b, r1, r2) { var px = x - a[0], py = y - a[1], pz = z - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); px -= bx * h; py -= by * h; pz -= bz * h; return sqrt(px * px + py * py + pz * pz) - (r1 + (r2 - r1) * h); }
  function rbox(x, y, z, cx, cy, cz, w, h, d, r) { x = abs(x - cx) - w + r; y = abs(y - cy) - h + r; z = abs(z - cz) - d + r; var a = max(x, 0), b = max(y, 0), c = max(z, 0); return sqrt(a * a + b * b + c * c) + min(max(x, y, z), 0) - r; }
  function poly(px, py, P) { var d = 1e9, s = 1, n = P.length; for (var i = 0, j = n - 1; i < n; j = i++) { var ex = P[j][0] - P[i][0], ey = P[j][1] - P[i][1], wx = px - P[i][0], wy = py - P[i][1], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), bx = wx - ex * t, by = wy - ey * t; d = min(d, bx * bx + by * by); var c1 = py >= P[i][1], c2 = py < P[j][1], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; } return s * sqrt(d); }
  /* front of a shape at (x, y): used to lay whiskers, mouths and buttons exactly on the surface */
  function front(f, x, y, z0) { var z = z0 || 1.4; for (var i = 0; i < 60; i++) { var d = f(x, y, z); if (d < 0.0008) break; z -= max(d * 0.7, 0.001); if (z < -2) break; } return z; }

  /* distance function → smooth mesh (surface nets) */
  /* X.low > 1: fewer, bigger faces, each with one flat colour. Small parts keep enough faces to stay readable. */
  function facets(g, paint) { var q = g.toNonIndexed(), p = q.attributes.position, i, k; q.deleteAttribute('normal'); q.computeVertexNormals(); if (paint) { var n = q.attributes.normal, c = new Float32Array(p.count * 3); for (i = 0; i < p.count; i += 3) { var z = paint((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, n.getX(i), n.getY(i), n.getZ(i)); for (k = 0; k < 3; k++) c.set(z, (i + k) * 3); } q.setAttribute('color', new T.BufferAttribute(c, 3)); } return q; }
  X.low = 1;
  function net(f, lo, hi, st, paint, uv) {
    if (X.low > 1) { var small = min(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); st *= clamp(small / (st * 7), 1, X.low); }
    var nx = Math.ceil((hi[0] - lo[0]) / st) + 1, ny = Math.ceil((hi[1] - lo[1]) / st) + 1, nz = Math.ceil((hi[2] - lo[2]) / st) + 1, v = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), sy = nx, sz = nx * ny, i, j, k, B = 4, skip = B * st * 0.87 * 1.7;
    for (k = 0; k < nz; k += B) for (j = 0; j < ny; j += B) for (i = 0; i < nx; i += B) {
      var c = f(lo[0] + (i + 1.5) * st, lo[1] + (j + 1.5) * st, lo[2] + (k + 1.5) * st), far = abs(c) > skip;
      for (var c3 = k; c3 < min(k + B, nz); c3++) for (var b = j; b < min(j + B, ny); b++) for (var a = i; a < min(i + B, nx); a++) v[a + b * sy + c3 * sz] = far ? c : f(lo[0] + a * st, lo[1] + b * st, lo[2] + c3 * st);
    }
    var pos = [], nor = [], col = paint ? [] : null, uvs = uv ? [] : null, idx = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], q = new Float32Array(8), n = 0, e = st * 0.6;
    for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
      var o = i + j * sy + k * sz, m = 0, g; for (g = 0; g < 8; g++) { q[g] = v[o + (g & 1) + (g >> 1 & 1) * sy + (g >> 2) * sz]; if (q[g] < 0) m++; } if (!m || m === 8) continue;
      var x = 0, y = 0, z = 0, w = 0; for (g = 0; g < 12; g++) { var p0 = E[g][0], p1 = E[g][1], d0 = q[p0], d1 = q[p1]; if (d0 < 0 === d1 < 0) continue; var t = d0 / (d0 - d1); x += (p0 & 1) + ((p1 & 1) - (p0 & 1)) * t; y += (p0 >> 1 & 1) + ((p1 >> 1 & 1) - (p0 >> 1 & 1)) * t; z += (p0 >> 2) + ((p1 >> 2) - (p0 >> 2)) * t; w++; }
      x = lo[0] + (i + x / w) * st; y = lo[1] + (j + y / w) * st; z = lo[2] + (k + z / w) * st; var gx, gy, gz, gl; if (X.low > 1) { x += (noise(i, j, k) - 0.5) * st * 0.7; y += (noise(j, k, i) - 0.5) * st * 0.7; z += (noise(k, i, j) - 0.5) * st * 0.7; }
      for (g = 0; g < 2; g++) { gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); gl = sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= gl; gy /= gl; gz /= gl; if (!g) { var dd = clamp(f(x, y, z), -st * 0.5, st * 0.5); x -= gx * dd; y -= gy * dd; z -= gz * dd; } }
      id[o] = n++; pos.push(x, y, z); nor.push(gx, gy, gz); if (col) { var cc = paint(x, y, z, gx, gy, gz); col.push(cc[0], cc[1], cc[2]); } if (uvs) { var u = uv(x, y, z); uvs.push(u[0], u[1]); }
    }
    var quad = function (a, b, c, d, flip) { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
    for (k = 1; k < nz - 1; k++) for (j = 1; j < ny - 1; j++) for (i = 1; i < nx - 1; i++) { o = i + j * sy + k * sz; var s = v[o] < 0;
      if (s !== v[o + 1] < 0) quad(id[o - sy - sz], id[o - sz], id[o], id[o - sy], !s);
      if (s !== v[o + sy] < 0) quad(id[o - sz - 1], id[o - 1], id[o], id[o - sz], !s);
      if (s !== v[o + sz] < 0) quad(id[o - 1 - sy], id[o - sy], id[o], id[o - 1], !s); }
    var geo = new T.BufferGeometry(); geo.setIndex(idx); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); if (col) geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); if (uvs) geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); if (X.low > 1) { geo.userData.raw = geo; if (!uv && paint) return facets(geo, paint); if (!uv) geo.userData.flat = true; } return geo;
  }
  function tint(geo, paint) { if (X.low > 1) return facets(geo, paint); var g = new T.BufferGeometry(), p = geo.attributes.position, n = geo.attributes.normal, c = new Float32Array(p.count * 3); for (var i = 0; i < p.count; i++) c.set(paint(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)), i * 3); g.setIndex(geo.index); g.setAttribute('position', p); g.setAttribute('normal', n); g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; }
  var CACHE = {}; function once(k, fn) { return CACHE[k] || (CACHE[k] = fn()); }

  /* ---------- materials ---------- */
  function std(hex, rough, metal, o) { var m = new T.MeshStandardMaterial(Object.assign({ color: lin(hex), roughness: rough == null ? 0.6 : rough, metalness: metal || 0 }, o || {})); return m; }
  /* soft light around the edges, like short fur or skin */
  function soft(m, hex, k, pw) { var c = lin(hex); m.onBeforeCompile = function (s) { s.fragmentShader = s.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb+=vec3(' + [c.r, c.g, c.b].map(function (q) { return q.toFixed(3); }).join(',') + ')*' + k.toFixed(3) + '*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),' + (pw || 2.5).toFixed(1) + ');\n#include <tonemapping_fragment>'); }; m.customProgramCacheKey = function () { return 'soft' + hex + k + (pw || 2.5); }; return m; }
  function paintMat(rough, hex, k) { return soft(new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0 }), hex, k); }
  function cv(w, h, draw, data) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); if (!data) t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
  function mesh(g, m, p, x, y, z) { if (g.userData.flat) g = facets(g); var o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = o.receiveShadow = true; if (p) p.add(o); return o; }
  var SPH = new T.SphereGeometry(1, 18, 12);
  function ball(rx, ry, rz, m, x, y, z, p) { var b = mesh(SPH, m, p, x, y, z); b.scale.set(rx, ry, rz); return b; }
  function string(pts, r, m, p, seg) { var c = new T.CatmullRomCurve3(pts.map(function (q) { return new V3(q[0], q[1], q[2]); })); return mesh(new T.TubeGeometry(c, seg || 24, r, 8), m, p); }
  /* a flat-mapped eyeball: the picture sits on the front */
  var EYE = (function () { var g = new T.SphereGeometry(1, 24, 16), p = g.attributes.position, u = g.attributes.uv; for (var i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 0.5 + 0.5, p.getZ(i) > -0.1 ? p.getY(i) * 0.5 + 0.5 : 0.02); return g; })();

  /* light that metal, glass and eyes reflect: a warm room with a big window and a lamp */
  X.env = function (ren) {
    var s = new T.Scene(), p = new T.PMREMGenerator(ren), q = function (hex, k, w, h, x, y, z) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: lin(hex).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 c=mix(vec3(.12,.07,.05),vec3(.36,.33,.36),smoothstep(-.35,.7,p.y));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' })));
    q(0xfff3e0, 7, 5, 6, -8, 6, 7); q(0xbfdcff, 3.2, 4, 7, 10, 4, 3); q(0xffd9a0, 5, 7, 2, 0, 11, 2); q(0xffc27a, 2.5, 3, 3, 6, 1, 9); var r = p.fromScene(s, 0.03).texture; p.dispose(); return r;
  };

  /* ---------- the postman's cap, bag and letter ---------- */
  X.postman = function (o) {
    var navy = std(0x24489c, 0.68), dark = std(0x121a33, 0.25), au = std(0xffc53a, 0.22, 1), lea = std(0x9a5527, 0.55), lea2 = std(0x7a3f1b, 0.6), c = new T.Group(), b = new T.Group();
    c.position.set(0, 0.635, 0.03); c.rotation.x = -0.1; o.head.add(c); var L = function (p, m) { return mesh(new T.LatheGeometry(new T.SplineCurve(p.map(function (q) { return new T.Vector2(q[0], q[1]); })).getSpacedPoints(26), 48), m, c); };
    L([[0.25, -0.04], [0.258, 0.03], [0.262, 0.07], [0.33, 0.14], [0.35, 0.185], [0.3, 0.225], [0.16, 0.245], [0.001, 0.25]], navy); mesh(new T.CylinderGeometry(0.266, 0.262, 0.065, 48), dark, c, 0, 0.012, 0); var pi = mesh(new T.TorusGeometry(0.268, 0.009, 8, 48), au, c, 0, 0.048, 0); pi.rotation.x = PI / 2;
    mesh(net(function (x, y, z) { var d = ell(x, y + z * 0.32 * z, z, 0, 0, 0.12, 0.27, 0.6, 0.28); return smax(smax(d, abs(y + z * z * 0.42) - 0.012, 0.012), 0.2 - z, 0.01); }, [-0.32, -0.16, 0.14], [0.32, 0.06, 0.46], 0.0115), dark, c, 0, 0.005, 0);
    mesh(net(function (x, y, z) { return rbox(x, y, z, 0, 0, 0, 0.066, 0.044, 0.012, 0.012); }, [-0.09, -0.07, -0.03], [0.09, 0.07, 0.03], 0.007), au, c, 0, 0.115, 0.3).rotation.x = 0.35; var fl = mesh(new T.PlaneGeometry(0.09, 0.055), new T.MeshStandardMaterial({ roughness: 0.4, transparent: true, map: cv(96, 58, function (x) { x.strokeStyle = '#7a4a00'; x.lineWidth = 6; x.strokeRect(10, 8, 76, 42); x.beginPath(); x.moveTo(10, 8); x.lineTo(48, 34); x.lineTo(86, 8); x.stroke(); }) }), c, 0, 0.12, 0.3145); fl.rotation.x = -0.35 + 0.7 * 0; fl.castShadow = false;
    b.position.set(0.37, 0.36, 0.1); b.rotation.set(0, 0.35, -0.06); o.body.add(b); var rb = function (w, h, d, r, m, x, y, z) { return mesh(net(function (a, e, f) { return rbox(a, e, f, 0, 0, 0, w, h, d, r); }, [-w - 0.03, -h - 0.03, -d - 0.03], [w + 0.03, h + 0.03, d + 0.03], 0.013), m, b, x, y, z); };
    rb(0.19, 0.135, 0.07, 0.035, lea, 0, 0, 0); rb(0.198, 0.075, 0.08, 0.03, lea2, 0, 0.066, 0.004); rb(0.028, 0.035, 0.014, 0.008, au, 0, 0.0, 0.088); mesh(new T.PlaneGeometry(0.2, 0.13), std(0xffffff, 0.7, 0, { side: T.DoubleSide }), b, -0.04, 0.17, -0.01).rotation.z = 0.12;
    string([[0.4, 0.47, 0.13], [0.24, 0.62, 0.29], [0.02, 0.76, 0.315], [-0.2, 0.86, 0.18]], 0.021, lea2, o.body, 30); string([[0.4, 0.47, 0.06], [0.3, 0.6, -0.22], [0, 0.76, -0.3], [-0.2, 0.86, -0.14]], 0.021, lea2, o.body, 30);
    var env = new T.Group(); env.position.set(0, 0.47, 0.47); env.rotation.x = -0.12; env.scale.setScalar(0.66); mesh(new T.BoxGeometry(0.96, 0.62, 0.045), [0, 0, 0, 0, 1, 0].map(function (q) { return q ? new T.MeshStandardMaterial({ roughness: 0.75, map: cv(512, 330, function (x) { x.fillStyle = '#FFFDF6'; x.fillRect(0, 0, 512, 330); x.fillStyle = '#EFE8D6'; x.beginPath(); x.moveTo(0, 330); x.lineTo(210, 150); x.lineTo(302, 150); x.lineTo(512, 330); x.fill(); x.shadowColor = 'rgba(60,40,20,.4)'; x.shadowBlur = 12; x.shadowOffsetY = 4; x.fillStyle = '#FFFDF6'; x.beginPath(); x.moveTo(0, 0); x.lineTo(256, 196); x.lineTo(512, 0); x.fill(); }) }) : std(0xf6efdd, 0.75); }), env); var seal = mesh(new T.CylinderGeometry(0.088, 0.096, 0.03, 32), std(0xb5121f, 0.3), env, 0, -0.045, 0.034); seal.rotation.x = PI / 2; var rm = mesh(new T.PlaneGeometry(0.12, 0.07), new T.MeshBasicMaterial({ transparent: true, map: cv(128, 72, function (x) { x.fillStyle = '#FFD7C8'; x.font = 'bold 56px Arial'; x.textAlign = 'center'; x.fillText('RM', 64, 56); }) }), env, 0, -0.045, 0.051); rm.castShadow = false; o.body.add(env); o.env = env; return o;
  };

  /* ---------- money ---------- */
  function faceArt(bump) { return function (x, W) {
    var c = W / 2, ink = bump ? '#fff' : '#8a8a8a', bg = bump ? '#5a5a5a' : '#ffffff'; x.fillStyle = bg; x.fillRect(0, 0, W, W); if (!bump) { var g = x.createRadialGradient(c, c, W * 0.1, c, c, W * 0.5); g.addColorStop(0, '#fff'); g.addColorStop(0.72, '#f2f2f2'); g.addColorStop(0.77, '#9a9a9a'); g.addColorStop(0.82, '#fff'); x.fillStyle = g; x.fillRect(0, 0, W, W); }
    x.fillStyle = ink; for (var i = 0; i < 40; i++) { var a = i / 40 * 2 * PI; x.beginPath(); x.arc(c + Math.cos(a) * W * 0.335, c + Math.sin(a) * W * 0.335, W * 0.013, 0, 7); x.fill(); } x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 ' + W * 0.3 + 'px Arial'; if (bump) x.filter = 'blur(1.5px)'; if (bump) x.fillText('RM', c, c + W * 0.01); else { x.fillStyle = '#6d6d6d'; x.fillText('RM', c + W * 0.008, c + W * 0.02); x.fillStyle = '#fff'; x.fillText('RM', c, c + W * 0.01); }
  }; }
  X.coin = function (t) {
    if (t === 'bar') return X.bar(); if (t === 'ruby') return X.gem();
    var geo = once('coin', function () { var h = 0.072, r = 0.43, p = [[0, h - 0.018], [0.335, h - 0.018], [0.35, h - 0.012], [0.362, h], [0.4, h], [0.418, h - 0.006], [r, h - 0.022], [r, h - 0.03], [r, -h + 0.03], [r, -h + 0.022], [0.418, -h + 0.006], [0.4, -h], [0.362, -h], [0.35, -h + 0.012], [0.335, -h + 0.018], [0, -h + 0.018]].map(function (q) { return new T.Vector2(q[0], q[1]); }).reverse(), g = new T.LatheGeometry(p, 36), P = g.attributes.position, U = g.attributes.uv, i; for (i = 0; i < P.count; i++) { var x = P.getX(i), z = P.getZ(i), rr = Math.hypot(x, z); U.setXY(i, x / 0.9 + 0.5, -z / 0.9 * (P.getY(i) > 0 ? 1 : -1) + 0.5); if (rr > r - 0.001 && Math.floor(i / 16) % 2) { P.setX(i, x * 0.982); P.setZ(i, z * 0.982); } if (rr > 0.41) U.setXY(i, 0.01, 0.01); } g.computeVertexNormals(); return g; });
    var C = { silver: [0xe6ebf2, 0.2], bronze: [0xd8793c, 0.27], gold: [0xffc02e, 0.19] }[t === 'half' ? 'silver' : t], m = once('coin' + t, function () { return new T.MeshStandardMaterial({ color: lin(C[0]), metalness: 1, roughness: C[1], map: once('fa', function () { return cv(512, 512, faceArt(false)); }), bumpMap: once('fb', function () { return cv(512, 512, faceArt(true), true); }), bumpScale: 0.012, envMapIntensity: 1.25 }); }), g = new T.Group(); mesh(geo, m, g); if (t === 'half') g.scale.setScalar(0.68); return g;
  };
  X.gem = function () {
    var geo = once('gem', function () { var R = [[0.21, 0.15, 0], [0.33, 0.085, 0.5], [0.4, 0.0, 0], [0.24, -0.16, 0.5], [0, -0.33, 0]], N = 12, P = [], pt = function (r, i) { var a = (i + r[2]) / N * 2 * PI; return [Math.cos(a) * r[0], r[1], Math.sin(a) * r[0]]; }, tri = function (a, b, c) { P.push.apply(P, a.concat(c, b)); }, i, k; for (i = 0; i < N; i++) tri([0, 0.15, 0], pt(R[0], i), pt(R[0], i + 1)); for (k = 0; k < 4; k++) for (i = 0; i < N; i++) { var a = R[k], b = R[k + 1], s = b[2] > a[2] ? 0 : b[2] < a[2] ? 1 : 0; if (b[0] === 0) { tri(pt(a, i), pt(b, i), pt(a, i + 1)); } else { tri(pt(a, i), pt(b, i), pt(a, i + 1)); tri(pt(a, i + 1), pt(b, i), pt(b, i + 1)); if (s) { P.length -= 18; tri(pt(a, i), pt(b, i + 1), pt(a, i + 1)); tri(pt(a, i), pt(b, i), pt(b, i + 1)); } } } var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }), g = new T.Group();
    mesh(geo, once('ruby', function () { return soft(new T.MeshPhysicalMaterial({ color: lin(0xb8001f), roughness: 0.05, metalness: 0.85, clearcoat: 1, clearcoatRoughness: 0.02, flatShading: true, emissive: lin(0x8a0220), emissiveIntensity: 0.35, envMapIntensity: 1.15, side: T.DoubleSide }), 0xff2a58, 0.06, 2); }), g); return g;
  };
  X.bar = function () {
    var g = new T.Group(), w = 0.76, h = 0.23, d = 0.4, slope = function (y) { return 0.115 * (y + h) / (2 * h); }, f = function (x, y, z) { var s = slope(clamp(y, -h, h)), q = rbox(abs(x) + s, y, abs(z) + s, 0, 0, 0, w, h, d, 0.045); return q + 0.02 * sm(0.012, -0.012, rbox(x, z, 0, 0, 0, 0, 0.5, 0.2, 0.1, 0.05)) * (y > 0.1 ? 1 : 0); };
    var art = function (bump) { return function (x, W, H) { x.fillStyle = bump ? '#777' : '#fff'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; var put = function (s, y, sz) { x.font = '900 ' + sz + 'px Arial'; if (!bump) { x.fillStyle = '#fff'; x.fillText(s, W / 2 + 2, y + 3); } x.fillStyle = bump ? '#111' : '#8c5a10'; x.fillText(s, W / 2, y); }; put('RM', H * 0.42, 92); put('999.9 FINE GOLD', H * 0.62, 34); }; };
    mesh(once('bar', function () { return net(f, [-0.86, -0.3, -0.5], [0.86, 0.3, 0.5], 0.034, null, function (x, y, z) { return y > 0.12 ? [x / 1.2 + 0.5, -z / 0.8 + 0.5] : [0.02, 0.02]; }); }), once('barM', function () { return new T.MeshStandardMaterial({ color: lin(0xffbe2a), metalness: 1, roughness: 0.2, map: cv(600, 400, art(false)), bumpMap: cv(600, 400, art(true), true), bumpScale: 0.015, envMapIntensity: 1.3 }); }), g); return g;
  };
  /* glass: clear in the middle, bright at the edges, with the window and the lamp reflected in it */
  X.jar = function (R, H) {
    var g = new T.Group(), body = new T.Group(), pts = new T.SplineCurve([[0.001, 0.02], [R * 0.6, 0.0], [R * 0.88, 0.02], [R * 0.985, 0.12], [R, 0.3], [R, H * 0.45], [R, H * 0.72], [R * 0.985, H * 0.81], [R * 0.93, H * 0.875], [R * 0.87, H * 0.915], [R * 0.855, H * 0.95], [R * 0.855, H]].map(function (q) { return new T.Vector2(q[0], q[1]); })).getSpacedPoints(70), lat = new T.LatheGeometry(pts, 96), gold = { value: 0 };
    var VS = 'varying vec3 n;varying vec3 v;varying vec3 w;varying vec3 e;varying float h;void main(){vec4 q=modelMatrix*vec4(position,1.);vec4 p=viewMatrix*q;n=normalize(normalMatrix*normal);w=normalize(mat3(modelMatrix)*normal);e=normalize(q.xyz-cameraPosition);v=normalize(-p.xyz);h=position.y;gl_Position=projectionMatrix*p;}';
    var FS = 'varying vec3 n;varying vec3 v;varying vec3 w;varying vec3 e;varying float h;uniform float back;uniform float gold;float pane(vec3 r,vec3 c,vec3 a,vec3 b,float x,float y,float s){float d=dot(r,c);if(d<.05)return 0.;vec2 q=vec2(dot(r,a),dot(r,b))/d;vec2 k=smoothstep(vec2(x,y)+s,vec2(x,y)-s,abs(q));return k.x*k.y;}void main(){vec3 N=normalize(w);if(back>.5)N=-N;float f=1.-abs(dot(normalize(n),normalize(v)));vec3 r=reflect(normalize(e),N);vec3 c1=normalize(vec3(-.75,.35,.62));vec3 a1=normalize(cross(vec3(0,1,0),c1));vec3 b1=cross(c1,a1);float p=pane(r,c1,a1,b1,.34,.62,.03);vec2 q=vec2(dot(r,a1),dot(r,b1))/max(.05,dot(r,c1));p*=1.-.85*smoothstep(.03,.012,abs(q.x))-.85*smoothstep(.03,.012,abs(q.y-.05));vec3 c2=normalize(vec3(.9,.3,.25));vec3 a2=normalize(cross(vec3(0,1,0),c2));float s=pane(r,c2,a2,cross(c2,a2),.12,.9,.06);float a=.035+.72*pow(f,3.2);vec3 c=mix(vec3(.62,.84,.9),vec3(.95,1.,1.),pow(f,1.6));c=mix(c,vec3(1.,.82,.34),gold*.55);if(back<.5){float g=clamp(p*.42+s*.5,0.,1.);c=mix(c,vec3(1.,.985,.95),g);a=max(a,g*.62);}else{a*=.5;a+=p*.08+gold*.1;}gl_FragColor=vec4(c,clamp(a,0.,.9));}';
    [[T.BackSide, 1, 1], [T.FrontSide, 0, 5]].forEach(function (q) { var m = new T.Mesh(lat, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { back: { value: q[1] }, gold: gold }, transparent: true, depthWrite: false, side: q[0] })); m.renderOrder = q[2]; body.add(m); });
    var gl = new T.MeshPhysicalMaterial({ color: lin(0xdff4fa), roughness: 0.05, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.5, depthWrite: false, envMapIntensity: 1.6 }); [[0.872, 0.062, H], [0.862, 0.03, H * 0.955], [0.872, 0.03, H * 0.92]].forEach(function (q) { var t = new T.Mesh(new T.TorusGeometry(R * q[0], q[1], 20, 96), gl); t.rotation.x = PI / 2; t.position.y = q[2]; t.renderOrder = 6; body.add(t); });
    var bt = new T.Mesh(new T.CylinderGeometry(R * 0.92, R * 0.84, 0.12, 64), new T.MeshPhysicalMaterial({ color: lin(0xb5dde8), roughness: 0.08, transparent: true, opacity: 0.32, depthWrite: false, envMapIntensity: 1.4 })); bt.position.y = 0.075; bt.renderOrder = 2; body.add(bt);
    var coins = new T.Group(); body.add(coins); g.add(body); return { g: g, body: body, coins: coins, H: H, items: [], lab: { y: H * 0.655, r: R }, mouth: H, gold: gold, hd: true };
  };
  /* pixel look: draw small, keep a few steps of light, and put a dark line where one thing ends in front of another */
  X.pixel = function (ren) {
    var rt = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), sc = new T.Scene(), cm = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), U = { a: { value: rt.texture }, d: { value: null }, px: { value: new T.Vector2() }, nf: { value: new T.Vector2() }, st: { value: 7 }, dm: { value: 0 }, sp: { value: new T.Vector3(0.5, 0.5, 0.3) }, as: { value: 1 } }; rt.texture.encoding = T.sRGBEncoding; rt.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); U.d.value = rt.depthTexture;
    sc.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: T.NoBlending, uniforms: U, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: [
      'varying vec2 u;uniform sampler2D a;uniform sampler2D d;uniform vec2 px;uniform vec2 nf;uniform float st;uniform float dm;uniform vec3 sp;uniform float as;',
      'float z(vec2 p){float k=texture2D(d,p).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-k*(nf.y-nf.x));}',
      'void main(){vec4 s=texture2D(a,u);vec3 c=s.rgb;float o=z(u),l=z(u-vec2(px.x,0.)),r=z(u+vec2(px.x,0.)),t=z(u+vec2(0.,px.y)),b=z(u-vec2(0.,px.y));',
      /* the line sits on the thing in front; a flat floor seen at an angle has equal steps on both sides and stays clean */
      'float e=max(max(l-o-max(0.,o-r),r-o-max(0.,o-l)),max(t-o-max(0.,o-b),b-o-max(0.,o-t)));float k=smoothstep(.16,.2,e)*step(o,32.);',
      'float m=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b));float q=floor(m*st+.5)/st;vec3 h=m>.001?c/m:c;h=mix(vec3(1.),h,1.12);h=floor(h*12.+.5)/12.;c=clamp(h*max(q,.05),0.,1.);float ds=length((u-sp.xy)*vec2(as,1.));c*=1.-dm*(.55+.3*floor(smoothstep(sp.z*.6,sp.z*1.7,ds)*4.)/4.)*step(sp.z*.6,ds);c=mix(c,c*vec3(.26,.2,.3),k);gl_FragColor=s.a<.5?vec4(0.):vec4(c,1.);}'].join('\n') })));
    return { u: U, dispose: function () { rt.dispose(); }, render: function (scene, cam, w, h) { if (rt.width !== w || rt.height !== h) { rt.setSize(w, h); U.px.value.set(1 / w, 1 / h); U.as.value = w / h; } U.nf.value.set(cam.near, cam.far); ren.setRenderTarget(rt); ren.render(scene, cam); ren.setRenderTarget(null); ren.render(sc, cm); } };
  };
  /* many small shapes → one mesh with painted corners. part = [geometry, colour, x, y, z, rx, ry, rz, sx, sy, sz] */
  function merge(parts) {
    var pos = [], nor = [], col = [], e = new T.Euler(), qt = new T.Quaternion(), M = new T.Matrix4(), N = new T.Matrix3(), v = new V3(); parts.forEach(function (q) {
      var g = q[0].index ? q[0].toNonIndexed() : q[0], p = g.attributes.position, n = g.attributes.normal, c = rgb(q[1]), i, sx = q[8] == null ? 1 : q[8]; M.compose(new V3(q[2] || 0, q[3] || 0, q[4] || 0), qt.setFromEuler(e.set(q[5] || 0, q[6] || 0, q[7] || 0)), new V3(sx, q[9] == null ? sx : q[9], q[10] == null ? sx : q[10])); N.getNormalMatrix(M);
      for (i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); nor.push(v.x, v.y, v.z); col.push(c[0], c[1], c[2]); } });
    var o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return o;
  }
  function box(w, h, d) { return new T.BoxGeometry(w, h, d); }
  X.kit = { merge: merge, box: box, V3: V3, clamp: clamp, sm: sm, lin: lin, rgb: rgb, mix: mix, noise: noise, smin: smin, smax: smax, ell: ell, cap: cap, rbox: rbox, front: front, net: net, tint: tint, once: once, std: std, soft: soft, paintMat: paintMat, cv: cv, mesh: mesh, ball: ball, string: string, EYE: EYE };
  /* one renderer for the whole app; every scene gets the same lights */
  X.renderer = function (canvas) { var ren = new T.WebGLRenderer({ canvas: canvas, antialias: false, alpha: true, powerPreference: 'high-performance' }); ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 0.98; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.setPixelRatio(1); return ren; };
  X.lights = function (scene, env, wide) {
    scene.environment = env; var key = new T.DirectionalLight(lin(0xffeccf), 1.65); key.position.set(-4.5, 8, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03; var c = key.shadow.camera; c.left = c.bottom = -wide; c.right = c.top = wide; c.near = 1; c.far = 30; scene.add(key);
    var rim = new T.DirectionalLight(lin(0x8fc4ff), 1.1); rim.position.set(6, 5, -5); scene.add(rim); var sky = new T.HemisphereLight(lin(0xfff4e6), lin(0xa06a48), 0.28); scene.add(sky); return { key: key, rim: rim, sky: sky };
  };
  X.stage = function (canvas, scene) { var ren = X.renderer(canvas), l = X.lights(scene, X.env(ren), 7); return { ren: ren, key: l.key, rim: l.rim }; };
})(window);
