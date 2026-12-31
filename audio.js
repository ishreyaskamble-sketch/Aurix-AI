/* ==========================================
   AURIX: THE LAST HUMANITY
   ORIGINAL 90s RETRO SOUND ENGINE
========================================== */

const RetroAudio = (() => {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let musicStep = 0;
  let musicEnabled = true;
  let musicStarted = false;

  const melody = [
    659, 0, 784, 0, 880, 784, 659, 0,
    523, 0, 659, 0, 784, 659, 523, 0
  ];

  const bass = [
    131, 131, 196, 196,
    110, 110, 165, 165
  ];

  function init() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return;
    }

    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    ctx = new AudioContextClass();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
  }

  function tone(freq, duration = 0.1, type = "square", volume = 0.3) {
    if (!ctx || !master || !musicEnabled) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + duration
    );

    osc.connect(gain);
    gain.connect(master);

    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  function startMusic() {
    init();

    if (!ctx || musicStarted || !musicEnabled) return;

    musicStarted = true;
    musicStep = 0;

    musicTimer = setInterval(() => {
      if (!musicEnabled || !ctx) return;

      const note = melody[musicStep % melody.length];
      const bassNote = bass[musicStep % bass.length];

      if (note) tone(note, 0.14, "square", 0.12);
      tone(bassNote, 0.17, "triangle", 0.09);

      musicStep++;
    }, 180);
  }

  function stopMusic() {
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = null;
    musicStarted = false;
  }

  function play(name) {
    init();
    if (!ctx || !musicEnabled) return;

    switch (name) {
      case "jump":
        tone(330, 0.08);
        tone(550, 0.12);
        break;

      case "land":
        tone(120, 0.07, "triangle", 0.2);
        break;

      case "dialogue":
        tone(700, 0.045, "square", 0.09);
        break;

      case "attack":
        tone(180, 0.08, "sawtooth");
        tone(90, 0.12, "square");
        break;

      case "hit":
        tone(100, 0.18, "sawtooth");
        break;

      case "collect":
        tone(523, 0.08);
        tone(784, 0.12);
        tone(1046, 0.16);
        break;

      case "boss":
        tone(110, 0.25, "sawtooth");
        tone(82, 0.35, "square");
        break;

      case "victory":
        tone(523, 0.15);
        tone(659, 0.15);
        tone(784, 0.15);
        tone(1046, 0.35);
        break;

      case "defeat":
        tone(440, 0.2);
        tone(330, 0.25);
        tone(220, 0.4);
        break;
    }
  }

  function toggle() {
    init();
    musicEnabled = !musicEnabled;

    if (!musicEnabled) {
      stopMusic();
      if (master) master.gain.value = 0;
    } else {
      if (master) master.gain.value = 0.16;
      startMusic();
    }

    return musicEnabled;
  }

  return {
    init,
    startMusic,
    stopMusic,
    play,
    toggle
  };
})();

/* Start retro music after the player starts the game */
document.addEventListener("DOMContentLoaded", () => {
  const startButton = document.getElementById("startStory");

  if (startButton) {
    startButton.addEventListener("click", () => {
      RetroAudio.init();
      RetroAudio.startMusic();
    });
  }

  const nextButton = document.getElementById("nextStory");

  if (nextButton) {
    nextButton.addEventListener("click", () => {
      RetroAudio.play("dialogue");
    });
  }

  /* M key toggles sound */
  document.addEventListener("keydown", event => {
    if (event.key.toLowerCase() === "m") {
      RetroAudio.toggle();
    }

    if (event.code === "Space") {
      RetroAudio.play("jump");
    }

    if (event.key.toLowerCase() === "x") {
      RetroAudio.play("attack");
    }
  });
});
