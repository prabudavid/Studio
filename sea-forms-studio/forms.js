// Sea forms: every shape is a grid of points, closed into a real glass wall with a round rim.
// 1 unit = 10 cm, y is up. build(p, seedOffset, over) returns plain arrays for the renderer.
const Forms = (() => {
const PI = Math.PI, TAU = PI * 2, {sin, cos, abs, pow, min, max, exp, sqrt, hypot} = Math;
const cl = (v, a = 0, b = 1) => min(b, max(a, v));
const rng = s => { let a = (s * 2654435761) >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const gauss = r => sqrt(-2 * Math.log(r() + 1e-9)) * cos(TAU * r());
// Slow, smooth bending, as if the glass moved while it was hot
function wobble(seed, amt) {
  const r = rng(seed + 77), w = [];
  for (let k = 0; k < 5; k++) w.push([gauss(r) * 1.1, gauss(r) * 1.1, gauss(r) * 1.1, r() * TAU, gauss(r) * amt / 2.2, gauss(r) * amt / 2.2, gauss(r) * amt / 2.2]);
  return q => { let x = 0, y = 0, z = 0; for (const k of w) { const s = sin(q[0] * k[0] + q[1] * k[1] + q[2] * k[2] + k[3]); x += s * k[4]; y += s * k[5]; z += s * k[6]; } q[0] += x; q[1] += y; q[2] += z; };
}
function armsOf(p, seed) {
  const r = rng(seed + 11), h = p.hand, o = [];
  for (let k = 0; k < p.arms; k++) o.push({a:TAU * k / p.arms + gauss(r) * .11 * h, l:1 + (r() - .5) * .62 * h});
  return o;
}
// Ribs: soft in the valleys, shallower when they crowd together, and fading out where they meet at the center
const ridge = (x, k) => (pow(cos(x) ** 2 + .03, k / 2) - pow(.03, k / 2)) / (pow(1.03, k / 2) - pow(.03, k / 2));
const ribAmp = (p, n0) => p.ribD * min(1, pow(n0 / max(p.ribs, 1), 1.25));
// The maker's hand. c (0 to 1) is how loosely the glass was worked; at 0 nothing here changes a single point
// The last third of the slider lets go faster, so 100% is truly loose
const loose = c => c <= .65 ? c : .65 + (c - .65) * 2;
function maker(seed, c0) {
  const c = loose(c0);
  const r = rng(seed + 503), ph = [...Array(24)].map(() => r() * TAU), sum = (f, o, ks) => { let s = 0, w = 0; ks.forEach((k, i) => { const a = 1 / (1 + .35 * i); s += a * sin(k * f + ph[o + i]); w += a; }); return s / w * 1.3; };
  return {c,
    turn:f => c ? f + c * (.10 * sin(2 * f + ph[0]) + .055 * sin(5 * f + ph[1]) + .02 * sin(11 * f + ph[2])) : f,   // ribs and arms spaced by eye
    rib:f => c ? 1 - c * .5 * cl(.5 + .5 * sum(f, 3, [3, 7, 11])) : 1,   // some ribs pressed deeper than others
    rim:(u, f) => c ? u * (1 - c * .17 * cl(.5 + .5 * sum(f, 6, [2, 5, 9, 16])) * u * u * u) : u,   // the edge was never cut
    thick:(u, f) => c ? 1 - c * .46 * cl(.5 + .5 * (smooth(0, .35, u) * (.7 * sin(2 * f + ph[10] + 2.2 * u) + .5 * sin(3 * f - 3 * u + ph[11])) + .45 * sin(7 * u + ph[12] + u * sin(f + ph[13])))) : 1,
    skin:(u, f, o) => c ? 1 - c * .2 * (.5 + smooth(.08, .5, u) * (.25 * sin(9 * f + 11 * u + ph[14 + o]) + .25 * sin(6 * f - 17 * u + ph[16 + o]))) : 1,   // soft ripples left by heat and tools
    along:(x, o) => c * sum(x, 18 + o, [1, 2.3, 4.1])};
}
const smooth = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// How far each point can move along its normal before its neighbors cross. Tight folds get thinner glass.
function room(M, N, dir, want, half) {
  const nu = M.length, nv = M[0].length, K = M.map((_, i) => new Float32Array(nv).fill(want(i)));
  const lim = (i, j, a, b) => { const q = M[i][j], t = M[a][b], n = N[i][j], m = N[a][b], x = t[0] - q[0], y = t[1] - q[1], z = t[2] - q[2], d2 = x * x + y * y + z * z, c = -dir * ((m[0] - n[0]) * x + (m[1] - n[1]) * y + (m[2] - n[2]) * z); return c > 1e-9 ? .62 * d2 / c : 9; };
  for (let i = 1; i < nu; i++) for (let j = 0; j < nv; j++) { const k = min(lim(i, j, i, (j + 1) % nv), lim(i, j, i, (j + nv - 1) % nv), lim(i, j, max(i - 1, 1), j), i < nu - 1 ? lim(i, j, i + 1, j) : 9); if (k < K[i][j]) K[i][j] = k; }
  // Even the thinning out over a whole rib, so the thickness never ripples on its own
  const A = K.map(x => x.slice()); for (let i = 1; i < nu; i++) for (let j = 0; j < nv; j++) { let k = A[i][j]; for (let e = -half; e <= half; e++) k = min(k, A[i][(j + e + nv) % nv]); K[i][j] = k; }
  const up = Math.round(nu / 15), ring = i => max(1, min(nu - 1, i)); // and evenly from center to rim
  { const B = K.map(x => x.slice()); for (let i = 1; i < nu; i++) for (let j = 0; j < nv; j++) { let k = B[i][j]; for (let e = -up; e <= up; e++) k = min(k, B[ring(i + e)][j]); K[i][j] = k; } }
  for (let pass = 0; pass < 2; pass++) { const B = K.map(x => x.slice()); for (let j = 0; j < nv; j++) { let t = 0; for (let e = -up; e <= up; e++) t += B[ring(1 + e)][j]; for (let i = 1; i < nu; i++) { K[i][j] = t / (2 * up + 1); t += B[ring(i + 1 + up)][j] - B[ring(i - up)][j]; } } }
  for (let pass = 0; pass < 2; pass++) for (let i = 1; i < nu; i++) { const B = K[i].slice(); let t = 0; for (let e = -half; e <= half; e++) t += B[(e + nv) % nv]; for (let j = 0; j < nv; j++) { K[i][j] = t / (2 * half + 1); t += B[(j + half + 1) % nv] - B[(j - half + nv) % nv]; } }
  K[0].fill(min(...K[1])); return K;
}
// Mid-surfaces. Each returns a function (u, f) -> [x, y, z, rib], z up, with u from center to rim and f around.
// A smooth curve through points, never overshooting; sampled once so it is quick to read
function curve(k, v) { const n = k.length, d = [], m = Array(n).fill(0), N = 300, o = new Float32Array(N + 1); for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / (k[i + 1] - k[i])); for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]); m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let q = 0, i = 0; q <= N; q++) { const x = q / N; while (i < n - 2 && x > k[i + 1]) i++; const h = k[i + 1] - k[i], t = (x - k[i]) / h, a = t * t * (3 - 2 * t); o[q] = v[i] * (1 - a) + v[i + 1] * a + h * t * (1 - t) * ((1 - t) * m[i] - t * m[i + 1]); }
  return x => { const q = cl(x) * N, i = min(N - 1, Math.floor(q)); return o[i] + (o[i + 1] - o[i]) * (q - i); }; }
const MID = {
  // A bottle of rounded whorls with one bold groove winding up it. Color pools in the groove
  whelk(p, seed, mk) {
    const r = rng(seed), ph = [...Array(8)].map(() => r() * TAU), h = p.hand * 2, k = [0, .10, .19, .33, .47, .60, .72, .84, .94, 1], dz = .80 + .58 * p.depth, sl = p.slump - .5;
    const Rr = curve(k, [0, .40, .66, .88 + .16 * sl, .85 + .04 * sl, .66, .40, .235, .225, .35]), Zz = curve(k, [.10, .09, .22, .58 - .10 * sl, 1.02 - .14 * sl, 1.42 - .10 * sl, 1.74, 2.05, 2.28, 2.42]);
    return (u, f) => {
      const R0 = Rr(u), z = Zz(u), g = cl((z - .12) / 1.95), q = p.turns * (g + .22 * g * g) - f / TAU + .05 * h * sin(f + ph[0]) + .03 * mk.c * sin(3 * f + ph[1]), fr = q - Math.floor(q);
      const on = smooth(.16, .52, z) * (1 - .75 * smooth(1.45, 2.05, z)) * (1 - smooth(2.05, 2.36, z)), gd = min(fr, 1 - fr), led = (1 - exp(-pow(gd / .2, 2))) * (.84 + .16 * cos(TAU * (fr - .36))), rib = p.ribs ? ridge(f * p.ribs / 2 + 1.5 * g, .8) * mk.rib(f) : 0;
      const e = smooth(.90, 1, u), R = R0 * (1 + on * p.ledge * .50 * min(1, pow(2.6 / p.turns, 1.5)) * (led - .62)) * (1 + .03 * h * sin(f + ph[2]) + .02 * h * sin(2 * f + 2 * z + ph[3])) * (1 + e * (.5 * p.ruffle + .12 * h) * (sin(f + ph[4]) + .5 * sin(3 * f + ph[5])) * .6) + ribAmp(p, 24) * .04 * rib * smooth(.15, .5, z) * (1 - smooth(1.3, 1.8, z));
      const Z = z * dz + e * (.10 * h * sin(f + ph[6]) + .10 * p.ruffle * sin(3 * f + ph[7])), b = max(z - .3, 0);
      return [R * cos(f) + p.lean * (.14 * Z + .13 * b * b) + .05 * h * b * b * cos(ph[0]) - .05 * sin(2.3 * z) * h, R * sin(f) + .05 * h * b * b * sin(ph[0]), Z, rib, on * min(1, p.ledge * 1.8) * (.10 - .42 * exp(-pow(gd / .15, 2)))];
    };
  },
  // A bowl that was let go while hot: parts of the lip stand, parts fall outward under their own weight
  anemone(p, seed, mk) {
    const r = rng(seed), ph = [...Array(12)].map(() => r() * TAU), k = [0, .14, .3, .46, .6, .74, .87, 1], h = p.hand * 2, dz = .5 + 1.1 * p.depth, sl = p.slump * 2, amp = ribAmp(p, 30);
    const dR = curve(k, [0, .36, .70, .80, .78, 1.04, 1.36, 1.46]), dZ = curve(k, [.16, .15, .34, .72, 1.02, 1.25, 1.16, .86]), uR = curve(k, [0, .36, .72, .84, .90, 1.06, 1.24, 1.34]), uZ = curve(k, [.16, .15, .36, .76, 1.08, 1.36, 1.60, 1.86]);
    return (u, f) => {
      const g = cl((.52 + .42 * sin(2 * f + ph[0]) + .30 * sin(3 * f + ph[1]) + .16 * sin(5 * f + ph[2])) * min(sl, 1) + max(sl - 1, 0) * .5, -.05, 1.08), e = smooth(.62, 1, u), ru = p.ruffle * 2;
      const rib = p.ribs ? ridge(f * p.ribs / 2 + .9 * sin(2 * f) * .3 + .8 * u, .8) * mk.rib(f) : 0;
      const R = (dR(u) * g + uR(u) * (1 - g)) * (1 + h * (.07 * sin(f + ph[3]) + .04 * sin(2 * f + ph[4]) * u)) + amp * .05 * rib * smooth(.15, .5, u), z = (dZ(u) * g + uZ(u) * (1 - g)) * dz + e * ru * (.10 * sin(9 * f + ph[5] + .7 * sin(2 * f)) + .045 * sin(17 * f + ph[6] + 2 * sin(f)));
      const a = f + u * (.35 + .08 * sin(3 * f)); return [R * cos(a) + .32 * p.lean * z * z * .5, R * sin(a), z, rib];
    };
  },
  scallop(p, seed, mk) {
    const r = rng(seed), h = p.hand * 2, a = r() * TAU, b = r() * TAU, c = r() * TAU, n = p.ribs / 2, amp = ribAmp(p, 28), fade = min(.62, .017 * p.ribs);
    return (u, f) => {
      const rib = p.ribs ? ridge(f * n + .35 * h * .7 * sin(2 * f + a), .8) * mk.rib(f) : 0, A = pow(u, 1.2) * smooth(0, fade + .01, u), d = amp * .17;
      const R = 1.55 * pow(u, .75) * sqrt(cl(u / .12)) * (1 + .1 * h * cos(f - a) * u + d * .6 * A * rib + (.05 * h + .10 * p.ruffle) * cos(3 * f + b) * u * u * u);
      const z = 2.1 * p.depth * pow(u, 2.2) + d * A * rib + (.24 * h * cos(f - a) + (.06 * h + .36 * p.ruffle) * sin(4 * f + c)) * pow(u, 4);
      return [R * cos(f), R * sin(f), z, rib];
    };
  },
  cockle(p, seed, mk) {
    const r = rng(seed), h = p.hand * 2, a = r() * TAU, b = r() * TAU, n = p.ribs / 2, amp = ribAmp(p, 34), fade = min(.55, .012 * p.ribs);
    return (u, f) => {
      const x = 1.18 * cos(f) * (1 + .05 * h * sin(2 * f + a)), y = 1.02 * sin(f) * (1 + .05 * h * cos(3 * f + b)), vy = y - .8, k = pow(u, 1.05);
      const X = x * k, Y = .8 + vy * k, an = Math.atan2(x, -vy);
      const rib = p.ribs ? ridge(an * n * (1 + .05 * h * sin(2 * an + a)), .7) * mk.rib(f) : 0;
      const d = amp * .2 * rib * pow(u, .9) * smooth(0, fade + .01, u) * cl(1.75 - abs(an)), l = hypot(X, Y) + .25, o = d * pow(u, 1.5) / l;
      const z = 1.75 * p.depth * pow(cl(1 - pow(u, 2.5)), .62) * (.5 + .8 * u) + d * (1 - .45 * u) + p.ruffle * .25 * sin(5 * f + b) * pow(u, 6);
      return [-X - X * o, Y + Y * o + .12 * exp(-((u / .22) ** 2)), -z, rib];   // open side up
    };
  },
  // A low plate shaped like an ear shell: everything turns out of one off-center eye, in growth ridges that widen as they go
  plate(p, seed, mk) {
    const r = rng(seed), h = p.hand * 2, ph = [...Array(8)].map(() => r() * TAU), ex = .62, ey = .20, A = 1.75, B = 1.28;
    return (u, f) => {
      const c = cos(f), s = sin(f), qa = c * c / A / A + s * s / B / B, qb = ex * c / A / A + ey * s / B / B, qc = ex * ex / A / A + ey * ey / B / B - 1, L0 = (-qb + sqrt(qb * qb - qa * qc)) / qa;   // from the eye out to an oval
      const L = L0 * (1 + .05 * h * sin(f + ph[0]) + .04 * h * sin(2 * f + ph[1]) + .07 * smooth(.3, 1, sin(f * .5 + .4)) ), R = L * pow(u, .86), lg = Math.log(R + .16);
      const gr = lg * 2.4 - f / TAU, t = gr - Math.floor(gr), step = (t < .68 ? t / .68 : (1 - t) / .32), fade = smooth(.06, .24, u) * (1 - .5 * smooth(.85, 1, u)), rib = p.ribs ? ridge(f * p.ribs / 2 + 2.2 * lg, .8) * mk.rib(f) : 0;
      const kn = (() => { const a = ((f + .9 * lg + 1.2) % TAU + TAU) % TAU, v = a / .30, i = Math.floor(v), d = v - i - .5; return i < 7 && i >= 0 ? (1 - .1 * i) * exp(-((d * 3.2) ** 2) - ((u - .74) / .052) ** 2) : 0; })();   // the row of breathing holes, left as raised drops
      const z = 1.5 * p.depth * (pow(u, 3.2) * (.75 + .25 * sin(f + ph[2])) ) + .055 * (smooth(0, 1, step) - .5) * fade * (1 + .6 * p.depth) + .10 * exp(-((u / .10) ** 2)) + .07 * kn + ribAmp(p, 30) * .05 * rib * smooth(.15, .6, u) + pow(u, 5) * (.05 * h * sin(3 * f + ph[3]) + p.ruffle * .30 * (sin(4 * f + ph[4]) + .5 * sin(9 * f + ph[5])));
      return [R * c - .5, R * s - .15, z, rib];
    };
  },
  // A clear oval after a comb jelly: closed at the crown, open at the mouth it stands on, lopsided and softly lobed between its eight rows
  jelly(p, seed, mk) {
    const r = rng(seed), h = p.hand * 2, ph = [...Array(8)].map(() => r() * TAU), lb = p.lobes, side = -.35 + 1.1 * (r() - .5), A = [...Array(8)].map(() => .7 + .6 * r());
    return (u, f) => {
      const t = u * 2.66, d = smooth(0, .22, u), a = f + p.twist * 1.9 * (u - .5) + .06 * h * sin(2 * f + ph[0]);
      let R = .84 * sin(t) * (1 - .10 * cos(t)) * (1 + .10 * (p.slump - .5) * sin(2 * t)), z = -1.5 * (.75 + .5 * p.depth) * (1 - cos(t));
      R += (.03 + .34 * p.ruffle) * pow(smooth(.74, 1, u), 1.8);
      R *= 1 + .07 * h * sin(a + side) * d + .05 * h * sin(2 * a + ph[1] + 1.5 * u) * d - .035 * d * (1 - smooth(.75, 1, u)) * A[Math.floor(((f / TAU * 8) % 8 + 8) % 8)] * pow(abs(cos(4 * f)), 3) + p.ruffle * .15 * pow(smooth(.66, 1, u), 2) * (sin(2 * a + ph[2]) + .6 * sin(3 * a + ph[3]));
      let x = R * cos(a), y = R * sin(a); const c = exp(-((x * cos(side) + y * sin(side)) ** 2) / .05), top = 1 - smooth(.20, .74, u);
      z += lb * .70 * (1 - c) * smooth(0, .3, u) * top + lb * .20 * smooth(-.5, .5, x * cos(side) + y * sin(side)) * top + p.ruffle * .12 * pow(smooth(.7, 1, u), 2) * sin(2 * a + ph[4]);
      const H = -z / 2.7, q = 1 - H; x += .55 * p.lean * q * q + .07 * h * sin(3 * H + ph[5]); y += .05 * h * sin(2.6 * H + ph[6]);
      return [x, y, z, 0];
    };
  },
  // A wide platter after a ray in flight: a thick heart, two unequal wings that sweep back, rise and thin out
  wings(p, seed, mk) {
    const r = rng(seed), ph = [...Array(8)].map(() => r() * TAU), h = p.hand * 2, UL = p.liftL * 2, UR = p.liftR * 2, CL = p.curlL * 1.6, CR = p.curlR * 1.6, LL = 1.025 + .35 * p.uneven, LR = 1.025 - .35 * p.uneven, sb = .2 * (UR - UL), SL = .25 + sb, SR = .25 - sb, TW = p.bank * 2;   // lift, curl, length and sweep of each wing, and the twist through the body
    const K = [[0, .74], [.42, .80], [.95, .60], [1.48, .22], [1.84, -.14], [2.05, -.43], [1.78, -.40], [1.36, -.32], [.92, -.42], [.52, -.66], [.22, -.84]], Q = K.concat([[0, -.89]], K.slice(1).reverse().map(q => [-q[0], q[1]])), n = Q.length;
    const edge = f => { const t = ((f / TAU) % 1 + 1) % 1 * n, i = Math.floor(t), d = t - i, g = c => { const A = Q[(i + n - 1) % n][c], B = Q[i][c], C = Q[(i + 1) % n][c], D = Q[(i + 2) % n][c]; return B + .5 * d * (C - A + d * (2 * A - 5 * B + 4 * C - D + d * (3 * (B - C) + D - A))); }; return [g(0), g(1)]; };
    return (u, f) => {
      const e = edge(f), k = pow(u, .9), o = smooth(.25, 1, u); let x = k * (1.2 * sin(f) * (1 - o) + e[0] * o), y = k * ((.64 * cos(f) - .08) * (1 - o) + e[1] * o);   // rounded rings at the heart that sharpen into wings only near the edge, so no crease runs between the tips
       const L = x < 0, a = abs(x) / 2, w = smooth(.06, .9, a), ln = L ? LL : LR, up = L ? UL : UR, cu = L ? CL : CR, sw = L ? SL : SR, sg = L ? -1 : 1;
      const th = cu * pow(a, 1.5), reach = 2 * ln * (a - .42 * (1 - cos(th)) * a);                                  // the wing bends over as it goes out
      let z = up * (.22 * a * a + .78 * pow(a, 2.3)) + .30 * sin(th) * a * ln - .34 * a * y * sg * TW + .10 * y * y;
      y += -sw * pow(a, 1.7) + .05 * h * sin(2.2 * x + ph[0]) * w;
      z += pow(u, 3) * (.05 * h * sin(2 * f + ph[1]) + p.ruffle * .22 * (sin(5 * f + ph[2]) + .5 * sin(11 * f + ph[3])) * (.4 + .6 * w)) + .035 * h * sin(3.1 * x + ph[4]) * w;
      return [sg * reach, y, z, 0];
    };
  },
  star(p, seed, mk) {
    const A = armsOf(p, seed), h = p.hand * 2, n = p.arms, ph = rng(seed + 3)() * TAU, amp = ribAmp(p, 30), fade = min(.66, .020 * p.ribs), slim = min(1, pow(5.5 / n, .8));
    return (u, f) => {
      let S = 0;
      for (const k of A) { let d = (f - k.a - p.swirl * u) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; S += k.l * pow(.5 + .5 * cos(cl(d * 4.3 * n / 5, -PI, PI)), 1.5); }
      const rib = p.ribs ? ridge(f * p.ribs / 2 + 3 * u, .8) * mk.rib(f) : 0, rd = amp * .15 * smooth(0, fade + .01, u) * rib * cl(S * .8 + .15) * sin(PI * min(u * .62, .5)) ;
      const R = 1.45 * pow(u, .8) * (1 + (1.24 * p.reach * (n > 5 ? slim : 1) * S - .12) * u * u), q = pow(u, 4);
      const z = 2 * p.depth * pow(u, 2.2) + .35 * S * q - .15 * (1 - min(S, 1)) * q + .05 * h * sin(3 * f + ph) * u * u + rd + p.ruffle * .24 * slim * sin(n * 2 * f + ph) * q;
      return [R * cos(f), R * sin(f), z, rib];
    };
  }
};
const rot = (q, i, j, a) => { const c = cos(a), s = sin(a), x = q[i], y = q[j]; q[i] = c * x - s * y; q[j] = s * x + c * y; };
const norm = v => { const l = hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

// Bowls let go while hot: the heart drifts off center, one side slumps, the far side stands, and ribs bunch, spread and sweep together
function loosened(mid, p, seed) {
  const k = p.sway || 0; if (!k || !/scallop|star|cockle|anemone/.test(p.form)) return mid;
  const r = rng(seed + 301), ph = [...Array(6)].map(() => r() * TAU), side = r() * TAU, near = (a, c, w) => { let d = (a - c) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return exp(-((d / w) ** 2)); };
  return (u, f) => {
    const q = mid(u, f), R = hypot(q[0], q[1]), a0 = Math.atan2(q[1], q[0]), a = a0 + k * (.26 * sin(a0 + ph[0]) + .11 * sin(2 * a0 + ph[1]) + .05 * sin(3 * a0 + ph[2])) + k * .75 * pow(u, 1.25);
    const fall = near(a, side, .78), up = near(a, side + 2.7, 1.1), e = u * u, fold = k * .13 * pow(u, 3) * sin(3 * a + ph[3] + .8 * sin(a + ph[4])), R2 = R * (1 + k * e * (.30 * fall - .10 * up + .10 * sin(2 * a + ph[5]))), c = k * .42 * pow(1 - u, 1.6) * smooth(0, 1, 1);
    const top = q[2] * (1 - k * .74 * fall * smooth(.35, .95, u) + k * .30 * up * u) + fold - k * .10 * fall * pow(u, 6);
    return [R2 * cos(a) - c * cos(side), R2 * sin(a) - c * sin(side), top, q[3], q[4]];
  };
}
// Rows of points: each row is {P:[[x,y,z]...], u, side, T:[thickness...], F:[...]}; loops close around f.
function sheet(p, seed, lo) {
  const fine = p.ribs > 0 && p.ribD > 0, tall = p.form === 'whelk', jel = p.form === 'jelly', nu = jel ? lo ? 80 : 200 : lo ? tall ? 84 : 56 : tall ? 230 : 120, nv = lo ? max(200, p.ribs * 7) : max(tall ? 300 : 480, p.ribs * 16), mk = maker(seed, p.craft || 0), mid = loosened(MID[p.form](p, seed, mk), p, seed), wob = wobble(seed, .1 * p.hand);
  const M = [], rib = [], du = [];
  for (let i = 0; i < nu; i++) { const u = pow(i / (nu - 1), .85), row = []; for (let j = 0; j < nv; j++) { const a = TAU * j / nv, q = mid(tall || jel ? u + (mk.rim(u, a) - u) * (jel ? .12 : .05) : mk.rim(u, a), mk.turn(a)); rib.push(q[3]); du.push(q[4] || 0); q.length = 3; wob(q); row.push(q); } M.push(row); }
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of M[nu - 1]) { x0 = min(x0, q[0]); x1 = max(x1, q[0]); y0 = min(y0, q[1]); y1 = max(y1, q[1]); }
  let zt = 0; if (tall) for (const q of M[nu - 1]) zt = max(zt, q[2]); if (jel) for (const R of M) for (const q of R) zt = max(zt, M[nu - 1][0][2] * 0 - q[2]); const sc = p.size / 10 / (tall || jel ? zt : max(x1 - x0, y1 - y0)), w0 = min(p.wall / 100 / sc, .30);
  const N = M.map((row, i) => row.map((q, j) => norm(cross(sub(M[min(i + 1, nu - 1)][j], M[max(i - 1, 0)][j]), sub(row[(j + 1) % nv], row[(j + nv - 1) % nv])))));
  { const a = [0, 0, 0]; for (const n of N[1]) { a[0] += n[0]; a[1] += n[1]; a[2] += n[2]; } norm(a); N[0] = N[0].map(() => a); }
  const rows = [], F = [...Array(nv)].map((_, j) => j / nv), foot = i => jel ? 1 + .9 * smooth(.9, 1, i / (nu - 1)) : tall ? 1 + 1.5 * (1 - smooth(.06, .24, i / (nu - 1))) : 1, W = i => w0 * (1 + .3 * mk.c) * (1.35 - .6 * i / (nu - 1)) * foot(i), fac = (i, j) => mk.c ? (1 + .3 * mk.c) * mk.thick(pow(i / (nu - 1), .85), TAU * j / nv) : 1, T = i => F.map((_, j) => (1.35 - .6 * i / (nu - 1)) * foot(i) * fac(i, j) + (fine ? (rib[i * nv + j] - .5) * p.ribD * 1.1 * pow(i / (nu - 1), .6) : 0));
  const half = p.ribs ? Math.ceil(nv / max(p.ribs, 12) / 2) : 3, KA = room(M, N, -1, i => W(i) / 2, half), KB = room(M, N, 1, i => W(i) / 2, half);
  if (mk.c) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const s = pow(i / (nu - 1), .85), k = i ? j : 0, a = TAU * k / nv, t = mk.thick(s, a); KA[i][j] *= t * mk.skin(s, a, 0); KB[i][j] *= t * mk.skin(s, a, 1); }
  const u = i => pow(i / (nu - 1), .85), at = (i, s) => M[i].map((q, j) => { const n = N[i][j], k = s < 0 ? -KA[i][j] : KB[i][j]; return [q[0] + n[0] * k, q[1] + n[1] * k, q[2] + n[2] * k]; });
  for (let i = 0; i < nu; i++) rows.push({P:at(i, -1), u:u(i), side:0, T:T(i), F});
  const e = nu - 1;
  for (let k = 1; k < 9; k++) { const a = PI * k / 9; rows.push({P:M[e].map((q, j) => { const n = N[e][j], t = norm(sub(q, M[e - 1][j])), ka = KA[e][j], kb = KB[e][j], h = (ka + kb) / 2, m = (kb - ka) / 2; return [0, 1, 2].map(c => q[c] + n[c] * (m - h * cos(a)) + t[c] * min(ka, kb) * sin(a)); }), u:1, side:k / 9, T:T(e), F}); }
  for (let i = nu - 1; i >= 0; i--) rows.push({P:at(i, 1), u:u(i), side:1, T:T(i), F});
  if (tall) for (const R of rows) { const i = R.side === 0 ? rows.indexOf(R) : R.side === 1 ? 2 * nu + 7 - rows.indexOf(R) : e; R.U = F.map((_, j) => cl(R.u + du[i * nv + j])); R.F = F.map(f => f + .45 * R.u); }
  const c = M[nu >> 1][0], a = rows[nu >> 1].P[0];
  return {rows, nv, sc, out:[nu >> 1, 0, sub(a, c)], ...(jel ? {bulb:[[0, 0, -zt * .72], [0, 0, -zt * .42], .16]} : {}), across:(x, y) => { const i = 3 + Math.floor(x * (nu - 5)), j = Math.floor(y * nv); return [i, j, 2 * nu + 7 - i, j]; }};
}
function fan(p, seed, lo) {
  const nu = lo ? 60 : 130, nv = lo ? max(360, p.ribs * 12) : max(800, p.ribs * 28), r = rng(seed), h = p.hand * 2, a = r() * TAU, b = r() * TAU, c = r() * TAU, d = r() * TAU;
  const Th = (35 + 75 * p.spread) * PI / 180, rows = [], wob = wobble(seed, .05 * p.hand), mk = maker(seed, p.craft || 0), sz = p.size / 10, sc = sz / (2 * 3.1 * sin(min(Th, PI / 2))), tk = p.wall / 100 / sc / .24, rd = ribAmp(p, 34) * 2, D = p.depth * 2, rf = .1 * h + .32 * p.ruffle;
  const mid = (U, v) => { const A = Th * v * (1 + .06 * U), R = .25 + 3 * U, x = U * sin(A); return [R * sin(A), -R * cos(A) * .93, D * 1.15 * pow(max(U, 0), 2.1) + .34 * D * x * x + rf * U ** 3 * sin(5.2 * A + d)]; };
  for (let i = 0; i < nu; i++) {
    const s = i / (nu - 1), e = pow(1 - pow(1 - cl(s / .035), 2), .5) * pow(1 - pow(1 - cl((1 - s) / .035), 2), .5), P = [], T = [], F = [];
    for (let j = 0; j < nv; j++) {
      const f = TAU * j / nv, c0 = cos(f), v = Math.sign(c0) * (1 - pow(1 - abs(c0), .75)), sg = sin(f);
      const rib = p.ribs ? ridge(p.ribs / 2 * PI * (v + .05 * h * .6 * sin(3 * v + a) + .03 * h * .6 * sin(7 * v) + (mk.turn(v * 3) - v * 3) / 2.2), .7) * mk.rib(v * 3) : .5;
      const rim = 1 + h * (.05 * sin(2.3 * v + b) + .035 * sin(9 * v + c) + .03 * sin(23 * v + d)) + .045 * rd * (rib - .5), U = mk.rim(s, v * 3) * rim;
      const t = min((.05 + .1 * pow(cl(1 - U), 1.5) + .13 * (rd * rib + (1 - min(rd, 1)) * .5) * cl(U * 1.6) * (1 - .35 * U)) * tk, .26) * (mk.c ? (1 + .2 * mk.c) * mk.thick(s, v * 3) * mk.skin(s, v * 3, sg > 0 ? 0 : 1) : 1), o = t * Math.sign(sg) * pow(abs(sg), .35) * e;
      const q = mid(U, v), du = sub(mid(U + .004, v), mid(U - .004, v)), dv = sub(mid(U, v + .004), mid(U, v - .004)), n = norm(cross(dv, du)); if (n[2] < 0) { n[0] *= -1; n[1] *= -1; n[2] *= -1; }
      for (let k = 0; k < 3; k++) q[k] += n[k] * o; wob(q); P.push(q); T.push(max(.15, 2 * t * max(e, .2) / (.24 * tk))); F.push((v + 1) / 2);
    }
    rows.push({P, u:s, side:null, S:F.map((_, j) => sin(TAU * j / nv) > 0 ? 1 : 0), T, F});
  }
  return {rows, nv, sc, out:[nu >> 1, nv >> 2, [0, 0, 1]], open:true, across:(x, y) => { const i = Math.floor((.06 + .88 * x) * nu), j = Math.floor((.06 + .38 * y) * nv); return [i, j, i, nv - j]; }};
}
function tower(p, seed, lo) {
  const ribs = min(p.ribs, 24), per = max(5, ribs || 5), n = Math.round((lo ? 70 : 170) * p.turns) + 40, nv = lo ? 36 : 72, r = rng(seed), h = p.hand * 2, a = r() * TAU, wob = wobble(seed, .07 * p.hand), mk = maker(seed, p.craft || 0);
  const gq = 1 + 1.9 * p.taper, H = 1.2 + 4.2 * p.depth, Rk = .36 + .5 * p.coil, swell = ribs ? 1 + .42 * p.ribD * min(1, 14 / ribs) : 1, pitch = H * (1 - exp(-gq / p.turns)), tube = min(.47, .54 * pitch / swell, .54 * hypot(2 * Rk, pitch / 2)), C = [], rad = [], rb = [];
  for (let i = 0; i < n; i++) {
    const q = i / (n - 1), th = TAU * p.turns * q, g = exp(gq * (q - 1)) * (1 - .9 * pow(1 - cl(q / .1), 3) * .2);
    C.push([Rk * g * cos(th), Rk * g * sin(th), -H * g]);
    const tip = sqrt(1 - pow(1 - cl(q / .015), 2)), fl = 1 + .32 * cl((q - .965) / .035) ** 2;
    rad.push(tube * g * tip * fl * (1 - .10 * (mk.c + mk.along(th * .9, 0)) * cl((1 - q) / .06))); rb.push(ribs ? pow(max(0, cos(th * per + .3 * h * sin(th * 1.7 + a) + .8 * mk.along(th * .7, 1))), 5) * (1 - .3 * (mk.c + mk.along(th * 1.9, 2))) : 0);
  }
  const ring = (i, k, rib) => {
    const t = norm(sub(C[min(i + 1, n - 1)], C[max(i - 1, 0)])), th = TAU * p.turns * i / (n - 1), e = [cos(th), sin(th), 0], dt = e[0] * t[0] + e[1] * t[1];
    for (let c = 0; c < 3; c++) e[c] -= t[c] * dt; norm(e); const b = cross(t, e);
    const P = []; for (let j = 0; j < nv; j++) { const v = TAU * j / nv, w = rad[i] * k * (1 + rib * p.ribD * .48 * min(1, 14 / max(ribs, 1)) * rb[i] * (.75 + .25 * cos(v))); P.push([0, 1, 2].map(c => C[i][c] + w * (cos(v) * e[c] + sin(v) * b[c]))); } return P;
  };
  const F = [...Array(nv)].map((_, j) => j / nv), rows = [], sc = p.size / 10 / (H + .6), full = F.map(() => 1);
  for (let i = 0; i < n; i++) rows.push({P:ring(i, 1, 1), u:i / (n - 1), side:0, T:full.map(() => 2 * rad[i] * (1 + .25 * p.ribD * rb[i])), F});
  const e = n - 1, wl = cl(p.wall / 100 / sc / rad[e], .08, .5), tg = norm(sub(C[e], C[e - 1])), hw = rad[e] * wl / 2;
  for (let k = 1; k < 9; k++) { const A = PI * k / 9, P = ring(e, 1 - wl / 2 + wl / 2 * cos(A), 0); for (const q of P) for (let c = 0; c < 3; c++) q[c] += tg[c] * hw * sin(A); rows.push({P, u:1, side:k / 9, T:full.map(() => hw * 2), F}); }
  const deep = Math.round(n * .42 / p.turns);   // the mouth runs back into the coil, narrowing as it goes
  for (let k = 0; k <= 60; k++) { const s = k / 60, i = Math.round(e - deep * s); rows.push({P:ring(i, (1 - wl) * (1 - .30 * s) * sqrt(max(1e-5, 1 - s ** 5)), 0), u:1 - .3 * s, side:1, T:full.map(() => .30 + .9 * smooth(0, .6, s)), F}); }
  for (const R of rows) for (const q of R.P) wob(q);
  const m = n >> 1; return {rows, nv, sc, out:[m, 0, sub(rows[m].P[0], rows[m].P[nv >> 1])], solid:true, across:(x, y) => { const i = Math.floor((.25 + .72 * (1 - .5 / p.turns) * sqrt(x)) * n), j = Math.floor(y * nv); return [min(i, n - deep - 12), j, min(i, n - deep - 12), (j + (nv >> 1)) % nv]; }};
}
// A lamp: one wide ribbon of glass wound upward around a light, each turn flaring a little over the one below
function lamp(p, seed, lo) {
  const nt = min(p.turns, 5), gap = min(1, 3 / nt / 1.2), ru = p.ruffle * gap * gap, n = Math.round((lo ? 60 : 150) * nt) + 30, nv = lo ? 64 : 150, r = rng(seed), h = p.hand * 2, ph = [...Array(10)].map(() => r() * TAU), mk = maker(seed, p.craft || 0), wob = wobble(seed, .05 * p.hand);
  const H = 3, Rb = .62 + .75 * p.depth, pitch = H / nt, hw = pitch * .5 * (1.35 - .17 * smooth(2.2, 4, nt) * (1 - p.coil) - .95 * p.coil), fl = .15 + .13 * min(pitch, 1.6), sc = p.size / 10 / (H + .1), tk = min(p.wall / 100 / sc, .13 * min(pitch, 1.2)), rb = ribAmp(p, 24) * gap, rows = [], F0 = [...Array(nv)];
  const prof = t => Rb * (1 - .80 * p.taper * pow(cl(t), 1.7)) * (.80 + .34 * sin(PI * cl(.08 + t * .92)));
  const mid = (q, s) => {
    const th = TAU * nt * q, sw = p.sway || 0, far = exp(-(((th - TAU * nt * (.42 + .2 * sin(ph[4]))) / 1.15) ** 2)), zc = H * (q + sw * .055 * sin(TAU * q * 1.4 + ph[5]) * sin(PI * q)), end = smooth(0, .10, q) * .86 + .14, top = smooth(1, .80, q) * .93 + .07, w = hw * end * top * (1 + .16 * h * sin(th * .61 + ph[0]) + .10 * mk.along(th * .5, 0)) * (1 + sw * (.34 * sin(th * .83 + ph[6]) - .12 + .30 * far));
    const wave = (o, k) => ru * .17 * (sin(3.3 * th / 1.7 + ph[o]) + .6 * sin(7.1 * th / 1.7 + ph[o + 1])) + k * .03 * h * gap * sin(1.7 * th + ph[o + 2]), lo1 = max(zc - w + wave(1, 1) * smooth(.08, .5, zc - w), 0), hi = max(min(zc + w, H + .15 * sin(th + ph[9])) + wave(4, 1) * end + mk.c * gap * .05 * (sin(3.7 * th + ph[5]) + .7 * sin(8.3 * th + ph[6])) * end, lo1 + .10), z = lo1 + (hi - lo1) * s, wd = min(1, (hi - lo1) / (2 * hw));
    const rib = p.ribs ? ridge(th * p.ribs / 2 + 1.2 * s, .8) * mk.rib(th) : .5, R = prof(z / H) * (1 + sw * (.16 * sin(th * .57 + ph[7]) + .42 * far)) + fl * wd * (.10 + 1.15 * sin(PI * pow(s, .72)) - 1.0 * s * s + .30 * ru * (1 - s) ** 3 * sin(5 * th / 1.3 + ph[7])) + rb * .09 * (rib - .5) * sin(PI * s) + .05 * h * sin(th * 1.3 + ph[8]) + mk.c * wd * (.030 * sin(2.3 * th + 2.6 * s + ph[1]) + .018 * sin(5.1 * th - 4 * s + ph[2]));   // worked with a wooden block, never quite round
    return [R * cos(th) + .22 * p.lean * z * z / H, -R * sin(th), z, rib]; };
  for (let i = 0; i < n; i++) { const q = i / (n - 1), th = TAU * nt * q, e = pow(1 - pow(1 - cl(q / .012), 2), .5) * pow(1 - pow(1 - cl((1 - q) / .012), 2), .5), P = [], T = [], U = [], S = [];
    for (let j = 0; j < nv; j++) { const f = TAU * j / nv, c0 = cos(f), a = Math.sign(c0) * (1 - pow(1 - abs(c0), .8)), sg = sin(f), s = .5 + .5 * a, m = mid(q, s), d1 = sub(mid(min(q + .0008, 1), s), mid(max(q - .0008, 0), s)), d2 = sub(mid(q, min(s + .004, 1)), mid(q, max(s - .004, 0))), g = norm(cross(d2, d1)); d1.length = 3; if (g[0] * cos(th) - g[1] * sin(th) < 0) for (let k = 0; k < 3; k++) g[k] *= -1;
      const t = tk * (p.heart ? 1.15 - .35 * s + p.heart * (.30 - 1.0 * smooth(.25, 1, abs(2 * s - 1))) : 1.15 - .35 * s) * (mk.c ? (1 + .3 * mk.c) * mk.thick(.3 + .7 * s, th) * mk.skin(.3 + .7 * s, th, sg > 0 ? 0 : 1) : 1), o = .5 * t * Math.sign(sg) * pow(abs(sg), .35) * e; m.length = 3; for (let k = 0; k < 3; k++) m[k] += g[k] * o; wob(m); P.push(m); T.push(t / tk); U.push(p.heart ? abs(2 * s - 1) : s); S.push(sg > 0 ? 0 : 1); }
    rows.push({P, u:0, U, side:null, S, T, F:F0.map(() => th / TAU)}); }
  const ax = z => [.22 * p.lean * z * z / H, 0, z];
  return {rows, nv, sc, out:[n >> 1, nv >> 2, [0, 0, 1]], open:true, bulb:[ax(.24 * H), ax(.60 * H), min(.20, prof(.6) * .32)], across:(x, y) => { const i = Math.floor((.06 + .88 * x) * n), j = Math.floor((.06 + .38 * y) * nv); return [i, j, i, nv - j]; }};
}
// One hollow drop of air at o, stretched along e2
function drop(out, had, o, e1, e2, size, pull, u, f) {
  const e3 = cross(e1, e2), L = size * pull, A = 10, B = 7, {pos, nrm, att, idx} = out, base = pos.length / 3; if (size < .002 || had.some(h => hypot(o[0] - h[0], o[1] - h[1], o[2] - h[2]) < (L + h[3]) * 1.05)) return; had.push([...o, L]);
  for (let m = 0; m <= B; m++) for (let l = 0; l < A; l++) { const h = PI * m / B, w = TAU * l / A, z = [cos(h), sin(h) * cos(w), sin(h) * sin(w)]; for (let q = 0; q < 3; q++) pos.push(o[q] + e2[q] * z[0] * L + e1[q] * z[1] * size * .9 + e3[q] * z[2] * size);
    const nn = norm([0, 1, 2].map(q => e2[q] * z[0] / L + e1[q] * z[1] / size / .9 + e3[q] * z[2] / size)); nrm.push(-nn[0], -nn[1], -nn[2]); att.push(u, f, 0, .001); }   // the air is inside, so the skin faces inward
  for (let m = 0; m < B; m++) for (let l = 0; l < A; l++) { const p0 = base + m * A + l, p1 = base + m * A + (l + 1) % A, p2 = p0 + A, p3 = p1 + A; if (m) idx.push(p0, p2, p1); if (m < B - 1) idx.push(p1, p2, p3); }
}
// Small bubbles trapped between the two skins: real hollow drops, stretched the way the glass was pulled
function bubbles(g, p, seed, sc, off) {
  const r = rng(seed + 907), c = p.craft, n = Math.round(c * (g.solid ? 70 : 80)), out = {pos:[], nrm:[], att:[], idx:[]}, W = q => [q[0] * sc - off[0], q[2] * sc - off[1] + .003, -q[1] * sc - off[2]];
  const had = [], cu = [r(), r()];   // most of them gather in one or two places, as they do in a real gather
  for (let k = 0; k < n; k++) {
    let x = r(), y = r(); const s = r(), v = r(), st = r(), pull = r(); if (k % 3) { y = (cu[k % 2] + (y - .5) * .34 + 1) % 1; } if (!g.solid) x = .12 + .84 * sqrt(x);
    const [i, j, i2, j2] = g.across(x, y), R = g.rows[i], a = W(R.P[j]), b = W(g.rows[i2].P[j2]), a2 = W(g.rows[i + 1].P[j]), d = sub(b, a), th = hypot(...d), size = min((.006 + .024 * s ** 2.4) * (g.solid ? 1.4 : 1) * min(1, p.size / 24), th * .33); if (size < .002) continue;
    const t = .36 + .28 * v, o = [0, 1, 2].map(q => a[q] + d[q] * t), e1 = norm(d.slice()), e2 = sub(a2, a), dt = e2[0] * e1[0] + e2[1] * e1[1] + e2[2] * e1[2]; for (let q = 0; q < 3; q++) e2[q] -= e1[q] * dt; norm(e2); drop(out, had, o, e1, e2, size, 1 + 1.1 * pull * st, R.u, R.F[j]);
  }
  return {pos:new Float32Array(out.pos), nrm:new Float32Array(out.nrm), att:new Float32Array(out.att), idx:new Uint32Array(out.idx)};
}
// Sea squirt: a slumped, blown body with one to three open necks. It is described as distance to the glass, then skinned
function squirt(p, ds, lo) {
  const seed = p.seed + ds * 101, r = rng(seed), h = p.hand * 2, c = p.craft || 0, mk = maker(seed, c), zs = .72 + .62 * p.depth, sc = p.size / 10 / (2.33 * zs), s2 = p.slump, wob = wobble(seed, .07 * p.hand), w = min(p.wall / 100 / sc * 1.1, .15), q = [0, 0, 0], ph = [...Array(8)].map(() => r() * TAU);
  const su = (a, b, k) => { const t = cl(.5 + .5 * (b - a) / k); return b * (1 - t) + a * t - k * t * (1 - t); }, rd = (a, b, k) => -su(-a, -b, k);
  const ell = (x, y, z, a, b, d, e, f, g) => (hypot((x - a) / e, (y - b) / f, (z - d) / g) - 1) * min(e, f, g);
  const cap = (x, y, z, a, b, ra, rb) => { const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], t = cl(((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / (X * X + Y * Y + Z * Z)); return hypot(x - a[0] - X * t, y - a[1] - Y * t, z - a[2] - Z * t) - ra - (rb - ra) * t; };
  const spin = (v, a) => [v[0] * cos(a) - v[1] * sin(a), v[0] * sin(a) + v[1] * cos(a), v[2]], j = a => (r() - .5) * a * h, necks = [];
  { const x = j(.2), z = j(.16); necks.push({p:[[.12, 0, 1.55], [.10 + x * .5, 0, 2.02], [-.06 + x, -.03, 2.40 + z]], t:[-.05 + x, 0, 2.33 + z], d:norm([-.35 + x, -.05, 1]), R:[.30, .215, .27], k:.2, e:.11}); }
  for (const [n, a, m, low] of [[2, j(.9), 1, 0], [3, 2.7 + j(.6), .86, .16]]) if (p.necks >= n) { const g = m * (1 + j(.14)), P = v => spin([v[0] * g, v[1], v[2] - low], a); necks.push({p:[P([.35, 0, 1.05]), P([.78, -.05, 1.42]), P([.98, -.12, 1.72])], t:P([.92, -.1, 1.64]), d:norm(spin([.62, -.15, .85], a)), R:[.27, .175, .215], k:.3, e:.10}); }
  const mapq = (x, y, z) => { q[0] = x - .30 * p.lean * z; q[1] = y; q[2] = z / zs; wob(q); };
  const outer = () => { const [x, y, z] = q; let b = su(ell(x, y, z, 0, 0, .72, .70 + .2 * s2, .60 + .16 * s2, .80 - .2 * s2), ell(x, y, z, .10, .02, 1.25, .52, .46, .62), .30); b = su(b, ell(x, y, z, -.12 - .44 * s2, -.06, .42, .52, .56, .40), .25);
    for (const n of necks) b = su(b, su(cap(x, y, z, n.p[0], n.p[1], n.R[0], n.R[1]), cap(x, y, z, n.p[1], n.p[2], n.R[1], n.R[2]), .08), n.k);
    if (p.ribs && p.ribD) { const a = Math.atan2(y, x); b -= .05 * ribAmp(p, 16) * pow(abs(cos(a * p.ribs / 2 + .5 * sin(2 * a) + 1.1 * z)), .8) * smooth(.25, .9, z) * (1 - smooth(1.2, 1.65, z)) * (1 - smooth(.5, .8, hypot(x, y) - .2)); } return b; };
  const thick = () => { const [x, y, z] = q; return w * (1 + c * .32 * (.6 * sin(2.3 * x + 1.7 * z + ph[0]) + .5 * sin(2.9 * y - 2.1 * z + ph[1]) + .3 * sin(5 * z + 3 * x + ph[2]))) + 2.3 * w * (1 - smooth(.10, .55, z)); };
  // Breath and tools leave faint waves in the outer skin, so reflections wander
  const ripple = (x, y, z) => c ? c * .011 * (sin(5.2 * z + 2.1 * x + ph[3]) + .8 * sin(6.1 * y - 3.4 * z + ph[4]) + .6 * sin(8.3 * x + 4.7 * z + ph[5])) * smooth(.12, .5, z) : 0;
  const cutAt = (n, k) => { const [x, y, z] = q, X = x - n.t[0], Y = y - n.t[1], Z = z - n.t[2]; return [X * n.d[0] + Y * n.d[1] + Z * n.d[2] + (.3 + 1.6 * p.ruffle) * .09 * (sin(5 * X + 3 + k) + sin(6 * Y + k)), hypot(X, Y, Z)]; };
  const solid = (x, y, z) => { mapq(x, y, z); const o = outer(); let s = rd(o + ripple(x, y, z), -(o + thick()), .07); for (let k = 0; k < necks.length; k++) { const [a, d] = cutAt(necks[k], k); if (a > -.3 && d < .8) s = rd(s, min(a, .66 - d), necks[k].e); } return rd(s, .03 - z, .03); };
  // Net of points over the surface, skipping everything that is clearly only air
  const H = lo ? .056 : .031, zt = 2.62 * zs + .1, sh = .30 * abs(p.lean) * zt, x0 = -1.5 - sh, y0 = -1.35, z0 = -.06, nx = Math.ceil((3 + 2 * sh) / H), ny = Math.ceil(2.7 / H), nz = Math.ceil((zt + .06) / H), A = new Float32Array(nx * ny * nz).fill(1), B = 4, far = H * B * .9;
  for (let k = 0; k < nz; k += B) for (let jj = 0; jj < ny; jj += B) for (let i = 0; i < nx; i += B) { mapq(x0 + (i + 1.5) * H, y0 + (jj + 1.5) * H, z0 + (k + 1.5) * H); const o = outer(); if (o > far * 1.5 + .03 || o < -3.7 * w - far * 1.5 - .05) continue;
    for (let c2 = k; c2 < min(k + B, nz); c2++) for (let b = jj; b < min(jj + B, ny); b++) for (let a = i; a < min(i + B, nx); a++) A[a + nx * (b + ny * c2)] = solid(x0 + a * H, y0 + b * H, z0 + c2 * H); }
  const id = new Int32Array(nx * ny * nz).fill(-1), V = [], T = [], sx = 1, sy = nx, sz = nx * ny, E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let b = 0; b < ny - 1; b++) for (let a = 0; a < nx - 1; a++) { const o = a + sy * b + sz * k; let m = 0; for (let e = 0; e < 8; e++) if (A[o + (e & 1) + (e >> 1 & 1) * sy + (e >> 2) * sz] < 0) m |= 1 << e; if (!m || m === 255) continue;
    let X = 0, Y = 0, Z = 0, n = 0; for (const [e, f] of E) { if ((m >> e & 1) === (m >> f & 1)) continue; const u = A[o + (e & 1) + (e >> 1 & 1) * sy + (e >> 2) * sz], v = A[o + (f & 1) + (f >> 1 & 1) * sy + (f >> 2) * sz], t = u / (u - v); X += (e & 1) * (1 - t) + (f & 1) * t; Y += (e >> 1 & 1) * (1 - t) + (f >> 1 & 1) * t; Z += (e >> 2) * (1 - t) + (f >> 2) * t; n++; }
    id[o] = V.length; V.push([x0 + (a + X / n) * H, y0 + (b + Y / n) * H, z0 + (k + Z / n) * H]); }
  for (let k = 1; k < nz - 1; k++) for (let b = 1; b < ny - 1; b++) for (let a = 1; a < nx - 1; a++) { const o = a + sy * b + sz * k, s = A[o] < 0; for (const [d, u, v] of [[sx, sy, sz], [sy, sz, sx], [sz, sx, sy]]) { if (s === A[o + d] < 0) continue; const i = id[o], i1 = id[o - u], i2 = id[o - u - v], i3 = id[o - v]; if (i < 0 || i1 < 0 || i2 < 0 || i3 < 0) continue; if (s) T.push([i, i1, i2], [i, i2, i3]); else T.push([i, i2, i1], [i, i3, i2]); } }
  // Settle every point onto the true surface and read its direction, place and wall there
  const N = [], at = [], e = .004; for (const v of V) { let g; for (let t = 0; t < 2; t++) { const d = solid(...v); g = [solid(v[0] + e, v[1], v[2]) - d, solid(v[0], v[1] + e, v[2]) - d, solid(v[0], v[1], v[2] + e) - d].map(x => x / e); const l = max(g[0] ** 2 + g[1] ** 2 + g[2] ** 2, .25), m = cl(d / l, -H * .5, H * .5); if (!t) for (let a = 0; a < 3; a++) v[a] -= g[a] * m; }
    N.push(norm(g)); mapq(...v); const o = outer(), t = thick(), z = q[2], x = q[0] - .12 * smooth(.3, 1.5, z) + .18 * smooth(1.6, 2.4, z); let u = .8 * z / 2.33; necks.forEach((n, k) => { const [a, d] = cutAt(n, k); u = -su(-u, -(1 - .5 * max(-a, d * .8 - .3, 0)), .08); }); at.push([cl(u), Math.atan2(q[1], x) / TAU + .5, smooth(.3, .7, -o / t), min(t / w, 2.4)]); }
  const V0 = V.map(v => v.slice()), N0 = N.map(n => n.slice()), lo3 = [1e9, 1e9, 1e9], hi3 = [-1e9, -1e9, -1e9], turn = (r() - .5) * .9 * (ds ? 1 : .2); for (const a of [V, N]) for (const v of a) { rot(v, 0, 1, turn); const y = v[1]; v[1] = v[2]; v[2] = -y; } for (const v of V) for (let a = 0; a < 3; a++) { v[a] *= sc; lo3[a] = min(lo3[a], v[a]); hi3[a] = max(hi3[a], v[a]); }
  const mx = (lo3[0] + hi3[0]) / 2, mz = (lo3[2] + hi3[2]) / 2; for (const v of V) { v[0] -= mx; v[1] -= lo3[1] - .003; v[2] -= mz; }
  // Where the way around closes, points are doubled so threads and color meet cleanly
  const twin = new Map(), tw = i => { if (!twin.has(i)) { twin.set(i, V.length); V.push(V[i]); N.push(N[i]); at.push([at[i][0], at[i][1] + 1, at[i][2], at[i][3]]); } return twin.get(i); }, idx = []; const solidN = V.length;
  for (const t of T) { let z = t; const f = z.map(i => at[i][1]), m = max(...f); if (m - min(...f) > .5) z = z.map((i, n) => m - f[n] > .5 ? tw(i) : i); idx.push(...z); }
  const out = {pos:V.flat(), nrm:N.flat(), att:at.flat(), idx}, had = [], rb = rng(seed + 907);
  for (let k = 0, n = Math.round(c * 210); k < n; k++) { let i = 0; for (let t = 0; t < 9; t++) { i = Math.floor(rb() * solidN); if (at[i][2] < .05 && at[i][0] < .9 && rb() > .7 * at[i][0]) break; } const a = rb(), b = rb(), st = rb(); if (at[i][2] > .05 || N[i][1] < -.75) continue; const th = at[i][3] * w * sc, n0 = N[i], free = -solid(...V0[i].map((v, q) => v - N0[i][q] * th / sc * (.30 + .24 * a))) * sc; if (free < .006) continue; const o = [0, 1, 2].map(q => V[i][q] - n0[q] * th * (.30 + .24 * a)), up = [0, 1, 0], d = n0[1]; drop(out, had, o, n0, norm([-n0[0] * d, 1 - n0[1] * d, -n0[2] * d]), min((.009 + .034 * b ** 2.2) * min(1, p.size / 24), free * .8 / (1 + .8 * st)), 1 + .8 * st, at[i][0], at[i][1]); }
  return {pos:new Float32Array(out.pos), nrm:new Float32Array(out.nrm), att:new Float32Array(out.att), idx:new Uint32Array(out.idx), sc, solid:false, arms:null, size:[hi3[0] - lo3[0], hi3[1] - lo3[1], hi3[2] - lo3[2]]};
}
function build(p, ds = 0, over = false, lo = false) {
  if (p.form === 'squirt') return squirt(p, ds, lo);
  const seed = p.seed + ds * 101, g = p.form === 'fan' ? fan(p, seed, lo) : p.form === 'tower' ? tower(p, seed, lo) : p.form === 'lamp' ? lamp(p, seed, lo) : sheet(p, seed, lo), {rows, nv, sc} = g, nr = rows.length, r = rng(seed + 5);
  const turn = (r() - .5) * .9 * (ds ? 1 : .35);
  // Pose: bowls sit with a slight lean; turned over, a shell shows its back and a tower stands up
  const pose = q => {
    if (p.form === 'fan') { rot(q, 1, 2, over ? -1.25 : -.5); rot(q, 0, 1, PI + .42 + turn); }
    else if (p.form === 'tower') { if (!over) { rot(q, 2, 0, 1.23); rot(q, 0, 1, -.45 + turn); } }
    else if (p.form === 'cockle') { rot(q, 2, 0, PI); rot(q, 1, 2, over ? .62 : PI + .6); rot(q, 0, 1, (over ? .3 : -.3) + turn); }
    else if (p.form === 'jelly') { rot(q, 0, 1, .35 + turn); }
    else if (p.form === 'whelk' || p.form === 'lamp') rot(q, 0, 1, .35 + turn);
    else { rot(q, 1, 2, (over ? PI : 0) + .2 * p.hand); rot(q, 0, 1, .35 + turn); }
    return q;
  };
  for (const R of rows) for (const q of R.P) pose(q);
  const S1 = nv + 1, pos = new Float32Array(nr * S1 * 3), nrm = new Float32Array(nr * S1 * 3), att = new Float32Array(nr * S1 * 4), idx = new Uint32Array((nr - 1) * nv * 6);
  const P = (i, j) => rows[i].P[(j + nv) % nv], lo3 = [1e9, 1e9, 1e9], hi3 = [-1e9, -1e9, -1e9], nn = [];
  for (let i = 0; i < nr; i++) for (let j = 0; j < nv; j++) {
    const q = P(i, j), A = [q[0], q[2], -q[1]]; for (let c = 0; c < 3; c++) { A[c] *= sc; lo3[c] = min(lo3[c], A[c]); hi3[c] = max(hi3[c], A[c]); }
    const u = sub(P(min(i + 1, nr - 1), j), P(max(i - 1, 0), j)), v = sub(P(i, j + 1), P(i, j - 1)); nn.push(norm(cross(u, v)));
  }
  // Ends of the grid collapse to a point: give them their neighbors' average direction
  for (const [a, b] of [[0, 1], [nr - 1, nr - 2]]) if (!g.open) { const s = [0, 0, 0]; for (let j = 0; j < nv; j++) for (let c = 0; c < 3; c++) s[c] += nn[b * nv + j][c]; norm(s); for (let j = 0; j < nv; j++) nn[a * nv + j] = s; }
  // Which way is out: the sign of the volume the whole skin encloses, so one odd fold can't turn a piece inside out
  let vol = 0; const o3 = P(0, 0), tri = (a, b, c) => { const A = sub(a, o3), B = sub(b, o3), C = sub(c, o3), D = cross(B, C); return A[0] * D[0] + A[1] * D[1] + A[2] * D[2]; };
  for (let i = 0; i < nr - 1; i++) for (let j = 0; j < nv; j++) vol += tri(P(i, j), P(i + 1, j), P(i + 1, j + 1)) + tri(P(i, j), P(i + 1, j + 1), P(i, j + 1));
  const sgn = vol < 0 ? -1 : 1, mx = (lo3[0] + hi3[0]) / 2, mz = (lo3[2] + hi3[2]) / 2;
  for (let i = 0; i < nr; i++) for (let j = 0; j <= nv; j++) {
    const k = i * S1 + j, q = P(i, j), n = nn[i * nv + j % nv], R = rows[i], jj = j % nv;
    pos[k * 3] = q[0] * sc - mx; pos[k * 3 + 1] = q[2] * sc - lo3[1] + .003; pos[k * 3 + 2] = -q[1] * sc - mz;
    nrm[k * 3] = n[0] * sgn; nrm[k * 3 + 1] = n[2] * sgn; nrm[k * 3 + 2] = -n[1] * sgn;
    att[k * 4] = R.U ? R.U[jj] : R.u; att[k * 4 + 1] = j === nv && !g.open ? R.F[0] + 1 : R.F[jj]; att[k * 4 + 2] = R.side === null ? R.S[jj] : p.form === 'cockle' ? 1 - R.side : R.side; att[k * 4 + 3] = R.T[jj];
  }
  let w = 0;
  for (let i = 0; i < nr - 1; i++) for (let j = 0; j < nv; j++) {
    const a = i * S1 + j, b = a + S1, c = b + 1, d = a + 1;
    if (sgn > 0) { idx[w++] = a; idx[w++] = b; idx[w++] = c; idx[w++] = a; idx[w++] = c; idx[w++] = d; } else { idx[w++] = a; idx[w++] = c; idx[w++] = b; idx[w++] = a; idx[w++] = d; idx[w++] = c; }
  }
  const bulb = g.bulb ? (() => { const [a, b, br] = g.bulb, w = q => { pose(q); return [q[0] * sc - mx, q[2] * sc - lo3[1] + .003, -q[1] * sc - mz]; }, A = w(a), B = w(b); return {a:A, b:B, r:br * sc}; })() : null;
  const bub = p.craft ? bubbles(g, p, seed, sc, [mx, lo3[1], mz]) : null;
  const plus = (a, b) => { const o = new a.constructor(a.length + b.length); o.set(a); o.set(b, a.length); return o; }, nb = pos.length / 3;
  return {...(bub ? {pos:plus(pos, bub.pos), nrm:plus(nrm, bub.nrm), att:plus(att, bub.att), idx:plus(idx, bub.idx.map(k => k + nb))} : {pos, nrm, att, idx}), sc, bulb, solid:!!g.solid, arms:p.form === 'star' ? armsOf(p, seed).map(k => { const mk = maker(seed, p.craft || 0); let f = k.a; for (let i = 0; i < 12; i++) f += k.a - mk.turn(f); return f; }) : null, size:[hi3[0] - lo3[0], hi3[1] - lo3[1], hi3[2] - lo3[2]]};
}
return {build, rng, loose};
})();
if (typeof module !== 'undefined') module.exports = Forms;
