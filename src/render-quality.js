// Change quality only after sustained frame pressure so camera movement stays steady.
export function createRenderQuality(renderer, composer) {
  let elapsed = 0, frames = 0, fastWindows = 0;
  let scale = 1;
  function resize() {
    const pixelBudget = Math.sqrt(3000000 / (innerWidth * innerHeight));
    const ratio = Math.min(devicePixelRatio, 1.75, pixelBudget) * scale;
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight);
    composer.setPixelRatio(ratio);
    composer.setSize(innerWidth, innerHeight);
  }
  function sample(seconds) {
    if (seconds > 0.2 || seconds <= 0 || document.hidden) return;
    elapsed += seconds;
    frames++;
    if (elapsed < 2) return;
    const average = elapsed / frames;
    elapsed = frames = 0;
    fastWindows = average < 0.018 ? fastWindows + 1 : 0;
    const next = average > 0.028 ? Math.max(0.65, scale - 0.15)
      : fastWindows >= 3 ? Math.min(1, scale + 0.1) : scale;
    if (next !== scale) {
      scale = next;
      fastWindows = 0;
      resize();
    }
  }
  return { resize, sample, get contactShadows() { return innerWidth > 700 && scale > 0.7; } };
}
