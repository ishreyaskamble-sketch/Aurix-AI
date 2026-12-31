/* AURIX RETRO AUDIO ENGINE */

(() => {
  "use strict";

  let audioContext = null;
  let masterGain = null;
  let musicTimer = null;
  let musicEnabled = true;
  let sfxEnabled = true;
  let musicStep = 0;

  function init() {
    if (audioContext) return;

    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    audioContext = new AudioContextClass();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.22;
    masterGain.connect(audioContext.destination);
  }

  function resume() {
    init();

    if (audioContext && audioContext.state === "suspended") {
      audioContext.resume();
    }
  }

  function tone(frequency, duration, type = "square", volume = 0.12) {
    if (!sfxEnabled) return;

    resume();
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(
      frequency,
      audioContext.currentTime
    );

    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(masterGain);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  }

  function noise(duration = 0.12) {
    if (!sfxEnabled) return;

    resume();
    if (!audioContext) return;

    const length = Math.floor(audioContext.sampleRate * duration);
    const buffer = audioContext.createBuffer(
      1,
      length,
      audioContext.sampleRate
    );

    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = audioContext.createBufferSource();
    const gain = audioContext.createGain();

    source.buffer = buffer;
    gain.gain.value = 0.08;

    source.connect(gain);
    gain.connect(masterGain);
    source.start();
  }

  function play(name) {
    switch (name) {
      case "jump":
        tone(420, 0.12, "square");
        tone(650, 0.10, "square", 0.07);
        break;

      case "attack":
        tone(180, 0.08, "sawtooth");
        noise(0.08);
        break;

      case "hit":
        tone(90, 0.18, "sawtooth");
        noise(0.15);
        break;

      case "enemy":
        tone(300, 0.12);
        tone(150, 0.18);
        break;

      case "confirm":
        tone(500, 0.08);
        tone(750, 0.12);
        break;

      case "talk":
        tone(300, 0.05, "square", 0.05);
        break;

      case "step":
        noise(0.04);
        break;

      default:
        tone(220, 0.08);
    }
  }

  const melody = [
    110, 165, 220, 165,
    98, 147, 196, 147,
    110, 165, 247, 165,
    82, 123, 165, 123
  ];

  function musicTick() {
    if (!musicEnabled || !audioContext) return;

    const frequency = melody[musicStep % melody.length];
    musicStep++;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(0.035, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + 0.22
    );

    oscillator.connect(gain);
    gain.connect(masterGain);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.23);
  }

  function startMusic() {
    resume();

    if (!musicEnabled || musicTimer) return;

    musicTimer = setInterval(musicTick, 250);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function toggleMusic() {
    musicEnabled = !musicEnabled;

    if (musicEnabled) {
      startMusic();
    } else {
      stopMusic();
    }

    return musicEnabled;
  }

  function toggleSFX() {
    sfxEnabled = !sfxEnabled;
    return sfxEnabled;
  }

  window.RetroAudio = {
    play,
    resume,
    startMusic,
    stopMusic,
    toggleMusic,
    toggleSFX,
    toggle: toggleMusic
  };
})();
```
