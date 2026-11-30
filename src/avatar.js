import * as THREE from 'three';

export const DEFAULT_AVATAR_CONFIG = {
  skinTone: '#d49b76',
  hairStyle: 'short', // 'short' | 'long' | 'undercut' | 'bald' | 'cowboy' | 'helmet'
  hairColor: '#1e1611',
  outfit: 'tron', // 'tron' | 'urban' | 'western' | 'tactical'
  outfitColor: '#121822',
  accentColor: '#00f3ff',
  bodyBuild: 'athletic', // 'slim' | 'athletic' | 'broad'
  accessory: 'none' // 'none' | 'sunglasses' | 'visor' | 'disc'
};

export const AVATAR_PRESETS = {
  skinTones: ['#f4d0b8', '#e4b28d', '#d49b76', '#b07752', '#7d4f32', '#4a2d1b'],
  hairColors: ['#1e1611', '#5a3822', '#c99b52', '#9c3322', '#cfd6df', '#00d4ff'],
  outfitColors: ['#121822', '#4a2c1a', '#162742', '#293826', '#5a1820', '#cfd8e3'],
  accentColors: ['#00f3ff', '#ff7b00', '#ff00cc', '#00ff9d', '#ffd166', '#ff2e4c']
};

export function createRealisticAvatar(initialConfig = {}) {
  const config = { ...DEFAULT_AVATAR_CONFIG, ...initialConfig };

  const group = new THREE.Group();
  const bodyScaleRoot = new THREE.Group();
  group.add(bodyScaleRoot);

  // Materiais PBR realistas
  const skinMat = new THREE.MeshStandardMaterial({
    color: config.skinTone,
    roughness: 0.56,
    metalness: 0.04
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: config.hairColor,
    roughness: 0.72,
    metalness: 0.08
  });
  const outfitMat = new THREE.MeshStandardMaterial({
    color: config.outfitColor,
    roughness: 0.45,
    metalness: 0.25
  });
  const secondaryClothMat = new THREE.MeshStandardMaterial({
    color: 0x1a202c,
    roughness: 0.65,
    metalness: 0.1
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x161b24,
    roughness: 0.78,
    metalness: 0.08
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x120d0a,
    roughness: 0.52,
    metalness: 0.18
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3b2214,
    roughness: 0.62,
    metalness: 0.12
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
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x2f5370, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.1 });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0x8d4e46, roughness: 0.5 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a44a, metalness: 0.85, roughness: 0.25 });

  function enableShadows(obj) {
    obj.traverse((ch) => {
      if (ch.isMesh) {
        ch.castShadow = true;
        ch.receiveShadow = true;
      }
    });
  }

  // --- Estrutura articulada (~1.82m) ---
  const pelvisPivot = new THREE.Group();
  pelvisPivot.position.set(0, 0.94, 0);
  bodyScaleRoot.add(pelvisPivot);

  const pelvisMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.08, 6, 14), pantsMat);
  pelvisMesh.rotation.z = Math.PI / 2;
  pelvisMesh.scale.set(0.82, 1.05, 0.85);
  pelvisPivot.add(pelvisMesh);

  // Cinto
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.158, 0.065, 18), leatherMat);
  belt.position.y = 0.06;
  belt.scale.set(1.05, 1, 0.82);
  pelvisPivot.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.03), brassMat);
  buckle.position.set(0, 0.06, -0.13);
  pelvisPivot.add(buckle);

  // Tronco superior
  const upperBodyPivot = new THREE.Group();
  upperBodyPivot.position.set(0, 0.08, 0);
  pelvisPivot.add(upperBodyPivot);

  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.142, 0.24, 16), outfitMat);
  abdomen.position.y = 0.13;
  abdomen.scale.set(1.08, 1, 0.78);
  upperBodyPivot.add(abdomen);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.16, 8, 16), outfitMat);
  chest.rotation.z = Math.PI / 2;
  chest.position.set(0, 0.34, -0.01);
  chest.scale.set(0.88, 1.15, 0.82);
  upperBodyPivot.add(chest);

  // Camisa interna / gola
  const innerShirt = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 0.28, 12), secondaryClothMat);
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

  // Urbano GTA (Gola aberta + zíper metálico)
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

  // Fora-da-Lei RDR2 (Casaco longo + lenço no pescoço)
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

  // Tático (Colete + ombreiras)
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

  // Acessório Disco nas costas
  const backDiscAcc = new THREE.Group();
  const discRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 10, 24), accentMat);
  const discPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 20), darkGlassMat);
  discPlate.rotation.x = Math.PI / 2;
  backDiscAcc.add(discRing, discPlate);
  backDiscAcc.position.set(0, 0.31, 0.155);
  upperBodyPivot.add(backDiscAcc);

  // --- Pescoço & Cabeça Realista ---
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.12, 14), skinMat);
  neck.position.set(0, 0.51, 0);
  upperBodyPivot.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.57, 0);
  upperBodyPivot.add(headPivot);

  // Crânio + mandíbula esculpida
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.118, 20, 18), skinMat);
  cranium.scale.set(0.92, 1.08, 1.0);
  cranium.position.set(0, 0.12, 0);
  headPivot.add(cranium);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.095, 0.13), skinMat);
  jaw.position.set(0, 0.058, -0.018);
  headPivot.add(jaw);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.052, 6), skinMat);
  nose.rotation.x = -Math.PI / 2 + 0.32;
  nose.position.set(0, 0.105, -0.12);
  headPivot.add(nose);

  const earGeo = new THREE.SphereGeometry(0.025, 10, 10);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.55, 1.2, 0.8);
  earL.position.set(-0.108, 0.11, 0.005);
  const earR = earL.clone();
  earR.position.x = 0.108;
  headPivot.add(earL, earR);

  // Olhos & Sobrancelhas & Boca
  [-0.04, 0.04].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), scleraMat);
    sclera.position.set(ex, 0.132, -0.102);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), irisMat);
    iris.position.set(ex, 0.132, -0.111);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 8), pupilMat);
    pupil.position.set(ex, 0.132, -0.117);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.009, 0.012), hairMat);
    brow.position.set(ex, 0.155, -0.108);
    brow.rotation.z = ex < 0 ? 0.08 : -0.08;
    headPivot.add(sclera, iris, pupil, brow);
  });

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.011, 0.012), lipMat);
  mouth.position.set(0, 0.062, -0.105);
  headPivot.add(mouth);

  // --- Cabelos / Chapéu / Capacete ---
  const hairGroups = {
    short: new THREE.Group(),
    long: new THREE.Group(),
    undercut: new THREE.Group(),
    bald: new THREE.Group(),
    cowboy: new THREE.Group(),
    helmet: new THREE.Group()
  };

  // Curto natural
  const shortCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.124, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  shortCap.position.set(0, 0.132, 0.01);
  shortCap.rotation.x = 0.18;
  const shortFringe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.08), hairMat);
  shortFringe.position.set(0, 0.2, -0.06);
  hairGroups.short.add(shortCap, shortFringe);

  // Longo
  const longCap = shortCap.clone();
  const longBack = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.24, 12), hairMat);
  longBack.position.set(0, 0.04, 0.045);
  longBack.scale.set(1.0, 1, 0.72);
  hairGroups.long.add(longCap, longBack);

  // Undercut moderno
  const underTop = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.18), hairMat);
  underTop.position.set(0, 0.23, -0.01);
  underTop.rotation.x = -0.12;
  const underBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.121, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
    hairMat
  );
  underBack.position.set(0, 0.13, 0.015);
  underBack.rotation.x = 0.2;
  hairGroups.undercut.add(underTop, underBack);

  // Chapéu Cowboy RDR2
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.255, 0.018, 24), leatherMat);
  hatBrim.position.set(0, 0.2, 0);
  hatBrim.scale.set(0.95, 1, 1.12);
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.132, 0.11, 18), leatherMat);
  hatCrown.position.set(0, 0.255, 0);
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.134, 0.134, 0.022, 18), accentMat);
  hatBand.position.set(0, 0.215, 0);
  const hatBaseHair = shortCap.clone();
  hairGroups.cowboy.add(hatBaseHair, hatBrim, hatCrown, hatBand);

  // Capacete Tron
  const helmShell = new THREE.Mesh(new THREE.SphereGeometry(0.136, 20, 18), darkGlassMat);
  helmShell.scale.set(0.96, 1.08, 1.08);
  helmShell.position.set(0, 0.125, 0);
  const helmVisor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.132, 0.132, 0.042, 20, 1, true, -Math.PI * 0.38, Math.PI * 0.76),
    accentMat
  );
  helmVisor.rotation.y = Math.PI;
  helmVisor.position.set(0, 0.13, -0.01);
  hairGroups.helmet.add(helmShell, helmVisor);

  Object.values(hairGroups).forEach((g) => headPivot.add(g));

  // Acessórios faciais (Óculos escuros / Visor AR)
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

  // --- Braços Articulados ---
  function createArm(sideSign) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(sideSign * 0.225, 0.41, 0);
    upperBodyPivot.add(shoulderPivot);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 6, 12), outfitMat);
    upperArm.position.y = -0.13;
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.27, 0);
    shoulderPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.21, 6, 12), outfitMat);
    forearm.position.y = -0.12;
    elbowPivot.add(forearm);

    const cuffLine = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.009, 6, 14), accentMat);
    cuffLine.rotation.x = Math.PI / 2;
    cuffLine.position.y = -0.21;
    elbowPivot.add(cuffLine);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), skinMat);
    hand.scale.set(0.85, 1.15, 0.7);
    hand.position.y = -0.255;
    elbowPivot.add(hand);

    return { shoulderPivot, elbowPivot, cuffLine };
  }

  const leftArm = createArm(-1);
  const rightArm = createArm(1);

  // --- Pernas Articuladas ---
  function createLeg(sideSign) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(sideSign * 0.1, -0.02, 0);
    pelvisPivot.add(hipPivot);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.32, 6, 12), pantsMat);
    thigh.position.y = -0.2;
    hipPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.43, 0);
    hipPivot.add(kneePivot);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.3, 6, 12), pantsMat);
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

  // Aplica configuração de aparência ao vivo
  function applyConfig(partial = {}) {
    Object.assign(config, partial);

    skinMat.color.set(config.skinTone);
    hairMat.color.set(config.hairColor);
    outfitMat.color.set(config.outfitColor);
    accentMat.color.set(config.accentColor);
    accentMat.emissive.set(config.accentColor);
    arVisorMesh.material.color.set(config.accentColor);
    arVisorMesh.material.emissive.set(config.accentColor);

    // Cor da calça adapta ao estilo
    if (config.outfit === 'western') {
      pantsMat.color.set('#2c241d');
      bootMat.color.set('#3b2112');
    } else if (config.outfit === 'urban') {
      pantsMat.color.set('#1b2636');
      bootMat.color.set('#111419');
    } else if (config.outfit === 'tactical') {
      pantsMat.color.set('#1c221d');
      bootMat.color.set('#101210');
    } else {
      pantsMat.color.set(config.outfitColor);
      bootMat.color.set('#0b1018');
    }

    // Visibilidade cabelo/chapéu/capacete
    Object.entries(hairGroups).forEach(([k, g]) => {
      g.visible = k === config.hairStyle;
    });

    // Visibilidade camadas de roupa
    Object.entries(outfitLayers).forEach(([k, g]) => {
      g.visible = k === config.outfit;
    });

    const isTron = config.outfit === 'tron';
    leftArm.cuffLine.visible = isTron;
    rightArm.cuffLine.visible = isTron;
    leftLeg.legNeon.visible = isTron;
    rightLeg.legNeon.visible = isTron;

    // Acessórios
    glassesGroup.visible = config.accessory === 'sunglasses' && config.hairStyle !== 'helmet';
    arVisorMesh.visible = config.accessory === 'visor' && config.hairStyle !== 'helmet';
    backDiscAcc.visible = config.accessory === 'disc' || isTron;

    // Porte físico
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
    // Reseta transformações padrão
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
      // Pose de piloto agachado na Light Cycle (imagem 2)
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
      // Pose sentado no cockpit do Light Runner (imagem 1)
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

    // Idle respirando suavemente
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
