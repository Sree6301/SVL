import * as THREE from "three";

/**
 * SVL Interactive 3D Mechanical Core & Spatial Stage
 * Features an articulated multi-axis turbine/gear CAD sculpture with PBR lighting,
 * parallax floor plane, scroll-driven camera sweep, and pointer-reactive kinetic energy.
 */
export function initIndustrialScene(canvas, { prefersReducedMotion = false } = {}) {
  const noop = {
    setCategoryTheme() {},
    setScrollState() {},
    setPointer() {},
    pulseImpulse() {},
    resize() {},
    render() {},
    dispose() {}
  };

  if (!canvas) return noop;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
  } catch {
    return noop;
  }

  const deepNavy = new THREE.Color(0x050f1e);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth || 1280, window.innerHeight || 720, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setClearColor(deepNavy, 1);

  const scene = new THREE.Scene();
  scene.background = deepNavy;
  scene.fog = new THREE.FogExp2(0x050f1e, 0.036);

  const camera = new THREE.PerspectiveCamera(
    40,
    Math.max(window.innerWidth, 1) / Math.max(window.innerHeight, 1),
    0.1,
    120
  );
  camera.position.set(0, 0.35, 11.2);

  // Studio PBR Lighting Rig
  const ambientLight = new THREE.AmbientLight(0xcbd5e1, 0.55);
  const keyLight = new THREE.DirectionalLight(0x20b8f0, 2.6);
  keyLight.position.set(6, 8, 7);
  const rimLight = new THREE.DirectionalLight(0xf4b323, 2.1);
  rimLight.position.set(-7, -2, 5);
  const coreLight = new THREE.PointLight(0x20b8f0, 3.2, 16);
  coreLight.position.set(2.4, 0.2, 2.5);
  scene.add(ambientLight, keyLight, rimLight, coreLight);

  // 1) Dual Engineering Perspective Grids
  const floorGrid = new THREE.GridHelper(56, 56, 0x20b8f0, 0x0a2547);
  floorGrid.position.set(0, -4.1, 0);
  (Array.isArray(floorGrid.material) ? floorGrid.material : [floorGrid.material]).forEach((m, i) => {
    m.transparent = true;
    m.opacity = i === 0 ? 0.22 : 0.12;
    m.depthWrite = false;
  });
  scene.add(floorGrid);

  // 2) Articulated 3D Industrial Rotor / CNC Turbine Core Sculpture
  const sculpture = new THREE.Group();
  const geometries = [];
  const materials = [];

  const trackGeo = (g) => {
    geometries.push(g);
    return g;
  };
  const trackMat = (m) => {
    materials.push(m);
    return m;
  };

  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      metalness: 0.88,
      roughness: 0.24
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x20b8f0,
      emissive: 0x075ccb,
      emissiveIntensity: 0.22,
      metalness: 0.78,
      roughness: 0.28,
      transparent: true,
      opacity: 0.58
    })
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4b323,
      emissive: 0xb45309,
      emissiveIntensity: 0.16,
      metalness: 0.82,
      roughness: 0.25,
      transparent: true,
      opacity: 0.52
    })
  );
  const wireMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34
    })
  );

  // Outer Precision Stator Ring + Machined Teeth
  const statorRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.65, 0.048, 14, 100)), steelMat);
  const statorGlow = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.74, 0.015, 10, 100)), accentMat);

  const toothGroup = new THREE.Group();
  const toothGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.24, 0.12));
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, i % 4 === 0 ? goldMat : steelMat);
    tooth.position.set(Math.cos(a) * 2.55, Math.sin(a) * 2.55, 0);
    tooth.rotation.z = a + Math.PI / 2;
    toothGroup.add(tooth);
  }

  // Gimbal Middle Rotor
  const gimbalRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.92, 0.036, 12, 84)), goldMat);
  gimbalRing.rotation.x = 0.6;
  gimbalRing.rotation.y = 0.25;

  // Inner Machined Turbine Blades + Wireframe Core
  const innerHub = new THREE.Mesh(trackGeo(new THREE.TorusKnotGeometry(0.72, 0.16, 96, 16, 2, 3)), accentMat);
  const cageWire = new THREE.LineSegments(
    trackGeo(new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(1.45, 0))),
    wireMat
  );

  sculpture.add(statorRing, statorGlow, toothGroup, gimbalRing, innerHub, cageWire);
  scene.add(sculpture);

  // 3) Kinetic Energy Dust / Sparks Field
  const isSmall = window.innerWidth < 768;
  const particleCount = isSmall ? 50 : 120;
  const pPos = new Float32Array(particleCount * 3);
  const pCol = new Float32Array(particleCount * 3);
  const pSpd = new Float32Array(particleCount);
  const c1 = new THREE.Color(0x20b8f0);
  const c2 = new THREE.Color(0xf4b323);
  const c3 = new THREE.Color(0xe2e8f0);

  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 20;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 11;
    pPos[i * 3 + 2] = -4 + Math.random() * 7;
    pSpd[i] = 0.14 + Math.random() * 0.42;
    const r = Math.random();
    const col = r < 0.5 ? c1 : r < 0.8 ? c2 : c3;
    pCol[i * 3] = col.r;
    pCol[i * 3 + 1] = col.g;
    pCol[i * 3 + 2] = col.b;
  }

  let particleTex = null;
  const pCanvas = document.createElement("canvas");
  pCanvas.width = 48;
  pCanvas.height = 48;
  const pCtx = pCanvas.getContext("2d");
  if (pCtx) {
    const grad = pCtx.createRadialGradient(24, 24, 0, 24, 24, 24);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.35, "rgba(255,255,255,0.65)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    pCtx.fillStyle = grad;
    pCtx.fillRect(0, 0, 48, 48);
    particleTex = new THREE.CanvasTexture(pCanvas);
    particleTex.colorSpace = THREE.SRGBColorSpace;
  }

  const pGeo = trackGeo(new THREE.BufferGeometry());
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));

  const pMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.13,
      map: particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  // Target dynamic states
  const targetAccent = new THREE.Color(0x20b8f0);
  const targetSecondary = new THREE.Color(0xf4b323);
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const motionState = { progress: 0, velocity: 0, catRatio: 0, impulse: 0 };

  const timer = new THREE.Timer();
  timer.connect(document);

  function updatePlacement() {
    const w = window.innerWidth;
    if (w >= 1100) {
      sculpture.position.set(-0.65, 0.2, -3.2);
      sculpture.scale.setScalar(1.12);
    } else if (w >= 768) {
      sculpture.position.set(0, 0.25, -3.4);
      sculpture.scale.setScalar(0.86);
    } else {
      sculpture.position.set(0, 1.5, -3.6);
      sculpture.scale.setScalar(0.68);
    }
  }
  updatePlacement();

  function handleContextLost(e) {
    e.preventDefault();
  }
  canvas.addEventListener("webglcontextlost", handleContextLost, false);

  return {
    setCategoryTheme(accentHex, secondaryHex, idx = 0) {
      if (accentHex) targetAccent.set(accentHex);
      if (secondaryHex) targetSecondary.set(secondaryHex);
      motionState.catRatio = idx / 9;
    },
    setScrollState(progress, velocity = 0) {
      motionState.progress = progress;
      motionState.velocity = velocity;
    },
    setPointer(nx, ny) {
      pointer.x = nx;
      pointer.y = ny;
    },
    pulseImpulse(strength = 1) {
      motionState.impulse = Math.min(2.5, motionState.impulse + strength);
    },
    resize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      updatePlacement();
    },
    render() {
      if (document.hidden) return;
      timer.update();
      const dt = Math.min(timer.getDelta(), 0.05);
      const elapsed = timer.getElapsed();
      const damp = 1 - Math.exp(-6 * dt);

      pointer.sx += (pointer.x - pointer.sx) * damp;
      pointer.sy += (pointer.y - pointer.sy) * damp;
      motionState.impulse *= Math.exp(-3.6 * dt);

      // Morph Three.js materials & studio lights smoothly
      const cLerp = 1 - Math.exp(-4.2 * dt);
      accentMat.color.lerp(targetAccent, cLerp);
      accentMat.emissive.lerp(targetAccent, cLerp);
      wireMat.color.lerp(targetAccent, cLerp);
      keyLight.color.lerp(targetAccent, cLerp);
      coreLight.color.lerp(targetAccent, cLerp);

      goldMat.color.lerp(targetSecondary, cLerp);
      rimLight.color.lerp(targetSecondary, cLerp);

      const ampX = prefersReducedMotion ? 0 : isSmall ? 0.1 : 0.42;
      const ampY = prefersReducedMotion ? 0 : isSmall ? 0.08 : 0.25;

      // Dynamic Camera Orbit across Scroll
      const scrollArc = Math.sin(motionState.progress * Math.PI * 1.5);
      camera.position.x = pointer.sx * ampX - motionState.progress * 0.65;
      camera.position.y = 0.35 + pointer.sy * ampY - motionState.progress * 0.35;
      camera.position.z = 11.2 - scrollArc * 1.4 - motionState.impulse * 0.35;
      camera.lookAt(pointer.sx * 0.25, -motionState.progress * 0.2, -0.8);

      if (!prefersReducedMotion) {
        const spin = motionState.progress * Math.PI * 3.0 + motionState.catRatio * Math.PI + motionState.impulse;
        sculpture.rotation.y = pointer.sx * 0.25 + Math.sin(elapsed * 0.2) * 0.14;
        sculpture.rotation.x = pointer.sy * 0.18;

        statorRing.rotation.z = elapsed * 0.08 + spin * 0.35;
        toothGroup.rotation.z = elapsed * 0.08 + spin * 0.35;
        gimbalRing.rotation.z = -elapsed * 0.18 - spin * 0.55;
        gimbalRing.rotation.x = 0.6 + pointer.sy * 0.3;
        innerHub.rotation.y = elapsed * 0.38 + spin * 0.85;
        innerHub.rotation.x = elapsed * 0.22;
        cageWire.rotation.y = -elapsed * 0.14 + spin * 0.25;

        floorGrid.position.z = (motionState.progress * 8 + elapsed * 0.22) % 1.0;

        const velBoost = Math.min(Math.abs(motionState.velocity || 0) * 0.04, 2.8) + motionState.impulse;
        const pos = pGeo.attributes.position;
        for (let i = 0; i < particleCount; i++) {
          let y = pos.getY(i) + dt * (pSpd[i] * 0.35 + velBoost * 0.65);
          let x = pos.getX(i) + Math.sin(elapsed * 0.4 + i) * dt * 0.05;
          if (y > 5.5) y = -5.5;
          pos.setXY(i, x, y);
        }
        pos.needsUpdate = true;
      }

      renderer.render(scene, camera);
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      if (particleTex) particleTex.dispose();
      renderer.dispose();
    }
  };
}
