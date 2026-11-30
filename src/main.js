import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { SoundEngine } from './audio.js';
import { createWorld } from './world.js';
import { createWorld357 } from './world357.js';
import { createWorldCity } from './worldCity.js';
import { createDiscArena } from './discArena.js';
import { createPlayer } from './player.js';
import { createARController } from './ar.js';
import { createMissionManager } from './missions.js';
import { createHUD } from './hud.js';

const canvas = document.getElementById('game-canvas');
const startScreen = document.getElementById('start-screen');
const controlsModal = document.getElementById('controls-modal');
const btnStartCity = document.getElementById('btn-start-city');
const btnStart3D = document.getElementById('btn-start-3d');
const btnStartAR = document.getElementById('btn-start-ar');
const btnCloseHelp = document.getElementById('btn-close-help');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.25, 1600);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.82,
  0.42,
  0.74
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Mundos & Sistemas
const audio = new SoundEngine();
const worldGrid = createWorld(scene, renderer);
const world357 = createWorld357(scene);
const worldCity = createWorldCity(scene);
const player = createPlayer(scene, audio);

let activeWorld = 'grid'; // 'grid' | 'world357' | 'arena' | 'city'
let prevVehicleBeforeArena = 'cycle';
let portalCooldown = 0;
let missions = null;
let arController = null;
let discArena = null;

function applyCityBloom() {
  if (worldCity.isNight) {
    bloomPass.strength = 0.62;
    bloomPass.threshold = 0.78;
    renderer.toneMappingExposure = 1.08;
    scene.environmentIntensity = 0.42;
  } else {
    bloomPass.strength = 0.2;
    bloomPass.threshold = 0.94;
    renderer.toneMappingExposure = 1.05;
    scene.environmentIntensity = 0.38;
  }
}

function applyWorldVisibility(arActive) {
  if (arActive) {
    worldGrid.setARVisibility(true);
    world357.setActive(false);
    worldCity.setActive(false);
    discArena.setActive(false);
    scene.fog = null;
    return;
  }

  worldGrid.setARVisibility(activeWorld !== 'grid');
  world357.setActive(activeWorld === 'world357');
  worldCity.setActive(activeWorld === 'city');
  discArena.setActive(activeWorld === 'arena');

  if (activeWorld === 'grid') {
    bloomPass.strength = 0.82;
    bloomPass.threshold = 0.74;
    renderer.toneMappingExposure = 1.12;
    scene.environmentIntensity = 0.65;
  } else if (activeWorld === 'world357') {
    bloomPass.strength = 0.22;
    bloomPass.threshold = 0.92;
    renderer.toneMappingExposure = 1.05;
    scene.environmentIntensity = 0.35;
  } else if (activeWorld === 'arena') {
    bloomPass.strength = 0.55;
    bloomPass.threshold = 0.86;
    renderer.toneMappingExposure = 1.02;
    scene.environmentIntensity = 0.45;
  } else if (activeWorld === 'city') {
    applyCityBloom();
  }
}

function switchWorld(targetWorld, skipFlash = false) {
  if (activeWorld === targetWorld || (portalCooldown > 0 && !skipFlash)) return;
  if (arController.isActive) {
    arController.disableAR();
  }

  const wasArena = activeWorld === 'arena';
  portalCooldown = 2.4;
  activeWorld = targetWorld;
  if (!skipFlash) audio.playPortalWarp();
  audio.setWorldAmbience(targetWorld);

  if (targetWorld === 'city') {
    if (wasArena) player.setVehicleMode(prevVehicleBeforeArena);
    if (player.vehicleMode === 'cycle') player.setVehicleMode('gta');
    if (!skipFlash) hud.showPortalFlash('ENTRANDO // CIDADE METRÓPOLE GTA');
    applyWorldVisibility(false);
    player.teleportTo(0, 0, 26, 0);
    hud.setWorldUI('city', hud.lastMissionUI);
    hud.showToast('CIDADE GTA — APROXIME-SE DAS LOJAS E APERTE [E] PARA ENTRAR!', 'gold');
  } else if (targetWorld === 'world357') {
    if (wasArena) player.setVehicleMode(prevVehicleBeforeArena);
    if (!skipFlash) hud.showPortalFlash('ATRAVESSANDO PORTAL // MUNDO 357');
    applyWorldVisibility(false);
    const spawnY = world357.getTerrainHeight(0, 6);
    player.teleportTo(0, spawnY + 0.3, 6, 0);
    hud.setWorldUI('world357', hud.lastMissionUI);
    hud.showToast('BEM-VINDO AO MUNDO 357 — FRONTEIRA REALISTA', 'gold');
  } else if (targetWorld === 'arena') {
    prevVehicleBeforeArena = player.vehicleMode;
    player.setVehicleMode('avatar');
    if (!skipFlash) hud.showPortalFlash('ENTRANDO // ARENA DE DISCOS');
    applyWorldVisibility(false);
    player.teleportTo(0, 0, 15, 0);
    hud.setWorldUI('arena', hud.lastMissionUI);
    hud.showToast('DISC WARS — DERROTE O CAMPEÃO NA ARENA!', 'gold');
  } else {
    if (wasArena) player.setVehicleMode(prevVehicleBeforeArena);
    if (!skipFlash) hud.showPortalFlash('RETORNANDO // THE GRID');
    applyWorldVisibility(false);
    player.teleportTo(0, 0, 42, 0);
    hud.setWorldUI('grid', hud.lastMissionUI);
    hud.showToast('CONEXÃO RESTAURADA // THE GRID');
  }
}

function toggleCustomizer(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !player.customizerActive;
  player.setCustomizerMode(next);
  hud.setCustomizerOpen(next);
}

let cityCreditsBonus = 0;
let nearbyShopCache = null;

function getCurrentDiscTargets() {
  return activeWorld === 'grid'
    ? missions.discTargets
    : activeWorld === 'arena'
    ? discArena.discTargets
    : [];
}

function handleEnterOrExitShop() {
  if (activeWorld !== 'city') return;

  if (worldCity.activeShop) {
    const outPos = worldCity.exitShop();
    hud.showShopPanel(null);
    hud.setInteractPrompt(null);
    if (outPos) {
      player.teleportTo(outPos.x, outPos.y, outPos.z, 0);
    }
    hud.showToast('VOCÊ SAIU PARA A AVENIDA');
    return;
  }

  const near = worldCity.getNearbyShop(player.position);
  if (!near) return;

  const entered = worldCity.enterShop(near.id);
  if (!entered) return;

  player.setVehicleMode('avatar');
  player.teleportTo(entered.spawnPos.x, entered.spawnPos.y, entered.spawnPos.z, 0);
  hud.setInteractPrompt(null);

  let actions = [];
  if (near.id === 'autos') {
    actions = [
      {
        label: 'EQUIPAR SUPERCARRO GTA (VERMELHO)',
        onClick: () => {
          player.setGtaCarPaint('#c62828');
          handleEnterOrExitShop();
          player.setVehicleMode('gta');
          hud.showToast('SUPERCARRO GTA VERMELHO EQUIPADO!', 'gold');
        }
      },
      {
        label: 'SUPERCARRO GTA (PRETO FOSCO)',
        onClick: () => {
          player.setGtaCarPaint('#14171d');
          handleEnterOrExitShop();
          player.setVehicleMode('gta');
          hud.showToast('SUPERCARRO GTA PRETO EQUIPADO!', 'gold');
        }
      },
      {
        label: 'SUPERCARRO GTA (AZUL METÁLICO)',
        onClick: () => {
          player.setGtaCarPaint('#1565c0');
          handleEnterOrExitShop();
          player.setVehicleMode('gta');
          hud.showToast('SUPERCARRO GTA AZUL EQUIPADO!', 'gold');
        }
      },
      {
        label: 'EQUIPAR LIGHT RUNNER TRON',
        onClick: () => {
          handleEnterOrExitShop();
          player.setVehicleMode('car');
          hud.showToast('LIGHT RUNNER EQUIPADO!', 'gold');
        }
      }
    ];
  } else if (near.id === 'moda') {
    actions = [
      {
        label: 'ABRIR PROVADOR 3D [P]',
        onClick: () => {
          toggleCustomizer(true);
        }
      }
    ];
  } else if (near.id === 'mercado') {
    actions = [
      {
        label: 'COMPRAR ENERGÉTICO (+250 CR)',
        onClick: () => {
          cityCreditsBonus += 250;
          hud.setCredits(cityCreditsBonus);
          audio.playCheckpoint();
          hud.showToast('ENERGIA RECARREGADA! +250 CR', 'gold');
        }
      }
    ];
  } else if (near.id === 'banco') {
    actions = [
      {
        label: 'RESGATAR BÔNUS DA CIDADE (+500 CR)',
        onClick: () => {
          cityCreditsBonus += 500;
          hud.setCredits(cityCreditsBonus);
          audio.playKeyUnlocked();
          hud.showToast('DEPÓSITO RECEBIDO! +500 CR', 'gold');
        }
      }
    ];
  }

  hud.showShopPanel(near, actions);
  hud.showToast(`BEM-VINDO A ${near.name}!`, 'gold');
}

const hud = createHUD({
  onSelectMission: (idx) => {
    audio.init();
    if (activeWorld !== 'grid') switchWorld('grid');
    missions.startMission(idx);
  },
  onSelectVehicle: (mode) => {
    audio.init();
    if (activeWorld === 'arena' && mode !== 'avatar') {
      hud.showToast('Na Arena de Discos você combate a pé!');
      return;
    }
    if (worldCity.activeShop && mode !== 'avatar') {
      hud.showToast('Saia da loja [E] para dirigir veículos!');
      return;
    }
    const m = player.setVehicleMode(mode);
    const labels = {
      cycle: 'LIGHT CYCLE GEN-5 ATIVA',
      car: 'CARRO LIGHT RUNNER ATIVO',
      gta: 'SUPERCARRO GTA ATIVO',
      avatar: 'MODO AVATAR REALISTA'
    };
    hud.showToast(labels[m] || m);
  },
  onInteract: () => {
    audio.init();
    handleEnterOrExitShop();
  },
  onExitShop: () => {
    audio.init();
    handleEnterOrExitShop();
  },
  onToggleCustomizer: (force) => {
    audio.init();
    toggleCustomizer(force);
  },
  onCityAction: () => {
    audio.init();
    if (activeWorld === 'city') switchWorld('grid');
    else switchWorld('city');
  },
  onToggleDayNight: () => {
    if (activeWorld !== 'city') return;
    const night = worldCity.toggleDayNight();
    applyCityBloom();
    hud.showToast(night ? 'CIDADE À NOITE // LUZES LIGADAS' : 'CIDADE AO ENTARDECER // DIA');
  },
  onPortalAction: () => {
    audio.init();
    if (activeWorld === 'world357') switchWorld('grid');
    else switchWorld('world357');
  },
  onArenaAction: () => {
    audio.init();
    if (activeWorld === 'arena') switchWorld('grid');
    else switchWorld('arena');
  },
  onRestartDuel: () => {
    audio.init();
    if (activeWorld === 'arena') discArena.startDuel(1);
  },
  onToggleAR: async () => {
    audio.init();
    const active = await arController.toggleAR(player.position, player.yaw);
    if (active && missions.activeMissionIdx !== 3) {
      missions.startMission(3);
    }
  },
  onStartWebXR: () => {
    audio.init();
    arController.startWebXRSession();
  },
  onToggleCamera: () => {
    const fp = player.toggleCameraView();
    hud.showToast(fp ? 'VISÃO 1ª PESSOA' : 'VISÃO 3ª PESSOA');
  },
  onToggleAudio: () => {
    audio.init();
    const muted = audio.toggleMute();
    hud.setAudioMuted(muted);
  },
  onToggleHelp: () => {
    controlsModal.classList.toggle('hidden');
  }
});

hud.initCustomizer(player.getAvatarConfig(), (partial) => {
  player.updateAvatarConfig(partial);
});

discArena = createDiscArena(scene, player, audio, hud);
arController = createARController(scene, camera, renderer, applyWorldVisibility, hud);
missions = createMissionManager(scene, worldGrid, player, audio, hud, arController);
missions.startMission(0);

let gameStarted = false;

async function startGame(mode) {
  audio.init();
  startScreen.classList.add('hidden');
  hud.showHUD();
  gameStarted = true;

  if (mode === 'ar') {
    await arController.enableAR(player.position, player.yaw);
    missions.startMission(3);
  } else if (mode === 'city') {
    switchWorld('city', true);
  } else {
    hud.showToast('EXPLORE A GRADE, A CIDADE GTA, A ARENA OU O MUNDO 357');
  }
}

btnStartCity.addEventListener('click', () => startGame('city'));
btnStart3D.addEventListener('click', () => startGame('grid'));
btnStartAR.addEventListener('click', () => startGame('ar'));
btnCloseHelp.addEventListener('click', () => controlsModal.classList.add('hidden'));

// Eventos de Teclado
window.addEventListener('keydown', (e) => {
  if (!gameStarted) return;

  if (e.code === 'KeyP') {
    toggleCustomizer();
    return;
  }

  if (player.customizerActive) return;

  player.setKey(e.code, true);

  if (e.code === 'KeyL' && activeWorld === 'city') {
    const night = worldCity.toggleDayNight();
    applyCityBloom();
    hud.showToast(night ? 'CIDADE À NOITE // LUZES LIGADAS' : 'CIDADE AO ENTARDECER // DIA');
  } else if (e.code === 'KeyF') {
    player.throwDisc(camera, getCurrentDiscTargets());
  } else if (e.code === 'KeyE') {
    if (activeWorld === 'city' && (worldCity.activeShop || worldCity.getNearbyShop(player.position))) {
      handleEnterOrExitShop();
    } else if (player.triggerScanner()) {
      missions.notifyScannerUsed();
    }
  } else if (e.code === 'KeyV' || e.code === 'Tab') {
    e.preventDefault();
    if (activeWorld === 'arena' || worldCity.activeShop) {
      hud.showToast('Neste local você se move a pé!');
      return;
    }
    const m = player.cycleVehicleMode();
    const labels = {
      cycle: 'LIGHT CYCLE GEN-5 ATIVA',
      car: 'CARRO LIGHT RUNNER ATIVO',
      gta: 'SUPERCARRO GTA ATIVO',
      avatar: 'MODO AVATAR REALISTA'
    };
    hud.showToast(labels[m] || m);
  } else if (e.code === 'KeyC') {
    const fp = player.toggleCameraView();
    hud.showToast(fp ? 'VISÃO 1ª PESSOA' : 'VISÃO 3ª PESSOA');
  } else if (e.code === 'KeyR') {
    arController.toggleAR(player.position, player.yaw).then((active) => {
      if (active && missions.activeMissionIdx !== 3) {
        missions.startMission(3);
      }
    });
  } else if (e.code === 'KeyM') {
    const muted = audio.toggleMute();
    hud.setAudioMuted(muted);
  } else if (e.code === 'KeyH') {
    controlsModal.classList.toggle('hidden');
  } else if (e.code === 'Digit1' && activeWorld === 'grid') {
    missions.startMission(0);
  } else if (e.code === 'Digit2' && activeWorld === 'grid') {
    missions.startMission(1);
  } else if (e.code === 'Digit3' && activeWorld === 'grid') {
    missions.startMission(2);
  } else if (e.code === 'Digit4' && activeWorld === 'grid') {
    missions.startMission(3);
  }
});

window.addEventListener('keyup', (e) => {
  player.setKey(e.code, false);
});

// Mouse / Touch
let pointerDownPos = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', (e) => {
  if (!gameStarted) return;
  audio.init();
  pointerDownPos = { x: e.clientX, y: e.clientY };
  player.handlePointerDown(e.clientX, e.clientY);
});

window.addEventListener('pointermove', (e) => {
  if (!gameStarted) return;
  player.handlePointerMove(e.clientX, e.clientY, arController.isActive);
});

window.addEventListener('pointerup', (e) => {
  if (!gameStarted) return;
  player.handlePointerUp();
  const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (moved < 10 && e.target === canvas && e.button === 0 && !player.customizerActive) {
    player.throwDisc(camera, getCurrentDiscTargets());
  }
});

// Touch Mobile
document.querySelectorAll('.t-btn').forEach((btn) => {
  const key = btn.dataset.key;
  const action = btn.dataset.action;

  btn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    audio.init();
    if (key) player.setKey(key, true);
    if (action === 'disc') player.throwDisc(camera, getCurrentDiscTargets());
    if (action === 'scan' && player.triggerScanner()) missions.notifyScannerUsed();
  });

  const release = (e) => {
    e.stopPropagation();
    if (key) player.setKey(key, false);
  };
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('pointerleave', release);
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
});

// Loop Principal
const clock = new THREE.Clock();

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  portalCooldown = Math.max(0, portalCooldown - dt);

  if (activeWorld === 'grid') {
    worldGrid.update(dt, elapsed, player.position);
  } else if (activeWorld === 'world357') {
    world357.update(dt, elapsed, player.position);
  } else if (activeWorld === 'city') {
    worldCity.update(dt, elapsed, player.position);
  } else if (activeWorld === 'arena') {
    discArena.update(dt, elapsed, player.getActiveDiscs());
  }

  if (gameStarted) {
    const currentWorldObj =
      activeWorld === 'grid'
        ? worldGrid
        : activeWorld === 'world357'
        ? world357
        : activeWorld === 'city'
        ? worldCity
        : null;
    const terrainSampler = activeWorld === 'world357' ? world357 : null;
    const activeTargets =
      activeWorld === 'grid'
        ? missions.discTargets
        : activeWorld === 'arena'
        ? discArena.discTargets
        : [];
    const onHit =
      activeWorld === 'grid'
        ? (t) => missions.onDiscHit(t)
        : activeWorld === 'arena'
        ? (t) => discArena.onDiscHit(t)
        : null;

    player.update(
      dt,
      currentWorldObj,
      camera,
      arController.isActive,
      activeTargets,
      onHit,
      terrainSampler,
      elapsed,
      activeWorld === 'arena' ? 27.2 : null
    );

    if (activeWorld === 'grid') {
      missions.update(dt, elapsed);
      if (!arController.isActive && !player.customizerActive && portalCooldown <= 0) {
        const dist357 = Math.hypot(
          player.position.x - worldGrid.portal357Pos.x,
          player.position.z - worldGrid.portal357Pos.z
        );
        const distArena = Math.hypot(
          player.position.x - worldGrid.arenaPortalPos.x,
          player.position.z - worldGrid.arenaPortalPos.z
        );
        if (dist357 < 6.2) switchWorld('world357');
        else if (distArena < 6.2) switchWorld('arena');
      }
    } else if (activeWorld === 'world357') {
      if (!arController.isActive && !player.customizerActive && portalCooldown <= 0) {
        const distRet = Math.hypot(
          player.position.x - world357.returnPortalPos.x,
          player.position.z - world357.returnPortalPos.z
        );
        if (distRet < 5.5) switchWorld('grid');
      }
    } else if (activeWorld === 'city') {
      if (worldCity.activeShop) {
        // Mantém o jogador dentro dos limites da sala 3D da loja (260, 260)
        player.position.x = THREE.MathUtils.clamp(player.position.x, 251.5, 268.5);
        player.position.z = THREE.MathUtils.clamp(player.position.z, 251.5, 268.5);
        hud.setInteractPrompt(null);
      } else {
        const near = worldCity.getNearbyShop(player.position);
        if (near !== nearbyShopCache) {
          nearbyShopCache = near;
          hud.setInteractPrompt(near ? `[E] ENTRAR EM ${near.name}` : null);
        }
        if (!arController.isActive && !player.customizerActive && portalCooldown <= 0) {
          const distRet = Math.hypot(
            player.position.x - worldCity.returnPortalPos.x,
            player.position.z - worldCity.returnPortalPos.z
          );
          if (distRet < 5.0) switchWorld('grid');
        }
      }
    } else if (activeWorld === 'arena') {
      if (!arController.isActive && !player.customizerActive && portalCooldown <= 0) {
        const distExit = Math.hypot(
          player.position.x - discArena.exitGatePos.x,
          player.position.z - discArena.exitGatePos.z
        );
        if (distExit < 3.2) switchWorld('grid');
      }
    }

    arController.update(dt, elapsed);

    if (!player.customizerActive) {
      let waypoints = [];
      let radarTargets = [];

      if (activeWorld === 'grid') {
        waypoints = [
          ...missions.getActiveWaypoints(),
          {
            position: worldGrid.portal357Pos.clone().add(new THREE.Vector3(0, 9, 0)),
            label: 'PORTAL MUNDO 357',
            amber: false
          },
          {
            position: worldGrid.arenaPortalPos.clone().add(new THREE.Vector3(0, 9, 0)),
            label: 'ARENA DE DISCOS',
            amber: true
          }
        ];
        radarTargets = [
          ...missions.getRadarTargets(),
          { x: worldGrid.portal357Pos.x, z: worldGrid.portal357Pos.z, color: '#00ff9d', size: 5 },
          { x: worldGrid.arenaPortalPos.x, z: worldGrid.arenaPortalPos.z, color: '#ff4500', size: 5 }
        ];
      } else if (activeWorld === 'city') {
        if (worldCity.activeShop) {
          waypoints = [
            {
              position: worldCity.interiorExitPos.clone().add(new THREE.Vector3(0, 1.8, 0)),
              label: 'SAIR [E]',
              amber: false
            }
          ];
          radarTargets = [];
        } else {
          waypoints = [
            ...worldCity.enterableShops.map((s) => ({
              position: new THREE.Vector3(s.x, 3.2, s.z),
              label: s.name,
              amber: s.id === 'autos' || s.id === 'moda'
            })),
            {
              position: worldCity.returnPortalPos.clone().add(new THREE.Vector3(0, 7, 0)),
              label: 'PORTAL THE GRID',
              amber: false
            }
          ];
          radarTargets = [
            { x: worldCity.plazaPos.x, z: worldCity.plazaPos.z, color: '#00e676', size: 4.5 },
            { x: worldCity.returnPortalPos.x, z: worldCity.returnPortalPos.z, color: '#00f3ff', size: 5 },
            ...worldCity.enterableShops.map((s) => ({ x: s.x, z: s.z, color: '#ffd166', size: 4.2 }))
          ];
        }
      } else if (activeWorld === 'world357') {
        waypoints = [
          {
            position: world357.returnPortalPos.clone().add(new THREE.Vector3(0, 6, 0)),
            label: 'PORTAL THE GRID',
            amber: false
          },
          {
            position: world357.ranchPos.clone().add(new THREE.Vector3(0, 6, 0)),
            label: 'RANCHO',
            amber: true
          }
        ];
        radarTargets = [
          { x: world357.returnPortalPos.x, z: world357.returnPortalPos.z, color: '#00f3ff', size: 5 },
          { x: world357.ranchPos.x, z: world357.ranchPos.z, color: '#ffaa3b', size: 4.2 },
          { x: world357.bridgePos.x, z: world357.bridgePos.z, color: '#a87c4f', size: 3.8 },
          { x: world357.watchPos.x, z: world357.watchPos.z, color: '#69d46b', size: 4.0 }
        ];
      } else if (activeWorld === 'arena') {
        const bossPos = discArena.discTargets[0]?.position;
        if (discArena.discTargets[0]?.active && bossPos) {
          waypoints = [{ position: bossPos.clone().add(new THREE.Vector3(0, 1.4, 0)), label: 'CAMPEÃO', amber: true }];
          radarTargets = [{ x: bossPos.x, z: bossPos.z, color: '#ff3b00', size: 5 }];
        }
      }

      hud.updateTelemetry(
        player,
        camera,
        waypoints,
        radarTargets,
        arController.isActive,
        activeWorld,
        elapsed
      );
    }
  } else {
    const orbitAng = elapsed * 0.14;
    camera.position.set(Math.sin(orbitAng) * 72, 26, Math.cos(orbitAng) * 72);
    camera.lookAt(0, 12, 0);
  }

  if (arController.isActive) {
    renderer.setClearColor(0x000000, 0);
    renderer.render(scene, camera);
  } else {
    const clearCol =
      activeWorld === 'world357'
        ? 0x876b50
        : activeWorld === 'city'
        ? worldCity.isNight
          ? 0x060b18
          : 0x8fb2d6
        : 0x02050d;
    renderer.setClearColor(clearCol, 1);
    composer.render();
  }
}

renderer.setAnimationLoop(animate);
