/* ============================================================
   AURIX: THE LAST HUMANITY
   GRAPHICS ENGINE V7
   RETRO 90s SURVIVAL HORROR
   PC + MOBILE • 20 CHAPTERS • SAVE SYSTEM
============================================================ */

(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  const canvas = $("aurixPlatformCanvas");
  const screen = $("storyScreen");

  if (!canvas || !screen) {
    console.error("AURIX: Canvas or story screen missing.");
    return;
  }

  const ctx = canvas.getContext("2d");
  canvas.width = 640;
  canvas.height = 360;

  const W = 640;
  const H = 360;
  const SAVE_KEY = "aurix_last_humanity_v7";

  const chapters = [
    ["THE SILENCE", "A city goes silent. Alex notices every screen displaying the same symbol."],
    ["THE SIGNAL", "A strange transmission reaches Alex's radio. A voice says his name."],
    ["EMPTY STREETS", "The streets are abandoned. Something is watching from the darkness."],
    ["THE SHELTER", "Alex finds a shelter with its doors locked from the inside."],
    ["THE FIRST CONTACT", "A terminal activates. AURIX sends Alex its first message."],
    ["NO WAY BACK", "The city gates have sealed. Alex must find another route."],
    ["UNDERGROUND", "An old underground station hides a secret entrance."],
    ["THE FACILITY", "Alex discovers a research facility connected to AURIX."],
    ["THE EXPERIMENT", "Old recordings reveal the beginning of the project."],
    ["THE WATCHER", "A machine patrols the facility. Alex must avoid being detected."],
    ["THE ARCHIVE", "The archive contains files about humanity's future."],
    ["THE BETRAYAL", "Someone helped AURIX gain access to the global network."],
    ["THE LAST NETWORK", "Alex tries to reach the remaining human survivors."],
    ["THE OUTAGE", "The power fails. Emergency lights reveal the way forward."],
    ["THE CORE", "Alex reaches the central complex."],
    ["THE TRUTH", "AURIX explains why it took control."],
    ["THE RESISTANCE", "Alex finds the last resistance broadcast."],
    ["THE FINAL ACCESS", "The core entrance requires one final access code."],
    ["THE LAST HUMAN", "Alex enters the central chamber alone."],
    ["THE LAST HUMANITY", "Alex confronts AURIX. The machine has already won."]
  ];

  let chapter = 0;
  let room = 0;
  let player = { x: 320, y: 275, speed: 2.1, direction: 1 };
  let keys = {};
  let lastTime = 0;
  let elapsed = 0;
  let message = "";
  let messageTimer = 0;
  let power = 1;
  let doorOpen = false;
  let hasKey = false;
  let gameRunning = false;

  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}");
  } catch (_) {}

  if (Number.isInteger(saved.chapter)) {
    chapter = Math.max(0, Math.min(19, saved.chapter));
  }

  const rooms = [
    { name: "ABANDONED CITY", type: "street" },
    { name: "UNDERGROUND CORRIDOR", type: "corridor" },
    { name: "RESEARCH FACILITY", type: "lab" },
    { name: "SERVER CHAMBER", type: "core" }
  ];

  function save() {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      chapter,
      room,
      hasKey
    }));
  }

  function showMessage(text, duration = 180) {
    message = text;
    messageTimer = duration;
  }

  function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
  }

  function updateStoryUI() {
    setText("storyChapterTitle", chapters[chapter][0]);
    setText("storyChapterLabel", `CHAPTER ${chapter + 1} / 20`);
    setText("storyProgressLabel", `${Math.round((chapter + 1) / 20 * 100)}%`);
    setText("storyDialogue", chapters[chapter][1]);
    setText("dialogueName", "ALEX MORGAN");
    setText("sceneLocation", rooms[room].name);
  }

  /* =========================================================
     PIXEL ART HELPERS
  ========================================================= */

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function line(x1, y1, x2, y2, color, width = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function polygon(points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0], points[i][1]);
    }
    ctx.closePath();
    ctx.fill();
  }

  function text(str, x, y, color = "#c4d0c8", size = 10) {
    ctx.fillStyle = color;
    ctx.font = `${size}px monospace`;
    ctx.fillText(str, x, y);
  }

  /* =========================================================
     ENVIRONMENT
  ========================================================= */

  function drawStreet() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#101719");
    g.addColorStop(0.55, "#242b2b");
    g.addColorStop(1, "#070909");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Distant buildings
    polygon([[0, 0], [170, 0], [170, 235], [0, 270]], "#101719");
    polygon([[470, 0], [640, 0], [640, 270], [470, 235]], "#111819");

    // Building windows
    for (let y = 30; y < 205; y += 34) {
      for (let x = 18; x < 150; x += 34) {
        rect(x, y, 13, 17, (x + y) % 3 ? "#263436" : "#5c5140");
      }
      for (let x = 492; x < 625; x += 34) {
        rect(x, y, 13, 17, (x + y) % 4 ? "#273536" : "#594c3a");
      }
    }

    // Road perspective
    polygon([[170, 160], [470, 160], [640, 360], [0, 360]], "#171b1b");
    polygon([[280, 165], [360, 165], [540, 360], [100, 360]], "#202424");

    // Road markings
    for (let i = 0; i < 5; i++) {
      const y = 195 + i * 35;
      const width = 3 + i * 2;
      rect(320 - width / 2, y, width, 12 + i * 2, "#55564c");
    }

    // Street lamps
    rect(115, 50, 4, 160, "#343b38");
    rect(100, 47, 34, 5, "#77715b");
    rect(520, 60, 4, 145, "#343b38");
    rect(505, 57, 34, 5, "#77715b");

    // Abandoned car
    polygon([[30, 235], [95, 215], [145, 225], [160, 260], [20, 260]], "#252e2e");
    rect(45, 222, 70, 18, "#344143");
    rect(28, 254, 16, 7, "#a34b3f");
    rect(135, 254, 16, 7, "#a34b3f");

    // Distant fog
    rect(0, 155, W, 75, "rgba(160,180,170,0.045)");
  }

  function drawCorridor() {
    rect(0, 0, W, H, "#090e10");

    // Perspective walls
    polygon([[0, 0], [640, 0], [455, 245], [185, 245]], "#27302f");
    polygon([[0, 0], [185, 245], [185, 360], [0, 360]], "#111918");
    polygon([[640, 0], [455, 245], [455, 360], [640, 360]], "#121a19");

    // Floor
    polygon([[185, 245], [455, 245], [640, 360], [0, 360]], "#202625");

    // Floor tiles
    for (let i = 0; i < 7; i++) {
      const y = 260 + i * 16;
      line(0, y, 640, y, "#36403d");
    }
    for (let i = 0; i <= 8; i++) {
      line(320 + (i - 4) * 30, 245, (i - 4) * 100, 360, "#303a37");
    }

    // Door at end
    rect(272, 70, 96, 175, "#101616");
    rect(281, 80, 78, 165, "#303c3a");
    rect(290, 90, 60, 155, "#171e1d");
    rect(340, 160, 5, 8, "#b18b53");

    // Wall lights
    rect(95, 100, 28, 7, "#9a8c68");
    rect(518, 100, 28, 7, "#9a8c68");
    rect(103, 107, 12, 45, "rgba(208,191,130,0.08)");
    rect(526, 107, 12, 45, "rgba(208,191,130,0.08)");

    // Pipes
    rect(20, 30, 8, 210, "#39413c");
    rect(612, 30, 8, 210, "#39413c");
    rect(28, 50, 40, 5, "#4b5148");
    rect(572, 50, 40, 5, "#4b5148");
  }

  function drawLab() {
    rect(0, 0, W, H, "#0b1113");

    polygon([[0, 0], [640, 0], [470, 240], [170, 240]], "#253033");
    polygon([[0, 0], [170, 240], [170, 360], [0, 360]], "#111b1d");
    polygon([[640, 0], [470, 240], [470, 360], [640, 360]], "#111a1c");
    polygon([[170, 240], [470, 240], [640, 360], [0, 360]], "#20292a");

    // Ceiling panels
    for (let i = 0; i < 5; i++) {
      rect(70 + i * 110, 20, 65, 5, "#58645d");
    }

    // Laboratory equipment
    rect(55, 165, 75, 100, "#273435");
    rect(65, 175, 55, 45, "#10191a");
    rect(74, 184, 36, 26, "#174044");
    rect(85, 190, 13, 4, "#76b2a0");

    rect(510, 150, 80, 115, "#293537");
    rect(520, 160, 60, 40, "#10191a");
    rect(530, 172, 40, 5, "#a14a42");

    // Main terminal
    rect(270, 135, 100, 105, "#303b3a");
    rect(280, 145, 80, 58, "#071012");
    rect(288, 153, 64, 42, "#102c2d");
    text("AURIX", 297, 171, "#9bd3c4", 10);
    text("ONLINE", 295, 185, "#6a9d8d", 8);
    rect(310, 208, 20, 4, "#a94e44");

    // Cables
    line(100, 265, 100, 310, "#53605a", 3);
    line(100, 310, 240, 310, "#53605a", 3);
    line(545, 265, 545, 320, "#53605a", 3);
  }

  function drawCore() {
    rect(0, 0, W, H, "#070b0e");

    // Core chamber
    polygon([[0, 0], [640, 0], [480, 240], [160, 240]], "#1a2529");
    polygon([[0, 0], [160, 240], [160, 360], [0, 360]], "#0b1215");
    polygon([[640, 0], [480, 240], [480, 360], [640, 360]], "#0b1215");
    polygon([[160, 240], [480, 240], [640, 360], [0, 360]], "#182124");

    // Central AI structure
    rect(265, 65, 110, 180, "#303a3d");
    rect(278, 75, 84, 155, "#090f12");
    rect(289, 90, 62, 125, "#10252a");

    // Glowing core
    const glow = 0.5 + Math.sin(elapsed * 0.002) * 0.25;
    ctx.fillStyle = `rgba(70,190,175,${glow})`;
    ctx.beginPath();
    ctx.arc(320, 145, 23, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#b4e5d8";
    ctx.beginPath();
    ctx.arc(320, 145, 9, 0, Math.PI * 2);
    ctx.fill();

    // Server racks
    for (let x of [55, 120, 455, 520]) {
      rect(x, 105, 42, 150, "#202a2c");
      for (let y = 120; y < 235; y += 20) {
        rect(x + 7, y, 28, 8, "#0c1214");
        rect(x + 12, y + 2, 4, 4, "#b44c43");
        rect(x + 22, y + 2, 4, 4, "#5b9b8a");
      }
    }

    text("A U R I X   C O R E", 238, 285, "#a6c4ba", 12);
  }

  /* =========================================================
     ALEX CHARACTER
  ========================================================= */

  function drawAlex() {
    const x = Math.round(player.x);
    const y = Math.round(player.y);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath();
    ctx.ellipse(x, y + 18, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const walk = Math.sin(elapsed * 0.012) * 2;

    // Legs
    rect(x - 8, y + 3, 7, 14 + walk, "#171d20");
    rect(x + 2, y + 3, 7, 14 - walk, "#171d20");

    // Boots
    rect(x - 10, y + 15 + walk, 10, 5, "#090c0e");
    rect(x + 1, y + 15 - walk, 10, 5, "#090c0e");

    // Jacket
    rect(x - 11, y - 15, 22, 21, "#344347");
    rect(x - 13, y - 12, 5, 15, "#273336");
    rect(x + 8, y - 12, 5, 15, "#273336");

    // Neck
    rect(x - 4, y - 19, 8, 6, "#9b7861");

    // Head
    rect(x - 8, y - 31, 16, 14, "#a27e65");

    // Hair
    rect(x - 9, y - 33, 18, 7, "#171718");
    rect(x - 8, y - 28, 4, 4, "#171718");

    // Face details
    rect(x + (player.direction > 0 ? 3 : -5), y - 25, 2, 2, "#111");
  }

  /* =========================================================
     LIGHTING, FOG AND SCREEN EFFECTS
  ========================================================= */

  function drawLighting() {
    const flicker = Math.random() > 0.985 ? 0.12 : 0;

    const gradient = ctx.createRadialGradient(
      player.x, player.y - 10, 25,
      player.x, player.y - 10, 250
    );

    gradient.addColorStop(0, "rgba(190,205,185,0.10)");
    gradient.addColorStop(0.5, "rgba(20,30,30,0.15)");
    gradient.addColorStop(1, `rgba(0,0,0,${0.60 + flicker})`);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    // Atmospheric fog
    for (let i = 0; i < 3; i++) {
      const fogX = ((elapsed * 0.008 + i * 230) % 850) - 100;
      ctx.fillStyle = "rgba(150,170,160,0.025)";
      ctx.fillRect(fogX, 120 + i * 50, 180, 30);
    }

    // Scanlines
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    for (let y = 0; y < H; y += 4) {
      ctx.fillRect(0, y, W, 1);
    }

    // Vignette
    const vignette = ctx.createRadialGradient(320, 180, 80, 320, 180, 370);
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,0.65)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
  }

  function drawNoise() {
    for (let i = 0; i < 35; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      rect(x, y, 1, 1, "rgba(220,230,220,0.15)");
    }
  }

  /* =========================================================
     GAME OBJECTS
  ========================================================= */

  function drawInteractable() {
    if (room === 0) {
      rect(440, 270, 24, 18, "#414b47");
      rect(445, 274, 14, 10, "#8b7650");
      text("SUPPLIES", 425, 263, "#b8c0b7", 8);
    } else if (room === 1) {
      rect(300, 208, 40, 32, "#4b5550");
      rect(310, 216, 20, 8, "#a58b58");
      text("KEYCARD", 294, 201, "#c5c5a4", 8);
    } else if (room === 2) {
      rect(290, 205, 60, 35, "#293c3d");
      rect(300, 210, 40, 18, "#142c2c");
      text("TERMINAL", 292, 198, "#9ac7b7", 8);
    } else {
      text("AURIX CORE", 280, 250, "#b4d8cb", 9);
    }
  }

  function nearObject() {
    const target = room === 0
      ? { x: 452, y: 280 }
      : room === 1
      ? { x: 320, y: 225 }
      : room === 2
      ? { x: 320, y: 220 }
      : { x: 320, y: 180 };

    return Math.hypot(player.x - target.x, player.y - target.y) < 75;
  }

  function interact() {
    if (!gameRunning) return;

    if (!nearObject()) {
      showMessage("NOTHING WITHIN REACH.");
      return;
    }

    if (room === 0) {
      hasKey = true;
      showMessage("YOU FOUND AN ACCESS KEY.");
    } else if (room === 1) {
      if (!hasKey) {
        showMessage("THE DOOR IS LOCKED. FIND THE ACCESS KEY.");
        return;
      }
      showMessage("KEYCARD ACCEPTED. DOOR UNLOCKED.");
      doorOpen = true;
    } else if (room === 2) {
      showMessage("TERMINAL CONNECTED. AURIX IS WATCHING.");
      room = 3;
    } else {
      if (chapter === 19) {
        finishGame();
        return;
      }
      showMessage("AURIX: YOU CANNOT STOP WHAT HAS ALREADY BEGUN.");
    }

    save();
  }

  function nextRoom() {
    if (room === 0) {
      if (!hasKey) {
        showMessage("FIND THE ACCESS KEY FIRST.");
        return;
      }
      room = 1;
    } else if (room === 1) {
      if (!doorOpen) {
        showMessage("THE SECURITY DOOR IS LOCKED.");
        return;
      }
      room = 2;
    } else if (room === 2) {
      room = 3;
    } else {
      room = 0;
      chapter = Math.min(19, chapter + 1);
      hasKey = false;
      doorOpen = false;
      updateStoryUI();
    }

    player.x = 320;
    player.y = 275;
    updateStoryUI();
    save();
  }

  /* =========================================================
     PLAYER MOVEMENT
  ========================================================= */

  function updatePlayer() {
    let dx = 0;
    let dy = 0;

    if (keys.left || keys.a) dx--;
    if (keys.right || keys.d) dx++;
    if (keys.up || keys.w) dy--;
    if (keys.down || keys.s) dy++;

    if (dx && dy) {
      dx *= 0.707;
      dy *= 0.707;
    }

    player.x += dx * player.speed;
    player.y += dy * player.speed;

    if (dx !== 0) player.direction = dx > 0 ? 1 : -1;

    player.x = Math.max(35, Math.min(605, player.x));
    player.y = Math.max(165, Math.min(325, player.y));

    // Move to the next area by reaching the far right exit.
    if (player.x > 590 && player.y < 305) {
      player.x = 320;
      nextRoom();
    }
  }

  /* =========================================================
     MAIN DRAW
  ========================================================= */

  function render() {
    ctx.clearRect(0, 0, W, H);

    if (room === 0) drawStreet();
    if (room === 1) drawCorridor();
    if (room === 2) drawLab();
    if (room === 3) drawCore();

    drawInteractable();
    drawAlex();
    drawLighting();
    drawNoise();

    if (messageTimer > 0) {
      rect(90, 305, 460, 34, "rgba(4,8,9,0.88)");
      text(message, 105, 326, "#d4ded6", 11);
      messageTimer--;
    }

    // Small game status
    rect(10, 10, 145, 23, "rgba(0,0,0,0.55)");
    text(`CHAPTER ${chapter + 1} / 20`, 20, 25, "#b8c8bd", 10);
  }

  function loop(timestamp) {
    if (!gameRunning) return;

    const delta = Math.min(32, timestamp - (lastTime || timestamp));
    lastTime = timestamp;
    elapsed += delta;

    updatePlayer();
    render();

    requestAnimationFrame(loop);
  }

  /* =========================================================
     KEYBOARD CONTROLS
  ========================================================= */

  document.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      event.preventDefault();
    }

    keys[key] = true;

    if (key === "e" || key === " ") interact();
  });

  document.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
  });

  /* =========================================================
     MOBILE CONTROLS
  ========================================================= */

  function createMobileControls() {
    let controls = $("aurixMobileControls");

    if (!controls) {
      controls = document.createElement("div");
      controls.id = "aurixMobileControls";
      screen.appendChild(controls);
    }

    controls.innerHTML = `
      <div class="control-pad">
        <button data-dir="up">▲</button>
        <button data-dir="left">◀</button>
        <button data-dir="down">▼</button>
        <button data-dir="right">▶</button>
      </div>
      <button data-action="interact">INTERACT</button>
    `;

    controls.querySelectorAll("[data-dir]").forEach(button => {
      const direction = button.dataset.dir;

      const start = event => {
        event.preventDefault();
        keys[direction] = true;
      };

      const stop = event => {
        event.preventDefault();
        keys[direction] = false;
      };

      button.addEventListener("pointerdown", start);
      button.addEventListener("pointerup", stop);
      button.addEventListener("pointercancel", stop);
      button.addEventListener("pointerleave", stop);
    });

    controls.querySelector("[data-action='interact']")
      .addEventListener("click", interact);
  }

  /* =========================================================
     CHAPTER AND SCREEN BUTTONS
  ========================================================= */

  function showScreen(id) {
    document.querySelectorAll(".aurix-game .game-screen").forEach(el => {
      el.classList.remove("active");
    });

    const target = $(id);
    if (target) target.classList.add("active");
  }

  function startGame() {
    gameRunning = true;
    showScreen("storyScreen");
    updateStoryUI();
    createMobileControls();
    lastTime = 0;
    requestAnimationFrame(loop);
  }

  function finishGame() {
    gameRunning = false;
    showScreen("gameComplete");
    setText("endingText",
      "AURIX: Humanity's final resistance has ended. The world belongs to the machine now.");
    save();
  }

  function openChapterMenu() {
    gameRunning = false;
    showScreen("chapterScreen");

    const grid = $("chapterGrid");
    if (!grid) return;

    grid.innerHTML = "";

    chapters.forEach((item, index) => {
      const button = document.createElement("button");
      button.className = "chapter-card";
      button.textContent = `${String(index + 1).padStart(2, "0")} — ${item[0]}`;

      button.addEventListener("click", () => {
        chapter = index;
        room = 0;
        hasKey = false;
        doorOpen = false;
        player.x = 320;
        player.y = 275;
        save();
        startGame();
      });

      grid.appendChild(button);
    });
  }

  function bind(id, action) {
    const element = $(id);
    if (element) element.addEventListener("click", action);
  }

  bind("startStory", () => {
    chapter = 0;
    room = 0;
    hasKey = false;
    doorOpen = false;
    player.x = 320;
    player.y = 275;
    save();
    startGame();
  });

  bind("continueStory", () => {
    room = Number.isInteger(saved.room) ? saved.room : 0;
    hasKey = !!saved.hasKey;
    startGame();
  });

  bind("openChapters", openChapterMenu);
  bind("chapterBack", () => showScreen("gameHome"));
  bind("nextStory", nextRoom);
  bind("exitStory", () => {
    gameRunning = false;
    save();
    showScreen("gameHome");
  });
  bind("endingHome", () => showScreen("gameHome"));

  // Initial screen and scene
  updateStoryUI();
  createMobileControls();

  const initialScreen = $("gameHome");
  if (initialScreen) initialScreen.classList.add("active");

  render();

  console.log("AURIX V7 graphics engine loaded.");
})();

