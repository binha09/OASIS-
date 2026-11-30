import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createPortalSignTexture } from './world357.js';

export function createWorld(scene, renderer) {
  // Iluminação ambiente realista via PMREM RoomEnvironment (reflexos metálicos estilo Tron)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.65;
  pmrem.dispose();

  const defaultFog = new THREE.FogExp2(0x030917, 0.0021);
  scene.fog = defaultFog;

  const hemi = new THREE.HemisphereLight(0x2266aa, 0x050a18, 0.7);
  scene.add(hemi);

  const dirLight = new THREE.DirectionalLight(0x7be8ff, 1.35);
  dirLight.position.set(120, 240, 110);
  scene.add(dirLight);

  const worldGroup = new THREE.Group();
  const skyGroup = new THREE.Group();
  scene.add(skyGroup);
  scene.add(worldGroup);

  const colliders = []; // { minX, maxX, minZ, maxZ }
  const ramps = []; // { x, z, halfW, halfL, rotY, height }
  const boostPads = []; // { x, z, radius, dirX, dirZ }
  const towerObjects = []; // { x, z, ringMesh, coreMesh, light, hacked }
  const keyPedestals = []; // { ring, gem, beam }
  const portalMeshes = [];

  // 1. Sky Dome procedural + estrelas digitais
  const skyGeo = new THREE.SphereGeometry(950, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x01030a) },
      uMid: { value: new THREE.Color(0x05142d) },
      uHorizon: { value: new THREE.Color(0x0b3559) }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.25, h));
        col = mix(col, uTop, smoothstep(0.25, 0.85, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyGroup.add(skyDome);

  // Partículas de bits de dados flutuantes no céu
  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const rad = 140 + Math.random() * 680;
    starPos[i * 3] = Math.cos(angle) * rad;
    starPos[i * 3 + 1] = 14 + Math.random() * 280;
    starPos[i * 3 + 2] = Math.sin(angle) * rad;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0x62f2ff,
    size: 1.8,
    transparent: true,
    opacity: 0.75
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  skyGroup.add(starPoints);

  // 2. Chão Reflexivo da Grade (Shader anti-aliased com fwidth)
  const floorGeo = new THREE.PlaneGeometry(1300, 1300, 1, 1);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPlayerPos: { value: new THREE.Vector3() }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uPlayerPos;
      varying vec3 vWorldPos;

      float gridFactor(vec2 coord, float scale, float width) {
        vec2 p = coord / scale;
        vec2 grid = abs(fract(p - 0.5) - 0.5) / fwidth(p);
        float line = min(grid.x, grid.y);
        return 1.0 - min(line / width, 1.0);
      }

      void main() {
        vec2 xz = vWorldPos.xz;
        float minor = gridFactor(xz, 8.0, 1.15);
        float major = gridFactor(xz, 64.0, 1.8);

        // Brilho sutil especular de piso obsidiana molhado
        float distPlayer = length(xz - uPlayerPos.xz);
        float localHalo = exp(-distPlayer * 0.018) * 0.16;

        // Pulso de energia percorrendo a grade
        float wave = 0.5 + 0.5 * sin(length(xz) * 0.045 - uTime * 2.2);

        vec3 base = vec3(0.012, 0.025, 0.055) + vec3(0.0, 0.04, 0.08) * localHalo;
        vec3 minorCol = vec3(0.0, 0.58, 0.88) * minor * (0.42 + 0.15 * wave);
        vec3 majorCol = vec3(0.15, 0.95, 1.0) * major * 1.15;

        // Linhas axiais principais
        float axisFade = exp(-min(abs(xz.x), abs(xz.y)) * 0.35);
        vec3 axisCol = vec3(0.0, 0.9, 1.0) * axisFade * 0.25;

        vec3 color = base + minorCol + majorCol + axisCol;

        // Fade suave nas bordas do mundo
        float edgeFade = 1.0 - smoothstep(480.0, 630.0, length(xz));
        color *= edgeFade;

        gl_FragColor = vec4(color, 1.0);
      }
    `
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  worldGroup.add(floorMesh);

  // Materiais compartilhados PBR
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x07101f,
    metalness: 0.88,
    roughness: 0.2
  });
  const cyanEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0x00f3ff,
    emissive: 0x00f3ff,
    emissiveIntensity: 1.9,
    roughness: 0.2
  });
  const magentaEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0xff00cc,
    emissive: 0xff00cc,
    emissiveIntensity: 1.8,
    roughness: 0.2
  });
  const amberEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0xff7b00,
    emissive: 0xff7b00,
    emissiveIntensity: 1.9,
    roughness: 0.2
  });

  // 3. HUB CENTRAL (0, 0) — Portal Principal do OASIS + 3 Pedestais das Chaves
  const hubBase = new THREE.Mesh(
    new THREE.CylinderGeometry(28, 32, 0.8, 48),
    darkMetalMat
  );
  hubBase.position.set(0, 0.4, 0);
  worldGroup.add(hubBase);

  const hubRim = new THREE.Mesh(
    new THREE.TorusGeometry(28.5, 0.35, 12, 64),
    cyanEmissiveMat
  );
  hubRim.rotation.x = Math.PI / 2;
  hubRim.position.y = 0.85;
  worldGroup.add(hubRim);

  // Feixe vertical monumental do Portal (estilo Tron Legacy)
  const masterBeamMat = new THREE.MeshBasicMaterial({
    color: 0x6ef7ff,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const masterBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(4.5, 7.5, 420, 24, 1, true),
    masterBeamMat
  );
  masterBeam.position.set(0, 210, 0);
  worldGroup.add(masterBeam);

  const hubSpinRings = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(11 + i * 3.5, 0.22, 10, 48),
      i === 1 ? magentaEmissiveMat : cyanEmissiveMat
    );
    r.position.set(0, 12 + i * 5, 0);
    r.rotation.x = Math.PI / 3 + i * 0.4;
    worldGroup.add(r);
    hubSpinRings.push(r);
  }

  // 3 Pedestais das Chaves do OASIS ao redor do Hub
  const keyColors = [0xff8c38, 0x00ff9d, 0x6df7ff];
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3 - Math.PI / 2;
    const px = Math.cos(ang) * 19;
    const pz = Math.sin(ang) * 19;

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 1.8, 8), darkMetalMat);
    ped.position.set(px, 1.1, pz);
    worldGroup.add(ped);

    const ringMat = new THREE.MeshStandardMaterial({
      color: keyColors[i],
      emissive: keyColors[i],
      emissiveIntensity: 0.35
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.14, 8, 24), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(px, 2.05, pz);
    worldGroup.add(ring);

    const gemMat = new THREE.MeshStandardMaterial({
      color: keyColors[i],
      emissive: keyColors[i],
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.35,
      metalness: 0.4,
      roughness: 0.1
    });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), gemMat);
    gem.position.set(px, 4.0, pz);
    worldGroup.add(gem);

    const beamMat = new THREE.MeshBasicMaterial({
      color: keyColors[i],
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.2, 60, 12, 1, true), beamMat);
    beam.position.set(px, 32, pz);
    worldGroup.add(beam);

    keyPedestals.push({ ring, gem, beam, color: keyColors[i], unlocked: false });
  }

  // Helper para prédios com faixas neon
  function addNeonBuilding(x, z, w, d, h, accentMat = cyanEmissiveMat) {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0, z);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), darkMetalMat);
    body.position.y = h / 2;
    bGroup.add(body);

    // Faixa superior
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.55, d + 0.4), accentMat);
    topTrim.position.y = h - 0.8;
    bGroup.add(topTrim);

    // Faixas verticais nas quinas
    const stripGeo = new THREE.BoxGeometry(0.45, h, 0.45);
    const offsets = [
      [w / 2, d / 2],
      [-w / 2, d / 2],
      [w / 2, -d / 2],
      [-w / 2, -d / 2]
    ];
    offsets.forEach(([ox, oz]) => {
      const strip = new THREE.Mesh(stripGeo, accentMat);
      strip.position.set(ox, h / 2, oz);
      bGroup.add(strip);
    });

    worldGroup.add(bGroup);
    colliders.push({
      minX: x - w / 2 - 1.2,
      maxX: x + w / 2 + 1.2,
      minZ: z - d / 2 - 1.2,
      maxZ: z + d / 2 + 1.2
    });
  }

  // 4. SETOR NORTE (z: -140..-440) — Metrópole Neon
  const citySpots = [
    [-95, -175, 24, 24, 88],
    [95, -175, 24, 24, 96],
    [-130, -255, 28, 28, 125],
    [130, -255, 28, 28, 118],
    [-65, -310, 22, 22, 145],
    [65, -310, 22, 22, 152],
    [-145, -385, 32, 32, 110],
    [145, -385, 32, 32, 115],
    [0, -420, 44, 28, 175],
    [-210, -220, 26, 26, 78],
    [210, -220, 26, 26, 82]
  ];
  citySpots.forEach(([x, z, w, d, h], i) => {
    addNeonBuilding(x, z, w, d, h, i % 3 === 0 ? magentaEmissiveMat : cyanEmissiveMat);
  });

  // Ponte de luz aérea ligando torres da metrópole
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(110, 1.2, 8), cyanEmissiveMat);
  bridge.position.set(0, 64, -310);
  worldGroup.add(bridge);

  // 5. SETOR LESTE (x: 130..450) — Circuito Light Cycle (Arcos, Rampas, Boost Pads)
  for (let i = 0; i < 6; i++) {
    const ax = 155 + i * 52;
    const az = Math.sin(i * 0.65) * 48;
    const arch = new THREE.Group();
    arch.position.set(ax, 0, az);

    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 18, 1.6), darkMetalMat);
    leftPillar.position.set(0, 9, -15);
    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 18, 1.6), darkMetalMat);
    rightPillar.position.set(0, 9, 15);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.4, 32), cyanEmissiveMat);
    topBar.position.set(0, 18, 0);

    arch.add(leftPillar, rightPillar, topBar);
    worldGroup.add(arch);
  }

  // Rampas de salto e pads de turbo
  function addRamp(x, z, rotY = 0) {
    const w = 14;
    const l = 22;
    const h = 4.6;
    const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.7, l), darkMetalMat);
    rampMesh.position.set(x, h * 0.45, z);
    rampMesh.rotation.y = rotY;
    rampMesh.rotation.x = -0.21;
    worldGroup.add(rampMesh);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.35, l + 0.3), amberEmissiveMat);
    trim.position.copy(rampMesh.position);
    trim.position.y += 0.25;
    trim.rotation.copy(rampMesh.rotation);
    worldGroup.add(trim);

    ramps.push({ x, z, halfW: w / 2, halfL: l / 2, rotY, height: h });
  }

  addRamp(230, 0, -Math.PI / 2);
  addRamp(360, -35, -Math.PI / 2);

  const boostCoords = [
    [180, 0, 1, 0],
    [300, 12, 1, 0],
    [0, -190, 0, -1],
    [-170, 0, -1, 0]
  ];
  boostCoords.forEach(([x, z, dx, dz]) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 10), amberEmissiveMat);
    pad.position.set(x, 0.1, z);
    pad.rotation.y = Math.PI / 4;
    worldGroup.add(pad);
    boostPads.push({ x, z, radius: 7.5, dirX: dx, dirZ: dz });
  });

  // 6. SETOR OESTE (x: -170..-410) — 3 Torres de Segurança (Missão 2)
  const towerPositions = [
    [-210, -90],
    [-330, 15],
    [-225, 130]
  ];
  towerPositions.forEach(([tx, tz]) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 6.2, 52, 8), darkMetalMat);
    spire.position.y = 26;
    tGroup.add(spire);

    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xff5500,
      emissive: 0xff5500,
      emissiveIntensity: 2.2
    });
    const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(3.8, 0), coreMat);
    coreMesh.position.y = 5.5;
    tGroup.add(coreMesh);

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xff5500,
      emissive: 0xff5500,
      emissiveIntensity: 1.8
    });
    const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(12, 0.35, 10, 48), ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.5;
    tGroup.add(ringMesh);

    const topRing = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.28, 10, 32), ringMat);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = 44;
    tGroup.add(topRing);

    worldGroup.add(tGroup);
    colliders.push({ minX: tx - 4.8, maxX: tx + 4.8, minZ: tz - 4.8, maxZ: tz + 4.8 });
    towerObjects.push({ x: tx, z: tz, ringMesh, topRing, coreMesh, hacked: false });
  });

  // 7. SETOR SUL (z: 160..420) — Ruínas do Código & 3 Portais Multiverso OASIS
  const portalDefs = [
    { x: -85, z: 245, color: new THREE.Color(0x00f3ff) },
    { x: 0, z: 330, color: new THREE.Color(0xff00cc) },
    { x: 85, z: 245, color: new THREE.Color(0x00ff9d) }
  ];

  portalDefs.forEach((p, idx) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(p.x, 0, p.z);
    pGroup.rotation.y = idx === 0 ? 0.35 : idx === 2 ? -0.35 : 0;

    // Arco monolítico
    const left = new THREE.Mesh(new THREE.BoxGeometry(3.5, 28, 3.5), darkMetalMat);
    left.position.set(-11, 14, 0);
    const right = new THREE.Mesh(new THREE.BoxGeometry(3.5, 28, 3.5), darkMetalMat);
    right.position.set(11, 14, 0);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(26, 3.5, 4), darkMetalMat);
    lintel.position.set(0, 28, 0);
    pGroup.add(left, right, lintel);

    const frame = new THREE.Mesh(
      new THREE.TorusGeometry(10.2, 0.4, 12, 48),
      new THREE.MeshStandardMaterial({
        color: p.color,
        emissive: p.color,
        emissiveIntensity: 2.0
      })
    );
    frame.position.set(0, 14, 0);
    pGroup.add(frame);

    // Vórtice GLSL animado
    const vortexMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: p.color }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float angle = atan(p.y, p.x);
          float swirl = sin(angle * 5.0 + r * 12.0 - uTime * 4.0) * 0.5 + 0.5;
          float ring = smoothstep(1.0, 0.25, r) * (0.4 + 0.6 * swirl);
          float core = exp(-r * 3.5);
          vec3 col = uColor * (ring + core * 1.4);
          gl_FragColor = vec4(col, clamp(ring * 0.9, 0.0, 0.95));
        }
      `
    });
    const vortex = new THREE.Mesh(new THREE.CircleGeometry(9.8, 40), vortexMat);
    vortex.position.set(0, 14, 0);
    pGroup.add(vortex);

    worldGroup.add(pGroup);
    portalMeshes.push(vortexMat);
  });

  // 8. Mundo Vivo: 2 Recognizers gigantes patrulhando o céu + 2 Light Cycles IA
  const recognizers = [];
  for (let i = 0; i < 2; i++) {
    const rec = new THREE.Group();
    const legL = new THREE.Mesh(new THREE.BoxGeometry(5, 22, 6), darkMetalMat);
    legL.position.set(-14, 0, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(5, 22, 6), darkMetalMat);
    legR.position.set(14, 0, 0);
    const topArch = new THREE.Mesh(new THREE.BoxGeometry(34, 6, 8), darkMetalMat);
    topArch.position.set(0, 12, 0);
    const coreGlow = new THREE.Mesh(new THREE.BoxGeometry(28, 1.4, 8.4), amberEmissiveMat);
    coreGlow.position.set(0, 12, 0);
    rec.add(legL, legR, topArch, coreGlow);
    rec.position.set(i === 0 ? -150 : 180, 95 + i * 25, i === 0 ? -160 : 140);
    worldGroup.add(rec);
    recognizers.push({ mesh: rec, radius: 220 + i * 70, speed: 0.14 + i * 0.05, phase: i * Math.PI });
  }

  const aiCycles = [];
  const aiColors = [0xff7b00, 0xff00cc];
  for (let i = 0; i < 2; i++) {
    const ai = new THREE.Group();
    const cMat = new THREE.MeshStandardMaterial({
      color: aiColors[i],
      emissive: aiColors[i],
      emissiveIntensity: 2.0
    });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 3.6), darkMetalMat);
    chassis.position.y = 0.7;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 3.3), cMat);
    strip.position.y = 0.9;
    const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.14, 8, 20), cMat);
    w1.rotation.y = Math.PI / 2;
    w1.position.set(0, 0.65, 1.4);
    const w2 = w1.clone();
    w2.position.z = -1.4;
    ai.add(chassis, strip, w1, w2);
    worldGroup.add(ai);
    aiCycles.push({ mesh: ai, radius: 135 + i * 45, speed: 0.45 - i * 0.1, angle: i * 2.1 });
  }

  let masterFinaleActive = false;

  function setARVisibility(isAR) {
    worldGroup.visible = !isAR;
    skyGroup.visible = !isAR;
    scene.fog = isAR ? null : defaultFog;
  }

  function activateKeyPedestal(index) {
    const p = keyPedestals[index];
    if (!p || p.unlocked) return;
    p.unlocked = true;
    p.ring.material.emissiveIntensity = 2.4;
    p.gem.material.emissiveIntensity = 2.6;
    p.gem.material.opacity = 1.0;
    p.beam.material.opacity = 0.26;
  }

  function triggerMasterFinale() {
    masterFinaleActive = true;
    masterBeamMat.color.setHex(0xffdf70);
    masterBeamMat.opacity = 0.55;
  }

  function update(dt, elapsed, playerPos) {
    floorMat.uniforms.uTime.value = elapsed;
    if (playerPos) {
      floorMat.uniforms.uPlayerPos.value.copy(playerPos);
    }

    hubSpinRings.forEach((r, idx) => {
      r.rotation.z += dt * (0.45 + idx * 0.22);
      r.rotation.y += dt * (0.3 - idx * 0.1);
    });

    keyPedestals.forEach((p, i) => {
      p.gem.rotation.y += dt * (p.unlocked ? 2.1 : 0.7);
      p.gem.position.y = 4.0 + Math.sin(elapsed * 2.4 + i) * 0.35;
    });

    towerObjects.forEach((t) => {
      t.coreMesh.rotation.y += dt * 1.4;
      t.coreMesh.rotation.x += dt * 0.6;
      t.topRing.rotation.z += dt * 0.9;
    });

    portalMeshes.forEach((mat) => {
      mat.uniforms.uTime.value = elapsed;
    });

    recognizers.forEach((r) => {
      const ang = elapsed * r.speed + r.phase;
      const nx = Math.cos(ang) * r.radius;
      const nz = Math.sin(ang) * r.radius;
      const dx = -Math.sin(ang);
      const dz = Math.cos(ang);
      r.mesh.position.x = nx;
      r.mesh.position.z = nz;
      r.mesh.rotation.y = Math.atan2(dx, dz);
    });

    aiCycles.forEach((c) => {
      c.angle += dt * c.speed;
      const nx = Math.cos(c.angle) * c.radius;
      const nz = Math.sin(c.angle) * c.radius;
      const dx = -Math.sin(c.angle);
      const dz = Math.cos(c.angle);
      c.mesh.position.set(nx, 0.05, nz);
      c.mesh.rotation.y = Math.atan2(dx, dz);
    });

    if (masterFinaleActive) {
      const hue = (elapsed * 0.18) % 1;
      masterBeamMat.color.setHSL(hue, 0.9, 0.65);
    }
  }

  // 9. PORTAL MONUMENTAL "MUNDO 357" (Transição para Mundo Aberto RDR2 / GTA 6)
  const portal357Pos = new THREE.Vector3(36, 0, 10);
  const p357Group = new THREE.Group();
  p357Group.position.copy(portal357Pos);
  p357Group.lookAt(0, 0, 42);

  const p357Accent = new THREE.MeshStandardMaterial({
    color: 0x00ff9d,
    emissive: 0x00ff9d,
    emissiveIntensity: 2.1
  });
  const p357Gold = new THREE.MeshStandardMaterial({
    color: 0xffc13b,
    emissive: 0xffa600,
    emissiveIntensity: 1.7
  });

  const p357Base = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 9.2, 0.4, 24), darkMetalMat);
  p357Base.position.y = 0.2;
  const p357Left = new THREE.Mesh(new THREE.BoxGeometry(1.6, 12.5, 1.8), darkMetalMat);
  p357Left.position.set(-5.8, 6.25, 0);
  const p357Right = p357Left.clone();
  p357Right.position.x = 5.8;
  const p357Top = new THREE.Mesh(new THREE.BoxGeometry(13.8, 1.6, 2.0), darkMetalMat);
  p357Top.position.set(0, 12.6, 0);
  const p357TrimL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 12.5, 2.0), p357Accent);
  p357TrimL.position.set(-4.95, 6.25, 0);
  const p357TrimR = p357TrimL.clone();
  p357TrimR.position.x = 4.95;
  const p357TrimTop = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.28, 2.2), p357Gold);
  p357TrimTop.position.set(0, 13.45, 0);
  p357Group.add(p357Base, p357Left, p357Right, p357Top, p357TrimL, p357TrimR, p357TrimTop);

  // Placa luminosa "MUNDO 357" em cima do portal (frente e verso)
  const signTex357 = createPortalSignTexture('MUNDO 357', 'FRONTEIRA REALISTA • RDR2 / GTA', '#00ff9d');
  const signMat357 = new THREE.MeshBasicMaterial({ map: signTex357 });
  const signFront357 = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 3.05), signMat357);
  signFront357.position.set(0, 15.2, 0.45);
  const signBack357 = signFront357.clone();
  signBack357.position.z = -0.45;
  signBack357.rotation.y = Math.PI;
  p357Group.add(signFront357, signBack357);

  // Vórtice dimensional esmeralda/dourado dentro do portal
  const vortex357Mat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float sw = 0.5 + 0.5 * sin(ang * 5.0 + r * 11.0 - uTime * 4.2);
        vec3 col = mix(vec3(0.0, 1.0, 0.62), vec3(1.0, 0.78, 0.25), sw);
        float alpha = smoothstep(1.0, 0.22, r) * (0.45 + 0.45 * sw);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
  const vortex357 = new THREE.Mesh(new THREE.CircleGeometry(4.9, 40), vortex357Mat);
  vortex357.position.set(0, 6.2, 0);
  p357Group.add(vortex357);
  portalMeshes.push(vortex357Mat);

  worldGroup.add(p357Group);

  // 10. PORTAL MONUMENTAL "ARENA DE DISCOS" (Disc Wars Coliseu)
  const arenaPortalPos = new THREE.Vector3(-36, 0, 10);
  const pArenaGroup = new THREE.Group();
  pArenaGroup.position.copy(arenaPortalPos);
  pArenaGroup.lookAt(0, 0, 42);

  const pArenaBlue = new THREE.MeshStandardMaterial({
    color: 0x00e5ff,
    emissive: 0x00d9ff,
    emissiveIntensity: 2.2
  });
  const pArenaOrange = new THREE.MeshStandardMaterial({
    color: 0xff4500,
    emissive: 0xff3b00,
    emissiveIntensity: 2.0
  });

  const pABase = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 9.2, 0.4, 24), darkMetalMat);
  pABase.position.y = 0.2;
  const pALeft = new THREE.Mesh(new THREE.BoxGeometry(1.6, 12.5, 1.8), darkMetalMat);
  pALeft.position.set(-5.8, 6.25, 0);
  const pARight = pALeft.clone();
  pARight.position.x = 5.8;
  const pATop = new THREE.Mesh(new THREE.BoxGeometry(13.8, 1.6, 2.0), darkMetalMat);
  pATop.position.set(0, 12.6, 0);

  const pAHalo1 = new THREE.Mesh(new THREE.TorusGeometry(6.0, 0.16, 10, 48), pArenaBlue);
  pAHalo1.position.set(0, 6.2, 0);
  const pAHalo2 = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.12, 10, 48), pArenaOrange);
  pAHalo2.position.set(0, 6.2, 0);
  pArenaGroup.add(pABase, pALeft, pARight, pATop, pAHalo1, pAHalo2);

  const signTexArena = createPortalSignTexture('ARENA DE DISCOS', 'DISC WARS • DUELO REALISTA', '#00e5ff');
  const signMatArena = new THREE.MeshBasicMaterial({ map: signTexArena });
  const signFrontArena = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 3.05), signMatArena);
  signFrontArena.position.set(0, 15.2, 0.45);
  const signBackArena = signFrontArena.clone();
  signBackArena.position.z = -0.45;
  signBackArena.rotation.y = Math.PI;
  pArenaGroup.add(signFrontArena, signBackArena);

  const vortexArenaMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float sw = 0.5 + 0.5 * sin(ang * 6.0 + r * 13.0 - uTime * 4.8);
        vec3 col = mix(vec3(0.0, 0.88, 1.0), vec3(1.0, 0.25, 0.0), sw * 0.65);
        float alpha = smoothstep(1.0, 0.2, r) * (0.42 + 0.48 * sw);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
  const vortexArena = new THREE.Mesh(new THREE.CircleGeometry(4.9, 40), vortexArenaMat);
  vortexArena.position.set(0, 6.2, 0);
  pArenaGroup.add(vortexArena);
  portalMeshes.push(vortexArenaMat);

  worldGroup.add(pArenaGroup);

  return {
    worldGroup,
    skyGroup,
    floorMesh,
    colliders,
    ramps,
    boostPads,
    towerObjects,
    keyPedestals,
    portalMeshes,
    portal357Pos,
    arenaPortalPos,
    update,
    setARVisibility,
    activateKeyPedestal,
    triggerMasterFinale
  };
}
