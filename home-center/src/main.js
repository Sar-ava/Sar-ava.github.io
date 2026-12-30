// Home Center. Build: npx esbuild home-center/src/main.js --bundle --minify --outfile=home-center/app.js (needs `three`)
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ITEMS } from './content.js';

const $ = i => document.getElementById(i), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let renderer;
try { renderer = new T.WebGLRenderer({ canvas: $('scene'), antialias: true }); }
catch (e) { document.body.className = 'flat'; $('hint').textContent = 'The 3D lab needs WebGL, which this browser has turned off. Everything in it is also here:'; }
if (renderer) start();

function start() {
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
const scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 120);

// ---------- helpers ----------
const mats = {}, mat = (c, r = .8, m = 0) => mats[c + '|' + r + '|' + m] ??= new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const glow = c => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1 });
const add = (g, geo, m, x, y, z) => { const o = new T.Mesh(geo, typeof m == 'object' ? m : mat(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const box = (g, w, h, d, m, x, y, z, r = .04) => add(g, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z);
const cyl = (g, r1, r2, h, m, x, y, z, s = 28) => add(g, new T.CylinderGeometry(r1, r2, h, s), m, x, y, z);
const ball = (g, r, m, x, y, z) => add(g, new T.SphereGeometry(r, 28, 20), m, x, y, z);
const tube = (g, pts, r, m) => add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 40, r, 10), m, 0, 0, 0);
const group = (x = 0, y = 0, z = 0, id, p = scene) => { const g = new T.Group(); g.position.set(x, y, z); if (id) g.userData.id = id; p.add(g); return g; };
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const go = v => { f(c.getContext('2d'), w, h, v); t.needsUpdate = true; }; go(0); return { t, go }; };
const face = (g, w, h, tex, x, y, z, ry = 0, lit = true) => { const o = add(g, new T.PlaneGeometry(w, h), lit ? new T.MeshBasicMaterial({ map: tex, toneMapped: false }) : new T.MeshStandardMaterial({ map: tex, roughness: .9 }), x, y, z); o.rotation.y = ry; o.castShadow = false; return o; };

const WHITE = '#f1f1f0', LIGHT = '#d3d3d1', MID = '#9b9b99', DARK = '#3a3b3e', INK = '#1d1e20', WOOD = '#b9aa98', PCB = '#2f6b4f', GOLD = '#c9a24a';

// ---------- room ----------
const room = group();
box(room, 14.4, .4, 10.4, '#c9c7c3', 0, -.2, 0, .06);
for (let i = 0; i < 10; i++) box(room, 13.96, .02, .97, i % 2 ? '#cfcdc9' : '#cbc9c4', 0, .005, -4.5 + i, .008);
const wallM = mat('#e4e3e0', .95);
box(room, .2, 5, 10.4, wallM, -7.1, 2.3, 0);
// back wall with a window opening
box(room, 5.4, 5, .2, wallM, -4.5, 2.3, -5.1); box(room, 6, 5, .2, wallM, 4.2, 2.3, -5.1);
box(room, 3, 1.5, .2, wallM, -.3, .55, -5.1, .01); box(room, 3, .8, .2, wallM, -.3, 4.4, -5.1, .01);
const skyM = new T.MeshBasicMaterial({ color: '#cfe0ea' }), sky = add(room, new T.PlaneGeometry(3, 2.8), skyM, -.3, 2.6, -5.19); sky.castShadow = false;
for (const x of [-1.76, -.3, 1.16]) box(room, .08, 2.7, .12, WHITE, x, 2.65, -5.05); for (const y of [1.33, 3.97]) box(room, 3, .08, .3, WHITE, -.3, y, -5);
const rug = cyl(room, 2.1, 2.1, .04, '#a9a8a6', -2.4, .04, .7, 60); cyl(room, 1.85, 1.85, .045, '#b8b7b4', -2.4, .042, .7, 60);

// ---------- desk ----------
const desk = group(3.5, 0, -4.1, 'desk');
box(desk, 4, .12, 1.5, WOOD, 0, 1.5, 0); for (const x of [-1.85, 1.85]) box(desk, .1, 1.5, 1.3, DARK, x, .75, 0);
const code = paint(512, 288, (c, w, h, t) => { c.fillStyle = '#17191d'; c.fillRect(0, 0, w, h); for (let i = 0; i < 11; i++) { const s = (i + Math.floor(t)) * 37 % 23, a = 24 + (s % 3) * 26; c.fillStyle = ['#8f959e', '#d9d9d6', '#6fae8d', '#8f959e'][s % 4]; c.fillRect(a, 20 + i * 23, 60 + s * 9, 8); c.fillStyle = '#5b6069'; c.fillRect(a + 74 + s * 9, 20 + i * 23, 40 + (s * 29) % 110, 8); } });
const plot = paint(384, 288, (c, w, h) => { c.fillStyle = '#17191d'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3b3f46'; c.lineWidth = 2; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(24, i * 54); c.lineTo(w - 24, i * 54); c.stroke(); } c.fillStyle = '#d9d9d6'; [30, 42, 71, 128, 176, 150, 88, 47, 28].forEach((v, i) => c.fillRect(34 + i * 36, 250 - v, 24, v)); });
for (const [x, w, tex, ry] of [[-.75, 1.9, code.t, .1], [1.05, 1.4, plot.t, -.2]]) { const m = group(x, 2.35, -.35, 0, desk); m.rotation.y = ry; box(m, w, 1.1, .08, INK, 0, 0, 0); face(m, w - .1, 1, tex, 0, 0, .045); cyl(m, .05, .05, .6, DARK, 0, -.55, -.08); cyl(m, .28, .3, .04, DARK, 0, -.77, 0); }
box(desk, 1.2, .05, .4, LIGHT, -.7, 1.6, .4); box(desk, .2, .06, .3, LIGHT, .2, 1.6, .42, .03); cyl(desk, .1, .09, .24, WHITE, -1.6, 1.69, .3);
box(desk, .5, .05, .34, PCB, 1.3, 1.6, .4); box(desk, .16, .05, .16, INK, 1.28, 1.64, .4); cyl(desk, .03, .03, .1, GOLD, 1.48, 1.65, .32);
const chair = group(2.8, 0, -2.75, 'desk'); box(chair, .95, .16, .9, DARK, 0, .95, 0, .07); box(chair, .9, 1.1, .14, DARK, 0, 1.65, .46, .07); cyl(chair, .06, .06, .7, MID, 0, .55, 0); for (let i = 0; i < 5; i++) { const l = box(chair, .5, .07, .09, MID, Math.cos(i * 1.257) * .24, .17, Math.sin(i * 1.257) * .24); l.rotation.y = -i * 1.257; ball(chair, .07, INK, Math.cos(i * 1.257) * .46, .09, Math.sin(i * 1.257) * .46); }

// framed degrees above the desk
const about = group(3.5, 3.85, -4.96, 'about');
const cert = paint(256, 190, (c, w, h) => { c.fillStyle = '#f7f6f3'; c.fillRect(0, 0, w, h); c.fillStyle = '#55565a'; c.fillRect(58, 34, 140, 11); c.fillStyle = '#a5a5a3'; [70, 90, 110].forEach((y, i) => c.fillRect(46 + i * 12, y, 164 - i * 24, 6)); c.fillStyle = GOLD; c.beginPath(); c.arc(128, 150, 15, 0, 7); c.fill(); });
for (const x of [-.85, .85]) { box(about, 1.4, 1.06, .07, INK, x, 0, 0); face(about, 1.26, .93, cert.t, x, 0, .04, 0, false); }

// ---------- research shelf ----------
const shelf = group(-3.55, 0, -4.6, 'shelf');
for (const x of [-1.2, 1.2]) box(shelf, .08, 3.3, .7, WOOD, x, 1.65, 0); for (const y of [.1, 1.1, 2.1, 3.26]) box(shelf, 2.4, .08, .7, WOOD, 0, y, 0);
const tones = ['#6d6f73', '#dcdbd8', '#3f4146', '#a3a29f', '#c2bdb4', '#565a60']; let bx, k = 0;
for (const [y, end] of [[1.14, .5], [2.14, 1.05], [.14, .1]]) for (bx = -1.05; bx < end; k++) { const w = .1 + (k * 7 % 5) * .022, h = .58 + (k * 5 % 4) * .06; box(shelf, w, h, .46, tones[k * 5 % 6], bx + w / 2, y + h / 2, .04, .015); bx += w + .012; }
box(shelf, .8, .46, .5, LIGHT, .66, .37, 0); box(shelf, .44, .3, .3, '#77787b', .82, 1.29, .02);
const boat = group(0, 3.3, .02, 0, shelf); for (const z of [-.2, .2]) { const h = add(boat, new T.CapsuleGeometry(.1, 1, 6, 16), mat(WHITE), 0, .12, z); h.rotation.z = Math.PI / 2; }
box(boat, .85, .06, .46, DARK, 0, .24, 0); box(boat, .34, .2, .28, LIGHT, -.18, .36, 0); cyl(boat, .015, .015, .5, INK, -.18, .65, 0); box(boat, .3, .03, .3, '#3c5068', .26, .34, 0).rotation.z = .2;

// ---------- server rack ----------
const rack = group(-6.2, 0, -4.15, 'rack'); box(rack, 1.2, 3.5, 1.2, INK, 0, 1.76, 0);
const leds = []; for (let i = 0; i < 9; i++) { const y = .42 + i * .335; box(rack, .06, .28, 1.02, i % 4 == 3 ? '#55575c' : '#3b3d42', .6, y, 0, .02); for (let j = 0; j < 4; j++) { const l = box(rack, .03, .05, .05, glow(j ? '#7fd6a5' : '#e8e8e8'), .64, y, .42 - j * .1, .01); l.castShadow = false; leds.push(l); } for (let j = 0; j < 4; j++) box(rack, .02, .17, .1, '#26272b', .636, y, -.02 - j * .125, .008); }

// ---------- test bench ----------
const bench = group(-6.2, 0, -1.35, 'bench');
box(bench, 1.4, .12, 3.4, LIGHT, 0, 1.5, 0); for (const z of [-1.55, 1.55]) box(bench, 1.2, 1.5, .1, DARK, 0, .75, z); box(bench, 1.2, .06, 3, MID, 0, .5, 0); box(bench, .8, .5, .7, '#77787b', 0, .78, -.9); box(bench, .7, .36, .9, LIGHT, 0, .71, .6);
const scope = paint(320, 220, (c, w, h, t) => { c.fillStyle = '#0f1512'; c.fillRect(0, 0, w, h); c.strokeStyle = '#27332d'; c.lineWidth = 1; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * 40, 0); c.lineTo(i * 40, h); c.moveTo(0, i * 36); c.lineTo(w, i * 36); c.stroke(); } const wave = (col, f) => { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= w; x += 2) c.lineTo(x, f(x)); c.stroke(); }; const bits = [1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1]; wave('#7fd6a5', x => { const u = x / 34 + t * 1.6, i = Math.floor(u), f = u - i, a = bits[i % 12], b = bits[(i + 11) % 12]; return 72 - 30 * (b + (a - b) * (1 - Math.exp(-f * 9) * Math.cos(f * 22)) - .5) * 1.5; }); wave('#e2c46c', x => 158 - Math.sin(x / 19 + t * 5) * 25); });
const osc = group(-.2, 1.56, -.7, 0, bench); box(osc, .5, .95, 1.4, WHITE, 0, .5, 0, .06); face(osc, .92, .66, scope.t, .256, .54, .16, Math.PI / 2); for (let i = 0; i < 6; i++) { const n = cyl(osc, .05, .05, .06, DARK, .27, .74 - (i >> 1) * .2, -.44 - (i % 2) * .15); n.rotation.z = Math.PI / 2; }
const dut = group(.2, 1.58, .75, 0, bench); box(dut, .75, .05, 1.2, PCB, 0, 0, 0, .01); box(dut, .3, .09, .3, INK, .12, .05, .25, .01); for (let i = 0; i < 4; i++) { box(dut, .5, .3, .04, i % 2 ? '#25573f' : PCB, -.02, .17, -.5 + i * .11, .008); for (let j = 0; j < 3; j++) box(dut, .1, .13, .06, INK, -.17 + j * .15, .2, -.5 + i * .11, .008); }
tube(bench, [[.08, 1.75, -1.02], [.5, 1.62, -.5], [.55, 1.7, .4], [.32, 1.66, 1]], .018, INK); tube(bench, [[.08, 1.75, -.88], [.42, 1.62, -.3], [.45, 1.8, .2], [.2, 1.66, .5]], .018, GOLD);
const board = group(-6.97, 3.2, -1.35, 'bench'); box(board, .06, 1.5, 2.7, MID, 0, 0, 0, .02);
const wb = paint(540, 300, (c, w, h) => { c.fillStyle = '#f8f8f6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#46484d'; c.fillStyle = '#46484d'; c.lineWidth = 4; c.font = '600 24px Archivo,Arial'; c.textAlign = 'center'; ['Symptom', 'Isolate', 'Root cause'].forEach((s, i) => { c.strokeRect(24 + i * 175, 34, 142, 60); c.fillText(s, 95 + i * 175, 72); if (i) { c.beginPath(); c.moveTo(-9 + i * 175, 64); c.lineTo(22 + i * 175, 64); c.stroke(); } }); c.beginPath(); for (let x = 0; x < 230; x += 3) c.lineTo(40 + x, 250 - 105 * Math.exp(-(((x - 115) / 42) ** 2))); c.stroke(); c.lineWidth = 2; [300, 336, 372, 408].forEach((x, i) => { c.strokeRect(x + 20, 150, 24, 100); for (let j = 0; j < 4; j++) c.fillRect(x + 25, 160 + j * 22, 14, 14); }); });
face(board, 2.58, 1.38, wb.t, .035, 0, 0, Math.PI / 2, false);

// ---------- daybed ----------
const bed = group(-6, 0, 2.95); box(bed, 1.9, .3, 3.7, WOOD, 0, .4, 0); for (const z of [-1.7, 1.7]) box(bed, 1.7, .3, .12, DARK, 0, .15, z); box(bed, 1.8, .36, 3.55, WHITE, 0, .72, 0, .14); box(bed, .22, 1.1, 3.7, WOOD, -.92, .85, 0);
box(bed, 1.2, .26, .75, '#fafafa', .05, 1, -1.3, .12); const blanket = box(bed, 1.86, .16, 1.5, '#6f7176', .02, .9, .98, .07);
box(bed, .24, .6, .8, '#8b8c8f', -.62, 1.2, .3, .1).rotation.z = .2; box(bed, .24, .6, .8, '#c7c6c3', -.62, 1.2, 1.15, .1).rotation.z = .2;

// ---------- lamp and plant ----------
const lamp = group(-6.35, 0, .72, 'lamp'); cyl(lamp, .26, .28, .05, INK, 0, .05, 0); cyl(lamp, .025, .025, 2.9, INK, 0, 1.5, 0); const shade = cyl(lamp, .26, .4, .5, new T.MeshStandardMaterial({ color: '#f4eee2', emissive: '#ffc677', emissiveIntensity: 0, side: T.DoubleSide }), 0, 3, 0); shade.castShadow = false;
const lampL = new T.PointLight('#ffbf73', 0, 11, 1.6); lampL.position.set(.3, 2.8, .1); lamp.add(lampL);
const plant = group(6.35, 0, -4.3); cyl(plant, .4, .3, .75, WHITE, 0, .38, 0); const leaf = new T.SphereGeometry(1, 16, 10); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .18 + i % 4 * .1, y = 1.25 + (i * 5 % 7) * .2; const l = add(plant, leaf, mat(i % 2 ? '#5d7a66' : '#4d6956'), Math.cos(a) * r, y, Math.sin(a) * r); l.scale.set(.13, .46, .05); l.rotation.set(Math.sin(a) * .65, -a, -Math.cos(a) * .65); tube(plant, [[0, .7, 0], [Math.cos(a) * r * .5, y * .7, Math.sin(a) * r * .5], [Math.cos(a) * r, y - .2, Math.sin(a) * r]], .014, '#4d6956'); }

// ---------- scooter ----------
const sc = group(-1.3, 0, 3.5, 'scooter'); sc.rotation.y = .16;
const wheel = x => { const t = add(sc, new T.TorusGeometry(.33, .1, 14, 36), mat(INK, .9), x, .43, 0); const h = cyl(sc, .2, .2, .1, LIGHT, x, .43, 0); h.rotation.x = Math.PI / 2; return t; }; wheel(-1.15); wheel(1.15);
const prof = new T.Shape(); prof.moveTo(-1.45, .95); prof.quadraticCurveTo(-1.5, 1.28, -1.05, 1.3); prof.lineTo(-.2, 1.2); prof.quadraticCurveTo(-.02, 1.1, .02, .62); prof.lineTo(.55, .58); prof.lineTo(.8, 1.75); prof.lineTo(1.02, 1.75); prof.quadraticCurveTo(1.1, 1, .98, .72); prof.quadraticCurveTo(.8, .36, .5, .34); prof.lineTo(-.55, .34); prof.quadraticCurveTo(-.75, .82, -1.15, .84); prof.closePath();
const shell = new T.ExtrudeGeometry(prof, { depth: .4, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 4, curveSegments: 16 }); add(sc, shell, mat('#e9e9e7', .35), 0, 0, -.2);
box(sc, 1.2, .15, .46, INK, -.72, 1.36, 0, .07).rotation.z = .05; box(sc, .5, .05, .5, DARK, .3, .63, 0); const bar = cyl(sc, .035, .035, 1, INK, .85, 1.95, 0); bar.rotation.x = Math.PI / 2; for (const z of [-.42, .42]) { const g = cyl(sc, .05, .05, .22, DARK, .85, 1.95, z); g.rotation.x = Math.PI / 2; cyl(sc, .015, .015, .3, INK, .9, 2.1, z * .8); ball(sc, .08, INK, .92, 2.26, z * .85); } box(sc, .2, .26, .44, WHITE, .9, 1.88, 0, .08); const head = box(sc, .06, .1, .3, glow('#fff3d8'), 1.02, 1.86, 0, .03); const tail = box(sc, .05, .08, .3, glow('#b2473c'), -1.5, 1.12, 0, .02);
const fk = cyl(sc, .05, .05, .7, MID, 1.08, .72, .17); fk.rotation.z = .2; box(sc, .55, .05, .24, LIGHT, 1.16, .84, 0, .02).rotation.z = -.15;

// ---------- inspection cell ----------
const cell = group(3.7, 0, 1.7, 'cell');
box(cell, 5, .14, 2.7, WHITE, 0, 1.12, 0); box(cell, 4.7, 1.02, 2.4, '#7d7f83', 0, .54, 0); for (const x of [-1.2, 0, 1.2]) box(cell, .02, .8, .02, DARK, x, .54, 1.21, .005);
const TOP = 1.19, tray = (x, z, c) => { box(cell, 1.25, .1, .75, c, x, TOP + .05, z); }; const IN = [-1.75, .75], OUT = [1.75, .75], BAD = [1.75, -.75], EYE = [0, .85];
tray(...IN, DARK); tray(...OUT, DARK); tray(...BAD, '#8c4a42');
const module = p => { const g = new T.Group(); p.add(g); box(g, 1, .05, .3, PCB, 0, 0, 0, .008); for (let i = 0; i < 6; i++) box(g, .1, .06, .17, INK, -.4 + i * .16, .035, -.02, .008); box(g, .94, .055, .04, GOLD, 0, 0, .14, .004); return g; };
module(cell).position.set(IN[0], TOP + .12, IN[1] - .19);
const part = module(cell), scar = box(part, .2, .075, .2, '#c4493c', .24, .035, -.02, .01); scar.visible = false;
box(cell, .12, 2.5, .12, MID, 0, TOP + 1.25, -1.18); box(cell, .12, .12, 2.1, MID, 0, TOP + 2.5, -.2); box(cell, .34, .42, .34, INK, 0, TOP + 2.25, EYE[1]); cyl(cell, .11, .13, .16, DARK, 0, TOP + 1.98, EYE[1]); const ring = add(cell, new T.TorusGeometry(.22, .035, 10, 32), new T.MeshStandardMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: .3 }), 0, TOP + 1.92, EYE[1]); ring.rotation.x = Math.PI / 2;
const beam = add(cell, new T.CylinderGeometry(.16, .62, 1.1, 36, 1, true), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }), 0, TOP + 1.33, EYE[1]); beam.castShadow = beam.receiveShadow = false;
cyl(cell, .05, .05, .5, MID, 2.3, TOP + .25, 0); const okL = cyl(cell, .09, .09, .18, glow('#57b884'), 2.3, TOP + .6, 0), noL = cyl(cell, .09, .09, .18, glow('#d6503f'), 2.3, TOP + .79, 0);
// arm: yaw base, two links solved with the cosine rule, wrist kept vertical
const B = [0, -.45], SH = .62, L1 = 1.25, L2 = 1.2, TOOL = .42, yaw = group(B[0], TOP, B[1], 0, cell); cyl(yaw, .3, .36, .2, DARK, 0, .1, 0); cyl(yaw, .22, .24, .42, LIGHT, 0, .4, 0);
const joint = g => { const c = cyl(g, .19, .19, .42, DARK, 0, 0, 0); c.rotation.x = Math.PI / 2; }; const link = (g, l) => { const c = cyl(g, .125, .14, l, WHITE, l / 2, 0, 0); c.rotation.z = -Math.PI / 2; };
const s1 = group(0, SH, 0, 0, yaw); joint(s1); link(s1, L1); const s2 = group(L1, 0, 0, 0, s1); joint(s2); link(s2, L2); const s3 = group(L2, 0, 0, 0, s2); joint(s3); const w = cyl(s3, .09, .09, .26, MID, .18, 0, 0); w.rotation.z = Math.PI / 2; const grip = group(0, 0, 0, 0, s3), hand = box(grip, .08, .14, .62, DARK, .33, 0, 0, .02); for (const z of [-.26, .26]) box(grip, .14, .09, .05, INK, .42, 0, z, .01);
function reach(x, y, z) { const dx = x - B[0], dz = z - B[1], r = Math.hypot(dx, dz), h = y + TOOL - TOP - SH, d = Math.min(Math.hypot(r, h), L1 + L2 - .01), a = Math.atan2(h, r) + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), b = Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)) - Math.PI; yaw.rotation.y = -Math.atan2(dz, dx); s1.rotation.z = a; s2.rotation.z = b; s3.rotation.z = -a - b - Math.PI / 2; grip.rotation.x = yaw.rotation.y; /* keeps the module square to the trays */ }
const LOW = TOP + .16, UP = TOP + 1.05, SCAN = TOP + .72;
let wantBad = false, isBad = false, step = 0, st = 0;
const at = (p, y) => [p[0], y, p[1]], path = () => { const o = isBad ? BAD : OUT; return [[at(EYE, UP), 1, 0], [at(IN, UP), 1.2, 0], [at(IN, LOW), .7, 0], [at(IN, UP), .7, 1], [at(EYE, SCAN), 1.4, 1], [at(EYE, SCAN), 1.5, 1], [at(o, UP), 1.5, 1], [at(o, LOW), .7, 1], [at(o, UP), .7, 2]]; };
const polar = p => [Math.atan2(p[2] - B[1], p[0] - B[0]), Math.hypot(p[0] - B[0], p[2] - B[1]), p[1]];
function robot(dt) {
  st += dt; let P = path(); if (st >= P[step][1]) { st = 0; step = (step + 1) % 9; if (step == 1) { isBad = wantBad; wantBad = false; scar.visible = isBad; } if (step == 6) say(isBad ? 'Result: defect. Sent to the red reject tray.' : 'Result: pass.'); P = path(); }
  // move in polar space so the arm swings around its base instead of through it
  const k = ease(Math.min(st / P[step][1], 1)), a = polar(P[(step + 8) % 9][0]), b = polar(P[step][0]); let da = b[0] - a[0]; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; const an = a[0] + da * k, r = lerp(a[1], b[1], k), x = B[0] + Math.cos(an) * r, z = B[1] + Math.sin(an) * r, y = lerp(a[2], b[2], k);
  reach(x, y, z); const held = P[step][2], o = isBad ? BAD : OUT; if (held == 1) { part.position.set(x, y - .02, z); } else if (held == 2) part.position.set(o[0], LOW - .02, o[1]); else { part.position.set(IN[0], LOW - .02, IN[1]); }
  const scan = step == 5; beam.material.opacity = scan ? .28 : 0; ring.material.emissiveIntensity = scan ? 2.5 : .3; const done = step > 5; okL.material.emissiveIntensity = done && !isBad ? 1.6 : .08; noL.material.emissiveIntensity = done && isBad ? 1.8 : .08;
}
function say(t) { const v = $('verdict'); if (v) v.textContent = t; }

// ---------- me ----------
const me = group(0, 0, 0, 'about'), SKIN = '#a9785a', HOOD = '#4b4e54', JEAN = '#2b3038';
const body = group(0, 0, 0, 0, me); const torso = add(body, new T.CapsuleGeometry(.3, .42, 8, 24), mat(HOOD, .95), 0, 1.02, 0); torso.scale.z = .82;
const hd = group(0, 1.86, 0, 0, body); const sk = ball(hd, .42, SKIN, 0, 0, 0); sk.scale.set(1, .96, .94); ball(hd, .43, mat('#1c1b1c', .95), 0, .07, -.07); for (let i = 0; i < 9; i++) { const a = -1 + i * .25; ball(hd, .13, mat('#1c1b1c', .95), Math.sin(a) * .33, .33 + (i % 2) * .05 - Math.abs(a) * .06, Math.cos(a) * .27 - .02); } for (const x of [-.14, .14]) ball(hd, .036, INK, x, -.04, .375); for (const x of [-.42, .42]) ball(hd, .08, SKIN, x, -.04, 0);
const limb = (x, y, m, r, l) => { const g = group(x, y, 0, 0, body); add(g, new T.CapsuleGeometry(r, l, 6, 14), mat(m, .95), 0, -l / 2 - r * .4, 0); return g; };
const aL = limb(-.34, 1.32, HOOD, .1, .42), aR = limb(.34, 1.32, HOOD, .1, .42), lL = limb(-.15, .68, JEAN, .125, .38), lR = limb(.15, .68, JEAN, .125, .38); for (const a of [aL, aR]) ball(a, .1, SKIN, 0, -.56, 0); for (const l of [lL, lR]) box(l, .22, .14, .34, WHITE, 0, -.6, .05, .06);
const mug = cyl(aR, .08, .07, .16, WHITE, 0, -.62, .1), book = group(0, 0, 0, 0, body); for (const s of [-1, 1]) { const p = box(book, .3, .04, .4, s > 0 ? WHITE : LIGHT, s * .14, 0, 0, .01); p.rotation.z = s * .3; }
const quilt = box(scene, 1.5, .34, 2.2, '#6f7176', -5.92, 1.1, 3.35, .16);
let pose = 'desk';
const POSES = {
  sleep() { me.position.set(-5.95, 1.1, 3.4); body.rotation.set(-Math.PI / 2, 0, 0); me.rotation.y = 0; body.position.set(0, 0, 0); me.position.z = 3.45; },
  coffee() { me.position.set(-.4, 0, -3.1); me.rotation.y = .5; aR.rotation.x = -1.5; mug.visible = true; },
  cell() { me.position.set(.55, 0, 2.9); me.rotation.y = 1.9; aR.rotation.x = -.5; },
  desk() { me.position.set(2.8, .42, -2.85); me.rotation.y = Math.PI; lL.rotation.x = lR.rotation.x = -1.45; aL.rotation.x = aR.rotation.x = -1.2; },
  read() { me.position.set(-5.75, .35, 3.4); me.rotation.y = Math.PI / 2; lL.rotation.x = lR.rotation.x = -1.45; aL.rotation.x = aR.rotation.x = -1.1; book.visible = true; book.position.set(0, 1.1, .6); book.rotation.x = .7; hd.rotation.x = .3; },
};
const WORDS = { sleep: 'Asleep. The robot takes the night shift.', coffee: 'Coffee by the window.', cell: 'Watching the inspection cell.', desk: 'At the desk, writing Python.', read: 'Reading before bed.' };
function setPose(p) { pose = p; for (const l of [aL, aR, lL, lR, hd, body]) l.rotation.set(0, 0, 0); body.position.set(0, 0, 0); mug.visible = book.visible = false; quilt.visible = p == 'sleep'; blanket.visible = p != 'sleep'; POSES[p](); $('doing').textContent = WORDS[p]; }

// ---------- light and time of day ----------
const hemi = new T.HemisphereLight('#fff', '#b9b4ac', 1), sun = new T.DirectionalLight('#fff', 1), deskL = new T.PointLight('#bcd3ff', 0, 6, 1.6), cellL = new T.PointLight('#fff2dc', 0, 8, 1.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4; deskL.position.set(3.2, 2.6, -3.2); cellL.position.set(3.7, 4.4, 2.4); scene.add(hemi, sun, sun.target, deskL, cellL);
const KEY = { // background, sky, sun colour, sun power, ambient, lamp, sun position
  day: ['#ececeb', '#cfe0ea', '#fff8ee', 2.6, 1.75, 0, [9, 15, 7]], evening: ['#c9beb4', '#e8a878', '#ffc592', 1.7, 1.05, 16, [13, 8, 4]], night: ['#17191e', '#1b2740', '#8fa6d6', .55, .5, 26, [6, 15, 9]] };
const cur = { n: null }, tmp = new T.Color(); let goal = KEY.day, lampOn = true, choice = 'now';
const parts = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return +p.hour + p.minute / 60; };
const SHOW = { day: 13, evening: 18, night: 23.5 };
function tick() {
  const h = choice == 'now' ? parts() : SHOW[choice], ph = h >= 8 && h < 17 ? 'day' : h >= 17 && h < 20 || h >= 6 && h < 8 ? 'evening' : 'night'; goal = KEY[ph];
  setPose(h < 7 ? 'sleep' : h < 9 ? 'coffee' : h < 17 ? 'cell' : h < 22 ? 'desk' : 'read');
  $('now').textContent = choice == 'now' ? new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' }) + ' in California' : { day: 'Daytime', evening: 'Evening', night: 'Night' }[choice];
  document.body.classList.toggle('dark', ph == 'night');
}
function light(k) {
  if (!cur.n) { cur.n = 1; cur.bg = new T.Color(goal[0]); cur.p = goal.slice(3, 6); cur.pos = goal[6].slice(); skyM.color.set(goal[1]); sun.color.set(goal[2]); }
  cur.bg.lerp(tmp.set(goal[0]), k); skyM.color.lerp(tmp.set(goal[1]), k); sun.color.lerp(tmp.set(goal[2]), k); for (let i = 0; i < 3; i++) { cur.p[i] = lerp(cur.p[i], goal[3 + i], k); cur.pos[i] = lerp(cur.pos[i], goal[6][i], k); }
  renderer.setClearColor(cur.bg); document.body.style.background = '#' + cur.bg.getHexString(); sun.intensity = cur.p[0]; hemi.intensity = cur.p[1]; sun.position.set(...cur.pos);
  const l = lampOn ? cur.p[2] : 0; lampL.intensity = l; shade.material.emissiveIntensity = l / 22; deskL.intensity = cur.p[2] * .5; cellL.intensity = cur.p[2] * .8;
}
for (const [id, t] of [['now', 'Now'], ['day', 'Day'], ['evening', 'Evening'], ['night', 'Night']]) { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', id == choice); b.onclick = () => { choice = id; for (const o of $('times').children) o.setAttribute('aria-pressed', o == b); lampOn = true; tick(); }; $('times').append(b); }

// ---------- camera ----------
const HOME = { t: [0, 1.5, 0], z: 1 }, FOCUS = { cell: [3.7, 1.9, 1.7, 2.3], bench: [-6.2, 2.4, -1.35, 2.7], rack: [-6.2, 1.9, -4.1, 2.9], desk: [3.3, 2, -3.7, 2.5], shelf: [-3.55, 2.1, -4.6, 2.7], scooter: [-1.3, 1, 3.5, 3], about: [3.5, 3.4, -4.9, 2.7] };
const ANCHOR = { cell: [3.7, 4.2, 2], bench: [-6.97, 4.5, -1.35], rack: [-6.2, 3.9, -4.1], desk: [1.3, 3, -4.6], shelf: [-3.2, 4.65, -4.6], scooter: [-1.3, 2.75, 3.5], about: [3.5, 5, -5] };
let az = 0, azT = 0, tilt = 0, tiltT = 0, open = null, W, H, fit = 10, off = [0, 0], small = false; const look = new T.Vector3(...HOME.t), lookT = look.clone(); let zoom = 1, zoomT = 1;
const corners = [[-7.2, 0, -5.2], [-7.2, 4.8, -5.2], [7.2, 0, -5.2], [7.2, 4.8, -5.2], [-7.2, 0, 5.2], [-7.2, 4.8, 5.2], [7.2, 0, 5.2]].map(p => new T.Vector3(...p)), v = new T.Vector3();
function aim() { const a = Math.PI / 4 + az, e = .56 + tilt; cam.position.set(look.x + Math.sin(a) * Math.cos(e) * 40, look.y + Math.sin(e) * 40, look.z + Math.cos(a) * Math.cos(e) * 40); cam.lookAt(look); const h = fit / zoom, w = h * W / H; cam.left = -w; cam.right = w; cam.top = h; cam.bottom = -h; cam.setViewOffset(W, H, off[0], off[1], W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
let offT = [0, 0];
function size() {
  W = innerWidth; H = innerHeight; small = W <= 760; renderer.setSize(W, H, false);
  const s = [az, tilt, zoom, look.clone()]; az = tilt = 0; zoom = 1; look.set(...HOME.t); off = [0, 0]; fit = 10; aim(); let mx = 0, my = 0; for (const c of corners) { v.copy(c).project(cam); mx = Math.max(mx, Math.abs(v.x)); my = Math.max(my, Math.abs(v.y)); }
  fit = 10 * Math.max(mx / (small ? .97 : .94), my / (small ? .6 : .9)); [az, tilt, zoom] = s; look.copy(s[3]); place(); off = offT.slice(); tags.forEach(t => t.w = t.b.offsetWidth);
}
function place() { const f = open && FOCUS[open]; lookT.set(...(f || HOME.t)); zoomT = f ? f[3] * (small ? 1.15 : 1) : 1; offT = small ? [0, f ? H * .24 : H * .06] : [f ? Math.min(200, W * .16) : 0, 0]; }

const tags = ITEMS.map(d => { const b = document.createElement('button'); b.textContent = d.tag; b.onclick = () => show(d.id, b); $('tags').append(b); return { b, p: new T.Vector3(...ANCHOR[d.id]) }; });
let from = null;
function show(id, el) {
  const d = ITEMS.find(i => i.id == id); open = id; from = el || null; if (id != 'about' && id != 'cell') azT = 0;
  $('panel').innerHTML = `<button id="x" aria-label="Close">×</button><h2 id="pt">${d.title}</h2><p class="sub">${d.sub}</p>${d.body}<div class="go">${d.links.map(l => `<a href="${l[1]}">${l[0]}</a>`).join('')}</div>`;
  $('panel').hidden = false; $('panel').scrollTop = 0; $('panel').focus({ preventScroll: true }); document.body.classList.add('away'); $('x').onclick = hide;
  if (id == 'cell') $('bad').onclick = () => { wantBad = true; say(still ? '' : 'A bad module is next in line.'); if (still) { isBad = true; scar.visible = true; step = 8; st = .69; robot(0); say('Result: defect. Sent to the red reject tray.'); draw(); } };
  place(); if (still) jump();
}
function hide() { open = null; $('panel').hidden = true; document.body.classList.remove('away'); place(); from?.focus(); if (still) jump(); }
addEventListener('keydown', e => { if (e.key == 'Escape' && open) hide(); });

// ---------- pointer ----------
const ray = new T.Raycaster(), pt = new T.Vector2(), cv = $('scene'); let down = null;
const pick = e => { pt.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(pt, cam); let o = ray.intersectObjects(scene.children, true)[0]?.object; while (o && !o.userData.id) o = o.parent; return o?.userData.id; };
cv.onpointerdown = e => { down = [e.clientX, e.clientY, azT, tiltT, 0]; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => { if (!down) { if (e.pointerType == 'mouse') cv.classList.toggle('hit', !!pick(e)); return; } const dx = e.clientX - down[0], dy = e.clientY - down[1]; if (Math.hypot(dx, dy) > 6) { down[4] = 1; cv.classList.add('drag'); } if (down[4]) { azT = clamp(down[2] - dx * .004, -.6, .6); tiltT = clamp(down[3] + dy * .003, -.2, .4); if (still) jump(); } };
cv.onpointerup = e => { const d = down; down = null; cv.classList.remove('drag'); if (!d || d[4]) return; const id = pick(e); if (id == 'lamp') { lampOn = !lampOn; if (still) jump(); } else if (id) show(id); else if (open) hide(); };
cv.onpointercancel = () => { down = null; cv.classList.remove('drag'); };

// ---------- loop ----------
function draw() {
  aim(); renderer.render(scene, cam); if (small || open) return;
  const boxes = tags.map(t => { v.copy(t.p).project(cam); return { t, x: clamp((v.x + 1) / 2 * W - t.w / 2, 8, W - t.w - 8), y: clamp((1 - v.y) / 2 * H - 16, 8, H - 40) }; }).sort((a, b) => b.y - a.y);
  boxes.forEach((b, i) => { for (let j = 0; j < i; j++) { const o = boxes[j]; if (Math.abs(b.y - o.y) < 38 && b.x < o.x + o.t.w + 8 && o.x < b.x + b.t.w + 8) { b.y = o.y - 38; j = -1; } } b.t.b.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)`; });
}
function jump() { az = azT; tilt = tiltT; zoom = zoomT; look.copy(lookT); off = offT.slice(); light(1); draw(); }
tick(); size(); light(1); robot(0); document.fonts?.ready.then(() => { wb.go(0); size(); if (still) jump(); });
addEventListener('resize', () => { size(); if (still) jump(); });
setInterval(() => { tick(); if (still) jump(); }, 20000);
if (still) { step = 5; st = .7; robot(0); jump(); $('times').addEventListener('click', jump); return; }
let last = 0, slow = 0, avg = 16, frames = 0; renderer.shadowMap.autoUpdate = false;
renderer.setAnimationLoop(n => {
  const dt = Math.min((n - last) / 1000, .05), t = n / 1000; avg = lerp(avg, Math.min(n - last, 100), .03); last = n;
  renderer.shadowMap.needsUpdate = ++frames % 2 == 0; // shadows at half rate
  if (frames % 90 == 0 && avg > 22 && renderer.getPixelRatio() > 1) renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - .5)); // slower machine: draw fewer pixels
  const k = 1 - Math.exp(-dt * 5);
  az = lerp(az, azT, k); tilt = lerp(tilt, tiltT, k); zoom = lerp(zoom, zoomT, k); look.lerp(lookT, k); off[0] = lerp(off[0], offT[0], k); off[1] = lerp(off[1], offT[1], k); light(1 - Math.exp(-dt * 3)); robot(dt);
  if (t - slow > .06) { slow = t; scope.go(t); code.go(t * 1.2); leds.forEach((l, i) => l.material.emissiveIntensity = i % 4 ? (Math.sin(t * (2 + i % 7) + i * 9) > -.2 ? 1.3 : .1) : .8); }
  if (pose == 'desk') { aL.rotation.x = -1.2 + Math.sin(t * 9) * .05; aR.rotation.x = -1.2 + Math.cos(t * 11) * .05; } else if (pose == 'coffee') aR.rotation.x = -1.5 - Math.max(0, Math.sin(t * .8)) * .5; else if (pose == 'cell') hd.rotation.y = Math.sin(t * .6) * .3;
  torso.scale.x = 1 + Math.sin(t * 1.6) * .012; draw();
});
}
