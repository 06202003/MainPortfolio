/**
 * Three.js Scene Entry Point (Lazy-loaded after first paint)
 * Coordinates quality detection, renderer, neuralField, sparcViz, and scrollDirector.
 */

import { detectQuality } from './quality.js';
import { createNeuralField } from './neuralField.js';
import { createSparcViz } from './sparcViz.js';
import { createScrollDirector } from './scrollDirector.js';

function bootThree() {
  const canvas = document.getElementById('neural-canvas');
  if (!canvas) return;

  const quality = detectQuality();
  if (quality.tier === 'fallback') {
    canvas.style.display = 'none';
    return;
  }

  import('three')
    .then((THREE) => {
      initScene(THREE, canvas, quality);
    })
    .catch(() => {
      canvas.style.display = 'none';
    });
}

function initScene(THREE, canvas, quality) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(quality.dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x060d16, 0.032);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 16);

  const neuralField = createNeuralField(THREE, quality);
  const sparcViz = createSparcViz(THREE);
  scene.add(neuralField.group);
  scene.add(sparcViz.group);

  // Hide static SVG fallback once 3D S-SPARC visualization is live
  const svgFallback = document.getElementById('sparc-svg-fallback');
  if (svgFallback) {
    svgFallback.style.display = 'none';
  }

  const scrollState = createScrollDirector(camera, neuralField, sparcViz);
  const debugMode = window.location.search.includes('debug3d');
  let debugHud = null;
  if (debugMode) {
    canvas.style.outline = '2px solid #2dd4a0';
    debugHud = document.createElement('div');
    debugHud.id = 'debug3d-hud';
    debugHud.style.cssText = 'position:fixed;top:72px;left:12px;z-index:99999;background:rgba(4,7,10,0.88);border:1px solid #2dd4a0;color:#2dd4a0;font:12px/1.4 monospace;padding:8px 12px;border-radius:8px;pointer-events:none;';
    document.body.appendChild(debugHud);
  }

  // Damped mouse parallax
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!quality.isMobile) {
    window.addEventListener('mousemove', (e) => {
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  // Pause render loop when tab is hidden
  let isPaused = document.hidden;
  document.addEventListener('visibilitychange', () => {
    isPaused = document.hidden;
  });

  // Resize handler
  function onResize() {
    const nextDpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(nextDpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', onResize, { passive: true });

  // Teardown disposal
  window.addEventListener('pagehide', () => {
    neuralField.dispose();
    sparcViz.dispose();
    renderer.dispose();
  });

  const clock = new THREE.Clock();
  let frames = 0;
  let lastFpsTime = performance.now();
  let fps = 60;

  function animate() {
    requestAnimationFrame(animate);
    if (isPaused) return;

    const now = performance.now();
    frames++;
    if (now - lastFpsTime >= 500) {
      fps = Math.round((frames * 1000) / (now - lastFpsTime));
      frames = 0;
      lastFpsTime = now;
    }

    const elapsed = clock.getElapsedTime();
    mouse.x += (mouse.tx - mouse.x) * 0.04;
    mouse.y += (mouse.ty - mouse.y) * 0.04;

    const stageTint = scrollState.sparcProgress > 0.01 && scrollState.sparcProgress < 0.99
      ? '#2dd4a0'
      : (window.scrollY > window.innerHeight * 2.2 ? '#38bdf8' : '#2dd4a0');
    neuralField.update(elapsed, scrollState.heroOpacity, stageTint);
    sparcViz.update(elapsed, scrollState.sparcProgress);

    camera.lookAt(
      scrollState.lookTargetX + mouse.x * 0.45,
      scrollState.lookTargetY - mouse.y * 0.3,
      scrollState.lookTargetZ
    );
    renderer.render(scene, camera);

    if (debugHud) {
      const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
      const scrollPct = Math.round((window.scrollY / maxScroll) * 100);
      const stage = scrollState.sparcProgress > 0.01 && scrollState.sparcProgress < 0.99 ? 'S-SPARC' : (scrollPct < 18 ? 'HERO' : 'CALM');
      debugHud.textContent = `3D:ON | ${fps} FPS | Scroll:${scrollPct}% | Stage:${stage} | Canvas:${canvas.width}x${canvas.height}`;
    }
  }
  animate();
}

// Lazy-load right after first paint
const schedule = window.requestIdleCallback
  ? (cb) => window.requestIdleCallback(cb, { timeout: 250 })
  : (cb) => setTimeout(cb, 40);
if (document.readyState === 'complete') {
  schedule(bootThree);
} else {
  window.addEventListener('load', () => schedule(bootThree), { once: true });
}
