import * as THREE from 'three';

export function createMissionManager(scene, world, player, audio, hud, arController) {
  const missionGroup = new THREE.Group();
  scene.add(missionGroup);

  const keysUnlocked = [false, false, false]; // Cobre, Jade, Cristal
  const missionCompleted = [false, false, false, false];
  let credits = 0;
  let activeMissionIdx = 0;
  let finaleTriggered = false;

  // Entidades ativas da missão corrente
  let gates = [];
  let nextGateIdx = 0;
  let raceTimer = 0;

  let drones = [];
  let towerProgress = [0, 0, 0];
  let towerHackTickAccum = 0;

  let shards = [];
  let currentRiddleIdx = 0;

  let arAnomalies = [];

  const discTargets = []; // Lista unificada para colisão do Disco de Identidade

  function clearMissionObjects() {
    while (missionGroup.children.length > 0) {
      const ch = missionGroup.children[0];
      missionGroup.remove(ch);
    }
    gates = [];
    drones = [];
    shards = [];
    arAnomalies = [];
    discTargets.length = 0;
  }

  function awardKey(keyIndex, rewardCredits, label) {
    credits += rewardCredits;
    hud.setCredits(credits);

    if (keyIndex >= 0 && !keysUnlocked[keyIndex]) {
      keysUnlocked[keyIndex] = true;
      world.activateKeyPedestal(keyIndex);
      hud.unlockKey(keyIndex);
      audio.playKeyUnlocked();
      hud.showToast(`${label} DESBLOQUEADA! (+${rewardCredits} CR)`, 'gold');
    } else {
      audio.playMissionComplete();
      hud.showToast(`MISSÃO CONCLUÍDA! (+${rewardCredits} CR)`, 'gold');
    }

    if (keysUnlocked.every(Boolean) && !finaleTriggered) {
      finaleTriggered = true;
      world.triggerMasterFinale();
      player.unlockGoldSkin();
      setTimeout(() => {
        hud.showToast('TODAS AS CHAVES DO OASIS REUNIDAS! SKIN PRISMA LIBERADA!', 'gold');
      }, 1500);
    }
  }

  // --- MISSÃO 1: CORRIDA NA GRADE (CHAVE DE COBRE) ---
  function setupMission1() {
    const gateCoords = [
      [35, -35],
      [115, -20],
      [185, 0],
      [255, 18],
      [330, -10],
      [285, -105],
      [175, -140],
      [75, -95]
    ];
    nextGateIdx = 0;
    raceTimer = 80;

    gateCoords.forEach(([gx, gz], idx) => {
      const gGroup = new THREE.Group();
      gGroup.position.set(gx, 4.5, gz);

      const mat = new THREE.MeshStandardMaterial({
        color: idx === 0 ? 0xff8c38 : 0x00f3ff,
        emissive: idx === 0 ? 0xff8c38 : 0x00f3ff,
        emissiveIntensity: idx === 0 ? 2.6 : 0.7,
        transparent: true,
        opacity: idx === 0 ? 1.0 : 0.45
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.42, 12, 36), mat);
      gGroup.add(ring);

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, 48, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xff8c38,
          transparent: true,
          opacity: idx === 0 ? 0.25 : 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      beacon.position.y = 24;
      gGroup.add(beacon);

      // Orienta portal na direção do próximo
      const nextP = gateCoords[(idx + 1) % gateCoords.length];
      gGroup.lookAt(nextP[0], 4.5, nextP[1]);

      missionGroup.add(gGroup);
      gates.push({ group: gGroup, ring, beacon, x: gx, z: gz, passed: false });
    });

    hud.updateMissionUI({
      index: 0,
      title: '1. CORRIDA NA GRADE',
      desc: 'Atravesse os 8 portais de luz pelo Circuito Leste antes que o tempo acabe.',
      riddle: '',
      stepLabel: 'PORTAIS',
      current: 0,
      total: gates.length,
      timer: raceTimer,
      completed: missionCompleted[0]
    });
  }

  // --- MISSÃO 2: INVASÃO ÀS TORRES (CHAVE DE JADE) ---
  function setupMission2() {
    towerProgress = [0, 0, 0];

    world.towerObjects.forEach((t, tIdx) => {
      // 2 Drones Sentinelas por torre
      for (let j = 0; j < 2; j++) {
        const dMesh = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.45, 0),
          new THREE.MeshStandardMaterial({
            color: 0xff2a00,
            emissive: 0xff3b00,
            emissiveIntensity: 2.2
          })
        );
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(2.1, 0.1, 8, 24),
          new THREE.MeshBasicMaterial({ color: 0xffaa00 })
        );
        halo.rotation.x = Math.PI / 2;
        dMesh.add(body, halo);

        const angle = j * Math.PI;
        const pos = new THREE.Vector3(
          t.x + Math.cos(angle) * 20,
          4.2,
          t.z + Math.sin(angle) * 20
        );
        dMesh.position.copy(pos);
        missionGroup.add(dMesh);

        const targetObj = {
          id: `drone-${tIdx}-${j}`,
          type: 'drone',
          mesh: dMesh,
          position: dMesh.position,
          radius: 2.4,
          color: 0xff5500,
          active: true,
          centerX: t.x,
          centerZ: t.z,
          angle,
          speed: 1.1 + j * 0.35
        };
        drones.push(targetObj);
        discTargets.push(targetObj);
      }

      // Nó do núcleo da torre também pode ser atingido pelo disco para acelerar hack
      const towerTarget = {
        id: `tower-core-${tIdx}`,
        type: 'tower',
        towerIndex: tIdx,
        position: new THREE.Vector3(t.x, 4.5, t.z),
        radius: 4.5,
        color: 0x00ff9d,
        active: !t.hacked
      };
      discTargets.push(towerTarget);
    });

    hud.updateMissionUI({
      index: 1,
      title: '2. INVASÃO ÀS TORRES',
      desc: 'Setor Oeste: destrua os 6 Drones com o Disco [Clique/F] e sincronize as 3 Torres (entre no anel ou acerte o núcleo).',
      riddle: '',
      stepLabel: 'TORRES & DRONES',
      current: 0,
      total: 9,
      timer: null,
      completed: missionCompleted[1]
    });
  }

  // --- MISSÃO 3: ENIGMA DE HALLIDAY (CHAVE DE CRISTAL) ---
  function setupMission3() {
    currentRiddleIdx = 0;
    const shardDefs = [
      {
        pos: new THREE.Vector3(0, 3.2, 295),
        riddle: 'Pista 1/3: "No Setor Sul, onde três portais antigos guardam o código perdido, use o Scanner [E] perto do portal central magenta."'
      },
      {
        pos: new THREE.Vector3(0, 3.4, -310),
        riddle: 'Pista 2/3: "Sob a ponte de luz da Metrópole Norte, o segundo fragmento aguarda quem ousa acelerar entre os arranha-céus."'
      },
      {
        pos: new THREE.Vector3(0, 4.8, 0),
        riddle: 'Pista 3/3: "Volte à origem de tudo: no centro exato do Feixe Mestre do Hub, a Chave de Cristal se revela."'
      }
    ];

    shardDefs.forEach((def, idx) => {
      const sGroup = new THREE.Group();
      sGroup.position.copy(def.pos);
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.5, 0),
        new THREE.MeshStandardMaterial({
          color: 0x6df7ff,
          emissive: 0x6df7ff,
          emissiveIntensity: 2.2,
          transparent: true,
          opacity: 0.28
        })
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.6, 0.12, 8, 28),
        new THREE.MeshBasicMaterial({
          color: 0xffd166,
          transparent: true,
          opacity: 0.25
        })
      );
      ring.rotation.x = Math.PI / 2;
      sGroup.add(crystal, ring);
      sGroup.visible = idx === 0;
      missionGroup.add(sGroup);

      shards.push({
        group: sGroup,
        crystal,
        ring,
        pos: def.pos,
        riddle: def.riddle,
        collected: false,
        revealTimer: 0
      });
    });

    hud.updateMissionUI({
      index: 2,
      title: '3. O ENIGMA DE HALLIDAY',
      desc: 'Decifre as 3 pistas pelo mundo aberto. Use o Scanner AR [E] para iluminar cada Fragmento.',
      riddle: shards[0].riddle,
      stepLabel: 'FRAGMENTOS',
      current: 0,
      total: 3,
      timer: null,
      completed: missionCompleted[2]
    });
  }

  // --- MISSÃO 4: CONVERGÊNCIA AR (PORTAL REALIDADE AUMENTADA) ---
  function setupMission4() {
    const anchor = arController.isActive
      ? arController.getPortalWorldPosition().clone()
      : player.position.clone().add(
          new THREE.Vector3(-Math.sin(player.yaw) * 14, 2.8, -Math.cos(player.yaw) * 14)
        );

    for (let i = 0; i < 5; i++) {
      const aGroup = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.9, 0),
        new THREE.MeshStandardMaterial({
          color: 0xff00cc,
          emissive: 0xff00cc,
          emissiveIntensity: 2.2
        })
      );
      const orbit = new THREE.Mesh(
        new THREE.TorusGeometry(1.35, 0.08, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0x00f3ff })
      );
      aGroup.add(core, orbit);
      missionGroup.add(aGroup);

      const targetObj = {
        id: `ar-anom-${i}`,
        type: 'anomaly',
        mesh: aGroup,
        position: aGroup.position,
        radius: 1.8,
        color: 0xff00cc,
        active: true,
        baseAnchor: anchor,
        phase: (i * Math.PI * 2) / 5,
        orbitRadius: 4.5 + (i % 2) * 2.5
      };
      arAnomalies.push(targetObj);
      discTargets.push(targetObj);
    }

    hud.updateMissionUI({
      index: 3,
      title: '4. CONVERGÊNCIA AR',
      desc: 'Ative o Modo AR [R] e destrua as 5 Anomalias que emergem do Portal usando o Disco [Clique/F].',
      riddle: arController.isActive
        ? 'Visor AR conectado! Arraste o mouse ou gire a câmera para mirar e lançar o Disco.'
        : 'Dica: Pressione [R] para projetar as anomalias sobre sua câmera real!',
      stepLabel: 'ANOMALIAS AR',
      current: 0,
      total: 5,
      timer: null,
      completed: missionCompleted[3]
    });
  }

  function startMission(index) {
    activeMissionIdx = index;
    clearMissionObjects();
    hud.setActiveMissionTab(index);

    if (index === 0) setupMission1();
    else if (index === 1) setupMission2();
    else if (index === 2) setupMission3();
    else if (index === 3) setupMission4();
  }

  function onDiscHit(target) {
    if (!target.active) return;

    if (target.type === 'drone') {
      target.active = false;
      target.mesh.visible = false;
      hud.showToast('DRONE SENTINELA DESTRUÍDO!');
    } else if (target.type === 'tower') {
      const idx = target.towerIndex;
      towerProgress[idx] = Math.min(100, towerProgress[idx] + 45);
      hud.showToast(`TORRE ${idx + 1} HACKEADA (${Math.round(towerProgress[idx])}%)`);
      if (towerProgress[idx] >= 100) {
        completeTower(idx, target);
      }
    } else if (target.type === 'anomaly') {
      target.active = false;
      target.mesh.visible = false;
      hud.showToast('ANOMALIA AR ESTABILIZADA!');
    }
  }

  function completeTower(idx, targetObj) {
    const t = world.towerObjects[idx];
    if (t.hacked) return;
    t.hacked = true;
    t.coreMesh.material.color.setHex(0x00ff9d);
    t.coreMesh.material.emissive.setHex(0x00ff9d);
    t.ringMesh.material.color.setHex(0x00ff9d);
    t.ringMesh.material.emissive.setHex(0x00ff9d);
    if (targetObj) targetObj.active = false;
    audio.playCheckpoint();
    hud.showToast(`TORRE DE SEGURANÇA ${idx + 1} SINCRONIZADA!`);
  }

  function notifyScannerUsed() {
    if (activeMissionIdx === 2) {
      const shard = shards[currentRiddleIdx];
      if (shard && !shard.collected) {
        shard.revealTimer = 8.0;
        shard.crystal.material.opacity = 1.0;
        shard.ring.material.opacity = 0.95;
        hud.showToast('SCANNER AR: SINAL DE FRAGMENTO LOCALIZADO!');
      }
    }
  }

  function getActiveWaypoints() {
    const list = [];
    if (activeMissionIdx === 0) {
      const g = gates[nextGateIdx];
      if (g) list.push({ position: g.group.position, label: `PORTAL ${nextGateIdx + 1}/${gates.length}`, amber: true });
    } else if (activeMissionIdx === 1) {
      world.towerObjects.forEach((t, i) => {
        if (!t.hacked) {
          list.push({
            position: new THREE.Vector3(t.x, 8, t.z),
            label: `TORRE ${i + 1}`,
            amber: true
          });
        }
      });
    } else if (activeMissionIdx === 2) {
      const s = shards[currentRiddleIdx];
      if (s && !s.collected) {
        list.push({ position: s.pos, label: `FRAGMENTO ${currentRiddleIdx + 1}/3`, amber: false });
      }
    } else if (activeMissionIdx === 3) {
      arAnomalies.forEach((a) => {
        if (a.active) {
          list.push({ position: a.position, label: 'ANOMALIA AR', amber: true });
        }
      });
    }
    return list;
  }

  function getRadarTargets() {
    const items = [];
    if (activeMissionIdx === 0 && gates[nextGateIdx]) {
      items.push({ x: gates[nextGateIdx].x, z: gates[nextGateIdx].z, color: '#ff8c38', size: 4.5 });
    } else if (activeMissionIdx === 1) {
      world.towerObjects.forEach((t) => {
        if (!t.hacked) items.push({ x: t.x, z: t.z, color: '#00ff9d', size: 4.5 });
      });
      drones.forEach((d) => {
        if (d.active) items.push({ x: d.position.x, z: d.position.z, color: '#ff3b30', size: 2.8 });
      });
    } else if (activeMissionIdx === 2 && shards[currentRiddleIdx]) {
      const s = shards[currentRiddleIdx];
      items.push({ x: s.pos.x, z: s.pos.z, color: '#6df7ff', size: 4.5 });
    } else if (activeMissionIdx === 3) {
      arAnomalies.forEach((a) => {
        if (a.active) items.push({ x: a.position.x, z: a.position.z, color: '#ff00cc', size: 3.5 });
      });
    }
    return items;
  }

  function update(dt, elapsed) {
    if (activeMissionIdx === 0 && !missionCompleted[0]) {
      raceTimer = Math.max(0, raceTimer - dt);
      const curGate = gates[nextGateIdx];
      if (curGate) {
        curGate.ring.rotation.z += dt * 1.8;
        const dist = Math.hypot(player.position.x - curGate.x, player.position.z - curGate.z);
        if (dist < 8.5) {
          curGate.passed = true;
          curGate.ring.material.color.setHex(0x00ff9d);
          curGate.ring.material.emissive.setHex(0x00ff9d);
          curGate.ring.material.emissiveIntensity = 0.5;
          curGate.beacon.material.opacity = 0;
          audio.playCheckpoint();
          nextGateIdx++;

          if (nextGateIdx < gates.length) {
            const nxt = gates[nextGateIdx];
            nxt.ring.material.color.setHex(0xff8c38);
            nxt.ring.material.emissive.setHex(0xff8c38);
            nxt.ring.material.emissiveIntensity = 2.6;
            nxt.ring.material.opacity = 1.0;
            nxt.beacon.material.opacity = 0.25;
          } else {
            missionCompleted[0] = true;
            hud.markMissionCompleted(0);
            awardKey(0, 500, 'CHAVE DE COBRE');
          }
        }
      }

      if (raceTimer <= 0 && !missionCompleted[0]) {
        hud.showToast('TEMPO ESGOTADO! REINICIANDO CORRIDA...');
        setupMission1();
        return;
      }

      hud.updateProgress(nextGateIdx, gates.length, raceTimer);
    }

    if (activeMissionIdx === 1) {
      let destroyedDrones = 0;
      drones.forEach((d) => {
        if (!d.active) {
          destroyedDrones++;
          return;
        }
        d.angle += dt * d.speed;
        d.mesh.position.x = d.centerX + Math.cos(d.angle) * 20;
        d.mesh.position.z = d.centerZ + Math.sin(d.angle) * 20;
        d.mesh.position.y = 4.2 + Math.sin(elapsed * 3 + d.angle) * 0.9;
        d.mesh.rotation.y += dt * 2.5;
      });

      let hackedCount = 0;
      towerHackTickAccum += dt;
      world.towerObjects.forEach((t, idx) => {
        if (t.hacked) {
          hackedCount++;
          return;
        }
        const dist = Math.hypot(player.position.x - t.x, player.position.z - t.z);
        if (dist < 14.5) {
          towerProgress[idx] = Math.min(100, towerProgress[idx] + dt * 38);
          if (towerHackTickAccum > 0.35) {
            towerHackTickAccum = 0;
            audio.playHackTick();
          }
          if (towerProgress[idx] >= 100) {
            const targetObj = discTargets.find((dtg) => dtg.id === `tower-core-${idx}`);
            completeTower(idx, targetObj);
          }
        }
      });

      const totalSteps = hackedCount + destroyedDrones;
      hud.updateProgress(totalSteps, 9, null);

      if (hackedCount === 3 && destroyedDrones === 6 && !missionCompleted[1]) {
        missionCompleted[1] = true;
        hud.markMissionCompleted(1);
        awardKey(1, 750, 'CHAVE DE JADE');
      }
    }

    if (activeMissionIdx === 2) {
      const shard = shards[currentRiddleIdx];
      if (shard && !shard.collected) {
        shard.crystal.rotation.y += dt * 2.0;
        shard.ring.rotation.z += dt * 1.4;
        if (shard.revealTimer > 0) {
          shard.revealTimer = Math.max(0, shard.revealTimer - dt);
        } else {
          const near = player.position.distanceTo(shard.pos) < 26;
          shard.crystal.material.opacity = near ? 0.9 : 0.28;
          shard.ring.material.opacity = near ? 0.8 : 0.22;
        }

        if (player.position.distanceTo(shard.pos) < 7.5) {
          shard.collected = true;
          shard.group.visible = false;
          audio.playCheckpoint();
          currentRiddleIdx++;
          if (currentRiddleIdx < shards.length) {
            const nextShard = shards[currentRiddleIdx];
            nextShard.group.visible = true;
            hud.setRiddleText(nextShard.riddle);
            hud.showToast(`FRAGMENTO ${currentRiddleIdx}/3 COLETADO!`);
          } else if (!missionCompleted[2]) {
            missionCompleted[2] = true;
            hud.markMissionCompleted(2);
            awardKey(2, 1000, 'CHAVE DE CRISTAL');
          }
        }
      }
      hud.updateProgress(currentRiddleIdx, shards.length, null);
    }

    if (activeMissionIdx === 3) {
      let cleared = 0;
      const anchor = arController.isActive
        ? arController.getPortalWorldPosition()
        : arAnomalies[0]?.baseAnchor;

      arAnomalies.forEach((a, idx) => {
        if (!a.active) {
          cleared++;
          return;
        }
        const ang = elapsed * 1.15 + a.phase;
        const base = anchor || a.baseAnchor;
        a.mesh.position.set(
          base.x + Math.cos(ang) * a.orbitRadius,
          base.y + Math.sin(elapsed * 2.1 + idx) * 1.3,
          base.z + Math.sin(ang) * (a.orbitRadius * 0.65)
        );
        a.mesh.rotation.y += dt * 2.6;
        a.mesh.rotation.x += dt * 1.4;
      });

      hud.updateProgress(cleared, arAnomalies.length, null);

      if (cleared === arAnomalies.length && !missionCompleted[3]) {
        missionCompleted[3] = true;
        hud.markMissionCompleted(3);
        awardKey(-1, 1000, 'ESPECIALISTA AR');
      }
    }
  }

  return {
    startMission,
    onDiscHit,
    notifyScannerUsed,
    getActiveWaypoints,
    getRadarTargets,
    discTargets,
    update,
    get activeMissionIdx() {
      return activeMissionIdx;
    }
  };
}
