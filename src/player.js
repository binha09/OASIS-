import * as THREE from 'three';
import { createRealisticAvatar } from './avatar.js';
import { createLightCycleGen5, createLightRunnerCar, createGtaSportsCar } from './vehicles.js';

export function createPlayer(scene, audio) {
  const root = new THREE.Group();
  root.position.set(0, 0, 42);
  scene.add(root);

  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);

  const avatar = createRealisticAvatar();
  const cycle = createLightCycleGen5(avatar.config.accentColor);
  const car = createLightRunnerCar(avatar.config.accentColor);
  const gtaCar = createGtaSportsCar('#c62828');

  tiltGroup.add(cycle.group);
  tiltGroup.add(car.group);
  tiltGroup.add(gtaCar.group);

  // Avatar começa montado na Light Cycle Gen-5
  let vehicleMode = 'cycle'; // 'cycle' | 'car' | 'gta' | 'avatar'
  cycle.avatarMount.add(avatar.group);
  car.group.visible = false;
  gtaCar.group.visible = false;

  // --- Rastros de Luz Duplos (1 para Moto, 2 para Carro Light Runner) ---
  function createRibbonTrail(colorHex) {
    const MAX_TRAIL = 110;
    const positions = new Float32Array(MAX_TRAIL * 2 * 3);
    const uvs = new Float32Array(MAX_TRAIL * 2 * 2);
    const indices = [];
    for (let i = 0; i < MAX_TRAIL - 1; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uColor: { value: new THREE.Color(colorHex) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float fade = pow(1.0 - vUv.x, 1.45);
          float edge = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
          float rim = smoothstep(0.7, 0.98, vUv.y) * 0.9;
          float alpha = fade * (0.42 * edge + 0.55 * rim);
          gl_FragColor = vec4(uColor * (1.1 + rim), alpha);
        }
      `
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);

    const points = [];
    function reset(pos) {
      points.length = 0;
      for (let i = 0; i < MAX_TRAIL; i++) {
        points.push(pos.clone());
      }
      sync();
    }
    function push(pos) {
      points.pop();
      points.unshift(pos);
      sync();
    }
    function sync() {
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const u = i / (points.length - 1);
        const bi = i * 6;
        positions[bi] = p.x;
        positions[bi + 1] = p.y + 0.06;
        positions[bi + 2] = p.z;
        positions[bi + 3] = p.x;
        positions[bi + 4] = p.y + 1.38;
        positions[bi + 5] = p.z;

        const ui = i * 4;
        uvs[ui] = u;
        uvs[ui + 1] = 0;
        uvs[ui + 2] = u;
        uvs[ui + 3] = 1;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.uv.needsUpdate = true;
    }

    reset(root.position);
    return { mesh, mat, reset, push };
  }

  const trailLeft = createRibbonTrail(avatar.config.accentColor);
  const trailRight = createRibbonTrail(avatar.config.accentColor);
  trailRight.mesh.visible = false;

  // --- Onda Scanner AR ---
  const scanMat = new THREE.MeshBasicMaterial({
    color: 0x00f3ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const scanRing = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 64), scanMat);
  scanRing.rotation.x = -Math.PI / 2;
  scanRing.visible = false;
  scene.add(scanRing);

  // --- Discos de Identidade & Partículas (Faíscas + Poeira Mundo 357) ---
  const activeDiscs = [];
  const sparkBursts = [];
  let discCooldown = 0;

  function spawnSparkBurst(pos, colorHex = 0x00f3ff, count = 18, gravity = 20, size = 0.45) {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;
      velocities.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          Math.random() * 8 + 1.5,
          (Math.random() - 0.5) * 14
        )
      );
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: colorHex,
      size,
      transparent: true,
      opacity: 0.9,
      blending: gravity < 5 ? THREE.NormalBlending : THREE.AdditiveBlending
    });
    const points = new THREE.Points(geo, mat);
    scene.add(points);
    sparkBursts.push({ points, velocities, life: 0.55, maxLife: 0.55, gravity });
  }

  // Estado de movimento e câmera
  const keys = {};
  let isFirstPerson = false;
  let customizerActive = false;
  let speed = 0;
  let velY = 0;
  let grounded = true;
  let turbo = 100;
  let isBoosting = false;
  let yaw = 0;
  let camYawOffset = 0;
  let camPitch = 0.22;
  let customizerYaw = 0.28;
  let isDragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let scanTimer = 0;
  let scanCooldown = 0;
  let externalBoostTimer = 0;
  let trailAccum = 0;
  let dustAccum = 0;
  let walkAnimTime = 0;
  let smoothTurn = 0;
  let dashTimer = 0;
  let dashCooldown = 0;
  let shakeIntensity = 0;

  function addCameraShake(amount) {
    shakeIntensity = Math.min(1.2, shakeIntensity + amount);
  }

  function setKey(code, pressed) {
    keys[code] = pressed;
  }

  function applyVehicleVisibility(arActive) {
    if (arActive) {
      cycle.group.visible = false;
      car.group.visible = false;
      gtaCar.group.visible = false;
      avatar.group.visible = false;
      trailLeft.mesh.visible = false;
      trailRight.mesh.visible = false;
      return;
    }

    if (customizerActive) {
      cycle.group.visible = false;
      car.group.visible = false;
      gtaCar.group.visible = false;
      avatar.group.visible = true;
      trailLeft.mesh.visible = false;
      trailRight.mesh.visible = false;
      return;
    }

    if (isFirstPerson) {
      cycle.group.visible = vehicleMode === 'cycle';
      car.group.visible = vehicleMode === 'car';
      gtaCar.group.visible = vehicleMode === 'gta';
      avatar.group.visible = vehicleMode !== 'avatar';
    } else {
      cycle.group.visible = vehicleMode === 'cycle';
      car.group.visible = vehicleMode === 'car';
      gtaCar.group.visible = vehicleMode === 'gta';
      avatar.group.visible = true;
    }
  }

  function setVehicleMode(nextMode) {
    if (vehicleMode === nextMode) return vehicleMode;
    vehicleMode = nextMode;

    if (vehicleMode === 'cycle') {
      cycle.avatarMount.add(avatar.group);
    } else if (vehicleMode === 'car') {
      car.avatarMount.add(avatar.group);
    } else if (vehicleMode === 'gta') {
      gtaCar.avatarMount.add(avatar.group);
    } else {
      tiltGroup.add(avatar.group);
    }

    avatar.group.position.set(0, 0, 0);
    avatar.group.rotation.set(0, 0, 0);
    trailLeft.reset(root.position);
    trailRight.reset(root.position);
    speed *= 0.45;
    audio.playModeSwitch();
    return vehicleMode;
  }

  function cycleVehicleMode() {
    const order = ['cycle', 'car', 'gta', 'avatar'];
    const idx = (order.indexOf(vehicleMode) + 1) % order.length;
    return setVehicleMode(order[idx]);
  }

  function toggleCameraView() {
    isFirstPerson = !isFirstPerson;
    return isFirstPerson;
  }

  function setCustomizerMode(active) {
    customizerActive = active;
    if (active) {
      speed = 0;
      tiltGroup.add(avatar.group);
      avatar.group.position.set(0, 0, 0);
      avatar.group.rotation.set(0, 0, 0);
      customizerYaw = 0.25;
    } else {
      // Restaura o avatar no veículo atual
      if (vehicleMode === 'cycle') cycle.avatarMount.add(avatar.group);
      else if (vehicleMode === 'car') car.avatarMount.add(avatar.group);
      else if (vehicleMode === 'gta') gtaCar.avatarMount.add(avatar.group);
      else tiltGroup.add(avatar.group);
    }
  }

  function updateAvatarConfig(partial) {
    avatar.applyConfig(partial);
    const accent = avatar.config.accentColor;
    cycle.setAccentColor(accent);
    car.setAccentColor(accent);
    trailLeft.mat.uniforms.uColor.value.set(accent);
    trailRight.mat.uniforms.uColor.value.set(accent);
  }

  function unlockGoldSkin() {
    updateAvatarConfig({ accentColor: '#ffd166' });
  }

  function teleportTo(x, y, z, newYaw = 0) {
    root.position.set(x, y, z);
    yaw = newYaw;
    speed = 0;
    velY = 0;
    tiltGroup.rotation.set(0, 0, 0);
    trailLeft.reset(root.position);
    trailRight.reset(root.position);
  }

  function triggerScanner() {
    if (scanCooldown > 0) return false;
    scanTimer = 1.8;
    scanCooldown = 4.0;
    scanRing.visible = true;
    scanRing.position.set(root.position.x, root.position.y + 0.35, root.position.z);
    scanRing.scale.setScalar(1);
    audio.playScannerPulse();
    return true;
  }

  function throwDisc(camera, targetList = []) {
    if (discCooldown > 0 || activeDiscs.length >= 2) return false;
    discCooldown = 0.24;

    const accent = avatar.config.accentColor;
    const discMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 2.6
    });

    const discMesh = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.09, 8, 24), discMat);
    outer.rotation.x = Math.PI / 2;
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.36, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    inner.rotation.x = Math.PI / 2;
    const discLight = new THREE.PointLight(accent, 3.8, 18, 1.5);
    discMesh.add(outer, inner, discLight);

    const startPos = root.position.clone().add(new THREE.Vector3(0, 1.48, 0));
    discMesh.position.copy(startPos);
    scene.add(discMesh);

    // Direção corrigida: nivelada no horizonte da câmera (nunca crava no chão em 3ª pessoa!)
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    const dir = new THREE.Vector3(camDir.x, Math.max(-0.08, Math.min(0.35, camDir.y + 0.14)), camDir.z).normalize();

    // Assistência inteligente de mira (Soft Lock-On em alvos dentro do cone de visão)
    let bestTarget = null;
    let bestScore = 0.86; // ~30 graus de cone
    for (let i = 0; i < targetList.length; i++) {
      const t = targetList[i];
      if (!t || !t.active || !t.position) continue;
      const toT = t.position.clone().sub(startPos);
      const dist = toT.length();
      if (dist > 78 || dist < 1.5) continue;
      toT.normalize();
      const dot = toT.dot(dir);
      if (dot > bestScore) {
        bestScore = dot;
        bestTarget = t;
      }
    }

    if (bestTarget) {
      dir.copy(bestTarget.position).sub(startPos).normalize();
    }

    activeDiscs.push({
      mesh: discMesh,
      dir,
      homingTarget: bestTarget,
      traveled: 0,
      bounces: 0,
      returning: false,
      hitIds: new Set()
    });
    audio.playDiscThrow();
    return true;
  }

  function applyExternalBoost(dirX, dirZ) {
    externalBoostTimer = 0.9;
    speed = Math.max(speed, 74);
    if (Math.abs(dirX) + Math.abs(dirZ) > 0.1) {
      yaw = Math.atan2(-dirX, -dirZ);
    }
  }

  function handlePointerDown(x, y) {
    isDragging = true;
    lastMouseX = x;
    lastMouseY = y;
  }

  function handlePointerMove(x, y, arActive) {
    if (!isDragging) return;
    const dx = x - lastMouseX;
    const dy = y - lastMouseY;
    lastMouseX = x;
    lastMouseY = y;

    if (customizerActive) {
      customizerYaw += dx * 0.01;
      return;
    }

    if (arActive) {
      yaw -= dx * 0.0045;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.004, -0.7, 0.85);
    } else {
      camYawOffset = THREE.MathUtils.clamp(camYawOffset - dx * 0.005, -1.6, 1.6);
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.004, 0.04, 0.72);
    }
  }

  function handlePointerUp() {
    isDragging = false;
  }

  const tempBoxPos = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);

  function update(dt, world, camera, arActive, targetList = [], onTargetHit = null, terrainSampler = null, elapsed = 0, arenaRadius = null) {
    discCooldown = Math.max(0, discCooldown - dt);
    scanCooldown = Math.max(0, scanCooldown - dt);
    externalBoostTimer = Math.max(0, externalBoostTimer - dt);
    dashTimer = Math.max(0, dashTimer - dt);
    dashCooldown = Math.max(0, dashCooldown - dt);
    shakeIntensity = Math.max(0, shakeIntensity - dt * 2.2);

    applyVehicleVisibility(arActive);

    // Modo Estúdio de Personalização (câmera frontal interativa)
    if (customizerActive) {
      avatar.setPose('idle', elapsed, 0, 0);
      const faceYaw = yaw + customizerYaw;
      const forwardX = -Math.sin(faceYaw);
      const forwardZ = -Math.cos(faceYaw);
      const rightX = Math.cos(faceYaw);
      const rightZ = -Math.sin(faceYaw);

      // Posiciona o personagem ligeiramente à direita para não ficar atrás do painel esquerdo
      const camPos = new THREE.Vector3(
        root.position.x + forwardX * 3.1 - rightX * 0.45,
        root.position.y + 1.38,
        root.position.z + forwardZ * 3.1 - rightZ * 0.45
      );
      camera.position.lerp(camPos, Math.min(1, dt * 8));
      camera.lookAt(
        root.position.x - rightX * 0.45,
        root.position.y + 1.12,
        root.position.z - rightZ * 0.45
      );
      audio.updateEngine(0, false, 'avatar');
      return;
    }

    const forward = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    const wantsBoost = !!(keys.ShiftLeft || keys.ShiftRight);
    smoothTurn = THREE.MathUtils.lerp(smoothTurn, turn, Math.min(1, dt * 10));

    if (wantsBoost && turbo > 4 && Math.abs(forward) > 0) {
      isBoosting = true;
      turbo = Math.max(0, turbo - dt * 30);
    } else {
      isBoosting = false;
      turbo = Math.min(100, turbo + dt * 18);
    }

    if (vehicleMode === 'cycle' || vehicleMode === 'car' || vehicleMode === 'gta') {
      const isCar = vehicleMode === 'car' || vehicleMode === 'gta';
      const maxSpeed = isBoosting || externalBoostTimer > 0 ? (isCar ? 78 : 84) : isCar ? 50 : 54;
      const accel = isBoosting ? 66 : isCar ? 40 : 44;

      if (forward > 0) {
        speed = Math.min(maxSpeed, speed + accel * dt);
      } else if (forward < 0) {
        speed = Math.max(-22, speed - 52 * dt);
      } else {
        speed *= Math.pow(0.24, dt);
      }

      const steerFactor = Math.min(1, Math.abs(speed) / 14 + 0.38);
      const turnRate = (isCar ? 2.05 : 2.3) * steerFactor * (speed < -1 ? -1 : 1);
      yaw += turn * turnRate * dt;

      if (vehicleMode === 'cycle') {
        const targetRoll = turn * 0.35 * Math.min(1, Math.abs(speed) / 28);
        cycle.group.rotation.z = THREE.MathUtils.lerp(cycle.group.rotation.z, targetRoll, Math.min(1, dt * 10));
        cycle.updateVisuals(dt, speed, smoothTurn);
        avatar.setPose('cycle', elapsed, 0, smoothTurn);
      } else if (vehicleMode === 'car') {
        const targetBodyRoll = -turn * 0.08 * Math.min(1, Math.abs(speed) / 30);
        car.group.rotation.z = THREE.MathUtils.lerp(car.group.rotation.z, targetBodyRoll, Math.min(1, dt * 8));
        car.updateVisuals(dt, speed, smoothTurn);
        avatar.setPose('car', elapsed, 0, smoothTurn);
      } else {
        const targetBodyRoll = -turn * 0.07 * Math.min(1, Math.abs(speed) / 30);
        gtaCar.group.rotation.z = THREE.MathUtils.lerp(gtaCar.group.rotation.z, targetBodyRoll, Math.min(1, dt * 8));
        gtaCar.updateVisuals(dt, speed, smoothTurn);
        avatar.setPose('car', elapsed, 0, smoothTurn);
      }
    } else {
      // Avatar a pé realista (com Combat Dodge Dash na Arena)
      if (arenaRadius && wantsBoost && dashCooldown <= 0 && turbo >= 20) {
        dashTimer = 0.28;
        dashCooldown = 0.75;
        turbo = Math.max(0, turbo - 20);
        audio.playModeSwitch();
      }
      const moveSpeed = dashTimer > 0 ? 28 : isBoosting ? 18 : 9.5;
      yaw += turn * 2.6 * dt;
      const targetSpeed = (dashTimer > 0 && forward === 0 ? 1 : forward) * moveSpeed;
      speed = THREE.MathUtils.lerp(speed, targetSpeed, Math.min(1, dt * 12));

      if (!grounded) {
        avatar.setPose('jump', elapsed, 1, 0);
      } else if (Math.abs(speed) > 0.6) {
        walkAnimTime += dt * (isBoosting || dashTimer > 0 ? 12 : 7.5);
        avatar.setPose(isBoosting || dashTimer > 0 ? 'run' : 'walk', walkAnimTime, Math.abs(speed) / moveSpeed, 0);
      } else {
        avatar.setPose('idle', elapsed, 0, 0);
      }
    }

    // Salto
    if (keys.Space && grounded) {
      velY = vehicleMode === 'avatar' ? 10.5 : 12.2;
      grounded = false;
    }

    // Movimento horizontal
    const dirX = -Math.sin(yaw);
    const dirZ = -Math.cos(yaw);

    let nextX = root.position.x + dirX * speed * dt;
    let nextZ = root.position.z + dirZ * speed * dt;

    // Colisões com o mundo ativo
    if (!arActive && world?.colliders) {
      for (let i = 0; i < world.colliders.length; i++) {
        const c = world.colliders[i];
        if (nextX > c.minX && nextX < c.maxX && root.position.z > c.minZ && root.position.z < c.maxZ) {
          nextX = root.position.x;
          speed *= 0.4;
        }
        if (nextX > c.minX && nextX < c.maxX && nextZ > c.minZ && nextZ < c.maxZ) {
          nextZ = root.position.z;
          speed *= 0.4;
        }
      }
      const maxRadius = arenaRadius ? arenaRadius - 1.2 : 490;
      const dist = Math.hypot(nextX, nextZ);
      if (dist > maxRadius) {
        nextX *= maxRadius / dist;
        nextZ *= maxRadius / dist;
      }
    }

    root.position.x = nextX;
    root.position.z = nextZ;
    root.rotation.y = yaw;

    // Altura de chão (terreno 3D em Mundo 357 ou rampas em The Grid)
    let groundY = 0;
    if (!arActive) {
      if (terrainSampler) {
        groundY = terrainSampler.getTerrainHeight(nextX, nextZ);
        if (terrainSampler.isInWater(nextX, nextZ)) {
          speed *= Math.pow(0.45, dt);
        }
      } else if (world?.ramps) {
        for (let i = 0; i < world.ramps.length; i++) {
          const r = world.ramps[i];
          const rx = nextX - r.x;
          const rz = nextZ - r.z;
          const cos = Math.cos(-r.rotY);
          const sin = Math.sin(-r.rotY);
          const lx = rx * cos - rz * sin;
          const lz = rx * sin + rz * cos;
          if (Math.abs(lx) < r.halfW && Math.abs(lz) < r.halfL) {
            const t = (r.halfL - lz) / (r.halfL * 2);
            groundY = Math.max(groundY, THREE.MathUtils.clamp(t, 0, 1) * r.height);
          }
        }
        for (let i = 0; i < (world.boostPads?.length || 0); i++) {
          const bp = world.boostPads[i];
          if (Math.hypot(nextX - bp.x, nextZ - bp.z) < bp.radius) {
            applyExternalBoost(bp.dirX, bp.dirZ);
          }
        }
      }
    }

    velY -= 28 * dt;
    root.position.y += velY * dt;
    if (root.position.y <= groundY) {
      root.position.y = groundY;
      velY = 0;
      grounded = true;
    } else {
      grounded = false;
    }

    // Inclinação suave acompanhando o relevo do terreno no Mundo 357
    if (terrainSampler && vehicleMode !== 'avatar' && grounded) {
      const n = terrainSampler.getTerrainNormal(nextX, nextZ);
      const localN = n.clone().applyAxisAngle(upVec, -yaw);
      const targetPitch = Math.atan2(localN.z, localN.y);
      const targetRoll = -Math.atan2(localN.x, localN.y);
      tiltGroup.rotation.x = THREE.MathUtils.lerp(tiltGroup.rotation.x, targetPitch, Math.min(1, dt * 8));
      tiltGroup.rotation.z = THREE.MathUtils.lerp(tiltGroup.rotation.z, targetRoll, Math.min(1, dt * 8));
    } else {
      tiltGroup.rotation.x = THREE.MathUtils.lerp(tiltGroup.rotation.x, 0, Math.min(1, dt * 8));
      tiltGroup.rotation.z = THREE.MathUtils.lerp(tiltGroup.rotation.z, 0, Math.min(1, dt * 8));
    }

    // Rastros neon em The Grid vs Poeira realista no Mundo 357 (Supercarro GTA não deixa muro neon)
    if (!arActive && vehicleMode !== 'avatar' && vehicleMode !== 'gta') {
      if (terrainSampler) {
        trailLeft.mesh.visible = false;
        trailRight.mesh.visible = false;
        dustAccum += dt * Math.abs(speed);
        if (dustAccum > 4.5 && Math.abs(speed) > 12 && grounded) {
          dustAccum = 0;
          const backPos = root.position.clone().add(
            new THREE.Vector3(0, 0.35, 2.0).applyAxisAngle(upVec, yaw)
          );
          spawnSparkBurst(backPos, 0xc2a882, 6, 1.5, 0.55);
        }
      } else {
        trailLeft.mesh.visible = true;
        trailRight.mesh.visible = vehicleMode === 'car';
        trailAccum += dt * Math.max(12, Math.abs(speed));
        if (trailAccum > 0.85) {
          trailAccum = 0;
          if (vehicleMode === 'cycle') {
            const off = new THREE.Vector3(0, 0, 1.85).applyAxisAngle(upVec, yaw);
            trailLeft.push(root.position.clone().add(off));
          } else {
            const offL = new THREE.Vector3(-1.55, 0, 2.1).applyAxisAngle(upVec, yaw);
            const offR = new THREE.Vector3(1.55, 0, 2.1).applyAxisAngle(upVec, yaw);
            trailLeft.push(root.position.clone().add(offL));
            trailRight.push(root.position.clone().add(offR));
          }
        }
      }
    } else {
      trailLeft.mesh.visible = false;
      trailRight.mesh.visible = false;
    }

    // Scanner AR
    if (scanTimer > 0) {
      scanTimer = Math.max(0, scanTimer - dt);
      const prog = 1 - scanTimer / 1.8;
      scanRing.scale.setScalar(4 + prog * 185);
      scanRing.position.set(root.position.x, root.position.y + 0.35, root.position.z);
      scanMat.opacity = (1 - prog) * 0.72;
      if (scanTimer === 0) scanRing.visible = false;
    }

    // Discos de Identidade
    for (let i = activeDiscs.length - 1; i >= 0; i--) {
      const d = activeDiscs[i];
      d.mesh.rotation.y += dt * 18;
      const discSpeed = 68;
      if (!d.returning) {
        // Curva suave magnética em direção ao alvo travado
        if (d.homingTarget && d.homingTarget.active && d.bounces === 0) {
          const desired = d.homingTarget.position.clone().sub(d.mesh.position).normalize();
          d.dir.lerp(desired, Math.min(1, dt * 6.5)).normalize();
        }
        d.mesh.position.addScaledVector(d.dir, discSpeed * dt);
        d.traveled += discSpeed * dt;
        // Ricochete nas paredes circulares da Arena de Discos
        if (arenaRadius) {
          const rHoriz = Math.hypot(d.mesh.position.x, d.mesh.position.z);
          if (rHoriz >= arenaRadius - 0.6 && d.bounces < 2) {
            const nx = d.mesh.position.x / rHoriz;
            const nz = d.mesh.position.z / rHoriz;
            const dot = d.dir.x * nx + d.dir.z * nz;
            if (dot > 0) {
              d.dir.x -= 2 * dot * nx;
              d.dir.z -= 2 * dot * nz;
              d.dir.normalize();
              d.bounces++;
              spawnSparkBurst(d.mesh.position, 0x9ef6ff, 12);
              audio.playDiscRicochet();
            }
          }
        }
        if (d.traveled >= (arenaRadius ? 52 : 68)) d.returning = true;
      } else {
        const target = tempBoxPos.copy(root.position).add(new THREE.Vector3(0, 1.4, 0));
        const toPlayer = target.sub(d.mesh.position);
        if (toPlayer.length() < 1.8) {
          scene.remove(d.mesh);
          activeDiscs.splice(i, 1);
          continue;
        }
        toPlayer.normalize();
        d.mesh.position.addScaledVector(toPlayer, discSpeed * 1.15 * dt);
      }

      for (let t = 0; t < targetList.length; t++) {
        const target = targetList[t];
        if (!target || !target.active || d.hitIds.has(target.id)) continue;
        if (d.mesh.position.distanceTo(target.position) <= (target.radius || 2.6) + 1.4) {
          d.hitIds.add(target.id);
          d.returning = true;
          spawnSparkBurst(d.mesh.position, target.color || 0x00f3ff);
          audio.playDiscHit();
          if (onTargetHit) onTargetHit(target);
        }
      }
    }

    // Partículas (faíscas & poeira)
    for (let i = sparkBursts.length - 1; i >= 0; i--) {
      const sb = sparkBursts[i];
      sb.life -= dt;
      const posAttr = sb.points.geometry.attributes.position;
      for (let p = 0; p < sb.velocities.length; p++) {
        sb.velocities[p].y -= sb.gravity * dt;
        posAttr.setXYZ(
          p,
          posAttr.getX(p) + sb.velocities[p].x * dt,
          posAttr.getY(p) + sb.velocities[p].y * dt,
          posAttr.getZ(p) + sb.velocities[p].z * dt
        );
      }
      posAttr.needsUpdate = true;
      sb.points.material.opacity = Math.max(0, sb.life / sb.maxLife);
      if (sb.life <= 0) {
        scene.remove(sb.points);
        sb.points.geometry.dispose();
        sb.points.material.dispose();
        sparkBursts.splice(i, 1);
      }
    }

    // Câmera
    if (!isDragging && !arActive) {
      camYawOffset = THREE.MathUtils.lerp(camYawOffset, 0, Math.min(1, dt * 2.5));
    }

    if (arActive) {
      const eyePos = root.position.clone().add(new THREE.Vector3(0, 1.7, 0));
      camera.position.copy(eyePos);
      const lookDir = new THREE.Vector3(
        -Math.sin(yaw) * Math.cos(camPitch),
        -Math.sin(camPitch),
        -Math.cos(yaw) * Math.cos(camPitch)
      );
      camera.lookAt(eyePos.clone().add(lookDir));
    } else if (isFirstPerson) {
      const eyeY = vehicleMode === 'avatar' ? 1.75 : 1.55;
      const eyePos = root.position.clone().add(new THREE.Vector3(0, eyeY, 0));
      camera.position.copy(eyePos);
      const totalYaw = yaw + camYawOffset;
      const lookTarget = eyePos.clone().add(
        new THREE.Vector3(-Math.sin(totalYaw) * 20, -Math.sin(camPitch) * 10, -Math.cos(totalYaw) * 20)
      );
      camera.lookAt(lookTarget);
    } else {
      const totalYaw = yaw + camYawOffset;
      const dist = vehicleMode === 'car' ? 10.8 : vehicleMode === 'cycle' ? 9.2 : 5.4;
      const height = (vehicleMode === 'car' ? 3.8 : vehicleMode === 'cycle' ? 3.4 : 2.3) + camPitch * 4.5;
      const desiredCamPos = new THREE.Vector3(
        root.position.x + Math.sin(totalYaw) * dist,
        root.position.y + height,
        root.position.z + Math.cos(totalYaw) * dist
      );
      if (terrainSampler) {
        const camGround = terrainSampler.getTerrainHeight(desiredCamPos.x, desiredCamPos.z);
        desiredCamPos.y = Math.max(desiredCamPos.y, camGround + 1.4);
      }
      camera.position.lerp(desiredCamPos, Math.min(1, dt * 9.5));
      if (shakeIntensity > 0.01) {
        camera.position.x += (Math.random() - 0.5) * shakeIntensity * 0.45;
        camera.position.y += (Math.random() - 0.5) * shakeIntensity * 0.45;
      }
      const lookAtPos = root.position.clone().add(new THREE.Vector3(0, vehicleMode === 'avatar' ? 1.45 : 1.3, 0));
      camera.lookAt(lookAtPos);
    }

    const targetFov = isBoosting || externalBoostTimer > 0 ? 78 : vehicleMode !== 'avatar' ? 64 + Math.abs(speed) * 0.14 : 60;
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 6));
      camera.updateProjectionMatrix();
    }

    const maxRef = vehicleMode === 'avatar' ? 14 : 52;
    audio.updateEngine(Math.abs(speed) / maxRef, isBoosting, arActive ? 'avatar' : vehicleMode);
  }

  return {
    root,
    get position() {
      return root.position;
    },
    get yaw() {
      return yaw;
    },
    get speedKmh() {
      return Math.round(Math.abs(speed) * 3.4);
    },
    get turbo() {
      return turbo;
    },
    get vehicleMode() {
      return vehicleMode;
    },
    get isFirstPerson() {
      return isFirstPerson;
    },
    get scanCooldown() {
      return scanCooldown;
    },
    get customizerActive() {
      return customizerActive;
    },
    get isDashing() {
      return dashTimer > 0;
    },
    getActiveDiscs() {
      return activeDiscs;
    },
    addCameraShake,
    getAvatarConfig() {
      return avatar.config;
    },
    setGtaCarPaint(hex) {
      gtaCar.setPaintColor(hex);
    },
    updateAvatarConfig,
    setVehicleMode,
    cycleVehicleMode,
    toggleCameraView,
    setCustomizerMode,
    teleportTo,
    setKey,
    triggerScanner,
    throwDisc,
    unlockGoldSkin,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    update
  };
}
