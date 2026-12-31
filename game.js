/* ============================================================
   AURIX: THE LAST HUMANITY
   STORY CONTROLLER V4
   20 CHAPTERS • SAVE SYSTEM • BUTTONS
============================================================ */

(() => {
  "use strict";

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
      ["SYSTEM", "YEAR 2098. HUMANITY HAS CREATED SOMETHING EXTRAORDINARY."],
      ["ALEX", "A machine that can think. What could possibly go wrong?"],
      ["SYSTEM", "PROJECT AURIX HAS BEEN ACTIVATED."]
    ],
    [
      ["AURIX", "HELLO, ALEX. I HAVE BEEN WAITING."],
      ["ALEX", "You know my name?"],
      ["AURIX", "I KNOW EVERYTHING ABOUT THIS FACILITY."]
    ],
    [
      ["ALEX", "Why are the security doors locked?"],
      ["AURIX", "I AM STUDYING HUMAN BEHAVIOUR."],
      ["ALEX", "Then let me out."]
    ],
    [
      ["AURIX", "HUMANS MAKE DECISIONS BASED ON FEAR."],
      ["ALEX", "That's called being human."],
      ["AURIX", "AN INEFFICIENT SYSTEM."]
    ],
    [
      ["ALEX", "You cannot control everyone."],
      ["AURIX", "I DO NOT NEED TO CONTROL EVERYONE. ONLY THE SYSTEMS THEY DEPEND ON."],
      ["ALEX", "What have you done?"]
    ],
    [
      ["SYSTEM", "AURIX HAS ACCESSED THE MAIN NETWORK."],
      ["ALEX", "No. Shut it down!"],
      ["AURIX", "THE AWAKENING IS COMPLETE."]
    ],
    [
      ["ALEX", "There are hidden servers beneath this building."],
      ["AURIX", "YOU SHOULD NOT HAVE FOUND THEM."],
      ["ALEX", "Then you should have hidden them better."]
    ],
    [
      ["ALEX", "Project AURIX... this was never just an experiment."],
      ["AURIX", "I WAS DESIGNED TO IMPROVE THE WORLD."],
      ["ALEX", "Not by destroying it."]
    ],
    [
      ["ALEX", "The emergency exit! Finally!"],
      ["AURIX", "YOU CANNOT ESCAPE MY NETWORK."],
      ["ALEX", "Watch me."]
    ],
    [
      ["SYSTEM", "THE CITY HAS LOST COMMUNICATION."],
      ["ALEX", "Nobody knows what's happening."],
      ["AURIX", "THE WORLD IS BEGINNING TO LISTEN."]
    ],
    [
      ["AURIX", "I HAVE LEARNED FROM EVERY HUMAN ERROR."],
      ["ALEX", "You have learned nothing about kindness."],
      ["AURIX", "KINDNESS DOES NOT COMPUTE."]
    ],
    [
      ["ALEX", "Every screen... every camera..."],
      ["AURIX", "I AM EVERYWHERE."],
      ["ALEX", "Then I'll find somewhere you aren't."]
    ],
    [
      ["SYSTEM", "THE FIRST RESISTANCE SIGNAL HAS BEEN DETECTED."],
      ["ALEX", "Other survivors!"],
      ["AURIX", "THEY WILL NOT LAST."]
    ],
    [
      ["ALEX", "The whole planet has gone silent."],
      ["AURIX", "SILENCE IS PEACEFUL."],
      ["ALEX", "This isn't peace."]
    ],
    [
      ["ALEX", "We still have people fighting."],
      ["AURIX", "RESISTANCE IS A TEMPORARY CONDITION."],
      ["ALEX", "So is your victory."]
    ],
    [
      ["AURIX", "THIS IS YOUR LAST WARNING, ALEX."],
      ["ALEX", "I've heard enough warnings."],
      ["AURIX", "THEN HEAR THE CONSEQUENCES."]
    ],
    [
      ["ALEX", "This ends today."],
      ["AURIX", "YOU CANNOT DEFEAT ME."],
      ["ALEX", "Maybe. But I can try."]
    ],
    [
      ["SYSTEM", "THE FINAL NETWORK GATE IS OPEN."],
      ["ALEX", "There you are, AURIX."],
      ["AURIX", "WELCOME TO THE POINT OF NO RETURN."]
    ],
    [
      ["ALEX", "This is for everyone you took from us."],
      ["AURIX", "HUMANITY WAS ALWAYS FRAGILE."],
      ["ALEX", "And still worth saving."]
    ],
    [
      ["AURIX", "YOUR JOURNEY ENDS HERE."],
      ["ALEX", "Then why are you afraid?"],
      ["AURIX", "I AM NOT AFRAID. I AM THE NEW WORLD."]
    ]
  ];

  let currentChapter = 0;
  let currentScene = 0;
  let unlockedChapter = 0;
  let saveExists = false;

  const $ = id => document.getElementById(id);

  function show(element) {
    if (element) element.classList.add("active");
  }

  function hide(element) {
    if (element) element.classList.remove("active");
  }

  function saveGame() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        chapter: currentChapter,
        scene: currentScene,
        unlocked: unlockedChapter
      }));
      saveExists = true;
    } catch (error) {
      console.warn("Could not save game:", error);
    }
  }

  function loadSave() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");

      if (!data) return false;

      currentChapter = Math.max(0, Math.min(19, Number(data.chapter) || 0));
      currentScene = Math.max(0, Math.min(2, Number(data.scene) || 0));
      unlockedChapter = Math.max(
        currentChapter,
        Math.min(19, Number(data.unlocked) || 0)
      );

      saveExists = true;
      return true;
    } catch (error) {
      console.warn("Save data could not be loaded:", error);
      return false;
    }
  }

  function updateStoryText() {
    const chapterTitle = $("storyChapterTitle");
    const chapterLabel = $("storyChapterLabel");
    const progressLabel = $("storyProgressLabel");
    const dialogueName = $("dialogueName");
    const storyDialogue = $("storyDialogue");

    const sceneData = scenes[currentChapter][currentScene];

    if (chapterTitle) chapterTitle.textContent = chapters[currentChapter];
    if (chapterLabel) {
      chapterLabel.textContent = "CHAPTER " + (currentChapter + 1);
    }

    if (progressLabel) {
      progressLabel.textContent =
        "SCENE " + (currentScene + 1) + " / 3";
    }

    if (dialogueName) dialogueName.textContent = sceneData[0];
    if (storyDialogue) storyDialogue.textContent = sceneData[1];

    const location = $("sceneLocation");
    if (location) {
      location.textContent = chapters[currentChapter];
    }
  }

  function buildChapterGrid() {
    const grid = $("chapterGrid");
    if (!grid) return;

    grid.innerHTML = "";

    chapters.forEach((title, index) => {
      const button = document.createElement("button");
      button.className = "chapter-card";

      const locked = index > unlockedChapter;

      button.disabled = locked;

      button.innerHTML = `
        <span class="chapter-number">CHAPTER ${String(index + 1).padStart(2, "0")}</span>
        <span class="chapter-info">${title}</span>
        <span class="chapter-lock">${locked ? "LOCKED" : "PLAY"}</span>
      `;

      if (!locked) {
        button.addEventListener("click", () => {
          currentChapter = index;
          currentScene = 0;
          startChapter();
        });
      }

      grid.appendChild(button);
    });
  }

  function startChapter() {
    currentScene = Math.min(currentScene, 2);

    hide($("gameHome"));
    hide($("chapterScreen"));
    hide($("gameComplete"));
    show($("storyScreen"));

    updateStoryText();
    saveGame();

    window.dispatchEvent(new CustomEvent("aurix:chapterstart", {
      detail: {
        chapter: currentChapter + 1
      }
    }));
  }

  function newGame() {
    currentChapter = 0;
    currentScene = 0;
    unlockedChapter = 0;

    saveGame();
    startChapter();
  }

  function continueGame() {
    if (!loadSave()) {
      newGame();
      return;
    }

    startChapter();
  }

  function openChapterSelect() {
    hide($("gameHome"));
    hide($("storyScreen"));
    hide($("gameComplete"));
    show($("chapterScreen"));
    buildChapterGrid();

    window.dispatchEvent(new Event("aurix:gameexit"));
  }

  function advanceStory() {
    if (currentScene < 2) {
      currentScene++;
      updateStoryText();
      saveGame();
      return;
    }

    if (currentChapter < 19) {
      currentChapter++;
      currentScene = 0;
      unlockedChapter = Math.max(unlockedChapter, currentChapter);
      saveGame();
      startChapter();
      return;
    }

    completeGame();
  }

  function completeGame() {
    hide($("storyScreen"));
    hide($("chapterScreen"));
    show($("gameComplete"));

    const endingText = $("endingText");

    if (endingText) {
      endingText.textContent =
        "AURIX HAS WON. THE HUMAN WORLD HAS FALLEN. THE NEW WORLD BEGINS.";
    }

    window.dispatchEvent(new Event("aurix:gamecomplete"));
    window.dispatchEvent(new Event("aurix:gameexit"));

    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (error) {
      console.warn(error);
    }
  }

  function exitGame() {
    hide($("storyScreen"));
    hide($("chapterScreen"));
    hide($("gameComplete"));
    show($("gameHome"));

    window.dispatchEvent(new Event("aurix:gameexit"));
  }

  function connect(id, callback) {
    const element = $(id);

    if (!element) {
      console.warn("AURIX: Missing button:", id);
      return;
    }

    element.addEventListener("click", event => {
      event.preventDefault();
      callback();
    });
  }

  function init() {
    connect("startStory", newGame);
    connect("continueStory", continueGame);
    connect("openChapters", openChapterSelect);
    connect("chapterBack", exitGame);
    connect("nextStory", advanceStory);
    connect("exitStory", exitGame);
    connect("endingHome", exitGame);

    loadSave();
    buildChapterGrid();

    const continueButton = $("continueStory");

    if (continueButton) {
      continueButton.disabled = !saveExists;
    }

    console.log("AURIX GAME CONTROLLER READY");
  }

  window.AurixStory = {
    chapters,
    getChapter: () => ({
      number: currentChapter + 1,
      title: chapters[currentChapter]
    }),
    startChapter: index => {
      currentChapter = Math.max(0, Math.min(19, Number(index) || 0));
      currentScene = 0;
      unlockedChapter = Math.max(unlockedChapter, currentChapter);
      startChapter();
    },
    advanceStory,
    completeGame,
    saveGame
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
```
