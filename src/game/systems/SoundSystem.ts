import Phaser from 'phaser';

interface ToneOptions {
  readonly frequency: number;
  /** Frequency at the end of the tone (pitch slide). Defaults to `frequency`. */
  readonly endFrequency?: number;
  readonly duration: number;
  readonly volume: number;
  readonly type?: OscillatorType;
  /** Delay before the tone starts, in seconds. */
  readonly delay?: number;
}

/**
 * Sound effects synthesised with the Web Audio API, so the game needs no audio files.
 * Tones are routed through Phaser's sound manager, which means `sound.mute` and
 * `sound.volume` apply to them, and Phaser takes care of unlocking audio on mobile.
 */
export class SoundSystem {
  constructor(private readonly sound: Phaser.Sound.BaseSoundManager) {}

  playDrop(): void {
    this.tone({ frequency: 420, endFrequency: 220, duration: 0.09, volume: 0.25, type: 'sine' });
  }

  playMerge(level: number): void {
    // Bigger fruits sound lower.
    const base = 880 * Math.pow(0.86, level);
    this.tone({
      frequency: base,
      endFrequency: base * 1.5,
      duration: 0.14,
      volume: 0.3,
      type: 'triangle',
    });
    this.tone({ frequency: base * 2, duration: 0.1, volume: 0.08, type: 'sine', delay: 0.03 });
  }

  playMaxMerge(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((frequency, index) => {
      this.tone({ frequency, duration: 0.18, volume: 0.25, type: 'triangle', delay: index * 0.08 });
    });
  }

  playGameOver(): void {
    const notes = [392, 329.63, 261.63, 196];
    notes.forEach((frequency, index) => {
      this.tone({ frequency, duration: 0.28, volume: 0.25, type: 'square', delay: index * 0.18 });
    });
  }

  /** Short click for UI buttons. */
  playClick(): void {
    this.tone({ frequency: 660, duration: 0.05, volume: 0.15, type: 'sine' });
  }

  private tone(options: ToneOptions): void {
    // Muting is applied by Phaser's master mute node that the tones are connected to.
    if (!(this.sound instanceof Phaser.Sound.WebAudioSoundManager)) {
      return;
    }
    const { context, destination } = this.sound;
    if (context.state !== 'running') {
      // Not unlocked yet (no user gesture so far): skip rather than queue stale sounds.
      return;
    }

    const start = context.currentTime + (options.delay ?? 0);
    const end = start + options.duration;

    const oscillator = context.createOscillator();
    oscillator.type = options.type ?? 'sine';
    oscillator.frequency.setValueAtTime(options.frequency, start);
    if (options.endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(options.endFrequency, end);
    }

    // Quick attack and exponential release avoid clicks.
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(options.volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    oscillator.connect(gain).connect(destination);
    oscillator.start(start);
    oscillator.stop(end + 0.02);
    oscillator.onended = () => {
      gain.disconnect();
    };
  }
}
