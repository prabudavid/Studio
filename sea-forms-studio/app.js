{
const $ = id => document.getElementById(id), pct = v => Math.round(v * 100) + '%', clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Controls. p = panel, h = heading before it, fm = only these forms, gs = only these kinds of glass, g = rebuilds the shape
const C = [
  {k:'form', p:0, g:1, t:'seg', l:'Form', h:'Shells, stars and blown forms', o:[['fan','Fan'],['scallop','Scallop'],['cockle','Cockle'],['tower','Spiral tower'],['star','Star bowl'],['squirt','Sea squirt'],['whelk','Whelk bottle'],['lamp','Ribbon lamp'],['jelly','Comb jelly lamp'],['plate','Ear shell plate'],['wings','Wings'],['anemone','Anemone']]},
  {k:'count', p:0, g:1, t:'seg', l:'Show', o:[[1,'One'],[2,'Pair'],[3,'Three siblings']]},
  {k:'over', p:0, g:1, fm:'fan scallop cockle tower star anemone plate wings', t:'chk', l:'Turn it over'},
  {k:'size', p:0, g:1, h:'Shape', l:'Size', a:10, b:60, s:1, f:v => v + ' cm'},
  {k:'depth', p:0, g:1, l:'Depth', a:.15, b:1, s:.01, f:pct},
  {k:'arms', p:0, g:1, fm:'star', l:'Arms', a:3, b:8, s:1, f:v => v},
  {k:'reach', p:0, g:1, fm:'star', l:'Arm reach', a:.1, b:1, s:.01, f:pct},
  {k:'swirl', p:0, g:1, fm:'star', l:'Swirl', a:-1.2, b:1.2, s:.01, f:v => Math.round(v * 57) + '°'},
  {k:'spread', p:0, g:1, fm:'fan', l:'Spread', a:0, b:1, s:.01, f:pct},
  {k:'turns', p:0, g:1, fm:'tower whelk lamp', l:'Turns', a:1, b:8, s:.1, f:v => v.toFixed(1)},
  {k:'taper', p:0, g:1, fm:'tower lamp', l:'Taper', a:0, b:1, s:.01, f:pct},
  {k:'coil', p:0, g:1, fm:'tower lamp', l:'Openness of the coil', a:0, b:1, s:.01, f:pct},
  {k:'sway', p:0, g:1, fm:'lamp scallop star cockle anemone', l:'Loosened by heat', a:0, b:1, s:.01, f:v => v ? pct(v) : 'Even'},
  {k:'heart', p:0, g:1, fm:'lamp', l:'Thick heart, thin edges', a:0, b:1, s:.01, f:v => v ? pct(v) : 'None'},
  {k:'necks', p:0, g:1, fm:'squirt', l:'Necks', a:1, b:3, s:1, f:v => v},
  {k:'ledge', p:0, g:1, fm:'whelk', l:'Spiral depth', a:0, b:1, s:.01, f:pct},
  {k:'slump', p:0, g:1, fm:'squirt whelk anemone jelly', l:'Slump', a:0, b:1, s:.01, f:pct},
  {k:'lean', p:0, g:1, fm:'squirt whelk anemone lamp jelly', l:'Lean', a:-1, b:1, s:.01, f:pct},
  {k:'lobes', p:0, g:1, fm:'jelly', l:'Two lobes at the crown', a:0, b:1, s:.01, f:pct},
  {k:'twist', p:0, g:1, fm:'jelly', l:'Twist of the rows', a:-1.5, b:1.5, s:.01, f:pct},
  {k:'liftL', p:0, g:1, fm:'wings', l:'Left wing rises', a:0, b:1, s:.01, f:pct},
  {k:'liftR', p:0, g:1, fm:'wings', l:'Right wing rises', a:0, b:1, s:.01, f:pct},
  {k:'curlL', p:0, g:1, fm:'wings', l:'Left wing curls', a:0, b:1, s:.01, f:pct},
  {k:'curlR', p:0, g:1, fm:'wings', l:'Right wing curls', a:0, b:1, s:.01, f:pct},
  {k:'uneven', p:0, g:1, fm:'wings', l:'One wing longer', a:-1, b:1, s:.01, f:pct},
  {k:'bank', p:0, g:1, fm:'wings', l:'Twist through the body', a:0, b:1, s:.01, f:pct},
  {k:'ruffle', p:0, g:1, fm:'fan scallop cockle star squirt whelk anemone lamp plate wings jelly', l:'Ruffled rim', a:0, b:1, s:.01, f:pct},
  {k:'wall', p:0, g:1, l:'Glass thickness', a:4, b:22, s:1, f:v => v + ' mm'},
  {k:'ribs', p:0, g:1, h:'Ribs', l:'Rib count', a:0, b:60, s:1, f:v => v || 'None'},
  {k:'ribD', p:0, g:1, l:'Rib depth', a:0, b:1, s:.01, f:pct},
  {k:'craft', p:0, g:1, h:'The hand', l:'Handmade', a:0, b:1, s:.01, f:v => v ? pct(v) : 'Nearly perfect'},
  {k:'hand', p:0, g:1, l:'Lean and loose shape', a:0, b:1, s:.01, f:pct},
  {k:'glass', p:1, t:'seg', l:'Kind of glass', h:'Glass', o:[['clear','Clear'],['opaque','Opaque'],['pearl','Pearl']]},
  {k:'c1', p:1, t:'col', gs:'clear pearl', l:'Body'}, {k:'c2', p:1, t:'col', gs:'clear pearl', l:'Deep'}, {k:'c3', p:1, t:'col', gs:'clear pearl', l:'Lip'},
  {k:'strength', p:1, gs:'clear', l:'Color depth', a:.05, b:1, s:.01, f:pct},
  {k:'deepR', p:1, gs:'clear pearl', l:'Reach of the deep color', a:.05, b:1, s:.01, f:pct},
  {k:'lipW', p:1, gs:'clear pearl', l:'Lip width', a:0, b:.3, s:.01, f:pct},
  {k:'milk', p:1, gs:'clear', l:'Milky veil', a:0, b:1, s:.01, f:v => v ? pct(v) : 'None'},
  {k:'thr', p:1, gs:'clear', h:'Hand-laid threads', l:'Threads', a:0, b:1, s:.01, f:v => v ? Math.round(8 + 40 * v) : 'None'}, {k:'thrC', p:1, t:'col', gs:'clear', l:'Thread'},
  {k:'oP', p:1, t:'seg', gs:'opaque', h:'Outside', l:'Pattern', o:0},
  {k:'oA', p:1, t:'col', gs:'opaque', l:'First'}, {k:'oB', p:1, t:'col', gs:'opaque', l:'Second'}, {k:'oC', p:1, t:'col', gs:'opaque', l:'Accent'},
  {k:'iP', p:1, t:'seg', gs:'opaque', h:'Inside', l:'Pattern', o:0},
  {k:'iA', p:1, t:'col', gs:'opaque', l:'First'}, {k:'iB', p:1, t:'col', gs:'opaque', l:'Second'}, {k:'iC', p:1, t:'col', gs:'opaque', l:'Accent'},
  {k:'wrapW', p:1, gs:'opaque', h:'Lip wrap', l:'Width', a:0, b:.2, s:.01, f:v => v ? pct(v) : 'None'}, {k:'wrapC', p:1, t:'col', gs:'opaque', l:'Wrap'},
  {k:'pscale', p:1, gs:'opaque', h:'Surface', l:'Pattern size', a:.5, b:2, s:.05, f:v => '×' + v.toFixed(2)},
  {k:'casing', p:1, gs:'opaque pearl', l:'Clear layer over the color', a:0, b:1, s:.01, f:v => v ? pct(v) : 'None'},
  {k:'trans', p:1, gs:'opaque pearl', l:'Glow through thin glass', a:0, b:1, s:.01, f:v => v ? pct(v) : 'None'},
  {k:'luster', p:1, gs:'opaque pearl', l:'Iridescent luster', a:0, b:1, s:.01, f:pct},
  {k:'lit', p:2, fm:'lamp jelly', h:'Lamp', l:'Light inside', a:0, b:1, s:.01, f:v => v ? pct(v) : 'Off'},
  {k:'light', p:2, h:'Light', l:'Direction', a:0, b:360, s:1, f:v => v + '°'}, {k:'lightH', p:2, l:'Height', a:25, b:80, s:1, f:v => v + '°'},
  {k:'power', p:2, l:'Brightness', a:0, b:1, s:.01, f:pct}, {k:'cast', p:2, l:'Light cast on the table', a:0, b:1, s:.01, f:pct},
  {k:'floor', p:2, t:'seg', h:'Table', l:'Color', o:[['warm','Warm'],['white','White'],['rose','Rose'],['dark','Dark']]},
  {k:'trace', p:2, t:'chk', h:'Finish', l:'Render by itself when still'}, {k:'prism', p:2, gs:'clear', l:'Rainbow edges', a:0, b:2, s:.05, f:pct},
  {k:'spin', p:2, h:'Turntable', t:'chk', l:'Turn slowly'}];
const PAT = [[0,'Plain'],[1,'Combed'],[2,'Net'],[3,'Sliced cane'],[4,'Dotted rows'],[5,'Rings'],[6,'Cone tents'],[7,'Laid threads'],[8,'Rolled powder']]; for (const c of C) if (c.o === 0) c.o = PAT;
const BASE = {form:'fan', count:1, over:false, size:30, depth:.45, arms:5, reach:.5, swirl:.25, spread:.55, turns:5, taper:.5, coil:.5, ruffle:.1, wall:10, ribs:26, ribD:.5, hand:.5, craft:0, necks:2, ledge:.5, slump:.5, lean:0, lit:.6, sway:0, heart:0, liftL:.18, liftR:.88, curlL:.12, curlR:.94, uneven:.5, bank:.65, lobes:.85, twist:.45, milk:0, thr:0, thrC:'#f4efe0', casing:.5, trans:.5, wrapW:0, wrapC:'#0e5a5c', seed:3, glass:'clear', c1:'#cdb4f2', c2:'#5a1fa8', c3:'#1fb5b0', strength:.6, deepR:.5, lipW:.06, oP:2, oA:'#0f2f63', oB:'#3fb6c6', oC:'#fbe7c6', iP:4, iA:'#d9304a', iB:'#fdb872', iC:'#fff4dc', pscale:1, luster:.6, light:310, lightH:48, power:.5, cast:.9, floor:'warm', spin:false, trace:true, prism:.6};
const PEARL = {glass:'pearl', c1:'#f6f1ec', c2:'#b4e4dc', c3:'#f59f8c', lipW:.1, deepR:.45, luster:.6};
const PRE = [
  ['squirt', 'Sea Squirt', {form:'squirt', ribs:0, c1:'#8fd0c8', c2:'#2a62b4', c3:'#f2b544', strength:.16, deepR:.5, lipW:.08, milk:.6, thr:.6, size:26, wall:11, ruffle:.2}],
  ['lampcoral', 'Drift', {form:'lamp', glass:'clear', ribs:0, size:36, power:0.1, floor:'dark', prism:0, wall:14, lit:0.5, heart:0.85, turns:3, taper:0.85, depth:0.7, coil:0.5, sway:0.7, ruffle:0.2, c1:'#ffc08a', c2:'#f4604e', c3:'#ffeadb', lipW:0.2, deepR:0.5, strength:0.1, milk:0.85, thr:0.3, thrC:'#fff1e0', seed:9}],
  ['lampdrift', 'Smoke Drift', {form:'lamp', glass:'clear', ribs:0, size:36, power:0.1, floor:'dark', prism:0, wall:14, lit:0.5, heart:0.9, turns:2.5, taper:0.8, depth:0.75, coil:0.45, sway:1, ruffle:0.3, c1:'#ffd9c4', c2:'#ff6a60', c3:'#fff0e6', lipW:0.25, deepR:0.35, strength:0.1, milk:0.8, thr:0.6, thrC:'#fff6ea', seed:21}],
  ['lamppearl', 'Pearl Drift', {form:'lamp', ...PEARL, ribs:0, size:36, power:.3, floor:'dark', turns:2.5, taper:.8, depth:.75, coil:.45, sway:1, heart:.6, ruffle:.3, seed:21, c1:'#faf3f0', c3:'#f0735c', wall:7, trans:.9, luster:.7, lit:.35}],
  ['lampjelly', 'Comb Jelly Lamp', {form:'jelly', glass:'clear', ribs:0, ribD:0, size:34, wall:10, floor:'dark', power:.12, prism:0, lit:.6, c1:'#e9f7fa', c2:'#7a56ec', c3:'#f65f38', thrC:'#38ceb8', strength:.1, deepR:.5, lipW:.1, milk:.006, thr:.85, seed:38, lobes:.85, twist:.45, lean:.3, ruffle:.3, slump:.4, depth:.45}],
  ['abalone', 'Abalone Plate', {form:'plate', glass:'opaque', ribs:0, size:34, wall:8, depth:.3, luster:.7, iP:5, iA:'#1f7f8c', iB:'#8fd6cf', iC:'#f3b6cf', oP:8, oA:'#4a2230', oB:'#a8523a', oC:'#e8c49a'}],
  ['wings', 'Pelagic Wings', {form:'wings', ribs:0, c1:'#3d97e8', c2:'#2431b4', c3:'#c4f4ea', lipW:.17, strength:.36, deepR:.55, milk:.1, thr:.45, thrC:'#e9fbff', prism:0, size:51, wall:12, ruffle:.12, seed:31, liftL:.25, liftR:.88, curlL:.22, curlR:.94, uneven:.5, bank:.65}],
  ['whelk', 'Whelk Bottle', {form:'whelk', ribs:0, turns:1.9, ledge:1, c1:'#f7c96a', c2:'#2a93a6', c3:'#d9542f', strength:.12, deepR:.46, lipW:.06, milk:.35, thr:.3, thrC:'#fff3dc', size:30, wall:10, ruffle:.3, lean:.7, seed:24}],
  ['anemone', 'Anemone Bowl', {form:'anemone', glass:'opaque', ribs:24, ribD:.5, ruffle:.5, slump:.62, size:30, wall:8, oP:8, oA:'#5a1030', oB:'#e8705a', oC:'#e9a45c', iP:7, iA:'#f0a070', iB:'#ef7c6a', iC:'#a30f22', wrapW:.04, luster:0, seed:8}],
  ['scallop', 'Pearl Scallop', {form:'scallop', ...PEARL, ruffle:.3, floor:'rose'}],
  ['cockles', 'Cockle Pair', {form:'cockle', glass:'opaque', count:2, over:true, ribs:34, ribD:.55, size:18, wall:6, oP:5, oA:'#0d3f86', oB:'#14788f', oC:'#e0aa35', iP:0, iA:'#f7a3c0', iB:'#9fe5dc', luster:.8}],
  ['tower', 'Staircase', {form:'tower', over:true, ribs:0, ribD:0, turns:3.6, taper:.6, c1:'#f3ddd0', c2:'#c0305f', c3:'#c0305f', lipW:0, size:30, strength:.14, deepR:.55, thr:.5, thrC:'#fffaf0'}],
  ['tides', 'Five Tides', {form:'star', ribs:0, c1:'#ffb088', c2:'#b3204a', c3:'#ffe3cf', lipW:.2, size:28, wall:14, strength:.4, deepR:.8, sway:.9, seed:31, depth:.6, prism:0, thr:.45, thrC:'#fff1e0', milk:.25}],
  ['reef', 'Star Reef', {form:'star', ribs:0, glass:'opaque', luster:0, depth:.52, wall:12, size:28}],
  ['pstar', 'Pearl Star', {form:'star', ...PEARL, c2:'#f7ad9c', c3:'#f8d9cc', ribs:30, ribD:.4, swirl:.45, reach:.55, size:28, seed:21, floor:'rose'}],
  ['lagoon', 'Lagoon Scallop', {form:'scallop', ribs:30, ribD:.6, c1:'#9fe0d8', c2:'#1f4fa8', c3:'#b5c934', strength:.5, ruffle:.35, depth:.5, seed:5, sway:1, thr:.25, thrC:'#eaf7d8'}],
  ['cone', 'Cone Star', {form:'star', arms:6, ribs:0, glass:'opaque', oP:8, oA:'#4a1420', oB:'#c4562e', oC:'#f6d28a', iP:6, iA:'#e0865a', iB:'#a33a2a', iC:'#fbf0dc', wrapW:.03, wrapC:'#4a1420', luster:.15, depth:.62, reach:.35, size:26, seed:8}]];
for (const p of PRE) p[2].craft = .65;   // ready-made pieces show the hand; saved designs from before keep their look
// The colors nine pieces now open in, for a wider range across the gallery. The color each was first made in stays, as its second choice
const FRESH = {
  squirt:['Sea grape', {c1:'#c6dc5a', c2:'#0f6a3c', c3:'#eef08a', thrC:'#f6ffd0'}], whelk:['Urchin violet', {c1:'#b583e6', c2:'#3d1386', c3:'#f08a1e', thrC:'#ffe0b0'}],
  tower:['Squid ink', {c1:'#d9dbe0', c2:'#14151c', c3:'#14151c', thrC:'#ffffff'}], abalone:['Deep paua', {oA:'#0b1626', oB:'#1d3f5a', oC:'#5fc0b0', iA:'#0b2a6b', iB:'#0fa08a', iC:'#7a3cc8', floor:'white'}],
  lampdrift:['Smoke', {c1:'#c9c2ba', c2:'#3a3846', c3:'#f0c27a', thrC:'#ffd27a'}], lamppearl:['Black pearl', {c1:'#7d8490', c2:'#2f6f74', c3:'#2a1f45'}],
  tides:['Honey', {c1:'#ffd257', c2:'#9a4a08', c3:'#fff3c4', thrC:'#fffbe6'}], pstar:['Moon lilac', {c1:'#f1edfa', c2:'#a48aec', c3:'#8fc4ea', floor:'dark'}],
  cone:['Ink and bone', {oA:'#0d0f16', oB:'#2b2f3c', oC:'#f3ead6', iA:'#c9b48a', iB:'#14161e', iC:'#f8f3e6', wrapC:'#0d0f16', luster:0}]};
for (const id in FRESH) { const o = PRE.find(p => p[0] === id)[2], [n, q] = FRESH[id], was = {}; for (const k in q) was[k] = k in o ? o[k] : BASE[k]; HUES[id] = [n, [HUES[id][0], was], ...HUES[id].slice(1).map(([m, x]) => [m, {...was, ...x}])]; Object.assign(o, q); }
// Lamps have their own palettes: the heart, the glass around it, the edge, and (in clear glass) the threads
const LAMPS = {clear:[['Coral','#ffc08a','#f4604e','#ffeadb','#fff1e0'],['Peach','#ffd9c4','#ff6a60','#fff0e6','#fff6ea'],['Lagoon','#9fdcca','#2f8fb4','#e8f8ee','#f2fff6'],['Abyss','#a9bcec','#4f5bb4','#e6ecfa','#f0f4ff'],['Sea fan','#eebfd2','#a84a86','#fdebf0','#fff2f8'],['Kelp amber','#ffd080','#c8621c','#fff2d6','#fff6e0'],['Sea grape','#d3dc9c','#4f9a80','#f6f8e0','#fdffe8']],
  pearl:[['Coral edge','#faf3f0','#b4e4dc','#f0735c'],['Conch rose','#fbf0f0','#f3b4cc','#d8406c'],['Lagoon pearl','#f2f7f5','#9fd8ea','#1f8fb0'],['Moon lilac','#f5f1f8','#ccbcf2','#7a52c8'],['Champagne','#fbf4e6','#f4d49a','#c8862a'],['Sea mist','#f4f6ee','#bce2b4','#3f9a70']]};
const palettes = () => isLamp(S.form) && LAMPS[S.glass] || PALS[S.glass];
const PALS = {clear:[['Sea fan','#cdb4f2','#5a1fa8','#1fb5b0'],['Reef','#ffa68c','#d42a86','#2ba9a0'],['Lagoon','#9fe0d8','#1f4fa8','#b5c934'],['Blush','#ffc2ae','#e0358a','#e0358a'],['Sunset shell','#f2b04a','#8a2020','#ef7b86'],['Abyss','#7f9fe0','#241a70','#e6edf2']],
  pearl:[['Seafoam','#f6f1ec','#b4e4dc','#f59f8c'],['Blush','#f6f1ec','#f7ad9c','#f8d9cc'],['Rose','#f6f1ec','#f3b3cb','#b4e4dc'],['Peach','#f7f2ea','#fcdcc4','#f3b3cb']],
  opaque:[['Reef','#0f2f63','#3fb6c6','#fbe7c6','#d9304a','#fdb872','#fff4dc'],['Tide','#f3ead6','#0f5f73','#e2602f','#1b8f9c','#8be0d2','#157283'],['Peacock','#0d3f86','#14788f','#e0aa35','#f7a3c0','#9fe5dc','#fbe6dc'],['Cone shell','#b9502c','#8a3320','#f6e7cf','#f2a3b5','#f7ead9','#b9502c'],['Night garden','#1c2050','#5a2a86','#f0a23c','#e8642c','#f6c54e','#1c2050']]};
const KEYS = Object.keys(BASE), HEX = /^#[0-9a-f]{6}$/i, WING = /^(lift[LR]|curl[LR]|uneven|bank)$/, JELLY = /^(lobes|twist)$/, mine = o => KEYS.filter(k => k !== 'spin' && k !== 'trace' && (o.form === 'wings' || !WING.test(k)) && (o.form === 'jelly' || !JELLY.test(k))).map(k => o[k]).concat(o.form === 'wings' ? 2 : [], gilt(o) ? 'g1' : []);   // what makes a picture its own; settings of one form count only on that form
function clean(d) { if (!d || typeof d !== 'object') return null; const o = {...BASE}; for (const c of C) { const v = d[c.k]; if (v === undefined) continue; if (c.t === 'seg') { if (c.o.some(x => x[0] === v)) o[c.k] = v; } else if (c.t === 'chk') o[c.k] = !!v; else if (c.t === 'col') { if (HEX.test(v)) o[c.k] = v; } else if (Number.isFinite(+v)) o[c.k] = clamp(+v, c.a, c.b); } if (Number.isFinite(+d.seed)) o.seed = clamp(Math.round(+d.seed), 1, 99999); return o; }
let S = {...BASE, ...PRE.find(p => p[0] === SETS[0][1][0])[2], ...MOODS.lamp[0][1]}, hist = [JSON.stringify(S)], hi = 0, R = null, dirty = true, tt;
const toast = m => { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 2600); };

// Panels
for (let p = 0; p < 3; p++) { let h = '', cols = ''; const flush = () => { if (cols) h += `<div class="cols">${cols}</div>`; cols = ''; };
  for (const c of C.filter(c => c.p === p)) { const w = `data-w="${c.k}"`; if (c.t !== 'col') flush(); if (c.h) h += `<h2 data-h="${c.k}">${c.h}</h2>`;
    if (c.t === 'seg') h += `<div class="f" ${w}><span>${c.l}</span><div class="seg" role="group" aria-label="${c.h || ''} ${c.l}" id="${c.k}">${c.o.map(o => `<button type="button" data-v="${o[0]}">${o[1]}</button>`).join('')}</div></div>`;
    else if (c.t === 'chk') h += `<label class="chk" ${w}><input type="checkbox" id="${c.k}">${c.l}</label>`;
    else if (c.t === 'col') cols += `<label ${w}><input type="color" id="${c.k}">${c.l}</label>`;
    else h += `<div class="f" ${w}><label for="${c.k}">${c.l}<output id="${c.k}-o"></output></label><input type="range" id="${c.k}" min="${c.a}" max="${c.b}" step="${c.s}"></div>`;
    if (c.k === 'glass') h += `<div class="f"><span>Palettes</span><div class="seg pal" id="pal"></div></div>`;
    if (c.k === 'hand') h += `<div class="row"><button class="b" type="button" id="again">Make another</button></div><p class="note">The same settings never come out quite the same twice. Each new one has its own lean, rim, color streaks and bubbles.</p>`; }
  flush(); $('p' + p).innerHTML = h; }
// The simple panel: a collection, a piece, and three choices for it
const AT = Object.fromEntries(PRE.map((p, i) => [p[0], i])), kind = id => id.startsWith('lamp') ? 'lamp' : PRE[AT[id]][2].glass ? 'other' : 'clear', mood = {lamp:0, clear:0, other:0}; let shelf = 0, now = null, shop = false;
const made1 = (id, h, f, l) => ({...BASE, ...PRE[AT[id]][2], ...(h ? HUES[id][h][1] : {}), ...(f >= WILD ? wild(id, f) : f ? SHAPES[id][f - 1] : {}), ...MOODS[kind(id)][l][1]});
const same = o => KEYS.every(k => k === 'spin' || k === 'trace' || o[k] === S[k]);
// Which of the choices made this piece? None, if it was changed in the workshop
function whichOne() { const ids = PRE.map(p => p[0]).filter(id => PRE[AT[id]][2].form === S.form); if (now) ids.sort((a, b) => (b === now.id) - (a === now.id)); for (const id of ids) for (const f of S.seed >= WILD ? [S.seed] : [0, 1, 2, 3].slice(0, SHAPES[id].length + 1)) { if (f < WILD && (f ? SHAPES[id][f - 1].seed : PRE[AT[id]][2].seed || BASE.seed) !== S.seed) continue; for (let h = 0; h < HUES[id].length; h++) for (let l = 0; l < 3; l++) if (same(made1(id, h, f, l))) return {id, h, f, l}; } return null; }
const title = () => PRE[AT[now.id]][1] + (now.f >= WILD ? ' No.\u00a0' + now.f : NAMED[now.id] ? ', ' + NAMED[now.id][now.f] : '');
const swatch = o => o.glass === 'opaque' ? o.form === 'cockle' || o.form === 'lamp' ? [o.oC, o.oB, o.oA] : [o.iA, o.iB, o.oA] : o.form === 'jelly' ? [o.c2, o.thrC, o.c3] : o.glass === 'pearl' ? [o.c2, o.c1, o.c3] : [o.c2, o.c1, o.c3];
// Two screens: the gallery and one piece
// The gallery is hung like a wall, every piece with its own size. Column, row, width and height on a computer (twelve columns); the same on a phone (six columns); closeness
const SHOW = {
  lagoon:[[1, 1, 8, 12], [1, 1, 6, 9], 1.08], tower:[[9, 1, 4, 10], [1, 10, 2, 7], 1.12], scallop:[[9, 11, 4, 7], [3, 10, 4, 7], 1], wings:[[1, 13, 8, 8], [1, 17, 6, 7], 1.06],
  squirt:[[9, 18, 4, 10], [1, 24, 3, 8], 1.02], lampjelly:[[1, 21, 3, 11], [1, 38, 2, 9], 1.05], cockles:[[4, 21, 5, 5], [1, 32, 6, 6], 1], lampcoral:[[4, 26, 5, 12], [3, 38, 4, 9], 1], whelk:[[9, 28, 4, 10], [4, 24, 3, 8], 1], anemone:[[1, 32, 3, 6], [1, 77, 3, 6], 1],
  pstar:[[5, 38, 8, 11], [1, 47, 6, 8], 1.05], lampdrift:[[1, 38, 4, 10], [1, 55, 3, 7], 1], tides:[[1, 48, 4, 7], [1, 83, 6, 8], 1], reef:[[5, 49, 4, 6], [1, 62, 6, 8], 1], lamppearl:[[9, 49, 4, 10], [4, 55, 3, 7], 1], abalone:[[1, 55, 8, 10], [1, 70, 6, 7], 1.1], cone:[[9, 59, 4, 6], [4, 77, 3, 6], 1]};
const ORDER = Object.keys(SHOW), spot = ([c, r, w, h]) => `${r}/${c}/span ${h}/span ${w}`;
// The finished picture where there is one, so newly prepared pictures reach the gallery by themselves
const wallSrc = id => { const p = PICS[id]; return p && p.stamp === stamp(made1(id, 0, 0, 0)) ? p.pics[0].src || '/_blob/' + p.pics[0].id : `gallery/${id}.jpg`; }, hang = () => $('wall').querySelectorAll('[data-id]').forEach(b => { const i = b.querySelector('img'), u = wallSrc(b.dataset.id); if (i.getAttribute('src') !== u) i.src = u; });
let home = true; const body = document.body;
function screen(h, push) { home = h; body.classList.toggle('home', h); if (h) { carryOn(); workshop(false); $('bar').style.width = 0; } scrollTo(0, 0); if (push) try { history.pushState({piece:!h}, ''); } catch {} }
addEventListener('popstate', e => { if (!busy && !print) screen(!(e.state && e.state.piece)); });
// The finished picture comes up first, then the glass itself is ready to turn
async function openPiece(go) { if (busy) return; $('still').hidden = true; have = false; screen(false, true); size(); go(); hist = [JSON.stringify(S)]; hi = 0; sync(); frame(); const id = now && now.id, c = shelfPic(); if (c && await showStill(c) && now && now.id === id && shelfPic()) { boot = have = true; $('still').hidden = false; status(); } $('gal').focus({preventScroll:true}); }
// An unsaved piece is never lost by starting in the gallery
function carryOn() { const b = $('cont'), own1 = !now || now.h || now.f || now.l, kept = own.some(d => { const c = clean(d.design); return c && same(c); }); b.hidden = !own1 || kept; if (own1) { b.title = 'Continue with ' + (now ? title() : 'your own piece'); b.setAttribute('aria-label', b.title); } }
$('cont').onclick = () => openPiece(() => {});
$('wall').innerHTML = ORDER.map((id, i) => { const [g, m, z] = SHOW[id]; return `<button type="button" data-id="${id}" style="--g:${spot(g)};--m:${spot(m)};--z:${z}"><span><img alt=""${i > 3 ? ' loading="lazy"' : ''}></span>${PRE[AT[id]][1]}</button>`; }).join('');
$('wall').onclick = e => { const b = e.target.closest('[data-id]'); if (b) openPiece(() => choose(b.dataset.id, 0, 0, 0)); };
$('gal').onclick = () => { if (busy) return; const id = now && now.id; screen(true, true); const b = id && $('wall').querySelector(`[data-id="${id}"]`); if (b) { b.focus({preventScroll:true}); b.scrollIntoView({block:'nearest'}); } };
$('logo').onclick = () => scrollTo(0, 0); // My designs stay folded away until asked for
const openMine = on => { $('mlist').hidden = !on; $('mtog').setAttribute('aria-expanded', on); };
$('mtog').onclick = () => openMine($('mlist').hidden); $('mine1').onclick = () => { openMine(true); $('mine').scrollIntoView(); };
function mineWall() { if (home) carryOn(); $('mine').hidden = $('mine1').hidden = !own.length; $('mtog').firstChild.textContent = `My designs (${own.length})`; $('mlist').replaceChildren(...own.map(d => { const b = document.createElement('button'), i = document.createElement('img'), D = d.design || {}, q = PRE.find(p => p[2].form === D.form && (p[2].glass || 'clear') === (D.glass || 'clear')) || PRE.find(p => p[2].form === D.form); b.type = 'button'; i.alt = ''; i.src = `thumbs/${q ? q[0] : 'squirt'}.jpg`; b.append(i, d.name); b.onclick = () => openPiece(() => openOwn(d)); return b; })); }
for (const x of ['redo', 'view']) $('wtools').append($(x));
$('save').onclick = () => { if (R && !busy) $('sdlg').showModal(); }; $('scl').onclick = () => $('sdlg').close(); $('si').onclick = () => { $('sdlg').close(); $('png').onclick(); }; $('sp').onclick = () => { $('sdlg').close(); openPrint(); };
function shelves() {
  $('sets').innerHTML = [...SETS.map(x => x[0]), 'My designs'].map((n, i) => `<button type="button" data-i="${i}" aria-pressed="${i === shelf}">${n}</button>`).join('');
  if (shelf < SETS.length) $('pre').innerHTML = SETS[shelf][1].map(id => `<button type="button" data-i="${AT[id]}" aria-pressed="${!!now && now.id === id}"><img src="thumbs/${id}.jpg" alt="">${PRE[AT[id]][1]}</button>`).join('');
  else $('pre').replaceChildren(...own.map(d => { const b = document.createElement('button'), i = document.createElement('img'), q = PRE.find(p => p[2].form === (d.design || {}).form && p[2].glass === ((d.design || {}).glass === 'clear' ? undefined : d.design.glass)) || PRE.find(p => p[2].form === (d.design || {}).form); b.type = 'button'; i.alt = ''; i.src = `thumbs/${q ? q[0] : 'squirt'}.jpg`; b.append(i, d.name); b.onclick = () => openOwn(d); return b; }), ...(own.length ? [] : [Object.assign(document.createElement('p'), {className:'note', textContent:'Pieces you save appear here.'})]));
}
// The piece a design started from: the last one chosen, as long as it is still the same kind of form
let from = null; try { from = JSON.parse(localStorage.getItem('seaforms.from')); } catch {}
const source = () => { if (from && AT[from.id] !== undefined && PRE[AT[from.id]][2].form === S.form && HUES[from.id][from.h] && MOODS[kind(from.id)][from.l] && (from.f >= WILD || from.f <= SHAPES[from.id].length)) return from; const q = PRE.find(p => p[2].form === S.form && (p[2].glass || 'clear') === S.glass) || PRE.find(p => p[2].form === S.form); return q ? {id:q[0], h:0, f:0, l:0} : null; };
const shapeButtons = id => [0, 1, 2, 3].slice(0, SHAPES[id].length + 1).map(i => `<button type="button" data-i="${i}" aria-label="${NAMED[id] ? NAMED[id][i] : 'Form ' + (i + 1)}" title="${NAMED[id] ? NAMED[id][i] : 'Form ' + (i + 1)}" style="background-image:url(thumbs/forms/${id}.jpg);background-position:${i * 100 / 3}% 0"></button>`).join('');
{ const d = document.createElement('div'); d.id = 'vary'; d.innerHTML = '<h2></h2><div role="group"></div>'; $('p0').prepend(d);
  // In the workshop a variation changes the shape alone; glass, color and light stay as they are
  d.onclick = e => { const b = e.target.closest('button'), q = source(); if (!b || !q || busy) return; const m = made1(q.id, 0, +b.dataset.i, 0), o = {...S, seed:m.seed}; for (const c of C) if (c.p === 0 && c.k !== 'form') o[c.k] = m[c.k]; apply(o, true); const g = d.lastChild.children[+b.dataset.i]; if (g) g.focus({preventScroll:true}); }; }
function simple() {
  now = whichOne(); $('pre').querySelectorAll('[data-i]').forEach(b => b.setAttribute('aria-pressed', !!now && +b.dataset.i === AT[now.id]));
  $('choices').hidden = $('wild').hidden = !now; $('pname').textContent = now ? title() : 'Your own piece'; $('pabout').textContent = now ? ABOUT[now.id] : 'Made in the workshop. Save it to keep it.'; if (now) { from = {...now}; try { localStorage.setItem('seaforms.from', JSON.stringify(from)); } catch {} }
  const base = source(), v = $('vary'); v.hidden = !base; $('back').hidden = !!now || !base;
  if (base) { $('back').textContent = 'Back to ' + PRE[AT[base.id]][1]; if (v.dataset.id !== base.id) { v.dataset.id = base.id; v.firstChild.textContent = 'Variations of ' + PRE[AT[base.id]][1]; v.lastChild.setAttribute('aria-label', v.firstChild.textContent); v.lastChild.innerHTML = shapeButtons(base.id); }
    const at = [0, 1, 2, 3].slice(0, SHAPES[base.id].length + 1).findIndex(i => { const m = made1(base.id, 0, i, 0); return m.seed === S.seed && C.every(c => c.p !== 0 || m[c.k] === S[c.k]); }); [...v.lastChild.children].forEach((b, i) => b.setAttribute('aria-pressed', i === at)); }
  if (!now) return;
  const {id, h, f, l} = now; $('hues').innerHTML = HUES[id].map((x, i) => { const q = swatch(made1(id, i, 0, 0)); return `<button type="button" data-i="${i}" aria-pressed="${i === h}"><i style="background:radial-gradient(circle at 42% 38%,${q[0]} 22%,${q[1]} 58%,${q[2]} 86%)"></i>${i ? x[0] : x}</button>`; }).join('');
  if ($('shapes').dataset.id !== id) { $('shapes').dataset.id = id; $('shapes').innerHTML = shapeButtons(id); }
  [...$('shapes').children].forEach((b, i) => b.setAttribute('aria-pressed', i === f)); const w = f >= WILD; $('wild').textContent = w ? 'Make another' : 'Make one of a kind'; $('wno').parentElement.hidden = !w; if (w) $('wno').value = f;
  $('moods').innerHTML = MOODS[kind(id)].map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === l}">${x[0]}</button>`).join('');
}
function choose(id, h, f, l, fr) { const k = {spin:S.spin, trace:S.trace}; newRoom(); mood[kind(id)] = l; now = {id, h, f, l}; apply({...made1(id, h, f, l), ...k}, fr); }
for (const [el, k] of [['hues', 'h'], ['shapes', 'f'], ['moods', 'l']]) $(el).onclick = e => { const b = e.target.closest('button'); if (!b || !now || busy) return; const n = {...now, [k]:+b.dataset.i}; if (n[k] === now[k]) return; choose(n.id, n.h, n.f, n.l, k === 'f'); const g = $(el).children[n[k]]; if (g) g.focus({preventScroll:true}); };
$('wild').onclick = () => { if (now && !busy) choose(now.id, now.h, WILD + Math.floor(Math.random() * (1e5 - WILD)), now.l, true); };
$('wno').onchange = e => { const v = Math.round(+e.target.value); if (now && !busy && v >= WILD && v < 1e5) choose(now.id, now.h, v, now.l, true); else if (now) { e.target.value = now.f; toast('Piece numbers run from 1,000 to 99,999'); } };
$('sets').onclick = e => { const b = e.target.closest('button'); if (!b) return; shelf = +b.dataset.i; shelves(); if (shelf < SETS.length && !(now && SETS[shelf][1].includes(now.id))) { const id = SETS[shelf][1][0]; choose(id, 0, 0, mood[kind(id)], true); } $('sets').children[shelf].focus({preventScroll:true}); };
$('back').onclick = () => { const q = source(); if (q && !busy) choose(q.id, q.h, q.f, q.l, true); };
function workshop(on) { shop = on; $('simple').hidden = on; $(on ? 'slot2' : 'slot1').append($('state')); $('work').hidden = !on; $('shop').setAttribute('aria-pressed', on); document.body.classList.toggle('shop', on); try { localStorage.setItem('seaforms.shop', on ? 1 : ''); } catch {} }
$('shop').onclick = () => workshop(!shop); $('toshop').onclick = () => workshop(true); $('leave').onclick = () => workshop(false);
const openOwn = d => { const c = clean(d.design); if (c) { newRoom(); apply(c, true); $('dname').value = d.name; toast('Opened ' + d.name); } };
function sync() {
  for (const c of C) { const on = (!c.fm || c.fm.split(' ').includes(S.form)) && (!c.gs || c.gs.split(' ').includes(S.glass)), w = document.querySelector(`[data-w="${c.k}"]`), h = document.querySelector(`[data-h="${c.k}"]`); w.hidden = !on; if (h) h.hidden = !on;
    const e = $(c.k); if (c.t === 'seg') for (const b of e.children) b.setAttribute('aria-pressed', b.dataset.v === String(S[c.k])); else if (c.t === 'chk') e.checked = S[c.k]; else { e.value = S[c.k]; if (!c.t) $(c.k + '-o').textContent = c.f(S[c.k]); } }
  for (const d of document.querySelectorAll('.cols')) d.hidden = [...d.children].every(x => x.hidden);
  const pg = S.glass + isLamp(S.form); if ($('pal').dataset.g !== pg) { $('pal').dataset.g = pg; $('pal').innerHTML = palettes().map((p, i) => `<button type="button" data-i="${i}">${[...(S.glass === 'opaque' ? [p[2], p[3], p[4]] : p.slice(1, 4))].map(x => `<i style="background:${x}"></i>`).join('')}${p[0]}</button>`).join(''); }
  $('turns').max = isLamp(S.form) ? 5 : 8; if (isLamp(S.form) && S.turns > 5) { S.turns = 5; $('turns').value = 5; $('turns-o').textContent = '5.0'; }
  $('undo').disabled = !hi; $('redo').disabled = hi >= hist.length - 1;
  simple();
}
let pend = null;
// Light and table set by hand stay when a ready-made piece is chosen. Lamps keep a room of their own, so the two never mix
const LIT = ['light', 'lightH', 'power', 'cast', 'floor']; let room, before = null; const newRoom = () => { room = {day:{}, night:{}, all:{}}; before = null; }; newRoom();
const isLamp = f => f === 'lamp' || f === 'jelly', roomOf = f => ({...room.all, ...room[isLamp(f) ? 'night' : 'day']});
const shape = lo => { pend = {lo}; dirty = true; }, look = () => { if (R) R.setLook(S); dirty = true; };
const draft = () => { try { localStorage.setItem('seaforms.draft', JSON.stringify(S)); } catch {} };
const commit = () => { const j = JSON.stringify(S); if (j !== hist[hi]) { hist = hist.slice(0, hi + 1); hist.push(j); if (hist.length > 80) hist.shift(); hi = hist.length - 1; } sync(); draft(); };
const apply = (d, fr) => { for (const g in kept) delete kept[g]; S = {...BASE, ...d}; commit(); shape(false); if (fr) setTimeout(frame, 0); };
const COL = {clear:['c1', 'c2', 'c3', 'lipW', 'deepR'], pearl:['c1', 'c2', 'c3', 'lipW', 'deepR'], opaque:['oA', 'oB', 'oC', 'iA', 'iB', 'iC']}, kept = {};
function set(k, v, live) { const c = C.find(c => c.k === k); if (c.t === 'seg' && S[k] === v) return; if (k === 'glass') kept[S.glass] = Object.fromEntries(COL[S.glass].map(x => [x, S[x]])); const was = S.form, old = {...S}; S[k] = v; if (c.p === 2 && k !== 'spin' && k !== 'lit') room[LIT.includes(k) ? isLamp(S.form) ? 'night' : 'day' : 'all'][k] = v;
  if (k === 'glass' && kept[v]) Object.assign(S, kept[v]); else if (k === 'glass') { const q = PALS[v][0]; if (v === 'opaque') usePal(q); else { [S.c1, S.c2, S.c3] = q.slice(1); S.lipW = v === 'pearl' ? .1 : .06; } }
  if (k === 'glass') lampGlass();
  if (k === 'form') { if (v === 'tower') Object.assign(S, {ribs:0, ribD:0, turns:3.6, taper:.6, coil:.5, depth:.45, lipW:0, thr:S.thr || .5}); else if (v === 'star') S.ribs = S.ribs > 14 ? S.ribs : 0; else if (v === 'squirt' || v === 'whelk') { S.ribs = 0; S.turns = Math.min(S.turns, 2.3); } else if (v === 'lamp' || v === 'plate' || v === 'wings' || v === 'jelly') S.ribs = 0; else if (S.ribs < 16) S.ribs = 28; if (was === 'tower' && v !== 'tower' && !S.ribD) S.ribD = .5; S.over = v === 'tower';
    if (isLamp(v) !== isLamp(was)) { const pick = o => Object.fromEntries(LIT.map(x => [x, o[x]])); if (isLamp(v)) { before = {look:pick(old), old}; Object.assign(S, {lit:0}, room.night); } else { Object.assign(S, before ? before.look : pick(BASE), room.day); if (before) for (const x of ['milk', 'strength', 'wall', 'lipW']) S[x] = before.old[x]; before = null; } }
    if (v === 'lamp') { S.turns = Math.min(S.turns, 2.4); S.wall = Math.min(S.wall, 7); S.trans = Math.max(S.trans, .8); lampGlass(); } else if (v === 'jelly') lampGlass(); }
  if (c.g || (k === 'glass' && isLamp(S.form))) shape(live); else look(); live ? sync() : commit(); if (k === 'form' || k === 'count' || k === 'over') frameSoon = true; }
// Clear glass can only glow where something in it catches the light: a milky heart, running out to clear edges
function lampGlass() { if (S.form === 'jelly') { if (S.glass === 'clear') { S.milk = .006; S.heart = 0; S.thr = Math.max(S.thr, .6); S.strength = Math.min(S.strength, .1); S.wall = clamp(S.wall, 8, 12); } return; }   // a comb jelly stays clear: only its rows of thread catch the light
  if (isLamp(S.form) && S.glass === 'clear') { S.milk = Math.max(S.milk, .8); S.heart = S.heart || .85; S.wall = Math.max(S.wall, 12); S.strength = Math.min(S.strength, .16); } }
function usePal(q) { [S.oA, S.oB, S.oC, S.iA, S.iB, S.iC] = q.slice(1); }
let frameSoon = false;
document.querySelector('aside').addEventListener('input', e => { const c = C.find(c => c.k === e.target.id); if (c && c.t !== 'chk') set(c.k, c.t === 'col' ? e.target.value : +e.target.value, true); });
document.querySelector('aside').addEventListener('change', e => { const c = C.find(c => c.k === e.target.id); if (c) { set(c.k, c.t === 'chk' ? e.target.checked : c.t === 'col' ? e.target.value : +e.target.value); if (c.k === 'size') frameSoon = true; } });
document.querySelector('aside').addEventListener('click', e => { const b = e.target.closest('.seg button'); if (!b) return; const g = b.parentElement;
  if (g.id === 'pal') { const q = palettes()[+b.dataset.i]; if (S.glass === 'opaque') usePal(q); else { [S.c1, S.c2, S.c3] = q.slice(1, 4); if (q[4]) S.thrC = q[4]; } look(); commit(); return; }
  const c = C.find(c => c.k === g.id); set(c.k, c.o.find(o => String(o[0]) === b.dataset.v)[0]); });
$('again').onclick = () => { S.seed = 1 + Math.floor(Math.random() * 9999); commit(); shape(false); };
$('pre').onclick = e => { const b = e.target.closest('[data-i]'); if (!b || busy) return; const id = PRE[+b.dataset.i][0]; if (shop) apply({...made1(id, 0, 0, 0), ...roomOf(PRE[+b.dataset.i][2].form), spin:S.spin}, true); else choose(id, 0, 0, mood[kind(id)], true); };
const go = d => { if (busy || !hist[hi + d]) return; const o = S; hi += d; S = JSON.parse(hist[hi]); draft(); sync(); shape(false); if (['form', 'count', 'over', 'size'].some(k => o[k] !== S[k])) frameSoon = true; }; $('undo').onclick = () => go(-1); $('redo').onclick = () => go(1); $('view').onclick = () => frame('front', true);
const tabs = [...document.querySelectorAll('[role=tab]')], tab = i => tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; $('p' + k).hidden = k !== i; });
// On phones the piece is pinned: a new tab starts at its top, right under the piece
const pinAt = () => { const art = $('art'); return getComputedStyle(art).position === 'sticky' ? document.querySelector('aside').getBoundingClientRect().top + scrollY - art.offsetHeight : Infinity; };
const toTop = () => { const y = pinAt(); if (scrollY >= y - 2) requestAnimationFrame(() => scrollTo(0, y)); };
tabs.forEach(t => t.addEventListener('click', toTop));
tabs.forEach((t, i) => { t.onclick = () => tab(i); t.onkeydown = e => { const d = {ArrowRight:1, ArrowLeft:-1}[e.key]; if (d) { const n = (i + d + 4) % 4; toTop(); tab(n); tabs[n].focus({preventScroll:true}); } }; }); tab(0);
addEventListener('keydown', e => { if (e.ctrlKey && e.key.toLowerCase() === 'y') { e.preventDefault(); go(1); return; } if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !/^(text|textarea)$/.test(document.activeElement.type || '')) { e.preventDefault(); go(e.shiftKey ? 1 : -1); } });

// Light tracing: takes over once the piece has been still for a moment, and hands back as soon as anything moves
// It measures how fast this device really is, then keeps the graphics chip full: more passes at once, and as much detail as it can carry
const BIG = !matchMedia('(pointer:coarse)').matches, GOAL = 18000, LIMIT = 20000,  BUDGET = BIG ? 30 : 14, MAXPX = BIG ? 8.3e6 : 2e6, MINPX = BIG ? 9e5 : 4e5;
let T = null, goal = BIG ? 480 : 300, acc = 0, seen = 0, seenPx = 9e9, flight = 0, batch = 1, full = 0, lastDone = 0, gen = 0, shown = 0, born = 0, heavy = 0, traceOff = false, px = BIG ? 3.7e6 : 7e5, tuned = 0;
function startTracer() { T = null; flight = 0; gen++; if (!window.MeshBVHLib) return; try { T = Tracer(R, THREE, MeshBVHLib, BIG); } catch (e) { console.warn(e); } }
const fewest = () => S.glass === 'clear' && S.prism > 0 ? 60 : isLamp(S.form) ? 26 : 36;   // rainbow edges need three passes for every one
const tracing = () => T && !traceOff && !pend && !pt.size && !fly && !S.spin;
function fitTrace(cap) { const s = R.gl.getDrawingBufferSize(new THREE.Vector2()), k = Math.min(1, Math.sqrt(cap / (s.x * s.y))); T.size(Math.round(s.x * k), Math.round(s.y * k)); return s.x * s.y; }
function tune(ms, k, first, n) {   // ms: how long the chip took for these k steps
  if (first) { acc = 0; seen = n; return; } acc += ms; if (n <= seen) return; const pass = acc / (n - seen); acc = 0; seen = n; full = full ? full * .6 + pass * .4 : pass;
  const want = BIG ? 62 : 60; if (n > 3 && n < 40 && tuned < 5) { const was = px; if (full > want) px = Math.max(MINPX, px * Math.max(.25, want * .85 / full)); else if (full < want * .3) px = Math.min(MAXPX, px * 2.2, seenPx * 1.01); if (Math.abs(px / was - 1) > .1) { tuned++; full = 0; return; } px = was; }
  heavy = full > 3000 && n > 3 ? heavy + 1 : 0; if (heavy > 3) { traceOff = true; dirty = true; toast('Light tracing is too heavy for this device, so the fast view stays on'); return; }
  T.setStrips(full > 70 ? Math.min(32, Math.ceil(full / 40)) : 1); T.setEvery(full > 80 ? 4 : full > 20 ? 2 : 1); if (performance.now() - born < LIMIT) goal = Math.round(clamp(GOAL / full, 240, BIG ? 1500 : 600) / 3) * 3;   // about 18 seconds of light, more passes where they come quickly
  batch = Math.max(1, Math.min(32, Math.round(BUDGET / full))); }
function traceFrame() {
  if (T.passes() >= goal) return; const spent = performance.now() - born; if (spent > LIMIT && T.passes() >= fewest()) goal = Math.ceil((T.passes() + 1) / 3) * 3;   // the clock decides, whatever the speed
  if (flight >= (BIG && T.passes() > 2 ? 2 : 1)) return; seenPx = fitTrace(px); const was = T.passes(), first = was < 2, k = first ? 1 : batch, t0 = performance.now(), g = gen; let n = was;
  for (let i = 0; i < k && n < goal; i++) n = T.step();
  flight++; T.settled().then(() => { if (g !== gen) return; flight--; const now = performance.now(), ms = now - Math.max(t0, lastDone); lastDone = now; if (T && !busy) tune(ms, k, first, n); });
  if (n !== was && (n >= 9 || n % 3 === 0) && (n < 60 || n >= goal || performance.now() - shown > 160)) { shown = performance.now(); const w = clamp((n - 6) / (Math.min(36, fewest()) - 8), 0, 1); if (w < 1) R.render(); if (w > 0) T.show(w); if (n >= goal && w === 1) keepStill(); status(n >= goal ? 1 : Math.min(.99, Math.max(n / goal, Math.min(spent / LIMIT, n / fewest())))); }
}
// Traced pictures are kept in this browser: a piece seen before, from the same side, is shown at once and only traced again when something changes
const GLASS = 1, KEEP = 90;   // raise GLASS whenever the way glass is drawn changes, so old pictures are not reused
let idb = null, looked = false, finding = 0, have = false, boot = false; const mem = new Map();
const store = () => idb = idb || new Promise(ok => { try { const q = indexedDB.open('seaforms', 1); q.onupgradeneeded = () => q.result.createObjectStore('stills'); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch { ok(null); } });
const ask = (mode, f) => store().then(d => d && new Promise(ok => { try { const q = f(d.transaction('stills', mode).objectStore('stills')); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch { ok(null); } }));
const what = () => JSON.stringify(mine(S)), stillKey = () => { const q = Math.PI * 2, a = ((orb.a % q) + q + .0005) % q; return [GLASS, what(), a.toFixed(2), orb.e.toFixed(2), orb.r.toFixed(2), orb.t[1].toFixed(2)].join('|'); };
const fits = r => r && r.blob && r.w / r.h >= cv.clientWidth / cv.clientHeight * .995 && r.h >= Math.min(cv.height, 900) * .6;   // a wider picture can be trimmed at the sides; a narrower one can't be used
async function showStill(r) { const u = r.url || URL.createObjectURL(r.blob), i = $('still'), old = i.src; i.style.transform = r.k > 1.005 ? `scale(${r.k.toFixed(3)})` : ''; i.src = u; try { await i.decode(); } catch {} if (old.startsWith('blob:')) URL.revokeObjectURL(old); return i.naturalWidth > 0; }
function hideStill() { if (have) { have = false; $('still').hidden = true; } }
async function findStill() { const t = ++finding, k = stillKey(); let r = mem.get(k) || await ask('readonly', s => s.get(k)); let ok = fits(r) && await showStill(r); const c = !ok && shelfPic(); if (c) { ok = await showStill(c); if (ok && t === finding) { finding = 0; boot = false; have = true; $('still').hidden = false; status(); return; } } if (t !== finding) return; finding = 0; if (ok) { have = true; $('still').hidden = false; mem.set(k, r); r.at = Date.now(); ask('readwrite', s => s.put(r, k)); ask('readwrite', s => s.put({k, s:what()}, 'last')); } else if (boot) { $('still').hidden = true; have = false; } boot = false; status(); }
function keepStill() { const k = stillKey(), s1 = what(), w = cv.width, h = cv.height; cv.toBlob(async blob => { if (!blob) return; const r = {blob, w, h, at:Date.now()}; mem.set(k, r); if (mem.size > 24) mem.delete(mem.keys().next().value); await ask('readwrite', s => s.put(r, k)); await ask('readwrite', s => s.put({k, s:s1}, 'last'));
  const d = await store(); if (!d) return; const all = [], c = d.transaction('stills').objectStore('stills').openCursor(); c.onsuccess = () => { const q = c.result; if (q) { if (q.value.at) all.push([q.key, q.value.at]); q.continue(); } else if (all.length > KEEP) { all.sort((a, b) => a[1] - b[1]); for (const [x] of all.slice(0, all.length - KEEP)) ask('readwrite', s => s.delete(x)); } }; }, 'image/webp', .95); }
// The picture the studio keeps of a piece, when that piece is seen as it was first made and from the front
const whatOf = o => GLASS + JSON.stringify(mine(o)), stamp = o => { let h = 7; for (const c of whatOf(o)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return (h >>> 0).toString(36); };
function atHome() { if (!R) return false; const b = R.bounds(), [a, e] = VIEWS.front(), q = Math.PI * 2, d = ((orb.a - a) % q + q + .01) % q; return d < .02 && Math.abs(orb.e - e) < .01 && Math.abs(orb.t[1] - b.h * .44) < .02 && Math.abs(orb.r / R.fit(a, e, b.h * .44, S.count > 1 ? .86 : .76, .72) - 1) < .01; }
const picOf = () => now && !now.h && !now.f ? now.l ? now.l === 1 && kind(now.id) === 'lamp' && LITPICS[now.id] : PICS[now.id] : null, asMade = () => now && !now.h && !now.f && (!now.l || !!picOf());
function shelfPic() { const p = picOf(); if (!p || !atHome()) return null;  const A = cv.clientWidth / cv.clientHeight; if (p.stamp !== stamp(S)) return null; const ok = p.pics.map(x => ({x, k:x.r / orb.r})).filter(q => q.k > (S.count > 1 ? .86 : .76) / .97 && q.k < 1.3 && q.x.p * Math.max(1, q.k) >= A * .99).sort((a, b) => Math.abs(Math.log(a.k)) - Math.abs(Math.log(b.k)))[0]; return ok ? {url:ok.x.src || '/_blob/' + ok.x.id, k:Math.max(1, ok.k)} : null; }   // k: enlarge a picture taken from a little farther back; one taken closer is fine while the piece stays inside the frame
// What the glass is showing right now: a sketch, a rendering on its way, or the finished picture
let asked = false; const rendering = () => asked || (BIG && S.trace) || (S.trace && shop) || (!!asMade() && atHome());
let fin = false, plainly = false;   // plainly: the finished picture is ready, but the sketch is shown for comparison
function status(p) { const on = T && !traceOff, b = $('render'); fin = have || p === 1; if (!fin) plainly = false; $('bar').style.width = !fin && p ? Math.round(p * 100) + '%' : 0; const run = !fin && on && (p !== undefined || (BIG && S.trace && !S.spin)), m = fin && !plainly ? 'Finished' : 'Sketch'; b.hidden = !on; b.disabled = run; b.textContent = fin ? plainly ? 'Show the finished picture' : 'Show the sketch' : run ? `Rendering ${Math.min(99, Math.round((p || 0) * 100))}%` : 'Render in light'; if ($('stat').textContent !== m) $('stat').textContent = m; }
function swap() { plainly = !plainly; if (have) $('still').hidden = plainly; if (plainly) R.render(); else if (!have) T.show(1); status(1); }
$('render').onclick = () => { if (busy) return; if (fin) { swap(); return; } asked = true; status(0); };
// On opening the page, the last picture comes up before the glass itself is ready
async function firstStill() { const l = await ask('readonly', s => s.get('last')); if (!l || l.s !== what() || !S.trace) return; const r = await ask('readonly', s => s.get(l.k)); if (looked || !fits(r) || !await showStill(r) || looked) return; boot = have = true; $('still').hidden = false; status(); }
// View
const orb = {t:[0, 0, 0], r:10, a:0, e:.5}, cv = $('c');
function place() { if (!R) return; orb.e = clamp(orb.e, -1.1, 1.45); orb.r = clamp(orb.r, 1, 80); const c = Math.cos(orb.e); R.cam.position.set(orb.t[0] + orb.r * c * Math.sin(orb.a), orb.t[1] + orb.r * Math.sin(orb.e), orb.t[2] + orb.r * c * Math.cos(orb.a)); R.cam.lookAt(...orb.t); dirty = true; }
// Views: each one is a direction to look from; the camera steps back just far enough to fit the pieces
const VIEWS = {front:() => [0, isLamp(S.form) ? .15 : S.form === 'plate' ? .66 : S.form === 'wings' ? .44 : S.form === 'squirt' || S.form === 'whelk' ? .24 : S.form === 'tower' || S.form === 'fan' ? .36 : .52], back:() => [Math.PI, .36], top:() => [0, 1.42], under:() => [0, -.75]};
let fly = null;
function frame(v = 'front', ease) { if (!R) return; if (pend) { R.setShape(S, false); pend = null; } const b = R.bounds(), [a, e] = VIEWS[v](), ty = b.h * (v === 'front' || v === 'back' ? .44 : .5), to = {a, e, y:ty, r:R.fit(a, e, ty, S.count > 1 ? .86 : .76, .72)}; fly = null;
  if (ease && !matchMedia('(prefers-reduced-motion:reduce)').matches) { const turn = Math.PI * 2; orb.a = ((orb.a % turn) + turn) % turn; if (orb.a - a > Math.PI) orb.a -= turn; fly = {from:{a:orb.a, e:orb.e, y:orb.t[1], r:orb.r}, to, t0:performance.now()}; dirty = true; return; }
  orb.t = [0, to.y, 0]; orb.a = to.a; orb.e = to.e; orb.r = to.r; place(); }
function flyStep() { if (!fly) return; const k = clamp((performance.now() - fly.t0) / 420, 0, 1), s = k * k * (3 - 2 * k), m = q => fly.from[q] + (fly.to[q] - fly.from[q]) * s; orb.a = m('a'); orb.e = m('e'); orb.r = m('r'); orb.t = [0, m('y'), 0]; if (k === 1) fly = null; place(); }
cv.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const s = e.shiftKey ? .35 : .12, k = {ArrowLeft:() => orb.a += s, ArrowRight:() => orb.a -= s, ArrowUp:() => orb.e += s, ArrowDown:() => orb.e -= s, '+':() => orb.r *= .92, '=':() => orb.r *= .92, '-':() => orb.r *= 1.087, Home:() => frame()}[e.key]; if (!k) return; e.preventDefault(); fly = null; k(); place(); });
const pt = new Map(); let pinch = 0;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; fly = null; });
cv.addEventListener('pointermove', e => { const p = pt.get(e.pointerId); if (!p) return; if (pt.size === 1) { const k = 3.2 / Math.max(300, cv.clientHeight); orb.a -= (e.clientX - p[0]) * k; orb.e += (e.clientY - p[1]) * k; } p[0] = e.clientX; p[1] = e.clientY; if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) orb.r *= pinch / d; pinch = d; } place(); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { pt.delete(e.pointerId); pinch = 0; });
cv.addEventListener('wheel', e => { e.preventDefault(); fly = null; orb.r *= Math.exp(e.deltaY * .0012); place(); }, {passive:false});

// Saving
let db = null, me = null, own = [];
const LS = 'seaforms.designs', loc = () => { try { return JSON.parse(localStorage.getItem(LS)) || []; } catch { return []; } }, col = () => db.collection('data/users/' + me);
function list() { $('dlist').replaceChildren(...own.map(d => { const r = document.createElement('div'), o = document.createElement('button'), x = document.createElement('button'); r.className = 'dl'; o.textContent = d.name; x.textContent = 'Delete'; x.setAttribute('aria-label', 'Delete ' + d.name); x.className = 'note';
  o.onclick = () => openOwn(d); x.onclick = async () => { if (x.textContent === 'Delete') { x.textContent = 'Really delete?'; setTimeout(() => x.textContent = 'Delete', 3000); return; } try { if (db) await col().doc(d.id).delete(); else { own = own.filter(q => q.id !== d.id); localStorage.setItem(LS, JSON.stringify(own)); list(); } } catch { toast("Couldn't delete it. Try again."); } }; r.append(o, x); return r; })); if (!own.length) { const p = document.createElement('p'); p.className = 'note'; p.textContent = 'Nothing saved yet.'; $('dlist').append(p); } mineWall(); }
$('keep').onclick = () => { $('sdlg').close(); $('dname').value = now ? [PRE[AT[now.id]][1], now.h ? HUES[now.id][now.h][0] : HUES[now.id][0], now.f >= WILD ? 'No. ' + now.f : now.f ? 'form ' + (now.f + 1) : ''].filter(Boolean).join(', ') : ''; $('dsave').onclick(); };
$('dsave').onclick = async () => { const name = $('dname').value.trim() || PRE.find(p => p[2].form === S.form)[1] + ' ' + S.seed, was = own.find(d => d.name === name), id = was ? was.id : Date.now().toString(36) + Math.random().toString(36).slice(2, 6), rec = {name, design:{...S}, at:Date.now()};
  try { let kept = false; if (db) try { await col().doc(id).set(rec); kept = true; } catch (e) { db = null; own = loc(); $('where').textContent = 'Kept in this browser.'; } if (!kept) { own = [{id, ...rec}, ...own.filter(d => d.id !== id)]; localStorage.setItem(LS, JSON.stringify(own)); list(); } toast((was ? 'Updated ' : 'Saved ') + name); } catch { toast("Couldn't save. Copy the share code to keep this design."); } };
own = loc(); list(); $('where').textContent = 'Kept in this browser.';
(async () => { try { const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]); if (d) readShelf(d); if (!d || !u) return; const id = await u.id(); if (!id) return; me = id; db = d; prepNote(); $('where').textContent = 'Saved privately to your account.'; col().onSnapshot(s => { own = s.docs.map(x => ({id:x.id, ...x.data()})).sort((a, b) => b.at - a.at); list(); }, () => { db = null; own = loc(); list(); $('where').textContent = 'Kept in this browser.'; }); } catch {} })();
const enc = () => btoa(JSON.stringify({v:1, ...Object.fromEntries(KEYS.filter(k => S[k] !== BASE[k]).map(k => [k, S[k]]))}));
$('copy').onclick = async () => { $('code').value = enc(); try { await navigator.clipboard.writeText($('code').value); toast('Code copied'); } catch { $('code').select(); toast('Code is selected, ready to copy'); } };
$('open').onclick = () => { try { const d = JSON.parse(atob($('code').value.trim())); if (!d || typeof d !== 'object' || !(d.v || KEYS.some(k => k in d))) throw 0; newRoom(); apply(clean(d), true); toast('Design opened'); } catch { toast("That code doesn't look right"); } };

// Image: drawn larger than the screen
let busy = false; const EXP = {scale:3, secs:40};
const wait = () => new Promise(r => requestAnimationFrame(r));
$('png').onclick = async () => { if (!R || busy) return; const w = cv.clientWidth, h = cv.clientHeight, live = tracing(); let k = Math.min(EXP.scale, 4096 / Math.max(w, h)), blob, plain = true; busy = true; $('png').disabled = true; document.querySelector('main').inert = true;   // nothing may change while the picture is made
  try { R.exporting(true); if (live) k = Math.min(k, Math.sqrt((BIG ? 6e6 : 3.2e6) / (w * h))); R.gl.setPixelRatio(1); R.gl.setSize(Math.round(w * k), Math.round(h * k), false); R.render();
    if (live) { const goal = BIG ? 900 : 450; fitTrace(1e9); T.restart(); T.setEvery(1); T.setStrips(4); const t0 = performance.now(); let n = 0, said = 0, k = 1; while (n < goal && (performance.now() - t0 < EXP.secs * 1000 || n % 3)) { const a = performance.now(); for (let i = 0; i < k && n < goal; i++) n = T.step(); if (n - said >= 15) { said = n; toast(`Tracing light for your image, ${Math.round(Math.max(n / goal, (performance.now() - t0) / EXP.secs / 1000) * 100)}%`); } await T.settled(); const ms = performance.now() - a; if (ms < 40) k = Math.min(64, k * 2); else if (ms > 120) k = Math.max(1, k >> 1); await wait(); } if (n >= 60 || EXP.scale < 3) { T.show(1); plain = false; } else R.render(); }
    blob = await new Promise(r => cv.toBlob(r, 'image/png')); } catch (e) { console.error(e); }
  R.exporting(false); busy = false; $('png').disabled = false; document.querySelector('main').inert = false; const fast = 'This is the fast view: ' + (live ? 'this device was too slow to trace the light.' : 'light tracing was not running.'); size(); if (!blob) { toast("Couldn't make the image"); return; }
  let dl = null; try { dl = await claude.use('downloads'); } catch {} if (dl) try { await dl.save({filename:`${fileName()}.png`, data:blob}); toast(plain ? 'Image saved. ' + fast : 'Image saved'); return; } catch (e) { if (e.code === 'declined') return; }
  $('dimg').src = URL.createObjectURL(blob); $('dlg').showModal(); if (plain) $('dnote').textContent = fast; $('dnote').hidden = !plain; };
$('dx').onclick = () => $('dlg').close();

// Prints: far more pixels than a screen holds, so the picture is traced one tile at a time and put together as it goes
const PRINTS = [{l:'Book page, 8 × 10 in', w:2400, h:3000, dpi:300, n:60}, {l:'Square page, 10 × 10 in', w:3000, h:3000, dpi:300, n:60}, {l:'Poster, 18 × 24 in', w:3600, h:4800, dpi:200, n:48}, {l:'Poster, 24 × 36 in', w:4800, h:7200, dpi:200, n:45}];
let pi = 0, side = 0, print = null, made = null; const sizes = () => { const p = PRINTS[pi]; return side ? [p.h, p.w] : [p.w, p.h]; };
function printInfo() { const [w, h] = sizes(), p = PRINTS[pi]; $('psize').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === pi)); $('pdir').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === side)); $('pdir').parentElement.hidden = p.w === p.h; $('pnote').textContent = `${w.toLocaleString()} × ${h.toLocaleString()} pixels, ${p.dpi} per inch. ${pi > 1 ? 'A poster can take many minutes' : 'This takes a few minutes'}. Keep this page open and the computer plugged in.`; }
function printUI(state) { $('pset').hidden = state !== 'ask'; $('pgo').hidden = state !== 'ask'; $('psave').hidden = state !== 'done'; $('pbar').hidden = state !== 'run'; $('pview').hidden = state === 'ask'; $('pnote').hidden = state === 'run'; $('pstop').textContent = state === 'run' ? 'Cancel' : 'Close'; if (state !== 'run') $('ptime').textContent = ''; }
function openPrint() { if (!R || busy) return; if (!T || traceOff) { toast('Prints need light tracing, which is not running on this device'); return; } if (pend) { R.setShape(S, false); pend = null; } $('psize').innerHTML = PRINTS.map((p, i) => BIG || i < 2 ? `<button type="button" data-i="${i}">${p.l}</button>` : '').join(''); $('ptitle').textContent = 'Make a print file'; made = null; printInfo(); printUI('ask'); $('pdlg').showModal(); }
$('print').onclick = $('print2').onclick = openPrint;
$('psize').onclick = e => { const b = e.target.closest('button'); if (b) { pi = +b.dataset.i; printInfo(); } }; $('pdir').onclick = e => { const b = e.target.closest('button'); if (b) { side = +b.dataset.v; printInfo(); } };
// Writes the print density into the file, so layout programs place it at the right size
async function withDpi(blob, dpi) { const d = new DataView(new ArrayBuffer(21)), m = Math.round(dpi / .0254); d.setUint32(0, 9); d.setUint32(4, 0x70485973); d.setUint32(8, m); d.setUint32(12, m); d.setUint8(16, 1); let c = ~0; for (let i = 4; i < 17; i++) { c ^= d.getUint8(i); for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } d.setUint32(17, ~c >>> 0); return new Blob([blob.slice(0, 33), d.buffer, blob.slice(33)], {type:'image/png'}); }
// Traces the piece in view at any size, tile by tile, into a canvas. mx: how much of the width the piece may fill
async function tiled(W, H, n, job, mx, tick) {
  const view = R.cam.aspect, E = 4, Z = EXP.tile || (BIG ? 512 : 320), full = document.createElement('canvas'), pv = $('pview'), g2 = pv.getContext('2d'); let r = 0; busy = true; gen++; flight = 0;
  try {
    full.width = W; full.height = H; const ctx = full.getContext('2d'); if (!ctx) throw 0; const s = 700 / Math.max(W, H); pv.width = Math.round(W * s); pv.height = Math.round(H * s);
    // Same view as on screen, stepped back or closer so the piece fills the page just as much
    const ty = orb.t[1], x0 = S.count > 1 ? .86 : .76, was = R.fit(orb.a, orb.e, ty, x0, .72); R.cam.aspect = W / H; R.cam.updateProjectionMatrix(); r = orb.r / was * R.fit(orb.a, orb.e, ty, mx || x0, .72); const c = Math.cos(orb.e); R.cam.position.set(orb.t[0] + r * c * Math.sin(orb.a), ty + r * Math.sin(orb.e), orb.t[2] + r * c * Math.cos(orb.a)); R.cam.lookAt(...orb.t);
    R.exporting(true); R.gl.setPixelRatio(1); R.gl.setSize(Z + 2 * E, Z + 2 * E, false); R.render(); T.size(Z + 2 * E, Z + 2 * E); T.tile(null); T.setEvery(1); T.setStrips(1);
    for (let i = 0; i < (EXP.rounds || 90) && !job.stop; i++) { if (!T.settle(i)) break; await T.settled(); }
    T.noPh = true; const tiles = []; for (let y = 0; y < H; y += Z) for (let x = 0; x < W; x += Z) tiles.push([x, y, Math.hypot((x + Z / 2) / W - .5, (y + Z / 2) / H - .5)]); tiles.sort((a, b) => a[2] - b[2]);   // the piece first, so you can judge it early
    const want = Math.ceil((S.glass === 'clear' && S.prism > 0 ? 1.2 : 1) * n / 3) * 3; let strips = 4, done = 0;
    for (const [x, y] of tiles) { T.tile({at:[x - E, y - E], full:[W, H]}); let n = 0;
      while (n < want && !job.stop) { T.setStrips(strips); const a = performance.now(), before = n; do { n = T.step(); if (n === before) await T.settled(); } while (n === before && !job.stop); await T.settled(); const ms = performance.now() - a; if (ms > 160 && strips < 16) strips *= 2; else if (ms < 30 && strips > 1) strips /= 2; if (R.gl.getContext().isContextLost()) throw 0; }
      if (job.stop) break; T.show(1); ctx.drawImage(cv, E, E, Z, Z, x, H - y - Z, Z, Z); { const k = 1 / s, a = Math.floor(x * s), b = Math.floor((H - y - Z) * s), m = Math.ceil(Z * s) + 1; g2.drawImage(full, a * k, b * k, m * k, m * k, a, b, m, m); } tick(++done / tiles.length); }
    if (!job.stop) g2.drawImage(full, 0, 0, pv.width, pv.height);
  } finally { T.noPh = false; T.tile(null); R.exporting(false); R.cam.aspect = view; R.cam.updateProjectionMatrix(); place(); busy = false; size(); T.restart(); }
  return job.stop ? null : {canvas:full, r};
}
const clock = () => { const t0 = performance.now(); return k => k > .1 && k < 1 ? (m => m < 1 ? ', less than a minute left' : `, up to ${Math.ceil(m)} min left`)((performance.now() - t0) / k * (1 - k) / 60000) : ''; };
const awake = async () => { try { return await navigator.wakeLock.request('screen'); } catch { return null; } };
async function makePrint() {
  const p = PRINTS[pi], [W, H] = sizes(), job = print = {stop:false}; let ok = false; made = null; printUI('run'); $('ptime').textContent = 'Settling the light…'; $('pbar').value = 0; const lock = await awake(), left = clock();
  try { const t = await tiled(W, H, p.n, job, .84, k => { $('pbar').value = k; $('ptime').textContent = `${Math.round(k * 100)}% traced${left(k)}`; });
    if (t) { $('ptime').textContent = 'Writing the file…'; const blob = await new Promise(r => t.canvas.toBlob(r, 'image/png')); if (!blob) throw 0; made = {blob:await withDpi(blob, p.dpi), name:`${fileName()}-${W}x${H}`, jpg:() => new Promise(r => t.canvas.toBlob(r, 'image/jpeg', .96))}; ok = true; }
  } catch (e) { console.error(e); if (!job.stop) toast("This device couldn't finish that size. Try a smaller one."); }
  if (lock) lock.release().catch(() => {}); print = null;
  if (ok) { printUI('done'); $('pnote').textContent = `Ready: ${W.toLocaleString()} × ${H.toLocaleString()} pixels, ${(made.blob.size / 1e6).toFixed(0)} MB. Prints at ${W / p.dpi} × ${H / p.dpi} inches.`; } else if ($('pdlg').open) { printInfo(); printUI('ask'); }
}
const fileName = () => now ? [PRE[AT[now.id]][1], now.h ? HUES[now.id][now.h][0] : '', now.f >= WILD ? now.f : now.f ? 'form ' + (now.f + 1) : ''].filter(Boolean).join(' ').toLowerCase().replace(/ /g, '-') : `sea-form-${S.form}-${S.seed}`;
// The collection's own pictures: made once, on the owner's computer, and kept with the studio for everyone
let vault = null; (async () => { try { vault = await claude.use('assets'); } catch {} if (vault) $('prep').hidden = false; })();
async function readShelf(d) { try { const s = await d.collection('catalog').get(); let n = 0; for (const x of s.docs) { const v = x.data(), id = x.id.replace(/-lit$/, ''), P = id === x.id ? PICS : LITPICS; if (AT[id] !== undefined && v && Array.isArray(v.pics) && v.pics.every(q => /^[\w-]{8,64}$/.test(q.id) && q.p > 0 && q.r > 0) && !(P[id] && P[id].at >= v.at)) { P[id] = v; n++; } } if (n && !have && !asked) looked = false; hang(); } catch {} prepNote(); }
// Every piece as it opens, and every lamp lit at dusk too
const SHOTS = PRE.map(p => [p[0], 0]).concat(PRE.filter(p => kind(p[0]) === 'lamp').map(p => [p[0], 1])), shots = l => l ? LITPICS : PICS, shotOk = ([id, l]) => !!shots(l)[id] && shots(l)[id].stamp === stamp(made1(id, 0, 0, l)), ready = () => SHOTS.filter(shotOk).length;
function prepNote() { const n = ready(); $('pstate').textContent = n === SHOTS.length ? 'All ' + n + ' finished pictures are ready: every piece, and the lamps lit too. They open at once for everyone.' : `${n} of ${SHOTS.length} finished pictures are ready. Preparing the rest may take about ${Math.ceil((SHOTS.length - n) * 1.2)} minutes on a laptop. You can stop and carry on later.`; $('pstart').hidden = n === SHOTS.length; }
// Saving is tried again after a hiccup; a refusal is passed on with its reason
const sure = async f => { for (let k = 0; ; k++) try { return await f(); } catch (e) { if (k > 2 || !['store_unavailable', 'rate_limited', 'upstream_error', 'unavailable'].includes(e && e.code)) throw e; await new Promise(r => setTimeout(r, (EXP.wait || 3000) * (k + 1))); } };
const why = e => [e && e.code, e && e.message].filter(Boolean).join(': ') || String(e);
async function prepare() {
  if (!R || !T || traceOff || busy || !vault || !db) { toast('Not ready yet. Wait a moment and try again.'); return; } const back = JSON.stringify(S), job = print = {stop:false}, todo = SHOTS.filter(x => !shotOk(x)); let i = 0, end = ''; $('ptitle').textContent = 'Preparing the collection'; printUI('run'); $('pbar').value = 0; $('ptime').textContent = 'Checking that pictures can be saved…'; $('pdlg').showModal(); const lock = await awake(), shelf = d => d.collection('catalog');
  try {
    // A tiny picture first: if saving is refused, we learn it now and not after the first piece
    try { const c = document.createElement('canvas'); c.width = c.height = 8; c.getContext('2d').fillRect(0, 0, 8, 8); const b = await new Promise(q => c.toBlob(q, 'image/jpeg')), t = await sure(() => vault.upload(b, {type:'image/jpeg'})); await sure(() => shelf(db).doc('check').set({at:Date.now()})); vault.delete(t.id).catch(() => {}); } catch (e) { e.early = true; throw e; }
    const left = clock();
    for (const [id, l] of todo) { if (job.stop) break; S = {...BASE, ...made1(id, 0, 0, l)}; now = {id, h:0, f:0, l}; R.setShape(S, false); pend = null; frame(); const pics = [], sizes = EXP.shelf || [[2016, 896, 60], [1434, 896, 54], [1008, 896, 54]];
      for (const [W, H, n] of sizes) { const b = R.bounds(), [a, e] = VIEWS.front(), x0 = S.count > 1 ? .86 : .76, v = R.cam.aspect; R.cam.aspect = W / H; const r = R.fit(a, e, b.h * .44, x0, .72); R.cam.aspect = v; if (pics.some(x => Math.abs(x.r / r - 1) < .03)) continue;   // a narrow picture is only needed where the wide one would be cropped into the piece
        // Kept in this browser too until it is saved, so a second try never renders the same picture again
        const key = `shelf|${stamp(S)}|${W}x${H}`; let pic = await ask('readonly', s => s.get(key));
        if (!pic || !pic.blob) { const t = await tiled(W, H, n, job, 0, k => { const all = (i + (pics.length + k) / sizes.length) / todo.length; $('pbar').value = all; $('ptime').textContent = `${PRE[AT[id]][1]}${l ? ', lit' : ''}, ${i + 1} of ${todo.length}${left(all)}`; }); if (!t) break; pic = {blob:await new Promise(q => t.canvas.toBlob(q, 'image/jpeg', .93)), r:+t.r.toFixed(4)}; if (!pic.blob) throw new Error('The picture could not be written'); await ask('readwrite', s => s.put(pic, key)); }
        const up = await sure(() => vault.upload(pic.blob, {type:'image/jpeg'})); pics.push({id:up.id, p:+(W / H).toFixed(4), r:pic.r}); }
      if (job.stop) break; const rec = {pics, stamp:stamp(S), at:Date.now()}; await sure(() => shelf(db).doc(l ? id + '-lit' : id).set(rec)); shots(l)[id] = rec; i++; for (const [W, H] of sizes) ask('readwrite', s => s.delete(`shelf|${rec.stamp}|${W}x${H}`)); }
    // Count what the studio really holds, rather than trusting that every save arrived
    const held = new Set((await sure(() => shelf(db).get())).docs.map(x => x.id)); for (const [id, l] of SHOTS) { const q = shots(l)[id]; if (q && !held.has(l ? id + '-lit' : id) && !q.pics[0].src) delete shots(l)[id]; } hang();
    end = ready() === SHOTS.length ? `All ${SHOTS.length} finished pictures are saved in the studio.` : `${ready()} of ${SHOTS.length} finished pictures are saved in the studio. Press Prepare the collection to carry on.`;
  } catch (e) { console.error(e); end = e.early ? `Nothing was rendered, because the studio can't save pictures right now. Reason: ${why(e)}` : `Stopped: ${ready()} of ${SHOTS.length} pictures are saved in the studio. Press Prepare the collection to carry on from there. Reason: ${why(e)}`; }
  if (lock) lock.release().catch(() => {}); print = null; S = JSON.parse(back); sync(); shape(false); frameSoon = true; prepNote(); $('ptitle').textContent = ready() === SHOTS.length ? 'The collection is ready' : 'The collection is not finished'; printUI('end'); $('pnote').textContent = end;
}
$('pstart').onclick = prepare;
$('pgo').onclick = makePrint;
$('psave').onclick = async () => { if (!made) return; $('psave').disabled = true; let dl = null; try { dl = await claude.use('downloads'); } catch {}
  const give = async (data, ext) => { if (dl) await dl.save({filename:`${made.name}.${ext}`, data}); else { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = `${made.name}.${ext}`; a.click(); } };
  try { await give(made.blob, 'png'); toast('Print file saved'); } catch (e) { if (e.code !== 'declined') try { await give(await made.jpg(), 'jpg'); toast('Saved as a JPEG, because the PNG was too large'); } catch (f) { if (f.code !== 'declined') toast("Couldn't save the file"); } } $('psave').disabled = false; };
$('pstop').onclick = () => { if (print) print.stop = true; else $('pdlg').close(); }; $('pdlg').addEventListener('cancel', e => { if (print) { e.preventDefault(); print.stop = true; } });

// Start
// While a piece moves, the view must stay smooth: step down in detail if this device can't keep up
let ease = 0, lag = 0, prev = 0, skip = 0; function pace(t) { const d = t - prev; prev = t; if (skip) { skip--; return; } if (d > 3000) return;   // time spent reshaping the glass says nothing about the graphics chip
  lag = d > 250 ? lag + 5 : d > 45 ? lag + 1 : Math.max(0, lag - 1); if (lag > 10 && ease < 2) { lag = 0; ease++; R.smooth([8, 4, 2][ease]); size(); } }
let sized = false; function size() { const w = cv.clientWidth, h = cv.clientHeight; if (!R || !w || !h) return; R.gl.setPixelRatio(Math.min(devicePixelRatio, [2, 1.5, 1][ease])); R.gl.setSize(w, h, false); const was = R.cam.aspect; R.cam.aspect = w / h; R.cam.updateProjectionMatrix(); dirty = true; if (!sized || Math.abs(Math.log(was / R.cam.aspect)) > .35) { sized = true; frame(); } }
const ro = new ResizeObserver(size);
function start(d) { let s = d && d.S; if (!s) try { s = JSON.parse(localStorage.getItem('seaforms.draft')); } catch {} const c = s && clean(s); if (c) { S = c; hist = [JSON.stringify(S)]; hi = 0; } now = whichOne(); if (now) { shelf = SETS.findIndex(x => x[1].includes(now.id)); mood[kind(now.id)] = now.l; } hang(); shelves(); sync(); firstStill(); workshop(false); carryOn();
  if (!window.THREE) { $('load').textContent = 'A part of the studio did not load. Check your connection, then reload the page.'; return; }
  try { R = Renderer3D(cv, THREE, BIG); R.setShape(S, false); ro.observe(cv); $('load').hidden = true; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); $('load').textContent = 'Warming the glass…'; $('load').hidden = false; }); cv.addEventListener('webglcontextrestored', () => { $('load').hidden = true; R.restore(); startTracer(); shape(false); }); } catch (e) { R = null; $('load').textContent = 'This browser could not start 3D graphics. Try another browser, or turn on hardware acceleration.'; console.error(e); return; }
  startTracer(); let last = 0, still = 0; (function loop(t) { requestAnimationFrame(loop); if (busy || home) return; flyStep(); if (S.spin && !pt.size) { orb.a += Math.min(t - last, 100) / 1000 * .3 || 0; place(); } last = t; if (pend) { const p = pend; pend = null; skip = 3; R.setShape(S, p.lo); dirty = true; if (frameSoon && !p.lo) { frameSoon = false; frame(); } } if (dirty) { dirty = false; looked = false; asked = false; finding++; if (!boot) hideStill(); status(); if (pt.size || fly || S.spin) pace(t); else prev = t; R.render(); if (T && T.passes()) { T.restart(); sync(); } still = t; born = 0; } else if (!looked && tracing()) { looked = true; findStill(); } else if (!busy && t - still > (asMade() ? 450 : 900) && tracing() && rendering() && !have && !finding) { if (!born) { born = performance.now(); goal = BIG ? 480 : 300; } traceFrame(); } })(0); }
window.__studio = {PRE, EXP, PRINTS, withDpi, power:() => ({px:Math.round(px), batch, strips:T && T.strips(), full:Math.round(full), ease, passes:T && T.passes(), flight, big:BIG}), apply:i => apply(PRE[i][2], true), AT, PICS, prepare, made1, wild, choose, clean, stamp, atHome, shelfPic, tryPic:async () => { const c = shelfPic(); return [c, c && await showStill(c), finding, looked, have, tracing()]; }, cam:() => ({...orb, A:cv.clientWidth / cv.clientHeight}), still:() => ({fin, plainly, have, looked, finding, mem:mem.size, now})};
const hot = window.claude?.hot; hot?.snapshot?.(() => ({S})); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
