import * as THREE from 'three';
import { createPortalSignTexture } from './world357.js';
import { createGtaSportsCar } from './vehicles.js';

// Geradores de texturas procedurais PBR realistas (asfalto, calçada, fachadas e letreiros de lojas)
function createAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#25282e';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 26 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v}, ${v + 1}, ${v + 3})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(60, 60);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#9b9a94';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3500; i++) {
    const v = 135 + Math.floor(Math.random() * 35);
    ctx.fillStyle = `rgb(${v}, ${v - 2}, ${v - 5})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  ctx.strokeStyle = 'rgba(65, 65, 62, 0.55)';
  ctx.lineWidth = 3;
  for (let g = 0; g <= 256; g += 64) {
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, g);
    ctx.lineTo(256, g);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFacadeTextures(style) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const ec = document.createElement('canvas');
  ec.width = 512;
  ec.height = 512;
  const ectx = ec.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 512, 512);

  const palettes = {
    glass: { wall: '#2c3d4f', frame: '#17222d', winDark: '#1c354c', winLit: '#ffe9b8' },
    brick: { wall: '#7d4d3a', frame: '#4a352b', winDark: '#1d2733', winLit: '#ffd891' },
    concrete: { wall: '#8f8b82', frame: '#55534e', winDark: '#202c38', winLit: '#fff0c7' },
    modern: { wall: '#cfd4dc', frame: '#5a6370', winDark: '#233c54', winLit: '#d8f1ff' }
  };
  const pal = palettes[style] || palettes.concrete;

  ctx.fillStyle = pal.wall;
  ctx.fillRect(0, 0, 512, 512);

  // Textura sutil de reboco / tijolo / concreto
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 2);
  }

  const cols = style === 'glass' ? 8 : 6;
  const rows = style === 'glass' ? 10 : 8;
  const cellW = 512 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    // Friso horizontal de andar
    ctx.fillStyle = pal.frame;
    ctx.fillRect(0, r * cellH, 512, 5);

    for (let col = 0; col < cols; col++) {
      const padX = style === 'glass' ? 5 : 10;
      const padY = style === 'glass' ? 6 : 11;
      const wx = col * cellW + padX;
      const wy = r * cellH + padY;
      const ww = cellW - padX * 2;
      const wh = cellH - padY * 2;

      const isLit = ((r * 7 + col * 13) % 5) === 0 || ((r * 3 + col * 5) % 7) === 0;
      ctx.fillStyle = pal.frame;
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

      const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      if (isLit) {
        grad.addColorStop(0, pal.winLit);
        grad.addColorStop(1, '#c49b5a');
      } else {
        grad.addColorStop(0, pal.winDark);
        grad.addColorStop(1, '#3b5870');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(wx, wy, ww, wh);

      // Brilho diagonal no vidro
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + ww * 0.45, wy);
      ctx.lineTo(wx, wy + wh * 0.55);
      ctx.closePath();
      ctx.fill();

      if (isLit) {
        ectx.fillStyle = pal.winLit;
        ectx.fillRect(wx, wy, ww, wh);
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}

function createStoreSignTexture(name, subtitle, bgHex, accentHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 118);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px Orbitron, system-ui, sans-serif';
  ctx.fillText(name, 256, 52);

  ctx.fillStyle = accentHex;
  ctx.font = '700 20px Rajdhani, system-ui, sans-serif';
  ctx.fillText(subtitle, 256, 98);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWorldCity(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const colliders = [];
  let isNight = false;

  const dayFog = new THREE.FogExp2(0xd8c3a8, 0.00145);
  const nightFog = new THREE.FogExp2(0x060b18, 0.0022);

  // 1. Céu Urbano Realista (Pôr do Sol GTA 6 / Noite Neon)
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uNight: { value: 0.0 },
      uTime: { value: 0.0 },
      uSunDir: { value: new THREE.Vector3(0.62, 0.34, -0.7).normalize() }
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
      uniform float uNight;
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);

        vec3 dayZenith = vec3(0.14, 0.38, 0.72);
        vec3 dayHorizon = vec3(0.96, 0.77, 0.58);
        vec3 dayCol = mix(dayHorizon, dayZenith, smoothstep(0.0, 0.45, h));

        vec3 nightZenith = vec3(0.015, 0.025, 0.065);
        vec3 nightHorizon = vec3(0.08, 0.11, 0.22);
        vec3 nightCol = mix(nightHorizon, nightZenith, smoothstep(0.0, 0.42, h));

        vec3 col = mix(dayCol, nightCol, uNight);

        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += vec3(1.0, 0.72, 0.42) * pow(sunAmt, 14.0) * 0.45 * (1.0 - uNight);
        col += vec3(1.0, 0.94, 0.8) * smoothstep(0.996, 0.9992, sunAmt) * 1.2 * (1.0 - uNight);

        float cloud = sin(dir.x * 6.5 + uTime * 0.025) * cos(dir.z * 5.5 - uTime * 0.02);
        float cMask = smoothstep(0.1, 0.4, h) * smoothstep(0.8, 0.3, h);
        col = mix(col, mix(vec3(1.0, 0.9, 0.82), vec3(0.14, 0.18, 0.3), uNight), max(0.0, cloud) * 0.22 * cMask);

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), skyMat);
  group.add(skyDome);

  // 2. Iluminação Urbana com Sombras Suaves em Tempo Real
  const hemiLight = new THREE.HemisphereLight(0xffe9cc, 0x3b424c, 0.9);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe6c2, 2.25);
  sunLight.position.set(120, 110, -130);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 420;
  const sd = 110;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0005;
  group.add(sunLight);
  group.add(sunLight.target);

  // 3. Base de Asfalto da Cidade (700 x 700)
  const asphaltTex = createAsphaltTexture();
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.76,
    metalness: 0.08
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(760, 760), asphaltMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Layout de Quarteirões:
  // Avenidas principais em X e Z: -180, -90, 0, +90, +180 (largura da rua = 20m, quarteirão = 70m)
  const roadCoords = [-180, -90, 0, 90, 180];
  const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xe8b931 });
  const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xebeef2 });

  // Faixas duplas amarelas, tracejados brancos e faixas de pedestres
  roadCoords.forEach((coord) => {
    // Avenida Norte-Sul (X = coord)
    [-0.22, 0.22].forEach((off) => {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 440), yellowLineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(coord + off, 0.03, 0);
      group.add(line);
    });
    // Avenida Leste-Oeste (Z = coord)
    [-0.22, 0.22].forEach((off) => {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(440, 0.18), yellowLineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.03, coord + off);
      group.add(line);
    });
  });

  // Faixas de pedestres nos cruzamentos centrais
  [-90, 0, 90].forEach((ix) => {
    [-90, 0, 90].forEach((iz) => {
      for (let s = -7; s <= 7; s += 2.2) {
        const stripeN = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 3.8), whiteLineMat);
        stripeN.rotation.x = -Math.PI / 2;
        stripeN.position.set(ix + s, 0.04, iz - 12.2);
        const stripeS = stripeN.clone();
        stripeS.position.z = iz + 12.2;
        const stripeW = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.9), whiteLineMat);
        stripeW.rotation.x = -Math.PI / 2;
        stripeW.position.set(ix - 12.2, 0.04, iz + s);
        const stripeE = stripeW.clone();
        stripeE.position.x = ix + 12.2;
        group.add(stripeN, stripeS, stripeW, stripeE);
      }
    });
  });

  // 4. Texturas de Fachada & Materiais Urbanos
  const sidewalkTex = createSidewalkTexture();
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: sidewalkTex,
    roughness: 0.88,
    metalness: 0.04
  });

  const facadeStyles = ['glass', 'brick', 'concrete', 'modern'];
  const facadeMaterials = facadeStyles.map((st) => {
    const { map, emissiveMap } = createFacadeTextures(st);
    return new THREE.MeshStandardMaterial({
      map,
      emissive: new THREE.Color('#ffdfa3'),
      emissiveMap,
      emissiveIntensity: 0.12,
      roughness: st === 'glass' ? 0.22 : 0.68,
      metalness: st === 'glass' ? 0.72 : 0.12
    });
  });

  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b3f47, roughness: 0.85 });
  const shopWindowMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe4b0,
    emissive: 0xffc76e,
    emissiveIntensity: 0.42,
    roughness: 0.12,
    metalness: 0.4,
    clearcoat: 1.0
  });
  const metalPoleMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, metalness: 0.8, roughness: 0.3 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0cc,
    emissive: 0xffd27a,
    emissiveIntensity: 0.5
  });
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x6b5139, roughness: 0.9 });
  const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x2d6b34, roughness: 0.78, side: THREE.DoubleSide });

  // Catálogo de Lojas Realistas
  const shopCatalog = [
    { name: 'MERCADO 24H', sub: 'CONVENIÊNCIA & CAFÉ', bg: '#0c2b1e', accent: '#00e676', awning: 0x1b7a46 },
    { name: 'LOS OASIS AUTOS', sub: 'CONCESSIONÁRIA ESPORTIVA', bg: '#1e1010', accent: '#ff5252', awning: 0xb71c1c },
    { name: 'MODA URBANA', sub: 'ROUPAS & ESTILO • [P]', bg: '#1a122b', accent: '#e040fb', awning: 0x6a1b9a },
    { name: 'BURGER & CAFÉ', sub: 'LANCHONETE ABERTA', bg: '#2b1808', accent: '#ffab40', awning: 0xd84315 },
    { name: 'BANCO METRÓPOLE', sub: 'FINANÇAS & COFRE', bg: '#0d1b2a', accent: '#40c4ff', awning: 0x1565c0 },
    { name: 'CINE OASIS', sub: 'ESTREIAS IMAX 3D', bg: '#240b18', accent: '#ff4081', awning: 0xad1457 },
    { name: 'TECH STORE', sub: 'ELETRÔNICOS & AR', bg: '#08202c', accent: '#00e5ff', awning: 0x00838f },
    { name: 'BARBEARIA 357', sub: 'CORTE & ESTILO', bg: '#21170e', accent: '#ffd740', awning: 0x5d4037 }
  ];
  let shopCursor = 0;

  function addPalmTree(x, z) {
    const p = new THREE.Group();
    p.position.set(x, 0.2, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 8.2, 7), palmTrunkMat);
    trunk.position.y = 4.1;
    trunk.rotation.z = (Math.random() - 0.5) * 0.12;
    trunk.castShadow = true;
    p.add(trunk);

    for (let i = 0; i < 6; i++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.8, 3.6, 4), palmLeafMat);
      frond.position.set(0, 8.1, 0);
      frond.rotation.y = (i * Math.PI * 2) / 6;
      frond.rotation.x = 1.15;
      frond.translateY(1.6);
      frond.castShadow = true;
      p.add(frond);
    }
    group.add(p);
  }

  function addStreetLamp(x, z, faceDirX = 0) {
    const l = new THREE.Group();
    l.position.set(x, 0.2, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.2, 8), metalPoleMat);
    pole.position.y = 3.6;
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.12), metalPoleMat);
    arm.position.set(faceDirX * 0.85, 7.1, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), lampBulbMat);
    bulb.position.set(faceDirX * 1.65, 6.95, 0);
    l.add(pole, arm, bulb);
    group.add(l);
  }

  // Semáforos reais que mudam de cor (Verde -> Amarelo -> Vermelho)
  const trafficLights = [];
  function addTrafficLight(x, z, rotY) {
    const tl = new THREE.Group();
    tl.position.set(x, 0.2, z);
    tl.rotation.y = rotY;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.4, 8), metalPoleMat);
    pole.position.y = 3.2;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.45), metalPoleMat);
    box.position.set(0, 5.8, 0);

    const redMat = new THREE.MeshBasicMaterial({ color: 0x330808 });
    const yelMat = new THREE.MeshBasicMaterial({ color: 0x332a08 });
    const grnMat = new THREE.MeshBasicMaterial({ color: 0x00ff66 });

    const rDot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), redMat);
    rDot.position.set(0, 6.22, 0.22);
    const yDot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), yelMat);
    yDot.position.set(0, 5.8, 0.22);
    const gDot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), grnMat);
    gDot.position.set(0, 5.38, 0.22);

    tl.add(pole, box, rDot, yDot, gDot);
    group.add(tl);
    trafficLights.push({ redMat, yelMat, grnMat, phaseOffset: rotY > 0 ? 0 : 6 });
  }

  // 5. Construção dos Quarteirões (4x4 = 16 quarteirões urbanos completos)
  const blockCenters = [-135, -45, 45, 135];
  let bSeed = 42;
  function rand() {
    bSeed = (bSeed * 16807) % 2147483647;
    return (bSeed - 1) / 2147483646;
  }

  const shopLandmarks = [];

  blockCenters.forEach((bx, ix) => {
    blockCenters.forEach((bz, iz) => {
      // Calçada elevada do quarteirão (66 x 66)
      const sw = new THREE.Mesh(new THREE.BoxGeometry(66, 0.32, 66), sidewalkMat);
      sw.position.set(bx, 0.16, bz);
      sw.receiveShadow = true;
      group.add(sw);

      // Palmeiras & Postes nas quinas do quarteirão
      addPalmTree(bx - 30, bz - 30);
      addPalmTree(bx + 30, bz + 30);
      addStreetLamp(bx - 31, bz, -1);
      addStreetLamp(bx + 31, bz, 1);

      // Quarteirão (45, -45) vira Praça Central Arborizada com Fonte + Portal THE GRID!
      if (bx === 45 && bz === -45) {
        const parkGrass = new THREE.Mesh(
          new THREE.BoxGeometry(56, 0.38, 56),
          new THREE.MeshStandardMaterial({ color: 0x35642c, roughness: 0.9 })
        );
        parkGrass.position.set(bx, 0.2, bz);
        parkGrass.receiveShadow = true;
        group.add(parkGrass);

        // Fonte central da praça
        const fountainBase = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7.2, 1.1, 24), sidewalkMat);
        fountainBase.position.set(bx, 0.85, bz);
        const fountainWater = new THREE.Mesh(
          new THREE.CylinderGeometry(5.8, 5.8, 0.2, 24),
          new THREE.MeshPhysicalMaterial({ color: 0x2699d6, roughness: 0.08, clearcoat: 1.0 })
        );
        fountainWater.position.set(bx, 1.35, bz);
        group.add(fountainBase, fountainWater);

        addPalmTree(bx - 20, bz - 20);
        addPalmTree(bx + 20, bz - 20);
        addPalmTree(bx - 20, bz + 20);
        addPalmTree(bx + 20, bz + 20);
        return;
      }

      // 4 prédios detalhados com lojas térreas por quarteirão
      const subOffsets = [
        [-15, -15],
        [15, -15],
        [-15, 15],
        [15, 15]
      ];
      subOffsets.forEach(([ox, oz], sIdx) => {
        const px = bx + ox;
        const pz = bz + oz;
        const w = 22 + rand() * 4;
        const d = 22 + rand() * 4;
        const isDowntown = Math.abs(bx) < 90 && Math.abs(bz) < 90;
        const h = isDowntown ? 28 + rand() * 54 : 16 + rand() * 26;

        const matIdx = (ix + iz + sIdx) % facadeMaterials.length;
        const bGroup = new THREE.Group();
        bGroup.position.set(px, 0.32, pz);

        // Corpo do edifício
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facadeMaterials[matIdx]);
        body.position.y = h / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        bGroup.add(body);

        // Teto com parapeito & unidade de ar condicionado
        const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.8, d + 0.5), roofMat);
        roof.position.y = h + 0.4;
        bGroup.add(roof);

        const acUnit = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 3.6), roofMat);
        acUnit.position.set(w * 0.18, h + 1.5, -d * 0.15);
        bGroup.add(acUnit);

        // Loja no andar térreo (vitrine iluminada + toldo + letreiro da loja)
        const shop = shopCatalog[shopCursor % shopCatalog.length];
        shopCursor++;

        const faceZ = oz > 0 ? d / 2 + 0.08 : -d / 2 - 0.08;
        const rotY = oz > 0 ? 0 : Math.PI;

        const vitrine = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 3.4, 0.2), shopWindowMat);
        vitrine.position.set(0, 1.9, faceZ);
        bGroup.add(vitrine);

        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.76, 0.4, 1.8),
          new THREE.MeshStandardMaterial({ color: shop.awning, roughness: 0.7 })
        );
        awning.position.set(0, 3.9, faceZ + (oz > 0 ? 0.7 : -0.7));
        awning.rotation.x = oz > 0 ? 0.22 : -0.22;
        bGroup.add(awning);

        const signTex = createStoreSignTexture(shop.name, shop.sub, shop.bg, shop.accent);
        const signMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(9.6, 2.4),
          new THREE.MeshBasicMaterial({ map: signTex })
        );
        signMesh.position.set(0, 5.35, faceZ + (oz > 0 ? 0.14 : -0.14));
        signMesh.rotation.y = rotY;
        bGroup.add(signMesh);

        if (isDowntown && shopLandmarks.length < 4) {
          shopLandmarks.push({ name: shop.name, x: px, z: pz });
        }

        group.add(bGroup);
        colliders.push({
          minX: px - w / 2 - 1.0,
          maxX: px + w / 2 + 1.0,
          minZ: pz - d / 2 - 1.0,
          maxZ: pz + d / 2 + 1.0
        });
      });
    });
  });

  // Semáforos nos cruzamentos da avenida central
  [-90, 0, 90].forEach((ix) => {
    addTrafficLight(ix - 11, -11, 0);
    addTrafficLight(ix + 11, 11, Math.PI);
  });

  // 6. Tráfego Vivo de Carros IA nas Avenidas
  const aiCars = [];
  const carColors = [0xd32f2f, 0x1976d2, 0xfbc02d, 0xeeeeee, 0x263238, 0x388e3c, 0xff6f00];
  const carGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x111a24, roughness: 0.1, metalness: 0.85, clearcoat: 1.0 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.8 });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6d6 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2211 });

  for (let i = 0; i < 14; i++) {
    const cGroup = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({
      color: carColors[i % carColors.length],
      metalness: 0.65,
      roughness: 0.2,
      clearcoat: 1.0
    });
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 4.4), paint);
    lower.position.y = 0.68;
    lower.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.62, 2.25), carGlassMat);
    cabin.position.set(0, 1.32, 0.1);
    cabin.castShadow = true;

    const hl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.1), headMat);
    hl.position.set(0, 0.72, -2.21);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.1), tailMat);
    tl.position.set(0, 0.72, 2.21);

    [
      [-1.02, -1.35],
      [1.02, -1.35],
      [-1.02, 1.35],
      [1.02, 1.35]
    ].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12), tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.36, wz);
      cGroup.add(w);
    });

    cGroup.add(lower, cabin, hl, tl);
    group.add(cGroup);

    const horizontal = i % 2 === 0;
    const laneCoord = roadCoords[i % roadCoords.length];
    const dir = i % 4 < 2 ? 1 : -1;
    const laneOffset = dir * 4.5;
    const posAlong = -190 + ((i * 57) % 380);

    aiCars.push({
      mesh: cGroup,
      horizontal,
      laneCoord,
      laneOffset,
      dir,
      posAlong,
      speed: 14 + (i % 4) * 4
    });
  }

  // 7. Pedestres Caminhando nas Calçadas
  const pedestrians = [];
  const pedColors = [0x3f51b5, 0xc2185b, 0x00796b, 0x5d4037, 0x455a64, 0xf57c00];
  for (let i = 0; i < 16; i++) {
    const pGroup = new THREE.Group();
    const shirt = new THREE.MeshStandardMaterial({ color: pedColors[i % pedColors.length], roughness: 0.7 });
    const skin = new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xd9a27c : 0x8c5a3c, roughness: 0.6 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 4, 8), shirt);
    torso.position.y = 1.15;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), skin);
    head.position.y = 1.68;
    const legs = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.12, 0.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x1d2430, roughness: 0.8 })
    );
    legs.position.y = 0.45;
    pGroup.add(torso, head, legs);
    pGroup.castShadow = true;
    group.add(pGroup);

    const axisX = i % 2 === 0;
    const fixedCoord = (i % 3 === 0 ? -12 : 12) + (i % 4 < 2 ? 0 : 90);
    pedestrians.push({
      mesh: pGroup,
      axisX,
      fixedCoord,
      pos: -120 + i * 16,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 2.2 + (i % 3) * 0.5
    });
  }

  // 8. Portal de Retorno "THE GRID" na Praça Central (45, -24)
  const returnPortalPos = new THREE.Vector3(45, 0.35, -20);
  const retPortal = new THREE.Group();
  retPortal.position.copy(returnPortalPos);

  const pL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8.2, 1.1), metalPoleMat);
  pL.position.set(-4.0, 4.1, 0);
  const pR = pL.clone();
  pR.position.x = 4.0;
  const pTop = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.1, 1.3), metalPoleMat);
  pTop.position.set(0, 8.4, 0);
  const signTex = createPortalSignTexture('THE GRID', 'VOLTAR AO MUNDO TRON', '#00f3ff');
  const signF = new THREE.Mesh(
    new THREE.PlaneGeometry(8.4, 2.1),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  signF.position.set(0, 10.1, 0);
  const vortex = new THREE.Mesh(
    new THREE.CircleGeometry(3.6, 32),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  vortex.position.set(0, 4.1, 0);
  retPortal.add(pL, pR, pTop, signF, vortex);
  group.add(retPortal);

  function applyDayNightVisuals() {
    skyMat.uniforms.uNight.value = isNight ? 1.0 : 0.0;
    hemiLight.intensity = isNight ? 0.35 : 0.92;
    hemiLight.color.setHex(isNight ? 0x3b5998 : 0xffe9cc);
    sunLight.intensity = isNight ? 0.45 : 2.25;
    sunLight.color.setHex(isNight ? 0x6b93d6 : 0xffe6c2);

    facadeMaterials.forEach((m) => {
      m.emissiveIntensity = isNight ? 1.35 : 0.12;
    });
    shopWindowMat.emissiveIntensity = isNight ? 1.85 : 0.42;
    lampBulbMat.emissiveIntensity = isNight ? 2.8 : 0.4;

    if (group.visible) {
      scene.fog = isNight ? nightFog : dayFog;
    }
  }

  function toggleDayNight() {
    isNight = !isNight;
    applyDayNightVisuals();
    return isNight;
  }

  function setActive(active) {
    group.visible = active;
    if (active) {
      applyDayNightVisuals();
      scene.fog = isNight ? nightFog : dayFog;
    }
  }

  function update(dt, elapsed, playerPos) {
    if (!group.visible) return;
    skyMat.uniforms.uTime.value = elapsed;

    // Sombras seguem o jogador pelas avenidas
    if (playerPos) {
      sunLight.position.set(playerPos.x + 85, playerPos.y + 92, playerPos.z - 95);
      sunLight.target.position.copy(playerPos);
      sunLight.target.updateMatrixWorld();
    }

    // Semáforos ciclando
    trafficLights.forEach((tl) => {
      const cycle = (elapsed + tl.phaseOffset) % 12;
      tl.grnMat.color.setHex(cycle < 5 ? 0x00ff66 : 0x083314);
      tl.yelMat.color.setHex(cycle >= 5 && cycle < 6.5 ? 0xffd600 : 0x332a08);
      tl.redMat.color.setHex(cycle >= 6.5 ? 0xff1744 : 0x330808);
    });

    // Movimento do tráfego IA
    aiCars.forEach((c) => {
      c.posAlong += c.dir * c.speed * dt;
      if (c.posAlong > 210) c.posAlong = -210;
      if (c.posAlong < -210) c.posAlong = 210;

      if (c.horizontal) {
        c.mesh.position.set(c.posAlong, 0, c.laneCoord + c.laneOffset);
        c.mesh.rotation.y = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      } else {
        c.mesh.position.set(c.laneCoord + c.laneOffset, 0, c.posAlong);
        c.mesh.rotation.y = c.dir > 0 ? Math.PI : 0;
      }
    });

    // Movimento de pedestres nas calçadas
    pedestrians.forEach((p) => {
      p.pos += p.dir * p.speed * dt;
      if (p.pos > 160 || p.pos < -160) p.dir *= -1;
      const bob = Math.abs(Math.sin(elapsed * 6 + p.fixedCoord)) * 0.06;
      if (p.axisX) {
        p.mesh.position.set(p.pos, 0.32 + bob, p.fixedCoord);
        p.mesh.rotation.y = p.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      } else {
        p.mesh.position.set(p.fixedCoord, 0.32 + bob, p.pos);
        p.mesh.rotation.y = p.dir > 0 ? Math.PI : 0;
      }
    });

    // Rotação dos marcadores de entrada das lojas & carro no showroom
    shopDoorRings.forEach((r) => {
      r.rotation.z += dt * 1.4;
    });
    if (showroomCar) {
      showroomCar.group.rotation.y += dt * 0.55;
    }
  }

  // 9. 4 Lojas Entráveis na Avenida Central + Interiores 3D Reais!
  const enterableShops = [
    { id: 'autos', name: 'LOS OASIS AUTOS', desc: 'Concessionária: equipe o Supercarro GTA e mude a pintura!', x: -16, z: 18, color: 0xff5252 },
    { id: 'moda', name: 'MODA URBANA', desc: 'Loja de Roupas: abra o Provador 3D [P] para mudar seu visual!', x: 16, z: 18, color: 0xe040fb },
    { id: 'mercado', name: 'MERCADO 24H', desc: 'Conveniência: recarregue energias e ganhe +250 Créditos!', x: -16, z: -18, color: 0x00e676 },
    { id: 'banco', name: 'BANCO METRÓPOLE', desc: 'Agência Central: resgate recompensas da cidade (+500 CR)!', x: 16, z: -18, color: 0x40c4ff }
  ];

  const shopDoorRings = [];
  enterableShops.forEach((sh) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.0, 0.14, 10, 32),
      new THREE.MeshStandardMaterial({ color: sh.color, emissive: sh.color, emissiveIntensity: 2.0 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(sh.x, 0.42, sh.z);
    group.add(ring);
    shopDoorRings.push(ring);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.6, 4.2, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: sh.color,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    beam.position.set(sh.x, 2.5, sh.z);
    group.add(beam);
  });

  // Sala 3D de Interior das Lojas (posicionada isolada dentro do limite do mundo em x = 260, z = 260)
  const INTERIOR_ORIGIN = new THREE.Vector3(260, 0, 260);
  const interiorGroup = new THREE.Group();
  interiorGroup.position.copy(INTERIOR_ORIGIN);
  interiorGroup.visible = false;
  group.add(interiorGroup);

  const intFloorMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8dce3,
    roughness: 0.18,
    metalness: 0.15,
    clearcoat: 0.7
  });
  const intWallMat = new THREE.MeshStandardMaterial({ color: 0x222936, roughness: 0.75 });
  const intFloor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.4, 20), intFloorMat);
  intFloor.position.y = -0.2;
  intFloor.receiveShadow = true;
  const intCeil = new THREE.Mesh(new THREE.BoxGeometry(20, 0.4, 20), intWallMat);
  intCeil.position.y = 6.2;
  const wallN = new THREE.Mesh(new THREE.BoxGeometry(20, 6.4, 0.5), intWallMat);
  wallN.position.set(0, 3.0, -10);
  const wallS = wallN.clone();
  wallS.position.z = 10;
  const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.4, 20), intWallMat);
  wallW.position.set(-10, 3.0, 0);
  const wallE = wallW.clone();
  wallE.position.x = 10;

  const intLight1 = new THREE.PointLight(0xfff1d6, 4.5, 28, 1.3);
  intLight1.position.set(0, 5.2, 0);
  const intLight2 = new THREE.PointLight(0x66e0ff, 2.5, 24, 1.4);
  intLight2.position.set(-5, 4.5, -5);
  interiorGroup.add(intFloor, intCeil, wallN, wallS, wallW, wallE, intLight1, intLight2);

  // Tapete de saída
  const exitMatMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.6, 0.12, 8, 28),
    new THREE.MeshStandardMaterial({ color: 0x00ff9d, emissive: 0x00ff9d, emissiveIntensity: 2.0 })
  );
  exitMatMesh.rotation.x = Math.PI / 2;
  exitMatMesh.position.set(0, 0.12, 7.6);
  interiorGroup.add(exitMatMesh);

  // Decoração específica por tipo de loja
  const roomProps = {
    autos: new THREE.Group(),
    moda: new THREE.Group(),
    mercado: new THREE.Group(),
    banco: new THREE.Group()
  };

  // Showroom Concessionária com Supercarro GTA girando na plataforma!
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 4.2, 0.35, 32),
    new THREE.MeshStandardMaterial({ color: 0x151c26, metalness: 0.7, roughness: 0.25 })
  );
  pedestal.position.set(0, 0.18, -2.5);
  const showroomCar = createGtaSportsCar('#c62828');
  showroomCar.group.position.set(0, 0.36, -2.5);
  roomProps.autos.add(pedestal, showroomCar.group);

  // Loja de Roupas (araras + espelho)
  for (let r = -1; r <= 1; r += 2) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.2, 0.6), new THREE.MeshStandardMaterial({ color: 0x6a1b9a, roughness: 0.5 }));
    rack.position.set(r * 5.2, 1.1, -2);
    roomProps.moda.add(rack);
  }
  const mirror = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 3.8, 0.18),
    new THREE.MeshPhysicalMaterial({ color: 0xaad8ff, metalness: 0.95, roughness: 0.04, clearcoat: 1.0 })
  );
  mirror.position.set(0, 2.1, -9.4);
  roomProps.moda.add(mirror);

  // Mercado 24H (corredores de prateleiras + balcão)
  for (let a = -1; a <= 1; a++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.3, 8.5), new THREE.MeshStandardMaterial({ color: 0x1b7a46, roughness: 0.6 }));
    shelf.position.set(a * 4.5, 1.15, -2.5);
    roomProps.mercado.add(shelf);
  }

  // Banco Metrópole (balcão de mármore + porta de cofre circular de aço)
  const counter = new THREE.Mesh(new THREE.BoxGeometry(11, 1.3, 1.4), new THREE.MeshStandardMaterial({ color: 0x455a64, roughness: 0.3 }));
  counter.position.set(0, 0.65, -3.5);
  const vaultDoor = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.4, 0.5, 24),
    new THREE.MeshStandardMaterial({ color: 0x90a4ae, metalness: 0.92, roughness: 0.2 })
  );
  vaultDoor.rotation.x = Math.PI / 2;
  vaultDoor.position.set(0, 2.6, -9.5);
  roomProps.banco.add(counter, vaultDoor);

  Object.values(roomProps).forEach((g) => {
    g.visible = false;
    interiorGroup.add(g);
  });

  let activeShop = null;

  function getNearbyShop(playerPos) {
    if (activeShop) return null;
    for (let i = 0; i < enterableShops.length; i++) {
      const s = enterableShops[i];
      if (Math.hypot(playerPos.x - s.x, playerPos.z - s.z) < 6.8) {
        return s;
      }
    }
    return null;
  }

  function enterShop(shopId) {
    const shop = enterableShops.find((s) => s.id === shopId);
    if (!shop) return null;
    activeShop = shop;
    interiorGroup.visible = true;
    scene.fog = null;
    Object.entries(roomProps).forEach(([k, g]) => {
      g.visible = k === shop.id;
    });
    return {
      shop,
      spawnPos: new THREE.Vector3(INTERIOR_ORIGIN.x, 0.1, INTERIOR_ORIGIN.z + 5.2)
    };
  }

  function exitShop() {
    if (!activeShop) return null;
    const prev = activeShop;
    activeShop = null;
    interiorGroup.visible = false;
    scene.fog = isNight ? nightFog : dayFog;
    return new THREE.Vector3(prev.x + (prev.x < 0 ? 4.5 : -4.5), 0.35, prev.z);
  }

  return {
    group,
    colliders,
    returnPortalPos,
    plazaPos: new THREE.Vector3(45, 0.5, -45),
    shopLandmarks,
    enterableShops,
    interiorExitPos: new THREE.Vector3(INTERIOR_ORIGIN.x, 0.1, INTERIOR_ORIGIN.z + 7.6),
    get activeShop() {
      return activeShop;
    },
    getNearbyShop,
    enterShop,
    exitShop,
    get isNight() {
      return isNight;
    },
    toggleDayNight,
    setActive,
    update
  };
}
