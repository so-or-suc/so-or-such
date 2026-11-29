// Mini-games between rounds for the so / such Space Game.
// runMinigame({ players:[{name,color,ant}], alien, confetti, last }) -> Promise<null | { game, scores, rewards:[{pts,move}] }>

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- content ---------- */
// [phrase, 0 = so, 1 = such]
const BLAST = [
  ['cold', 0], ['fast', 0], ['many stars', 0], ['much noise', 0], ['few people', 0], ['tired', 0], ['quickly', 0], ['little time', 0],
  ['beautiful', 0], ['expensive', 0], ['happy', 0], ['many books', 0], ['much fun', 0], ['slowly', 0], ['delicious', 0], ['funny', 0],
  ['a cold day', 1], ['an idea', 1], ['nice people', 1], ['a mess', 1], ['good friends', 1], ['an amazing view', 1], ['bad weather', 1], ['a long trip', 1],
  ['terrible noise', 1], ['an easy test', 1], ['lovely music', 1], ['a funny movie', 1], ['an old car', 1], ['big dogs', 1], ['a good singer', 1], ['delicious food', 1],
];
const BUILD = [
  'It was such a cold night.', 'She is so kind.', 'They are such good friends.', 'The test was so easy.', 'He has so many books.',
  'It is such an old car.', 'I was so tired.', 'We had such a great time.', 'The movie was so funny.', 'You are such a good singer.',
  'There were so many people.', 'It was such bad weather.', 'He runs so fast.', 'We have so little time.', 'She has such beautiful eyes.',
];
const LINK = [
  ['It was so cold', 'that we stayed inside.'], ['She told such a funny joke', 'that everybody laughed.'], ['He was so hungry', 'that he ate three pizzas.'],
  ['It was such a long movie', 'that I fell asleep.'], ['The music was so loud', 'that we covered our ears.'], ['They are such good friends', 'that they talk every day.'],
  ['I was so tired', 'that I slept for twelve hours.'], ['It was such a hot day', 'that we went to the beach.'], ['There were so many people', 'that we couldn’t find a seat.'],
  ['The test was so easy', 'that everybody passed.'], ['It was such a beautiful view', 'that I took a hundred photos.'], ['He spoke so fast', 'that nobody understood him.'],
];
// [sentence, correct?, fixed version]
const SCAN = [
  ['It’s such a nice day.', true], ['It’s so a nice day.', false, 'It’s such a nice day.'], ['She has so much money.', true],
  ['He is such tall.', false, 'He is so tall.'], ['They are such nice people.', true], ['It was so an interesting film.', false, 'It was such an interesting film.'],
  ['We have such many problems.', false, 'We have so many problems.'], ['I’m so happy!', true], ['That was such a good idea.', true],
  ['It was such expensive.', false, 'It was so expensive.'], ['There were so many people.', true], ['He’s such a fast runner.', true],
  ['She is a so good singer.', false, 'She is such a good singer.'], ['It was such bad weather.', true], ['It was a such bad day.', false, 'It was such a bad day.'],
  ['It was so hot that we swam.', true], ['It was such hot that we swam.', false, 'It was so hot that we swam.'], ['They had so little time.', true],
  ['So much people came.', false, 'So many people came.'], ['The food was so delicious.', true], ['He drives so carefully.', true], ['It was so a mess.', false, 'It was such a mess.'],
];

// such ___ : [rest, 'a' | 'an' | '—']
const ART = [
  ['cold day', 'a'], ['old house', 'an'], ['nice people', '—'], ['bad weather', '—'], ['amazing view', 'an'], ['good friends', '—'],
  ['long trip', 'a'], ['interesting book', 'an'], ['delicious food', '—'], ['funny joke', 'a'], ['easy test', 'an'], ['beautiful flowers', '—'],
  ['terrible noise', '—'], ['ugly sweater', 'an'], ['big dog', 'a'], ['awful movie', 'an'], ['lovely music', '—'], ['small room', 'a'],
  ['exciting game', 'an'], ['kind teachers', '—'], ['hot day', 'a'], ['important message', 'an'], ['good advice', '—'], ['fast car', 'a'],
];
// [so-sentence, such-sentence]
const TWINS = [
  ['The day was so nice.', 'It was such a nice day.'], ['The film was so boring.', 'It was such a boring film.'], ['Her ideas are so good.', 'She has such good ideas.'],
  ['The test was so easy.', 'It was such an easy test.'], ['The people were so kind.', 'They were such kind people.'], ['The music was so loud.', 'It was such loud music.'],
  ['The car is so old.', 'It is such an old car.'], ['The weather was so bad.', 'It was such bad weather.'], ['The view was so amazing.', 'It was such an amazing view.'],
  ['The trip was so long.', 'It was such a long trip.'], ['The dogs are so big.', 'They are such big dogs.'], ['The joke was so funny.', 'It was such a funny joke.'],
];
// [sentence, index of the wrong word, correct word]
const BUGS = [
  ['It was so a nice day.', 2, 'such'], ['He is such tall.', 2, 'so'], ['We have such many problems.', 2, 'so'], ['It was such expensive.', 2, 'so'],
  ['It was so an interesting film.', 2, 'such'], ['There were such many people.', 2, 'so'], ['So much people came.', 1, 'many'], ['It was such hot that we swam.', 2, 'so'],
  ['They are so good friends.', 2, 'such'], ['He drives such carefully.', 2, 'so'], ['It was so bad weather.', 2, 'such'], ['I have such little time.', 2, 'so'],
  ['She has so beautiful eyes.', 2, 'such'], ['The test was such easy.', 3, 'so'], ['It is so an old car.', 2, 'such'], ['The film was so long than I slept.', 5, 'that'],
  ['It was such a funny joke then we laughed.', 6, 'that'], ['He ate such much food.', 2, 'so'], ['It was such a hot day what we swam.', 6, 'that'], ['You are so a good friend.', 2, 'such'],
];
// [sentence with ___, accepted answer]
const DOORS = [
  ['It was ___ beautiful day.', 'such a'], ['She is ___ smart.', 'so'], ['They are ___ nice people.', 'such'], ['It was ___ amazing party.', 'such an'],
  ['I have ___ many friends.', 'so'], ['He was ___ tired that he slept all day.', 'so'], ['It was ___ old house.', 'such an'], ['There was ___ much noise.', 'so'],
  ['It’s ___ easy game.', 'such an'], ['You are ___ good dancer.', 'such a'], ['The soup was ___ hot.', 'so'], ['It was ___ bad weather.', 'such'],
  ['He speaks ___ quickly.', 'so'], ['We had ___ fun!', 'such'], ['It was ___ long trip.', 'such a'], ['There were ___ few people.', 'so'],
];

const GAMES = [
  { id: 'blast', name: 'Asteroid Blaster', ic: '☄️', dur: 20, rule: '¡Viene un asteroide! ¿Va con <b class="mg-so">SO</b> o con <b class="mg-such">SUCH</b>? Dispárale con la palabra correcta antes de que choque con tu nave.', keys: 'Toca los botones o usa las flechas ← →.' },
  { id: 'scan', name: 'Impostor Scanner', ic: '🔎', dur: 20, rule: 'Escanea cada oración. ¿Está <b class="mg-ok">CORRECTA</b> o es una <b class="mg-bad">IMPOSTORA</b> (está mal)? Cada error te quita 1 punto.', keys: 'Toca los botones o usa las flechas ← →.' },
  { id: 'build', name: 'Rocket Builder', ic: '🚀', dur: 30, rule: 'Toca las piezas del cohete en el orden correcto para armar la oración. ¡Cada oración terminada lanza un cohete!', keys: 'Toca las palabras en orden.' },
  { id: 'link', name: 'Star Link', ic: '✨', dur: 30, rule: 'Une las dos mitades de cada oración. Toca un inicio y luego su final.', keys: 'Toca una estrella de la izquierda y luego una de la derecha.' },
  { id: 'art', name: 'Article Ace', ic: '🅰️', dur: 20, rule: 'Después de <b class="mg-such">SUCH</b>, ¿va <b>a</b>, <b>an</b> o <b>nada</b>? ¡Elige rápido! Cada error te quita 1 punto.', keys: 'Toca los botones o presiona 1, 2, 3.' },
  { id: 'twins', name: 'Twin Planets', ic: '🪐', dur: 40, rule: '¡Juego de memoria! Voltea dos planetas. Encuentra la oración con <b class="mg-so">SO</b> y la oración con <b class="mg-such">SUCH</b> que significan lo mismo.', keys: 'Toca dos planetas para voltearlos.' },
  { id: 'pop', name: 'Robot Pop', ic: '🤖', dur: 25, rule: 'Los robots salen de los hoyos. Toca solo los que dicen una oración <b class="mg-ok">CORRECTA</b>. ¡Cuidado: los impostores dicen oraciones malas! (−1)', keys: 'Toca los robots.' },
  { id: 'odd', name: 'Odd One Out', ic: '👽', dur: 20, rule: 'Hay cuatro frases: tres van con una palabra y <b>una</b> es diferente. ¡Encuentra la diferente! ¿Va con <b class="mg-so">SO</b> o con <b class="mg-such">SUCH</b>?', keys: 'Toca una tarjeta o presiona 1, 2, 3, 4.' },
  { id: 'bug', name: 'Bug Hunter', ic: '🐞', dur: 25, rule: 'Cada oración tiene <b>un bicho</b> (una palabra mala). ¡Toca la palabra incorrecta para arreglarla!', keys: 'Toca la palabra incorrecta.' },
  { id: 'sort', name: 'Planet Sort', ic: '🌍', dur: 25, rule: 'Arrastra cada frase al planeta <b class="mg-so">SO</b> o al planeta <b class="mg-such">SUCH</b>.', keys: 'Arrastra las palabras, o toca una palabra y luego un planeta.' },
  { id: 'door', name: 'Password Door', ic: '🔐', dur: 30, rule: 'Escribe la palabra que falta para abrir la puerta espacial: <b class="mg-so">so</b>, <b class="mg-such">such</b>, <b class="mg-such">such a</b> o <b class="mg-such">such an</b>.', keys: 'Escribe la respuesta y presiona Enter.' },
];

/* ---------- sound (tiny, optional) ---------- */
let AC = null;
function sfx(kind) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    const S = { good: [660, 990, .12, 'square'], bad: [220, 110, .22, 'sawtooth'], tick: [880, 880, .05, 'sine'], go: [520, 1040, .25, 'triangle'], boom: [160, 40, .3, 'sawtooth'], spin: [700, 700, .03, 'sine'], win: [523, 1046, .5, 'triangle'] }[kind];
    if (!S) return;
    o.type = S[3]; o.frequency.setValueAtTime(S[0], t); o.frequency.exponentialRampToValueAtTime(S[1], t + S[2]);
    g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.0001, t + S[2] + .05);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + S[2] + .06);
  } catch (e) { /* no audio */ }
}

/* ---------- styles ---------- */
const CSS = `
.mg{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:14px;color:#fff;font-family:Nunito,sans-serif;
  background:radial-gradient(1.5px 1.5px at 12% 22%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 78% 14%,#fff 50%,transparent 51%),radial-gradient(2px 2px at 44% 72%,#cfe 50%,transparent 51%),radial-gradient(1.5px 1.5px at 88% 64%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 26% 86%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 60% 36%,#fde 50%,transparent 51%),radial-gradient(ellipse at 50% 120%,#3B1D6E 0%,#120B33 45%,#050818 100%);animation:mgIn .35s ease-out}
@keyframes mgIn{from{opacity:0}to{opacity:1}}
.mg *{box-sizing:border-box}
.mg-in{width:min(1100px,100%);max-height:100%;display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center}
.mg h2{font:800 clamp(34px,5vw,64px)/1 'Baloo 2',sans-serif;margin:0;letter-spacing:.02em;text-shadow:0 4px 0 #000a}
.mg h3{font:800 clamp(24px,3vw,36px)/1.1 'Baloo 2',sans-serif;margin:0}
.mg p{margin:0;font-size:clamp(17px,1.8vw,22px);font-weight:700;max-width:820px}
.mg-tag{font:800 16px 'Baloo 2',sans-serif;letter-spacing:.18em;color:#FFD54F}
.mg-btn{font:800 22px 'Baloo 2',sans-serif;padding:10px 28px;border-radius:16px;border:3px solid #1E2A4A;background:#FFD54F;color:#1E2A4A;box-shadow:0 5px 0 #1E2A4A;cursor:pointer}
.mg-btn:active{transform:translateY(3px);box-shadow:0 2px 0 #1E2A4A}
.mg-btn.ghost{background:transparent;color:#cfd6ff;border-color:#cfd6ff55;box-shadow:none;font-size:15px;padding:6px 14px}
.mg-row{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;align-items:center}
.mg-so{color:#5FE0EA}.mg-such{color:#FF8A90}.mg-ok{color:#7BE59B}.mg-bad{color:#FF8A90}
.mg-wheel{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;width:100%}
.mg-gc{background:#1B1F4B;border:4px solid #3A3F7A;border-radius:22px;padding:18px 8px;transition:transform .12s,border-color .12s,background .12s}
.mg-gc .ic{font-size:52px;line-height:1.1}
.mg-gc .nm{font:800 20px 'Baloo 2',sans-serif}
.mg-gc.on{border-color:#FFD54F;background:#3B2F7A;transform:scale(1.08);box-shadow:0 0 30px #FFD54F88}
.mg-gc.pick{animation:pickPulse .6s ease-in-out 3}
@keyframes pickPulse{50%{transform:scale(1.16)}}
.mg-panel{background:#FFF9EE;color:#1E2A4A;border:4px solid #1E2A4A;border-radius:24px;padding:20px 26px;box-shadow:0 8px 0 #000a}
.mg-panel p{color:#1E2A4A}
.mg-av{filter:drop-shadow(0 6px 0 #0006)}
.mg-count{font:800 clamp(90px,16vw,200px)/1 'Baloo 2',sans-serif;color:#FFD54F;text-shadow:0 8px 0 #000a;animation:cnt .8s ease-out}
@keyframes cnt{from{transform:scale(2.2);opacity:0}to{transform:scale(1);opacity:1}}
.mg-hud{width:100%;display:flex;align-items:center;gap:14px}
.mg-hud .who{display:flex;align-items:center;gap:8px;font:800 22px 'Baloo 2',sans-serif;white-space:nowrap}
.mg-bar{flex:1;height:18px;border-radius:9px;background:#ffffff22;overflow:hidden;border:2px solid #ffffff44}
.mg-bar i{display:block;height:100%;background:linear-gradient(90deg,#FF5A5F,#FFD54F,#5FE0A0);transform-origin:left}
.mg-score{font:800 30px 'Baloo 2',sans-serif;color:#FFD54F;min-width:110px;text-align:right}
.mg-score.pop{animation:sPop .3s}
@keyframes sPop{50%{transform:scale(1.35)}}
.mg-arena{position:relative;width:100%;height:min(54vh,470px);border-radius:24px;border:3px solid #ffffff33;background:#ffffff08;overflow:hidden}
.mg-ship{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);width:110px}
.mg-ship.hit{animation:shipHit .45s}
@keyframes shipHit{20%{transform:translateX(calc(-50% - 14px)) rotate(-8deg)}60%{transform:translateX(calc(-50% + 14px)) rotate(8deg)}}
.mg-ast{position:absolute;left:50%;top:0;transform:translate(-50%,0);width:min(330px,70%);padding:26px 20px;border-radius:46% 54% 50% 50%/55% 45% 55% 45%;
  background:radial-gradient(circle at 25% 30%,#ffffff22 0 10%,transparent 11%),radial-gradient(circle at 70% 65%,#00000033 0 12%,transparent 13%),radial-gradient(circle at 35% 75%,#00000028 0 8%,transparent 9%),linear-gradient(145deg,#9C8A7A,#5B4C43);
  border:4px solid #2B211C;box-shadow:0 0 0 6px #FF7A2A33,0 -18px 30px #FF7A2A66;font:800 clamp(22px,2.6vw,32px)/1.1 'Baloo 2',sans-serif;color:#fff;text-shadow:0 2px 0 #000}
.mg-ast .gap{display:inline-block;min-width:70px;border-bottom:4px dashed #FFD54F;margin-right:8px}
.mg-ast.boom{animation:boom .4s ease-out forwards}
@keyframes boom{to{transform:translate(-50%,var(--y)) scale(1.8);opacity:0;filter:brightness(3)}}
.mg-ast.wrong{background:#7A1F3D;border-color:#FF8A90}
.mg-laser{position:absolute;left:50%;width:8px;margin-left:-4px;bottom:110px;background:linear-gradient(#fff,#5FE0EA);border-radius:4px;box-shadow:0 0 18px #5FE0EA;transform-origin:bottom;animation:las .25s ease-out forwards}
@keyframes las{from{transform:scaleY(0);opacity:1}60%{transform:scaleY(1);opacity:1}to{transform:scaleY(1);opacity:0}}
.mg-flash{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);font:800 clamp(24px,3vw,38px) 'Baloo 2',sans-serif;padding:6px 18px;border-radius:14px;background:#000a;animation:fl .9s ease-out forwards;white-space:nowrap}
@keyframes fl{from{opacity:0;transform:translate(-50%,-20%)}15%{opacity:1;transform:translate(-50%,-50%)}80%{opacity:1}to{opacity:0;transform:translate(-50%,-80%)}}
.mg-pick{display:grid;grid-template-columns:1fr 1fr;gap:16px;width:100%}
.mg-big{font:800 clamp(34px,5vw,58px)/1 'Baloo 2',sans-serif;padding:14px;border-radius:22px;border:4px solid #1E2A4A;box-shadow:0 7px 0 #1E2A4A;cursor:pointer;color:#fff}
.mg-big:active{transform:translateY(4px);box-shadow:0 3px 0 #1E2A4A}
.mg-big small{display:block;font-size:15px;opacity:.85;letter-spacing:.1em}
.mg-big.so{background:#0E8F9B}.mg-big.such{background:#E0434C}.mg-big.ok{background:#2E9E5B}.mg-big.bad{background:#8A1F45}
.mg-scanner{position:relative;width:min(820px,100%);padding:38px 26px;border-radius:26px;background:#0C1838;border:4px solid #5FE0EA;box-shadow:0 0 34px #5FE0EA55 inset;font:800 clamp(28px,3.6vw,46px)/1.15 'Baloo 2',sans-serif;overflow:hidden}
.mg-scanner::after{content:"";position:absolute;left:0;right:0;height:6px;background:#5FE0EA;box-shadow:0 0 20px #5FE0EA;animation:scanL 1.6s linear infinite;top:0}
@keyframes scanL{to{top:100%}}
.mg-scanner.good{border-color:#7BE59B;background:#103A26}.mg-scanner.badx{border-color:#FF5A5F;background:#3A1022}
.mg-fix{min-height:34px;font:800 22px 'Baloo 2',sans-serif;color:#7BE59B}
.mg-built{min-height:84px;width:100%;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;padding:12px;border-radius:20px;border:3px dashed #ffffff55;background:#ffffff0a}
.mg-built span{font:800 clamp(22px,2.6vw,32px) 'Baloo 2',sans-serif;background:#FFD54F;color:#1E2A4A;border-radius:12px;padding:4px 14px;animation:cnt .25s}
.mg-parts{display:flex;flex-wrap:wrap;gap:12px;justify-content:center}
.mg-part{font:800 clamp(22px,2.6vw,32px) 'Baloo 2',sans-serif;padding:10px 20px;border-radius:16px;border:3px solid #1E2A4A;background:#fff;color:#1E2A4A;box-shadow:0 5px 0 #1E2A4A;cursor:pointer}
.mg-part.no{animation:shk .35s;background:#FFD6D8}
@keyframes shk{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
.mg-part[disabled]{visibility:hidden}
.mg-rocket{position:absolute;left:50%;bottom:-120px;width:90px;margin-left:-45px;animation:rkt 1.1s ease-in forwards;pointer-events:none}
@keyframes rkt{from{transform:translateY(0)}to{transform:translateY(-120vh)}}
.mg-links{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:12px 90px;width:100%}
.mg-links svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.mg-st{font:800 clamp(17px,1.9vw,24px)/1.2 'Baloo 2',sans-serif;padding:12px 16px;border-radius:18px;border:3px solid #1E2A4A;background:#fff;color:#1E2A4A;box-shadow:0 5px 0 #1E2A4A;cursor:pointer;text-align:left;position:relative}
.mg-st::before{content:"★";position:absolute;top:50%;transform:translateY(-50%);color:#FFD54F;font-size:26px;text-shadow:0 0 6px #000}
.mg-st.l::before{right:-30px}.mg-st.r::before{left:-30px}
.mg-st.sel{background:#FFF3C4;outline:4px solid #FFD54F}
.mg-st.done{background:#D8F5E2;opacity:.55;cursor:default}
.mg-st.no{animation:shk .35s;background:#FFD6D8}
.mg-pod{display:flex;gap:16px;align-items:flex-end;justify-content:center;width:100%;min-height:300px}
.mg-pc{display:flex;flex-direction:column;align-items:center;gap:6px;width:min(170px,22vw)}
.mg-pc .col{width:100%;border-radius:16px 16px 0 0;border:4px solid #1E2A4A;display:flex;align-items:flex-start;justify-content:center;padding-top:8px;font:800 34px 'Baloo 2',sans-serif;color:#1E2A4A;transform-origin:bottom;animation:grow .8s cubic-bezier(.2,1.4,.5,1) both}
@keyframes grow{from{transform:scaleY(0)}}
.mg-pc .nm{font:800 20px 'Baloo 2',sans-serif}
.mg-pc .rw{font:800 15px Nunito,sans-serif;background:#FFD54F;color:#1E2A4A;border-radius:10px;padding:2px 8px}
.mg-skip{position:fixed;right:14px;bottom:12px}
.mg-wheel{grid-template-columns:repeat(4,1fr)}
.mg-wheel .mg-gc{padding:10px 6px}.mg-wheel .ic{font-size:clamp(30px,4vw,44px)}.mg-wheel .nm{font-size:clamp(14px,1.6vw,19px)}
.mg-q{font:800 clamp(34px,5vw,60px)/1.1 'Baloo 2',sans-serif;padding:26px 30px;border-radius:26px;background:#ffffff10;border:3px solid #ffffff33;width:min(860px,100%)}
.mg-q .blank{display:inline-block;min-width:90px;border-bottom:6px dashed #FFD54F;margin:0 10px}
.mg-q.good{border-color:#7BE59B;background:#103A26}.mg-q.badx{border-color:#FF5A5F;background:#3A1022}
.mg-three{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;width:100%}
.mg-big.a{background:#7B5BD6}.mg-big.an{background:#E3A21A}.mg-big.no{background:#55607A}
.mg-cards{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;width:100%;perspective:900px}
.mg-card{position:relative;height:clamp(110px,17vh,150px);border:0;background:none;padding:0;cursor:pointer;transform-style:preserve-3d;transition:transform .45s}
.mg-card .f,.mg-card .b{position:absolute;inset:0;border-radius:20px;border:4px solid #1E2A4A;backface-visibility:hidden;display:flex;align-items:center;justify-content:center;padding:10px;font:800 clamp(16px,1.8vw,22px)/1.15 'Baloo 2',sans-serif}
.mg-card .f{background:radial-gradient(circle at 35% 30%,#B79CFF,#5B3FB8 60%,#2B1C66);color:#fff;font-size:44px}
.mg-card .b{transform:rotateY(180deg);background:#fff;color:#1E2A4A}
.mg-card.so .b{background:#DDF4F5}.mg-card.such .b{background:#FDE3E4}
.mg-card.up{transform:rotateY(180deg)}
.mg-card.got .b{outline:5px solid #7BE59B}
.mg-holes{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;width:100%}
.mg-hole{position:relative;height:clamp(120px,19vh,170px);border-radius:24px;background:radial-gradient(ellipse at 50% 92%,#000 0 34%,#1B1F4B 35%);border:3px solid #3A3F7A;overflow:hidden}
.mg-pop{position:absolute;left:0;right:0;bottom:0;top:0;border:0;background:none;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:6px;transform:translateY(105%);transition:transform .25s ease-out;color:#fff}
.mg-pop.up{transform:translateY(0)}
.mg-pop .say{background:#fff;color:#1E2A4A;border:3px solid #1E2A4A;border-radius:12px;padding:3px 8px;font:800 clamp(13px,1.45vw,18px)/1.1 'Baloo 2',sans-serif;margin-bottom:2px}
.mg-pop.yes .say{background:#D8F5E2}.mg-pop.nope .say{background:#3A1022;color:#FF8A90;text-decoration:line-through}
.mg-four{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;width:100%}
.mg-odd{font:800 clamp(20px,2.4vw,30px)/1.15 'Baloo 2',sans-serif;padding:16px 10px 20px;border-radius:22px;border:4px solid #1E2A4A;background:#fff;color:#1E2A4A;box-shadow:0 6px 0 #1E2A4A;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:8px}
.mg-odd small{font:800 14px Nunito,sans-serif;color:#55607A}
.mg-odd.yes{background:#D8F5E2}.mg-odd.nope{background:#FFD6D8;animation:shk .35s}
.mg-bugline{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;width:min(980px,100%);padding:24px;border-radius:26px;background:#ffffff10;border:3px solid #ffffff33}
.mg-w{font:800 clamp(26px,3.4vw,44px) 'Baloo 2',sans-serif;padding:6px 16px;border-radius:14px;border:3px solid #ffffff55;background:#ffffff14;color:#fff;cursor:pointer}
.mg-w:hover{background:#ffffff2a}
.mg-w.fixed{background:#2E9E5B;border-color:#7BE59B}
.mg-w.miss{background:#8A1F45;animation:shk .35s}
.mg-sortz{position:relative;width:100%;height:min(58vh,500px);border-radius:24px;border:3px solid #ffffff33;background:#ffffff08;overflow:hidden;touch-action:none}
.mg-planet{position:absolute;bottom:18px;width:min(220px,26vw);aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 clamp(34px,4.6vw,58px) 'Baloo 2',sans-serif;color:#fff;border:5px solid #1E2A4A;cursor:pointer;text-shadow:0 3px 0 #0007}
.mg-planet.so{left:4%;background:radial-gradient(circle at 35% 30%,#7FF0F6,#0E8F9B 60%,#064B52)}
.mg-planet.such{right:4%;background:radial-gradient(circle at 35% 30%,#FFB3B6,#E0434C 60%,#7A1520)}
.mg-planet.hot{box-shadow:0 0 0 8px #FFD54F,0 0 40px #FFD54F}
.mg-chip{position:absolute;font:800 clamp(18px,2vw,26px) 'Baloo 2',sans-serif;padding:8px 16px;border-radius:14px;border:3px solid #1E2A4A;background:#fff;color:#1E2A4A;box-shadow:0 4px 0 #1E2A4A;cursor:grab;user-select:none;touch-action:none;white-space:nowrap;z-index:2}
.mg-chip.drag{cursor:grabbing;z-index:5;transform:scale(1.08);transition:none}
.mg-chip.sel{outline:4px solid #FFD54F}
.mg-chip.back{transition:left .3s,top .3s}
.mg-chip.in{transition:all .3s;opacity:0;transform:scale(.2)}
.mg-door{width:min(860px,100%);border-radius:26px;border:5px solid #8C96C8;background:repeating-linear-gradient(90deg,#2A3166 0 40px,#262C5C 40px 80px);padding:30px 24px;position:relative;overflow:hidden}
.mg-door .q{font:800 clamp(28px,3.8vw,48px)/1.15 'Baloo 2',sans-serif}
.mg-door .q .blank{display:inline-block;min-width:110px;border-bottom:6px dashed #FFD54F;margin:0 8px}
.mg-door.open{animation:doorOpen .6s ease-in forwards}
@keyframes doorOpen{to{clip-path:inset(0 50% 0 50%);opacity:.2}}
.mg-door.no{animation:shk .35s;border-color:#FF5A5F}
.mg-type{font:800 clamp(26px,3vw,38px) 'Baloo 2',sans-serif;padding:8px 18px;border-radius:16px;border:4px solid #1E2A4A;width:min(420px,90%);text-align:center;color:#1E2A4A}
.mg-hint{min-height:30px;font:800 20px 'Baloo 2',sans-serif;color:#FFD54F}
@media (max-width:700px){.mg-cards,.mg-four{grid-template-columns:1fr 1fr}.mg-wheel{grid-template-columns:repeat(3,1fr)}}
@media (max-width:700px){.mg-wheel{grid-template-columns:1fr 1fr}.mg-links{gap:10px 44px}.mg-st.l::before{right:-26px}.mg-st.r::before{left:-26px}.mg-hud .who{font-size:16px}}
`;

const SHIP = `<svg viewBox="0 0 120 120"><path d="M60 6c20 18 26 44 22 70H38C34 50 40 24 60 6z" fill="#E8ECF8" stroke="#1E2A4A" stroke-width="5"/><circle cx="60" cy="46" r="12" fill="#5FE0EA" stroke="#1E2A4A" stroke-width="5"/><path d="M38 60 18 88l22-6M82 60l20 28-22-6" fill="#E0434C" stroke="#1E2A4A" stroke-width="5" stroke-linejoin="round"/><path d="M46 78h28l-6 14H52z" fill="#FFD54F" stroke="#1E2A4A" stroke-width="5" stroke-linejoin="round"/><path d="M52 94l8 22 8-22" fill="#FF7A2A"/></svg>`;

/* ---------- main ---------- */
export async function runMinigame({ players, alien, monster = null, confetti = () => {}, avoid = [], force = null, fast = 1, onPick = null }) {
  if (!document.getElementById('mg-css')) { const st = document.createElement('style'); st.id = 'mg-css'; st.textContent = CSS; document.head.appendChild(st); }
  const root = document.createElement('div'); root.className = 'mg'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Mini-game');
  root.innerHTML = `<div class="mg-in" id="mgIn"></div><button class="mg-btn ghost mg-skip" data-mg="skip">Saltar minijuego</button>`;
  document.body.appendChild(root);
  const box = root.querySelector('#mgIn');
  let skipped = false, keyFn = null;
  const onKey = (e) => { if (keyFn) keyFn(e); };
  window.addEventListener('keydown', onKey);
  const clickers = new Map();
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mg]'); if (!b || b.disabled) return;
    const f = clickers.get(b.dataset.mg); if (f) f(b);
  });
  const on = (name, fn) => clickers.set(name, fn);
  const waitFor = (name) => new Promise((res) => on(name, (b) => { clickers.delete(name); res(b); }));
  const skipP = new Promise((res) => on('skip', () => { skipped = true; res('skip'); }));
  const race = (p) => Promise.race([p, skipP]);
  const set = (h) => { box.innerHTML = h; };
  const avatar = (i, mood = 'happy', s = 90) => `<span class="mg-av">${alien(players[i].color, players[i].ant, mood, s)}</span>`;
  const close = () => { window.removeEventListener('keydown', onKey); root.remove(); };

  try {
    /* 1. roulette */
    let pool = GAMES.map((g, i) => i).filter((i) => !avoid.includes(GAMES[i].id)); if (!pool.length) pool = GAMES.map((g, i) => i);
    const chosen = force ? GAMES.findIndex((g) => g.id === force) : pool[Math.floor(Math.random() * pool.length)];
    set(`<div class="mg-tag">FIN DE LA RONDA</div><h2>¡HORA DEL MINIJUEGO!</h2>
      <div class="mg-wheel">${GAMES.map((g, i) => `<div class="mg-gc" id="mgc${i}"><div class="ic">${g.ic}</div><div class="nm">${g.name}</div></div>`).join('')}</div>
      <p id="mgSpinTxt">Eligiendo minijuego…</p>`);
    const N = GAMES.length; let k = 0; const steps = N * 2 + chosen;
    for (let s = 0; s <= steps; s++) {
      if (skipped) break;
      box.querySelectorAll('.mg-gc').forEach((c) => c.classList.remove('on'));
      k = s % N; box.querySelector('#mgc' + k).classList.add('on'); sfx('spin');
      await sleep((45 + Math.pow(s / steps, 3) * 300) * fast);
    }
    if (skipped) return null;
    const G = GAMES[k];
    try { if (onPick) onPick(G.id); } catch (e) { /* ignore */ }
    box.querySelector('#mgc' + k).classList.add('pick'); sfx('win');
    box.querySelector('#mgSpinTxt').innerHTML = `<b style="color:#FFD54F">${G.name}</b>!`;
    await sleep(1500 * fast); if (skipped) return null;

    /* 2. rules */
    set(`<div class="mg-tag">MINIJUEGO</div><h2>${G.ic} ${G.name}</h2>
      <div class="mg-panel"><p>${G.rule}</p><p style="margin-top:8px;font-size:17px;color:#55607A">${G.keys} Cada equipo juega <b>${G.dur} segundos</b>.</p></div>
      <div class="mg-panel" style="padding:12px 20px"><p style="font-size:17px">🥇 1.er lugar: <b>+3 puntos y avanza 2 casillas</b> · 🥈 2.º lugar: <b>+1 punto</b></p></div>
      <button class="mg-btn" data-mg="go">¡A jugar!</button>`);
    if (await race(waitFor('go')) === 'skip') return null;

    /* 3. each team */
    const scores = players.map(() => 0);
    for (let i = 0; i < players.length; i++) {
      set(`<div class="mg-tag">EQUIPO ${i + 1} DE ${players.length}</div>${avatar(i, 'happy', 130)}<h2 style="color:${players[i].color};text-shadow:0 3px 0 #000">${esc(players[i].name)}</h2><p>¡Prepárense para <b>${G.name}</b>!</p><button class="mg-btn" data-mg="ready">¡Listos!</button>`);
      if (await race(waitFor('ready')) === 'skip') return null;
      for (const c of ['3', '2', '1', '¡YA!']) { set(`<div class="mg-count">${c}</div>`); sfx(c === '¡YA!' ? 'go' : 'tick'); await sleep((c === '¡YA!' ? 500 : 650) * fast); if (skipped) return null; }
      const play = { blast: playBlast, scan: playScan, build: playBuild, link: playLink, art: playArt, twins: playTwins, pop: playPop, odd: playOdd, bug: playBug, sort: playSort, door: playDoor }[G.id];
      scores[i] = await play({ box, set, on, setKey: (f) => { keyFn = f; }, isSkipped: () => skipped, team: players[i], avatar: (m, s) => avatar(i, m, s), alien: (m, s) => alien(players[i].color, players[i].ant, m, s), monster, dur: Math.max(4, Math.round(G.dur * fast)) });
      keyFn = null; clickers.forEach((_, n) => { if (n !== 'skip') clickers.delete(n); });
      if (skipped) return null;
      sfx('win');
      set(`<div class="mg-tag">¡SE ACABÓ EL TIEMPO!</div>${avatar(i, scores[i] > 0 ? 'happy' : 'dizzy', 110)}<h3>${esc(players[i].name)}</h3><h2 style="color:#FFD54F">${scores[i]} punto${scores[i] === 1 ? '' : 's'}</h2>
        <button class="mg-btn" data-mg="next">${i < players.length - 1 ? 'Siguiente equipo →' : 'Ver resultados →'}</button>`);
      if (await race(waitFor('next')) === 'skip') return null;
    }

    /* 4. podium + rewards */
    const distinct = [...new Set(scores)].sort((a, b) => b - a).filter((x) => x > 0);
    const rewards = scores.map((s) => (distinct.length && s === distinct[0]) ? { pts: 3, move: 2 } : (distinct.length > 1 && s === distinct[1]) ? { pts: 1, move: 0 } : { pts: 0, move: 0 });
    const order = scores.map((s, i) => i).sort((a, b) => scores[b] - scores[a]);
    const max = Math.max(1, ...scores);
    const COLS = ['#FFD54F', '#D9DEEA', '#E7A86B'];
    set(`<div class="mg-tag">${G.name.toUpperCase()} · RESULTADOS</div><h2>${distinct.length ? 'Y el ganador es…' : '¡Nadie anotó esta vez!'}</h2>
      <div class="mg-pod">${order.map((i, r) => `<div class="mg-pc">${avatar(i, rewards[i].pts ? 'happy' : 'dizzy', 70)}<div class="nm">${esc(players[i].name)}</div>
        ${rewards[i].pts ? `<div class="rw">+${rewards[i].pts} pts${rewards[i].move ? ' · avanza 2' : ''}</div>` : '<div class="rw" style="visibility:hidden">-</div>'}
        <div class="col" style="height:${50 + 170 * scores[i] / max}px;background:${COLS[Math.min(r, 2)]};animation-delay:${r * .12}s">${scores[i]}</div></div>`).join('')}</div>
      <button class="mg-btn" data-mg="done">Volver al tablero →</button>`);
    if (distinct.length) { confetti(50); sfx('win'); }
    await race(waitFor('done'));
    return { game: G.id, scores, rewards: skipped ? players.map(() => ({ pts: 0, move: 0 })) : rewards };
  } finally { close(); }
}

/* ---------- shared HUD + timer ---------- */
function hud(ctx, extra = '') {
  return `<div class="mg-hud"><div class="who">${ctx.avatar('happy', 46)}${esc(ctx.team.name)}</div><div class="mg-bar"><i id="mgT"></i></div><div class="mg-score" id="mgS">0</div></div>${extra}`;
}
function timer(ctx) {
  const t0 = performance.now(), D = ctx.dur * 1000;
  let done, raf;
  const p = new Promise((res) => { done = res; });
  const loop = (now) => {
    const f = Math.min(1, (now - t0) / D), bar = document.getElementById('mgT');
    if (bar) bar.style.transform = `scaleX(${1 - f})`;
    if (f >= 1 || ctx.isSkipped()) { done(); return; }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return { over: p, stop: () => { cancelAnimationFrame(raf); done(); } };
}
function bump(score) { const s = document.getElementById('mgS'); if (s) { s.textContent = score; s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); } }
function flash(el, txt, color) { const f = document.createElement('div'); f.className = 'mg-flash'; f.style.color = color; f.innerHTML = txt; el.appendChild(f); setTimeout(() => f.remove(), 900); }

/* ---------- 1. Asteroid Blaster ---------- */
async function playBlast(ctx) {
  ctx.set(hud(ctx, `<div class="mg-arena" id="mgA"><div class="mg-ship" id="mgShip">${SHIP}</div></div>
    <div class="mg-pick"><button class="mg-big so" data-mg="a0"><small>← IZQ</small>SO</button><button class="mg-big such" data-mg="a1"><small>DER →</small>SUCH</button></div>`));
  const A = document.getElementById('mgA'), ship = document.getElementById('mgShip');
  const T = timer(ctx); let over = false; T.over.then(() => { over = true; });
  let score = 0, bag = [], cur = null;
  const next = () => {
    if (over) return;
    if (!bag.length) bag = shuffle(BLAST);
    const [txt, ans] = bag.pop();
    const el = document.createElement('div'); el.className = 'mg-ast'; el.innerHTML = `<span class="gap"></span>${esc(txt)}`;
    A.appendChild(el);
    cur = { el, ans, txt, t0: performance.now(), dur: Math.max(2300, 3600 - score * 120), live: true };
    const fall = (now) => {
      if (!cur || cur.el !== el || !cur.live) return;
      const H = A.clientHeight - el.offsetHeight - 120, f = (now - cur.t0) / cur.dur;
      el.style.transform = `translate(-50%,${Math.min(1, f) * H}px)`; el.dataset.y = Math.min(1, f) * H;
      if (over) { el.remove(); cur.live = false; return; }
      if (f >= 1) { cur.live = false; miss(true); return; }
      requestAnimationFrame(fall);
    };
    requestAnimationFrame(fall);
  };
  const miss = (crash) => {
    const c = cur; sfx(crash ? 'boom' : 'bad');
    ship.classList.remove('hit'); void ship.offsetWidth; ship.classList.add('hit');
    c.el.classList.add('wrong'); c.el.innerHTML = `<span class="${c.ans ? 'mg-such' : 'mg-so'}" style="color:#fff">${c.ans ? 'such' : 'so'}</span> ${esc(c.txt)}`;
    flash(A, crash ? '¡CHOQUE!' : '¡Uy!', '#FF8A90');
    setTimeout(() => { c.el.remove(); next(); }, 900);
  };
  const answer = (k) => {
    if (!cur || !cur.live || over) return;
    cur.live = false;
    if (k === cur.ans) {
      score++; bump(score); sfx('good');
      const y = +cur.el.dataset.y || 0, las = document.createElement('div'); las.className = 'mg-laser';
      las.style.height = Math.max(40, A.clientHeight - 120 - y - cur.el.offsetHeight / 2) + 'px'; A.appendChild(las); setTimeout(() => las.remove(), 260);
      const el = cur.el; el.style.setProperty('--y', y + 'px'); el.innerHTML = `<span style="color:#FFD54F">${k ? 'such' : 'so'}</span> ${esc(cur.txt)}`;
      setTimeout(() => { el.classList.add('boom'); sfx('boom'); }, 120); setTimeout(() => el.remove(), 560);
      setTimeout(next, 380);
    } else { score = Math.max(0, score - 1); bump(score); miss(false); }
  };
  ctx.on('a0', () => answer(0)); ctx.on('a1', () => answer(1));
  ctx.setKey((e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); answer(0); } if (e.key === 'ArrowRight') { e.preventDefault(); answer(1); } });
  next();
  await T.over;
  A.querySelectorAll('.mg-ast').forEach((e) => e.remove());
  return score;
}

/* ---------- 2. Impostor Scanner ---------- */
async function playScan(ctx) {
  ctx.set(hud(ctx, `<div class="mg-scanner" id="mgSc"></div><div class="mg-fix" id="mgFix"></div>
    <div class="mg-pick"><button class="mg-big ok" data-mg="s1"><small>← IZQ</small>✔ CORRECT</button><button class="mg-big bad" data-mg="s0"><small>DER →</small>✘ IMPOSTOR</button></div>`));
  const sc = document.getElementById('mgSc'), fix = document.getElementById('mgFix');
  const T = timer(ctx); let over = false; T.over.then(() => { over = true; });
  let score = 0, bag = [], cur = null, lock = false;
  const next = () => { if (!bag.length) bag = shuffle(SCAN); cur = bag.pop(); sc.className = 'mg-scanner'; sc.textContent = cur[0]; fix.textContent = ''; lock = false; };
  const answer = async (yes) => {
    if (lock || over) return; lock = true;
    const right = yes === cur[1];
    if (right) { score++; sfx('good'); sc.classList.add('good'); }
    else { score = Math.max(0, score - 1); sfx('bad'); sc.classList.add('badx'); }
    bump(score);
    if (!cur[1]) fix.textContent = '✔ ' + cur[2];
    await sleep(right && cur[1] ? 350 : 1000);
    if (!over) next();
  };
  ctx.on('s1', () => answer(true)); ctx.on('s0', () => answer(false));
  ctx.setKey((e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); answer(true); } if (e.key === 'ArrowRight') { e.preventDefault(); answer(false); } });
  next();
  await T.over;
  return score;
}

/* ---------- 3. Rocket Builder ---------- */
async function playBuild(ctx) {
  ctx.set(hud(ctx, `<div class="mg-arena" id="mgA" style="height:auto;min-height:min(46vh,400px);display:flex;flex-direction:column;gap:22px;align-items:center;justify-content:center;padding:18px">
    <div class="mg-built" id="mgB"></div><div class="mg-parts" id="mgP"></div></div>`));
  const A = document.getElementById('mgA'), B = document.getElementById('mgB'), Pp = document.getElementById('mgP');
  const T = timer(ctx); let over = false; T.over.then(() => { over = true; });
  let score = 0, bag = [], words = [], pos = 0;
  const next = () => {
    if (!bag.length) bag = shuffle(BUILD);
    words = bag.pop().split(' '); pos = 0; B.innerHTML = '';
    let order; do { order = shuffle(words.map((w, i) => i)); } while (words.length > 1 && order.every((v, i) => v === i));
    Pp.innerHTML = order.map((i) => `<button class="mg-part" data-mg="w" data-i="${i}">${esc(words[i])}</button>`).join('');
  };
  ctx.on('w', (b) => {
    if (over) return;
    const i = +b.dataset.i;
    if (words[i] === words[pos]) {
      b.disabled = true; const s = document.createElement('span'); s.textContent = words[pos]; B.appendChild(s); pos++; sfx('tick');
      if (pos === words.length) {
        score++; bump(score); sfx('go');
        const r = document.createElement('div'); r.className = 'mg-rocket'; r.innerHTML = SHIP; A.appendChild(r); setTimeout(() => r.remove(), 1200);
        flash(A, '¡DESPEGUE! 🚀', '#FFD54F');
        setTimeout(() => { if (!over) next(); }, 700);
      }
    } else { sfx('bad'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
  });
  next();
  await T.over;
  return score;
}

/* ---------- 4. Star Link ---------- */
async function playLink(ctx) {
  ctx.set(hud(ctx, `<div class="mg-arena" id="mgA" style="height:auto;padding:22px 26px"><div class="mg-links" id="mgL"></div></div>`));
  const L = document.getElementById('mgL');
  const T = timer(ctx); let over = false; T.over.then(() => { over = true; });
  let score = 0, bag = [], set = [], sel = null, left = 0;
  const deal = () => {
    if (bag.length < 4) bag = shuffle(LINK);
    set = bag.splice(0, 4); left = 4; sel = null;
    const rs = shuffle(set.map((_, i) => i));
    L.innerHTML = `<svg id="mgSvg"></svg>` + set.map((p, i) => `<button class="mg-st l" data-mg="l" data-i="${i}" style="grid-column:1;grid-row:${i + 1}">${esc(p[0])}</button><button class="mg-st r" data-mg="r" data-i="${rs[i]}" style="grid-column:2;grid-row:${i + 1}">${esc(set[rs[i]][1])}</button>`).join('');
  };
  const line = (a, b) => {
    const svg = document.getElementById('mgSvg'), R = L.getBoundingClientRect(), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    ln.setAttribute('x1', ra.right - R.left + 18); ln.setAttribute('y1', ra.top + ra.height / 2 - R.top);
    ln.setAttribute('x2', rb.left - R.left - 18); ln.setAttribute('y2', rb.top + rb.height / 2 - R.top);
    ln.setAttribute('stroke', '#FFD54F'); ln.setAttribute('stroke-width', '6'); ln.setAttribute('stroke-linecap', 'round');
    ln.style.filter = 'drop-shadow(0 0 6px #FFD54F)'; svg.appendChild(ln);
  };
  ctx.on('l', (b) => { if (over || b.classList.contains('done')) return; L.querySelectorAll('.mg-st.l').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); sel = b; sfx('tick'); });
  ctx.on('r', (b) => {
    if (over || b.classList.contains('done')) return;
    if (!sel) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; }
    if (sel.dataset.i === b.dataset.i) {
      sel.classList.remove('sel'); sel.classList.add('done'); b.classList.add('done'); line(sel, b);
      score++; bump(score); sfx('good'); sel = null; left--;
      if (!left) setTimeout(() => { if (!over) deal(); }, 600);
    } else {
      score = Math.max(0, score); sfx('bad');
      [sel, b].forEach((x) => { x.classList.remove('no'); void x.offsetWidth; x.classList.add('no'); });
    }
  });
  deal();
  await T.over;
  return score;
}

/* ---------- 5. Article Ace ---------- */
async function playArt(ctx) {
  ctx.set(hud(ctx, `<div class="mg-q" id="mgQ"></div><div class="mg-fix" id="mgFix"></div>
    <div class="mg-three"><button class="mg-big a" data-mg="x0"><small>1</small>a</button><button class="mg-big an" data-mg="x1"><small>2</small>an</button><button class="mg-big no" data-mg="x2"><small>3</small>— nada</button></div>`));
  const Q = document.getElementById('mgQ'), fix = document.getElementById('mgFix');
  const T = timer(ctx); let over = false; T.over.then(() => { over = true; });
  const OPT = ['a', 'an', '—'];
  let score = 0, bag = [], cur = null, lock = false;
  const next = () => { if (!bag.length) bag = shuffle(ART); cur = bag.pop(); Q.className = 'mg-q'; Q.innerHTML = `It was <span class="mg-such">such</span><span class="blank"></span>${esc(cur[0])}!`; fix.textContent = ''; lock = false; };
  const answer = async (k) => {
    if (lock || over) return; lock = true;
    const ok = OPT[k] === cur[1];
    if (ok) { score++; sfx('good'); Q.classList.add('good'); } else { score = Math.max(0, score - 1); sfx('bad'); Q.classList.add('badx'); }
    bump(score);
    Q.querySelector('.blank').outerHTML = `<b style="color:#FFD54F;margin:0 10px">${cur[1] === '—' ? '∅' : cur[1]}</b>`;
    if (!ok) fix.textContent = '✔ such ' + (cur[1] === '—' ? '' : cur[1] + ' ') + cur[0];
    await sleep(ok ? 380 : 1100); if (!over) next();
  };
  [0, 1, 2].forEach((k) => ctx.on('x' + k, () => answer(k)));
  ctx.setKey((e) => { const k = ['1', '2', '3'].indexOf(e.key); if (k >= 0) { e.preventDefault(); answer(k); } });
  next(); await T.over; return score;
}

/* ---------- 6. Twin Planets (memory) ---------- */
async function playTwins(ctx) {
  ctx.set(hud(ctx, `<div class="mg-cards" id="mgC"></div>`));
  const C = document.getElementById('mgC');
  const T = timer(ctx); let over = false; T.over.then(() => { over = true; });
  let score = 0, bag = [], open = [], lock = false, left = 0;
  const deal = () => {
    if (bag.length < 4) bag = shuffle(TWINS);
    const set = bag.splice(0, 4); left = 4; open = []; lock = false;
    const cards = shuffle(set.flatMap((p, i) => [[i, p[0], 'so'], [i, p[1], 'such']]));
    C.innerHTML = cards.map((c, j) => `<button class="mg-card ${c[2]}" data-mg="c" data-p="${c[0]}" data-j="${j}"><span class="f">🪐</span><span class="b">${esc(c[1])}</span></button>`).join('');
  };
  ctx.on('c', async (b) => {
    if (over || lock || b.classList.contains('up')) return;
    b.classList.add('up'); open.push(b); sfx('tick');
    if (open.length < 2) return;
    lock = true; const [x, y] = open; open = [];
    if (x.dataset.p === y.dataset.p && x.classList.contains('so') !== y.classList.contains('so')) {
      await sleep(250); x.classList.add('got'); y.classList.add('got'); score++; bump(score); sfx('good'); left--; lock = false;
      if (!left) { await sleep(700); if (!over) deal(); }
    } else { await sleep(1000); sfx('bad'); x.classList.remove('up'); y.classList.remove('up'); lock = false; }
  });
  deal(); await T.over; return score;
}

/* ---------- 7. Robot Pop ---------- */
async function playPop(ctx) {
  ctx.set(hud(ctx, `<div class="mg-holes" id="mgH">${Array.from({ length: 9 }, (_, i) => `<div class="mg-hole" id="mgh${i}"></div>`).join('')}</div>`));
  const T = timer(ctx); let over = false; T.over.then(() => { over = true; });
  let score = 0, bag = [], busy = new Set(), id = 0;
  const robot = ctx.alien('happy', 70);
  const spawn = () => {
    if (over) return;
    const free = [...Array(9).keys()].filter((i) => !busy.has(i));
    if (free.length) {
      const h = free[Math.floor(Math.random() * free.length)];
      if (!bag.length) bag = shuffle(SCAN);
      const [txt, ok] = bag.pop(), my = ++id;
      busy.add(h);
      const el = document.createElement('button'); el.className = 'mg-pop'; el.dataset.mg = 'pop'; el.dataset.ok = ok ? 1 : 0; el.dataset.id = my;
      el.innerHTML = `<span class="say">${esc(txt)}</span>${robot}`;
      const hole = document.getElementById('mgh' + h); hole.appendChild(el);
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('up')));
      setTimeout(() => { if (!el.dataset.hit) { el.classList.remove('up'); setTimeout(() => { el.remove(); busy.delete(h); }, 260); } }, 2300);
      el._free = () => setTimeout(() => { el.classList.remove('up'); setTimeout(() => { el.remove(); busy.delete(h); }, 260); }, 650);
    }
    setTimeout(spawn, 520 + Math.random() * 380);
  };
  ctx.on('pop', (b) => {
    if (over || b.dataset.hit || !b.classList.contains('up')) return;
    b.dataset.hit = 1;
    if (b.dataset.ok === '1') { score++; sfx('good'); b.classList.add('yes'); }
    else { score = Math.max(0, score - 1); sfx('bad'); b.classList.add('nope'); if (ctx.monster) { const svg = b.querySelector('svg:last-child'); if (svg) svg.outerHTML = ctx.monster(70); } }
    bump(score); b._free();
  });
  spawn(); await T.over; return score;
}

/* ---------- 8. Odd One Out ---------- */
async function playOdd(ctx) {
  ctx.set(hud(ctx, `<p id="mgOq" style="font-size:clamp(20px,2.4vw,30px)">¿Cuál es diferente?</p><div class="mg-four" id="mgF"></div><div class="mg-fix" id="mgFix"></div>`));
  const F = document.getElementById('mgF'), fix = document.getElementById('mgFix');
  const T = timer(ctx); let over = false; T.over.then(() => { over = true; });
  let score = 0, cur = null, lock = false;
  const next = () => {
    const major = Math.random() < .5 ? 0 : 1;
    const A = shuffle(BLAST.filter((x) => x[1] === major)).slice(0, 3), B = shuffle(BLAST.filter((x) => x[1] !== major))[0];
    const cards = shuffle([...A.map((x) => [x[0], false]), [B[0], true]]);
    cur = { odd: cards.findIndex((c) => c[1]), major };
    F.innerHTML = cards.map((c, i) => `<button class="mg-odd" data-mg="o" data-i="${i}"><small>${i + 1}</small>${esc(c[0])}</button>`).join('');
    fix.textContent = ''; lock = false;
  };
  const answer = async (i) => {
    if (lock || over) return; lock = true;
    const ok = i === cur.odd, cards = F.querySelectorAll('.mg-odd');
    cards[cur.odd].classList.add('yes'); if (!ok) cards[i].classList.add('nope');
    if (ok) { score++; sfx('good'); } else { score = Math.max(0, score - 1); sfx('bad'); }
    bump(score);
    fix.innerHTML = `<span class="${cur.major ? 'mg-so' : 'mg-such'}">${cur.major ? 'SO' : 'SUCH'}</span> ${esc(cards[cur.odd].lastChild.textContent)} · las demás van con <span class="${cur.major ? 'mg-such' : 'mg-so'}">${cur.major ? 'SUCH' : 'SO'}</span>`;
    await sleep(ok ? 650 : 1300); if (!over) next();
  };
  ctx.on('o', (b) => answer(+b.dataset.i));
  ctx.setKey((e) => { const k = ['1', '2', '3', '4'].indexOf(e.key); if (k >= 0) { e.preventDefault(); answer(k); } });
  next(); await T.over; return score;
}

/* ---------- 9. Bug Hunter ---------- */
async function playBug(ctx) {
  ctx.set(hud(ctx, `<div style="font-size:60px;line-height:1">🐞</div><div class="mg-bugline" id="mgBL"></div><div class="mg-fix" id="mgFix"></div>`));
  const BL = document.getElementById('mgBL'), fix = document.getElementById('mgFix');
  const T = timer(ctx); let over = false; T.over.then(() => { over = true; });
  let score = 0, bag = [], cur = null, lock = false;
  const next = () => {
    if (!bag.length) bag = shuffle(BUGS);
    cur = bag.pop(); lock = false; fix.textContent = '';
    BL.innerHTML = cur[0].split(' ').map((w, i) => `<button class="mg-w" data-mg="bw" data-i="${i}">${esc(w)}</button>`).join('');
  };
  ctx.on('bw', async (b) => {
    if (lock || over) return;
    const i = +b.dataset.i;
    if (i === cur[1]) {
      lock = true; score++; bump(score); sfx('good');
      b.classList.add('fixed'); b.textContent = cur[2] + (/[.!?]$/.test(b.textContent) ? b.textContent.slice(-1) : '');
      fix.textContent = '✔ ¡Bicho arreglado!';
      await sleep(900); if (!over) next();
    } else { score = Math.max(0, score - 1); bump(score); sfx('bad'); b.classList.remove('miss'); void b.offsetWidth; b.classList.add('miss'); }
  });
  next(); await T.over; return score;
}

/* ---------- 10. Planet Sort (drag) ---------- */
async function playSort(ctx) {
  ctx.set(hud(ctx, `<div class="mg-sortz" id="mgZ"><div class="mg-planet so" data-mg="pl" data-k="0">so</div><div class="mg-planet such" data-mg="pl" data-k="1">such</div></div>`));
  const Z = document.getElementById('mgZ'), planets = [...Z.querySelectorAll('.mg-planet')];
  const T = timer(ctx); let over = false; T.over.then(() => { over = true; });
  let score = 0, bag = [], left = 0, sel = null;
  const deal = () => {
    if (bag.length < 6) bag = shuffle(BLAST);
    const set = bag.splice(0, 6); left = 6;
    const W = Z.clientWidth, H = Z.clientHeight;
    set.forEach(([t, a], i) => {
      const c = document.createElement('div'); c.className = 'mg-chip'; c.textContent = t; c.dataset.a = a;
      Z.appendChild(c);
      const x = W * (0.27 + (i % 2) * 0.24) + (Math.random() * 30 - 15), y = 22 + Math.floor(i / 2) * (H * 0.2) + Math.random() * 14;
      c.style.left = x + 'px'; c.style.top = y + 'px'; c._home = [x, y];
      drag(c);
    });
  };
  const drop = (c, k) => {
    if (over) return;
    if (+c.dataset.a === k) {
      score++; bump(score); sfx('good'); const p = planets[k], R = Z.getBoundingClientRect(), pr = p.getBoundingClientRect();
      c.classList.remove('drag', 'sel'); c.classList.add('in'); c.style.left = (pr.left - R.left + pr.width / 2 - c.offsetWidth / 2) + 'px'; c.style.top = (pr.top - R.top + pr.height / 2) + 'px';
      setTimeout(() => c.remove(), 320); left--; if (!left) setTimeout(() => { if (!over) deal(); }, 350);
    } else {
      score = Math.max(0, score - 1); bump(score); sfx('bad'); c.classList.remove('drag', 'sel'); c.classList.add('back');
      c.style.left = c._home[0] + 'px'; c.style.top = c._home[1] + 'px'; setTimeout(() => c.classList.remove('back'), 320);
      c.animate([{ filter: 'none' }, { filter: 'drop-shadow(0 0 12px #FF5A5F)' }, { filter: 'none' }], 500);
    }
    sel = null; planets.forEach((p) => p.classList.remove('hot'));
  };
  const over_ = (x, y) => planets.findIndex((p) => { const r = p.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; });
  function drag(c) {
    let sx, sy, ox, oy, moved = false, pid = null;
    c.addEventListener('pointerdown', (e) => {
      if (over) return; pid = e.pointerId; c.setPointerCapture(pid); moved = false;
      sx = e.clientX; sy = e.clientY; ox = parseFloat(c.style.left); oy = parseFloat(c.style.top); c.classList.add('drag');
    });
    c.addEventListener('pointermove', (e) => {
      if (pid !== e.pointerId) return;
      const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
      c.style.left = ox + dx + 'px'; c.style.top = oy + dy + 'px';
      const k = over_(e.clientX, e.clientY); planets.forEach((p, i) => p.classList.toggle('hot', i === k));
    });
    c.addEventListener('pointerup', (e) => {
      if (pid !== e.pointerId) return; pid = null; c.classList.remove('drag');
      if (!moved) { c.style.left = ox + 'px'; c.style.top = oy + 'px'; Z.querySelectorAll('.mg-chip').forEach((x) => x.classList.remove('sel')); c.classList.add('sel'); sel = c; sfx('tick'); return; }
      const k = over_(e.clientX, e.clientY);
      if (k >= 0) drop(c, k); else { planets.forEach((p) => p.classList.remove('hot')); c._home = [parseFloat(c.style.left), parseFloat(c.style.top)]; }
    });
  }
  ctx.on('pl', (b) => { if (sel && !over) drop(sel, +b.dataset.k); });
  deal(); await T.over; return score;
}

/* ---------- 11. Password Door (typing) ---------- */
async function playDoor(ctx) {
  ctx.set(hud(ctx, `<div class="mg-door" id="mgD"><div style="font-size:42px">🔐</div><div class="q" id="mgDq"></div></div>
    <form id="mgForm" class="mg-row" autocomplete="off"><input class="mg-type" id="mgIn2" placeholder="escribe aquí…" autocapitalize="off" spellcheck="false"><button class="mg-btn" type="submit">Abrir ↵</button></form><div class="mg-hint" id="mgHint"></div>`));
  const D = document.getElementById('mgD'), q = document.getElementById('mgDq'), inp = document.getElementById('mgIn2'), hint = document.getElementById('mgHint'), form = document.getElementById('mgForm');
  const T = timer(ctx); let over = false; T.over.then(() => { over = true; inp.disabled = true; });
  let score = 0, bag = [], cur = null, tries = 0, lock = false;
  const norm = (x) => x.toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
  const next = () => {
    if (!bag.length) bag = shuffle(DOORS);
    cur = bag.pop(); tries = 0; lock = false; D.className = 'mg-door'; hint.textContent = '';
    q.innerHTML = esc(cur[0]).replace('___', '<span class="blank"></span>'); inp.value = ''; inp.focus();
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); e.stopPropagation();
    if (lock || over || !inp.value.trim()) return;
    if (norm(inp.value) === cur[1]) {
      lock = true; score++; bump(score); sfx('good');
      q.querySelector('.blank').outerHTML = `<b style="color:#FFD54F;margin:0 8px">${cur[1]}</b>`;
      await sleep(450); D.classList.add('open'); sfx('go'); await sleep(600); if (!over) next();
    } else {
      tries++; sfx('bad'); D.classList.remove('no'); void D.offsetWidth; D.classList.add('no'); inp.select();
      hint.textContent = tries >= 2 ? `Pista: empieza con “${cur[1].slice(0, cur[1].length > 4 ? 4 : 2)}…”` : '¡Contraseña incorrecta! Intenta otra vez.';
    }
  });
  next(); await T.over; return score;
}

export const GAME_COUNT = GAMES.length;
