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
  function animate() {
    requestAnimationFrame(animate);
    if (isPaused) return;

    const elapsed = clock.getElapsedTime();
    mouse.x += (mouse.tx - mouse.x) * 0.04;
    mouse.y += (mouse.ty - mouse.y) * 0.04;

    neuralField.update(elapsed, scrollState.heroOpacity);
    sparcViz.update(elapsed, scrollState.sparcProgress);

    camera.lookAt(
      scrollState.lookTargetX + mouse.x * 0.45,
      scrollState.lookTargetY - mouse.y * 0.3,
      scrollState.lookTargetZ
    );
    renderer.render(scene, camera);
  }
  animate();
}

// Lazy-load after first paint
const schedule = window.requestIdleCallback || ((cb) => setTimeout(cb, 120));
if (document.readyState === 'complete') {
  schedule(bootThree);
} else {
  window.addEventListener('load', () => schedule(bootThree), { once: true });
}
