"use strict";

/* =========================================
   AURIX GAME MAKER
   ========================================= */

const API_URL =
  "https://nova-ai-backend.ishreyaskamble.workers.dev";

const STORAGE_KEY = "aurix_game_maker_library_v1";

/* =========================================
   ELEMENTS
   ========================================= */

const elements = {
  mode2D: document.getElementById("mode2D"),
  mode3D: document.getElementById("mode3D"),

  gamePrompt: document.getElementById("gamePrompt"),
  characterCount: document.getElementById("characterCount"),

  generateBtn: document.getElementById("generateBtn"),
  messageBox: document.getElementById("messageBox"),

  gameFrame: document.getElementById("gameFrame"),
  emptyState: document.getElementById("emptyState"),
  loadingState: document.getElementById("loadingState"),
  loadingText: document.getElementById("loadingText"),

  previewSubtitle: document.getElementById("previewSubtitle"),
  previewStatus: document.getElementById("previewStatus"),

  playBtn: document.getElementById("playBtn"),
  restartBtn: document.getElementById("restartBtn"),
  fullscreenBtn: document.getElementById("fullscreenBtn"),
  downloadBtn: document.getElementById("downloadBtn"),
  saveBtn: document.getElementById("saveBtn"),

  editPrompt: document.getElementById("editPrompt"),
  editBtn: document.getElementById("editBtn"),

  savedGames: document.getElementById("savedGames"),
  clearSavedBtn: document.getElementById("clearSavedBtn")
};

/* =========================================
   APPLICATION STATE
   ========================================= */

let selectedMode = "2D";
let currentGameHTML = "";
let currentGameTitle = "My AURIX Game";
let currentPrompt = "";
let isGenerating = false;

/* =========================================
   HELPERS
   ========================================= */

function showMessage(message, type = "info") {
  elements.messageBox.textContent = message;
  elements.messageBox.className = "message-box show " + type;
}

function hideMessage() {
  elements.messageBox.textContent = "";
  elements.messageBox.className = "message-box";
}

function setPreviewStatus(message) {
  elements.previewStatus.textContent = message;
}

function setLoading(active, message) {
  elements.loadingState.style.display = active ? "flex" : "none";

  if (message) {
    elements.loadingText.textContent = message;
  }

  elements.generateBtn.disabled = active;
  elements.generateBtn.innerHTML = active
    ? "<span>✦</span> GENERATING GAME..."
    : "<span>✦</span> GENERATE MY GAME";
}

function setGameButtons(enabled) {
  elements.playBtn.disabled = !enabled;
  elements.restartBtn.disabled = !enabled;
  elements.fullscreenBtn.disabled = !enabled;
  elements.downloadBtn.disabled = !enabled;
  elements.saveBtn.disabled = !enabled;
  elements.editBtn.disabled = !enabled;
}

/* =========================================
   GAME MODE
   ========================================= */

function selectMode(mode) {
  selectedMode = mode;

  elements.mode2D.classList.toggle("active", mode === "2D");
  elements.mode3D.classList.toggle("active", mode === "3D");

  elements.gamePrompt.placeholder =
    mode === "2D"
      ? "Describe your 2D game. Example: Create a platform game with jumping, enemies, coins and levels..."
      : "Describe your 3D game. Example: Create a 3D racing game with cars, roads, obstacles and a score system...";

  hideMessage();
}

elements.mode2D.addEventListener("click", () => selectMode("2D"));
elements.mode3D.addEventListener("click", () => selectMode("3D"));

/* =========================================
   CHARACTER COUNTER
   ========================================= */

elements.gamePrompt.addEventListener("input", () => {
  elements.characterCount.textContent =
    elements.gamePrompt.value.length + " / 5000";
});

/* =========================================
   EXAMPLE PROMPTS
   ========================================= */

document.querySelectorAll(".example").forEach(button => {
  button.addEventListener("click", () => {
    const prompt = button.dataset.prompt || "";

    elements.gamePrompt.value = prompt;
    elements.characterCount.textContent =
      prompt.length + " / 5000";

    if (prompt.toLowerCase().includes("3d")) {
      selectMode("3D");
    } else {
      selectMode("2D");
    }

    elements.gamePrompt.focus();
    hideMessage();
  });
});

/* =========================================
   EXTRACT HTML FROM AI RESPONSE
   ========================================= */

function extractGameHTML(response) {
  if (typeof response !== "string") {
    throw new Error("The AI response was empty or invalid.");
  }

  let html = response.trim();

  // Remove Markdown code fences.
  html = html.replace(/^```(?:html)?\s*/i, "");
  html = html.replace(/\s*```$/i, "");

  // Find the actual HTML document.
  const start = html.search(/<!doctype html|<html[\s>]/i);

  if (start !== -1) {
    html = html.slice(start);
  }

  const end = html.toLowerCase().lastIndexOf("</html>");

  if (end !== -1) {
    html = html.slice(0, end + 7);
  }

  if (
    !/<html[\s>]/i.test(html) ||
    !/<\/html>/i.test(html)
  ) {
    throw new Error(
      "The AI did not return a complete HTML game. Try generating again with a shorter prompt."
    );
  }

  return html;
}

/* =========================================
   AI BACKEND REQUEST
   ========================================= */

async function askAurix(prompt, mode) {
  const systemPrompt = `
You are AURIX GAME MAKER, an expert browser game developer.

Your task is to generate complete, playable browser games.

GAME TYPE: ${mode}

STRICT REQUIREMENTS:

1. Return a complete standalone HTML document.
2. Include all required CSS and JavaScript inside that HTML.
3. Do not return Markdown code fences.
4. Do not provide explanations outside the HTML.
5. The game must actually work, not be a static mockup.
6. Include working gameplay and controls.
7. Include a visible start screen and start button.
8. Include a restart option.
9. Include a score or progress system appropriate to the game.
10. Make the game responsive.
11. Include instructions so the player knows how to play.
12. Avoid unnecessary external dependencies.

For 2D games:
- Prefer HTML Canvas.
- Implement a real game loop.
- Implement keyboard and mouse controls when appropriate.
- Include collision detection where needed.

For 3D games:
- You may use Three.js from its public CDN.
- Implement a real 3D scene and camera.
- Include working player controls.
- Handle window resizing.
- Show a useful message if the 3D library fails to load.

Do not claim a feature works unless you implement it.

Return ONLY the complete HTML document.
`;

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 120000);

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
            content: prompt
          }
        ]
      }),

      signal: controller.signal
    });

    const rawText = await response.text();

    let data;

    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error(
        "The backend returned an invalid response. Check your Cloudflare Worker."
      );
    }

    if (!response.ok) {
      throw new Error(
        data.error ||
        data.message ||
        "Backend error: HTTP " + response.status
      );
    }

    const reply =
      data.reply ||
      data.response ||
      data.content ||
      data.message;

    if (!reply || typeof reply !== "string") {
      throw new Error(
        "The backend responded, but no AI game code was returned. Check the Worker response format."
      );
    }

    return reply;

  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        "Game generation timed out. Try a shorter game prompt."
      );
    }

    if (
      error instanceof TypeError &&
      !error.message
    ) {
      throw new Error(
        "Could not connect to AURIX AI. Check your internet connection and backend."
      );
    }

    throw error;

  } finally {
    clearTimeout(timeout);
  }
}

/* =========================================
   DISPLAY GENERATED GAME
   ========================================= */

function displayGame(html) {
  currentGameHTML = html;

  elements.emptyState.style.display = "none";
  elements.gameFrame.style.display = "block";

  // A sandboxed iframe prevents generated game code
  // from accessing the parent page's normal DOM.
  elements.gameFrame.srcdoc = html;

  elements.previewSubtitle.textContent =
    currentGameTitle;

  setPreviewStatus("● GAME CREATED");

  setGameButtons(true);
}

/* =========================================
   GENERATE GAME
   ========================================= */

async function generateGame(prompt, mode) {
  if (isGenerating) return;

  if (!prompt || !prompt.trim()) {
    showMessage(
      "Please describe the game you want to create.",
      "error"
    );

    elements.gamePrompt.focus();
    return;
  }

  if (prompt.length > 5000) {
    showMessage(
      "Your prompt is too long. Please shorten it.",
      "error"
    );

    return;
  }

  isGenerating = true;

  hideMessage();
  setLoading(true, "AURIX AI is designing your game...");
  setPreviewStatus("● GENERATING");

  try {
    const reply = await askAurix(prompt, mode);

    elements.loadingText.textContent =
      "Preparing your game preview...";

    const html = extractGameHTML(reply);

    currentPrompt = prompt;
    currentGameTitle = "AURIX " + mode + " Game";

    displayGame(html);

    showMessage(
      "Your game has been generated! Try the Play button.",
      "success"
    );

  } catch (error) {
    console.error("AURIX GAME MAKER ERROR:", error);

    setPreviewStatus("● GENERATION FAILED");

    showMessage(
      error.message || "Something went wrong while generating your game.",
      "error"
    );

  } finally {
    isGenerating = false;
    setLoading(false);
  }
}

elements.generateBtn.addEventListener("click", () => {
  generateGame(
    elements.gamePrompt.value.trim(),
    selectedMode
  );
});

/* =========================================
   PLAY
   ========================================= */

elements.playBtn.addEventListener("click", () => {
  if (!currentGameHTML) return;

  elements.gameFrame.focus();

  showMessage(
    "Game preview is active. Click inside the game to use its controls.",
    "info"
  );
});

/* =========================================
   RESTART
   ========================================= */

elements.restartBtn.addEventListener("click", () => {
  if (!currentGameHTML) return;

  // Reload the complete generated document.
  elements.gameFrame.srcdoc = currentGameHTML;

  showMessage("Game restarted.", "success");
});

/* =========================================
   FULLSCREEN
   ========================================= */

elements.fullscreenBtn.addEventListener("click", async () => {
  if (!currentGameHTML) return;

  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await elements.gameFrame.requestFullscreen();
    }
  } catch (error) {
    showMessage(
      "Fullscreen could not be opened in this browser.",
      "error"
    );
  }
});

/* =========================================
   DOWNLOAD GAME
   ========================================= */

elements.downloadBtn.addEventListener("click", () => {
  if (!currentGameHTML) return;

  const blob = new Blob(
    [currentGameHTML],
    { type: "text/html;charset=utf-8" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = "aurix-game.html";

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showMessage(
    "Your game HTML file has been downloaded.",
    "success"
  );
});

/* =========================================
   SAVE GAMES
   ========================================= */

function readSavedGames() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    return Array.isArray(saved) ? saved : [];

  } catch {
    return [];
  }
}

function writeSavedGames(games) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(games)
    );

    return true;

  } catch (error) {
    showMessage(
      "Could not save this game. Browser storage may be full.",
      "error"
    );

    return false;
  }
}

function saveCurrentGame() {
  if (!currentGameHTML) return;

  const games = readSavedGames();

  const game = {
    id: Date.now(),
    title: currentGameTitle,
    mode: selectedMode,
    prompt: currentPrompt,
    html: currentGameHTML,
    date: new Date().toLocaleDateString()
  };

  games.unshift(game);

  if (!writeSavedGames(games)) return;

  renderSavedGames();

  showMessage(
    "Game saved successfully in your browser.",
    "success"
  );
}

elements.saveBtn.addEventListener("click", saveCurrentGame);

/* =========================================
   RENDER SAVED GAMES
   ========================================= */

function renderSavedGames() {
  const games = readSavedGames();

  elements.savedGames.innerHTML = "";

  if (games.length === 0) {
    const empty = document.createElement("div");

    empty.className = "empty-saved";
    empty.textContent =
      "Your saved games will appear here.";

    elements.savedGames.appendChild(empty);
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

    info.appendChild(title);
    info.appendChild(date);

    const actions = document.createElement("div");
    actions.className = "saved-actions";

    const loadButton = document.createElement("button");
    loadButton.type = "button";
    loadButton.textContent = "Open";

    loadButton.addEventListener("click", () => {
      currentGameHTML = game.html;
      currentGameTitle = game.title;
      currentPrompt = game.prompt || "";
      selectedMode = game.mode || "2D";

      selectMode(selectedMode);

      elements.gamePrompt.value = currentPrompt;
      elements.characterCount.textContent =
        currentPrompt.length + " / 5000";

      displayGame(currentGameHTML);

      showMessage(
        "Saved game opened successfully.",
        "success"
      );
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", () => {
      const updated = readSavedGames().filter(
        item => item.id !== game.id
      );

      if (writeSavedGames(updated)) {
        renderSavedGames();
      }
    });

    actions.appendChild(loadButton);
    actions.appendChild(deleteButton);

    card.appendChild(info);
    card.appendChild(actions);

    elements.savedGames.appendChild(card);
  });
}

/* =========================================
   CLEAR SAVED GAMES
   ========================================= */

elements.clearSavedBtn.addEventListener("click", () => {
  const games = readSavedGames();

  if (games.length === 0) {
    showMessage("There are no saved games to clear.", "info");
    return;
  }

  const confirmed = window.confirm(
    "Delete all your saved games?"
  );

  if (!confirmed) return;

  if (writeSavedGames([])) {
    renderSavedGames();

    showMessage(
      "All saved games have been cleared.",
      "success"
    );
  }
});

/* =========================================
   IMPROVE GAME
   ========================================= */

elements.editBtn.addEventListener("click", async () => {
  const improvement = elements.editPrompt.value.trim();

  if (!currentGameHTML) return;

  if (!improvement) {
    showMessage(
      "Describe what you want to improve.",
      "error"
    );

    return;
  }

  const improvedPrompt = `
Create a complete updated version of my existing browser game.

Original game request:
${currentPrompt}

Requested improvements:
${improvement}

Keep the original game's main concept and existing working features.
Implement the requested improvements.
Return a complete standalone HTML document with all CSS and JavaScript included.
Return only the HTML document.
`;

  elements.editPrompt.value = "";

  await generateGame(improvedPrompt, selectedMode);
});

/* =========================================
   KEYBOARD SHORTCUT
   ========================================= */

elements.gamePrompt.addEventListener("keydown", event => {
  if (
    event.key === "Enter" &&
    (event.ctrlKey || event.metaKey)
  ) {
    event.preventDefault();

    if (!isGenerating) {
      generateGame(
        elements.gamePrompt.value.trim(),
        selectedMode
      );
    }
  }
});

/* =========================================
   INITIALIZE
   ========================================= */

function initializeGameMaker() {
  setGameButtons(false);
  renderSavedGames();

  elements.characterCount.textContent =
    "0 / 5000";

  setPreviewStatus("● READY");

  console.log("AURIX GAME MAKER initialized.");
}

initializeGameMaker();
