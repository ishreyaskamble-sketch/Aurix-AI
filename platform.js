/* ============================================================
   AURIX: THE LAST HUMANITY
   COMPLETE RETRO PLATFORM ENGINE
   16-BIT STYLE • PIXEL ART • STORY ADVENTURE
============================================================ */

(() => {
  "use strict";

  const canvas = document.createElement("canvas");
  canvas.id = "aurixPlatformCanvas";
  canvas.width = 384;
  canvas.height = 216;

  const ctx = canvas.getContext("2d", { alpha: false });

  if (!ctx) return;

  ctx.imageSmoothingEnabled = false;

  const scene = document.getElementById("storyScene");
  const storyScreen = document.getElementById("storyScreen");
  const locationLabel = document.getElementById("sceneLocation");
  const chapterLabel = document.getElementById("storyChapterLabel");
  const fullscreenButton = document.getElementById("fullscreenGame");

  if (!scene || !storyScreen) return;

  scene.appendChild(canvas);

  /* ============================================================
     CONFIGURATION
  ============================================================ */

  const W = canvas.width;
  const H = canvas.height;
  const WORLD_WIDTH = 1800;
  const GROUND = 184;

  let running = false;
  let animationId = 0;
  let previousTime = 0;
  let elapsed = 0;
  let cameraX = 0;
  let currentChapter = 1;
  let gameOver = false;
  let endingTimer = 0;
  let bossStarted = false;
  let interactionMessage = "";
  let interactionTimer = 0;
  let lastAttack = 0;

  const keys = Object.create(null);

  const player = {
    x: 45,
    y: 140,
    w: 14,
    h: 27,
    vx: 0,
    vy: 0,
    speed: 105,
    jumpPower: -235,
    grounded: false,
    facing: 1,
    hp: 100,
    attacking: false,
    attackTime: 0,
    invincible: 0,
    frame: 0,
    walkTime: 0
  };

  const boss = {
    x: 290,
    y: 100,
    w: 38,
    h: 68,
    hp: 100,
    active: false,
    attackTime: 0,
    attackCooldown: 2,
    flash: 0
  };

  const camera = {
    x: 0
  };

  /* ============================================================
     PIXEL ART PALETTE
  ============================================================ */

  const C = {
    sky: "#10152f",
    sky2: "#25264d",
    dark: "#090d20",
    building: "#202647",
    building2: "#30365d",
    window: "#62c9e9",
    ground: "#20243e",
    groundTop: "#485071",
    white: "#f4f0ff",
    skin: "#e8ad85",
    skinDark: "#b96d61",
    hair: "#25213b",
    shirt: "#3155a8",
    shirtLight: "#5d8bea",
    pants: "#30385e",
    boots: "#17182e",
    red: "#f15b76",
    cyan: "#58eaff",
    purple: "#9a72ff",
    gold: "#ffd36a"
  };

  /* ============================================================
     UTILITY
  ============================================================ */

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function text(value, x, y, color = C.white, size = 8) {
    ctx.fillStyle = color;
    ctx.font = `${size}px monospace`;
    ctx.fillText(value, Math.round(x), Math.round(y));
  }

  function sound(name) {
    if (window.RetroAudio && typeof window.RetroAudio.play === "function") {
      window.RetroAudio.play(name);
    }
  }

  function getChapter() {
    if (!chapterLabel) return 1;

    const match = chapterLabel.textContent.match(/\d+/);
    return match ? Math.max(1, Number(match[0])) : 1;
  }

  function isFinalChapter() {
    return getChapter() >= 20;
  }

  function randomWindow(x, y, width, height) {
    for (let row = 0; row < height; row += 15) {
      for (let col = 0; col < width; col += 13) {
        if ((row * 3 + col * 7 + x) % 5 < 3) {
          rect(x + col, y + row, 5, 7, C.window);
        }
      }
    }
  }

  /* ============================================================
     BACKGROUND
  ============================================================ */

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, C.sky);
    gradient.addColorStop(1, C.sky2);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    // Stars
    for (let i = 0; i < 35; i++) {
      const x = (i * 71 + 23) % W;
      const y = (i * 37 + 9) % 90;
      rect(x, y, 1, 1, i % 3 ? "#8b9ad8" : C.white);
    }

    // Moon
    rect(292, 23, 19, 19, "#e3dfff");
    rect(300, 19, 15, 15, C.sky);

    // Distant city
    for (let i = 0; i < 12; i++) {
      const x = i * 42 - ((camera.x * 0.15) % 42);
      const height = 45 + ((i * 19) % 55);
      rect(x, 145 - height, 36, height, "#242b50");
      randomWindow(x + 5, 145 - height + 8, 25, height - 10);
    }

    // Foreground city
    for (let i = 0; i < 8; i++) {
      const x = i * 65 - ((camera.x * 0.4) % 65);
      const height = 45 + ((i * 31) % 65);
      rect(x, 160 - height, 52, height, C.building);
      rect(x + 4, 160 - height, 44, 3, C.building2);
      randomWindow(x + 7, 160 - height + 12, 38, height - 15);
    }

    // Ground
    rect(0, GROUND, W, H - GROUND, C.ground);
    rect(0, GROUND, W, 4, C.groundTop);

    // Ground tiles
    for (let i = 0; i < 30; i++) {
      const x = (i * 23 - (camera.x % 23) + W) % W;
      rect(x, GROUND + 13, 11, 2, "#343a5a");
      rect(x + 6, GROUND + 28, 4, 2, "#343a5a");
    }

    // Road markings
    for (let x = 0; x < W; x += 55) {
      rect(x - (camera.x % 55), 207, 25, 2, "#65708e");
    }
  }

  /* ============================================================
     DECORATIONS
  ============================================================ */

  function drawStreetLamp(x, y) {
    rect(x, y, 3, 35, "#59617e");
    rect(x - 7, y - 3, 17, 4, "#59617e");
    rect(x - 5, y - 9, 13, 6, C.cyan);
    rect(x - 3, y - 7, 9, 2, "#dfffff");
  }

  function drawWorldObjects() {
    drawStreetLamp(75 - camera.x, 142);
    drawStreetLamp(290 - camera.x, 142);
    drawStreetLamp(560 - camera.x, 142);
    drawStreetLamp(900 - camera.x, 142);

    // Damaged vehicle
    const carX = 420 - camera.x;
    rect(carX, 163, 44, 13, "#a44761");
    rect(carX + 7, 156, 26, 9, "#c16a7c");
    rect(carX + 10, 158, 9, 5, "#82c8dc");
    rect(carX + 23, 158, 8, 5, "#82c8dc");
    rect(carX + 5, 173, 8, 6, "#121525");
    rect(carX + 32, 173, 8, 6, "#121525");

    // Sign
    const signX = 720 - camera.x;
    rect(signX, 125, 3, 55, "#555d78");
    rect(signX - 18, 122, 40, 15, "#a63f65");
    text("HELP", signX - 14, 132, C.white, 7);
  }

  /* ============================================================
     ALEX — MAIN CHARACTER
  ============================================================ */

  function drawAlex() {
    const x = Math.round(player.x - camera.x);
    const y = Math.round(player.y);

    const moving = Math.abs(player.vx) > 5 && player.grounded;
    const step = moving ? Math.floor(player.walkTime * 10) % 2 : 0;

    ctx.save();

    if (player.facing < 0) {
      ctx.translate(x + player.w, 0);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(x, 0);
    }

    // Shadow
    rect(1, y + 26, 14, 3, "#080b18");

    // Legs
    if (step === 0) {
      rect(3, y + 18, 5, 7, C.pants);
      rect(9, y + 19, 5, 6, C.pants);
    } else {
      rect(3, y + 19, 5, 6, C.pants);
      rect(9, y + 17, 5, 8, C.pants);
    }

    // Boots
    rect(2, y + 24, 6, 3, C.boots);
    rect(9, y + 24, 6, 3, C.boots);

    // Body and jacket
    rect(2, y + 10, 12, 10, C.shirt);
    rect(4, y + 10, 7, 9, C.shirtLight);
    rect(7, y + 11, 2, 7, "#d9e7ff");

    // Arms
    rect(0, y + 12, 3, 7, C.skin);
    rect(13, y + 12, 3, 7, C.skin);

    // Neck
    rect(5, y + 7, 6, 4, C.skin);

    // Face
    rect(3, y + 1, 11, 9, C.skin);
    rect(3, y + 7, 3, 3, C.skinDark);

    // Hair
    rect(2, y, 13, 5, C.hair);
    rect(1, y + 3, 4, 5, C.hair);
    rect(8, y - 2, 5, 4, C.hair);
    rect(12, y + 3, 3, 3, C.hair);

    // Eye
    rect(11, y + 5, 2, 2, "#17162b");

    // Scarf
    rect(3, y + 9, 10, 2, C.red);
    rect(2, y + 11, 3, 5, C.red);

    // Attack flash
    if (player.attacking) {
      rect(15, y + 10, 11, 3, C.cyan);
      rect(23, y + 7, 3, 9, C.white);
    }

    ctx.restore();
  }

  /* ============================================================
     ENEMIES
  ============================================================ */

  const enemies = [
    { x: 360, y: 157, hp: 30, alive: true, direction: -1 },
    { x: 600, y: 157, hp: 30, alive: true, direction: 1 },
    { x: 830, y: 157, hp: 30, alive: true, direction: -1 },
    { x: 1100, y: 157, hp: 30, alive: true, direction: 1 }
  ];

  function drawEnemy(enemy) {
    if (!enemy.alive) return;

    const x = Math.round(enemy.x - camera.x);
    const y = Math.round(enemy.y);

    // Robot shadow
    rect(x, y + 24, 17, 3, "#080b18");

    // Feet
    rect(x + 2, y + 19, 5, 6, "#343b62");
    rect(x + 10, y + 19, 5, 6, "#343b62");

    // Body
    rect(x + 2, y + 9, 13, 12, "#59647f");
    rect(x + 4, y + 11, 9, 6, "#343b62");

    // Head
    rect(x + 2, y, 13, 10, "#8c9ab1");
    rect(x + 4, y + 3, 9, 3, C.red);
    rect(x + 7, y + 4, 3, 1, C.white);

    // Arms
    rect(x, y + 11, 3, 7, "#77869f");
    rect(x + 14, y + 11, 3, 7, "#77869f");
  }

  function updateEnemies(dt) {
    if (isFinalChapter()) return;

    for (const enemy of enemies) {
      if (!enemy.alive) continue;

      const distance = player.x - enemy.x;

      if (Math.abs(distance) < 85) {
        enemy.x += Math.sign(distance) * 18 * dt;
      }

      if (
        Math.abs(player.x - enemy.x) < 19 &&
        Math.abs(player.y - enemy.y) < 30 &&
        player.invincible <= 0
      ) {
        damagePlayer(10);
      }
    }
  }

  /* ============================================================
     AURIX — FINAL BOSS
  ============================================================ */

  function drawBoss() {
    if (!boss.active) return;

    const x = Math.round(boss.x - camera.x);
    const y = Math.round(boss.y);

    // Energy field
    const pulse = Math.sin(elapsed * 5) * 4;
    rect(x - 9 - pulse, y - 7, 56 + pulse * 2, 78, "#35236c");
    rect(x - 5, y - 4, 48, 72, "#4a2c94");

    // Cape
    rect(x + 4, y + 35, 31, 36, "#21183f");
    rect(x, y + 39, 7, 29, "#38245f");
    rect(x + 32, y + 39, 7, 29, "#38245f");

    // Legs
    rect(x + 8, y + 57, 9, 13, "#17182e");
    rect(x + 23, y + 57, 9, 13, "#17182e");

    // Body
    rect(x + 5, y + 25, 31, 34, "#33265f");
    rect(x + 9, y + 29, 23, 25, "#7044b8");
    rect(x + 17, y + 32, 7, 17, C.cyan);

    // Arms
    rect(x, y + 30, 7, 22, "#6545a2");
    rect(x + 35, y + 30, 7, 22, "#6545a2");

    // Head
    rect(x + 8, y + 5, 25, 22, "#b4b8d9");
    rect(x + 5, y + 10, 31, 13, "#9c9ec7");

    // Crown
    rect(x + 8, y, 5, 9, C.purple);
    rect(x + 18, y - 6, 5, 15, C.cyan);
    rect(x + 28, y, 5, 9, C.purple);

    // Glowing eyes
    rect(x + 12, y + 13, 6, 3, C.red);
    rect(x + 24, y + 13, 6, 3, C.red);

    // Boss energy
    if (boss.attackTime > 0) {
      rect(x - 18, y + 38, 12, 5, C.cyan);
      rect(x - 24, y + 34, 5, 13, C.white);
    }

    if (boss.flash > 0) {
      rect(x + 5, y + 5, 31, 60, "#ffffff66");
    }

    text("AURIX", x + 2, y - 12, C.cyan, 8);
  }

  function startBoss() {
    if (bossStarted) return;

    bossStarted = true;
    boss.active = true;
    boss.x = Math.max(player.x + 105, 290);
    boss.y = 105;
    boss.hp = 100;

    player.x = Math.max(80, player.x);
    player.hp = 100;

    interactionMessage = "AURIX: YOU CANNOT DEFEAT ME.";
    interactionTimer = 4;

    sound("boss");
  }

  function updateBoss(dt) {
    if (!boss.active || gameOver) return;

    boss.attackCooldown -= dt;
    boss.attackTime = Math.max(0, boss.attackTime - dt);
    boss.flash = Math.max(0, boss.flash - dt);

    const distance = player.x - boss.x;

    if (Math.abs(distance) > 53) {
      boss.x += Math.sign(distance) * 30 * dt;
    }

    if (boss.attackCooldown <= 0) {
      boss.attackCooldown = 2.3;
      boss.attackTime = .4;

      sound("attack");

      if (Math.abs(distance) < 135) {
        damagePlayer(22);
      }
    }

    // Alex can strike AURIX, but cannot defeat him.
    if (
      player.attacking &&
      Math.abs(player.x - boss.x) < 42 &&
      Math.abs(player.y - boss.y) < 55
    ) {
      boss.flash = .12;
      boss.hp = Math.max(65, boss.hp - 3);
    }

    // The final story is fixed: AURIX wins.
    if (player.hp <= 0) {
      triggerEnding();
    }
  }

  function triggerEnding() {
    if (gameOver) return;

    gameOver = true;
    endingTimer = 3;

    interactionMessage = "AURIX: THE WORLD IS MINE.";
    interactionTimer = 3;

    sound("defeat");
  }

  /* ============================================================
     PLAYER DAMAGE AND ATTACK
  ============================================================ */

  function damagePlayer(amount) {
    if (player.invincible > 0 || gameOver) return;

    player.hp = Math.max(0, player.hp - amount);
    player.invincible = .75;

    sound("hit");

    if (player.hp <= 0 && boss.active) {
      triggerEnding();
    }
  }

  function attack() {
    if (!running || gameOver) return;

    const now = performance.now();

    if (now - lastAttack < 380) return;

    lastAttack = now;
    player.attacking = true;
    player.attackTime = .18;

    sound("attack");

    if (!boss.active) {
      for (const enemy of enemies) {
        if (
          enemy.alive &&
          Math.abs(player.x - enemy.x) < 32 &&
          Math.abs(player.y - enemy.y) < 35
        ) {
          enemy.hp -= 15;
          sound("hit");

          if (enemy.hp <= 0) {
            enemy.alive = false;
            sound("collect");
          }
        }
      }
    }
  }

  /* ============================================================
     NPC
  ============================================================ */

  function drawNPC() {
    const x = 225 - camera.x;
    const y = 155;

    rect(x + 2, y + 18, 5, 9, "#202b52");
    rect(x + 9, y + 18, 5, 9, "#202b52");

    rect(x + 2, y + 8, 12, 12, "#4b9c83");
    rect(x + 5, y, 8, 9, C.skin);
    rect(x + 4, y - 1, 10, 4, "#47304a");

    rect(x, y + 10, 3, 8, "#4b9c83");
    rect(x + 14, y + 10, 3, 8, "#4b9c83");

    text("E", x + 5, y - 9, C.gold, 9);
  }

  function interact() {
    if (!running || gameOver) return;

    const npcX = 225;

    if (Math.abs(player.x - npcX) < 55 && !isFinalChapter()) {
      interactionMessage = "SURVIVOR: THE MACHINES ARE EVERYWHERE.";
      interactionTimer = 3;
      sound("dialogue");
    } else if (boss.active) {
      interactionMessage = "AURIX: YOUR RESISTANCE IS MEANINGLESS.";
      interactionTimer = 3;
      sound("dialogue");
    } else {
      interactionMessage = "ALEX: I MUST KEEP MOVING.";
      interactionTimer = 2;
    }
  }

  /* ============================================================
     GAME HUD
  ============================================================ */

  function drawHUD() {
    rect(7, 7, 91, 18, "#11162ee8");
    text("ALEX", 13, 19, C.white, 8);

    rect(43, 12, 47, 6, "#482c4c");
    rect(43, 12, 47 * (player.hp / 100), 6, C.red);

    text("HP", 13, 36, "#aab5dd", 7);

    if (boss.active) {
      rect(220, 7, 157, 18, "#11162eee");
      text("AURIX", 226, 19, C.cyan, 8);
      rect(264, 12, 105, 6, "#482c4c");
      rect(264, 12, 105 * (boss.hp / 100), 6, C.purple);
    }

    if (interactionTimer > 0 && interactionMessage) {
      rect(35, 47, 314, 28, "#090d20ee");
      text(interactionMessage.slice(0, 43), 44, 64, C.white, 8);
    }
  }

  /* ============================================================
     FINAL DEFEAT SCREEN
  ============================================================ */

  function drawEnding() {
    rect(0, 0, W, H, "#080a18");
    text("AURIX HAS WON", 105, 79, C.cyan, 17);
    text("ALEX HAS FALLEN", 112, 105, C.white, 10);
    text("THE NEW WORLD BEGINS", 102, 127, C.purple, 9);
    text("HUMANITY'S FINAL CHAPTER", 94, 151, "#9da6ca", 8);
  }

  /* ============================================================
     PHYSICS AND PLAYER UPDATE
  ============================================================ */

  function updatePlayer(dt) {
    if (gameOver) return;

    const left = keys.ArrowLeft || keys.KeyA;
    const right = keys.ArrowRight || keys.KeyD;

    player.vx = 0;

    if (left) {
      player.vx = -player.speed;
      player.facing = -1;
    }

    if (right) {
      player.vx = player.speed;
      player.facing = 1;
    }

    player.x += player.vx * dt;
    player.x = Math.max(5, Math.min(WORLD_WIDTH - player.w, player.x));

    if (player.vx !== 0) {
      player.walkTime += dt;
    }

    player.vy += 560 * dt;
    player.y += player.vy * dt;

    if (player.y + player.h >= GROUND) {
      if (!player.grounded && player.vy > 100) {
        sound("land");
      }

      player.y = GROUND - player.h;
      player.vy = 0;
      player.grounded = true;
    } else {
      player.grounded = false;
    }

    player.attackTime = Math.max(0, player.attackTime - dt);
    player.attacking = player.attackTime > 0;
    player.invincible = Math.max(0, player.invincible - dt);

    if (player.x > 1650 && isFinalChapter() && !bossStarted) {
      startBoss();
    }

    if (boss.active && player.x > boss.x + 45) {
      player.x = boss.x + 45;
    }

    camera.x = Math.max(0, Math.min(WORLD_WIDTH - W, player.x - 135));
    cameraX = camera.x;
  }

  /* ============================================================
     MAIN UPDATE
  ============================================================ */

  function update(dt) {
    elapsed += dt;

    if (interactionTimer > 0) {
      interactionTimer -= dt;
    }

    updatePlayer(dt);
    updateEnemies(dt);
    updateBoss(dt);

    if (gameOver) {
      endingTimer -= dt;

      if (endingTimer <= 0) {
        showGameEnding();
      }
    }
  }

  /* ============================================================
     DRAW EVERYTHING
  ============================================================ */

  function render() {
    if (gameOver) {
      drawEnding();
      return;
    }

    drawBackground();
    drawWorldObjects();

    if (!isFinalChapter()) {
      drawNPC();
    }

    for (const enemy of enemies) {
      drawEnemy(enemy);
    }

    drawBoss();
    drawAlex();
    drawHUD();

    if (isFinalChapter() && !boss.active) {
      text("FIND AURIX", 145, 105, C.gold, 10);
    }

    // Pixel-art frame border
    ctx.strokeStyle = "#59668c";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, W - 2, H - 2);
  }

  /* ============================================================
     GAME LOOP
  ============================================================ */

  function loop(time) {
    if (!running) return;

    const dt = Math.min((time - previousTime) / 1000 || 0, .04);
    previousTime = time;

    update(dt);
    render();

    animationId = requestAnimationFrame(loop);
  }

  function startEngine() {
    if (running) return;

    currentChapter = getChapter();

    running = true;
    gameOver = false;
    bossStarted = false;
    elapsed = 0;

    player.x = 45;
    player.y = GROUND - player.h;
    player.vx = 0;
    player.vy = 0;
    player.hp = 100;
    player.invincible = 0;

    boss.active = false;
    boss.hp = 100;
    boss.attackCooldown = 2;

    camera.x = 0;
    cameraX = 0;

    for (const enemy of enemies) {
      enemy.alive = true;
      enemy.hp = 30;
    }

    previousTime = performance.now();

    if (locationLabel) {
      locationLabel.textContent = isFinalChapter()
        ? "AURIX'S FINAL DOMAIN"
        : "ABANDONED CITY";
    }

    animationId = requestAnimationFrame(loop);
  }

  function stopEngine() {
    running = false;
    cancelAnimationFrame(animationId);
    animationId = 0;
  }

  /* ============================================================
     ENDING CONNECTION
  ============================================================ */

  function showGameEnding() {
    stopEngine();

    const ending = document.getElementById("gameComplete");
    const story = document.getElementById("storyScreen");

    if (story) story.classList.remove("active");
    if (ending) ending.classList.add("active");

    const endingText = document.getElementById("endingText");

    if (endingText) {
      endingText.textContent =
        "Alex fought until the very end. But AURIX was stronger. The resistance fell, humanity's last hope disappeared, and AURIX created a new world under its control.";
    }

    sound("defeat");
  }

  /* ============================================================
     KEYBOARD CONTROLS
  ============================================================ */

  window.addEventListener("keydown", event => {
    const code = event.code;

    if (
      ["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(code) &&
      running
    ) {
      event.preventDefault();
    }

    keys[code] = true;

    if (!running || gameOver) return;

    if (
      code === "Space" ||
      code === "ArrowUp" ||
      code === "KeyW"
    ) {
      if (player.grounded) {
        player.vy = player.jumpPower;
        player.grounded = false;
        sound("jump");
      }
    }

    if (code === "KeyX" || code === "KeyJ") {
      attack();
    }

    if (code === "KeyE") {
      interact();
    }
  });

  window.addEventListener("keyup", event => {
    keys[event.code] = false;
  });

  window.addEventListener("blur", () => {
    for (const key in keys) {
      keys[key] = false;
    }
  });

  /* ============================================================
     FULLSCREEN
  ============================================================ */

  if (fullscreenButton) {
    fullscreenButton.addEventListener("click", async () => {
      try {
        if (!document.fullscreenElement) {
          await storyScreen.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch (error) {
        console.error("Fullscreen unavailable:", error);
      }
    });

    document.addEventListener("fullscreenchange", () => {
      fullscreenButton.textContent = document.fullscreenElement
        ? "⛶ EXIT FULL SCREEN"
        : "⛶ FULL SCREEN";
    });
  }

  /* ============================================================
     SCREEN VISIBILITY
  ============================================================ */

  const observer = new MutationObserver(() => {
    if (storyScreen.classList.contains("active")) {
      startEngine();
    } else {
      stopEngine();
    }
  });

  observer.observe(storyScreen, {
    attributes: true,
    attributeFilter: ["class"]
  });

  // Start if the story screen is already active.
  if (storyScreen.classList.contains("active")) {
    startEngine();
  }

  /* ============================================================
     CLEANUP
  ============================================================ */

  window.addEventListener("pagehide", stopEngine);

})();
