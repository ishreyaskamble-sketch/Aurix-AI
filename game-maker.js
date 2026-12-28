document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  // ==========================================
  // AURIX GAME MAKER - COMPLETE JAVASCRIPT
  // ==========================================

  const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";

  const $ = (id) => document.getElementById(id);

  const el = {
    mode2D: $("mode2D"),
    mode3D: $("mode3D"),
    prompt: $("gamePrompt"),
    characterCount: $("characterCount"),
    generateBtn: $("generateBtn"),
    messageBox: $("messageBox"),
    previewSubtitle: $("previewSubtitle"),
    previewStatus: $("previewStatus"),
    emptyState: $("emptyState"),
    loadingState: $("loadingState"),
    loadingText: $("loadingText"),
    gameFrame: $("gameFrame"),
    playBtn: $("playBtn"),
    restartBtn: $("restartBtn"),
    fullscreenBtn: $("fullscreenBtn"),
    downloadBtn: $("downloadBtn"),
    saveBtn: $("saveBtn"),
    editPrompt: $("editPrompt"),
    editBtn: $("editBtn"),
    clearSavedBtn: $("clearSavedBtn"),
    savedGames: $("savedGames")
  };

  const required = [
    "mode2D", "mode3D", "gamePrompt", "generateBtn",
    "gameFrame", "playBtn", "restartBtn", "fullscreenBtn",
    "downloadBtn", "saveBtn"
  ];

  const missing = required.filter(id => !$(id));

  if (missing.length) {
    console.error("AURIX missing HTML elements:", missing);
    alert("AURIX Game Maker HTML is missing: " + missing.join(", "));
    return;
  }

  let currentMode = "2D";
  let currentGameHTML = "";
  let currentGameName = "My AURIX Game";
  let generating = false;

  // ==========================================
  // MESSAGE DISPLAY
  // ==========================================

  function showMessage(message, type = "error") {
    if (!el.messageBox) {
      console.log(message);
      return;
    }

    el.messageBox.textContent = message;
    el.messageBox.style.display = "block";
    el.messageBox.dataset.type = type;
  }

  function hideMessage() {
    if (!el.messageBox) return;
    el.messageBox.textContent = "";
    el.messageBox.style.display = "none";
  }

  function setLoading(active, text = "Creating your game...") {
    if (el.loadingState) {
      el.loadingState.style.display = active ? "flex" : "none";
    }

    if (el.emptyState) {
      el.emptyState.style.display = active ? "none" : "flex";
    }

    if (el.loadingText) {
      el.loadingText.textContent = text;
    }

    if (el.generateBtn) {
      el.generateBtn.disabled = active;
      el.generateBtn.textContent = active ? "GENERATING..." : "GENERATE GAME";
    }

    if (el.previewStatus) {
      el.previewStatus.textContent = active ? "Generating..." : "Ready";
    }
  }

  // ==========================================
  // MODE SELECTION
  // ==========================================

  function selectMode(mode) {
    currentMode = mode;

    el.mode2D.classList.toggle("active", mode === "2D");
    el.mode3D.classList.toggle("active", mode === "3D");

    if (el.previewSubtitle) {
      el.previewSubtitle.textContent =
        mode === "2D" ? "2D GAME PREVIEW" : "3D GAME PREVIEW";
    }

    hideMessage();
  }

  el.mode2D.addEventListener("click", () => selectMode("2D"));
  el.mode3D.addEventListener("click", () => selectMode("3D"));

  // ==========================================
  // PROMPT CHARACTER COUNT
  // ==========================================

  if (el.prompt && el.characterCount) {
    el.prompt.addEventListener("input", () => {
      el.characterCount.textContent = el.prompt.value.length;
    });
  }

  // ==========================================
  // EXAMPLE PROMPTS
  // ==========================================

  document.querySelectorAll(".example").forEach(button => {
    button.addEventListener("click", () => {
      const prompt = button.dataset.prompt || button.textContent.trim();

      el.prompt.value = prompt;

      if (el.characterCount) {
        el.characterCount.textContent = prompt.length;
      }

      el.prompt.focus();
      hideMessage();
    });
  });

  // ==========================================
  // BACKEND REQUEST
  // ==========================================

  async function callAI(prompt) {
    const systemPrompt = `
You are AURIX GAME ENGINE, an expert HTML5 game developer.

Create a complete, playable ${currentMode} browser game.

IMPORTANT RULES:
1. Return a complete HTML document.
2. Include all CSS and JavaScript inside the HTML.
3. Do not use Markdown code fences.
4. Do not explain your code.
5. Do not use placeholders or unfinished functions.
6. Make the game playable immediately.
7. Include a start screen, game controls, score and restart functionality.
8. Make the interface polished and responsive.
9. For 2D, use HTML Canvas.
10. For 3D, use Three.js from its CDN.
11. Ensure the game works inside an iframe.
12. Return only the complete HTML document.

The game must follow this user request:
${prompt}
`;

    let response;

    try {
      response = await fetch(API_URL + "/chat", {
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
              content: "Build the complete playable game now."
            }
          ]
        })
      });
    } catch (error) {
      throw new Error(
        "NETWORK ERROR: Could not connect to AURIX backend. " +
        "Check your internet connection and Worker URL. Details: " +
        error.message
      );
    }

    const rawText = await response.text();

    let data;

    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error(
        "BACKEND ERROR: The server returned invalid JSON. " +
        "HTTP " + response.status + ". Response: " +
        rawText.slice(0, 500)
      );
    }

    if (!response.ok) {
      throw new Error(
        "HTTP " + response.status + ": " +
        (data.error || data.message || rawText.slice(0, 500))
      );
    }

    if (data.error) {
      throw new Error("AI PROVIDER ERROR: " + data.error);
    }

    const reply =
      data.reply ||
      data.response ||
      data.content ||
      data.message;

    if (!reply || typeof reply !== "string") {
      throw new Error(
        "EMPTY AI RESPONSE: Backend did not return a text reply. " +
        JSON.stringify(data).slice(0, 500)
      );
    }

    return reply;
  }

  // ==========================================
  // EXTRACT GENERATED HTML
  // ==========================================

  function extractHTML(reply) {
    let html = reply.trim();

    html = html
      .replace(/^```html\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    const start = html.toLowerCase().indexOf("<!doctype html");

    if (start !== -1) {
      html = html.slice(start);
    } else {
      const htmlStart = html.toLowerCase().indexOf("<html");

      if (htmlStart !== -1) {
        html = html.slice(htmlStart);
      }
    }

    const end = html.toLowerCase().lastIndexOf("</html>");

    if (end !== -1) {
      html = html.slice(0, end + 7);
    }

    if (
      !html.toLowerCase().includes("<html") &&
      !html.toLowerCase().includes("<body")
    ) {
      throw new Error(
        "NO HTML GAME FOUND: The AI replied, but did not return a complete HTML game. Try generating again."
      );
    }

    return html;
  }

  // ==========================================
  // DISPLAY GAME
  // ==========================================

  function showGame(html) {
    currentGameHTML = html;

    el.gameFrame.srcdoc = html;
    el.gameFrame.style.display = "block";

    if (el.emptyState) {
      el.emptyState.style.display = "none";
    }

    if (el.loadingState) {
      el.loadingState.style.display = "none";
    }

    if (el.previewStatus) {
      el.previewStatus.textContent = "Game Ready";
    }

    if (el.previewSubtitle) {
      el.previewSubtitle.textContent =
        currentMode + " GAME GENERATED SUCCESSFULLY";
    }
  }

  // ==========================================
  // GENERATE GAME
  // ==========================================

  async function generateGame(customPrompt) {
    if (generating) return;

    const prompt = (customPrompt || el.prompt.value).trim();

    if (!prompt) {
      showMessage("Please enter a game idea first.");
      el.prompt.focus();
      return;
    }

    if (prompt.length < 5) {
      showMessage("Please describe your game idea in more detail.");
      return;
    }

    generating = true;
    hideMessage();
    setLoading(true, "Connecting to AURIX AI...");

    try {
      console.log("AURIX: Sending game prompt:", prompt);

      setLoading(true, "AI is designing your game...");

      const reply = await callAI(prompt);

      console.log("AURIX AI response:", reply);

      setLoading(true, "Building your game preview...");

      const html = extractHTML(reply);

      currentGameName = prompt.slice(0, 45);

      showGame(html);

      showMessage("Your game has been generated successfully!", "success");

    } catch (error) {
      console.error("AURIX GENERATION ERROR:", error);

      setLoading(false);

      if (el.emptyState) {
        el.emptyState.style.display = currentGameHTML ? "none" : "flex";
      }

      if (el.previewStatus) {
        el.previewStatus.textContent = "Generation Failed";
      }

      showMessage("GENERATION FAILED\n\n" + error.message);

    } finally {
      generating = false;

      if (el.generateBtn) {
        el.generateBtn.disabled = false;
        el.generateBtn.textContent = "GENERATE GAME";
      }
    }
  }

  el.generateBtn.addEventListener("click", () => generateGame());

  // ==========================================
  // PLAY GAME
  // ==========================================

  el.playBtn.addEventListener("click", () => {
    if (!currentGameHTML) {
      showMessage("Generate a game first.");
      return;
    }

    try {
      el.gameFrame.contentWindow.focus();
    } catch (error) {
      console.error(error);
    }
  });

  // ==========================================
  // RESTART GAME
  // ==========================================

  el.restartBtn.addEventListener("click", () => {
    if (!currentGameHTML) {
      showMessage("Generate a game first.");
      return;
    }

    el.gameFrame.srcdoc = currentGameHTML;
  });

  // ==========================================
  // FULLSCREEN
  // ==========================================

  el.fullscreenBtn.addEventListener("click", async () => {
    if (!currentGameHTML) {
      showMessage("Generate a game first.");
      return;
    }

    try {
      if (el.gameFrame.requestFullscreen) {
        await el.gameFrame.requestFullscreen();
      } else {
        showMessage("Fullscreen is not supported by this browser.");
      }
    } catch (error) {
      showMessage("Fullscreen error: " + error.message);
    }
  });

  // ==========================================
  // DOWNLOAD GAME
  // ==========================================

  el.downloadBtn.addEventListener("click", () => {
    if (!currentGameHTML) {
      showMessage("Generate a game first.");
      return;
    }

    const blob = new Blob([currentGameHTML], {
      type: "text/html"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "aurix-game.html";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  });

  // ==========================================
  // SAVE GAME
  // ==========================================

  function getSavedGames() {
    try {
      return JSON.parse(
        localStorage.getItem("aurix_saved_games") || "[]"
      );
    } catch {
      return [];
    }
  }

  function saveGame() {
    if (!currentGameHTML) {
      showMessage("Generate a game before saving.");
      return;
    }

    const games = getSavedGames();

    games.unshift({
      name: currentGameName,
      mode: currentMode,
      html: currentGameHTML,
      date: new Date().toLocaleString()
    });

    try {
      localStorage.setItem(
        "aurix_saved_games",
        JSON.stringify(games.slice(0, 30))
      );

      renderSavedGames();
      showMessage("Game saved successfully!", "success");

    } catch (error) {
      showMessage("Could not save game: " + error.message);
    }
  }

  el.saveBtn.addEventListener("click", saveGame);

  // ==========================================
  // SAVED GAMES LIBRARY
  // ==========================================

  function renderSavedGames() {
    if (!el.savedGames) return;

    const games = getSavedGames();

    if (!games.length) {
      el.savedGames.innerHTML = "<p>No saved games yet.</p>";
      return;
    }

    el.savedGames.innerHTML = "";

    games.forEach((game, index) => {
      const item = document.createElement("div");
      item.className = "saved-game-item";

      const title = document.createElement("strong");
      title.textContent = game.name || "Untitled Game";

      const details = document.createElement("small");
      details.textContent = (game.mode || "2D") + " · " + (game.date || "");

      const loadButton = document.createElement("button");
      loadButton.textContent = "Open";
      loadButton.type = "button";

      loadButton.addEventListener("click", () => {
        currentGameHTML = game.html;
        currentGameName = game.name || "Saved Game";
        currentMode = game.mode || "2D";

        selectMode(currentMode);
        showGame(currentGameHTML);
        hideMessage();
      });

      item.append(title, details, loadButton);
      el.savedGames.appendChild(item);
    });
  }

  if (el.clearSavedBtn) {
    el.clearSavedBtn.addEventListener("click", () => {
      if (!confirm("Delete all saved games?")) return;

      localStorage.removeItem("aurix_saved_games");
      renderSavedGames();
      showMessage("Saved games cleared.", "success");
    });
  }

  // ==========================================
  // IMPROVE GAME
  // ==========================================

  if (el.editBtn) {
    el.editBtn.addEventListener("click", () => {
      const instruction = el.editPrompt
        ? el.editPrompt.value.trim()
        : "";

      if (!currentGameHTML) {
        showMessage("Generate a game before editing.");
        return;
      }

      if (!instruction) {
        showMessage("Enter what you want to improve.");
        return;
      }

      const newPrompt =
        "Create a complete improved version of this game. " +
        "Original game idea: " + currentGameName +
        ". Requested improvements: " + instruction;

      el.prompt.value = newPrompt;
      generateGame(newPrompt);
    });
  }

  // ==========================================
  // KEYBOARD SHORTCUT
  // ==========================================

  if (el.prompt) {
    el.prompt.addEventListener("keydown", event => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        generateGame();
      }
    });
  }

  // ==========================================
  // INITIALIZE
  // ==========================================

  selectMode("2D");
  renderSavedGames();

  if (el.gameFrame) {
    el.gameFrame.style.display = "none";
  }

  console.log("AURIX GAME MAKER initialized successfully.");
});
