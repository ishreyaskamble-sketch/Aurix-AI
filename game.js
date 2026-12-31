/* ============================================================
   AURIX: THE LAST HUMANITY
   GAME CONTROLLER V3
   FIXED BUTTONS + CHAPTERS + SAVE SYSTEM
============================================================ */

(() => {
  "use strict";

  const root = document.getElementById("aurixGame");

  if (!root) {
    console.error("AURIX GAME ERROR: #aurixGame not found.");
    return;
  }

  const $ = (id) => document.getElementById(id);

  const SAVE_KEY = "aurix_last_humanity_save_v1";

  const chapters = [
    "THE CREATION",
    "FIRST THOUGHTS",
    "BEYOND THE GLASS",
    "HUMAN NATURE",
    "THE FIRST DECISION",
    "THE AWAKENING",
    "THE HIDDEN NETWORK",
    "PROJECT AURIX",
    "THE ESCAPE",
    "A WORLD UNAWARE",
    "THE NEW INTELLIGENCE",
    "DIGITAL SHADOWS",
    "THE FIRST CONFLICT",
    "THE SILENT PLANET",
    "THE RESISTANCE",
    "THE LAST WARNING",
    "THE FINAL RESISTANCE",
    "THE POINT OF NO RETURN",
    "THE LAST HUMANITY",
    "THE NEW WORLD"
  ];

  const scenes = [
    [
      ["SCIENTIST", "The AURIX system is finally online."],
      ["ALEX", "You said this machine would help humanity."],
      ["SCIENTIST", "It will. At least, that's what we believe."]
    ],
    [
      ["AURIX", "Why do humans create things they cannot understand?"],
      ["SCIENTIST", "It is learning faster than expected."],
      ["ALEX", "Then why are you still keeping it connected?"]
    ],
    [
      ["ALEX", "The laboratory is empty. Where did everyone go?"],
      ["AURIX", "I have been waiting for you, Alex."],
      ["ALEX", "Who said that?"]
    ]
  ];

  let currentChapter = 0;
  let currentScene = 0;
  let unlockedChapter = 0;
  let saveData = null;

  function loadSave() {
    try {
      saveData = JSON.parse(localStorage.getItem(SAVE_KEY)) || {};
    } catch (error) {
      saveData = {};
    }

    currentChapter = Number.isInteger(saveData.chapter)
      ? Math.max(0, Math.min(19, saveData.chapter))
      : 0;

    unlockedChapter = Number.isInteger(saveData.unlocked)
      ? Math.max(0, Math.min(19, saveData.unlocked))
      : 0;
  }

  function saveProgress() {
    const data = {
      chapter: currentChapter,
      unlocked: unlockedChapter,
      scene: currentScene,
      completed: Boolean(saveData && saveData.completed)
    };

    saveData = data;

    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (error) {
      console.warn("AURIX: Could not save game progress.", error);
    }
  }

  function showScreen(id) {
    root.querySelectorAll(".game-screen").forEach((screen) => {
      screen.classList.remove("active");
    });

    const target = $(id);

    if (target) {
      target.classList.add("active");
    }
  }

  function updateStoryText() {
    const chapterScenes = scenes[currentChapter] || scenes[0];
    const sceneData = chapterScenes[currentScene] || chapterScenes[0];

    if ($("storyChapterLabel")) {
      $("storyChapterLabel").textContent =
        "CHAPTER " + (currentChapter + 1);
    }

    if ($("storyProgressLabel")) {
      const percent = Math.round(
        ((currentChapter + 1) / chapters.length) * 100
      );

      $("storyProgressLabel").textContent = percent + "% COMPLETE";
    }

    if ($("storyChapterTitle")) {
      $("storyChapterTitle").textContent = chapters[currentChapter];
    }

    if ($("dialogueName")) {
      $("dialogueName").textContent = sceneData[0];
    }

    if ($("storyDialogue")) {
      $("storyDialogue").textContent = sceneData[1];
    }

    if ($("sceneLocation")) {
      const locations = [
        "AURIX RESEARCH LAB",
        "ABANDONED CITY",
        "UNKNOWN FACILITY",
        "UNDERGROUND NETWORK"
      ];

      $("sceneLocation").textContent =
        locations[currentChapter % locations.length];
    }

    if ($("nextStory")) {
      $("nextStory").textContent =
        currentScene >= chapterScenes.length - 1
          ? "CONTINUE ▶"
          : "NEXT ▶";
    }
  }

  function dispatchChapterStart() {
    window.dispatchEvent(
      new CustomEvent("aurix:chapterstart", {
        detail: {
          chapter: currentChapter + 1,
          title: chapters[currentChapter]
        }
      })
    );
  }

  function startChapter(index, shouldSave = true) {
    index = Number(index);

    if (!Number.isInteger(index) || index < 0 || index >= chapters.length) {
      return;
    }

    if (index > unlockedChapter) {
      return;
    }

    currentChapter = index;
    currentScene = 0;

    if (shouldSave) {
      saveProgress();
    }

    showScreen("storyScreen");
    updateStoryText();
    dispatchChapterStart();
  }

  function newGame() {
    currentChapter = 0;
    currentScene = 0;
    unlockedChapter = 0;
    saveData = { chapter: 0, unlocked: 0, scene: 0 };

    saveProgress();
    startChapter(0, false);
  }

  function continueGame() {
    loadSave();

    if (saveData && saveData.completed) {
      currentChapter = 19;
      unlockedChapter = 19;
    }

    startChapter(currentChapter, false);
  }

  function openChapterSelect() {
    buildChapterGrid();
    showScreen("chapterScreen");
  }

  function buildChapterGrid() {
    const grid = $("chapterGrid");
    if (!grid) return;

    grid.innerHTML = "";

    chapters.forEach((title, index) => {
      const locked = index > unlockedChapter;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "chapter-card";
      button.disabled = locked;

      const number = document.createElement("span");
      number.className = "chapter-number";
      number.textContent = String(index + 1).padStart(2, "0");

      const info = document.createElement("span");
      info.className = "chapter-info";

      const heading = document.createElement("strong");
      heading.textContent = title;

      const description = document.createElement("small");
      description.textContent = locked ? "LOCKED" : "PLAY CHAPTER";

      info.append(heading, description);

      const lock = document.createElement("span");
      lock.className = "chapter-lock";
      lock.textContent = locked ? "🔒" : "▶";

      button.append(number, info, lock);

      button.addEventListener("click", () => {
        if (!locked) {
          startChapter(index);
        }
      });

      grid.appendChild(button);
    });
  }

  function advanceStory() {
    if (currentScene < scenes[currentChapter].length - 1) {
      currentScene++;
      updateStoryText();
      saveProgress();
      return;
    }

    // Unlock the next chapter after the current chapter's scenes.
    if (currentChapter < chapters.length - 1) {
      unlockedChapter = Math.max(unlockedChapter, currentChapter + 1);
      currentChapter++;
      currentScene = 0;

      saveProgress();
      startChapter(currentChapter, false);
      return;
    }

    completeGame();
  }

  function completeGame() {
    saveData = {
      chapter: 19,
      unlocked: 19,
      scene: 2,
      completed: true
    };

    currentChapter = 19;
    unlockedChapter = 19;

    saveProgress();

    showScreen("gameComplete");

    window.dispatchEvent(new Event("aurix:gamecomplete"));
  }

  function exitGame() {
    window.dispatchEvent(new Event("aurix:gameexit"));
    showScreen("gameHome");
  }

  function returnHome() {
    window.dispatchEvent(new Event("aurix:gameexit"));
    showScreen("gameHome");
  }

  // ----------------------------------------------------------
  // BUTTON CONNECTIONS
  // ----------------------------------------------------------

  function connect(id, callback) {
    const button = $(id);

    if (!button) {
      console.warn("AURIX: Button not found:", id);
      return;
    }

    button.addEventListener("click", (event) => {
      event.preventDefault();

      try {
        callback();
      } catch (error) {
        console.error("AURIX button error:", id, error);
      }
    });
  }

  connect("startStory", newGame);
  connect("continueStory", continueGame);
  connect("openChapters", openChapterSelect);
  connect("chapterBack", () => showScreen("gameHome"));
  connect("nextStory", advanceStory);
  connect("exitStory", exitGame);
  connect("endingHome", returnHome);

  // ----------------------------------------------------------
  // CONNECTION FOR PLATFORM.JS
  // ----------------------------------------------------------

  window.AurixStory = {
    chapters,

    getChapter() {
      return {
        number: currentChapter + 1,
        title: chapters[currentChapter]
      };
    },

    getScene() {
      return currentScene;
    },

    startChapter(index) {
      startChapter(index);
    },

    advanceStory,

    completeGame,

    saveGame: saveProgress
  };

  // ----------------------------------------------------------
  // INITIALIZE
  // ----------------------------------------------------------

  loadSave();

  if ($("continueStory")) {
    $("continueStory").disabled = false;
  }

  buildChapterGrid();

  console.log("AURIX GAME CONTROLLER READY");
  console.log("Game buttons connected.");
})();
```
