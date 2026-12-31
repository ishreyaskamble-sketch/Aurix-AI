```javascript
/* =========================================================
   AURIX: THE LAST HUMANITY
   RETRO 16-BIT PLATFORM ENGINE
   Alex vs AURIX | Side-scrolling adventure
========================================================= */

(() => {
  "use strict";

  const WIDTH = 384;
  const HEIGHT = 216;
  const WORLD_WIDTH = 2200;
  const GROUND = 184;

  const canvas = document.createElement("canvas");
  canvas.id = "aurixPlatformCanvas";
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.imageSmoothingEnabled = false;

  const scene = document.getElementById("storyScene");
  if (!scene) {
    console.error("AURIX platform: storyScene not found.");
    return;
  }

  scene.appendChild(canvas);

  const keys = {};
  let running = false;
  let animationFrame = 0;
  let lastTime = 0;
  let cameraX = 0;
  let chapter = 1;
  let bossMode = false;
  let bossDefeated = false;
  let attackTimer = 0;
  let messageTimer = 0;
  let worldTime = 0;
  let invulnerable = 0;
  let checkpoint = 40;

  const player = {
    x: 48,
    y: GROUND - 34,
    w: 18,
    h: 34,
    vx: 0,
    vy: 0,
    speed: 1.55,
    jumpPower: -5.8,
    grounded: true,
    facing: 1,
    hp: 5,
    maxHp: 5,
    frame: 0,
    moving: false
  };

  const boss = {
    x: WORLD_WIDTH - 240,
    y: GROUND - 65,
    w: 48,
    h: 65,
    hp: 5,
    active: false,
    attackTimer: 0
  };

  let enemies = [];
  let particles = [];
  let projectiles = [];
  let npc = {
    x: 410,
    y: GROUND - 34,
    active: true
  };

  let platforms = [];
  let gameMessage = "ALEX: THE JOURNEY BEGINS";

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function pixelText(text, x, y, color = "#ffffff", size = 8) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px monospace`;
    ctx.fillText(text, Math.round(x), Math.round(y));
  }

  function playSound(name) {
    if (window.RetroAudio && typeof window.RetroAudio.play === "function") {
      window.RetroAudio.play(name);
    }
  }

  function createLevel() {
    enemies = [];
    particles = [];
    projectiles = [];
    boss.hp = 5;
    boss.active = false;
    bossDefeated = false;
    bossMode = false;
    boss.x = WORLD_WIDTH - 240;

    const enemyCount = Math.min(2 + Math.floor(chapter / 3), 7);

    for (let i = 0; i < enemyCount; i++) {
      enemies.push({
        x: 350 + i * 220,
        y: GROUND - 25,
        w: 20,
        h: 25,
        hp: 2,
        direction: i % 2 ? -1 : 1,
        alive: true,
        origin: 350 + i * 220,
        range: 55
      });
    }

    platforms = [
      { x: 270, y: 145, w: 55, h: 8 },
      { x: 570, y: 130, w: 65, h: 8 },
      { x: 870, y: 145, w: 65, h: 8 },
      { x: 1190, y: 125, w: 65, h: 8 },
      { x: 1510, y: 145, w: 65, h: 8 },
      { x: 1830, y: 130, w: 65, h: 8 }
    ];
  }

  function resetPlayer() {
    player.x = 48;
    player.y = GROUND - player.h;
    player.vx = 0;
    player.vy = 0;
    player.hp = player.maxHp;
    player.grounded = true;
    player.facing = 1;
    cameraX = 0;
    checkpoint = 40;
  }

  function startLevel() {
    chapter = window.AurixStory
      ? window.AurixStory.getChapter()
      : 1;

    resetPlayer();
    createLevel();
    showMessage("CHAPTER " + chapter + " - SURVIVE");
  }

  function showMessage(message) {
    gameMessage = message;
    messageTimer = 150;
  }

  function spawnParticles(x, y, color, count = 6) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 3,
        life: 20 + Math.random() * 15,
        color
      });
    }
  }

  function drawSky() {
    const palettes = [
      ["#111b35", "#243c5d"],
      ["#172039", "#49344d"],
      ["#101a32", "#244d61"],
      ["#201b3c", "#49335e"]
    ];

    const palette = palettes[(chapter - 1) % palettes.length];

    rect(0, 0, WIDTH, HEIGHT, palette[0]);

    for (let i = 0; i < 55; i++) {
      const x = (i * 73 - cameraX * 0.15) % WIDTH;
      const y = (i * 37) % 115;
      rect((x + WIDTH) % WIDTH, y, 1, 1, "#b8d9f7");
    }

    // Distant city skyline
    for (let i = 0; i < 16; i++) {
      const x = i * 45 - (cameraX * 0.35) % 45;
      const h = 35 + ((i * 19) % 65);

      rect(x, GROUND - h - 18, 34, h, palette[1]);

      for (let wy = GROUND - h - 12; wy < GROUND - 25; wy += 12) {
        rect(x + 7, wy, 3, 4, "#75b8d0");
        rect(x + 21, wy, 3, 4, "#75b8d0");
      }
    }

    // Moon
    rect(300, 30, 17, 17, "#b7d5e9");
    rect(304, 26, 17, 17, palette[0]);
  }

  function drawGround() {
    rect(0, GROUND, WIDTH, HEIGHT - GROUND, "#253047");
    rect(0, GROUND, WIDTH, 4, "#75c6d2");

    for (let x = -((cameraX * 1) % 24); x < WIDTH; x += 24) {
      rect(x, GROUND + 12, 12, 3, "#35445f");
      rect(x + 10, GROUND + 26, 8, 3, "#35445f");
    }

    for (const p of platforms) {
      const x = p.x - cameraX;
      rect(x, p.y, p.w, p.h, "#657b99");
      rect(x, p.y, p.w, 2, "#9de9e8");
    }
  }

  function drawAlex() {
    const x = Math.round(player.x - cameraX);
    const y = Math.round(player.y);

    const moving = player.moving && player.grounded;
    const step = moving ? Math.floor(worldTime / 100) % 2 : 0;

    ctx.save();

    if (player.facing === -1) {
      ctx.translate(x + player.w, 0);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(x, 0);
    }

    // Shadow
    rect(2, y + 33, 16, 2, "#0b1020");

    // Hair
    rect(3, y + 1, 12, 5, "#352536");
    rect(2, y + 5, 3, 5, "#352536");

    // Face
    rect(4, y + 5, 11, 10, "#e6ad82");
    rect(12, y + 9, 2, 2, "#172034");

    // Jacket
    rect(2, y + 15, 15, 12, "#245a8b");
    rect(6, y + 16, 5, 10, "#397cb2");
    rect(3, y + 26, 5, 4, "#17253e");

    // Arms
    rect(0, y + 17, 3, 9, "#e6ad82");
    rect(16, y + 17, 3, 9, "#e6ad82");

    // Legs
    rect(3, y + 27, 5, 6, "#26364f");
    rect(11, y + 27, 5, 6, "#26364f");

    if (step === 1) {
      rect(2, y + 31, 6, 3, "#26364f");
      rect(11, y + 29, 6, 3, "#26364f");
    }

    // Attack effect
    if (attackTimer > 0) {
      rect(18, y + 13, 10, 3, "#a8f4ff");
      rect(24, y + 8, 3, 12, "#62e7ff");
    }

    ctx.restore();
  }

  function drawEnemy(enemy) {
    if (!enemy.alive) return;

    const x = enemy.x - cameraX;
    const y = enemy.y;

    rect(x + 4, y, 13, 10, "#9babb8");
    rect(x + 2, y + 10, 17, 12, "#49576d");
    rect(x + 5, y + 4, 3, 3, "#ff4d73");
    rect(x + 13, y + 4, 3, 3, "#ff4d73");
    rect(x + 4, y + 22, 5, 3, "#26354c");
    rect(x + 13, y + 22, 5, 3, "#26354c");
  }

  function drawNPC() {
    if (!npc.active) return;

    const x = npc.x - cameraX;
    const y = npc.y;

    rect(x + 3, y + 1, 12, 12, "#d9b28e");
    rect(x + 2, y + 13, 15, 13, "#8d64b5");
    rect(x + 4, y + 26, 5, 7, "#303b5c");
    rect(x + 11, y + 26, 5, 7, "#303b5c");

    if (Math.abs(player.x - npc.x) < 65) {
      pixelText("E: TALK", x - 7, y - 8, "#ffffff", 7);
    }
  }

  function drawBoss() {
    if (!boss.active) return;

    const x = boss.x - cameraX;
    const y = boss.y;

    // Mechanical body
    rect(x + 8, y, 32, 13, "#8a8eae");
    rect(x + 3, y + 13, 42, 34, "#333e62");
    rect(x + 10, y + 47, 10, 18, "#596b91");
    rect(x + 29, y + 47, 10, 18, "#596b91");

    // Core
    rect(x + 17, y + 19, 15, 15, "#a78bfa");
    rect(x + 21, y + 23, 7, 7, "#62e7ff");

    // Eyes
    rect(x + 11, y + 7, 7, 4, "#ff4d73");
    rect(x + 30, y + 7, 7, 4, "#ff4d73");

    // Boss health bar
    rect(105, 12, 174, 9, "#172039");
    rect(107, 14, 170 * (boss.hp / 5), 5, "#ff4d73");
    pixelText("AURIX CORE", 153, 31, "#ffffff", 7);
  }

  function drawHUD() {
    rect(7, 7, 75, 22, "#11182b");
    pixelText("ALEX", 13, 16, "#ffffff", 7);

    for (let i = 0; i < player.maxHp; i++) {
      rect(13 + i * 12, 20, 8, 5, i < player.hp ? "#ff526f" : "#4c5269");
    }

    pixelText("CH " + chapter, 320, 15, "#aeeeff", 8);
  }

  function drawMessage() {
    if (messageTimer <= 0) return;

    rect(35, 174, 314, 25, "#10182c");
    rect(35, 174, 314, 1, "#62e7ff");
    pixelText(gameMessage, 43, 190, "#ffffff", 8);
  }

  function draw() {
    drawSky();
    drawGround();

    drawNPC();

    enemies.forEach(drawEnemy);

    drawBoss();
    drawAlex();
    drawHUD();
    drawMessage();

    particles.forEach(p => {
      rect(p.x - cameraX, p.y, 2, 2, p.color);
    });

    if (projectiles.length) {
      projectiles.forEach(p => {
        rect(p.x - cameraX, p.y, 5, 3, "#ff6b8b");
      });
    }
  }

  function hitPlayer() {
    if (invulnerable > 0) return;

    player.hp--;
    invulnerable = 65;
    playSound("hit");
    spawnParticles(player.x, player.y + 12, "#ff718b");

    if (player.hp <= 0) {
      player.hp = player.maxHp;
      player.x = checkpoint;
      player.y = GROUND - player.h;
      player.vx = 0;
      player.vy = 0;
      cameraX = Math.max(0, player.x - WIDTH / 2);
      showMessage("ALEX: I MUST KEEP GOING...");
    }
  }

  function attack() {
    if (attackTimer > 0) return;

    attackTimer = 12;
    playSound("attack");

    const attackX = player.x + (player.facing > 0 ? 18 : -20);

    enemies.forEach(enemy => {
      if (!enemy.alive) return;

      const close =
        Math.abs(attackX - enemy.x) < 28 &&
        Math.abs(player.y - enemy.y) < 35;

      if (close) {
        enemy.hp--;
        spawnParticles(enemy.x, enemy.y + 10, "#62e7ff");

        if (enemy.hp <= 0) {
          enemy.alive = false;
          playSound("enemy");
          showMessage("ROBOT DESTROYED");
        }
      }
    });

    if (boss.active && !bossDefeated) {
      if (
        Math.abs(player.x - boss.x) < 75 &&
        Math.abs(player.y - boss.y) < 75
      ) {
        // AURIX cannot be defeated. The final confrontation
        // is intentionally story-driven: AURIX ultimately wins.
        boss.hp = Math.max(2, boss.hp - 1);
        spawnParticles(boss.x + 20, boss.y + 25, "#a78bfa", 10);

        if (boss.hp <= 2) {
          showMessage("AURIX: YOUR EFFORTS ARE FUTILE.");
        } else {
          showMessage("AURIX: YOU CANNOT STOP ME.");
        }
      }
    }
  }

  function interact() {
    if (Math.abs(player.x - npc.x) < 65) {
      showMessage("MAYA: ALEX! THE RESISTANCE NEEDS YOU!");
      playSound("talk");
      return;
    }

    if (player.x > 1600) {
      showMessage("ALEX: THE CENTRAL SYSTEM IS NEAR...");
    }
  }

  function updatePlayer(dt) {
    const left = keys.ArrowLeft || keys.KeyA;
    const right = keys.ArrowRight || keys.KeyD;

    player.moving = left || right;

    player.vx = 0;

    if (left) {
      player.vx = -player.speed;
      player.facing = -1;
    }

    if (right) {
      player.vx = player.speed;
      player.facing = 1;
    }

    if ((keys.Space || keys.ArrowUp || keys.KeyW) && player.grounded) {
      player.vy = player.jumpPower;
      player.grounded = false;
      playSound("jump");
    }

    player.vy += 0.25 * dt;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    if (player.y + player.h >= GROUND) {
      player.y = GROUND - player.h;
      player.vy = 0;
      player.grounded = true;
    }

    // Platform collision
    platforms.forEach(p => {
      const wasAbove = player.y + player.h - player.vy * dt <= p.y;
      const overlapX = player.x + player.w > p.x &&
                       player.x < p.x + p.w;

      if (
        overlapX &&
        wasAbove &&
        player.y + player.h >= p.y &&
        player.vy >= 0
      ) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.grounded = true;
      }
    });

    player.x = Math.max(0, Math.min(WORLD_WIDTH - player.w, player.x));

    if (player.x > checkpoint + 260) {
      checkpoint = Math.floor(player.x / 260) * 260;
    }

    cameraX = Math.max(
      0,
      Math.min(WORLD_WIDTH - WIDTH, player.x - WIDTH * 0.38)
    );

    if (attackTimer > 0) attackTimer -= dt;
    if (invulnerable > 0) invulnerable -= dt;
  }

  function updateEnemies(dt) {
    enemies.forEach(enemy => {
      if (!enemy.alive) return;

      enemy.x += enemy.direction * 0.45 * dt;

      if (enemy.x > enemy.origin + enemy.range) enemy.direction = -1;
      if (enemy.x < enemy.origin - enemy.range) enemy.direction = 1;

      const touching =
        player.x < enemy.x + enemy.w &&
        player.x + player.w > enemy.x &&
        player.y < enemy.y + enemy.h &&
        player.y + player.h > enemy.y;

      if (touching) hitPlayer();
    });
  }

  function updateBoss(dt) {
    if (chapter < 20 || player.x < WORLD_WIDTH - 380) return;

    boss.active = true;
    bossMode = true;

    if (bossDefeated) return;

    boss.attackTimer -= dt;

    const touching =
      player.x < boss.x + boss.w &&
      player.x + player.w > boss.x &&
      player.y < boss.y + boss.h &&
      player.y + player.h > boss.y;

    if (touching && boss.attackTimer <= 0) {
      hitPlayer();
      boss.attackTimer = 75;
      showMessage("AURIX: HUMANITY'S TIME IS OVER.");
    }
  }

  function updateParticles(dt) {
    particles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    });

    particles = particles.filter(p => p.life > 0);
  }

  function update(dt) {
    worldTime += dt * 16;

    updatePlayer(dt);
    updateEnemies(dt);
    updateBoss(dt);
    updateParticles(dt);

    if (messageTimer > 0) messageTimer -= dt;

    if (
      chapter === 20 &&
      boss.active &&
      player.x > boss.x - 35
    ) {
      showMessage("AURIX: THIS IS THE END, ALEX.");
    }
  }

  function loop(time) {
    if (!running) return;

    const dt = Math.min((time - lastTime) / 16.67 || 1, 2);
    lastTime = time;

    update(dt);
    draw();

    animationFrame = requestAnimationFrame(loop);
  }

  function startEngine() {
    if (running) return;

    running = true;
    lastTime = performance.now();

    startLevel();

    animationFrame = requestAnimationFrame(loop);
  }

  function stopEngine() {
    running = false;
    cancelAnimationFrame(animationFrame);
  }

  function onKeyDown(event) {
    const key = event.code;

    if (
      [
        "ArrowLeft", "ArrowRight", "ArrowUp",
        "Space", "KeyA", "KeyD", "KeyW", "KeyX", "KeyJ", "KeyE"
      ].includes(key)
    ) {
      if (running) event.preventDefault();
    }

    if (keys[key]) return;
    keys[key] = true;

    if (!running) return;

    if (key === "KeyX" || key === "KeyJ") attack();
    if (key === "KeyE") interact();
  }

  function onKeyUp(event) {
    keys[event.code] = false;
  }

  function updateChapter(event) {
    chapter = event.detail.chapter;
    startLevel();
  }

  function checkScreen() {
    const active = document.getElementById("storyScreen")?.classList.contains("active");

    if (active) {
      startEngine();
    } else {
      stopEngine();
    }
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  window.addEventListener("aurix:chapterstart", updateChapter);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopEngine();
    } else {
      checkScreen();
    }
  });

  const storyScreen = document.getElementById("storyScreen");

  if (storyScreen) {
    const observer = new MutationObserver(checkScreen);
    observer.observe(storyScreen, {
      attributes: true,
      attributeFilter: ["class"]
    });
  }

  // The story engine emits this when a new dialogue scene appears.
  window.addEventListener("aurix:storyscene", event => {
    if (event.detail.character === "AURIX") {
      showMessage("AURIX IS WATCHING...");
    }
  });

  window.AurixPlatform = {
    start: startEngine,
    stop: stopEngine,
    getPlayer: () => ({ ...player }),
    getChapter: () => chapter
  };

})();
```
