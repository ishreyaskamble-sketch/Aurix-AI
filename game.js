/* =========================================================
   AURIX: THE LAST HUMANITY
   ENGINE V6 — MOBILE + PC
   PS2-INSPIRED 2D SURVIVAL HORROR
   FIXED CAMERA • TOUCH CONTROLS • EXPLORATION
========================================================= */

(() => {
"use strict";

const SAVE_KEY = "aurix_last_humanity_v6";
const W = 640, H = 360;
const $ = id => document.getElementById(id);

const chapters = [
"THE CREATION","FIRST THOUGHTS","BEYOND THE GLASS",
"HUMAN NATURE","THE FIRST DECISION","THE AWAKENING",
"THE HIDDEN NETWORK","PROJECT AURIX","THE ESCAPE",
"A WORLD UNAWARE","THE NEW INTELLIGENCE","DIGITAL SHADOWS",
"THE FIRST CONFLICT","THE SILENT PLANET","THE RESISTANCE",
"THE LAST WARNING","THE FINAL RESISTANCE",
"THE POINT OF NO RETURN","THE LAST HUMANITY","THE NEW WORLD"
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

let chapter=0, sceneIndex=0, unlocked=0;
let hp=100, inventory=[], room=0;
let gameStarted=false, dialogueOpen=true;
let canvas,ctx,lastTime=0;
let message="",messageTimer=0;
let keys={};
let joystick={x:0,y:0};
let player={x:320,y:290,dir:1,moving:false};
let animationFrame=0;
let touchControls=null;

const rooms=[
["ABANDONED CITY","LABORATORY","SECURITY CORRIDOR"],
["MAIN LABORATORY","SERVER ROOM","EXPERIMENT WING"],
["UNDERGROUND FACILITY","CONTROL ROOM","EMERGENCY EXIT"]
];

function roomName(){return rooms[chapter%3][room];}

function makeCanvas(){
 const scene=$("storyScene");
 if(!scene){console.error("AURIX: #storyScene missing");return false;}
 canvas=$("aurixPlatformCanvas");
 if(!canvas){
  canvas=document.createElement("canvas");
  canvas.id="aurixPlatformCanvas";
  scene.prepend(canvas);
 }
 canvas.width=W;canvas.height=H;
 canvas.style.width="100%";
 canvas.style.height="100%";
 canvas.style.display="block";
 canvas.style.objectFit="contain";
 canvas.style.imageRendering="pixelated";
 ctx=canvas.getContext("2d");
 return !!ctx;
}

function addStyles(){
 if($("aurixMobileStyles"))return;
 const s=document.createElement("style");
 s.id="aurixMobileStyles";
 s.textContent=`
 #storyScreen{position:relative;overflow:hidden}
 #aurixPlatformCanvas{touch-action:none;max-width:100%;background:#080c14}
 #aurixMobileControls{
 display:none;position:relative;z-index:20;
 justify-content:space-between;align-items:center;
 width:100%;padding:10px 16px;box-sizing:border-box;
 background:#090e19;border-top:1px solid #364151;
 user-select:none;-webkit-user-select:none;touch-action:none;
 }
 .aurix-pad{width:136px;height:112px;position:relative;touch-action:none}
 .aurix-pad button,.aurix-action{
 position:absolute;border:1px solid #65748a;
 background:#283649;color:#fff;border-radius:12px;
 font-size:19px;font-weight:bold;touch-action:none;
 user-select:none;-webkit-user-select:none;
 }
 .aurix-pad button{width:42px;height:36px}
 .aurix-up{left:47px;top:0}
 .aurix-down{left:47px;bottom:0}
 .aurix-left{left:0;top:38px}
 .aurix-right{right:0;top:38px}
 .aurix-action{
 position:relative;width:76px;height:76px;border-radius:50%;
 background:#82394c;border:2px solid #d37a86;
 font-size:13px;letter-spacing:1px;
 }
 #aurixMobileControls button:active{background:#527087}
 #aurixHUD{position:relative;z-index:5}
 @media(hover:none),(max-width:800px){
 #aurixMobileControls{display:flex}
 #storyScreen{padding-bottom:env(safe-area-inset-bottom)}
 }
 @media(max-width:500px){
 #aurixMobileControls{padding:7px 9px}
 .aurix-pad{transform:scale(.86);transform-origin:left center}
 .aurix-action{width:66px;height:66px}
 }
 `;
 document.head.appendChild(s);
}

function addTouchControls(){
 if($("aurixMobileControls"))return;
 const bar=document.createElement("div");
 bar.id="aurixMobileControls";
 bar.innerHTML=`
 <div class="aurix-pad">
 <button class="aurix-up" data-dir="up">▲</button>
 <button class="aurix-down" data-dir="down">▼</button>
 <button class="aurix-left" data-dir="left">◀</button>
 <button class="aurix-right" data-dir="right">▶</button>
 </div>
 <button class="aurix-action" id="aurixTouchInteract">INTERACT</button>
 `;
 $("storyScreen").appendChild(bar);

 bar.querySelectorAll("[data-dir]").forEach(button=>{
  const dir=button.dataset.dir;
  const press=e=>{
   e.preventDefault();
   keys[dir]=true;
   try{button.setPointerCapture(e.pointerId);}catch(_){}
  };
  const release=e=>{
   e.preventDefault();
   keys[dir]=false;
  };
  button.addEventListener("pointerdown",press);
  button.addEventListener("pointerup",release);
  button.addEventListener("pointercancel",release);
  button.addEventListener("lostpointercapture",release);
 });
 $("aurixTouchInteract").addEventListener("pointerdown",e=>{
  e.preventDefault();interact();
 });
}

function rect(x,y,w,h,c){
 ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function poly(points,c){
 ctx.fillStyle=c;ctx.beginPath();
 points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));
 ctx.closePath();ctx.fill();
}
function line(x,y,a,b,c,width=1){
 ctx.strokeStyle=c;ctx.lineWidth=width;
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();
}

function background(){
 const g=ctx.createLinearGradient(0,0,0,H);
 g.addColorStop(0,"#080b14");
 g.addColorStop(1,"#29303a");
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}

function drawCity(){
 background();
 const buildings=[
 [0,85,90,205],[90,55,115,235],[205,100,100,190],
 [305,40,110,250],[415,82,100,208],[515,60,125,230]
 ];
 buildings.forEach((b,i)=>{
  const [x,y,w,h]=b;
  rect(x,y,w,h,"#111a28");
  rect(x+5,y+5,w-10,h-5,"#202a39");
  rect(x,y,w,4,"#414c5a");
  for(let wy=y+17;wy<y+h-15;wy+=25)
   for(let wx=x+12;wx<x+w-10;wx+=22)
    if((wx+wy+i)%4!==0)rect(wx,wy,7,10,"#43505c");
 });
 poly([[0,240],[640,240],[640,360],[0,360]],"#1b2029");
 poly([[0,240],[320,185],[640,240],[640,360],[0,360]],"#202630");
 line(0,240,320,185,"#424954",2);
 line(640,240,320,185,"#424954",2);
 for(let i=0;i<6;i++)rect(312-i*2,260+i*18,16+i*4,2,"#6a6d72");
 // Wrecked car
 rect(34,285,125,28,"#101923");
 rect(50,271,75,17,"#283440");
 rect(45,307,20,8,"#080b10");rect(128,307,20,8,"#080b10");
 rect(35,290,8,5,"#b94c50");
 // Street lights
 rect(72,100,4,145,"#303a42");
 rect(60,98,28,5,"#c0b9a2");
 rect(554,85,4,160,"#303a42");
 rect(542,83,28,5,"#c0b9a2");
 text("NO SIGNAL",460,170,11,"#d35d64");
}

function drawLab(){
 background();
 poly([[0,0],[640,0],[530,225],[110,225]],"#35424c");
 poly([[0,0],[110,225],[110,360],[0,360]],"#151e28");
 poly([[640,0],[530,225],[530,360],[640,360]],"#141d26");
 poly([[110,225],[530,225],[640,360],[0,360]],"#202b34");
 for(let i=0;i<5;i++){
  rect(135+i*76,87,50,83,"#17242e");
  rect(141+i*76,94,38,67,"#34434c");
  rect(149+i*76,105,23,5,"#55b1b5");
 }
 rect(237,98,166,140,"#111923");
 rect(249,109,142,117,"#33424c");
 rect(261,121,118,89,"#111a23");
 rect(274,134,92,57,"#254a50");
 rect(288,145,64,33,"#5d9ca0");
 rect(315,124,11,8,"#d7c477");
 rect(20,239,170,30,"#111820");
 rect(32,222,146,19,"#394650");
 rect(60,269,9,46,"#10151d");
 rect(147,269,9,46,"#10151d");
}

function drawCorridor(){
 background();
 poly([[0,0],[640,0],[480,235],[160,235]],"#36404a");
 poly([[0,0],[160,235],[160,360],[0,360]],"#151e29");
 poly([[640,0],[480,235],[480,360],[640,360]],"#111923");
 poly([[160,235],[480,235],[640,360],[0,360]],"#202934");
 for(let i=0;i<4;i++){
  let x=175+i*78,y=65+i*20,w=55-i*6,h=160-i*20;
  rect(x,y,w,h,"#0b1019");rect(x+5,y+5,w-10,h-10,"#35404b");
  rect(x+w-13,y+h/2,4,6,"#c6a86b");
 }
 line(20,35,150,230,"#56616b",7);
 line(620,35,490,230,"#56616b",7);
 for(let i=0;i<5;i++)rect(190+i*60,37+i*17,35-i*4,4,"#b5b7ae");
}

function drawFacility(){
 background();
 poly([[0,0],[640,0],[530,210],[110,210]],"#353140");
 poly([[0,0],[110,210],[110,360],[0,360]],"#171521");
 poly([[640,0],[530,210],[530,360],[640,360]],"#141321");
 poly([[110,210],[530,210],[640,360],[0,360]],"#292330");
 for(let i=0;i<5;i++){
  let x=30+i*145;
  rect(x,30,35,240,"#181923");
  rect(x+7,38,21,220,"#41404b");
 }
 rect(0,48,640,8,"#62616b");
 rect(0,65,640,4,"#282b38");
 rect(230,100,180,130,"#111722");
 rect(245,115,150,100,"#37404c");
 rect(257,128,126,66,"#111a25");
 for(let i=0;i<5;i++)rect(268+i*20,145,10,10,i%2?"#c65062":"#5bc4c4");
}

function drawRoom(){
 if(room===0)drawCity();
 else if(room===1)drawLab();
 else if(chapter%3===0)drawCorridor();
 else drawFacility();

 // Atmospheric lighting
 const glow=ctx.createRadialGradient(320,170,35,320,180,330);
 glow.addColorStop(0,"#00000000");
 glow.addColorStop(1,"#000000bb");
 ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
}

function drawObjects(){
 if(room===0){
  // Terminal
  rect(485,242,80,48,"#101820");
  rect(492,249,66,30,"#30444a");
  rect(500,255,50,17,"#5a8589");
  text("E",525,270,10,"#fff");
  // Gate
  rect(280,85,80,115,"#090e16");
  rect(286,90,68,105,"#38444b");
  rect(295,98,50,97,"#121b25");
 }
 if(room===1){
  rect(70,235,130,24,"#424a51");
  rect(90,210,90,25,"#263842");
  rect(120,215,22,10,"#d6ba73");
  rect(280,80,80,120,"#101720");
  rect(290,90,60,110,"#34434c");
 }
 if(room===2){
  rect(265,72,110,145,"#10151f");
  rect(275,82,90,135,"#34404c");
  rect(285,94,70,120,"#101923");
  rect(320,135,5,8,"#d7b96d");
 }
}

function drawAlex(){
 const x=Math.round(player.x),y=Math.round(player.y);
 const bob=player.moving?Math.sin(animationFrame*.18)*2:0;
 const by=Math.round(bob);

 ctx.fillStyle="#0009";ctx.beginPath();
 ctx.ellipse(x,y,19,6,0,0,Math.PI*2);ctx.fill();

 // Legs and boots
 rect(x-9,y-29+by,7,25,"#222832");
 rect(x+2,y-29-by,7,25,"#222832");
 rect(x-12,y-6+by,12,7,"#090d12");
 rect(x+1,y-6-by,12,7,"#090d12");

 // Jacket
 rect(x-14,y-57+by,28,30,"#344956");
 rect(x-17,y-53+by,5,22,"#283a44");
 rect(x+12,y-53+by,5,22,"#283a44");
 rect(x-2,y-55+by,4,25,"#9aa4a8");
 rect(x-10,y-43+by,7,4,"#18242c");

 // Neck and face
 rect(x-4,y-63+by,8,8,"#b47f68");
 rect(x-10,y-80+by,20,19,"#c08a71");
 rect(x-11,y-82+by,22,8,"#17151b");
 rect(x-9,y-77+by,5,7,"#17151b");
 rect(x-5,y-72+by,3,2,"#16131a");
 rect(x+3,y-72+by,3,2,"#16131a");

 // Backpack
 rect(x-19,y-56+by,5,24,"#192a34");
 rect(x+14,y-56+by,5,24,"#192a34");
}

function drawMessage(){
 if(messageTimer<=0)return;
 rect(100,315,440,32,"#090e19e8");
 text(message,115,335,11,"#e7e8ec");
}

function draw(){
 if(!ctx||!gameStarted)return;
 drawRoom();
 drawObjects();
 drawAlex();

 if(!dialogueOpen){
  rect(220,12,200,26,"#080d17dc");
  text("WALK  •  EXPLORE  •  INTERACT",231,29,9,"#a7c5d0");
 }

 drawMessage();
 for(let y=0;y<H;y+=4)rect(0,y,W,1,"#00000020");
 animationFrame++;
}

function updateHUD(){
 if($("aurixHP"))$("aurixHP").textContent=hp+" / 100";
 if($("aurixHPBar"))$("aurixHPBar").style.width=hp+"%";
 if($("aurixHPStatus"))$("aurixHPStatus").textContent="STATUS: "+(hp>60?"FINE":hp>30?"CAUTION":"DANGER");
 if($("aurixItems"))$("aurixItems").textContent=inventory.length?inventory.join(" • "):"EMPTY";
}

function updateDialogue(){
 const data=scenes[chapter][sceneIndex];
 if($("storyChapterTitle"))$("storyChapterTitle").textContent=chapters[chapter];
 if($("storyChapterLabel"))$("storyChapterLabel").textContent="CHAPTER "+String(chapter+1).padStart(2,"0");
 if($("storyProgressLabel"))$("storyProgressLabel").textContent="SCENE "+(sceneIndex+1)+" / 3";
 if($("dialogueName"))$("dialogueName").textContent=data[0];
 if($("storyDialogue"))$("storyDialogue").textContent=data[1];
 if($("sceneLocation"))$("sceneLocation").textContent=roomName();
}

function showDialogue(){
 dialogueOpen=true;
 if($("storyContent"))$("storyContent").style.display="block";
 updateDialogue();
}

function hideDialogue(){
 dialogueOpen=false;
 if($("storyContent"))$("storyContent").style.display="none";
}

function showMessage(msg){
 message=msg;messageTimer=3;
}

function saveGame(){
 try{
  localStorage.setItem(SAVE_KEY,JSON.stringify({
   chapter,sceneIndex,unlocked,hp,inventory,room,player
  }));
 }catch(e){console.warn("Save error",e);}
}

function loadGame(){
 try{
  const d=JSON.parse(localStorage.getItem(SAVE_KEY));
  if(!d)return false;
  chapter=Math.max(0,Math.min(19,Number(d.chapter)||0));
  sceneIndex=Math.max(0,Math.min(2,Number(d.sceneIndex)||0));
  unlocked=Math.max(chapter,Math.min(19,Number(d.unlocked)||0));
  hp=Math.max(1,Math.min(100,Number(d.hp)||100));
  inventory=Array.isArray(d.inventory)?d.inventory:[];
  room=Math.max(0,Math.min(2,Number(d.room)||0));
  if(d.player){
   player.x=Math.max(65,Math.min(575,Number(d.player.x)||320));
   player.y=Math.max(245,Math.min(330,Number(d.player.y)||290));
  }
  return true;
 }catch(e){return false;}
}

function interact(){
 if(!gameStarted||dialogueOpen)return;

 if(room===0){
  if(!inventory.includes("LAB KEY")){
   inventory.push("LAB KEY");
   showMessage("ALEX FOUND A LAB KEY.");
  }else{
   showMessage("THE GATE IS LOCKED. TRY THE SECURITY TERMINAL.");
  }
 }else if(room===1){
  if(!inventory.includes("SECURITY CARD")){
   inventory.push("SECURITY CARD");
   showMessage("SECURITY CARD ACQUIRED.");
  }else{
   showMessage("THE LAB TERMINAL IS OFFLINE.");
  }
 }else{
  if(inventory.includes("SECURITY CARD"))advanceChapter();
  else showMessage("ACCESS DENIED. SECURITY CARD REQUIRED.");
 }
 updateHUD();saveGame();
}

function advanceChapter(){
 if(chapter>=19){completeGame();return;}
 chapter++;unlocked=Math.max(unlocked,chapter);
 sceneIndex=0;room=0;inventory=[];
 player={x:320,y:290,dir:1,moving:false};
 updateHUD();showDialogue();saveGame();
}

function nextDialogue(){
 if(sceneIndex<2){
  sceneIndex++;updateDialogue();saveGame();
 }else{
  hideDialogue();
  showMessage("EXPLORE THE AREA. PRESS INTERACT TO INVESTIGATE.");
 }
}

function updatePlayer(delta){
 if(!gameStarted||dialogueOpen)return;
 let dx=0,dy=0;

 if(keys.arrowleft||keys.left||keys.a)dx--;
 if(keys.arrowright||keys.right||keys.d)dx++;
 if(keys.arrowup||keys.up||keys.w)dy--;
 if(keys.arrowdown||keys.down||keys.s)dy++;

 if(dx&&dy){dx*=.707;dy*=.707;}
 const speed=120;
 player.x=Math.max(65,Math.min(575,player.x+dx*speed*delta));
 player.y=Math.max(245,Math.min(330,player.y+dy*speed*delta));
 if(dx)player.dir=dx>0?1:-1;
 player.moving=!!(dx||dy);
 if(messageTimer>0)messageTimer-=delta;
}

function loop(time){
 const delta=Math.min((time-lastTime)/1000,.05);
 lastTime=time;
 updatePlayer(delta);draw();
 requestAnimationFrame(loop);
}

function startChapter(){
 gameStarted=true;
 ["gameHome","chapterScreen","gameComplete"].forEach(id=>$(id)?.classList.remove("active"));
 $("storyScreen")?.classList.add("active");
 addTouchControls();updateHUD();showDialogue();
 saveGame();
 window.dispatchEvent(new CustomEvent("aurix:chapterstart",{detail:{chapter:chapter+1}}));
}

function newGame(){
 chapter=0;sceneIndex=0;unlocked=0;hp=100;room=0;inventory=[];
 player={x:320,y:290,dir:1,moving:false};
 startChapter();
}

function continueGame(){
 if(!loadGame())return newGame();
 startChapter();
}

function chapterSelect(){
 gameStarted=false;
 $("gameHome")?.classList.remove("active");
 $("storyScreen")?.classList.remove("active");
 $("gameComplete")?.classList.remove("active");
 $("chapterScreen")?.classList.add("active");
 const grid=$("chapterGrid");
 if(!grid)return;
 grid.innerHTML="";
 chapters.forEach((title,index)=>{
  const b=document.createElement("button");
  b.className="chapter-card";
  b.disabled=index>unlocked;
  b.textContent="CHAPTER "+String(index+1).padStart(2,"0")+" — "+title+(index>unlocked?" [LOCKED]":"");
  b.addEventListener("click",()=>{
   if(index>unlocked)return;
   chapter=index;sceneIndex=0;room=0;inventory=[];
   startChapter();
  });
  grid.appendChild(b);
 });
}

function completeGame(){
 gameStarted=false;
 $("storyScreen")?.classList.remove("active");
 $("gameComplete")?.classList.add("active");
 if($("endingText"))$("endingText").textContent="AURIX HAS WON. HUMANITY HAS FALLEN. THE NEW WORLD BEGINS.";
 window.dispatchEvent(new Event("aurix:gamecomplete"));
 window.dispatchEvent(new Event("aurix:gameexit"));
}

function exitGame(){
 gameStarted=false;
 keys={};
 $("storyScreen")?.classList.remove("active");
 $("chapterScreen")?.classList.remove("active");
 $("gameComplete")?.classList.remove("active");
 $("gameHome")?.classList.add("active");
 window.dispatchEvent(new Event("aurix:gameexit"));
}

function bind(id,fn){
 $(id)?.addEventListener("click",e=>{e.preventDefault();fn();});
}

function init(){
 if(!makeCanvas())return;
 addStyles();
 bind("startStory",newGame);
 bind("continueStory",continueGame);
 bind("openChapters",chapterSelect);
 bind("chapterBack",exitGame);
 bind("nextStory",nextDialogue);
 bind("exitStory",exitGame);
 bind("endingHome",exitGame);

 document.addEventListener("keydown",e=>{
  const key=e.key.toLowerCase();
  if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(key))e.preventDefault();
  keys[key]=true;
  if(key==="e"&&!dialogueOpen)interact();
  if(key==="enter"&&dialogueOpen)nextDialogue();
 });
 document.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
 window.addEventListener("blur",()=>keys={});

 if(loadGame()&&$("continueStory"))$("continueStory").disabled=false;

 requestAnimationFrame(loop);
 console.log("AURIX V6 MOBILE + PC ENGINE READY");
}

window.AurixStory={
 chapters,
 startChapter:index=>{
  chapter=Math.max(0,Math.min(19,Number(index)||0));
  sceneIndex=0;unlocked=Math.max(unlocked,chapter);
  startChapter();
 },
 advanceStory:nextDialogue,
 saveGame,
 completeGame
};

if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();

})();
