"use strict";

/* ==========================================
   AURIX GAME MAKER — COMPLETE JAVASCRIPT
========================================== */

document.addEventListener("DOMContentLoaded", () => {

  const API_URL =
    "https://nova-ai-backend.ishreyaskamble.workers.dev";

  const STORAGE_KEY = "aurix_game_maker_library_v1";

  const $ = (id) => document.getElementById(id);

  const el = {
    mode2D: $("mode2D"),
    mode3D: $("mode3D"),
    prompt: $("gamePrompt"),
    count: $("characterCount"),
    generate: $("generateBtn"),
    message: $("messageBox"),
    frame: $("gameFrame"),
    empty: $("emptyState"),
    loading: $("loadingState"),
    loadingText: $("loadingText"),
    subtitle: $("previewSubtitle"),
    status: $("previewStatus"),
    play: $("playBtn"),
    restart: $("restartBtn"),
    fullscreen: $("fullscreenBtn"),
    download: $("downloadBtn"),
    save: $("saveBtn"),
    editPrompt: $("editPrompt"),
    edit: $("editBtn"),
    saved: $("savedGames"),
    clear: $("clearSavedBtn")
  };

  let mode = "2D";
  let gameHTML = "";
  let gameTitle = "My AURIX Game";
  let originalPrompt = "";
  let busy = false;

  /* ==========================================
     CHECK HTML ELEMENTS
  ========================================== */

  const required = [
    "mode2D",
    "mode3D",
    "gamePrompt",
    "generateBtn",
    "gameFrame",
    "emptyState",
    "loadingState",
    "playBtn",
    "restartBtn",
    "fullscreenBtn",
    "downloadBtn",
    "saveBtn",
    "editBtn",
    "savedGames",
    "clearSavedBtn"
  ];

  const missing = required.filter(id => !$(id));

  if (missing.length) {
    console.error("AURIX missing HTML elements:", missing);
    alert(
      "AURIX GAME MAKER: Missing HTML elements: " +
      missing.join(", ")
    );
    return;
  }

  console.log("AURIX GAME MAKER JavaScript loaded.");

  /* ==========================================
     MESSAGE SYSTEM
  ========================================== */

  function message(text, type = "info") {
    if (!el.message) {
      alert(text);
      return;
    }

    el.message.textContent = text;
    el.message.className = "message-box show " + type;
  }

  function clearMessage() {
    if (!el.message) return;

    el.message.textContent = "";
    el.message.className = "message-box";
  }

  function status(text) {
    if (el.status) el.status.textContent = text;
  }

  /* ==========================================
     LOADING
  ========================================== */

  function loading(active, text = "AURIX AI is creating your game...") {
    el.loading.style.display = active ? "flex" : "none";
    el.generate.disabled = active;

    el.generate.textContent = active
      ? "✦ GENERATING GAME..."
      : "✦ GENERATE MY GAME";

    if (el.loadingText) {
      el.loadingText.textContent = text;
    }
  }

  /* ==========================================
     BUTTON STATES
  ========================================== */

  function updateButtons(enabled) {
    [
      el.play,
      el.restart,
      el.fullscreen,
      el.download,
      el.save,
      el.edit
    ].forEach(button => {
      if (button) button.disabled = !enabled;
    });
  }

  /* ==========================================
     GAME MODE
  ========================================== */

  function selectMode(newMode) {
    mode = newMode;

    el.mode2D.classList.toggle("active", mode === "2D");
    el.mode3D.classList.toggle("active", mode === "3D");

    el.prompt.placeholder = mode === "2D"
      ? "Describe your 2D game..."
      : "Describe your 3D game...";

    clearMessage();
  }

  el.mode2D.addEventListener("click", () => selectMode("2D"));
  el.mode3D.addEventListener("click", () => selectMode("3D"));

  /* ==========================================
     CHARACTER COUNTER
  ========================================== */

  el.prompt.addEventListener("input", () => {
    if (el.count) {
      el.count.textContent =
        el.prompt.value.length + " / 5000";
    }
  });

  /* ==========================================
     EXAMPLE BUTTONS
  ========================================== */

  document.querySelectorAll(".example").forEach(button => {
    button.addEventListener("click", () => {
      el.prompt.value = button.dataset.prompt || "";

      if (el.count) {
        el.count.textContent =
          el.prompt.value.length + " / 5000";
      }

      selectMode(
        /3d/i.test(el.prompt.value) ? "3D" : "2D"
      );

      el.prompt.focus();
    });
  });

  /* ==========================================
     HTML EXTRACTION
  ========================================== */

  function extractHTML(text) {
    let html = String(text || "").trim();

    html = html.replace(/^```html\s*/i, "");
    html = html.replace(/^```\s*/i, "");
    html = html.replace(/\s*```$/i, "");

    const start = html.search(/<!doctype html|<html[\s>]/i);

    if (start >= 0) {
      html = html.slice(start);
    }

    const end = html.toLowerCase().lastIndexOf("</html>");

    if (end >= 0) {
      html = html.slice(0, end + 7);
    }

    if (!/<html[\s>]/i.test(html) ||
        !/<\/html>/i.test(html)) {
      throw new Error(
        "AI did not return complete HTML. Try a simpler prompt."
      );
    }

    return html;
  }

  /* ==========================================
     CONNECT TO AURIX BACKEND
  ========================================== */

  async function callAI(userPrompt, gameMode) {

    const systemPrompt = `
You are AURIX GAME MAKER.

Generate a complete, playable browser game.

Game type: ${gameMode}

Rules:
- Return one complete standalone HTML document.
- Put CSS and JavaScript inside the HTML.
- Do not use Markdown code fences.
- Implement actual working gameplay.
- Include a start screen and restart button.
- Include appropriate player controls.
- Include a score or progress system.
- Make the interface polished and responsive.
- For 2D, use HTML Canvas where appropriate.
- For 3D, you may use Three.js from its CDN.
- Make controls work on desktop.
- Do not return a static mockup.
- Return ONLY HTML.
`;

    const controller = new AbortController();

    const timer = setTimeout(
      () => controller.abort(),
      120000
    );

    try {

      const response = await fetch(API_URL + "/chat", {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          messages: [
            {
              role: "system",
              content: systemPrompt
            },
            {
              role: "user",
              content: userPrompt
            }
          ]
        }),

        signal: controller.signal
      });

      const raw = await response.text();

      let data;

      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(
          "Backend returned invalid JSON: " +
          raw.slice(0, 200)
        );
      }

      if (!response.ok) {
        throw new Error(
          data.error ||
          data.message ||
          "Backend HTTP error " + response.status
        );
      }

      const answer =
        data.reply ||
        data.response ||
        data.content ||
        data.message;

      if (typeof answer !== "string" || !answer.trim()) {
        throw new Error(
          "No AI reply received. Check your Worker response."
        );
      }

      return answer;

    } catch (error) {

      if (error.name === "AbortError") {
        throw new Error("Request timed out. Try again.");
      }

      if (error instanceof TypeError) {
        throw new Error(
          "Could not connect to AURIX backend. Check your internet, Worker URL and CORS settings."
        );
      }

      throw error;

    } finally {
      clearTimeout(timer);
    }
  }

  /* ==========================================
     SHOW GAME
  ========================================== */

  function showGame(html) {
    gameHTML = html;

    el.empty.style.display = "none";
    el.frame.style.display = "block";

    el.frame.srcdoc = html;

    el.subtitle.textContent = gameTitle;

    status("● GAME CREATED");

    updateButtons(true);
  }

  /* ==========================================
     GENERATE GAME
  ========================================== */

  async function generate(prompt) {

    if (busy) return;

    prompt = String(prompt || "").trim();

    if (!prompt) {
      message("Please enter a game description.", "error");
      el.prompt.focus();
      return;
    }

    busy = true;

    clearMessage();
    loading(true);
    status("● GENERATING");

    try {

      const answer = await callAI(prompt, mode);

      loading(true, "Preparing your game preview...");

      const html = extractHTML(answer);

      gameHTML = html;
      originalPrompt = prompt;
      gameTitle = "AURIX " + mode + " Game";

      showGame(html);

      message(
        "Game generated successfully! Press Play to test it.",
        "success"
      );

    } catch (error) {

      console.error("Game generation error:", error);

      status("● ERROR");

      message(
        error.message || "Game generation failed.",
        "error"
      );

    } finally {

      busy = false;
      loading(false);
    }
  }

  el.generate.addEventListener("click", () => {
    generate(el.prompt.value);
  });

  /* ==========================================
     PLAY BUTTON
  ========================================== */

  el.play.addEventListener("click", () => {
    if (!gameHTML) return;

    el.frame.focus();

    message(
      "Click inside the game preview to play.",
      "success"
    );
  });

  /* ==========================================
     RESTART BUTTON
  ========================================== */

  el.restart.addEventListener("click", () => {
    if (!gameHTML) return;

    el.frame.srcdoc = gameHTML;

    message("Game restarted.", "success");
  });

  /* ==========================================
     FULLSCREEN BUTTON
  ========================================== */

  el.fullscreen.addEventListener("click", async () => {
    if (!gameHTML) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.frame.requestFullscreen();
      }
    } catch (error) {
      message("Fullscreen is unavailable.", "error");
    }
  });

  /* ==========================================
     DOWNLOAD BUTTON
  ========================================== */

  el.download.addEventListener("click", () => {
    if (!gameHTML) return;

    const blob = new Blob(
      [gameHTML],
      { type: "text/html;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "aurix-game.html";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1500);

    message("Game downloaded successfully.", "success");
  });

  /* ==========================================
     SAVE SYSTEM
  ========================================== */

  function getGames() {
    try {
      const games = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "[]"
      );

      return Array.isArray(games) ? games : [];

    } catch {
      return [];
    }
  }

  function saveGames(games) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(games)
      );

      return true;

    } catch (error) {
      message(
        "Unable to save. Browser storage may be full.",
        "error"
      );

      return false;
    }
  }

  el.save.addEventListener("click", () => {

    if (!gameHTML) return;

    const games = getGames();

    games.unshift({
      id: Date.now(),
      title: gameTitle,
      mode,
      prompt: originalPrompt,
      html: gameHTML,
      date: new Date().toLocaleDateString()
    });

    if (saveGames(games)) {
      renderSaved();
      message("Game saved successfully.", "success");
    }
  });

  /* ==========================================
     RENDER SAVED GAMES
  ========================================== */

  function renderSaved() {

    const games = getGames();

    el.saved.replaceChildren();

    if (!games.length) {
      const empty = document.createElement("div");

      empty.className = "empty-saved";
      empty.textContent = "Your saved games will appear here.";

      el.saved.appendChild(empty);
      return;
    }

    games.forEach(game => {

      const card = document.createElement("div");
      card.className = "saved-game";

      const info = document.createElement("div");

      const title = document.createElement("strong");
      title.textContent = game.title || "Untitled Game";

      const date = document.createElement("small");
      date.textContent =
        (game.mode || "Game") + " · " + (game.date || "");

      info.append(title, date);

      const actions = document.createElement("div");
      actions.className = "saved-actions";

      const open = document.createElement("button");
      open.type = "button";
      open.textContent = "Open";

      open.addEventListener("click", () => {

        gameHTML = game.html;
        gameTitle = game.title;
        originalPrompt = game.prompt || "";

        selectMode(game.mode || "2D");

        el.prompt.value = originalPrompt;

        if (el.count) {
          el.count.textContent =
            originalPrompt.length + " / 5000";
        }

        showGame(gameHTML);

        message("Saved game opened.", "success");
      });

      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Delete";

      remove.addEventListener("click", () => {

        const updated = getGames().filter(
          item => item.id !== game.id
        );

        if (saveGames(updated)) {
          renderSaved();
        }
      });

      actions.append(open, remove);
      card.append(info, actions);

      el.saved.appendChild(card);
    });
  }

  /* ==========================================
     CLEAR ALL SAVED GAMES
  ========================================== */

  el.clear.addEventListener("click", () => {

    if (!getGames().length) {
      message("There are no saved games.", "info");
      return;
    }

    if (!confirm("Delete all saved games?")) return;

    if (saveGames([])) {
      renderSaved();
      message("Saved games cleared.", "success");
    }
  });

  /* ==========================================
     IMPROVE GAME
  ========================================== */

  el.edit.addEventListener("click", async () => {

    const improvement = el.editPrompt.value.trim();

    if (!gameHTML) return;

    if (!improvement) {
      message("Enter what you want to improve.", "error");
      return;
    }

    const prompt = `
Create an improved complete version of this browser game.

Original request:
${originalPrompt}

Existing game HTML:
${gameHTML}

Requested improvement:
${improvement}

Preserve existing gameplay and add the requested improvements.
Return a complete standalone HTML document only.
`;

    el.editPrompt.value = "";

    await generate(prompt);
  });

  /* ==========================================
     KEYBOARD SHORTCUT
  ========================================== */

  el.prompt.addEventListener("keydown", event => {

    if (
      event.key === "Enter" &&
      (event.ctrlKey || event.metaKey)
    ) {
      event.preventDefault();

      generate(el.prompt.value);
    }
  });

  /* ==========================================
     INITIALIZE
  ========================================== */

  selectMode("2D");

  updateButtons(false);

  renderSaved();

  if (el.count) {
    el.count.textContent = "0 / 5000";
  }

  status("● READY");

  console.log("AURIX GAME MAKER READY.");

});
