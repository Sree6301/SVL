import React, { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Simplified equirectangular continent polygons [longitude, latitude] in degrees.
 * Keeps oceans completely transparent/empty while outlining Earth's landmasses cleanly.
 */
const WORLD_LAND_POLYGONS = [
  // North & Central America
  [
    [-168, 65], [-162, 70], [-140, 70], [-125, 71], [-100, 72], [-82, 70], [-78, 62],
    [-64, 60], [-55, 52], [-60, 46], [-70, 42], [-75, 35], [-81, 31], [-80, 25],
    [-83, 29], [-90, 29], [-97, 26], [-96, 19], [-88, 21], [-87, 16], [-83, 14],
    [-83, 9], [-78, 8], [-80, 9], [-86, 11], [-93, 15], [-105, 19], [-110, 24],
    [-114, 31], [-117, 32], [-124, 41], [-124, 49], [-135, 57], [-152, 60], [-164, 59], [-168, 65]
  ],
  // Greenland
  [[-55, 60], [-43, 60], [-32, 68], [-18, 76], [-26, 82], [-50, 82], [-68, 76], [-56, 68]],
  // South America
  [
    [-79, 9], [-72, 12], [-62, 10], [-51, 2], [-35, -6], [-38, -13], [-41, -22],
    [-48, -28], [-53, -34], [-62, -41], [-66, -50], [-69, -55], [-74, -52],
    [-73, -42], [-71, -30], [-70, -18], [-77, -12], [-81, -5], [-79, 2]
  ],
  // Europe (mainland & Scandinavia)
  [
    [-9, 37], [-9, 43], [-2, 43], [-5, 48], [2, 51], [8, 54], [10, 57], [5, 60],
    [12, 66], [24, 71], [32, 70], [42, 67], [58, 69], [60, 58], [45, 48],
    [39, 45], [29, 41], [24, 38], [22, 37], [18, 40], [15, 38], [12, 42],
    [9, 44], [5, 43], [0, 39], [-6, 36]
  ],
  // Great Britain & Ireland
  [[-10, 52], [-6, 55], [-5, 58], [-1, 58], [2, 53], [-5, 50]],
  // Africa
  [
    [-17, 15], [-16, 21], [-13, 28], [-6, 36], [10, 37], [12, 33], [24, 32],
    [33, 31], [39, 21], [43, 12], [51, 12], [47, 3], [41, -3], [40, -11],
    [35, -24], [28, -33], [19, -35], [15, -26], [12, -16], [12, -5],
    [9, 4], [2, 6], [-8, 5], [-15, 11]
  ],
  // Madagascar
  [[44, -25], [47, -25], [50, -16], [49, -12], [45, -16]],
  // Asia (Middle East, India, Southeast Asia, East Asia, Siberia)
  [
    [27, 41], [36, 37], [35, 30], [43, 13], [59, 22], [56, 26], [49, 30],
    [54, 27], [62, 25], [68, 23], [73, 18], [77, 8], [80, 13], [87, 22],
    [92, 21], [97, 16], [100, 12], [104, 2], [104, 10], [109, 13], [108, 21],
    [116, 23], [121, 30], [120, 36], [124, 39], [129, 35], [131, 42], [141, 51],
    [140, 56], [152, 60], [163, 60], [176, 66], [168, 70], [135, 72], [104, 76],
    [82, 73], [65, 70], [58, 58], [45, 48], [39, 42]
  ],
  // Japan Archipelago
  [[130, 31], [136, 34], [141, 38], [145, 44], [140, 45], [136, 37], [130, 34]],
  // Maritime Southeast Asia (Sumatra / Java / Borneo / Philippines rough shelf)
  [[95, 5], [105, -6], [116, -8], [119, 0], [118, 6], [110, 2], [103, 1]],
  [[120, 12], [126, 7], [126, 15], [121, 18]],
  // Australia & Tasmania
  [
    [114, -22], [122, -17], [131, -12], [136, -12], [137, -15], [142, -11],
    [146, -18], [153, -26], [151, -34], [147, -38], [145, -43], [140, -38],
    [135, -35], [129, -32], [121, -34], [115, -34], [114, -27]
  ],
  // New Zealand
  [[167, -46], [173, -43], [178, -37], [174, -35], [170, -42]]
];

function pointInPolygon(lon, lat, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > lat !== yj > lat &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isContinentCoordinate(lon, lat) {
  for (let i = 0; i < WORLD_LAND_POLYGONS.length; i += 1) {
    if (pointInPolygon(lon, lat, WORLD_LAND_POLYGONS[i])) return true;
  }
  return false;
}

/**
 * Generates evenly distributed Fibonacci sphere coordinates filtered strictly
 * to continental landmasses so oceans stay transparent.
 */
function buildContinentalParticles(radius = 2.05, totalSamples = 21000) {
  const positions = [];
  const phases = [];
  const sizes = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < totalSamples; i += 1) {
    const y = 1 - (i / (totalSamples - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;

    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;

    const lat = Math.asin(y) * (180 / Math.PI);
    const lon = Math.atan2(z, x) * (180 / Math.PI);

    if (!isContinentCoordinate(lon, lat)) continue;

    // Slight organic jitter while keeping crisp coastline silhouette
    const jx = x * radius + (Math.sin(i * 12.9898) * 0.012);
    const jy = y * radius + (Math.cos(i * 78.233) * 0.012);
    const jz = z * radius + (Math.sin(i * 39.425) * 0.012);

    positions.push(jx, jy, jz);
    phases.push((i % 360) * 0.01745);
    sizes.push(1.0 + ((i * 7) % 10) * 0.14);
  }

  return {
    positions: new Float32Array(positions),
    phases: new Float32Array(phases),
    sizes: new Float32Array(sizes),
    count: phases.length
  };
}

/**
 * Resolves the live theme color from CSS variables (--globe-particle-color or --primary-color)
 */
function resolveThemeGlobeColor(fallback = "#38bdf8") {
  const rootStyle = getComputedStyle(document.documentElement);
  const bodyStyle = getComputedStyle(document.body);
  const candidate =
    rootStyle.getPropertyValue("--globe-particle-color").trim() ||
    bodyStyle.getPropertyValue("--globe-particle-color").trim() ||
    rootStyle.getPropertyValue("--primary-color").trim() ||
    rootStyle.getPropertyValue("--cyan").trim() ||
    fallback;

  const col = new THREE.Color();
  try {
    col.set(candidate || fallback);
  } catch {
    col.set(fallback);
  }
  return col;
}

export function AboutParticleGlobe() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      });
    } catch {
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      50
    );
    camera.position.set(0, 0.05, 5.7);

    // Continental Landmass Point Cloud
    const globeData = buildContinentalParticles(2.08, 22000);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(globeData.positions, 3));
    geometry.setAttribute("aPhase", new THREE.BufferAttribute(globeData.phases, 1));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(globeData.sizes, 1));

    const initialColor = resolveThemeGlobeColor("#38bdf8");
    const uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uColor: { value: initialColor }
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vFacing;
        varying float vShimmer;

        void main() {
          // Subtle organic drift around each continental point
          vec3 baseDir = normalize(position);
          float drift = sin(uTime * 1.15 + aPhase) * 0.014;
          vec3 displaced = position + baseDir * drift;

          vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
          vec3 viewNormal = normalize(normalMatrix * baseDir);

          // Front hemisphere facing score [-1 .. +1]
          vFacing = clamp(viewNormal.z, -1.0, 1.0);
          vShimmer = 0.78 + 0.22 * sin(uTime * 1.8 + aPhase * 2.0);

          float depthScale = 235.0 / max(-mvPosition.z, 0.5);
          gl_PointSize = clamp(aSize * depthScale * uPixelRatio * 0.058, 1.4, 7.5);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vFacing;
        varying float vShimmer;

        void main() {
          vec2 cxy = 2.0 * gl_PointCoord - 1.0;
          float distSq = dot(cxy, cxy);
          if (distSq > 1.0) discard;

          // Bright front hemisphere, softly faded limbs & backside silhouette
          float frontMask = smoothstep(-0.32, 0.85, vFacing);
          float edgeGlow = exp(-distSq * 3.1);
          float alpha = edgeGlow * mix(0.06, 0.92, frontMask) * vShimmer;

          vec3 col = mix(uColor * 0.65, uColor * 1.25 + vec3(0.14), frontMask);
          gl_FragColor = vec4(col, alpha);
        }
      `
    });

    const globeGroup = new THREE.Group();
    const globePoints = new THREE.Points(geometry, material);
    // Start facing Europe / Africa / Asia / Indian subcontinent
    globeGroup.rotation.y = -1.15;
    globeGroup.rotation.x = 0.22;
    globeGroup.add(globePoints);
    scene.add(globeGroup);

    // Theme MutationObserver reading --globe-particle-color / --primary-color dynamically
    const syncColor = () => {
      uniforms.uColor.value.copy(resolveThemeGlobeColor("#38bdf8"));
    };

    const observer = new MutationObserver(syncColor);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class", "style"]
    });
    if (document.body) {
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ["data-theme", "class", "style"]
      });
    }

    // Resize handling
    const handleResize = () => {
      const w = Math.max(container.clientWidth || window.innerWidth, 1);
      const h = Math.max(container.clientHeight || window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      uniforms.uPixelRatio.value = dpr;
    };
    handleResize();
    window.addEventListener("resize", handleResize);

    // Interactive Drag-to-Spin + Smooth Rotational Momentum (no zoom/pan)
    const AUTO_ROTATE_SPEED = prefersReducedMotion ? 0 : 0.0022;
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let velX = 0;
    let velY = AUTO_ROTATE_SPEED;

    const shouldIgnoreDragStart = (target) =>
      Boolean(target.closest("a, button, input, select, textarea, #about-division-slider, header, footer"));

    const onPointerDown = (e) => {
      if (shouldIgnoreDragStart(e.target)) return;
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;

      velY = dx * 0.0045;
      velX = dy * 0.0032;
      globeGroup.rotation.y += velY;
      globeGroup.rotation.x = Math.max(-0.95, Math.min(0.95, globeGroup.rotation.x + velX));
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onTouchStart = (e) => {
      if (!e.touches.length || shouldIgnoreDragStart(e.target)) return;
      isDragging = true;
      prevX = e.touches[0].clientX;
      prevY = e.touches[0].clientY;
    };

    const onTouchMove = (e) => {
      if (!isDragging || !e.touches.length) return;
      const dx = e.touches[0].clientX - prevX;
      const dy = e.touches[0].clientY - prevY;
      prevX = e.touches[0].clientX;
      prevY = e.touches[0].clientY;
      velY = dx * 0.0045;
      velX = dy * 0.0032;
      globeGroup.rotation.y += velY;
      globeGroup.rotation.x = Math.max(-0.95, Math.min(0.95, globeGroup.rotation.x + velX));
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onPointerUp, { passive: true });

    // Animation loop
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      uniforms.uTime.value = prefersReducedMotion ? 0 : clock.getElapsedTime();

      if (!isDragging) {
        // Inertia eases smoothly back to continuous Y auto-rotation
        velY += (AUTO_ROTATE_SPEED - velY) * 0.035;
        velX *= 0.93;
        globeGroup.rotation.y += velY;
        globeGroup.rotation.x = Math.max(-0.95, Math.min(0.95, globeGroup.rotation.x + velX));
      }

      window.__SVL_ABOUT_GLOBE__ = {
        particleCount: globeData.count,
        colorHex: `#${uniforms.uColor.value.getHexString()}`,
        rotationY: Number(globeGroup.rotation.y.toFixed(3))
      };

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onPointerUp);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="h-full w-full" aria-hidden="true" />;
}
