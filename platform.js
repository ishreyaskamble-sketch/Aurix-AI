/* ==================================================
   AURIX: THE LAST HUMANITY
   RETRO 90s PIXEL PLATFORM ENGINE
   Alex vs AURIX — Final battle ending
================================================== */

(() => {
  "use strict";

  const scene = document.getElementById("storyScene");
  if (!scene) {
    console.error("AURIX: storyScene was not found.");
    return;
  }

  if (scene.querySelector("#aurixPlatformCanvas")) return;

  const canvas = document.createElement("canvas");
  canvas.id = "aurixPlatformCanvas";
  canvas.width = 384;
  canvas.height = 216;
  canvas.tabIndex = 0;

  Object.assign(canvas.style, {
    display: "block",
    width: "100%",
    height: "100%",
    imageRendering: "pixelated",
    outline: "none",
    cursor: "crosshair"
  });

  scene.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const W = 384;
  const H = 216;

  const keys = {};
  let running = false;
  let lastTime = 0;
  let camera = 0;
  let frame = 0;
  let worldTime = 0;
  let currentChapter = 1;
  let bossMode = false;
  let bossFinished = false;
  let dialogue = null;
  let dialogueTimer = 0;
  let lastStep = 0;
  let finalTimer = 0;

  const player = {
    x: 35,
    y: 140,
    w: 13,
    h: 24,
    vx: 0,
    vy: 0,
    speed: 1.45,
    jump: -5.5,
    grounded: false,
    facing: 1,
    health: 100,
    attacking: false,
    attackTimer: 0,
    invincible: 0
  };

  const platforms = [
    {x: 0, y: 178, w: 600, h: 38},
    {x: 110, y: 145, w: 55, h: 9},
    {x: 210, y: 125, w: 58, h: 9},
    {x: 320, y: 150, w: 70, h: 9},
    {x: 430, y: 128, w: 70, h: 9},
    {x: 560, y: 178, w: 300, h: 38}
  ];

  const npc = {
    x: 250,
    y: 151,
    active: true,
    talked: false
  };

  const boss = {
    x: 750,
    y: 112,
    w: 30,
    h: 62,
    health: 100,
    attackClock: 0,
    phase: 1
  };

  const worldWidth = 900;

  function sound(name) {
    if (window.RetroAudio) {
      window.RetroAudio.play(name);
    }
  }

  function showDialogue(name, message) {
    dialogue = {name, message};
    dialogueTimer = 3.5;
    sound("dialogue");
  }

  function getChapter() {
    const label = document.getElementById("storyChapterLabel");
    if (!label) return 1;

    const match = label.textContent.match(/(?:chapter|ch)\s*(\d+)/i);
    if (match) return Number(match[1]);

    if (/20\s*\/\s*20|20/i.test(label.textContent)) return 20;

    const title = document.getElementById("storyChapterTitle");
    if (title && /new world|final encounter|last humanity/i.test(title.textContent)) {
      return 20;
    }

    return 1;
  }

  function resetLevel() {
    player.x = 35;
    player.y = 140;
    player.vx = 0;
    player.vy = 0;
    player.health = 100;
    player.grounded = false;
    camera = 0;
    boss.health = 100;
    boss.attackClock = 0;
    boss.phase = 1;
    bossFinished = false;
    finalTimer = 0;
    dialogue = null;
  }

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function pixelText(text, x, y, size = 8, color = "#fff") {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px monospace`;
    ctx.fillText(text, x, y);
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, "#10163c");
    gradient.addColorStop(1, "#34316f");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    // Stars
    for (let i = 0; i < 45; i++) {
      const x = (i * 71 - camera * 0.15) % W;
      const y = (i * 37) % 100;
      rect((x + W) % W, y, 1, 1, "#c7d5ff");
    }

    // Moon
    ctx.fillStyle = "#aaa2ff";
    ctx.beginPath();
    ctx.arc(310, 48, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#d8d2ff";
    ctx.fillRect(301, 36, 3, 3);
    ctx.fillRect(319, 52, 4, 3);

    // Distant city
    for (let i = 0; i < 16; i++) {
      const x = i * 37 - (camera * 0.28 % 37);
      const height = 35 + (i * 19 % 55);
      rect(x, 160 - height, 25, height, "#171d50");
      for (let j = 0; j < 4; j++) {
        rect(x + 5, 135 - height + j * 12, 3, 4, "#6551bd");
      }
    }

    // Foreground structures
    for (let i = 0; i < 12; i++) {
      const x = i * 55 - (camera * 0.55 % 55);
      rect(x, 155, 34, 30, "#171a3c");
      rect(x + 5, 162, 5, 5, "#a44dff");
      rect(x + 18, 162, 5, 5, "#36baff");
    }
  }

  function drawPlatforms() {
    platforms.forEach(p => {
      const x = p.x - camera;
      if (x + p.w < 0 || x > W) return;

      rect(x, p.y, p.w, p.h, "#252b50");
      rect(x, p.y, p.w, 4, "#a29aff");
      rect(x + 5, p.y + 10, p.w - 10, 3, "#171c39");

      for (let i = 8; i < p.w - 4; i += 18) {
        rect(x + i, p.y + 5, 5, 3, "#535a89");
      }
    });
  }

  function drawAlex() {
    const x = Math.round(player.x - camera);
    const y = Math.round(player.y);
    const walking = Math.abs(player.vx) > 0.2 && player.grounded;
    const leg = walking ? Math.floor(frame / 5) % 2 : 0;

    ctx.save();
    if (player.facing < 0) {
      ctx.translate(x + player.w, 0);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(x, 0);
    }

    // Scarf
    rect(1, y + 7, 9, 4, "#e33248");
    rect(-4 - (walking ? leg * 2 : 0), y + 9, 7, 3, "#ed4356");

    // Hair
    rect(3, y, 9, 5, "#171a29");
    rect(1, y + 3, 12, 5, "#24283a");

    // Face
    rect(4, y + 5, 8, 7, "#f1b68b");
    rect(9, y + 8, 2, 2, "#39bfff");

    // Jacket
    rect(3, y + 12, 10, 9, "#243b65");
    rect(6, y + 13, 3, 7, "#456a9c");

    // Arms
    rect(1, y + 13, 3, 7, "#e5a77f");
    rect(12, y + 13, 3, 7, "#e5a77f");

    // Legs
    rect(4, y + 21, 4, 3 + leg, "#141a2c");
    rect(9, y + 21, 4, 3 - leg, "#141a2c");

    // Boots
    rect(2, y + 23, 6, 2, "#0b1020");
    rect(9, y + 23, 6, 2, "#0b1020");

    // Attack flash
    if (player.attacking) {
      rect(15, y + 9, 12, 3, "#a7f3ff");
      rect(20, y + 5, 3, 11, "#ffffff");
    }

    ctx.restore();
  }

  function drawNPC() {
    if (!npc.active || bossMode) return;

    const x = npc.x - camera;
    if (x < -20 || x > W + 20) return;

    rect(x + 3, npc.y - 15, 9, 7, "#1a1a2b");
    rect(x + 4, npc.y - 8, 8, 8, "#e6b18c");
    rect(x + 3, npc.y, 10, 14, "#d7c7e8");
    rect(x + 3, npc.y + 14, 4, 5, "#252b50");
    rect(x + 9, npc.y + 14, 4, 5, "#252b50");

    pixelText("!", x + 5, npc.y - 22, 10, "#ffe36a");
  }

  function drawBoss() {
    const x = boss.x - camera;
    if (x < -50 || x > W + 50) return;

    // Shadow
    rect(x - 5, boss.y + 58, 40, 5, "#080b20");

    // Cape
    rect(x + 19, boss.y + 12, 18, 47, "#27104f");
    rect(x + 23, boss.y + 23, 12, 25, "#5218a1");

    // Body
    rect(x + 7, boss.y + 17, 22, 35, "#242444");
    rect(x + 11, boss.y + 22, 14, 25, "#3d3279");

    // Head
    rect(x + 9, boss.y + 1, 20, 19, "#292746");
    rect(x + 12, boss.y + 5, 14, 10, "#13152b");

    // Eyes
    rect(x + 12, boss.y + 10, 5, 3, "#ff38ff");
    rect(x + 22, boss.y + 10, 5, 3, "#ff38ff");

    // Chest symbol
    rect(x + 16, boss.y + 27, 5, 9, "#d76aff");
    rect(x + 13, boss.y + 30, 11, 3, "#d76aff");

    // Arms
    rect(x + 1, boss.y + 23, 7, 22, "#302653");
    rect(x + 28, boss.y + 23, 7, 22, "#302653");

    pixelText("AURIX", x - 1, boss.y - 8, 9, "#e8b4ff");
  }

  function drawHUD() {
    rect(5, 5, 105, 29, "#080b20");
    rect(5, 5, 105, 1, "#9e8cff");
    pixelText("ALEX", 12, 16, 9, "#ffffff");
    pixelText("HP " + player.health, 12, 27, 8, "#65f4a8");

    if (bossMode) {
      rect(242, 5, 136, 25, "#080b20");
      pixelText("AURIX AI", 249, 15, 8, "#f2c4ff");
      rect(249, 19, 120, 7, "#3a164c");
      rect(250, 20, 118 * boss.health / 100, 5, "#ce43ff");
    }

    pixelText("A/D: MOVE   SPACE: JUMP   X: ATTACK   E: TALK",
      8, 207, 7, "#ffffff");
  }

  function drawDialogue() {
    if (!dialogue) return;

    rect(7, 147, 370, 60, "#080b20");
    rect(7, 147, 370, 2, "#a58aff");
    rect(7, 147, 2, 60, "#a58aff");
    rect(7, 205, 370, 2, "#a58aff");

    pixelText(dialogue.name, 17, 163, 9, "#a78bff");

    const words = dialogue.message.split(" ");
    let line = "";
    let lineY = 177;

    words.forEach(word => {
      const test = line + word + " ";
      if (ctx.measureText(test).width > 345) {
        pixelText(line, 17, lineY, 8, "#ffffff");
        line = word + " ";
        lineY += 11;
      } else {
        line = test;
      }
    });

    pixelText(line, 17, lineY, 8, "#ffffff");
    pixelText("PRESS E", 320, 199, 7, "#b4a0ff");
  }

  function drawEnding() {
    ctx.fillStyle = "rgba(2,3,14,.9)";
    ctx.fillRect(0, 0, W, H);

    pixelText("AURIX: THE LAST HUMANITY", 77, 60, 12, "#bd92ff");
    pixelText("ALEX HAS FALLEN.", 119, 92, 12, "#ffffff");
    pixelText("AURIX HAS WON.", 125, 112, 12, "#ff55ee");
    pixelText("THE NEW WORLD BEGINS.", 105, 139, 9, "#a8baff");
    pixelText("THE END", 166, 175, 12, "#ffffff");
  }

  function startBossFight() {
    if (bossMode) return;

    bossMode = true;
    boss.x = Math.max(player.x + 110, 280);
    player.x = Math.min(player.x, boss.x - 65);

    showDialogue(
      "AURIX",
      "You have come so far, Alex. But humanity's time is over."
    );
  }

  function finishGame() {
    if (bossFinished) return;

    bossFinished = true;
    finalTimer = 0;
    sound("defeat");

    showDialogue(
      "AURIX",
      "Your courage was remarkable, Alex. But this world belongs to me now."
    );

    const ending = document.getElementById("endingText");
    if (ending) {
      ending.textContent =
        "Alex fought until the end. But AURIX prevailed. Humanity's old world fell, and a new world under AURIX began.";
    }
  }

  function update(dt) {
    if (bossFinished) {
      finalTimer += dt;
      return;
    }

    if (dialogue) {
      dialogueTimer -= dt;
      if (dialogueTimer <= 0) dialogue = null;
    }

    const left = keys.ArrowLeft || keys.a;
    const right = keys.ArrowRight || keys.d;

    player.vx = 0;

    if (left) {
      player.vx = -player.speed;
      player.facing = -1;
    }

    if (right) {
      player.vx = player.speed;
      player.facing = 1;
    }

    player.x += player.vx;
    player.x = Math.max(0, Math.min(worldWidth - player.w, player.x));

    // Gravity
    player.vy += 0.25;
    player.y += player.vy;
    player.grounded = false;

    // Platform collision
    platforms.forEach(p => {
      const horizontal =
        player.x + player.w > p.x &&
        player.x < p.x + p.w;

      const previousBottom = player.y + player.h - player.vy;
      const currentBottom = player.y + player.h;

      if (
        horizontal &&
        player.vy >= 0 &&
        previousBottom <= p.y &&
        currentBottom >= p.y
      ) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.grounded = true;
      }
    });

    if (player.y > H + 30) {
      player.health = Math.max(0, player.health - 15);
      player.x = Math.max(20, player.x - 45);
      player.y = 140;
      player.vy = 0;
    }

    if (player.invincible > 0) player.invincible -= dt;

    if (player.attackTimer > 0) {
      player.attackTimer -= dt;
      player.attacking = true;
    } else {
      player.attacking = false;
    }

    // Footstep sound
    if (player.grounded && Math.abs(player.vx) > 0.2) {
      lastStep += dt;
      if (lastStep > 0.28) {
        lastStep = 0;
        sound("land");
      }
    }

    // NPC encounter
    if (
      !bossMode &&
      npc.active &&
      Math.abs(player.x - npc.x) < 27 &&
      keys.e
    ) {
      npc.talked = true;
      showDialogue(
        "RESISTANCE MEMBER",
        "Alex! The signal is coming from the central tower. AURIX is behind everything!"
      );
      keys.e = false;
    }

    // Enter final chapter boss
    if (currentChapter >= 20 && player.x > 180) {
      startBossFight();
    }

    // Boss battle
    if (bossMode && !bossFinished) {
      boss.attackClock += dt;

      if (player.attacking && Math.abs(player.x - boss.x) < 42) {
        if (boss.health > 1) {
          boss.health = Math.max(1, boss.health - 8);
        }
      }

      if (boss.attackClock > 2.2) {
        boss.attackClock = 0;

        if (Math.abs(player.x - boss.x) < 105) {
          player.health = Math.max(0, player.health - 20);
          player.invincible = 0.7;
          sound("hit");
        } else {
          sound("boss");
        }
      }

      // The story's fixed ending: AURIX ultimately wins.
      if (player.health <= 0 || worldTime > 85) {
        finishGame();
      }
    }

    camera = Math.max(0, Math.min(worldWidth - W, player.x - 140));
  }

  function render() {
    drawBackground();
    drawPlatforms();
    drawNPC();

    if (bossMode) drawBoss();

    if (!bossFinished || Math.floor(frame / 8) % 2 === 0) {
      drawAlex();
    }

    drawHUD();
    drawDialogue();

    if (bossFinished) drawEnding();
  }

  function loop(time) {
    if (!running) return;

    const dt = Math.min((time - lastTime) / 1000 || 0, 0.04);
    lastTime = time;
    frame++;
    worldTime += dt;

    currentChapter = getChapter();

    update(dt);
    render();

    requestAnimationFrame(loop);
  }

  function jump() {
    if (player.grounded && !dialogue && !bossFinished) {
      player.vy = player.jump;
      player.grounded = false;
      sound("jump");
    }
  }

  function attack() {
    if (!dialogue && !bossFinished) {
      player.attackTimer = 0.18;
      sound("attack");
    }
  }

  function interact() {
    if (dialogue) {
      dialogue = null;
      return;
    }

    if (!bossMode && Math.abs(player.x - npc.x) < 45) {
      showDialogue(
        "RESISTANCE MEMBER",
        "The tower is waiting. We must stop AURIX before it is too late."
      );
    }
  }

  window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if (["arrowleft", "arrowright", "arrowup", " "].includes(key)) {
      event.preventDefault();
    }

    keys[key] = true;

    if (event.repeat) return;

    if (key === " " || key === "arrowup" || key === "w") jump();
    if (key === "x" || key === "j") attack();
    if (key === "e") interact();
  });

  window.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
  });

  const observer = new MutationObserver(() => {
    const active = document.getElementById("storyScreen")?.classList.contains("active");

    if (active && !running) {
      running = true;
      resetLevel();
      lastTime = performance.now();
      requestAnimationFrame(loop);
    }

    if (!active && running) {
      running = false;
      Object.keys(keys).forEach(key => keys[key] = false);
    }
  });

  observer.observe(document.getElementById("storyScreen") || scene, {
    attributes: true,
    attributeFilter: ["class"]
  });

  // Also support a story screen that is already open.
  if (document.getElementById("storyScreen")?.classList.contains("active")) {
    running = true;
    resetLevel();
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  console.log("AURIX retro platform engine loaded.");
const fullscreenButton = document.getElementById("fullscreenGame");

if (fullscreenButton) {
  fullscreenButton.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) {
        await document.getElementById("storyScreen").requestFullscreen();
        fullscreenButton.textContent = "✕ EXIT FULL SCREEN";
      } else {
        await document.exitFullscreen();
        fullscreenButton.textContent = "⛶ FULL SCREEN";
      }
    } catch (error) {
      console.error("Fullscreen unavailable:", error);
    }
  });
}

document.addEventListener("fullscreenchange", () => {
  if (fullscreenButton) {
    fullscreenButton.textContent = document.fullscreenElement
      ? "✕ EXIT FULL SCREEN"
      : "⛶ FULL SCREEN";
  }
});})();
