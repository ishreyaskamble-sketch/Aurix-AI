```javascript
/* ============================================================
   AURIX: THE LAST HUMANITY
   90s RETRO PIXEL HORROR PLATFORMER
   PLATFORM ENGINE V2
============================================================ */

(() => {
  "use strict";

  const canvas = document.createElement("canvas");
  canvas.id = "aurixPlatformCanvas";
  canvas.width = 640;
  canvas.height = 360;

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const screen = document.getElementById("storyScreen");
  const scene = document.getElementById("storyScene");

  if (!screen || !scene) {
    console.error("AURIX: Game elements not found.");
    return;
  }

  // Remove an older game canvas.
  const oldCanvas = scene.querySelector("#aurixPlatformCanvas");
  if (oldCanvas) oldCanvas.remove();

  scene.appendChild(canvas);

  // Hide the book-style dialogue panel during gameplay.
  const storyContent = screen.querySelector(".story-content");
  if (storyContent) storyContent.style.display = "none";

  const W = 640;
  const H = 360;
  const WORLD = 3200;
  const FLOOR = 306;

  let running = false;
  let animation = 0;
  let lastTime = 0;
  let camera = 0;
  let chapter = 1;
  let gameOver = false;
  let levelComplete = false;
  let message = "";
  let messageTimer = 0;
  let attackTimer = 0;
  let invincibleTimer = 0;
  let shake = 0;
  let interactPressed = false;

  const keys = Object.create(null);

  const player = {
    x: 70,
    y: 250,
    w: 22,
    h: 42,
    vx: 0,
    vy: 0,
    speed: 2.5,
    jump: -8.5,
    hp: 100,
    facing: 1,
    grounded: false,
    attacking: false,
    frame: 0
  };

  let platforms = [];
  let enemies = [];
  let decorations = [];
  let batteries = [];
  let collected = 0;

  const themes = [
    {
      name: "ABANDONED CITY",
      sky: "#11152e",
      far: "#202744",
      near: "#151c35",
      ground: "#252b43",
      light: "#63d9ed",
      danger: "#f04e68"
    },
    {
      name: "RESEARCH FACILITY",
      sky: "#101b24",
      far: "#1b343b",
      near: "#13272d",
      ground: "#263c40",
      light: "#7ce9d3",
      danger: "#ff6b63"
    },
    {
      name: "UNDERGROUND",
      sky: "#100f20",
      far: "#29203c",
      near: "#1a142c",
      ground: "#30233d",
      light: "#c28aff",
      danger: "#ff496d"
    },
    {
      name: "THE DEAD NETWORK",
      sky: "#080e1b",
      far: "#172b42",
      near: "#102034",
      ground: "#1c3040",
      light: "#5be6ff",
      danger: "#ff405b"
    }
  ];

  let theme = themes[0];

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  function audio(name) {
    if (window.RetroAudio) {
      window.RetroAudio.play(name);
    }
  }

  function showMessage(text, duration = 180) {
    message = text;
    messageTimer = duration;
  }

  function resetPlayer() {
    player.x = 70;
    player.y = 250;
    player.vx = 0;
    player.vy = 0;
    player.hp = 100;
    player.facing = 1;
    player.grounded = false;
    player.attacking = false;
    player.frame = 0;

    camera = 0;
    attackTimer = 0;
    invincibleTimer = 0;
    gameOver = false;
    levelComplete = false;
  }

  function createLevel() {
    theme = themes[(chapter - 1) % themes.length];

    platforms = [
      { x: 0, y: FLOOR, w: WORLD, h: 80 },
      { x: 330, y: 250, w: 100, h: 14 },
      { x: 570, y: 220, w: 110, h: 14 },
      { x: 900, y: 255, w: 120, h: 14 },
      { x: 1190, y: 220, w: 100, h: 14 },
      { x: 1500, y: 250, w: 120, h: 14 },
      { x: 1800, y: 215, w: 120, h: 14 },
      { x: 2120, y: 250, w: 130, h: 14 },
      { x: 2450, y: 220, w: 130, h: 14 },
      { x: 2780, y: 250, w: 120, h: 14 }
    ];

    enemies = [];

    const enemyPositions = [
      470, 760, 1080, 1370, 1680,
      1980, 2290, 2600, 2910
    ];

    enemyPositions.forEach((x, i) => {
      enemies.push({
        x,
        y: FLOOR - 30,
        w: 24,
        h: 30,
        hp: chapter >= 20 ? 3 : 2,
        speed: 0.5 + (chapter % 3) * 0.12,
        direction: i % 2 ? -1 : 1,
        alive: true,
        alert: false
      });
    });

    batteries = [420, 850, 1260, 1740, 2210, 2700].map(x => ({
      x,
      y: FLOOR - 25,
      taken: false
    }));

    decorations = [];

    for (let x = 0; x < WORLD; x += 85) {
      decorations.push({
        x,
        type: Math.floor(Math.random() * 5),
        height: 35 + Math.random() * 100
      });
    }

    collected = 0;
    resetPlayer();
  }

  // ----------------------------------------------------------
  // INPUT
  // ----------------------------------------------------------

  function keyDown(e) {
    const key = e.key.toLowerCase();

    if (
      ["arrowleft", "arrowright", "arrowup", " "].includes(key)
    ) {
      e.preventDefault();
    }

    keys[key] = true;

    if (!running) return;

    if ((key === " " || key === "w" || key === "arrowup") &&
        player.grounded && !gameOver && !levelComplete) {
      player.vy = player.jump;
      player.grounded = false;
      audio("jump");
    }

    if ((key === "x" || key === "j") &&
        !gameOver && !levelComplete && attackTimer <= 0) {
      attackTimer = 14;
      player.attacking = true;
      audio("attack");
    }

    if (key === "e" && !interactPressed) {
      interactPressed = true;
      interact();
    }

    if (key === "r" && gameOver) {
      createLevel();
      showMessage("TRY AGAIN, ALEX.");
    }
  }

  function keyUp(e) {
    const key = e.key.toLowerCase();
    keys[key] = false;

    if (key === "e") interactPressed = false;
  }

  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);

  function interact() {
    if (gameOver || levelComplete) return;

    if (player.x > WORLD - 160) {
      finishLevel();
      return;
    }

    showMessage("ALEX: THERE IS SOMETHING WRONG HERE...");
    audio("talk");
  }

  // ----------------------------------------------------------
  // GAME UPDATE
  // ----------------------------------------------------------

  function update(dt) {
    if (!running || gameOver || levelComplete) return;

    const step = Math.min(dt / 16.67, 2);

    if (keys["arrowright"] || keys["d"]) {
      player.vx = player.speed;
      player.facing = 1;
    } else if (keys["arrowleft"] || keys["a"]) {
      player.vx = -player.speed;
      player.facing = -1;
    } else {
      player.vx *= 0.7;
    }

    player.x += player.vx * step;
    player.x = clamp(player.x, 0, WORLD - player.w);

    // Gravity.
    player.vy += 0.42 * step;
    player.vy = Math.min(player.vy, 10);

    const previousBottom = player.y + player.h;
    player.y += player.vy * step;
    player.grounded = false;

    for (const p of platforms) {
      const horizontal =
        player.x + player.w > p.x &&
        player.x < p.x + p.w;

      const crossedTop =
        previousBottom <= p.y &&
        player.y + player.h >= p.y;

      if (horizontal && crossedTop && player.vy >= 0) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.grounded = true;
      }
    }

    // Fall recovery.
    if (player.y > H + 100) {
      damagePlayer(20);
      player.y = 180;
      player.vy = 0;
    }

    // Enemy movement.
    for (const enemy of enemies) {
      if (!enemy.alive) continue;

      const distance = player.x - enemy.x;

      if (Math.abs(distance) < 190) {
        enemy.alert = true;
        enemy.direction = distance > 0 ? 1 : -1;
      }

      if (enemy.alert) {
        enemy.x += enemy.direction * enemy.speed * step;
      }

      enemy.x = clamp(enemy.x, 0, WORLD - enemy.w);

      if (Math.abs(distance) < 28 &&
          player.y + player.h > enemy.y + 5) {
        if (invincibleTimer <= 0) {
          damagePlayer(12);
          player.vx = distance > 0 ? -4 : 4;
          player.vy = -3;
        }
      }

      // Attack collision.
      if (attackTimer > 0) {
        const attackX = player.facing === 1
          ? player.x + player.w
          : player.x - 35;

        if (
          attackX < enemy.x + enemy.w &&
          attackX + 35 > enemy.x &&
          player.y < enemy.y + enemy.h &&
          player.y + player.h > enemy.y
        ) {
          enemy.hp--;

          if (enemy.hp <= 0) {
            enemy.alive = false;
            audio("enemy");
            showMessage("ROBOT DESTROYED.");
          } else {
            audio("hit");
          }
        }
      }
    }

    // Batteries.
    for (const battery of batteries) {
      if (battery.taken) continue;

      const dx = Math.abs(player.x - battery.x);
      const dy = Math.abs(player.y - battery.y);

      if (dx < 25 && dy < 40) {
        battery.taken = true;
        player.hp = Math.min(100, player.hp + 20);
        collected++;
        audio("confirm");
        showMessage("ENERGY FOUND +20 HEALTH");
      }
    }

    if (attackTimer > 0) attackTimer -= step;
    else player.attacking = false;

    if (invincibleTimer > 0) invincibleTimer -= step;
    if (messageTimer > 0) messageTimer -= step;
    if (shake > 0) shake -= step;

    player.frame += Math.abs(player.vx) * 0.1 * step;

    // Camera follows Alex.
    camera = clamp(
      player.x - W * 0.38,
      0,
      WORLD - W
    );

    // Chapter exit.
    if (player.x >= WORLD - 90) {
      showMessage("ALEX: WHAT IS WAITING FOR ME?");
    }
  }

  function damagePlayer(amount) {
    if (invincibleTimer > 0 || gameOver) return;

    player.hp -= amount;
    invincibleTimer = 65;
    shake = 8;
    audio("hit");

    if (player.hp <= 0) {
      player.hp = 0;
      gameOver = true;
      showMessage("ALEX HAS FALLEN.");
    }
  }

  function finishLevel() {
    if (levelComplete) return;

    levelComplete = true;
    showMessage("AREA CLEARED. PRESS E TO CONTINUE.", 999999);
    audio("confirm");
  }

  function nextLevel() {
    if (!levelComplete) return;

    if (chapter >= 20) {
      if (window.AurixStory &&
          typeof window.AurixStory.completeGame === "function") {
        window.AurixStory.completeGame();
      } else {
        showMessage("AURIX HAS WON. HUMANITY IS LOST.", 999999);
      }
      return;
    }

    chapter++;

    if (window.AurixStory &&
        typeof window.AurixStory.startChapter === "function") {
      window.AurixStory.startChapter(chapter - 1);
    }

    createLevel();
    showMessage("CHAPTER " + String(chapter).padStart(2, "0"));
  }

  // ----------------------------------------------------------
  // PIXEL DRAWING
  // ----------------------------------------------------------

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  }

  function text(str, x, y, size, color) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px monospace`;
    ctx.fillText(str, x, y);
  }

  function drawBackground() {
    rect(0, 0, W, H, theme.sky);

    // Stars / distant lights.
    for (let i = 0; i < 65; i++) {
      const x = (i * 97 - camera * 0.15) % W;
      const y = 15 + (i * 43) % 155;
      rect((x + W) % W, y, 1, 1, "#7787ad");
    }

    // Far buildings.
    for (let i = 0; i < 24; i++) {
      const x = i * 115 - (camera * 0.28) % 115;
      const h = 100 + (i * 37) % 100;

      rect(x, FLOOR - h, 80, h, theme.far);
      rect(x + 5, FLOOR - h + 8, 70, 3, "#34405e");

      for (let wy = FLOOR - h + 20; wy < FLOOR - 10; wy += 19) {
        for (let wx = x + 12; wx < x + 75; wx += 18) {
          if ((wx + wy + i) % 3 !== 0) {
            rect(wx, wy, 5, 8, theme.light);
          }
        }
      }
    }

    // Near silhouettes.
    for (let i = 0; i < 15; i++) {
      const x = i * 150 - (camera * 0.55) % 150;
      const h = 50 + (i * 29) % 75;
      rect(x, FLOOR - h, 100, h, theme.near);
      rect(x + 10, FLOOR - h + 10, 5, 6, "#44506d");
      rect(x + 28, FLOOR - h + 10, 5, 6, "#44506d");
    }

    // Ground.
    rect(0, FLOOR, W, H - FLOOR, theme.ground);
    rect(0, FLOOR, W, 3, "#68728f");

    for (let x = 0; x < W; x += 32) {
      rect(x - (camera % 32), FLOOR + 12, 20, 2, "#3e4764");
      rect(x - (camera % 32) + 8, FLOOR + 25, 13, 2, "#424c69");
    }

    // Fog.
    const fog = ctx.createLinearGradient(0, 180, 0, 340);
    fog.addColorStop(0, "rgba(100,120,170,0)");
    fog.addColorStop(1, "rgba(100,120,170,0.10)");
    ctx.fillStyle = fog;
    ctx.fillRect(0, 180, W, 180);
  }

  function drawPlatforms() {
    for (const p of platforms) {
      const x = p.x - camera;

      if (x > W || x + p.w < 0) continue;

      rect(x, p.y, p.w, p.h, "#38405b");
      rect(x, p.y, p.w, 3, theme.light);
      rect(x + 5, p.y + 8, p.w - 10, 2, "#1a2036");
    }
  }

  function drawAlex() {
    const x = Math.floor(player.x - camera);
    const y = Math.floor(player.y);

    if (invincibleTimer > 0 && Math.floor(invincibleTimer / 5) % 2) {
      return;
    }

    const walking = Math.abs(player.vx) > 0.3;
    const leg = walking ? Math.floor(player.frame) % 2 : 0;

    // Shadow.
    rect(x - 3, y + player.h, 28, 3, "#080b18");

    // Hair.
    rect(x + 5, y + 1, 13, 7, "#25213a");
    rect(x + 3, y + 6, 17, 4, "#25213a");

    // Face.
    rect(x + 6, y + 8, 12, 10, "#e5a77d");
    rect(x + (player.facing === 1 ? 14 : 7), y + 11, 3, 2, "#11111c");

    // Jacket.
    rect(x + 4, y + 18, 16, 15, "#315d92");
    rect(x + 4, y + 18, 4, 13, "#62a5cf");
    rect(x + 9, y + 20, 2, 10, "#a8c9d8");

    // Arms.
    rect(x + 1, y + 20, 4, 11, "#d49b7b");
    rect(x + 19, y + 20, 4, 11, "#d49b7b");

    // Legs.
    rect(x + 5, y + 32, 5, 8 + leg, "#25283e");
    rect(x + 14, y + 32, 5, 8 + (1 - leg), "#25283e");

    rect(x + 3, y + 39 + leg, 8, 3, "#080b18");
    rect(x + 13, y + 39 + (1 - leg), 8, 3, "#080b18");

    // Attack effect.
    if (player.attacking) {
      const ax = player.facing === 1 ? x + 22 : x - 24;
      rect(ax, y + 17, 25, 4, "#e8faff");
      rect(ax + 6, y + 12, 14, 3, theme.light);
      rect(ax + 6, y + 24, 14, 3, theme.light);
    }
  }

  function drawEnemy(enemy) {
    if (!enemy.alive) return;

    const x = Math.floor(enemy.x - camera);
    const y = Math.floor(enemy.y);

    if (x < -40 || x > W + 40) return;

    // Metal body.
    rect(x + 4, y + 8, 17, 19, "#727b91");
    rect(x + 2, y + 12, 21, 11, "#9ca6b9");

    // Head.
    rect(x + 3, y, 19, 12, "#929bad");
    rect(x + 5, y + 3, 15, 5, "#20263b");

    // Red sensor.
    rect(x + 9, y + 4, 7, 3, "#ff526d");

    // Legs.
    rect(x + 5, y + 27, 5, 4, "#444d65");
    rect(x + 15, y + 27, 5, 4, "#444d65");

    if (enemy.alert) {
      text("!", x + 8, y - 7, 12, theme.danger);
    }
  }

  function drawBatteries() {
    for (const battery of batteries) {
      if (battery.taken) continue;

      const x = battery.x - camera;
      if (x < -20 || x > W + 20) continue;

      rect(x, battery.y, 12, 16, "#b7f7ff");
      rect(x + 2, battery.y + 3, 8, 10, "#4dcde2");
      rect(x + 4, battery.y - 3, 4, 3, "#eaffff");
    }
  }

  function drawExit() {
    const x = WORLD - 90 - camera;

    rect(x, FLOOR - 78, 45, 78, "#151d34");
    rect(x + 5, FLOOR - 73, 35, 68, "#263553");
    rect(x + 10, FLOOR - 68, 25, 58, "#10182d");
    rect(x + 18, FLOOR - 55, 8, 4, theme.light);

    text("EXIT", x - 2, FLOOR - 88, 10, theme.light);
  }

  function drawHUD() {
    rect(8, 8, 160, 42, "#080b18");
    text("ALEX", 16, 20, 9, "#ffffff");

    rect(16, 27, 120, 7, "#323b55");
    rect(16, 27, 120 * (player.hp / 100), 7, "#e44e68");

    text("HP " + player.hp, 143, 34, 8, "#ffffff");

    rect(W - 160, 8, 150, 42, "#080b18");
    text("CHAPTER " + String(chapter).padStart(2, "0"), W - 150, 21, 9, theme.light);
    text("ENERGY " + collected, W - 150, 37, 9, "#ffffff");

    text("A / D  MOVE     SPACE  JUMP     X  ATTACK     E  INTERACT",
      12, H - 9, 8, "#c4cee5");
  }

  function drawMessage() {
    if (messageTimer <= 0 || !message) return;

    const width = Math.min(570, message.length * 8 + 40);
    const x = (W - width) / 2;

    rect(x, 62, width, 36, "#080b18");
    rect(x, 62, width, 2, theme.light);
    text(message, x + 14, 85, 10, "#ffffff");
  }

  function drawDarkness() {
    // A circular light around Alex.
    const px = player.x - camera + player.w / 2;
    const py = player.y + 20;

    const gradient = ctx.createRadialGradient(
      px, py, 35,
      px, py, 230
    );

    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(0.55, "rgba(0,0,0,0.18)");
    gradient.addColorStop(1, "rgba(0,0,0,0.78)");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
  }

  function drawOverlay() {
    if (!gameOver && !levelComplete) return;

    rect(0, 0, W, H, "rgba(3,5,13,0.82)");

    if (gameOver) {
      text("SIGNAL LOST", 235, 145, 28, "#ff536e");
      text("ALEX HAS BEEN DEFEATED", 210, 180, 12, "#ffffff");
      text("PRESS R TO RESTART", 225, 220, 12, "#62e7ff");
    }

    if (levelComplete) {
      text("AREA CLEARED", 230, 145, 25, "#62e7ff");
      text("PRESS E TO CONTINUE", 215, 190, 12, "#ffffff");
    }
  }

  function render() {
    ctx.save();

    if (shake > 0) {
      ctx.translate(
        (Math.random() - 0.5) * shake,
        (Math.random() - 0.5) * shake
      );
    }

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

    ctx.restore();
  }

  // ----------------------------------------------------------
  // MAIN LOOP
  // ----------------------------------------------------------

  function loop(timestamp) {
    if (!running) return;

    const dt = lastTime ? timestamp - lastTime : 16.67;
    lastTime = timestamp;

    update(dt);
    render();

    animation = requestAnimationFrame(loop);
  }

  function startEngine() {
    if (running) return;

    running = true;
    lastTime = 0;

    if (window.RetroAudio) {
      window.RetroAudio.resume();
      window.RetroAudio.startMusic();
    }

    animation = requestAnimationFrame(loop);
  }

  function stopEngine() {
    running = false;
    cancelAnimationFrame(animation);
    animation = 0;
  }

  function resizeCanvas() {
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.imageRendering = "pixelated";
  }

  function startLevel() {
    if (window.AurixStory &&
        typeof window.AurixStory.getChapter === "function") {
      const current = window.AurixStory.getChapter();

      if (current && typeof current === "object") {
        chapter = current.number || current.id || chapter;
      }
    }

    chapter = clamp(Number(chapter) || 1, 1, 20);

    createLevel();
    resizeCanvas();
    startEngine();

    showMessage("CHAPTER " + String(chapter).padStart(2, "0"));
  }

  // ----------------------------------------------------------
  // STORY ENGINE CONNECTION
  // ----------------------------------------------------------

  window.addEventListener("aurix:chapterstart", () => {
    const current = window.AurixStory?.getChapter?.();

    if (current && typeof current === "object") {
      chapter = current.number || current.id || chapter;
    }

    chapter = clamp(Number(chapter) || 1, 1, 20);
    createLevel();

    if (screen.classList.contains("active")) {
      startEngine();
    }
  });

  window.addEventListener("aurix:gameexit", stopEngine);

  const observer = new MutationObserver(() => {
    if (screen.classList.contains("active")) {
      if (!running) startLevel();
    } else {
      stopEngine();
    }
  });

  observer.observe(screen, {
    attributes: true,
    attributeFilter: ["class"]
  });

  // Fullscreen support.
  const fullscreenButton = document.getElementById("fullscreenGame");

  if (fullscreenButton) {
    fullscreenButton.addEventListener("click", async () => {
      try {
        if (!document.fullscreenElement) {
          await screen.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch (error) {
        console.warn("Fullscreen unavailable:", error);
      }
    });
  }

  // Expose controls for debugging and future game expansion.
  window.AurixPlatform = {
    start: startEngine,
    stop: stopEngine,
    restart: createLevel,
    getPlayer: () => player,
    getChapter: () => chapter
  };

  resizeCanvas();

  if (screen.classList.contains("active")) {
    startLevel();
  }

})();
```
