// Glass rendering. Clear glass: each wall a ray crosses takes away light by its real thickness, then the nearest
// surface bends that view. Opaque and pearl glass: patterns, soft shadow and, if wanted, a thin-film luster.
// big: laptops and desktops get finer light and shadow maps and smoother edges; phones get a lighter set
function Renderer3D(canvas, THREE, big = false) {
const gl = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, powerPreference:'high-performance'});
gl.outputEncoding = THREE.LinearEncoding; gl.toneMapping = THREE.NoToneMapping; gl.autoClear = false;
const V3 = THREE.Vector3, V4 = THREE.Vector4, lin = h => { const c = new THREE.Color(h); return new V3(c.r, c.g, c.b).toArray().map((v, i) => { const s = parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255; return s < .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }); };
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 200), qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const LR = big ? 2048 : 1024, TOP = Math.min(4, gl.capabilities.maxSamples || 4), rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, {type:THREE.HalfFloatType, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, ...o});
const rtB = rt(4, 4, {samples:TOP}), rtL = rt(LR, LR), rtH = rt(LR, LR), rtA = rt(256, 256), rtT = rt(LR, LR), rtL2 = rt(LR / 2, LR / 2), rtT2 = rt(LR / 2, LR / 2), rtA2 = rt(256, 256), rtH2 = rt(256, 256), rtT3 = rt(256, 256);
const G = { uL:{value:new V3(-.5, .8, .4)}, uC:{value:new V3(0, 0, 3)}, uCam:{value:new V3()}, uBack:{value:rtB.texture}, uLt:{value:rtL.texture}, uLt2:{value:rtL2.texture}, uHt:{value:rtH.texture}, uHt2:{value:rtH2.texture}, uAo:{value:rtA.texture}, uRes:{value:new THREE.Vector2(1, 1)}, uFloor:{value:new V3()}, uTop:{value:new V3()}, uCast:{value:1}, uPower:{value:1}, uFlat:{value:-1}, uY:{value:1}, uBa:{value:[new V4(), new V4(), new V4()]}, uBb:{value:[new V3(), new V3(), new V3()]}, uBn:{value:0}, uGl:{value:0}, uHid:{value:0} };

const COMMON = `precision highp float;
uniform vec3 uL, uC, uCam, uFloor, uTop; uniform sampler2D uBack, uLt, uLt2, uHt, uHt2, uAo; uniform vec2 uRes; uniform float uCast, uPower, uFlat, uY;
// Lamps: a small frosted light stands inside each one (ends of its axis, and its radius)
uniform vec4 uBa[3]; uniform vec3 uBb[3]; uniform int uBn; uniform float uGl, uHid; const vec3 WARM = vec3(1., .80, .56), GILT = vec3(2.3, 1.5, .68);
// Warm lining of a dark pearl lamp: pale and bright along the middle of the ribbon, close to the light, deepening to amber at its edges
vec3 gold(float u, float q) { float e = smoothstep(.15, 1., u); return mix(vec3(3.7, 2.75, 1.45), vec3(1.55, .78, .24), e) * clamp(1.15 - .12 * sqrt(q), .8, 1.1); }
vec3 toBulb(int i, vec3 p);
vec3 lampIn(vec3 p, vec3 n) { vec3 e = vec3(0.); for (int i = 0; i < 3; i++) if (i < uBn) { vec3 m = toBulb(i, p); float q = max(dot(m, m), .05); e += WARM * uGl / q * (.35 + .65 * abs(dot(n, m)) / sqrt(q)); } return e; }
vec3 bulbGlow(float k) { return vec3(1.15, .66, .28) * mix(.35, 1.25, k) * (.35 + .65 * min(uGl / 1.8, 1.4)); }
vec3 toBulb(int i, vec3 p) { vec3 a = uBa[i].xyz, b = uBb[i] - a; return a + b * clamp(dot(p - a, b) / dot(b, b), 0., 1.) - p; }
vec2 toMap(vec3 p) { vec2 q = p.xz - uL.xz / uL.y * p.y; return (q - uC.xy) / uC.z * .5 + .5; }
float box(vec3 d, vec3 c, vec3 up, vec2 h, float s) { vec3 x = normalize(cross(up, c)), y = cross(c, x); float k = dot(d, c); if (k < .02) return 0.; vec2 q = abs(vec2(dot(d, x), dot(d, y)) / k) - h; return smoothstep(s, -s, q.x) * smoothstep(s, -s, q.y); }
vec3 env(vec3 d, float s) {
  vec3 base = mix(uTop * .62, uTop * 1.05, smoothstep(-.1, .8, d.y)); base = mix(base, uFloor * .78, smoothstep(.06, -.12, d.y));
  base *= .55 + .45 * smoothstep(-1., .7, dot(normalize(d.xz + 1e-4), normalize(uL.xz)));
  vec3 l = normalize(uL), side = normalize(vec3(-l.z, .42, l.x)), top = normalize(vec3(.12, 1., -.2));
  float e = .035 + s;
  base *= 1. - .82 * box(d, normalize(vec3(-l.z + l.x * .55, .22, l.x + l.z * .55)), vec3(0., 1., 0.), vec2(.20, .9), e + .05) - .82 * box(d, normalize(vec3(-l.x, .25, -l.z)), vec3(0., 1., 0.), vec2(.34, .5), e + .08);
  base += uPower * vec3(1., .96, .9) * 9. * box(d, l, vec3(0., 1., 0.), vec2(.30, .24), e) * .3 / (e + .27);
  base += uPower * vec3(.9, .96, 1.) * 4.2 * box(d, side, vec3(0., 1., 0.), vec2(.13, .75), e);
  base += uPower * vec3(.9, .96, 1.) * 2.4 * box(d, normalize(vec3(l.z, .30, -l.x)), vec3(0., 1., 0.), vec2(.10, .6), e);
  base += uPower * .9 * box(d, top, vec3(0., 0., 1.), vec2(1., .6), .2 + s);
  return base;
}
vec3 neutral(vec3 c) { float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)), s = .76; if (p < s) return c; float d = 1. - s, n = 1. - d * d / (p + d - s); c *= n / p; float g = 1. - 1. / (.15 * (p - n) + 1.); return mix(c, vec3(n), g); }
vec4 show(vec3 c) { c = clamp(neutral(max(c, 0.)), 0., 1.); return vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.); }
vec3 backdrop(vec2 uv) { return uTop * mix(1., .55, smoothstep(.35, 1.25, distance(uv, vec2(.62, .45)))); }`;
const VERT = `attribute vec4 att; varying vec3 vP, vN; varying vec4 vA; void main() { vP = position; vN = normal; vA = att; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
// How the color was laid on by hand: it pools and thins, streaks outward from the heart, and the lip wrap wanders
const HAND = `uniform float uCraft, uCs;
float waves(float F, float s) { return (sin(F * 2. + s) + .8 * sin(F * 3. + s * 1.7) + .6 * sin(F * 5. + s * 2.9) + .45 * sin(F * 9. + s * .6)) / 1.9; }
float strand(float F, float u) { return sin(F * 17. + uCs + 2. * sin(F * 3. + uCs) + 1.5 * u) * sin(F * 31. + uCs * 1.3 - 2. * u); }
// Long, feathered pulls of color, each with its own reach
float pulls(float F, float s, float k) { float a = F + .10 * sin(F * 4. + s) + .05 * sin(F * 9. + s * 2.); return pow(clamp(.5 + .5 * sin(a * k + s), 0., 1.), 3.) * (.35 + .65 * (.5 + .5 * sin(F * 3. + s * 1.9))); }
uniform float uHeart;
vec3 laidOn(vec3 body, vec3 deep, vec3 lip, float u, float f, float deepR, float lipW, float solid) { float F = f * 6.28318, d = solid > .5 ? 1. - u : u;
  // On wings the color is drawn out along the current and melts from heart to edge, longest toward the tips
  if (uHeart < -1.5) return mix(body, mix(body, deep, .55), smoothstep(.34, 0., u) * .8 + .5 * smoothstep(.9, 1., u));   // a comb jelly is all but clear; a breath of color rests at the crown and the mouth
  if (uHeart < 0.) { float x = u * sin(F), q = u * cos(F) / sqrt(max(1. - x * x, .05)), w = .6 * sin(q * 5. + uCs) + .32 * sin(q * 11. + uCs * 1.7 + x * 1.5) + .08 * sin(q * 27. + uCs * 2.3 - x * 2.), v = u + uCraft * .11 * w * smoothstep(.1, .5, u) + .05 * sin(x * 3. + uCs);
    return mix(mix(deep, body, smoothstep(deepR * .25, deepR * 1.25, v)), lip, smoothstep(1. - lipW * 2.9, 1. - lipW * .7, v)); }
  if (uCraft <= 0.) { vec3 c = mix(deep, body, smoothstep(deepR * .35, deepR * 1.1 + .02, d)); return mix(c, lip, lipW > .001 ? smoothstep(1. - lipW * 1.15, 1. - lipW * .8, u) : 0.); }
  float w = solid > .5 ? .5 * sin(u * 31. + uCs) + .4 * sin(F + u * 47.) : waves(F, uCs) * smoothstep(0., .3, u); vec3 c = mix(deep, body, smoothstep(deepR * .35, deepR * 1.1 + .02 + .1 * uCraft, d + uCraft * .12 * w));
  float n = solid > .5 ? 3. : 13., p = pulls(F + .25 * u + (solid > .5 ? 9. * u : 0.), uCs, n), reach = deepR + .8 * p; c = mix(c, deep, uCraft * .8 * smoothstep(.25, .8, p) * smoothstep(reach, reach * .45, d));
  if (lipW < .001) return c; float run = pulls(F, uCs + 5., 11.), l = lipW * (1. + uCraft * (.5 * waves(F + 1., uCs + 4.) + 2.2 * smoothstep(.3, 1., run))), soft = uCraft * lipW * .6;
  return mix(c, lip, smoothstep(1. - l * 1.15 - soft, 1. - l * .8, u)); }
// Threads are one color, except on a comb jelly, where each row runs through three
vec3 threadC(vec3 c, vec3 deep, vec3 lip, float u, float f) { if (uHeart > -1.5) return c; float R = mod(floor(f * 8.), 8.), t = clamp(u * 1.15 + .22 * sin(R * 2.4 + uCs) - .05, 0., 1.); return t < .46 ? mix(deep, c, smoothstep(.12, .42, t)) : mix(c, lip, smoothstep(.50, .70, t)); }
// Fine threads laid on one by one, no two alike. They follow the piece from its foot toward the lip and stop where the maker let go
uniform float uThr, uRound, uMilk; uniform vec3 uThrC;
// A ribbon with a thick heart holds its milky layer there and runs clear toward both edges
float milkAt(float u) { return uMilk * (uHeart > 0. ? 1. - .9 * uHeart * smoothstep(.30, .92, u) : 1.); }
float h3(float x) { return fract(sin(x * 91.17 + uCs * 3.1) * 4375.85); }
float threads(float u, float f, float n, float wide, float round1) { n = floor(n + .5);
  // Comb rows: eight loose bundles of hair-fine threads that part and meet again, every thread its own length
  if (uHeart < -1.5) { float x = f * 8., R = floor(x), y = fract(x) - .5, o = 0.; R = mod(R, 8.);
    for (float k = 0.; k < 5.; k++) { float id = R * 5. + k, a = h3(id + 3.), b = h3(id + 41.), g = h3(id + 77.); if (k >= 1. + 4.4 * n / 48. * mix(.6, 1.3, h3(R + 7.))) continue; float l0 = mix(.05, .22, a), l1 = mix(.58, .93, b), t = (u - l0) / (l1 - l0); if (t < 0. || t > 1.) continue;
      float at = ((k - 2.) * .085 + .05 * (g - .5)) * pow(sin(3.1416 * t), .8) + .05 * sin(u * 7. + R * 1.7) + .02 * sin(u * 19. + id), d = abs(y - at) / 8. * 6.28318 * max(sin(min(u, .93) * 2.66), .12), w = wide * 1.8 * mix(.5, 1.35, g) * pow(max(sin(3.1416 * (t * .96 + .02)), 0.), .4) * (1. + .3 * sin(u * 55. + id * 3.)); o = max(o, smoothstep(w * 1.25, w * .7, d)); } return o; }
  if (uHeart < 0.) { float F = f * 6.28318, s = u * sin(F), m = sqrt(max(1. - s * s, .02)), N = floor(3. + n / 4.), y = u * cos(F) / m * N + .34 * sin(s * 2.6 + uCs) + .16 * sin(s * 6.1 + uCs * 2.), o = 0.;
    for (float c = -1.; c <= 1.; c++) { float i = floor(y) + c, a = h3(i + 11.), g = h3(i + 61.), b = h3(i + 29.), c0 = mix(-.34, .34, a), hl = mix(.22, .62, g), t = (s - c0) / hl; if (abs(t) > 1. || b < .18) continue; float d = abs(y - i - .5 - .6 * (b - .5) - .30 * t * (g - .5)) / N * m * .9, w = wide * mix(.45, 1.35, a) * pow(1. - t * t, .55) * (1. + .2 * sin(s * 30. + g * 9.)); o = max(o, smoothstep(w * 1.25, w * .7, d)); } return o * smoothstep(.97, .88, u); }
  if (uHeart > 0.) { float N = floor(2. + n / 7.), F = f * 6.28318, y = u * N + .55 * sin(F * .7 + uCs) + .30 * sin(F * 1.9 + uCs * 2.), i = floor(y), g = h3(i + 11.), b = h3(i + 61.); return smoothstep(1., .5, abs(y - i - .5 - .5 * (g - .5)) / N / (wide * mix(.7, 1.8, b)) * .42) * smoothstep(-.35, .25, sin(F * (.45 + .5 * g) + b * 6.28)) * smoothstep(.98, .86, u); } float x = f * n, i = floor(x), o = 0.;
  for (float c = -1.; c <= 1.; c++) { float id = mod(i + c, n), a = h3(id + 1.), b = h3(id + 47.), g = h3(id + 93.), lo1 = mix(.10, .36, a), hi = mix(.60, .93, b); if (u < lo1 || u > hi) continue; float t = (u - lo1) / (hi - lo1), at = i + c + .5 + .5 * (g - .5) + .42 * sin(u * (3. + 3. * a) + b * 6.28) + .6 * (a - .5) * t;
    float d = abs(x - at) / n * 6.28318 * mix(max(u, .12), .55, round1), w = wide * mix(.45, 1.4, g) * pow(max(sin(3.1416 * (t * .97 + .02)), 0.), .45) * (1. + .25 * sin(u * 60. + g * 9.)); o = max(o, smoothstep(w * 1.25, w * .7, d)); }
  return o; }
// Twisted cane, as in Venetian glass: strands wound along a clear rod, in little bundles of fine and broad
float cane(float u, float f, float amount) { float n = floor(3. + 5. * amount + .5), x = (f + u * (7. + 2.5 * sin(u * 5. + uCs))) * n, id = mod(floor(x), n), y = fract(x) - .5, g = h3(id + 5.), w = .05 + .09 * g, o = smoothstep(w, w * .7, abs(y)); o = max(o, .9 * smoothstep(.022, .014, abs(abs(y) - w - .07 - .05 * h3(id + 21.)))); return o * smoothstep(.0, .05, u) * (.8 + .2 * sin(u * 70. + g * 9.)); }
float lipWrap(float u, float f, float lipW) { if (lipW < .001) return 0.; float F = f * 6.28318, l = lipW * (1. + uCraft * (.5 * waves(F + 1., uCs + 4.) + 1.2 * smoothstep(.3, 1., pulls(F, uCs + 5., 11.)))); return smoothstep(1. - l * 1.1 - .02 * uCraft, 1. - l * .9, u); }
// Light that sinks into milky glass and comes back softly, from both sides
vec3 softLight(vec3 n) { float w = dot(n, normalize(uL)) * .5 + .5, k = w * w; vec3 a = mix(uFloor * .62, uTop * .78, .5 + .5 * n.y); return a + vec3(1., .96, .9) * .72 * uPower * (.65 * k + .35 * (1. - w) * (1. - w)); }
// How much color glass there is at each place, in normal amounts: thin passages glow, pools go deep
float pooled(float u, float f, float solid) { float F = f * 6.28318, U = u * (1. + 5. * solid); float e = solid > .5 ? 1. : smoothstep(0., .35, u); return exp(uCraft * (.22 + e * (.42 * sin(F * 2. + U * 3. + uCs) + .30 * sin(F * 3. - U * 5. + uCs * 1.7) + .2 * strand(F, u)) + .22 * sin(U * 9. + 2. * e * sin(F * 2. + uCs)))); }`;
// Clear glass color by place: deep color gathers at the heart (or a tower's mouth), a thin lip at the rim
const TINT = HAND + `uniform vec3 uBody, uDeep, uLip; uniform float uStr, uDeepR, uLipW, uSolid, uW0; varying vec3 vP, vN; varying vec4 vA;
vec3 tint(float u) { return laidOn(uBody, uDeep, uLip, u, vA.y, uDeepR, uLipW, uSolid); }
// A tower's mouth holds the deep color all the way in
vec3 tint(float u, float side) { return uSolid > .5 ? mix(tint(u), mix(uDeep, uBody, .25), smoothstep(.45, .7, side) * .9) : tint(u); }
vec3 sig(float u) { return -log(clamp(tint(u), .012, .985)) * uStr; }
vec3 pass(float c) { float t = uSolid > .5 ? vA.w / uW0 * (.25 + .75 * c) : pow(vA.w, 1.45) / (.28 + .72 * c); t *= pooled(vA.x, vA.y, uSolid); vec3 k = tint(vA.x, vA.z), T = exp(log(clamp(k, .012, .985)) * uStr * t * (uSolid > .5 ? 1. + smoothstep(.45, .7, vA.z) : 1.)); return max(T, k * .05); }`;
const sm = (vs, fs, u, o = {}) => new THREE.ShaderMaterial({vertexShader:vs, fragmentShader:COMMON + fs, uniforms:{...G, ...u}, ...o});
const MUL = {blending:THREE.CustomBlending, blendEquation:THREE.AddEquation, blendSrc:THREE.ZeroFactor, blendDst:THREE.SrcColorFactor, blendSrcAlpha:THREE.ZeroFactor, blendDstAlpha:THREE.OneFactor, transparent:true, depthTest:false, depthWrite:false};
const ADD = {blending:THREE.CustomBlending, blendEquation:THREE.AddEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, blendSrcAlpha:THREE.ZeroFactor, blendDstAlpha:THREE.OneFactor, transparent:true, depthTest:false, depthWrite:false};
const MAX = {blending:THREE.CustomBlending, blendEquation:THREE.MaxEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, transparent:true, depthTest:false, depthWrite:false, side:THREE.DoubleSide};

const PATTERN = `uniform int uOP, uIP; uniform vec3 uOA, uOB, uOC, uIA, uIB, uIC; uniform float uScale, uSeed, uArmN, uSwirl, uTower, uSpan; uniform float uArm[8];
float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21) + uSeed * .013); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 17.3)); }
float wav(vec3 q, float s) { return (sin(dot(q, vec3(1.3, .7, -.9)) + s) + sin(dot(q, vec3(-.8, 1.1, .6)) * 1.3 + s * 2.1) + sin(dot(q, vec3(.5, -1.4, 1.1)) * .8 + s * .7) + sin(dot(q, vec3(1.7, .4, 1.5)) * 1.1 + s * 1.9)) * .5; }
vec3 rampc(vec3 a, vec3 b, float t) { return mix(a, b, smoothstep(0., 1., t)); }
// Two nearest cell centers on a sheet that wraps around
vec4 cells(vec2 x, float nx) { vec2 i = floor(x), f = x - i; float a = 9., b = 9.; vec2 id = vec2(0.); for (int m = -1; m <= 1; m++) for (int n = -1; n <= 1; n++) { vec2 o = vec2(float(n), float(m)), c = i + o; c.x = mod(c.x, nx); float d = length(o + .22 + .56 * h2(c) - f); if (d < a) { b = a; a = d; id = c; } else if (d < b) b = d; } return vec4(a, b, id); }
vec3 bands(float p, vec3 a, vec3 b, vec3 c, float w) { float k = mod(floor(p), 4.), f = fract(p); vec3 x = k < .5 ? a : k < 1.5 ? b : k < 2.5 ? a : c, y = k < .5 ? b : k < 1.5 ? a : k < 2.5 ? c : a; float e = w; return mix(x, y, smoothstep(1. - e, 1., f)); }
// Even-sized cells everywhere: bowls and shells are laid out flat around the center, so nothing crowds together there
vec4 even(float u, float f, float rows, float nx) { if (uTower > .5) return cells(vec2(f * nx, u * rows), nx); float a = (f - .5) * 6.28318 * uSpan; return cells((u + .02) * rows * vec2(cos(a), sin(a)) + 200., 9999.); }
// Tents, as on a cloth-of-gold cone: rings of overlapping triangles, more of them in each wider ring. Returns fill, outline
vec2 tents(float u, float f, float rows, float per, float keep, float salt) {
  float y = u * rows, r0 = floor(y), e = clamp(fwidth(y) * .9, .01, .2); vec2 o = vec2(0.);
  for (int m = 0; m >= -1; m--) { float r = r0 + float(m); if (r < (uTower > .5 ? 0. : 1.)) continue; float n = uTower > .5 ? per : max(4., floor(6.28318 * uSpan * (r + 1.1) * .82 + .5)), off = h1(vec2(r, salt)) * 7., x = f * n + off, i0 = floor(x);
    for (int c = -1; c <= 1; c++) { float i = i0 + float(c); vec2 id = vec2(mod(i - floor(off), n) + salt, r + 3.); vec2 h = h2(id), g = h2(id + 41.); if (g.x > keep) continue;
      float sz = .55 + .45 * h.x, H = .8 + .5 * sz, Y = (y - r - .55 * g.y) / H, X = x - i - .5 - .3 * (h.y - .5) - .16 * (h1(id + 9.) - .5) * Y; if (Y < 0. || Y > 1.) continue;
      float w = .62 * sz * pow(Y, .9), d = min((w - abs(X)) * .85, (1. - .07 * cos(X * 3.1 / sz) - Y) * H), in1 = smoothstep(0., 1.6 * e, d); o = mix(o, vec2(1., 1. - smoothstep(.05, .05 + 1.6 * e, d)), in1); } }
  return o;
}
vec3 pattern(int k, float u, float f, vec3 A, vec3 B, vec3 C) {
  float F = f * 6.28318; vec3 q = vec3(cos(F), sin(F), u * 2. * (1. + uTower * 3.)); float n = wav(q * 1.6, uSeed), n2 = wav(q * 7., uSeed + 3.), L = 1. + uTower * 5., fu = fwidth(u);
  if (k == 0) return rampc(A, B, u + .06 * n);
  if (k == 1) { float s = sin(F * 7. + .5 * n), d = sign(s) * pow(abs(s), .55); return bands((u * 15. * L + 1.2 * d * (.35 + u) + .5 * n + .05 * n2) / uScale + 40., A, B, C, .07); }
  if (k == 2) { float nx = floor(32. / uScale + .5); vec4 c = even(u + .012 * n2, f, 9. * L / uScale, nx); float t = c.x / (c.x + c.y) * 2.; float wd = uCraft * wav(q * 2.6, uSeed + 7.), bl = .035 + uCraft * (.05 + .045 * n2); return mix(rampc(A, B, u + .05 * n), C, (1. - .35 * uCraft * smoothstep(.3, 1.2, wd)) * smoothstep(.805 - bl + .05 * wd, .805 + bl + .05 * wd, t)); }
  if (k == 3) { float nx = floor(30. / uScale + .5); vec4 c = even(u, f, 9.5 * L / uScale, nx); float t = c.x / (c.x + c.y) * 2., p = h1(c.zw + 5.); vec3 a = p < .4 ? A : p < .7 ? B : C, b = p < .4 ? C : p < .7 ? A : B, m = p < .4 ? B : p < .7 ? C : A; vec3 r = t < .3 ? a : t < .58 ? b : m; r = mix(r, t < .3 ? b : t < .58 ? m : mix(A, vec3(0.), .55), max(smoothstep(.25, .3, t) * step(t, .3), max(smoothstep(.53, .58, t) * step(t, .58), smoothstep(.9, .95, t)))); return r; }
  if (k == 4) { vec3 base = rampc(A, B, u * 1.05 + .05 * n); float rr = 0., eye = 0.;
    float rows = uArmN > 0. ? uArmN : 9.;
    for (int i = 0; i < 9; i++) { if (float(i) >= rows) break; float c = uArmN > 0. ? uArm[i < 8 ? i : 7] + uSwirl * u : float(i) / rows * 6.28318; float d = mod(F - c + 3.14159, 6.28318) - 3.14159;
      for (int j = -1; j <= 1; j++) { float nn = (j == 0 ? 15. : 12.) * L / uScale, y = u * nn, id = floor(y), dd = (d - float(j) * .2) * pow(u, .8) * .85, r = (j == 0 ? .026 : .018) * (1.15 - .5 * u) * (.85 + .3 * h1(vec2(id, float(i * 3 + j) + 9.))) * uScale; float ga = h1(vec2(id, float(i * 3 + j) + 31.)), gb = h1(vec2(id + 7., float(i * 3 + j) + 57.)), yy = fract(y) - .5 - uCraft * .28 * (gb - .5); r *= 1. + uCraft * (ga - .55) * 1.1; dd += uCraft * .05 * (gb - .5) * (.4 + u); float D = length(vec2(dd * (1. + uCraft * .35 * ga), yy / (1. + uCraft * .8 * ga * step(0., yy)) / nn * mix(1., 6., uTower))), e = max(fu * 1.2, .002) + uCraft * r * .28 * gb; float on = step(.12, u) * step(u, .95) * step(uCraft * .1, h1(vec2(id + 3., float(i * 3 + j) + 77.))); rr = max(rr, on * smoothstep(r + e, r - e, D)); if (j == 0) eye = max(eye, on * smoothstep(r * .45 + e, r * .45 - e, D)); } }
    return mix(mix(base, mix(C, vec3(1.), .1), rr), mix(A, vec3(.05, .15, .45), .6), eye); }
  if (k == 5) return bands((u * 9. * L + .35 * n + .04 * n2) / uScale + 4. * f + 20., A, B, C, .3);
  if (k == 7) { vec3 b = rampc(A, B, clamp(u * 1.1 + .10 * n, 0., 1.)); return mix(b, C, .92 * threads(u, f, 46. / uScale, .0078, max(uTower, uRound))); }
  if (k == 8) { float e = u + .07 * n + .035 * n2 + .05 * sin(F * 23. + 4. * n + 6. * u); vec3 b = mix(A, B, smoothstep(.48, .80, e)); vec4 c = even(u + .01 * n2, f, 17. * L / uScale, floor(60. / uScale)); float p = h1(c.zw + 3.), r = .10 + .26 * h1(c.zw + 8.); return mix(b, C, .85 * step(p, .42) * smoothstep(r, r * .6, c.x)); }
  float wob = (.005 * n2 + .012 * n) / L, zone = smoothstep(.2, .9, sin(u * 11. * L + uSeed + .8 * n)); vec3 ground = mix(rampc(A, B, .5 + .5 * n), B, .55 * zone), dark = B * .32;
  float line = smoothstep(.25, .0, abs(fract((u * 46. * L + .6 * n2 + 2. * n) / uScale) - .5)); ground = mix(ground, dark, .22 * line * zone);
  vec2 tiny = tents(u + wob, f, 30. * L / uScale, floor(24. / uScale + 1.), .5 - .35 * zone, 90.), small = tents(u + wob, f, 17. * L / uScale, floor(14. / uScale + 1.), .68 - .45 * zone, 50.), big = tents(u + wob, f, 8.5 * L / uScale, floor(7. / uScale + 1.), .85 - .3 * zone, 0.);
  ground = mix(ground, mix(C, dark, tiny.y * .7), tiny.x); ground = mix(ground, mix(C, dark, small.y), small.x); return mix(ground, mix(C, dark, big.y), big.x);
}`;
// The color of opaque and pearl glass at a place (u from center to rim, f around), outside or inside. Shared with the light tracer
const SKIN = `uniform float uWrapW, uLuster, uPearl; uniform vec3 uWrapC;
vec3 pearlAt(float u, float f, float side) { float F = f * 6.28318; vec3 q = vec3(cos(F), sin(F), u * 2.); float n = wav(q * 1.6, uSeed), t = clamp(u + .05 * n, 0., 1.);
  float d = uTower > .5 ? 1. - t : t; vec3 inn = mix(uDeep, uBody, smoothstep(uDeepR * .1, uDeepR * 1.2 + .02, d)); inn = mix(inn, uLip, smoothstep(1. - uLipW * 2.6, 1., t) * step(.001, uLipW));
  vec3 o = mix(uBody, mix(uLip, uBody, .35), smoothstep(1. - uLipW * 1.4, 1., t) * step(.001, uLipW)); if (uTower > .5) o = mix(o, mix(uDeep, uBody, .25), smoothstep(uDeepR * .6, 0., d) * .7);
  vec3 c = mix(o, inn, smoothstep(.35, .65, side)); c = mix(c, uLip, clamp(n - .75, 0., 1.) * .3); return mix(c, uDeep, clamp(-n - .8, 0., 1.) * .3); }
vec3 skinColor(vec2 at, float side) { float sd = smoothstep(.42, .58, side);
  float u = at.x, pu = u; if (uCraft > 0.) { float F = at.y * 6.28318; u = clamp(u + uCraft * u * (1.02 - u) * (.16 * waves(F, uCs) + .07 * strand(F, u)) / (1. + 2. * uTower), 0., 1.); pu = clamp(pooled(at.x, at.y, uTower), .4, 1.6); } else pu = 1.;
  // Hot color drags: fine pulls along the piece and a slight shake around it
  if (uCraft > 0. && uPearl < .5) { float F = at.y * 6.28318, a = uCraft * u * (1. - u) * 4.; float pat = smoothstep(-.3, .9, sin(F * 3. + 9. * u + uCs)); u += a * pat * (.012 * sin(F * 19. + 4. * sin(F * 5. + uCs)) + .003 * sin(F * 47. + 5. * sin(F * 7.) + uCs)) / (1. + 4. * uTower); at.y += a * (.0035 * sin(u * 43. + 2. * sin(F * 3.) + uCs) + .002 * sin(u * 83. + F * 2.)); }
  vec3 alb = uPearl > .5 ? pearlAt(u, at.y, side) : mix(pattern(uOP, u, at.y, uOA, uOB, uOC), pattern(uIP, u, at.y, uIA, uIB, uIC), sd); alb = pow(max(alb, 1e-4), vec3(mix(1., pu, uPearl > .5 ? .5 : .32)));
  if (uPearl < .5) alb = mix(alb, uWrapC, lipWrap(at.x, at.y, uWrapW));
  return alb; }
vec3 filmAt(vec3 p, float nv, float u) { float th = mix(330., 470., .5 + .5 * wav(p * 1.2 + uSeed, uSeed * .3)) + 40. * u, ct = sqrt(1. - (1. - nv * nv) / 2.9); return .5 - .5 * cos(12.566 * 1.7 * th * ct / vec3(640., 535., 445.)); }
`;
const SOLID = HAND + PATTERN + `uniform float uHand, uLift, uTrans, uGilt; uniform vec3 uBody, uDeep, uLip; uniform float uDeepR, uLipW; varying vec3 vP, vN; varying vec4 vA;
` + SKIN + `
float shade(vec3 p, vec3 n) { vec2 c = toMap(p + n * .03); float y = p.y + .07 + .05 * (1. - clamp(dot(n, normalize(uL)), 0., 1.)), s = 0.; for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996 + 1., r = sqrt((float(i) + .5) / 16.) * .014; float h = texture2D(uHt, c + r * vec2(cos(a), sin(a))).r; s += smoothstep(-.02, .06, h - y); } return 1. - s / 16.; }
void main() {
  vec3 N = normalize(vN), V = normalize(uCam - vP), L = normalize(uL); if (dot(N, V) < 0.) N = normalize(N - V * dot(N, V) * 1.02);
  float side = vA.z, sd = smoothstep(.42, .58, side);
  vec3 alb = skinColor(vA.xy, side);
  float nv = clamp(dot(N, V), 0., 1.), nl = dot(N, L), sh = shade(vP, N), wrap = uPearl > .5 ? .28 : .1;
  float ao = mix(mix(.55, 1., smoothstep(0., .5, vP.y + N.y * .25)), .62 + .38 * smoothstep(0., .85, vA.x), sd); if (uTower > .5) ao *= 1. - .72 * sd * smoothstep(.3, 1.1, vA.w); ao = mix(ao, .9, uLift * .75);
  vec3 amb = mix(uFloor * mix(.62, .95, uLift), uTop * .78, .5 + .5 * N.y) * ao, key = vec3(1., .96, .9) * 1.05 * uPower * clamp((nl + wrap) / (1. + wrap), 0., 1.) * mix(sh, 1., wrap * .4);
  // Thin edges let light through; thick places keep it
  float thin = uTower > .5 ? 0. : uTrans * smoothstep(1.15, .35, vA.w); key += vec3(1., .96, .9) * uPower * thin * .55 * clamp(-nl * .8 + .35, 0., 1.);
  vec3 col = alb * (amb + key);
  // The lamp: full light on the side that faces it, and a colored glow through the wall
  vec3 deepc = vec3(1.); if (uBn > 0) { vec3 q = skinColor(vA.xy, 1. - side); deepc = pow(q * alb / max(max(q.r * alb.r, max(q.g * alb.g, q.b * alb.b)), .03), vec3(1.45)); }
  for (int i = 0; i < 3; i++) if (i < uBn) { vec3 m = toBulb(i, vP); float q = max(dot(m, m), .04), nb = dot(N, m) / sqrt(q); col += WARM * uGl / q * (mix(alb, gold(vA.x, q), uGilt * sd) * max(nb, 0.) * .6 + alb * (uPearl > .5 ? vec3(.86, .90, 1.02) : vec3(1., .80, .60)) * mix(deepc, vec3(1.), .04) * max(-nb, 0.) * sqrt(uTrans) * 1.7 * exp(-.55 * vA.w) + uGilt * (1. - sd) * GILT * vec3(1., .72, .5) * .03 * max(-nb, 0.) * exp(-1.1 * vA.w)); }
  vec3 R = reflect(-V, N); float fr = .045 + .955 * pow(1. - nv, 5.), occ = mix(1., .45 + .55 * sh, .6) * ao;
  vec3 e = env(R, uPearl > .5 ? .1 : .045);
  vec3 film = filmAt(vP, nv, vA.x);
  vec3 spec = vec3(fr);
  if (uLuster > 0. && uPearl > .5) { float l = uLuster; vec3 fc = mix(film, vec3(.85), .55); spec = mix(spec, fc * .30 + fr * .7, l); col *= 1. - .10 * l; col *= mix(vec3(1.), .55 + .9 * film, l * .12); e = mix(e, env(R, .32), .35 * l); }
  // Luster on opaque glass: the pattern's own color becomes the metal, and the rainbow lives in highlights and turning edges
  else if (uLuster > 0.) { float l = uLuster, gz = smoothstep(.05, .95, 1. - nv); vec3 wide = env(R, .22), hot = max(mix(e, wide, .6) - .62, 0.), fc = film * film * 1.25 + .04, metal = alb * mix(vec3(1.), .35 + 1.25 * film, .42);
    col = col * (1. - .62 * l) + l * occ * (metal * wide * .78 + fc * wide * .62 * gz + fc * hot * .52); spec = vec3(fr) * mix(1., .75, l); }
  col += e * spec * occ;
  gl_FragColor = show(col);
}`;
const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); plane.frustumCulled = false; const qScene = new THREE.Scene(); qScene.add(plane);
const QV = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const blurM = new THREE.ShaderMaterial({uniforms:{t:{value:null}, d:{value:new THREE.Vector2()}}, vertexShader:QV, fragmentShader:`uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main() { vec4 s = vec4(0.); float w = 0.; for (int i = -7; i <= 7; i++) { float k = exp(-float(i * i) / 18.); s += texture2D(t, vUv + d * float(i)) * k; w += k; } gl_FragColor = s / w; }`, depthTest:false, depthWrite:false});
// Floor: sees the piece's own colored light and shadow, sharp where the glass touches and softer farther out
const floorFs = out => `varying vec3 vP;
void main() {
  vec2 c = toMap(vP); float in1 = step(abs(c.x - .5), .495) * step(abs(c.y - .5), .495), h = texture2D(uHt2, c).r, k = smoothstep(.05, 1.3, h);
  vec3 t = mix(vec3(1.), mix(texture2D(uLt, c).rgb, texture2D(uLt2, c).rgb, k), in1); float ao = mix(1., 1. - texture2D(uAo, (vP.xz - uC.xy) / uC.z * .5 + .5).r, step(abs(vP.x - uC.x), uC.z * .99) * step(abs(vP.z - uC.y), uC.z * .99));
  t = mix(vec3(dot(t, vec3(.3, .5, .2))), t, 1.25); t = mix(vec3(1.), max(t, 0.), uCast);
  vec3 col = uFloor * (.44 * mix(.45, 1., ao) + .62 * uPower * t * mix(.8, 1., ao));
  float far = length(vP.xz); col *= mix(1.04, .74, smoothstep(.5, 9., length(vP.xz - normalize(uL.xz) * 1.5))); vec3 bg = backdrop(gl_FragCoord.xy / uRes);
  for (int i = 0; i < 3; i++) if (i < uBn) { vec3 m = mix(uBa[i].xyz, uBb[i], .4) - vP; float q = dot(m, m); col += (uFloor + .05) * WARM * uGl * .62 * m.y / (q * sqrt(q)) * mix(.5, 1., ao); }
  col = mix(col, bg, smoothstep(3.5, 14., far)); ${out}
}`;
const fgeo = new THREE.PlaneGeometry(80, 80).rotateX(-PI2());
function PI2() { return Math.PI / 2; }
const FV = `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const floorLin = sm(FV, floorFs('gl_FragColor = vec4(col, 1.);'), {}, {depthWrite:false}), floorOut = sm(FV, floorFs('gl_FragColor = show(col);'), {}, {depthWrite:false});
const bgFs = o => `varying vec2 vUv; void main() { vec3 c = uFlat >= 0. ? vec3(uFlat) : backdrop(vUv); ${o} }`;
const bgLin = sm(QV, bgFs('gl_FragColor = vec4(c, 1.);'), {}, {depthTest:false, depthWrite:false}), bgOut = sm(QV, bgFs('gl_FragColor = uFlat >= 0. ? vec4(c, 1.) : show(c);'), {}, {depthTest:false, depthWrite:false});
const floorMesh = new THREE.Mesh(fgeo, floorLin), fScene = new THREE.Scene(); fScene.add(floorMesh);
// How far back the camera must stand, looking from angles a and e, for every piece to fill the picture
function fit(a, e, ty, mx, my) { const ce = Math.cos(e), se = Math.sin(e), ca = Math.cos(a), sa = Math.sin(a), tv = Math.tan(cam.fov * Math.PI / 360), th = tv * cam.aspect; let r = 0;
  for (const it of items) { const q = it.b.pos; for (let k = 0; k < q.length; k += 51) { const x = q[k], y = q[k + 1] - ty, z = q[k + 2], h = x * sa + z * ca, f = h * ce + y * se; r = Math.max(r, f + Math.abs(x * ca - z * sa) / (th * mx), f + Math.abs(y * ce - h * se) / (tv * my)); } } return r; }
const bulbs = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), sm(`varying vec3 vP, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = position; gl_Position = projectionMatrix * viewMatrix * w; }`, `varying vec3 vP, vN; void main() { vec3 w = normalize(vN / vec3(1.)); float k = pow(clamp(dot(normalize(vec3(w.x, w.y * .4, w.z)), normalize(uCam - vP)), 0., 1.), 1.3); gl_FragColor = show(bulbGlow(k)); }`, {})); m.frustumCulled = false; return m; }), bScene = new THREE.Scene(); bulbs.forEach(b => bScene.add(b));
let items = [], P = null, bounds = {c:new V3(), r:2, h:1, w:2};
const mats = () => {
  const u = {}; for (const k of ['uBody', 'uDeep', 'uLip', 'uOA', 'uOB', 'uOC', 'uIA', 'uIB', 'uIC', 'uThrC', 'uWrapC']) u[k] = {value:new V3()};
  for (const k of ['uStr', 'uDeepR', 'uLipW', 'uSolid', 'uW0', 'uScale', 'uSeed', 'uArmN', 'uSwirl', 'uTower', 'uSpan', 'uLuster', 'uPearl', 'uHand', 'uLift', 'uCraft', 'uCs', 'uThr', 'uRound', 'uMilk', 'uHeart', 'uWrapW', 'uTrans', 'uCase', 'uPrism', 'uGilt']) u[k] = {value:0};
  u.uOP = {value:0}; u.uIP = {value:0}; u.uArm = {value:new Array(8).fill(0)};
  const LV = `attribute vec4 att; uniform vec3 uL, uC; varying vec3 vP, vN; varying vec4 vA; void main() { vP = position; vN = normal; vA = att; vec2 q = (position.xz - uL.xz / uL.y * position.y - uC.xy) / uC.z; gl_Position = vec4(q, .5, 1.); }`;
  const AV = LV.replace('- uL.xz / uL.y * position.y ', '');
  return {u,
    mul:sm(VERT, TINT + `void main() { float c = abs(dot(normalize(vN), normalize(uCam - vP))); gl_FragColor = vec4(pass(c), 1.); }`, u, {...MUL, side:THREE.FrontSide}),
    inner:sm(VERT, TINT + `void main() { vec3 N = normalize(vN), V = normalize(uCam - vP); if (dot(N, V) < 0.) N = -N; float c = dot(N, V), f = .04 + .96 * pow(1. - c, 5.); vec3 g = vec3(0.); if (uBn > 0) g = lampIn(vP, N) * tint(vA.x) * (milkAt(vA.x) * .42 + (uHeart < -1.5 ? .03 : .10) * smoothstep(.8, 1., vA.x)); gl_FragColor = vec4(max(env(reflect(-V, N), .02) - 1.05, 0.) * min(f * 1.6 + .02, .5) * sqrt(tint(vA.x)) + g, 1.); }`, u, {...ADD, side:THREE.DoubleSide}),
    front:sm(VERT, TINT + `uniform float uPrism; void main() {
      vec3 N = normalize(vN), V = normalize(uCam - vP); if (dot(N, V) < 0.) N = normalize(N - V * dot(N, V) * 1.02); float c = clamp(dot(N, V), 0., 1.), f = .04 + .96 * pow(1. - c, 5.);
      vec3 vn = (viewMatrix * vec4(N, 0.)).xyz; vec2 uv = gl_FragCoord.xy / uRes, off = -vn.xy * vec2(uRes.y / uRes.x, 1.) * (.034 + .05 * uSolid) * clamp(vA.w, .2, 2.) * 14. / length(uCam - vP) * (1.2 - .5 * c) / (1. + 5. * length(fwidth(vn)));
      float ca = (uSolid > .5 ? .012 : .065) * uPrism; vec3 s = vec3(texture2D(uBack, uv + off * (1. - ca)).r, texture2D(uBack, uv + off).g, texture2D(uBack, uv + off * (1. + ca)).b);
      vec3 T = pass(c), edge = env(refract(-V, N, .69), .05) * T; s = mix(s, edge * sqrt(T) * .6, smoothstep(.72, .05, c) * .85);
      if (uSolid > .5) { float m = smoothstep(.45, .7, vA.z); s = mix(s, min(s, .75) * mix(.8, .34, smoothstep(.3, 1.1, vA.w)), m * .85); }
      vec3 glow = tint(vA.x, vA.z) * uPower * .07 * (1. - T) * (.6 + .4 * max(dot(-N, normalize(uL)), 0.));
      if (uMilk > 0. || uThr > 0.) { vec3 b = pow(tint(vA.x), vec3(1.15)) * softLight(N); vec3 lp = uBn > 0 ? lampIn(vP, N) : vec3(0.); b += lp * pow(tint(vA.x), vec3(1.)) * sqrt(T); s = mix(s, b, milkAt(vA.x) * .8); if (uBn > 0 && uHeart > -1.5) s += lp * tint(vA.x) * (.08 * smoothstep(.45, .75, vA.x) + .22 * smoothstep(.82, 1., vA.x)); s = mix(s, threadC(uThrC, uDeep, uLip, vA.x, vA.y) * (softLight(N) + lp * (uHeart < -1.5 ? 1.7 : .8)), (uSolid > .5 ? cane(vA.x, vA.y, uThr) * step(vA.z, .5) : threads(vA.x, vA.y, 8. + 40. * uThr, .0068, uRound)) * step(.001, uThr) * .92); }
      s *= mix(vec3(1.), .62 + .38 * clamp(env(refract(-V, N, .667), .12) / uTop, 0., 1.3), .55);
      gl_FragColor = show(s + glow + env(reflect(-V, N), .0) * f + max(env(reflect(-V, N), .0) - 1.2, 0.) * .05); }`, u, {side:THREE.DoubleSide, extensions:{derivatives:true}}),
    solid:sm(VERT, SOLID, u, {side:THREE.DoubleSide, extensions:{derivatives:true}}),
    light:sm(LV, TINT + `void main() { vec3 N = normalize(vN), L = normalize(uL); float c = dot(N, L); if (c < 0. || vA.w < .01) discard; vec3 T = pass(c);
      vec3 r = refract(-L, N, .667); vec2 o = (r.xz / max(-r.y, .35) + L.xz / L.y) * min(vP.y, 1.1) * .30, q = vP.xz - uL.xz / uL.y * vP.y; vec2 ax = dFdx(q), ay = dFdy(q), bx = dFdx(q + o), by = dFdy(q + o); float g = abs(ax.x * ay.y - ax.y * ay.x) / max(abs(bx.x * by.y - bx.y * by.x), 1e-7);
      gl_FragColor = vec4(T * .93 * clamp(g, .55, 1.9), 1.); }`, u, {...MUL, side:THREE.DoubleSide, extensions:{derivatives:true}}),
    block:sm(LV, `void main() { gl_FragColor = vec4(0., 0., 0., 1.); }`, u, {...MUL, side:THREE.DoubleSide}),
    height:sm(LV, `varying vec3 vP; void main() { gl_FragColor = vec4(vP.y, 0., 0., 1.); }`, u, MAX),
    near:sm(AV, `varying vec3 vP; void main() { gl_FragColor = vec4(exp(-vP.y * 3.2) * .95, 0., 0., 1.); }`, u, MAX)};
};
function setShape(p, lo) {
  const n = p.count, built = []; let x = 0;
  for (let i = 0; i < n; i++) built.push(Forms.build({...p, size:p.size * (i ? .86 + .1 * (i % 2) : 1)}, i, p.form === 'cockle' || p.form === 'tower' ? (i % 2 ? !p.over : p.over) : p.over, lo));
  const gap = n > 2 ? -.40 * built[1].size[0] : .12 * p.size / 20, W = built.reduce((s, b) => s + b.size[0], 0) + gap * (n - 1); x = -W / 2;
  while (items.length > n) { const it = items.pop(); scene.remove(it.mesh); it.geo.dispose(); for (const k in it.m) if (it.m[k].dispose) it.m[k].dispose(); }
  let hh = 0, zz = 0;
  built.forEach((b, i) => {
    let it = items[i]; if (!it) { it = {geo:new THREE.BufferGeometry(), m:mats()}; it.mesh = new THREE.Mesh(it.geo, it.m.solid); it.mesh.frustumCulled = false; scene.add(it.mesh); items.push(it); }
    const dx = x + b.size[0] / 2, dz = n > 2 ? (i % 2 ? -.5 : .5) * 1.02 * (b.size[2] + built[i % 2 ? 0 : 1].size[2]) / 2 * (i === 2 ? .9 : 1) : n > 1 ? (i % 2 ? .16 : -.1) * b.size[2] : 0; x += b.size[0] + gap; for (let k = 0; k < b.pos.length; k += 3) { b.pos[k] += dx; b.pos[k + 2] += dz; } if (b.bulb) for (const q of [b.bulb.a, b.bulb.b]) { q[0] += dx; q[2] += dz; }
    it.geo.dispose(); it.geo = new THREE.BufferGeometry(); it.mesh.geometry = it.geo;
    it.geo.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); it.geo.setAttribute('normal', new THREE.BufferAttribute(b.nrm, 3)); it.geo.setAttribute('att', new THREE.BufferAttribute(b.att, 4)); it.geo.setIndex(new THREE.BufferAttribute(b.idx, 1));
    it.b = b; hh = Math.max(hh, b.size[1]); zz = Math.max(zz, b.size[2] + 2 * Math.abs(dz));
  });
  bounds = {h:hh, w:W, d:zz, r:Math.hypot(W, zz) / 2}; setLook(p);
}
function setLook(p) {
  P = p;
  const on = items.filter(i => i.b.bulb && p.lit > 0); G.uBn.value = on.length; G.uHid.value = p.sway > 0 || p.heart > 0 || p.form === 'jelly' ? 1 : 0;   // open ribbons keep their light out of sight
  G.uGl.value = 2.6 * (p.lit || 0) * ((on[0] && on[0].b.size[1] / 3) || 1) ** 2;
  bulbs.forEach((m, i) => { m.visible = i < on.length && p.glass !== 'clear' && !G.uHid.value; if (i >= on.length) return; const {a, b, r} = on[i].b.bulb; G.uBa.value[i].set(...a, r); G.uBb.value[i].set(...b); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.scale.set(r, (b[1] - a[1]) / 2 + r, r); });
  items.forEach((it, i) => { const u = it.m.u, s = (k, h) => u[k].value.fromArray(lin(h));
    s('uBody', p.c1); s('uDeep', p.c2); s('uLip', p.c3); s('uOA', p.oA); s('uOB', p.oB); s('uOC', p.oC); s('uIA', p.iA); s('uIB', p.iB); s('uIC', p.iC); s('uThrC', p.thrC || '#f4efe0'); s('uWrapC', p.wrapC || '#0e5a5c'); u.uThr.value = p.thr || 0; u.uMilk.value = p.milk || 0; u.uWrapW.value = p.wrapW || 0; u.uGilt.value = gilt(p); u.uHeart.value = p.form === 'jelly' ? -2 : p.form === 'wings' ? -1 : p.form === 'lamp' ? p.heart || 0 : 0; u.uTrans.value = p.trans === undefined ? .5 : p.trans; u.uCase.value = p.casing === undefined ? .5 : p.casing; u.uPrism.value = p.prism === undefined ? 1 : p.prism / .6; u.uRound.value = p.form === 'squirt' || p.form === 'whelk' || p.form === 'tower' ? 1 : p.form === 'anemone' ? .6 : 0;
    u.uStr.value = .2 + 2. * p.strength; u.uDeepR.value = p.deepR; u.uLipW.value = p.lipW * (it.b.solid ? p.glass === 'pearl' ? .75 : .3 : 1); u.uSolid.value = it.b.solid ? 1 : 0; u.uTower.value = u.uSolid.value; u.uSpan.value = p.form === 'fan' ? (35 + 75 * p.spread) / 180 : 1; u.uW0.value = .55 * (.4 + .6 * p.ribD * 0 + .6);
    u.uOP.value = p.oP; u.uIP.value = p.iP; u.uScale.value = p.pscale; u.uSeed.value = (p.seed % 997) + i * 31; u.uLuster.value = p.glass === 'clear' ? 0 : p.luster; u.uPearl.value = p.glass === 'pearl' ? 1 : 0;
    u.uArmN.value = it.b.arms ? it.b.arms.length : 0; u.uSwirl.value = p.swirl; u.uCraft.value = Forms.loose(p.craft || 0); u.uCs.value = p.seed % 97; u.uArm.value = [...Array(8)].map((_, k) => it.b.arms ? it.b.arms[k % it.b.arms.length] : 0); });
  const FL = {warm:['#efeae2', '#f1ece4'], white:['#f4f5f6', '#f2f4f6'], rose:['#e2d3d3', '#e6dada'], dark:['#2a2d33', '#3a3e46']}[p.floor];
  G.uFloor.value.fromArray(lin(FL[0])); G.uTop.value.fromArray(lin(FL[1])); G.uCast.value = p.cast; G.uPower.value = .5 + p.power;
  const a = p.light * Math.PI / 180, e = p.lightH * Math.PI / 180; G.uL.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); stale = true;
}
let stale = true;
const draw = (m, t) => { for (const it of items) it.mesh.material = it.m[m]; gl.setRenderTarget(t); gl.render(scene, cam); };
const quad = (m, t) => { plane.material = m; gl.setRenderTarget(t); gl.render(qScene, qCam); };
const clear = (t, c) => { gl.setRenderTarget(t); gl.setClearColor(new THREE.Color(c, c, c), 1); gl.clear(); };
function blur(src, tmp, dst, px) { blurM.uniforms.t.value = src.texture; blurM.uniforms.d.value.set(px / 1000, 0); quad(blurM, tmp); blurM.uniforms.t.value = tmp.texture; blurM.uniforms.d.value.set(0, px / 1000); quad(blurM, dst); }
function lightMaps() {
  const L = G.uL.value, sx = -L.x / L.y * bounds.h, sz = -L.z / L.y * bounds.h; G.uC.value.set(sx / 2, sz / 2, Math.max(bounds.w / 2 + Math.abs(sx) / 2, bounds.d / 2 + Math.abs(sz) / 2) * 1.25 + .3);
  clear(rtL, 1); clear(rtH, 0); clear(rtA, 0);
  draw(P.glass === 'clear' ? 'light' : 'block', rtL); draw('height', rtH); draw('near', rtA);
  blur(rtH, rtT3, rtH2, 7); blur(rtL, rtT2, rtL2, 5.5); blur(rtL, rtT, rtL, .9); blur(rtA, rtT3, rtA2, 5); blur(rtA2, rtT3, rtA, 3);
  stale = false;
}
function render(flat = -1) {
  if (!items.length) return; if (stale) lightMaps();
  cam.updateMatrixWorld(); G.uCam.value.copy(cam.position); G.uFlat.value = flat; const s = gl.getDrawingBufferSize(new THREE.Vector2()); G.uRes.value.copy(s);
  const floorOn = flat < 0 && cam.position.y > .02; for (const it of items) it.m.u.uLift.value = floorOn || flat >= 0 ? 0 : 1;   // seen from under the table, light reaches the underside
  if (P.glass === 'clear') {
    if (rtB.width !== s.x || rtB.height !== s.y) rtB.setSize(s.x, s.y);
    clear(rtB, 0); quad(bgLin, rtB); if (floorOn) { floorMesh.material = floorLin; gl.render(fScene, cam); }
    draw('mul', rtB); draw('inner', rtB);
  }
  gl.setRenderTarget(null); gl.setClearColor(0, 0); gl.clear(); quad(bgOut, null); if (floorOn) { floorMesh.material = floorOut; gl.render(fScene, cam); }
  draw(P.glass === 'clear' ? 'front' : 'solid', null); if (G.uBn.value) gl.render(bScene, cam);
}
let AA = TOP; const smooth = k => { AA = Math.min(TOP, k); rtB.dispose(); rtB.samples = AA; };
const exporting = on => { rtB.dispose(); rtB.samples = on ? 2 : AA; };
return {kit:{HAND, PATTERN, SKIN, COMMON, G, scene, lightMaps:() => { if (stale) lightMaps(); }, items:() => items, piece:() => P, area:() => bounds, QV}, gl, cam, setShape, setLook, render, exporting, restore:() => { stale = true; }, bounds:() => bounds, fit, smooth, THREE};
}
