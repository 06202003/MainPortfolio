/**
 * S-SPARC 3D Neural Core & Token Flow Visualization
 * Studio-grade Phong-lit 3D geometry: concentric orbital rings, glowing Knowledge Base
 * core spheres, amber LLM inference cluster, and curved particle streams.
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

  // Studio Lighting
  const ambient = new THREE.AmbientLight(0xd4e8e0, 0.7);
  const keyLight = new THREE.PointLight(0x2dd4a0, 3.2, 18);
  keyLight.position.set(1.2, 2.2, 3.5);
  const rimLight = new THREE.PointLight(0xf59e0b, 2.4, 15);
  rimLight.position.set(-2.5, -1.8, 2.5);
  group.add(ambient, keyLight, rimLight);

  const queryOrigin = new THREE.Vector3(-2.35, 0.0, 0.35);
  const kbCenter = new THREE.Vector3(0.55, 0.5, 0.0);
  const llmCenter = new THREE.Vector3(1.55, -0.85, -0.2);

  // 1. Query Source Core (Metallic Cyan Icosahedron + Ring)
  const originGeo = new THREE.IcosahedronGeometry(0.24, 1);
  const originMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.7,
    roughness: 0.2,
    metalness: 0.65,
  });
  const originMesh = new THREE.Mesh(originGeo, originMat);
  originMesh.position.copy(queryOrigin);
  group.add(originMesh);

  // 2. Knowledge Base Core (Glowing Emerald Sphere + Concentric Orbital Rings + Nodes)
  const kbCluster = new THREE.Group();
  kbCluster.position.copy(kbCenter);

  const coreGeo = new THREE.SphereGeometry(0.42, 24, 24);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4a0,
    emissive: 0x059669,
    emissiveIntensity: 0.9,
    roughness: 0.15,
    metalness: 0.5,
  });
  kbCluster.add(new THREE.Mesh(coreGeo, coreMat));

  const ring1Geo = new THREE.TorusGeometry(0.85, 0.018, 12, 64);
  const ring2Geo = new THREE.TorusGeometry(1.18, 0.014, 12, 64);
  const ringMat1 = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.5, roughness: 0.2, metalness: 0.8 });
  const ringMat2 = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.4, roughness: 0.2, metalness: 0.8 });

  const ring1 = new THREE.Mesh(ring1Geo, ringMat1);
  ring1.rotation.set(Math.PI * 0.35, 0.2, 0);
  const ring2 = new THREE.Mesh(ring2Geo, ringMat2);
  ring2.rotation.set(-Math.PI * 0.28, 0.4, 0.2);
  kbCluster.add(ring1, ring2);

  const KB_MAX = 36;
  const kbNodeGeo = new THREE.SphereGeometry(0.065, 12, 12);
  const kbNodeMat = new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 0.8 });
  const kbNodes = [];
  for (let i = 0; i < KB_MAX; i++) {
    const a = i * 2.39996;
    const r = 0.55 + Math.sqrt(i / KB_MAX) * 0.72;
    const m = new THREE.Mesh(kbNodeGeo, kbNodeMat);
    m.position.set(Math.cos(a) * r, Math.sin(a * 0.8) * r * 0.55, Math.sin(a) * r * 0.55);
    m.visible = i < 10;
    kbCluster.add(m);
    kbNodes.push(m);
  }
  group.add(kbCluster);

  // 3. LLM Inference Cluster (Amber Polyhedrons)
  const llmCluster = new THREE.Group();
  llmCluster.position.copy(llmCenter);
  const llmGeo = new THREE.OctahedronGeometry(0.14, 0);
  const llmMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.6,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const m = new THREE.Mesh(llmGeo, llmMat);
    m.position.set(Math.cos(a) * 0.36, Math.sin(a * 1.4) * 0.22, Math.sin(a) * 0.28);
    llmCluster.add(m);
  }
  group.add(llmCluster);

  // 4. Smooth Curved Path Tubes
  const greenCurve = new THREE.QuadraticBezierCurve3(
    queryOrigin,
    new THREE.Vector3(-0.9, 1.05, 0.35),
    kbCenter
  );
  const amberCurve = new THREE.QuadraticBezierCurve3(
    queryOrigin,
    new THREE.Vector3(-0.35, -0.95, 0.2),
    llmCenter
  );

  const greenTubeGeo = new THREE.TubeGeometry(greenCurve, 32, 0.014, 8, false);
  const greenTubeMat = new THREE.MeshBasicMaterial({ color: 0x2dd4a0, transparent: true, opacity: 0.55 });
  group.add(new THREE.Mesh(greenTubeGeo, greenTubeMat));

  const amberTubeGeo = new THREE.TubeGeometry(amberCurve, 32, 0.011, 8, false);
  const amberTubeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.45 });
  group.add(new THREE.Mesh(amberTubeGeo, amberTubeMat));

  // 5. Traveling Query Spheres
  const QUERY_COUNT = 20;
  const qGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const qGreenMat = new THREE.MeshBasicMaterial({ color: 0xa7f3d0 });
  const qAmberMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const qMeshes = [];
  for (let i = 0; i < QUERY_COUNT; i++) {
    const m = new THREE.Mesh(qGeo, qGreenMat);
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
      const activeCount = Math.round(10 + clamped * (KB_MAX - 10));
      for (let i = 0; i < KB_MAX; i++) {
        kbNodes[i].visible = i < activeCount;
      }

      const reuseRatio = 0.55 + clamped * (0.8394 - 0.55);
      for (const q of qMeshes) {
        const t = (elapsed * 0.45 + q.offset) % 1.0;
        const isReuse = q.idxRatio < reuseRatio;
        q.mesh.material = isReuse ? qGreenMat : qAmberMat;
        q.mesh.position.copy(isReuse ? greenCurve.getPoint(t) : amberCurve.getPoint(t));
      }

      originMesh.rotation.y = elapsed * 0.7;
      ring1.rotation.z = elapsed * 0.45;
      ring2.rotation.z = -elapsed * 0.35;
      kbCluster.rotation.y = elapsed * 0.22;
      llmCluster.rotation.y = -elapsed * 0.35;
      group.rotation.y = -0.25 + clamped * 0.55;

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
      coreGeo.dispose(); coreMat.dispose();
      ring1Geo.dispose(); ring2Geo.dispose();
      ringMat1.dispose(); ringMat2.dispose();
      kbNodeGeo.dispose(); kbNodeMat.dispose();
      llmGeo.dispose(); llmMat.dispose();
      greenTubeGeo.dispose(); greenTubeMat.dispose();
      amberTubeGeo.dispose(); amberTubeMat.dispose();
      qGeo.dispose(); qGreenMat.dispose(); qAmberMat.dispose();
    },
  };
}
