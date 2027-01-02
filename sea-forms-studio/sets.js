// The collections, and the few choices each piece offers. Everything here was picked by eye; the full controls live in the workshop
const SETS = [['Lamps', ['lampcoral', 'lampdrift', 'lamppearl', 'lampjelly']], ['Vessels', ['squirt', 'whelk', 'tower']], ['Shells', ['lagoon', 'scallop', 'cockles', 'abalone']], ['Wings', ['wings']], ['Stars', ['tides', 'reef', 'pstar', 'cone', 'anemone']]];
const c3 = (n, c1, c2, c3, thrC) => [n, {c1, c2, c3, ...(thrC ? {thrC} : {})}], o6 = (n, oA, oB, oC, iA, iB, iC, wrapC) => [n, {oA, oB, oC, iA, iB, iC, ...(wrapC ? {wrapC} : {})}];
// The first color of every piece is its own; these are the others
const HUES = {
  lampcoral:['Coral', c3('Amber', '#ffd080', '#c8621c', '#fff2d6', '#fff6e0'), c3('Lagoon', '#9fdcca', '#2f8fb4', '#e8f8ee', '#f2fff6'), c3('Abyss', '#a9bcec', '#4f5bb4', '#e6ecfa', '#f0f4ff'), c3('Sea fan', '#eebfd2', '#a84a86', '#fdebf0', '#fff2f8')],
  lampdrift:['Peach', c3('Pale amber', '#ffe6c0', '#eda24a', '#fff6e4', '#fffaf0'), c3('Pale lagoon', '#c8ece2', '#5fb4c4', '#eefaf4', '#f6fffa'), c3('Moonlight', '#d0dcf4', '#8090d0', '#eef2fc', '#f6f8ff'), c3('Shell pink', '#f6d4e0', '#d878a4', '#fdf0f4', '#fff6fa')],
  lamppearl:['Coral edge', c3('Champagne', '#fbf4e6', '#f4d49a', '#c8862a'), c3('Lagoon pearl', '#f2f7f5', '#9fd8ea', '#1f8fb0'), c3('Moon lilac', '#f5f1f8', '#ccbcf2', '#7a52c8'), c3('Conch rose', '#fbf0f0', '#f3b4cc', '#d8406c')],
  lampjelly:['Reef light', c3('Ember', '#faf2ea', '#c02f62', '#f0b030', '#f9803a'), c3('Moonlight', '#eef4fa', '#4663e0', '#a9c0f8', '#5fa8ee'), c3('Sea fan', '#faf0f6', '#6a3ac8', '#fa8a5c', '#e65aa4')],
  lamptide:['Tide', c3('Amber', '#fbf2e0', '#e6b25c', '#b0702a'), c3('Moon', '#f4f0f8', '#a99bd8', '#6a53a8'), c3('Rose', '#fbf0ea', '#e58a96', '#b8405c')],
  lampcone:['Ember', o6('Olive', '#f6f0d0', '#d0c070', '#7a7028', '#f8f0cc', '#e8dc98', '#7a7028'), o6('Ink', '#f0eee2', '#8ab0c8', '#2a4a80', '#f4efe0', '#d0dcd8', '#2a4a80'), o6('Rose', '#fbeae4', '#eea0a8', '#b03a60', '#fbe4dc', '#f4b8b0', '#b03a60')],
  squirt:['Lagoon', c3('Coral', '#ffc4a0', '#d84a50', '#f2b544'), c3('Violet', '#cdbfea', '#5a3fa0', '#f0a0a8'), c3('Kelp', '#cfdc9c', '#3a7a50', '#e8a040')],
  whelk:['Amber and teal', c3('Rose', '#f8c0b0', '#a83a6c', '#f0b050'), c3('Deep water', '#a8d4e0', '#2a4a9c', '#e87a50'), c3('Moss', '#e6d88c', '#3f7a58', '#b8502c')],
  tower:['Garnet', c3('Amber', '#f6e6c8', '#c4701c', '#c4701c'), c3('Sea green', '#dcefe4', '#1f8a78', '#1f8a78'), c3('Ink', '#dbe4f0', '#2c4a9c', '#2c4a9c')],
  lagoon:['Lagoon', c3('Sunset', '#ffc0a0', '#b02c5c', '#f0a840', '#fff0dc'), c3('Violet', '#cfc0ec', '#4a3a9c', '#e89ab0', '#f6eefa'), c3('Kelp', '#dce0a0', '#2f6a50', '#d89030', '#faf6dc')],
  scallop:['Seafoam', c3('Blush', '#f6f1ec', '#f7ad9c', '#f3b3cb'), c3('Lilac', '#f5f1f8', '#ccbcf2', '#f3b3cb'), c3('Champagne', '#fbf4e6', '#f4d49a', '#e8a878')],
  cockles:['Peacock', o6('Coral', '#8a2a30', '#d9604a', '#f6d090', '#fbe0c8', '#f6a890', '#fbe6dc'), o6('Ink and rose', '#22204a', '#6a4a8c', '#e8a0a8', '#f3c0cc', '#c8b8ec', '#f6e6ec'), o6('Kelp', '#1e3a2a', '#5a8a5c', '#e6c45a', '#f6e8b8', '#b8dcb0', '#faf2d8')],
  abalone:['Ear shell', o6('Paua', '#1c2a3a', '#4d6a72', '#c9d6c8', '#123c6b', '#2fa39a', '#c9a0dc'), o6('Rose', '#5a2438', '#b5627a', '#f0d2c0', '#c65a78', '#f3c3cf', '#bfe3d8'), o6('Silver', '#33383c', '#7c8588', '#e2ddd0', '#6f8f9c', '#dfe8e4', '#e8c9d6')],
  wings:['Open ocean', c3('Dusk', '#f08a9c', '#7a2a78', '#ffe2c4', '#fff4ec'), c3('Kelp forest', '#6fb87c', '#14594e', '#eef4bc', '#f8fce4'), c3('Twilight', '#9a8ae6', '#3a2390', '#f8d4e4', '#f6f0ff')],
  tides:['Garnet', c3('Amber', '#ffd48c', '#a84a18', '#fff0d4', '#fff6e0'), c3('Aquamarine', '#a0dcd0', '#1f6a9c', '#e6f6ee', '#f2fff8'), c3('Violet', '#e0bce4', '#5c3296', '#f6eaf6', '#fff4fc')],
  reef:['Reef', o6('Tide', '#f3ead6', '#0f5f73', '#e2602f', '#1b8f9c', '#8be0d2', '#157283'), o6('Cone shell', '#b9502c', '#8a3320', '#f6e7cf', '#f2a3b5', '#f7ead9', '#b9502c'), o6('Night garden', '#1c2050', '#5a2a86', '#f0a23c', '#e8642c', '#f6c54e', '#1c2050')],
  pstar:['Blush', c3('Seafoam', '#f6f1ec', '#b4e4dc', '#f59f8c'), c3('Lilac', '#f5f1f8', '#ccbcf2', '#f3b3cb'), c3('Champagne', '#fbf4e6', '#f4d49a', '#e8a878')],
  cone:['Cone shell', o6('Olive', '#2c2a14', '#8a7a3c', '#f0dca0', '#c8b870', '#6a5c24', '#f8f2dc', '#2c2a14'), o6('Ink', '#14203c', '#4a6a98', '#e8dcc0', '#8aa8c8', '#28406c', '#f6f0e0', '#14203c'), o6('Rose', '#4a1830', '#b85a78', '#f6d0b8', '#e8a0a8', '#983a58', '#fbeee4', '#4a1830')],
  anemone:['Ember', o6('Kelp', '#2c2a10', '#8a8a34', '#e8c060', '#e0d080', '#a8a04a', '#4a4a14', '#2c2a10'), o6('Deep reef', '#0c2a4a', '#2b8a96', '#e0b45c', '#6fc4bc', '#2f8fa0', '#0e3c66', '#0c2a4a'), o6('Plum', '#2c1440', '#8a4f9c', '#e4a0a8', '#d9a0c4', '#a466a8', '#45195c', '#2c1440')]};
// Three more shapes for each piece, after its own
const s = (...n) => n.map(seed => ({seed})), SHAPES = {
  lampjelly:[{seed:12, twist:.25, lean:.15, lobes:.12, ruffle:.05, slump:.6, depth:.55}, {seed:58, twist:1.1, lean:.8, lobes:.3, ruffle:.55, slump:.5, depth:.8}],
  lampcoral:[{seed:37, turns:2.8, taper:.5}, {seed:72, turns:3, taper:.65}, {seed:90, turns:2.6, taper:.8}], lampdrift:[{seed:37, turns:2.8, taper:.5}, {seed:58, turns:2.4, taper:.85}, {seed:90, turns:2.6, taper:.8}], lamppearl:[{seed:37, turns:2.8, taper:.5}, {seed:58, turns:2.4, taper:.85}, {seed:72, turns:3, taper:.65}],
  lamptide:s(15, 37, 72), lampcone:s(4, 37, 72), squirt:s(4, 15, 72), whelk:s(4, 15, 58), tower:[{seed:15, turns:4.6}, {seed:37, turns:2.8}, {seed:4, taper:.85}],
  lagoon:s(15, 58, 72), scallop:s(4, 58, 90), cockles:s(4, 37, 58), abalone:s(4, 15, 90), wings:[{seed:77, liftL:.31, liftR:.48, curlL:.31, curlR:.47, uneven:.3, bank:.25}, {seed:58, liftL:.88, liftR:.68, curlL:.81, curlR:.56, uneven:.15, bank:.2}], tides:s(37, 58, 72), reef:s(4, 15, 72), pstar:s(4, 15, 72), cone:s(15, 58, 90), anemone:s(4, 58, 72)};
const NAMED = {lampjelly:['Two Lobes', 'Lantern', 'Drifting'], wings:['Banking Turn', 'Glide', 'Rising']};
// Light: the first is how the piece is normally shown
const MOODS = {lamp:[['Light off', {lit:0, floor:'warm', power:.5}], ['Lit at dusk', {}], ['Lit at night', {lit:.85, power:0}]], clear:[['Day', {}], ['Low sun', {lightH:28, power:.75, cast:1}], ['Rose table', {floor:'rose'}]], other:[['Day', {}], ['Low sun', {lightH:28, power:.75, cast:1}], ['Evening', {floor:'dark', power:.45}]]};
const ABOUT = {lampjelly:'Clear glass lamp with eight rows of fine colored thread', wings:'Wide platter in clear glass, after a ray in flight', lampcoral:'Ribbon lamp in layered clear glass', lampdrift:'Ribbon lamp, mostly clear, with a narrow heart of color', lamppearl:'Ribbon lamp in iridescent pearl glass', lamptide:'Coiled lamp in pearl glass', lampcone:'Coiled lamp in combed opaque glass', squirt:'Two-necked vase in clear glass', whelk:'Stacked bottle in clear glass', tower:'Twisted spire with laid threads', lagoon:'Ribbed bowl in clear glass', scallop:'Ribbed bowl in pearl glass', cockles:'Two small bowls in banded luster glass', abalone:'Ear shell platter with iridescent rings', tides:'Star bowl in layered clear glass', reef:'Star bowl in patterned opaque glass', pstar:'Star bowl in pearl glass', cone:'Six-armed bowl in cone shell pattern', anemone:'Open bowl with dark threads'};
// One of a kind: the number alone decides the shape, inside limits that keep every result worth keeping. The same number always gives the same piece
const LOOSE = {lampjelly:{lobes:[.1, 1], twist:[.05, 1.1], lean:[0, .7], ruffle:[.05, .5], slump:[.35, .65], depth:[.45, .8]}, lampcoral:{turns:[2.3, 3.2], taper:[.5, .9], depth:[.6, .8], coil:[.42, .58], ruffle:[.12, .34], sway:[.65, 1]}, lamptide:{turns:[1.5, 2.1], taper:[.65, .9], depth:[.28, .46], coil:[.25, .4]}, squirt:{ruffle:[.1, .4], depth:[.35, .55]}, whelk:{turns:[1.7, 2.2], lean:[.3, .9], ruffle:[.2, .45], ledge:[.7, 1]}, tower:{turns:[2.8, 4.8], taper:[.5, .8]},
  lagoon:{sway:[.7, 1], ruffle:[.2, .5], depth:[.4, .62], ribs:[22, 34]}, scallop:{sway:[.2, .9], ruffle:[.2, .5], depth:[.35, .6]}, cockles:{ruffle:[.05, .25], ribs:[28, 38], sway:[0, .5]}, abalone:{depth:[.22, .4], ruffle:[.05, .3]}, wings:{liftL:[.12, .9], liftR:[.42, .92], curlL:[.1, .8], curlR:[.4, .95], uneven:[.05, .5], bank:[.15, .65], ruffle:[.05, .22]}, tides:{sway:[.7, 1], depth:[.45, .68], reach:[.4, .65]}, reef:{sway:[.2, .9], depth:[.42, .6], reach:[.4, .6]}, anemone:{slump:[.45, .75], ruffle:[.35, .65], sway:[0, .6]}};
LOOSE.lampdrift = LOOSE.lamppearl = LOOSE.lampcoral; LOOSE.lampcone = LOOSE.lamptide; LOOSE.pstar = LOOSE.cone = LOOSE.reef;
const WILD = 1000, wild = (id, no) => { let q = no * 2654435761 >>> 0; const r = () => { q = q + 0x6D2B79F5 >>> 0; let t = Math.imul(q ^ q >>> 15, q | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }, o = {seed:no}; for (const k in LOOSE[id]) { const [a, b] = LOOSE[id][k], v = a + (b - a) * r(); o[k] = k === 'ribs' ? Math.round(v) : Math.round(v * 100) / 100; } return o; };
// Finished pictures of the collection, made on the owner's computer and built in, so they open at once for every visitor. A newer one from "Prepare the collection" takes over
// Lamps open with their light off; these show them lit at dusk
const LITPICS = {
  lampcoral:{"stamp":"s35zwg","at":1798839842670,"pics":[{"src":"pics/lampcoral-wide.jpg","p":2.25,"r":13.2416}]},
  lampdrift:{"stamp":"eofpf6","at":1798855699302,"pics":[{"src":"pics/lampdrift-wide.jpg","p":2.25,"r":13.8308}]},
  lamppearl:{"stamp":"1wn4luu","at":1798858101837,"pics":[{"src":"pics/lamppearl-wide.jpg","p":2.25,"r":13.8168}]},
  lampjelly:{"stamp":"571udw","at":1798849373983,"pics":[{"src":"pics/lampjelly-wide.jpg","p":2.25,"r":14.9532}]}
};
const PICS = {
  lampcoral:{"stamp":"vim2","at":1798847987543,"pics":[{"src":"pics/lampcoral-off-wide.jpg","p":2.25,"r":13.2416}]},
  lampdrift:{"stamp":"s6b69q","at":1798855011783,"pics":[{"src":"pics/lampdrift-off-wide.jpg","p":2.25,"r":13.8308}]},
  lamppearl:{"stamp":"10jsx2v","at":1798855110034,"pics":[{"src":"pics/lamppearl-off-wide.jpg","p":2.25,"r":13.8168}]},
  lampjelly:{"stamp":"d44w0t","at":1798849259513,"pics":[{"src":"pics/lampjelly-off-wide.jpg","p":2.25,"r":14.9532}]},
  wings:{"stamp":"1y82a1k","at":1798847333378,"pics":[{"src":"pics/wings-wide.jpg","p":2.25,"r":11.8166},{"src":"pics/wings-tall.jpg","p":1.125,"r":14.4877}]},
  squirt:{"stamp":"12xsf2r","at":1798854985008,"pics":[{"src":"pics/squirt-wide.jpg","p":2.25,"r":9.9286}]},
  abalone:{"stamp":"11eqasp","at":1798855276177,"pics":[{"src":"pics/abalone-wide.jpg","p":2.25,"r":5.9316},{"src":"pics/abalone-mid.jpg","p":1.6004,"r":6.8251},{"src":"pics/abalone-tall.jpg","p":1.125,"r":9.4664}]},
  whelk:{"stamp":"eo79fs","at":1798855307806,"pics":[{"src":"pics/whelk-wide.jpg","p":2.25,"r":10.9029}]},
  anemone:{"stamp":"1vhadg5","at":1798840350898,"pics":[{"src":"pics/anemone-wide.jpg","p":2.25,"r":9.0488}]},
  scallop:{"stamp":"wzt3mf","at":1798840493428,"pics":[{"src":"pics/scallop-wide.jpg","p":2.25,"r":8.2329},{"src":"pics/scallop-tall.jpg","p":1.125,"r":8.9618}]},
  cockles:{"stamp":"naj8nv","at":1798840756118,"pics":[{"src":"pics/cockles-wide.jpg","p":2.25,"r":5.4613},{"src":"pics/cockles-mid.jpg","p":1.6004,"r":6.4271},{"src":"pics/cockles-tall.jpg","p":1.125,"r":9.0745}]},
  tower:{"stamp":"h9999a","at":1798855332701,"pics":[{"src":"pics/tower-wide.jpg","p":2.25,"r":9.9415}]},
  tides:{"stamp":"136pnpo","at":1798855406000,"pics":[{"src":"pics/tides-wide.jpg","p":2.25,"r":7.2141},{"src":"pics/tides-tall.jpg","p":1.125,"r":7.8941}]},
  reef:{"stamp":"1jmejhv","at":1798841032205,"pics":[{"src":"pics/reef-wide.jpg","p":2.25,"r":6.3733},{"src":"pics/reef-tall.jpg","p":1.125,"r":7.8214}]},
  pstar:{"stamp":"gtq4tc","at":1798855509519,"pics":[{"src":"pics/pstar-wide.jpg","p":2.25,"r":6.1109},{"src":"pics/pstar-tall.jpg","p":1.125,"r":8.5069}]},
  lagoon:{"stamp":"164vx1o","at":1798841269838,"pics":[{"src":"pics/lagoon-wide.jpg","p":2.25,"r":6.2062},{"src":"pics/lagoon-tall.jpg","p":1.125,"r":7.21}]},
  cone:{"stamp":"1b8bj2u","at":1798855584313,"pics":[{"src":"pics/cone-wide.jpg","p":2.25,"r":8.1547}]}
};
// A dark pearl lamp would swallow its own light, so its inside is warmed, as if gilded, and light spills from the openings. Only when lit, and only as far as the pearl is dark (0 to 1)
const gilt = p => { if (p.form !== 'lamp' || p.glass !== 'pearl' || !(p.sway > 0) || !(p.lit > 0)) return 0; const c = i => (parseInt(p.c1.slice(i, i + 2), 16) / 255) ** 2.2, t = Math.min(1, Math.max(0, (.62 - (.3 * c(1) + .6 * c(3) + .1 * c(5))) / .3)); return t * t * (3 - 2 * t); };
