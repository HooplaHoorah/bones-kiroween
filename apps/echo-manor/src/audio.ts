export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private isMuted: boolean = false;

  public init(): void {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.7, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    this.sfxGain = this.ctx.createGain();
    // Ducked volume ensuring sound cues never drown out speech
    this.sfxGain.gain.setValueAtTime(0.25, this.ctx.currentTime);
    this.sfxGain.connect(this.masterGain);
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.7, this.ctx.currentTime);
    }
    return this.isMuted;
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public playLeftKeyGlint(): void {
    if (this.isMuted || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    
    // Stereo Panner set hard to the left (-0.9)
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(-0.9, now);
    panner.connect(this.sfxGain);

    // Shimmering metallic frequencies: 1200Hz, 1800Hz, 2400Hz
    const freqs = [1200, 1800, 2400];
    freqs.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.05);

      gain.gain.setValueAtTime(0.08, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8 + idx * 0.05);

      osc.connect(gain);
      gain.connect(panner);

      osc.start(now + idx * 0.05);
      osc.stop(now + 0.9 + idx * 0.05);
    });
  }

  public playKeyPickup(): void {
    if (this.isMuted || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(0, now);
    panner.connect(this.sfxGain);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.25); // A5

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    osc.connect(gain);
    gain.connect(panner);

    osc.start(now);
    osc.stop(now + 0.55);
  }

  public playRightLatchClick(): void {
    if (this.isMuted || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    // Stereo Panner set hard to the right (+0.9)
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(0.9, now);
    panner.connect(this.sfxGain);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(700, now + 0.12);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(panner);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playCollapseCrash(): void {
    if (this.isMuted || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(0, now);
    panner.connect(this.sfxGain);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(35, now + 0.6);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    osc.connect(gain);
    gain.connect(panner);

    osc.start(now);
    osc.stop(now + 0.75);
  }

  public playGateAscend(): void {
    if (this.isMuted || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(0.5, now);
    panner.connect(this.sfxGain);

    const freqs = [330, 440, 554];
    freqs.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);

      gain.gain.setValueAtTime(0.1, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7 + idx * 0.1);

      osc.connect(gain);
      gain.connect(panner);

      osc.start(now + idx * 0.1);
      osc.stop(now + 0.8 + idx * 0.1);
    });
  }

  public playManorVictory(): void {
    if (this.isMuted || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(0, now);
    panner.connect(this.sfxGain);

    // Minor to major resolution chord
    const chord = [261.63, 329.63, 392.0, 523.25];
    chord.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);

      gain.gain.setValueAtTime(0.1, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

      osc.connect(gain);
      gain.connect(panner);

      osc.start(now + idx * 0.08);
      osc.stop(now + 2.0);
    });
  }

  public playDoorEscape(): void {
    if (this.isMuted || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(0, now);
    panner.connect(this.sfxGain);

    // Deep creak and chime
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(140, now);
    osc1.frequency.linearRampToValueAtTime(80, now + 0.6);

    gain1.gain.setValueAtTime(0.1, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    osc1.connect(gain1);
    gain1.connect(panner);

    osc1.start(now);
    osc1.stop(now + 0.75);

    // Escape relief chord
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(440, now + 0.3); // A4
    gain2.gain.setValueAtTime(0.1, now + 0.3);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

    osc2.connect(gain2);
    gain2.connect(panner);

    osc2.start(now + 0.3);
    osc2.stop(now + 1.55);
  }
}
