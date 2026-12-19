/**
 * S-SPARC Dedicated 3D Visualization (Three.js 0.160.0)
 * Visualizes Query Ingress -> 83.94% Green Knowledge Base Reuse vs 16.06% Amber LLM Inference.
 */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

function initSparc3D() {
  const canvas = document.getElementById('sparc-3d-canvas');
  const container = document.getElementById('sparc-tab-3d');
  if (!canvas || !container) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    container.innerHTML = '<div class="p-4 text-center small text-muted">3D WebGL preview unavailable on this device. Switch to Token Chart or AIREA Video above.</div>';
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
  camera.position.set(0, 0.4, 7.6);

  function resize() {
    const w = container.clientWidth || 520;
    const h = 250;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Soft Ambient + Colored Point Lights
  scene.add(new THREE.AmbientLight(0xd1fae5, 0.7));
  const kbLight = new THREE.PointLight(0x2dd4a0, 3.2, 14);
  kbLight.position.set(-2.3, 0.8, 2.2);
  scene.add(kbLight);
  const llmLight = new THREE.PointLight(0xfbbf24, 2.8, 12);
  llmLight.position.set(2.5, -0.3, 2.0);
  scene.add(llmLight);

  const root = new THREE.Group();
  scene.add(root);

  // 1. Knowledge Base Cluster (Left - Emerald/Teal, 83.94% Reuse)
  const kbPos = new THREE.Vector3(-2.15, 0.55, 0);
  const kbGroup = new THREE.Group();
  kbGroup.position.copy(kbPos);
  root.add(kbGroup);

  const kbCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.62, 1),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x2dd4a0,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.4,
      wireframe: false,
    })
  );
  kbGroup.add(kbCore);

  const kbWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.84, 1),
    new THREE.MeshBasicMaterial({ color: 0x2dd4a0, wireframe: true, transparent: true, opacity: 0.32 })
  );
  kbGroup.add(kbWire);

  const kbRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.018, 12, 64),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.45 })
  );
  kbRing.rotation.x = Math.PI * 0.38;
  kbGroup.add(kbRing);

  // Orbiting KB Knowledge Nodes (36 nodes)
  const kbNodeGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const kbNodeMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7 });
  const kbNodes = [];
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(kbNodeGeo, kbNodeMat);
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 36);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const r = 1.05 + (i % 3) * 0.24;
    m.position.set(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
    kbGroup.add(m);
    kbNodes.push(m);
  }

  // 2. LLM Inference Cluster (Right - Amber, 16.06% External Calls)
  const llmPos = new THREE.Vector3(2.35, -0.15, -0.2);
  const llmGroup = new THREE.Group();
  llmGroup.position.copy(llmPos);
  root.add(llmGroup);

  const llmCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.52, 0),
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.5,
    })
  );
  llmGroup.add(llmCore);

  const llmWire = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.76, 0),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: true, transparent: true, opacity: 0.35 })
  );
  llmGroup.add(llmWire);

  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfde68a })
    );
    const a = (i / 7) * Math.PI * 2;
    m.position.set(Math.cos(a) * 0.95, Math.sin(a * 2) * 0.35, Math.sin(a) * 0.95);
    llmGroup.add(m);
  }

  // 3. Query Ingress Node (Bottom-Center - Cyan)
  const queryPos = new THREE.Vector3(0.0, -1.35, 0.55);
  const queryMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })
  );
  queryMesh.position.copy(queryPos);
  root.add(queryMesh);

  // 4. Curved Routing Paths (Green Reuse vs Amber LLM)
  const greenCurve = new THREE.QuadraticBezierCurve3(
    queryPos,
    new THREE.Vector3(-1.35, -0.85, 0.85),
    kbPos
  );
  const greenCurve2 = new THREE.QuadraticBezierCurve3(
    queryPos,
    new THREE.Vector3(-0.75, 0.1, 0.25),
    kbPos
  );
  const amberCurve = new THREE.QuadraticBezierCurve3(
    queryPos,
    new THREE.Vector3(1.45, -1.1, 0.5),
    llmPos
  );

  root.add(new THREE.Mesh(
    new THREE.TubeGeometry(greenCurve, 36, 0.018, 8, false),
    new THREE.MeshBasicMaterial({ color: 0x2dd4a0, transparent: true, opacity: 0.42 })
  ));
  root.add(new THREE.Mesh(
    new THREE.TubeGeometry(greenCurve2, 36, 0.012, 8, false),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.25 })
  ));
  root.add(new THREE.Mesh(
    new THREE.TubeGeometry(amberCurve, 36, 0.016, 8, false),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.36 })
  ));

  // 5. Flowing Query Particles (~84% Green Reuse, ~16% Amber LLM)
  const particles = [];
  const pGeo = new THREE.SphereGeometry(0.052, 8, 8);
  const pGreenMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7 });
  const pAmberMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

  for (let i = 0; i < 24; i++) {
    const isGreen = i < 20; // 20/24 = 83.3% visual match to 83.94%
    const mesh = new THREE.Mesh(pGeo, isGreen ? pGreenMat : pAmberMat);
    root.add(mesh);
    particles.push({
      mesh,
      curve: isGreen ? (i % 2 === 0 ? greenCurve : greenCurve2) : amberCurve,
      t: (i / 24 + Math.random() * 0.1) % 1,
      speed: isGreen ? 0.28 + (i % 4) * 0.04 : 0.22,
    });
  }

  // Subtle Mouse Parallax
  let targetRotX = 0;
  let targetRotY = 0;
  container.addEventListener('mousemove', (e) => {
    if (prefersReducedMotion) return;
    const r = container.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    targetRotY = nx * 0.22;
    targetRotX = ny * 0.14;
  }, { passive: true });
  container.addEventListener('mouseleave', () => {
    targetRotX = 0;
    targetRotY = 0;
  }, { passive: true });

  // Pause when off-screen, hidden tab, or inactive tab pane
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

    if (!prefersReducedMotion) {
      kbCore.rotation.y += dt * 0.35;
      kbWire.rotation.y -= dt * 0.22;
      kbRing.rotation.z += dt * 0.3;
      llmCore.rotation.y -= dt * 0.45;
      llmWire.rotation.x += dt * 0.25;
      queryMesh.rotation.y += dt * 0.9;

      const sparcRect = container.getBoundingClientRect();
      const scrollTilt = prefersReducedMotion ? 0 : Math.max(-0.35, Math.min(0.35, (sparcRect.top - window.innerHeight * 0.35) * -0.0007));

      root.rotation.y += (targetRotY + scrollTilt - root.rotation.y) * 0.06;
      root.rotation.x += (targetRotX - root.rotation.x) * 0.06;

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
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSparc3D);
} else {
  initSparc3D();
}
