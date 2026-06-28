// =============================================
//  SPACE SHOOTER  –  game.js  (v2 – Sound + Better Ships)
// =============================================

// =============================================
//  AUDIO ENGINE  (Web Audio API – no files needed)
// =============================================
let audioCtx = null;
let bgmNodes = {};
let masterGain, sfxGain, bgmGain;
let bgmPlaying = false;

function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain(); masterGain.gain.value = 0.85;
  masterGain.connect(audioCtx.destination);
  sfxGain = audioCtx.createGain();  sfxGain.gain.value = 0.7;
  sfxGain.connect(masterGain);
  bgmGain  = audioCtx.createGain(); bgmGain.gain.value = 0.35;
  bgmGain.connect(masterGain);
}

/* ---- low-level helpers ---- */
function makeOsc(type, freq, gainVal, dur, dest) {
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(gainVal, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
  g.connect(dest || sfxGain);
  const o = audioCtx.createOscillator();
  o.type = type; o.frequency.value = freq;
  o.connect(g); o.start(); o.stop(audioCtx.currentTime + dur);
  return { osc:o, gain:g };
}

function makeNoise(dur, filterFreq, gainVal, dest) {
  const bufLen = audioCtx.sampleRate * dur;
  const buf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) data[i] = Math.random()*2-1;
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const filt = audioCtx.createBiquadFilter();
  filt.type = 'bandpass'; filt.frequency.value = filterFreq; filt.Q.value = 1;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(gainVal, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
  src.connect(filt); filt.connect(g); g.connect(dest || sfxGain);
  src.start(); return src;
}

/* ---- SFX ---- */
function sfxShoot(weapLvl) {
  if (!audioCtx) return;
  const freqs = [900, 700, 500, 300];
  const types = ['square','sawtooth','sawtooth','square'];
  const f = freqs[weapLvl] || 900;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = types[weapLvl] || 'square';
  o.frequency.setValueAtTime(f, audioCtx.currentTime);
  o.frequency.exponentialRampToValueAtTime(f*0.4, audioCtx.currentTime + 0.08);
  g.gain.setValueAtTime(0.3, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.1);
  o.connect(g); g.connect(sfxGain);
  o.start(); o.stop(audioCtx.currentTime + 0.1);
}

function sfxExplosion(big) {
  if (!audioCtx) return;
  makeNoise(big ? 0.8 : 0.3, big ? 120 : 300, big ? 1.2 : 0.6);
  if (big) {
    makeOsc('sawtooth', 60, 0.5, 0.6);
    makeOsc('square', 40, 0.4, 0.8);
  }
}

function sfxHit() {
  if (!audioCtx) return;
  makeNoise(0.12, 600, 0.4);
}

function sfxPowerUp(kind) {
  if (!audioCtx) return;
  const note = { health:440, shield:660, multi:880, coins:550 }[kind] || 440;
  [note, note*1.25, note*1.5].forEach((f,i) => {
    const o = audioCtx.createOscillator();
    const g2 = audioCtx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g2.gain.setValueAtTime(0, audioCtx.currentTime + i*0.06);
    g2.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + i*0.06 + 0.04);
    g2.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + i*0.06 + 0.18);
    o.connect(g2); g2.connect(sfxGain);
    o.start(audioCtx.currentTime + i*0.06);
    o.stop(audioCtx.currentTime + i*0.06 + 0.2);
  });
}

function sfxPortal() {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator();
  const g2 = audioCtx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(200, audioCtx.currentTime);
  o.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.5);
  g2.gain.setValueAtTime(0.5, audioCtx.currentTime);
  g2.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.6);
  o.connect(g2); g2.connect(sfxGain);
  o.start(); o.stop(audioCtx.currentTime + 0.6);
  makeNoise(0.4, 800, 0.4);
}

function sfxLevelUp() {
  if (!audioCtx) return;
  [261,329,392,523].forEach((f,i) => {
    const o = audioCtx.createOscillator();
    const g2 = audioCtx.createGain();
    o.type = 'triangle'; o.frequency.value = f;
    g2.gain.setValueAtTime(0.35, audioCtx.currentTime + i*0.12);
    g2.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + i*0.12 + 0.25);
    o.connect(g2); g2.connect(sfxGain);
    o.start(audioCtx.currentTime + i*0.12);
    o.stop(audioCtx.currentTime + i*0.12 + 0.28);
  });
}

function sfxBossRoar() {
  if (!audioCtx) return;
  makeNoise(1.2, 80, 1.0);
  const o = audioCtx.createOscillator();
  const g2 = audioCtx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(55, audioCtx.currentTime);
  o.frequency.exponentialRampToValueAtTime(30, audioCtx.currentTime + 1.0);
  g2.gain.setValueAtTime(0.6, audioCtx.currentTime);
  g2.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 1.2);
  o.connect(g2); g2.connect(sfxGain);
  o.start(); o.stop(audioCtx.currentTime + 1.2);
}

function sfxGameOver() {
  if (!audioCtx) return;
  [440,370,330,220].forEach((f,i) => {
    makeOsc('sawtooth', f, 0.4, 0.3, sfxGain);
    setTimeout(()=>{}, i*200);
  });
  setTimeout(()=> makeNoise(0.8, 150, 0.6), 600);
}

function sfxUpgrade() {
  if (!audioCtx) return;
  [220,330,440,660,880].forEach((f,i) => {
    setTimeout(()=> makeOsc('square', f, 0.25, 0.15), i*60);
  });
}

/* ---- BGM: procedurally generated space music ---- */
let bgmInterval = null;
let bgmStep = 0;
const BGM_NOTES = [
  [55,110,165],[65,130,196],[49,98,147],[58,116,174],
  [55,110,220],[65,130,260],[73,146,219],[55,110,165]
];

function startBGM() {
  if (bgmPlaying) return;
  bgmPlaying = true;
  bgmStep = 0;
  scheduleBGM();
}

function scheduleBGM() {
  if (!bgmPlaying || !audioCtx) return;
  const chord = BGM_NOTES[bgmStep % BGM_NOTES.length];
  chord.forEach((f, i) => {
    const o = audioCtx.createOscillator();
    const g2 = audioCtx.createGain();
    const lfo = audioCtx.createOscillator();
    const lfoG = audioCtx.createGain();
    lfo.frequency.value = 3 + i*0.5; lfoG.gain.value = f*0.005;
    lfo.connect(lfoG); lfoG.connect(o.frequency);
    lfo.start(); lfo.stop(audioCtx.currentTime + 0.55);
    o.type = i===0 ? 'sawtooth' : 'triangle';
    o.frequency.value = f;
    g2.gain.setValueAtTime(0, audioCtx.currentTime);
    g2.gain.linearRampToValueAtTime(0.15/(i+1), audioCtx.currentTime + 0.05);
    g2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
    o.connect(g2); g2.connect(bgmGain);
    o.start(); o.stop(audioCtx.currentTime + 0.55);
  });

  // Bass drum on beat 1&3
  if (bgmStep % 2 === 0) makeNoise(0.12, 80, 0.6, bgmGain);
  // Hi-hat every step
  makeNoise(0.05, 6000, 0.15, bgmGain);
  // Snare on beat 2
  if (bgmStep % 4 === 2) makeNoise(0.1, 400, 0.35, bgmGain);

  bgmStep++;
  bgmInterval = setTimeout(scheduleBGM, 280);
}

function stopBGM() {
  bgmPlaying = false;
  clearTimeout(bgmInterval);
}

/* ---- Boss BGM: darker, faster ---- */
const BOSS_NOTES = [
  [41,82,123],[37,74,111],[44,88,132],[35,70,105]
];
let bossBGMStep = 0;
let bossBGMInterval = null;
let bossBGMPlaying = false;

function startBossBGM() {
  if (bossBGMPlaying) return;
  stopBGM();
  bossBGMPlaying = true;
  bossBGMStep = 0;
  scheduleBossBGM();
}

function scheduleBossBGM() {
  if (!bossBGMPlaying || !audioCtx) return;
  const chord = BOSS_NOTES[bossBGMStep % BOSS_NOTES.length];
  chord.forEach((f,i) => {
    const o = audioCtx.createOscillator();
    const g2 = audioCtx.createGain();
    o.type = 'sawtooth'; o.frequency.value = f;
    g2.gain.setValueAtTime(0.12/(i+1), audioCtx.currentTime);
    g2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
    o.connect(g2); g2.connect(bgmGain);
    o.start(); o.stop(audioCtx.currentTime + 0.22);
  });
  makeNoise(0.08, 100, 0.7, bgmGain);
  if (bossBGMStep%2===1) makeNoise(0.06, 3000, 0.25, bgmGain);
  bossBGMStep++;
  bossBGMInterval = setTimeout(scheduleBossBGM, 190);
}

function stopBossBGM() {
  bossBGMPlaying = false;
  clearTimeout(bossBGMInterval);
}

// =============================================
//  SPEECH BUBBLES
// =============================================
const speeches = [];

function spawnSpeech(x, y, text, color, duration) {
  speeches.push({ x, y, text, color, life: duration || 150, maxLife: duration || 150 });
}

const BOSS_LINES = [
  "YOU SHALL NOT PASS!", "RESISTANCE IS FUTILE!", "I AM ETERNAL!",
  "FEEL MY WRATH!", "YOUR DOOM IS CERTAIN!", "PATHETIC HUMAN!",
  "THE GALAXY IS MINE!", "TREMBLE BEFORE ME!"
];

const ENEMY_LINES = [
  "FOR THE EMPIRE!", "DESTROY THEM!", "FIRE!", "HUNT THEM DOWN!",
  "NO MERCY!", "CHARGE!", "OPEN FIRE!", "THEY CANNOT ESCAPE!"
];

function updateSpeeches() {
  speeches.forEach(s => s.life--);
  speeches.splice(0, speeches.length - speeches.filter(s => s.life > 0).length);
}

function drawSpeeches() {
  speeches.forEach(s => {
    const alpha = Math.min(1, s.life / 30, (s.maxLife - s.life) / 20 + 0.1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 11px Orbitron, monospace';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(s.text).width + 16;
    const th = 22;
    const bx = s.x - tw/2, by = s.y - th - 8;
    // Bubble bg
    ctx.fillStyle = '#000d';
    roundRect(ctx, bx, by, tw, th, 4);
    ctx.fill();
    // Border
    ctx.strokeStyle = s.color; ctx.lineWidth = 1.5;
    roundRect(ctx, bx, by, tw, th, 4); ctx.stroke();
    // Tail
    ctx.fillStyle = '#000d';
    ctx.beginPath(); ctx.moveTo(s.x-5, by+th); ctx.lineTo(s.x+5, by+th); ctx.lineTo(s.x, by+th+6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = s.color; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(s.x-5, by+th); ctx.lineTo(s.x, by+th+6); ctx.lineTo(s.x+5, by+th); ctx.stroke();
    // Text
    ctx.fillStyle = s.color;
    ctx.shadowBlur = 6; ctx.shadowColor = s.color;
    ctx.fillText(s.text, s.x, by+th-6);
    ctx.restore();
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x+r, y);
  ctx.lineTo(x+w-r, y); ctx.arcTo(x+w,y, x+w,y+r, r);
  ctx.lineTo(x+w, y+h-r); ctx.arcTo(x+w,y+h, x+w-r,y+h, r);
  ctx.lineTo(x+r, y+h); ctx.arcTo(x,y+h, x,y+h-r, r);
  ctx.lineTo(x, y+r); ctx.arcTo(x,y, x+r,y, r);
  ctx.closePath();
}

// =============================================
//  PERSISTENT DATA
// =============================================
let highScore = parseInt(localStorage.getItem('ss_hi') || '0');
let totalCoins = parseInt(localStorage.getItem('ss_coins') || '0');
document.getElementById('menu-high-score').textContent = highScore;
document.getElementById('menu-coins').textContent = totalCoins;

// =============================================
//  GAME STATE
// =============================================
let canvas, ctx, W, H;
let animId = null;
let paused = false;
let gameRunning = false;

let score, multiplier, lives, coins, charge, power;
let level, levelProgress;
let weaponLevel, weaponCooldown, weaponTimer;
let frameCount;
let screenShake = 0;

let bullets = [], enemies = [], particles = [], powerUps = [];
let stars = [], nebulaStars = [];
let bossBullets = [];
let boss = null, bossDefeated = false;

let player = { x:0, y:0, w:54, h:64, speed:5, shield:false, invincible:0, thrustFrame:0, tiltX:0, enginePulse:0 };

const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyP' || e.code === 'Pause') togglePause();
  if (e.code === 'Space') e.preventDefault();
  if (e.code === 'KeyM') toggleMute();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

let muted = false;
function toggleMute() {
  muted = !muted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.85;
}

// =============================================
//  LEVELS & WEAPONS
// =============================================
const LEVELS = [
  { name:'EARTH PRIME',   color:'#00e87a', enemySpeed:1.2, spawnRate:90,  bossHP:300,  bgColor:'#020c14', nebula:'#003322' },
  { name:'ASTEROID BELT', color:'#f5a623', enemySpeed:1.6, spawnRate:70,  bossHP:500,  bgColor:'#0a0408', nebula:'#2a1000' },
  { name:'NEBULA REALM',  color:'#a259ff', enemySpeed:2.0, spawnRate:55,  bossHP:750,  bgColor:'#060010', nebula:'#200040' },
];

const WEAPONS = [
  { name:'LASER CANNON', desc:'Fast single shots.',       cost:0,    dmg:10, rate:12, spread:1, dmgPct:30, ratePct:60, spPct:20, color:'#00c8ff' },
  { name:'DUAL BLASTER', desc:'Twin parallel beams.',     cost:500,  dmg:18, rate:14, spread:2, dmgPct:50, ratePct:55, spPct:40, color:'#00ff88' },
  { name:'PLASMA CANNON',desc:'High-energy wide shots.',  cost:1200, dmg:28, rate:18, spread:3, dmgPct:75, ratePct:45, spPct:70, color:'#a259ff' },
  { name:'ION STORM',    desc:'Massive burst damage.',    cost:2500, dmg:45, rate:22, spread:5, dmgPct:100,ratePct:35, spPct:100,color:'#ff6b00' },
];

const PORTALS = [
  { name:'EARTH PRIME',   dot:'green' },
  { name:'ASTEROID BELT', dot:'gold'  },
  { name:'NEBULA REALM',  dot:'blue'  },
];

// =============================================
//  START / INIT
// =============================================
function startGame() {
  initAudio();
  showScreen('game-screen');
  canvas = document.getElementById('gameCanvas');
  ctx = canvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  score = 0; multiplier = 1; lives = 3; coins = 0;
  charge = 0; power = 100; level = 0; frameCount = 0; levelProgress = 0;
  weaponLevel = 0; weaponTimer = 0; weaponCooldown = WEAPONS[0].rate;
  bossDefeated = false; boss = null; screenShake = 0;

  bullets = []; enemies = []; particles = []; powerUps = [];
  bossBullets = []; speeches.length = 0;
  stars = generateStars(150);
  nebulaStars = generateStars(40).map(s => ({ ...s, r: s.r * 2.5, alpha: s.alpha * 0.3, color: '#a259ff' }));

  player.x = W/2 - player.w/2;
  player.y = H - player.h - 30;
  player.shield = false; player.invincible = 0;

  updatePortalsUI(); updateWeaponUI(); updateHUD();
  showLevelBanner(`LEVEL 1 – ${LEVELS[0].name}`);
  stopBossBGM(); startBGM();
  sfxLevelUp();

  gameRunning = true; paused = false;
  if (animId) cancelAnimationFrame(animId);
  loop();
}

function resizeCanvas() {
  const wrap = document.getElementById('canvas-wrap');
  W = canvas.width = wrap.clientWidth;
  H = canvas.height = wrap.clientHeight;
}

// =============================================
//  MAIN LOOP
// =============================================
function loop() {
  if (!gameRunning) return;
  animId = requestAnimationFrame(loop);
  if (paused) return;

  frameCount++;
  ctx.save();
  if (screenShake > 0) {
    ctx.translate((Math.random()-0.5)*screenShake, (Math.random()-0.5)*screenShake);
    screenShake = Math.max(0, screenShake - 0.6);
  }
  ctx.clearRect(-20,-20,W+40,H+40);

  drawBackground();
  updateStars(); drawStars();

  handleInput(); updatePlayer(); drawPlayer();
  spawnEnemies(); updateEnemies(); drawEnemies();
  updateBoss(); drawBoss();
  updateBullets(); drawBullets();
  updateBossBullets(); drawBossBullets();
  updatePowerUps(); drawPowerUps();
  updateParticles(); drawParticles();
  updateSpeeches(); drawSpeeches();
  checkCollisions();
  updateHUD();

  ctx.restore();
}

// =============================================
//  BACKGROUND & STARS
// =============================================
function drawBackground() {
  const lvl = LEVELS[level];
  ctx.fillStyle = '#020510';
  ctx.fillRect(-20,-20,W+40,H+40);

  const grad = ctx.createRadialGradient(W/2, H*0.6, 0, W/2, H*0.4, H*0.9);
  grad.addColorStop(0, lvl.bgColor+'cc');
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Double nebula clouds
  const t = frameCount * 0.008;
  [[W*0.7,H*0.25,W*0.4,lvl.nebula],[W*0.2,H*0.5,W*0.3,'#1a0050']].forEach(([nx,ny,nr,nc]) => {
    ctx.save();
    ctx.globalAlpha = 0.07 + 0.03 * Math.sin(t);
    const ng = ctx.createRadialGradient(nx,ny,10,nx,ny,nr);
    ng.addColorStop(0, nc); ng.addColorStop(1,'transparent');
    ctx.fillStyle = ng; ctx.fillRect(0,0,W,H);
    ctx.restore();
  });
}

function generateStars(n) {
  return Array.from({length:n}, () => ({
    x:Math.random()*4000, y:Math.random()*4000,
    r:Math.random()*1.8+0.2, speed:Math.random()*2+0.2,
    alpha:Math.random()*0.8+0.2, twinkle:Math.random()*Math.PI*2,
    color: Math.random()<0.1 ? '#ffeecc' : Math.random()<0.05 ? '#aaddff' : '#ffffff'
  }));
}

function updateStars() {
  [...stars, ...nebulaStars].forEach(s => {
    s.y += s.speed; s.twinkle += 0.04;
    if (s.y > H+5) { s.y = -5; s.x = Math.random()*W; }
  });
}

function drawStars() {
  nebulaStars.forEach(s => {
    ctx.save(); ctx.globalAlpha = s.alpha * (0.5+0.5*Math.sin(s.twinkle));
    ctx.shadowBlur = 6; ctx.shadowColor = '#a259ff';
    ctx.beginPath(); ctx.arc(s.x%W, s.y%H, s.r, 0, Math.PI*2);
    ctx.fillStyle = '#c090ff'; ctx.fill(); ctx.restore();
  });
  stars.forEach(s => {
    const a = s.alpha * (0.6+0.4*Math.sin(s.twinkle));
    ctx.beginPath(); ctx.arc(s.x%W, s.y%H, s.r, 0, Math.PI*2);
    ctx.fillStyle = s.color.replace(')',`,${a})`).replace('rgb','rgba').replace('#','rgba(').replace(/([0-9a-f]{2})/gi, (m,p)=>parseInt(p,16)+',').replace(/,$/,','+a+')');
    // simpler:
    ctx.fillStyle = `rgba(200,220,255,${a})`;
    ctx.fill();
  });
}

// =============================================
//  PLAYER  (greatly improved ship art)
// =============================================
function handleInput() {
  const prevX = player.x;
  if (keys['ArrowLeft']  || keys['KeyA']) player.x -= player.speed;
  if (keys['ArrowRight'] || keys['KeyD']) player.x += player.speed;
  if (keys['ArrowUp']    || keys['KeyW']) player.y -= player.speed;
  if (keys['ArrowDown']  || keys['KeyS']) player.y += player.speed;
  player.tiltX = (player.x - prevX) * 0.6; // banking tilt
  player.x = Math.max(0, Math.min(W-player.w, player.x));
  player.y = Math.max(H*0.15, Math.min(H-player.h, player.y));

  weaponTimer++;
  if ((keys['Space']||keys['KeyX']) && weaponTimer >= weaponCooldown) {
    shoot(); weaponTimer = 0;
  }
  if (keys['KeyZ'] && charge >= 100) {
    triggerPortal(); charge = 0;
  }
}

function updatePlayer() {
  player.thrustFrame++;
  player.enginePulse += 0.25;
  player.tiltX *= 0.85;
  if (player.invincible > 0) player.invincible--;
}

function drawPlayer() {
  const blink = player.invincible > 0 && Math.floor(player.invincible/4)%2 === 0;
  if (blink) return;

  const { x:px, y:py, w:pw, h:ph } = player;
  const cx = px + pw/2, cy = py + ph/2;
  const ep = player.enginePulse;
  const wc = WEAPONS[weaponLevel].color;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(player.tiltX * 0.015);

  // ---- Engine trails (3 nozzles) ----
  [[-pw*0.28, ph*0.42], [0, ph*0.48], [pw*0.28, ph*0.42]].forEach(([ex, ey], i) => {
    const flicker = 14 + 8*Math.sin(ep + i*1.1);
    const tg = ctx.createLinearGradient(ex, ey, ex, ey+flicker*1.6);
    tg.addColorStop(0, '#ffffff');
    tg.addColorStop(0.2, '#00aaff');
    tg.addColorStop(0.6, '#ff6b00aa');
    tg.addColorStop(1, 'transparent');
    ctx.fillStyle = tg;
    ctx.shadowBlur = 18; ctx.shadowColor = '#00aaff';
    ctx.beginPath();
    ctx.ellipse(ex, ey+flicker*0.5, pw*0.045+i*0.5, flicker*0.9, 0, 0, Math.PI*2);
    ctx.fill();
  });

  ctx.shadowBlur = 0;

  // ---- Wing underside (dark base) ----
  ctx.fillStyle = '#0a0f28';
  ctx.beginPath();
  ctx.moveTo(0, -ph*0.46);
  ctx.bezierCurveTo(-pw*0.2, -ph*0.2, -pw*0.55, ph*0.1, -pw*0.5, ph*0.3);
  ctx.lineTo(-pw*0.18, ph*0.46);
  ctx.lineTo(pw*0.18, ph*0.46);
  ctx.lineTo(pw*0.5, ph*0.3);
  ctx.bezierCurveTo(pw*0.55, ph*0.1, pw*0.2, -ph*0.2, 0, -ph*0.46);
  ctx.closePath(); ctx.fill();

  // ---- Main hull ----
  const hullGrad = ctx.createLinearGradient(-pw*0.3, -ph*0.4, pw*0.3, ph*0.3);
  hullGrad.addColorStop(0, '#1e3a7a');
  hullGrad.addColorStop(0.4, '#2a50a0');
  hullGrad.addColorStop(0.7, '#1a2a60');
  hullGrad.addColorStop(1, '#0d1a40');
  ctx.fillStyle = hullGrad;
  ctx.shadowBlur = 10; ctx.shadowColor = wc+'88';
  ctx.beginPath();
  ctx.moveTo(0, -ph*0.46);
  ctx.bezierCurveTo(-pw*0.12, -ph*0.3, -pw*0.25, -ph*0.1, -pw*0.3, ph*0.15);
  ctx.lineTo(-pw*0.12, ph*0.44);
  ctx.lineTo(pw*0.12, ph*0.44);
  ctx.lineTo(pw*0.3, ph*0.15);
  ctx.bezierCurveTo(pw*0.25, -ph*0.1, pw*0.12, -ph*0.3, 0, -ph*0.46);
  ctx.closePath(); ctx.fill();

  // ---- Left wing panel ----
  const wingL = ctx.createLinearGradient(-pw*0.5, 0, -pw*0.1, 0);
  wingL.addColorStop(0, '#162060'); wingL.addColorStop(1, '#253880');
  ctx.fillStyle = wingL;
  ctx.beginPath();
  ctx.moveTo(-pw*0.12, -ph*0.05);
  ctx.bezierCurveTo(-pw*0.3, -ph*0.05, -pw*0.52, ph*0.08, -pw*0.5, ph*0.28);
  ctx.lineTo(-pw*0.18, ph*0.44);
  ctx.lineTo(-pw*0.12, ph*0.44);
  ctx.closePath(); ctx.fill();

  // ---- Right wing panel (mirror) ----
  const wingR = ctx.createLinearGradient(pw*0.5, 0, pw*0.1, 0);
  wingR.addColorStop(0, '#162060'); wingR.addColorStop(1, '#253880');
  ctx.fillStyle = wingR;
  ctx.beginPath();
  ctx.moveTo(pw*0.12, -ph*0.05);
  ctx.bezierCurveTo(pw*0.3, -ph*0.05, pw*0.52, ph*0.08, pw*0.5, ph*0.28);
  ctx.lineTo(pw*0.18, ph*0.44);
  ctx.lineTo(pw*0.12, ph*0.44);
  ctx.closePath(); ctx.fill();

  // ---- Wing accent lines (weapon color) ----
  ctx.strokeStyle = wc; ctx.lineWidth = 1.5; ctx.shadowBlur = 8; ctx.shadowColor = wc;
  [[-pw*0.48,ph*0.26,-pw*0.14,-ph*0.04],
   [-pw*0.38,ph*0.3,-pw*0.1,ph*0.02],
   [pw*0.48,ph*0.26,pw*0.14,-ph*0.04],
   [pw*0.38,ph*0.3,pw*0.1,ph*0.02]].forEach(([x1,y1,x2,y2]) => {
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  });

  // ---- Canopy ----
  const canopy = ctx.createRadialGradient(0, -ph*0.2, 1, 0, -ph*0.15, pw*0.16);
  canopy.addColorStop(0, '#cce8ff');
  canopy.addColorStop(0.3, '#0090cc');
  canopy.addColorStop(1, '#003366');
  ctx.fillStyle = canopy;
  ctx.shadowBlur = 12; ctx.shadowColor = '#00c8ff';
  ctx.beginPath();
  ctx.ellipse(0, -ph*0.16, pw*0.13, ph*0.22, 0, 0, Math.PI*2);
  ctx.fill();
  // canopy highlight
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-pw*0.04, -ph*0.23, pw*0.05, ph*0.07, -0.3, 0, Math.PI*2);
  ctx.fill();

  // ---- Front cannon ----
  ctx.shadowBlur = 8; ctx.shadowColor = wc;
  ctx.fillStyle = '#0d1530';
  ctx.fillRect(-pw*0.035, -ph*0.46, pw*0.07, ph*0.12);
  // cannon glow tip
  const tipFlicker = (0.5 + 0.5*Math.sin(ep*3)) * (weaponTimer < 5 ? 1.5 : 0.7);
  const tipG = ctx.createRadialGradient(0, -ph*0.46, 0, 0, -ph*0.46, pw*0.07);
  tipG.addColorStop(0, wc); tipG.addColorStop(1, 'transparent');
  ctx.fillStyle = tipG; ctx.globalAlpha = tipFlicker;
  ctx.beginPath(); ctx.arc(0, -ph*0.46, pw*0.07, 0, Math.PI*2); ctx.fill();
  ctx.globalAlpha = 1;

  // ---- Engine pods ----
  [-pw*0.27, pw*0.27].forEach(ex => {
    ctx.fillStyle = '#0a0f20';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.ellipse(ex, ph*0.3, pw*0.075, ph*0.14, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.strokeStyle = wc; ctx.lineWidth = 1;
    ctx.shadowBlur = 6; ctx.shadowColor = wc;
    ctx.stroke();
  });

  // ---- Shield bubble ----
  if (player.shield) {
    const shieldPulse = 0.5 + 0.3*Math.sin(frameCount*0.15);
    ctx.shadowBlur = 30; ctx.shadowColor = '#00c8ff';
    ctx.strokeStyle = `rgba(0,200,255,${shieldPulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, pw*0.72, ph*0.6, 0, 0, Math.PI*2);
    ctx.stroke();
    // inner ring
    ctx.strokeStyle = `rgba(0,200,255,${shieldPulse*0.4})`;
    ctx.lineWidth = 8;
    ctx.stroke();
  }

  ctx.restore();
}

// =============================================
//  SHOOTING
// =============================================
function shoot() {
  const w = WEAPONS[weaponLevel];
  const cx = player.x + player.w/2;
  const cy = player.y + 4;
  sfxShoot(weaponLevel);

  const mkBullet = (dx, extraVx) => ({
    x:cx+dx-2, y:cy, w:5, h:18, vy:-12, vx:extraVx||0,
    dmg:w.dmg, type:'player', color:w.color, glow:12
  });

  if (w.spread===1) bullets.push(mkBullet(0));
  else if (w.spread===2) { bullets.push(mkBullet(-9)); bullets.push(mkBullet(9)); }
  else if (w.spread===3) {
    bullets.push(mkBullet(0, 0));
    bullets.push(mkBullet(-12, -1.8));
    bullets.push(mkBullet(12,   1.8));
  } else {
    for (let i=-2;i<=2;i++) bullets.push(mkBullet(i*10, i*2.2));
  }
  charge = Math.min(100, charge+2);
  weaponCooldown = w.rate;
}

// =============================================
//  BULLETS
// =============================================
function updateBullets() {
  bullets = bullets.filter(b => {
    b.x += b.vx||0; b.y += b.vy;
    return b.y>-30 && b.y<H+30 && b.x>-30 && b.x<W+30;
  });
}

function drawBullets() {
  bullets.forEach(b => {
    if (b.type !== 'player') return;
    ctx.save();
    ctx.shadowBlur = b.glow||12; ctx.shadowColor = b.color||'#00c8ff';
    const g = ctx.createLinearGradient(b.x, b.y, b.x+b.w, b.y+b.h);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.3, b.color||'#00c8ff');
    g.addColorStop(1, (b.color||'#00c8ff')+'00');
    ctx.fillStyle = g;
    // tapered shape
    ctx.beginPath();
    ctx.moveTo(b.x+b.w/2, b.y);
    ctx.lineTo(b.x+b.w, b.y+b.h*0.3);
    ctx.lineTo(b.x+b.w*0.6, b.y+b.h);
    ctx.lineTo(b.x+b.w*0.4, b.y+b.h);
    ctx.lineTo(b.x, b.y+b.h*0.3);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  });
}

// =============================================
//  ENEMIES  (improved ship designs)
// =============================================
const ENEMY_TYPES = [
  { type:'scout',   w:34, h:32, hp:20,  score:50,  speed:1,   color:'#ff3b5c', coins:5,  shootRate:100 },
  { type:'fighter', w:44, h:40, hp:60,  score:120, speed:0.7, color:'#a259ff', coins:15, shootRate:75  },
  { type:'heavy',   w:56, h:52, hp:120, score:250, speed:0.5, color:'#f5a623', coins:30, shootRate:55  },
];

function spawnEnemies() {
  if (boss) return;
  levelProgress++;
  if (levelProgress >= 1800 && !bossDefeated) { spawnBoss(); return; }

  const lvl = LEVELS[level];
  if (frameCount % lvl.spawnRate !== 0) return;

  const et = ENEMY_TYPES[Math.min(Math.floor(Math.random()*(level+1.5)), ENEMY_TYPES.length-1)];
  enemies.push({
    ...et, x:Math.random()*(W-et.w),
    y: -et.h - Math.random()*60,
    vy: et.speed * lvl.enemySpeed,
    vx: (Math.random()-0.5) * lvl.enemySpeed * 0.8,
    currentHp: et.hp, maxHp: et.hp,
    shootTimer: Math.floor(Math.random()*60),
    wobble: Math.random()*Math.PI*2,
    speechCooldown: Math.floor(Math.random()*200 + 100),
    enginePhase: Math.random()*Math.PI*2,
    hitFlash: 0,
  });
}

function updateEnemies() {
  enemies = enemies.filter(e => {
    e.y += e.vy; e.x += e.vx; e.wobble += 0.03; e.enginePhase += 0.18;
    e.x += Math.sin(e.wobble)*0.6;
    if (e.x < 0 || e.x > W-e.w) e.vx *= -1;
    if (e.hitFlash > 0) e.hitFlash--;

    e.shootTimer++;
    if (e.shootTimer >= e.shootRate + Math.random()*40) {
      const dx = player.x+player.w/2 - (e.x+e.w/2);
      const dy = player.y - (e.y+e.h);
      const len = Math.sqrt(dx*dx+dy*dy)||1;
      bossBullets.push({ x:e.x+e.w/2-3, y:e.y+e.h, w:6, h:11, vx:dx/len*3.5, vy:dy/len*3.5, type:'enemy', dmg:10, color:e.color });
      e.shootTimer = 0;
    }

    e.speechCooldown--;
    if (e.speechCooldown <= 0) {
      spawnSpeech(e.x+e.w/2, e.y, ENEMY_LINES[Math.floor(Math.random()*ENEMY_LINES.length)], e.color, 120);
      e.speechCooldown = 200 + Math.floor(Math.random()*300);
    }

    if (e.y > H+80) { lives=Math.max(0,lives-1); sfxHit(); checkDead(); return false; }
    return true;
  });
}

function drawEnemies() {
  enemies.forEach(e => {
    const cx=e.x+e.w/2, cy=e.y+e.h/2;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI);

    const flash = e.hitFlash > 0 ? e.hitFlash/8 : 0;
    ctx.globalAlpha = 0.85 + flash*0.15;

    if (e.type==='scout') drawScout(e, flash);
    else if (e.type==='fighter') drawFighter(e, flash);
    else drawHeavy(e, flash);

    // HP bar
    ctx.rotate(-Math.PI);
    const hp = e.currentHp/e.maxHp;
    ctx.fillStyle='#0a0f20'; ctx.fillRect(-e.w/2,-e.h/2-9,e.w,5);
    ctx.fillStyle=hp>0.5?'#00e87a':hp>0.25?'#f5a623':'#ff3b5c';
    ctx.fillRect(-e.w/2,-e.h/2-9,e.w*hp,5);
    if(flash>0){ctx.fillStyle=`rgba(255,255,255,${flash})`; ctx.fillRect(-e.w/2,-e.h/2-9,e.w,5);}
    ctx.restore();
  });
}

function drawScout(e, flash) {
  const c = flash>0?'#ffffff':e.color;
  // Engine flare
  const ef = 6+4*Math.sin(e.enginePhase);
  const eg = ctx.createRadialGradient(0,-e.h*0.35,0,0,-e.h*0.35,ef);
  eg.addColorStop(0,'#fff'); eg.addColorStop(0.5,e.color+'aa'); eg.addColorStop(1,'transparent');
  ctx.fillStyle=eg; ctx.beginPath(); ctx.ellipse(0,-e.h*0.35,ef*0.4,ef,0,0,Math.PI*2); ctx.fill();

  // Body
  ctx.shadowBlur=10; ctx.shadowColor=c;
  const bg = ctx.createLinearGradient(0,-e.h/2,0,e.h/2);
  bg.addColorStop(0, flash>0?'#fff':e.color+'ff');
  bg.addColorStop(1, flash>0?'#ffaaaa':e.color+'44');
  ctx.fillStyle=bg;
  ctx.beginPath();
  ctx.moveTo(0,-e.h/2);
  ctx.lineTo(-e.w*0.4,e.h*0.25);
  ctx.lineTo(-e.w*0.15,e.h*0.4);
  ctx.lineTo(e.w*0.15,e.h*0.4);
  ctx.lineTo(e.w*0.4,e.h*0.25);
  ctx.closePath(); ctx.fill();

  // Cockpit
  ctx.fillStyle=flash>0?'#fff':'#330011';
  ctx.shadowColor='#ff3b5c'; ctx.shadowBlur=8;
  ctx.beginPath(); ctx.ellipse(0,0,e.w*0.12,e.h*0.15,0,0,Math.PI*2); ctx.fill();
}

function drawFighter(e, flash) {
  const c=flash>0?'#fff':e.color;
  // Twin engine flares
  [-e.w*0.22, e.w*0.22].forEach(ex => {
    const ef=8+5*Math.sin(e.enginePhase);
    const eg=ctx.createRadialGradient(ex,-e.h*0.38,0,ex,-e.h*0.38,ef);
    eg.addColorStop(0,'#fff'); eg.addColorStop(0.4,e.color); eg.addColorStop(1,'transparent');
    ctx.fillStyle=eg; ctx.beginPath(); ctx.ellipse(ex,-e.h*0.38,ef*0.4,ef,0,0,Math.PI*2); ctx.fill();
  });

  ctx.shadowBlur=12; ctx.shadowColor=c;
  // Wings
  const wg=ctx.createLinearGradient(-e.w/2,0,e.w/2,0);
  wg.addColorStop(0,flash>0?'#ddaaff':'#600090');
  wg.addColorStop(0.5,flash>0?'#ffffff':'#a259ff');
  wg.addColorStop(1,flash>0?'#ddaaff':'#600090');
  ctx.fillStyle=wg;
  ctx.beginPath();
  ctx.moveTo(0,-e.h*0.4);
  ctx.lineTo(-e.w*0.5,e.h*0.3);
  ctx.lineTo(-e.w*0.12,e.h*0.2);
  ctx.lineTo(-e.w*0.1,e.h*0.45);
  ctx.lineTo(e.w*0.1,e.h*0.45);
  ctx.lineTo(e.w*0.12,e.h*0.2);
  ctx.lineTo(e.w*0.5,e.h*0.3);
  ctx.closePath(); ctx.fill();

  // Center body
  const bg=ctx.createLinearGradient(0,-e.h/2,0,e.h/2);
  bg.addColorStop(0,flash>0?'#fff':'#1a0030');
  bg.addColorStop(1,flash>0?'#eeddff':'#0a0018');
  ctx.fillStyle=bg;
  ctx.beginPath(); ctx.ellipse(0,0,e.w*0.17,e.h*0.46,0,0,Math.PI*2); ctx.fill();

  // Cockpit slit
  ctx.fillStyle=flash>0?'#ff88ff':'#ff00ff44';
  ctx.shadowColor='#ff00ff'; ctx.shadowBlur=10;
  ctx.beginPath(); ctx.ellipse(0,-e.h*0.05,e.w*0.07,e.h*0.12,0,0,Math.PI*2); ctx.fill();
}

function drawHeavy(e, flash) {
  // Triple engines
  [-e.w*0.3,0,e.w*0.3].forEach((ex,i) => {
    const ef=10+6*Math.sin(e.enginePhase+i);
    const eg=ctx.createRadialGradient(ex,-e.h*0.42,0,ex,-e.h*0.42,ef);
    eg.addColorStop(0,'#fff'); eg.addColorStop(0.3,e.color); eg.addColorStop(1,'transparent');
    ctx.fillStyle=eg; ctx.beginPath(); ctx.ellipse(ex,-e.h*0.42,ef*0.5,ef,0,0,Math.PI*2); ctx.fill();
  });

  ctx.shadowBlur=16; ctx.shadowColor=flash>0?'#fff':e.color;
  // Main hull
  const bg=ctx.createLinearGradient(-e.w/2,-e.h/2,e.w/2,e.h/2);
  bg.addColorStop(0,flash>0?'#fff8ee':'#3a1500');
  bg.addColorStop(0.5,flash>0?'#ffffff':'#f5a62355');
  bg.addColorStop(1,flash>0?'#ffe8cc':'#1a0800');
  ctx.fillStyle=bg;
  ctx.beginPath();
  ctx.moveTo(0,-e.h*0.5);
  ctx.bezierCurveTo(-e.w*0.15,-e.h*0.3,-e.w*0.5,-e.h*0.1,-e.w*0.5,e.h*0.2);
  ctx.lineTo(-e.w*0.35,e.h*0.5);
  ctx.lineTo(e.w*0.35,e.h*0.5);
  ctx.lineTo(e.w*0.5,e.h*0.2);
  ctx.bezierCurveTo(e.w*0.5,-e.h*0.1,e.w*0.15,-e.h*0.3,0,-e.h*0.5);
  ctx.closePath(); ctx.fill();

  // Armour plates
  ctx.strokeStyle=flash>0?'#ffffff':e.color+'88'; ctx.lineWidth=1.5;
  [[-e.w*0.3,0,e.w*0.3,0],[-e.w*0.4,e.h*0.2,e.w*0.4,e.h*0.2]].forEach(([x1,y1,x2,y2]) => {
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  });

  // Bridge / cockpit
  ctx.fillStyle=flash>0?'#ffffaa':'#1a1000';
  ctx.shadowColor=flash>0?'#ffff00':e.color; ctx.shadowBlur=8;
  ctx.beginPath(); ctx.ellipse(0,-e.h*0.2,e.w*0.2,e.h*0.15,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=flash>0?'#ffffff':e.color+'cc';
  ctx.beginPath(); ctx.ellipse(0,-e.h*0.2,e.w*0.1,e.h*0.07,0,0,Math.PI*2); ctx.fill();
}

// =============================================
//  BOSS
// =============================================
function spawnBoss() {
  const lvl = LEVELS[level];
  boss = { x:W/2-80, y:-180, w:160, h:130, hp:lvl.bossHP, maxHp:lvl.bossHP,
    vy:0.5, entered:false, moveAngle:0, shootTimer:0,
    color:lvl.color, phase:1, enginePhase:0, speechCooldown:60, hitFlash:0 };
  stopBGM(); startBossBGM();
  sfxBossRoar();
  showLevelBanner('⚠ BOSS APPROACHING ⚠');
  spawnSpeech(W/2, H*0.2, BOSS_LINES[0], lvl.color, 180);
}

function updateBoss() {
  if (!boss) return;
  boss.enginePhase += 0.12;
  if (boss.hitFlash>0) boss.hitFlash--;
  boss.y += boss.vy;
  if (boss.y >= 100) { boss.vy=0; boss.entered=true; }
  if (!boss.entered) return;

  boss.moveAngle += 0.012;
  boss.x += Math.sin(boss.moveAngle)*3;
  boss.x = Math.max(10, Math.min(W-boss.w-10, boss.x));

  const interval = boss.hp<boss.maxHp*0.5 ? 22:38;
  boss.shootTimer++;
  if (boss.shootTimer >= interval) { bossSalvo(); boss.shootTimer=0; }

  boss.speechCooldown--;
  if (boss.speechCooldown<=0) {
    spawnSpeech(boss.x+boss.w/2, boss.y, BOSS_LINES[Math.floor(Math.random()*BOSS_LINES.length)], boss.color, 160);
    boss.speechCooldown = 180 + Math.floor(Math.random()*200);
  }

  if (boss.hp<=0) {
    screenShake = 20;
    sfxExplosion(true);
    for(let i=0;i<5;i++) setTimeout(()=>{ if(boss) explode(boss.x+Math.random()*boss.w, boss.y+Math.random()*boss.h, 25, boss.color); },i*100);
    addScore(2000*(level+1)); coins+=300;
    setTimeout(()=>{ boss=null; bossDefeated=true; levelProgress=0; stopBossBGM(); startBGM(); sfxLevelUp(); advanceLevel(); },500);
    boss.hp=1; boss.entered=false;
  }
}

function bossSalvo() {
  const cx=boss.x+boss.w/2, cy=boss.y+boss.h;
  const phase2 = boss.hp < boss.maxHp*0.5;

  // Spread
  for(let i=-3;i<=3;i++) {
    bossBullets.push({x:cx,y:cy,w:8,h:14,vx:i*1.8,vy:4.5,type:'boss',dmg:18,color:boss.color});
  }
  // Aimed
  const dx=player.x+player.w/2-cx, dy=player.y-cy;
  const len=Math.sqrt(dx*dx+dy*dy)||1;
  bossBullets.push({x:cx,y:cy,w:10,h:18,vx:dx/len*6,vy:dy/len*6,type:'boss',dmg:25,color:'#fff'});

  // Phase 2: spiral
  if (phase2) {
    for(let a=0;a<8;a++) {
      const angle = a/8*Math.PI*2 + boss.moveAngle*3;
      bossBullets.push({x:cx,y:cy,w:7,h:7,vx:Math.cos(angle)*3,vy:Math.sin(angle)*3+1,type:'boss',dmg:15,color:boss.color+'cc'});
    }
  }
}

function drawBoss() {
  if (!boss) return;
  const { x:bx, y:by, w:bw, h:bh, color:bc } = boss;
  const cx=bx+bw/2, cy=by+bh/2;
  const flash=boss.hitFlash>0?boss.hitFlash/8:0;
  const ep=boss.enginePhase;

  ctx.save(); ctx.translate(cx, cy);

  // Big engine flares (pointing up = coming toward player)
  [-bw*0.35,-bw*0.12,bw*0.12,bw*0.35].forEach((ex,i)=>{
    const ef=18+10*Math.sin(ep+i*0.7);
    const eg=ctx.createRadialGradient(ex,-bh*0.44,0,ex,-bh*0.44,ef);
    eg.addColorStop(0,'#fff'); eg.addColorStop(0.3,bc); eg.addColorStop(1,'transparent');
    ctx.fillStyle=eg; ctx.beginPath(); ctx.ellipse(ex,-bh*0.44,ef*0.45,ef,0,0,Math.PI*2); ctx.fill();
  });

  ctx.shadowBlur=20; ctx.shadowColor=flash>0?'#ffffff':bc;

  // Outer hull
  const hull=ctx.createRadialGradient(0,0,bw*0.1,0,0,bw*0.55);
  hull.addColorStop(0,flash>0?'#ffffff':'#1a0a2a');
  hull.addColorStop(0.6,flash>0?'#ffaaff':bc+'22');
  hull.addColorStop(1,'transparent');
  ctx.fillStyle=hull;
  ctx.beginPath(); ctx.ellipse(0,0,bw*0.5,bh*0.5,0,0,Math.PI*2); ctx.fill();

  // Armour ring
  ctx.strokeStyle=flash>0?'#fff':bc; ctx.lineWidth=4;
  ctx.beginPath(); ctx.ellipse(0,0,bw*0.5,bh*0.5,0,0,Math.PI*2); ctx.stroke();
  // Inner ring
  ctx.lineWidth=2; ctx.globalAlpha=0.5;
  ctx.beginPath(); ctx.ellipse(0,0,bw*0.35,bh*0.35,0,0,Math.PI*2); ctx.stroke();
  ctx.globalAlpha=1;

  // Side wings
  ctx.fillStyle=flash>0?'#ddccff':'#0d0020';
  [[-1,1]].forEach(([l])=>{
    ctx.beginPath();
    ctx.moveTo(bw*l*0.5, -bh*0.15);
    ctx.lineTo(bw*l*0.85, -bh*0.05);
    ctx.lineTo(bw*l*0.8,  bh*0.25);
    ctx.lineTo(bw*l*0.5,  bh*0.2);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=flash>0?'#fff':bc; ctx.lineWidth=2; ctx.stroke();
    // mirror
    ctx.beginPath();
    ctx.moveTo(-bw*l*0.5, -bh*0.15);
    ctx.lineTo(-bw*l*0.85, -bh*0.05);
    ctx.lineTo(-bw*l*0.8,  bh*0.25);
    ctx.lineTo(-bw*l*0.5,  bh*0.2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  });

  // Core reactor
  const coreSize=bw*0.18+bw*0.04*Math.sin(ep*2);
  const core=ctx.createRadialGradient(0,0,2,0,0,coreSize);
  core.addColorStop(0,flash>0?'#ffffff':'#ffffff');
  core.addColorStop(0.3,flash>0?'#ffaaff':bc);
  core.addColorStop(1,'transparent');
  ctx.fillStyle=core;
  ctx.shadowBlur=30; ctx.shadowColor=flash>0?'#fff':bc;
  ctx.beginPath(); ctx.arc(0,0,coreSize,0,Math.PI*2); ctx.fill();

  // Cannon pods
  [-bw*0.32, bw*0.32].forEach(cx2=>{
    ctx.fillStyle=flash>0?'#eeaaff':'#1a0830';
    ctx.shadowBlur=8; ctx.shadowColor=bc;
    ctx.beginPath(); ctx.ellipse(cx2,bh*0.2,bw*0.07,bh*0.22,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=flash>0?'#fff':bc; ctx.lineWidth=1.5; ctx.stroke();
    // Cannon tips glow
    const cg=ctx.createRadialGradient(cx2,bh*0.4,0,cx2,bh*0.4,bw*0.05);
    cg.addColorStop(0,bc); cg.addColorStop(1,'transparent');
    ctx.fillStyle=cg; ctx.globalAlpha=0.5+0.5*Math.sin(ep*4);
    ctx.beginPath(); ctx.arc(cx2,bh*0.4,bw*0.05,0,Math.PI*2); ctx.fill();
    ctx.globalAlpha=1;
  });

  // HP bar
  const hp=boss.hp/boss.maxHp;
  ctx.fillStyle='#0a0012'; ctx.fillRect(-bw*0.5,bh*0.58,bw,12);
  const hpColor=hp>0.5?'#00e87a':hp>0.25?'#f5a623':'#ff3b5c';
  ctx.fillStyle=hpColor; ctx.shadowBlur=6; ctx.shadowColor=hpColor;
  ctx.fillRect(-bw*0.5,bh*0.58,bw*hp,12);
  ctx.fillStyle='#ffffff88'; ctx.font='bold 9px Orbitron,monospace';
  ctx.textAlign='center'; ctx.shadowBlur=0;
  ctx.fillText(`BOSS  ${Math.ceil(boss.hp)} / ${boss.maxHp}`, 0, bh*0.58+10);

  ctx.restore();
}

// =============================================
//  BOSS BULLETS
// =============================================
function updateBossBullets() {
  bossBullets=bossBullets.filter(b=>{
    b.x+=b.vx; b.y+=b.vy;
    return b.y<H+30&&b.y>-30&&b.x>-30&&b.x<W+30;
  });
}
function drawBossBullets() {
  bossBullets.forEach(b=>{
    ctx.save();
    ctx.shadowBlur=14; ctx.shadowColor=b.color;
    const bg=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,b.w*0.8);
    bg.addColorStop(0,'#ffffff');
    bg.addColorStop(0.4,b.color);
    bg.addColorStop(1,'transparent');
    ctx.fillStyle=bg;
    ctx.beginPath(); ctx.ellipse(b.x,b.y,b.w*0.7,b.h*0.6,Math.atan2(b.vy,b.vx)+Math.PI/2,0,Math.PI*2); ctx.fill();
    ctx.restore();
  });
}

// =============================================
//  POWER-UPS
// =============================================
const POWERUP_TYPES=[
  {kind:'health',color:'#00e87a',symbol:'❤',label:'+HEALTH'},
  {kind:'shield',color:'#00c8ff',symbol:'🛡',label:'SHIELD ON'},
  {kind:'multi', color:'#f5a623',symbol:'⚡',label:'x2 MULT!'},
  {kind:'coins', color:'#f5a623',symbol:'🪙',label:'+50 COINS'},
];

function spawnPowerUp(x,y){
  if(Math.random()>0.28)return;
  const t=POWERUP_TYPES[Math.floor(Math.random()*POWERUP_TYPES.length)];
  powerUps.push({x,y,r:16,vy:1.4,...t,wobble:0,life:360,maxLife:360,spin:0});
}

function updatePowerUps(){
  powerUps=powerUps.filter(p=>{
    p.y+=p.vy; p.wobble+=0.05; p.spin+=0.04; p.life--;
    const {x:px,y:py,w:pw,h:ph}=player;
    if(p.x+p.r>px&&p.x-p.r<px+pw&&p.y+p.r>py&&p.y-p.r<py+ph){
      collectPowerUp(p); return false;
    }
    return p.y<H+30&&p.life>0;
  });
}

function collectPowerUp(p){
  sfxPowerUp(p.kind);
  if(p.kind==='health') lives=Math.min(6,lives+1);
  if(p.kind==='shield'){player.shield=true; setTimeout(()=>player.shield=false,9000);}
  if(p.kind==='multi'){multiplier=Math.min(10,multiplier*2); setTimeout(()=>multiplier=1,12000);}
  if(p.kind==='coins') coins+=50;
  floatText(p.x,p.y,p.label,p.color);
  explode(p.x,p.y,12,p.color);
}

function drawPowerUps(){
  powerUps.forEach(p=>{
    const a=p.life<60?p.life/60:1;
    ctx.save(); ctx.globalAlpha=a;
    ctx.translate(p.x, p.y+Math.sin(p.wobble)*5);
    ctx.rotate(p.spin);
    ctx.shadowBlur=22; ctx.shadowColor=p.color;
    // Outer ring
    ctx.strokeStyle=p.color; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(0,0,p.r,0,Math.PI*2); ctx.stroke();
    // Inner glow
    const ig=ctx.createRadialGradient(0,0,2,0,0,p.r*0.8);
    ig.addColorStop(0,p.color+'44'); ig.addColorStop(1,'transparent');
    ctx.fillStyle=ig; ctx.beginPath(); ctx.arc(0,0,p.r,0,Math.PI*2); ctx.fill();
    // Symbol
    ctx.font=`${p.r*1.1}px Arial`; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.shadowBlur=0; ctx.fillText(p.symbol,0,1);
    ctx.restore();
  });
}

// =============================================
//  PARTICLES
// =============================================
const floatingTexts=[];

function explode(x,y,n,color){
  screenShake=Math.max(screenShake,n>15?8:4);
  for(let i=0;i<n;i++){
    const angle=Math.random()*Math.PI*2;
    const spd=Math.random()*5+1;
    particles.push({
      x,y,vx:Math.cos(angle)*spd,vy:Math.sin(angle)*spd,
      r:Math.random()*3.5+0.8,life:1,
      decay:0.018+Math.random()*0.025,color,
      isRing: Math.random()<0.2
    });
  }
  if(n>15) sfxExplosion(true);
  else sfxExplosion(false);
}

function floatText(x,y,text,color){
  floatingTexts.push({x,y,text,color,life:1,vy:-1.2});
}

function updateParticles(){
  particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=0.07;p.vx*=0.97;p.life-=p.decay;});
  particles=particles.filter(p=>p.life>0);
  floatingTexts.forEach(t=>{t.y+=t.vy;t.life-=0.018;});
  floatingTexts.splice(0,floatingTexts.filter(t=>t.life<=0).length);
}

function drawParticles(){
  particles.forEach(p=>{
    ctx.save(); ctx.globalAlpha=p.life;
    ctx.shadowBlur=8; ctx.shadowColor=p.color;
    ctx.fillStyle=p.color;
    if(p.isRing){
      ctx.strokeStyle=p.color; ctx.lineWidth=1.5; ctx.globalAlpha=p.life*0.6;
      ctx.beginPath(); ctx.arc(p.x,p.y,p.r*(2-p.life)*3,0,Math.PI*2); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(p.x,p.y,p.r*p.life,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  });
  floatingTexts.forEach(t=>{
    ctx.save(); ctx.globalAlpha=t.life;
    ctx.font='700 13px Orbitron,sans-serif'; ctx.textAlign='center';
    ctx.fillStyle=t.color; ctx.shadowBlur=8; ctx.shadowColor=t.color;
    ctx.fillText(t.text,t.x,t.y); ctx.restore();
  });
}

// =============================================
//  COLLISION
// =============================================
function rectsOverlap(a,b){
  return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
}

function checkCollisions(){
  bullets=bullets.filter(b=>{
    if(b.type!=='player')return true;
    let hit=false;
    enemies=enemies.filter(e=>{
      if(rectsOverlap(b,e)){
        e.currentHp-=b.dmg; e.hitFlash=8;
        sfxHit();
        explode(b.x+b.w/2,b.y,4,e.color);
        if(e.currentHp<=0){
          addScore(e.score); coins+=e.coins;
          spawnPowerUp(e.x+e.w/2,e.y+e.h/2);
          explode(e.x+e.w/2,e.y+e.h/2,20,e.color);
          return false;
        }
        hit=true; return true;
      }
      return true;
    });
    if(!hit&&boss&&boss.entered){
      if(rectsOverlap(b,boss)){
        boss.hp-=b.dmg; boss.hitFlash=8; hit=true;
        sfxHit();
        explode(b.x,b.y,5,boss.color);
        screenShake=Math.max(screenShake,2);
      }
    }
    return !hit;
  });

  if(player.invincible<=0){
    bossBullets=bossBullets.filter(b=>{
      if(rectsOverlap(b,player)){
        if(player.shield){player.shield=false; sfxHit(); return false;}
        lives--; player.invincible=100;
        screenShake=12;
        sfxExplosion(false);
        explode(player.x+player.w/2,player.y+player.h/2,16,'#ff3b5c');
        floatText(player.x+player.w/2,player.y-10,'💥 HIT!','#ff3b5c');
        checkDead(); return false;
      }
      return true;
    });
    enemies.forEach(e=>{
      if(player.invincible<=0&&rectsOverlap(player,e)){
        lives--; player.invincible=100; screenShake=12;
        sfxExplosion(false);
        explode(player.x+player.w/2,player.y,14,'#ff3b5c');
        floatText(player.x+player.w/2,player.y,'💥 COLLISION!','#ff3b5c');
        checkDead();
      }
    });
  }
}

// =============================================
//  SCORING / STATE
// =============================================
function addScore(pts){
  const earned=pts*multiplier;
  score+=earned;
  if(score>highScore)highScore=score;
  floatText(player.x+player.w/2,player.y-12,'+'+earned.toLocaleString(),'#00c8ff');
}

function checkDead(){ if(lives<=0) gameOver(); }

function gameOver(){
  gameRunning=false;
  stopBGM(); stopBossBGM();
  sfxGameOver();
  totalCoins+=coins;
  localStorage.setItem('ss_hi',highScore);
  localStorage.setItem('ss_coins',totalCoins);
  document.getElementById('go-score').textContent=score.toLocaleString();
  document.getElementById('go-hi').textContent=highScore.toLocaleString();
  document.getElementById('go-coins').textContent=coins;
  document.getElementById('go-level').textContent=`${level+1} – ${LEVELS[level].name}`;
  showScreen('game-over-screen');
}

function advanceLevel(){
  if(level>=LEVELS.length-1){ floatText(W/2,H/2,'🏆 YOU WIN THE GALAXY!','#f5a623'); return; }
  level=Math.min(level+1,LEVELS.length-1);
  bossDefeated=false; levelProgress=0; enemies=[];
  updatePortalsUI();
  showLevelBanner(`LEVEL ${level+1} – ${LEVELS[level].name}`);
}

// =============================================
//  PORTAL SPECIAL
// =============================================
function triggerPortal(){
  sfxPortal();
  floatText(W/2,H/2-30,'⚡ PORTAL ACTIVATED!','#a259ff');
  enemies.forEach(e=>{addScore(e.score);explode(e.x+e.w/2,e.y+e.h/2,18,'#a259ff');});
  enemies=[];
  if(boss){boss.hp=Math.max(1,boss.hp-boss.maxHp*0.3); floatText(boss.x+boss.w/2,boss.y,'PORTAL HIT -30%','#a259ff');}
  screenShake=15;
  // Flash overlay
  ctx.fillStyle='rgba(162,89,255,0.3)';
  ctx.fillRect(0,0,W,H);
}

// =============================================
//  WEAPON UPGRADE
// =============================================
function upgradeWeapon(){
  const next=weaponLevel+1;
  if(next>=WEAPONS.length)return;
  const cost=WEAPONS[next].cost;
  if(coins>=cost){
    coins-=cost; weaponLevel=next;
    sfxUpgrade();
    updateWeaponUI();
    floatText(player.x+player.w/2,player.y-20,'⬆ WEAPON UPGRADED!','#00e87a');
    explode(player.x+player.w/2,player.y,25,'#1a6fff');
  } else {
    floatText(player.x+player.w/2,player.y,'NOT ENOUGH COINS','#ff3b5c');
  }
}

function updateWeaponUI(){
  const w=WEAPONS[weaponLevel],next=WEAPONS[weaponLevel+1];
  document.getElementById('weapon-display').textContent=w.name;
  document.getElementById('wu-name').textContent=w.name;
  document.getElementById('wu-level').textContent=`Lvl ${weaponLevel+1}`;
  document.getElementById('wu-desc').textContent=w.desc;
  document.getElementById('bar-dmg').style.width=w.dmgPct+'%';
  document.getElementById('bar-rate').style.width=w.ratePct+'%';
  document.getElementById('bar-spread').style.width=w.spPct+'%';
  const btn=document.getElementById('upgrade-btn');
  if(next){document.getElementById('upgrade-cost').textContent=next.cost; btn.disabled=false;}
  else{document.getElementById('upgrade-cost').textContent='MAX'; btn.disabled=true;}
}

// =============================================
//  HUD
// =============================================
function updateHUD(){
  document.getElementById('score-display').textContent=score.toLocaleString();
  document.getElementById('hi-score-display').textContent=highScore.toLocaleString();
  document.getElementById('lives-display').textContent='❤️ '.repeat(Math.max(0,lives)).trim()||'💀';
  document.getElementById('mult-display').textContent=`x${multiplier}`;
  document.getElementById('coins-display').textContent=`🪙 ${coins}`;
  document.getElementById('level-display').textContent=`${level+1} – ${LEVELS[level].name}`;
  document.getElementById('charge-bar').style.width=charge+'%';
  document.getElementById('charge-text').textContent=`${Math.floor(charge)} / 100`;
  document.getElementById('power-bar').style.width=power+'%';
}

function updatePortalsUI(){
  const list=document.getElementById('portals-list');
  list.innerHTML='';
  PORTALS.forEach((p,i)=>{
    const div=document.createElement('div');
    const done=i<level, active=i===level;
    div.className='portal-item '+(done?'completed':active?'active':'');
    div.innerHTML=`<div class="portal-dot ${done?'green':active?'gold':'blue'}"></div>
      <span class="portal-name">${i+1}. ${p.name}</span>
      <span class="portal-status ${done?'status-done':active?'status-active':'status-locked'}">
        ${done?'✓':active?'ACTIVE':'🔒'}</span>`;
    list.appendChild(div);
  });
}

// =============================================
//  LEVEL BANNER
// =============================================
function showLevelBanner(text){
  const b=document.getElementById('level-banner');
  b.textContent=text; b.classList.remove('hidden');
  setTimeout(()=>b.classList.add('hidden'),2800);
}

// =============================================
//  PAUSE / QUIT
// =============================================
function togglePause(){
  if(!gameRunning)return;
  paused=!paused;
  if(paused){stopBGM();stopBossBGM();}
  else { if(boss) startBossBGM(); else startBGM(); }
  document.getElementById('pause-overlay').classList.toggle('hidden',!paused);
}

function quitToMenu(){
  gameRunning=false; paused=false;
  stopBGM(); stopBossBGM();
  if(animId)cancelAnimationFrame(animId);
  totalCoins+=coins;
  localStorage.setItem('ss_hi',highScore);
  localStorage.setItem('ss_coins',totalCoins);
  document.getElementById('menu-high-score').textContent=highScore;
  document.getElementById('menu-coins').textContent=totalCoins;
  document.getElementById('pause-overlay').classList.add('hidden');
  showScreen('main-menu');
}

// =============================================
//  SCREEN
// =============================================
function showScreen(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.getElementById('pause-btn').style.display=id==='game-screen'?'block':'none';
}
