import { picture, engine, quad, grid, lathe, disc, place } from './engine.js?v=23';

/* ---------- small maths ---------- */
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const C = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const rng = (s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), ((s ^ s >>> 14) >>> 0) / 4294967296)))(20);
class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } copy(o) { this.x = o.x; this.y = o.y; this.z = o.z; return this; } crossVectors(a, b) { const x = a.y * b.z - a.z * b.y, y = a.z * b.x - a.x * b.z, z = a.x * b.y - a.y * b.x; this.x = x; this.y = y; this.z = z; return this; }
  normalize() { return this.multiplyScalar(1 / (Math.hypot(this.x, this.y, this.z) || 1)); } multiplyScalar(k) { this.x *= k; this.y *= k; this.z *= k; return this; } addScaledVector(o, k) { this.x += o.x * k; this.y += o.y * k; this.z += o.z * k; return this; } distanceTo(o) { return Math.hypot(this.x - o.x, this.y - o.y, this.z - o.z); } }
const spline = p => { const n = p.length - 1, at = i => p[clamp(i, 0, n)], point = u => { const f = clamp(u) * n, i = Math.min(n - 1, f | 0), t = f - i, h = k => { const a = at(i - 1)[k], b = at(i)[k], c = at(i + 1)[k], d = at(i + 2)[k]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }; return new V3(h('x'), h('y'), h('z')); };
  return { point, tangent: u => { const a = point(u - .0008), b = point(u + .0008); return new V3(b.x - a.x, b.y - a.y, b.z - a.z).normalize(); } }; };
// Monotone cubic through keyframes: no overshoot, no kinks while scrolling
function track(keys) {
  const n = keys.length, m = [], d = []; for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return p => { if (p <= keys[0][0]) return keys[0][1]; if (p >= keys[n - 1][0]) return keys[n - 1][1]; let i = 0; while (p > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0], t = (p - keys[i][0]) / h, a = t * t * t, b = t * t; return (2 * a - 3 * b + 1) * keys[i][1] + (a - 2 * b + t) * h * m[i] + (3 * b - 2 * a) * keys[i + 1][1] + (a - b) * h * m[i + 1]; };
}
const colours = keys => { const t = [0, 1, 2].map(k => track(keys.map(([p, h]) => [p, C(h)[k]]))); return (p, v) => { v[0] = t[0](p); v[1] = t[1](p); v[2] = t[2](p); }; };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = s => document.querySelector(s);

/* ---------- the scroll score, in screens ---------- */
const STORY = 8, FIRST = 9, STAY = 1.75, HOLD = .95, rooms = [...document.querySelectorAll('.chamber')], LOOKS = document.querySelectorAll('.rail>div').length, DRESS = rooms.findIndex(n => n.id === 'dress'), LAST = FIRST + DRESS * STAY, LAKE = FIRST + (rooms.length - 1) * STAY, WALK = 3.7, CALM = LAKE + 2.5, END = LAKE + 4.1; // LAST: the wardrobe, LAKE: the final room, which opens onto the water. // WALK: extra scroll in which the wardrobe slides past

/* ---------- shaders shared by everything ---------- */
const U = { uT: 0, uMirror: 0, uFog: [0, 0, 0], uAmb: [0, 0, 0], uFire: 0, uCam: [0, 0, 0], uAll: 0, uWind: 0, uFogK: .0001, uTop: [0, 0, 0], uMid: [0, 0, 0], uLow: [0, 0, 0], uSun: 0, uNight: 0, uF: [0, 0, 0], uR: [0, 0, 0], uUp: [0, 0, 0], projectionMatrix: new Float32Array(16), viewMatrix: new Float32Array(16) };
const VS = `uniform float uT,uMirror,uAll,uWind;uniform vec3 uCam;varying vec3 vW;varying vec2 vUv;
vec4 place(vec3 w){vW=w;if(uMirror>.5)w.y=-w.y;return projectionMatrix*viewMatrix*vec4(w,1.);}
vec3 face(vec3 c,vec2 q){vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);if(uMirror>.5){r.y=-r.y;u.y=-u.y;}return c+r*q.x+u*q.y;}
`;
const FS = `uniform float uT,uMirror,uFire,uFogK,uAll,uNight;uniform vec3 uFog,uAmb,uCam;varying vec3 vW;varying vec2 vUv;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.5+noise(p*2.1+7.)*.27+noise(p*4.3+3.)*.15+noise(p*8.7)*.08;}
vec3 fog(vec3 c){vec3 d=vW-uCam;return mix(uFog,c,exp(-dot(d,d)*uFogK));}
vec3 lit(vec3 c,float k){if(uMirror>.5&&vW.y<-.02)discard;vec3 d=vW-vec3(0,2.4,0);float f=k*uFire*(.92+.08*sin(uT*9.)*sin(uT*5.3))/(1.+dot(d,d)*.045);return fog(c*uAmb+c*vec3(1.1,.62,.3)*f*.85);}
vec3 lit(vec3 c){return lit(c,1.);}
`;
const plain = `void main(){vUv=uv;gl_Position=place((modelMatrix*vec4(position,1.)).xyz);}`, ZS = [66, 58, 50];

const canvas = $('#scene'), E = engine(canvas), now = { p: 0, open: 0, silk: 0, z: 80, over: 0, finial: 1, kund: 1 }; // what the current frame shows
let paint = null;
if (E) {
const { program, texture, target } = E, T = (n, repeat) => texture(`img/${n}.webp`, repeat), items = [], add = (geo, vs, fs, own, o = {}) => { const it = { geo, prog: typeof vs === 'string' ? program(VS + vs, FS + fs) : vs, own, model: place(), ...o }; items.push(it); return it; };
const inst = (geo, attrs, count) => ({ ...geo, count, inst: Object.fromEntries(Object.entries(attrs).map(([k, v]) => [k, [v.length / count, new Float32Array(v)]])) });
const mirror = target(), beyond = () => now.open > .001, real = m => !m;

// first in the queue: what the opening frame needs
const texBay = [T('bay0', true)], texMg = T('marigold'), texCurtain = T('curtain'), opening = [texBay[0], texMg, texCurtain];
const later = Promise.all(opening.map(t => t.wait)); later.then(() => { });
const tex = (n, repeat) => { const t = { done: false }; t.wait = later.then(() => { const r = T(n, repeat); return r.wait.then(() => { t.id = r.id; t.done = true; }); }); return t; };
texBay.push(tex('bay1', true), tex('bay2', true)); const texFloor = tex('floor'), texScreen = tex('screen'); const texTown = tex('skyline', true);

/* ---------- haveli arches and the curtain ---------- */
const archP = program(VS + plain, FS + `uniform sampler2D uMap;uniform float uK;void main(){vec4 t=texture(uMap,vec2(vUv.x*5.,vUv.y),-.6);if(t.a<.5)discard;vec3 c=mix(t.rgb,vec3(.34,.05,.09),uK);c*=1.-.35*smoothstep(.12,0.,vUv.y);gl_FragColor=vec4(lit(c),1.);}`);
ZS.forEach((z, i) => { for (let k = 0; k < 3; k++) add(quad(50, 14), archP, null, { uMap: texBay[i], uK: k ? .5 + k * .12 : 0 }, { model: place(0, 7, z - k * .3), show: m => now.p < .4 && now.z > z - .5 && (i === 0 || beyond()) && !(m && k) }); });
add(inst(grid(26, 16), { iK: [-20, -10, 0, 10, 20].flatMap(x => [x, -1, x, 1]) }, 10), `attribute vec2 iK;uniform float uOpen;varying float vF;void main(){float u=position.x+.5,v=position.y+.5;vUv=vec2(u,v);float o=uOpen,lag=smoothstep(1.05,.35,v);float e=3.55*clamp(o*1.25-(1.-lag)*.25*(1.-o),0.,1.);e+=sin(v*3.14)*.5*sin(o*3.14);
float a=u*mix(30.,26.,o)+sin(v*5.+iK.x)*.35;vF=sin(a);float w=max(3.75-e,.12);vec3 p=vec3(iK.x+iK.y*(e+u*w+sin(uT*.7+v*4.+iK.y)*.025*(1.-v)),v*10.1,65.1+vF*(.08+.10*o)+sin(uT*.6+u*3.)*.05*(1.-v));gl_Position=place(p);}`,
  `uniform sampler2D uMap;varying float vF;void main(){vec3 c=texture2D(uMap,vUv).rgb;c*=.90+.17*vF+.05*sin(vUv.y*9.);c+=vec3(.12,.04,.03)*pow(max(vF,0.),5.);c*=mix(.62,1.,smoothstep(1.,.72,vUv.y));gl_FragColor=vec4(lit(c),1.);}`, { uMap: texCurtain, uOpen: 0 }, { show: () => now.p < .3 && now.z > 64, tag: 'curtain' });
const curtain = items[items.length - 1].own;

/* ---------- flowers ---------- */
function petals(rings, ns = 2, nt = 5) { // one flower; the shader decides how far it has opened
  const P = [], uv = [], A = [], ix = []; let v = 0;
  rings.forEach(([n, len, wid, layer, off]) => { for (let i = 0; i < n; i++) { for (let t = 0; t <= nt; t++) for (let s = 0; s <= ns; s++) { P.push(s / ns * 2 - 1, t / nt, 0); uv.push(s / ns, t / nt); A.push((i + off) / n * TAU, len, wid, layer); }
    for (let t = 0; t < nt; t++) for (let s = 0; s < ns; s++) { const a = v + t * (ns + 1) + s; ix.push(a, a + 1, a + ns + 1, a + 1, a + ns + 2, a + ns + 1); } v += (nt + 1) * (ns + 1); } });
  return { index: ix, attr: { position: [3, P], uv: [2, uv], aP: [4, A] } };
}
const PETAL = `attribute vec4 aP;varying float vL,vS;
vec3 petal(float a0,float k,float len,float wid,float base,float cup){float t=position.y,s=position.x;k=abs(k)<.01?.01:k;
float e=a0+k*t;vec2 c=vec2((cos(a0)-cos(e))/k,(sin(e)-sin(a0))/k)*len;
float w=wid*pow(sin(3.14159*pow(t*.93+.07,.72)),.8)*(1.-.0*t);
c+=vec2(-cos(e),sin(e))*cup*s*s*w;c.x+=base;float y=s*w;float cs=cos(aP.x),sn=sin(aP.x);vL=aP.w;vS=s;return vec3(c.x*cs-y*sn,c.y,c.x*sn+y*cs);}`;
const PETALCOL = `varying float vL,vS;vec3 paint(vec3 pale,vec3 tip,vec3 gold){float t=vUv.y;vec3 c=mix(pale,tip,smoothstep(.12,1.,t+abs(vS)*.12));
float v=abs(fract(vS*3.5*(1.1-t*.35)+.5)-.5);c=mix(c,tip*.8,(1.-smoothstep(.03,.1,v))*.4*smoothstep(.1,.5,t));
c*=mix(vec3(.98,.74,.58),vec3(1.),smoothstep(0.,.4,t));c*=1.-.03*vL;float e=max(abs(vS),smoothstep(.93,1.,t));float w=fwidth(e)*1.2+.035;return mix(c,gold,smoothstep(1.-w*1.6,1.-w*.6,e)*.85);}`;


// The lake is planted as a mandala. From the water it only looks like a garden.
const L = { o: [], s: [], c: [] }, pads = { o: [], s: [] }, lamps = { o: [], s: [] }, buds = { o: [], s: [], c: [] };
const ring = (n, r, f, off = 0) => { for (let i = 0; i < n; i++) { const a = (i + off) / n * TAU; f(Math.cos(a) * r, Math.sin(a) * r, a, i); } };
const PINK = [.0], free = (x, z, r) => !(z > 7 && Math.abs(x) < 2.05 + r), flower = (x, z, s, c) => { if (!free(x, z, s * 1.02)) return; L.o.push(x, 0, z); L.s.push(s, rng() * TAU); L.c.push(c); }, pad = (x, z, s, a) => { if (!free(x, z, s)) return; pads.o.push(x, .02 + rng() * .05, z); pads.s.push(s, a); };
const lamp = (x, z, s) => { if (!free(x, z, s * .3)) return; lamps.o.push(x, .04, z); lamps.s.push(s, rng() * 9); }, bud = (x, z, s, c) => { if (!free(x, z, s * .5)) return; buds.o.push(x, s * .32, z); buds.s.push(s); buds.c.push(c); };
ring(96, 7.5, (x, z, a, i) => bud(x, z, .62, i % 2));
ring(16, 9.9, (x, z, a) => { flower(x, z, 1.35, 0); pad(x * 1.09, z * 1.09, 1.25, a); }, .5);
ring(16, 10.2, (x, z) => lamp(x, z, 1));
ring(32, 12.6, (x, z, a, i) => { i % 2 ? flower(x, z, 1, 1) : lamp(x, z, 1.1); pad(x * 1.05, z * 1.05, .95, a + 1); }, .5);
ring(120, 14.5, (x, z, a, i) => bud(x, z, .7, i % 3 ? 0 : 1));
ring(24, 17, (x, z, a) => { flower(x, z, 1.75, 0); pad(x * 1.08, z * 1.08, 1.6, a); }, .5);
ring(48, 19.6, (x, z) => lamp(x, z, 1.15), .5);
ring(32, 21.6, (x, z, a) => { flower(x, z, 1.4, 1); pad(x * 1.05, z * 1.05, 1.4, a); }, .5);
ring(160, 23.6, (x, z, a, i) => bud(x, z, .75, i % 2));
ring(32, 26.5, (x, z, a) => { flower(x, z, 1.9, 0); pad(x * 1.06, z * 1.06, 1.8, a); }, .5);
ring(48, 30, (x, z, a, i) => { i % 2 ? lamp(x, z, 1.3) : flower(x, z, 1.3, 1); }, .5);
ring(32, 34, (x, z, a) => { flower(x, z, 1.8, 0); pad(x * 1.05, z * 1.05, 1.9, a); }, .5);
ring(64, 38, (x, z, a, i) => { i % 3 ? lamp(x, z, 1.3) : flower(x, z, 1.6, 1); }, .5);
const taken = []; for (let i = 0; i < 400 && taken.length < 40; i++) { // loose flowers on the way in: each keeps its distance from the walls and from the others
  const k = i % 2 ? 1 : -1, z = 41 + rng() * 34, lit_ = rng() < .5, s = lit_ ? 1 : .9 + rng() * .45, r = lit_ ? .55 : s * 1.55, x = k * (2.1 + r + rng() * 5.2);
  if (ZS.some(w => z > w - r - 1.1 && z < w + r + .5) || taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + r)) continue; taken.push([x, z, r]);
  if (lit_) lamp(x, z, 1); else { flower(x, z, s, i % 3 ? 0 : 1); pad(x + k * .5, z + .3, s * 1.05, rng() * 6); } }
const LOTUSV = PETAL + `attribute vec3 iO;attribute vec2 iS;attribute float iC;varying float vC;varying float vB;
void main(){vUv=uv;vC=iC;float d=distance(uCam.xz,iO.xz);float b=max(uAll,smoothstep(19.,7.,d+sin(iS.y*7.)*2.5));vB=b;float l=aP.w;
vec3 p=petal(mix(.42,1.32-l*.3,b),mix(-.95,-.42+l*.0,b),aP.y,aP.z,.07,.55);float c=cos(iS.y),s=sin(iS.y);p.xz=mat2(c,s,-s,c)*p.xz;p*=iS.x;
p.y+=.1+sin(uT*.9+iS.y*3.)*.035;p.xz+=p.y*vec2(sin(uT*.7+iS.y),cos(uT*.6+iS.y))*.03;gl_Position=place(p+iO);}`, LOTUSF = PETALCOL + `varying float vC,vB;void main(){vec3 c=paint(mix(vec3(1.,.86,.82),vec3(1.,.96,.88),vC),mix(vec3(.90,.28,.46),vec3(.98,.72,.70),vC),vec3(.97,.74,.36));gl_FragColor=vec4(lit(c),1.);}`;
const nL = L.s.length / 2, half_ = f => { const o = { iO: [], iS: [], iC: [] }; for (let i = 0; i < nL; i++) if (f(L.o[i * 3 + 2])) { o.iO.push(...L.o.slice(i * 3, i * 3 + 3)); o.iS.push(L.s[i * 2], L.s[i * 2 + 1]); o.iC.push(L.c[i]); } return o; };
const lotusP = program(VS + LOTUSV, FS + LOTUSF);
for (const [f, show] of [[z => z > 65, () => now.p < .25], [z => z <= 65, beyond]]) { const iF = half_(f), nF = iF.iC.length; if (nF) add(inst(petals([[8, 1.15, .4, 0, 0], [8, 1.05, .38, 1, .5], [7, .82, .3, 2, .2], [5, .6, .22, 3, .4]]), iF, nF), lotusP, null, {}, { show, low: inst(petals([[8, 1.15, .46, 0, 0], [7, .95, .42, 1, .5]], 2, 3), iF, nF) }); }
add(inst(lathe([[0, .13], [.2, .13], [.1, -.13]], 9), { iO: L.o, iS: L.s }, nL), `attribute vec3 iO;attribute vec2 iS;void main(){vUv=position.xz*5.;gl_Position=place(position*iS.x+iO+vec3(0,.26*iS.x,0));}`, `void main(){float r=length(vUv);float a=atan(vUv.y,vUv.x);vec2 q=vec2(fract(a/6.283*8.)-.5,(r-.62)*3.);float s=1.-smoothstep(.2,.3,length(q));gl_FragColor=vec4(lit(mix(vec3(.98,.76,.28),vec3(.55,.2,.1),s)),1.);}`, {}, { show: m => !m && now.p > .3 });
add(inst(disc(1, 26), { iO: pads.o, iS: pads.s }, pads.s.length / 2), `attribute vec3 iO;attribute vec2 iS;varying vec2 vQ;void main(){vUv=uv;vQ=position.xz;float c=cos(iS.y),s=sin(iS.y);vec3 p=position;p.y+=dot(p.xz,p.xz)*.05;p.xz=mat2(c,s,-s,c)*p.xz;gl_Position=place(p*iS.x+iO);}`, `varying vec2 vQ;void main(){float r=length(vQ),a=atan(vQ.y,vQ.x);if(abs(a)<.17*r)discard;float v=abs(fract(a/6.283*16.)-.5)*r;vec3 c=mix(vec3(.10,.36,.29),vec3(.25,.52,.34),r*.8);c=mix(c,vec3(.74,.70,.36),(1.-smoothstep(.012,.035,v))*.55*smoothstep(1.,.5,r));c=mix(c,vec3(.93,.70,.34),smoothstep(.93,.96,r)*.8);gl_FragColor=vec4(lit(c),1.);}`, {}, { show: real });
const strands = { a: [], d: [], c: [] }, hang = (x, y, z, drop, c, s, part) => { strands.a.push(x, y, z); strands.d.push(drop, s, part); strands.c.push(c); };
for (const [i, z] of ZS.entries()) for (const cx of [-10, 0, 10]) {
  const top = y => y; // garlands follow the curve of each arch
  for (let k = -12; k <= 12; k++) { const x = k / 12 * 3.02, u = Math.abs(k) / 12, y = 9.12 - 3.1 * u ** 2.3; if (i && u < .7) continue; const len = i ? 1 + 3.4 * (u - .7) / .3 : .3 + 5.4 * u ** 9 + (k % 2 ? .25 : 0); const n = Math.round(len / .27); for (let j = 0; j < n; j++) hang(cx + x, y, z + .3, j * .27 + .1, (k + 12) % 4 === 2 ? 2 : j > n - 2 ? 1 : (k + i) % 2 ? 0 : 1, .33, 1); }
  for (let k = 0; k < 4; k++) for (let j = 0; j <= 15; j++) { const t = j / 15; hang(cx - 5 + 2.5 * (k + t), 11.9 - Math.sin(t * Math.PI) * 1.05, z + .35, 0, j % 5 === 0 ? 1 : 0, .4, 0); }
}
for (let k = 0; k < 8; k++) { const a0 = (k + .5) / 8 * TAU, a1 = (k + 1.5) / 8 * TAU; for (let j = 0; j <= 14; j++) { const t = j / 14; hang(4.95 * ((1 - t) * Math.cos(a0) + t * Math.cos(a1)), 5.35 - Math.sin(t * Math.PI) * .6, 4.95 * ((1 - t) * Math.sin(a0) + t * Math.sin(a1)), 0, j % 7 ? 0 : 1, .34, 0); } for (let j = 0; j < 9; j++) hang(5.02 * Math.cos(a0), 5.3, 5.02 * Math.sin(a0), j * .28, j % 3 ? 0 : 1, .32, 0); }

const HUE = `vec3 hue(float c){return c<.5?vec3(1.02,.60,.10):c<1.5?vec3(.98,.36,.08):vec3(1.,.93,.80);}`, mfs = `uniform sampler2D uMap;varying float vC;HUEvoid main(){vec4 t=texture2D(uMap,vUv);if(t.a<.5)discard;vec3 c=hue(vC)*mix(vec3(.55,.42,.45),vec3(1.15),t.r);gl_FragColor=vec4(lit(c),1.);}`.replace('HUE', HUE);
add(inst(quad(), { iA: strands.a, iD: strands.d, iC: strands.c }, strands.c.length), `attribute vec3 iA,iD;attribute float iC;varying float vC;void main(){vUv=uv;vC=iC;vec3 o=iA;float d=iD.x;float cx=floor((iA.x+5.)/10.)*10.;
float near=smoothstep(13.,1.,uCam.z-iA.z)*iD.z*step(abs(cx),1.);float k=(iA.x-cx);o.y-=d;o.x+=sin(uT*.8+iA.x*1.7+iA.z)*.022*d+uWind*d*.03*sin(iA.x*3.)+sign(k)*near*d*(.10+.1*(1.-abs(k)/3.));o.z+=cos(uT*.7+iA.x*2.)*.03*d-uWind*d*.09;
float r=fract(sin(dot(iA.xz+d,vec2(12.9,78.2)))*437.)*6.28;vec2 q=position.xy*iD.y*(1.+.12*sin(r*3.));q=mat2(cos(r),sin(r),-sin(r),cos(r))*q;gl_Position=place(face(o,q));}`, mfs, { uMap: texMg });
add(inst(quad(), { iA: buds.o, iD: buds.s, iC: buds.c }, buds.s.length), `attribute vec3 iA;attribute float iD,iC;varying float vC;void main(){vUv=uv;vC=iC;float r=fract(sin(dot(iA.xz,vec2(12.9,78.2)))*437.)*6.28;vec2 q=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy*iD;vec3 o=iA;o.y+=sin(uT+r)*.02;gl_Position=place(face(o,q));}`, mfs, { uMap: texMg }, { show: m => beyond() });
const nD = lamps.s.length / 2, iL = { iO: lamps.o, iS: lamps.s };
add(inst(lathe([[0, 0], [.13, .0], [.24, .07], [.3, .17], [.27, .17], [.2, .1], [0, .08]], 12), iL, nD), `attribute vec3 iO;attribute vec2 iS;void main(){vUv=uv;gl_Position=place(position*iS.x+iO);}`, `void main(){float r=length(fract(vW.xz)-.5);vec3 c=mix(vec3(.55,.17,.10),vec3(.95,.62,.25),smoothstep(.5,.62,vUv.y));gl_FragColor=vec4(lit(c)+vec3(.35,.14,.03)*(1.-vUv.y*.4)*(.35+uNight),1.);}`, {}, { show: real });

/* ---------- mandap ---------- */
const flatP = program(VS + plain, FS + `uniform vec3 uC;uniform float uK;void main(){vec3 c=uC;if(uK>0.)c=mix(c,vec3(.95,.68,.32),step(.8,fract(vUv.y*uK)));gl_FragColor=vec4(lit(c),1.);}`), flat = (geo, c, k = 0, o = {}) => add(geo, flatP, null, { uC: c, uK: k }, { show: beyond, ...o });
const domeU = { uOpen: 0 };
add(petals([[12, 1, 1.62, 0, 0], [12, .97, 1.55, 1, .5], [12, .9, 1.35, 2, .25]], 4, 12), PETAL + `uniform float uOpen;void main(){vUv=uv;float l=aP.w;float o=clamp(uOpen*1.3-(2.-l)*.15,0.,1.);o=o*o*(3.-2.*o);
vec3 p=petal(mix(.36,.72+l*.35,o),mix(l<.5?-2.12:l<1.5?-1.02:-.38,-.5,o),mix(l<.5?8.75:l<1.5?5.5:3.2,2.9+l*1.15,o),aP.z*mix(1.,.62+l*.2,o),4.72+l*.17,mix(.16,.32,o));gl_Position=place(p+vec3(0,5.7,0));}`, PETALCOL + `uniform float uOpen;void main(){vec3 c=paint(vec3(1.,.80,.68),vL>1.5?vec3(.84,.17,.35):vL>.5?vec3(.90,.28,.45):vec3(.95,.42,.55),vec3(.98,.76,.38));float az=atan(vW.z,vW.x)-atan(uCam.z,uCam.x);c*=mix(.72+.34*max(0.,cos(az-.5)),1.,uOpen);gl_FragColor=vec4(lit(c,mix(.55,1.,uOpen)),1.);}`, domeU, { show: beyond });
add(disc(5.6, 72), plain, `uniform sampler2D uMap;void main(){gl_FragColor=vec4(lit(texture2D(uMap,vUv).rgb),1.);}`, { uMap: texFloor }, { model: place(0, .62, 0), show: m => !m && beyond() });
flat(lathe([[5.6, 0], [5.6, .62]], 64), [.50, .06, .13], 1); flat(lathe([[6.1, 0], [6.1, .4], [5.5, .4]], 64), [.78, .33, .16]); flat(lathe([[6.6, 0], [6.6, .2], [6, .2]], 64), [.42, .05, .11]);
const cols = [], scr = []; for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU, b = (k + 1) / 8 * TAU, R = 4.7 * Math.cos(TAU / 16); cols.push(4.7 * Math.cos(a), 4.7 * Math.sin(a)); scr.push(R * Math.cos(b), R * Math.sin(b), Math.PI / 2 - b); }
add(inst(lathe([[.36, 0], [.36, .14], [.28, .2], [.32, .32], [.2, .5], [.16, .62], [.2, .8], [.17, 1], [.13, 2.9], [.2, 3.05], [.13, 3.2], [.17, 3.5], [.3, 3.72], [.24, 3.8], [.24, 5]], 10), { iC: cols }, 8), `attribute vec2 iC;varying vec2 vC;void main(){vUv=uv;vC=iC;gl_Position=place(position+vec3(iC.x,.62,iC.y));}`, `varying vec2 vC;void main(){float y=vW.y;float tw=fract((atan(vW.z-vC.y,vW.x-vC.x)/6.283)*3.+y*1.5);vec3 c=mix(vec3(.93,.80,.66),vec3(.72,.12,.22),step(.5,tw));c=mix(c,vec3(.96,.70,.32),max(step(y,1.35),step(3.5,y)));c*=.7+.4*abs(fract(vUv.x*2.)*2.-1.);gl_FragColor=vec4(lit(c),1.);}`, {}, { show: beyond });
add(inst(quad(3.6, 2.4), { iC: scr }, 8), `attribute vec3 iC;void main(){vUv=uv;float c=cos(iC.z),s=sin(iC.z);gl_Position=place(vec3(position.x*c+iC.x,position.y+4.42,-position.x*s+iC.y));}`, `uniform sampler2D uMap;void main(){vec4 t=texture2D(uMap,vUv);if(t.a<.5)discard;gl_FragColor=vec4(lit(t.rgb),1.);}`, { uMap: texScreen }, { show: beyond });
flat(lathe([[4.6, 5.52], [4.9, 5.52], [4.95, 5.68], [4.85, 5.82], [4.6, 5.82], [4.6, 5.52]], 64), [.96, .70, .32]);
const finial = flat(lathe([[0, 1.5], [.03, 1.2], [.1, 1.02], [.04, .9], [.22, .66], [.05, .46], [.4, .2], [.55, 0]], 14), [.98, .74, .34], 0, { show: () => beyond() && now.finial > .01 });
const kund = [[1.15, .24, .74, [.93, .62, .26]], [.9, .22, .95, [.70, .12, .18]], [.68, .22, 1.15, [.93, .62, .26]]].map(([r, h, y, c]) => flat(lathe([[r * 1.414, -h / 2], [r * 1.414, h / 2], [0, h / 2]], 4), c, 0, { y, show: () => beyond() && now.kund > .01 }));

/* ---------- the two silks: real cloth, with pleats, sheen, tie-dye and a fringed zari end ---------- */
const silkP = program(VS + `attribute vec3 aS,aN;attribute vec4 aT;varying vec4 vT;varying vec3 vN;varying float vH;uniform float uHead;
float fold(float e,float d,float l){float q=d-uT*.55;return l*(.17*sin(q*.62)+.055*sin(e*3.4+d*.5-uT*.4)*(.6+.4*sin(d*.23))+.03*sin(e*7.5-d*.33+1.3)+.022*sin(q*1.9+e*2.2));}
void main(){vT=aT;vUv=uv;float e=aT.y,d=aT.z,l=aT.w;vH=uHead-d;float w=length(aS);vec3 s=aS/w,t=cross(aN,s);float gather=1.-.16*l*sin(d*.31+.6)*sin(d*.31+.6);
float tip=smoothstep(3.2,0.,vH)*l;float h=fold(e,d,l)+tip*tip*.42;float he=(fold(e+.05,d,l)-fold(e-.05,d,l))/(.1*w),hd=(fold(e,d+.08,l)-fold(e,d-.08,l))/.16;
vN=normalize(aN-s*he-t*hd);gl_Position=place(position+aS*e*gather+aN*h);}`,
FS + `uniform float uHead;uniform vec3 uA,uB,uD;varying vec4 vT;varying vec3 vN;varying float vH;
void main(){if(vH<0.)discard;float e=vT.y,ae=abs(e),d=vT.z,l=vT.w,W=mix(.064,.62,l);vec2 p=vec2(d,e*W);
float fr=.34*mix(.5,1.,l);if(vH<fr){float th=fract(e*13.);if(abs(th-.5)>.27||vH<fr*.55*hash(vec2(floor(e*13.),3.)))discard;}
/* cloth, dyed unevenly by hand */
float dye=noise(p*vec2(1.6,3.))*.6+noise(p*7.)*.4;vec3 c=mix(uA,uD,smoothstep(.35,.95,dye)*.55);
/* bandhani: diamonds of tiny tied dots */
float px=max(length(dFdx(p)),length(dFdy(p)));vec2 g=vec2(p.x+p.y,p.x-p.y)*.7071/.078;vec2 id=floor(g),f=fract(g)-.5;vec2 m=mod(id,8.);
float in1=step(1.,m.x)*step(m.x,5.)*step(1.,m.y)*step(m.y,5.),hol=step(2.,m.x)*step(m.x,4.)*step(2.,m.y)*step(m.y,4.),mid=step(3.,m.x)*step(m.x,3.)*step(3.,m.y)*step(m.y,3.);
float lone=step(7.,m.x)*step(7.,m.y);float on=max(in1*(1.-hol)+mid,lone);float r=length(f+.10*(vec2(hash(id),hash(id+7.))-.5));float aa=px/.078*.9;
float dot_=1.-smoothstep(.30-aa,.30+aa,r),eye=1.-smoothstep(.10-aa,.10+aa,r);float far=smoothstep(.02,.07,px);
c=mix(c,uD*.8,on*(1.-smoothstep(.3,.5,r))*(1.-dot_)*.5*(1.-far)*l);c=mix(c,uB,mix(on*(dot_-eye*.85),.13,far)*step(ae,.72)*l);
/* border: a woven zari band with a running wave */
float bx=(ae-.76)/.24;float in2=step(.76,ae)*step(.5,l);float wave=abs(fract(d*3.6)-.5)*2.;float zg=smoothstep(.16,.04,abs(bx-.28-wave*.42));float rail=max(smoothstep(.10,.05,abs(bx-.04)),smoothstep(.12,.05,abs(bx-.95)));
vec3 gold=mix(vec3(.74,.43,.13),vec3(1.,.83,.47),.5+.5*sin(p.x*95.)*(1.-smoothstep(.01,.03,px)));c=mix(c,mix(uD*.75,gold,clamp(max(zg,rail)+far*.5,0.,1.)),in2);
/* pallu: broad gold end */
float pal=step(fr,vH)*(1.-step(fr+.95,vH));float k=(vH-fr)/.95;float bars=step(.0,k)*max(max(step(k,.12),step(.88,k)),smoothstep(.55,.45,length(vec2(fract(e*4.)-.5,(k-.5)*1.6))));c=mix(c,mix(uD*.7,gold,bars),pal*l);if(vH<fr)c=gold;
if(l<.5)c=mix(c,gold,.8*smoothstep(.74,.82,ae));
/* light: low sun behind, soft sky above, satin highlight along the folds */
vec3 n=normalize(vN),v=normalize(uCam-vW);if(dot(n,v)<0.)n=-n;vec3 L=normalize(vec3(-.35,.75,-.55));float df=max(dot(n,L),0.),nv=max(dot(n,v),0.);vec3 H=normalize(L+v);
float sheen=pow(1.-nv,2.5);c*=.50+.62*df+.12*nv;c+=mix(c,vec3(1.,.86,.62),.45)*(pow(max(dot(n,H),0.),22.)*.42+sheen*.22);c*=1.-.22*smoothstep(.93,1.,ae);gl_FragColor=vec4(lit(c),1.);}`);
const silks = [], silkSlot = items.length;
const weave = k => {
  // the two run side by side down the lake and through the gate, always a hand's width apart, then climb round the fire
  const pts = []; for (let z = 95; z > 5; z -= 1.2) { const near = step(15, 7.5, z), a = step(66, 56, z); pts.push(new V3(mix(k * (1.0 + .1 * Math.sin(z * .19) * a) + .2 * Math.sin(z * .12) * a, k * .56, near), mix(.92 + .16 * Math.sin(z * .21 + k * 1.3), k > 0 ? .80 : .92, near), z)); }
  const N = pts.length, a0 = Math.acos(k * .56 / 4.02); for (let i = 1; i <= 7 * 24; i++) { const f = i / 24, a = a0 - f * TAU, q = 4.02 - f * .085 ; pts.push(new V3(Math.cos(a) * q, (k > 0 ? .84 : .975) + f * .27, Math.sin(a) * q)); }
  const curve = spline(pts), n = 560, m = 8, P = [], A = [], Nn = [], T = [], ix = [], along = [], cut = (N - 1) / (pts.length - 1), up = new V3(0, 1, 0); let dist = 0, prev;
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = curve.point(u), t = curve.tangent(u), s = new V3().crossVectors(t, up).normalize(), b = new V3().crossVectors(s, t).normalize(), l = 1 - step(cut - .05, cut + .01, u); if (prev) dist += p.distanceTo(prev); prev = p; along.push(dist);
    const tw = l * .34 * Math.sin(p.z * .16 + k) * step(8, 14, p.z) + step(cut, cut + .03, u) * 1.42, w = mix(.064, .62, l), c = Math.cos(tw), q = Math.sin(tw), S3 = new V3(s.x * c + b.x * q, s.y * c + b.y * q, s.z * c + b.z * q), N3 = new V3(b.x * c - s.x * q, b.y * c - s.y * q, b.z * c - s.z * q);
    for (let j = 0; j <= m; j++) { P.push(p.x, p.y, p.z); A.push(S3.x * w, S3.y * w, S3.z * w); Nn.push(N3.x, N3.y, N3.z); T.push(u, j / m * 2 - 1, dist, l); if (i < n && j < m) { const a = i * (m + 1) + j; ix.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } }
  }
  const own = { uHead: 0, uA: k < 0 ? C('#ee8d1c') : C('#bd1546'), uB: k < 0 ? C('#fff1cf') : C('#ffd98f'), uD: k < 0 ? C('#c9470f') : C('#6e0b2c') }; silks.push({ own, head: u => { const f = clamp(u) * n, i = Math.min(n - 1, f | 0); return mix(along[i], along[i + 1], f - i); }, cut });
  add({ index: ix, attr: { position: [3, P], aS: [3, A], aN: [3, Nn], aT: [4, T] } }, silkP, null, own, { show: () => now.silk > 0 }); items.splice(silkSlot, 0, items.pop());
};

/* ---------- distance, water and sky: drawn last so hidden pixels cost nothing ---------- */
const townP = program(VS + plain, FS + `uniform sampler2D uMap;uniform float uK;uniform vec2 uRep;uniform vec3 uTop,uMid;void main(){vec4 t=texture2D(uMap,vec2(vUv.x*uRep.x+uRep.y,vUv.y));if(t.a<.4)discard;if(uMirror>.5&&vW.y<0.)discard;vec3 c=mix(uFog,mix(uTop,uMid,.25),uK);c=mix(c,uFog,smoothstep(.55,0.,vUv.y)*.5);float w=t.r-t.g;c=mix(c,vec3(1.,.72,.36),smoothstep(.3,.7,w)*(.25+.65*uNight));gl_FragColor=vec4(c,1.);}`);
for (const [R, H, rep, off, k] of [[150, 14, 4, 0, .55], [190, 26, 3, .3, .24]]) add(lathe([[R, 0], [R, H]], 48), townP, null, { uMap: texTown, uK: k, uRep: [rep, off] }, { model: place(0, -.3, 0), show: () => beyond() && now.over < .5 });
const waterU = { uMap: mirror, uRes: [1, 1], uDeep: [0, 0, 0], uOver: 0 }; add(disc(390, 48), plain, `uniform sampler2D uMap;uniform vec2 uRes;uniform vec3 uDeep;uniform float uOver;
void main(){vec3 v=uCam-vW;float d=length(v);v/=d;vec2 p=vW.xz;
float a=noise(p*vec2(.55,1.5)+uT*vec2(.12,.3)),b=noise(p*vec2(1.3,3.1)-uT*vec2(.2,.26));
vec2 n=(vec2(a,b)-.5);vec2 s=gl_FragCoord.xy/uRes+n*vec2(.022,.05)*(1.-.6*uOver)*smoothstep(0.,6.,d);
vec3 r=texture2D(uMap,clamp(s,.002,.998)).rgb;float fr=mix(.2,.9,pow(1.-max(v.y,0.),3.))*(1.-uOver);
vec3 w=uDeep*(.86+.3*fbm(p*.22));
if(uOver>0.){float R=length(p),th=atan(p.y,p.x);
/* painted water: scalloped gold waves around the mandap */
float row=R*.62-uT*.05*(1.-uAll);float k=floor(row);float cells=48.;float x=fract(th/6.28318*cells+mod(k,2.)*.5)-.5;float yy=fract(row);
float wd=fwidth(R)*.8+.008;float sc=0.;for(int i=0;i<3;i++){float rr=.5-float(i)*.14;float q=length(vec2(x,(1.-yy)*.55))-rr;sc=max(sc,(1.-smoothstep(wd*.4,wd*1.4,abs(q)))*(1.-float(i)*.25));}
w=mix(w,w*1.25+vec3(.42,.27,.1)*.5,sc*uOver*.62);}
vec3 c=mix(w,r,fr);float gl=smoothstep(.70,.78,a*.6+b*.5);c+=r*gl*.22*(1.-uOver);
vec3 f=vW-vec3(0,1.,0);c+=vec3(1.,.46,.14)*uFire*.32/(1.+dot(f,f)*.02)*(.55+gl);
gl_FragColor=vec4(fog(c)+(hash(gl_FragCoord.xy)-.5)*.014,1.);}`, waterU, { show: real });
add(quad(2, 2), `uniform vec3 uF,uR,uUp;varying vec3 vD;void main(){vUv=uv;vW=vec3(0);vD=uF+uR*position.x+uUp*position.y;gl_Position=vec4(position.xy,1.,1.);}`, `varying vec3 vD;uniform vec3 uTop,uMid,uLow;uniform float uSun;
void main(){vec3 d=normalize(vD);if(uMirror>.5)d.y=-d.y;if(uMirror>.5&&d.y<-.01)discard;float h=max(d.y,0.);
vec3 c=mix(uLow,uMid,smoothstep(0.,.2,h));c=mix(c,uTop,smoothstep(.12,.72,h));
float az=atan(d.x,-d.z);vec2 s=vec2(az,d.y-uSun);float r=length(s);
float day=1.-uNight;if(day>0.){
float ray=.5+.5*cos(atan(s.y,s.x)*32.);
c=mix(c,vec3(1.,.8,.48),day*.4*smoothstep(.34,.1,r)*(.55+.45*smoothstep(.35,.65,ray)));
c=mix(c,vec3(1.,.88,.6),day*(1.-smoothstep(.092,.0945,r)));
c=mix(c,vec3(.93,.55,.24),day*(1.-smoothstep(.0,.0022,abs(r-.104))));}
vec2 q=vec2(az*5.,d.y*26.);float f=fbm(q+vec2(uT*.02,noise(q*.6)*2.));
float cl=smoothstep(.53,.56,f)*smoothstep(.03,.12,d.y)*smoothstep(.6,.2,d.y);float ed=smoothstep(.53,.545,f)*(1.-smoothstep(.55,.58,f))*smoothstep(.05,.14,d.y)*smoothstep(.55,.2,d.y);
c=mix(c,mix(uMid,uLow,.55),cl*.5);c=mix(c,vec3(1.,.78,.5),ed*.34*(day*.8+.2));
if(uNight>0.){vec2 m=vec2(az-2.5,d.y-.3);float mr=length(m);c=mix(c,vec3(1.,.93,.78),uNight*(1.-smoothstep(.066,.068,mr)));c=mix(c,vec3(.95,.7,.4),uNight*.8*(1.-smoothstep(0.,.0018,abs(mr-.079))));
vec2 g=vec2(az*42.,d.y*46.),gi=floor(g);float st=hash(gi);vec2 o=fract(g)-.5-(vec2(hash(gi+3.),hash(gi+9.))-.5)*.6;
c+=vec3(1.,.82,.55)*step(.86,st)*smoothstep(.085,.02,length(o))*uNight*smoothstep(.04,.2,d.y)*(.6+.4*sin(uT*1.4+st*90.));}
c+=(hash(gl_FragCoord.xy)-.5)*.018;gl_FragColor=vec4(c,1.);}`, {}, { show: () => now.over < .9 });

/* ---------- light and air ---------- */
add(inst(quad(), iL, nD), `attribute vec3 iO;attribute vec2 iS;varying float vP;void main(){vUv=uv;vP=iS.y;gl_Position=place(face(iO+vec3(0,.32*iS.x,0),position.xy*1.7*iS.x));}`, `varying float vP;void main(){if(uMirror>.5&&vW.y<0.)discard;vec2 p=(vUv-.5)*1.7;float fl=.93+.07*sin(uT*8.+vP*7.)*sin(uT*5.1+vP);p.x+=sin(uT*3.+vP*5.+p.y*6.)*.02*smoothstep(0.,.3,p.y+.1);
float y=(p.y+.13)/.36;float w=.062*sqrt(max(0.,y))*smoothstep(1.02,.25,y)*1.75;float f=y>0.&&y<1.?smoothstep(w,w*.35,abs(p.x)):0.;float r=length(p);
vec3 c=mix(vec3(1.,.5,.12),vec3(1.,.93,.66),f)*f*fl+vec3(1.,.46,.13)*exp(-r*r*17.)*smoothstep(.85,.3,r)*fl*(.14+.42*uNight);vec3 d=vW-uCam;gl_FragColor=vec4(c*exp(-dot(d,d)*uFogK*.6),1.);}`, {}, { glow: true });
const agni = { uH: 1 }; add(quad(), `uniform float uH;void main(){vUv=uv;vec3 c=vec3(0,1.2,0);vec3 r=normalize(vec3(uCam.z,0,-uCam.x));gl_Position=place(c+r*position.x*3.5*uH+vec3(0,(position.y+.5)*4.7*uH,0));}`, `uniform float uH;void main(){if(uH<.02)discard;vec2 p=vec2((vUv.x-.5)*2.,vUv.y);float n=fbm(vec2(p.x*2.2,p.y*2.-uT*1.7)),m=fbm(vec2(p.x*4.+9.,p.y*3.4-uT*2.6));p.x+=(n-.5)*.9*p.y;
float w=.52*pow(1.-p.y,.75)*(.35+.65*smoothstep(0.,.16,p.y));float f=smoothstep(w,w*.1,abs(p.x))*smoothstep(.98,.3,p.y+m*.35);
vec3 c=mix(vec3(.85,.14,.04),vec3(1.,.55,.1),smoothstep(.12,.45,f));c=mix(c,vec3(1.,.92,.6),smoothstep(.5,.95,f));float a=smoothstep(.04,.3,f)*uH;gl_FragColor=vec4(c*a,1.);}`, agni, { glow: true, show: () => beyond() && agni.uH > .02 });
const nS = 60, sd = Array.from({ length: nS * 4 }, rng); add(inst(quad(), { iR: sd }, nS), `attribute vec4 iR;uniform float uH;varying float vA;void main(){vUv=uv;float t=fract(iR.x+uT*(.1+.12*iR.y));vA=(1.-t)*smoothstep(0.,.08,t)*uH;float a=iR.z*6.28+t*3.;gl_Position=place(face(vec3(cos(a)*(.25+t*1.1*iR.w),1.6+t*5.5,sin(a)*(.25+t*1.1*iR.w)),position.xy*.075));}`, `varying float vA;void main(){float r=length(vUv-.5);gl_FragColor=vec4(vec3(1.,.6,.2)*smoothstep(.5,.1,r)*vA,1.);}`, agni, { glow: true, show: m => !m && beyond() && agni.uH > .02 });
// fireworks over the last scene: rings of sparks opening like flowers behind the city, dimmed wherever the names are
// lanterns let go from the water's edge: they climb slowly, sway, and shine in the lake below them
const lights = { uL: 0 }; { const iL = []; for (let i = 0; i < 54; i++) { const a = i * 2.39996, d = 12 + (i * 7 % 54) / 54 * 58; iL.push(Math.sin(a) * d * .8, -Math.abs(Math.cos(a)) * d * .9 + (i % 5 ? 0 : 17), (i * .618) % 1, .75 + (i * 5 % 9) / 9 * .7); }
  add(inst(quad(), { iL }, 54), `attribute vec4 iL;uniform float uL;uniform vec3 uR,uUp;varying float vA;
void main(){vUv=uv;float f=fract(uT*.021*(.8+iL.w*.35)+iL.z),y=.6+f*46.;vec3 c=vec3(iL.x+sin(uT*.23+iL.z*40.)*1.3+f*3.,y,iL.y);float tilt=sin(uT*.6+iL.z*30.)*.09;vec2 q=position.xy*vec2(3.4,3.8)*iL.w;q=vec2(q.x-q.y*tilt,q.y+q.x*tilt);
vA=uL*smoothstep(0.,.05,f)*(1.-smoothstep(.72,1.,f))*(.86+.14*sin(uT*5.+iL.z*50.));gl_Position=vA<.004?vec4(2.,2.,2.,1.):place(c+normalize(uR)*q.x+normalize(uUp)*q.y);}`,
  `varying float vA;void main(){vec2 p=vUv*2.-1.;float w=.30+.07*p.y-.06*smoothstep(.25,.45,p.y);float x=abs(p.x)/w,body=smoothstep(1.,.90,x)*smoothstep(-.40,-.36,p.y)*smoothstep(.44,.38,p.y);
float lit=exp(-3.4*max(0.,p.y+.36));vec3 c=mix(vec3(.80,.20,.05),vec3(1.,.72,.30),lit)*(1.-.35*x*x);c+=vec3(.35,.2,.05)*smoothstep(.05,0.,abs(p.y+.33));float ribs=1.-.16*smoothstep(.07,.0,abs(abs(x)-.45));float glow=pow(max(0.,1.-length(p*vec2(1.,.95))),3.)*.30;
gl_FragColor=vec4((c*body*ribs+vec3(1.,.42,.12)*glow)*vA,1.);}`, lights, { glow: true, show: () => lights.uL > .001 }); }
const rockets = [], festive = { uB: 0, uSize: .2, uText: [0, .5, .4, .3] }; { const iB = [], spots = [[-.62, .1], [.68, .3], [-.66, .84], [.6, .9], [.44, .02], [-.02, .98], [-.78, .44], [.8, .62], [-.3, .02]];
  rockets.push(...spots); spots.forEach(([x, y], i) => { for (const [n, ring] of [[1, 0], [36, 1], [26, .72], [16, .44], [8, .2]]) for (let j = 0; j < n; j++) iB.push((j + ring) / n * TAU, ring, i, 0); });
  add(inst(quad(), { iB, iP: iB.map((_, k) => { const [x, y] = spots[iB[(k >> 2) * 4 + 2]]; return [x, y, 0, 0][k & 3]; }) }, iB.length / 4), `attribute vec4 iB,iP;uniform float uB,uSize;uniform vec3 uF,uR,uUp;uniform vec4 uText;varying vec3 vC;varying float vA;
float h1(float n){return fract(sin(n*91.7)*4375.5);}
void main(){vUv=uv;float id=iB.z,P=3.7+id*.29,T=uT/P+id*.618,k=floor(T),f=fract(T),s=k*7.3+id*3.1,ring=iB.y;
vec2 at=iP.xy+(vec2(h1(s),h1(s+1.7))-.5)*vec2(.16,.12);float size=uSize*(.85+.5*h1(s+4.));vec3 rt=normalize(uR)*length(uUp);
float t=(f-.16)/.8,a,w;vec2 p,q;
if(ring<.01){float u=clamp(f/.16,0.,1.);float e=1.-(1.-u)*(1.-u);p=vec2(0.,mix(-.62-at.y,0.,e));q=p-vec2(0.,.11*(1.-u)+.004);a=step(f,.16)*.8*smoothstep(0.,.2,u);w=.0045;}
else{float v=t*.42;vec2 d=vec2(cos(iB.x+s),sin(iB.x+s));float g=.30*size;p=d*size*ring*(1.-exp(-5.*t))-vec2(0.,g*t*t);q=d*size*ring*(1.-exp(-5.*v))-vec2(0.,g*v*v);a=step(0.,t)*step(t,1.)*pow(1.-smoothstep(.3,1.,t),1.3)*1.25*smoothstep(0.,.16,t)*(.8+.2*sin(uT*17.+iB.x*9.));w=.0115*(.55+.45*ring)*(1.-.45*t)*smoothstep(-.02,.2,t);}
vec2 dr=p-q;float l=max(length(dr),.0001);dr/=l;vec2 o=mix(q,p,position.y+.5)+dr*position.y*w*2.+vec2(-dr.y,dr.x)*position.x*w*2.;
vec3 c=uCam+(uF+uR*at.x+uUp*at.y+rt*o.x+uUp*o.y)*230.;float m=h1(s+9.)*4.;vec3 A=m<1.?vec3(1.,.70,.26):m<2.?vec3(1.,.34,.50):m<3.?vec3(1.,.48,.16):vec3(1.,.86,.62),B=m<1.?vec3(1.,.40,.46):m<2.?vec3(1.,.82,.52):m<3.?vec3(1.,.84,.46):vec3(.98,.42,.52);
vC=ring<.01?vec3(1.,.8,.5):mix(B,A,step(.5,ring));vec4 m0=place(uCam+(uF+uR*at.x+uUp*at.y)*230.);vec2 away=max(abs(m0.xy/m0.w-uText.xy)-uText.zw,0.);vA=a*uB*(uMirror>.5?1.:mix(.26,1.,smoothstep(0.,.5,length(away))));gl_Position=vA<.004?vec4(2.,2.,2.,1.):place(c);}`,
  `varying vec3 vC;varying float vA;void main(){float x=abs(vUv.x-.5)*2.,y=vUv.y;float b=(1.-smoothstep(.15,1.,x/max(.12,y)))*y*y*smoothstep(1.,.93,y);
gl_FragColor=vec4(mix(vC,vec3(1.,.93,.78),smoothstep(.8,.96,y)*(1.-x)*.7)*(b+.12*y*(1.-x))*vA*1.35,1.);}`, festive, { glow: true, show: () => festive.uB > .001 }); }
const nP = 90, rain = { uRain: 0 }, petalsFall = add(inst(grid(2, 3), { iR: Array.from({ length: nP * 4 }, rng) }, nP), `attribute vec4 iR;uniform float uRain;varying float vC;void main(){vUv=uv;vC=iR.w;vec3 B=vec3(16.,14.,16.);vec3 o=iR.xyz*B;o.y-=uT*(.45+.4*iR.w);o.x+=sin(uT*.5+iR.w*20.)*.8;vec3 c=uCam+mod(o-uCam,B)-B*.5;
float s=step(iR.w,uRain)*(.13+.1*iR.y)*smoothstep(1.2,3.2,distance(c,uCam));s*=mix(1.,smoothstep(3.5,4.7,length(c.xz)*uCam.y/max(.5,uCam.y-c.y)),smoothstep(.7,1.,uAll));float a=uT*(.8+iR.x)+iR.y*20.,b=uT*.7+iR.z*30.;vec3 p=vec3(position.xy*vec2(.72,1.),0.);p.z=(position.x*position.x+position.y*position.y)*.8;p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.yz;p.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xz;gl_Position=place(c+p*s);}`, `varying float vC;void main(){vec2 p=(vUv-.5)*2.;float w=sqrt(max(0.,1.-p.y*p.y))*(.62+.3*p.y);if(abs(p.x)>w||vW.y<.05)discard;vec3 c=fract(vC*7.)<.45?mix(vec3(1.,.55,.10),vec3(1.,.74,.22),vUv.y):mix(vec3(1.,.82,.78),vec3(.90,.26,.44),vUv.y);gl_FragColor=vec4(lit(c),1.);}`, rain, { show: real }); items.splice(items.indexOf(petalsFall), 1); items.unshift(petalsFall);

/* ---------- the journey ---------- */
const sky = { top: colours([[0, '#6b1228'], [.3, '#4a0d22'], [.46, '#17070d'], [.8, '#1c080f'], [.94, '#b9485a'], [1, '#c9606a']]), mid: colours([[0, '#b82f40'], [.3, '#9c2436'], [.46, '#451020'], [.8, '#571524'], [.94, '#ee9a7c'], [1, '#f2a888']]), low: colours([[0, '#f7a35c'], [.3, '#e8703f'], [.46, '#a8372f'], [.8, '#b04432'], [.94, '#ffd9a0'], [1, '#ffe0b0']]),
  amb: colours([[0, '#fbd9c4'], [.3, '#d79a92'], [.46, '#7d5560'], [.8, '#8a5f64'], [.93, '#fff2e4'], [1, '#fff6ea']]), deep: colours([[0, '#2a3a38'], [.3, '#16312f'], [.46, '#0a1f1f'], [.8, '#0b2625'], [.94, '#0f5450'], [1, '#115a55']]) };
const el = track([[0, 0], [.29, -.012], [.42, -.03], [.51, .1], [.64, .27], [.75, .36], [.9, 1.5706], [1, 1.5706]]), turn = track([[0, 0], [.42, 0], [.51, .55], [.74, 5.2], [.9, TAU], [1, TAU + .12]]), aim = track([[0, 3], [.44, 2.9], [.53, 3.1], [.66, 2.9], [.76, 3.9], [.88, .8], [1, .8]]);
const drawn = track([[0, .1], [.42, 1], [.47, 1.03], [.74, 2]]), sun = track([[0, .03], [.38, -.13], [1, -.13]]), night = track([[0, 0], [.25, .08], [.44, 1], [.8, 1], [.92, 0], [1, 0]]), fire = track([[0, .5], [.42, .9], [.51, 1.25], [.78, 1.25], [.87, 0], [1, 0]]), bloom = track([[0, 0], [.775, 0], [.925, 1], [1, 1]]), all = track([[0, 0], [.74, 0], [.88, 1], [1, 1]]), shower = track([[0, .3], [.3, .16], [.72, .22], [.9, 1], [1, .85]]);
let W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.6 : 1.5), R, tan = 1, aspect = 1, tall = true;
function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (w === W && h === H) return; W = w; H = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  aspect = w / h; tall = aspect < 1; tan = Math.tan((tall ? 58 : 44) * Math.PI / 360); const start = 66 + Math.min(20, Math.max(4.6 / (tan * aspect), tall ? 13 : 17)), high = Math.min(40, Math.max(6.9 / (tan * aspect), 12.4 / tan));
  R = track([[0, start], [.06, start - 1], [.15, 64], [.22, 53], [.29, 42], [.42, 20], [.51, tall ? 16.5 : 15.5], [.66, 14.5], [.77, 19], [.9, high], [1, high - .8]]);
  // where the closing names stand, so the fireworks can leave them clear
  festive.uSize = Math.min(.34, aspect * .56); const b = [...$('#farewell').children].map(n => n.getBoundingClientRect()), l = Math.min(...b.map(r => r.left)), t = Math.min(...b.map(r => r.top)), rr = Math.max(...b.map(r => r.right)), bb = Math.max(...b.map(r => r.bottom));
  festive.uText = [(l + rr) / w - 1, 1 - (t + bb) / h, (rr - l) / w, (bb - t) / h];
  document.documentElement.style.setProperty('--r', 3.5 / ((high - 1) * tan) * h / 2 + 'px'); first = true; mirror.size(Math.round(w * dpr * .36), Math.round(h * dpr * .36)); waterU.uRes = [canvas.width, canvas.height];
}
let px = 0, tx = 0, flip = false, first = true; // on phones the reflection is refreshed every other frame
 addEventListener('pointermove', e => { if (e.pointerType === 'mouse') tx = e.clientX / innerWidth - .5; }, { passive: true });
paint = (S, clock, wind) => {
  size(); const lake = S > LAKE, out = lake ? step(LAKE + HOLD, END, S) : 0, p = lake ? .56 : clamp(S / STORY); px += (tx - px) * .04;
  const over = lake ? 0 : step(.76, .9, p), e = lake ? 0 : el(p), th = lake ? 0 : turn(p) + px * .4 / R(p) * (1 - over), r = lake ? mix(tall ? 40 : 44, tall ? 33 : 38, out) : R(p), shift = lake ? .5 + .17 * step(CALM - .1, END - .2, S) : 0, ty = lake ? 2.6 : aim(p), txx = lake ? 0 : Math.sin(p * 40) * .35 * step(.12, .18, p) * (1 - step(.32, .43, p));
  const ce = Math.cos(e), se = Math.sin(e), sn = Math.sin(th), cs = Math.cos(th), b = [sn * ce, se, cs * ce], up = [-sn * se, ce, -cs * se], ri = [cs, 0, -sn], c = [txx + b[0] * r, ty + b[1] * r, b[2] * r];
  U.viewMatrix.set([ri[0], up[0], b[0], 0, ri[1], up[1], b[1], 0, ri[2], up[2], b[2], 0, -(ri[0] * c[0] + ri[1] * c[1] + ri[2] * c[2]), -(up[0] * c[0] + up[1] * c[1] + up[2] * c[2]), -(b[0] * c[0] + b[1] * c[1] + b[2] * c[2]), 1]);
  const N = .2, F = 500; U.projectionMatrix.set([1 / (tan * aspect), 0, 0, 0, 0, 1 / tan, 0, 0, 0, shift, (F + N) / (N - F), -1, 0, 0, 2 * F * N / (N - F), 0]);
  for (let i = 0; i < 3; i++) { U.uUp[i] = up[i] * tan; U.uF[i] = -b[i] + up[i] * shift * tan; U.uR[i] = ri[i] * tan * aspect; U.uCam[i] = c[i]; }
  now.p = lake ? .56 : p; now.z = c[2]; now.over = over; now.open = lake ? 1 : step(.015, .125, p); curtain.uOpen = now.open;
  U.uT = clock; U.uWind = wind; U.uAll = all(p); U.uNight = lake ? .8 : night(p); U.uSun = sun(p); U.uFire = fire(p); U.uFogK = .00012 + .00016 * night(p) - .00006 * over;
  sky.top(p, U.uTop); sky.mid(p, U.uMid); sky.low(p, U.uLow); sky.amb(p, U.uAmb); sky.deep(p, waterU.uDeep); for (let i = 0; i < 3; i++) U.uFog[i] = mix(U.uLow[i], U.uMid[i], .3);
  waterU.uOver = lake ? 0 : step(.77, .92, p); domeU.uOpen = lake ? 0 : bloom(p); now.finial = 1 - (lake ? 0 : step(.765, .8, p)); finial.model = place(0, 11.1 + (1 - now.finial) * 1.2, 0, 0, Math.max(.001, now.finial));
  const h = lake ? 1 : 1 - step(.8, .87, p); now.kund = h; agni.uH = h * (.55 + .45 * step(.3, .5, p)); kund.forEach(k => k.model = place(0, k.y * h + (1 - h) * .5, 0, Math.PI / 4, Math.max(.001, h))); rain.uRain = lake ? .7 : shower(p);
  // nothing lies on the water until the first scroll: the two then sweep in from behind the guest
  const d = lake ? 2 : drawn(p), a = lake ? 1 : clamp(p / .1), come = 1 - (1 - a) ** 2; now.silk = a; silks.forEach(s => { s.own.uHead = d >= 2 ? 1e3 : s.head(d < 1 ? s.cut * clamp((95 - mix(R(p) - 1.5, Math.max(R(p) - 9 - d * 4, 67 - 75 * step(.085, .26, p)), come)) / 90) : s.cut + (d - 1) * (1 - s.cut)); });
  festive.uB = lake ? step(CALM + .3, CALM + .75, S) : 0; lights.uL = lake ? 1 - .8 * step(CALM + .15, CALM + .9, S) : 0;
  if (festive.uB > .3) rockets.forEach((q, i) => { const k = Math.floor(clock / (3.7 + i * .29) + i * .618 - .16); if (q[2] !== undefined && k > q[2]) burst(q[0], festive.uB * (i % 3 ? .6 : 1)); q[2] = k; });
  E.stats.draws = E.stats.tris = 0; if (waterU.uOver < 1 && (!tall || (flip = !flip) || first)) { first = false; U.uMirror = 1; E.draw(items, U, mirror, true); U.uMirror = 0; } E.draw(items, U, null, false);
};
const front = items.filter(i => !i.show || i.show(false) || i.show(true)); front.forEach(i => i.prog.start());
paint.ready = () => opening.every(t => t.done) && front.every(i => i.prog.ready());
paint.wake = () => { first = true; }; // after the rooms, the water's reflection is stale: refresh it on the very first frame
paint.slower = () => { if (dpr > .85) { dpr = Math.max(.85, dpr - .25); W = 0; return true; } };
paint.loaded = later;
// behind the closed curtain: weave the silks, compile the rest, and draw each thing once out of sight, a few milliseconds per frame, so no scene stutters on its first appearance
const tick_ = () => new Promise(r => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); r(); }); }), spare = target();
paint.world = later.then(async () => {
  while (!canvas.classList.contains('on')) await tick_(); for (const k of [-1, 1]) { weave(k); await tick_(); }
  items.forEach(i => i.prog.start()); await Promise.all([texBay[1], texBay[2], texFloor, texScreen, texTown].map(t => t.wait.catch(() => { })));
  spare.size(4, 4); let since = performance.now(); for (const it of [...items]) { for (let n = 0; n < 200 && !it.prog.ready(); n++) await tick_(); E.draw([it], U, spare, false, true); if (it.low) E.draw([it], U, spare, true, true); if (performance.now() - since > 5) { await tick_(); since = performance.now(); } }
}); paint.stats = E.stats;
}

/* ---------- lettering and chambers ---------- */
const memo = new WeakMap(), css = (n, k, v) => { let m = memo.get(n); if (!m) memo.set(n, m = {}); if (m[k] === v) return; m[k] = v; k[0] === '-' ? n.style.setProperty(k, v) : n.style[k] = v; }, fx = n => n.toFixed(4);
// gold leaf is laid over the letters themselves, so the words stay ordinary text underneath
document.querySelectorAll('.board .name,.chamber h2,.day b,.signed,#heart .name,#farewell .name,#farewell .when').forEach(n => { n.classList.add('foil'); n.dataset.t = n.innerHTML.replace(/<br\s*\/?>/g, '\n').replace(/&amp;/g, '&').trim(); });
const intro = $('#opening'), heart = [...$('#heart').children], bye = [...$('#farewell').children], drape = $('#drape'), jhoola = $('.swing'); document.querySelectorAll('#heart .name,.chamber h2,#farewell .couple').forEach(n => n.classList.add('ink'));
const rise = (n, a, d = 3) => { css(n, 'opacity', fx(a)); css(n, 'transform', `translate3d(0,${fx((1 - a) * d)}vh,0)`); };
const words = []; document.querySelectorAll('.letter').forEach(n => { n.setAttribute('aria-label', n.textContent); n.innerHTML = n.innerHTML.trim().split(/<br\s*\/?>/).map(l => l.trim().split(/\s+/).map(w => `<span aria-hidden="true">${w}</span>`).join(' ')).join('<br>'); words.push(...n.querySelectorAll('span')); });
const parts = rooms.map((n, i) => { css(n, 'zIndex', 20 - i); return { n, ground: n.querySelector('.ground'), frame: n.querySelector('.frame'), arch: n.querySelector('.frame').appendChild(document.createElement('canvas')), inside: n.querySelector('.inside'), h: n.querySelector('h2'), lines: [...n.querySelectorAll('.inside>p')], art: n.querySelector('.art'), rail: n.querySelector('.rail'), lamps: n.querySelector('.lamps'), map: n.querySelector('.map'), pin: n.querySelector('.pin'), stage: [...n.querySelectorAll('.ground>.palace,.ground>.lake,.rail,.map,.go')], sun: n.querySelector('.sun') }; });
// wide screens see the neighbouring arches too, so each gets its own painting
const widen = () => { rooms.forEach((r, i) => { parts[i].arts = null; const a = r.querySelector('.art'); if (a) for (const k of [-2, -1, 1, 2]) { const c = a.cloneNode(true); c.className = Math.abs(k) > 1 ? 'art beside far' : 'art beside'; c.style.setProperty('--k', k); fresh(c, parts[i]); a.parentNode.append(c); } });
  // and the wardrobe carries on past both ends
  const all = [...document.querySelectorAll('.rail>div')]; for (const [from, to] of [[LOOKS - 2, -2], [LOOKS - 1, -1], [0, LOOKS], [1, LOOKS + 1]]) { const c = all[from].cloneNode(true); c.className = 'again'; c.setAttribute('aria-hidden', 'true'); c.style.setProperty('--i', to); fresh(c, parts[DRESS]); all[0].parentNode.append(c); } };
const fresh = (c, room) => { c.querySelectorAll('.h').forEach(h => h.removeAttribute('style')); if (room.begun) c.querySelectorAll('[data-src]').forEach(n => { n.src = n.dataset.src; n.removeAttribute('data-src'); }); };
// each arch is painted once onto its own canvas while its room is near. The zoom then only scales that picture, forwards or backwards, and nothing is redrawn
const hangArch = (r, near) => { const c = r.arch, h = canvas.clientHeight, w = innerWidth * 1.72; if (!near || !r.wall) { if (c.width) c.width = c.height = 0; return; }
  const H = Math.min(1520, Math.round(h * Math.min(devicePixelRatio || 1, 2))), W = Math.round(H * w / h); if (c.width === W && c.height === H) return; c.width = W; c.height = H;
  const g = c.getContext('2d'), t = H * r.wall.naturalWidth / r.wall.naturalHeight; for (let x = W / 2 - t / 2 - Math.ceil((W / 2 - t / 2) / t) * t; x < W; x += t) g.drawImage(r.wall, x, 0, t + .5, H); };
// when a room comes to rest a light runs once along the gold of its arch, from one foot over the crown to the other. a single light serves every room
const gilt = document.createElement('div'); gilt.className = 'gilt'; gilt.innerHTML = '<img alt="">'; let lit = null;
const gild = (r, rest) => { if (still) return; if (!rest) gilt.classList.add('off'); if (rest && r !== lit) { lit = r; if (!r) return; if (!gilt.firstChild.src) gilt.firstChild.src = 'img/light.webp'; gilt.classList.remove('on', 'off'); r.frame.append(gilt); void gilt.offsetWidth; gilt.classList.add('on'); } };
// the two buttons stand in the corners of the screen, but never across a pillar: under the arches each steps to the nearest clear floor
let arched = null; const besideArch = v => { const key = v && `${innerWidth} ${canvas.clientHeight}`; if (key === arched) return; arched = key; document.documentElement.classList.toggle('arched', !!v); if (!v) return;
  const b = $('#play'), w = b.offsetWidth, gap = parseFloat(getComputedStyle(b).right) || 16, H = canvas.clientHeight || innerHeight, half = H * .2112 - gap; let x = gap;
  for (let k = -Math.ceil(innerWidth / H); k <= 0; k++) { const mid = innerWidth / 2 + k * H / 2; if (x + w <= mid + half) { x = Math.max(x, mid - half); break; } }
  document.documentElement.style.setProperty('--step', `${(x - gap).toFixed(1)}px`); };
const ends = () => { const h = canvas.clientHeight || innerHeight; return Math.max(2.6, innerWidth / (h * .5 * .84) * 1.35); };
function score(S, walk = 0) {
  const o = step(.04, .62, S); css(intro, 'visibility', o > .999 ? 'hidden' : 'visible'); css(intro, 'transform', `scale(${fx(1 - o * .5)})`); css(intro, 'opacity', fx(1 - step(.45, 1, o))); // the board is drawn up to its knot as the curtain opens
  css($('#heart'), 'visibility', S > 7.2 && S < 9 ? 'visible' : 'hidden'); css($('#heart'), 'opacity', fx(1 - step(8.13, 8.41, S))); css(heart[0], '--w', fx(step(7.22, 7.62, S))); css(heart[1], 'opacity', fx(step(7.5, 7.76, S))); css(heart[2], '--w', fx(step(7.64, 8.04, S)));
  for (const [n, seen] of [[intro, o <= .999], [$('#heart'), S > 7.2 && S < 9], [$('#farewell'), S > LAKE]]) n.classList.toggle('away', !seen);
  const big = ends();
  parts.forEach((r, i) => { r.arts = r.arts || [...r.n.querySelectorAll('.art')];
    const q = S - FIRST - i * STAY, last_ = i === parts.length - 1, on = q > (i ? -.8 : -.75) && q < (last_ ? 1.08 : STAY); css(r.n, 'visibility', on ? 'visible' : 'hidden'); const near = q > -1.4 && q < STAY + .9; r.n.classList.toggle('near', near); r.n.classList.toggle('live', on); hangArch(r, near); if (!on) return;
    const e = step(-.8, 0, q), l = last_ ? 0 : clamp((q - HOLD) / (STAY - HOLD));
    if (!i) css(r.n, 'clipPath', e < 1 ? `circle(${fx(clamp((q + .75) / .7) ** 2.2 * 75)}% at 50% 50%)` : 'none');
    css(r.frame, 'transformOrigin', l > 0 || !i ? '50% 58%' : '50% 100%'); css(r.frame, 'transform', `scale(${fx(l > 0 ? 1 + (big - 1) * l ** 2.3 : i ? .94 + .06 * step(-.8, -.35, q) : 1.3 - .3 * e)})`);
    css(r.ground, 'opacity', fx(1 - step(.1, .64, l))); css(r.inside, 'opacity', fx(1 - step(0, .36, l))); css(r.inside, 'transform', `scale(${fx(1 + Math.min(l, .24) * .5)})`);
    const late = !i ? 0 : r.n.id === 'letter' ? .42 : last_ ? .24 : .32; // each room opens in turn: first the wall, then what stands before it, never one through the other
    if (r.h) css(r.h, '--w', fx(step(-.64 + late, -.3 + late, q))); r.lines.forEach((n, j) => rise(n, step(-.62 + j * .03 + late, -.36 + j * .03 + late, q))); if (r.art) r.arts.forEach(n => rise(n, step(-.72 + late, -.32 + late, q), 6)); if (r.lamps) css(r.lamps, 'transform', `translate3d(0,${fx((1 - step(-.74 + late, -.25 + late, q)) * -34)}vh,0)`);
    r.stage.forEach(n => css(n, 'opacity', fx(step(-.42, -.08, q)))); // the palace, the map and the wardrobe wait for a clear wall too
    r.arts.forEach(n => css(n, '--o', fx(step(-.55 + (last_ ? 0 : late / 2), .15 + (last_ ? 0 : late / 2), q))));
    if (r.rail) { const w = clamp(walk / WALK) * (LOOKS - 1), k = Math.min(LOOKS - 2, w | 0); css(r.rail, '--at', fx(k + step(.24, .76, w - k))); }
    if (r.n.id === 'letter') words.forEach((w, j) => { const a = step(-.55 + j * .007 + late, -.35 + j * .007 + late, q); css(w, 'opacity', fx(.12 + .88 * a)); }); if (r.n.id === 'letter') { const c = step(-.45, .34, q); css(jhoola, 'opacity', fx(step(-.42, -.08, q))); css(jhoola, '--a', fx(3.4 * (1 - c) * Math.cos(c * 5)) + 'deg'); } // it is already hanging there, and comes to rest
    if (r.pin) { const a = clamp((q + .4 - late) / .35), y = 1 - (1 - a) ** 3; css(r.pin, 'transform', `translate3d(0,${fx((y - 1) * 26)}vh,0)`); css(r.pin, 'opacity', fx(step(0, .3, a))); }
    if (r.sun) css(r.sun, 'opacity', fx(step(-.08, 0, q))); // behind the palace: never seen through it
    if (r.map) { const a = step(-.72 + late, -.25 + late, q); for (const n of r.stage) css(n, 'transform', `translate3d(0,${fx((1 - a) * 8)}vh,0)`); css(r.map.querySelector('img'), 'transform', `scale(${fx(1.25 - .25 * a)})`); }
    if (r.n.id === 'mehendi') hands.forEach((h, j) => css(h, '--d', fx(step(-.62 + j * .02 + late, -.3 + j * .025 + late, q))));
  });
  // the curtain of the opening is drawn over the wardrobe, and parts again on the lake at night
  const z = S - LAKE, shut = z < 1.1 ? step(.12, .95, z) : 1 - step(1.24, 2.2, z); css(drape, 'visibility', shut > .002 ? 'visible' : 'hidden'); if (shut > .002) [...drape.children].forEach((n, i) => css(n, 'transform', `translate3d(${fx((1 - shut) * (i ? 62 : -62))}%,0,0) scaleX(${fx(.3 + .7 * shut)})`));
  css($('#farewell'), 'visibility', z > 3 ? 'visible' : 'hidden'); css(bye[0], '--w', fx(step(3.1, 3.65, z))); rise(bye[1], step(3.5, 3.8, z)); rise(bye[2], step(3.7, 4, z));
}

/* henna: every line is drawn on as you scroll */
{ const fingers = [['M66 172L46 84', 25], ['M88 158L80 40', 26], ['M112 158L114 34', 26], ['M134 168L146 62', 23], ['M62 232Q30 206 12 168', 27]], palm = 'M56 158C48 200 50 232 70 262L70 306L134 306L134 262C152 236 154 200 146 162Z', s = [];
  for (const [w, col] of [[6, '#7a3b22'], [0, '#e3a678']]) { s.push(`<path d="${palm}" fill="${col}" stroke="${col}" stroke-width="${w + 8}" stroke-linejoin="round"/>`); fingers.forEach(([d, t]) => s.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${t + w}" stroke-linecap="round"/>`)); }
  const line = (d, w = 2.4) => s.push(`<path class="h" pathLength="1" d="${d}" stroke-width="${w}"/>`), ring = (x, y, r) => `M${x} ${y - r}a${r} ${r} 0 1 1 -.1 0`, P = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)].map(v => v.toFixed(1)).join(' ');
  const cx = 101, cy = 206; line(ring(cx, cy, 5), 5); line(ring(cx, cy, 11)); for (const [n, r0, r1, f] of [[8, 11, 25, .39], [14, 27, 39, .22]]) { let d = ''; for (let i = 0; i < n; i++) { const a = i / n * TAU; d += `M${P(cx, cy, r0, a - f)}Q${P(cx, cy, r1, a - f)} ${P(cx, cy, r1 + 3, a)}Q${P(cx, cy, r1, a + f)} ${P(cx, cy, r0, a + f)}`; } line(d); if (n === 8) line(ring(cx, cy, 27.5)); }
  const tips = [[46, 84, 66, 172], [80, 40, 88, 158], [114, 34, 112, 158], [146, 62, 134, 168], [12, 168, 40, 212]]; tips.forEach(([x, y, X, Y]) => { const a = Math.atan2(Y - y, X - x), c = Math.cos(a), n = Math.sin(a), at = (u, v) => `${(x + c * u - n * v).toFixed(1)} ${(y + n * u + c * v).toFixed(1)}`; line(`M${at(-3, 0)}L${at(9, 0)}`, 17); line(`M${at(24, -10)}L${at(24, 10)}M${at(29, -10)}Q${at(37, 0)} ${at(29, 10)}`); line(`M${at(40, 0)}q${(-n * 7).toFixed(1)} ${(c * 7).toFixed(1)} ${(c * 14).toFixed(1)} ${(n * 14).toFixed(1)}q${(n * 7).toFixed(1)} ${(-c * 7).toFixed(1)} ${(-c * 14).toFixed(1)} ${(-n * 14).toFixed(1)}M${at(60, 0)}l${(c * 14).toFixed(1)} ${(n * 14).toFixed(1)}`); });
  line('M68 262H136M68 268H136'); let d = ''; for (let i = 0; i < 6; i++) d += `M${69 + i * 11} 270q5.5 14 11 0`; line(d); s.push('<path d="M62 292H142M62 304H142" stroke="#efb352" stroke-width="7" stroke-linecap="round"/><path d="M62 298H142" stroke="#c2183c" stroke-width="5" stroke-linecap="round"/>');
  const one = (c, t) => `<svg class="hand${c}" viewBox="0 0 400 300"><g transform="${t}">${s.join('')}</g></svg>`, svg = one('', 'translate(-8 0) rotate(5 100 306)') + one(' two', 'translate(408 0) scale(-1 1) rotate(5 100 306)'); document.querySelectorAll('.hands').forEach(n => { n.innerHTML = svg; }); }
{ const wide = matchMedia('(min-aspect-ratio:3/4)'), go = () => { if (wide.matches) { wide.removeEventListener('change', go); widen(); tick = 0; } }; wide.addEventListener('change', go); queueMicrotask(go); }
const hands = [...document.querySelectorAll('.art:not(.beside) .hands .h')], half = hands.length / 2; hands.splice(0, hands.length, ...hands.map((h, i) => [i % half, h]).sort((a, b) => a[0] - b[0]).map(a => a[1]).reduce((o, h, i) => { i % 2 ? o[o.length - 1].push(h) : o.push([h]); return o; }, []).map(pair => ({ pair, style: { setProperty: (k, v) => pair.forEach(h => h.style.setProperty(k, v)) } })));

/* the painted map opens Google Maps */
const mapBox = $('.map'), spot = encodeURIComponent(mapBox.dataset.place); $('.go').href = mapBox.href = `https://www.google.com/maps/search/?api=1&query=${spot}`;

/* the timer runs to the first moment of the wedding, and bows out once it has begun */
{ const box = $('.timer'), until = Date.parse(box.dataset.until), names = [['day', 86400, 1e6], ['hour', 3600, 24], ['min', 60, 60], ['sec', 1, 60]], left = () => Math.floor((until - Date.now()) / 1000);
  if (left() > 0) { const cells = names.map(([n]) => { const d = document.createElement('div'), b = d.appendChild(document.createElement('b')), w = d.appendChild(document.createElement('span')); box.append(d); return { n, b, w }; });
    const run = () => { const s = left(); if (s <= 0) { box.replaceChildren(); return; }
      names.forEach(([n, unit, wrap], i) => { const v = Math.floor(s / unit) % wrap, t = String(v).padStart(2, '0'), c = cells[i]; if (c.t === t) return; const fresh_ = c.t === undefined || c.t.length !== t.length; if (fresh_) c.b.replaceChildren(...[...t].map(() => document.createElement('i')));
        [...t].forEach((x, k) => { const d = c.b.children[k]; if (d.textContent === x) return; d.textContent = x; if (!fresh_ && !still && box.style.opacity > .5) d.animate([{ transform: 'translateY(-.32em)', opacity: .1 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' }); }); c.t = t; c.w.textContent = v === 1 ? n : n + 's'; });
      setTimeout(run, 1000 - (((Date.now() - until) % 1000) + 1000) % 1000 + 8); }; run(); } }

/* the petals behind Ganesh ji, and the flowers showered on him */
$('.fan').innerHTML = [-6, 6, -5, 5, -4, 4, -3, 3, -2, 2, -1, 1, 0].map(k => `<img style="--k:${k}" data-src="img/ganesh-petal${Math.abs(k) % 2}.webp" alt="">`).join('');
document.querySelectorAll('.shower').forEach(n => { const c = n.dataset.c.split(' '), N = +n.dataset.n; n.innerHTML = Array.from({ length: N }, (_, i) => { const t = 7 + i * 5 % 7 * .7; return `<i style="--x:${(i * 37 + 5) % 97}%;--z:${(1.3 + i * 7 % 5 * .22).toFixed(2)};--t:${t.toFixed(1)}s;--d:${(n.classList.contains('sparks') ? -(i * 7 % 4) * .6 - (i * 5 % 9) * .03 : -i * 1.37).toFixed(2)}s;--c:${c[i % c.length]}"></i>`; }).join(''); });
/* haldi: the bowl fills with marigolds; vivah: leaves of the kalash; reception: the peacock's train; venue: birds and light on the lake */
{ const set = (q, h) => { $(q).innerHTML = h; }, img = (n, st, c = '') => `<img class="${c}" style="${st}" data-src="img/${n}.webp" alt="">`, fl = []; for (let i = 0; i < 19; i++) { const a = i / 19 * TAU * 3.1, r = Math.sqrt((i + .5) / 19); fl.push([(380 + Math.cos(a) * r * 262 - 37) / 7.6, (182 + Math.sin(a) * r * 44 - 37) / 4.6, i]); }
  set('.float', fl.sort((a, b) => a[1] - b[1]).map(([x, y, i]) => img('mari' + (i % 5 ? i % 2 : 2), `--x:${x.toFixed(1)}%;--y:${y.toFixed(1)}%;--d:${(-i * .83).toFixed(2)}s`)).join('') + [[24, 36, 0], [58, 40, 1.6], [42, 33, 3.2]].map(([x, y, d], i) => `<i style="--x:${x}%;--y:${y}%;--d:${d}s"></i>` + img('mari' + i, `--x:${x}%;--y:${y}%;--d:${d}s`, 'drop')).join(''));
  set('.sprigs', [[-72, .81], [72, .81], [-47, .95], [47, .95], [-23, 1], [23, 1]].map(([k, s], i) => img('leaf', `--k:${k}deg;--s:${s};--d:${-i * .7}s`)).join(''));
  const f = []; for (let i = 0; i < 17; i++) f.push([-96 + i * 12, 1]); for (let i = 0; i < 14; i++) f.push([-84.5 + i * 13, .74]); set('.train', f.map(([k, s], i) => img('feather', `--k:${k}deg;--s:${s};--d:${(-i * .23).toFixed(2)}s`)).join(''));
  set('.birds', [[17, 4.2, -2], [20, 3.2, -3.1], [15, 2.8, -4], [24, 3.6, -13], [21.500, 2.6, -14.2]].map(([y, z, d]) => `<svg style="--y:${y}%;--z:${z};--d:${d}s" viewBox="0 0 60 30"><path d="M3 5Q18 3 30 17Q42 3 57 5"/></svg>`).join(''));
  set('.glints', Array.from({ length: 14 }, (_, i) => `<i style="--x:${(i * 41 + 7) % 88}%;--y:${8 + i * 6.3}%;--z:${(3 + i * 5 % 7).toFixed(1)};--d:${(-i * .47).toFixed(2)}s"></i>`).join('')); }

/* music: it begins with the guest's first touch, swipe included, since browsers allow no sound before one, and the note turns it off and on.
   the first piece is ready before the curtain, and the rest follow one by one, so nothing waits for the whole song.
   every start, stop, repeat and change of tab is a slow swell, never a cut. over the last scene each firework is heard, softly, from its own side of the sky */
let burst = () => { }, readyMusic = () => { }, fetchSong = () => { };
let rustle = () => { };
let started = false; // nothing plays until the guest says so
// a button answers when the finger lifts from it, even one that trembled on the way
const press = (b, f) => { let done = -1e9; b.addEventListener('pointerup', e => { const r = b.getBoundingClientRect(); if (e.button || e.clientX < r.left - 14 || e.clientX > r.right + 14 || e.clientY < r.top - 14 || e.clientY > r.bottom + 14) return; done = performance.now(); f(); }); b.addEventListener('click', () => { if (performance.now() - done > 600) f(); }); };
{ const btn = $('#music'), Ctx = window.AudioContext || window.webkitAudioContext, FULL = .28, SKY = .42, SILK = .2, LEAD = 1.1; let ctx, gain, sky, cloth, shots, clip, begun = false, wanted = true, asked = false, off = 0, last = 0; btn.hidden = !Ctx; // LEAD: the recording is silent until here
  // the song comes in eleven pieces, each beginning a second before the last one ends. only the next one is ever needed, and a lost piece is asked for until it comes
  const PIECES = 11, EACH = 18, bytes = [], nap_ = ms => new Promise(r => setTimeout(r, ms));
  const fetched = k => bytes[k] ||= (async () => { for (let n = 0; ; n++) { try { const r = await fetch(`audio/song-${k}.mp3`); if (r.ok) return await r.arrayBuffer(); } catch { } await nap_(Math.min(6000, 700 * 1.6 ** n)); } })();
  const piece = async k => { for (let n = 0; ; n++) { try { const b = (await fetched(k)).slice(0); return await new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)); } catch { delete bytes[k]; await nap_(Math.min(6000, 1000 * 1.6 ** n)); } } };
  readyMusic = () => { if (Ctx) { wake(); clip ||= piece(0); clip.then(() => { if (started && !begun && !asked && ctx.state === 'running') { quiet(); play(2.4, 1); } }); } return clip; };
  fetchSong = async () => { if (Ctx) for (let k = 1; k < PIECES; k++) await fetched(k); };
  const fade = (v, secs, soft = 1.6) => { const t = ctx.currentTime, a = gain.gain.value, up = v > a, c = new Float32Array(129); // slow at both ends, and gentlest near silence, where the ear is keenest
    for (let i = 0; i < 129; i++) { const x = (up ? i : 128 - i) / 128; c[i] = Math.min(a, v) + Math.abs(v - a) * (x * x * (3 - 2 * x)) ** soft; } gain.gain.cancelScheduledValues(t); gain.gain.setValueCurveAtTime(c, t + .01, secs); };
  const report = k => { // one distant firework: a soft thud, its roll across the water, then falling crackle
    const rate = 24000, len = rate * 2.4 | 0, buf = ctx.createBuffer(1, len, rate), d = buf.getChannelData(0); let seed = 11 + k * 97, lo = 0, lo2 = 0, roll = 0, ph = 0, spark = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < len; i++) { const t = i / rate, n = rnd() * 2 - 1, cut = .05 + .2 * Math.exp(-t * 9); lo += (n - lo) * cut; lo2 += (lo - lo2) * cut; roll += (n - roll) * .035; ph += TAU * (52 + k * 5 + 85 * Math.exp(-t * 16)) / rate;
      if (t > .3 && t < 2 && rnd() < .0021 * (2.1 - t)) spark = .35 + rnd() * .65; spark *= .982;
      d[i] = Math.min(1, t / .006) * (Math.sin(ph) * .5 * Math.exp(-t * 7) + lo2 * 2.3 * Math.exp(-t * 6.5) + roll * 1.1 * Math.exp(-t * 2.3)) + n * spark * .15 * Math.exp(-(t - .3) * 1.1); d[i] *= Math.min(1, (2.4 - t) * 4); }
    return buf; };
  burst = (x, near) => { if (!wanted || !shots || ctx.state !== 'running' || near < .05 || ctx.currentTime - last < .5) return; const t = last = ctx.currentTime, src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner && ctx.createStereoPanner(); src.buffer = shots[Math.random() * shots.length | 0]; src.playbackRate.value = .85 + Math.random() * .35; g.gain.value = near * (.55 + Math.random() * .45);
    src.connect(g); if (p) { p.pan.value = clamp(x, -1, 1) * .7; g.connect(p).connect(sky); } else g.connect(sky); src.start(t + .12); };
  rustle = (secs = 1.5) => { if (!wanted || !ctx || ctx.state !== 'running') return; const t = ctx.currentTime, sr = ctx.sampleRate, n = sr * secs | 0, buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0); let lo = 0, fold = 0, to = 1;
    for (let i = 0; i < n; i++) { if (i % (sr * .055 | 0) === 0) to = .35 + Math.random() * .65; fold += (to - fold) * .0011; const w = Math.random() * 2 - 1; lo += (w - lo) * .32; d[i] = (lo * .8 + w * .2) * fold * Math.sin(Math.PI * (i / n) ** .7) ** 1.6; } // the folds catch and slip as they are drawn
    const src = ctx.createBufferSource(), hi = ctx.createBiquadFilter(), top = ctx.createBiquadFilter(); hi.type = 'highpass'; hi.frequency.value = 650; top.type = 'lowpass'; top.frequency.setValueAtTime(1900, t); top.frequency.linearRampToValueAtTime(4200, t + secs * .5); top.frequency.linearRampToValueAtTime(1700, t + secs); src.buffer = buf; cloth.gain.cancelScheduledValues(t); cloth.gain.setValueAtTime(SILK, t); src.connect(hi).connect(top).connect(cloth); src.start(t); };
  // the same second is in both pieces, sample for sample, so one hands over to the next without a seam
  const sing = async () => { for (let round = 0; ; round++) { let base = 0, done = null;
    for (let k = 0; k < PIECES; k++) { const buf = k ? await piece(k) : await clip, now_ = ctx.currentTime, src = ctx.createBufferSource(), env = ctx.createGain(), g = env.gain, last_ = k === PIECES - 1; let at = base + k * EACH, from = 0, rise = .5, wait = .3;
      if (!k) { at = now_ + (round ? .9 : .03); base = at - LEAD; from = LEAD; rise = round ? 4 : .05; wait = 0; } else if (at < now_ + .02) { at = now_ + .05; base = at - k * EACH; rise = 1.6; wait = 0; } // a piece that came late picks the tune up where it was left
      src.buffer = buf; src.connect(env).connect(gain); g.setValueAtTime(0, at); g.setValueAtTime(0, at + wait); g.linearRampToValueAtTime(1, at + wait + rise);
      const end = at + buf.duration - from; if (last_) { g.setValueAtTime(1, end - 9); g.setTargetAtTime(0, end - 9, 1.8); } else { const x = base + (k + 1) * EACH; g.setValueAtTime(1, x + .3); g.linearRampToValueAtTime(0, x + .8); }
      const over = new Promise(r => { src.onended = r; }); src.start(at, from); if (done) await done; done = over; } // when the one before has ended, make the next ready: never more than two in hand
    await done; } };
  const begin = () => { begun = true; shots = [0, 1, 2, 3].map(report); sing(); };
  const show = v => { wanted = v; btn.setAttribute('aria-pressed', v); };
  const play = async (secs = 4, soft) => { show(true); clearTimeout(off); ctx.resume(); try { readyMusic(); await clip; if (!wanted) return; if (!begun) begin(); sky.gain.setTargetAtTime(SKY, ctx.currentTime, .6); fade(FULL, secs, soft); } catch { show(false); } };
  const hush = (secs = 4) => { fade(0, secs); cloth.gain.setTargetAtTime(0, ctx.currentTime, .15); sky.gain.setTargetAtTime(0, ctx.currentTime, secs / 5); clearTimeout(off); off = setTimeout(() => { ctx.suspend(); }, secs * 1000 + 150); };
  const wake = () => { if (!ctx) { ctx = new Ctx(); [gain, sky, cloth] = [0, 0, 0].map(() => { const g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination); return g; }); ctx.addEventListener('statechange', revive); } };
  // a call, a lock screen or a battery saver can halt the sound: whenever it may, it takes itself up again
  const revive = () => { if (begun && wanted && !document.hidden && ctx.state !== 'running') ctx.resume().catch(() => { }); }; for (const n of ['pointerup', 'touchend', 'focus', 'pageshow']) addEventListener(n, revive, true);
  press(btn, () => { quiet(); wake(); asked = true; if (wanted && begun) { show(false); hush(); } else begun ? play() : play(2.4, 1); });
  const first = e => { if (btn.contains(e.target) || !started && !$('#start').contains(e.target) || navigator.userActivation && !navigator.userActivation.hasBeenActive) return; quiet(); wake(); play(2.4, 1); }, taps = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'], quiet = () => taps.forEach(n => removeEventListener(n, first, true)); if (Ctx) taps.forEach(n => addEventListener(n, first, true));
  document.addEventListener('visibilitychange', () => { if (begun && wanted) document.hidden ? hush(1.5) : play(4); }); }

/* ---------- everything first ----------
   nothing moves until everything is here: every painting, both typefaces, the 3D lake and the start of the song.
   a lotus opens inside a ring of marigolds as they arrive, and only then is the curtain shown */
const later = (p, ms) => Promise.race([p.catch(() => { }), new Promise(r => setTimeout(r, ms))]); let ready = false, arrive; const arrived = new Promise(r => { arrive = r; }); // the whole song is long, so it never competes with a picture
const ART = 'bay0 bay1 bay2 buta buttis couple couple-her-lids couple-his-lids curtain dhol diya drop-emerald drop-ruby feather floor frame-blessing frame-dress frame-haldi frame-letter frame-map frame-mehendi frame-reception frame-sangeet frame-venue frame-vivah ganesh-body ganesh-ear ganesh-feet ganesh-lids ganesh-petal0 ganesh-petal1 ganesh-trunk gilt kalash lantern leaf light look0 look1 look2 look3 look4 map mari0 mari1 mari2 marigold pair0 pair1 pair2 palace peabody screen skyline stick strand tassel throne-back throne-front urli'.split(' ').map(n => `img/${n}.webp`);
const furnish = async r => { r.wall = await picture(`img/frame-${r.n.id}.webp`).catch(() => null); r.frame.dataset.on = 1;
  r.n.querySelectorAll('.palace').forEach(n => { n.style.backgroundImage = 'url(img/palace.webp)'; });
  await Promise.all([...r.n.querySelectorAll('[data-src]')].map(async n => { const u = n.dataset.src; n.removeAttribute('data-src'); if (await picture(u).catch(() => null)) { n.src = u; await n.decode().catch(() => { }); } })); };
{ const seed = $('#loader'), jobs = [...ART.map(u => [picture(u), 1]), [Promise.all(['Elsie', 'Tenor'].map(f => document.fonts.load(`20px ${f}`))), 1], [later(readyMusic() || Promise.resolve(), 25000), 5], [paint ? later(paint.world, 45000) : Promise.resolve(), 4], ...parts.map(r => [furnish(r), .5])];
  let got = 0, seen = 0, then = performance.now(); const from = then, LEAST = 2000; // never shorter than two seconds, and as long as it takes beyond that
  const all = jobs.reduce((a, [, w]) => a + w, 0); jobs.forEach(([p, w]) => p.catch(() => { }).then(() => { got += w; }));
  const grow = now_ => { const d = Math.min(.05, (now_ - then) / 1000), real = Math.min(got / all, (now_ - from) / (LEAST - 450)); then = now_; seen = Math.min(real, seen + Math.max((real - seen) * 9, .12) * d); seed.style.setProperty('--p', seen.toFixed(4)); seed.setAttribute('aria-valuenow', Math.round(seen * 100));
    if (seen < .9999) return requestAnimationFrame(grow); setTimeout(() => { const n = place_.back(); if (n !== null) { aim = came = n; at = stops[n]; rested = 0; begin_(); } awake(); ready = true; tick = 0; arrive(); fetchSong(); document.documentElement.classList.add('ready'); setTimeout(() => seed.remove(), 1600); }, 450); }; requestAnimationFrame(grow); }

/* ---------- one loop ---------- */
const rail = $('.rail'); let at = null, swing = 0, S = null, t0 = 0, clock = 0, wind = 0, idle = 0, on = false, slow = 0, n = 0, tick = 0;
/* the story tells itself: each scene stays long enough to be read, then opens onto the next. pause holds it, play takes it up again.
   a swipe still turns one scene, forwards or back, for a guest who would like to look again; a stray tap does nothing */
const stops = [8.1, ...rooms.slice(0, DRESS).map((_, i) => FIRST + i * STAY + .35), ...Array.from({ length: LOOKS }, (_, k) => LAST + k * WALK / (LOOKS - 1)), ...rooms.slice(DRESS + 1).map((_, i) => LAST + (i + 1) * STAY + WALK + .35), END + WALK], SLOW = 5.8;
let aim = -1, came = -1, pace = 0, rested = 0, playing = true, held = false; // aim: the stop being walked to; -1 is the welcome
const goal = () => aim < 0 ? 0 : stops[aim], settled = () => rested > (aim === 0 ? .9 : .5);
// how long each scene is held, in seconds: the names, the blessing, the letter, five functions, the venue, its map, then the outfits
const STAYS = [3.8, 6.2, 7.8, 6.6, 6.6, 6.6, 6.6, 6.6, 4.8, 7, ...Array.from({ length: LOOKS }, (_, k) => k ? 3.1 : 4)], END_ = stops.length - 1;
const show_ = v => { playing = v; const b = $('#play'); b.classList.toggle('paused', !v); b.setAttribute('aria-label', v ? 'Pause' : 'Play'); };
const begin_ = () => { started = true; document.documentElement.classList.add('started'); };
const again = () => { const v = $('#veil'); v.classList.add('down'); setTimeout(() => { came = -1; aim = 0; at = 0; pace = rested = 0; held = false; wakeUp(); setTimeout(() => v.classList.remove('down'), 250); }, 850); };
press($('#start'), () => { if (started || !ready) return; begin_(); if (document.activeElement === $('#start')) $('#play').focus({ preventScroll: true }); came = -1; aim = 0; rested = 0; pace *= .25; wakeUp(); });
press($('#play'), () => { if (!started || at === null) return; if (playing) { show_(false); // paused on the way: a room goes back to, or on to, whichever scene is nearer; the long walks simply stop where they are
    if (at !== goal()) { if (came < 0 || aim === END_ || came === END_) held = true; else if (Math.abs(at - stops[came]) < Math.abs(stops[aim] - at) * .82) { [aim, came] = [came, aim]; rested = 0; pace *= .25; } } }
  else { show_(true); held = false; if (aim === END_ && at === goal()) again(); else if (rested > 1) rested = Math.max(rested, (STAYS[aim] || 0) - .8); } wakeUp(); });
const step1 = d => { if (!started) return; if (held) { if (d > 0) held = false; return wakeUp(); } const to = clamp(aim + d, 0, END_); if (to === aim || !ready || at === null || !settled()) return; came = aim; aim = to; rested = 0; pace *= .25; wakeUp(); };
{ let id = null, x0 = 0, y0 = 0, used = false, touches = new Set();
  addEventListener('pointerdown', e => { if (e.button) return; if (e.target.closest('button')) { id = null; used = false; return; } touches.add(e.pointerId); if (touches.size > 1) { used = true; return; } id = e.pointerId; x0 = e.clientX; y0 = e.clientY; used = false; });
  addEventListener('pointermove', e => { if (e.pointerId !== id || used) return; const dx = x0 - e.clientX, dy = y0 - e.clientY, far = Math.abs(dx) > Math.abs(dy) ? dx : dy; if (far > 16 || far < -32) { used = true; step1(Math.sign(far)); } }); // back asks for a little more, so an unsteady tap never goes back
  const lift = e => { touches.delete(e.pointerId); if (e.pointerId !== id) return; id = null; };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  addEventListener('click', e => { if (used && e.detail) { e.preventDefault(); e.stopPropagation(); } }, true); addEventListener('dragstart', e => e.preventDefault()); // a swipe that begins on the map stays a swipe
  addEventListener('touchmove', e => { if (e.touches.length < 2 && e.cancelable) e.preventDefault(); }, { passive: false }); }
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const on_ = e.target.closest && e.target.closest('a,button'), d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key] || 0; if (!on_ && !e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); $(started ? '#play' : '#start').click(); } if (d) { e.preventDefault(); if (!e.repeat) step1(d); } });
// one turn of a wheel is one scene too, and a trackpad's glide counts once
{ let last = 0, size = 0; addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); const v = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX, now_ = performance.now(), a = Math.abs(v), glide = now_ - last < 120 && a <= size * 1.3; last = now_; size = a; if (!glide && a > 1) step1(Math.sign(v)); }, { passive: false }); }
const place_ = { key: 'page', keep() { try { sessionStorage.setItem(this.key, `${aim} ${Date.now()} ${+playing}`); } catch { } }, clear() { try { sessionStorage.removeItem(this.key); } catch { } },
  back() { try { const [n, t, p] = (sessionStorage.getItem(this.key) || '').split(' ').map(Number); this.clear(); if (p === 0) show_(false); return Date.now() - t < 36e5 * 6 && Number.isInteger(n) && n >= 0 && n < stops.length ? n : null; } catch { return null; } } };
let gone_ = false, shut = false; $('.go').addEventListener('click', () => { gone_ = true; }); // closing or reloading the page starts afresh; being dropped, or leaving through the map, does not
document.addEventListener('visibilitychange', () => { if (!ready) return; if (document.hidden) { if (!shut) place_.keep(); } else { place_.clear(); gone_ = false; rested = Math.min(rested, 1); } }); addEventListener('pagehide', () => { if (!gone_) { shut = true; place_.clear(); } }); addEventListener('pageshow', () => { shut = false; });
// the screen stays lit while the invitation is being read, and may sleep again after five quiet minutes
let lamp = null, dusk = 0; const awake = () => { clearTimeout(dusk); dusk = setTimeout(() => { if (lamp) lamp.release().catch(() => { }); lamp = null; }, 3e5); if (lamp || document.hidden || !navigator.wakeLock) return; lamp = 1; navigator.wakeLock.request('screen').then(l => { lamp = l; l.addEventListener('release', () => { if (lamp === l) lamp = null; }); }, () => { lamp = null; }); };
addEventListener('pointerdown', () => { if (ready) awake(); }); document.addEventListener('visibilitychange', () => { if (ready && !document.hidden) awake(); });
const board = $('.board'), drops = [...document.querySelectorAll('.tassel-drop')].map((n, i) => ({ n, a: 0, v: 0, k: 30 + i * 37 % 17 })); let lean = 5, leanV = 0, turn_ = 0, turnV = 0, shove = 0;
addEventListener('pointermove', e => { if (S !== null && S < .62) shove += clamp(e.movementX || 0, -30, 30); }, { passive: true }); // a finger or a mouse brushing past sets it swinging
const swingBoard = dt => { const air = Math.sin(clock * .83) * Math.sin(clock * .31 + 1) * 5 + Math.sin(clock * 2.1) * 1.6, push = shove; shove = 0;
  leanV += (-lean * 4.2 - leanV * .42 + air) * dt + push * .16; lean = clamp(lean + leanV * dt, -9, 9); turnV += (-turn_ * 2.6 - turnV * .5 + Math.sin(clock * .57 + 2) * 26) * dt + push * .5; turn_ = clamp(turn_ + turnV * dt, -24, 24);
  css(board, 'transform', `perspective(900px) rotate(${lean.toFixed(3)}deg) rotateY(${turn_.toFixed(2)}deg)`); for (const d of drops) { d.v += ((-lean * 1.5 - d.a) * d.k - d.v * 1.5) * dt - leanV * .5 * dt * 8; d.a = clamp(d.a + d.v * dt, -26, 26); css(d.n, 'transform', `rotate(${d.a.toFixed(2)}deg)`); } };
// each gleam over the gold lettering is one short crossing, then a true rest
addEventListener('animationend', e => { if (e.animationName === 'circlet') gilt.classList.remove('on'); if (!/^ray2?$/.test(e.animationName)) return; const c = e.target.classList; c.add('again'); c.toggle('odd', e.animationName === 'ray'); });
// a room that has come to rest needs looking at only a few times a second; a touch wakes it at once
let nap = 0; const wakeUp = () => { if (nap) { clearTimeout(nap); nap = 0; requestAnimationFrame(frame); } };
function frame(t) {
  if (idle > 150 && S > FIRST + .02 && S < LAKE + HOLD && aim >= 0 && at === goal()) nap = setTimeout(() => { nap = 0; requestAnimationFrame(frame); }, 200); else requestAnimationFrame(frame); const raw = (t - t0) / 1000, dt = Math.min(.05, raw || .016); t0 = t; clock += dt * (still ? .1 : 1);
  const g = goal(); if (at === null) at = g; const old = at, left = Math.abs(g - at), back = g < at;
  if (held) pace *= Math.exp(-dt * 9); // brought gently to a stop
  else { const hall = (at - FIRST) % STAY; // every room opens onto the next at the same unhurried walk
  pace += ((at < FIRST && back ? 3 : at > LAKE + WALK + .02 ? (back ? 1.7 : at > CALM + WALK - .45 && at < CALM + WALK + .2 ? .62 : .85) : at > FIRST + .34 && at < LAST ? (hall > .34 && hall < (back ? .94 : .5) ? (back ? 1.5 : 3) : at > LAST - 1.2 ? .37 : .45) : at >= FIRST && at < LAKE + WALK + HOLD ? 1.9 : at > 8.45 && at < FIRST ? .95 : at > stops[0] - .02 && at < FIRST ? .42 : at > SLOW && at < FIRST ? .52 : at < FIRST ? 1.05 : 3) - pace) * (1 - Math.exp(-dt * 6)); } // unhurried through the opening, and slowest where the lotus opens on the names
  rested = Math.abs(goal() - at) < .04 && ready ? rested + clamp(raw, dt, .3) : 0; if (started && playing && aim >= 0 && at === g) { if (aim === END_) { if (rested > 1) show_(false); } else if (rested > STAYS[aim]) step1(1); } // the last scene rests with play showing, which begins the story again
  const most = still ? 99 : pace * dt;
  at += clamp((g - at) * (still ? 1 : 1 - Math.exp(-dt * 5)), -most, most); if (Math.abs(g - at) < .0004) at = g;
  const was = S, walk = clamp((at - LAST) / WALK) * WALK; S = at - walk; wind += (clamp((at - old) / dt * .8, -1.6, 1.6) - wind) * (1 - Math.exp(-dt * 3));
  if (at !== old && ready && !still) { const L = LAKE + WALK, past = v => old < v && at >= v, before = v => old > v && at <= v; if (past(.1) || before(1) || past(L + .16) || past(L + 1.26) || before(L + 2.1) || before(L + .92)) rustle(at < 2 ? 1.7 : 1.3); } // the silk is heard whenever a curtain is drawn
  besideArch(S > FIRST - .3 && S < LAKE + 1.05); gild(ready && S > FIRST && S < LAKE + HOLD ? parts[Math.floor((S - FIRST) / STAY)] : null, at === g);
  if (at !== old || !tick) score(S, walk); tick++; idle = at === old ? idle + 1 : 0;
  if (S < .62 && !still) swingBoard(dt);
  if (S >= LAST - 1 && S < LAST + STAY && rail) { swing += (wind * 2.6 - swing) * (1 - Math.exp(-dt * 6)); css(rail, '--lean', still ? '0' : swing.toFixed(2)); } // the clothes trail behind the rail
  if (paint && S > FIRST + .02 && S < LAKE + HOLD) paint.wake(); if (!paint || S > FIRST + .02 && S < LAKE + HOLD) return; // the rooms cover the lake: let the GPU rest
  if (idle > 60 && tick % 2) return; // resting: half rate is enough for the ripples
  if (!on) { if (!paint.ready()) return; on = true; canvas.classList.add('on'); const gone = () => $('#poster') && $('#poster').remove(); canvas.addEventListener('transitionend', gone, { once: true }); setTimeout(gone, 4000); }
  paint(S, clock, wind); if (raw < .2 && idle < 30) { slow += raw; if (++n === 40) { if (slow / n > .0215) paint.slower(); slow = n = 0; } }
}
requestAnimationFrame(frame);
