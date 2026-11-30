import * as THREE from 'three';

export function createARController(scene, camera, renderer, onVisibilityChange, hud) {
  const videoEl = document.getElementById('ar-video');
  const simBgCanvas = document.getElementById('ar-sim-bg');
  const simCtx = simBgCanvas.getContext('2d');

  let isActive = false;
  let hasRealCamera = false;
  let stream = null;
  let webXRSupported = false;

  // Grupo de sobreposição holográfica para o Modo AR
  const arGroup = new THREE.Group();
  arGroup.visible = false;
  scene.add(arGroup);

  // Grade espacial translúcida flutuando no chão do ambiente real
  const arFloorGrid = new THREE.GridHelper(48, 24, 0x00f3ff, 0x007799);
  arFloorGrid.material.transparent = true;
  arFloorGrid.material.opacity = 0.36;
  arGroup.add(arFloorGrid);

  // Portal AR do OASIS flutuando diante do usuário
  const portalAnchor = new THREE.Group();
  arGroup.add(portalAnchor);

  const portalFrame = new THREE.Mesh(
    new THREE.TorusGeometry(2.8, 0.11, 14, 56),
    new THREE.MeshBasicMaterial({ color: 0x00f3ff })
  );
  portalAnchor.add(portalFrame);

  const portalOuterRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.25, 0.05, 10, 56),
    new THREE.MeshBasicMaterial({ color: 0xff00cc })
  );
  portalAnchor.add(portalOuterRing);

  const portalShaderMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 }
    },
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
        float ang = atan(p.y, p.x);
        float spiral = sin(ang * 6.0 + r * 14.0 - uTime * 4.5) * 0.5 + 0.5;
        float ring = smoothstep(1.0, 0.2, r);
        vec3 col = mix(vec3(0.0, 0.95, 1.0), vec3(1.0, 0.0, 0.8), spiral);
        gl_FragColor = vec4(col, ring * (0.35 + 0.45 * spiral));
      }
    `
  });
  const portalVortex = new THREE.Mesh(new THREE.CircleGeometry(2.72, 48), portalShaderMat);
  portalAnchor.add(portalVortex);

  // Verifica suporte nativo WebXR
  if (navigator.xr && navigator.xr.isSessionSupported) {
    navigator.xr
      .isSessionSupported('immersive-ar')
      .then((supported) => {
        webXRSupported = supported;
        if (supported) {
          const btn = document.getElementById('btn-webxr');
          if (btn) btn.classList.remove('hidden');
        }
      })
      .catch(() => {});
  }

  function resizeSimBg() {
    simBgCanvas.width = window.innerWidth;
    simBgCanvas.height = window.innerHeight;
  }
  resizeSimBg();
  window.addEventListener('resize', resizeSimBg);

  function drawSimulatedARBackdrop(elapsed) {
    if (!isActive || hasRealCamera) return;
    const w = simBgCanvas.width;
    const h = simBgCanvas.height;

    // Ambiente físico estilizado (visão de câmera espacial / sala escaneada)
    const grad = simCtx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#16202a');
    grad.addColorStop(0.55, '#1d2b38');
    grad.addColorStop(1, '#0d141d');
    simCtx.fillStyle = grad;
    simCtx.fillRect(0, 0, w, h);

    // Malha de profundidade espacial AR (simula mapeamento SLAM do cômodo)
    simCtx.strokeStyle = 'rgba(0, 243, 255, 0.12)';
    simCtx.lineWidth = 1;
    const horizon = h * 0.52;

    for (let i = -8; i <= 8; i++) {
      simCtx.beginPath();
      simCtx.moveTo(w * 0.5 + i * 28, horizon);
      simCtx.lineTo(w * 0.5 + i * 165, h);
      simCtx.stroke();
    }
    for (let j = 1; j <= 8; j++) {
      const y = horizon + Math.pow(j / 8, 1.7) * (h - horizon);
      simCtx.beginPath();
      simCtx.moveTo(0, y);
      simCtx.lineTo(w, y);
      simCtx.stroke();
    }

    // Pontos de rastreamento SLAM pulsando
    simCtx.fillStyle = 'rgba(0, 255, 157, 0.45)';
    for (let k = 0; k < 18; k++) {
      const px = ((k * 173 + elapsed * 12) % w);
      const py = horizon + ((k * 97) % (h - horizon - 20));
      simCtx.fillRect(px, py, 3, 3);
    }

    // Etiqueta discreta de modo simulado (centralizada na base para não colidir com o Radar)
    simCtx.save();
    simCtx.fillStyle = 'rgba(0, 243, 255, 0.55)';
    simCtx.font = '600 11px Orbitron, sans-serif';
    simCtx.textAlign = 'center';
    simCtx.fillText('VISOR AR // MAPEAMENTO ESPACIAL SIMULADO', w * 0.5, h - 22);
    simCtx.restore();
  }

  async function enableAR(playerPos, playerYaw) {
    if (isActive) return;
    isActive = true;

    // Posiciona grade espacial e portal AR à frente do jogador
    arFloorGrid.position.set(playerPos.x, playerPos.y + 0.05, playerPos.z);
    const forward = new THREE.Vector3(-Math.sin(playerYaw), 0, -Math.cos(playerYaw));
    portalAnchor.position
      .copy(playerPos)
      .addScaledVector(forward, 13)
      .add(new THREE.Vector3(0, 2.7, 0));
    portalAnchor.lookAt(playerPos.x, playerPos.y + 2.7, playerPos.z);

    onVisibilityChange(true);
    arGroup.visible = true;

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('getUserMedia indisponível');
      }
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
      videoEl.srcObject = stream;
      await videoEl.play();
      hasRealCamera = true;
      videoEl.classList.add('active');
      simBgCanvas.classList.remove('active');
      hud.showToast('MODO AR ATIVO — CÂMERA AO VIVO CONECTADA');
    } catch {
      hasRealCamera = false;
      videoEl.classList.remove('active');
      simBgCanvas.classList.add('active');
      hud.showToast('Câmera indisponível — Visor AR Simulado ativo');
    }

    hud.setARState(true);
  }

  function disableAR() {
    if (!isActive) return;
    isActive = false;
    hasRealCamera = false;

    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    videoEl.srcObject = null;
    videoEl.classList.remove('active');
    simBgCanvas.classList.remove('active');

    arGroup.visible = false;
    onVisibilityChange(false);
    hud.setARState(false);
    hud.showToast('RETORNANDO AO MUNDO ABERTO 3D');
  }

  async function toggleAR(playerPos, playerYaw) {
    if (isActive) {
      disableAR();
    } else {
      await enableAR(playerPos, playerYaw);
    }
    return isActive;
  }

  async function startWebXRSession() {
    if (!webXRSupported) {
      hud.showToast('WebXR AR não suportado neste navegador');
      return;
    }
    try {
      const session = await navigator.xr.requestSession('immersive-ar', {
        optionalFeatures: ['local-floor', 'hit-test']
      });
      renderer.xr.enabled = true;
      await renderer.xr.setSession(session);
      hud.showToast('SESSÃO WEBXR AR INICIADA');
    } catch {
      hud.showToast('Não foi possível iniciar sessão WebXR');
    }
  }

  function getPortalWorldPosition() {
    return portalAnchor.position;
  }

  function update(dt, elapsed) {
    if (!isActive) return;
    portalShaderMat.uniforms.uTime.value = elapsed;
    portalOuterRing.rotation.z -= dt * 0.8;
    portalFrame.rotation.z += dt * 0.35;
    drawSimulatedARBackdrop(elapsed);
  }

  return {
    get isActive() {
      return isActive;
    },
    toggleAR,
    enableAR,
    disableAR,
    startWebXRSession,
    getPortalWorldPosition,
    update
  };
}
