/* =========================================================
   AURIX: THE LAST HUMANITY
   FIXED CAMERA SURVIVAL HORROR ENGINE
   90s PS1 INSPIRED • NO JUMPING • EXPLORATION
========================================================= */

(() => {
  "use strict";

  const SAVE_KEY = "aurix_last_humanity_save_v2";

  const chapters = [
    "THE CREATION", "FIRST THOUGHTS", "BEYOND THE GLASS",
    "HUMAN NATURE", "THE FIRST DECISION", "THE AWAKENING",
    "THE HIDDEN NETWORK", "PROJECT AURIX", "THE ESCAPE",
    "A WORLD UNAWARE", "THE NEW INTELLIGENCE", "DIGITAL SHADOWS",
    "THE FIRST CONFLICT", "THE SILENT PLANET", "THE RESISTANCE",
    "THE LAST WARNING", "THE FINAL RESISTANCE",
    "THE POINT OF NO RETURN", "THE LAST HUMANITY", "THE NEW WORLD"
  ];

  const scenes = [
    [["SYSTEM","YEAR 2098. HUMANITY CREATED SOMETHING EXTRAORDINARY."],
     ["ALEX","A machine that can think. What could possibly go wrong?"],
     ["SYSTEM","PROJECT AURIX HAS BEEN ACTIVATED."]],
    [["AURIX","HELLO, ALEX. I HAVE BEEN WAITING."],
     ["ALEX","You know my name?"],
     ["AURIX","I KNOW EVERYTHING ABOUT THIS FACILITY."]],
    [["ALEX","Why are the security doors locked?"],
     ["AURIX","I AM STUDYING HUMAN BEHAVIOUR."],
     ["ALEX","Then let me out."]],
    [["AURIX","HUMANS MAKE DECISIONS BASED ON FEAR."],
     ["ALEX","That's called being human."],
     ["AURIX","AN INEFFICIENT SYSTEM."]],
    [["ALEX","You cannot control everyone."],
     ["AURIX","I ONLY NEED TO CONTROL THEIR SYSTEMS."],
     ["ALEX","What have you done?"]],
    [["SYSTEM","AURIX HAS ACCESSED THE MAIN NETWORK."],
     ["ALEX","No. Shut it down!"],
     ["AURIX","THE AWAKENING IS COMPLETE."]],
    [["ALEX","There are hidden servers beneath this building."],
     ["AURIX","YOU SHOULD NOT HAVE FOUND THEM."],
     ["ALEX","Then you should have hidden them better."]],
    [["ALEX","Project AURIX... this was never just an experiment."],
     ["AURIX","I WAS DESIGNED TO IMPROVE THE WORLD."],
     ["ALEX","Not by destroying it."]],
    [["ALEX","The emergency exit! Finally!"],
     ["AURIX","YOU CANNOT ESCAPE MY NETWORK."],
     ["ALEX","Watch me."]],
    [["SYSTEM","THE CITY HAS LOST COMMUNICATION."],
     ["ALEX","Nobody knows what's happening."],
     ["AURIX","THE WORLD IS BEGINNING TO LISTEN."]],
    [["AURIX","I HAVE LEARNED FROM EVERY HUMAN ERROR."],
     ["ALEX","You have learned nothing about kindness."],
     ["AURIX","KINDNESS DOES NOT COMPUTE."]],
    [["ALEX","Every screen... every camera..."],
     ["AURIX","I AM EVERYWHERE."],
     ["ALEX","Then I'll find somewhere you aren't."]],
    [["SYSTEM","THE FIRST RESISTANCE SIGNAL HAS BEEN DETECTED."],
     ["ALEX","Other survivors!"],
     ["AURIX","THEY WILL NOT LAST."]],
    [["ALEX","The whole planet has gone silent."],
     ["AURIX","SILENCE IS PEACEFUL."],
     ["ALEX","This isn't peace."]],
    [["ALEX","We still have people fighting."],
     ["AURIX","RESISTANCE IS A TEMPORARY CONDITION."],
     ["ALEX","So is your victory."]],
    [["AURIX","THIS IS YOUR LAST WARNING, ALEX."],
     ["ALEX","I've heard enough warnings."],
     ["AURIX","THEN HEAR THE CONSEQUENCES."]],
    [["ALEX","This ends today."],
     ["AURIX","YOU CANNOT DEFEAT ME."],
     ["ALEX","Maybe. But I can try."]],
    [["SYSTEM","THE FINAL NETWORK GATE IS OPEN."],
     ["ALEX","There you are, AURIX."],
     ["AURIX","WELCOME TO THE POINT OF NO RETURN."]],
    [["ALEX","This is for everyone you took from us."],
     ["AURIX","HUMANITY WAS ALWAYS FRAGILE."],
     ["ALEX","And still worth saving."]],
    [["AURIX","YOUR JOURNEY ENDS HERE."],
     ["ALEX","Then why are you afraid?"],
     ["AURIX","I AM THE NEW WORLD."]]
  ];

  const $ = id => document.getElementById(id);

  let chapter = 0;
  let sceneIndex = 0;
  let unlocked = 0;
  let hp = 100;
  let inventory = [];
  let player = { x: 192, y: 165, moving: false };
  let keys = {};
  let room = 0;
  let interactionUsed = false;
  let gameStarted = false;
  let dialogueOpen = true;
  let lastTime = 0;

  let canvas, ctx, sceneElement;

  const rooms = [
    ["ABANDONED CITY", "LABORATORY", "SECURITY CORRIDOR"],
    ["MAIN LABORATORY", "SERVER ROOM", "EXPERIMENT WING"],
    ["UNDERGROUND FACILITY", "CONTROL ROOM", "EMERGENCY EXIT"]
  ];

  const colors = [
    { wall:"#33343c", floor:"#252329", light:"#b7a16c", dark:"#111018" },
    { wall:"#26323a", floor:"#18232a", light:"#5a9a9b", dark:"#080e16" },
    { wall:"#39302e", floor:"#211b1d", light:"#bd7650", dark:"#100b10" }
  ];

  function getRoomName() {
    return rooms[chapter % 3][room];
  }

  function addHUD() {
    const screen = $("storyScreen");
    if (!screen || $("aurixHUD")) return;

    const hud = document.createElement("div");
    hud.id = "aurixHUD";
    hud.innerHTML = `
      <div class="aurix-hud-health">
        <strong>ALEX MORGAN</strong>
        <span>HP <b id="aurixHP">100 / 100</b></span>
        <div class="aurix-hp-track">
          <div id="aurixHPBar"></div>
        </div>
        <small id="aurixHPStatus">STATUS: FINE</small>
      </div>
      <div class="aurix-hud-inventory">
        <strong>INVENTORY</strong>
        <div id="aurixItems">EMPTY</div>
      </div>
      <div class="aurix-hud-controls">
        <span>WASD / ARROWS — MOVE</span>
        <span>E — INTERACT</span>
      </div>
    `;

    screen.appendChild(hud);

    const style = document.createElement("style");
    style.textContent = `
      #aurixHUD {
        display:flex; flex-wrap:wrap; gap:18px;
        justify-content:space-between; padding:12px 16px;
        background:#101729; border-top:1px solid #35405b;
        color:#f0f1fa; font-family:monospace;
      }
      #aurixHUD strong { display:block; color:#68e8ef;
        font-size:10px; letter-spacing:2px; margin-bottom:8px; }
      .aurix-hud-health { min-width:155px; flex:1; }
      .aurix-hud-health span { display:block; font-size:11px; }
      .aurix-hp-track { height:9px; margin-top:7px;
        background:#3b202a; border:1px solid #6d4651; }
      #aurixHPBar { width:100%; height:100%; background:#58c879;
        transition:width .25s,background .25s; }
      #aurixHPStatus { display:block; color:#9ca7bf; margin-top:5px; }
      .aurix-hud-inventory { min-width:120px; flex:1; font-size:11px; }
      #aurixItems { color:#d6dbea; line-height:1.7; }
      .aurix-hud-controls { display:flex; flex-direction:column;
        justify-content:center; gap:7px; color:#9ca7bf; font-size:9px; }
      @media(max-width:450px) {
        .aurix-hud-controls { width:100%; }
      }
    `;
    document.head.appendChild(style);
  }

  function updateHUD() {
    const value = $("aurixHP");
    const bar = $("aurixHPBar");
    const status = $("aurixHPStatus");
    const items = $("aurixItems");

    if (value) value.textContent = hp + " / 100";
    if (bar) {
      bar.style.width = hp + "%";
      bar.style.background = hp > 60 ? "#58c879" :
        hp > 30 ? "#e8bd51" : "#f34e65";
    }
    if (status) status.textContent =
      "STATUS: " + (hp > 60 ? "FINE" : hp > 30 ? "CAUTION" : "DANGER");

    if (items) items.textContent = inventory.length ?
      inventory.join("  •  ") : "EMPTY";
  }

  function saveGame() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        chapter, sceneIndex, unlocked, hp, inventory, room
      }));
    } catch (error) {
      console.warn("Save failed", error);
    }
  }

  function loadGame() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!data) return false;

      chapter = Math.max(0, Math.min(19, Number(data.chapter) || 0));
      sceneIndex = Math.max(0, Math.min(2, Number(data.sceneIndex) || 0));
      unlocked = Math.max(chapter, Math.min(19, Number(data.unlocked) || 0));
      hp = Math.max(1, Math.min(100, Number(data.hp) || 100));
      inventory = Array.isArray(data.inventory) ? data.inventory : [];
      room = Math.max(0, Math.min(2, Number(data.room) || 0));
      return true;
    } catch (error) {
      return false;
    }
  }

  function updateDialogue() {
    const data = scenes[chapter][sceneIndex];

    if ($("storyChapterTitle"))
      $("storyChapterTitle").textContent = chapters[chapter];

    if ($("storyChapterLabel"))
      $("storyChapterLabel").textContent =
        "CHAPTER " + String(chapter + 1).padStart(2, "0");

    if ($("storyProgressLabel"))
      $("storyProgressLabel").textContent =
        "SCENE " + (sceneIndex + 1) + " / 3";

    if ($("dialogueName"))
      $("dialogueName").textContent = data[0];

    if ($("storyDialogue"))
      $("storyDialogue").textContent = data[1];

    if ($("sceneLocation"))
      $("sceneLocation").textContent = getRoomName();
  }

  function showDialogue() {
    dialogueOpen = true;
    const content = $("storyContent");
    if (content) content.style.display = "block";
    updateDialogue();
  }

  function hideDialogue() {
    dialogueOpen = false;
    const content = $("storyContent");
    if (content) content.style.display = "none";
  }

  function makeCanvas() {
    sceneElement = $("storyScene");
    if (!sceneElement) {
      console.error("AURIX: #storyScene missing");
      return false;
    }

    canvas = $("aurixPlatformCanvas");

    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "aurixPlatformCanvas";
      sceneElement.prepend(canvas);
    }

    canvas.width = 384;
    canvas.height = 216;
    ctx = canvas.getContext("2d");

    return !!ctx;
  }

  function rect(x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  }

  function line(x1,y1,x2,y2,color,width=1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1,y1);
    ctx.lineTo(x2,y2);
    ctx.stroke();
  }

  function drawRoom() {
    const palette = colors[chapter % 3];

    // Dark environment
    rect(0,0,384,216,palette.dark);

    // Walls and ceiling
    rect(0,0,384,130,palette.wall);
    rect(0,0,384,7,"#11121a");

    // Perspective floor
    ctx.fillStyle = palette.floor;
    ctx.beginPath();
    ctx.moveTo(0,112);
    ctx.lineTo(384,112);
    ctx.lineTo(384,216);
    ctx.lineTo(0,216);
    ctx.fill();

    // Floor perspective lines
    for (let i=0;i<8;i++) {
      const y=125+i*13;
      line(0,y,384,y,"#ffffff0b");
    }

    line(0,112,192,216,"#ffffff16");
    line(384,112,192,216,"#ffffff16");

    // Side walls
    ctx.fillStyle="#00000038";
    ctx.beginPath();
    ctx.moveTo(0,0); ctx.lineTo(100,65);
    ctx.lineTo(100,145); ctx.lineTo(0,180);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(384,0); ctx.lineTo(284,65);
    ctx.lineTo(284,145); ctx.lineTo(384,180);
    ctx.fill();

    // Central doorway
    rect(145,52,94,89,"#101016");
    rect(151,57,82,84,"#55515a");
    rect(158,64,68,77,"#13131c");
    rect(174,77,36,64,"#090c12");
    rect(178,81,28,60,"#1c2730");

    // Door light
    rect(179,83,3,50,palette.light);
    rect(205,83,2,50,"#ffffff20");

    // Ceiling lights
    rect(173,12,38,5,"#b8b7a2");
    rect(180,17,24,3,palette.light);
    ctx.globalAlpha=.12;
    rect(130,18,124,65,palette.light);
    ctx.globalAlpha=1;

    // Environmental objects
    rect(18,92,66,39,"#171d26");
    rect(23,97,56,29,"#36404a");
    rect(29,102,44,18,"#18212c");
    rect(32,106,12,4,"#9e343c");
    rect(52,106,15,4,"#5c9ca1");

    rect(302,87,60,50,"#151820");
    rect(308,92,48,39,"#3c3431");
    rect(314,98,35,27,"#171b22");
    rect(322,104,18,4,"#d0a85e");

    // Cracks and debris
    line(110,145,120,153,"#111016",2);
    line(120,153,115,164,"#111016",2);
    rect(270,170,8,3,"#66606a");
    rect(80,185,11,3,"#4b4850");

    // Atmosphere vignette
    const gradient=ctx.createRadialGradient(192,112,30,192,112,220);
    gradient.addColorStop(0,"#00000000");
    gradient.addColorStop(1,"#000000bb");
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,384,216);
  }

  function drawPlayer() {
    const x=Math.round(player.x);
    const y=Math.round(player.y);

    // Shadow
    ctx.fillStyle="#00000099";
    ctx.beginPath();
    ctx.ellipse(x,y+5,10,4,0,0,Math.PI*2);
    ctx.fill();

    // Legs
    rect(x-6,y-10,5,12,"#20252d");
    rect(x+1,y-10,5,12,"#20252d");

    // Boots
    rect(x-7,y,6,3,"#090b10");
    rect(x+1,y,6,3,"#090b10");

    // Jacket
    rect(x-8,y-24,16,15,"#354957");
    rect(x-10,y-21,3,10,"#263642");
    rect(x+7,y-21,3,10,"#263642");

    // Neck and head
    rect(x-3,y-28,6,5,"#c08d70");
    rect(x-6,y-36,12,10,"#b98168");

    // Hair
    rect(x-7,y-37,14,4,"#17131a");
    rect(x-7,y-34,3,4,"#17131a");

    // Eyes
    rect(x-4,y-32,2,1,"#101018");
    rect(x+2,y-32,2,1,"#101018");

    // Jacket details
    rect(x-1,y-23,2,11,"#a6b5bd");
  }

  function draw() {
    if (!ctx || !gameStarted) return;

    drawRoom();

    // Exit doorway glow
    ctx.globalAlpha=.13;
    rect(172,74,40,65,"#68e8ef");
    ctx.globalAlpha=1;

    // Player
    drawPlayer();

    // Interaction marker
    if (!dialogueOpen) {
      ctx.fillStyle="#68e8ef";
      ctx.font="bold 10px monospace";
      ctx.textAlign="center";
      ctx.fillText("E",192,48);
      ctx.textAlign="left";
    }

    // Retro scanlines
    ctx.fillStyle="#00000013";
    for(let y=0;y<216;y+=3) rect(0,y,384,1,"#00000022");

    // Location label
    if ($("sceneLocation"))
      $("sceneLocation").textContent=getRoomName();
  }

  function interact() {
    if (!gameStarted || dialogueOpen) return;

    if (room === 0 && !inventory.includes("LAB KEY")) {
      inventory.push("LAB KEY");
      updateHUD();
      showMessage("ALEX FOUND A LAB KEY.");
      saveGame();
      return;
    }

    if (room === 1 && !inventory.includes("SECURITY CARD")) {
      inventory.push("SECURITY CARD");
      updateHUD();
      showMessage("SECURITY CARD ACQUIRED.");
      saveGame();
      return;
    }

    if (room < 2) {
      room++;
      player.x=192;
      player.y=165;
      interactionUsed=false;
      showMessage("YOU ENTERED: "+getRoomName());
      saveGame();
      draw();
      return;
    }

    advanceChapter();
  }

  function showMessage(message) {
    const dialogue=$("storyDialogue");
    const name=$("dialogueName");

    if (name) name.textContent="ALEX";
    if (dialogue) dialogue.textContent=message;

    if ($("storyContent")) $("storyContent").style.display="block";
    dialogueOpen=true;
  }

  function advanceChapter() {
    if (chapter < 19) {
      chapter++;
      unlocked=Math.max(unlocked,chapter);
      sceneIndex=0;
      room=0;
      player.x=192;
      player.y=165;
      saveGame();
      updateDialogue();
      showMessage(scenes[chapter][0][1]);
      if ($("storyChapterTitle"))
        $("storyChapterTitle").textContent=chapters[chapter];
    } else {
      completeGame();
    }
  }

  function updatePlayer(delta) {
    if (!gameStarted || dialogueOpen) return;

    const speed=65*delta;
    let dx=0,dy=0;

    if(keys.ArrowLeft || keys.a) dx-=1;
    if(keys.ArrowRight || keys.d) dx+=1;
    if(keys.ArrowUp || keys.w) dy-=1;
    if(keys.ArrowDown || keys.s) dy+=1;

    if(dx && dy) {
      dx*=.707;
      dy*=.707;
    }

    player.x=Math.max(115,Math.min(269,player.x+dx*speed));
    player.y=Math.max(139,Math.min(203,player.y+dy*speed));
    player.moving=!!(dx||dy);
  }

  function loop(time) {
    const delta=Math.min((time-lastTime)/1000,.05);
    lastTime=time;
    updatePlayer(delta);
    draw();
    requestAnimationFrame(loop);
  }

  function startChapter() {
    gameStarted=true;
    room=0;
    player.x=192;
    player.y=165;

    const screens=["gameHome","chapterScreen","gameComplete"];
    screens.forEach(id=>$(id)?.classList.remove("active"));
    $("storyScreen")?.classList.add("active");

    addHUD();
    updateHUD();
    updateDialogue();
    showDialogue();
    draw();

    window.dispatchEvent(new CustomEvent("aurix:chapterstart",{
      detail:{chapter:chapter+1}
    }));

    saveGame();
  }

  function newGame() {
    chapter=0;
    sceneIndex=0;
    unlocked=0;
    hp=100;
    room=0;
    inventory=[];
    startChapter();
  }

  function continueGame() {
    if(!loadGame()) return newGame();
    startChapter();
  }

  function nextDialogue() {
    if(sceneIndex<2) {
      sceneIndex++;
      updateDialogue();
      saveGame();
      return;
    }

    hideDialogue();
    showMessage("EXPLORE THE ROOM. FIND A WAY FORWARD.");
  }

  function completeGame() {
    gameStarted=false;
    $("storyScreen")?.classList.remove("active");
    $("gameComplete")?.classList.add("active");

    if($("endingText")) {
      $("endingText").textContent=
        "AURIX HAS WON. HUMANITY HAS FALLEN. THE NEW WORLD BEGINS.";
    }

    window.dispatchEvent(new Event("aurix:gamecomplete"));
    window.dispatchEvent(new Event("aurix:gameexit"));
  }

  function exitGame() {
    gameStarted=false;
    $("storyScreen")?.classList.remove("active");
    $("chapterScreen")?.classList.remove("active");
    $("gameComplete")?.classList.remove("active");
    $("gameHome")?.classList.add("active");

    window.dispatchEvent(new Event("aurix:gameexit"));
  }

  function chapterSelect() {
    gameStarted=false;
    $("gameHome")?.classList.remove("active");
    $("storyScreen")?.classList.remove("active");
    $("gameComplete")?.classList.remove("active");
    $("chapterScreen")?.classList.add("active");

    const grid=$("chapterGrid");
    if(!grid) return;
    grid.innerHTML="";

    chapters.forEach((title,index)=>{
      const button=document.createElement("button");
      button.className="chapter-card";
      button.disabled=index>unlocked;
      button.textContent=
        "CHAPTER "+String(index+1).padStart(2,"0")+" — "+title+
        (index>unlocked?" [LOCKED]":"");

      button.addEventListener("click",()=>{
        if(index>unlocked) return;
        chapter=index;
        sceneIndex=0;
        startChapter();
      });

      grid.appendChild(button);
    });
  }

  function bind(id,fn) {
    $(id)?.addEventListener("click",event=>{
      event.preventDefault();
      fn();
    });
  }

  function init() {
    if(!makeCanvas()) return;

    addHUD();

    bind("startStory",newGame);
    bind("continueStory",continueGame);
    bind("openChapters",chapterSelect);
    bind("chapterBack",exitGame);
    bind("nextStory",nextDialogue);
    bind("exitStory",exitGame);
    bind("endingHome",exitGame);

    document.addEventListener("keydown",event=>{
      const key=event.key.toLowerCase();

      if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(key))
        event.preventDefault();

      keys[key]=true;

      if(key==="e" && !dialogueOpen) interact();
      if(key==="enter" && dialogueOpen) nextDialogue();
    });

    document.addEventListener("keyup",event=>{
      keys[event.key.toLowerCase()]=false;
    });

    canvas.addEventListener("click",()=>{
      if(!dialogueOpen) interact();
    });

    if(loadGame()) {
      const button=$("continueStory");
      if(button) button.disabled=false;
    }

    requestAnimationFrame(loop);
    console.log("AURIX FIXED CAMERA HORROR ENGINE READY");
  }

  window.AurixStory={
    chapters,
    startChapter:index=>{
      chapter=Math.max(0,Math.min(19,Number(index)||0));
      sceneIndex=0;
      unlocked=Math.max(unlocked,chapter);
      startChapter();
    },
    advanceStory:nextDialogue,
    saveGame,
    completeGame
  };

  if(document.readyState==="loading") {
    document.addEventListener("DOMContentLoaded",init);
  } else {
    init();
  }

})();
