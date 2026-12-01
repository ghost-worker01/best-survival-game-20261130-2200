// Emberfall Vale — tiny synthesized sounds (Web Audio, no audio files).
// Every effect is a short oscillator blip, so the game ships no assets at all.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        context = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') void context.resume();
    return context;
  }

  function blip(frequency, duration, type, volume, slideTo) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audio.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + duration);
    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  }

  return {
    /** Unlock audio on the first user gesture (browsers require one). */
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    chop() { blip(190, 0.09, 'triangle', 0.16, 90); },
    pickup() { blip(660, 0.12, 'sine', 0.14, 990); },
    build() { blip(240, 0.22, 'triangle', 0.18, 420); blip(480, 0.18, 'sine', 0.1, 720); },
    hurt() { blip(140, 0.25, 'sawtooth', 0.16, 60); },
    wolfDown() { blip(320, 0.3, 'square', 0.1, 90); },
    eat() { blip(520, 0.1, 'sine', 0.12, 780); },
    dawn() { blip(392, 0.4, 'sine', 0.1, 587); blip(587, 0.4, 'sine', 0.08, 784); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.35, 'sine', 0.12), i * 140)); },
    over() { [330, 262, 196].forEach((f, i) => setTimeout(() => blip(f, 0.4, 'triangle', 0.12), i * 180)); },
  };
}
