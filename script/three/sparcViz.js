/**
 * S-SPARC 3D Visualization (Crisp 3D Geometry — Zero Blur)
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
  group.position.set(0, 0, 0);

  const queryOrigin = new THREE.Vector3(-2.6, 0.0, 0.6);
  const kbCenter = new THREE.Vector3(0.4, 0.85, 0.0);
  const llmCenter = new THREE.Vector3(1.8, -0.75, -0.3);

  // 1. Query Origin Beacon (Cyan)
  const originGeo = new THREE.OctahedronGeometry(0.24, 0);
  const originMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true });
  const originMesh = new THREE.Mesh(originGeo, originMat);
  originMesh.position.copy(queryOrigin);
  group.add(originMesh);

  // 2. Knowledge Base Cluster (Crisp Green Icosahedron Nodes + Orbital Ring)
  const KB_MAX = 48;
  const kbNodeGeo = new THREE.IcosahedronGeometry(0.11, 0);
  const kbNodeMat = new THREE.MeshBasicMaterial({ color: 0x2dd4a0 });
  const kbNodes = [];
  const kbCluster = new THREE.Group();
  kbCluster.position.copy(kbCenter);

  for (let i = 0; i < KB_MAX; i++) {
    const a = i * 2.39996;
    const r = 0.25 + Math.sqrt(i / KB_MAX) * 1.15;
    const mesh = new THREE.Mesh(kbNodeGeo, kbNodeMat);
    mesh.position.set(Math.cos(a) * r, Math.sin(a * 0.8) * r * 0.65, Math.sin(a) * r * 0.6);
    mesh.visible = i < 12;
    kbCluster.add(mesh);
    kbNodes.push(mesh);
  }
  const kbRingGeo = new THREE.TorusGeometry(1.25, 0.015, 8, 48);
  const kbRingMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.45 });
  const kbRing = new THREE.Mesh(kbRingGeo, kbRingMat);
  kbRing.rotation.x = Math.PI * 0.35;
  kbCluster.add(kbRing);
  group.add(kbCluster);

  // 3. LLM Inference Cluster (Crisp Amber Wireframe Cubes)
  const LLM_COUNT = 10;
  const llmGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  const llmMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, wireframe: true });
  const llmCluster = new THREE.Group();
  llmCluster.position.copy(llmCenter);

  for (let i = 0; i < LLM_COUNT; i++) {
    const a = (i / LLM_COUNT) * Math.PI * 2;
    const r = 0.35 + (i % 2) * 0.32;
    const m = new THREE.Mesh(llmGeo, llmMat);
    m.position.set(Math.cos(a) * r, Math.sin(a * 1.3) * r * 0.65, Math.sin(a) * r * 0.5);
    llmCluster.add(m);
  }
  group.add(llmCluster);

  // 4. Crisp Path Curves (Green Reuse Path vs Amber LLM Path)
  const greenCurve = new THREE.QuadraticBezierCurve3(
    queryOrigin,
    new THREE.Vector3(-1.0, 1.25, 0.4),
    kbCenter
  );
  const amberCurve = new THREE.QuadraticBezierCurve3(
    queryOrigin,
    new THREE.Vector3(-0.3, -1.0, 0.3),
    llmCenter
  );

  const greenLineGeo = new THREE.BufferGeometry().setFromPoints(greenCurve.getPoints(32));
  const greenLineMat = new THREE.LineBasicMaterial({ color: 0x2dd4a0, transparent: true, opacity: 0.6 });
  group.add(new THREE.Line(greenLineGeo, greenLineMat));

  const amberLineGeo = new THREE.BufferGeometry().setFromPoints(amberCurve.getPoints(32));
  const amberLineMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.5 });
  group.add(new THREE.Line(amberLineGeo, amberLineMat));

  // 5. Crisp Traveling Query Spheres
  const QUERY_COUNT = 22;
  const qGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const qGreenMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7 });
  const qAmberMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const qMeshes = [];
  for (let i = 0; i < QUERY_COUNT; i++) {
    const isGreen = i / QUERY_COUNT < 0.84;
    const m = new THREE.Mesh(qGeo, isGreen ? qGreenMat : qAmberMat);
    group.add(m);
    qMeshes.push({ mesh: m, offset: i / QUERY_COUNT, idxRatio: i / QUERY_COUNT });
  }

  const sessionEl = document.getElementById('sparc-session-label');
  const retEl = document.getElementById('sparc-retrieval-counter');
  const llmEl = document.getElementById('sparc-llm-counter');
  let lastSessionIdx = -1;

  return {
    group,
    update(elapsed, sparcProgress = 0) {
      const clamped = Math.max(0, Math.min(1, sparcProgress));
      const activeCount = Math.round(12 + clamped * (KB_MAX - 12));
      for (let i = 0; i < KB_MAX; i++) {
        kbNodes[i].visible = i < activeCount;
      }

      const reuseRatio = 0.55 + clamped * (0.8394 - 0.55);
      for (const q of qMeshes) {
        const t = (elapsed * 0.42 + q.offset) % 1.0;
        const isReuse = q.idxRatio < reuseRatio;
        q.mesh.material = isReuse ? qGreenMat : qAmberMat;
        const pt = isReuse ? greenCurve.getPoint(t) : amberCurve.getPoint(t);
        q.mesh.position.copy(pt);
      }

      originMesh.rotation.y = elapsed * 0.8;
      originMesh.rotation.x = elapsed * 0.4;
      kbCluster.rotation.y = elapsed * 0.25;
      llmCluster.rotation.y = -elapsed * 0.3;
      group.rotation.y = -0.35 + clamped * 0.7;
      group.rotation.x = (clamped - 0.5) * 0.18;

      const idx = Math.min(SESSIONS.length - 1, Math.floor(clamped * SESSIONS.length));
      if (idx !== lastSessionIdx) {
        lastSessionIdx = idx;
        if (sessionEl) sessionEl.textContent = `${SESSIONS[idx].label} (P1 → P7)`;
        if (retEl) retEl.textContent = `${SESSIONS[idx].retrieval.toLocaleString()} tokens`;
        if (llmEl) llmEl.textContent = `${SESSIONS[idx].llm.toLocaleString()} tokens`;
      }
    },
    dispose() {
      originGeo.dispose(); originMat.dispose();
      kbNodeGeo.dispose(); kbNodeMat.dispose();
      kbRingGeo.dispose(); kbRingMat.dispose();
      llmGeo.dispose(); llmMat.dispose();
      greenLineGeo.dispose(); greenLineMat.dispose();
      amberLineGeo.dispose(); amberLineMat.dispose();
      qGeo.dispose(); qGreenMat.dispose(); qAmberMat.dispose();
    },
  };
}
