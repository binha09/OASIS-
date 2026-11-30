// Motor de áudio procedural estilo Tron / Synthwave + Ambiente Natural Mundo 357

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.droneGain = null;
    this.windGain = null;
    this.isInitialized = false;
    this.isMuted = false;
    this.currentWorld = 'grid';
  }

  init() {
    if (this.isInitialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : 0.42;
    this.masterGain.connect(this.ctx.destination);

    // Pad synth grave ambiente (The Grid)
    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 340;
    padFilter.Q.value = 2.5;

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = this.currentWorld === 'grid' ? 0.14 : 0.0;
    padFilter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);

    const baseFreqs = [55, 82.41, 110];
    baseFreqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 6;
      const g = this.ctx.createGain();
      g.gain.value = idx === 0 ? 0.35 : 0.25;
      osc.connect(g);
      g.connect(padFilter);
      osc.start();
    });

    // Brisa natural de floresta (Mundo 357)
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 420;
    windFilter.Q.value = 1.4;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = this.currentWorld === 'world357' ? 0.09 : 0.0;

    noiseSrc.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    noiseSrc.start();

    // Motor contínuo (Light Cycle / Light Runner)
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'bandpass';
    this.engineFilter.frequency.value = 180;
    this.engineFilter.Q.value = 3.0;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 72;

    this.engineSubOsc = this.ctx.createOscillator();
    this.engineSubOsc.type = 'sine';
    this.engineSubOsc.frequency.value = 36;

    this.engineOsc.connect(this.engineFilter);
    this.engineSubOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOsc.start();
    this.engineSubOsc.start();

    this.isInitialized = true;
  }

  setWorldAmbience(worldName) {
    this.currentWorld = worldName;
    if (!this.isInitialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const isGridOrArena = worldName === 'grid' || worldName === 'arena';
    const droneLevel = worldName === 'arena' ? 0.18 : worldName === 'grid' ? 0.14 : 0.0;
    this.droneGain.gain.setTargetAtTime(isGridOrArena ? droneLevel : 0.0, now, 0.4);
    this.windGain.gain.setTargetAtTime(worldName === 'world357' ? 0.1 : worldName === 'city' ? 0.055 : 0.0, now, 0.4);
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.isMuted ? 0 : 0.42,
        this.ctx.currentTime,
        0.05
      );
    }
    return this.isMuted;
  }

  updateEngine(speedRatio, isBoosting, vehicleMode) {
    if (!this.isInitialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (vehicleMode === 'avatar' || !vehicleMode) {
      this.engineGain.gain.setTargetAtTime(0.0, now, 0.08);
      return;
    }

    const isCar = vehicleMode === 'car';
    const clamped = Math.max(0, Math.min(1.4, speedRatio));
    const baseF = isCar ? 48 : 68;
    const targetFreq = baseF + clamped * (isCar ? 120 : 165) + (isBoosting ? 45 : 0);
    const targetFilter = (isCar ? 170 : 220) + clamped * 900 + (isBoosting ? 550 : 0);
    const targetGain = 0.055 + clamped * 0.14 + (isBoosting ? 0.075 : 0);

    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
    this.engineSubOsc.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(targetFilter, now, 0.06);
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.06);
  }

  _playTone(freqStart, freqEnd, duration, type = 'sine', volume = 0.25) {
    if (!this.isInitialized || !this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playDiscThrow() {
    this._playTone(920, 260, 0.22, 'sawtooth', 0.2);
    this._playTone(1400, 520, 0.16, 'triangle', 0.14);
  }

  playDiscHit() {
    this._playTone(220, 75, 0.24, 'square', 0.28);
    this._playTone(1100, 1650, 0.14, 'sine', 0.18);
  }

  playCheckpoint() {
    this._playTone(523.25, 783.99, 0.18, 'triangle', 0.22);
    setTimeout(() => this._playTone(783.99, 1046.5, 0.22, 'sine', 0.2), 70);
  }

  playHackTick() {
    this._playTone(660, 880, 0.08, 'sine', 0.12);
  }

  playScannerPulse() {
    this._playTone(180, 960, 0.65, 'sine', 0.24);
    setTimeout(() => this._playTone(440, 220, 0.45, 'triangle', 0.15), 180);
  }

  playModeSwitch() {
    this._playTone(300, 740, 0.18, 'sawtooth', 0.16);
  }

  playPortalWarp() {
    this._playTone(140, 880, 0.75, 'sawtooth', 0.22);
    setTimeout(() => this._playTone(880, 220, 0.65, 'sine', 0.24), 160);
  }

  playDiscRicochet() {
    this._playTone(1350, 720, 0.12, 'triangle', 0.18);
  }

  playDiscClash() {
    this._playTone(1800, 320, 0.25, 'sawtooth', 0.26);
    this._playTone(180, 60, 0.28, 'square', 0.25);
  }

  playTileShatter() {
    this._playTone(1600, 420, 0.22, 'square', 0.18);
    setTimeout(() => this._playTone(1100, 240, 0.2, 'triangle', 0.15), 55);
  }

  playDamageHit() {
    this._playTone(160, 45, 0.32, 'sawtooth', 0.32);
  }

  playCrowdCheer() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => {
      setTimeout(() => this._playTone(n, n * 1.02, 0.55, 'triangle', 0.22), i * 80);
    });
  }

  playKeyUnlocked() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      setTimeout(() => this._playTone(n, n * 1.02, 0.35, 'triangle', 0.24), i * 95);
    });
  }

  playMissionComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => this._playTone(n, n, 0.3, 'sine', 0.22), i * 85);
    });
  }
}
