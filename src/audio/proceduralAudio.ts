import * as THREE from 'three';
import { WeatherType } from '../types/terrarium';

/**
 * Procedural Web Audio API sound synthesizer for EcoSphere.
 * Generates rich natural ambience, weather sounds, and interactive SFX with zero external assets.
 */
export class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private isInitialized = false;
  private isMuted = false;
  private masterGain: GainNode | null = null;

  // Ambient sound nodes
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  private streamGain: GainNode | null = null;
  private streamFilter: BiquadFilterNode | null = null;

  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;

  private cricketGain: GainNode | null = null;

  // Three.js Positional Audio integration
  private threeListener: THREE.AudioListener | null = null;
  private waterfallAudio: THREE.PositionalAudio | null = null;
  private treeAudio: THREE.PositionalAudio | null = null;

  // Periodic generators
  private birdTimer: number | null = null;
  private rainDropTimer: number | null = null;
  private cricketTimer: number | null = null;

  // State cache
  private currentWeather: WeatherType = 'clear';
  private currentHour = 12;

  constructor() {
    // Lazy initialize on first interaction to comply with browser autoplay policies
  }

  public init(threeCamera?: THREE.Camera): void {
    if (this.isInitialized) return;

    try {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtxClass();

      // Master Gain
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.5, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Setup continuous background ambience
      this.setupWindGenerator();
      this.setupStreamGenerator();
      this.setupRainGenerator();
      this.setupCricketGenerator();

      // Setup Three.js audio listener if provided
      if (threeCamera) {
        this.threeListener = new THREE.AudioListener();
        threeCamera.add(this.threeListener);
      }

      this.isInitialized = true;
      this.startIntervals();
    } catch (e) {
      console.warn('Web Audio API not supported or blocked:', e);
    }
  }

  public resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      const target = muted ? 0 : 0.5;
      this.masterGain.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.1);
    }
  }

  public setVolume(volume: number): void {
    if (this.masterGain && this.ctx && !this.isMuted) {
      const safeVol = Math.max(0, Math.min(1, volume));
      this.masterGain.gain.linearRampToValueAtTime(safeVol, this.ctx.currentTime + 0.05);
    }
  }

  /**
   * Updates audio layers based on time of day and weather condition
   */
  public updateEnvironment(hour: number, weather: WeatherType, windSpeed: number = 3): void {
    this.currentHour = hour;
    this.currentWeather = weather;

    if (!this.ctx || !this.isInitialized) return;
    const now = this.ctx.currentTime;

    const isDay = hour >= 5.5 && hour <= 19.5;
    const isNight = !isDay;

    // 1. Wind ambience
    if (this.windGain && this.windFilter) {
      const baseWindGain = Math.min(0.25, 0.04 + (windSpeed / 20) * 0.15);
      const targetGain = weather === 'thunderstorm' ? baseWindGain * 2.2 : baseWindGain;
      this.windGain.gain.linearRampToValueAtTime(targetGain, now + 0.5);

      const filterFreq = 300 + Math.min(windSpeed * 80, 1200);
      this.windFilter.frequency.linearRampToValueAtTime(filterFreq, now + 0.5);
    }

    // 2. Stream ambience (always softly present on the island)
    if (this.streamGain) {
      this.streamGain.gain.linearRampToValueAtTime(0.08, now + 0.5);
    }

    // 3. Rain sound
    if (this.rainGain) {
      let rainVol = 0;
      if (weather === 'rain') rainVol = 0.22;
      else if (weather === 'thunderstorm') rainVol = 0.35;
      else if (weather === 'mist') rainVol = 0.03;

      this.rainGain.gain.linearRampToValueAtTime(rainVol, now + 0.8);
    }

    // 4. Night Crickets
    if (this.cricketGain) {
      let cricketVol = 0;
      if (isNight && weather !== 'thunderstorm' && weather !== 'snow') {
        cricketVol = 0.07;
      }
      this.cricketGain.gain.linearRampToValueAtTime(cricketVol, now + 1.0);
    }
  }

  // --- Sound generators ---

  private setupWindGenerator(): void {
    if (!this.ctx || !this.masterGain) return;

    // Generate pink noise buffer
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
      b6 = white * 0.115926;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 450;
    this.windFilter.Q.value = 1.2;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.05;

    noiseSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);

    noiseSource.start();
  }

  private setupStreamGenerator(): void {
    if (!this.ctx || !this.masterGain) return;

    // White/pink noise through resonant bandpass to simulate gentle babbling water
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.15;
    }

    const streamSource = this.ctx.createBufferSource();
    streamSource.buffer = buffer;
    streamSource.loop = true;

    this.streamFilter = this.ctx.createBiquadFilter();
    this.streamFilter.type = 'bandpass';
    this.streamFilter.frequency.value = 950;
    this.streamFilter.Q.value = 2.5;

    this.streamGain = this.ctx.createGain();
    this.streamGain.gain.value = 0.06;

    // Subtle LFO to make water bubble dynamically
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 1.8;
    lfoGain.gain.value = 200;
    lfo.connect(lfoGain);
    lfoGain.connect(this.streamFilter.frequency);
    lfo.start();

    streamSource.connect(this.streamFilter);
    this.streamFilter.connect(this.streamGain);
    this.streamGain.connect(this.masterGain);

    streamSource.start();
  }

  private setupRainGenerator(): void {
    if (!this.ctx || !this.masterGain) return;

    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.2;
    }

    const rainSource = this.ctx.createBufferSource();
    rainSource.buffer = buffer;
    rainSource.loop = true;

    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'lowpass';
    this.rainFilter.frequency.value = 1800;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0; // Starts silent until rain weather

    rainSource.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);

    rainSource.start();
  }

  private setupCricketGenerator(): void {
    if (!this.ctx || !this.masterGain) return;

    this.cricketGain = this.ctx.createGain();
    this.cricketGain.gain.value = 0;
    this.cricketGain.connect(this.masterGain);
  }

  private startIntervals(): void {
    // 1. Bird chirps (daytime only)
    const scheduleNextBird = () => {
      const isDay = this.currentHour >= 5.5 && this.currentHour <= 19.5;
      const isStorm = this.currentWeather === 'thunderstorm';
      if (isDay && !isStorm && !this.isMuted) {
        this.playProceduralBirdChirp();
      }
      const nextDelay = 3000 + Math.random() * 6000;
      this.birdTimer = window.setTimeout(scheduleNextBird, nextDelay);
    };
    scheduleNextBird();

    // 2. Individual rain drops (when raining)
    const scheduleRainDrops = () => {
      if ((this.currentWeather === 'rain' || this.currentWeather === 'thunderstorm') && !this.isMuted) {
        this.playRainDropSfx();
      }
      const delay = 80 + Math.random() * 150;
      this.rainDropTimer = window.setTimeout(scheduleRainDrops, delay);
    };
    scheduleRainDrops();

    // 3. Night cricket chirps
    const scheduleCricket = () => {
      const isNight = this.currentHour < 5.5 || this.currentHour > 19.5;
      if (isNight && this.currentWeather !== 'thunderstorm' && !this.isMuted) {
        this.playCricketPulse();
      }
      const delay = 1200 + Math.random() * 2500;
      this.cricketTimer = window.setTimeout(scheduleCricket, delay);
    };
    scheduleCricket();
  }

  /**
   * Procedural songbird chirp: FM modulated sweet melodic tones
   */
  public playProceduralBirdChirp(): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const baseFreq = 2200 + Math.random() * 1400;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.9, now + 0.16);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.25);

    // Occasional double chirp
    if (Math.random() > 0.4) {
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      const t2 = now + 0.14;

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(baseFreq * 1.25, t2);
      osc2.frequency.exponentialRampToValueAtTime(baseFreq * 1.6, t2 + 0.07);

      gain2.gain.setValueAtTime(0, t2);
      gain2.gain.linearRampToValueAtTime(0.07, t2 + 0.02);
      gain2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.18);

      osc2.connect(gain2);
      gain2.connect(this.masterGain);

      osc2.start(t2);
      osc2.stop(t2 + 0.2);
    }
  }

  private playRainDropSfx(): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const freq = 1200 + Math.random() * 1600;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.4, now + 0.03);

    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  private playCricketPulse(): void {
    if (!this.ctx || !this.cricketGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(4500 + Math.random() * 300, now);

    // Fast rhythmic pulse
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.02);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.05);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.cricketGain);

    osc.start(now);
    osc.stop(now + 0.16);
  }

  /**
   * Thunderclap effect with sub-bass resonance and decaying rumble
   */
  public playThunder(): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Low rumble oscillator
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 1.8);

    oscGain.gain.setValueAtTime(0.2, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 2.4);

    // Noise crackle
    const bufferSize = this.ctx.sampleRate * 2.5;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + 2.0);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.28, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 2.5);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 2.5);
    noise.start(now);
    noise.stop(now + 2.6);
  }

  /**
   * Tree sway / rustle sound on click
   */
  public playTreeRustle(): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const bufferSize = Math.floor(this.ctx.sampleRate * 0.7);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.3;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(800, now + 0.6);
    filter.Q.value = 3.0;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    source.start(now);
    source.stop(now + 0.7);
  }

  /**
   * Water plant SFX: sparkling splash and droplet chimes
   */
  public playWateringSfx(): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Splash sound (filtered noise)
    const splashBuffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.5), this.ctx.sampleRate);
    const sData = splashBuffer.getChannelData(0);
    for (let i = 0; i < sData.length; i++) {
      sData[i] = (Math.random() * 2 - 1) * 0.2;
    }
    const splashSource = this.ctx.createBufferSource();
    splashSource.buffer = splashBuffer;

    const splashFilter = this.ctx.createBiquadFilter();
    splashFilter.type = 'bandpass';
    splashFilter.frequency.setValueAtTime(1600, now);
    splashFilter.frequency.exponentialRampToValueAtTime(600, now + 0.4);

    const splashGain = this.ctx.createGain();
    splashGain.gain.setValueAtTime(0.15, now);
    splashGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    splashSource.connect(splashFilter);
    splashFilter.connect(splashGain);
    splashGain.connect(this.masterGain);
    splashSource.start(now);

    // Magical crystal chimes
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98]; // D5, F#5, A5, D6, F#6
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.07;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);

      osc.connect(g);
      g.connect(this.masterGain!);

      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  /**
   * Revival flourishing arpeggio chord when reviving plant from withered/dead
   */
  public playRevivalSfx(): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const chord = [392.00, 493.88, 587.33, 783.99, 987.77, 1174.66]; // G4, B4, D5, G5, B5, D6
    chord.forEach((freq, i) => {
      const t = now + i * 0.09;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);

      osc.connect(g);
      g.connect(this.masterGain!);

      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  public dispose(): void {
    if (this.birdTimer) clearTimeout(this.birdTimer);
    if (this.rainDropTimer) clearTimeout(this.rainDropTimer);
    if (this.cricketTimer) clearTimeout(this.cricketTimer);

    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close();
    }
  }
}

export const proceduralAudio = new ProceduralAudioEngine();
