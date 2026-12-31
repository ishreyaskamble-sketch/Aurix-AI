/* ============================================================
   AURIX: THE LAST HUMANITY
   RETRO PLATFORM ENGINE V4
============================================================ */

(() => {
  "use strict";

  const screen = document.getElementById("storyScreen");
  const scene = document.getElementById("storyScene");

  if (!screen || !scene) {
    console.error("AURIX: Missing story screen or scene.");
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.id = "aurixPlatformCanvas";
  canvas.width = 640;
  canvas.height = 360;

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  scene.style.position = "relative";
  scene.style.overflow = "hidden";
  scene.appendChild(canvas);

  const content = screen.querySelector(".story-content");
  if (content) content.style.display = "none";

  const W = 640;
  const H = 360;
  const WORLD = 3200;
  const FLOOR = 306;

  let running = false;
  let raf = 0;
  let last = 0;
  let chapter = 1;
  let camera = 0;
  let gameOver = false;
  let cleared = false;
  let message = "";
  let messageTime = 0;
  let attackTime = 0;
  let invulnerable = 0;
  let interactLock = false;

  const keys = {};

  const player = {
    x: 65,
    y: 250,
    w: 22,
    h: 42,
    vx: 0,
    vy: 0,
    hp: 100,
    facing: 1,
    grounded: false,
    frame: 0
  };

  let enemies = [];
  let batteries = [];
  let platforms = [];

  const palette = [
    { sky: "#10152c", far: "#202944", ground: "#29324a", light: "#68e7ff" },
    { sky: "#101d24", far: "#1d3840", ground: "#2c4145", light: "#70e8c9" },
    { sky: "#170f27", far: "#332345", ground: "#392a48", light: "#ce8bff" },
    { sky: "#080e1b", far: "#172a43", ground: "#1c3040", light: "#61dfff" }
  ];

  let colors = palette[0];

  function audio(name) {
    if (window.RetroAudio) window.RetroAudio.play(name);
  }

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  }

  function write(value, x, y, size, color) {
    ctx.fillStyle = color;
    ctx.font = "bold " + size + "px monospace";
    ctx.fillText(value, x, y);
  }

  function say(value, duration = 180) {
    message = value;
    messageTime = duration;
  }

  function createLevel() {
    colors = palette[(chapter - 1) % palette.length];

    platforms = [
      { x: 0, y: FLOOR, w: WORLD, h: 80 },
      { x: 350, y: 250, w: 100, h: 12 },
      { x: 650, y: 220, w: 110, h: 12 },
      { x: 950, y: 250, w: 110, h: 12 },
      { x: 1300, y: 215, w: 110, h: 12 },
      { x: 1630, y: 250, w: 120, h: 12 },
      { x: 1980, y: 220, w: 110, h: 12 },
      { x: 2300, y: 250, w: 120, h: 12 },
      { x: 2650, y: 215, w: 120, h: 12 }
    ];

    enemies = [];

    for (let i = 0; i < 9; i++) {
      enemies.push({
        x: 420 + i * 310,
        y: FLOOR - 30,
        w: 24,
        h: 30,
        hp: 2,
        alive: true,
        direction: i % 2 ? -1 : 1,
        speed: 0.55 + (chapter % 3) * 0.1
      });
    }

    batteries = [550, 920, 1350, 1780, 2240, 2730].map(x => ({
      x,
      y: FLOOR - 24,
      taken: false
    }));

    player.x = 65;
    player.y = 250;
    player.vx = 0;
    player.vy = 0;
    player.hp = 100;
    player.facing = 1;
    player.grounded = false;
    player.frame = 0;

    camera = 0;
    attackTime = 0;
    invulnerable = 0;
    gameOver = false;
    cleared = false;
  }

  function damage(amount) {
    if (invulnerable > 0 || gameOver) return;

    player.hp -= amount;
    invulnerable = 65;
    audio("hit");

    if (player.hp <= 0) {
      player.hp = 0;
      gameOver = true;
      say("ALEX HAS FALLEN.", 999999);
    }
  }

  function attack() {
    if (attackTime > 0 || gameOver || cleared) return;

    attackTime = 14;
    audio("attack");

    const left = player.facing === 1
      ? player.x + player.w
      : player.x - 35;

    for (const enemy of enemies) {
      if (!enemy.alive) continue;

      const close =
        left < enemy.x + enemy.w &&
        left + 35 > enemy.x &&
        Math.abs(player.y - enemy.y) < 35;

      if (close) {
        enemy.hp--;

        if (enemy.hp <= 0) {
          enemy.alive = false;
          audio("enemy");
          say("ROBOT DESTROYED.");
        } else {
          audio("hit");
        }
      }
    }
  }

  function nextLevel() {
    if (!cleared) return;

    if (chapter >= 20) {
      if (window.AurixStory) {
        window.AurixStory.completeGame();
      }
      return;
    }

    chapter++;

    if (window.AurixStory) {
      window.AurixStory.startChapter(chapter - 1);
    } else {
      createLevel();
    }

    say("CHAPTER " + chapter);
  }

  function interact() {
    if (gameOver) return;

    if (cleared) {
      nextLevel();
      return;
    }

    if (player.x >= WORLD - 150) {
      cleared = true;
      say("AREA CLEARED - PRESS E", 999999);
      audio("confirm");
      return;
    }

    say("ALEX: I NEED TO FIND A WAY FORWARD.");
    audio("talk");
  }

  function keyDown(e) {
    const k = e.key.toLowerCase();

    if (["arrowleft", "arrowright", "arrowup", " "].includes(k)) {
      e.preventDefault();
    }

    keys[k] = true;

    if (!running) return;

    if (
      (k === " " || k === "w" || k === "arrowup") &&
      player.grounded && !gameOver && !cleared
    ) {
      player.vy = -8.5;
      player.grounded = false;
      audio("jump");
    }

    if (k === "x" || k === "j") attack();

    if (k === "e" && !interactLock) {
      interactLock = true;
      interact();
    }

    if (k === "r" && gameOver) {
      createLevel();
      say("TRY AGAIN, ALEX.");
    }
  }

  function keyUp(e) {
    const k = e.key.toLowerCase();
    keys[k] = false;

    if (k === "e") interactLock = false;
  }

  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);

  function update(dt) {
    if (!running || gameOver || cleared) return;

    const step = Math.min(dt / 16.67, 2);

    if (keys.d || keys.arrowright) {
      player.vx = 2.6;
      player.facing = 1;
    } else if (keys.a || keys.arrowleft) {
      player.vx = -2.6;
      player.facing = -1;
    } else {
      player.vx *= 0.75;
    }

    player.x = Math.max(
      0,
      Math.min(WORLD - player.w, player.x + player.vx * step)
    );

    const oldBottom = player.y + player.h;

    player.vy = Math.min(10, player.vy + 0.42 * step);
    player.y += player.vy * step;
    player.grounded = false;

    for (const p of platforms) {
      const horizontal =
        player.x + player.w > p.x &&
        player.x < p.x + p.w;

      if (
        horizontal &&
        oldBottom <= p.y &&
        player.y + player.h >= p.y &&
        player.vy >= 0
      ) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.grounded = true;
      }
    }

    if (player.y > H + 80) {
      damage(20);
      player.y = 180;
      player.vy = 0;
    }

    for (const enemy of enemies) {
      if (!enemy.alive) continue;

      const distance = player.x - enemy.x;

      if (Math.abs(distance) < 190) {
        enemy.direction = distance > 0 ? 1 : -1;
        enemy.x += enemy.direction * enemy.speed * step;
      }

      if (
        Math.abs(distance) < 28 &&
        player.y + player.h > enemy.y &&
        invulnerable <= 0
      ) {
        damage(12);
        player.vy = -3;
      }
    }

    for (const battery of batteries) {
      if (battery.taken) continue;

      if (
        Math.abs(player.x - battery.x) < 25 &&
        Math.abs(player.y - battery.y) < 40
      ) {
        battery.taken = true;
        player.hp = Math.min(100, player.hp + 20);
        audio("confirm");
        say("ENERGY FOUND +20 HP");
      }
    }

    if (attackTime > 0) attackTime -= step;
    if (invulnerable > 0) invulnerable -= step;
    if (messageTime > 0) messageTime -= step;

    player.frame += Math.abs(player.vx) * 0.1 * step;

    camera = Math.max(0, Math.min(WORLD - W, player.x - 240));

    if (player.x >= WORLD - 80) {
      cleared = true;
      say("AREA CLEARED - PRESS E", 999999);
    }
  }

  function drawBackground() {
    rect(0, 0, W, H, colors.sky);

    for (let i = 0; i < 70; i++) {
      const x = (i * 97 - camera * 0.15 + W * 5) % W;
      const y = (i * 43) % 165;
      rect(x, y, 2, 2, "#7b8bab");
    }

    for (let i = 0; i < 25; i++) {
      const x = i * 115 - (camera * 0.28) % 115;
      const height = 90 + (i * 37) % 100;

      rect(x, FLOOR - height, 80, height, colors.far);

      for (let wy = FLOOR - height + 18; wy < FLOOR - 10; wy += 22) {
        for (let wx = x + 12; wx < x + 75; wx += 20) {
          rect(wx, wy, 5, 8, colors.light);
        }
      }
    }

    rect(0, FLOOR, W, H - FLOOR, colors.ground);
    rect(0, FLOOR, W, 3, colors.light);

    for (let x = 0; x < W; x += 32) {
      rect(x - camera % 32, FLOOR + 15, 18, 2, "#4a526a");
    }
  }

  function drawPlatforms() {
    for (const p of platforms) {
      const x = p.x - camera;

      if (x < -p.w || x > W) continue;

      rect(x, p.y, p.w, p.h, "#424c67");
      rect(x, p.y, p.w, 3, colors.light);
    }
  }

  function drawAlex() {
    const x = Math.floor(player.x - camera);
    const y = Math.floor(player.y);
    const leg = Math.floor(player.frame) % 2;

    if (invulnerable > 0 && Math.floor(invulnerable / 5) % 2) {
      return;
    }

    rect(x + 5, y, 14, 7, "#242034");
    rect(x + 6, y + 7, 12, 11, "#e3aa80");
    rect(x + 14, y + 11, 3, 2, "#171321");

    rect(x + 4, y + 18, 16, 15, "#315d92");
    rect(x + 8, y + 20, 3, 10, "#9cc4df");

    rect(x + 1, y + 20, 4, 11, "#e3aa80");
    rect(x + 19, y + 20, 4, 11, "#e3aa80");

    rect(x + 5, y + 32, 5, 8 + leg, "#26253a");
    rect(x + 14, y + 32, 5, 9 - leg, "#26253a");

    rect(x + 3, y + 40 + leg, 8, 3, "#090c16");
    rect(x + 13, y + 40 - leg, 8, 3, "#090c16");

    if (attackTime > 0) {
      const ax = player.facing === 1 ? x + 22 : x - 25;
      rect(ax, y + 18, 25, 4, "#eaffff");
    }
  }

  function drawEnemy(enemy) {
    if (!enemy.alive) return;

    const x = enemy.x - camera;
    const y = enemy.y;

    if (x < -30 || x > W + 30) return;

    rect(x + 3, y + 7, 19, 20, "#818ba0");
    rect(x + 3, y, 19, 12, "#a5aec0");
    rect(x + 6, y + 4, 13, 4, "#22283c");
    rect(x + 9, y + 5, 7, 3, "#ff506b");
    rect(x + 5, y + 27, 5, 4, "#434b63");
    rect(x + 15, y + 27, 5, 4, "#434b63");
  }

  function drawBatteries() {
    for (const b of batteries) {
      if (b.taken) continue;

      const x = b.x - camera;

      if (x < -20 || x > W + 20) continue;

      rect(x, b.y, 12, 17, "#a8f6ff");
      rect(x + 3, b.y + 4, 6, 9, "#3fc6df");
    }
  }

  function drawExit() {
    const x = WORLD - 90 - camera;

    rect(x, FLOOR - 75, 42, 75, "#202c48");
    rect(x + 5, FLOOR - 70, 32, 65, "#111a30");
    rect(x + 16, FLOOR - 52, 10, 4, colors.light);

    write("EXIT", x + 5, FLOOR - 83, 9, colors.light);
  }

  function drawHUD() {
    rect(8, 8, 165, 44, "#080b18");
    write("ALEX", 16, 21, 9, "#ffffff");
    rect(16, 29, 125, 7, "#343b52");
    rect(16, 29, 125 * player.hp / 100, 7, "#ed506a");
    write("HP " + player.hp, 145, 36, 8, "#ffffff");

    rect(W - 150, 8, 142, 44, "#080b18");
    write("CHAPTER " + chapter, W - 140, 22, 9, colors.light);
    write("AURIX SYSTEM", W - 140, 38, 8, "#ffffff");

    write("A/D MOVE  SPACE JUMP  X ATTACK  E ACTION", 12, H - 9, 8, "#ffffff");
  }

  function drawMessage() {
    if (messageTime <= 0 || !message) return;

    const width = Math.min(570, message.length * 8 + 35);
    const x = (W - width) / 2;

    rect(x, 65, width, 35, "#080b18");
    rect(x, 65, width, 2, colors.light);
    write(message, x + 12, 87, 10, "#ffffff");
  }

  function drawDarkness() {
    const px = player.x - camera + 11;
    const py = player.y + 20;

    const gradient = ctx.createRadialGradient(px, py, 30, px, py, 235);
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(0.55, "rgba(0,0,0,0.18)");
    gradient.addColorStop(1, "rgba(0,0,0,0.75)");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
  }

  function drawOverlay() {
    if (!gameOver && !cleared) return;

    rect(0, 0, W, H, "rgba(0,0,0,0.82)");

    if (gameOver) {
      write("SIGNAL LOST", 230, 145, 27, "#ff526b");
      write("ALEX HAS BEEN DEFEATED", 210, 180, 12, "#ffffff");
      write("PRESS R TO RESTART", 220, 220, 12, "#68e7ff");
    }

    if (cleared) {
      write("AREA CLEARED", 225, 145, 25, "#68e7ff");
      write("PRESS E TO CONTINUE", 210, 190, 12, "#ffffff");
    }
  }

  function render() {
    drawBackground();
    drawPlatforms();
    drawBatteries();

    for (const enemy of enemies) {
      drawEnemy(enemy);
    }

    drawExit();
    drawAlex();
    drawDarkness();
    drawHUD();
    drawMessage();
    drawOverlay();
  }

  function loop(time) {
    if (!running) return;

    const dt = last ? time - last : 16.67;
    last = time;

    update(dt);
    render();

    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (running) return;

    running = true;
    last = 0;

    if (window.RetroAudio) {
      window.RetroAudio.resume();
      window.RetroAudio.startMusic();
    }

    raf = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function startLevel() {
    const current = window.AurixStory?.getChapter?.();

    if (current && current.number) {
      chapter = current.number;
    }

    createLevel();
    start();
    say("CHAPTER " + chapter);
  }

  window.addEventListener("aurix:chapterstart", event => {
    const number = event.detail?.chapter;

    if (number) chapter = number;

    createLevel();

    if (screen.classList.contains("active")) {
      start();
    }
  });

  window.addEventListener("aurix:gameexit", stop);

  const observer = new MutationObserver(() => {
    if (screen.classList.contains("active")) {
      if (!running) startLevel();
    } else {
      stop();
    }
  });

  observer.observe(screen, {
    attributes: true,
    attributeFilter: ["class"]
  });

  const fullscreen = document.getElementById("fullscreenGame");

  if (fullscreen) {
    fullscreen.addEventListener("click", async () => {
      try {
        if (!document.fullscreenElement) {
          await screen.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch (error) {
        console.warn("Fullscreen failed:", error);
      }
    });
  }

  window.AurixPlatform = {
    start,
    stop,
    restart: createLevel,
    getPlayer: () => player,
    getChapter: () => chapter
  };

  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.display = "block";
  canvas.style.imageRendering = "pixelated";

  console.log("AURIX PLATFORM ENGINE READY");

})();
```
