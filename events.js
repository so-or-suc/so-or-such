// Event square: roulette + duel screens (Spanish instructions)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const EVENTS = {
  slime: { ic: '🟢', name: 'Lluvia de slime', txt: '¡Cae slime en 4 casillas al azar! Si pasas por una casilla con slime, <b>te quedas pegado ahí</b>, aunque hayas sacado más en el dado. El slime dura <b>una ronda</b> y luego desaparece.' },
  swap: { ic: '✊', name: 'Inversión', txt: '¡Duelo de <b>piedra, papel o tijera</b> en la vida real! Elige a un rival y juéguenlo de verdad.<br>• Si <b>ganas y vas detrás</b> de él: <b>cambian de lugar</b>.<br>• Si <b>ganas y vas delante</b>: tu rival <b>retrocede 3</b>.<br>• Si <b>pierdes</b>: tú <b>retrocedes 2</b>.' },
  agents: { ic: '🚓', name: 'Agentes metropolitanos', txt: '¡Llega una patrulla con la sirena encendida y te pone una <b>multa</b>! Retrocedes <b>5 casillas</b>.' },
  star: { ic: '🌠', name: 'Deseo a la estrella', txt: 'Solo le puede salir al que va <b>más atrás</b>. ¡Todos los jugadores (incluso el que va ganando) quedan en la <b>misma casilla</b>: una detrás del que va más adelante!' },
  cat: { ic: '🐈', name: 'Gato gigante', txt: 'Aparece un <b>gato gigante y gordo</b>… y no hace nada. Solo camina por ahí durante una ronda. 🐾' },
  cans: { ic: '⚡', name: 'Latas energéticas', txt: 'Caen <b>4 latas</b> en casillas al azar. Si caes en una, ¡te la tomas y <b>avanzas 1 casilla más</b>! Se quedan en el tablero hasta que alguien se las tome.' },
  chicken: { ic: '🐔', name: 'Invasión de pollos', txt: '¡Salen de <b>5 a 7 pollos</b> corriendo por todo el tablero! Si uno te golpea, retrocedes de <b>1 a 5 casillas</b> según el tamaño del pollo.' },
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
export async function chooseRival(players, me, alien) {
  const ui = open();
  try {
    ui.box.innerHTML = `<div class="ev-tag">INVERSIÓN · ${esc(players[me].name)}</div><h2>¿A quién vas a retar?</h2>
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
