export class AudioEngine {
  private ctx: AudioContext;

  constructor() {
    const AudioCtx = window.AudioContext || (window as never as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();
  }

  resume(): void {
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playEat(combo: number, pitch?: number): void {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.connect(g);
    g.connect(this.ctx.destination);
    o.type = 'square';
    const base = pitch || 300;
    const t = this.ctx.currentTime;
    o.frequency.setValueAtTime(base + combo * 60, t);
    o.frequency.exponentialRampToValueAtTime(base + 500 + combo * 80, t + 0.08);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.start();
    o.stop(t + 0.2);
  }

  playDeath(): void {
    const t = this.ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.connect(g);
      g.connect(this.ctx.destination);
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(400 - i * 60, t + i * 0.08);
      o.frequency.exponentialRampToValueAtTime(50, t + i * 0.08 + 0.15);
      g.gain.setValueAtTime(0.1, t + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.2);
      o.start(t + i * 0.08);
      o.stop(t + i * 0.08 + 0.2);
    }
  }

  playWin(): void {
    const t = this.ctx.currentTime;
    [523, 659, 784, 1047].forEach((f, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.connect(g);
      g.connect(this.ctx.destination);
      o.type = 'square';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.1, t + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.2);
      o.start(t + i * 0.12);
      o.stop(t + i * 0.12 + 0.2);
    });
  }

  playStart(): void {
    const t = this.ctx.currentTime;
    [440, 550, 660, 880].forEach((f, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.connect(g);
      g.connect(this.ctx.destination);
      o.type = 'square';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.1, t + i * 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.15);
      o.start(t + i * 0.1);
      o.stop(t + i * 0.1 + 0.15);
    });
  }

  playPowerUp(): void {
    const t = this.ctx.currentTime;
    [600, 750, 900, 1200].forEach((f, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.connect(g);
      g.connect(this.ctx.destination);
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.08, t + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.12);
      o.start(t + i * 0.06);
      o.stop(t + i * 0.06 + 0.12);
    });
  }

  playToggle(): void {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.connect(g);
    g.connect(this.ctx.destination);
    o.type = 'square';
    o.frequency.value = 800;
    const t = this.ctx.currentTime;
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.start();
    o.stop(t + 0.06);
  }

  playNav(): void {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.connect(g);
    g.connect(this.ctx.destination);
    o.type = 'sine';
    o.frequency.value = 500;
    const t = this.ctx.currentTime;
    g.gain.setValueAtTime(0.04, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    o.start();
    o.stop(t + 0.04);
  }
}
