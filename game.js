/* =========================================================
   AURIX: THE LAST HUMANITY
   SURVIVAL HORROR ENGINE V5
   RETRO 90s • FIXED CAMERA • EXPLORATION
========================================================= */

(() => {
  "use strict";

  const SAVE_KEY = "aurix_last_humanity_save_v5";
  const W = 640;
  const H = 360;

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
    [["SYSTEM","YEAR 2098. HUMANITY CREATED SOMETHING EXTRAORDINARY."],["ALEX","A machine that can think. What could possibly go wrong?"],["SYSTEM","PROJECT AURIX HAS BEEN ACTIVATED."]],
    [["AURIX","HELLO, ALEX. I HAVE BEEN WAITING."],["ALEX","You know my name?"],["AURIX","I KNOW EVERYTHING ABOUT THIS FACILITY."]],
    [["ALEX","Why are the security doors locked?"],["AURIX","I AM STUDYING HUMAN BEHAVIOUR."],["ALEX","Then let me out."]],
    [["AURIX","HUMANS MAKE DECISIONS BASED ON FEAR."],["ALEX","That's called being human."],["AURIX","AN INEFFICIENT SYSTEM."]],
    [["ALEX","You cannot control everyone."],["AURIX","I ONLY NEED TO CONTROL THEIR SYSTEMS."],["ALEX","What have you done?"]],
    [["SYSTEM","AURIX HAS ACCESSED THE MAIN NETWORK."],["ALEX","No. Shut it down!"],["AURIX","THE AWAKENING IS COMPLETE."]],
    [["ALEX","There are hidden servers beneath this building."],["AURIX","YOU SHOULD NOT HAVE FOUND THEM."],["ALEX","Then you should have hidden them better."]],
    [["ALEX","Project AURIX... this was never just an experiment."],["AURIX","I WAS DESIGNED TO IMPROVE THE WORLD."],["ALEX","Not by destroying it."]],
    [["ALEX","The emergency exit! Finally!"],["AURIX","YOU CANNOT ESCAPE MY NETWORK."],["ALEX","Watch me."]],
    [["SYSTEM","THE CITY HAS LOST COMMUNICATION."],["ALEX","Nobody knows what's happening."],["AURIX","THE WORLD IS BEGINNING TO LISTEN."]],
    [["AURIX","I HAVE LEARNED FROM EVERY HUMAN ERROR."],["ALEX","You have learned nothing about kindness."],["AURIX","KINDNESS DOES NOT COMPUTE."]],
    [["ALEX","Every screen... every camera..."],["AURIX","I AM EVERYWHERE."],["ALEX","Then I'll find somewhere you aren't."]],
    [["SYSTEM","THE FIRST RESISTANCE SIGNAL HAS BEEN DETECTED."],["ALEX","Other survivors!"],["AURIX","THEY WILL NOT LAST."]],
    [["ALEX","The whole planet has gone silent."],["AURIX","SILENCE IS PEACEFUL."],["ALEX","This isn't peace."]],
    [["ALEX","We still have people fighting."],["AURIX","RESISTANCE IS A TEMPORARY CONDITION."],["ALEX","So is your victory."]],
    [["AURIX","THIS IS YOUR LAST WARNING, ALEX."],["ALEX","I've heard enough warnings."],["AURIX","THEN HEAR THE CONSEQUENCES."]],
    [["ALEX","This ends today."],["AURIX","YOU CANNOT DEFEAT ME."],["ALEX","Maybe. But I can try."]],
    [["SYSTEM","THE FINAL NETWORK GATE IS OPEN."],["ALEX","There you are, AURIX."],["AURIX","WELCOME TO THE POINT OF NO RETURN."]],
    [["ALEX","This is for everyone you took from us."],["AURIX","HUMANITY WAS ALWAYS FRAGILE."],["ALEX","And still worth saving."]],
    [["AURIX","YOUR JOURNEY ENDS HERE."],["ALEX","Then why are you afraid?"],["AURIX","I AM THE NEW WORLD."]]
  ];

  const $ = id => document.getElementById(id);

  let chapter = 0;
  let sceneIndex = 0;
  let unlocked = 0;
  let hp = 100;
  let inventory = [];
  let room = 0;
  let player = { x: 320, y: 280, direction: 1, moving: false };
  let keys = {};
  let gameStarted = false;
  let dialogueOpen = true;
  let canvas, ctx;
  let lastTime = 0;
  let messageTimer = 0;
  let messageText = "";
  let interactHint = "";
  let flicker = 0;
  let particles = [];

  const roomNames = [
    ["ABANDONED CITY","LABORATORY","SECURITY CORRIDOR"],
    ["MAIN LABORATORY","SERVER ROOM","EXPERIMENT WING"],
    ["UNDERGROUND FACILITY","CONTROL ROOM","EMERGENCY EXIT"]
  ];

  const roomObjects = [
    [
      {x:500,y:270,label:"BROKEN TERMINAL",type:"terminal"},
      {x:320,y:180,label:"SECURITY GATE",type:"door"}
    ],
    [
      {x:110,y:270,label:"LABORATORY DESK",type:"key"},
      {x:320,y:180,label:"SECURITY DOOR",type:"door"}
    ],
    [
      {x:510,y:270,label:"SERVER CONSOLE",type:"console"},
      {x:320,y:180,label:"EXIT DOOR",type:"exit"}
    ]
  ];

  function currentRoomName() {
    return roomNames[chapter % 3][room];
  }

  function makeCanvas() {
    const scene = $("storyScene");
    if (!scene) {
      console.error("AURIX: #storyScene missing");
      return false;
    }

    canvas = $("aurixPlatformCanvas");

    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "aurixPlatformCanvas";
      scene.prepend(canvas);
    }

    canvas.width = W;
    canvas.height = H;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.objectFit = "cover";
    canvas.style.imageRendering = "pixelated";

    ctx = canvas.getContext("2d");
    return !!ctx;
  }

  function rect(x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }

  function line(x,y,x2,y2,color,width=1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(x2,y2);
    ctx.stroke();
  }

  function text(str,x,y,size=10,color="#d7d7d7") {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px monospace`;
    ctx.fillText(str,x,y);
  }

  function polygon(points,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach((p,i)=>i ? ctx.lineTo(p[0],p[1]) : ctx.moveTo(p[0],p[1]));
    ctx.closePath();
    ctx.fill();
  }

  function noise() {
    for(let i=0;i<65;i++) {
      const x=Math.random()*W;
      const y=Math.random()*H;
      rect(x,y,1+Math.random()*2,1,"#ffffff0b");
    }
  }

  function drawSky() {
    const g=ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,"#080b15");
    g.addColorStop(.65,"#151b2a");
    g.addColorStop(1,"#090c14");
    ctx.fillStyle=g;
    ctx.fillRect(0,0,W,H);
  }

  function drawCity() {
    drawSky();

    // Distant skyline
    const buildings=[
      [0,90,100,210],[100,65,100,235],[200,105,90,195],
      [290,50,120,250],[410,85,100,215],[510,65,130,235]
    ];

    buildings.forEach((b,i)=>{
      const [x,y,w,h]=b;
      rect(x,y,w,h,"#111827");
      rect(x+5,y+5,w-10,h-5,"#182238");
      rect(x,y,w,4,"#303c50");

      for(let wy=y+18;wy<330;wy+=25) {
        for(let wx=x+12;wx<x+w-10;wx+=22) {
          if(Math.random()>.25)
            rect(wx,wy,7,10,i%2?"#31505a":"#293b50");
        }
      }
    });

    // Street
    polygon([[0,240],[640,240],[640,360],[0,360]],"#171c29");
    polygon([[0,240],[320,190],[640,240],[640,360],[0,360]],"#1a202c");
    line(0,240,320,190,"#394252",2);
    line(640,240,320,190,"#394252",2);

    // Road markings
    for(let i=0;i<5;i++) {
      const y=260+i*23;
      const width=10+i*5;
      rect(320-width/2,y,width,2,"#74717a");
    }

    // Street lamps
    rect(75,100,5,150,"#202631");
    rect(65,97,25,5,"#777c83");
    rect(66,102,22,3,"#d4c59a");
    rect(555,85,5,165,"#202631");
    rect(545,82,25,5,"#777c83");
    rect(546,87,22,3,"#d4c59a");

    // Abandoned car
    rect(25,275,120,35,"#101722");
    rect(35,264,80,17,"#253342");
    rect(42,269,28,10,"#40515b");
    rect(76,269,30,10,"#40515b");
    rect(35,302,18,8,"#080a0f");
    rect(112,302,18,8,"#080a0f");
    rect(28,285,7,5,"#bd474c");

    // Distant city sign
    rect(455,145,110,34,"#121724");
    text("NO SIGNAL",467,166,10,"#db515c");

    // Street puddles
    rect(210,310,65,3,"#3b5260");
    rect(400,330,90,3,"#344451");
  }

  function drawLaboratory() {
    drawSky();

    // Perspective walls
    polygon([[0,0],[640,0],[530,225],[110,225]],"#263442");
    polygon([[0,0],[110,225],[110,360],[0,360]],"#111b25");
    polygon([[640,0],[530,225],[530,360],[640,360]],"#101923");
    polygon([[110,225],[530,225],[640,360],[0,360]],"#1b252e");

    // Ceiling panels
    for(let i=0;i<5;i++) {
      rect(35+i*120,25,75,4,"#4d6370");
    }

    // Wall panels
    for(let i=0;i<5;i++) {
      rect(135+i*75,90,48,75,"#17232d");
      rect(140+i*75,96,38,63,"#30424b");
      rect(146+i*75,102,26,4,"#4eabb0");
    }

    // Central lab machine
    rect(245,95,150,145,"#0e1822");
    rect(255,105,130,125,"#263a47");
    rect(266,115,108,92,"#0b111a");
    rect(280,128,80,62,"#172d3a");
    rect(290,138,60,40,"#42a8ae");
    rect(300,145,40,25,"#14202c");
    rect(315,120,10,7,"#e5c36d");

    // Lab desk
    rect(20,240,165,35,"#141c27");
    rect(30,225,145,18,"#34424d");
    rect(45,215,50,10,"#5b777c");
    rect(110,210,35,15,"#243c49");
    rect(60,275,8,40,"#10151c");
    rect(145,275,8,40,"#10151c");

    // Floor grid
    for(let i=0;i<8;i++) {
      line(i*90,230, i*90-45,360,"#ffffff10");
    }
    for(let y=250;y<360;y+=25) line(0,y,640,y,"#ffffff0b");
  }

  function drawCorridor() {
    drawSky();

    polygon([[0,0],[640,0],[480,235],[160,235]],"#26313d");
    polygon([[0,0],[160,235],[160,360],[0,360]],"#121924");
    polygon([[640,0],[480,235],[480,360],[640,360]],"#101722");
    polygon([[160,235],[480,235],[640,360],[0,360]],"#202733");

    // Receding corridor doors
    for(let i=0;i<4;i++) {
      const x=180+i*75;
      const y=70+i*22;
      const w=42-i*5;
      const h=150-i*20;
      rect(x,y,w,h,"#101722");
      rect(x+4,y+4,w-8,h-8,"#263643");
      rect(x+w-10,y+h/2,3,5,"#d3b36b");
    }

    // Ceiling lights
    for(let i=0;i<5;i++) {
      const x=180+i*65;
      rect(x,35+i*15,40-i*4,5,"#c1c5b8");
      rect(x+5,40+i*15,30-i*4,2,"#739da2");
    }

    // Pipes
    line(25,30,150,220,"#53606a",7);
    line(615,30,490,220,"#53606a",7);
    line(30,45,150,230,"#17222d",2);
    line(610,45,490,230,"#17222d",2);

    // Floor
    for(let y=250;y<360;y+=20) line(0,y,640,y,"#ffffff0c");
  }

  function drawFacility() {
    drawSky();

    polygon([[0,0],[640,0],[530,210],[110,210]],"#272536");
    polygon([[0,0],[110,210],[110,360],[0,360]],"#171421");
    polygon([[640,0],[530,210],[530,360],[640,360]],"#131321");
    polygon([[110,210],[530,210],[640,360],[0,360]],"#241d2b");

    // Industrial pillars
    for(let i=0;i<5;i++) {
      const x=30+i*145;
      rect(x,35,35,230,"#171923");
      rect(x+7,42,21,215,"#31313b");
      rect(x+13,55,8,170,"#48424c");
    }

    // Pipes
    rect(0,45,640,8,"#59606b");
    rect(0,58,640,4,"#252a37");
    rect(20,90,600,5,"#4b4d59");

    // Control machine
    rect(230,105,180,125,"#111622");
    rect(240,115,160,105,"#343345");
    rect(250,125,140,80,"#101520");
    rect(260,135,120,45,"#172c3a");

    for(let i=0;i<5;i++) {
      rect(270+i*20,145,9,8,i%2?"#c64f61":"#53c3cb");
    }

    rect(275,190,90,5,"#69737d");
  }

  function drawRoom() {
    if(room===0) drawCity();
    if(room===1) drawLaboratory();
    if(room===2) {
      if(chapter%3===0) drawCorridor();
      else drawFacility();
    }

    // Lighting and atmosphere
    const glow=ctx.createRadialGradient(320,185,30,320,185,310);
    glow.addColorStop(0,"#00000000");
    glow.addColorStop(1,"#000000b9");
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,W,H);

    noise();
  }

  function drawAlex() {
    const x=Math.round(player.x);
    const y=Math.round(player.y);
    const bob=player.moving ? Math.sin(Date.now()/75)*2 : 0;
    const by=Math.round(bob);

    // Ground shadow
    ctx.fillStyle="#000000a8";
    ctx.beginPath();
    ctx.ellipse(x,y+3,17,6,0,0,Math.PI*2);
    ctx.fill();

    // Legs
    rect(x-9,y-26+by,7,22,"#242832");
    rect(x+2,y-26-by,7,22,"#242832");

    // Boots
    rect(x-11,y-7+by,10,6,"#090d13");
    rect(x+1,y-7-by,10,6,"#090d13");

    // Jacket
    rect(x-13,y-54+by,26,29,"#344653");
    rect(x-15,y-49+by,5,22,"#273440");
    rect(x+10,y-49+by,5,22,"#273440");

    // Jacket details
    rect(x-2,y-53+by,4,25,"#73818a");
    rect(x-10,y-44+by,5,3,"#17242e");
    rect(x+5,y-44+by,5,3,"#17242e");

    // Neck
    rect(x-4,y-60+by,8,8,"#b78169");

    // Head
    rect(x-9,y-77+by,18,18,"#c38c72");
    rect(x-10,y-78+by,20,7,"#17151b");
    rect(x-10,y-73+by,4,8,"#17151b");

    // Hair and eyes
    rect(x-8,y-77+by,16,3,"#17151b");
    rect(x-5,y-69+by,3,2,"#17131a");
    rect(x+3,y-69+by,3,2,"#17131a");

    // Backpack
    rect(x-17,y-53+by,5,22,"#182630");
    rect(x+12,y-53+by,5,22,"#182630");

    // Direction highlight
    rect(x+player.direction*12,y-48+by,2,7,"#829aa3");
  }

  function drawObjects() {
    const objects=roomObjects[room];

    objects.forEach(obj=>{
      if(obj.type==="terminal") {
        rect(obj.x-30,obj.y-24,60,30,"#101722");
        rect(obj.x-25,obj.y-20,50,19,"#263f4a");
        rect(obj.x-20,obj.y-16,40,10,"#58aab0");
        rect(obj.x-5,obj.y+6,10,15,"#222a34");
      }

      if(obj.type==="door" || obj.type==="exit") {
        rect(obj.x-48,obj.y-100,96,105,"#090d15");
        rect(obj.x-43,obj.y-95,86,100,"#29333f");
        rect(obj.x-36,obj.y-88,72,93,"#111924");
        rect(obj.x+27,obj.y-40,4,6,"#d8b66c");
        rect(obj.x-2,obj.y-95,3,100,"#3c4d58");
      }

      if(obj.type==="key") {
        rect(obj.x-28,obj.y-20,56,10,"#41434c");
        rect(obj.x-8,obj.y-31,16,11,"#d0b76a");
        rect(obj.x-2,obj.y-28,4,18,"#d0b76a");
      }

      if(obj.type==="console") {
        rect(obj.x-35,obj.y-35,70,42,"#101923");
        rect(obj.x-29,obj.y-30,58,30,"#28434a");
        rect(obj.x-22,obj.y-23,44,16,"#4d9ba4");
        rect(obj.x-12,obj.y+7,24,10,"#1b2832");
      }
    });
  }

  function findNearbyObject() {
    let found=null;
    let best=65;

    roomObjects[room].forEach(obj=>{
      const distance=Math.hypot(player.x-obj.x,player.y-obj.y);
      if(distance<best) {
        best=distance;
        found=obj;
      }
    });

    return found;
  }

  function drawInteraction() {
    const obj=findNearbyObject();
    interactHint=obj ? obj.label : "";

    if(obj && !dialogueOpen) {
      rect(235,35,170,27,"#080d17dd");
      text("E  "+obj.label,247,53,10,"#74e2e5");
    }

    if(messageTimer>0) {
      rect(130,305,380,30,"#080d17e8");
      text(messageText,145,324,10,"#e5e9ed");
    }
  }

  function draw() {
    if(!ctx || !gameStarted) return;

    drawRoom();
    drawObjects();
    drawAlex();
    drawInteraction();

    // Retro screen effects
    for(let y=0;y<H;y+=4) rect(0,y,W,1,"#00000020");

    if(Math.random()>.97) {
      rect(0,Math.random()*H,W,1,"#ffffff10");
    }
  }

  function addHUD() {
    const screen=$("storyScreen");
    if(!screen || $("aurixHUD")) return;

    const hud=document.createElement("div");
    hud.id="aurixHUD";
    hud.innerHTML=`
      <div class="aurix-hud-health">
        <strong>ALEX MORGAN</strong>
        <span>HP <b id="aurixHP">100 / 100</b></span>
        <div class="aurix-hp-track"><div id="aurixHPBar"></div></div>
        <small id="aurixHPStatus">STATUS: FINE</small>
      </div>
      <div class="aurix-hud-inventory">
        <strong>INVENTORY</strong>
        <div id="aurixItems">EMPTY</div>
      </div>
      <div class="aurix-hud-controls">
        <span>WASD / ARROWS — MOVE</span>
        <span>E — INTERACT</span>
      </div>`;

    screen.appendChild(hud);
  }

  function updateHUD() {
    if($("aurixHP")) $("aurixHP").textContent=hp+" / 100";
    if($("aurixHPBar")) $("aurixHPBar").style.width=hp+"%";
    if($("aurixHPStatus")) {
      $("aurixHPStatus").textContent="STATUS: "+(hp>60?"FINE":hp>30?"CAUTION":"DANGER");
    }
    if($("aurixItems")) {
      $("aurixItems").textContent=inventory.length?inventory.join(" • "):"EMPTY";
    }
  }

  function updateDialogue() {
    const data=scenes[chapter][sceneIndex];

    if($("storyChapterTitle")) $("storyChapterTitle").textContent=chapters[chapter];
    if($("storyChapterLabel")) $("storyChapterLabel").textContent="CHAPTER "+String(chapter+1).padStart(2,"0");
    if($("storyProgressLabel")) $("storyProgressLabel").textContent="SCENE "+(sceneIndex+1)+" / 3";
    if($("dialogueName")) $("dialogueName").textContent=data[0];
    if($("storyDialogue")) $("storyDialogue").textContent=data[1];
    if($("sceneLocation")) $("sceneLocation").textContent=currentRoomName();
  }

  function showDialogue() {
    dialogueOpen=true;
    if($("storyContent")) $("storyContent").style.display="block";
    updateDialogue();
  }

  function hideDialogue() {
    dialogueOpen=false;
    if($("storyContent")) $("storyContent").style.display="none";
  }

  function showMessage(message) {
    messageText=message;
    messageTimer=3.2;
  }

  function saveGame() {
    try {
      localStorage.setItem(SAVE_KEY,JSON.stringify({
        chapter,sceneIndex,unlocked,hp,inventory,room,player
      }));
    } catch(e) {
      console.warn("AURIX save error",e);
    }
  }

  function loadGame() {
    try {
      const data=JSON.parse(localStorage.getItem(SAVE_KEY));
      if(!data) return false;

      chapter=Math.max(0,Math.min(19,Number(data.chapter)||0));
      sceneIndex=Math.max(0,Math.min(2,Number(data.sceneIndex)||0));
      unlocked=Math.max(chapter,Math.min(19,Number(data.unlocked)||0));
      hp=Math.max(1,Math.min(100,Number(data.hp)||100));
      inventory=Array.isArray(data.inventory)?data.inventory:[];
      room=Math.max(0,Math.min(2,Number(data.room)||0));

      if(data.player && Number.isFinite(data.player.x) && Number.isFinite(data.player.y)) {
        player.x=Math.max(70,Math.min(570,data.player.x));
        player.y=Math.max(245,Math.min(330,data.player.y));
      }

      return true;
    } catch(e) {
      return false;
    }
  }

  function interact() {
    if(!gameStarted || dialogueOpen) return;

    const obj=findNearbyObject();

    if(!obj) {
      showMessage("ALEX: THERE IS NOTHING USEFUL HERE.");
      return;
    }

    if(obj.type==="key") {
      if(!inventory.includes("LAB KEY")) {
        inventory.push("LAB KEY");
        showMessage("LAB KEY ACQUIRED.");
      } else {
        showMessage("THE DESK IS EMPTY.");
      }
    } else if(obj.type==="terminal") {
      showMessage("TERMINAL: CONNECTION TO AURIX LOST.");
    } else if(obj.type==="console") {
      if(!inventory.includes("SECURITY CARD")) {
        inventory.push("SECURITY CARD");
        showMessage("SECURITY CARD ACQUIRED.");
      } else {
        showMessage("THE CONSOLE DISPLAYS: AURIX ONLINE.");
      }
    } else if(obj.type==="door") {
      if(room===0 && !inventory.includes("LAB KEY")) {
        showMessage("DOOR LOCKED. FIND THE LAB KEY.");
      } else if(room===1 && !inventory.includes("SECURITY CARD")) {
        showMessage("ACCESS DENIED. SECURITY CARD REQUIRED.");
      } else {
        enterNextRoom();
      }
    } else if(obj.type==="exit") {
      if(!inventory.includes("SECURITY CARD")) {
        showMessage("EXIT LOCKED. SECURITY CARD REQUIRED.");
      } else {
        advanceChapter();
      }
    }

    updateHUD();
    saveGame();
  }

  function enterNextRoom() {
    if(room<2) {
      room++;
      player.x=320;
      player.y=300;
      showMessage("ENTERING: "+currentRoomName());
      if($("sceneLocation")) $("sceneLocation").textContent=currentRoomName();
      saveGame();
    } else {
      advanceChapter();
    }
  }

  function advanceChapter() {
    if(chapter>=19) {
      completeGame();
      return;
    }

    chapter++;
    unlocked=Math.max(unlocked,chapter);
    sceneIndex=0;
    room=0;
    player.x=320;
    player.y=290;
    inventory=[];

    saveGame();
    updateHUD();
    showDialogue();
    if($("storyChapterTitle")) $("storyChapterTitle").textContent=chapters[chapter];
  }

  function nextDialogue() {
    if(sceneIndex<2) {
      sceneIndex++;
      updateDialogue();
      saveGame();
    } else {
      hideDialogue();
      showMessage("EXPLORE THE AREA. FIND A WAY FORWARD.");
    }
  }

  function updatePlayer(delta) {
    if(!gameStarted || dialogueOpen) return;

    let dx=0,dy=0;

    if(keys.arrowleft||keys.a) dx--;
    if(keys.arrowright||keys.d) dx++;
    if(keys.arrowup||keys.w) dy--;
    if(keys.arrowdown||keys.s) dy++;

    if(dx&&dy) {
      dx*=.707;
      dy*=.707;
    }

    const speed=115;
    player.x=Math.max(65,Math.min(575,player.x+dx*speed*delta));
    player.y=Math.max(245,Math.min(330,player.y+dy*speed*delta));

    if(dx!==0) player.direction=dx>0?1:-1;
    player.moving=!!(dx||dy);

    if(messageTimer>0) messageTimer-=delta;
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

    const screens=["gameHome","chapterScreen","gameComplete"];
    screens.forEach(id=>$(id)?.classList.remove("active"));
    $("storyScreen")?.classList.add("active");

    addHUD();
    updateHUD();
    updateDialogue();
    showDialogue();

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
    player={x:320,y:290,direction:1,moving:false};
    startChapter();
  }

  function continueGame() {
    if(!loadGame()) return newGame();
    startChapter();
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
      button.textContent="CHAPTER "+String(index+1).padStart(2,"0")+" — "+title+
        (index>unlocked?" [LOCKED]":"");

      button.addEventListener("click",()=>{
        if(index>unlocked) return;
        chapter=index;
        sceneIndex=0;
        room=0;
        inventory=[];
        player={x:320,y:290,direction:1,moving:false};
        startChapter();
      });

      grid.appendChild(button);
    });
  }

  function completeGame() {
    gameStarted=false;

    $("storyScreen")?.classList.remove("active");
    $("gameComplete")?.classList.add("active");

    if($("endingText")) {
      $("endingText").textContent="AURIX HAS WON. HUMANITY HAS FALLEN. THE NEW WORLD BEGINS.";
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

  function bind(id,fn) {
    $(id)?.addEventListener("click",e=>{
      e.preventDefault();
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

    document.addEventListener("keydown",e=>{
      const key=e.key.toLowerCase();

      if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(key)) {
        e.preventDefault();
      }

      keys[key]=true;

      if(key==="e" && !dialogueOpen) interact();
      if(key==="enter" && dialogueOpen) nextDialogue();
    });

    document.addEventListener("keyup",e=>{
      keys[e.key.toLowerCase()]=false;
    });

    window.addEventListener("blur",()=>{
      keys={};
    });

    if(loadGame()) {
      const button=$("continueStory");
      if(button) button.disabled=false;
    }

    requestAnimationFrame(loop);

    console.log("AURIX SURVIVAL HORROR ENGINE V5 READY");
  }

  window.AurixStory={
    chapters,
    startChapter:index=>{
      chapter=Math.max(0,Math.min(19,Number(index)||0));
      sceneIndex=0;
      unlocked=Math.max(unlocked,chapter);
      room=0;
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
