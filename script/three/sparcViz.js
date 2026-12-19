/**
 * S-SPARC 3D Visualization (Knowledge Base Reuse vs LLM Inference)
 * Uses exact verified P1-P7 token data from the research poster:
 * - Retrieval: [218692, 144054, 266641, 230285, 121327, 257685, 542581] (Total 1,781,845 / 83.94%)
 * - LLM Inference: [39163, 21458, 44010, 40558, 23761, 46278, 125800] (Total 341,028 / 16.06%)
 */

const SESSIONS = [
  { label: 'Session P1', retrieval: 218692, llm: 39163 },
  { label: 'Session P2', retrieval: 144054, llm: 21458 },
  { label: 'Session P3', retrieval: 266641, llm: 44010 },
  { label: 'Session P4', retrieval: 230285, llm: 40558 },
  { label: 'Session P5', retrieval: 121327, llm: 23761 },
  { label: 'Session P6', retrieval: 257685, llm: 46278 },
  { label: 'Session P7', retrieval: 542581, llm: 125800 },
];

export function createSparcViz(THREE) {
  const group = new THREE.Group();
  group.position.set(24, 0, -2); // Isolated from Hero view, centered in S-SPARC right pane

  const kbCenter = new THREE.Vector3(-2.4, 0.8, 0);
  const llmCenter = new THREE.Vector3(2.8, -1.1, -0.8);
  const queryOrigin = new THREE.Vector3(-5.5, -1.6, 1.2);

  // 1. Knowledge Base Cluster (Green nodes — grows from P1 to P7)
  const KB_MAX = 120;
  const kbPositions = new Float32Array(KB_MAX * 3);
  for (let i = 0; i < KB_MAX; i++) {
    const a = i * 2.39996;
    const r = 0.35 + Math.sqrt(i / KB_MAX) * 1.95;
    kbPositions[i * 3] = kbCenter.x + Math.cos(a) * r;
    kbPositions[i * 3 + 1] = kbCenter.y + Math.sin(a * 0.7) * r * 0.75;
    kbPositions[i * 3 + 2] = kbCenter.z + Math.sin(a) * r * 0.65;
  }
  const kbGeo = new THREE.BufferGeometry();
  kbGeo.setAttribute('position', new THREE.BufferAttribute(kbPositions, 3));
  kbGeo.setDrawRange(0, 20);

  const kbMat = new THREE.PointsMaterial({
    color: 0x10b981,
    size: 0.16,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const kbPoints = new THREE.Points(kbGeo, kbMat);
  group.add(kbPoints);

  // 2. LLM Inference Cluster (Amber/Orange — sparse and expensive)
  const LLM_COUNT = 24;
  const llmPositions = new Float32Array(LLM_COUNT * 3);
  for (let i = 0; i < LLM_COUNT; i++) {
    const angle = (i / LLM_COUNT) * Math.PI * 2;
    const rad = 0.45 + (i % 3) * 0.42;
    llmPositions[i * 3] = llmCenter.x + Math.cos(angle) * rad;
    llmPositions[i * 3 + 1] = llmCenter.y + Math.sin(angle * 1.3) * rad * 0.8;
    llmPositions[i * 3 + 2] = llmCenter.z + Math.sin(angle) * rad * 0.5;
  }
  const llmGeo = new THREE.BufferGeometry();
  llmGeo.setAttribute('position', new THREE.BufferAttribute(llmPositions, 3));
  const llmMat = new THREE.PointsMaterial({
    color: 0xf59e0b,
    size: 0.2,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const llmPoints = new THREE.Points(llmGeo, llmMat);
  group.add(llmPoints);

  // 3. Streaming Query Particles (Green Reuse vs Amber LLM)
  const QUERY_COUNT = 36;
  const qPositions = new Float32Array(QUERY_COUNT * 3);
  const qColors = new Float32Array(QUERY_COUNT * 3);
  const qOffsets = new Float32Array(QUERY_COUNT);
  for (let i = 0; i < QUERY_COUNT; i++) {
    qOffsets[i] = i / QUERY_COUNT;
  }
  const qGeo = new THREE.BufferGeometry();
  qGeo.setAttribute('position', new THREE.BufferAttribute(qPositions, 3));
  qGeo.setAttribute('color', new THREE.BufferAttribute(qColors, 3));

  const qMat = new THREE.PointsMaterial({
    size: 0.14,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const queryPoints = new THREE.Points(qGeo, qMat);
  group.add(queryPoints);

  const greenCol = new THREE.Color('#34d399');
  const amberCol = new THREE.Color('#f59e0b');

  // HTML overlay references
  const sessionEl = document.getElementById('sparc-session-label');
  const retEl = document.getElementById('sparc-retrieval-counter');
  const llmEl = document.getElementById('sparc-llm-counter');
  let lastSessionIdx = -1;

  return {
    group,
    update(elapsed, sparcProgress = 0) {
      const clamped = Math.max(0, Math.min(1, sparcProgress));
      // Grow Knowledge Base from 24 nodes (P1) up to 120 nodes (P7)
      const activeNodes = Math.round(24 + clamped * (KB_MAX - 24));
      kbGeo.setDrawRange(0, activeNodes);

      // Visual ratio climbs from ~0.55 early to 0.8394 (83.94% reuse)
      const reuseRatio = 0.55 + clamped * (0.8394 - 0.55);

      const posAttr = qGeo.attributes.position;
      const colAttr = qGeo.attributes.color;

      for (let i = 0; i < QUERY_COUNT; i++) {
        const t = (elapsed * 0.45 + qOffsets[i]) % 1.0;
        const isReuse = (i / QUERY_COUNT) < reuseRatio;
        const target = isReuse ? kbCenter : llmCenter;
        const col = isReuse ? greenCol : amberCol;

        const arcY = Math.sin(t * Math.PI) * (isReuse ? 0.6 : 1.1);
        posAttr.array[i * 3] = THREE.MathUtils.lerp(queryOrigin.x, target.x, t);
        posAttr.array[i * 3 + 1] = THREE.MathUtils.lerp(queryOrigin.y, target.y, t) + arcY;
        posAttr.array[i * 3 + 2] = THREE.MathUtils.lerp(queryOrigin.z, target.z, t);

        colAttr.array[i * 3] = col.r;
        colAttr.array[i * 3 + 1] = col.g;
        colAttr.array[i * 3 + 2] = col.b;
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;

      kbPoints.rotation.y = elapsed * 0.12;
      llmPoints.rotation.y = -elapsed * 0.15;

      // Update live HTML session & token counters synced to scroll
      const idx = Math.min(SESSIONS.length - 1, Math.floor(clamped * SESSIONS.length));
      if (idx !== lastSessionIdx) {
        lastSessionIdx = idx;
        if (sessionEl) sessionEl.textContent = `${SESSIONS[idx].label} (P1 → P7)`;
        if (retEl) retEl.textContent = `${SESSIONS[idx].retrieval.toLocaleString()} tokens`;
        if (llmEl) llmEl.textContent = `${SESSIONS[idx].llm.toLocaleString()} tokens`;
      }
    },
    dispose() {
      kbGeo.dispose();
      kbMat.dispose();
      llmGeo.dispose();
      llmMat.dispose();
      qGeo.dispose();
      qMat.dispose();
    },
  };
}
