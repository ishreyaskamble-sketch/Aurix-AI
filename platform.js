/* =====================================================
   AURIX: THE LAST HUMANITY
   2D PLATFORM ENGINE V1
===================================================== */

(() => {
  "use strict";

  const scene = document.getElementById("storyScene");
  if (!scene) return;

  const canvas = document.createElement("canvas");
  canvas.id = "aurixPlatformCanvas";
  canvas.style.cssText = `
    position:absolute;
    inset:0;
    width:100%;
    height:100%;
    display:block;
    image-rendering:pixelated;
    z-index:2;
  `;

  scene.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const WORLD_WIDTH = 2600;
  const WORLD_HEIGHT = 520;

  const keys = {};
  let cameraX = 0;
  let lastTime = 0;
  let running = false;
  let animationFrame = 0;

  const player = {
    x: 90,
    y: 300,
    width: 30,
    height: 48,
    vx: 0,
    vy: 0,
    speed: 210,
    jumpPower: 510,
    grounded: false,
    facing: 1
  };

  const platforms = [
    { x: 0, y: 440, w: 580, h: 80 },
    { x: 650, y: 440, w: 450, h: 80 },
    { x: 1170, y: 440, w: 440, h: 80 },
    { x: 1680, y: 440, w: 420, h: 80 },
    { x: 2170, y: 440, w: 430, h: 80 },

    { x: 340, y: 355, w: 140, h: 20 },
    { x: 760, y: 345, w: 150, h: 20 },
    { x: 1050, y: 365, w: 130, h: 20 },
    { x: 1400, y: 340, w: 160, h: 20 },
    { x: 1840, y: 350, w: 150, h: 20 },
    { x: 2240, y: 345, w: 160, h: 20 }
  ];

  const hazards = [
    { x: 560, y: 420, w: 60, h: 20 },
    { x: 1110, y: 420, w: 55, h: 20 },
    { x: 1620, y: 420, w: 55, h: 20 },
    { x: 2110, y: 420, w: 55, h: 20 }
  ];

  const stars = Array.from({ length: 100 }, (_, i) => ({
    x: (i * 173) % WORLD_WIDTH,
    y: (i * 79) % 320,
    size: i % 4 === 0 ? 3 : 2
  }));

  function resize() {
    const rect = scene.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }

  function width() {
    return scene.clientWidth;
  }

  function height() {
    return scene.clientHeight;
  }

  function resetPlayer() {
    player.x = 90;
    player.y = 300;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    cameraX = 0;
  }

  function hitbox(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.width > b.x &&
      a.y < b.y + b.h &&
      a.y + a.height > b.y
    );
  }

  function update(dt) {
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

    if ((keys.Space || keys.ArrowUp || keys.KeyW) && player.grounded) {
      player.vy = -player.jumpPower;
      player.grounded = false;
    }

    player.vy += 1250 * dt;

    const previousY = player.y;

    player.x += player.vx * dt;
    player.x = Math.max(0, Math.min(WORLD_WIDTH - player.width, player.x));

    player.y += player.vy * dt;
    player.grounded = false;

    for (const platform of platforms) {
      const crossedTop =
        previousY + player.height <= platform.y &&
        player.y + player.height >= platform.y;

      const overlapsX =
        player.x + player.width > platform.x &&
        player.x < platform.x + platform.w;

      if (crossedTop && overlapsX && player.vy >= 0) {
        player.y = platform.y - player.height;
        player.vy = 0;
        player.grounded = true;
      }
    }

    if (player.y > WORLD_HEIGHT + 100) {
      resetPlayer();
    }

    for (const hazard of hazards) {
      if (hitbox(player, hazard)) {
        resetPlayer();
        break;
      }
    }

    const targetCamera = player.x - width() * 0.35;

    cameraX += (targetCamera - cameraX) * Math.min(1, dt * 5);
    cameraX = Math.max(0, Math.min(WORLD_WIDTH - width(), cameraX));
  }

  function drawBackground() {
    const w = width();
    const h = height();

    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, "#101b36");
    gradient.addColorStop(1, "#080d1c");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    for (const star of stars) {
      const x = star.x - cameraX * 0.25;

      if (x < -5 || x > w + 5) continue;

      ctx.fillStyle = "rgba(175,225,255,0.65)";
      ctx.fillRect(x, star.y, star.size, star.size);
    }

    // Distant city silhouettes
    for (let i = 0; i < 25; i++) {
      const x = i * 125 - cameraX * 0.48;
      const buildingHeight = 80 + (i * 37) % 100;

      ctx.fillStyle = "#101a31";
      ctx.fillRect(x, h - 80 - buildingHeight, 85, buildingHeight);

      ctx.fillStyle = "rgba(98,231,255,0.22)";

      for (let row = 0; row < 4; row++) {
        ctx.fillRect(
          x + 12 + row * 14,
          h - 95 - buildingHeight + 25,
          5,
          7
        );
      }
    }
  }

  function drawWorld() {
    ctx.save();
    ctx.translate(-cameraX, 0);

    for (const platform of platforms) {
      ctx.fillStyle = "#172640";
      ctx.fillRect(platform.x, platform.y, platform.w, platform.h);

      ctx.fillStyle = "#62e7ff";
      ctx.fillRect(platform.x, platform.y, platform.w, 3);

      ctx.fillStyle = "rgba(98,231,255,0.08)";
      ctx.fillRect(platform.x, platform.y + 5, platform.w, 10);

      ctx.fillStyle = "#243b59";

      for (let x = platform.x + 12; x < platform.x + platform.w; x += 35) {
        ctx.fillRect(x, platform.y + 25, 18, 3);
      }
    }

    for (const hazard of hazards) {
      ctx.fillStyle = "#e65d88";
      ctx.fillRect(hazard.x, hazard.y, hazard.w, hazard.h);

      ctx.fillStyle = "#ffb5ce";
      for (let x = hazard.x + 5; x < hazard.x + hazard.w; x += 15) {
        ctx.beginPath();
        ctx.moveTo(x, hazard.y);
        ctx.lineTo(x + 7, hazard.y - 13);
        ctx.lineTo(x + 14, hazard.y);
        ctx.fill();
      }
    }

    drawPlayer();

    ctx.restore();
  }

  function drawPlayer() {
    const x = Math.round(player.x);
    const y = Math.round(player.y);

    // Legs
    ctx.fillStyle = "#273e61";
    ctx.fillRect(x + 5, y + 34, 8, 14);
    ctx.fillRect(x + 18, y + 34, 8, 14);

    // Body
    ctx.fillStyle = "#385a85";
    ctx.fillRect(x + 3, y + 16, 25, 22);

    ctx.fillStyle = "#62e7ff";
    ctx.fillRect(x + 10, y + 23, 11, 5);

    // Head
    ctx.fillStyle = "#c2f5ff";
    ctx.fillRect(x + 5, y, 21, 18);

    ctx.fillStyle = "#18243d";
    ctx.fillRect(
      player.facing === 1 ? x + 18 : x + 8,
      y + 7,
      7,
      4
    );

    ctx.fillStyle = "#62e7ff";
    ctx.fillRect(
      player.facing === 1 ? x + 19 : x + 9,
      y + 8,
      4,
      2
    );
  }

  function drawInterface() {
    ctx.fillStyle = "rgba(5,10,24,0.7)";
    ctx.fillRect(12, 12, 185, 37);

    ctx.fillStyle = "#62e7ff";
    ctx.font = "bold 11px monospace";
    ctx.fillText("AURIX // EXPLORATION", 23, 35);

    ctx.fillStyle = "rgba(220,235,255,0.8)";
    ctx.font = "10px monospace";
    ctx.fillText("MOVE: A/D OR ← →   JUMP: SPACE", 15, height() - 15);
  }

  function render() {
    ctx.clearRect(0, 0, width(), height());
    drawBackground();
    drawWorld();
    drawInterface();
  }

  function loop(timestamp) {
    if (!running) return;

    const dt = Math.min((timestamp - lastTime) / 1000 || 0, 0.033);
    lastTime = timestamp;

    update(dt);
    render();

    animationFrame = requestAnimationFrame(loop);
  }

  function start() {
    if (running) return;

    running = true;
    lastTime = performance.now();
    resize();
    resetPlayer();

    animationFrame = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(animationFrame);
  }

  window.addEventListener("keydown", event => {
    if ([
      "ArrowLeft", "ArrowRight", "ArrowUp", "Space"
    ].includes(event.code)) {
      event.preventDefault();
    }

    keys[event.code] = true;
  });

  window.addEventListener("keyup", event => {
    keys[event.code] = false;
  });

  window.addEventListener("blur", () => {
    Object.keys(keys).forEach(key => keys[key] = false);
  });

  window.addEventListener("resize", resize);

  // Start the engine when the story screen opens.
  const observer = new MutationObserver(() => {
    const active = document.getElementById("storyScreen")
      ?.classList.contains("active");

    if (active) {
      start();
    } else {
      stop();
    }
  });

  observer.observe(document.getElementById("storyScreen"), {
    attributes: true,
    attributeFilter: ["class"]
  });

  console.log("AURIX 2D platform engine loaded.");
})();
