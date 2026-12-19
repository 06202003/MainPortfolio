/**
 * S-SPARC Interactive 3D Architecture & Telemetry Simulator (Three.js 0.160.0 + OrbitControls)
 * Models the real S-SPARC pipeline: Query -> FAISS Semantic Gate -> 83.94% KB Reuse vs 16.06% LLM + Write-Back.
 */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';

function createGlowTexture(innerColor, outerColor) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.45, outerColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const SAMPLE_EVENTS = [
  { hit: true, sim: '0.94', label: 'Recursion base case → KB Reuse (0 LLM tokens)' },
  { hit: true, sim: '0.91', label: 'NullPointerException → KB Reuse (0 LLM tokens)' },
  { hit: true, sim: '0.89', label: 'Binary search bounds → KB Reuse (0 LLM tokens)' },
  { hit: false, sim: '0.61', label: 'Novel graph DP → LLM Inference + KB Write-Back' },
  { hit: true, sim: '0.93', label: 'SQL JOIN duplicate → KB Reuse (0 LLM tokens)' },
  { hit: true, sim: '0.88', label: 'Array index guard → KB Reuse (0 LLM tokens)' },
];

function initSparc3D() {
  const canvas = document.getElementById('sparc-3d-canvas');
  const container = document.getElementById('sparc-tab-3d');
  if (!canvas || !container) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const statusEl = document.getElementById('sparc-sim-status');
  const simBtn = document.getElementById('sparc-sim-btn');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    container.innerHTML = '<div class="p-4 text-center small text-muted">3D WebGL preview unavailable on this device. Switch to Token Chart or AIREA Video above.</div>';
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 100);
  camera.position.set(0, 0.75, 8.1);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 4.6;
  controls.maxDistance = 11.5;
  controls.autoRotate = !prefersReducedMotion;
  controls.autoRotateSpeed = 0.55;

  function resize() {
    const w = container.clientWidth || 520;
    const h = 270;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Soft Studio Lighting
  scene.add(new THREE.AmbientLight(0xd1fae5, 0.85));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
  keyLight.position.set(3, 5, 5);
  scene.add(keyLight);

  const kbLight = new THREE.PointLight(0x2dd4a0, 3.6, 16);
  kbLight.position.set(-2.2, 0.9, 2.4);
  scene.add(kbLight);

  const llmLight = new THREE.PointLight(0xfbbf24, 3.0, 14);
  llmLight.position.set(2.4, -0.2, 2.2);
  scene.add(llmLight);

  const root = new THREE.Group();
  scene.add(root);

  const greenGlowTex = createGlowTexture('rgba(110, 231, 183, 0.85)', 'rgba(16, 185, 129, 0.22)');
  const amberGlowTex = createGlowTexture('rgba(253, 224, 71, 0.8)', 'rgba(245, 158, 11, 0.2)');
  const cyanGlowTex = createGlowTexture('rgba(125, 211, 252, 0.85)', 'rgba(56, 189, 248, 0.2)');

  // 1. Knowledge Base Cluster (Left - Smooth Emerald Sphere, 83.94% Reuse)
  const kbPos = new THREE.Vector3(-2.15, 0.55, 0);
  const kbGroup = new THREE.Group();
  kbGroup.position.copy(kbPos);
  root.add(kbGroup);

  const kbCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.64, 48, 48),
    new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.15,
      clearcoat: 0.85,
      clearcoatRoughness: 0.15,
    })
  );
  kbGroup.add(kbCore);

  const kbHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: greenGlowTex, transparent: true, opacity: 0.75, depthWrite: false }));
  kbHalo.scale.set(2.7, 2.7, 1);
  kbGroup.add(kbHalo);

  const kbRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.08, 0.018, 24, 96),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.45 })
  );
  kbRing1.rotation.set(Math.PI * 0.38, 0.2, 0);
  kbGroup.add(kbRing1);

  const kbRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.28, 0.012, 24, 96),
    new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.26 })
  );
  kbRing2.rotation.set(-Math.PI * 0.28, 0.5, 0);
  kbGroup.add(kbRing2);

  const kbNodeGeo = new THREE.SphereGeometry(0.052, 16, 16);
  const kbNodeMat = new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x34d399, emissiveIntensity: 0.5, roughness: 0.2 });
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(kbNodeGeo, kbNodeMat);
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 36);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const r = 1.0 + (i % 3) * 0.22;
    m.position.set(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
    kbGroup.add(m);
  }

  // 2. LLM Inference Cluster (Right - Smooth Amber Sphere, 16.06% External Calls)
  const llmPos = new THREE.Vector3(2.3, 0.0, -0.15);
  const llmGroup = new THREE.Group();
  llmGroup.position.copy(llmPos);
  root.add(llmGroup);

  const llmCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 48, 48),
    new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.2,
      clearcoat: 0.8,
      clearcoatRoughness: 0.15,
    })
  );
  llmGroup.add(llmCore);

  const llmHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: amberGlowTex, transparent: true, opacity: 0.72, depthWrite: false }));
  llmHalo.scale.set(2.05, 2.05, 1);
  llmGroup.add(llmHalo);

  const llmRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.014, 24, 96),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.38 })
  );
  llmRing.rotation.set(Math.PI * 0.32, -0.35, 0);
  llmGroup.add(llmRing);

  const llmNodeGeo = new THREE.SphereGeometry(0.044, 16, 16);
  const llmNodeMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xfbbf24, emissiveIntensity: 0.45 });
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(llmNodeGeo, llmNodeMat);
    const a = (i / 7) * Math.PI * 2;
    m.position.set(Math.cos(a) * 0.84, Math.sin(a * 2) * 0.26, Math.sin(a) * 0.84);
    llmGroup.add(m);
  }

  // 3. FAISS Semantic Gate (Center-Bottom) & Query Ingress Orb
  const gatePos = new THREE.Vector3(0.05, -0.62, 0.32);
  const gateGroup = new THREE.Group();
  gateGroup.position.copy(gatePos);
  root.add(gateGroup);

  const gateOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 32, 32),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.55, roughness: 0.15, clearcoat: 0.9 })
  );
  gateGroup.add(gateOrb);

  const gateRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.016, 20, 64),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 })
  );
  gateRing.rotation.x = Math.PI * 0.45;
  gateGroup.add(gateRing);

  const gateHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: cyanGlowTex, transparent: true, opacity: 0.65, depthWrite: false }));
  gateHalo.scale.set(1.15, 1.15, 1);
  gateGroup.add(gateHalo);

  const ingressPos = new THREE.Vector3(0.05, -1.65, 0.65);

  // 4. Smooth Curved Pipelines: Ingress -> FAISS Gate -> KB (83.94%) / LLM (16.06%) + Write-Back
  const ingressCurve = new THREE.QuadraticBezierCurve3(ingressPos, new THREE.Vector3(0.05, -1.15, 0.55), gatePos);
  const greenCurve = new THREE.QuadraticBezierCurve3(gatePos, new THREE.Vector3(-1.25, -0.35, 0.72), kbPos);
  const greenCurve2 = new THREE.QuadraticBezierCurve3(gatePos, new THREE.Vector3(-0.85, 0.35, -0.25), kbPos);
  const amberCurve = new THREE.QuadraticBezierCurve3(gatePos, new THREE.Vector3(1.35, -0.58, 0.35), llmPos);
  const writeBackCurve = new THREE.QuadraticBezierCurve3(llmPos, new THREE.Vector3(0.1, 1.25, -0.25), kbPos);

  [
    [ingressCurve, 0x38bdf8, 0.35, 0.013],
    [greenCurve, 0x2dd4a0, 0.44, 0.016],
    [greenCurve2, 0x34d399, 0.25, 0.012],
    [amberCurve, 0xfbbf24, 0.36, 0.014],
    [writeBackCurve, 0x6ee7b7, 0.2, 0.01],
  ].forEach(([curve, col, op, rad]) => {
    root.add(new THREE.Mesh(
      new THREE.TubeGeometry(curve, 56, rad, 14, false),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op })
    ));
  });

  // 5. Flowing Query Packets
  const particles = [];
  const pGeo = new THREE.SphereGeometry(0.048, 16, 16);
  const pGreenMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7 });
  const pAmberMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const pCyanMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });

  for (let i = 0; i < 28; i++) {
    let curve;
    let mat;
    if (i < 4) {
      curve = ingressCurve;
      mat = pCyanMat;
    } else if (i < 23) {
      curve = i % 2 === 0 ? greenCurve : greenCurve2;
      mat = pGreenMat;
    } else if (i < 26) {
      curve = amberCurve;
      mat = pAmberMat;
    } else {
      curve = writeBackCurve;
      mat = pGreenMat;
    }
    const mesh = new THREE.Mesh(pGeo, mat);
    root.add(mesh);
    particles.push({
      mesh,
      curve,
      t: (i / 28 + Math.random() * 0.1) % 1,
      speed: i < 4 ? 0.42 : mat === pGreenMat ? 0.26 + (i % 4) * 0.035 : 0.2,
    });
  }

  // Live Telemetry Readout + Interactive Simulate Query Burst
  let evIdx = 0;
  function updateStatus(forceHit) {
    if (!statusEl) return;
    evIdx = (evIdx + 1) % SAMPLE_EVENTS.length;
    const ev = SAMPLE_EVENTS[evIdx];
    const isHit = typeof forceHit === 'boolean' ? forceHit : ev.hit;
    statusEl.textContent = `cos_sim ${ev.sim} → ${ev.label}`;
    statusEl.style.color = isHit ? '#6ee7b7' : '#fde047';
  }
  const telemetryTimer = setInterval(() => {
    if (!document.hidden && !container.classList.contains('d-none')) updateStatus();
  }, 2800);

  if (simBtn) {
    simBtn.addEventListener('click', () => {
      updateStatus();
      // Pulse gate + burst 3 fast packets
      gateOrb.scale.set(1.45, 1.45, 1.45);
      kbHalo.scale.set(3.15, 3.15, 1);
      for (let i = 0; i < 4; i++) particles[i].t = 0.02 * i;
    });
  }

  let isVisible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
    }, { threshold: 0.05 }).observe(container);
  }

  let last = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    if (!isVisible || document.hidden || container.classList.contains('d-none')) return;

    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    controls.update();

    // Smoothly relax pulse scales back to rest
    gateOrb.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
    kbHalo.scale.lerp(new THREE.Vector3(2.7, 2.7, 1), 0.08);

    if (!prefersReducedMotion) {
      kbGroup.rotation.y += dt * 0.22;
      kbRing1.rotation.z += dt * 0.26;
      kbRing2.rotation.z -= dt * 0.18;
      llmGroup.rotation.y -= dt * 0.25;
      llmRing.rotation.z += dt * 0.22;
      gateRing.rotation.z += dt * 0.55;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.t = (p.t + dt * p.speed) % 1;
        p.curve.getPoint(p.t, p.mesh.position);
      }
    } else {
      for (let i = 0; i < particles.length; i++) {
        particles[i].curve.getPoint(particles[i].t, particles[i].mesh.position);
      }
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);

  window.addEventListener('beforeunload', () => clearInterval(telemetryTimer), { once: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSparc3D);
} else {
  initSparc3D();
}
