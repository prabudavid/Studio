// Light tracing. Clear glass first; opaque and pearl glass have their own tracer further down.
// Clear glass: While the piece is still, every pass follows one bent ray per pixel through the real
// walls of the mesh, and a cloud of light rays from the lamp down to the table. Passes are averaged until clean.
function Tracer(R, THREE, BVH, big = false) {
const {gl, cam, kit} = R, {COMMON, HAND, PATTERN, SKIN, G, QV} = kit, V2 = THREE.Vector2;
if (!gl.capabilities.isWebGL2 || !gl.extensions.has('EXT_color_buffer_float')) return null;
const LIN = {minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, depthBuffer:false}, NEAR = {minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter, depthBuffer:false};
const rt = (w, h, o) => new THREE.WebGLRenderTarget(w, h, o), LM = big ? 2048 : 1024, PH = big ? 768 : 384;
const one = rt(4, 4, {type:THREE.HalfFloatType, ...NEAR}); let sumA = rt(4, 4, {type:THREE.FloatType, ...(gl.extensions.has('OES_texture_float_linear') ? LIN : NEAR)}), sumB = sumA.clone();
const ph1 = rt(LM, LM, {type:THREE.HalfFloatType, ...NEAR}), phT = rt(LM, LM, {type:THREE.HalfFloatType, ...LIN}), phS = rt(LM, LM, {type:THREE.HalfFloatType, ...LIN}); let phA = rt(LM, LM, {type:THREE.FloatType, ...NEAR}), phB = phA.clone();
const U = {...G, bvh:{value:new BVH.MeshBVHUniformStruct()}, tN:{value:new BVH.FloatVertexAttributeTexture()}, tA:{value:new BVH.FloatVertexAttributeTexture()}, uBody:{value:new THREE.Vector3()}, uDeep:{value:new THREE.Vector3()}, uLip:{value:new THREE.Vector3()},
  uStr:{value:1}, uDeepR:{value:.5}, uLipW:{value:0}, uSolid:{value:0}, uWall:{value:.1}, uDisp:{value:.5}, uN:{value:0}, uInv:{value:new THREE.Matrix4()}, uPh:{value:phS.texture}, uSize:{value:new V2(1, 1)}, uOff:{value:new V2(0, 0)}, uSoft:{value:.045}, uGlow:{value:2.4}, uCraft:{value:0}, uCs:{value:0}, uThr:{value:0}, uRound:{value:0}, uMilk:{value:0}, uHeart:{value:0}, uThrC:{value:new THREE.Vector3()}};
const TRACE = `precision highp isampler2D; precision highp usampler2D;
${HAND}
${BVH.shaderStructs}
${BVH.shaderIntersectFunction.replace(/out (uvec4 faceIndices|vec3 faceNormal|vec3 barycoord|float side|float dist)/g, 'inout $1')}
uniform BVH bvh; uniform sampler2D tN, tA, uPh; uniform vec3 uBody, uDeep, uLip; uniform float uStr, uDeepR, uLipW, uSolid, uWall, uDisp, uN, uSoft;
uint seed; float rnd() { seed = seed * 747796405u + 2891336453u; uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u; w = (w >> 22u) ^ w; return float(w) / 4294967296.; }
vec3 sig(float u, float f) { return -log(clamp(laidOn(uBody, uDeep, uLip, u, f, uDeepR, uLipW, uSolid), .012, .985)) * uStr / uWall * clamp(pooled(u, f, uSolid), .1, 1.7); }
// Color sits in a thin layer over clear glass, so light running along an edge glows instead of building up to black. D: glass crossed so far, in walls
uniform float uGlow; float laid(float d) { return uGlow * (1. - exp(-d / uGlow)); }
float through(inout float D, float t) { float a = laid(D); D += t / uWall; return (laid(D) - a) * uWall; }
struct Hit { float t; vec3 n, g, p, s; float side, in1, u, f, z, w; uvec3 i; };
bool hit(vec3 o, vec3 d, out Hit h) { uvec4 f = uvec4(0u); vec3 fn = vec3(0.), b = vec3(0.); float side = 0., t = 0.; if (!bvhIntersectFirstHit(bvh, o, d, f, fn, b, side, t)) return false; h.t = t; h.side = side; h.g = fn; h.p = textureSampleBarycoord(bvh.position, b, f.xyz).xyz;
  vec3 n = normalize(textureSampleBarycoord(tN, b, f.xyz).xyz) * side; if (dot(n, d) > -.02) n = normalize(n - d * (dot(n, d) + .02)); h.n = n; vec4 at = textureSampleBarycoord(tA, b, f.xyz); h.s = sig(at.x, at.y); h.u = at.x; h.f = at.y; h.z = at.z; h.w = at.w; h.i = f.xyz; h.in1 = uSolid > .5 ? smoothstep(.45, .7, mod(at.z + .01, 2.) - .01) * (.35 + .75 * smoothstep(.3, .9, at.w)) : 0.; return true; }
// A tower's mouth is lined with a skin of its deep color
vec3 lining(float k) { return pow(clamp(mix(uDeep, uBody, .2), .02, .985), vec3(.55 * uStr * k)); }
float fres(float c, float eta) { float s = eta * eta * (1. - c * c); if (s >= 1.) return 1.; float t = sqrt(1. - s), a = (eta * c - t) / (eta * c + t), b = (c - eta * t) / (c + eta * t); return .5 * (a * a + b * b); }
vec3 lamp() { vec3 l = normalize(uL), x = normalize(cross(vec3(0., 1., 0.), l)), y = cross(l, x); float r = sqrt(rnd()) * uSoft, a = rnd() * 6.28318; return normalize(l + (x * cos(a) + y * sin(a)) * r); }
// Red, green and blue bend by slightly different amounts
float ior(int c) { return 1.5 + (float(c) - 1.) * .018 * uDisp; }`;
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
const view = new THREE.ShaderMaterial({uniforms:U, depthTest:false, depthWrite:false, vertexShader:QV, fragmentShader:COMMON + TRACE + `uniform mat4 uInv; uniform vec2 uSize, uOff; varying vec2 vUv;
// Lamp light inside clear glass: straight from one point on the lamp, colored by whatever glass stands between
vec3 glassLamp(vec3 o, out vec3 l, int walls) { int i = min(int(rnd() * float(uBn)), uBn - 1); vec3 to = mix(uBa[i].xyz, uBb[i], rnd()) + normalize(vec3(rnd(), rnd(), rnd()) - .5) * uBa[i].w - o; float L = length(to), t = 0.; l = to / L; vec3 k = WARM * uGl * float(uBn) / max(L * L, .05), p = o; Hit h;
  for (int m = 0; m < walls; m++) { if (!hit(p, l, h) || t + h.t > L) break; if (h.side < 0.) k *= exp(-h.s * min(h.t, 3. * uWall)) * (1. - .6 * milkAt(h.u)); t += h.t + 6e-4; p = h.p + l * 6e-4; } return k; }
vec3 table(vec3 p, vec2 scr, bool direct) {
  vec2 c = toMap(p), m = (p.xz - uC.xy) / uC.z * .5 + .5; bool in1 = all(lessThan(abs(c - .5), vec2(.495)));
  float ao = all(lessThan(abs(m - .5), vec2(.495))) ? 1. - texture2D(uAo, m).r : 1.;
  vec3 k = vec3(1.); if (in1) { Hit h; k = hit(p + vec3(0., .002, 0.), lamp(), h) ? texture2D(uLt2, c).rgb * .34 : vec3(1.); k = mix(vec3(1.), k + 1.15 * texture2D(uPh, c).rgb, uCast); }
  vec3 col = uFloor * (.44 * mix(.45, 1., ao) + .62 * uPower * k * mix(.9, 1., ao)); float far = length(p.xz);
  col *= mix(1.04, .74, smoothstep(.5, 9., length(p.xz - normalize(uL.xz) * 1.5))); if (uBn > 0) { vec3 l, e = glassLamp(p + vec3(0., .002, 0.), l, direct ? 4 : 0); col += (uFloor + .05) * e * max(l.y, 0.); } return mix(col, backdrop(scr), smoothstep(3.5, 14., far)); }
void main() {
  seed = uint(gl_FragCoord.x + uOff.x + 16.) * 1973u + uint(gl_FragCoord.y + uOff.y + 16.) * 9277u + uint(uDisp > 0. ? floor(uN / 3.) : uN) * 26699u + 1u; rnd(); rnd();
  vec2 j = vec2(rnd() + rnd(), rnd() + rnd()) - .5, scr = (gl_FragCoord.xy + uOff - .5 + j) / uSize; vec4 a = uInv * vec4(scr * 2. - 1., 1., 1.); vec3 o = uCam, d = normalize(a.xyz / a.w - o), T = vec3(1.), L = vec3(0.), G = vec3(0.);
  bool inside = false, bent = false; vec3 ls = vec3(0.); float D = 0.; int ch = -1; Hit h;
  for (int i = 0; i < 14; i++) {
    bool got = hit(o, d, h); float tf = d.y < -1e-5 ? -o.y / d.y : 1e9;
    if (!got || (!inside && tf < h.t)) { if (tf < 60. && uCam.y > .02) L = table(o + d * tf, scr, i == 0); else if (i == 0) L = backdrop(scr); else { L = env(d, .0); if (uHeart > 0. && i > 2) L = min(L, vec3(1.6));   // a lamp's far inner glints only ever read as speckle
      if (d.y < .25) L = mix(L, backdrop(scr), .5); } break; }
    inside = h.side < 0.;   // leaving glass
    vec3 p = h.p;
    vec3 by = vec3(0.); if (inside) { by = .5 * (ls + h.s) * through(D, h.t); T *= exp(-by); }
    if (!bent && uDisp > 0.) { ch = int(uN) % 3; vec3 m = vec3(0.); m[ch] = 3.; T *= m; bent = true; }
    if (uSolid > .5 && uThr > 0. && h.z < .5 && rnd() < cane(h.u, h.f, uThr) * .9) { L = uThrC * softLight(inside ? -h.n : h.n) * exp(.5 * min(by, 1.6)); break; }
    // Threads and milky glass lie on the inner skin: light stops there and glows back
    if (mod(h.z + .01, 2.) > .61 && uMilk + uThr > 0. && uSolid < .5) { if (uThr > 0. && rnd() < threads(h.u, h.f, 8. + 40. * uThr, .0068, uRound) * .95) { vec3 l; L = threadC(uThrC, uDeep, uLip, h.u, h.f) * (softLight(h.n) + (uBn > 0 ? glassLamp(p + toBulb(0, p) * .004, l, i < 3 ? 2 : 0) * (uHeart < -1.5 ? 1.7 : 1.) : vec3(0.))) * exp(.7 * min(by, 1.6)); break; }
      float mk = milkAt(h.u) * .8; if (mk > .002) { vec3 l; G += T * mk * .96 * mix(vec3(1.), laidOn(uBody, uDeep, uLip, h.u, h.f, uDeepR, uLipW, uSolid), uBn > 0 ? .55 : .9) * (softLight(h.n) + (uBn > 0 ? glassLamp(p + toBulb(0, p) * .004, l, i < 3 ? 2 : 0) : vec3(0.))); T *= 1. - mk; if (max(T.r, max(T.g, T.b)) < .004) break; } }
    // Light travels inside the ribbon and leaves at its thin edges
    if (uBn > 0 && uHeart > 0. && i < 5) { vec3 m = toBulb(0, p); G += T * uLip * WARM * uGl * (.05 * smoothstep(.45, .75, h.u) + .14 * smoothstep(.80, 1., h.u)) / max(dot(m, m), .1); }
    float n = ior(ch < 0 ? 1 : ch), eta = inside ? n : 1. / n, c = clamp(-dot(d, h.n), 0., 1.), F = fres(c, eta);
    bool refl = rnd() < (i == 0 ? max(F, .25) : F); if (i == 0) { float q = max(F, .25); T *= refl ? F / q : (1. - F) / (1. - q); }
    if (refl) { d = reflect(d, h.n); if (dot(d, h.g) < 0.) d = normalize(d - 1.02 * dot(d, h.g) * h.g); o = p + h.g * 4e-4; }
    else { if (h.in1 > 0.) T *= lining(h.in1); d = refract(d, h.n, eta); if (dot(d, h.g) > 0.) d = normalize(d - 1.02 * dot(d, h.g) * h.g); o = p - h.g * 4e-4; inside = !inside; }
    ls = h.s; if (i > (uHeart > 0. ? 2 : 4)) { float q = clamp(max(T.r, max(T.g, T.b)), .05, 1.); if (rnd() > q) break; T /= q; }
    if (i == 13) L = uTop * .5;
  }
  vec3 C = T * L + G; float m = max(C.r, max(C.g, C.b)); gl_FragColor = vec4(m < 9. ? C : C * 9. / m, 1.);
}`});
// Opaque and pearl glass: a clear gather laid over a layer of color. Light bends into the clear layer, scatters in the color,
// glows through where the wall is thin, and carries color from wall to wall.
const SOLIDU = ['uWrapC', 'uOA', 'uOB', 'uOC', 'uIA', 'uIB', 'uIC'], SOLIDF = ['uWrapW', 'uLuster', 'uPearl', 'uScale', 'uSeed', 'uArmN', 'uSwirl', 'uTower', 'uSpan', 'uOP', 'uIP', 'uTrans', 'uCase', 'uGilt'];
for (const k of SOLIDU) U[k] = {value:new THREE.Vector3()}; for (const k of SOLIDF) U[k] = {value:0}; U.uArm = {value:new Array(24).fill(0)};
const local = s => s.replace(/fwidth\((\w+)\)/g, '.0025').replace(/uArm\[i < 8 \? i : 7\]/g, 'uArm[itm * 8 + (i < 8 ? i : 7)]').replace(/uniform float uArm\[8\]/, 'uniform float uArm[24]').replace(/\buSeed\b(?!,)/g, '(uSeed + 31. * float(itm))');
let solid = null; const solidView = () => solid = solid || new THREE.ShaderMaterial({uniforms:U, depthTest:false, depthWrite:false, vertexShader:QV, fragmentShader:COMMON + TRACE + 'int itm = 0;\n' + local(PATTERN) + local(SKIN) + `uniform float uTrans, uCase, uGilt; uniform mat4 uInv; uniform vec2 uSize, uOff; varying vec2 vUv;
// Where a ray that enters the clear layer lands on the color below it
vec2 under(Hit h, vec3 by) { vec3 a = texelFetch1D(bvh.position, h.i.x).xyz, e = texelFetch1D(bvh.position, h.i.y).xyz - a, f = texelFetch1D(bvh.position, h.i.z).xyz - a; float ee = dot(e, e), ef = dot(e, f), ff = dot(f, f), be = dot(by, e), bf = dot(by, f), q = max(ee * ff - ef * ef, 1e-14); vec2 k = vec2(ff * be - ef * bf, ee * bf - ef * be) / q;
  vec2 A = texelFetch1D(tA, h.i.x).xy; vec2 m = k.x * (texelFetch1D(tA, h.i.y).xy - A) + k.y * (texelFetch1D(tA, h.i.z).xy - A); return vec2(clamp(h.u + clamp(m.x, -.12, .12), 0., 1.), h.f + clamp(m.y, -.06, .06)); }
vec3 around(vec3 d) { vec3 b = mix(uTop * .66, uTop * 1.12, smoothstep(-.1, .8, d.y)); return mix(b, uFloor * .78, smoothstep(.06, -.12, d.y)) * (.72 + .28 * smoothstep(-1., .7, dot(normalize(d.xz + 1e-4), normalize(uL.xz)))); }
vec3 cosine(vec3 n) { float z = rnd() * 2. - 1., a = rnd() * 6.28318, r = sqrt(max(0., 1. - z * z)); return normalize(n * 1.001 + vec3(r * cos(a), z, r * sin(a))); }
// How much light a wall lets by, and the color it leaves on that light: thin passages glow, thick ones hold it back
float gap(float t) { return uTower > .5 ? 0. : .9 * sqrt(uTrans) * exp(-t / (.035 + .15 * uTrans)); }
vec3 dyed(vec3 c) { float m = max(c.r, max(c.g, c.b)); return pow(c / max(m, .05), vec3(1.5)) * mix(.45, 1., m); }
// Light on its way from o along l, as far as L: clear, tinted by up to two walls, or stopped
int walls = 2; vec3 wash = vec3(1.);   // walls: how many to follow light through; past one, a wash of the color already met will do
vec3 reach(vec3 o, vec3 l, float L) { vec3 k = vec3(1.); float t = 0.; Hit h; for (int i = 0; i < walls; i++) { if (!hit(o, l, h) || t + h.t > L) return k; if (uTrans <= 0. || uTower > .5) return vec3(0.); itm = int(floor(h.z * .5 + .01)); vec3 c = walls > 1 ? dyed(skinColor(vec2(h.u, h.f), .5)) : wash; Hit b; vec3 p = h.p + l * 6e-4; if (!hit(p, l, b)) return k; k *= c * min(1., 1.3 * gap(b.t * .7)); t += h.t + b.t; o = b.p + l * 6e-4; } return k * .5; }
// Light from the lamp inside: how much reaches o from one point on it, through up to three walls
float bulbK = 1.; float bulb(vec3 o, vec3 d) { float best = 1e9; for (int i = 0; i < 3; i++) if (i < uBn) { vec3 a = uBa[i].xyz, c = (a + uBb[i]) * .5; float r = uBa[i].w; vec3 s = vec3(r, length(uBb[i] - a) * .5 + r, r), q = (o - c) / s, e = d / s; float A = dot(e, e), B = dot(q, e), D = B * B - A * (dot(q, q) - 1.); if (D > 0.) { float t = (-B - sqrt(D)) / A; if (t > 0. && t < best) { best = t; vec3 w = (q + e * t) / vec3(1., 2.5, 1.); bulbK = pow(clamp(dot(normalize(w), -d), 0., 1.), 1.3); } } } return best; }
// A point on the lamp, seen from o: direction, distance, strength
vec3 toLamp(vec3 o, out vec3 l, out float L) { int i = min(int(rnd() * float(uBn)), uBn - 1); vec3 to = mix(uBa[i].xyz, uBb[i], rnd()) + normalize(vec3(rnd(), rnd(), rnd()) - .5) * uBa[i].w - o; L = length(to); l = to / L; return WARM * uGl * float(uBn) / max(L * L, .05); }
// Light still to be followed: [0] the studio lamp, [1] the lamp inside. Everything asks here, so the costly walk through walls is written only once
vec3 so[2], sl[2], sw[2]; float sL[2];
vec3 table(vec3 p, vec2 scr, vec3 T) { vec2 m = (p.xz - uC.xy) / uC.z * .5 + .5; float ao = all(lessThan(abs(m - .5), vec2(.495))) ? 1. - texture2D(uAo, m).r : 1.; bool near1 = all(lessThan(abs(toMap(p) - .5), vec2(.495)));
  float far = length(p.xz), dim = mix(1.04, .74, smoothstep(.5, 9., length(p.xz - normalize(uL.xz) * 1.5))), fade = smoothstep(3.5, 14., far), shade = near1 ? uCast : 0.; vec3 sun = uFloor * .62 * uPower * mix(.9, 1., ao) * dim, col = uFloor * .44 * mix(.45, 1., ao) * dim + sun * (1. - shade);
  so[0] = so[1] = p + vec3(0., .002, 0.); sl[0] = lamp(); sL[0] = 1e9; sw[0] = T * sun * shade * (1. - fade);
  if (uBn > 0) { vec3 e = toLamp(so[1], sl[1], sL[1]); sw[1] = T * (uFloor + .05) * e * max(sl[1].y, 0.) * (1. - fade); }
  return mix(col, backdrop(scr), fade); }
void main() {
  seed = uint(gl_FragCoord.x + uOff.x + 16.) * 1973u + uint(gl_FragCoord.y + uOff.y + 16.) * 9277u + uint(uN) * 26699u + 1u; rnd(); rnd();
  vec2 j = vec2(rnd() + rnd(), rnd() + rnd()) - .5, scr = (gl_FragCoord.xy + uOff - .5 + j) / uSize; vec4 a = uInv * vec4(scr * 2. - 1., 1., 1.); vec3 o = uCam, d = normalize(a.xyz / a.w - o), T = vec3(1.), C = vec3(0.); bool soft = false; float blur = 0.; Hit h;
  vec3 l = normalize(uL), sun = vec3(1., .96, .9) * 1.08 * uPower;
  for (int i = 0; i < 7; i++) {
    bool got = hit(o, d, h); float tf = d.y < -1e-5 ? -o.y / d.y : 1e9;
    if (uBn > 0 && uHid < .5) { float tb = bulb(o, d); if (tb < tf && (!got || tb < h.t)) { if (!soft) C += T * bulbGlow(bulbK); break; } }
    bool last = false; sw[0] = sw[1] = vec3(0.);
    if (!got || tf < h.t) { if (tf < 60. && uCam.y > .02) { C += T * table(o + d * tf, scr, T); last = true; } else { C += T * (i == 0 ? backdrop(scr) : soft ? around(d) : env(d, blur)); break; } }
    else {
    itm = int(floor(h.z * .5 + .01)); float side = h.z - 2. * float(itm); vec3 p = h.p, n = h.n, g = h.g; if (h.side < 0.) { o = p + d * 1e-3; continue; }
    float nv = clamp(-dot(d, n), 0., 1.), F = fres(nv, 1. / 1.5), q = i == 0 ? max(F, .22) : F;
    if (rnd() < q) { T *= F / q; d = reflect(d, n); if (dot(d, g) < 0.) d = normalize(d - 1.02 * dot(d, g) * g); o = p + g * 4e-4; continue; } T *= (1. - F) / (1. - q);
    // Down through the clear layer to the color
    vec3 inn = refract(d, n, 1. / 1.5); int me = itm; float deep = uCase * .60 * uWall * min(h.w, 1.3); vec2 at = vec2(h.u, h.f); if (deep > 0. && !soft) at = under(h, inn * deep / max(dot(inn, -n), .3)); vec3 alb = clamp(skinColor(at, side), .004, .97);
    alb = mix(alb, pow(alb, vec3(1.35)) * 1.06, uCase * .7 * (1. - uPearl * .6));   // wet, saturated color under glass
    vec3 film = filmAt(p, nv, h.u);
    if (uLuster > 0. && !soft) { float m = (uPearl > .5 ? .34 : .62) * uLuster * (1. - .75 * uGilt * smoothstep(.35, .65, side));
      // On a lamp the pearl sheen is worked out directly instead of by chance, which would leave a sandy grain
      if (uBn > 0 && uPearl > .5) { if (i == 0) { vec3 r = reflect(d, n); r = normalize(r + cosine(r) * .42); if (dot(r, g) < .02) r = normalize(r + g * (.05 - dot(r, g))); Hit b; vec3 s = hit(p + g * 5e-4, r, b) ? .55 * alb * softLight(n) : env(r, .30); C += T * m * mix(film, vec3(.85), .5) * s; } T *= 1. - m; }
      else if (rnd() < m) { T *= uPearl > .5 ? mix(film, vec3(.85), .5) : mix(alb * mix(vec3(1.), .35 + 1.25 * film, .5), film * film * 1.25 + .04, .30 + .45 * smoothstep(.05, .95, 1. - nv)) * 1.15; blur = .16; vec3 r = reflect(d, n); d = normalize(r + cosine(r) * (uPearl > .5 ? .42 : .24)); if (dot(d, g) < .02) d = normalize(d + g * (.05 - dot(d, g))); o = p + g * 4e-4; continue; } }
    // Part of the light crosses the wall and glows out of the other side
    float cross1 = 0.; vec3 far1 = p; if (uTrans > 0. && uTower < .5 && !(uBn > 0 && soft)) { Hit b; if (hit(p - g * 6e-4, -n, b)) { cross1 = gap(b.t); far1 = b.p; } }
    if (uBn > 0 && soft) { walls = 1; wash = dyed(alb); } T *= alb; float nl = dot(n, l); vec3 up = p + g * 5e-4;
    vec3 back = far1 - n * 6e-4, tone = mix(vec3(1.), dyed(alb), .6);
    { bool thru = nl <= 0.; vec3 w = thru ? tone * cross1 * 1.9 * -nl : vec3((1. - cross1) * nl); so[0] = thru ? back : up; sl[0] = lamp(); sL[0] = 1e9; if (!thru || cross1 > .01) sw[0] = T * sun * w; }
    if (uBn > 0 && i < 4) { vec3 lb; float L; vec3 e = toLamp(p, lb, L); float nb = dot(n, lb); bool thru = nb <= 0.; if (!thru || cross1 > .01) { vec3 w = vec3((1. - cross1) * nb) * mix(vec3(1.), gold(h.u, L * L) / max(alb, .004), uGilt * smoothstep(.35, .65, side)); if (thru) { itm = me; w = dyed(clamp(skinColor(vec2(h.u, h.f), 1. - side), .004, .97)) * cross1 * 2.2 * -nb; if (uGilt > 0.) w += uGilt * GILT * vec3(1., .72, .5) / max(alb, .004) * cross1 * cross1 * .05 * -nb; } so[1] = thru ? back : up; sl[1] = lb; sL[1] = L; sw[1] = T * e * w; } }
    if (rnd() < cross1) { o = far1 - n * 6e-4; d = cosine(-n); T *= tone; } else if (uBn > 0 && i > 1) { C += T * around(n) * .7; last = true; }   // a lamp is lit from close by; farther bounces add nothing you can see
    else { o = up; d = cosine(n); if (dot(d, g) < 0.) d = normalize(d - 1.02 * dot(d, g) * g); } soft = true;
    if (i > 2 || (uBn > 0 && i > 0)) { float z = clamp(max(T.r, max(T.g, T.b)), .08, 1.); if (rnd() > z) last = true; T /= z; }
    }
    if (uBn > 0 && i > 0) { int k = rnd() < .5 ? 0 : 1; sw[k] *= 2.; sw[1 - k] = vec3(0.); }   // past the first surface, one light at a time
    for (int k = 0; k < 2; k++) if (max(sw[k].r, max(sw[k].g, sw[k].b)) > 1e-4) C += sw[k] * reach(so[k], sl[k], sL[k]);
    if (last) break;
  }
  float m = max(C.r, max(C.g, C.b)); gl_FragColor = vec4(m < 9. ? C : C * 9. / m, 1.);
}`});
// Light rays from the lamp: those that pass through glass land on the table as colored, focused light
const pts = new THREE.BufferGeometry(); pts.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PH * PH * 3).map((_, i) => i % 3 === 0 ? (i / 3) % PH : i % 3 === 1 ? Math.floor(i / 3 / PH) : 0), 3));
const light = new THREE.ShaderMaterial({uniforms:U, depthTest:false, depthWrite:false, transparent:true, blending:THREE.CustomBlending, blendEquation:THREE.AddEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, vertexShader:COMMON + TRACE + `varying vec3 vC;
void main() { seed = uint(gl_VertexID) * 7919u + uint(uDisp > 0. ? floor(uN / 3.) : uN) * 104729u + 3u; rnd(); rnd(); vec2 q = (position.xy + vec2(rnd(), rnd())) / ${PH}. * 2. - 1.; vec3 l = lamp(), d = -l, T = vec3(0.); vec3 f = vec3(uC.x + q.x * uC.z, 0., uC.y + q.y * uC.z), o = f + l * 30.; bool inside = false; vec3 ls = vec3(0.); float D = 0.; Hit h; vec2 at = vec2(9.);
  int ch = int(uN) % 3; float n = ior(ch); vec3 W = vec3(1.); if (uDisp > 0.) { W = vec3(0.); W[ch] = 3.; }
  for (int i = 0; i < 10; i++) { bool got = hit(o, d, h); if (!got) { if (i > 0 && d.y < -.02) { vec3 p = o + d * (-o.y / d.y); at = (p.xz - uC.xy) / uC.z; T = W; } break; }
    inside = h.side < 0.; vec3 p = h.p; if (inside) W *= exp(-.3 * (ls + h.s) * through(D, h.t)); if (uSolid > .5 && uThr > 0.) W *= 1. - .7 * cane(h.u, h.f, uThr); if (uSolid < .5 && mod(h.z + .01, 2.) > .61) W *= (1. - .65 * uMilk) * (1. - (uThr > 0. ? threads(h.u, h.f, 8. + 40. * uThr, .0068, uRound) : 0.)); float eta = inside ? n : 1. / n, F = fres(clamp(-dot(d, h.n), 0., 1.), eta);
    if (rnd() < F) { d = reflect(d, h.n); o = p + h.g * 4e-4; } else { if (h.in1 > 0.) W *= lining(h.in1); d = refract(d, h.n, eta); o = p - h.g * 4e-4; inside = !inside; } ls = h.s; }
  vC = T * ${(LM * LM / PH / PH).toFixed(4)}; gl_Position = vec4(at, 0., 1.); gl_PointSize = 1.; }`, fragmentShader:`varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.); }`});
const pm = new THREE.Points(pts, light), ps = new THREE.Scene(); pm.frustumCulled = false; ps.add(pm);
const mean = new THREE.ShaderMaterial({uniforms:{a:{value:null}, b:{value:null}, k:{value:1}}, vertexShader:QV, fragmentShader:`uniform sampler2D a, b; uniform float k; varying vec2 vUv; void main() { vec4 s = texture2D(b, vUv); if (!(s.r + s.g + s.b < 1e6)) s = vec4(0.); gl_FragColor = k >= 1. ? s : mix(texture2D(a, vUv), s, k); }`, depthTest:false, depthWrite:false});
const soft = new THREE.ShaderMaterial({uniforms:{t:{value:null}, d:{value:new V2()}}, vertexShader:QV, fragmentShader:`uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main() { vec4 s = vec4(0.); float w = 0.; for (int i = -4; i <= 4; i++) { float k = exp(-float(i * i) / 7.); s += texture2D(t, vUv + d * float(i)) * k; w += k; } gl_FragColor = s / w; }`, depthTest:false, depthWrite:false});
const out = new THREE.ShaderMaterial({uniforms:{...G, t:{value:null}, w:{value:1}, px:{value:new V2()}, sg:{value:0}}, vertexShader:QV, fragmentShader:COMMON + `uniform sampler2D t; uniform float w, sg; uniform vec2 px; varying vec2 vUv;
// Grain cleanup: average only with neighbors that differ by no more than the grain still left, so edges and threads stay sharp
vec3 sq(vec2 p) { vec3 c = max(texture2D(t, p).rgb, 0.); return sqrt(c / (1. + c)); }
void main() { vec3 c = sq(vUv); if (sg > .002) { vec3 s = vec3(0.); float q = 0.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec3 v = sq(vUv + vec2(x, y) * px), d = v - c; float g = exp(-float(x * x + y * y) / 4. - dot(d, d) / (2. * sg * sg)); s += v * g; q += g; } c = s / q; }
  c *= c; gl_FragColor = vec4(show(c / max(1. - c, 1e-3)).rgb, w); }`, transparent:true, depthTest:false, depthWrite:false});
const Q = (m, t) => { quad.material = m; gl.setRenderTarget(t); gl.render(qs, qc); };

let clear = true, bvh = null, built = null, nPh = 0, every = 1, n = 0, strip = 0, strips = 1, strips1 = 1;
function build() {   // one search tree over every piece in view
  const it = kit.items(); let nv = 0, ni = 0; for (const i of it) { nv += i.b.pos.length / 3; ni += i.b.idx.length; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), att = new Float32Array(nv * 4), idx = new Uint32Array(ni); let v = 0, k = 0;
  for (const [q, {b}] of it.entries()) { pos.set(b.pos, v * 3); nor.set(b.nrm, v * 3); att.set(b.att, v * 4); if (q) for (let j = v * 4 + 2; j < (v + b.pos.length / 3) * 4; j += 4) att[j] += 2 * q; for (let j = 0; j < b.idx.length; j++) idx[k++] = b.idx[j] + v; v += b.pos.length / 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  bvh = new BVH.MeshBVH(g, {maxLeafTris:4, strategy:BVH.CENTER}); U.bvh.value.updateFrom(bvh); U.tN.value.updateFrom(new THREE.BufferAttribute(nor, 3)); U.tA.value.updateFrom(new THREE.BufferAttribute(att, 4)); built = it[0].geo;
}
function restart() { n = 0; nPh = 0; strip = 0; }
function size(w, h) { if (one.width === w && one.height === h) return; for (const t of [one, sumA, sumB]) t.setSize(w, h); restart(); }
function sync() {
  const it = kit.items(), p = kit.piece(); if (!it.length) return; if (built !== it[0].geo) { build(); restart(); } kit.lightMaps();
  const u = it[0].m.u; for (const k of ['uBody', 'uDeep', 'uLip']) U[k].value.copy(u[k].value); U.uStr.value = u.uStr.value * (.8 + .5 * u.uCraft.value); U.uGlow.value = 2.4 * .8 / (.8 + .5 * u.uCraft.value); for (const k of ['uThr', 'uRound', 'uMilk', 'uHeart']) U[k].value = u[k].value; U.uThrC.value.copy(u.uThrC.value); U.uDeepR.value = u.uDeepR.value; U.uLipW.value = u.uLipW.value; U.uSolid.value = u.uSolid.value; U.uWall.value = it[0].b.solid ? .55 * it[0].b.sc : p.wall / 100;
  U.uCraft.value = u.uCraft.value; U.uCs.value = u.uCs.value; if (p.glass !== 'clear') { for (const k of SOLIDU) U[k].value.copy(u[k].value); for (const k of SOLIDF) U[k].value = u[k].value; it.forEach((x, i) => x.m.u.uArm.value.forEach((a, j) => { U.uArm.value[i * 8 + j] = a; })); } clear = p.glass === 'clear'; U.uDisp.value = p.prism === undefined ? .6 : p.prism;
  cam.updateMatrixWorld(); U.uInv.value.copy(cam.projectionMatrix).invert().premultiply(cam.matrixWorld); G.uCam.value.copy(cam.position);
}
// Focused light on the table: one more round of light rays, averaged in and softened
function photons() {
    gl.setRenderTarget(ph1); gl.setClearColor(0, 1); gl.clear(); gl.render(ps, qc);
    mean.uniforms.a.value = phA.texture; mean.uniforms.b.value = ph1.texture; mean.uniforms.k.value = 1 / ++nPh; Q(mean, phB); [phA, phB] = [phB, phA];
    const r = (1 + 2.5 / Math.sqrt(1 + n * .35)) / LM; soft.uniforms.t.value = phA.texture; soft.uniforms.d.value.set(r, 0); Q(soft, phT); soft.uniforms.t.value = phT.texture; soft.uniforms.d.value.set(0, r); Q(soft, phS);
}
// For prints: the picture is made tile by tile. First the light on the table, once for all tiles
let part = null; const settle = i => { if (!i) { restart(); sync(); } if (!clear) return false; U.uN.value = i; photons(); return true; };
// One step of work; returns how many full passes are done
function step() {
  if (!n && !strip) sync(); U.uN.value = n; U.uSize.value.set(...(part ? part.full : [one.width, one.height])); U.uOff.value.set(...(part ? part.at : [0, 0]));
  if (!strip) strips = strips1;   // only ever change between passes
  if (clear && !strip && !self.noPh && n % every === 0) photons();
  const h = one.height, y0 = Math.floor(h * strip / strips), y1 = Math.floor(h * (strip + 1) / strips); one.scissorTest = true; one.scissor.set(0, y0, one.width, y1 - y0); Q(clear ? view : solidView(), one);
  if (++strip < strips) return n; strip = 0;
  mean.uniforms.a.value = sumA.texture; mean.uniforms.b.value = one.texture; mean.uniforms.k.value = 1 / (n + 1); Q(mean, sumB); [sumA, sumB] = [sumB, sumA]; return ++n;
}
function show(w = 1) { G.uRes.value.set(one.width, one.height); out.uniforms.t.value = sumA.texture; out.uniforms.w.value = w; out.uniforms.px.value.set(1 / one.width, 1 / one.height); out.uniforms.sg.value = self.clean * 1 / Math.sqrt(Math.max(n, 1)); gl.autoClear = false; Q(out, null); }
// Resolves when the graphics card has really finished, so slow devices never build up a backlog
const settled = () => new Promise(done => { const g = gl.getContext(), f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); const t0 = performance.now(), look = () => { const r = g.clientWaitSync(f, 0, 0); if (r === g.TIMEOUT_EXPIRED && performance.now() - t0 < 15000) setTimeout(look, 4); else { g.deleteSync(f); done(); } }; look(); });
const self = {settle, tile:p => { part = p; restart(); }, step, show, settled, restart, size, sync, passes:() => n, setStrips:k => { strips1 = k; }, strips:() => strips, setEvery:k => { every = k; }, target:() => sumA, noPh:false, clean:1, glow:U.uGlow, light:() => phA};
return self;
}
