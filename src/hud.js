import * as THREE from 'three';
import { AVATAR_PRESETS } from './avatar.js';

export function createHUD(callbacks) {
  const hudEl = document.getElementById('hud');
  const missionPanelTagEl = document.getElementById('mission-panel-tag');
  const missionTabsEl = document.getElementById('mission-tabs');
  const missionTitleEl = document.getElementById('mission-title');
  const missionDescEl = document.getElementById('mission-desc');
  const missionRiddleEl = document.getElementById('mission-riddle');
  const progressWrapEl = document.getElementById('progress-wrap');
  const landmarksEl = document.getElementById('world357-landmarks');
  const arenaTipsEl = document.getElementById('arena-tips');
  const cityLandmarksEl = document.getElementById('city-landmarks');
  const arenaHudEl = document.getElementById('arena-hud');
  const arenaRoundLabelEl = document.getElementById('arena-round-label');
  const arenaPlayerHpTextEl = document.getElementById('arena-player-hp-text');
  const arenaPlayerHpBarEl = document.getElementById('arena-player-hp-bar');
  const arenaBossNameEl = document.getElementById('arena-boss-name');
  const arenaBossHpTextEl = document.getElementById('arena-boss-hp-text');
  const arenaBossHpBarEl = document.getElementById('arena-boss-hp-bar');
  const btnRestartDuel = document.getElementById('btn-restart-duel');
  const damageVignetteEl = document.getElementById('damage-vignette');
  const stepLabelEl = document.getElementById('mission-step-label');
  const progressTextEl = document.getElementById('mission-progress-text');
  const progressBarEl = document.getElementById('mission-progress-bar');
  const timerEl = document.getElementById('mission-timer');
  const worldLabelEl = document.getElementById('world-label');
  const sectorEl = document.getElementById('sector-name');
  const creditsEl = document.getElementById('credits-value');
  const keysRowEl = document.getElementById('keys-row');
  const speedEl = document.getElementById('speed-value');
  const turboPctEl = document.getElementById('turbo-pct');
  const turboBarEl = document.getElementById('turbo-bar');
  const modeBadgeEl = document.getElementById('mode-badge');
  const arBadgeEl = document.getElementById('ar-badge');
  const scanCooldownEl = document.getElementById('scan-cooldown');
  const waypointsLayer = document.getElementById('waypoints-layer');
  const toastContainer = document.getElementById('toast-container');
  const radarCanvas = document.getElementById('radar-canvas');
  const radarCtx = radarCanvas.getContext('2d');
  const radarTitleEl = document.getElementById('radar-title');
  const radarCoordsEl = document.getElementById('radar-coords');
  const portalFlashEl = document.getElementById('portal-flash');
  const portalFlashTextEl = document.getElementById('portal-flash-text');
  const interactPromptEl = document.getElementById('interact-prompt');
  const shopPanelEl = document.getElementById('shop-panel');
  const shopPanelTitleEl = document.getElementById('shop-panel-title');
  const shopPanelDescEl = document.getElementById('shop-panel-desc');
  const shopPanelActionsEl = document.getElementById('shop-panel-actions');
  const btnExitShop = document.getElementById('btn-exit-shop');

  const btnAR = document.getElementById('btn-ar');
  const btnWebXR = document.getElementById('btn-webxr');
  const btnCustomizer = document.getElementById('btn-customizer');
  const btnCity = document.getElementById('btn-city');
  const btnDayNight = document.getElementById('btn-daynight');
  const btnPortal357 = document.getElementById('btn-portal357');
  const btnArena = document.getElementById('btn-arena');
  const btnCamera = document.getElementById('btn-camera');
  const btnAudio = document.getElementById('btn-audio');
  const btnHelp = document.getElementById('btn-help');
  const missionTabs = Array.from(document.querySelectorAll('.m-tab'));
  const vehicleTabs = Array.from(document.querySelectorAll('.v-tab'));
  const keySlots = Array.from(document.querySelectorAll('.key-slot'));

  // Drawer Personalizador de Avatar
  const avatarModal = document.getElementById('avatar-modal');
  const btnCloseCustomizer = document.getElementById('btn-close-customizer');

  missionTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      callbacks.onSelectMission(Number(tab.dataset.mission));
    });
  });

  vehicleTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      callbacks.onSelectVehicle(tab.dataset.mode);
    });
  });

  btnAR.addEventListener('click', () => callbacks.onToggleAR());
  btnWebXR?.addEventListener('click', () => callbacks.onStartWebXR());
  btnCustomizer.addEventListener('click', () => callbacks.onToggleCustomizer());
  btnCloseCustomizer.addEventListener('click', () => callbacks.onToggleCustomizer(false));
  btnPortal357.addEventListener('click', () => callbacks.onPortalAction());
  btnCity.addEventListener('click', () => callbacks.onCityAction());
  btnDayNight.addEventListener('click', () => callbacks.onToggleDayNight());
  btnArena.addEventListener('click', () => callbacks.onArenaAction());
  interactPromptEl?.addEventListener('click', () => callbacks.onInteract());
  btnExitShop?.addEventListener('click', () => callbacks.onExitShop());
  btnRestartDuel?.addEventListener('click', () => callbacks.onRestartDuel());
  btnCamera.addEventListener('click', () => callbacks.onToggleCamera());
  btnAudio.addEventListener('click', () => callbacks.onToggleAudio());
  btnHelp.addEventListener('click', () => callbacks.onToggleHelp());

  // Constrói swatches de cor do Personalizador
  function initSwatches(containerId, colors, activeColor, onPick) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    colors.forEach((hex) => {
      const btn = document.createElement('button');
      btn.className = `swatch-btn ${hex.toLowerCase() === activeColor.toLowerCase() ? 'active' : ''}`;
      btn.style.backgroundColor = hex;
      btn.title = hex;
      btn.addEventListener('click', () => {
        container.querySelectorAll('.swatch-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        onPick(hex);
      });
      container.appendChild(btn);
    });
  }

  function initPillGroup(containerId, dataAttr, onPick) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const pills = Array.from(container.querySelectorAll('.c-pill'));
    pills.forEach((p) => {
      p.addEventListener('click', () => {
        pills.forEach((x) => x.classList.remove('active'));
        p.classList.add('active');
        onPick(p.dataset[dataAttr]);
      });
    });
  }

  function initCustomizer(initialCfg, onChange) {
    initSwatches('swatches-skin', AVATAR_PRESETS.skinTones, initialCfg.skinTone, (v) =>
      onChange({ skinTone: v })
    );
    initSwatches('swatches-hair', AVATAR_PRESETS.hairColors, initialCfg.hairColor, (v) =>
      onChange({ hairColor: v })
    );
    initSwatches('swatches-outfit', AVATAR_PRESETS.outfitColors, initialCfg.outfitColor, (v) =>
      onChange({ outfitColor: v })
    );
    initSwatches('swatches-accent', AVATAR_PRESETS.accentColors, initialCfg.accentColor, (v) =>
      onChange({ accentColor: v })
    );

    initPillGroup('pills-hair', 'hair', (v) => onChange({ hairStyle: v }));
    initPillGroup('pills-outfit', 'outfit', (v) => onChange({ outfit: v }));
    initPillGroup('pills-build', 'build', (v) => onChange({ bodyBuild: v }));
    initPillGroup('pills-acc', 'acc', (v) => onChange({ accessory: v }));
  }

  function setCustomizerOpen(open) {
    avatarModal.classList.toggle('hidden', !open);
    hudEl.classList.toggle('hidden', open);
  }

  function showHUD() {
    hudEl.classList.remove('hidden');
  }

  function showPortalFlash(text) {
    portalFlashTextEl.textContent = text;
    portalFlashEl.classList.remove('hidden');
    portalFlashEl.style.animation = 'none';
    // Reinicia animação CSS
    void portalFlashEl.offsetWidth;
    portalFlashEl.style.animation = '';
    setTimeout(() => {
      portalFlashEl.classList.add('hidden');
    }, 920);
  }

  function showToast(text, variant = 'cyan') {
    const div = document.createElement('div');
    div.className = `toast-msg ${variant === 'gold' ? 'gold' : ''}`;
    div.textContent = text;
    toastContainer.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.3s ease';
      setTimeout(() => div.remove(), 320);
    }, 3200);
  }

  function setVehicleTab(mode) {
    vehicleTabs.forEach((t) => t.classList.toggle('active', t.dataset.mode === mode));
  }

  function setWorldUI(worldName, savedMissionState) {
    const is357 = worldName === 'world357';
    const isArena = worldName === 'arena';
    const isCity = worldName === 'city';
    const isGrid = worldName === 'grid';

    worldLabelEl.textContent = isCity
      ? 'METRÓPOLE // CIDADE GTA'
      : is357
      ? 'MUNDO 357 // FRONTEIRA'
      : isArena
      ? 'THE GRID // ARENA DE DISCOS'
      : 'THE GRID // OASIS';
    radarTitleEl.textContent = isCity
      ? 'GPS DA CIDADE'
      : is357
      ? 'MAPA MUNDO 357'
      : isArena
      ? 'RADAR DA ARENA'
      : 'RADAR DA GRADE';

    btnPortal357.textContent = is357 ? 'VOLTAR GRID' : 'MUNDO 357';
    btnArena.textContent = isArena ? 'SAIR ARENA' : 'ARENA DISCO';
    btnCity.textContent = isCity ? 'VOLTAR GRID' : 'CIDADE GTA';
    btnDayNight.classList.toggle('hidden', !isCity);

    missionTabsEl.classList.toggle('hidden', !isGrid);
    progressWrapEl.classList.toggle('hidden', !isGrid);
    keysRowEl.classList.toggle('hidden', !isGrid);
    landmarksEl.classList.toggle('hidden', !is357);
    arenaTipsEl.classList.toggle('hidden', !isArena);
    cityLandmarksEl.classList.toggle('hidden', !isCity);
    arenaHudEl.classList.toggle('hidden', !isArena);

    if (isCity) {
      missionPanelTagEl.textContent = 'MODO LIVRE // METRÓPOLE';
      timerEl.classList.add('hidden');
      missionRiddleEl.classList.add('hidden');
      missionTitleEl.textContent = 'CIDADE METRÓPOLE — GTA';
      missionDescEl.textContent =
        'Dirija pelas avenidas com tráfego, semáforos, lojas iluminadas, calçadas, palmeiras e pedestres.';
    } else if (is357) {
      missionPanelTagEl.textContent = 'MUNDO ABERTO REALISTA';
      timerEl.classList.add('hidden');
      missionRiddleEl.classList.add('hidden');
      missionTitleEl.textContent = 'MUNDO 357 — FRONTEIRA';
      missionDescEl.textContent =
        'Explore florestas, campos, rio, rancho de madeira e estradas de terra com seu Avatar ou Veículo.';
    } else if (isArena) {
      missionPanelTagEl.textContent = 'COMBATE DISC WARS';
      timerEl.classList.add('hidden');
      missionRiddleEl.classList.add('hidden');
      missionTitleEl.textContent = 'ARENA DE DISCOS';
      missionDescEl.textContent =
        'Sobreviva na plataforma de vidro espelhado. Desvie com [Shift] e ataque o campeão com seu Disco!';
    } else {
      missionPanelTagEl.textContent = 'PROTOCOLO DE MISSÃO';
      if (savedMissionState) updateMissionUI(savedMissionState);
    }
  }

  function updateArenaHUD({ round, bossName, bossHp, bossMaxHp, playerHp, statusText }) {
    arenaRoundLabelEl.textContent = statusText || `DISC WARS • ROUND ${round}/3`;
    arenaPlayerHpTextEl.textContent = `${playerHp}%`;
    arenaPlayerHpBarEl.style.width = `${Math.max(0, Math.min(100, playerHp))}%`;
    arenaBossNameEl.textContent = bossName;
    arenaBossHpTextEl.textContent = `${bossHp} / ${bossMaxHp}`;
    const bpct = bossMaxHp > 0 ? (bossHp / bossMaxHp) * 100 : 0;
    arenaBossHpBarEl.style.width = `${bpct}%`;
  }

  function setInteractPrompt(text) {
    if (text) {
      interactPromptEl.textContent = text;
      interactPromptEl.classList.remove('hidden');
    } else {
      interactPromptEl.classList.add('hidden');
    }
  }

  function showShopPanel(shop, actions = []) {
    if (!shop) {
      shopPanelEl.classList.add('hidden');
      return;
    }
    shopPanelTitleEl.textContent = shop.name;
    shopPanelDescEl.textContent = shop.desc;
    shopPanelActionsEl.innerHTML = '';
    actions.forEach((act) => {
      const b = document.createElement('button');
      b.className = 'hud-btn accent-gold';
      b.textContent = act.label;
      b.addEventListener('click', act.onClick);
      shopPanelActionsEl.appendChild(b);
    });
    shopPanelEl.classList.remove('hidden');
  }

  function flashDamage() {
    damageVignetteEl.classList.add('hit');
    setTimeout(() => damageVignetteEl.classList.remove('hit'), 260);
  }

  function setActiveMissionTab(idx) {
    missionTabs.forEach((t, i) => {
      t.classList.toggle('active', i === idx);
    });
  }

  function markMissionCompleted(idx) {
    if (missionTabs[idx]) missionTabs[idx].classList.add('completed');
  }

  let lastMissionUI = null;
  function updateMissionUI(info) {
    lastMissionUI = info;
    missionTitleEl.textContent = info.title;
    missionDescEl.textContent = info.desc;
    stepLabelEl.textContent = info.stepLabel;
    if (info.riddle) {
      missionRiddleEl.textContent = info.riddle;
      missionRiddleEl.classList.remove('hidden');
    } else {
      missionRiddleEl.classList.add('hidden');
    }
    updateProgress(info.current, info.total, info.timer);
  }

  function setRiddleText(text) {
    if (text) {
      missionRiddleEl.textContent = text;
      missionRiddleEl.classList.remove('hidden');
    }
  }

  function updateProgress(current, total, timer) {
    progressTextEl.textContent = `${current} / ${total}`;
    const pct = total > 0 ? Math.min(100, (current / total) * 100) : 0;
    progressBarEl.style.width = `${pct}%`;

    if (typeof timer === 'number') {
      timerEl.classList.remove('hidden');
      const sec = Math.ceil(timer);
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      timerEl.textContent = `${mm}:${ss}`;
    } else {
      timerEl.classList.add('hidden');
    }
  }

  function setCredits(val) {
    creditsEl.textContent = `${val} CR`;
  }

  function unlockKey(idx) {
    if (keySlots[idx]) keySlots[idx].classList.add('unlocked');
  }

  function setARState(active) {
    btnAR.classList.toggle('active', active);
    arBadgeEl.classList.toggle('hidden', !active);
  }

  function setAudioMuted(muted) {
    btnAudio.textContent = muted ? 'MUDO [M]' : 'SOM [M]';
  }

  function computeSectorName(pos, worldName) {
    if (worldName === 'city') {
      if (Math.hypot(pos.x - 45, pos.z + 45) < 40) return 'PRAÇA CENTRAL & PARQUE';
      if (Math.abs(pos.x) < 16) return 'AVENIDA CENTRAL';
      if (Math.abs(pos.z) < 16) return 'BOULEVARD COMERCIAL';
      return 'CENTRO // DISTRITO DAS LOJAS';
    }
    if (worldName === 'arena') return 'COLISEU // PLATAFORMA DE VIDRO';
    if (worldName === 'world357') {
      if (Math.hypot(pos.x + 36, pos.z + 22) < 35) return 'RANCHO DA FRONTEIRA';
      if (pos.z > 42 && pos.z < 110) return 'VALE DO RIO & PONTE';
      if (Math.hypot(pos.x - 120, pos.z + 105) < 40) return 'COLINA DA TORRE';
      return 'VALE SELVAGEM // MUNDO 357';
    }
    if (Math.hypot(pos.x, pos.z) < 60) return 'HUB CENTRAL // OASIS';
    if (pos.z < -120) return 'SETOR NORTE // METRÓPOLE';
    if (pos.x > 120) return 'SETOR LESTE // CIRCUITO';
    if (pos.x < -120) return 'SETOR OESTE // TORRES';
    if (pos.z > 120) return 'SETOR SUL // RUÍNAS';
    return 'GRADE ABERTA // PERÍMETRO';
  }

  const markerPool = [];
  function ensureMarkers(count) {
    while (markerPool.length < count) {
      const el = document.createElement('div');
      el.className = 'waypoint-marker';
      el.innerHTML = `<span class="wp-diamond"></span><span class="wp-label"></span>`;
      waypointsLayer.appendChild(el);
      markerPool.push({
        el,
        diamond: el.querySelector('.wp-diamond'),
        label: el.querySelector('.wp-label')
      });
    }
    markerPool.forEach((m, i) => {
      m.el.style.display = i < count ? 'flex' : 'none';
    });
  }

  const projVec = new THREE.Vector3();

  function updateWaypoints(waypoints, camera, playerPos) {
    ensureMarkers(waypoints.length);
    const w = window.innerWidth;
    const h = window.innerHeight;
    const padX = 95;
    const padY = 58;

    for (let i = 0; i < waypoints.length; i++) {
      const wp = waypoints[i];
      const m = markerPool[i];
      projVec.copy(wp.position);
      projVec.project(camera);

      const behind = projVec.z > 1;
      let sx = (projVec.x * 0.5 + 0.5) * w;
      let sy = (-projVec.y * 0.5 + 0.5) * h;

      if (behind) {
        sx = w - sx;
        sy = h - padY;
      }

      sx = Math.max(padX, Math.min(w - padX, sx));
      sy = Math.max(padY, Math.min(h - padY, sy));

      m.el.style.left = `${sx}px`;
      m.el.style.top = `${sy}px`;
      m.diamond.className = `wp-diamond ${wp.amber ? 'amber' : ''}`;
      const dist = Math.round(playerPos.distanceTo(wp.position));
      m.label.textContent = `${wp.label} • ${dist}m`;
    }
  }

  function drawRadar(playerPos, playerYaw, radarTargets, elapsed) {
    const size = radarCanvas.width;
    const half = size / 2;
    const range = 360;
    const scale = (half - 10) / range;

    radarCtx.clearRect(0, 0, size, size);

    radarCtx.strokeStyle = 'rgba(0, 243, 255, 0.22)';
    radarCtx.lineWidth = 1;
    [0.33, 0.66, 1.0].forEach((r) => {
      radarCtx.beginPath();
      radarCtx.arc(half, half, (half - 8) * r, 0, Math.PI * 2);
      radarCtx.stroke();
    });

    const sweepAng = elapsed * 2.1;
    radarCtx.strokeStyle = 'rgba(0, 243, 255, 0.45)';
    radarCtx.beginPath();
    radarCtx.moveTo(half, half);
    radarCtx.lineTo(
      half + Math.cos(sweepAng) * (half - 8),
      half + Math.sin(sweepAng) * (half - 8)
    );
    radarCtx.stroke();

    radarTargets.forEach((t) => {
      let rx = (t.x - playerPos.x) * scale;
      let rz = (t.z - playerPos.z) * scale;
      const d = Math.hypot(rx, rz);
      const maxR = half - 10;
      if (d > maxR) {
        rx = (rx / d) * maxR;
        rz = (rz / d) * maxR;
      }
      radarCtx.fillStyle = t.color;
      radarCtx.beginPath();
      radarCtx.arc(half + rx, half + rz, t.size, 0, Math.PI * 2);
      radarCtx.fill();
    });

    radarCtx.save();
    radarCtx.translate(half, half);
    radarCtx.rotate(-playerYaw);
    radarCtx.fillStyle = '#ffffff';
    radarCtx.beginPath();
    radarCtx.moveTo(0, -7);
    radarCtx.lineTo(5, 6);
    radarCtx.lineTo(0, 3);
    radarCtx.lineTo(-5, 6);
    radarCtx.closePath();
    radarCtx.fill();
    radarCtx.restore();

    radarCoordsEl.textContent = `${Math.round(playerPos.x)}, ${Math.round(playerPos.z)}`;
  }

  function updateTelemetry(player, camera, waypoints, radarTargets, arActive, worldName, elapsed) {
    speedEl.textContent = player.speedKmh;
    const turboVal = Math.round(player.turbo);
    turboPctEl.textContent = `${turboVal}%`;
    turboBarEl.style.width = `${turboVal}%`;

    setVehicleTab(player.vehicleMode);

    const modeNames = {
      cycle: 'LIGHT CYCLE',
      car: 'LIGHT RUNNER',
      gta: 'SUPERCARRO GTA',
      avatar: 'AVATAR A PÉ'
    };
    modeBadgeEl.textContent = arActive ? 'VISOR AR' : modeNames[player.vehicleMode] || 'AVATAR';
    sectorEl.textContent = arActive ? 'CAMADA AR // MUNDO REAL' : computeSectorName(player.position, worldName);

    if (player.scanCooldown > 0) {
      scanCooldownEl.textContent = `${player.scanCooldown.toFixed(1)}s`;
      scanCooldownEl.style.color = '#ff7b00';
    } else {
      scanCooldownEl.textContent = 'PRONTO';
      scanCooldownEl.style.color = '#00ff9d';
    }

    updateWaypoints(waypoints, camera, player.position);
    drawRadar(player.position, player.yaw, radarTargets, elapsed);
  }

  return {
    showHUD,
    showPortalFlash,
    showToast,
    initCustomizer,
    setCustomizerOpen,
    setVehicleTab,
    setWorldUI,
    updateArenaHUD,
    setInteractPrompt,
    showShopPanel,
    flashDamage,
    get lastMissionUI() {
      return lastMissionUI;
    },
    setActiveMissionTab,
    markMissionCompleted,
    updateMissionUI,
    setRiddleText,
    updateProgress,
    setCredits,
    unlockKey,
    setARState,
    setAudioMuted,
    updateTelemetry
  };
}
