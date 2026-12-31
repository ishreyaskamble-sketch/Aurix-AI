```javascript
/* =========================================================
   AURIX: THE LAST HUMANITY
   RETRO 8-BIT AUDIO ENGINE
   Original Chiptune Music + Sound Effects
========================================================= */

(() => {
  "use strict";

  let audioContext = null;
  let masterGain = null;
  let musicGain = null;
  let musicEnabled = true;
  let sfxEnabled = true;
  let musicTimer = null;
  let musicStep = 0;

  const BPM = 112;
  const beat = 60 / BPM;

  function initializeAudio() {
    if (audioContext) {
      if (audioContext.state === "suspended") {
        audioContext.resume();
      }
      return;
    }

    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      console.warn("Web Audio is not supported.");
      return;
    }

    audioContext = new AudioContextClass();

    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.65;
    masterGain.connect(audioContext.destination);

    musicGain = audioContext.createGain();
    musicGain.gain.value = 0.18;
    musicGain.connect(masterGain);
  }

  function note(frequency, duration, type = "square", volume = 0.15, destination = null) {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(
      Math.max(30, frequency),
      audioContext.currentTime
    );

    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(destination || masterGain);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  }

  function noise(duration = 0.12, volume = 0.1) {
    if (!audioContext) return;

    const bufferSize = Math.floor(audioContext.sampleRate * duration);
    const buffer = audioContext.createBuffer(
      1,
      bufferSize,
      audioContext.sampleRate
    );

    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = audioContext.createBufferSource();
    const gain = audioContext.createGain();

    source.buffer = buffer;
    gain.gain.value = volume;

    source.connect(gain);
    gain.connect(masterGain);

    source.start();
  }

  function play(name) {
    initializeAudio();

    if (!audioContext || !sfxEnabled) return;

    switch (name) {
      case "jump":
        note(260, 0.10, "square", 0.12);
        note(420, 0.12, "square", 0.10);
        break;

      case "attack":
        note(520, 0.06, "sawtooth", 0.12);
        note(180, 0.10, "square", 0.08);
        break;

      case "hit":
        note(110, 0.18, "sawtooth", 0.16);
        noise(0.10, 0.08);
        break;

      case "enemy":
        note(350, 0.08, "square", 0.10);
        note(230, 0.10, "square", 0.08);
        note(120, 0.16, "triangle", 0.10);
        break;

      case "talk":
        note(650, 0.06, "square", 0.08);
        note(850, 0.07, "square", 0.08);
        break;

      case "select":
        note(440, 0.07, "square", 0.07);
        break;

      case "confirm":
        note(440, 0.08, "square", 0.10);
        note(660, 0.12, "square", 0.10);
        break;

      case "victory":
        [392, 494, 587, 784].forEach((frequency, index) => {
          setTimeout(() => {
            note(frequency, 0.18, "square", 0.10);
          }, index * 130);
        });
        break;

      case "boss":
        note(90, 0.5, "sawtooth", 0.15);
        note(130, 0.4, "square", 0.08);
        break;

      default:
        note(400, 0.07, "square", 0.08);
    }
  }

  const melody = [
    392, 0, 494, 587, 0, 494, 392, 0,
    330, 392, 494, 0, 587, 494, 392, 0,
    440, 0, 554, 659, 0, 554, 440, 0,
    349, 440, 554, 0, 659, 554, 440, 0
  ];

  const bass = [
    98, 98, 147, 147, 82, 82, 123, 123,
    110, 110, 165, 165, 87, 87, 131, 131
  ];

  function musicTick() {
    if (!audioContext || !musicEnabled) return;

    const melodyFrequency = melody[musicStep % melody.length];
    const bassFrequency = bass[musicStep % bass.length];

    if (melodyFrequency) {
      note(melodyFrequency, beat * 0.65, "square", 0.055, musicGain);
    }

    if (musicStep % 2 === 0) {
      note(bassFrequency, beat * 0.85, "triangle", 0.08, musicGain);
    }

    musicStep++;
  }

  function startMusic() {
    initializeAudio();

    if (!audioContext || musicTimer) return;

    musicEnabled = true;
    musicStep = 0;

    if (musicGain) {
      musicGain.gain.setTargetAtTime(
        0.18,
        audioContext.currentTime,
        0.2
      );
    }

    musicTick();
    musicTimer = setInterval(musicTick, beat * 500);
  }

  function stopMusic() {
    musicEnabled = false;

    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function toggleMusic() {
    if (musicEnabled) {
      stopMusic();
    } else {
      startMusic();
    }

    return musicEnabled;
  }

  function toggleSFX() {
    sfxEnabled = !sfxEnabled;
    return sfxEnabled;
  }

  function toggle() {
    return toggleMusic();
  }

  function resume() {
    initializeAudio();

    if (audioContext && audioContext.state === "suspended") {
      audioContext.resume();
    }
  }

  // Browsers require a user interaction before playing audio.
  document.addEventListener("pointerdown", resume, { once: true });
  document.addEventListener("keydown", resume, { once: true });

  window.RetroAudio = {
    play,
    startMusic,
    stopMusic,
    toggleMusic,
    toggleSFX,
    toggle,
    resume
  };

})();
```
