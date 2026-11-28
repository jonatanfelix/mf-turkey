// All sound is generated with WebAudio oscillators and noise: no files, no network, no samples.
// The context is created on the first real key press or tap (browser autoplay rules), and every
// cue is a short envelope on a gain node so nothing rings after the action it belongs to.
export function createAudio() {
  let context = null;
  let master = null;
  let noiseBuffer = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      try {
        context = new Ctor();
        master = context.createGain();
        master.gain.value = 0.3;
        master.connect(context.destination);
      } catch {
        context = null;
        return null;
      }
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function unlock() {
    ensure();
  }
  window.addEventListener('keydown', unlock);
  window.addEventListener('pointerdown', unlock);

  function tone(from, to, duration, type, volume, delay = 0) {
    const audio = ensure();
    if (audio === null || muted) return;
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, from), start);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  function noise(duration, volume, cutoff, delay = 0) {
    const audio = ensure();
    if (audio === null || muted) return;
    if (noiseBuffer === null) {
      noiseBuffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.4), audio.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let last = 0;
      for (let index = 0; index < data.length; index += 1) {
        last = last * 0.6 + (Math.random() * 2 - 1) * 0.4;
        data[index] = last;
      }
    }
    const start = audio.currentTime + delay;
    const source = audio.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = audio.createBiquadFilter();
    filter.type = cutoff > 900 ? 'highpass' : 'lowpass';
    filter.frequency.value = cutoff;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  return {
    muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master !== null) master.gain.value = muted ? 0 : 0.3;
      return muted;
    },
    start() {
      tone(392, 523, 0.09, 'triangle', 0.16);
      tone(523, 784, 0.12, 'triangle', 0.16, 0.1);
    },
    jump() {
      tone(430, 760, 0.13, 'square', 0.1);
    },
    land() {
      tone(170, 92, 0.08, 'sine', 0.14);
      noise(0.06, 0.05, 700);
    },
    hit() {
      tone(210, 70, 0.3, 'sawtooth', 0.16);
      noise(0.18, 0.14, 900);
    },
    dodge() {
      tone(760, 980, 0.06, 'triangle', 0.05);
    },
    gobble() {
      tone(300, 220, 0.07, 'square', 0.08);
      tone(360, 250, 0.09, 'square', 0.07, 0.08);
    },
    spotted() {
      tone(190, 150, 0.16, 'sawtooth', 0.12);
      tone(240, 180, 0.2, 'sawtooth', 0.1, 0.14);
    },
    knifeWarn() {
      tone(1500, 1900, 0.1, 'triangle', 0.07);
    },
    throwKnife() {
      noise(0.26, 0.12, 1600);
      tone(900, 500, 0.16, 'sawtooth', 0.05);
    },
    stageClear() {
      [523, 659, 784, 1046].forEach((freq, index) => tone(freq, freq, 0.13, 'triangle', 0.12, index * 0.08));
    },
    win() {
      [523, 659, 784, 1046, 1318].forEach((freq, index) => tone(freq, freq, 0.16, 'triangle', 0.13, index * 0.1));
      tone(1046, 1046, 0.5, 'sine', 0.08, 0.6);
    },
    caught() {
      [392, 330, 262, 196].forEach((freq, index) => tone(freq, freq * 0.9, 0.2, 'sawtooth', 0.12, index * 0.16));
      noise(0.4, 0.1, 500, 0.1);
    },
    select() {
      tone(523, 523, 0.07, 'square', 0.08);
    },
  };
}
