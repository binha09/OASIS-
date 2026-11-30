import * as THREE from 'three';

const WATER_LEVEL = -1.6;

export function createPortalSignTexture(title, subtitle, accentColor = '#00f3ff') {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#060c18';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, c.width - 24, c.height - 24);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.shadowColor = accentColor;
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 108px Orbitron, system-ui, sans-serif';
  ctx.fillText(title, c.width / 2, 108);

  ctx.shadowBlur = 10;
  ctx.fillStyle = accentColor;
  ctx.font = '700 32px Rajdhani, system-ui, sans-serif';
  ctx.fillText(subtitle, c.width / 2, 198);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Função suave estilo smoothstep
function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Linha central do rio sinuoso
function getRiverCenterZ(x) {
  return 72 + Math.sin(x * 0.014) * 34 + Math.cos(x * 0.006) * 14;
}

// Linha central da estrada de terra
function getRoadCenterX(z) {
  return 10 - Math.sin((z - 72) * 0.018) * 18;
}

function isOnDirtRoad(x, z) {
  const roadX = getRoadCenterX(z);
  const distMain = Math.abs(x - roadX);
  // Ramal para o Rancho (-36, -22)
  const ranchBranchDist =
    z > -32 && z < 8 ? Math.abs(z - (-14 + (x + 10) * 0.25)) : 999;
  const onBranch = x > -38 && x < 12 && ranchBranchDist < 4.8;
  return distMain < 5.2 || onBranch;
}

function getBridgeDeckHeight(x, z) {
  const rz = getRiverCenterZ(10);
  if (Math.abs(x - 10) < 5.6 && z > rz - 24 && z < rz + 24) {
    return 1.35;
  }
  return null;
}

export function getTerrainHeightRaw(x, z) {
  // Ondulação base natural
  const hills =
    Math.sin(x * 0.016) * Math.cos(z * 0.015) * 6.5 +
    Math.sin(x * 0.038 + 1.1) * Math.sin(z * 0.034 - 0.6) * 2.4 +
    Math.cos((x + z) * 0.009) * 5.2;

  // Montanhas periféricas cinematográficas
  const distCenter = Math.hypot(x, z);
  const mountainRing = smoothstep(230, 480, distCenter) * 32.0;

  // Clareira plana ao redor do spawn/portal e rancho
  const distSpawn = Math.hypot(x + 8, z + 2);
  const clearFlat = 1 - smoothstep(28, 88, distSpawn);

  let h = hills * (1 - clearFlat * 0.85) + mountainRing * (0.5 + 0.5 * Math.sin(x * 0.02 + z * 0.02));

  // Vale do rio
  const riverZ = getRiverCenterZ(x);
  const distRiver = Math.abs(z - riverZ);
  if (distRiver < 34) {
    const carve = 1 - smoothstep(10, 34, distRiver);
    h = THREE.MathUtils.lerp(h, -4.4, carve);
  }

  // Suaviza levemente a estrada de terra
  if (isOnDirtRoad(x, z) && distRiver > 18) {
    h = THREE.MathUtils.lerp(h, Math.max(0.2, h * 0.72), 0.45);
  }

  return h;
}

export function getTerrainHeight(x, z) {
  const bridgeH = getBridgeDeckHeight(x, z);
  const raw = getTerrainHeightRaw(x, z);
  if (bridgeH !== null) return Math.max(raw, bridgeH);
  return raw;
}

export function getTerrainNormal(x, z) {
  const eps = 0.8;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);
  return new THREE.Vector3(hL - hR, 2 * eps, hD - hU).normalize();
}

function createOrganicGroundTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#c8c4b8';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const s = 1 + Math.random() * 3.2;
    const v = 165 + Math.floor(Math.random() * 75);
    ctx.fillStyle = `rgb(${v}, ${v - 4}, ${v - 12})`;
    ctx.fillRect(x, y, s, s);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(90, 90);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWorld357(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const colliders = [];
  const defaultFog = new THREE.FogExp2(0xc7a37e, 0.00165);

  // 1. Céu Golden Hour estilo Red Dead Redemption 2
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.55, 0.24, -0.78).normalize() }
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
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);

        vec3 zenith = vec3(0.14, 0.26, 0.46);
        vec3 midSky = vec3(0.52, 0.62, 0.72);
        vec3 horizon = vec3(0.95, 0.73, 0.50);

        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.26, h));
        col = mix(col, zenith, smoothstep(0.26, 0.88, h));

        // Disco solar e halo dourado
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += vec3(1.0, 0.65, 0.30) * pow(sunAmt, 10.0) * 0.48;
        col += vec3(1.0, 0.92, 0.75) * smoothstep(0.996, 0.9992, sunAmt) * 1.4;

        // Nuvens suaves ao entardecer
        float cloudWave = sin(dir.x * 7.0 + uTime * 0.03) * cos(dir.z * 6.0 - uTime * 0.02);
        float cloudMask = smoothstep(0.08, 0.38, h) * smoothstep(0.75, 0.25, h);
        col = mix(col, vec3(0.98, 0.84, 0.68), max(0.0, cloudWave) * 0.22 * cloudMask);

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(920, 32, 20), skyMat);
  group.add(skyDome);

  // 2. Iluminação Solar com Sombras Suaves em Tempo Real
  const hemiLight = new THREE.HemisphereLight(0xffe6bf, 0x3b4e2b, 0.85);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffdfb0, 2.3);
  sunLight.position.set(110, 88, -140);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 420;
  const d = 95;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0006;
  group.add(sunLight);
  group.add(sunLight.target);

  // 3. Terreno 3D Texturizado (180x180)
  const terrainSize = 1080;
  const segs = 180;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const colGrass = new THREE.Color('#3b5d2b');
  const colDryGrass = new THREE.Color('#707436');
  const colDirt = new THREE.Color('#6f4d32');
  const colSand = new THREE.Color('#8f7b5b');
  const colRock = new THREE.Color('#5a5652');
  const tmpCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const h = getTerrainHeightRaw(x, z);
    posAttr.setY(i, h);
  }
  terrainGeo.computeVertexNormals();
  const normAttr = terrainGeo.attributes.normal;

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = posAttr.getY(i);
    const ny = normAttr.getY(i);

    const patch = 0.5 + 0.5 * Math.sin(x * 0.045 + Math.cos(z * 0.04));
    tmpCol.copy(colGrass).lerp(colDryGrass, patch * 0.55);

    if (y < WATER_LEVEL + 1.2) {
      tmpCol.lerp(colSand, 0.82);
    } else if (isOnDirtRoad(x, z)) {
      tmpCol.lerp(colDirt, 0.88);
    }

    if (ny < 0.83 || y > 22) {
      const rockMix = smoothstep(0.84, 0.65, ny) * 0.8 + smoothstep(22, 34, y) * 0.6;
      tmpCol.lerp(colRock, Math.min(1, rockMix));
    }

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const groundTex = createOrganicGroundTexture();
  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: groundTex,
    roughness: 0.93,
    metalness: 0.02
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 4. Rio Animado com Reflexos Dourados
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.55, 0.24, -0.78).normalize() }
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
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;
      void main() {
        vec2 p = vWorldPos.xz;
        float w1 = sin(p.x * 0.42 + uTime * 2.1) * cos(p.y * 0.35 - uTime * 1.4);
        float w2 = sin((p.x + p.y) * 0.8 - uTime * 3.0);
        vec3 normal = normalize(vec3(w1 * 0.09 + w2 * 0.05, 1.0, w1 * 0.08));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);

        vec3 deepCol = vec3(0.08, 0.22, 0.27);
        vec3 skyRef = vec3(0.75, 0.62, 0.48);
        vec3 col = mix(deepCol, skyRef, fresnel * 0.68);

        vec3 halfDir = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(normal, halfDir), 0.0), 48.0);
        col += vec3(1.0, 0.85, 0.55) * spec * 0.95;

        gl_FragColor = vec4(col, 0.82);
      }
    `
  });
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(1080, 1080, 1, 1), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = WATER_LEVEL;
  group.add(waterPlane);

  // 5. Árvores Realistas (InstancedMesh: Pinheiros & Carvalhos)
  const pinePositions = [];
  const oakPositions = [];
  let seed = 1337;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  for (let i = 0; i < 420; i++) {
    const tx = (rand() - 0.5) * 760;
    const tz = (rand() - 0.5) * 760;
    const distRanch = Math.hypot(tx + 36, tz + 22);
    const distSpawn = Math.hypot(tx, tz - 10);
    const riverDist = Math.abs(tz - getRiverCenterZ(tx));
    const h = getTerrainHeightRaw(tx, tz);

    if (
      distRanch < 28 ||
      distSpawn < 24 ||
      riverDist < 17 ||
      isOnDirtRoad(tx, tz) ||
      h < WATER_LEVEL + 0.8
    ) {
      continue;
    }

    const scale = 0.8 + rand() * 0.95;
    if (rand() < 0.62) {
      pinePositions.push({ x: tx, y: h, z: tz, s: scale, rot: rand() * Math.PI * 2 });
    } else {
      oakPositions.push({ x: tx, y: h, z: tz, s: scale, rot: rand() * Math.PI * 2 });
    }
    colliders.push({
      minX: tx - 0.85 * scale,
      maxX: tx + 0.85 * scale,
      minZ: tz - 0.85 * scale,
      maxZ: tz + 0.85 * scale
    });
  }

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x4b3321, roughness: 0.92 });
  const pineLeafMat = new THREE.MeshStandardMaterial({ color: 0x1e4324, roughness: 0.86 });
  const oakLeafMat = new THREE.MeshStandardMaterial({ color: 0x3b6327, roughness: 0.84 });

  if (pinePositions.length > 0) {
    const pCount = pinePositions.length;
    const trunkGeo = new THREE.CylinderGeometry(0.32, 0.52, 5.2, 7);
    trunkGeo.translate(0, 2.6, 0);
    const cone1Geo = new THREE.ConeGeometry(2.6, 4.8, 8);
    cone1Geo.translate(0, 5.2, 0);
    const cone2Geo = new THREE.ConeGeometry(2.05, 4.3, 8);
    cone2Geo.translate(0, 7.6, 0);
    const cone3Geo = new THREE.ConeGeometry(1.35, 3.6, 8);
    cone3Geo.translate(0, 9.8, 0);

    const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, pCount);
    const c1 = new THREE.InstancedMesh(cone1Geo, pineLeafMat, pCount);
    const c2 = new THREE.InstancedMesh(cone2Geo, pineLeafMat, pCount);
    const c3 = new THREE.InstancedMesh(cone3Geo, pineLeafMat, pCount);
    [trunks, c1, c2, c3].forEach((im) => {
      im.castShadow = true;
      im.receiveShadow = true;
      group.add(im);
    });

    const dummy = new THREE.Object3D();
    pinePositions.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.2, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      c1.setMatrixAt(idx, dummy.matrix);
      c2.setMatrixAt(idx, dummy.matrix);
      c3.setMatrixAt(idx, dummy.matrix);
    });
  }

  if (oakPositions.length > 0) {
    const oCount = oakPositions.length;
    const trunkGeo = new THREE.CylinderGeometry(0.4, 0.65, 4.4, 8);
    trunkGeo.translate(0, 2.2, 0);
    const crownGeo = new THREE.DodecahedronGeometry(2.8, 1);
    crownGeo.translate(0, 5.6, 0);

    const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, oCount);
    const crowns = new THREE.InstancedMesh(crownGeo, oakLeafMat, oCount);
    [trunks, crowns].forEach((im) => {
      im.castShadow = true;
      im.receiveShadow = true;
      group.add(im);
    });

    const dummy = new THREE.Object3D();
    oakPositions.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.2, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      crowns.setMatrixAt(idx, dummy.matrix);
    });
  }

  // 6. Matos & Capim Balançando ao Vento (InstancedMesh com Shader limpo)
  const grassCount = 4800;
  const blade1 = new THREE.PlaneGeometry(0.95, 0.92, 1, 2);
  blade1.translate(0, 0.46, 0);
  const blade2 = blade1.clone();
  blade2.rotateY(Math.PI / 3);
  const blade3 = blade1.clone();
  blade3.rotateY(-Math.PI / 3);

  // Merge simples das 3 lâminas em um único BufferGeometry
  function mergeThreePlanes(geos) {
    const merged = new THREE.BufferGeometry();
    const posList = [];
    const uvList = [];
    const idxList = [];
    let offset = 0;
    geos.forEach((g) => {
      const p = g.attributes.position.array;
      const u = g.attributes.uv.array;
      const ind = g.index.array;
      for (let i = 0; i < p.length; i++) posList.push(p[i]);
      for (let i = 0; i < u.length; i++) uvList.push(u[i]);
      for (let i = 0; i < ind.length; i++) idxList.push(ind[i] + offset);
      offset += g.attributes.position.count;
    });
    merged.setAttribute('position', new THREE.Float32BufferAttribute(posList, 3));
    merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvList, 2));
    merged.setIndex(idxList);
    return merged;
  }

  const tuftGeo = mergeThreePlanes([blade1, blade2, blade3]);
  const grassMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 }
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vShade;
      void main() {
        vUv = uv;
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 transformed = position;
        float sway = sin(uTime * 2.1 + worldBase.x * 0.25 + worldBase.z * 0.22) * 0.22;
        transformed.x += sway * uv.y * uv.y;
        transformed.z += sway * 0.5 * uv.y * uv.y;
        vShade = 0.55 + 0.45 * sin(worldBase.x * 0.13 + worldBase.z * 0.17);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(transformed, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying float vShade;
      void main() {
        // Simula recorte orgânico de folhas de capim sem precisar de textura externa
        float bladeShape = 1.0 - abs(vUv.x * 2.0 - 1.0);
        float tip = 1.0 - vUv.y * 0.72;
        if (bladeShape < vUv.y * 0.55 && tip < 0.85) discard;

        vec3 rootCol = vec3(0.14, 0.24, 0.09);
        vec3 tipGreen = vec3(0.38, 0.52, 0.19);
        vec3 tipGold = vec3(0.62, 0.55, 0.24);
        vec3 tipCol = mix(tipGreen, tipGold, vShade * 0.75);
        vec3 col = mix(rootCol, tipCol, smoothstep(0.0, 0.9, vUv.y));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const grassInst = new THREE.InstancedMesh(tuftGeo, grassMat, grassCount);
  const gDummy = new THREE.Object3D();
  let placedGrass = 0;
  let attempts = 0;
  while (placedGrass < grassCount && attempts < grassCount * 4) {
    attempts++;
    const gx = (rand() - 0.5) * 440;
    const gz = (rand() - 0.5) * 440;
    const h = getTerrainHeightRaw(gx, gz);
    if (h < WATER_LEVEL + 0.5 || isOnDirtRoad(gx, gz)) continue;
    gDummy.position.set(gx, h - 0.08, gz);
    gDummy.rotation.set(0, rand() * Math.PI, 0);
    const sc = 0.75 + rand() * 1.15;
    gDummy.scale.set(sc, sc * (0.8 + rand() * 0.7), sc);
    gDummy.updateMatrix();
    grassInst.setMatrixAt(placedGrass, gDummy.matrix);
    placedGrass++;
  }
  grassInst.count = placedGrass;
  group.add(grassInst);

  // 7. Rochas Musgosas espalhadas
  const rockGeo = new THREE.DodecahedronGeometry(1.4, 1);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x625d56, roughness: 0.92 });
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, 110);
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  let rIdx = 0;
  for (let i = 0; i < 160 && rIdx < 110; i++) {
    const rx = (rand() - 0.5) * 580;
    const rz = (rand() - 0.5) * 580;
    if (isOnDirtRoad(rx, rz) || Math.hypot(rx, rz) < 22) continue;
    const h = getTerrainHeightRaw(rx, rz);
    const s = 0.7 + rand() * 1.8;
    gDummy.position.set(rx, h + 0.25 * s, rz);
    gDummy.rotation.set(rand() * 2, rand() * 2, rand() * 2);
    gDummy.scale.set(s * 1.2, s * 0.75, s);
    gDummy.updateMatrix();
    rockInst.setMatrixAt(rIdx, gDummy.matrix);
    if (s > 1.35) {
      colliders.push({
        minX: rx - 1.3 * s,
        maxX: rx + 1.3 * s,
        minZ: rz - 1.2 * s,
        maxZ: rz + 1.2 * s
      });
    }
    rIdx++;
  }
  rockInst.count = rIdx;
  group.add(rockInst);

  // 8. Marcos de Fronteira RDR2: Rancho de Madeira + Fogueira + Ponte + Torre + Portal Retorno
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5d3d24, roughness: 0.88 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b2414, roughness: 0.9 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6a6763, roughness: 0.95 });
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffb85c,
    emissive: 0xff9d2e,
    emissiveIntensity: 1.6
  });

  // Rancho (-36, -22)
  const ranchGroup = new THREE.Group();
  const ranchY = getTerrainHeight(-36, -22);
  ranchGroup.position.set(-36, ranchY, -22);
  ranchGroup.rotation.y = 0.4;

  const cabinBase = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.7, 8.6), stoneMat);
  cabinBase.position.y = 0.35;
  const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.2, 7.6), woodMat);
  cabinBody.position.y = 2.6;
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.35, 5.2), darkWoodMat);
  roofL.position.set(0, 5.4, -1.9);
  roofL.rotation.x = 0.45;
  const roofR = roofL.clone();
  roofR.position.z = 1.9;
  roofR.rotation.x = -0.45;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.3, 6.8, 1.3), stoneMat);
  chimney.position.set(-3.6, 3.6, -2.5);
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.35, 2.8), darkWoodMat);
  porchDeck.position.set(0, 0.65, 5.0);
  const win1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 0.15), windowGlowMat);
  win1.position.set(-2.5, 2.7, 3.82);
  const win2 = win1.clone();
  win2.position.x = 2.5;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.16), darkWoodMat);
  door.position.set(0, 2.0, 3.82);
  ranchGroup.add(cabinBase, cabinBody, roofL, roofR, chimney, porchDeck, win1, win2, door);

  ranchGroup.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  group.add(ranchGroup);
  colliders.push({ minX: -42, maxX: -30, minZ: -28, maxZ: -15 });

  // Fogueira crepitante ao lado do rancho (-24, -14)
  const fireY = getTerrainHeight(-24, -14);
  const fireGroup = new THREE.Group();
  fireGroup.position.set(-24, fireY, -14);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), stoneMat);
    st.position.set(Math.cos(a) * 0.9, 0.15, Math.sin(a) * 0.9);
    fireGroup.add(st);
  }
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7b1c });
  const flameMesh = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.25, 7), flameMat);
  flameMesh.position.y = 0.65;
  const fireLight = new THREE.PointLight(0xff8a2b, 4.0, 26, 1.5);
  fireLight.position.y = 1.4;
  fireGroup.add(flameMesh, fireLight);
  group.add(fireGroup);

  // Ponte de Madeira sobre o Rio (x: 10, z: getRiverCenterZ(10))
  const bridgeZ = getRiverCenterZ(10);
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(10, 1.25, bridgeZ);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.45, 48), darkWoodMat);
  deck.receiveShadow = true;
  deck.castShadow = true;
  bridgeGroup.add(deck);

  [-5.3, 5.3].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.0, 48), woodMat);
    rail.position.set(rx, 0.72, 0);
    rail.castShadow = true;
    bridgeGroup.add(rail);
  });
  group.add(bridgeGroup);

  // Torre de Vigia Florestal (x: 120, z: -105)
  const towerY = getTerrainHeight(120, -105);
  const watchGroup = new THREE.Group();
  watchGroup.position.set(120, towerY, -105);
  [
    [-2.5, -2.5],
    [2.5, -2.5],
    [-2.5, 2.5],
    [2.5, 2.5]
  ].forEach(([px, pz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 16, 0.55), darkWoodMat);
    leg.position.set(px, 8, pz);
    leg.castShadow = true;
    watchGroup.add(leg);
  });
  const watchRoom = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 7.2), woodMat);
  watchRoom.position.y = 17.5;
  watchRoom.castShadow = true;
  const watchRoof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.8, 4), darkWoodMat);
  watchRoof.rotation.y = Math.PI / 4;
  watchRoof.position.y = 20.6;
  watchGroup.add(watchRoom, watchRoof);
  group.add(watchGroup);

  // Portal de Retorno "THE GRID" em (0, 24)
  const returnPortalPos = new THREE.Vector3(0, getTerrainHeight(0, 24), 24);
  const retPortal = new THREE.Group();
  retPortal.position.copy(returnPortalPos);
  retPortal.rotation.y = Math.PI;

  const pL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.5, 1.6), stoneMat);
  pL.position.set(-4.6, 4.75, 0);
  const pR = pL.clone();
  pR.position.x = 4.6;
  const pTop = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.4, 1.8), stoneMat);
  pTop.position.set(0, 9.8, 0);
  retPortal.add(pL, pR, pTop);

  const retSignTex = createPortalSignTexture('THE GRID', 'VOLTAR AO MUNDO TRON / OASIS', '#00f3ff');
  const retSignMat = new THREE.MeshBasicMaterial({ map: retSignTex });
  const retSignF = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.4), retSignMat);
  retSignF.position.set(0, 11.7, 0.5);
  const retSignB = retSignF.clone();
  retSignB.position.z = -0.5;
  retSignB.rotation.y = Math.PI;
  retPortal.add(retSignF, retSignB);

  const retVortexMat = new THREE.ShaderMaterial({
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
        float a = atan(p.y, p.x);
        float sw = 0.5 + 0.5 * sin(a * 5.0 + r * 12.0 - uTime * 4.5);
        vec3 col = mix(vec3(0.0, 0.85, 1.0), vec3(0.55, 0.98, 1.0), sw);
        gl_FragColor = vec4(col, smoothstep(1.0, 0.25, r) * 0.85);
      }
    `
  });
  const retVortex = new THREE.Mesh(new THREE.CircleGeometry(4.1, 36), retVortexMat);
  retVortex.position.set(0, 4.8, 0);
  retPortal.add(retVortex);
  group.add(retPortal);

  // 9. Pássaros planando no céu + pólen dourado
  const birds = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x1b1a18, side: THREE.DoubleSide });
  for (let i = 0; i < 10; i++) {
    const b = new THREE.Group();
    const wL = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.35), birdMat);
    wL.position.x = -0.45;
    const wR = wL.clone();
    wR.position.x = 0.45;
    b.add(wL, wR);
    group.add(b);
    birds.push({
      mesh: b,
      wL,
      wR,
      radius: 45 + i * 14,
      height: 32 + (i % 4) * 7,
      speed: 0.22 + (i % 3) * 0.06,
      phase: i * 0.8
    });
  }

  function setActive(active) {
    group.visible = active;
    scene.fog = active ? defaultFog : null;
  }

  function isInWater(x, z) {
    return getTerrainHeight(x, z) < WATER_LEVEL - 0.15;
  }

  function update(dt, elapsed, playerPos) {
    if (!group.visible) return;
    skyMat.uniforms.uTime.value = elapsed;
    waterMat.uniforms.uTime.value = elapsed;
    grassMat.uniforms.uTime.value = elapsed;
    retVortexMat.uniforms.uTime.value = elapsed;

    // Fogueira oscilando
    flameMesh.scale.y = 0.85 + Math.sin(elapsed * 14.0) * 0.22;
    fireLight.intensity = 3.5 + Math.sin(elapsed * 18.0) * 0.9;

    // Sombra acompanha suavemente o jogador
    if (playerPos) {
      sunLight.position.set(playerPos.x + 85, playerPos.y + 72, playerPos.z - 110);
      sunLight.target.position.copy(playerPos);
      sunLight.target.updateMatrixWorld();
    }

    birds.forEach((b) => {
      const ang = elapsed * b.speed + b.phase;
      b.mesh.position.set(Math.cos(ang) * b.radius, b.height, Math.sin(ang) * b.radius);
      b.mesh.rotation.y = -ang;
      const flap = Math.sin(elapsed * 7.5 + b.phase) * 0.42;
      b.wL.rotation.z = flap;
      b.wR.rotation.z = -flap;
    });
  }

  return {
    group,
    colliders,
    returnPortalPos,
    ranchPos: new THREE.Vector3(-36, ranchY, -22),
    bridgePos: new THREE.Vector3(10, 1.5, bridgeZ),
    watchPos: new THREE.Vector3(120, towerY, -105),
    getTerrainHeight,
    getTerrainNormal,
    isInWater,
    setActive,
    update
  };
}
