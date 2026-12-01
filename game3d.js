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

function makeHades() {
  // original hooded underworld figure: dark robe, spiky crown, glowing red eyes, two-pronged staff
  const g = new THREE.Group();
  const robe = std('#1A1426', { roughness: .85 }), robe2 = std('#2A2040', { roughness: .8 }), trim = std('#7A1E33', { roughness: .5 }), gold = std('#9C7A28', { metalness: .85, roughness: .3 }), iron = std('#3A3A46', { metalness: .8, roughness: .35 }), skin = std('#8E8C9C', { roughness: .7 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.3, 28), robe); body.position.y = 1.65; g.add(body);
  const sash = new THREE.Mesh(new THREE.TorusGeometry(.62, .09, 8, 28), trim); sash.rotation.x = Math.PI / 2; sash.position.y = 2.05; g.add(sash);
  const sh = new THREE.Mesh(new THREE.SphereGeometry(.78, 24, 16), robe2); sh.scale.set(1.25, .6, .9); sh.position.y = 3.05; g.add(sh);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(.62, 24, 18), robe2); hood.scale.set(1, 1.15, 1); hood.position.y = 3.65; g.add(hood);
  const face = new THREE.Mesh(new THREE.SphereGeometry(.45, 20, 14), new THREE.MeshBasicMaterial({ color: '#050308' })); face.scale.set(1, 1.1, .6); face.position.set(0, 3.58, .3); g.add(face);
  const eyeM = new THREE.MeshBasicMaterial({ color: '#FF3B2F' });
  const eyes = [-1, 1].map(k => { const e = new THREE.Mesh(new THREE.SphereGeometry(.075, 12, 8), eyeM); e.scale.set(1.5, .7, 1); e.position.set(k * .16, 3.62, .55); g.add(e); return e; });
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; const c = new THREE.Mesh(new THREE.ConeGeometry(.09, .42 + (k % 2) * .2, 6), gold); c.position.set(Math.sin(a) * .48, 4.28, Math.cos(a) * .48); g.add(c); }
  const band = new THREE.Mesh(new THREE.TorusGeometry(.5, .06, 8, 28), gold); band.rotation.x = Math.PI / 2; band.position.y = 4.1; g.add(band);
  [-1, 1].forEach(k => { const arm = new THREE.Mesh(new THREE.CylinderGeometry(.17, .26, 1.3, 12), robe2); arm.position.set(k * .95, 2.55, .2); arm.rotation.z = k * .35; arm.rotation.x = -.35; g.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 10), skin); hand.position.set(k * 1.18, 2.0, .48); g.add(hand); });
  const staff = new THREE.Group(); staff.position.set(1.2, 0, .5); g.add(staff);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 4.6, 10), iron); pole.position.y = 2.3; staff.add(pole);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(.6, .08, .08), iron); bar.position.y = 4.5; staff.add(bar);
  [-1, 1].forEach(k => { const pr = new THREE.Mesh(new THREE.ConeGeometry(.07, .6, 8), iron); pr.position.set(k * .27, 4.85, 0); staff.add(pr); });
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { eyes };
  return g;
}
function makePortal() {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), new THREE.MeshBasicMaterial({ color: '#12001F', transparent: true, opacity: .92 })); disc.rotation.x = -Math.PI / 2; disc.position.y = .06; g.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, .12, 10, 48), new THREE.MeshBasicMaterial({ color: '#B23CFF' })); ring.rotation.x = Math.PI / 2; ring.position.y = .08; g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.25, .05, 8, 40), new THREE.MeshBasicMaterial({ color: '#FF3B5C' })); ring2.rotation.x = Math.PI / 2; ring2.position.y = .09; g.add(ring2);
  const light = new THREE.PointLight('#B23CFF', 30, 10); light.position.y = 1.5; g.add(light);
  g.userData = { ring, ring2, light };
  return g;
}
function makeLuckyCat() {
  // traditional Japanese beckoning cat (maneki-neko), golden
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: '#E8B730', metalness: .85, roughness: .22, emissive: '#5a3a00', emissiveIntensity: .25 });
  const red = std('#D6262E', { roughness: .4 }), dark = std('#2A1A0A'), pink = std('#FF8FA0');
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 24), gold); body.scale.set(1, 1.08, .9); body.position.y = 1.25; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), gold); head.scale.set(1.1, .95, .95); head.position.y = 2.85; g.add(head);
  [-1, 1].forEach(k => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(.32, .55, 4), gold); ear.position.set(k * .62, 3.72, 0); ear.rotation.z = -k * .3; g.add(ear);
    const ein = new THREE.Mesh(new THREE.ConeGeometry(.18, .32, 4), red); ein.position.set(k * .6, 3.68, .14); ein.rotation.z = -k * .3; g.add(ein);
    const eye = new THREE.Mesh(new THREE.TorusGeometry(.14, .035, 6, 16, Math.PI), dark); eye.position.set(k * .36, 3.0, .9); g.add(eye);
    for (let w = 0; w < 2; w++) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .7, 4), dark); wh.rotation.z = Math.PI / 2 + k * (w ? .15 : -.1); wh.position.set(k * .72, 2.68 + w * .1, .82); g.add(wh); }
    const foot = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 12), gold); foot.scale.y = .55; foot.position.set(k * .5, .18, .72); g.add(foot);
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), pink); nose.position.set(0, 2.8, .95); g.add(nose);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(.1, .025, 6, 16, Math.PI), dark); mouth.rotation.z = Math.PI; mouth.position.set(0, 2.66, .93); g.add(mouth);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.78, .1, 10, 36), red); collar.rotation.x = Math.PI / 2 - .15; collar.position.y = 2.05; g.add(collar);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), gold); bell.position.set(0, 1.86, .86); g.add(bell);
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .08, 28), gold); coin.scale.set(.7, 1, 1.15); coin.rotation.x = Math.PI / 2; coin.rotation.z = .25; coin.position.set(-.55, 1.3, 1.02); g.add(coin);
  const cpaw = new THREE.Mesh(new THREE.SphereGeometry(.26, 14, 10), gold); cpaw.position.set(-.35, 1.05, 1.0); g.add(cpaw);
  const arm = new THREE.Group(); arm.position.set(.82, 2.05, .25); g.add(arm);
  const up = new THREE.Mesh(new THREE.CylinderGeometry(.24, .28, 1.0, 14), gold); up.position.y = .45; arm.add(up);
  const paw = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 12), gold); paw.position.y = 1.0; arm.add(paw);
  const pad = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), pink); pad.scale.z = .4; pad.position.set(0, 1.0, .27); arm.add(pad);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { arm };
  return g;
}

export async function create(container, opts) {
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  R.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
  R.setSize(container.clientWidth, container.clientHeight);
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true;
  container.appendChild(R.domElement);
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
  const slimeM = new Map(), canM = new Map();
  let cat = null, catT = 0, carObj = null, hades = null, portal = null, lucky = null;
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
    canM.forEach((c, t) => { c.rotation.y += dt * 1.6; c.position.y = .2 + Math.sin(T * 3 + t) * .12; });
    slimeM.forEach((s) => s.userData.bubbles.forEach((b, k) => { const f = (T * .8 + k / 3) % 1; b.position.y = .1 + f * .35; b.scale.setScalar(1 - f * .6); }));
    if (cat && cat.userData.walking) { catT += dt * .16; const p = CAT_PATH(catT), q = CAT_PATH(catT + .02); cat.position.set(p.x, .2 + Math.abs(Math.sin(T * 5)) * .12, p.z); cat.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); cat.rotation.z = Math.sin(T * 5) * .06;
      cat.userData.legs.forEach((l, k) => { l.rotation.x = Math.sin(T * 5 + (k % 2 ? Math.PI : 0) + (k > 1 ? Math.PI : 0)) * .45; }); cat.userData.tail.rotation.z = Math.sin(T * 2) * .4; cat.userData.head.rotation.y = Math.sin(T * .7) * .25; }
    if (portal) { portal.userData.ring.rotation.z += dt * 2; portal.userData.ring2.rotation.z -= dt * 3; portal.userData.light.intensity = 25 + Math.sin(T * 6) * 10; if (Math.random() < .5) emit(portal.position.clone().add(new THREE.Vector3((Math.random() - .5) * 2.6, .2, (Math.random() - .5) * 2.6)), { color: Math.random() < .5 ? '#B23CFF' : '#FF3B5C', size: .5, life: .9, speed: .4, gravity: -1.5 }); }
    if (hades && hades.userData.idle) { hades.position.y = hades.userData.baseY + Math.sin(T * 1.6) * .12; hades.userData.eyes.forEach(e => e.scale.y = .7 * (Math.random() < .03 ? .1 : 1)); }
    if (lucky) { lucky.userData.arm.rotation.z = .35 + Math.sin(T * (lucky.userData.fast ? 14 : 5)) * .45; lucky.rotation.y = Math.sin(T * .8) * .25; }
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
    setMarks(slime, cans) {
      [...slimeM.keys()].forEach(t => { if (!slime.includes(t)) { const m = slimeM.get(t); slimeM.delete(t); tween(.35, (e) => m.scale.setScalar(1 - e), ease.inOut).then(() => scene.remove(m)); } });
      slime.forEach(t => { if (!slimeM.has(t)) { const m = makeSlime(); m.position.copy(tilePos(t)).add(new THREE.Vector3(0, .2, 0)); scene.add(m); slimeM.set(t, m); } });
      [...canM.keys()].forEach(t => { if (!cans.includes(t)) { scene.remove(canM.get(t)); canM.delete(t); } });
      cans.forEach(t => { if (!canM.has(t)) { const c = makeCan(); c.position.copy(tilePos(t)).add(new THREE.Vector3(.55, .2, -.5)); scene.add(c); canM.set(t, c); } });
    },
    async slimeRain(tiles) {
      overview(); await wait(.5);
      await Promise.all(tiles.map((t, k) => (async () => {
        await wait(k * .35);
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
      const at = p.clone().addScaledVector(toC, 3.2).setY(0);
      follow = -1; camGoal.pos.copy(p).lerp(at, .5).add(new THREE.Vector3(0, 6.5, 0)).addScaledVector(toC, -9); camGoal.look.copy(p).lerp(at, .5).add(new THREE.Vector3(0, 2, 0));
      portal = makePortal(); portal.position.copy(at); portal.scale.setScalar(.01); scene.add(portal);
      await tween(.6, (e) => portal.scale.setScalar(e), ease.back);
      hades = makeHades(); hades.position.copy(at).setY(-5); hades.rotation.y = Math.atan2(p.x - at.x, p.z - at.z); hades.userData.baseY = .1; scene.add(hades);
      await tween(1.6, (e) => { hades.position.y = -5 + 5.1 * e; for (let k = 0; k < 3; k++) emit(at.clone().add(new THREE.Vector3((Math.random() - .5) * 2.4, .3, (Math.random() - .5) * 2.4)), { color: ['#3A1450', '#7A1E33', '#B23CFF'][k], size: 1.1, life: 1.2, speed: .8, gravity: -2 }); }, ease.out);
      hades.userData.idle = true; shake = .35;
      burst(at.clone().add(new THREE.Vector3(0, 4, 0)), ['#FF3B2F', '#B23CFF', '#FF8A3D'], 70, 6, .6, 1, -1);
      await wait(.8);
    },
    hadesResult(i, good) {
      const p = players[i].r.position.clone().add(new THREE.Vector3(0, .9, 0));
      if (good) { burst(p, ['#5FE0A0', '#FFD54F', '#ffffff'], 70, 6, .5, 1, 2); for (let k = 0; k < 14; k++) emit(p, { star: true, size: .5, life: 1.2, speed: 5, gravity: 3 }); }
      else { burst(p, ['#FF3B2F', '#B23CFF', '#3A1450', '#FF8A3D'], 90, 7, .6, 1, -1); shake = .5; }
    },
    async hadesOut() {
      if (!hades) return; const h = hades, pt = portal; h.userData.idle = false; const y0 = h.position.y;
      await tween(1.1, (e) => { h.position.y = y0 - 5.2 * e; }, ease.inOut); scene.remove(h); if (hades === h) hades = null;
      await tween(.45, (e) => pt.scale.setScalar(1 - e), ease.inOut); scene.remove(pt); if (portal === pt) portal = null;
    },
    async luckyIn() {
      overview(); title.visible = false; lucky = makeLuckyCat(); lucky.position.set(0, .1, .6); lucky.scale.setScalar(.01); scene.add(lucky);
      burst(new THREE.Vector3(0, 2.2, 1.2), ['#FFD54F', '#E8B730', '#ffffff', '#FF6B4A'], 120, 7, .7, 1.2, 0);
      for (let k = 0; k < 20; k++) emit(new THREE.Vector3(0, 2.5, 1.2), { star: true, size: .6, life: 1.4, speed: 6, gravity: 2 });
      await tween(.8, (e) => lucky.scale.setScalar(2.3 * e), ease.back); await wait(1);
    },
    async shuffleTo(progs) {
      if (lucky) { lucky.userData.fast = true; burst(new THREE.Vector3(2.1, 7, 1.2), ['#FFD54F', '#ffffff'], 40, 5, .4, .8, 1); }
      const from = players.map(p => p.r.position.clone());
      players.forEach((p, i) => { p.prog = progs[i]; });
      const to = players.map((p, i) => posFor(i, progs[i]));
      await tween(1.2, (e) => players.forEach((p, i) => { p.r.position.lerpVectors(from[i], to[i], e); p.r.position.y += Math.sin(e * Math.PI) * 4.5; p.r.rotation.y = e * Math.PI * 4; if (Math.random() < .3) emit(p.r.position.clone(), { color: '#FFD54F', size: .45, life: .5, speed: .5 }); }), ease.inOut);
      to.forEach(t => burst(t.clone().add(new THREE.Vector3(0, .5, 0)), ['#FFD54F', '#E8B730', '#ffffff'], 26, 4, .4, .7, 2));
      if (lucky) lucky.userData.fast = false;
    },
    async luckyOut() {
      if (!lucky) return; const c = lucky; burst(new THREE.Vector3(0, 2.2, 1.2), ['#FFD54F', '#E8B730', '#ffffff'], 90, 6, .7, 1, 0);
      await tween(.5, (e) => c.scale.setScalar(2.3 * (1 - e)), ease.inOut); scene.remove(c); if (lucky === c) { lucky = null; title.visible = true; }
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
        const mid = ch.target >= 0 ? players[ch.target].r.position.clone().setY(.15) : new THREE.Vector3((Math.random() - .5) * 20, .15, (Math.random() - .5) * 15);
        const a = mid.clone().addScaledVector(dir, -20), b = mid.clone().addScaledVector(dir, 20);
        k.rotation.y = Math.atan2(dir.x, dir.z);
        const dur = 2.6 - ch.size * .15; let hit = false;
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
    reset(n) { api.setMarks([], []); api.catOff(); players.forEach((p, i) => { p.prog = 0; p.r.visible = true; p.r.scale.setScalar(.55); p.r.position.copy(posFor(i, 0)); api.setDizzy(i, false); p.trail = false; }); overview(); },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); R.dispose(); R.domElement.remove(); },
  };
  return api;
}
