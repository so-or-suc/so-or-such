// Event square: roulette + duel screens (Spanish instructions)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const EVENTS = {
  slime: { ic: '🟢', name: 'Lluvia de slime', txt: '¡Cae slime en <b>23 casillas</b> al azar! Si pasas por una casilla con slime, <b>te quedas pegado ahí</b>, aunque hayas sacado más en el dado. El slime dura <b>una ronda</b> y luego desaparece.' },
  swap: { ic: '✊', name: 'Inversión', txt: '¡Duelo de <b>piedra, papel o tijera</b> en la vida real! Elige a un rival y juéguenlo de verdad.<br>• Si <b>ganas y vas detrás</b> de él: <b>cambian de lugar</b>.<br>• Si <b>ganas y vas delante</b>: tu rival <b>retrocede 3</b>.<br>• Si <b>pierdes</b>: tú <b>retrocedes 2</b>.' },
  agents: { ic: '🚓', name: 'Agentes metropolitanos', txt: '¡Llega una patrulla con la sirena encendida y te pone una <b>multa</b>! Retrocedes <b>5 casillas</b>.' },
  star: { ic: '🌠', name: 'Deseo a la estrella', txt: 'Solo le puede salir al que va <b>más atrás</b>. ¡Todos los jugadores (incluso el que va ganando) quedan en la <b>misma casilla</b>: una detrás del que va más adelante!' },
  cat: { ic: '🐈', name: 'Gato gigante', txt: 'Aparece un <b>gato gigante y gordo</b>… y no hace nada. Solo camina por ahí durante una ronda. 🐾' },
  cans: { ic: '⚡', name: 'Latas energéticas', txt: 'Caen <b>4 latas</b> en casillas al azar. Si caes en una, ¡te la tomas y <b>avanzas 1 casilla más</b>! Se quedan en el tablero hasta que alguien se las tome.' },
  hades: { ic: '😈', name: 'El trato malvado', txt: '¡<b>Hades</b> sale del inframundo y te ofrece un trato! Gira su ruleta de <b>10 espacios</b>: 5 son buenos (<b>avanzas 1, 2, 3, 4 o 5</b>) y 5 son malos (<b>retrocedes 1, 2, 3, 4 o 5</b>). ¿Tendrás suerte?' },
  lucky: { ic: '🐱', name: 'El gato dorado', txt: 'Aparece un <b>gato de la suerte japonés</b> dorado y mueve su patita… ¡y <b>cambia de lugar a todos los jugadores al azar 3 veces</b>! Donde queden después del tercer cambio, ahí se quedan.' },
  poseidon: { ic: '🔱', name: 'La ira de Poseidón', txt: '¡<b>Poseidón</b> sale del mar y pone <b>agua en la casilla de enfrente de cada jugador</b> durante una ronda! Para cruzar el agua necesitas sacar número <b>par</b> (2, 4 o 6). Si sacas <b>impar</b> (1, 3 o 5), no puedes cruzar y <b>te quedas donde estás</b>.' },
  wizard: { ic: '🧙', name: 'El mago y los 3 vasos', txt: 'Un mago esconde algo debajo de <b>3 vasos</b> y los revuelve. ¡Elige uno!<br>• 🎁 <b>Premio</b>: avanzas 2.<br>• 💀 <b>Castigo</b>: retrocedes 2.<br>• 💀💀 <b>Castigo doble</b>: retrocedes 2 y <b>eliges a otro jugador</b> que también retrocede 2.' },
  chicken: { ic: '🐔', name: 'Invasión de pollos', txt: '¡Salen <b>30 pollos</b> corriendo por todo el tablero! Si uno te golpea, retrocedes de <b>1 a 5 casillas</b> según el tamaño del pollo.' },
};
export const EVENT_IDS = Object.keys(EVENTS);

const CSS = `
.ev{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(6,9,28,.78);backdrop-filter:blur(3px);font-family:Nunito,sans-serif;color:#fff;animation:evIn .3s ease-out}
@keyframes evIn{from{opacity:0}to{opacity:1}}
.ev-in{width:min(1000px,100%);max-height:100%;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center}
.ev-tag{font:800 16px 'Baloo 2',sans-serif;letter-spacing:.18em;color:#FFD54F}
.ev h2{font:800 clamp(30px,4.6vw,56px)/1.05 'Baloo 2',sans-serif;margin:0;text-shadow:0 4px 0 #000a}
.ev-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;width:100%}
.ev-c{background:#1B1F4B;border:4px solid #3A3F7A;border-radius:20px;padding:12px 6px;transition:transform .12s,border-color .12s,background .12s,opacity .2s}
.ev-c .ic{font-size:clamp(32px,4.4vw,48px);line-height:1.1}
.ev-c .nm{font:800 clamp(14px,1.6vw,19px)/1.1 'Baloo 2',sans-serif}
.ev-c.off{opacity:.28}
.ev-c.on{border-color:#FFD54F;background:#4A2F8A;transform:scale(1.07);box-shadow:0 0 28px #FFD54F88}
.ev-c.pick{animation:evPick .55s ease-in-out 3}
@keyframes evPick{50%{transform:scale(1.15)}}
.ev-card{background:#FFF9EE;color:#1E2A4A;border:5px solid #1E2A4A;border-radius:26px;padding:22px 26px;box-shadow:0 10px 0 #000a;max-width:760px;animation:evPop .45s cubic-bezier(.2,1.5,.5,1)}
@keyframes evPop{from{transform:scale(.4);opacity:0}}
.ev-card .big{font-size:clamp(60px,9vw,96px);line-height:1}
.ev-card h3{font:800 clamp(28px,3.6vw,42px)/1.05 'Baloo 2',sans-serif;margin:6px 0 10px}
.ev-card p{font-size:clamp(17px,1.9vw,21px);font-weight:700;margin:0;line-height:1.4;text-align:left}
.ev-btn{font:800 22px 'Baloo 2',sans-serif;padding:10px 28px;border-radius:16px;border:3px solid #1E2A4A;background:#FFD54F;color:#1E2A4A;box-shadow:0 5px 0 #1E2A4A;cursor:pointer;margin-top:6px}
.ev-btn:active{transform:translateY(3px);box-shadow:0 2px 0 #1E2A4A}
.ev-players{display:flex;flex-wrap:wrap;gap:14px;justify-content:center}
.ev-p{display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 18px 14px;border-radius:20px;border:4px solid #1E2A4A;background:#fff;color:#1E2A4A;box-shadow:0 6px 0 #1E2A4A;cursor:pointer;font:800 22px 'Baloo 2',sans-serif;min-width:150px}
.ev-p small{font:800 14px Nunito,sans-serif;color:#55607A}
.ev-p:hover{background:#FFF3C4}
.ev-vs{font:800 clamp(40px,6vw,70px) 'Baloo 2',sans-serif;color:#FFD54F;align-self:center}
.ev-hands{font-size:clamp(44px,7vw,80px);letter-spacing:.2em;animation:evShake .5s ease-in-out infinite}
@keyframes evShake{50%{transform:translateY(-10px) rotate(-6deg)}}
.ev.hd{background:radial-gradient(ellipse at 50% 110%,rgba(120,20,60,.92),rgba(20,4,30,.94) 60%,rgba(6,2,12,.96))}
.hd-row{display:flex;align-items:center;justify-content:center;gap:clamp(10px,3vw,40px);flex-wrap:wrap}
.hd-fig{width:clamp(120px,18vw,190px);filter:drop-shadow(0 0 22px #B23CFF88);animation:hdFloat 2.4s ease-in-out infinite}
@keyframes hdFloat{50%{transform:translateY(-10px)}}
.hd-wrap{position:relative;width:min(340px,72vw);aspect-ratio:1}
.hd-ptr{position:absolute;left:50%;top:-14px;margin-left:-16px;width:0;height:0;border-left:16px solid transparent;border-right:16px solid transparent;border-top:30px solid #FFD54F;filter:drop-shadow(0 3px 0 #000);z-index:2}
.hd-wheel{position:absolute;inset:0;border-radius:50%;border:8px solid #1A0A24;box-shadow:0 0 0 4px #9C7A28,0 0 40px #B23CFF77}
.hd-lab{position:absolute;left:50%;top:50%;width:64px;margin:-16px 0 0 -32px;text-align:center;font:800 clamp(20px,3vw,30px)/32px 'Baloo 2',Arial,sans-serif;color:#fff;text-shadow:0 2px 0 #000}
.hd-hub{position:absolute;left:50%;top:50%;width:22%;height:22%;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,#3A1450,#12001F);border:4px solid #9C7A28;display:flex;align-items:center;justify-content:center;font-size:clamp(22px,3.4vw,34px)}
.hd-res{font:800 clamp(28px,4.4vw,50px)/1.1 'Baloo 2',sans-serif;min-height:1.1em;margin:0}
.hd-res,.hd-res *{text-decoration:none!important}
.hd-res.good{color:#7BE59B;text-shadow:0 0 18px #2E9E5B}.hd-res.bad{color:#FF6B6B;text-shadow:0 0 18px #B2002A}
.hd-fig{overflow:visible}
.hd-eyes{animation:hdEyes 1.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes hdEyes{50%{filter:brightness(1.8);transform:scale(1.15)}}
.hd-flame{transform-box:fill-box;transform-origin:50% 100%;animation:hdFl .5s ease-in-out infinite alternate}.hd-flame.f2{animation-delay:.2s}.hd-flame.f3{animation-delay:.35s}
@keyframes hdFl{from{transform:scaleY(.7)}to{transform:scaleY(1.3)}}
.hd-cape{transform-box:fill-box;transform-origin:50% 0;animation:hdCape 3s ease-in-out infinite}
@keyframes hdCape{50%{transform:scaleX(1.04) skewX(2deg)}}
.hd-gem{animation:hdGem 1s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes hdGem{50%{transform:scale(1.35);filter:brightness(1.6)}}
.hd-soul{transform-origin:96px 140px;animation:hdOrbit 4s linear infinite}.hd-soul.s2{animation-delay:-1.33s}.hd-soul.s3{animation-delay:-2.66s}
@keyframes hdOrbit{from{transform:rotate(0) translateX(92px) scale(1)}50%{transform:rotate(180deg) translateX(92px) scale(.6)}to{transform:rotate(360deg) translateX(92px) scale(1)}}
.hd-fig.laugh{animation:hdLaugh .12s linear 10,hdFloat 2.4s ease-in-out infinite}
@keyframes hdLaugh{50%{transform:translate(3px,-3px) rotate(-2deg)}}
.hd-fig.laugh .hd-eyes{animation:none;filter:brightness(2.4)}
.hd-fig.sour{transform:rotate(-6deg);transition:transform .4s}
.hd-bulb{position:absolute;width:12px;height:12px;margin:-6px;border-radius:50%;background:#FFE39A;box-shadow:0 0 8px #FFD54F;animation:hdBulb .8s steps(1) infinite}
.hd-bulb.b2{animation-delay:.4s}.hd-wrap.spin .hd-bulb{animation-duration:.18s}
@keyframes hdBulb{50%{background:#5a3a6a;box-shadow:none}}
.hd-flash{position:fixed;inset:0;pointer-events:none;animation:hdFlash .7s ease-out forwards}
@keyframes hdFlash{from{opacity:.85}to{opacity:0}}
.ev.wz{background:radial-gradient(ellipse at 50% 100%,rgba(60,30,120,.94),rgba(12,8,36,.95) 65%)}
.wz-fig{width:clamp(110px,15vw,170px);animation:hdFloat 2.6s ease-in-out infinite;filter:drop-shadow(0 0 18px #7FE3FF66)}
.wz-wand{transform-box:fill-box;transform-origin:50% 100%;animation:wzWave 1.2s ease-in-out infinite}
@keyframes wzWave{50%{transform:rotate(-12deg)}}
.wz-fig.cast .wz-wand{animation-duration:.25s}
.cg{position:relative;width:min(560px,86vw);height:clamp(170px,26vw,230px);border-radius:24px;background:linear-gradient(#5A3A1E,#3A2410);border:5px solid #1E1208;box-shadow:inset 0 10px 0 #7A5230,0 8px 0 #000a}
.cg-slot{position:absolute;bottom:18px;width:30%;height:82%;margin-left:-15%;border:0;background:none;padding:0;cursor:pointer;transition:left .32s cubic-bezier(.5,0,.3,1)}
.cg-slot:disabled{cursor:default}
.cg-slot.hop .cg-cup{animation:cgHop var(--hd,.32s) ease-in-out}
.cg-slot.dip .cg-cup{animation:cgDip var(--hd,.32s) ease-in-out}
@keyframes cgDip{50%{transform:translateY(8px) scaleY(.94)}}
@keyframes cgHop{50%{transform:translateY(-14px)}}
.cg-item{position:absolute;left:0;right:0;bottom:6px;opacity:0;visibility:hidden;transition:opacity .15s,visibility 0s .15s;font:800 clamp(18px,2.6vw,28px)/1.1 'Baloo 2',Arial,sans-serif;color:#fff;text-shadow:0 2px 0 #000;text-align:center}
.cg-item small{display:block;font-size:.55em}
.cg-slot.up .cg-item{opacity:1;visibility:visible;transition:opacity .25s .1s}
.cg-cup{position:absolute;z-index:1;left:4%;right:4%;bottom:0;height:88%;transition:transform .45s cubic-bezier(.3,1.4,.5,1);filter:drop-shadow(0 6px 0 #0007)}
.cg-slot.up .cg-cup{transform:translateY(-62%) rotate(-8deg)}
.cg-slot:not(:disabled):hover .cg-cup{transform:translateY(-6px)}
.cg-slot.pick{outline:4px solid #FFD54F;outline-offset:6px;border-radius:18px}
@media (max-width:700px){.ev-grid{grid-template-columns:repeat(3,1fr)}.ev-p{min-width:120px;font-size:18px}}
`;

function open() {
  if (!document.getElementById('ev-css')) { const st = document.createElement('style'); st.id = 'ev-css'; st.textContent = CSS; document.head.appendChild(st); }
  const root = document.createElement('div'); root.className = 'ev'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Evento');
  root.innerHTML = '<div class="ev-in"></div>';
  document.body.appendChild(root);
  const box = root.firstChild;
  const wait = (sel) => new Promise((res) => { const h = (e) => { const b = e.target.closest(sel); if (!b) return; root.removeEventListener('click', h); res(b); }; root.addEventListener('click', h); });
  return { root, box, wait, close: () => root.remove() };
}

// Spins the event wheel and shows the chosen event card. avail = ids that can come out.
export async function spin(chosen, avail, who) {
  const ui = open();
  try {
    const ids = EVENT_IDS;
    ui.box.innerHTML = `<div class="ev-tag">CASILLA DE EVENTO · ${esc(who)}</div><h2>¡RULETA DE EVENTOS!</h2>
      <div class="ev-grid">${ids.map((id, i) => `<div class="ev-c ${avail.includes(id) ? '' : 'off'}" id="evc${i}"><div class="ic">${EVENTS[id].ic}</div><div class="nm">${EVENTS[id].name}</div></div>`).join('')}</div>
      <p style="font-weight:800;font-size:18px;margin:0" id="evTxt">Girando…</p>`;
    const seq = ids.map((id, i) => i).filter((i) => avail.includes(ids[i]));
    const target = seq.indexOf(ids.indexOf(chosen));
    const steps = seq.length * 2 + target;
    let k = 0;
    for (let s = 0; s <= steps; s++) {
      ui.box.querySelectorAll('.ev-c').forEach((c) => c.classList.remove('on'));
      k = seq[s % seq.length]; ui.box.querySelector('#evc' + k).classList.add('on');
      await sleep(55 + Math.pow(s / steps, 3) * 320);
    }
    ui.box.querySelector('#evc' + k).classList.add('pick');
    await sleep(1300);
    const E = EVENTS[chosen];
    ui.box.innerHTML = `<div class="ev-tag">EVENTO</div><div class="ev-card"><div class="big">${E.ic}</div><h3>${E.name}</h3><p>${E.txt}</p><button class="ev-btn" data-ev="ok">¡Vamos! →</button></div>`;
    await ui.wait('[data-ev=ok]');
  } finally { ui.close(); }
}

// Choose a rival for the rock-paper-scissors duel. players: [{name,color,ant,prog}]
export async function chooseRival(players, me, alien, tag = 'INVERSIÓN', title = '¿A quién vas a retar?') {
  const ui = open();
  try {
    ui.box.innerHTML = `<div class="ev-tag">${tag} · ${esc(players[me].name)}</div><h2>${title}</h2>
      <div class="ev-players">${players.map((p, i) => i === me ? '' : `<button class="ev-p" data-ev="r" data-i="${i}">${alien(p.color, p.ant, 'happy', 70)}${esc(p.name)}<small>Casilla ${p.prog}</small></button>`).join('')}</div>`;
    const b = await ui.wait('[data-ev=r]');
    return +b.dataset.i;
  } finally { ui.close(); }
}

// Real-life rock-paper-scissors: who won?
export async function whoWon(players, a, b, alien) {
  const ui = open();
  try {
    ui.box.innerHTML = `<div class="ev-tag">INVERSIÓN</div><h2>¡Piedra, papel o tijera!</h2><div class="ev-hands">✊ ✋ ✌️</div>
      <div class="ev-card" style="padding:14px 22px"><p style="text-align:center"><b>${esc(players[a].name)}</b> y <b>${esc(players[b].name)}</b>: ¡jueguen en la vida real! Luego toquen al <b>ganador</b>.</p></div>
      <div class="ev-players"><button class="ev-p" data-ev="w" data-i="${a}">${alien(players[a].color, players[a].ant, 'happy', 80)}${esc(players[a].name)}<small>¡Ganó!</small></button>
      <div class="ev-vs">VS</div>
      <button class="ev-p" data-ev="w" data-i="${b}">${alien(players[b].color, players[b].ant, 'happy', 80)}${esc(players[b].name)}<small>¡Ganó!</small></button></div>`;
    const btn = await ui.wait('[data-ev=w]');
    return +btn.dataset.i;
  } finally { ui.close(); }
}

// original hooded underworld figure (not based on any film design)
const HADES_SVG = `<svg viewBox="0 0 200 260" class="hd-fig" id="hdFig" aria-hidden="true"><defs>
<radialGradient id="hdA"><stop offset="0" stop-color="#B23CFF" stop-opacity=".6"/><stop offset="1" stop-color="#B23CFF" stop-opacity="0"/></radialGradient>
<linearGradient id="hdRobe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E2048"/><stop offset="1" stop-color="#0C0614"/></linearGradient>
<linearGradient id="hdG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE39A"/><stop offset=".5" stop-color="#C9A13A"/><stop offset="1" stop-color="#7A5A14"/></linearGradient>
<radialGradient id="hdE"><stop offset="0" stop-color="#FFF2D0"/><stop offset=".35" stop-color="#FF3B2F"/><stop offset="1" stop-color="#FF3B2F" stop-opacity="0"/></radialGradient>
<radialGradient id="hdGem"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#D98BFF"/><stop offset="1" stop-color="#9A1BFF"/></radialGradient></defs>
<ellipse cx="96" cy="140" rx="96" ry="118" fill="url(#hdA)"/>
<g class="hd-cape"><path d="M42 98 Q20 170 18 246 L58 236 L74 250 L96 238 L118 250 L134 236 L174 246 Q172 170 150 98 Q96 76 42 98Z" fill="#1A1028" stroke="#000" stroke-width="3"/>
<path d="M50 104 Q32 170 30 236 L58 228 Q70 160 68 104Z M142 104 Q160 170 162 236 L134 228 Q122 160 124 104Z" fill="#5A1030"/></g>
<path d="M58 104 L44 238 L60 230 L72 244 L86 232 L96 246 L106 232 L120 244 L132 230 L148 238 L134 104 Q96 86 58 104Z" fill="url(#hdRobe)" stroke="#000" stroke-width="3"/>
<path d="M84 104 L78 240 L96 246 L114 240 L108 104Z" fill="#4A0F26"/>
<path d="M84 104 L78 240 M108 104 L114 240" stroke="url(#hdG)" stroke-width="3"/>
<g fill="#FF2A4A"><circle cx="96" cy="200" r="3"/><circle cx="96" cy="218" r="3"/><circle cx="96" cy="182" r="3"/></g>
<rect x="64" y="150" width="64" height="9" rx="4" fill="url(#hdG)" stroke="#000" stroke-width="1.5"/><path d="M96 146 l7 8.5 -7 8.5 -7 -8.5Z" fill="#FF2A4A" stroke="#000" stroke-width="1.5"/>
<g class="hd-flames"><path class="hd-flame" d="M52 236 q4 -18 10 -4 q4 -14 8 2 q-6 10 -18 2Z" fill="#B23CFF"/><path class="hd-flame f2" d="M88 244 q4 -20 10 -4 q5 -14 8 2 q-7 10 -18 2Z" fill="#FF3B5C"/><path class="hd-flame f3" d="M124 238 q4 -18 10 -4 q4 -14 8 2 q-6 10 -18 2Z" fill="#B23CFF"/></g>
<g stroke="#000" stroke-width="2"><ellipse cx="58" cy="100" rx="20" ry="12" fill="#2B2935"/><ellipse cx="134" cy="100" rx="20" ry="12" fill="#2B2935"/>
<path d="M44 96 l-8 -12 12 4Z M54 90 l-2 -14 8 10Z M148 96 l8 -12 -12 4Z M138 90 l2 -14 -8 10Z" fill="url(#hdG)"/></g>
<path d="M64 98 Q58 72 70 52 L96 44 L122 52 Q134 72 128 98 Q96 112 64 98Z" fill="#2A1E40" stroke="#000" stroke-width="3"/>
<path d="M68 66 Q96 30 124 66 Q120 46 96 40 Q72 46 68 66Z" fill="#24183A"/>
<ellipse cx="96" cy="76" rx="21" ry="25" fill="#050208"/>
<g class="hd-eyes"><ellipse cx="86" cy="74" rx="10" ry="6" fill="url(#hdE)"/><ellipse cx="106" cy="74" rx="10" ry="6" fill="url(#hdE)"/><ellipse cx="86" cy="74" rx="4" ry="2" fill="#FFE6C0"/><ellipse cx="106" cy="74" rx="4" ry="2" fill="#FFE6C0"/></g>
<path d="M66 50 L68 26 L76 42 L82 18 L90 38 L96 12 L102 38 L110 18 L116 42 L124 26 L126 50 Q96 40 66 50Z" fill="url(#hdG)" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/>
<g fill="#FF2A4A" stroke="#000" stroke-width="1"><circle cx="82" cy="45" r="3"/><circle cx="96" cy="43" r="3.5"/><circle cx="110" cy="45" r="3"/></g>
<path d="M60 108 Q46 140 52 168 L66 166 Q64 140 72 112Z" fill="#24183A" stroke="#000" stroke-width="2.5"/><path d="M54 168 l-3 12 M58 170 l-1 13 M62 170 l1 13 M66 168 l3 11" stroke="#B7B1C4" stroke-width="3" stroke-linecap="round"/>
<g class="hd-staff"><line x1="166" y1="20" x2="166" y2="250" stroke="#2B2935" stroke-width="7"/>
<g fill="url(#hdG)"><rect x="160" y="90" width="12" height="6" rx="2"/><rect x="160" y="150" width="12" height="6" rx="2"/><rect x="160" y="210" width="12" height="6" rx="2"/><rect x="158" y="40" width="16" height="8" rx="3"/></g>
<path d="M166 42 Q150 36 150 20 L150 4 M166 42 Q182 36 182 20 L182 4" stroke="#2B2935" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M144 8 l6 -10 6 10Z M176 8 l6 -10 6 10Z" fill="url(#hdG)"/>
<circle class="hd-gem" cx="166" cy="28" r="7" fill="url(#hdGem)"/></g>
<path d="M132 108 Q148 128 154 140 L160 134" fill="none" stroke="#24183A" stroke-width="16" stroke-linecap="round"/><circle cx="160" cy="134" r="7" fill="#B7B1C4" stroke="#000" stroke-width="2"/>
<g class="hd-souls"><circle class="hd-soul" cx="96" cy="140" r="5" fill="#9CFFD8"/><circle class="hd-soul s2" cx="96" cy="140" r="4" fill="#9CFFD8"/><circle class="hd-soul s3" cx="96" cy="140" r="4.5" fill="#9CFFD8"/></g></svg>`;
const SLOTS = [5, -3, 1, -5, 4, -1, 2, -4, 3, -2];

// Hades' wheel: returns the number of squares (+ forward, − back)
export async function hadesWheel(who) {
  const ui = open(); ui.root.classList.add('hd');
  try {
    const grad = SLOTS.map((v, i) => `${v > 0 ? (i % 4 === 0 ? '#1F8A4C' : '#2E9E5B') : (i % 4 === 1 ? '#8A1F45' : '#A8203A')} ${i * 36}deg ${(i + 1) * 36}deg`).join(',');
    ui.box.innerHTML = `<div class="ev-tag" style="color:#FF8A90">EL TRATO MALVADO · ${esc(who)}</div><h2>Hades te ofrece un trato…</h2>
      <div class="hd-row">${HADES_SVG}<div class="hd-wrap"><div class="hd-ptr"></div><div class="hd-wheel" id="hdW" style="background:conic-gradient(${grad})">
        ${SLOTS.map((v, i) => `<div class="hd-lab" style="transform:rotate(${i * 36 + 18}deg) translateY(calc(min(340px,72vw) * -.34))">${v > 0 ? '+' + v : '−' + (-v)}</div>`).join('')}</div><div class="hd-hub">😈</div>${Array.from({ length: 20 }, (_, k) => { const an = k / 20 * Math.PI * 2; return `<span class="hd-bulb ${k % 2 ? 'b2' : ''}" style="left:${50 + Math.sin(an) * 51}%;top:${50 - Math.cos(an) * 51}%"></span>`; }).join('')}</div></div>
      <p class="hd-res" id="hdR">5 espacios buenos y 5 malos. ¿Te atreves?</p>
      <button class="ev-btn" data-ev="spin">🎡 ¡Girar la ruleta!</button>`;
    const R = ui.box.querySelector('#hdR'); R.style.fontSize = '20px';
    await ui.wait('[data-ev=spin]');
    ui.box.querySelector('[data-ev=spin]').remove();
    R.textContent = 'Girando…'; ui.box.querySelector('.hd-wrap').classList.add('spin');
    const pick = Math.floor(Math.random() * SLOTS.length), v = SLOTS[pick];
    const end = 360 * 6 + (360 - (pick * 36 + 18)) + (Math.random() * 20 - 10);
    await ui.box.querySelector('#hdW').animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${end}deg)` }], { duration: 4200, easing: 'cubic-bezier(.12,.75,.15,1)', fill: 'forwards' }).finished;
    ui.box.querySelector('.hd-wrap').classList.remove('spin');
    const fig = ui.box.querySelector('#hdFig'); fig.classList.add(v > 0 ? 'sour' : 'laugh');
    const fl = document.createElement('div'); fl.className = 'hd-flash'; fl.style.background = v > 0 ? 'radial-gradient(circle,rgba(123,229,155,.6),transparent 70%)' : 'radial-gradient(circle,rgba(255,40,40,.55),rgba(120,0,60,.3) 60%,transparent)'; ui.root.appendChild(fl); setTimeout(() => fl.remove(), 800);
    R.style.fontSize = ''; R.className = 'hd-res ' + (v > 0 ? 'good' : 'bad');
    R.innerHTML = v > 0 ? `+${v} · ¡Trato bueno! Avanzas ${v}. <small style="display:block;font-size:.5em;color:#E9D5FF">Hades no está contento…</small>` : `−${-v} · ¡Trato malo! Retrocedes ${-v}. <small style="display:block;font-size:.5em;color:#E9D5FF">¡Hades se ríe! Ja, ja, ja…</small>`;
    const b = document.createElement('button'); b.className = 'ev-btn'; b.dataset.ev = 'ok'; b.textContent = 'Continuar →'; ui.box.appendChild(b);
    await ui.wait('[data-ev=ok]');
    return v;
  } finally { ui.close(); }
}

// original friendly wizard (star robe, pointy hat with moon, long beard, crystal wand)
const WIZ_SVG = `<svg viewBox="0 0 170 240" class="wz-fig" id="wzFig" aria-hidden="true"><defs><linearGradient id="wzR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6A44B8"/><stop offset="1" stop-color="#36206A"/></linearGradient><radialGradient id="wzC"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#7FE3FF"/><stop offset="1" stop-color="#2BB8FF" stop-opacity="0"/></radialGradient></defs>
<path d="M30 236 L56 120 Q80 106 104 120 L132 236Z" fill="url(#wzR)" stroke="#1E1240" stroke-width="3"/>
<g fill="#FFD54F"><path d="M60 170 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1Z"/><path d="M98 200 l2.5 6 6 .8 -4.5 4 1 6 -5 -2.6 -5 2.6 1 -6 -4.5 -4 6 -.8Z"/><path d="M104 150 l2 5 5 .6 -3.6 3.4 .8 5 -4.2 -2.2 -4.2 2.2 .8 -5 -3.6 -3.4 5 -.6Z"/><circle cx="72" cy="214" r="3"/><circle cx="116" cy="178" r="2.5"/></g>
<rect x="52" y="150" width="58" height="7" rx="3" fill="#E8C25A" stroke="#1E1240" stroke-width="1.5"/>
<path d="M56 124 Q40 150 44 176 L58 172 Q58 150 66 128Z" fill="#4B2A8C" stroke="#1E1240" stroke-width="2.5"/><circle cx="50" cy="178" r="8" fill="#F0C9A6" stroke="#1E1240" stroke-width="2"/>
<circle cx="80" cy="92" r="24" fill="#F0C9A6" stroke="#1E1240" stroke-width="3"/>
<path d="M58 98 Q60 150 80 168 Q100 150 102 98 Q92 108 80 106 Q68 108 58 98Z" fill="#F4F4F8" stroke="#B8B8C8" stroke-width="2"/>
<path d="M66 102 q7 -6 14 0 q7 -6 14 0" fill="#F4F4F8" stroke="#B8B8C8" stroke-width="2"/><ellipse cx="80" cy="96" rx="6" ry="5" fill="#E8A989"/>
<circle cx="71" cy="86" r="3" fill="#1E2A4A"/><circle cx="89" cy="86" r="3" fill="#1E2A4A"/><path d="M64 79 l12 2 M96 79 l-12 2" stroke="#F4F4F8" stroke-width="4" stroke-linecap="round"/>
<ellipse cx="80" cy="72" rx="46" ry="8" fill="#36206A" stroke="#1E1240" stroke-width="3"/>
<path d="M50 70 Q66 30 82 14 Q92 6 104 2 Q96 14 98 30 Q104 52 112 70Z" fill="url(#wzR)" stroke="#1E1240" stroke-width="3" stroke-linejoin="round"/>
<rect x="52" y="62" width="58" height="6" rx="3" fill="#E8C25A"/><path d="M84 40 a9 9 0 1 0 9 12 a7 7 0 1 1 -9 -12Z" fill="#FFD54F"/>
<g class="wz-wand"><line x1="122" y1="236" x2="140" y2="70" stroke="#6B4426" stroke-width="7" stroke-linecap="round"/><circle cx="141" cy="62" r="16" fill="url(#wzC)"/><path d="M141 48 l7 14 -7 14 -7 -14Z" fill="#BFF3FF" stroke="#2BB8FF" stroke-width="2"/></g>
<path d="M104 124 Q122 140 126 156" fill="none" stroke="#4B2A8C" stroke-width="14" stroke-linecap="round"/><circle cx="127" cy="158" r="7" fill="#F0C9A6" stroke="#1E1240" stroke-width="2"/></svg>`;
const CUP_SVG = `<svg viewBox="0 0 100 120" class="cg-cup" preserveAspectRatio="none"><defs><linearGradient id="cgG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7A4A10"/><stop offset=".35" stop-color="#F4C64F"/><stop offset=".6" stop-color="#C98F22"/><stop offset="1" stop-color="#6A3A08"/></linearGradient></defs>
<path d="M18 6 H82 L94 112 H6Z" fill="url(#cgG)" stroke="#3A2408" stroke-width="4" stroke-linejoin="round"/><rect x="4" y="104" width="92" height="12" rx="5" fill="#9A6A18" stroke="#3A2408" stroke-width="3"/>
<path d="M22 34 H78 M26 70 H74" stroke="#FFE39A" stroke-width="4" opacity=".7"/><path d="M50 44 l4 8 9 1 -7 6 2 9 -8 -4 -8 4 2 -9 -7 -6 9 -1Z" fill="#7FE3FF" stroke="#2A5A8A" stroke-width="1.5"/></svg>`;

// The wizard's 3 cups. Returns 'prize' | 'bad' | 'double'
export async function cupsGame(who) {
  const ui = open(); ui.root.classList.add('wz');
  try {
    const items = ['prize', 'bad', 'double']; for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    const LAB = { prize: '🎁<b>+2</b><small>¡Premio!</small>', bad: '💀<b>−2</b><small>Castigo</small>', double: '💀💀<b>−2</b><small>y alguien más −2</small>' };
    const X = [18, 50, 82];
    ui.box.innerHTML = `<div class="ev-tag" style="color:#BFF3FF">EL MAGO Y LOS 3 VASOS · ${esc(who)}</div><h2 id="cgT">¡Mira bien dónde está el premio!</h2>
      <div class="hd-row">${WIZ_SVG}<div class="cg" id="cg">${items.map((it, k) => `<button class="cg-slot up" data-ev="cup" data-i="${k}" style="left:${X[k]}%" disabled><div class="cg-item">${LAB[it]}</div>${CUP_SVG}</button>`).join('')}</div></div>
      <p class="hd-res" id="cgR" style="font-size:20px">El mago va a revolver los vasos…</p>`;
    const cups = [...ui.box.querySelectorAll('.cg-slot')], T = ui.box.querySelector('#cgT'), R = ui.box.querySelector('#cgR'), fig = ui.box.querySelector('#wzFig');
    await sleep(1500);
    cups.forEach(c => c.classList.remove('up')); await sleep(550);
    T.textContent = '¡Revolviendo!'; fig.classList.add('cast');
    const slot = [0, 1, 2];
    const move = (c, d, kind) => { cups[c].style.transitionDuration = d + 'ms'; cups[c].style.setProperty('--hd', d + 'ms'); cups[c].style.left = X[slot[c]] + '%'; cups[c].classList.remove('hop', 'dip'); void cups[c].offsetWidth; cups[c].classList.add(kind); };
    const total = 14 + Math.floor(Math.random() * 7);
    for (let n = 0; n < total; n++) {
      const d = Math.round(110 + Math.random() * 170 * (1 - n / total * .5));
      const r = Math.random();
      if (r < .62) {          // swap two cups, one over and one under
        const a2 = Math.floor(Math.random() * 3); let b2 = Math.floor(Math.random() * 2); if (b2 >= a2) b2++;
        const ca = slot.indexOf(a2), cb = slot.indexOf(b2); slot[ca] = b2; slot[cb] = a2;
        move(ca, d, 'hop'); move(cb, d, 'dip');
      } else if (r < .85) {   // rotate all three
        const dirn = Math.random() < .5 ? 1 : 2;
        for (let c = 0; c < 3; c++) slot[c] = (slot[c] + dirn) % 3;
        for (let c = 0; c < 3; c++) move(c, d, c % 2 ? 'dip' : 'hop');
      } else {                // fake-out: a cup jumps but does not move
        const c = Math.floor(Math.random() * 3); move(c, d, 'hop');
      }
      await sleep(d + (Math.random() < .2 ? 140 : 25));
    }
    fig.classList.remove('cast');
    T.textContent = '¡Elige un vaso!'; R.textContent = 'Toca el vaso que creas que tiene el premio.';
    cups.forEach(c => c.disabled = false);
    const b = await ui.wait('[data-ev=cup]:not(:disabled)');
    cups.forEach(c => c.disabled = true);
    const pick = +b.dataset.i, res = items[pick];
    b.classList.add('pick', 'up'); await sleep(1000);
    cups.forEach(c => c.classList.add('up'));
    T.textContent = res === 'prize' ? '¡Encontraste el premio!' : res === 'bad' ? '¡Castigo!' : '¡Castigo doble!';
    R.style.fontSize = ''; R.className = 'hd-res ' + (res === 'prize' ? 'good' : 'bad');
    R.innerHTML = res === 'prize' ? '🎁 ¡Avanzas 2 casillas!' : res === 'bad' ? '💀 Retrocedes 2 casillas.' : '💀💀 Retrocedes 2… <small style="display:block;font-size:.5em;color:#E9D5FF">y ahora eliges a otro jugador que también retrocede 2.</small>';
    const btn = document.createElement('button'); btn.className = 'ev-btn'; btn.dataset.ev = 'ok'; btn.textContent = 'Continuar →'; ui.box.appendChild(btn);
    await ui.wait('[data-ev=ok]');
    return res;
  } finally { ui.close(); }
}
