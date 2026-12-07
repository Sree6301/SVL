import React, { useEffect, useRef } from "react";
import { useScroll, useSpring } from "framer-motion";
import * as THREE from "three";

const TOTAL_FRAMES = 238;
const FRAME_WIDTH = 1280;
const FRAME_HEIGHT = 720;

function getFrameUrl(index) {
  const num = String(Math.max(1, Math.min(TOTAL_FRAMES, index + 1))).padStart(3, "0");
  return `Main/ezgif-frame-${num}.jpg`;
}

function buildPriorityQueue() {
  const added = new Set([0]);
  const queue = [];

  // Tier 1: evenly spaced keyframes (stride 10) for immediate smooth scrubbing across whole page
  for (let i = 10; i < TOTAL_FRAMES; i += 10) {
    if (!added.has(i)) {
      added.add(i);
      queue.push(i);
    }
  }
  if (!added.has(TOTAL_FRAMES - 1)) {
    added.add(TOTAL_FRAMES - 1);
    queue.push(TOTAL_FRAMES - 1);
  }

  // Tier 2: mid-density (stride 3)
  for (let i = 3; i < TOTAL_FRAMES; i += 3) {
    if (!added.has(i)) {
      added.add(i);
      queue.push(i);
    }
  }

  // Tier 3: remaining in-between frames for full 238-frame precision
  for (let i = 1; i < TOTAL_FRAMES; i += 1) {
    if (!added.has(i)) {
      added.add(i);
      queue.push(i);
    }
  }

  return queue;
}

function resolveNearestFrame(frames, targetIdx) {
  if (frames[targetIdx]) return { index: targetIdx, image: frames[targetIdx] };
  for (let dist = 1; dist < TOTAL_FRAMES; dist += 1) {
    const left = targetIdx - dist;
    if (left >= 0 && frames[left]) return { index: left, image: frames[left] };
    const right = targetIdx + dist;
    if (right < TOTAL_FRAMES && frames[right]) return { index: right, image: frames[right] };
  }
  return null;
}

async function decodeFrame(index, priority = "auto") {
  const url = getFrameUrl(index);
  if (typeof createImageBitmap === "function") {
    const res = await fetch(url, { priority });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    return createImageBitmap(blob);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function createPlaceholderCanvas() {
  const c = document.createElement("canvas");
  c.width = 2;
  c.height = 2;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#050F1E";
    ctx.fillRect(0, 0, 2, 2);
  }
  return c;
}

function createWebGLRendererEngine(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance"
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x050f1e, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const placeholder = createPlaceholderCanvas();
  const makeTexture = () => {
    const tex = new THREE.Texture(placeholder);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.flipY = false;
    tex.needsUpdate = true;
    return tex;
  };

  const texA = makeTexture();
  const texB = makeTexture();

  const uniforms = {
    uTexA: { value: texA },
    uTexB: { value: texB },
    uBlend: { value: 0 },
    uResolution: { value: new THREE.Vector2(window.innerWidth || 1280, window.innerHeight || 720) },
    uTexSize: { value: new THREE.Vector2(FRAME_WIDTH, FRAME_HEIGHT) }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      varying float vScreenY;
      void main() {
        vScreenY = uv.y;
        vUv = vec2(uv.x, 1.0 - uv.y);
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      varying float vScreenY;
      uniform sampler2D uTexA;
      uniform sampler2D uTexB;
      uniform float uBlend;
      uniform vec2 uResolution;
      uniform vec2 uTexSize;

      vec2 coverUv(vec2 uv, vec2 res, vec2 texRes) {
        float screenAspect = res.x / max(res.y, 1.0);
        float texAspect = texRes.x / max(texRes.y, 1.0);
        vec2 scale = vec2(1.0);
        if (screenAspect > texAspect) {
          scale.y = texAspect / screenAspect;
        } else {
          scale.x = screenAspect / texAspect;
        }
        return (uv - 0.5) * scale + 0.5;
      }

      void main() {
        vec2 uv = coverUv(vUv, uResolution, uTexSize);
        vec3 colA = texture2D(uTexA, uv).rgb;
        vec3 colB = texture2D(uTexB, uv).rgb;
        vec3 color = mix(colA, colB, uBlend);

        // Keep rotating yellow excavators clear and vivid across the full canvas
        // while keeping dark contrast scrim stronger under left typography and edges
        vec3 deepNavy = vec3(0.018, 0.048, 0.095);
        float leftTextScrim = smoothstep(0.56, 0.06, vUv.x) * 0.28;
        float topEdgeScrim = smoothstep(0.45, 1.0, vScreenY) * 0.14;
        float tintStrength = clamp(0.32 + leftTextScrim + topEdgeScrim, 0.28, 0.64);

        vec3 graded = mix(color, deepNavy, tintStrength);
        gl_FragColor = vec4(graded, 1.0);
      }
    `
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  scene.add(quad);

  let currentA = -1;
  let currentB = -1;

  const resize = () => {
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    renderer.setSize(w, h, false);
    uniforms.uResolution.value.set(w, h);
  };

  resize();

  const renderFrame = (frames, exactFrame) => {
    const idxA = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.floor(exactFrame)));
    const idxB = Math.min(TOTAL_FRAMES - 1, idxA + 1);

    const resA = resolveNearestFrame(frames, idxA);
    if (!resA) return;
    const resB = resolveNearestFrame(frames, idxB) || resA;

    if (resA.index !== currentA) {
      texA.image = resA.image;
      texA.needsUpdate = true;
      currentA = resA.index;
    }

    if (resB.index !== currentB) {
      texB.image = resB.image;
      texB.needsUpdate = true;
      currentB = resB.index;
    }

    uniforms.uBlend.value =
      resA.index === idxA && resB.index === idxB && idxB !== idxA
        ? exactFrame - idxA
        : 0;

    renderer.render(scene, camera);
  };

  const dispose = () => {
    material.dispose();
    quad.geometry.dispose();
    texA.dispose();
    texB.dispose();
    renderer.dispose();
  };

  return { mode: "webgl", resize, renderFrame, dispose };
}

function create2DRendererEngine(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return null;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
  };

  resize();

  const renderFrame = (frames, exactFrame) => {
    const idxA = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.floor(exactFrame)));
    const resA = resolveNearestFrame(frames, idxA);
    if (!resA) return;

    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.max(cw / FRAME_WIDTH, ch / FRAME_HEIGHT);
    const dw = FRAME_WIDTH * scale;
    const dh = FRAME_HEIGHT * scale;
    const dx = (cw - dw) * 0.5;
    const dy = (ch - dh) * 0.5;

    ctx.globalAlpha = 1;
    ctx.drawImage(resA.image, dx, dy, dw, dh);
    ctx.fillStyle = "rgba(5, 15, 30, 0.42)";
    ctx.fillRect(0, 0, cw, ch);
  };

  return { mode: "canvas2d", resize, renderFrame, dispose: () => {} };
}

export function ScrollBackgroundStage() {
  const canvasRef = useRef(null);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 170,
    damping: 26,
    mass: 0.32,
    restDelta: 0.0004
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const engine = createWebGLRendererEngine(canvas) || create2DRendererEngine(canvas);
    if (!engine) return undefined;

    const frames = new Array(TOTAL_FRAMES).fill(null);
    let loadedCount = 0;
    let progressVal = scrollYProgress.get() || 0;
    let rafPending = false;
    let disposed = false;

    const scheduleRender = () => {
      if (disposed || rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(() => {
        rafPending = false;
        if (disposed) return;
        const exactFrame = Math.max(0, Math.min(1, progressVal)) * (TOTAL_FRAMES - 1);
        engine.renderFrame(frames, exactFrame);
        window.__SVL_SCROLL_BG__ = {
          mode: engine.mode,
          totalFrames: TOTAL_FRAMES,
          loadedFrames: loadedCount,
          progress: Number(progressVal.toFixed(4)),
          frameNumber: Math.round(exactFrame) + 1
        };
      });
    };

    const unsubSpring = smoothProgress.on("change", (latest) => {
      progressVal = latest;
      scheduleRender();
    });

    const handleResize = () => {
      engine.resize();
      scheduleRender();
    };
    window.addEventListener("resize", handleResize);

    const startProgressiveWorkers = () => {
      const queue = buildPriorityQueue();
      let cursor = 0;
      const workers = Array.from({ length: 3 }, async () => {
        while (!disposed && cursor < queue.length) {
          const nextIdx = queue[cursor];
          cursor += 1;
          try {
            const bmp = await decodeFrame(nextIdx, "low");
            if (disposed) {
              if (typeof bmp.close === "function") bmp.close();
              return;
            }
            frames[nextIdx] = bmp;
            loadedCount += 1;
            if (loadedCount <= 24 || loadedCount % 16 === 0 || loadedCount === TOTAL_FRAMES) {
              scheduleRender();
            }
          } catch {
            // Ignore interrupted fetch on unload
          }
        }
      });
      Promise.all(workers).catch(() => {});
    };

    // Tier 0: Fetch and render Frame 1 FIRST at high priority before background workers start
    decodeFrame(0, "high")
      .then((bmp) => {
        if (disposed) {
          if (typeof bmp.close === "function") bmp.close();
          return;
        }
        frames[0] = bmp;
        loadedCount += 1;
        scheduleRender();
        window.setTimeout(() => {
          if (!disposed) startProgressiveWorkers();
        }, 120);
      })
      .catch(() => {
        if (!disposed) startProgressiveWorkers();
      });

    return () => {
      disposed = true;
      unsubSpring();
      window.removeEventListener("resize", handleResize);
      engine.dispose();
      frames.forEach((bmp) => {
        if (bmp && typeof bmp.close === "function") bmp.close();
      });
    };
  }, [scrollYProgress, smoothProgress]);

  return (
    <canvas
      ref={canvasRef}
      id="scroll-sequence-canvas"
      className="h-full w-full block"
      aria-hidden="true"
    />
  );
}
