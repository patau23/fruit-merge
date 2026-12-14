import type Phaser from 'phaser';

/**
 * Stops all game audio as soon as the page is hidden or closed, and brings it back when the
 * page is shown again.
 *
 * Phaser only silences audio on window `blur`, which mobile browsers often do not fire when
 * the tab is switched, the app is backgrounded or the page is closed. Worse, while it thinks
 * the window is focused, its sound manager resumes the audio context on every frame. So the
 * page being hidden is reported to the sound manager as a lost focus: it then suspends the
 * context and stops resuming it until the page is visible again.
 */
/**
 * The focus handling every Phaser sound manager has. The typings mark it protected (they only
 * expose it on NoAudioSoundManager), so it is described here.
 */
interface FocusAwareSoundManager {
  readonly gameLostFocus: boolean;
  onGameBlur(): void;
  onGameFocus(): void;
}

export function silenceWhenHidden(game: Phaser.Game): void {
  let silencedByUs = false;
  const sound = (): FocusAwareSoundManager => game.sound as unknown as FocusAwareSoundManager;

  const silence = (): void => {
    if (!sound().gameLostFocus) {
      silencedByUs = true;
      sound().onGameBlur();
    }
  };

  const restore = (): void => {
    if (silencedByUs) {
      silencedByUs = false;
      sound().onGameFocus();
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      silence();
    } else {
      restore();
    }
  });
  window.addEventListener('pagehide', silence);
  // A page restored from the back/forward cache is shown without a visibility change.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      restore();
    }
  });
}
