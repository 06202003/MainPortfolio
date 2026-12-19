/**
 * Hero Neural Field
 * ~1500 drifting points on desktop (~500 on mobile) with nearby LineSegments synapses.
 */

export function createNeuralField(THREE, quality) {
  const group = new THREE.Group();
  const count = quality.heroPoints;
  const sampleCount = quality.connectionSample;
  const threshold = quality.isMobile ? 2.8 : 3.2;

  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);
  const sampleVecs = [];

  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = 4.2 + Math.pow(Math.random(), 0.7) * 10.5;

    const x = r * Math.sin(phi) * Math.cos(theta) * 1.35;
    const y = r * Math.sin(phi) * Math.sin(theta) * 0.85;
    const z = r * Math.cos(phi);

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    phases[i] = Math.random() * Math.PI * 2;
    sizes[i] = 0.7 + Math.random() * 1.4;

    if (i < sampleCount) {
      sampleVecs.push(new THREE.Vector3(x, y, z));
    }
  }

  const pointGeo = new THREE.BufferGeometry();
  pointGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pointGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  pointGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const pointMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: quality.dpr },
      uColorA: { value: new THREE.Color('#2dd4a0') },
      uColorB: { value: new THREE.Color('#99f6e4') },
      uOpacity: { value: 0.95 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vPulse;

      void main() {
        vec3 p = position;
        p.y += sin(uTime * 0.55 + aPhase + p.x * 0.2) * 0.24;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        vPulse = pow(0.5 + 0.5 * sin(uTime * 1.6 + aPhase), 2.0);
        gl_PointSize = aSize * (34.0 + vPulse * 22.0) * uPixelRatio * (1.0 / -mv.z);
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uOpacity;
      varying float vPulse;

      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = pow(smoothstep(0.5, 0.05, d), 1.8);
        vec3 col = mix(uColorA, uColorB, vPulse);
        gl_FragColor = vec4(col, glow * uOpacity);
      }
    `,
  });

  const points = new THREE.Points(pointGeo, pointMat);
  group.add(points);

  // Nearby synaptic lines
  const linePos = [];
  for (let i = 0; i < sampleVecs.length; i++) {
    for (let j = i + 1; j < sampleVecs.length; j++) {
      if (sampleVecs[i].distanceTo(sampleVecs[j]) < threshold) {
        linePos.push(
          sampleVecs[i].x, sampleVecs[i].y, sampleVecs[i].z,
          sampleVecs[j].x, sampleVecs[j].y, sampleVecs[j].z
        );
      }
    }
  }

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: 0x2dd4a0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const lines = new THREE.LineSegments(lineGeo, lineMat);
  group.add(lines);

  return {
    group,
    update(elapsed, opacityScale = 1, tintHex = null) {
      pointMat.uniforms.uTime.value = elapsed;
      pointMat.uniforms.uOpacity.value = 0.95 * opacityScale;
      if (tintHex) {
        pointMat.uniforms.uColorA.value.set(tintHex);
        lineMat.color.set(tintHex);
      }
      lineMat.opacity = 0.34 * opacityScale;
      group.rotation.y = elapsed * 0.032;
    },
    dispose() {
      pointGeo.dispose();
      pointMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
    },
  };
}
