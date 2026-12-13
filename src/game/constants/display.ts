/** Base (design) resolution. All game coordinates use these units. */
export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 800;

const MAX_RENDER_SCALE = 3;

/**
 * Phaser has no "resolution" setting, so a 480×800 canvas would look blurry when stretched
 * over a high-DPI phone screen. Instead the canvas is created RENDER_SCALE times larger and
 * every camera is zoomed by the same factor: game code keeps working in 480×800 units while
 * the image is rendered at the real screen density.
 */
function computeRenderScale(): number {
  if (typeof window === 'undefined') {
    return 1;
  }
  const fit = Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT);
  const needed = fit * window.devicePixelRatio;
  // Half steps keep the canvas size an integer (480 and 800 are both even).
  const rounded = Math.ceil(needed * 2) / 2;
  return Math.min(MAX_RENDER_SCALE, Math.max(1, rounded));
}

export const RENDER_SCALE = computeRenderScale();
