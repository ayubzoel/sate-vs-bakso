// Tiny synthesized sound effects (WebAudio, no audio files): thwacks, whooshes,
// a gong and a KO bell. Everything is a no-op until the first user gesture
// creates the audio context, and a failure to do so is silent.

export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx || muted) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        muted = true;
        return null;
      }
      ctx = new AC();
    } catch {
      muted = true;
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ac.currentTime + dur);
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(g).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Sound never breaks the game.
    }
  }

  function noise(dur, gain, filterFreq) {
    const ac = ensure();
    if (!ac) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buffer = ac.createBuffer(1, len, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const g = ac.createGain();
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      src.connect(filter).connect(g).connect(ac.destination);
      src.start();
    } catch {
      // Sound never breaks the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    punch() {
      noise(0.08, 0.25, 900);
      tone(140, 0.09, 'sine', 0.3, 60);
    },
    kick() {
      noise(0.1, 0.3, 600);
      tone(100, 0.12, 'sine', 0.35, 45);
    },
    block() {
      tone(620, 0.05, 'square', 0.12, 520);
      noise(0.04, 0.1, 2400);
    },
    jump() {
      noise(0.14, 0.08, 1400);
    },
    special() {
      tone(300, 0.22, 'sawtooth', 0.16, 900);
      noise(0.18, 0.12, 2600);
    },
    ko() {
      tone(520, 0.5, 'sine', 0.3, 520);
      tone(780, 0.5, 'sine', 0.2, 780);
      noise(0.3, 0.3, 500);
    },
    round() {
      tone(392, 0.35, 'triangle', 0.25, 392);
      tone(523, 0.35, 'triangle', 0.2, 523);
    },
  };
}
