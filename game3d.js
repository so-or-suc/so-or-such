// Grammar Space Race — 3D world (three.js)
import * as THREE from './vendor/three-bundle.js';

const TILE_COL = { S: '#FFD54F', Q: '#2B6CB0', I: '#8A1F45', B: '#2E9E5B', M: '#8A5A2B' };
const TILE_LAB = { S: 'START', Q: 'QUESTION', I: 'IMPOSTOR', B: 'BOOST +2', M: 'METEOR −2' };
const TILE_SYM = { S: '▲', Q: '?', I: '!', B: '»', M: '●' };
const PITCH = 2.35;

function tileRC(i) { if (i <= 7) return [1, i + 1]; if (i <= 11) return [i - 6, 8]; if (i <= 19) return [6, 8 - (i - 12)]; return [6 - (i - 19), 1]; }
function tilePos(i) { const [r, c] = tileRC(i); return new THREE.Vector3((c - 4.5) * PITCH, 0, (r - 3.5) * PITCH); }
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

export async function create(container, opts) {
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  R.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
  R.setSize(container.clientWidth, container.clientHeight);
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true;
  container.appendChild(R.domElement);
  R.domElement.setAttribute('role', 'img'); R.domElement.setAttribute('aria-label', '3D game board: a spaceship track with 24 squares and robot players');
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#070B1F'); scene.fog = new THREE.Fog('#070B1F', 60, 160);
  const cam = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, .1, 400);
  cam.position.set(0, 18, 16);
  scene.add(new THREE.HemisphereLight('#cfe0ff', '#262a48', 1.15));
  const sun = new THREE.DirectionalLight('#ffffff', 1.7); sun.position.set(8, 16, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); scene.add(sun);

  // stars + planets
  { const n = 2200, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(110 + Math.random() * 40); p.set([v.x, v.y, v.z], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: .7, sizeAttenuation: true, map: dotTex, transparent: true, depthWrite: false }))); }
  const planet1 = new THREE.Mesh(new THREE.SphereGeometry(9, 40, 30), std('#F0A35E', { roughness: .9 })); planet1.position.set(-48, -4, -60); scene.add(planet1);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(14, .8, 8, 80), std('#E8D2A8', { roughness: .8 })); ring.rotation.x = 1.25; ring.position.copy(planet1.position); scene.add(ring);
  const planet2 = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 24), std('#3FC7C9', { roughness: .8 })); planet2.position.set(52, 14, -70); scene.add(planet2);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 18), std('#C9CFDA', { roughness: 1 })); moon.position.set(30, -10, -45); scene.add(moon);

  // board
  const base = new THREE.Mesh(new THREE.BoxGeometry(8 * PITCH + 1.4, .6, 6 * PITCH + 1.4), std('#1B2447', { metalness: .6, roughness: .35 })); base.position.y = -.45; base.receiveShadow = true; scene.add(base);
  const edgeM = new THREE.MeshBasicMaterial({ color: '#4FE3F0' });
  [[0, 3 * PITCH + .72, 8 * PITCH + 1.4, .08], [0, -3 * PITCH - .72, 8 * PITCH + 1.4, .08]].forEach(([x, z, w, d]) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, .1, d), edgeM); e.position.set(x, -.12, z); scene.add(e); });
  [[4 * PITCH + .72], [-4 * PITCH - .72]].forEach(([x]) => { const e = new THREE.Mesh(new THREE.BoxGeometry(.08, .1, 6 * PITCH + 1.4), edgeM); e.position.set(x, -.12, 0); scene.add(e); });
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
  const posFor = (i, prog) => tilePos(prog % 24).add(new THREE.Vector3(OFF[i][0], .17, OFF[i][1]));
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
  const camGoal = { pos: new THREE.Vector3(0, 18, 16), look: new THREE.Vector3(0, 0, .6) }, camLook = new THREE.Vector3(0, 0, .6);
  let follow = -1, shake = 0;
  const overview = () => { follow = -1; camGoal.pos.set(0, 18, 16); camGoal.look.set(0, 0, .6); };
  const focus = (i) => { follow = i; };

  // stage (impostor scene)
  const STAGE = new THREE.Vector3(80, 0, 0);
  const stageG = new THREE.Group(); stageG.position.copy(STAGE); scene.add(stageG);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.4, .5, 48), std('#24164A', { metalness: .5, roughness: .4 })); floor.position.y = -.25; floor.receiveShadow = true; stageG.add(floor);
  const floorRing = new THREE.Mesh(new THREE.TorusGeometry(6.9, .09, 8, 80), new THREE.MeshBasicMaterial({ color: '#FF3B5C' })); floorRing.rotation.x = Math.PI / 2; floorRing.position.y = .02; stageG.add(floorRing);
  const alarm = new THREE.PointLight('#FF2A3A', 0, 30); alarm.position.set(0, 6, 2); stageG.add(alarm);
  const alarmBulb = new THREE.Mesh(new THREE.SphereGeometry(.4, 20, 14), new THREE.MeshBasicMaterial({ color: '#FF2A3A' })); alarmBulb.position.set(0, 5.4, -3); stageG.add(alarmBulb);
  let stage = null, bubbleEls = null;
  const fitK = (halfW, dist) => Math.max(1, halfW / (Math.tan(THREE.MathUtils.degToRad(22.5)) * cam.aspect * dist));

  // resize + loop
  const ro = new ResizeObserver(() => { const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); });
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
    if (stage && bubbleEls) stage.bots.forEach((b, i) => { const el = bubbleEls[i]; if (!el) return; const v = tmp.copy(b.anchor).project(cam); el.style.left = ((v.x + 1) / 2 * 100) + '%'; el.style.top = ((1 - v.y) / 2 * 100) + '%'; });
    R.render(scene, cam);
  }
  loop();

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
    placeAll(progs) { progs.forEach((pg, i) => { players[i].prog = pg; players[i].r.position.copy(posFor(i, pg)); }); },
    reset(n) { players.forEach((p, i) => { p.prog = 0; p.r.visible = true; p.r.scale.setScalar(.55); p.r.position.copy(posFor(i, 0)); api.setDizzy(i, false); p.trail = false; }); overview(); },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); R.dispose(); R.domElement.remove(); },
  };
  return api;
}
