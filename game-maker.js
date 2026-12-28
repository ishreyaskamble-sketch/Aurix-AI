document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  // ============================================
  // AURIX GAME MAKER V3
  // ============================================

  const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";
  const STORAGE_KEY = "aurix_saved_games";

  const $ = id => document.getElementById(id);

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
    "mode2D",
    "mode3D",
    "gamePrompt",
    "generateBtn",
    "gameFrame",
    "playBtn",
    "restartBtn",
    "fullscreenBtn",
    "downloadBtn",
    "saveBtn"
  ];

  const missing = required.filter(id => !$(id));

  if (missing.length) {
    console.error("Missing HTML elements:", missing);
    alert("Missing HTML elements: " + missing.join(", "));
    return;
  }

  let currentMode = "2D";
  let currentHTML = "";
  let currentName = "My AURIX Game";
  let generating = false;

  // ============================================
  // MESSAGES
  // ============================================

  function message(text, type = "error") {
    if (!el.messageBox) {
      console.log(text);
      return;
    }

    el.messageBox.textContent = text;
    el.messageBox.style.display = "block";
    el.messageBox.dataset.type = type;
  }

  function clearMessage() {
    if (!el.messageBox) return;

    el.messageBox.textContent = "";
    el.messageBox.style.display = "none";
  }

  function loading(active, text = "Creating your game...") {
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
      el.generateBtn.textContent = active
        ? "GENERATING..."
        : "GENERATE GAME";
    }

    if (el.previewStatus) {
      el.previewStatus.textContent = active
        ? "Generating..."
        : "Ready";
    }
  }

  // ============================================
  // MODE
  // ============================================

  function setMode(mode) {
    currentMode = mode;

    el.mode2D.classList.toggle("active", mode === "2D");
    el.mode3D.classList.toggle("active", mode === "3D");

    if (el.previewSubtitle) {
      el.previewSubtitle.textContent = mode + " GAME PREVIEW";
    }

    clearMessage();
  }

  el.mode2D.addEventListener("click", () => setMode("2D"));
  el.mode3D.addEventListener("click", () => setMode("3D"));

  // ============================================
  // CHARACTER COUNT
  // ============================================

  if (el.characterCount) {
    el.prompt.addEventListener("input", () => {
      el.characterCount.textContent = el.prompt.value.length;
    });
  }

  // ============================================
  // EXAMPLE PROMPTS
  // ============================================

  document.querySelectorAll(".example").forEach(button => {
    button.addEventListener("click", () => {
      const prompt =
        button.dataset.prompt ||
        button.textContent.trim();

      el.prompt.value = prompt;

      if (el.characterCount) {
        el.characterCount.textContent = prompt.length;
      }

      el.prompt.focus();
      clearMessage();
    });
  });

  // ============================================
  // AI REQUEST
  // ============================================

  async function requestAI(prompt) {
    const systemPrompt = `
You are AURIX GAME ENGINE, a professional browser game developer.

Create a complete playable ${currentMode} HTML5 game.

USER GAME IDEA:
${prompt}

MANDATORY REQUIREMENTS:

1. Return a complete HTML document.
2. Begin your response with <!DOCTYPE html>.
3. Include all CSS inside <style>.
4. Include all JavaScript inside <script>.
5. End with </html>.
6. Never use Markdown code fences.
7. Never return explanations.
8. Do not leave TODOs or placeholders.
9. Make the game playable immediately.
10. Include a polished start screen.
11. Include score and game controls.
12. Include a working restart feature.
13. Make the game responsive.
14. Use Canvas for 2D games.
15. Use Three.js CDN for 3D games.
16. Keep the entire game in one HTML file.
17. Make all buttons functional.
18. Ensure the game can run inside an iframe.

Return ONLY the HTML source code.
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
              content: "Generate the complete playable HTML game now."
            }
          ]
        })
      });
    } catch (error) {
      throw new Error(
        "NETWORK ERROR: " + error.message +
        ". Check the backend URL, internet connection and CORS settings."
      );
    }

    const raw = await response.text();

    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error(
        "INVALID BACKEND RESPONSE. HTTP " +
        response.status +
        ". Response: " +
        raw.slice(0, 700)
      );
    }

    if (!response.ok) {
      throw new Error(
        "HTTP " + response.status + ": " +
        (data.error || data.message || JSON.stringify(data))
      );
    }

    if (data.error) {
      throw new Error(
        "AI ERROR: " + data.error
      );
    }

    const reply =
      data.reply ||
      data.response ||
      data.content ||
      data.message;

    if (typeof reply !== "string" || !reply.trim()) {
      throw new Error(
        "EMPTY AI RESPONSE: " + JSON.stringify(data).slice(0, 700)
      );
    }

    return reply;
  }

  // ============================================
  // HTML EXTRACTION
  // ============================================

  function extractHTML(reply) {
    let html = String(reply || "").trim();

    // Remove Markdown fences
    html = html
      .replace(/^```(?:html|HTML)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    // Remove explanation before the HTML
    const documentStart = html.search(
      /<!doctype\s+html|<html[\s>]/i
    );

    if (documentStart >= 0) {
      html = html.slice(documentStart);
    }

    // Complete document
    if (
      /<html[\s>]/i.test(html) &&
      /<\/html>/i.test(html)
    ) {
      return html;
    }

    // HTML fragment
    const hasUsefulHTML =
      /<(canvas|body|div|main|section|button|script|style)[\s>]/i.test(html);

    if (hasUsefulHTML) {
      return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>AURIX Generated Game</title>
<style>
* { box-sizing: border-box; }
html, body { margin: 0; min-height: 100%; }
body { overflow: auto; }
</style>
</head>
<body>
${html}
</body>
</html>`;
    }

    throw new Error(
      "The AI returned text but no usable HTML. " +
      "Its response may be incomplete. Preview: " +
      html.slice(0, 300)
    );
  }

  // ============================================
  // PREVIEW
  // ============================================

  function displayGame(html) {
    currentHTML = html;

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
        currentMode + " GAME GENERATED";
    }
  }

  // ============================================
  // GENERATE
  // ============================================

  async function generate(promptOverride) {
    if (generating) return;

    const prompt = String(
      promptOverride || el.prompt.value
    ).trim();

    if (prompt.length < 5) {
      message("Please enter a game idea with at least 5 characters.");
      el.prompt.focus();
      return;
    }

    generating = true;
    clearMessage();

    loading(true, "Connecting to AURIX AI...");

    try {
      console.log("AURIX prompt:", prompt);

      loading(true, "AI is designing your game...");

      const reply = await requestAI(prompt);

      console.log("AURIX raw response:", reply);

      loading(true, "Preparing game preview...");

      const html = extractHTML(reply);

      currentName = prompt.slice(0, 60);

      displayGame(html);

      message("Game generated successfully!", "success");

    } catch (error) {
      console.error("AURIX GAME GENERATION ERROR:", error);

      loading(false);

      if (currentHTML && el.emptyState) {
        el.emptyState.style.display = "none";
      }

      if (el.previewStatus) {
        el.previewStatus.textContent = "Generation Failed";
      }

      message(
        "GENERATION FAILED\n\n" +
        error.message
      );

    } finally {
      generating = false;

      el.generateBtn.disabled = false;
      el.generateBtn.textContent = "GENERATE GAME";
    }
  }

  el.generateBtn.addEventListener("click", () => generate());

  // ============================================
  // PLAY
  // ============================================

  el.playBtn.addEventListener("click", () => {
    if (!currentHTML) {
      message("Generate a game first.");
      return;
    }

    try {
      el.gameFrame.contentWindow.focus();
    } catch (error) {
      console.error(error);
    }
  });

  // ============================================
  // RESTART
  // ============================================

  el.restartBtn.addEventListener("click", () => {
    if (!currentHTML) {
      message("Generate a game first.");
      return;
    }

    el.gameFrame.srcdoc = currentHTML;
  });

  // ============================================
  // FULLSCREEN
  // ============================================

  el.fullscreenBtn.addEventListener("click", async () => {
    if (!currentHTML) {
      message("Generate a game first.");
      return;
    }

    try {
      await el.gameFrame.requestFullscreen();
    } catch (error) {
      message("Fullscreen error: " + error.message);
    }
  });

  // ============================================
  // DOWNLOAD
  // ============================================

  el.downloadBtn.addEventListener("click", () => {
    if (!currentHTML) {
      message("Generate a game first.");
      return;
    }

    const blob = new Blob([currentHTML], {
      type: "text/html"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "aurix-game.html";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // ============================================
  // SAVED GAMES
  // ============================================

  function getSavedGames() {
    try {
      return JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "[]"
      );
    } catch {
      return [];
    }
  }

  function renderSavedGames() {
    if (!el.savedGames) return;

    const games = getSavedGames();

    el.savedGames.innerHTML = "";

    if (!games.length) {
      const empty = document.createElement("p");
      empty.textContent = "No saved games yet.";
      el.savedGames.appendChild(empty);
      return;
    }

    games.forEach((game, index) => {
      const item = document.createElement("div");
      item.className = "saved-game-item";

      const title = document.createElement("strong");
      title.textContent = game.name || "Untitled Game";

      const details = document.createElement("small");
      details.textContent =
        (game.mode || "2D") + " · " + (game.date || "");

      const open = document.createElement("button");
      open.type = "button";
      open.textContent = "Open";

      open.addEventListener("click", () => {
        currentHTML = game.html;
        currentName = game.name;
        setMode(game.mode || "2D");
        displayGame(game.html);
        clearMessage();
      });

      item.append(title, details, open);
      el.savedGames.appendChild(item);
    });
  }

  el.saveBtn.addEventListener("click", () => {
    if (!currentHTML) {
      message("Generate a game before saving.");
      return;
    }

    const games = getSavedGames();

    games.unshift({
      name: currentName,
      mode: currentMode,
      html: currentHTML,
      date: new Date().toLocaleString()
    });

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(games.slice(0, 30))
      );

      renderSavedGames();
      message("Game saved successfully!", "success");

    } catch (error) {
      message("Save failed: " + error.message);
    }
  });

  if (el.clearSavedBtn) {
    el.clearSavedBtn.addEventListener("click", () => {
      if (!confirm("Delete all saved games?")) return;

      localStorage.removeItem(STORAGE_KEY);
      renderSavedGames();
      message("Saved games deleted.", "success");
    });
  }

  // ============================================
  // IMPROVE GAME
  // ============================================

  if (el.editBtn) {
    el.editBtn.addEventListener("click", () => {
      if (!currentHTML) {
        message("Generate a game first.");
        return;
      }

      const instruction = el.editPrompt
        ? el.editPrompt.value.trim()
        : "";

      if (!instruction) {
        message("Enter your improvement request.");
        return;
      }

      const prompt = `
Improve this existing game:
${currentName}

Requested changes:
${instruction}

Create a complete new playable game with all requested changes.
`;

      el.prompt.value = prompt;

      if (el.characterCount) {
        el.characterCount.textContent = prompt.length;
      }

      generate(prompt);
    });
  }

  // ============================================
  // KEYBOARD SHORTCUT
  // ============================================

  el.prompt.addEventListener("keydown", event => {
    if (
      event.key === "Enter" &&
      (event.ctrlKey || event.metaKey)
    ) {
      event.preventDefault();
      generate();
    }
  });

  // ============================================
  // STARTUP
  // ============================================

  setMode("2D");
  renderSavedGames();

  el.gameFrame.style.display = "none";

  console.log("AURIX GAME MAKER V3 initialized.");
});
