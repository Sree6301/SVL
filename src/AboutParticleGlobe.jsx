// Based on the AI Toolkit by NinA AI Agency, https://www.nina-ai.nl/en/toolkit/cinematic/deeltjesbol
import React, { useEffect, useRef, useSyncExternalStore } from "react";

const AANTAL = 900; // Fibonacci sphere light points
const STRAAL_MUIS = 80; // Cursor repulsion radius in CSS px
const AUTO = 0.18; // Resting Y-axis auto-rotation speed (rad/s)
const KANTEL = 0.38; // Resting downward camera tilt angle (rad)
const GEVOEL = 0.006; // Drag sensitivity (rad/px)
const DIEPTE = 3.6; // Perspective camera distance in globe radii
const BAAN = 1.5; // Orbiting satellite ring radius in globe radii
const LAGEN = 12; // Depth brightness buckets (back to front)
const TAU = Math.PI * 2;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const subscribeReducedMotion = (cb) => {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getReducedMotion = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;
const getServerReducedMotion = () => false;

const clamp = (x, min, max) => Math.min(max, Math.max(min, x));

// Constant SVL site theme depth ramp: deep SVL blue (back) -> bright cyan-white (front)
const LAYER_COLOR = Array.from({ length: LAGEN }, (_, i) => {
  const t = i / (LAGEN - 1);
  const r = Math.round(14 + (228 - 14) * t);
  const g = Math.round(78 + (246 - 78) * t);
  const b = Math.round(176 + (255 - 176) * t);
  return `rgb(${r}, ${g}, ${b})`;
});

const LAYER_ALPHA = Array.from({ length: LAGEN }, (_, i) => 0.12 + 0.88 * Math.pow(i / (LAGEN - 1), 1.6));

// Precompute 900 evenly distributed Fibonacci sphere coordinates
const SPHERE_POINTS = (() => {
  const p = new Float32Array(AANTAL * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < AANTAL; i += 1) {
    const y = 1 - (i / (AANTAL - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const h = i * golden;
    p[i * 3] = Math.cos(h) * r;
    p[i * 3 + 1] = y;
    p[i * 3 + 2] = Math.sin(h) * r;
  }
  return p;
})();

const FILM_GRAIN_SVG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='k'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23k)'/%3E%3C/svg%3E\")";

/**
 * Interactive Particle Globe background for About Us (profile.html).
 * Locked to constant SVL Cyan / Royal-Blue theme palette with auto-rotation,
 * pointer inertia dragging, keyboard arrow control, and cursor spring repulsion.
 */
export function AboutParticleGlobe() {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion
  );

  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const glowRef = useRef(null);
  const stateRef = useRef({ reducedMotion });
  const wakeRef = useRef(() => {});

  useEffect(() => {
    stateRef.current.reducedMotion = reducedMotion;
    wakeRef.current();
  }, [reducedMotion]);

  useEffect(() => {
    const el = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    const st = stateRef.current;

    let w = 1;
    let h = 1;
    let dpr = 1;
    let cx = 0;
    let cy = 0;
    let R = 100;
    let ringGradient = "rgba(32, 184, 240, 0.34)";

    let draai = 0.6;
    let kantel = KANTEL;
    let vDraai = st.reducedMotion ? 0 : AUTO;
    let vKantel = 0;
    let baan = 0.8;

    const duw = new Float32Array(AANTAL);
    const duwV = new Float32Array(AANTAL);
    const sx = new Float32Array(AANTAL);
    const sy = new Float32Array(AANTAL);
    const sr = new Float32Array(AANTAL);
    const laag = new Uint8Array(AANTAL);

    const mouse = { x: 0, y: 0, active: false };
    const drag = { active: false, id: -1, x: 0, y: 0, t: 0 };

    const project = (x, y, z) => {
      const f = DIEPTE / (DIEPTE - z);
      return { x: cx + x * R * f, y: cy - y * R * f, f };
    };

    const orbitPoint = (angle) => {
      const x = Math.cos(angle) * BAAN;
      const z = Math.sin(angle) * BAAN;
      const cb = Math.cos(kantel);
      const sb = Math.sin(kantel);
      const y1 = -z * sb;
      const z1 = z * cb;
      const roll = -0.28;
      return {
        x: x * Math.cos(roll) - y1 * Math.sin(roll),
        y: x * Math.sin(roll) + y1 * Math.cos(roll),
        z: z1
      };
    };

    const drawOrbitAndSatellite = (front) => {
      ctx.lineWidth = 1;
      ctx.strokeStyle = front ? "rgba(32, 184, 240, 0.44)" : "rgba(7, 92, 203, 0.22)";
      ctx.beginPath();
      let drawing = false;
      for (let i = 0; i <= 128; i += 1) {
        const p = orbitPoint((i / 128) * TAU);
        if ((p.z >= 0) !== front) {
          drawing = false;
          continue;
        }
        const s = project(p.x, p.y, p.z);
        if (drawing) ctx.lineTo(s.x, s.y);
        else ctx.moveTo(s.x, s.y);
        drawing = true;
      }
      ctx.stroke();

      const sat = orbitPoint(baan);
      if ((sat.z >= 0) !== front) return;
      const s = project(sat.x, sat.y, sat.z);
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "rgb(32, 184, 240)";
      ctx.globalAlpha = front ? 0.42 : 0.16;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 9 * s.f, 0, TAU);
      ctx.fill();

      ctx.fillStyle = "rgb(228, 246, 255)";
      ctx.globalAlpha = front ? 1 : 0.4;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.4 * s.f, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    const renderFrame = (dt) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const rect = canvas.getBoundingClientRect();
      const mx = mouse.x - rect.left;
      const my = mouse.y - rect.top;
      const ca = Math.cos(draai);
      const sa = Math.sin(draai);
      const cb = Math.cos(kantel);
      const sb = Math.sin(kantel);
      const springActive = !st.reducedMotion;
      const pointScale = Math.max(0.8, R / 125);

      let unsettled = false;
      let pushedPoints = 0;

      for (let i = 0; i < AANTAL; i += 1) {
        const x = SPHERE_POINTS[i * 3];
        const y = SPHERE_POINTS[i * 3 + 1];
        const z = SPHERE_POINTS[i * 3 + 2];

        const x1 = x * ca + z * sa;
        const z1 = z * ca - x * sa;
        const y2 = y * cb - z1 * sb;
        const z2 = y * sb + z1 * cb;
        const f0 = DIEPTE / (DIEPTE - z2);
        const bx = cx + x1 * R * f0;
        const by = cy - y2 * R * f0;

        let targetPush = 0;
        if (mouse.active && z2 > -0.25) {
          const dx = bx - mx;
          const dy = by - my;
          const d2 = dx * dx + dy * dy;
          if (d2 < STRAAL_MUIS * STRAAL_MUIS) {
            const k = 1 - Math.sqrt(d2) / STRAAL_MUIS;
            targetPush = k * k * (3 - 2 * k) * Math.min(1, (z2 + 0.25) / 0.5);
          }
        }

        if (springActive) {
          duwV[i] += ((targetPush - duw[i]) * 170 - duwV[i] * 12) * dt;
          duw[i] += duwV[i] * dt;
          if (Math.abs(duw[i]) > 0.002 || Math.abs(duwV[i]) > 0.01) unsettled = true;
        } else {
          duw[i] = targetPush;
          duwV[i] = 0;
        }

        const p = duw[i];
        if (p > 0.03) pushedPoints += 1;

        const radScale = 1 + 0.14 * p;
        const f = DIEPTE / (DIEPTE - z2 * radScale);
        let px = cx + x1 * radScale * R * f;
        let py = cy - y2 * radScale * R * f;

        if (p > 0.001) {
          const dx = bx - mx;
          const dy = by - my;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          px += (dx / d) * p * 9;
          py += (dy / d) * p * 9;
        }

        const t = (z2 + 1) / 2;
        sx[i] = px;
        sy[i] = py;
        sr[i] = (0.48 + 1.28 * t) * f * pointScale;
        laag[i] = Math.min(LAGEN - 1, Math.floor(t * LAGEN));
      }

      // Back half of satellite orbit + outer cyan atmosphere ring
      drawOrbitAndSatellite(false);
      ctx.strokeStyle = ringGradient;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.16, 0, TAU);
      ctx.stroke();

      // Bucketed particle pass for 900 dots
      ctx.globalCompositeOperation = "lighter";
      for (let l = 0; l < LAGEN; l += 1) {
        ctx.globalAlpha = LAYER_ALPHA[l];
        ctx.fillStyle = LAYER_COLOR[l];
        ctx.beginPath();
        for (let i = 0; i < AANTAL; i += 1) {
          if (laag[i] !== l) continue;
          ctx.moveTo(sx[i] + sr[i], sy[i]);
          ctx.arc(sx[i], sy[i], sr[i], 0, TAU);
        }
        ctx.fill();
      }

      // Cyan aura & bright highlight core on cursor-excited points
      ctx.fillStyle = "rgb(32, 184, 240)";
      for (let i = 0; i < AANTAL; i += 1) {
        const p = duw[i];
        if (p <= 0.03) continue;
        ctx.globalAlpha = Math.min(1, p) * 0.36;
        ctx.beginPath();
        ctx.arc(sx[i], sy[i], sr[i] * 4.5, 0, TAU);
        ctx.fill();
      }

      ctx.fillStyle = "rgb(208, 244, 255)";
      for (let i = 0; i < AANTAL; i += 1) {
        const p = duw[i];
        if (p <= 0.03) continue;
        ctx.globalAlpha = Math.min(1, p);
        ctx.beginPath();
        ctx.arc(sx[i], sy[i], sr[i] * 1.25, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      drawOrbitAndSatellite(true);

      window.__SVL_ABOUT_GLOBE__ = {
        particleCount: AANTAL,
        themeColor: "#20b8f0",
        rotationY: Number(draai.toFixed(3)),
        pushedPoints
      };

      return unsettled;
    };

    const advance = (dt) => {
      if (drag.active || st.reducedMotion) return;
      vDraai = AUTO + (vDraai - AUTO) * Math.exp(-dt / 0.9);
      vKantel *= Math.exp(-dt / 0.45);
      draai += vDraai * dt;
      kantel += vKantel * dt;
      kantel = clamp(kantel + (KANTEL - kantel) * (1 - Math.exp(-dt / 2.4)), -1.2, 1.2);
      baan += dt * 0.55;
    };

    const resize = () => {
      w = Math.max(1, el.clientWidth);
      h = Math.max(1, el.clientHeight);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      cx = w / 2;
      cy = h * 0.46;
      R = Math.min(w * 0.3, h * 0.31);

      const g = ctx.createLinearGradient(0, cy - R * 1.16, 0, cy + R * 1.16);
      g.addColorStop(0, "rgba(32, 184, 240, 0.38)");
      g.addColorStop(0.5, "rgba(7, 92, 203, 0.12)");
      g.addColorStop(1, "rgba(32, 184, 240, 0.2)");
      ringGradient = g;

      const glowEl = glowRef.current;
      if (glowEl) {
        const size = R * 3.4;
        glowEl.style.width = `${size}px`;
        glowEl.style.height = `${size}px`;
        glowEl.style.left = `${cx - size / 2}px`;
        glowEl.style.top = `${cy - size / 2}px`;
      }
      renderFrame(0);
    };

    let raf = 0;
    let prevTime = 0;
    let inView = false;

    const tick = (now) => {
      raf = 0;
      const dt = Math.min(0.033, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      advance(dt);
      const unsettled = renderFrame(dt);
      if (inView && !document.hidden && (!st.reducedMotion || drag.active || unsettled)) {
        raf = window.requestAnimationFrame(tick);
      }
    };

    const start = () => {
      if (raf || !inView || document.hidden) return;
      prevTime = performance.now();
      raf = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      window.cancelAnimationFrame(raf);
      raf = 0;
    };

    wakeRef.current = () => {
      if (st.reducedMotion) {
        vDraai = 0;
        vKantel = 0;
        renderFrame(0);
      }
      start();
    };

    const shouldIgnoreDrag = (target) =>
      Boolean(target.closest("a, button, input, select, textarea, #about-division-slider, header, footer"));

    const onPointerDown = (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
      if (!shouldIgnoreDrag(e.target)) {
        drag.active = true;
        drag.id = e.pointerId;
        drag.x = e.clientX;
        drag.y = e.clientY;
        drag.t = performance.now();
        vDraai = 0;
        vKantel = 0;
      }
      start();
    };

    const onPointerMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
      if (drag.active && e.pointerId === drag.id) {
        const now = performance.now();
        const dDraai = (e.clientX - drag.x) * GEVOEL;
        const dKantel = (e.clientY - drag.y) * GEVOEL;
        const dt = Math.max(8, now - drag.t) / 1000;
        draai += dDraai;
        kantel = clamp(kantel + dKantel, -1.2, 1.2);
        vDraai = 0.7 * (dDraai / dt) + 0.3 * vDraai;
        vKantel = 0.7 * (dKantel / dt) + 0.3 * vKantel;
        drag.x = e.clientX;
        drag.y = e.clientY;
        drag.t = now;
      }
      start();
    };

    const onPointerUp = (e) => {
      if (drag.active && e.pointerId === drag.id) {
        drag.active = false;
        drag.id = -1;
        if (st.reducedMotion || performance.now() - drag.t > 90) {
          vDraai = 0;
          vKantel = 0;
        }
        vDraai = clamp(vDraai, -7, 7);
        vKantel = clamp(vKantel, -4, 4);
      }
      if (e.pointerType !== "mouse") mouse.active = false;
      start();
    };

    const onPointerLeave = () => {
      mouse.active = false;
      start();
    };

    const onKeyDown = (e) => {
      if (document.activeElement && document.activeElement.closest("input, textarea, #about-division-slider")) return;
      if (e.key === "ArrowRight") {
        vDraai = 1.6;
        start();
      } else if (e.key === "ArrowLeft") {
        vDraai = -1.6;
        start();
      } else if (e.key === "ArrowDown") {
        vKantel = 0.9;
        start();
      } else if (e.key === "ArrowUp") {
        vKantel = -0.9;
        start();
      }
    };

    const onVisibility = () => (document.hidden ? stop() : start());

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? false;
        if (inView) start();
        else stop();
      },
      { rootMargin: "80px" }
    );
    io.observe(el);

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      wakeRef.current = () => {};
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      tabIndex={0}
      role="img"
      aria-label="Interactive rotating particle globe in SVL cyan and deep blue theme with orbiting satellite indicator"
      className="relative isolate h-full w-full select-none overflow-hidden bg-[#050F1E] outline-none"
    >
      {/* Ambient Deep-Navy Top Radial Gradient matching SVL site theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(120% 85% at 50% 0%, #0B1F3A 0%, #071426 48%, #050F1E 100%)" }}
      />
      {/* Soft cyan/royal-blue glow behind the globe */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(32,184,240,0.28) 0%, rgba(7,92,203,0.12) 34%, rgba(5,15,30,0) 64%)"
        }}
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full"
      />
      {/* Subtle architectural vignette & film grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 56%, rgba(3,8,18,0.58) 100%)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.045] mix-blend-overlay"
        style={{ backgroundImage: FILM_GRAIN_SVG }}
      />
    </div>
  );
}
