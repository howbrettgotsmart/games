/*
  Ozone Defender
  --------------
  A simple Canvas arcade game for high school chemistry / environmental science.

  Teacher-friendly tuning:
  Change the CONFIG values below to make the game easier, harder, faster, or slower.
*/

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const CONFIG = {
  gameSeconds: 90,
  ozoneStart: 100,
  ozoneCount: 24,
  cfcSpawnEvery: 1.35,
  uvSpawnEvery: 0.95,
  playerSpeed: 420,
  bulletSpeed: 620,
  cfcSpeedMin: 28,
  cfcSpeedMax: 54,
  uvSpeed: 230,
  chlorineSpeed: 82,
  ozoneDamage: 5,
  scorePerCfc: 100,
  maxChlorineAtoms: 14
};

const COLORS = {
  skyTop: "#07111f",
  skyBottom: "#102a3d",
  earth: "#1f9c5b",
  ozone: "#63f2ff",
  ozoneCore: "#75ff8f",
  cyan: "#63f2ff",
  green: "#75ff8f",
  yellow: "#ffe066",
  cfc: "#d5c7ff",
  uv: "#ffe066",
  chlorine: "#ff4d6d",
  bullet: "#ffffff",
  text: "#f4fbff",
  muted: "#a9c1d9",
  panel: "rgba(5, 13, 25, 0.82)"
};

const EDUCATION_MESSAGES = [
  { time: 2, text: "CFCs are stable and rise into the stratosphere" },
  { time: 11, text: "UV breaks CFCs apart" },
  { time: 20, text: "Chlorine destroys ozone" },
  { time: 31, text: "One chlorine atom can destroy many ozone molecules" },
  { time: 46, text: "Less ozone = more harmful UV reaching Earth" }
];

const GAME_STATE = {
  TITLE: "title",
  PLAYING: "playing",
  GAME_OVER: "gameOver",
  WIN: "win",
  LEARNED: "learned"
};

let state = GAME_STATE.TITLE;
let keys = {};
let pointer = { x: canvas.width / 2, y: canvas.height - 68, active: false };
let lastTime = 0;
let cfcTimer = 0;
let uvTimer = 0;
let elapsed = 0;
let score = 0;
let ozoneHealth = CONFIG.ozoneStart;
let messageIndex = 0;
let activeMessage = "";
let messageTimer = 0;
let shakeTimer = 0;
let stats;

let player;
let bullets;
let cfcs;
let uvRays;
let chlorines;
let ozones;
let particles;
let stars;

function resetGame() {
  state = GAME_STATE.PLAYING;
  elapsed = 0;
  score = 0;
  ozoneHealth = CONFIG.ozoneStart;
  cfcTimer = 0;
  uvTimer = 0;
  messageIndex = 0;
  activeMessage = "";
  messageTimer = 0;
  shakeTimer = 0;
  stats = {
    cfcsStopped: 0,
    chlorineReleased: 0,
    ozoneDestroyedByChlorine: 0,
    maxOzoneDestroyedByOneChlorine: 0
  };

  player = {
    x: canvas.width / 2,
    y: canvas.height - 58,
    width: 54,
    height: 24,
    cooldown: 0
  };

  bullets = [];
  cfcs = [];
  uvRays = [];
  chlorines = [];
  particles = [];
  ozones = createOzoneLayer();
}

function createStars() {
  stars = [];
  for (let i = 0; i < 70; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * (canvas.height - 110),
      size: Math.random() > 0.82 ? 2 : 1,
      twinkle: Math.random() * Math.PI * 2
    });
  }
}

function createOzoneLayer() {
  const ozone = [];
  const rows = 6;
  const cols = 4;
  const gapX = canvas.width / (cols + 1);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      ozone.push({
        x: gapX * (col + 1) + (row % 2 ? 10 : -10),
        y: 190 + row * 42,
        radius: 15,
        alive: true,
        wobble: Math.random() * Math.PI * 2
      });
    }
  }

  return ozone;
}

function startTitle() {
  state = GAME_STATE.TITLE;
  createStars();
  resetGame();
  state = GAME_STATE.TITLE;
}

function random(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function spawnCfc() {
  cfcs.push({
    x: random(60, canvas.width - 60),
    y: canvas.height + 28,
    radius: 18,
    speed: random(CONFIG.cfcSpeedMin, CONFIG.cfcSpeedMax),
    drift: random(-22, 22),
    phase: Math.random() * Math.PI * 2
  });
}

function spawnUvRay() {
  uvRays.push({
    x: random(28, canvas.width - 28),
    y: -30,
    width: 8,
    height: 42,
    speed: CONFIG.uvSpeed
  });
}

function spawnChlorine(x, y) {
  if (chlorines.length >= CONFIG.maxChlorineAtoms) {
    return;
  }

  const angle = random(0, Math.PI * 2);
  chlorines.push({
    x,
    y,
    radius: 15,
    vx: Math.cos(angle) * CONFIG.chlorineSpeed,
    vy: Math.sin(angle) * CONFIG.chlorineSpeed,
    turnTimer: random(0.3, 0.9),
    hits: 0
  });

  stats.chlorineReleased++;
  showMessage("UV breaks CFCs apart: chlorine atoms are released!");
}

function shoot() {
  if (state === GAME_STATE.TITLE) {
    resetGame();
    return;
  }

  if (state === GAME_STATE.GAME_OVER || state === GAME_STATE.WIN) {
    state = GAME_STATE.LEARNED;
    return;
  }

  if (state === GAME_STATE.LEARNED) {
    startTitle();
    return;
  }

  if (state !== GAME_STATE.PLAYING || player.cooldown > 0) {
    return;
  }

  bullets.push({
    x: player.x,
    y: player.y - 24,
    radius: 5,
    vy: -CONFIG.bulletSpeed
  });
  player.cooldown = 0.18;
}

function showMessage(text) {
  activeMessage = text;
  messageTimer = 4.2;
}

function createBurst(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = random(0, Math.PI * 2);
    const speed = random(38, 150);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: random(0.35, 0.8),
      maxLife: 0.8,
      color,
      size: random(2, 5)
    });
  }
}

function update(delta) {
  if (state !== GAME_STATE.PLAYING) {
    return;
  }

  elapsed += delta;
  cfcTimer -= delta;
  uvTimer -= delta;
  player.cooldown = Math.max(0, player.cooldown - delta);
  messageTimer = Math.max(0, messageTimer - delta);
  shakeTimer = Math.max(0, shakeTimer - delta);

  if (messageIndex < EDUCATION_MESSAGES.length && elapsed >= EDUCATION_MESSAGES[messageIndex].time) {
    showMessage(EDUCATION_MESSAGES[messageIndex].text);
    messageIndex++;
  }

  if (cfcTimer <= 0) {
    spawnCfc();
    cfcTimer = CONFIG.cfcSpawnEvery * random(0.72, 1.15);
  }

  if (uvTimer <= 0) {
    spawnUvRay();
    uvTimer = CONFIG.uvSpawnEvery * random(0.65, 1.25);
  }

  updatePlayer(delta);
  updateObjects(delta);
  handleCollisions();

  if (ozoneHealth <= 0) {
    ozoneHealth = 0;
    state = GAME_STATE.GAME_OVER;
  }

  if (elapsed >= CONFIG.gameSeconds) {
    state = GAME_STATE.WIN;
  }
}

function updatePlayer(delta) {
  let move = 0;
  if (keys.ArrowLeft || keys.a) move -= 1;
  if (keys.ArrowRight || keys.d) move += 1;

  if (pointer.active) {
    player.x += (pointer.x - player.x) * Math.min(1, delta * 10);
  } else {
    player.x += move * CONFIG.playerSpeed * delta;
  }

  player.x = clamp(player.x, 36, canvas.width - 36);
}

function updateObjects(delta) {
  for (const star of stars) {
    star.twinkle += delta * 2;
  }

  for (const ozone of ozones) {
    ozone.wobble += delta;
  }

  for (const bullet of bullets) {
    bullet.y += bullet.vy * delta;
  }
  bullets = bullets.filter((bullet) => bullet.y > -20);

  for (const cfc of cfcs) {
    cfc.phase += delta * 2;
    cfc.y -= cfc.speed * delta;
    cfc.x += (Math.sin(cfc.phase) * 10 + cfc.drift) * delta;
  }
  cfcs = cfcs.filter((cfc) => cfc.y > -45);

  for (const uv of uvRays) {
    uv.y += uv.speed * delta;
  }
  uvRays = uvRays.filter((uv) => uv.y < canvas.height + 50);

  for (const chlorine of chlorines) {
    chlorine.turnTimer -= delta;
    if (chlorine.turnTimer <= 0) {
      const angle = Math.atan2(chlorine.vy, chlorine.vx) + random(-1.0, 1.0);
      chlorine.vx = Math.cos(angle) * CONFIG.chlorineSpeed;
      chlorine.vy = Math.sin(angle) * CONFIG.chlorineSpeed;
      chlorine.turnTimer = random(0.28, 0.9);
    }

    chlorine.x += chlorine.vx * delta;
    chlorine.y += chlorine.vy * delta;

    if (chlorine.x < 20 || chlorine.x > canvas.width - 20) chlorine.vx *= -1;
    if (chlorine.y < 82 || chlorine.y > canvas.height - 120) chlorine.vy *= -1;
    chlorine.x = clamp(chlorine.x, 20, canvas.width - 20);
    chlorine.y = clamp(chlorine.y, 82, canvas.height - 120);
  }

  for (const particle of particles) {
    particle.life -= delta;
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.vy += 80 * delta;
  }
  particles = particles.filter((particle) => particle.life > 0);
}

function handleCollisions() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    for (let j = cfcs.length - 1; j >= 0; j--) {
      if (distance(bullets[i], cfcs[j]) < bullets[i].radius + cfcs[j].radius) {
        createBurst(cfcs[j].x, cfcs[j].y, COLORS.cfc, 14);
        bullets.splice(i, 1);
        cfcs.splice(j, 1);
        score += CONFIG.scorePerCfc;
        stats.cfcsStopped++;
        showMessage("Nice! You stopped a CFC before UV could split it.");
        break;
      }
    }
  }

  for (let i = uvRays.length - 1; i >= 0; i--) {
    for (let j = cfcs.length - 1; j >= 0; j--) {
      const uvPoint = { x: uvRays[i].x, y: uvRays[i].y + uvRays[i].height / 2 };
      if (distance(uvPoint, cfcs[j]) < cfcs[j].radius + 8) {
        createBurst(cfcs[j].x, cfcs[j].y, COLORS.uv, 18);
        spawnChlorine(cfcs[j].x, cfcs[j].y);
        uvRays.splice(i, 1);
        cfcs.splice(j, 1);
        break;
      }
    }
  }

  for (const chlorine of chlorines) {
    for (const ozone of ozones) {
      if (ozone.alive && distance(chlorine, ozone) < chlorine.radius + ozone.radius) {
        ozone.alive = false;
        chlorine.hits++;
        stats.ozoneDestroyedByChlorine++;
        stats.maxOzoneDestroyedByOneChlorine = Math.max(stats.maxOzoneDestroyedByOneChlorine, chlorine.hits);
        ozoneHealth -= CONFIG.ozoneDamage;
        shakeTimer = 0.16;
        createBurst(ozone.x, ozone.y, COLORS.ozone, 18);
        showMessage(chlorine.hits > 1
          ? "Catalytic cycle: the same chlorine keeps destroying O₃!"
          : "Chlorine destroys ozone, but the chlorine atom remains.");
        break;
      }
    }
  }
}

function draw() {
  ctx.save();
  if (state === GAME_STATE.PLAYING && shakeTimer > 0) {
    const pulse = Math.sin(shakeTimer * 95);
    ctx.translate(pulse * 3, Math.cos(shakeTimer * 80) * 2);
  }

  drawBackground();
  drawAtmosphereLabels();
  drawOzone();
  drawCfcs();
  drawUvRays();
  drawChlorine();
  drawBullets();
  drawPlayer();
  drawParticles();
  drawHud();
  drawMessage();

  if (state === GAME_STATE.TITLE) drawTitleScreen();
  if (state === GAME_STATE.GAME_OVER) drawEndScreen("OZONE DEPLETED", "More UV now reaches Earth. Press click or space to review.");
  if (state === GAME_STATE.WIN) drawEndScreen("YOU PROTECTED THE OZONE!", "You survived 90 seconds. Press click or space to review.");
  if (state === GAME_STATE.LEARNED) drawLearnedScreen();

  ctx.restore();
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, COLORS.skyTop);
  gradient.addColorStop(0.72, COLORS.skyBottom);
  gradient.addColorStop(1, "#0b2d25");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const star of stars) {
    const glow = 0.4 + Math.sin(star.twinkle) * 0.35;
    ctx.fillStyle = `rgba(244, 251, 255, ${glow})`;
    ctx.fillRect(Math.round(star.x), Math.round(star.y), star.size, star.size);
  }

  ctx.fillStyle = COLORS.earth;
  ctx.fillRect(0, canvas.height - 64, canvas.width, 64);
  ctx.fillStyle = "#164f3d";
  for (let x = -20; x < canvas.width; x += 54) {
    ctx.beginPath();
    ctx.arc(x, canvas.height - 50, 42, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAtmosphereLabels() {
  drawPixelText("STRATOSPHERE", 18, 78, 13, COLORS.muted, "left");
  drawDashedLine(0, 112, canvas.width, 112, "rgba(99, 242, 255, 0.18)");
  drawPixelText("OZONE", canvas.width - 18, 174, 13, COLORS.ozone, "right");
  drawDashedLine(0, 462, canvas.width, 462, "rgba(117, 255, 143, 0.16)");
  drawPixelText("EARTH", 18, canvas.height - 24, 15, "#d6ffe2", "left");
}

function drawDashedLine(x1, y1, x2, y2, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.setLineDash([8, 10]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawOzone() {
  for (const ozone of ozones) {
    if (!ozone.alive) continue;

    const y = ozone.y + Math.sin(ozone.wobble * 2) * 3;
    ctx.fillStyle = COLORS.ozone;
    ctx.beginPath();
    ctx.arc(ozone.x, y, ozone.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.ozoneCore;
    ctx.beginPath();
    ctx.arc(ozone.x - 6, y - 4, 5, 0, Math.PI * 2);
    ctx.arc(ozone.x + 6, y - 4, 5, 0, Math.PI * 2);
    ctx.arc(ozone.x, y + 6, 5, 0, Math.PI * 2);
    ctx.fill();

    drawPixelText("O₃", ozone.x, y + 5, 14, "#052238", "center");
  }
}

function drawCfcs() {
  for (const cfc of cfcs) {
    ctx.fillStyle = COLORS.cfc;
    ctx.beginPath();
    ctx.arc(cfc.x, cfc.y, cfc.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#f4fbff";
    ctx.lineWidth = 3;
    ctx.stroke();

    drawPixelText("CFC", cfc.x, cfc.y + 5, 13, "#21153b", "center");
    drawPixelText("↑", cfc.x, cfc.y + 35, 18, COLORS.muted, "center");
  }
}

function drawUvRays() {
  for (const uv of uvRays) {
    ctx.fillStyle = COLORS.uv;
    ctx.beginPath();
    ctx.moveTo(uv.x, uv.y);
    ctx.lineTo(uv.x + uv.width, uv.y + uv.height * 0.55);
    ctx.lineTo(uv.x + 1, uv.y + uv.height * 0.55);
    ctx.lineTo(uv.x + 10, uv.y + uv.height);
    ctx.lineTo(uv.x - uv.width, uv.y + uv.height * 0.45);
    ctx.lineTo(uv.x - 1, uv.y + uv.height * 0.45);
    ctx.closePath();
    ctx.fill();
    drawPixelText("UV", uv.x + 20, uv.y + 26, 12, COLORS.uv, "left");
  }
}

function drawChlorine() {
  for (const chlorine of chlorines) {
    ctx.fillStyle = COLORS.chlorine;
    ctx.beginPath();
    ctx.arc(chlorine.x, chlorine.y, chlorine.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ffd6df";
    ctx.lineWidth = 2;
    ctx.stroke();
    drawPixelText("Cl", chlorine.x, chlorine.y + 5, 15, "#23030a", "center");

    if (chlorine.hits > 0) {
      drawPixelText(`x${chlorine.hits}`, chlorine.x + 20, chlorine.y - 16, 12, COLORS.chlorine, "left");
    }
  }
}

function drawBullets() {
  ctx.fillStyle = COLORS.bullet;
  for (const bullet of bullets) {
    ctx.fillRect(bullet.x - 3, bullet.y - 8, 6, 16);
  }
}

function drawPlayer() {
  ctx.fillStyle = COLORS.green;
  ctx.fillRect(player.x - player.width / 2, player.y, player.width, player.height);
  ctx.fillStyle = COLORS.cyan;
  ctx.fillRect(player.x - 10, player.y - 16, 20, 18);
  ctx.fillStyle = COLORS.yellow;
  ctx.fillRect(player.x - 4, player.y - 28, 8, 16);
}

function drawParticles() {
  for (const particle of particles) {
    const alpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
    ctx.globalAlpha = 1;
  }
}

function drawHud() {
  drawPanel(10, 12, canvas.width - 20, 56);
  drawPixelText(`SCORE ${score}`, 24, 32, 13, COLORS.text, "left");
  drawPixelText(`TIME ${Math.max(0, Math.ceil(CONFIG.gameSeconds - elapsed))}`, canvas.width / 2, 32, 13, COLORS.text, "center");
  drawPixelText(`OZONE ${Math.ceil(ozoneHealth)}%`, canvas.width - 24, 32, 13, ozoneHealth > 35 ? COLORS.green : COLORS.chlorine, "right");

  const meterWidth = canvas.width - 58;
  const meterX = 29;
  ctx.fillStyle = "#2a3850";
  ctx.fillRect(meterX, 48, meterWidth, 8);
  ctx.fillStyle = ozoneHealth > 35 ? COLORS.green : COLORS.chlorine;
  ctx.fillRect(meterX, 48, meterWidth * (ozoneHealth / CONFIG.ozoneStart), 8);
}

function drawMessage() {
  if (!activeMessage || messageTimer <= 0 || state !== GAME_STATE.PLAYING) {
    return;
  }

  drawPanel(22, 86, canvas.width - 44, 70);
  drawWrappedText(activeMessage, canvas.width / 2, 113, 15, COLORS.yellow, "center", canvas.width - 78, 20);
}

function drawTitleScreen() {
  drawOverlay();
  drawPixelText("OZONE", canvas.width / 2, 112, 42, COLORS.cyan, "center");
  drawPixelText("DEFENDER", canvas.width / 2, 154, 42, COLORS.cyan, "center");
  drawPixelText("IPHONE ARCADE", canvas.width / 2, 198, 19, COLORS.yellow, "center");

  const lines = [
    "CFCs float upward from Earth.",
    "UV can split CFCs and release red Cl atoms.",
    "Cl destroys O₃, then keeps going.",
    "Drag to move. Tap to shoot CFCs.",
    "Survive 90 seconds to win."
  ];

  lines.forEach((line, index) => {
    drawWrappedText(line, canvas.width / 2, 260 + index * 48, 16, COLORS.text, "center", canvas.width - 76, 20);
  });

  drawBlinkingPrompt("TAP TO START", canvas.height - 92);
}

function drawEndScreen(title, subtitle) {
  drawOverlay();
  drawWrappedText(title, canvas.width / 2, 118, 28, title.includes("PROTECTED") ? COLORS.green : COLORS.chlorine, "center", canvas.width - 72, 34);
  drawWrappedText(subtitle, canvas.width / 2, 190, 15, COLORS.text, "center", canvas.width - 74, 21);
  drawPixelText(`FINAL SCORE ${score}`, canvas.width / 2, 254, 20, COLORS.yellow, "center");
  drawStatsBlock(44, 302);
  drawBlinkingPrompt("TAP TO REVIEW", canvas.height - 96);
}

function drawLearnedScreen() {
  drawOverlay();
  drawPixelText("WHAT YOU", canvas.width / 2, 94, 32, COLORS.cyan, "center");
  drawPixelText("LEARNED", canvas.width / 2, 130, 32, COLORS.cyan, "center");

  const summary = [
    "1. CFCs rise into the stratosphere.",
    "2. UV breaks CFCs apart.",
    "3. That releases chlorine atoms, Cl.",
    "4. Chlorine destroys ozone, O₃.",
    "5. One Cl can destroy many O₃.",
    "6. Less ozone means more UV reaches Earth."
  ];

  summary.forEach((line, index) => {
    drawWrappedText(line, 44, 178 + index * 34, 14, COLORS.text, "left", canvas.width - 86, 17);
  });

  drawStatsBlock(44, 414);
  drawBlinkingPrompt("TAP TO PLAY AGAIN", canvas.height - 70);
}

function drawStatsBlock(x, y) {
  const avgDestroyed = stats.chlorineReleased > 0
    ? (stats.ozoneDestroyedByChlorine / stats.chlorineReleased).toFixed(1)
    : "0.0";

  drawPixelText("ROUND STATS", canvas.width / 2, y, 18, COLORS.green, "center");

  const lines = [
    `CFCs stopped: ${stats.cfcsStopped}`,
    `Cl atoms released: ${stats.chlorineReleased}`,
    `O₃ destroyed by Cl: ${stats.ozoneDestroyedByChlorine}`,
    `Most O₃ by one Cl: ${stats.maxOzoneDestroyedByOneChlorine}`,
    `Avg O₃ per Cl: ${avgDestroyed}`
  ];

  lines.forEach((line, index) => {
    drawPixelText(line, x, y + 31 + index * 25, 14, COLORS.text, "left");
  });
}

function drawOverlay() {
  ctx.fillStyle = "rgba(3, 8, 16, 0.78)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawPanel(18, 54, canvas.width - 36, canvas.height - 108);
}

function drawPanel(x, y, width, height) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = COLORS.cyan;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 6, y + 6, width - 12, height - 12);
}

function drawBlinkingPrompt(text, y) {
  if (Math.floor(performance.now() / 420) % 2 === 0) {
    drawPixelText(text, canvas.width / 2, y, 20, COLORS.yellow, "center");
  }
}

function drawPixelText(text, x, y, size, color, align = "left") {
  ctx.save();
  ctx.font = `bold ${size}px "Lucida Console", "Courier New", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 2;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawWrappedText(text, x, y, size, color, align, maxWidth, lineHeight) {
  ctx.save();
  ctx.font = `bold ${size}px "Lucida Console", "Courier New", monospace`;
  const words = text.split(" ");
  const lines = [];
  let line = "";

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = testLine;
    }
  }

  if (line) {
    lines.push(line);
  }

  ctx.restore();

  lines.forEach((wrappedLine, index) => {
    drawPixelText(wrappedLine, x, y + index * lineHeight, size, color, align);
  });
}

function gameLoop(timestamp) {
  const delta = Math.min(0.033, (timestamp - lastTime) / 1000 || 0);
  lastTime = timestamp;
  update(delta);
  draw();
  requestAnimationFrame(gameLoop);
}

function canvasPointFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY
  };
}

canvas.addEventListener("mousemove", (event) => {
  pointer = { ...canvasPointFromEvent(event), active: true };
});

canvas.addEventListener("mouseleave", () => {
  pointer.active = false;
});

canvas.addEventListener("mousedown", (event) => {
  pointer = { ...canvasPointFromEvent(event), active: true };
  shoot();
});

canvas.addEventListener("touchstart", (event) => {
  event.preventDefault();
  const touch = event.touches[0];
  pointer = { ...canvasPointFromEvent(touch), active: true };
  shoot();
}, { passive: false });

canvas.addEventListener("touchmove", (event) => {
  event.preventDefault();
  const touch = event.touches[0];
  pointer = { ...canvasPointFromEvent(touch), active: true };
}, { passive: false });

window.addEventListener("keydown", (event) => {
  keys[event.key] = true;
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    shoot();
  }
});

window.addEventListener("keyup", (event) => {
  keys[event.key] = false;
});

createStars();
startTitle();
requestAnimationFrame(gameLoop);
