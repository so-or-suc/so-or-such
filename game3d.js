// Grammar Space Race — 3D world (three.js)
import * as THREE from './vendor/three-bundle.js';

const TILE_COL = { S: '#FFD54F', Q: '#2B6CB0', I: '#8A1F45', B: '#2E9E5B', M: '#8A5A2B', E: '#7B3FC4' };
const TILE_LAB = { S: 'START', Q: 'QUESTION', I: 'IMPOSTOR', B: 'BOOST +2', M: 'METEOR −2', E: 'EVENT' };
const TILE_SYM = { S: '▲', Q: '?', I: '!', B: '»', M: '●', E: '★' };
const PITCH = 2.35;

// 40 squares: top 12, right 8, bottom 12, left 8
function tileXY(i) { if (i <= 11) return [i, 0]; if (i <= 19) return [11, i - 11]; if (i <= 31) return [11 - (i - 20), 9]; return [0, 9 - (i - 31)]; }
function tilePos(i) { const [x, y] = tileXY(i); return new THREE.Vector3((x - 5.5) * PITCH, 0, (y - 4.5) * PITCH); }
const ease = { out: k => 1 - Math.pow(1 - k, 3), inOut: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, lin: k => k, back: k => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); } };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function faceTex(mood) {
  return canvasTex(128, 96, (g, w, h) => {
    g.fillStyle = '#0B1633'; g.fillRect(0, 0, w, h);
    if (mood === 'dizzy') {
      g.strokeStyle = '#FF6B6B'; g.lineWidth = 9; g.lineCap = 'round';
      [[30, 28], [82, 28]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18, y + 18); g.moveTo(x + 18, y); g.lineTo(x, y + 18); g.stroke(); });
      g.fillStyle = '#FF6B6B'; g.beginPath(); g.ellipse(64, 72, 10, 8, 0, 0, 7); g.fill();
    } else if (mood === 'happy') {
      g.fillStyle = '#7FFFD4'; g.fillRect(28, 24, 22, 22); g.fillRect(78, 24, 22, 22);
      g.fillStyle = '#0B1633'; g.fillRect(36, 30, 9, 9); g.fillRect(86, 30, 9, 9);
      g.strokeStyle = '#7FFFD4'; g.lineWidth = 7; g.beginPath(); g.moveTo(40, 62); g.lineTo(48, 72); g.lineTo(80, 72); g.lineTo(88, 62); g.stroke();
    } else {
      g.fillStyle = '#FFE066'; g.fillRect(28, 26, 22, 22); g.fillRect(78, 26, 22, 22);
      g.fillStyle = '#0B1633'; g.fillRect(36, 32, 9, 9); g.fillRect(86, 32, 9, 9);
      g.strokeStyle = '#FFE066'; g.lineWidth = 7; g.beginPath(); g.moveTo(44, 70); g.lineTo(84, 70); g.stroke();
    }
  });
}
const FACES = {};
const getFace = m => FACES[m] || (FACES[m] = faceTex(m));
const dotTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const starTex = canvasTex(64, 64, (g) => { g.fillStyle = '#FFD54F'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 30, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.closePath(); g.fill(); g.strokeStyle = '#1E2A4A'; g.lineWidth = 3; g.stroke(); });

function std(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: .15, ...o }); }
const DARK = '#1E2A4A';

function makeRobot(color, ant) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(.9, .75, .62), std(color)); body.position.y = .72; g.add(body);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(.42, .26), std('#ffffff', { roughness: .3 })); panel.position.set(-.12, .76, .315); g.add(panel);
  [['#FF6B6B', .17], ['#7FFFD4', .3]].forEach(([c, x]) => { const l = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), std(c, { emissive: c, emissiveIntensity: 1.2 })); l.position.set(x, .82, .32); g.add(l); });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .16, 12), std('#9AA6B0', { metalness: .7 })); neck.position.y = 1.16; g.add(neck);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.02, .76, .76), std(color)); head.position.y = 1.6; g.add(head);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.8, .54), new THREE.MeshBasicMaterial({ map: getFace('happy') })); screen.position.set(0, 1.6, .385); g.add(screen);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .34, 8), std(DARK)); rod.position.y = 2.15; g.add(rod);
  let tip;
  if (ant === 'triangle') { tip = new THREE.Mesh(new THREE.ConeGeometry(.15, .26, 3), std('#7FE3EA', { emissive: '#2aa', emissiveIntensity: .5 })); tip.position.y = 2.42; }
  else if (ant === 'spiral') { tip = new THREE.Mesh(new THREE.TorusGeometry(.12, .035, 8, 24), std('#FF9EA3')); tip.position.y = 2.42; }
  else if (ant === 'double') { tip = new THREE.Group(); [-.22, .22].forEach(x => { const r = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .34, 8), std(DARK)); r.position.set(x, 2.15, 0); r.rotation.z = -x * 1.4; tip.add(r); const s = new THREE.Mesh(new THREE.BoxGeometry(.16, .12, .12), std('#FF9EA3')); s.position.set(x * 1.5, 2.34, 0); tip.add(s); }); rod.visible = false; }
  else if (ant === 'star') { tip = new THREE.Mesh(new THREE.OctahedronGeometry(.16), std('#FFD54F', { emissive: '#b80', emissiveIntensity: .5 })); tip.position.y = 2.42; }
  else { tip = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), std('#FFD54F', { emissive: '#b80', emissiveIntensity: .5 })); tip.position.y = 2.42; }
  g.add(tip);
  [-1, 1].forEach(s => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .55, 8), std('#9AA6B0', { metalness: .7 })); arm.position.set(s * .6, .72, 0); arm.rotation.z = s * .5; g.add(arm);
    const claw = new THREE.Mesh(new THREE.BoxGeometry(.18, .14, .14), std(DARK)); claw.position.set(s * .76, .48, 0); g.add(claw);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .22, 18), std('#3E4A54')); wheel.rotation.z = Math.PI / 2; wheel.position.set(s * .28, .2, 0); g.add(wheel);
  });
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { screen, tip, head };
  return g;
}
function makeMonster() {
  const g = new THREE.Group();
  const purple = std('#5B2290', { roughness: .4, emissive: '#2a0a45', emissiveIntensity: .6 });
  const core = new THREE.Mesh(new THREE.SphereGeometry(.9, 24, 18), purple); core.position.y = 1.1; g.add(core);
  const spikeM = std('#3A1260');
  for (let i = 0; i < 18; i++) {
    const phi = Math.acos(1 - 2 * (i + .5) / 18), th = Math.PI * (1 + Math.sqrt(5)) * i;
    const dir = new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
    if (dir.z > .55 && Math.abs(dir.y) < .5) continue;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(.18, .55, 8), spikeM);
    sp.position.copy(dir.clone().multiplyScalar(.95)).add(new THREE.Vector3(0, 1.1, 0));
    sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); g.add(sp);
  }
  const eyeM = new THREE.MeshBasicMaterial({ color: '#FF2A2A' });
  [-.32, .32].forEach(x => { const e = new THREE.Mesh(new THREE.SphereGeometry(.17, 16, 12), eyeM); e.position.set(x, 1.32, .78); g.add(e);
    const b = new THREE.Mesh(new THREE.BoxGeometry(.36, .07, .08), std('#14061f')); b.position.set(x, 1.55, .8); b.rotation.z = x > 0 ? .45 : -.45; g.add(b); });
  const mouth = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .1, 24, 1, false, 0, Math.PI), std('#14061f')); mouth.rotation.x = Math.PI / 2; mouth.rotation.z = Math.PI; mouth.position.set(0, .9, .82); g.add(mouth);
  for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(.06, .16, 6), std('#ffffff')); t.position.set(-.3 + i * .12, .86, .88); t.rotation.x = Math.PI; g.add(t); }
  [-1, 1].forEach(s => { const arm = new THREE.Mesh(new THREE.CylinderGeometry(.1, .05, .9, 8), purple); arm.position.set(s * 1, .9, .1); arm.rotation.z = s * 1.1; g.add(arm); });
  g.userData = { eyes: g.children.filter(c => c.material === eyeM) };
  return g;
}
function makeDie() {
  const val = { px: 3, nx: 4, py: 1, ny: 6, pz: 2, nz: 5 };
  const pips = { 1: [[.5, .5]], 2: [[.28, .28], [.72, .72]], 3: [[.28, .28], [.5, .5], [.72, .72]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.28, .28], [.72, .28], [.5, .5], [.28, .72], [.72, .72]], 6: [[.28, .25], [.72, .25], [.28, .5], [.72, .5], [.28, .75], [.72, .75]] };
  const mats = ['px', 'nx', 'py', 'ny', 'pz', 'nz'].map(k => new THREE.MeshStandardMaterial({ roughness: .35, map: canvasTex(128, 128, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#1E2A4A'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 122); g.fillStyle = '#1E2A4A'; pips[val[k]].forEach(([x, y]) => { g.beginPath(); g.arc(x * 128, y * 128, 11, 0, 7); g.fill(); }); }) }));
  const d = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), mats); d.castShadow = true; return d;
}
const DIE_Q = { 1: new THREE.Euler(0, 0, 0), 6: new THREE.Euler(Math.PI, 0, 0), 2: new THREE.Euler(-Math.PI / 2, 0, 0), 5: new THREE.Euler(Math.PI / 2, 0, 0), 3: new THREE.Euler(0, 0, Math.PI / 2), 4: new THREE.Euler(0, 0, -Math.PI / 2) };
function makeRocket() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.7, .8, 2.6, 24), std('#F4F6FA', { metalness: .3 })); body.position.y = 1.6; g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.7, 1.1, 24), std('#E0434C')); nose.position.y = 3.45; g.add(nose);
  const win = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, .1, 20), std('#7FE3EA', { emissive: '#2aa', emissiveIntensity: .6 })); win.rotation.x = Math.PI / 2; win.position.set(0, 2.1, .72); g.add(win);
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(.08, .8, .7), std('#E0434C')); const a = i * Math.PI * 2 / 3; f.position.set(Math.sin(a) * .8, .55, Math.cos(a) * .8); f.rotation.y = a; g.add(f); }
  return g;
}

function makeCar() {
  const g = new THREE.Group();
  const white = std('#F4F6FA', { metalness: .3, roughness: .35 }), blue = std('#1F4FB8'), glass = std('#1B2B4A', { metalness: .8, roughness: .1 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, .55, 1.3), white); body.position.y = .55; g.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.62, .16, 1.32), blue); stripe.position.y = .5; g.add(stripe);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.35, .5, 1.15), glass); cab.position.set(-.15, 1.05, 0); g.add(cab);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.25, .08, 1.1), white); roof.position.set(-.15, 1.33, 0); g.add(roof);
  const red = new THREE.Mesh(new THREE.BoxGeometry(.3, .16, .42), new THREE.MeshBasicMaterial({ color: '#FF2A2A' })); red.position.set(-.15, 1.45, -.24); g.add(red);
  const blu = new THREE.Mesh(new THREE.BoxGeometry(.3, .16, .42), new THREE.MeshBasicMaterial({ color: '#2A6BFF' })); blu.position.set(-.15, 1.45, .24); g.add(blu);
  [[.85, .62], [.85, -.62], [-.85, .62], [-.85, -.62]].forEach(([x, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .2, 18), std('#20242C')); w.rotation.x = Math.PI / 2; w.position.set(x, .28, z); g.add(w); });
  [.42, -.42].forEach(z => { const h = new THREE.Mesh(new THREE.BoxGeometry(.05, .12, .22), new THREE.MeshBasicMaterial({ color: '#FFF6B0' })); h.position.set(1.31, .62, z); g.add(h); });
  const light = new THREE.PointLight('#FF2A2A', 0, 9); light.position.set(-.15, 2, 0); g.add(light);
  g.userData = { red, blu, light };
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function makeCat() {
  // original chubby gray cat built from simple shapes
  const g = new THREE.Group();
  const fur = std('#9EA3B5', { roughness: .9 }), belly = std('#EEF0F5', { roughness: .9 }), dark = std('#2A2E3A'), pink = std('#FF9EB0');
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 24), fur); body.scale.set(1, .9, 1.25); body.position.y = 1.45; g.add(body);
  const bel = new THREE.Mesh(new THREE.SphereGeometry(1.2, 28, 20), belly); bel.scale.set(.9, .8, 1); bel.position.set(0, 1.25, .45); g.add(bel);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.95, 28, 22), fur); head.scale.set(1.12, .95, 1); head.position.set(0, 2.75, 1.25); g.add(head);
  const muz = new THREE.Mesh(new THREE.SphereGeometry(.45, 20, 16), belly); muz.scale.set(1.2, .8, .8); muz.position.set(0, 2.5, 2.05); g.add(muz);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 10), pink); nose.position.set(0, 2.66, 2.38); g.add(nose);
  [-1, 1].forEach(s => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(.36, .6, 4), fur); ear.position.set(s * .6, 3.55, 1.15); ear.rotation.z = -s * .35; g.add(ear);
    const ein = new THREE.Mesh(new THREE.ConeGeometry(.2, .36, 4), pink); ein.position.set(s * .58, 3.5, 1.3); ein.rotation.z = -s * .35; g.add(ein);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.15, 14, 10), dark); eye.scale.set(1, .45, .6); eye.position.set(s * .38, 2.95, 2.08); g.add(eye);
    for (let k = 0; k < 2; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .9, 4), dark); w.rotation.z = Math.PI / 2 + s * (k ? .18 : -.1); w.position.set(s * .72, 2.5 + k * .1, 2.1); g.add(w); }
  });
  const legs = [];
  [[-.75, .8], [.75, .8], [-.75, -.9], [.75, -.9]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(.3, .32, .7, 14), fur); l.position.set(x, .35, z); g.add(l); legs.push(l); const paw = new THREE.Mesh(new THREE.SphereGeometry(.33, 14, 10), belly); paw.scale.y = .5; paw.position.set(x, .05, z + .08); g.add(paw); });
  const tail = new THREE.Group(); tail.position.set(0, 1.6, -1.75); g.add(tail);
  for (let k = 0; k < 7; k++) { const t = new THREE.Mesh(new THREE.SphereGeometry(.22 - k * .012, 12, 10), fur); t.position.set(0, k * .26, -Math.sin(k * .35) * .45); tail.add(t); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { legs, tail, head };
  return g;
}
function makeChicken() {
  const g = new THREE.Group();
  const white = std('#FFFDF5', { roughness: .8 }), red = std('#E23B3B'), yel = std('#F5B829');
  const body = new THREE.Mesh(new THREE.SphereGeometry(.5, 20, 16), white); body.scale.set(.85, .85, 1.1); body.position.y = .75; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.3, 18, 14), white); head.position.set(0, 1.3, .38); g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(.09, .22, 8), yel); beak.rotation.x = Math.PI / 2; beak.position.set(0, 1.27, .7); g.add(beak);
  for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), red); c.position.set(0, 1.6 - Math.abs(k - 1) * .05, .26 + k * .12); g.add(c); }
  const wat = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), red); wat.scale.y = 1.6; wat.position.set(0, 1.12, .62); g.add(wat);
  [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), std('#111')); e.position.set(s * .17, 1.38, .58); g.add(e);
    const wing = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 10), white); wing.scale.set(.3, .7, 1); wing.position.set(s * .44, .8, -.05); g.add(wing); });
  const tailF = new THREE.Mesh(new THREE.ConeGeometry(.22, .45, 8), white); tailF.rotation.x = -2.3; tailF.position.set(0, 1, -.6); g.add(tailF);
  const legs = [-1, 1].map(s => { const l = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .4, 6), yel); l.position.set(s * .16, .2, 0); g.add(l); return l; });
  g.userData = { legs };
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function makeCan() {
  const tex = canvasTex(256, 128, (g) => { const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, '#2BD96B'); gr.addColorStop(.5, '#B6FF3D'); gr.addColorStop(1, '#2BD96B'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#1E2A4A'; for (const x of [40, 168]) { g.beginPath(); g.moveTo(x + 22, 14); g.lineTo(x + 2, 70); g.lineTo(x + 20, 70); g.lineTo(x + 10, 116); g.lineTo(x + 44, 52); g.lineTo(x + 26, 52); g.lineTo(x + 38, 14); g.closePath(); g.fill(); } });
  const g = new THREE.Group();
  const side = new THREE.MeshStandardMaterial({ map: tex, roughness: .3, metalness: .5, emissive: '#1a5a10', emissiveIntensity: .4 }), top = std('#C9D2DA', { metalness: .9, roughness: .25 });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, .72, 24), [side, top, top]); c.position.y = .36; g.add(c);
  const tab = new THREE.Mesh(new THREE.TorusGeometry(.07, .02, 6, 12), top); tab.rotation.x = Math.PI / 2; tab.position.y = .73; g.add(tab);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function makeSlime() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: '#59E83A', emissive: '#1f7a10', emissiveIntensity: .55, roughness: .15, metalness: 0, transparent: true, opacity: .92 });
  const puddle = new THREE.Mesh(new THREE.SphereGeometry(.85, 28, 16), m); puddle.scale.set(1, .16, 1); g.add(puddle);
  [[.35, .2], [-.3, -.25], [.05, .4], [-.4, .3], [.3, -.38]].forEach(([x, z]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(.22 + Math.random() * .12, 14, 10), m); b.scale.y = .45; b.position.set(x, .05, z); g.add(b); });
  const bubbles = [0, 1, 2].map(k => { const b = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), m); b.position.set((Math.random() - .5) * .8, .15, (Math.random() - .5) * .8); g.add(b); return b; });
  g.userData = { bubbles };
  return g;
}

const V2 = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
const goldMat = (env, c = '#C9A13A', r = .22) => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: r, envMap: env, envMapIntensity: 1.3 });
function capsule(r, len, mat) { return new THREE.Mesh(THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(r, len, 6, 14) : new THREE.CylinderGeometry(r, r, len + r * 2, 14), mat); }

function makeHades(env) {
  // original hooded lord of the underworld: flowing robe, open cape, spiked pauldrons, fiery eyes, jeweled crown, ornate two-pronged staff
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const robeM = std('#140C1F', { roughness: .92 }), robe2M = std('#24183A', { roughness: .8, side: THREE.DoubleSide }), innerM = std('#4A0F26', { roughness: .55, side: THREE.DoubleSide });
  const goldM = goldMat(env), ironM = new THREE.MeshStandardMaterial({ color: '#2B2935', metalness: .9, roughness: .3, envMap: env }), boneM = std('#B7B1C4', { roughness: .5 });
  const gemM = new THREE.MeshStandardMaterial({ color: '#FF2A4A', emissive: '#FF0033', emissiveIntensity: 2.2 });
  const soulM = new THREE.MeshBasicMaterial({ color: '#9CFFD8', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false });
  const prof = [[1.34, .02], [1.26, .45], [1.08, 1.2], [.9, 2.05], [.8, 2.6], [.68, 3.0]];
  body.add(new THREE.Mesh(new THREE.LatheGeometry(V2([[0, 0], [1.32, 0], [1.24, .45], [1.06, 1.2], [.88, 2.05], [.78, 2.6], [.66, 3.0], [.4, 3.22], [0, 3.28]]), 48), robeM));
  body.add(new THREE.Mesh(new THREE.LatheGeometry(V2(prof), 16, -.32, .64), innerM));
  [-.32, .32].forEach(an => { const pts = prof.map(([r, y]) => new THREE.Vector3(Math.sin(an) * (r + .01), y, Math.cos(an) * (r + .01))); body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, .035, 6), goldM)); });
  for (let k = 0; k < 4; k++) { const y = .35 + k * .55, r = 1.27 - k * .1; const rune = new THREE.Mesh(new THREE.OctahedronGeometry(.05), gemM); rune.position.set(0, y, r + .02); body.add(rune); }
  const hem = [];
  for (let k = 0; k < 20; k++) { const an = k / 20 * Math.PI * 2, len = .35 + Math.random() * .45; const c = new THREE.Mesh(new THREE.ConeGeometry(.2, len, 5), robeM); c.rotation.x = Math.PI; c.position.set(Math.sin(an) * 1.22, -len / 2 + .05, Math.cos(an) * 1.22); body.add(c); hem.push(c); }
  const belt = new THREE.Mesh(new THREE.TorusGeometry(.97, .07, 8, 40), goldM); belt.rotation.x = Math.PI / 2; belt.position.y = 1.75; body.add(belt);
  const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(.17), gemM); clasp.position.set(0, 1.75, 1.0); clasp.scale.set(1, 1.3, .6); body.add(clasp);
  const cape = new THREE.Group(); body.add(cape);
  cape.add(new THREE.Mesh(new THREE.LatheGeometry(V2([[1.75, .12], [1.58, .9], [1.32, 1.9], [1.12, 2.7], [.99, 3.12], [.6, 3.4]]), 44, .95, Math.PI * 2 - 1.9), robe2M));
  const capeIn = new THREE.Mesh(new THREE.LatheGeometry(V2([[1.73, .14], [1.56, .9], [1.3, 1.9], [1.1, 2.7], [.97, 3.1]]), 44, .95, Math.PI * 2 - 1.9), std('#5A1030', { roughness: .6, side: THREE.BackSide })); cape.add(capeIn);
  for (let k = 0; k < 5; k++) { const an = Math.PI + (k - 2) * .38; const sp = new THREE.Mesh(new THREE.ConeGeometry(.12, .95, 6), robe2M); sp.position.set(Math.sin(an) * .62, 3.58, Math.cos(an) * .62); sp.rotation.set(Math.cos(an) * -.5, 0, Math.sin(an) * .5); body.add(sp); }
  [-1, 1].forEach(sd => { const p = new THREE.Mesh(new THREE.SphereGeometry(.44, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), ironM); p.position.set(sd * .82, 3.08, 0); p.rotation.z = -sd * .5; body.add(p);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(.44, .03, 6, 24), goldM); edge.position.copy(p.position); edge.rotation.set(Math.PI / 2, 0, -sd * .5); body.add(edge);
    for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.06, .34, 6), goldM); sp.position.set(sd * 1.02, 3.33, -.2 + k * .2); sp.rotation.z = -sd * .9; body.add(sp); } });
  const head = new THREE.Group(); head.position.y = 3.62; body.add(head);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(.64, 32, 24), robe2M); hood.scale.set(1, 1.15, 1.05); head.add(hood);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.3, .75, 16), robe2M); tip.position.set(0, .6, -.3); tip.rotation.x = -.75; head.add(tip);
  const voidM = new THREE.Mesh(new THREE.SphereGeometry(.48, 24, 18), new THREE.MeshBasicMaterial({ color: '#030106' })); voidM.scale.set(1, 1.12, .55); voidM.position.z = .34; head.add(voidM);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.5, .07, 10, 32), robe2M); rim.scale.y = 1.15; rim.position.z = .44; head.add(rim);
  const eyeM = new THREE.MeshBasicMaterial({ color: '#FF4433' });
  const eyes = [-1, 1].map(sd => { const e = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), eyeM); e.scale.set(1.7, .65, 1); e.position.set(sd * .16, .04, .58); e.rotation.z = sd * -.25; head.add(e); return e; });
  const eyeLight = new THREE.PointLight('#FF3322', 3, 3.5); eyeLight.position.set(0, 0, .95); head.add(eyeLight);
  const crown = new THREE.Group(); crown.position.y = .55; head.add(crown);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.5, .06, 8, 36), goldM); band.rotation.x = Math.PI / 2; crown.add(band);
  for (let k = 0; k < 11; k++) { const an = k / 11 * Math.PI * 2, h = k % 2 ? .35 : .62; const c = new THREE.Mesh(new THREE.ConeGeometry(.07, h, 6), goldM); c.position.set(Math.sin(an) * .5, h / 2, Math.cos(an) * .5); crown.add(c); }
  [-.5, 0, .5].forEach(an => { const gm = new THREE.Mesh(new THREE.OctahedronGeometry(.075), gemM); gm.position.set(Math.sin(an) * .55, .02, Math.cos(an) * .55); crown.add(gm); });
  function arm(sd) {
    const sh = new THREE.Group(); sh.position.set(sd * .86, 3.0, .05); body.add(sh);
    sh.add(new THREE.Mesh(new THREE.LatheGeometry(V2([[.2, 0], [.24, -.4], [.32, -.9], [.43, -1.25], [.3, -1.27]]), 18), robe2M));
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(.42, .04, 6, 20), goldM); cuff.rotation.x = Math.PI / 2; cuff.position.y = -1.24; sh.add(cuff);
    const hand = new THREE.Group(); hand.position.y = -1.38; sh.add(hand);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), boneM); palm.scale.set(1, 1.2, .6); hand.add(palm);
    for (let f = 0; f < 4; f++) { const fi = new THREE.Mesh(new THREE.CylinderGeometry(.026, .018, .28, 6), boneM); fi.position.set((f - 1.5) * .056, -.21, .03); fi.rotation.x = .3; hand.add(fi);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(.018, .07, 5), std('#2A2333')); claw.position.set((f - 1.5) * .056, -.37, .07); claw.rotation.x = Math.PI + .3; hand.add(claw); }
    const th = new THREE.Mesh(new THREE.CylinderGeometry(.026, .018, .2, 6), boneM); th.position.set(-sd * .12, -.08, .06); th.rotation.z = sd * .8; hand.add(th);
    sh.rotation.set(-.25, 0, sd * .28);
    return { sh, hand };
  }
  const armL = arm(-1), armR = arm(1);
  const staff = new THREE.Group(); staff.position.set(0, -.05, .05); armR.hand.add(staff);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.05, .065, 4.6, 10), ironM); shaft.position.y = .9; staff.add(shaft);
  [-1.1, -.3, .6, 1.6, 2.5].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(.078, .026, 6, 14), goldM); r.rotation.x = Math.PI / 2; r.position.y = y; staff.add(r); });
  const forkY = 3.2;
  const fb = new THREE.Mesh(new THREE.CylinderGeometry(.11, .06, .32, 10), goldM); fb.position.y = forkY; staff.add(fb);
  [-1, 1].forEach(sd => { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, forkY + .1, 0), new THREE.Vector3(sd * .3, forkY + .35, 0), new THREE.Vector3(sd * .34, forkY + .8, 0), new THREE.Vector3(sd * .3, forkY + 1.15, 0)]);
    staff.add(new THREE.Mesh(new THREE.TubeGeometry(c, 20, .045, 8), ironM));
    const tc = new THREE.Mesh(new THREE.ConeGeometry(.085, .34, 8), goldM); tc.position.set(sd * .3, forkY + 1.32, 0); staff.add(tc);
    const barb = new THREE.Mesh(new THREE.ConeGeometry(.05, .2, 6), goldM); barb.position.set(sd * .4, forkY + 1.05, 0); barb.rotation.z = -sd * 2.4; staff.add(barb); });
  const sgem = new THREE.Mesh(new THREE.OctahedronGeometry(.17), new THREE.MeshStandardMaterial({ color: '#C04BFF', emissive: '#9A1BFF', emissiveIntensity: 2.4 })); sgem.position.y = forkY + .45; staff.add(sgem);
  const gemLight = new THREE.PointLight('#B23CFF', 6, 5); gemLight.position.y = forkY + .45; staff.add(gemLight);
  const souls = [0, 1, 2, 3].map(() => { const sp = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), soulM); g.add(sp); return sp; });
  g.traverse(o => { if (o.isMesh && o.material.type === 'MeshStandardMaterial') o.castShadow = true; });
  g.userData = { body, cape, head, eyes, eyeLight, gemLight, sgem, souls, hem, armL, armR, staff, flare: 0, rest: { l: armL.sh.rotation.clone(), r: armR.sh.rotation.clone() } };
  return g;
}
function makePortal() {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.8, 48), new THREE.MeshBasicMaterial({ color: '#0C0016', transparent: true, opacity: .95 })); disc.rotation.x = -Math.PI / 2; disc.position.y = .06; g.add(disc);
  const swirlTex = canvasTex(256, 256, (c) => { c.translate(128, 128); for (let k = 0; k < 5; k++) { c.rotate(Math.PI * 2 / 5); c.beginPath(); for (let t = 0; t < 1; t += .01) { const r = t * 120, a = t * 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.strokeStyle = k % 2 ? 'rgba(178,60,255,.9)' : 'rgba(255,59,92,.75)'; c.lineWidth = 10; c.stroke(); } });
  const swirl = new THREE.Mesh(new THREE.CircleGeometry(1.75, 48), new THREE.MeshBasicMaterial({ map: swirlTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); swirl.rotation.x = -Math.PI / 2; swirl.position.y = .07; g.add(swirl);
  const runeTex = canvasTex(512, 64, (c) => { c.strokeStyle = '#E2A6FF'; c.lineWidth = 4; for (let x = 8; x < 512; x += 32) { c.beginPath(); const t = (x * 7) % 5; c.moveTo(x, 12); if (t === 0) { c.lineTo(x + 16, 52); c.lineTo(x + 20, 12); } else if (t === 1) { c.arc(x + 10, 32, 14, 0, Math.PI * 1.5); } else if (t === 2) { c.lineTo(x, 52); c.moveTo(x, 30); c.lineTo(x + 18, 14); } else if (t === 3) { c.moveTo(x + 10, 10); c.lineTo(x + 10, 54); c.moveTo(x, 22); c.lineTo(x + 20, 42); } else { c.rect(x + 2, 18, 16, 28); } c.stroke(); } });
  runeTex.wrapS = THREE.RepeatWrapping; runeTex.repeat.set(3, 1);
  const runes = new THREE.Mesh(new THREE.RingGeometry(1.95, 2.45, 64, 1), new THREE.MeshBasicMaterial({ map: runeTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); runes.rotation.x = -Math.PI / 2; runes.position.y = .08; g.add(runes);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.82, .12, 10, 56), new THREE.MeshBasicMaterial({ color: '#B23CFF' })); ring.rotation.x = Math.PI / 2; ring.position.y = .09; g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.5, .05, 8, 64), new THREE.MeshBasicMaterial({ color: '#FF3B5C' })); ring2.rotation.x = Math.PI / 2; ring2.position.y = .09; g.add(ring2);
  const cracks = [];
  for (let k = 0; k < 9; k++) { const an = k / 9 * Math.PI * 2 + Math.random() * .3, len = 1.6 + Math.random() * 1.8; const c = new THREE.Mesh(new THREE.BoxGeometry(len, .02, .07), new THREE.MeshBasicMaterial({ color: '#FF4A2A' })); c.geometry.translate(len / 2, 0, 0); c.position.set(Math.cos(an) * 2.3, .085, Math.sin(an) * 2.3); c.rotation.y = -an; c.scale.x = .01; g.add(c); cracks.push(c); }
  const light = new THREE.PointLight('#B23CFF', 30, 12); light.position.y = 1.6; g.add(light);
  g.userData = { ring, ring2, runes, swirl, light, cracks };
  return g;
}
function makeLuckyCat(env) {
  // traditional Japanese beckoning cat (maneki-neko), polished gold on a velvet cushion
  const g = new THREE.Group();
  const gold = goldMat(env, '#F4C64F', .16), goldD = goldMat(env, '#D9A233', .3), goldL = goldMat(env, '#FFE39A', .25);
  const red = new THREE.MeshStandardMaterial({ color: '#D21F2B', roughness: .3, metalness: .1, envMap: env, envMapIntensity: .6, side: THREE.DoubleSide });
  const ink = std('#2A1606', { roughness: .4 }), pink = std('#FF8FA3', { roughness: .5 }), blush = new THREE.MeshBasicMaterial({ color: '#FF7A93', transparent: true, opacity: .55, depthWrite: false });
  const velvet = std('#8E1530', { roughness: .95 });
  const cushion = new THREE.Group(); g.add(cushion);
  const cu = new THREE.Mesh(new THREE.BoxGeometry(3.3, .5, 3.3), velvet); cu.position.y = .25; cushion.add(cu);
  const puff = new THREE.Mesh(new THREE.SphereGeometry(1.95, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), velvet); puff.scale.set(.85, .13, .85); puff.position.y = .49; cushion.add(puff);
  [[0, 1.65, 0], [0, -1.65, 0], [1.65, 0, 1], [-1.65, 0, 1]].forEach(([x, z, r]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 3.3, 8), goldD); p.rotation.set(r ? Math.PI / 2 : 0, 0, r ? 0 : Math.PI / 2); p.position.set(x, .5, z); cushion.add(p); });
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => { const t = new THREE.Group(); t.position.set(x * 1.65, .45, z * 1.65); cushion.add(t); const kn = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), goldD); t.add(kn); const fr = new THREE.Mesh(new THREE.ConeGeometry(.12, .38, 10), goldD); fr.position.y = -.25; t.add(fr); });
  const cat = new THREE.Group(); cat.position.y = .55; g.add(cat);
  cat.add(new THREE.Mesh(new THREE.LatheGeometry(V2([[0, 0], [.95, 0], [1.18, .3], [1.28, .8], [1.2, 1.35], [.98, 1.8], [.7, 2.08], [0, 2.15]]), 48), gold));
  [-1, 1].forEach(sd => { const f = new THREE.Mesh(new THREE.SphereGeometry(.36, 18, 12), gold); f.scale.set(1, .5, 1.3); f.position.set(sd * .5, .12, .88); cat.add(f);
    [-1, 1].forEach(t => { const toe = new THREE.Mesh(new THREE.BoxGeometry(.02, .05, .16), ink); toe.position.set(sd * .5 + t * .1, .2, 1.22); cat.add(toe); }); });
  const tail = new THREE.Group(); tail.position.set(0, .35, -1.0); cat.add(tail);
  tail.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(.5, .15, -.3), new THREE.Vector3(.85, .65, -.15), new THREE.Vector3(.75, 1.1, .15)]), 24, .14, 10), gold));
  const tt = new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 10), red); tt.position.set(.75, 1.12, .15); tail.add(tt);
  const bib = new THREE.Mesh(new THREE.CylinderGeometry(.8, 1.16, .66, 40, 1, true, -1.25, 2.5), red); bib.position.y = 1.52; cat.add(bib);
  const bpts = []; for (let k = 0; k <= 24; k++) { const th = -1.25 + 2.5 * k / 24; bpts.push(new THREE.Vector3(Math.sin(th) * 1.17, 1.19, Math.cos(th) * 1.17)); }
  cat.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bpts), 40, .035, 6), goldD));
  for (let k = 0; k < 5; k++) { const th = -.8 + k * .4; const d = new THREE.Mesh(new THREE.CircleGeometry(.06, 12), goldL); d.position.set(Math.sin(th) * 1.03, 1.45, Math.cos(th) * 1.03 + .01); d.lookAt(Math.sin(th) * 3, 1.45, Math.cos(th) * 3); cat.add(d); }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.8, .1, 10, 40), red); collar.rotation.x = Math.PI / 2; collar.position.y = 1.9; cat.add(collar);
  const bell = new THREE.Group(); bell.position.set(0, 1.84, .86); cat.add(bell);
  const bb = new THREE.Mesh(new THREE.SphereGeometry(.23, 20, 14), gold); bb.position.y = -.2; bell.add(bb);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(.3, .03, .05), ink); slit.position.set(0, -.25, .2); bell.add(slit);
  const slit2 = new THREE.Mesh(new THREE.BoxGeometry(.03, .14, .05), ink); slit2.position.set(0, -.34, .17); bell.add(slit2);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(.06, .02, 6, 12), goldD); loop.position.y = .02; bell.add(loop);
  const head = new THREE.Group(); head.position.y = 3.02; cat.add(head);
  const hs = new THREE.Mesh(new THREE.SphereGeometry(1.05, 40, 30), gold); hs.scale.set(1.14, .93, .98); head.add(hs);
  [-1, 1].forEach(sd => {
    const ch = new THREE.Mesh(new THREE.SphereGeometry(.42, 20, 14), gold); ch.position.set(sd * .62, -.3, .45); head.add(ch);
    const mz = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), goldL); mz.position.set(sd * .13, -.3, .9); head.add(mz);
    const ear = new THREE.Group(); ear.position.set(sd * .62, .72, 0); ear.rotation.z = -sd * .32; head.add(ear);
    const eo = new THREE.Mesh(new THREE.ConeGeometry(.38, .64, 24), gold); eo.scale.z = .62; ear.add(eo);
    const ei = new THREE.Mesh(new THREE.ConeGeometry(.24, .44, 24), red); ei.scale.z = .35; ei.position.set(0, -.05, .1); ear.add(ei);
    const eye = new THREE.Mesh(new THREE.TorusGeometry(.17, .045, 8, 20, Math.PI), ink); eye.position.set(sd * .4, .08, .9); eye.rotation.y = sd * .3; head.add(eye);
    const brow = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), ink); brow.position.set(sd * .42, .4, .84); head.add(brow);
    const bl = new THREE.Mesh(new THREE.CircleGeometry(.16, 16), blush); bl.position.set(sd * .64, -.14, .87); bl.rotation.y = sd * .45; head.add(bl);
    const mo = new THREE.Mesh(new THREE.TorusGeometry(.075, .022, 6, 12, Math.PI), ink); mo.rotation.z = Math.PI; mo.position.set(sd * .075, -.3, 1.08); head.add(mo);
    for (let w = 0; w < 3; w++) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .8, 4), ink); wh.rotation.z = Math.PI / 2 + sd * (w - 1) * .14; wh.position.set(sd * .78, -.22 + (1 - w) * .09, .82); head.add(wh); }
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 8), pink); nose.scale.set(1.3, .8, .8); nose.position.set(0, -.14, 1.03); head.add(nose);
  [[.28, .78, .32, .24], [-.5, .62, -.25, .3], [.05, .9, -.45, .2]].forEach(([x, y, z, r]) => { const sp = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), red); sp.scale.y = .32; sp.position.set(x, y, z); sp.lookAt(x * 4, y * 4, z * 4); head.add(sp); });
  const shoulder = new THREE.Group(); shoulder.position.set(.92, 1.72, .35); cat.add(shoulder);
  const up = capsule(.26, .5, gold); up.position.y = .3; shoulder.add(up);
  const elbow = new THREE.Group(); elbow.position.y = .62; shoulder.add(elbow);
  const fa = capsule(.25, .45, gold); fa.position.y = .32; elbow.add(fa);
  const paw = new THREE.Group(); paw.position.y = .78; elbow.add(paw);
  const pw = new THREE.Mesh(new THREE.SphereGeometry(.32, 18, 14), gold); pw.scale.z = .8; paw.add(pw);
  const pad = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 10), pink); pad.scale.z = .35; pad.position.set(0, -.05, .25); paw.add(pad);
  [-1, 0, 1].forEach(k => { const tp = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), pink); tp.scale.z = .4; tp.position.set(k * .1, .13 - Math.abs(k) * .03, .24); paw.add(tp); });
  shoulder.rotation.z = -.25;
  const holder = new THREE.Group(); holder.position.set(-.78, 1.05, .78); cat.add(holder);
  const ha = capsule(.24, .35, gold); ha.rotation.z = -1.1; ha.rotation.x = -.5; holder.add(ha);
  const coinTex = canvasTex(256, 360, (c) => { const gr = c.createRadialGradient(110, 140, 20, 128, 180, 200); gr.addColorStop(0, '#FFF0B0'); gr.addColorStop(1, '#D9A233'); c.fillStyle = gr; c.fillRect(0, 0, 256, 360); c.strokeStyle = '#8A5A10'; c.lineWidth = 10; c.beginPath(); c.ellipse(128, 180, 112, 166, 0, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 7; for (let y = 60; y < 300; y += 16) { c.beginPath(); c.moveTo(70, y); c.lineTo(186, y); c.globalAlpha = .25; c.stroke(); } c.globalAlpha = 1;
    c.lineWidth = 9; c.beginPath(); c.moveTo(128, 70); c.lineTo(128, 290); c.moveTo(96, 120); c.lineTo(160, 120); c.moveTo(92, 200); c.lineTo(164, 240); c.moveTo(164, 200); c.lineTo(92, 240); c.stroke();
    c.fillStyle = '#8A5A10'; [[128, 40], [128, 320], [40, 180], [216, 180]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fill(); }); });
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .08, 40), [goldD, new THREE.MeshStandardMaterial({ map: coinTex, metalness: .9, roughness: .25, envMap: env }), goldD]);
  coin.scale.set(.75, 1, 1.12); coin.rotation.set(Math.PI / 2, .25, 0); coin.position.set(-.25, .25, .25); holder.add(coin);
  g.traverse(o => { if (o.isMesh && o.material !== blush) o.castShadow = true; });
  g.userData = { cat, head, elbow, shoulder, bell, tail, cushion, paw };
  return g;
}

function makePoseidon(env) {
  // original design of the sea god from Greek myth: white beard, gold crown, teal robe, golden trident
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = std('#C99B7A', { roughness: .6 }), robe = std('#127C8C', { roughness: .65, side: THREE.DoubleSide }), robe2 = std('#0B5563', { roughness: .7 });
  const hair = std('#E4F3F5', { roughness: .85 }), gold = goldMat(env), ink = std('#0B2233');
  body.add(new THREE.Mesh(new THREE.LatheGeometry(V2([[0, 0], [1.15, 0], [1.08, .8], [.92, 1.6], [.78, 2.2], [0, 2.25]]), 40), robe));
  for (let k = 0; k < 3; k++) { const wv = new THREE.Mesh(new THREE.TorusGeometry(1.1 - k * .12, .05, 6, 40), std('#7FE3EA', { roughness: .3 })); wv.rotation.x = Math.PI / 2; wv.position.y = .2 + k * .55; body.add(wv); }
  const belt = new THREE.Mesh(new THREE.TorusGeometry(.8, .08, 8, 36), gold); belt.rotation.x = Math.PI / 2; belt.position.y = 2.15; body.add(belt);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(.85, 28, 20), skin); torso.scale.set(1.15, 1.2, .78); torso.position.y = 2.95; body.add(torso);
  const sash = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-.85, 3.6, .1), new THREE.Vector3(-.2, 3.1, .68), new THREE.Vector3(.5, 2.5, .62), new THREE.Vector3(.85, 2.2, .1)]), 30, .17, 10), robe2); body.add(sash);
  [-1, 1].forEach(sd => { const sh = new THREE.Mesh(new THREE.SphereGeometry(.42, 18, 14), skin); sh.position.set(sd * .92, 3.4, 0); body.add(sh); });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(.5, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), gold); shell.position.set(-.95, 3.5, 0); shell.rotation.z = .5; body.add(shell);
  for (let k = 0; k < 5; k++) { const rb = new THREE.Mesh(new THREE.TorusGeometry(.5, .025, 4, 16, Math.PI / 2), gold); rb.position.copy(shell.position); rb.rotation.set(0, (k - 2) * .35, .5 + Math.PI / 4); body.add(rb); }
  const head = new THREE.Group(); head.position.y = 4.1; body.add(head);
  const hs = new THREE.Mesh(new THREE.SphereGeometry(.5, 24, 18), skin); hs.scale.set(1, 1.1, 1); head.add(hs);
  const back = new THREE.Mesh(new THREE.SphereGeometry(.56, 20, 16), hair); back.position.set(0, .05, -.12); back.scale.set(1.05, 1.08, 1); head.add(back);
  [-1, 1].forEach(sd => { const ew = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), std('#ffffff')); ew.position.set(sd * .18, .08, .43); head.add(ew);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), std('#0B6F8C')); pu.position.set(sd * .18, .08, .51); head.add(pu);
    const br = new THREE.Mesh(new THREE.BoxGeometry(.22, .06, .07), hair); br.position.set(sd * .19, .22, .45); br.rotation.z = sd * -.25; head.add(br);
    const mu = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(.06, .22, 4, 8) : new THREE.CylinderGeometry(.06, .06, .3, 8), hair); mu.position.set(sd * .14, -.17, .44); mu.rotation.z = sd * 1.1; head.add(mu); });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.07, .2, 8), skin); nose.rotation.x = Math.PI / 2; nose.position.set(0, -.02, .53); head.add(nose);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(.5, 1.25, 20), hair); beard.rotation.x = Math.PI; beard.position.set(0, -.75, .22); head.add(beard);
  for (let k = 0; k < 9; k++) { const cu = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), hair); cu.position.set(Math.sin(k) * .35, -.35 - (k % 3) * .3, .38 + Math.cos(k) * .08); head.add(cu); }
  const crown = new THREE.Group(); crown.position.y = .42; head.add(crown);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.48, .06, 8, 32), gold); band.rotation.x = Math.PI / 2; crown.add(band);
  for (let k = 0; k < 7; k++) { const an = (k - 3) * .38, h = k === 3 ? .7 : .45 - Math.abs(k - 3) * .04; const sp = new THREE.Mesh(new THREE.ConeGeometry(.08, h, 6), gold); sp.position.set(Math.sin(an) * .48, h / 2, Math.cos(an) * .48); crown.add(sp); }
  const cg = new THREE.Mesh(new THREE.OctahedronGeometry(.09), new THREE.MeshStandardMaterial({ color: '#4FE3F0', emissive: '#1FB5C8', emissiveIntensity: 1.8 })); cg.position.set(0, .05, .52); crown.add(cg);
  function arm(sd) {
    const sh = new THREE.Group(); sh.position.set(sd * .98, 3.35, 0); body.add(sh);
    const up = capsule(.22, .7, skin); up.position.y = -.5; sh.add(up);
    const bc = new THREE.Mesh(new THREE.TorusGeometry(.24, .05, 6, 16), gold); bc.rotation.x = Math.PI / 2; bc.position.y = -.25; sh.add(bc);
    const el = new THREE.Group(); el.position.y = -1.0; sh.add(el);
    const lo = capsule(.19, .6, skin); lo.position.y = -.42; el.add(lo);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.21, 12, 10), skin); hand.position.y = -.88; el.add(hand);
    sh.rotation.z = sd * .2;
    return { sh, el, hand };
  }
  const armL = arm(-1), armR = arm(1);
  armR.el.rotation.x = -1.1;
  const tri = new THREE.Group(); tri.position.set(0, -.88, 0); armR.el.add(tri); tri.rotation.x = 1.1;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.055, .065, 5.2, 10), gold); shaft.position.y = .9; tri.add(shaft);
  const fork = new THREE.Mesh(new THREE.BoxGeometry(.9, .1, .1), gold); fork.position.y = 3.5; tri.add(fork);
  const prong = (x, h) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, h, 8), gold); p.position.set(x, 3.5 + h / 2, 0); tri.add(p); const t = new THREE.Mesh(new THREE.ConeGeometry(.1, .32, 8), gold); t.position.set(x, 3.5 + h + .15, 0); tri.add(t);
    const bb = new THREE.Mesh(new THREE.ConeGeometry(.05, .18, 6), gold); bb.position.set(x + (x ? Math.sign(x) * .08 : .08), 3.5 + h - .05, 0); bb.rotation.z = -(x ? Math.sign(x) : 1) * 2.4; tri.add(bb); return t; };
  prong(-.42, .7); const tip = prong(0, 1.0); prong(.42, .7);
  const tg = new THREE.Mesh(new THREE.OctahedronGeometry(.13), new THREE.MeshStandardMaterial({ color: '#4FE3F0', emissive: '#1FB5C8', emissiveIntensity: 2.2 })); tg.position.y = 3.35; tri.add(tg);
  const tl = new THREE.PointLight('#4FE3F0', 5, 6); tl.position.y = 3.6; tri.add(tl);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { body, head, armL, armR, tri, tip, tl, rest: { l: armL.sh.rotation.clone(), r: armR.sh.rotation.clone() } };
  return g;
}
function makeWizard(env) {
  // original friendly wizard: star-patterned robe, pointy hat with moon, long beard, staff with a crystal
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const robe = std('#4B2A8C', { roughness: .8, side: THREE.DoubleSide }), robe2 = std('#36206A', { roughness: .8, side: THREE.DoubleSide }), skin = std('#F0C9A6', { roughness: .6 }), beardM = std('#F4F4F8', { roughness: .9 }), gold = goldMat(env, '#E8C25A'), wood = std('#6B4426', { roughness: .85 });
  body.add(new THREE.Mesh(new THREE.LatheGeometry(V2([[0, 0], [1.15, 0], [1.05, .6], [.85, 1.5], [.68, 2.3], [.55, 2.75], [0, 2.8]]), 40), robe));
  const starShape = new THREE.Shape(); for (let k = 0; k < 10; k++) { const r = k % 2 ? .06 : .15, an = k / 10 * Math.PI * 2 - Math.PI / 2; const x = Math.cos(an) * r, y = Math.sin(an) * r; k ? starShape.lineTo(x, y) : starShape.moveTo(x, y); }
  const starG = new THREE.ShapeGeometry(starShape), starM = new THREE.MeshStandardMaterial({ color: '#FFD54F', emissive: '#a07a10', emissiveIntensity: .5, side: THREE.DoubleSide });
  const prof = (y) => 1.15 - (y / 2.8) * .62;
  for (let k = 0; k < 16; k++) { const y = .25 + (k % 5) * .48, an = k * 2.399; const r = prof(y) + .02; const st = new THREE.Mesh(starG, starM); st.position.set(Math.sin(an) * r, y, Math.cos(an) * r); st.lookAt(Math.sin(an) * 5, y, Math.cos(an) * 5); body.add(st); }
  const belt = new THREE.Mesh(new THREE.TorusGeometry(.8, .06, 8, 36), gold); belt.rotation.x = Math.PI / 2; belt.position.y = 1.65; body.add(belt);
  const head = new THREE.Group(); head.position.y = 3.15; body.add(head);
  const hs = new THREE.Mesh(new THREE.SphereGeometry(.45, 24, 18), skin); head.add(hs);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 10), std('#E8A989')); nose.scale.set(1, .9, 1.2); nose.position.set(0, -.02, .45); head.add(nose);
  [-1, 1].forEach(sd => { const ey = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), std('#1E2A4A')); ey.position.set(sd * .16, .1, .4); head.add(ey);
    const br = new THREE.Mesh(new THREE.BoxGeometry(.2, .07, .08), beardM); br.position.set(sd * .17, .22, .4); br.rotation.z = sd * .2; head.add(br);
    const mu = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 10), beardM); mu.scale.set(1.5, .55, .7); mu.position.set(sd * .14, -.16, .4); mu.rotation.z = sd * -.3; head.add(mu); });
  const beard = new THREE.Mesh(new THREE.LatheGeometry(V2([[.42, 0], [.45, -.4], [.36, -.9], [.2, -1.4], [.02, -1.75]]), 24, -1.4, 2.8), beardM); beard.position.set(0, -.12, .05); head.add(beard);
  const hat = new THREE.Group(); hat.position.y = .3; head.add(hat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, .06, 40), robe2); hat.add(brim);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(.62, 1.5, 32), robe); cone.position.y = .75; hat.add(cone);
  const tipG = new THREE.Group(); tipG.position.y = 1.45; hat.add(tipG);
  const tipc = new THREE.Mesh(new THREE.ConeGeometry(.17, .6, 16), robe); tipc.position.set(.12, .2, 0); tipc.rotation.z = -.7; tipG.add(tipc);
  const hb = new THREE.Mesh(new THREE.TorusGeometry(.58, .05, 8, 32), gold); hb.rotation.x = Math.PI / 2; hb.position.y = .12; hat.add(hb);
  const moonS = new THREE.Shape(); moonS.absarc(0, 0, .22, Math.PI * .3, Math.PI * 1.7, false); moonS.absarc(.1, 0, .17, Math.PI * 1.6, Math.PI * .4, true);
  const moon = new THREE.Mesh(new THREE.ShapeGeometry(moonS), starM); moon.position.set(0, .6, .48); moon.rotation.x = -.38; hat.add(moon);
  [[.3, .35], [-.28, .5], [.05, 1.0]].forEach(([x, y]) => { const st = new THREE.Mesh(starG, starM); st.scale.setScalar(.7); st.position.set(x, y, .62 - y * .38); st.rotation.x = -.38; hat.add(st); });
  function arm(sd) { const sh = new THREE.Group(); sh.position.set(sd * .7, 2.55, 0); body.add(sh);
    sh.add(new THREE.Mesh(new THREE.LatheGeometry(V2([[.17, 0], [.22, -.4], [.32, -.85], [.42, -1.1], [.3, -1.12]]), 16), robe2));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 10), skin); hand.position.y = -1.22; sh.add(hand); sh.rotation.z = sd * .3; sh.rotation.x = -.2; return { sh, hand }; }
  const armL = arm(-1), armR = arm(1);
  const staff = new THREE.Group(); staff.position.set(0, -1.22, .05); armR.sh.add(staff); staff.rotation.z = -.3;
  const st = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 4.2, 8), wood); st.position.y = .7; staff.add(st);
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(.16, .045, 48, 8, 2, 3), wood); knot.position.y = 2.85; staff.add(knot);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(.22), new THREE.MeshStandardMaterial({ color: '#7FE3FF', emissive: '#2BB8FF', emissiveIntensity: 2.2, transparent: true, opacity: .9 })); crystal.position.y = 3.15; crystal.scale.y = 1.5; staff.add(crystal);
  const light = new THREE.PointLight('#7FE3FF', 5, 6); light.position.y = 3.15; staff.add(light);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { body, head, hat, tipG, armL, armR, staff, crystal, light, rest: { l: armL.sh.rotation.clone(), r: armR.sh.rotation.clone() } };
  return g;
}
function makeWhirl() {
  const g = new THREE.Group();
  const tex = canvasTex(256, 256, (c) => { c.translate(128, 128); c.fillStyle = '#062A44'; c.beginPath(); c.arc(0, 0, 128, 0, Math.PI * 2); c.fill(); for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.beginPath(); for (let t = 0; t < 1; t += .01) { const r = t * 124, a = t * 6; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.strokeStyle = k % 2 ? 'rgba(127,227,234,.95)' : 'rgba(255,255,255,.7)'; c.lineWidth = 9; c.stroke(); } });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); disc.rotation.x = -Math.PI / 2; disc.position.y = .1; g.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.25, .16, 10, 56), std('#E8FBFF', { roughness: .3 })); ring.rotation.x = Math.PI / 2; ring.position.y = .12; g.add(ring);
  const light = new THREE.PointLight('#4FE3F0', 25, 14); light.position.y = 2; g.add(light);
  g.userData = { disc };
  return g;
}
function makeWater(tex) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.14, .3, 2.14), new THREE.MeshStandardMaterial({ color: '#2E86DE', transparent: true, opacity: .74, roughness: .08, metalness: .1, emissive: '#0a3a6a', emissiveIntensity: .45 })); box.position.y = .15; g.add(box);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 2.14), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); top.rotation.x = -Math.PI / 2; top.position.y = .31; g.add(top);
  return g;
}

export async function create(container, opts) {
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  R.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
  R.setSize(container.clientWidth, container.clientHeight);
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true;
  container.appendChild(R.domElement);
  let envTex = null; try { const pm = new THREE.PMREMGenerator(R); envTex = pm.fromScene(new THREE.RoomEnvironment(), .04).texture; pm.dispose(); } catch (e) { envTex = null; }
  R.domElement.setAttribute('role', 'img'); R.domElement.setAttribute('aria-label', `3D game board: a spaceship track with ${opts.tiles.length} squares and robot players`);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#070B1F'); scene.fog = new THREE.Fog('#070B1F', 60, 160);
  const cam = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, .1, 400);
  cam.position.set(0, 24.5, 20.5);
  const fitK = (halfW, dist) => Math.max(1, halfW / (Math.tan(THREE.MathUtils.degToRad(22.5)) * cam.aspect * dist));
  scene.add(new THREE.HemisphereLight('#cfe0ff', '#262a48', 1.15));
  const sun = new THREE.DirectionalLight('#ffffff', 1.7); sun.position.set(8, 16, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20 }); sun.shadow.mapSize.set(2048, 2048); scene.add(sun);

  // stars + planets
  { const n = 2200, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(110 + Math.random() * 40); p.set([v.x, v.y, v.z], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: .7, sizeAttenuation: true, map: dotTex, transparent: true, depthWrite: false }))); }
  const planet1 = new THREE.Mesh(new THREE.SphereGeometry(9, 40, 30), std('#F0A35E', { roughness: .9 })); planet1.position.set(-48, -4, -60); scene.add(planet1);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(14, .8, 8, 80), std('#E8D2A8', { roughness: .8 })); ring.rotation.x = 1.25; ring.position.copy(planet1.position); scene.add(ring);
  const planet2 = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 24), std('#3FC7C9', { roughness: .8 })); planet2.position.set(52, 14, -70); scene.add(planet2);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 18), std('#C9CFDA', { roughness: 1 })); moon.position.set(30, -10, -45); scene.add(moon);

  // board
  const BW = 12 * PITCH + 1.4, BD = 10 * PITCH + 1.4;
  const base = new THREE.Mesh(new THREE.BoxGeometry(BW, .6, BD), std('#1B2447', { metalness: .6, roughness: .35 })); base.position.y = -.45; base.receiveShadow = true; scene.add(base);
  const edgeM = new THREE.MeshBasicMaterial({ color: '#4FE3F0' });
  [BD / 2 + .02, -BD / 2 - .02].forEach((z) => { const e = new THREE.Mesh(new THREE.BoxGeometry(BW, .1, .08), edgeM); e.position.set(0, -.12, z); scene.add(e); });
  [BW / 2 + .02, -BW / 2 - .02].forEach((x) => { const e = new THREE.Mesh(new THREE.BoxGeometry(.08, .1, BD), edgeM); e.position.set(x, -.12, 0); scene.add(e); });
  const tiles = opts.tiles.map((t, i) => {
    const col = TILE_COL[t];
    const top = new THREE.MeshStandardMaterial({ roughness: .5, map: canvasTex(256, 256, (g) => {
      g.fillStyle = col; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 10; g.strokeRect(14, 14, 228, 228);
      g.fillStyle = t === 'S' ? '#1E2A4A' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (t === 'I') { g.fillStyle = '#FF3B3B'; g.beginPath(); g.arc(128, 104, 56, 0, 7); g.fill(); g.fillStyle = '#fff'; }
      g.font = '800 110px Arial, sans-serif'; g.fillText(TILE_SYM[t], 128, t === 'M' ? 100 : 108);
      g.font = '800 30px Arial, sans-serif'; g.fillStyle = t === 'S' ? '#1E2A4A' : '#fff'; g.fillText(TILE_LAB[t], 128, 206);
    }) });
    const side = std(new THREE.Color(col).multiplyScalar(.6).getStyle());
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.12, .34, 2.12), [side, side, top, side, side, side]);
    m.position.copy(tilePos(i)); m.position.y = 0; m.receiveShadow = true; scene.add(m); return m;
  });
  // hologram center
  const holo = new THREE.Group(); holo.position.set(0, .4, 0); scene.add(holo);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, .3, 48), std('#2A3A72', { metalness: .7, roughness: .3 })); holo.add(pad);
  const ringH = new THREE.Mesh(new THREE.TorusGeometry(2.4, .07, 8, 64), new THREE.MeshBasicMaterial({ color: '#4FE3F0' })); ringH.rotation.x = Math.PI / 2; ringH.position.y = .2; holo.add(ringH);
  const title = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(640, 200, (g) => { g.textBaseline = 'middle'; g.font = '800 92px Arial, sans-serif'; const parts = [['so ', '#7FE3EA'], ['or ', '#ffffff'], ['such?', '#FF8A90']]; const W = parts.reduce((a, [t]) => a + g.measureText(t).width, 0); let x = (640 - W) / 2; parts.forEach(([t, c]) => { g.fillStyle = c; g.fillText(t, x, 100); x += g.measureText(t).width; }); }), transparent: true, depthWrite: false }));
  title.scale.set(7, 2.2, 1); title.position.y = 2.4; holo.add(title);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 3, 40, 1, true), new THREE.MeshBasicMaterial({ color: '#4FE3F0', transparent: true, opacity: .08, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 1.7; holo.add(beam);

  // die
  const die = makeDie(); die.visible = false; scene.add(die);

  // players
  const players = opts.players.map((p, i) => { const r = makeRobot(p.color, p.ant); r.scale.setScalar(.55); scene.add(r); return { r, prog: 0, dizzy: false, stars: null, trail: false }; });
  const OFF = [[-.45, -.45], [.45, -.45], [-.45, .45], [.45, .45], [0, -.05], [0, .62]];
  const NT = opts.tiles.length;
  const posFor = (i, prog) => tilePos(prog % NT).add(new THREE.Vector3(OFF[i][0], .17, OFF[i][1]));
  players.forEach((p, i) => p.r.position.copy(posFor(i, 0)));

  // particles
  const pool = [], live = [];
  for (let i = 0; i < 500; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.visible = false; scene.add(s); pool.push(s); }
  function emit(pos, o = {}) {
    const s = pool.pop(); if (!s) return;
    s.visible = true; s.position.copy(pos); s.material.color.set(o.color || '#ffffff'); s.material.map = o.star ? starTex : dotTex; s.material.blending = o.star ? THREE.NormalBlending : THREE.AdditiveBlending;
    const v = o.vel || new THREE.Vector3().randomDirection().multiplyScalar((o.speed || 3) * (.4 + Math.random() * .8));
    live.push({ s, v, life: o.life || 1, max: o.life || 1, size: o.size || .4, g: o.gravity ?? 0, drag: o.drag ?? .98 });
  }
  function burst(pos, colors, n = 40, speed = 5, size = .45, life = 1.2, gravity = 2) { for (let i = 0; i < n; i++) emit(pos, { color: colors[i % colors.length], speed, size, life: life * (.6 + Math.random() * .6), gravity }); }

  // tweens
  const tweens = [];
  const tween = (dur, fn, e = ease.inOut) => new Promise(res => tweens.push({ t: 0, dur, fn, e, res }));
  const wait = (s) => tween(s, () => {}, ease.lin);
  function shockwave(col) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .1, 8, 64), new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); ring.rotation.x = Math.PI / 2; ring.position.set(0, .3, .3); scene.add(ring); tween(1.1, (e) => { ring.scale.setScalar(1 + e * 15); ring.material.opacity = 1 - e; }, ease.out).then(() => scene.remove(ring)); }

  // camera
  const OV = new THREE.Vector3(0, 24.5, 20.5);
  const camGoal = { pos: OV.clone(), look: new THREE.Vector3(0, 0, .8) }, camLook = new THREE.Vector3(0, 0, .8);
  let follow = -1, shake = 0;
  const overview = () => { follow = -1; camGoal.pos.copy(OV).multiplyScalar(fitK(15.8, OV.length())); camGoal.look.set(0, 0, .8); };
  const focus = (i) => { follow = i; };

  // stage (impostor scene)
  const STAGE = new THREE.Vector3(80, 0, 0);
  const stageG = new THREE.Group(); stageG.position.copy(STAGE); scene.add(stageG);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.4, .5, 48), std('#24164A', { metalness: .5, roughness: .4 })); floor.position.y = -.25; floor.receiveShadow = true; stageG.add(floor);
  const floorRing = new THREE.Mesh(new THREE.TorusGeometry(6.9, .09, 8, 80), new THREE.MeshBasicMaterial({ color: '#FF3B5C' })); floorRing.rotation.x = Math.PI / 2; floorRing.position.y = .02; stageG.add(floorRing);
  const alarm = new THREE.PointLight('#FF2A3A', 0, 30); alarm.position.set(0, 6, 2); stageG.add(alarm);
  const alarmBulb = new THREE.Mesh(new THREE.SphereGeometry(.4, 20, 14), new THREE.MeshBasicMaterial({ color: '#FF2A3A' })); alarmBulb.position.set(0, 5.4, -3); stageG.add(alarmBulb);
  let stage = null, bubbleEls = null;

  // events: slime, cans, cat, car
  const slimeM = new Map(), canM = new Map(), waterM = new Map();
  const waveTex = canvasTex(128, 128, (c) => { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4; for (let y = 10; y < 128; y += 26) { c.beginPath(); for (let x = 0; x <= 128; x += 4) c.lineTo(x, y + Math.sin(x / 128 * Math.PI * 4) * 5); c.stroke(); } });
  waveTex.wrapS = waveTex.wrapT = THREE.RepeatWrapping;
  let poseidon = null, whirl = null, wizard = null;
  let cat = null, catT = 0, carObj = null, hades = null, portal = null, lucky = null, luckyRays = null;
  const CAT_PATH = (t) => new THREE.Vector3(Math.cos(t) * 8.6, 0, Math.sin(t) * 6.2);
  // resize + loop
  const ro = new ResizeObserver(() => { const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); if (follow < 0 && !stage && !carObj && camGoal.look.y < 1) overview(); });
  ro.observe(container);
  const clock = new THREE.Clock(); let alive = true, raf = 0, alarmOn = false;
  const tmp = new THREE.Vector3();
  function loop() {
    if (!alive) return; raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, clock.getDelta()), T = clock.elapsedTime;
    for (let k = tweens.length - 1; k >= 0; k--) { const w = tweens[k]; w.t += dt; const f = Math.min(1, w.t / w.dur); w.fn(w.e(f), f); if (f >= 1) { tweens.splice(k, 1); w.res(); } }
    for (let k = live.length - 1; k >= 0; k--) { const p = live[k]; p.life -= dt; if (p.life <= 0) { p.s.visible = false; pool.push(p.s); live.splice(k, 1); continue; }
      p.v.y -= p.g * dt; p.v.multiplyScalar(p.drag); p.s.position.addScaledVector(p.v, dt); const f = p.life / p.max; p.s.material.opacity = Math.min(1, f * 1.5); p.s.scale.setScalar(p.size * (.4 + f * .6)); }
    players.forEach((p, i) => {
      if (p.trail && Math.random() < .9) emit(tmp.copy(p.r.position).add(new THREE.Vector3(0, .3, 0)), { color: Math.random() < .5 ? '#FF9E3D' : '#FFD54F', vel: new THREE.Vector3((Math.random() - .5), 1 + Math.random(), (Math.random() - .5)), size: .5, life: .6 });
      if (p.dizzy) { const c = tmp.copy(p.r.position); for (let s = 0; s < 1; s++) emit(c.clone().add(new THREE.Vector3(Math.cos(T * 6) * .5, 1.55, Math.sin(T * 6) * .5)), { star: true, size: .3, life: .25, vel: new THREE.Vector3(0, 0, 0) }); }
    });
    if (follow >= 0) { const pr = players[follow].r.position; camGoal.look.copy(pr).add(new THREE.Vector3(0, .6, 0)); camGoal.pos.copy(pr).add(new THREE.Vector3(2.6, 7.2, 8.6)); }
    const k = 1 - Math.exp(-dt * 3.2);
    cam.position.lerp(camGoal.pos, k); camLook.lerp(camGoal.look, k);
    if (shake > 0) { shake = Math.max(0, shake - dt * 1.6); cam.position.add(new THREE.Vector3((Math.random() - .5) * shake, (Math.random() - .5) * shake, 0)); }
    cam.lookAt(camLook);
    title.position.y = 2.4 + Math.sin(T * 1.6) * .15; ringH.rotation.z = T * .8; planet1.rotation.y = T * .04; planet2.rotation.y = -T * .06; ring.rotation.z = T * .02;
    if (alarmOn) { alarm.intensity = 40 + Math.sin(T * 10) * 30; alarmBulb.material.color.setHSL(0, 1, .45 + Math.sin(T * 10) * .15); floorRing.material.color.setHSL(.97, 1, .5 + Math.sin(T * 10) * .1); } else alarm.intensity = 0;
    if (stage) stage.bots.forEach((b, i) => { if (!b.monster.visible) b.bot.rotation.y = Math.sin(T * 2 + i) * .15; else b.monster.scale.setScalar(b.mScale * (1 + Math.sin(T * 8 + i) * .04)); });
    waveTex.offset.x += dt * .12; waveTex.offset.y += dt * .05;
    waterM.forEach((w, t) => { w.position.y = Math.sin(T * 2 + t) * .04; });
    if (whirl) whirl.userData.disc.rotation.z -= dt * 2.5;
    if (poseidon) { const u = poseidon.userData; u.body.position.y = Math.sin(T * 1.4) * .1; u.head.rotation.y = Math.sin(T * .7) * .15; u.tl.intensity = 4 + Math.sin(T * 6) * 1.5;
      if (Math.random() < .5) emit(poseidon.position.clone().add(new THREE.Vector3((Math.random() - .5) * 2.4, .2, (Math.random() - .5) * 2.4)), { color: Math.random() < .5 ? '#7FE3EA' : '#ffffff', size: .4, life: .8, speed: 1.5, gravity: 4 }); }
    if (wizard) { const u = wizard.userData; u.body.position.y = Math.sin(T * 1.8) * .06; u.tipG.rotation.z = Math.sin(T * 2.2) * .25; u.crystal.rotation.y += dt * 1.5; u.light.intensity = 4 + Math.sin(T * 5) * 1.5;
      if (Math.random() < .5) { const an = T * 3; const c = u.crystal.getWorldPosition(new THREE.Vector3()); emit(c.add(new THREE.Vector3(Math.cos(an) * .5, Math.sin(an * 1.3) * .3, Math.sin(an) * .5)), { star: Math.random() < .4, color: Math.random() < .5 ? '#7FE3FF' : '#FFD54F', size: .3, life: .6, speed: .2 }); } }
    canM.forEach((c, t) => { c.rotation.y += dt * 1.6; c.position.y = .2 + Math.sin(T * 3 + t) * .12; });
    slimeM.forEach((s) => s.userData.bubbles.forEach((b, k) => { const f = (T * .8 + k / 3) % 1; b.position.y = .1 + f * .35; b.scale.setScalar(1 - f * .6); }));
    if (cat && cat.userData.walking) { catT += dt * .16; const p = CAT_PATH(catT), q = CAT_PATH(catT + .02); cat.position.set(p.x, .2 + Math.abs(Math.sin(T * 5)) * .12, p.z); cat.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); cat.rotation.z = Math.sin(T * 5) * .06;
      cat.userData.legs.forEach((l, k) => { l.rotation.x = Math.sin(T * 5 + (k % 2 ? Math.PI : 0) + (k > 1 ? Math.PI : 0)) * .45; }); cat.userData.tail.rotation.z = Math.sin(T * 2) * .4; cat.userData.head.rotation.y = Math.sin(T * .7) * .25; }
    if (portal) { const pu = portal.userData; pu.ring.rotation.z += dt * 2; pu.ring2.rotation.z -= dt * 1.2; pu.runes.rotation.z += dt * .5; pu.swirl.rotation.z -= dt * 3; pu.light.intensity = 25 + Math.sin(T * 6) * 10;
      if (Math.random() < .6) emit(portal.position.clone().add(new THREE.Vector3((Math.random() - .5) * 3, .2, (Math.random() - .5) * 3)), { color: Math.random() < .5 ? '#B23CFF' : '#FF3B5C', size: .55, life: 1, speed: .4, gravity: -1.6 }); }
    if (hades) { const u = hades.userData;
      u.body.position.y = Math.sin(T * 1.6) * .12 + (u.lift || 0); u.cape.rotation.y = Math.sin(T * 1.1) * .07; u.cape.scale.set(1 + Math.sin(T * 2.3) * .03, 1, 1 + Math.sin(T * 2.3 + 1) * .03);
      u.hem.forEach((c, k) => { c.rotation.z = Math.sin(T * 3 + k) * .18; });
      u.souls.forEach((sp, k) => { const an = T * 1.3 + k * Math.PI / 2; sp.position.set(Math.cos(an) * 2.0, 2.3 + Math.sin(T * 2 + k) * .7, Math.sin(an) * 2.0); sp.scale.setScalar(.8 + Math.sin(T * 5 + k) * .25); if (Math.random() < .35) emit(sp.getWorldPosition(new THREE.Vector3()), { color: '#9CFFD8', size: .22, life: .45, speed: .05 }); });
      u.gemLight.intensity = 5 + Math.sin(T * 7) * 2 + u.flare * 8; u.sgem.rotation.y += dt * 2;
      u.eyeLight.intensity = 3 + u.flare * 14 + Math.random() * .7; u.eyes.forEach(e => e.scale.set(1.7 + u.flare * .8, (Math.random() < .015 ? .1 : .65) + u.flare * .35, 1));
      if (!u.pose) { u.armL.sh.rotation.z = u.rest.l.z + Math.sin(T * 1.4) * .06; u.armR.sh.rotation.z = u.rest.r.z + Math.sin(T * 1.4 + 1) * .05; u.head.rotation.y = Math.sin(T * .9) * .15; }
      if (Math.random() < .7) { const an = Math.random() * Math.PI * 2; emit(hades.position.clone().add(new THREE.Vector3(Math.cos(an) * 1.2, .2 + u.body.position.y, Math.sin(an) * 1.2)), { color: ['#7A1E33', '#B23CFF', '#3A1450', '#FF5A2A'][Math.floor(Math.random() * 4)], size: .4, life: 1.1, speed: .3, gravity: -1.4 }); } }
    if (lucky) { const u = lucky.userData; const sp = u.fast ? 16 : 5;
      u.elbow.rotation.x = -(.5 + .5 * Math.sin(T * sp)) * 1.05; u.paw.rotation.x = -(.5 + .5 * Math.sin(T * sp - .6)) * .5;
      u.head.rotation.z = Math.sin(T * 1.2) * .08; u.head.rotation.x = u.bow || 0; u.tail.rotation.y = Math.sin(T * 3) * .35; u.bell.rotation.z = Math.sin(T * 7) * (u.ring ? .55 : .15);
      if (luckyRays) { luckyRays.material.rotation += dt * .25; }
      if (Math.random() < .25) emit(lucky.position.clone().add(new THREE.Vector3((Math.random() - .5) * 4, 1 + Math.random() * 5, (Math.random() - .5) * 2)), { star: Math.random() < .5, color: '#FFE08A', size: .4, life: .9, speed: .3, gravity: -.3 }); }
    if (carObj) { const on = Math.floor(T * 8) % 2; carObj.userData.red.material.color.set(on ? '#FF2A2A' : '#551010'); carObj.userData.blu.material.color.set(on ? '#10225A' : '#2A6BFF'); carObj.userData.light.color.set(on ? '#FF2A2A' : '#2A6BFF'); carObj.userData.light.intensity = 25; }
    if (stage && bubbleEls) stage.bots.forEach((b, i) => { const el = bubbleEls[i]; if (!el) return; const v = tmp.copy(b.anchor).project(cam); el.style.left = ((v.x + 1) / 2 * 100) + '%'; el.style.top = ((1 - v.y) / 2 * 100) + '%'; });
    R.render(scene, cam);
  }
  loop();
  overview(); cam.position.copy(camGoal.pos);

  // ---------- API ----------
  const api = {
    overview, focus,
    async step(i, prog) {
      const p = players[i]; const from = p.r.position.clone(), to = posFor(i, prog);
      const dir = to.clone().sub(from); const yaw = Math.atan2(dir.x, dir.z); const y0 = p.r.rotation.y;
      p.prog = prog;
      await tween(.3, (e) => { p.r.position.lerpVectors(from, to, e); p.r.position.y = to.y + Math.sin(e * Math.PI) * .9; p.r.rotation.y = y0 + (yaw - y0) * Math.min(1, e * 2); }, ease.inOut);
      burst(to.clone().add(new THREE.Vector3(0, .1, 0)), ['#7FE3EA', '#ffffff'], 8, 2, .25, .4, 0);
    },
    async rollDice(n) {
      overview(); die.visible = true; die.scale.setScalar(1);
      const start = new THREE.Vector3(-5, 6, 2), end = new THREE.Vector3(0, 2.6, 1.5);
      const target = new THREE.Quaternion().setFromEuler(DIE_Q[n]).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.random() - .5) * 1.2));
      const spin = new THREE.Vector3(Math.random() * 14 + 8, Math.random() * 10 + 6, Math.random() * 12 + 6); const q0 = new THREE.Quaternion();
      await tween(1.25, (e, f) => {
        die.position.lerpVectors(start, end, e);
        die.position.y = end.y + (start.y - end.y) * (1 - e) + Math.abs(Math.sin(f * Math.PI * 3)) * (1 - f) * 2.2;
        if (f < .7) { const r = (1 - f / .7); die.rotation.x += spin.x * .016 * r; die.rotation.y += spin.y * .016 * r; die.rotation.z += spin.z * .016 * r; q0.copy(die.quaternion); }
        else die.quaternion.slerpQuaternions(q0, target, ease.out((f - .7) / .3));
      }, ease.out);
      burst(end.clone(), ['#FFD54F', '#ffffff', '#7FE3EA'], 30, 4, .4, .8, 1);
      await wait(.55);
      await tween(.25, (e) => die.scale.setScalar(1 - e), ease.inOut); die.visible = false;
    },
    trail(i, on) { players[i].trail = on; },
    setDizzy(i, on) { const p = players[i]; p.dizzy = on; p.r.userData.screen.material.map = getFace(on ? 'dizzy' : 'happy'); },
    celebrate(i) { const c = players[i].r.position.clone().add(new THREE.Vector3(0, 1.6, 0)); burst(c, ['#FFD54F', '#7FE3EA', '#FF8A90', '#7FFF9E'], 60, 6, .5, 1.3, 3); for (let k = 0; k < 14; k++) emit(c, { star: true, size: .45, life: 1.2, gravity: 4, speed: 4 }); },
    async meteor(i) {
      const tgt = players[i].r.position.clone(); shake = 0;
      for (let m = 0; m < 3; m++) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(.45, 0), std('#7A6A60', { roughness: 1, emissive: '#5a1a00', emissiveIntensity: .6 })); scene.add(rock);
        const land = tgt.clone().add(new THREE.Vector3((Math.random() - .5) * 2, .2, (Math.random() - .5) * 2)), from = land.clone().add(new THREE.Vector3(-9, 14, -6));
        await tween(.55, (e) => { rock.position.lerpVectors(from, land, e); rock.rotation.x += .2; rock.rotation.y += .15; emit(rock.position, { color: Math.random() < .5 ? '#FF7A2A' : '#FFD54F', size: .7, life: .45, speed: .6 }); }, ease.lin);
        scene.remove(rock); burst(land, ['#FF7A2A', '#FFD54F', '#FF3B3B', '#ffffff'], 50, 7, .6, .9, 4); shake = .6;
      }
    },
    async enterStage(cols, ants) {
      if (stage) api.exitStage(true);
      const bots = cols.map((c, k) => {
        const holder = new THREE.Group(); holder.position.set((k - 1) * 4.3, 0, 0); stageG.add(holder);
        const bot = makeRobot(c, ants[k]); bot.scale.setScalar(1.05); holder.add(bot);
        const monster = makeMonster(); monster.visible = false; monster.scale.setScalar(.01); holder.add(monster);
        return { holder, bot, monster, mScale: 1.25, anchor: STAGE.clone().add(new THREE.Vector3((k - 1) * 4.3, 2.75, 0)) };
      });
      stage = { bots, extra: [] }; alarmOn = true; follow = -1;
      camGoal.pos.copy(STAGE).add(new THREE.Vector3(0, 3.4, 12.5).multiplyScalar(fitK(6.4, 12.5))); camGoal.look.copy(STAGE).add(new THREE.Vector3(0, 1.5, 0));
      bots.forEach((b, k) => { b.bot.scale.setScalar(.01); tween(.5, (e) => b.bot.scale.setScalar(1.05 * e), ease.back); });
      await wait(.9);
    },
    setBubbles(els) { bubbleEls = els; },
    async reveal(correct, chosen, ok, playerIdx, playerColor, playerAnt) {
      const B = stage.bots;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, .08, 8, 40), new THREE.MeshBasicMaterial({ color: '#FFD54F' })); ring.rotation.x = Math.PI / 2; ring.position.copy(B[chosen].holder.position).add(new THREE.Vector3(0, .05, 0)); stageG.add(ring); stage.extra.push(ring);
      await wait(.45);
      const good = new THREE.Mesh(new THREE.TorusGeometry(1.3, .1, 8, 40), new THREE.MeshBasicMaterial({ color: '#4CFF8A' })); good.rotation.x = Math.PI / 2; good.position.copy(B[correct].holder.position).add(new THREE.Vector3(0, .07, 0)); stageG.add(good); stage.extra.push(good);
      B[correct].bot.userData.screen.material = new THREE.MeshBasicMaterial({ map: getFace('happy') });
      const bad = B.map((b, k) => k).filter(k => k !== correct);
      await tween(.9, (e) => bad.forEach(k => { const b = B[k]; b.bot.position.set((Math.random() - .5) * .18 * (1 - e * .3), 0, (Math.random() - .5) * .18); if (Math.random() < .5) emit(b.anchor.clone().add(new THREE.Vector3(0, -1.2, 0)), { color: Math.random() < .5 ? '#FF3B3B' : '#FFD54F', speed: 4, size: .3, life: .5 }); }), ease.lin);
      bad.forEach(k => { const b = B[k]; b.bot.userData.screen.material = new THREE.MeshBasicMaterial({ map: getFace('angry') }); burst(b.anchor.clone().add(new THREE.Vector3(0, -1.2, 0)), ['#8A3BFF', '#5B2290', '#FF3B8A'], 50, 5, .7, 1, 0); });
      await tween(.45, (e) => bad.forEach(k => { const b = B[k]; b.bot.scale.setScalar(1.05 * (1 - e)); b.bot.rotation.y = e * 8; }), ease.inOut);
      bad.forEach(k => { const b = B[k]; b.bot.visible = false; b.monster.visible = true; });
      await tween(.55, (e) => bad.forEach(k => B[k].monster.scale.setScalar(1.25 * e)), ease.back);
      shake = .35;
      await wait(.35);
      if (ok) {
        await wait(.2);
        const dirs = bad.map((k, j) => new THREE.Vector3(j ? 16 : -16, 22, -26));
        const starts = bad.map(k => B[k].holder.position.clone());
        await tween(1.5, (e) => bad.forEach((k, j) => { const h = B[k].holder; h.position.copy(starts[j]).addScaledVector(dirs[j], e); h.rotation.x = e * 12; h.rotation.z = e * 9; emit(STAGE.clone().add(h.position).add(new THREE.Vector3(0, 1, 0)), { color: Math.random() < .5 ? '#8A3BFF' : '#FF3B8A', size: .7, life: .6, speed: .5 }); }), ease.inOut);
        bad.forEach(k => B[k].holder.visible = false);
        const c = B[correct].holder; await tween(.5, (e) => { c.position.y = Math.sin(e * Math.PI) * 1.2; c.rotation.y = e * Math.PI * 2; }, ease.inOut);
        burst(B[correct].anchor.clone(), ['#FFD54F', '#4CFF8A', '#7FE3EA', '#ffffff'], 80, 7, .55, 1.4, 3);
        for (let s = 0; s < 18; s++) emit(B[correct].anchor.clone(), { star: true, size: .5, life: 1.3, gravity: 4, speed: 5 });
      } else {
        const me = makeRobot(playerColor, playerAnt); me.scale.setScalar(.8); me.position.set(0, 0, 4.2); me.rotation.y = Math.PI * .85; stageG.add(me); stage.extra.push(me);
        camGoal.pos.copy(STAGE).add(new THREE.Vector3(2.5, 6, 15).multiplyScalar(fitK(7.5, 15))); camGoal.look.copy(STAGE).add(new THREE.Vector3(0, 1.2, 1.5));
        await tween(.4, (e) => me.position.z = 5.6 - 1.4 * e, ease.out);
        await wait(.25);
        const lasers = [];
        bad.forEach(k => { B[k].monster.userData.eyes.forEach(eye => {
          const from = new THREE.Vector3(); eye.getWorldPosition(from); const to = STAGE.clone().add(new THREE.Vector3(0, 1.3, 4.2));
          const len = from.distanceTo(to); const L = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 1, 8), new THREE.MeshBasicMaterial({ color: '#FF2A3A', transparent: true, opacity: .95 }));
          L.position.copy(from).lerp(to, .5); L.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()); L.scale.set(1, .01, 1); scene.add(L); lasers.push({ L, len });
        }); });
        await tween(.25, (e) => lasers.forEach(({ L, len }) => L.scale.set(1, len * e, 1)), ease.out);
        shake = 1; burst(STAGE.clone().add(new THREE.Vector3(0, 1.3, 4.2)), ['#FF2A3A', '#FFD54F', '#ffffff'], 90, 8, .6, 1, 2);
        me.userData.screen.material = new THREE.MeshBasicMaterial({ map: getFace('dizzy') });
        await tween(.3, (e) => lasers.forEach(({ L }) => { L.material.opacity = 1 - e; L.scale.x = L.scale.z = 1 + e * 2; }), ease.lin);
        lasers.forEach(({ L }) => scene.remove(L));
        const p0 = me.position.clone();
        await tween(1.1, (e) => { me.position.set(p0.x + e * 5.5, Math.sin(e * Math.PI) * 3.5, p0.z - e * 0.5); me.rotation.x = -e * Math.PI * 4; }, ease.inOut);
        me.rotation.x = 0; shake = .4; burst(me.position.clone(), ['#ffffff', '#9AA6B0'], 30, 3, .5, .6, 1);
        for (let s = 0; s < 40; s++) setTimeout(() => emit(me.position.clone().add(new THREE.Vector3(Math.cos(s * .5) * .7, 2.5, Math.sin(s * .5) * .7)), { star: true, size: .35, life: .35, vel: new THREE.Vector3() }), s * 40);
        await wait(.6);
      }
    },
    exitStage(instant) {
      if (!stage) return;
      stage.bots.forEach(b => stageG.remove(b.holder)); stage.extra.forEach(o => (o.parent || scene).remove(o));
      stage = null; bubbleEls = null; alarmOn = false;
      if (!instant) overview();
    },
    async win(i) {
      const p = players[i], start = tilePos(0);
      const rocket = makeRocket(); rocket.position.copy(start).add(new THREE.Vector3(0, .17, -2.6)); rocket.scale.setScalar(.01); scene.add(rocket);
      follow = -1; camGoal.pos.copy(start).add(new THREE.Vector3(5, 6, 9)); camGoal.look.copy(start).add(new THREE.Vector3(0, 2, -2));
      await tween(.6, (e) => rocket.scale.setScalar(e * .9), ease.back);
      const from = p.r.position.clone(), to = rocket.position.clone().add(new THREE.Vector3(0, 2, .2));
      await tween(.7, (e) => { p.r.position.lerpVectors(from, to, e); p.r.position.y = from.y + (to.y - from.y) * e + Math.sin(e * Math.PI) * 2; p.r.scale.setScalar(.55 * (1 - e * .9)); }, ease.inOut);
      p.r.visible = false;
      shake = .5; await tween(.8, () => { emit(rocket.position.clone().add(new THREE.Vector3(0, .1, 0)), { color: Math.random() < .5 ? '#FF9E3D' : '#FFD54F', vel: new THREE.Vector3((Math.random() - .5) * 2, -1, (Math.random() - .5) * 2), size: .7, life: .6 }); }, ease.lin);
      const r0 = rocket.position.clone();
      camGoal.look.copy(r0).add(new THREE.Vector3(0, 6, 0));
      await tween(2.4, (e) => { rocket.position.y = r0.y + e * e * 40; camGoal.look.y = rocket.position.y; for (let s = 0; s < 3; s++) emit(rocket.position.clone(), { color: ['#FF9E3D', '#FFD54F', '#FF3B3B'][s], vel: new THREE.Vector3((Math.random() - .5) * 2, -6, (Math.random() - .5) * 2), size: .9, life: .8 }); }, ease.inOut);
      for (let f = 0; f < 6; f++) { burst(new THREE.Vector3((Math.random() - .5) * 16, 10 + Math.random() * 6, (Math.random() - .5) * 8), [['#FFD54F', '#FF8A90'], ['#7FE3EA', '#ffffff'], ['#7FFF9E', '#FFD54F']][f % 3], 70, 9, .6, 1.6, 2); await wait(.25); }
      overview();
    },
    setMarks(slime, cans, water = []) {
      [...waterM.keys()].forEach(t => { if (!water.includes(t)) { const m = waterM.get(t); waterM.delete(t); burst(m.position.clone().add(new THREE.Vector3(0, .3, 0)), ['#7FE3EA', '#ffffff'], 10, 2, .35, .5, 2); tween(.6, (e) => m.scale.set(1, 1 - e, 1), ease.inOut).then(() => scene.remove(m)); } });
      water.forEach(t => { if (!waterM.has(t)) { const m = makeWater(waveTex); m.position.copy(tilePos(t)); scene.add(m); waterM.set(t, m); } });
      [...slimeM.keys()].forEach(t => { if (!slime.includes(t)) { const m = slimeM.get(t); slimeM.delete(t); tween(.35, (e) => m.scale.setScalar(1 - e), ease.inOut).then(() => scene.remove(m)); } });
      slime.forEach(t => { if (!slimeM.has(t)) { const m = makeSlime(); m.position.copy(tilePos(t)).add(new THREE.Vector3(0, .2, 0)); scene.add(m); slimeM.set(t, m); } });
      [...canM.keys()].forEach(t => { if (!cans.includes(t)) { scene.remove(canM.get(t)); canM.delete(t); } });
      cans.forEach(t => { if (!canM.has(t)) { const c = makeCan(); c.position.copy(tilePos(t)).add(new THREE.Vector3(.55, .2, -.5)); scene.add(c); canM.set(t, c); } });
    },
    async slimeRain(tiles) {
      overview(); await wait(.5);
      await Promise.all(tiles.map((t, k) => (async () => {
        await wait(k * .12);
        const blob = makeSlime(); blob.scale.set(.6, 3, .6); const to = tilePos(t).add(new THREE.Vector3(0, .2, 0)), from = to.clone().add(new THREE.Vector3(0, 16, 0)); scene.add(blob);
        await tween(.7, (e) => { blob.position.lerpVectors(from, to, e); }, k => k * k);
        scene.remove(blob); burst(to.clone().add(new THREE.Vector3(0, .3, 0)), ['#59E83A', '#B6FF3D', '#2BD96B'], 40, 5, .5, .8, 6); shake = .25;
        const m = makeSlime(); m.position.copy(to); m.scale.setScalar(.01); scene.add(m); slimeM.set(t, m);
        await tween(.4, (e) => m.scale.set(e * 1.15, e, e * 1.15), ease.back);
      })()));
      await wait(.4);
    },
    async splat(i) { const p = players[i].r.position.clone(); burst(p.clone().add(new THREE.Vector3(0, .5, 0)), ['#59E83A', '#B6FF3D'], 40, 4, .45, .8, 4); const r = players[i].r; await tween(.6, (e) => { r.scale.set(.55 * (1 + Math.sin(e * Math.PI * 3) * .15 * (1 - e)), .55 * (1 - Math.sin(e * Math.PI * 3) * .15 * (1 - e)), .55); }, ease.lin); r.scale.setScalar(.55); },
    async canDrop(tiles) {
      overview(); await wait(.5);
      await Promise.all(tiles.map((t, k) => (async () => {
        await wait(k * .3);
        const c = makeCan(); const to = tilePos(t).add(new THREE.Vector3(.55, .2, -.5)), from = to.clone().add(new THREE.Vector3(0, 15, 0)); scene.add(c);
        await tween(.75, (e) => { c.position.lerpVectors(from, to, e); c.rotation.y += .3; emit(c.position.clone().add(new THREE.Vector3(0, .4, 0)), { color: Math.random() < .5 ? '#B6FF3D' : '#FFD54F', size: .35, life: .4, speed: .5 }); }, k => k * k);
        burst(to.clone().add(new THREE.Vector3(0, .4, 0)), ['#B6FF3D', '#FFD54F', '#ffffff'], 30, 4, .4, .7, 2); canM.set(t, c);
      })()));
      await wait(.3);
    },
    async drink(i, t) {
      const c = canM.get(t); if (!c) return; canM.delete(t); focus(i);
      const from = c.position.clone(), to = players[i].r.position.clone().add(new THREE.Vector3(0, 1.4, 0));
      await tween(.6, (e) => { c.position.lerpVectors(from, to, e); c.position.y += Math.sin(e * Math.PI) * 1.2; c.rotation.z = e * 6; c.scale.setScalar(1 - e * .7); }, ease.inOut);
      scene.remove(c); burst(to, ['#B6FF3D', '#FFD54F', '#2BD96B', '#ffffff'], 50, 5, .5, .9, 2); api.celebrate(i);
    },
    async police(i) {
      const car = makeCar(); carObj = car; scene.add(car);
      const tgt = players[i].r.position.clone(); const side = tgt.x > 0 ? 1 : -1;
      const start = tgt.clone().add(new THREE.Vector3(side * 18, .15, 2.4)), stop = tgt.clone().add(new THREE.Vector3(side * 2.4, .15, 1.2));
      car.rotation.y = side > 0 ? Math.PI : 0;
      follow = -1; camGoal.pos.copy(tgt).add(new THREE.Vector3(-side * 3, 7, 10)); camGoal.look.copy(tgt).add(new THREE.Vector3(side * 1.5, .6, 0));
      await tween(1.6, (e) => car.position.lerpVectors(start, stop, e), ease.out);
      const ticket = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(320, 200, (g) => { g.fillStyle = '#FFFDF2'; g.fillRect(0, 0, 320, 200); g.strokeStyle = '#1E2A4A'; g.lineWidth = 8; g.strokeRect(4, 4, 312, 192); g.fillStyle = '#E0434C'; g.fillRect(4, 4, 312, 50); g.fillStyle = '#fff'; g.font = '800 38px Arial'; g.textAlign = 'center'; g.fillText('MULTA', 160, 44); g.fillStyle = '#1E2A4A'; g.font = '800 64px Arial'; g.fillText('−5', 160, 128); g.font = '700 22px Arial'; g.fillText('casillas', 160, 172); }), transparent: true, depthWrite: false }));
      ticket.position.copy(stop).add(new THREE.Vector3(0, 1.8, 0)); ticket.scale.setScalar(.01); scene.add(ticket);
      const tTo = tgt.clone().add(new THREE.Vector3(0, 2.6, 0)), tFrom = ticket.position.clone();
      await tween(.8, (e) => { ticket.position.lerpVectors(tFrom, tTo, e); ticket.position.y += Math.sin(e * Math.PI) * 1.4; ticket.scale.set(2.4 * e, 1.5 * e, 1); ticket.material.rotation = (1 - e) * 2; }, ease.out);
      api.setDizzy(i, true); shake = .3;
      await wait(1.4);
      await tween(.3, (e) => ticket.scale.set(2.4 * (1 - e), 1.5 * (1 - e), 1), ease.inOut); scene.remove(ticket);
      const back = car.position.clone();
      tween(1.3, (e) => car.position.lerpVectors(back, start, e), ease.inOut).then(() => { scene.remove(car); if (carObj === car) carObj = null; });
    },
    async starWish() {
      overview();
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false })); s.scale.setScalar(2.2); scene.add(s);
      const a = new THREE.Vector3(-26, 16, -14), b = new THREE.Vector3(0, 4, 0);
      await tween(1.6, (e) => { s.position.lerpVectors(a, b, e); s.material.rotation = e * 8; for (let k = 0; k < 3; k++) emit(s.position.clone(), { color: ['#FFD54F', '#ffffff', '#7FE3EA'][k], size: .8, life: .9, speed: .6 }); }, ease.inOut);
      scene.remove(s); burst(b, ['#FFD54F', '#ffffff', '#7FE3EA', '#FF8A90'], 160, 10, .7, 1.6, 1); for (let k = 0; k < 30; k++) emit(b, { star: true, size: .6, life: 1.6, speed: 7, gravity: 2 });
      shake = .4; await wait(.6);
    },
    async teleport(progs) {
      await Promise.all(players.map((p, i) => (async () => {
        if (progs[i] === p.prog) { burst(p.r.position.clone().add(new THREE.Vector3(0, .8, 0)), ['#FFD54F'], 12, 2, .3, .5, 0); return; }
        await wait(i * .15);
        burst(p.r.position.clone().add(new THREE.Vector3(0, .8, 0)), ['#FFD54F', '#ffffff'], 30, 3, .4, .7, 0);
        await tween(.3, (e) => p.r.scale.setScalar(.55 * (1 - e)), ease.inOut);
        p.prog = progs[i]; p.r.position.copy(posFor(i, progs[i]));
        burst(p.r.position.clone().add(new THREE.Vector3(0, .8, 0)), ['#FFD54F', '#ffffff', '#7FE3EA'], 30, 3, .4, .7, 0);
        await tween(.35, (e) => p.r.scale.setScalar(.55 * e), ease.back);
      })()));
    },
    async swap(i, j, pi, pj) {
      overview();
      const A = players[i], B = players[j], a0 = A.r.position.clone(), b0 = B.r.position.clone();
      A.prog = pi; B.prog = pj; const a1 = posFor(i, pi), b1 = posFor(j, pj);
      await tween(1.3, (e) => { A.r.position.lerpVectors(a0, a1, e); B.r.position.lerpVectors(b0, b1, e); A.r.position.y += Math.sin(e * Math.PI) * 4; B.r.position.y += Math.sin(e * Math.PI) * 4; A.r.rotation.y = e * Math.PI * 4; B.r.rotation.y = -e * Math.PI * 4;
        emit(A.r.position.clone(), { color: '#FFD54F', size: .4, life: .5, speed: .5 }); emit(B.r.position.clone(), { color: '#7FE3EA', size: .4, life: .5, speed: .5 }); }, ease.inOut);
      burst(a1.clone().add(new THREE.Vector3(0, .5, 0)), ['#FFD54F', '#ffffff'], 30, 4, .4, .7, 2); burst(b1.clone().add(new THREE.Vector3(0, .5, 0)), ['#7FE3EA', '#ffffff'], 30, 4, .4, .7, 2);
    },
    async hadesIn(i) {
      const p = players[i].r.position.clone(); const toC = new THREE.Vector3(-p.x, 0, -p.z).normalize();
      const at = p.clone().addScaledVector(toC, 3.4).setY(0); const mid = p.clone().lerp(at, .5);
      follow = -1; camGoal.pos.copy(mid).add(new THREE.Vector3(0, 6.2, 0)).addScaledVector(toC, -9.5); camGoal.look.copy(mid).add(new THREE.Vector3(0, 2.2, 0));
      portal = makePortal(); portal.position.copy(at); portal.scale.setScalar(.01); scene.add(portal);
      const pu = portal.userData;
      await tween(.7, (e) => portal.scale.setScalar(e), ease.back);
      await tween(.45, (e) => pu.cracks.forEach(c => { c.scale.x = e; }), ease.out); shake = .3;
      const beams = [0, 1, 2].map(k => { const b = new THREE.Mesh(new THREE.CylinderGeometry(.18, .5, 14, 12, 1, true), new THREE.MeshBasicMaterial({ color: k === 1 ? '#FF3B5C' : '#B23CFF', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); b.position.copy(at).add(new THREE.Vector3((k - 1) * .7, 7, (k - 1) * .3)); b.scale.y = .01; scene.add(b); return b; });
      tween(.9, (e) => beams.forEach(b => { b.scale.y = e; b.material.opacity = .55 * (1 - e * .6); }), ease.out).then(() => tween(.6, (e) => beams.forEach(b => { b.material.opacity = .22 * (1 - e); }), ease.lin)).then(() => beams.forEach(b => scene.remove(b)));
      hades = makeHades(envTex); const u = hades.userData; hades.position.copy(at); u.lift = -5.6; hades.rotation.y = Math.atan2(p.x - at.x, p.z - at.z) - Math.PI * 2; scene.add(hades);
      const ry = hades.rotation.y;
      await tween(2.1, (e) => { u.lift = -5.6 + 5.6 * e; hades.rotation.y = ry + Math.PI * 2 * e; for (let k = 0; k < 4; k++) emit(at.clone().add(new THREE.Vector3((Math.random() - .5) * 2.6, .3, (Math.random() - .5) * 2.6)), { color: ['#2A0F3A', '#7A1E33', '#B23CFF', '#14081E'][k], size: 1.3, life: 1.3, speed: .9, gravity: -2.2 }); }, ease.out);
      u.lift = 0; u.pose = true;
      await tween(.55, (e) => { u.armL.sh.rotation.z = u.rest.l.z - 2.1 * e; u.armR.sh.rotation.z = u.rest.r.z + 1.6 * e; u.armL.sh.rotation.x = u.rest.l.x - .3 * e; u.flare = e; }, ease.back);
      burst(at.clone().add(new THREE.Vector3(0, 4.2, 0)), ['#FF3B2F', '#B23CFF', '#FF8A3D', '#9CFFD8'], 110, 7, .6, 1.1, -1); shake = .55;
      await tween(1.3, (e) => { u.head.rotation.x = -Math.sin(e * Math.PI) * .35; u.body.position.x = Math.sin(e * 60) * .05 * (1 - e); u.body.rotation.z = Math.sin(e * 40) * .03; }, ease.lin);
      await tween(.6, (e) => { u.armL.sh.rotation.z = u.rest.l.z - 2.1 * (1 - e); u.armR.sh.rotation.z = u.rest.r.z + 1.6 * (1 - e); u.armL.sh.rotation.x = u.rest.l.x - .3 * (1 - e); u.flare = 1 - e; u.body.position.x = 0; u.body.rotation.z = 0; }, ease.inOut);
      u.pose = false;
    },
    async hadesResult(i, good) {
      if (!hades) return; const u = hades.userData; u.pose = true;
      const tgt = players[i].r.position.clone().add(new THREE.Vector3(0, .9, 0));
      await tween(.5, (e) => { u.armR.sh.rotation.x = u.rest.r.x - 1.0 * e; u.armR.sh.rotation.z = u.rest.r.z + .5 * e; u.flare = e * .6; }, ease.back);
      const from = u.sgem.getWorldPosition(new THREE.Vector3());
      if (good) {
        const len = from.distanceTo(tgt); const beam = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#7BFFB0', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false }));
        beam.position.copy(from).lerp(tgt, .5); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tgt.clone().sub(from).normalize()); beam.scale.y = len; scene.add(beam);
        await tween(.9, (e) => { beam.scale.x = beam.scale.z = 1 + Math.sin(e * Math.PI * 6) * .5; beam.material.opacity = .85 * (1 - e * .5); for (let k = 0; k < 2; k++) emit(from.clone().lerp(tgt, Math.random()), { color: Math.random() < .5 ? '#7BFFB0' : '#FFD54F', size: .35, life: .5, speed: .6 }); }, ease.lin);
        scene.remove(beam); burst(tgt, ['#5FE0A0', '#FFD54F', '#ffffff'], 80, 6, .5, 1, 2); for (let k = 0; k < 16; k++) emit(tgt, { star: true, size: .5, life: 1.3, speed: 5, gravity: 3 });
        await tween(.8, (e) => { u.armL.sh.rotation.z = u.rest.l.z - Math.sin(e * Math.PI) * .9; u.head.rotation.z = Math.sin(e * Math.PI) * .25; }, ease.inOut);
      } else {
        for (let f = 0; f < 4; f++) {
          const pts = []; const N = 12; for (let k = 0; k <= N; k++) { const q = from.clone().lerp(tgt, k / N); if (k && k < N) q.add(new THREE.Vector3((Math.random() - .5) * .9, (Math.random() - .5) * .9, (Math.random() - .5) * .9)); pts.push(q); }
          const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0);
          const core = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, .06, 5), new THREE.MeshBasicMaterial({ color: '#F4DFFF' }));
          const glow = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, .2, 6), new THREE.MeshBasicMaterial({ color: '#B23CFF', transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false }));
          scene.add(core, glow); shake = .45; u.flare = 1;
          if (f === 0) burst(tgt, ['#FF3B2F', '#B23CFF', '#3A1450', '#FF8A3D'], 100, 7, .6, 1, -1);
          await wait(.13); scene.remove(core, glow); core.geometry.dispose(); glow.geometry.dispose(); await wait(.06);
        }
        for (let k = 0; k < 30; k++) emit(tgt.clone().add(new THREE.Vector3((Math.random() - .5) * .8, -.6, (Math.random() - .5) * .8)), { color: Math.random() < .5 ? '#FF5A2A' : '#B23CFF', size: .6, life: 1, speed: .6, gravity: -2.5 });
        await tween(1.1, (e) => { u.head.rotation.x = -Math.sin(e * Math.PI) * .35; u.body.position.x = Math.sin(e * 55) * .05; u.armL.sh.rotation.z = u.rest.l.z - Math.sin(e * Math.PI) * 1.2; }, ease.lin);
        u.body.position.x = 0;
      }
      await tween(.5, (e) => { u.armR.sh.rotation.x = u.rest.r.x - 1.0 * (1 - e); u.armR.sh.rotation.z = u.rest.r.z + .5 * (1 - e); u.flare = (1 - e) * .6; u.head.rotation.z = 0; u.head.rotation.x = 0; }, ease.inOut);
      u.pose = false;
    },
    async hadesOut() {
      if (!hades) return; const h = hades, pt = portal, u = h.userData; u.pose = true;
      await tween(.9, (e) => { u.armL.sh.rotation.z = u.rest.l.z - 1.6 - Math.sin(e * Math.PI * 4) * .35; }, ease.lin);
      const ry = h.rotation.y;
      await tween(1.4, (e) => { u.lift = -5.8 * e * e; h.rotation.y = ry + e * Math.PI * 3; u.armL.sh.rotation.z = u.rest.l.z - 1.6 * (1 - e); if (Math.random() < .8) emit(h.position.clone().add(new THREE.Vector3((Math.random() - .5) * 2.4, .4, (Math.random() - .5) * 2.4)), { color: '#2A0F3A', size: 1.2, life: 1, speed: .8, gravity: -2 }); }, ease.inOut);
      scene.remove(h); if (hades === h) hades = null;
      if (pt) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .08, 8, 48), new THREE.MeshBasicMaterial({ color: '#E2A6FF', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); ring.rotation.x = Math.PI / 2; ring.position.copy(pt.position).setY(.2); scene.add(ring);
        tween(.8, (e) => { ring.scale.setScalar(1 + e * 7); ring.material.opacity = 1 - e; }, ease.out).then(() => scene.remove(ring));
        burst(pt.position.clone().add(new THREE.Vector3(0, .5, 0)), ['#B23CFF', '#FF3B5C', '#ffffff'], 60, 6, .5, .8, 0);
        await tween(.5, (e) => { pt.scale.setScalar(1 - e); pt.rotation.y = e * 4; }, ease.inOut); scene.remove(pt); if (portal === pt) portal = null;
      }
    },
    async luckyIn() {
      overview(); title.visible = false;
      lucky = makeLuckyCat(envTex); lucky.position.set(0, .1, .3); lucky.scale.setScalar(1.55); scene.add(lucky);
      const u = lucky.userData; u.cushion.scale.setScalar(.01); u.cat.position.y = 12;
      const rayTex = canvasTex(512, 512, (c) => { c.translate(256, 256); for (let k = 0; k < 16; k++) { c.rotate(Math.PI / 8); const gr = c.createLinearGradient(0, 0, 250, 0); gr.addColorStop(0, 'rgba(255,224,120,.9)'); gr.addColorStop(1, 'rgba(255,224,120,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(0, 0); c.lineTo(250, -22); c.lineTo(250, 22); c.closePath(); c.fill(); } });
      luckyRays = new THREE.Sprite(new THREE.SpriteMaterial({ map: rayTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); luckyRays.position.set(0, 4.6, -1.2); luckyRays.scale.setScalar(13); scene.add(luckyRays);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 30, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#FFD54F', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); pillar.position.set(0, 15, .3); scene.add(pillar);
      tween(1.8, (e) => { pillar.material.opacity = Math.sin(e * Math.PI) * .5; }, ease.lin).then(() => scene.remove(pillar));
      const coins = [];
      for (let k = 0; k < 26; k++) { const cn = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, .06, 20), goldMat(envTex, '#F4C64F', .2)); cn.scale.z = 1.35; cn.position.set((Math.random() - .5) * 22, 14 + Math.random() * 8, (Math.random() - .5) * 16); scene.add(cn); coins.push({ cn, d: Math.random() * .8, vx: Math.random() * 6 }); }
      tween(2.6, (e, f) => coins.forEach(o => { const t = Math.max(0, (f * 2.6 - o.d) / 1.6); const y0 = o.cn.userData.y0 ?? (o.cn.userData.y0 = o.cn.position.y); o.cn.position.y = Math.max(.15, y0 - y0 * t * t); o.cn.rotation.x += .2; o.cn.rotation.z += .13; if (o.cn.position.y <= .15 && !o.cn.userData.hit) { o.cn.userData.hit = 1; burst(o.cn.position.clone(), ['#FFD54F', '#ffffff'], 6, 2, .3, .4, 2); } }), ease.lin).then(() => tween(.5, (e) => coins.forEach(o => o.cn.scale.setScalar(1 - e)), ease.lin)).then(() => coins.forEach(o => scene.remove(o.cn)));
      await tween(.45, (e) => u.cushion.scale.setScalar(e), ease.back);
      await tween(.75, (e) => { u.cat.position.y = 12 - (12 - .55) * e * e; u.cat.rotation.y = (1 - e) * Math.PI * 2; }, ease.lin);
      burst(new THREE.Vector3(0, 1.2, .5), ['#FFD54F', '#F4C64F', '#ffffff', '#FF6B4A'], 120, 7, .6, 1.1, 1); shake = .35; shockwave('#FFD54F');
      await tween(.45, (e) => { const q = Math.sin(e * Math.PI) * (1 - e); u.cat.scale.set(1 + q * .45, 1 - q * .5, 1 + q * .45); }, ease.lin); u.cat.scale.setScalar(1);
      tween(.6, (e) => { luckyRays.material.opacity = e * .75; }, ease.out);
      await tween(.8, (e) => { u.bow = Math.sin(e * Math.PI) * .35; }, ease.inOut); u.bow = 0;
    },
    async shuffleTo(progs) {
      const u = lucky && lucky.userData;
      if (u) { u.fast = true; u.ring = 1; burst(new THREE.Vector3(1.9, 6.6, 1.2), ['#FFD54F', '#ffffff'], 50, 6, .45, .8, 1); shockwave('#FFD54F'); }
      const from = players.map(p => p.r.position.clone());
      players.forEach((p, i) => { p.prog = progs[i]; });
      const to = players.map((p, i) => posFor(i, progs[i]));
      await tween(1.25, (e) => players.forEach((p, i) => { p.r.position.lerpVectors(from[i], to[i], e); p.r.position.y += Math.sin(e * Math.PI) * 5; p.r.rotation.y = e * Math.PI * 4; emit(p.r.position.clone().add(new THREE.Vector3(0, .5, 0)), { color: Math.random() < .5 ? '#FFD54F' : '#FFF3C4', size: .45, life: .6, speed: .3 }); }), ease.inOut);
      to.forEach(t => { burst(t.clone().add(new THREE.Vector3(0, .5, 0)), ['#FFD54F', '#E8B730', '#ffffff'], 30, 4, .4, .7, 2); for (let k = 0; k < 4; k++) emit(t.clone().add(new THREE.Vector3(0, .8, 0)), { star: true, size: .45, life: 1, speed: 3, gravity: 3 }); });
      if (u) { u.fast = false; u.ring = 0; }
    },
    async luckyOut() {
      if (!lucky) return; const c = lucky, u = c.userData, rays = luckyRays;
      await tween(.8, (e) => { u.bow = Math.sin(e * Math.PI) * .4; }, ease.inOut); u.bow = 0;
      burst(new THREE.Vector3(0, 3, .5), ['#FFD54F', '#F4C64F', '#ffffff'], 120, 7, .6, 1.1, 0);
      await tween(.9, (e) => { u.cat.position.y = .55 + e * 6; u.cat.rotation.y = e * Math.PI * 5; u.cat.scale.setScalar(1 - e); u.cushion.scale.setScalar(1 - e); if (rays) rays.material.opacity = .75 * (1 - e); emit(new THREE.Vector3(0, 1 + e * 9, .3), { star: true, color: '#FFE08A', size: .5, life: .8, speed: 2 }); }, ease.in || ease.inOut);
      scene.remove(c); if (rays) scene.remove(rays); if (lucky === c) { lucky = null; luckyRays = null; title.visible = true; }
    },
    async poseidonIn(tiles) {
      overview(); title.visible = false;
      whirl = makeWhirl(); whirl.position.set(0, 0, .3); whirl.scale.setScalar(.01); scene.add(whirl);
      await tween(.7, (e) => whirl.scale.setScalar(e), ease.back);
      poseidon = makePoseidon(envTex); poseidon.scale.setScalar(1.45); poseidon.position.set(0, -8, .3); scene.add(poseidon);
      const u = poseidon.userData;
      await tween(2, (e) => { poseidon.position.y = -8 + 8 * e; poseidon.rotation.y = (1 - e) * Math.PI * 2; for (let k = 0; k < 4; k++) emit(new THREE.Vector3((Math.random() - .5) * 5, .3, .3 + (Math.random() - .5) * 5), { color: k % 2 ? '#7FE3EA' : '#ffffff', size: .7, life: 1, speed: 3, gravity: 5 }); }, ease.out);
      shake = .4;
      await tween(.6, (e) => { u.armR.sh.rotation.z = u.rest.r.z + 2.2 * e; u.armL.sh.rotation.z = u.rest.l.z - 1.4 * e; }, ease.back);
      const tp = u.tip.getWorldPosition(new THREE.Vector3());
      burst(tp, ['#4FE3F0', '#ffffff', '#2E86DE'], 120, 9, .6, 1, 0); for (let k = 0; k < 20; k++) emit(tp, { star: true, color: '#BFF6FF', size: .6, life: 1.2, speed: 6, gravity: 2 }); shake = .6;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .35, 10, 64), new THREE.MeshStandardMaterial({ color: '#2E86DE', transparent: true, opacity: .85, emissive: '#0a3a6a', emissiveIntensity: .5 })); ring.rotation.x = Math.PI / 2; ring.position.set(0, .3, .3); scene.add(ring);
      tween(1.6, (e) => { ring.scale.set(1 + e * 17, 1 + e * 17, 1 + e * 2); ring.material.opacity = .85 * (1 - e); }, ease.out).then(() => scene.remove(ring));
      await Promise.all(tiles.map((t, k) => (async () => {
        await wait(.25 + (tilePos(t).length() / 17) * 1.2);
        const m = makeWater(waveTex); m.position.copy(tilePos(t)); m.scale.set(1, .01, 1); scene.add(m); waterM.set(t, m);
        burst(tilePos(t).add(new THREE.Vector3(0, .4, 0)), ['#7FE3EA', '#ffffff', '#2E86DE'], 18, 3, .45, .7, 4);
        await tween(.5, (e) => m.scale.set(1, e, 1), ease.back);
      })()));
      await wait(.5);
      await tween(.6, (e) => { u.armR.sh.rotation.z = u.rest.r.z + 2.2 * (1 - e); u.armL.sh.rotation.z = u.rest.l.z - 1.4 * (1 - e); }, ease.inOut);
      await tween(1.3, (e) => { poseidon.position.y = -8 * e * e; poseidon.rotation.y = e * Math.PI * 2; if (Math.random() < .8) emit(new THREE.Vector3((Math.random() - .5) * 5, .3, .3 + (Math.random() - .5) * 5), { color: '#ffffff', size: .7, life: .9, speed: 2.5, gravity: 5 }); }, ease.inOut);
      scene.remove(poseidon); poseidon = null;
      await tween(.5, (e) => whirl.scale.setScalar(1 - e), ease.inOut); scene.remove(whirl); whirl = null; title.visible = true;
    },
    async waterBlock(i, t) { const w = tilePos(t ?? 0).add(new THREE.Vector3(0, .4, 0)); burst(w, ['#7FE3EA', '#ffffff', '#2E86DE'], 60, 5, .45, .8, 5); for (let k = 0; k < 20; k++) emit(w, { color: '#BFF6FF', size: .35, life: .9, speed: 3, gravity: 6 }); shake = .2;
      const r = players[i].r, p0 = r.position.clone(); await tween(.9, (e) => { r.position.x = p0.x + Math.sin(e * Math.PI * 6) * .14 * (1 - e); r.position.y = p0.y + Math.abs(Math.sin(e * Math.PI * 2)) * .45 * (1 - e); }, ease.lin); r.position.copy(p0); },
    async dunk(i) { const r = players[i].r, p0 = r.position.clone(); burst(p0.clone().add(new THREE.Vector3(0, .5, 0)), ['#7FE3EA', '#ffffff', '#2E86DE'], 50, 5, .45, .8, 5); shake = .2;
      await tween(1, (e) => { r.position.y = p0.y - Math.sin(e * Math.PI) * .45; r.rotation.z = Math.sin(e * Math.PI * 4) * .2 * (1 - e); }, ease.inOut); r.position.copy(p0); r.rotation.z = 0; },
    async wizardIn(i) {
      const p = players[i].r.position.clone(); const toC = new THREE.Vector3(-p.x, 0, -p.z).normalize();
      const at = p.clone().addScaledVector(toC, 2.8).setY(0); const mid = p.clone().lerp(at, .5);
      follow = -1; camGoal.pos.copy(mid).add(new THREE.Vector3(0, 7.5, 0)).addScaledVector(toC, -12); camGoal.look.copy(mid).add(new THREE.Vector3(0, 2.4, 0));
      await wait(.6);
      wizard = makeWizard(envTex); wizard.position.copy(at); wizard.rotation.y = Math.atan2(p.x - at.x, p.z - at.z); wizard.scale.setScalar(.01); scene.add(wizard);
      for (let k = 0; k < 40; k++) emit(at.clone().add(new THREE.Vector3(0, 1.5, 0)), { color: ['#B9A6E8', '#ffffff', '#7FE3FF'][k % 3], size: 1.1, life: 1, speed: 3, gravity: -.5 });
      for (let k = 0; k < 16; k++) emit(at.clone().add(new THREE.Vector3(0, 2, 0)), { star: true, size: .5, life: 1.2, speed: 5, gravity: 2 });
      await tween(.6, (e) => wizard.scale.setScalar(1.3 * e), ease.back);
      const u = wizard.userData;
      await tween(1, (e) => { u.head.rotation.x = Math.sin(e * Math.PI) * .45; u.body.rotation.x = Math.sin(e * Math.PI) * .15; u.armL.sh.rotation.z = u.rest.l.z - Math.sin(e * Math.PI) * 1.2; }, ease.inOut);
      await tween(1, (e) => { u.armR.sh.rotation.z = u.rest.r.z + Math.sin(e * Math.PI) * 1.4; const c = u.crystal.getWorldPosition(new THREE.Vector3()); for (let k = 0; k < 2; k++) emit(c, { star: Math.random() < .5, color: '#7FE3FF', size: .4, life: .8, speed: 2 }); }, ease.inOut);
    },
    async wizardCast(targets, good) {
      if (!wizard) return; const u = wizard.userData;
      await tween(.4, (e) => { u.armR.sh.rotation.x = u.rest.r.x - 1.1 * e; }, ease.back);
      await Promise.all(targets.map(async (i, k) => {
        await wait(k * .35);
        const from = u.crystal.getWorldPosition(new THREE.Vector3()), to = players[i].r.position.clone().add(new THREE.Vector3(0, .9, 0));
        const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: good ? '#9BFFB8' : '#E07BFF', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); orb.scale.setScalar(.9); scene.add(orb);
        await tween(.7, (e) => { orb.position.lerpVectors(from, to, e); orb.position.y += Math.sin(e * Math.PI) * 1.6; orb.material.rotation = e * 10; emit(orb.position.clone(), { color: good ? '#9BFFB8' : '#E07BFF', size: .4, life: .5, speed: .3 }); }, ease.inOut);
        scene.remove(orb);
        if (good) { burst(to, ['#5FE0A0', '#FFD54F', '#ffffff'], 70, 6, .5, 1, 2); for (let q = 0; q < 12; q++) emit(to, { star: true, size: .5, life: 1.2, speed: 5, gravity: 3 }); }
        else { burst(to, ['#B23CFF', '#FF5A5F', '#3A1450', '#ffffff'], 80, 6, .55, 1, 1); shake = .4; }
      }));
      await tween(.4, (e) => { u.armR.sh.rotation.x = u.rest.r.x - 1.1 * (1 - e); }, ease.inOut);
    },
    async wizardOut() {
      if (!wizard) return; const w = wizard, at = w.position.clone();
      await tween(.5, (e) => { w.userData.armL.sh.rotation.z = w.userData.rest.l.z - Math.sin(e * Math.PI * 3) * .8 - .6; }, ease.inOut);
      for (let k = 0; k < 50; k++) emit(at.clone().add(new THREE.Vector3(0, 1.5, 0)), { color: ['#B9A6E8', '#ffffff', '#7FE3FF'][k % 3], size: 1.1, life: 1, speed: 3, gravity: -.5 });
      await tween(.4, (e) => w.scale.setScalar(1.3 * (1 - e)), ease.inOut); scene.remove(w); if (wizard === w) wizard = null;
    },
    async catOn() {
      if (cat) return; cat = makeCat(); cat.scale.setScalar(.01); catT = Math.random() * 6; const p = CAT_PATH(catT); cat.position.set(p.x, .2, p.z); scene.add(cat);
      overview(); burst(cat.position.clone().add(new THREE.Vector3(0, 1.5, 0)), ['#ffffff', '#D7DAE6', '#FFD54F'], 70, 5, .8, 1, 0);
      await tween(.7, (e) => cat.scale.setScalar(1.25 * e), ease.back); cat.userData.walking = true; await wait(1.4);
    },
    async catOff() {
      if (!cat) return; const c = cat; c.userData.walking = false; burst(c.position.clone().add(new THREE.Vector3(0, 1.5, 0)), ['#ffffff', '#D7DAE6'], 60, 5, .8, 1, 0);
      await tween(.5, (e) => c.scale.setScalar(1.25 * (1 - e)), ease.inOut); scene.remove(c); if (cat === c) cat = null;
    },
    async chickens(plan) {
      overview(); await wait(.4);
      await Promise.all(plan.map((ch) => (async () => {
        await wait(ch.delay);
        const k = makeChicken(); const sc = .45 + ch.size * .2; k.scale.setScalar(sc); scene.add(k);
        const ang = Math.random() * Math.PI * 2, dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang));
        const mid = ch.target >= 0 ? players[ch.target].r.position.clone().setY(.15) : new THREE.Vector3((Math.random() - .5) * 22, .15, (Math.random() - .5) * 17);
        const a = mid.clone().addScaledVector(dir, -15), b = mid.clone().addScaledVector(dir, 15);
        k.rotation.y = Math.atan2(dir.x, dir.z);
        const dur = 3.2 - ch.size * .15; let hit = false;
        await tween(dur, (e, f) => {
          k.position.lerpVectors(a, b, f); k.position.y = .15 + Math.abs(Math.sin(f * 60)) * .25 * sc;
          k.userData.legs.forEach((l, n) => l.rotation.x = Math.sin(f * 60 + n * Math.PI) * .9);
          if (Math.random() < .25) emit(k.position.clone().add(new THREE.Vector3(0, .2, 0)), { color: '#D9C9A8', size: .35, life: .4, speed: .8 });
          if (!hit && ch.target >= 0 && f >= .5) {
            hit = true; const r = players[ch.target].r, r0 = r.position.clone();
            burst(r0.clone().add(new THREE.Vector3(0, .8, 0)), ['#ffffff', '#FFF2B0', '#F5B829'], 45 + ch.size * 10, 4 + ch.size, .45, .9, 3); shake = .2 + ch.size * .1;
            api.setDizzy(ch.target, true);
            tween(.9, (e2) => { r.position.y = r0.y + Math.sin(e2 * Math.PI) * (1 + ch.size * .5); r.rotation.y = e2 * Math.PI * (2 + ch.size); r.rotation.x = Math.sin(e2 * Math.PI) * .6; }, ease.inOut).then(() => { r.rotation.x = 0; r.position.copy(r0); });
          }
        }, ease.lin);
        scene.remove(k);
      })()));
      await wait(.5);
    },
    placeAll(progs) { progs.forEach((pg, i) => { players[i].prog = pg; players[i].r.position.copy(posFor(i, pg)); }); },
    reset(n) { api.setMarks([], [], []); api.catOff(); players.forEach((p, i) => { p.prog = 0; p.r.visible = true; p.r.scale.setScalar(.55); p.r.position.copy(posFor(i, 0)); api.setDizzy(i, false); p.trail = false; }); overview(); },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); R.dispose(); R.domElement.remove(); },
  };
  return api;
}
