/**
 * Device Tier & WebGL Capability Detection
 * Respects prefers-reduced-motion and clamps DPR for smooth 60fps.
 */

export function detectQuality() {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const memory = typeof navigator !== 'undefined' ? navigator.deviceMemory || 4 : 4;

  let hasWebGL = false;
  if (typeof document !== 'undefined') {
    try {
      const testCanvas = document.createElement('canvas');
      hasWebGL = !!(
        window.WebGLRenderingContext &&
        (testCanvas.getContext('webgl2') || testCanvas.getContext('webgl'))
      );
    } catch (_) {
      hasWebGL = false;
    }
  }

  let tier = 'high';
  if (prefersReducedMotion || !hasWebGL) {
    tier = 'fallback';
  } else if (isMobile || cores <= 4 || memory <= 2) {
    tier = 'low';
  }

  return {
    tier,
    hasWebGL,
    prefersReducedMotion,
    isMobile,
    dpr: Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2),
    heroPoints: isMobile ? 700 : 1850,
    connectionSample: isMobile ? 110 : 240,
  };
}
