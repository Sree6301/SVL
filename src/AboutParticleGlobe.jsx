// Based on the AI Toolkit by NinA AI Agency (https://www.nina-ai.nl/en/toolkit/cinematic/deeltjesbol)
// and cobe WebGL World Map Globe (https://github.com/shuding/cobe)
import React, { useEffect, useRef, useSyncExternalStore } from "react";
import createGlobe from "cobe";

const AUTO_PHI_SPEED = 0.0026; // Continuous gentle horizontal spin (rad/frame)
const RESTING_THETA = 0.26; // Gentle downward viewing tilt (rad)
const DRAG_SENSITIVITY = 0.0055;
const THEME_CYAN_RGB = [0.125, 0.722, 0.941]; // #20B8F0
const THEME_ROYAL_RGB = [0.075, 0.38, 0.82]; // SVL royal blue base tint
const THEME_GLOW_RGB = [0.06, 0.34, 0.68];

// SVL Machines India HQ & global trade route corridors
const TRADE_MARKERS = [
  { location: [17.9104, 77.5199], size: 0.07, id: "bidar-hq" },
  { location: [18.5204, 73.8567], size: 0.055, id: "pune-hub" },
  { location: [25.2048, 55.2708], size: 0.045, id: "dubai-port" },
  { location: [1.3521, 103.8198], size: 0.045, id: "singapore-hub" },
  { location: [51.9244, 4.4777], size: 0.045, id: "rotterdam-port" },
  { location: [-29.8587, 31.0218], size: 0.045, id: "durban-port" }
];

const TRADE_ARCS = [
  { from: [17.9104, 77.5199], to: [25.2048, 55.2708], id: "arc-dubai" },
  { from: [17.9104, 77.5199], to: [1.3521, 103.8198], id: "arc-singapore" },
  { from: [18.5204, 73.8567], to: [51.9244, 4.4777], id: "arc-europe" },
  { from: [17.9104, 77.5199], to: [-29.8587, 31.0218], id: "arc-africa" }
];

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const subscribeReducedMotion = (cb) => {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getReducedMotion = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;
const getServerReducedMotion = () => false;

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

const FILM_GRAIN_SVG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='k'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23k)'/%3E%3C/svg%3E\")";

/**
 * Interactive 3D World Map Particle Globe for the About Us page background.
 * Renders real Natural Earth dotted continents + SVL trade corridors via cobe WebGL,
 * strictly locked to SVL's deep-navy / cyan theme palette with continuous rotation,
 * pointer/touch drag inertia, keyboard arrow control, and reduced-motion support.
 */
export function AboutParticleGlobe() {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion
  );

  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const stateRef = useRef({ reducedMotion });
  stateRef.current.reducedMotion = reducedMotion;

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return undefined;

    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let width = Math.max(1, canvas.clientWidth);
    let height = Math.max(1, canvas.clientHeight);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    // Start centered cleanly toward India / Asia / Europe / Africa
    let phi = 3.55;
    let theta = RESTING_THETA;
    let velPhi = stateRef.current.reducedMotion ? 0 : AUTO_PHI_SPEED;
    let velTheta = 0;

    let globe = null;
    try {
      globe = createGlobe(canvas, {
        devicePixelRatio: dpr,
        width: canvas.width,
        height: canvas.height,
        phi,
        theta,
        dark: 1,
        diffuse: 1.45,
        scale: 1.06,
        mapSamples: 18500,
        mapBrightness: 7.5,
        mapBaseBrightness: 0.04,
        baseColor: THEME_ROYAL_RGB,
        glowColor: THEME_GLOW_RGB,
        markerColor: THEME_CYAN_RGB,
        arcColor: THEME_CYAN_RGB,
        arcWidth: 0.55,
        arcHeight: 0.22,
        markers: TRADE_MARKERS,
        arcs: TRADE_ARCS,
        opacity: 0.92
      });
    } catch {
      return undefined;
    }

    const drag = { active: false, id: -1, x: 0, y: 0, t: 0 };
    let rafId = 0;
    let inView = true;

    const shouldIgnoreDrag = (target) =>
      Boolean(target.closest("a, button, input, select, textarea, #about-division-slider, header, footer"));

    const renderTick = () => {
      rafId = 0;
      if (!globe || document.hidden || !inView) return;

      const isCalm = stateRef.current.reducedMotion;
      if (!drag.active && !isCalm) {
        velPhi = AUTO_PHI_SPEED + (velPhi - AUTO_PHI_SPEED) * 0.95;
        velTheta *= 0.92;
        phi += velPhi;
        theta = clamp(theta + velTheta + (RESTING_THETA - theta) * 0.015, -0.85, 0.85);
      }

      globe.update({ phi, theta });

      window.__SVL_ABOUT_GLOBE__ = {
        mode: "cobe-world-map",
        themeColor: "#20b8f0",
        mapSamples: 18500,
        markersCount: TRADE_MARKERS.length,
        arcsCount: TRADE_ARCS.length,
        rotationPhi: Number(phi.toFixed(3)),
        rotationTheta: Number(theta.toFixed(3))
      };

      if (!isCalm || drag.active) {
        rafId = window.requestAnimationFrame(renderTick);
      }
    };

    const ensureLoop = () => {
      if (!rafId && inView && !document.hidden) {
        rafId = window.requestAnimationFrame(renderTick);
      }
    };

    const handleResize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      if (globe) {
        globe.update({
          devicePixelRatio: dpr,
          width: Math.round(width * dpr),
          height: Math.round(height * dpr)
        });
      }
    };

    const onPointerDown = (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (shouldIgnoreDrag(e.target)) return;
      drag.active = true;
      drag.id = e.pointerId;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.t = performance.now();
      velPhi = 0;
      velTheta = 0;
      ensureLoop();
    };

    const onPointerMove = (e) => {
      if (!drag.active || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      const dPhi = dx * DRAG_SENSITIVITY;
      const dTheta = dy * DRAG_SENSITIVITY;
      phi += dPhi;
      theta = clamp(theta + dTheta, -0.85, 0.85);
      velPhi = 0.65 * dPhi + 0.35 * velPhi;
      velTheta = 0.65 * dTheta + 0.35 * velTheta;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.t = performance.now();
      if (globe) globe.update({ phi, theta });
    };

    const onPointerUp = (e) => {
      if (!drag.active || e.pointerId !== drag.id) return;
      drag.active = false;
      drag.id = -1;
      if (stateRef.current.reducedMotion || performance.now() - drag.t > 90) {
        velPhi = 0;
        velTheta = 0;
      }
      velPhi = clamp(velPhi, -0.14, 0.14);
      velTheta = clamp(velTheta, -0.08, 0.08);
      ensureLoop();
    };

    const onKeyDown = (e) => {
      if (document.activeElement && document.activeElement.closest("input, textarea, #about-division-slider")) return;
      if (e.key === "ArrowRight") {
        velPhi = 0.045;
        ensureLoop();
      } else if (e.key === "ArrowLeft") {
        velPhi = -0.045;
        ensureLoop();
      } else if (e.key === "ArrowDown") {
        velTheta = 0.025;
        ensureLoop();
      } else if (e.key === "ArrowUp") {
        velTheta = -0.025;
        ensureLoop();
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        ensureLoop();
      }
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) ensureLoop();
        else {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: "80px" }
    );
    io.observe(stage);

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onVisibility);

    ensureLoop();

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibility);
      if (globe) globe.destroy();
    };
  }, []);

  return (
    <div
      ref={stageRef}
      tabIndex={0}
      role="img"
      aria-label="Interactive rotating 3D dotted world map globe displaying SVL Machines global machinery corridors"
      className="relative isolate flex h-full w-full items-center justify-center overflow-hidden bg-[#050F1E] select-none outline-none"
    >
      {/* Subtle deep-navy ambient wash behind world globe */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(110% 85% at 50% 0%, #0C2342 0%, #071426 48%, #050F1E 100%)" }}
      />
      {/* World-map dotted WebGL square stage sized cleanly to viewport */}
      <div className="relative h-[min(92vw,92vh)] w-[min(92vw,92vh)] max-h-[820px] max-w-[820px] pointer-events-none">
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
      {/* Architectural edge vignette + subtle grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 56%, rgba(3,8,18,0.62) 100%)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04] mix-blend-overlay"
        style={{ backgroundImage: FILM_GRAIN_SVG }}
      />
    </div>
  );
}
