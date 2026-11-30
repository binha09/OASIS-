import * as THREE from 'three';

function createAutomotiveMaterials(accentHex = 0x00f3ff) {
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x070d17,
    metalness: 0.86,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0x7b8ea3,
    metalness: 0.94,
    roughness: 0.16
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x0b1018,
    metalness: 0.45,
    roughness: 0.32
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x06182c,
    metalness: 0.92,
    roughness: 0.06,
    clearcoat: 1.0
  });

  const neonMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 2.35,
    roughness: 0.15
  });

  return { bodyMat, chromeMat, tireMat, glassMat, neonMat };
}

function enableShadows(root) {
  root.traverse((ch) => {
    if (ch.isMesh) {
      ch.castShadow = true;
      ch.receiveShadow = true;
    }
  });
}

// =========================================================================
// 1. LIGHT CYCLE GEN-5 (Baseada na Imagem 2 — Rodas Ocas & Carenagem Fluida)
// =========================================================================
export function createLightCycleGen5(accentHex = '#00f3ff') {
  const group = new THREE.Group();
  const { bodyMat, chromeMat, tireMat, glassMat, neonMat } = createAutomotiveMaterials(accentHex);

  function buildHublessWheel(zPos) {
    const wGroup = new THREE.Group();
    wGroup.position.set(0, 0.78, zPos);

    // Pneu largo oco
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.78, 0.78, 0.56, 32, 1, true),
      tireMat
    );
    tire.rotation.z = Math.PI / 2;
    wGroup.add(tire);

    // Tambor interno metálico usinado
    const innerDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.6, 0.54, 28, 1, true),
      chromeMat
    );
    innerDrum.rotation.z = Math.PI / 2;
    innerDrum.material = new THREE.MeshStandardMaterial({
      color: 0x2a3d52,
      metalness: 0.92,
      roughness: 0.2,
      side: THREE.DoubleSide
    });
    wGroup.add(innerDrum);

    // Anéis neon duplos nas bordas da roda oca
    [-0.27, 0.27].forEach((sideX) => {
      const neonRing = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.068, 12, 36), neonMat);
      neonRing.rotation.y = Math.PI / 2;
      neonRing.position.x = sideX;
      wGroup.add(neonRing);
    });

    // Brilho ciano interno do aro
    const innerGlow = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.03, 8, 28), neonMat);
    innerGlow.rotation.y = Math.PI / 2;
    wGroup.add(innerGlow);

    return wGroup;
  }

  const wheelFront = buildHublessWheel(-1.52);
  const wheelRear = buildHublessWheel(1.48);
  group.add(wheelFront, wheelRear);

  // Carenagem dianteira envolvente sobre a roda
  const frontCowling = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65),
    bodyMat
  );
  frontCowling.scale.set(0.76, 0.98, 1.15);
  frontCowling.position.set(0, 0.85, -1.52);
  frontCowling.rotation.x = -0.18;
  group.add(frontCowling);

  // Grade frontal com duas barras verticais neon
  const noseGrille = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.72, 0.26), tireMat);
  noseGrille.position.set(0, 0.78, -2.35);
  noseGrille.rotation.x = 0.14;
  group.add(noseGrille);

  [-0.22, 0.22].forEach((nx) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.74, 0.09), neonMat);
    bar.position.set(nx, 0.8, -2.32);
    bar.rotation.x = 0.16;
    group.add(bar);
  });

  // Corpo central esculpido & motor cromado lateral
  const spineBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 2.2, 8, 18), bodyMat);
  spineBridge.rotation.x = Math.PI / 2 - 0.08;
  spineBridge.scale.set(1.25, 1.0, 0.88);
  spineBridge.position.set(0, 1.02, -0.05);
  group.add(spineBridge);

  const engineCore = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.15, 18), chromeMat);
  engineCore.rotation.x = Math.PI / 2;
  engineCore.position.set(0, 0.64, -0.02);
  group.add(engineCore);

  // Faixas luminosas fluidas ao longo da carenagem
  [-0.36, 0.36].forEach((sx) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 2.85), neonMat);
    strip.position.set(sx, 0.96, -0.12);
    strip.rotation.x = -0.06;
    group.add(strip);
  });

  // Para-brisa escuro + guidão e faróis
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.82), glassMat);
  windshield.position.set(0, 1.32, -0.82);
  windshield.rotation.x = 0.34;
  group.add(windshield);

  [-0.42, 0.42].forEach((hx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.26, 10), chromeMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(hx, 0.95, -0.62);
    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), neonMat);
    pod.position.set(hx * 1.12, 0.94, -0.68);
    group.add(grip, pod);
  });

  // Suporte do avatar piloto
  const avatarMount = new THREE.Group();
  avatarMount.position.set(0, 0.28, 0.12);
  group.add(avatarMount);

  const headlight = new THREE.PointLight(accentHex, 3.0, 32, 1.6);
  headlight.position.set(0, 1.0, -2.7);
  group.add(headlight);

  enableShadows(group);

  return {
    group,
    avatarMount,
    setAccentColor(hex) {
      neonMat.color.set(hex);
      neonMat.emissive.set(hex);
      headlight.color.set(hex);
    },
    updateVisuals(dt, speed, steerAngle) {
      const spin = speed * dt * 1.3;
      wheelFront.rotation.x -= spin;
      wheelRear.rotation.x -= spin;
      wheelFront.rotation.y = steerAngle * 0.28;
    }
  };
}

// =========================================================================
// 2. LIGHT RUNNER CARRO TRON (Baseado na Imagem 1 — 4 Rodas Largas & Cockpit Duplo)
// =========================================================================
export function createLightRunnerCar(accentHex = '#00f3ff') {
  const group = new THREE.Group();
  const { bodyMat, chromeMat, tireMat, glassMat, neonMat } = createAutomotiveMaterials(accentHex);

  const wheels = [];
  const frontSteerPivots = [];

  function buildBarrelWheel(xPos, zPos, isFront) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(xPos, 0.76, zPos);
    group.add(steerPivot);

    const wSpin = new THREE.Group();
    steerPivot.add(wSpin);

    // Pneu cilíndrico ultra-largo estilo Light Runner
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.82, 30), tireMat);
    tire.rotation.z = Math.PI / 2;
    wSpin.add(tire);

    // Faixa neon central envolvente no pneu
    const centerStripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.772, 0.772, 0.085, 30, 1, true),
      neonMat
    );
    centerStripe.rotation.z = Math.PI / 2;
    wSpin.add(centerStripe);

    // Aros neon laterais + cubo metálico exposto
    [-0.41, 0.41].forEach((sideX) => {
      const rimGlow = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.045, 10, 28), neonMat);
      rimGlow.rotation.y = Math.PI / 2;
      rimGlow.position.x = sideX;
      wSpin.add(rimGlow);
    });

    const hubCore = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.85, 12), chromeMat);
    hubCore.rotation.z = Math.PI / 2;
    wSpin.add(hubCore);

    // Braços de suspensão metálicos ligando a roda ao chassi
    const dirToCenter = xPos < 0 ? 1 : -1;
    [-0.18, 0.18].forEach((offY) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.09, 0.14), chromeMat);
      arm.position.set(xPos + dirToCenter * 0.48, 0.74 + offY, zPos);
      arm.rotation.z = dirToCenter * offY * 0.45;
      group.add(arm);
    });

    wheels.push(wSpin);
    if (isFront) frontSteerPivots.push(steerPivot);
  }

  // 4 Rodas largas expostas
  buildBarrelWheel(-1.58, -1.82, true);
  buildBarrelWheel(1.58, -1.82, true);
  buildBarrelWheel(-1.62, 1.72, false);
  buildBarrelWheel(1.62, 1.72, false);

  // Fuselagem central aerodinâmica
  const mainHull = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.62, 3.65), bodyMat);
  mainHull.position.set(0, 0.66, 0.15);
  group.add(mainHull);

  // Bico dianteiro alongado + Turbina central + Cruz Neon (X)
  const noseNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.56, 1.35, 16), bodyMat);
  noseNeck.rotation.x = Math.PI / 2;
  noseNeck.position.set(0, 0.66, -1.65);
  group.add(noseNeck);

  const nosePod = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.54, 1.05), bodyMat);
  nosePod.position.set(0, 0.68, -2.55);
  group.add(nosePod);

  const turbineRing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.48, 18), chromeMat);
  turbineRing.rotation.x = Math.PI / 2;
  turbineRing.position.set(0, 0.62, -3.12);
  group.add(turbineRing);

  const turbineGlow = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.04, 10, 24), neonMat);
  turbineGlow.position.set(0, 0.62, -3.35);
  group.add(turbineGlow);

  // Assinatura frontal em Cruz / X brilhante da Imagem 1
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.11, 0.14), neonMat);
  crossH.position.set(0, 0.72, -3.02);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.62, 0.14), neonMat);
  crossV.position.set(0, 0.72, -3.02);
  group.add(crossH, crossV);

  // Barbatana dorsal central brilhante dividindo os dois assentos!
  const spineWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 4.35), bodyMat);
  spineWall.position.set(0, 1.02, -0.2);
  const spineNeon = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.11, 4.95), neonMat);
  spineNeon.position.set(0, 1.28, -0.35);
  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.055, 10, 24), neonMat);
  collarRing.position.set(0, 0.68, -1.35);
  group.add(spineWall, spineNeon, collarRing);

  // Pods aerodinâmicos laterais
  [-1.08, 1.08].forEach((px) => {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 1.75), bodyMat);
    pod.position.set(px, 0.65, 0.32);
    const podEdge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 1.65), neonMat);
    podEdge.position.set(px * 1.26, 0.78, 0.32);
    group.add(pod, podEdge);
  });

  // Cockpit duplo aberto + Volante do piloto
  const cockpitRecess = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 1.55), tireMat);
  cockpitRecess.position.set(0, 0.88, 0.28);
  group.add(cockpitRecess);

  [-0.44, 0.44].forEach((sx) => {
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.14), glassMat);
    seatBack.position.set(sx, 1.05, 0.82);
    seatBack.rotation.x = 0.22;
    const seatTrim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.16), neonMat);
    seatTrim.position.set(sx, 1.32, 0.88);
    group.add(seatBack, seatTrim);
  });

  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 18), neonMat);
  steeringWheel.position.set(-0.44, 1.06, -0.25);
  steeringWheel.rotation.x = -0.35;
  group.add(steeringWheel);

  // Suporte do avatar motorista (assento esquerdo)
  const avatarMount = new THREE.Group();
  avatarMount.position.set(-0.44, 0.55, 0.46);
  group.add(avatarMount);

  // Lanternas traseiras neon
  const rearStrip = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.12, 0.1), neonMat);
  rearStrip.position.set(0, 0.85, 2.02);
  group.add(rearStrip);

  const headlight = new THREE.PointLight(accentHex, 3.6, 40, 1.5);
  headlight.position.set(0, 0.9, -3.5);
  group.add(headlight);

  enableShadows(group);

  return {
    group,
    avatarMount,
    setAccentColor(hex) {
      neonMat.color.set(hex);
      neonMat.emissive.set(hex);
      headlight.color.set(hex);
    },
    updateVisuals(dt, speed, steerAngle) {
      const spin = speed * dt * 1.3;
      wheels.forEach((w) => {
        w.rotation.x -= spin;
      });
      frontSteerPivots.forEach((p) => {
        p.rotation.y = steerAngle * 0.36;
      });
      steeringWheel.rotation.z = -steerAngle * 0.9;
    }
  };
}

// =========================================================================
// 3. SUPERCARRO ESPORTIVO REALISTA (ESTILO GTA — COMPRÁVEL NA CONCESSIONÁRIA)
// =========================================================================
export function createGtaSportsCar(paintHex = '#c62828') {
  const group = new THREE.Group();

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    metalness: 0.72,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    metalness: 0.45,
    roughness: 0.4
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e1a26,
    metalness: 0.9,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78
  });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd8dee6, metalness: 0.92, roughness: 0.18 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.82 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d1, emissiveIntensity: 2.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff1e1e, emissive: 0xff1100, emissiveIntensity: 2.0 });

  // Carroceria baixa esportiva
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.56, 4.75), paintMat);
  lowerBody.position.set(0, 0.56, 0);
  const hoodSlope = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.28, 1.65), paintMat);
  hoodSlope.position.set(0, 0.8, -1.45);
  hoodSlope.rotation.x = 0.12;
  const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.34, 1.35), paintMat);
  rearDeck.position.set(0, 0.86, 1.55);
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.1, 4.92), carbonMat);
  splitter.position.set(0, 0.28, 0);

  // Cabine envidraçada + teto esportivo
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.54, 2.05), glassMat);
  cabin.position.set(0, 1.08, 0.15);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 1.35), carbonMat);
  roof.position.set(0, 1.36, 0.25);

  // Aerofólio traseiro
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.08, 0.32), carbonMat);
  wing.position.set(0, 1.18, 2.22);
  [-0.7, 0.7].forEach((wx) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.18), carbonMat);
    strut.position.set(wx, 1.04, 2.18);
    group.add(strut);
  });

  // Faróis & Lanternas LED
  [-0.72, 0.72].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.08), headMat);
    hl.position.set(lx, 0.68, -2.38);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.08), tailMat);
    tl.position.set(lx, 0.76, 2.38);
    group.add(hl, tl);
  });

  const headlight = new THREE.PointLight(0xfff1cc, 3.8, 38, 1.5);
  headlight.position.set(0, 0.85, -3.1);

  group.add(lowerBody, hoodSlope, rearDeck, splitter, cabin, roof, wing, headlight);

  // 4 Rodas esportivas com esterçamento dianteiro
  const wheels = [];
  const frontSteer = [];
  [
    [-1.06, -1.48, true],
    [1.06, -1.48, true],
    [-1.08, 1.48, false],
    [1.08, 1.48, false]
  ].forEach(([wx, wz, isFront]) => {
    const sp = new THREE.Group();
    sp.position.set(wx, 0.42, wz);
    group.add(sp);
    const spin = new THREE.Group();
    sp.add(spin);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.34, 24), tireMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.36, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    spin.add(tire, rim);
    wheels.push(spin);
    if (isFront) frontSteer.push(sp);
  });

  const avatarMount = new THREE.Group();
  avatarMount.position.set(-0.42, 0.46, 0.28);
  group.add(avatarMount);

  enableShadows(group);

  return {
    group,
    avatarMount,
    setPaintColor(hex) {
      paintMat.color.set(hex);
    },
    setAccentColor(hex) {
      paintMat.color.set(hex);
    },
    updateVisuals(dt, speed, steerAngle) {
      const spin = speed * dt * 2.1;
      wheels.forEach((w) => {
        w.rotation.x -= spin;
      });
      frontSteer.forEach((p) => {
        p.rotation.y = steerAngle * 0.4;
      });
    }
  };
}
