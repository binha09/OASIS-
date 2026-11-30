import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { createRealisticAvatar } from './avatar.js';
import { createPortalSignTexture } from './world357.js';

export function createDiscArena(scene, player, audio, hud) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const ARENA_RADIUS = 27.5;
  const arenaFog = new THREE.FogExp2(0x020712, 0.005);

  // 1. Iluminação Cinematográfica de Estádio (Contraste Azul Gelo vs Laranja)
  const hemi = new THREE.HemisphereLight(0x88d8ff, 0x050e1c, 0.78);
  group.add(hemi);

  const topSpot = new THREE.DirectionalLight(0xc8f0ff, 1.9);
  topSpot.position.set(12, 52, 16);
  topSpot.castShadow = true;
  topSpot.shadow.mapSize.set(1024, 1024);
  topSpot.shadow.camera.near = 5;
  topSpot.shadow.camera.far = 110;
  const sd = 34;
  topSpot.shadow.camera.left = -sd;
  topSpot.shadow.camera.right = sd;
  topSpot.shadow.camera.top = sd;
  topSpot.shadow.camera.bottom = -sd;
  group.add(topSpot);

  const cyanRim = new THREE.PointLight(0x00e5ff, 3.8, 70, 1.4);
  cyanRim.position.set(-22, 14, -18);
  const orangeRim = new THREE.PointLight(0xff3b00, 3.8, 70, 1.4);
  orangeRim.position.set(22, 14, 18);
  group.add(cyanRim, orangeRim);

  // Materiais Arquitetônicos
  const darkSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0x060b14,
    metalness: 0.9,
    roughness: 0.16,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1
  });
  const iceNeonMat = new THREE.MeshStandardMaterial({
    color: 0x9ef6ff,
    emissive: 0x00d9ff,
    emissiveIntensity: 2.3,
    roughness: 0.15
  });
  const orangeNeonMat = new THREE.MeshStandardMaterial({
    color: 0xff5a1f,
    emissive: 0xff3b00,
    emissiveIntensity: 2.3,
    roughness: 0.15
  });

  // 2. Piso de Vidro Espelhado em Tempo Real (Reflector + Grade Etched Glass)
  const reflector = new Reflector(new THREE.CircleGeometry(ARENA_RADIUS, 64), {
    clipBias: 0.003,
    textureWidth: 1024,
    textureHeight: 1024,
    color: 0x264861,
    multisample: 0
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.y = -0.02;
  group.add(reflector);

  const glassFloorMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 }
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
      uniform float uPulse;
      varying vec3 vWorldPos;

      float gridLine(vec2 p, float scale, float w) {
        vec2 c = p / scale;
        vec2 g = abs(fract(c - 0.5) - 0.5) / fwidth(c);
        return 1.0 - min(min(g.x, g.y) / w, 1.0);
      }

      void main() {
        vec2 xz = vWorldPos.xz;
        float r = length(xz);
        if (r > 27.55) discard;

        float tileGrid = gridLine(xz, 4.0, 1.45);
        float subGrid = gridLine(xz, 2.0, 0.85);

        // Anéis concêntricos de combate no centro da arena
        float ring1 = exp(-abs(r - 6.0) * 5.0);
        float ring2 = exp(-abs(r - 14.0) * 4.5);
        float rimGlow = smoothstep(26.5, 27.5, r);

        float scan = 0.5 + 0.5 * sin(r * 0.45 - uTime * 2.4);

        vec3 glassTint = vec3(0.015, 0.065, 0.12);
        vec3 seamCol = vec3(0.45, 0.9, 1.0) * (tileGrid * 0.65 + subGrid * 0.16);
        vec3 duelRingCol = vec3(0.2, 0.88, 1.0) * (ring1 + ring2) * (0.65 + uPulse * 0.5);
        vec3 outerCol = vec3(0.55, 0.95, 1.0) * rimGlow * 1.1;

        vec3 col = glassTint + seamCol + duelRingCol + outerCol + vec3(0.0, 0.16, 0.28) * scan * 0.08;
        float alpha = clamp(0.14 + tileGrid * 0.36 + (ring1 + ring2) * 0.38 + rimGlow * 0.55, 0.12, 0.72);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
  const glassOverlay = new THREE.Mesh(new THREE.CircleGeometry(ARENA_RADIUS + 0.1, 64), glassFloorMat);
  glassOverlay.rotation.x = -Math.PI / 2;
  glassOverlay.position.y = 0.02;
  group.add(glassOverlay);

  // Aro metálico da plataforma suspensa + abismo estrutural abaixo
  const rimOuter = new THREE.Mesh(new THREE.TorusGeometry(ARENA_RADIUS + 0.55, 0.65, 14, 64), darkSteelMat);
  rimOuter.rotation.x = Math.PI / 2;
  rimOuter.position.y = -0.15;
  const rimNeon = new THREE.Mesh(new THREE.TorusGeometry(ARENA_RADIUS + 0.1, 0.14, 10, 64), iceNeonMat);
  rimNeon.rotation.x = Math.PI / 2;
  rimNeon.position.y = 0.25;
  group.add(rimOuter, rimNeon);

  // Estrutura inferior e feixes subindo do abismo
  const underHull = new THREE.Mesh(new THREE.CylinderGeometry(27.5, 16.0, 5.5, 36), darkSteelMat);
  underHull.position.y = -3.0;
  group.add(underHull);

  const abyssLightMat = new THREE.MeshBasicMaterial({
    color: 0x00d9ff,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.8, 46, 12, 1, true), abyssLightMat);
    shaft.position.set(Math.cos(a) * 33, -22, Math.sin(a) * 33);
    group.add(shaft);
  }

  // 3. Coliseu Circular de 4 Andares + Costelas Estruturais
  const tierDefs = [
    { r: 39, y: 2.5, h: 4.5 },
    { r: 45, y: 11.5, h: 4.5 },
    { r: 51, y: 20.5, h: 4.5 },
    { r: 57, y: 29.5, h: 4.5 }
  ];

  tierDefs.forEach((t) => {
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(t.r + 3.5, t.r, t.h, 48, 1, true),
      darkSteelMat
    );
    deck.material = new THREE.MeshPhysicalMaterial({
      color: 0x060b14,
      metalness: 0.88,
      roughness: 0.22,
      side: THREE.DoubleSide
    });
    deck.position.y = t.y;
    group.add(deck);

    const rail = new THREE.Mesh(new THREE.TorusGeometry(t.r - 0.3, 0.22, 8, 64), iceNeonMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = t.y + t.h * 0.48;
    group.add(rail);
  });

  // 24 Costelas curvas do estádio subindo até o teto luminoso
  for (let i = 0; i < 24; i++) {
    const ang = (i * Math.PI * 2) / 24;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.4, 56, 2.8), darkSteelMat);
    rib.position.set(Math.cos(ang) * 60, 22, Math.sin(ang) * 60);
    rib.rotation.y = -ang;
    rib.rotation.z = 0.2;
    group.add(rib);

    const ribStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 54, 0.24), iceNeonMat);
    ribStrip.position.set(Math.cos(ang) * 58.6, 22, Math.sin(ang) * 58.6);
    ribStrip.rotation.y = -ang;
    ribStrip.rotation.z = 0.2;
    group.add(ribStrip);
  }

  // Halo luminoso suspenso no teto + letreiros DISC WARS
  const ceilingRing1 = new THREE.Mesh(new THREE.TorusGeometry(34, 0.65, 12, 64), iceNeonMat);
  ceilingRing1.rotation.x = Math.PI / 2;
  ceilingRing1.position.y = 43;
  const ceilingRing2 = new THREE.Mesh(new THREE.TorusGeometry(24, 0.35, 10, 64), orangeNeonMat);
  ceilingRing2.rotation.x = Math.PI / 2;
  ceilingRing2.position.y = 45;
  group.add(ceilingRing1, ceilingRing2);

  const arenaBannerTex = createPortalSignTexture('DISC WARS', 'ARENA DE DISCOS • COMBATE', '#00e5ff');
  const arenaBannerMat = new THREE.MeshBasicMaterial({ map: arenaBannerTex, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.5), arenaBannerMat);
    plaque.position.set(Math.sin(ang) * 44, 38, Math.cos(ang) * 44);
    plaque.lookAt(0, 38, 0);
    group.add(plaque);
  }

  // 4. ~1.200 Espectadores Luminosos Instanciados nas Arquibancadas
  const specCount = 1200;
  const specGeo = new THREE.CapsuleGeometry(0.24, 0.95, 4, 6);
  const specMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const spectatorsInst = new THREE.InstancedMesh(specGeo, specMat, specCount);
  const sDummy = new THREE.Object3D();
  const cWhite = new THREE.Color(0x9beeff);
  const cCyan = new THREE.Color(0x00d9ff);
  const cOrange = new THREE.Color(0xff5a1f);
  const cDim = new THREE.Color(0x284e66);

  let sIdx = 0;
  tierDefs.forEach((t, tIdx) => {
    const perTier = 300;
    for (let j = 0; j < perTier && sIdx < specCount; j++) {
      const ang = (j / perTier) * Math.PI * 2 + tIdx * 0.08;
      const rad = t.r + 0.8 + (j % 2) * 1.1;
      sDummy.position.set(Math.cos(ang) * rad, t.y + 1.4 + (j % 2) * 0.8, Math.sin(ang) * rad);
      sDummy.lookAt(0, t.y + 1.4, 0);
      sDummy.scale.setScalar(0.85 + (j % 3) * 0.1);
      sDummy.updateMatrix();
      spectatorsInst.setMatrixAt(sIdx, sDummy.matrix);

      const pick = j % 11 === 0 ? cOrange : j % 3 === 0 ? cCyan : j % 2 === 0 ? cWhite : cDim;
      spectatorsInst.setColorAt(sIdx, pick);
      sIdx++;
    }
  });
  spectatorsInst.instanceColor.needsUpdate = true;
  group.add(spectatorsInst);

  // 5. 12 Holofotes Volumétricos (Fresnel Cone Shader — sem bordas duras)
  const coneGeo = new THREE.ConeGeometry(8.5, 48, 28, 1, true);
  coneGeo.translate(0, -24, 0);
  const spotMat = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0x55d8ff) },
      uIntensity: { value: 0.075 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 2.1);
        float verticalFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
        float alpha = fresnel * verticalFade * uIntensity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });

  const spotlights = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i * Math.PI * 2) / 12;
    const beam = new THREE.Mesh(coneGeo, spotMat);
    beam.position.set(Math.cos(ang) * 35, 44, Math.sin(ang) * 35);
    beam.lookAt(Math.cos(ang + 0.4) * 10, 0, Math.sin(ang + 0.4) * 10);
    beam.rotateX(-Math.PI / 2);
    group.add(beam);
    spotlights.push({ mesh: beam, baseAng: ang });
  }

  // Poeira digital flutuante sob os holofotes
  const moteCount = 320;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 28;
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = 0.5 + Math.random() * 26;
    motePos[i * 3 + 2] = Math.sin(a) * r;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motePoints = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      color: 0x9ef6ff,
      size: 0.24,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending
    })
  );
  group.add(motePoints);

  // 6. Placas de Vidro Destrutíveis (De-Rez) & Paredes Defletoras Táticas
  const tiles = [];
  const tileCoords = [
    [-10, -10], [10, -10], [-10, 10], [10, 10],
    [0, -14], [0, 14], [-15, 0], [15, 0],
    [-6, 0], [6, 0]
  ];
  tileCoords.forEach(([tx, tz]) => {
    const tMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d3a54,
      emissive: 0x00a8cc,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.65,
      roughness: 0.1,
      metalness: 0.3
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 3.8), tMat);
    mesh.position.set(tx, 0.08, tz);
    group.add(mesh);

    const frame = new THREE.Mesh(
      new THREE.RingGeometry(2.1, 2.35, 4),
      new THREE.MeshBasicMaterial({ color: 0xff5a1f, side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    frame.rotation.x = -Math.PI / 2;
    frame.rotation.z = Math.PI / 4;
    frame.position.set(tx, 0.05, tz);
    group.add(frame);

    tiles.push({ mesh, frame, x: tx, z: tz, brokenTimer: 0 });
  });

  // 4 Paredes Defletoras (sobem nos Rounds 2 e 3)
  const coverWalls = [];
  const coverCoords = [
    [-9, -4, 0.4],
    [9, -4, -0.4],
    [-9, 6, -0.4],
    [9, 6, 0.4]
  ];
  coverCoords.forEach(([cx, cz, ry]) => {
    const wMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 2.3, 0.28),
      new THREE.MeshPhysicalMaterial({
        color: 0x00c8ff,
        emissive: 0x006699,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.48,
        roughness: 0.1
      })
    );
    wMesh.position.set(cx, -1.6, cz);
    wMesh.rotation.y = ry;
    group.add(wMesh);
    coverWalls.push({ mesh: wMesh, x: cx, z: cz, ry });
  });

  // Portal de saída no fundo da Arena (0, 0, 26.2)
  const exitGatePos = new THREE.Vector3(0, 0, 25.8);
  const exitArch = new THREE.Group();
  exitArch.position.set(0, 0, 26.8);
  const eL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.2, 0.6), darkSteelMat);
  eL.position.set(-2.2, 2.1, 0);
  const eR = eL.clone();
  eR.position.x = 2.2;
  const eTop = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.5, 0.7), iceNeonMat);
  eTop.position.set(0, 4.3, 0);
  const eSignTex = createPortalSignTexture('SAIR ARENA', 'VOLTAR PARA THE GRID', '#00f3ff');
  const eSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 1.15),
    new THREE.MeshBasicMaterial({ map: eSignTex, side: THREE.DoubleSide })
  );
  eSign.position.set(0, 5.2, 0);
  exitArch.add(eL, eR, eTop, eSign);
  group.add(exitArch);

  // 7. Voxels de Estilhaçamento (De-Rez Crystalline Cubes)
  const voxelBursts = [];
  function spawnVoxelShatter(pos, colorHex = 0xff5500, count = 28) {
    const geo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 2.0,
      transparent: true,
      opacity: 1
    });
    const list = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 1.1, Math.random() * 1.3, (Math.random() - 0.5) * 1.1));
      group.add(m);
      list.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 14, 3 + Math.random() * 9, (Math.random() - 0.5) * 14),
        rot: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8)
      });
    }
    voxelBursts.push({ list, mat, geo, life: 1.4, maxLife: 1.4 });
  }

  function shatterNearestTile(pos) {
    let best = null;
    let bestDist = 7.5;
    tiles.forEach((t) => {
      if (t.brokenTimer > 0) return;
      const d = Math.hypot(pos.x - t.x, pos.z - t.z);
      if (d < bestDist) {
        bestDist = d;
        best = t;
      }
    });
    if (best) {
      best.brokenTimer = 6.5;
      best.mesh.visible = false;
      best.frame.material.opacity = 0.85;
      spawnVoxelShatter(new THREE.Vector3(best.x, 0.2, best.z), 0x00e5ff, 18);
      audio.playTileShatter();
    }
  }

  // 8. Oponente Boss: RINZLER / CLU (Avatar Humano Realista Preto + Laranja)
  const bossAvatar = createRealisticAvatar({
    skinTone: '#b07752',
    hairStyle: 'helmet',
    outfit: 'tron',
    outfitColor: '#090c12',
    accentColor: '#ff3b00',
    bodyBuild: 'athletic',
    accessory: 'disc'
  });
  const bossRoot = new THREE.Group();
  bossRoot.add(bossAvatar.group);
  group.add(bossRoot);

  const bossLight = new THREE.PointLight(0xff3b00, 4.8, 22, 1.4);
  bossLight.position.set(0, 1.5, 0);
  bossRoot.add(bossLight);

  const enemyDiscs = [];
  const bossTarget = {
    id: 'arena-boss',
    type: 'arena-boss',
    position: new THREE.Vector3(0, 1.3, -14),
    radius: 1.5,
    color: 0xff3b00,
    active: true
  };
  const discTargets = [bossTarget];

  // Estado do Duelo
  let round = 1;
  let bossHp = 4;
  let bossMaxHp = 4;
  let playerHp = 100;
  let bossStrafeDir = 1;
  let bossStrafeTimer = 2.0;
  let bossThrowCooldown = 2.2;
  let bossVelY = 0;
  let bossRoundPause = 0;
  let crowdFlash = 0;
  let bossAnimTime = 0;

  const ROUND_CONFIGS = [
    { name: 'RINZLER • GUARDIÃO', hp: 4, speed: 6.8, throwRate: 2.3, doubleThrow: false },
    { name: 'RINZLER • DISCO DUPLO', hp: 5, speed: 8.6, throwRate: 1.75, doubleThrow: true },
    { name: 'CLU • CAMPEÃO DA ARENA', hp: 6, speed: 9.8, throwRate: 1.45, doubleThrow: true }
  ];

  function clearEnemyDiscs() {
    enemyDiscs.forEach((d) => group.remove(d.mesh));
    enemyDiscs.length = 0;
  }

  function startDuel(roundNum = 1) {
    round = Math.max(1, Math.min(3, roundNum));
    const cfg = ROUND_CONFIGS[round - 1];
    bossHp = cfg.hp;
    bossMaxHp = cfg.hp;
    playerHp = 100;
    bossRoundPause = 0;
    bossThrowCooldown = 1.6;
    bossRoot.visible = true;
    bossRoot.position.set(0, 0, -14);
    bossTarget.active = true;
    clearEnemyDiscs();

    tiles.forEach((t) => {
      t.brokenTimer = 0;
      t.mesh.visible = true;
      t.frame.material.opacity = 0;
    });

    hud.updateArenaHUD({
      round,
      bossName: cfg.name,
      bossHp,
      bossMaxHp,
      playerHp,
      statusText: `ROUND ${round}/3 — COMBATE!`
    });
    hud.showToast(`DISC WARS // ROUND ${round}: ${cfg.name}`, 'gold');
  }

  function spawnEnemyDisc(angleOffset = 0) {
    const dGroup = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.085, 8, 24), orangeNeonMat);
    ring.rotation.x = Math.PI / 2;
    const core = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.32, 16),
      new THREE.MeshBasicMaterial({ color: 0xffd2a6, side: THREE.DoubleSide })
    );
    core.rotation.x = Math.PI / 2;
    const dLight = new THREE.PointLight(0xff3b00, 3.6, 16, 1.5);
    dGroup.add(ring, core, dLight);

    const start = bossRoot.position.clone().add(new THREE.Vector3(0, 1.45, 0));
    dGroup.position.copy(start);
    group.add(dGroup);

    const dir = player.position.clone().add(new THREE.Vector3(0, 1.25, 0)).sub(start).normalize();
    if (angleOffset !== 0) {
      dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleOffset);
    }

    enemyDiscs.push({
      mesh: dGroup,
      dir,
      bounces: 0,
      life: 4.5,
      speed: 26 + round * 3
    });
    audio.playDiscThrow();
  }

  function onDiscHit(target) {
    if (!group.visible || !target || !target.active || bossRoundPause > 0) return;
    if (target.id === 'arena-boss') {
      bossHp = Math.max(0, bossHp - 1);
      crowdFlash = 1.0;
      player.addCameraShake(0.32);
      spawnVoxelShatter(bossRoot.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xff4500, 22);
      shatterNearestTile(bossRoot.position);

      const cfg = ROUND_CONFIGS[round - 1];
      hud.updateArenaHUD({
        round,
        bossName: cfg.name,
        bossHp,
        bossMaxHp,
        playerHp
      });

      if (bossHp <= 0) {
        bossTarget.active = false;
        bossRoot.visible = false;
        clearEnemyDiscs();
        spawnVoxelShatter(bossRoot.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xff5a1f, 64);
        audio.playCrowdCheer();
        player.addCameraShake(0.65);

        if (round < 3) {
          bossRoundPause = 3.0;
          hud.showToast(`ROUND ${round} VENCIDO! PREPARANDO ROUND ${round + 1}...`, 'gold');
        } else {
          bossRoundPause = 4.2;
          hud.showToast('CAMPEÃO DA ARENA DE DISCOS! (+1500 CR)', 'gold');
        }
      }
    }
  }

  function setActive(active) {
    group.visible = active;
    scene.fog = active ? arenaFog : null;
    if (active) {
      startDuel(1);
    } else {
      clearEnemyDiscs();
    }
  }

  function update(dt, elapsed, playerActiveDiscs = []) {
    if (!group.visible) return;

    glassFloorMat.uniforms.uTime.value = elapsed;
    crowdFlash = Math.max(0, crowdFlash - dt * 1.8);
    glassFloorMat.uniforms.uPulse.value = crowdFlash;
    spotMat.uniforms.uIntensity.value = 0.075 + crowdFlash * 0.08;

    // Holofotes varrendo suavemente a arena
    spotlights.forEach((sp, i) => {
      const sway = Math.sin(elapsed * 0.75 + i * 1.3) * 0.18;
      sp.mesh.rotation.z = sway;
    });

    // Paredes defletoras sobem nos rounds 2 e 3
    const targetWallY = round >= 2 ? 1.15 : -1.6;
    coverWalls.forEach((cw) => {
      cw.mesh.position.y = THREE.MathUtils.lerp(cw.mesh.position.y, targetWallY, Math.min(1, dt * 4));
    });

    // Regeneração das placas de vidro quebradas
    tiles.forEach((t) => {
      if (t.brokenTimer > 0) {
        t.brokenTimer = Math.max(0, t.brokenTimer - dt);
        if (t.brokenTimer === 0) {
          t.mesh.visible = true;
          t.frame.material.opacity = 0;
        }
      }
    });

    // Voxels quicando no piso espelhado
    for (let i = voxelBursts.length - 1; i >= 0; i--) {
      const vb = voxelBursts[i];
      vb.life -= dt;
      vb.list.forEach((v) => {
        v.vel.y -= 24 * dt;
        v.mesh.position.addScaledVector(v.vel, dt);
        if (v.mesh.position.y < 0.12) {
          v.mesh.position.y = 0.12;
          v.vel.y *= -0.48;
          v.vel.x *= 0.8;
          v.vel.z *= 0.8;
        }
        v.mesh.rotation.x += v.rot.x * dt;
        v.mesh.rotation.y += v.rot.y * dt;
      });
      vb.mat.opacity = Math.max(0, vb.life / vb.maxLife);
      if (vb.life <= 0) {
        vb.list.forEach((v) => group.remove(v.mesh));
        vb.geo.dispose();
        vb.mat.dispose();
        voxelBursts.splice(i, 1);
      }
    }

    // Pausa entre rounds
    if (bossRoundPause > 0) {
      bossRoundPause -= dt;
      if (bossRoundPause <= 0) {
        startDuel(round < 3 ? round + 1 : 1);
      }
      return;
    }

    // IA do Boss
    const cfg = ROUND_CONFIGS[round - 1];
    bossStrafeTimer -= dt;
    if (bossStrafeTimer <= 0) {
      bossStrafeDir = Math.random() < 0.5 ? -1 : 1;
      bossStrafeTimer = 1.2 + Math.random() * 1.4;
      if (Math.random() < 0.35 && bossRoot.position.y <= 0.05) {
        bossVelY = 8.5;
      }
    }

    const toPlayer = player.position.clone().sub(bossRoot.position);
    toPlayer.y = 0;
    const distP = Math.max(0.1, toPlayer.length());
    toPlayer.normalize();
    const tangent = new THREE.Vector3(-toPlayer.z, 0, toPlayer.x).multiplyScalar(bossStrafeDir);

    const radialPush = distP > 15 ? 0.55 : distP < 9 ? -0.65 : 0;
    const moveVec = tangent.multiplyScalar(cfg.speed).addScaledVector(toPlayer, radialPush * cfg.speed);
    bossRoot.position.addScaledVector(moveVec, dt);

    // Mantém Boss na arena circular
    const bDist = Math.hypot(bossRoot.position.x, bossRoot.position.z);
    if (bDist > 23.5) {
      bossRoot.position.x *= 23.5 / bDist;
      bossRoot.position.z *= 23.5 / bDist;
    }

    bossVelY -= 24 * dt;
    bossRoot.position.y = Math.max(0, bossRoot.position.y + bossVelY * dt);
    if (bossRoot.position.y === 0) bossVelY = 0;

    bossRoot.rotation.y = Math.atan2(-toPlayer.x, -toPlayer.z);
    bossAnimTime += dt * 9;
    bossAvatar.setPose(bossRoot.position.y > 0.2 ? 'jump' : 'run', bossAnimTime, 0.9, 0);
    bossTarget.position.set(bossRoot.position.x, bossRoot.position.y + 1.2, bossRoot.position.z);

    // Arremesso do Disco Laranja do Boss
    bossThrowCooldown -= dt;
    if (bossThrowCooldown <= 0) {
      bossThrowCooldown = cfg.throwRate;
      spawnEnemyDisc(0);
      if (cfg.doubleThrow) {
        spawnEnemyDisc(0.24);
      }
    }

    // Atualiza Discos Inimigos (Ricochete + Clash no ar + Dano no Jogador)
    for (let i = enemyDiscs.length - 1; i >= 0; i--) {
      const ed = enemyDiscs[i];
      ed.life -= dt;
      ed.mesh.rotation.y += dt * 18;
      ed.mesh.position.addScaledVector(ed.dir, ed.speed * dt);

      // Ricochete na parede circular da arena
      const rHoriz = Math.hypot(ed.mesh.position.x, ed.mesh.position.z);
      if (rHoriz >= 26.6 && ed.bounces < 2) {
        const nx = ed.mesh.position.x / rHoriz;
        const nz = ed.mesh.position.z / rHoriz;
        const dot = ed.dir.x * nx + ed.dir.z * nz;
        if (dot > 0) {
          ed.dir.x -= 2 * dot * nx;
          ed.dir.z -= 2 * dot * nz;
          ed.dir.normalize();
          ed.bounces++;
          audio.playDiscRicochet();
        }
      }

      // Colisão Disco-contra-Disco no ar!
      let clashed = false;
      for (let p = 0; p < playerActiveDiscs.length; p++) {
        const pd = playerActiveDiscs[p];
        if (ed.mesh.position.distanceTo(pd.mesh.position) < 2.2) {
          spawnVoxelShatter(ed.mesh.position, 0x9ef6ff, 20);
          audio.playDiscClash();
          player.addCameraShake(0.25);
          crowdFlash = 0.85;
          group.remove(ed.mesh);
          enemyDiscs.splice(i, 1);
          clashed = true;
          break;
        }
      }
      if (clashed) continue;

      // Acerto no jogador (esquiva com Shift protege!)
      const pChest = player.position.clone().add(new THREE.Vector3(0, 1.2, 0));
      if (!player.isDashing && ed.mesh.position.distanceTo(pChest) < 1.35) {
        group.remove(ed.mesh);
        enemyDiscs.splice(i, 1);
        playerHp = Math.max(0, playerHp - 25);
        audio.playDamageHit();
        player.addCameraShake(0.45);
        hud.flashDamage();
        shatterNearestTile(player.position);

        hud.updateArenaHUD({
          round,
          bossName: cfg.name,
          bossHp,
          bossMaxHp,
          playerHp
        });

        if (playerHp <= 0) {
          hud.showToast('ESCUDO ROMPIDO! REINICIANDO ROUND...');
          startDuel(round);
          return;
        }
        continue;
      }

      if (ed.life <= 0) {
        group.remove(ed.mesh);
        enemyDiscs.splice(i, 1);
      }
    }
  }

  return {
    group,
    discTargets,
    onDiscHit,
    exitGatePos,
    setActive,
    startDuel,
    update
  };
}
