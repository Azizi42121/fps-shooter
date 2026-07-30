const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 480, H = 300;
canvas.width = W;
canvas.height = H;

const FOV = Math.PI / 3;
const MAP_W = 24, MAP_H = 24;
const TEX_W = 64, TEX_H = 64;

let textures = [];
let frameBuffer = null;
const zbuffer = new Float64Array(W);
let lastTime = 0;

const map = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,2,2,2,2,2,0,0,0,0,3,0,3,0,3,0,0,0,1],
  [1,0,0,0,0,0,2,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,2,0,0,0,2,0,0,0,0,3,0,0,0,3,0,0,0,1],
  [1,0,0,0,0,0,2,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,2,2,0,2,2,0,0,0,0,3,0,3,0,3,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,5,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,4,4,4,4,0,0,0,0,0,0,0,0,0,0,0,6,6,6,6,0,0,1],
  [1,0,4,0,0,4,0,0,0,0,0,0,0,0,0,0,0,6,0,0,6,0,0,1],
  [1,0,4,0,0,4,0,0,0,0,0,0,0,0,0,0,0,6,0,0,6,0,0,1],
  [1,0,4,0,0,4,0,0,0,0,0,0,0,0,0,0,0,6,0,0,6,0,0,1],
  [1,0,4,4,4,4,0,0,0,0,0,0,0,0,0,0,0,6,6,6,6,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

const wallColors = {
  1: { r: 180, g: 80, b: 60 },
  2: { r: 120, g: 120, b: 140 },
  3: { r: 160, g: 130, b: 80 },
  4: { r: 80, g: 80, b: 90 },
  5: { r: 70, g: 120, b: 180 },
  6: { r: 140, g: 60, b: 140 },
};

function generateTextures() {
  for (let id = 1; id <= 6; id++) {
    const c = wallColors[id];
    const tex = ctx.createImageData(TEX_W, TEX_H);
    const d = tex.data;
    for (let y = 0; y < TEX_H; y++) {
      for (let x = 0; x < TEX_W; x++) {
        const i = (y * TEX_W + x) * 4;
        let r = c.r, g = c.g, b = c.b;
        if (id === 1) {
          const brickH = 16, mw = 2;
          const row = Math.floor(y / brickH);
          const offset = row % 2 === 0 ? 0 : 16;
          const inBrick = (y % brickH) < (brickH - mw) && ((x + offset) % TEX_W) > mw && ((x + offset) % TEX_W) < (TEX_W - mw) && (y % brickH) > mw;
          if (!inBrick) { r = 70; g = 50; b = 40; }
          else { const n = (Math.random() - 0.5) * 20; r += n; g += n; b += n; }
        } else if (id === 2) {
          const n = (Math.random() - 0.5) * 25; r += n; g += n; b += n;
          if (x % 8 < 1 || y % 8 < 1) { r -= 20; g -= 20; b -= 20; }
        } else if (id === 3) {
          const grain = (Math.sin(x * 0.5) * 0.5 + 0.5) * 15;
          r -= grain; g -= grain * 0.5;
          if (y % 12 < 2) { r += 10; g += 5; }
        } else if (id === 4) {
          const n = (Math.random() - 0.5) * 15; r += n; g += n; b += n;
          if (x % 6 < 1 || y % 6 < 1) { r += 10; g += 10; b += 10; }
        } else if (id === 5) {
          const n = (Math.random() - 0.5) * 15; r += n; g += n; b += n;
          if (x % 12 < 2 || y % 12 < 2) { r -= 15; g -= 15; }
        } else if (id === 6) {
          const n = (Math.random() - 0.5) * 20; r += n; g += n; b += n;
          if (x % 10 < 1 || y % 10 < 1) { r += 15; b += 15; }
        }
        d[i] = Math.max(0, Math.min(255, r));
        d[i + 1] = Math.max(0, Math.min(255, g));
        d[i + 2] = Math.max(0, Math.min(255, b));
        d[i + 3] = 255;
      }
    }
    textures[id] = tex;
  }
}

const player = {
  x: 2.5, y: 2.5, angle: 0.5,
  speed: 0,
  health: 100, maxHealth: 100,
  ammo: 12, maxAmmo: 12, ammoReserve: 48,
  score: 0,
  shooting: false, recoil: 0, lastShot: 0,
};

const enemies = [];
const MAX_ENEMIES = 8;
const TOTAL_WAVES = 20;
const SPAWN_DELAY = 3;
let gameRunning = false;
let gameOver = false;
let paused = false;
let keys = {};
let damageFlash = 0;
let spawnTimer = 0;
let waveCount = 0;
let totalKills = 0;

function spawnPosition() {
  for (let y = 1; y < MAP_H - 1; y++)
    for (let x = 1; x < MAP_W - 1; x++)
      if (map[y][x] === 0 && Math.hypot(x + 0.5 - player.x, y + 0.5 - player.y) > 5)
        return { x: x + 0.5, y: y + 0.5 };
  return { x: 12.5, y: 12.5 };
}

function spawnEnemy() {
  if (enemies.length >= MAX_ENEMIES) return;
  const p = spawnPosition();
  enemies.push({
    x: p.x, y: p.y,
    health: 100, maxHealth: 100,
    type: Math.floor(Math.random() * 3),
    speed: 0.8 + Math.random() * 0.4,
    size: 0.4,
    hitFlash: 0, anim: Math.random() * 6.28,
  });
  updateHUD();
}

function respawnEnemy(e) {
  const p = spawnPosition();
  e.x = p.x; e.y = p.y;
  e.health = 100; e.hitFlash = 0;
}

function resetGame() {
  player.x = 2.5; player.y = 2.5;
  player.angle = 0.5; player.speed = 0;
  player.health = 100; player.ammo = 12;
  player.ammoReserve = 48; player.score = 0;
  player.shooting = false; player.recoil = 0;
  gameOver = false; damageFlash = 0;
  spawnTimer = 0; waveCount = 0; totalKills = 0;
  enemies.length = 0;
  spawnEnemy();
  updateHUD();
  document.getElementById("overlay").classList.add("hidden");
}

function updateHUD() {
  const pct = Math.max(0, player.health / player.maxHealth * 100);
  document.getElementById("healthFill").style.width = pct + "%";
  document.getElementById("healthText").textContent = Math.ceil(player.health);
  document.getElementById("ammoCount").textContent = player.ammo;
  document.getElementById("ammoReserve").textContent = player.ammoReserve;
  document.getElementById("scoreVal").textContent = player.score;
  document.getElementById("enemyCount").textContent = `${enemies.filter(e => e.health > 0).length} / ${Math.min(waveCount, MAX_ENEMIES)}`;
}

function raycast() {
  if (!frameBuffer) frameBuffer = ctx.createImageData(W, H);
  const fb = frameBuffer.data;

  for (let i = 0; i < fb.length; i += 4) {
    const y = (i / 4 / W) | 0;
    if (y < H / 2) {
      const t = y / (H / 2);
      fb[i] = (10 + t * 20) | 0; fb[i + 1] = (10 + t * 16) | 0;
      fb[i + 2] = (20 + t * 26) | 0;
    } else {
      const t = (y - H / 2) / (H / 2);
      fb[i] = (42 - t * 22) | 0; fb[i + 1] = (42 - t * 26) | 0;
      fb[i + 2] = (58 - t * 32) | 0;
    }
    fb[i + 3] = 255;
  }

  for (let x = 0; x < W; x++) {
    const rayAngle = player.angle - FOV / 2 + (x / W) * FOV;
    const rayDirX = Math.cos(rayAngle);
    const rayDirY = Math.sin(rayAngle);

    let mapX = Math.floor(player.x);
    let mapY = Math.floor(player.y);
    const deltaDistX = Math.abs(1 / rayDirX);
    const deltaDistY = Math.abs(1 / rayDirY);

    let stepX, stepY, sideDistX, sideDistY;
    if (rayDirX < 0) { stepX = -1; sideDistX = (player.x - mapX) * deltaDistX; }
    else { stepX = 1; sideDistX = (mapX + 1.0 - player.x) * deltaDistX; }
    if (rayDirY < 0) { stepY = -1; sideDistY = (player.y - mapY) * deltaDistY; }
    else { stepY = 1; sideDistY = (mapY + 1.0 - player.y) * deltaDistY; }

    let hit = 0, side = 0;
    while (hit === 0) {
      if (sideDistX < sideDistY) { sideDistX += deltaDistX; mapX += stepX; side = 0; }
      else { sideDistY += deltaDistY; mapY += stepY; side = 1; }
      if (mapX < 0 || mapX >= MAP_W || mapY < 0 || mapY >= MAP_H) break;
      if (map[mapY][mapX] > 0) hit = 1;
    }

    let perpDist;
    if (side === 0) perpDist = (mapX - player.x + (1 - stepX) / 2) / rayDirX;
    else perpDist = (mapY - player.y + (1 - stepY) / 2) / rayDirY;

    zbuffer[x] = perpDist || 999;
    if (perpDist <= 0.01) continue;

    const wallId = (mapX >= 0 && mapX < MAP_W && mapY >= 0 && mapY < MAP_H) ? map[mapY][mapX] : 1;
    const tex = textures[wallId];
    if (!tex) continue;

    let wallX;
    if (side === 0) wallX = player.y + perpDist * rayDirY;
    else wallX = player.x + perpDist * rayDirX;
    wallX -= Math.floor(wallX);

    let texX = (wallX * TEX_W) | 0;
    if (side === 0 && rayDirX > 0) texX = TEX_W - texX - 1;
    if (side === 1 && rayDirY < 0) texX = TEX_W - texX - 1;

    const lineH = H / perpDist;
    const drawStart = Math.max(0, (-lineH / 2 + H / 2) | 0);
    const drawEnd = Math.min(H - 1, (lineH / 2 + H / 2) | 0);
    const shade = side === 1 ? 0.7 : 1.0;
    const distFade = Math.max(0.15, 1 - perpDist * 0.04);
    const factor = shade * distFade;
    const texData = tex.data;

    for (let y = drawStart; y <= drawEnd; y++) {
      const texY = (((y - (H / 2 - lineH / 2)) / lineH) * TEX_H) | 0;
      const ti = (Math.max(0, Math.min(TEX_H - 1, texY)) * TEX_W + texX) * 4;
      const fi = (y * W + x) * 4;
      fb[fi] = (texData[ti] * factor) | 0;
      fb[fi + 1] = (texData[ti + 1] * factor) | 0;
      fb[fi + 2] = (texData[ti + 2] * factor) | 0;
    }
  }

  ctx.putImageData(frameBuffer, 0, 0);
}

function drawSprites() {
  const visible = enemies.filter(e => e.health > 0);
  const sorted = visible.map((e, i) => ({ i, d: Math.hypot(e.x - player.x, e.y - player.y) }))
    .sort((a, b) => b.d - a.d);

  for (const s of sorted) {
    const e = visible[s.i];
    const dx = e.x - player.x, dy = e.y - player.y;
    let angle = Math.atan2(dy, dx) - player.angle;
    while (angle > Math.PI) angle -= 2 * Math.PI;
    while (angle < -Math.PI) angle += 2 * Math.PI;
    if (Math.abs(angle) > FOV / 2 + 0.2) continue;

    const dist = s.d;
    if (dist <= 0) continue;

    const sx = (W / 2 * (1 + Math.tan(angle))) | 0;
    const sh = Math.max(4, (H / dist * e.size || 0.4) | 0);
    const sw = sh;
    const sy0 = Math.max(0, (-sh / 2 + H / 2) | 0);
    const sx0 = sx - (sw / 2) | 0;

    const color = ["#ff4444","#ff8800","#ff44ff"][e.type];
    const dark = ["#880000","#884400","#880088"][e.type];
    const isHit = e.hitFlash > 0;
    const drawColor = isHit ? "#ffffff" : color;
    const darkColor = isHit ? "#dddddd" : dark;

    const legBob = Math.sin(e.anim) * 3;
    const w = sw, h = sh;

    ctx.save();

    if (zbuffer[sx] < dist) { ctx.restore(); continue; }

    const legW = Math.max(2, w * 0.16);
    const legH = Math.max(4, h * 0.22);
    const legY = sy0 + h * 0.72;
    const legOff = legBob;

    ctx.fillStyle = darkColor;
    ctx.fillRect(sx0 + w * 0.22, legY + legOff, legW, legH);
    ctx.fillRect(sx0 + w * 0.62, legY - legOff, legW, legH);

    const bodyX = sx0 + w * 0.18;
    const bodyY = sy0 + h * 0.20;
    const bodyW = w * 0.64;
    const bodyH = h * 0.58;
    ctx.fillStyle = drawColor;
    ctx.fillRect(bodyX, bodyY, bodyW, bodyH);

    const armW = Math.max(2, w * 0.14);
    const armH = h * 0.36;
    ctx.fillStyle = darkColor;
    ctx.fillRect(sx0, sy0 + h * 0.24, armW, armH);
    ctx.fillRect(sx0 + w - armW, sy0 + h * 0.24, armW, armH);

    const headW = w * 0.38;
    const headH = h * 0.26;
    const headX = sx0 + (w - headW) / 2;
    ctx.fillStyle = drawColor;
    ctx.fillRect(headX, sy0 + h * 0.02, headW, headH);

    const eyeW = Math.max(1, w * 0.06);
    const eyeH = Math.max(2, h * 0.06);
    const eyeY = sy0 + h * 0.08;
    ctx.fillStyle = "#fff";
    ctx.fillRect(headX + w * 0.08, eyeY, eyeW, eyeH);
    ctx.fillRect(headX + w * 0.22, eyeY, eyeW, eyeH);

    const barW = Math.max(10, sw * 0.6);
    const barH = 3;
    const barX = sx - barW / 2;
    const barY = sy0 - 6;
    const hp = e.health / e.maxHealth;
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = hp > 0.5 ? "#44ff44" : hp > 0.25 ? "#ffaa00" : "#ff4444";
    ctx.fillRect(barX + 1, barY + 1, (barW - 2) * hp, barH - 2);

    ctx.restore();
  }
}

function drawWeapon() {
  const cx = W / 2, cy = H;
  const r = player.recoil;
  const bx = cx + r * 8;
  const by = cy - 20 + r * 12;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 6;

  ctx.fillStyle = "#555";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx - 26, by);
  ctx.lineTo(bx - 8, by - 80 - r * 20);
  ctx.lineTo(bx + 8, by - 80 - r * 20);
  ctx.lineTo(bx + 26, by);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#666";
  ctx.fillRect(bx - 5, by - 68 - r * 20, 10, 26);

  ctx.fillStyle = "#777";
  ctx.fillRect(bx - 3, by - 88 - r * 20, 6, 18);

  ctx.fillStyle = "#5a3a1a";
  ctx.beginPath();
  ctx.moveTo(bx - 22, by);
  ctx.lineTo(bx - 18, by + 46);
  ctx.lineTo(bx + 18, by + 46);
  ctx.lineTo(bx + 22, by);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur = 0;

  if (player.shooting) {
    ctx.fillStyle = "rgba(255,255,200,0.7)";
    ctx.shadowColor = "#ffff00";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(bx, by - 100 - r * 20, 10, 0, 6.28);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.beginPath();
    ctx.arc(bx, by - 100 - r * 20, 16, 0, 6.28);
    ctx.fill();
  }

  ctx.restore();
}

function showKillMsg(msg) {
  const el = document.getElementById("killMsg");
  el.textContent = msg;
  el.style.opacity = 1;
  setTimeout(() => { el.style.opacity = 0; }, 1200);
}

function shoot() {
  if (!gameRunning || gameOver) return;
  const now = Date.now();
  if (now - player.lastShot < 250) return;
  if (player.ammo <= 0) return;

  player.ammo--;
  player.lastShot = now;
  player.shooting = true;
  player.recoil = 1;
  updateHUD();

  for (const e of enemies) {
    if (e.health <= 0) continue;
    const dx = e.x - player.x, dy = e.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) continue;

    let a = Math.atan2(dy, dx) - player.angle;
    while (a > Math.PI) a -= 2 * Math.PI;
    while (a < -Math.PI) a += 2 * Math.PI;
    if (Math.abs(a) < 0.18) {
      const damage = 30 + Math.random() * 20;
      e.health -= damage;
      e.hitFlash = 8;
      if (e.health <= 0) {
        player.score += 100;
        totalKills++;
        showKillMsg("+100 KILL");
        updateHUD();
        setTimeout(() => respawnEnemy(e), 2500);
      }
    }
  }
}

function updateEnemies(dt) {
  for (const e of enemies) {
    if (e.health <= 0) continue;
    e.hitFlash--;
    const dx = player.x - e.x, dy = player.y - e.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 0.75 && dist < 12) {
      const mx = (dx / dist) * e.speed * dt;
      const my = (dy / dist) * e.speed * dt;
      const nx = e.x + mx, ny = e.y + my;
      if (map[Math.floor(ny)][Math.floor(nx)] === 0) { e.x = nx; e.y = ny; }
      else if (map[Math.floor(e.y)][Math.floor(nx)] === 0) e.x = nx;
      else if (map[Math.floor(ny)][Math.floor(e.x)] === 0) e.y = ny;
    }

    if (dist < 0.9 && Math.random() < 0.03) {
      player.health = Math.max(0, player.health - 8);
      damageFlash = 8;
      updateHUD();
      if (player.health <= 0) {
        gameOver = true;
        gameRunning = false;
        const o = document.getElementById("overlay");
        o.classList.remove("hidden");
        document.getElementById("overlayText").textContent = "YOU DIED";
        document.getElementById("overlaySub").innerHTML = `Score: ${player.score} &nbsp;|&nbsp; Kills: ${totalKills} &nbsp;|&nbsp; Click to respawn`;
      }
    }
    e.anim += dt * 5;
  }
}

function updateMovement(dt) {
  if (!gameRunning || gameOver || paused) return;
  let mx = 0, my = 0;
  const speed = 3.0 * dt;
  if (keys["w"]||keys["W"]) { mx += Math.cos(player.angle) * speed; my += Math.sin(player.angle) * speed; }
  if (keys["s"]||keys["S"]) { mx -= Math.cos(player.angle) * speed; my -= Math.sin(player.angle) * speed; }
  if (keys["a"]||keys["A"]) { mx += Math.cos(player.angle - 1.57) * speed; my += Math.sin(player.angle - 1.57) * speed; }
  if (keys["d"]||keys["D"]) { mx += Math.cos(player.angle + 1.57) * speed; my += Math.sin(player.angle + 1.57) * speed; }

  const nx = player.x + mx, ny = player.y + my;
  if (map[Math.floor(player.y)][Math.floor(nx)] === 0) player.x = nx;
  if (map[Math.floor(ny)][Math.floor(player.x)] === 0) player.y = ny;

}

function gameLoop(time) {
  const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0.016;
  lastTime = time;

  if (player.shooting) {
    player.recoil *= 0.85;
    if (player.recoil < 0.02) { player.recoil = 0; player.shooting = false; }
  }
  if (damageFlash > 0) damageFlash--;

  if (!paused) {
    updateMovement(dt);
    updateEnemies(dt);

    if (gameRunning && !gameOver && waveCount < TOTAL_WAVES) {
      spawnTimer += dt;
      if (spawnTimer >= SPAWN_DELAY) {
        spawnTimer = 0;
        waveCount++;
        spawnEnemy();
      }
    }
  }

  raycast();
  drawSprites();
  drawWeapon();

  if (damageFlash > 0) {
    ctx.fillStyle = `rgba(255,0,0,${damageFlash * 0.03})`;
    ctx.fillRect(0, 0, W, H);
  }

  updateHUD();
  requestAnimationFrame(gameLoop);
}

document.addEventListener("keydown", (e) => {
  keys[e.key] = true;
  if (e.key === "p" || e.key === "P") {
    paused = !paused;
    if (paused) {
      document.getElementById("overlay").classList.remove("hidden");
      document.getElementById("overlayText").textContent = "PAUSED";
      document.getElementById("overlaySub").innerHTML = "Press P to resume";
    } else {
      document.getElementById("overlay").classList.add("hidden");
    }
  }
  if ((e.key === "r" || e.key === "R") && player.ammo < player.maxAmmo && player.ammoReserve > 0) {
    const g = Math.min(player.maxAmmo - player.ammo, player.ammoReserve);
    player.ammo += g; player.ammoReserve -= g; updateHUD();
  }
});
document.addEventListener("keyup", (e) => { keys[e.key] = false; });

document.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement === canvas) {
    player.angle += e.movementX * 0.004;
  }
});

canvas.addEventListener("click", () => {
  if (!gameRunning && !gameOver) { canvas.requestPointerLock(); }
  else if (gameOver) { resetGame(); canvas.requestPointerLock(); }
});

canvas.addEventListener("mousedown", (e) => {
  if (e.button === 0 && gameRunning && !gameOver && !paused) shoot();
});

document.addEventListener("pointerlockchange", () => {
  gameRunning = document.pointerLockElement === canvas;
  if (!gameRunning && !gameOver && !paused) {
    document.getElementById("overlay").classList.remove("hidden");
    document.getElementById("overlayText").textContent = "PAUSED";
    document.getElementById("overlaySub").innerHTML = "Click to resume";
  } else if (gameRunning) {
    document.getElementById("overlay").classList.add("hidden");
  }
});

generateTextures();
const o = document.getElementById("overlay");
o.classList.remove("hidden");
document.getElementById("overlayText").textContent = "FPS ARENA";
document.getElementById("overlaySub").innerHTML = "WASD move &nbsp;|&nbsp; Mouse look &nbsp;|&nbsp; Click shoot &nbsp;|&nbsp; R reload &nbsp;|&nbsp; P pause";
updateHUD();
gameLoop(0);
