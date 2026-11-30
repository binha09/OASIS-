import * as THREE from 'three';

export const DEFAULT_AVATAR_CONFIG = {
  skinTone: '#d49b76',
  hairStyle: 'short', // 'short' | 'long' | 'undercut' | 'bald' | 'cowboy' | 'helmet'
  hairColor: '#1e1611',
  outfit: 'urban', // 'tron' | 'urban' | 'western' | 'tactical'
  outfitColor: '#1a2230',
  accentColor: '#00f3ff',
  bodyBuild: 'athletic', // 'slim' | 'athletic' | 'broad'
  accessory: 'none' // 'none' | 'sunglasses' | 'visor' | 'disc'
};

export const AVATAR_PRESETS = {
  skinTones: ['#f4d0b8', '#e4b28d', '#d49b76', '#b07752', '#7d4f32', '#4a2d1b'],
  hairColors: ['#1e1611', '#5a3822', '#c99b52', '#9c3322', '#cfd6df', '#00d4ff'],
  outfitColors: ['#1a2230', '#4a2c1a', '#162742', '#293826', '#5a1820', '#cfd8e3'],
  accentColors: ['#00f3ff', '#ff7b00', '#ff00cc', '#00ff9d', '#ffd166', '#ff2e4c']
};

// Gera textura facial realista em alta definição (olhos, sobrancelhas, sombreamento nasal, lábios)
function createRealisticFaceTexture(skinHex, hairHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Base da pele com leve variação orgânica de tom
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 512, 512);

  // Sombreamento sutil de bochechas, testa e queixo
  const shadeGrad = ctx.createRadialGradient(256, 235, 30, 256, 256, 250);
  shadeGrad.addColorStop(0, 'rgba(255,245,235,0.12)');
  shadeGrad.addColorStop(0.65, 'rgba(0,0,0,0.0)');
  shadeGrad.addColorStop(1, 'rgba(35,15,5,0.22)');
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Rosto mapeado na frente da esfera (u ≈ 0.75 ou 0.25 -> ajustamos rotação da cabeça para u=0.5 ser frente)
  const cx = 256;
  const eyeY = 236;

  // Sombra suave da órbita ocular
  [-42, 42].forEach((ox) => {
    const g = ctx.createRadialGradient(cx + ox, eyeY, 4, cx + ox, eyeY, 26);
    g.addColorStop(0, 'rgba(40,18,10,0.24)');
    g.addColorStop(1, 'rgba(40,18,10,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx + ox, eyeY, 26, 0, Math.PI * 2);
    ctx.fill();

    // Esclera (branco do olho em formato amêndoa)
    ctx.fillStyle = '#f5f6f8';
    ctx.beginPath();
    ctx.ellipse(cx + ox, eyeY, 17, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Íris realista com degradê
    const irisG = ctx.createRadialGradient(cx + ox, eyeY, 2, cx + ox, eyeY, 9);
    irisG.addColorStop(0, '#1d3c52');
    irisG.addColorStop(0.7, '#3f6d8c');
    irisG.addColorStop(1, '#12222e');
    ctx.fillStyle = irisG;
    ctx.beginPath();
    ctx.arc(cx + ox, eyeY, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Pupila + reflexo especular (dá "vida" ao olhar)
    ctx.fillStyle = '#07090c';
    ctx.beginPath();
    ctx.arc(cx + ox, eyeY, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + ox - 2.5, eyeY - 2.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Linha superior dos cílios
    ctx.strokeStyle = '#1a120d';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(cx + ox, eyeY - 1, 17.5, 9.5, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Sobrancelha natural arqueada
    ctx.strokeStyle = hairHex;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + ox - 19, eyeY - 20);
    ctx.quadraticCurveTo(cx + ox, eyeY - 27, cx + ox + 19, eyeY - 19);
    ctx.stroke();
  });

  // Sombra da ponte e base do nariz
  ctx.fillStyle = 'rgba(40, 18, 8, 0.16)';
  ctx.beginPath();
  ctx.ellipse(cx, 286, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Narinas sutis
  ctx.fillStyle = 'rgba(28, 12, 6, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx - 7, 286, 3.8, 2.2, 0.2, 0, Math.PI * 2);
  ctx.ellipse(cx + 7, 286, 3.8, 2.2, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Lábios realistas com sombra central
  ctx.fillStyle = 'rgba(138, 66, 58, 0.72)';
  ctx.beginPath();
  ctx.ellipse(cx, 326, 22, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(55, 22, 18, 0.55)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 21, 326);
  ctx.quadraticCurveTo(cx, 329, cx + 21, 326);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Textura procedural de tecido / couro para roupas mais realistas
function createFabricTexture(baseHex, grainStrength = 16) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 4500; i++) {
    const alpha = (Math.random() * grainStrength) / 255;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRealisticAvatar(initialConfig = {}) {
  const config = { ...DEFAULT_AVATAR_CONFIG, ...initialConfig };

  const group = new THREE.Group();
  const bodyScaleRoot = new THREE.Group();
  group.add(bodyScaleRoot);

  // Materiais PBR realistas com textura facial e de tecido
  const faceMat = new THREE.MeshStandardMaterial({
    map: createRealisticFaceTexture(config.skinTone, config.hairColor),
    roughness: 0.48,
    metalness: 0.03
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: config.skinTone,
    roughness: 0.52,
    metalness: 0.03
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: config.hairColor,
    roughness: 0.65,
    metalness: 0.1
  });
  const outfitMat = new THREE.MeshStandardMaterial({
    map: createFabricTexture(config.outfitColor, 22),
    roughness: 0.46,
    metalness: 0.18
  });
  const secondaryClothMat = new THREE.MeshStandardMaterial({
    color: 0x1e2530,
    roughness: 0.68,
    metalness: 0.08
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    map: createFabricTexture('#1c2536', 24),
    roughness: 0.78,
    metalness: 0.05
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x120d0a,
    roughness: 0.45,
    metalness: 0.16
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3b2214,
    roughness: 0.56,
    metalness: 0.14
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: config.accentColor,
    emissive: config.accentColor,
    emissiveIntensity: 1.9,
    roughness: 0.2,
    metalness: 0.3
  });
  const darkGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x05080f,
    metalness: 0.85,
    roughness: 0.1,
    clearcoat: 1.0
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a44a, metalness: 0.85, roughness: 0.25 });

  function enableShadows(obj) {
    obj.traverse((ch) => {
      if (ch.isMesh) {
        ch.castShadow = true;
        ch.receiveShadow = true;
      }
    });
  }

  // --- Estrutura articulada proporcional (~1.82m) ---
  const pelvisPivot = new THREE.Group();
  pelvisPivot.position.set(0, 0.94, 0);
  bodyScaleRoot.add(pelvisPivot);

  const pelvisMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.142, 0.08, 8, 16), pantsMat);
  pelvisMesh.rotation.z = Math.PI / 2;
  pelvisMesh.scale.set(0.84, 1.04, 0.86);
  pelvisPivot.add(pelvisMesh);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.155, 0.06, 20), leatherMat);
  belt.position.y = 0.06;
  belt.scale.set(1.05, 1, 0.82);
  pelvisPivot.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.052, 0.03), brassMat);
  buckle.position.set(0, 0.06, -0.13);
  pelvisPivot.add(buckle);

  // Tronco superior esculpido
  const upperBodyPivot = new THREE.Group();
  upperBodyPivot.position.set(0, 0.08, 0);
  pelvisPivot.add(upperBodyPivot);

  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.14, 0.24, 18), outfitMat);
  abdomen.position.y = 0.13;
  abdomen.scale.set(1.08, 1, 0.78);
  upperBodyPivot.add(abdomen);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.164, 0.16, 10, 18), outfitMat);
  chest.rotation.z = Math.PI / 2;
  chest.position.set(0, 0.34, -0.01);
  chest.scale.set(0.88, 1.15, 0.82);
  upperBodyPivot.add(chest);

  const innerShirt = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 0.28, 14), secondaryClothMat);
  innerShirt.position.set(0, 0.31, -0.055);
  innerShirt.scale.set(1, 1, 0.65);
  upperBodyPivot.add(innerShirt);

  // Camadas de Roupa por Estilo
  const outfitLayers = {
    tron: new THREE.Group(),
    urban: new THREE.Group(),
    western: new THREE.Group(),
    tactical: new THREE.Group()
  };

  // Tron Neon Lines
  const tronChestRing = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 8, 20), accentMat);
  tronChestRing.position.set(0, 0.35, -0.145);
  const tronSpine = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.38, 0.025), accentMat);
  tronSpine.position.set(0, 0.27, 0.135);
  const tronShoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.08), accentMat);
  tronShoulderL.position.set(-0.18, 0.44, 0);
  const tronShoulderR = tronShoulderL.clone();
  tronShoulderR.position.x = 0.18;
  outfitLayers.tron.add(tronChestRing, tronSpine, tronShoulderL, tronShoulderR);
  upperBodyPivot.add(outfitLayers.tron);

  // Urbano GTA (Jaqueta aberta + gola + zíper)
  const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.06), outfitMat);
  collarL.position.set(-0.085, 0.42, -0.11);
  collarL.rotation.z = 0.28;
  const collarR = collarL.clone();
  collarR.position.x = 0.085;
  collarR.rotation.z = -0.28;
  const zipLine = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.34, 0.02), brassMat);
  zipLine.position.set(0.04, 0.25, -0.135);
  outfitLayers.urban.add(collarL, collarR, zipLine);
  upperBodyPivot.add(outfitLayers.urban);

  // Fora-da-Lei RDR2
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.036, 10, 18), accentMat);
  scarf.rotation.x = Math.PI / 2 + 0.18;
  scarf.position.set(0, 0.47, -0.01);
  const scarfKnot = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), accentMat);
  scarfKnot.rotation.x = Math.PI;
  scarfKnot.position.set(0, 0.39, -0.11);
  const coatTailBack = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.42, 0.045), outfitMat);
  coatTailBack.position.set(0, -0.12, 0.12);
  coatTailBack.rotation.x = 0.1;
  const coatSideL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.22), outfitMat);
  coatSideL.position.set(-0.17, -0.11, 0.01);
  const coatSideR = coatSideL.clone();
  coatSideR.position.x = 0.17;
  outfitLayers.western.add(scarf, scarfKnot, coatTailBack, coatSideL, coatSideR);
  upperBodyPivot.add(outfitLayers.western);

  // Tático
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.32, 0.27), secondaryClothMat);
  vest.position.set(0, 0.3, -0.005);
  const padL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.14), outfitMat);
  padL.position.set(-0.22, 0.43, 0);
  const padR = padL.clone();
  padR.position.x = 0.22;
  const tacStrip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.28), accentMat);
  tacStrip.position.set(0, 0.34, -0.005);
  outfitLayers.tactical.add(vest, padL, padR, tacStrip);
  upperBodyPivot.add(outfitLayers.tactical);

  // Disco nas costas
  const backDiscAcc = new THREE.Group();
  const discRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 10, 24), accentMat);
  const discPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 20), darkGlassMat);
  discPlate.rotation.x = Math.PI / 2;
  backDiscAcc.add(discRing, discPlate);
  backDiscAcc.position.set(0, 0.31, 0.155);
  upperBodyPivot.add(backDiscAcc);

  // --- Pescoço & Cabeça Esculpida com Textura Facial Realista ---
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.066, 0.12, 16), skinMat);
  neck.position.set(0, 0.51, 0);
  upperBodyPivot.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.57, 0);
  upperBodyPivot.add(headPivot);

  // Esfera cranial com textura facial alinhada para -Z (frente do personagem)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.12, 28, 24), faceMat);
  cranium.scale.set(0.9, 1.12, 0.98);
  cranium.rotation.y = Math.PI / 2; // Alinha u=0.5 (centro do rosto) para -Z
  cranium.position.set(0, 0.122, 0);
  headPivot.add(cranium);

  // Ponte nasal 3D sutil para dar volume ao perfil
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.044, 8), skinMat);
  nose.rotation.x = -Math.PI / 2 + 0.3;
  nose.position.set(0, 0.105, -0.118);
  headPivot.add(nose);

  const earGeo = new THREE.SphereGeometry(0.024, 12, 10);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.5, 1.25, 0.8);
  earL.position.set(-0.106, 0.112, 0.005);
  const earR = earL.clone();
  earR.position.x = 0.106;
  headPivot.add(earL, earR);

  // --- Cabelos / Chapéu / Capacete ---
  const hairGroups = {
    short: new THREE.Group(),
    long: new THREE.Group(),
    undercut: new THREE.Group(),
    bald: new THREE.Group(),
    cowboy: new THREE.Group(),
    helmet: new THREE.Group()
  };

  const shortCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.126, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  shortCap.scale.set(0.92, 1.12, 1.0);
  shortCap.position.set(0, 0.132, 0.01);
  shortCap.rotation.x = 0.22;
  hairGroups.short.add(shortCap);

  const longCap = shortCap.clone();
  const longBack = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.132, 0.25, 14), hairMat);
  longBack.position.set(0, 0.035, 0.045);
  longBack.scale.set(1.0, 1, 0.7);
  hairGroups.long.add(longCap, longBack);

  const underTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.12, 8, 12), hairMat);
  underTop.rotation.x = Math.PI / 2 - 0.15;
  underTop.scale.set(1.1, 1.0, 0.75);
  underTop.position.set(0, 0.235, -0.005);
  const underBack = shortCap.clone();
  hairGroups.undercut.add(underTop, underBack);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.255, 0.018, 24), leatherMat);
  hatBrim.position.set(0, 0.205, 0);
  hatBrim.scale.set(0.95, 1, 1.12);
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.132, 0.11, 18), leatherMat);
  hatCrown.position.set(0, 0.26, 0);
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.134, 0.134, 0.022, 18), accentMat);
  hatBand.position.set(0, 0.22, 0);
  hairGroups.cowboy.add(shortCap.clone(), hatBrim, hatCrown, hatBand);

  const helmShell = new THREE.Mesh(new THREE.SphereGeometry(0.136, 22, 18), darkGlassMat);
  helmShell.scale.set(0.96, 1.1, 1.08);
  helmShell.position.set(0, 0.125, 0);
  const helmVisor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.132, 0.132, 0.042, 20, 1, true, -Math.PI * 0.38, Math.PI * 0.76),
    accentMat
  );
  helmVisor.rotation.y = Math.PI;
  helmVisor.position.set(0, 0.13, -0.01);
  hairGroups.helmet.add(helmShell, helmVisor);

  Object.values(hairGroups).forEach((g) => headPivot.add(g));

  // Acessórios faciais
  const glassesGroup = new THREE.Group();
  const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.028, 0.015), darkGlassMat);
  lensL.position.set(-0.04, 0.132, -0.12);
  const lensR = lensL.clone();
  lensR.position.x = 0.04;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.008, 0.012), brassMat);
  bridge.position.set(0, 0.136, -0.12);
  glassesGroup.add(lensL, lensR, bridge);
  headPivot.add(glassesGroup);

  const arVisorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.17, 0.036, 0.03),
    new THREE.MeshStandardMaterial({
      color: config.accentColor,
      emissive: config.accentColor,
      emissiveIntensity: 1.6,
      transparent: true,
      opacity: 0.75
    })
  );
  arVisorMesh.position.set(0, 0.134, -0.118);
  headPivot.add(arVisorMesh);

  // --- Braços & Pernas Articulados ---
  function createArm(sideSign) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(sideSign * 0.222, 0.41, 0);
    upperBodyPivot.add(shoulderPivot);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 8, 14), outfitMat);
    upperArm.position.y = -0.13;
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.27, 0);
    shoulderPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.21, 8, 14), outfitMat);
    forearm.position.y = -0.12;
    elbowPivot.add(forearm);

    const cuffLine = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.009, 6, 14), accentMat);
    cuffLine.rotation.x = Math.PI / 2;
    cuffLine.position.y = -0.21;
    elbowPivot.add(cuffLine);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.041, 12, 10), skinMat);
    hand.scale.set(0.85, 1.15, 0.7);
    hand.position.y = -0.255;
    elbowPivot.add(hand);

    return { shoulderPivot, elbowPivot, cuffLine };
  }

  const leftArm = createArm(-1);
  const rightArm = createArm(1);

  function createLeg(sideSign) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(sideSign * 0.1, -0.02, 0);
    pelvisPivot.add(hipPivot);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.32, 8, 14), pantsMat);
    thigh.position.y = -0.2;
    hipPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.43, 0);
    hipPivot.add(kneePivot);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.3, 8, 14), pantsMat);
    calf.position.y = -0.19;
    kneePivot.add(calf);

    const legNeon = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.65, 0.022), accentMat);
    legNeon.position.set(sideSign * 0.068, -0.35, 0);
    hipPivot.add(legNeon);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.23), bootMat);
    boot.position.set(0, -0.42, -0.045);
    kneePivot.add(boot);

    return { hipPivot, kneePivot, legNeon };
  }

  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);

  enableShadows(group);

  function applyConfig(partial = {}) {
    const faceNeedsUpdate =
      (partial.skinTone && partial.skinTone !== config.skinTone) ||
      (partial.hairColor && partial.hairColor !== config.hairColor);
    const outfitTexNeedsUpdate = partial.outfitColor && partial.outfitColor !== config.outfitColor;

    Object.assign(config, partial);

    skinMat.color.set(config.skinTone);
    hairMat.color.set(config.hairColor);
    if (faceNeedsUpdate) {
      if (faceMat.map) faceMat.map.dispose();
      faceMat.map = createRealisticFaceTexture(config.skinTone, config.hairColor);
      faceMat.needsUpdate = true;
    }
    if (outfitTexNeedsUpdate) {
      if (outfitMat.map) outfitMat.map.dispose();
      outfitMat.map = createFabricTexture(config.outfitColor, 22);
      outfitMat.needsUpdate = true;
    }

    accentMat.color.set(config.accentColor);
    accentMat.emissive.set(config.accentColor);
    arVisorMesh.material.color.set(config.accentColor);
    arVisorMesh.material.emissive.set(config.accentColor);

    if (config.outfit === 'western') {
      pantsMat.color.set('#3b2d23');
      bootMat.color.set('#3b2112');
    } else if (config.outfit === 'urban') {
      pantsMat.color.set('#22324a');
      bootMat.color.set('#14171d');
    } else if (config.outfit === 'tactical') {
      pantsMat.color.set('#232b24');
      bootMat.color.set('#101210');
    } else {
      pantsMat.color.set(config.outfitColor);
      bootMat.color.set('#0b1018');
    }

    Object.entries(hairGroups).forEach(([k, g]) => {
      g.visible = k === config.hairStyle;
    });
    Object.entries(outfitLayers).forEach(([k, g]) => {
      g.visible = k === config.outfit;
    });

    const isTron = config.outfit === 'tron';
    leftArm.cuffLine.visible = isTron;
    rightArm.cuffLine.visible = isTron;
    leftLeg.legNeon.visible = isTron;
    rightLeg.legNeon.visible = isTron;

    glassesGroup.visible = config.accessory === 'sunglasses' && config.hairStyle !== 'helmet';
    arVisorMesh.visible = config.accessory === 'visor' && config.hairStyle !== 'helmet';
    backDiscAcc.visible = config.accessory === 'disc' || isTron;

    if (config.bodyBuild === 'slim') {
      bodyScaleRoot.scale.set(0.92, 1.0, 0.92);
    } else if (config.bodyBuild === 'broad') {
      bodyScaleRoot.scale.set(1.12, 1.02, 1.1);
    } else {
      bodyScaleRoot.scale.set(1.0, 1.0, 1.0);
    }
  }

  applyConfig(config);

  function setPose(mode, animTime = 0, speedRatio = 0, steerAngle = 0) {
    pelvisPivot.position.set(0, 0.94, 0);
    pelvisPivot.rotation.set(0, 0, 0);
    upperBodyPivot.rotation.set(0, 0, 0);
    headPivot.rotation.set(0, 0, 0);
    leftArm.shoulderPivot.rotation.set(0, 0, 0);
    rightArm.shoulderPivot.rotation.set(0, 0, 0);
    leftArm.elbowPivot.rotation.set(0, 0, 0);
    rightArm.elbowPivot.rotation.set(0, 0, 0);
    leftLeg.hipPivot.rotation.set(0, 0, 0);
    rightLeg.hipPivot.rotation.set(0, 0, 0);
    leftLeg.kneePivot.rotation.set(0, 0, 0);
    rightLeg.kneePivot.rotation.set(0, 0, 0);

    if (mode === 'cycle') {
      pelvisPivot.position.set(0, 0.72, 0.42);
      upperBodyPivot.rotation.x = -0.98;
      headPivot.rotation.x = 0.78;
      leftArm.shoulderPivot.rotation.set(0.85, 0, 0.14);
      rightArm.shoulderPivot.rotation.set(0.85, 0, -0.14);
      leftArm.elbowPivot.rotation.x = 0.35;
      rightArm.elbowPivot.rotation.x = 0.35;
      leftLeg.hipPivot.rotation.set(-0.65, 0, -0.18);
      rightLeg.hipPivot.rotation.set(-0.65, 0, 0.18);
      leftLeg.kneePivot.rotation.x = -1.25;
      rightLeg.kneePivot.rotation.x = -1.25;
      return;
    }

    if (mode === 'car') {
      pelvisPivot.position.set(0, 0.32, 0.18);
      upperBodyPivot.rotation.x = 0.16;
      headPivot.rotation.x = -0.12;
      headPivot.rotation.y = steerAngle * 0.35;
      leftArm.shoulderPivot.rotation.set(1.02, -0.12, 0.12);
      rightArm.shoulderPivot.rotation.set(1.02, 0.12, -0.12);
      leftArm.elbowPivot.rotation.x = 0.55 - steerAngle * 0.2;
      rightArm.elbowPivot.rotation.x = 0.55 + steerAngle * 0.2;
      leftLeg.hipPivot.rotation.set(1.18, 0, -0.06);
      rightLeg.hipPivot.rotation.set(1.18, 0, 0.06);
      leftLeg.kneePivot.rotation.x = -0.9;
      rightLeg.kneePivot.rotation.x = -0.9;
      return;
    }

    if (mode === 'jump') {
      upperBodyPivot.rotation.x = -0.14;
      leftArm.shoulderPivot.rotation.set(0.55, 0, -0.35);
      rightArm.shoulderPivot.rotation.set(-0.25, 0, 0.35);
      leftLeg.hipPivot.rotation.x = 0.65;
      leftLeg.kneePivot.rotation.x = -0.95;
      rightLeg.hipPivot.rotation.x = -0.25;
      rightLeg.kneePivot.rotation.x = -0.4;
      return;
    }

    if (mode === 'walk' || mode === 'run') {
      const amp = Math.min(1, speedRatio) * (mode === 'run' ? 0.88 : 0.52);
      const swing = Math.sin(animTime) * amp;
      pelvisPivot.position.y = 0.94 + Math.abs(Math.cos(animTime)) * 0.04 * amp;
      upperBodyPivot.rotation.x = mode === 'run' ? -0.16 : -0.05;
      upperBodyPivot.rotation.y = -swing * 0.18;

      leftLeg.hipPivot.rotation.x = swing;
      rightLeg.hipPivot.rotation.x = -swing;
      leftLeg.kneePivot.rotation.x = Math.min(0, -swing * 0.7 - 0.15 * amp);
      rightLeg.kneePivot.rotation.x = Math.min(0, swing * 0.7 - 0.15 * amp);

      leftArm.shoulderPivot.rotation.x = -swing * 0.85;
      rightArm.shoulderPivot.rotation.x = swing * 0.85;
      leftArm.elbowPivot.rotation.x = 0.32 + Math.max(0, -swing) * 0.45;
      rightArm.elbowPivot.rotation.x = 0.32 + Math.max(0, swing) * 0.45;
      return;
    }

    const breath = Math.sin(animTime * 2.0);
    upperBodyPivot.rotation.x = breath * 0.02;
    leftArm.shoulderPivot.rotation.z = -0.08 - breath * 0.015;
    rightArm.shoulderPivot.rotation.z = 0.08 + breath * 0.015;
    leftArm.elbowPivot.rotation.x = 0.18;
    rightArm.elbowPivot.rotation.x = 0.18;
  }

  return {
    group,
    get config() {
      return { ...config };
    },
    applyConfig,
    setPose
  };
}
