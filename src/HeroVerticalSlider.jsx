import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CATEGORIES, buildCategoryUrl, buildProductUrl } from "../js/slv-catalog.js";

const SLIDE_PALETTES = [
  { word: "HARVEST", bg: "#0D0D0F", accent: "#38BDF8", isLight: false },
  { word: "EARTH", bg: "#C84B31", accent: "#FBBF24", isLight: false },
  { word: "COBALT", bg: "#1428A0", accent: "#60A5FA", isLight: false },
  { word: "FORM", bg: "#F2EFE9", accent: "#B45309", isLight: true },
  { word: "PRESS", bg: "#2D4221", accent: "#A3E635", isLight: false },
  { word: "STERILE", bg: "#0F4C5C", accent: "#2DD4BF", isLight: false },
  { word: "SHRED", bg: "#1B3B2B", accent: "#4ADE80", isLight: false },
  { word: "HAULAGE", bg: "#4A1D1F", accent: "#FB923C", isLight: false },
  { word: "TORQUE", bg: "#1E1B4B", accent: "#A78BFA", isLight: false },
  { word: "DRIVE", bg: "#18181B", accent: "#60A5FA", isLight: false }
];

const HERO_SLIDES = CATEGORIES.map((cat, idx) => {
  const palette = SLIDE_PALETTES[idx % SLIDE_PALETTES.length];
  return {
    ...palette,
    cat,
    models: cat.models || [],
    code: cat.code,
    title: cat.title
  };
});

function getCircularOffset(index, activeIndex, total) {
  let diff = (index - activeIndex) % total;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

function KineticSplitTitle({ text, slideKey, textColor }) {
  const chars = Array.from(text);

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.div
        key={slideKey}
        className="hero-kinetic-title flex flex-wrap items-baseline text-[15px] sm:text-[17px] font-bold tracking-tight leading-snug"
        style={{ color: textColor }}
        aria-label={text}
      >
        {chars.map((ch, idx) => (
          <span
            key={`${slideKey}-${idx}`}
            className="hero-split-mask inline-block overflow-hidden align-bottom"
          >
            <motion.span
              className="hero-split-char inline-block will-change-transform"
              initial={{ y: "100%", opacity: 0 }}
              animate={{
                y: "0%",
                opacity: 1,
                transition: {
                  duration: 0.34,
                  delay: Math.min(idx * 0.025, 0.55),
                  ease: [0.22, 1, 0.36, 1]
                }
              }}
              exit={{
                y: "-100%",
                opacity: 0,
                transition: {
                  duration: 0.24,
                  delay: Math.min(idx * 0.015, 0.28),
                  ease: [0.22, 1, 0.36, 1]
                }
              }}
            >
              {ch === " " ? "\u00A0" : ch}
            </motion.span>
          </span>
        ))}
      </motion.div>
    </AnimatePresence>
  );
}

export function HeroVerticalSlider() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [prodIndices, setProdIndices] = useState(() => HERO_SLIDES.map(() => 0));
  const [autoTick, setAutoTick] = useState(0);

  const stageRef = useRef(null);
  const wheelLockRef = useRef(0);
  const boundaryGraceRef = useRef(0);
  const touchStartYRef = useRef(null);

  const total = HERO_SLIDES.length;
  const activeSlide = HERO_SLIDES[activeIdx];
  const models = activeSlide.models;
  const activeProdIdx = prodIndices[activeIdx] || 0;
  const activeModel = models[activeProdIdx] || models[0];
  const prodUrl = buildProductUrl(activeSlide.cat.slug, activeModel?.id || "");
  const catUrl = buildCategoryUrl(activeSlide.cat.slug);

  const fgPrimary = activeSlide.isLight ? "#0D0D0F" : "#F8FAFC";
  const fgMuted = activeSlide.isLight ? "rgba(13, 13, 15, 0.65)" : "rgba(248, 250, 252, 0.68)";
  const hudBtnBorder = activeSlide.isLight ? "rgba(13, 13, 15, 0.28)" : "rgba(255, 255, 255, 0.26)";
  const hudBtnBg = activeSlide.isLight ? "rgba(13, 13, 15, 0.08)" : "rgba(255, 255, 255, 0.1)";

  // Sync live theme accent CSS custom property so the background Particle Globe matches active theme/slide
  useEffect(() => {
    document.documentElement.style.setProperty("--globe-particle-color", activeSlide.accent);
  }, [activeSlide]);

  const goStep = useCallback(
    (delta) => {
      setActiveIdx((prev) => (prev + delta + total) % total);
      setAutoTick((t) => t + 1);
    },
    [total]
  );

  const shiftProductInSlide = useCallback(
    (delta, e) => {
      if (e) e.stopPropagation();
      if (!models.length) return;
      setProdIndices((prev) =>
        prev.map((val, idx) => (idx === activeIdx ? (val + delta + models.length) % models.length : val))
      );
      setAutoTick((t) => t + 1);
    },
    [activeIdx, models.length]
  );

  // Auto-scroll down every 5 seconds (resets cleanly after manual interactions)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!document.hidden) {
        setActiveIdx((prev) => (prev + 1) % total);
      } else {
        setAutoTick((t) => t + 1);
      }
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [activeIdx, autoTick, total]);

  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;

  // When cursor is inside #hero-slider-stage:
  // - scrolling only advances/retreats banners (01..10) & blocks page/Lenis scroll
  // - once banner 10 / 10 is completed, downward scroll continues scrolling the page
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;

    const onWheel = (e) => {
      const now = performance.now();
      const cur = activeIdxRef.current;
      const movingDown = e.deltaY >= 0;
      const atEndDown = movingDown && cur >= total - 1;
      const atStartUp = !movingDown && cur <= 0;

      if (atEndDown || atStartUp) {
        if (now < boundaryGraceRef.current) {
          e.preventDefault();
          e.stopPropagation();
        }
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      if (Math.abs(e.deltaY) < 10) return;
      if (now - wheelLockRef.current < 320) return;
      wheelLockRef.current = now;

      const nextIdx = cur + (movingDown ? 1 : -1);
      if (nextIdx >= total - 1 || nextIdx <= 0) {
        boundaryGraceRef.current = now + 450;
      }
      setActiveIdx(nextIdx);
      setAutoTick((t) => t + 1);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [total]);

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      goStep(1);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      goStep(-1);
    }
  };

  const handlePointerDown = (e) => {
    if (e.target.closest("a, button")) return;
    touchStartYRef.current = e.clientY;
  };

  const handlePointerUp = (e) => {
    if (touchStartYRef.current === null) return;
    const dy = e.clientY - touchStartYRef.current;
    touchStartYRef.current = null;
    if (Math.abs(dy) >= 36) {
      goStep(dy < 0 ? 1 : -1);
    }
  };

  return (
    <div
      ref={stageRef}
      id="hero-slider-stage"
      tabIndex={0}
      role="region"
      aria-label="Interactive Vertical Machinery Stack Slider"
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="hero-slider-stage relative h-full w-full overflow-hidden rounded-[24px] border shadow-[0_32px_80px_rgba(2,8,20,0.68)] outline-none select-none cursor-grab active:cursor-grabbing"
      style={{
        backgroundColor: activeSlide.bg,
        borderColor: activeSlide.isLight ? "rgba(13, 13, 15, 0.16)" : "rgba(255, 255, 255, 0.16)",
        minHeight: "clamp(480px, 64vh, 560px)"
      }}
    >
      {/* Blurred Ambient Echo Layer behind Stage */}
      <AnimatePresence mode="sync">
        <motion.div
          key={`ambient-${activeSlide.cat.slug}-${activeModel?.id}`}
          initial={{ opacity: 0, scale: 1.18 }}
          animate={{ opacity: activeSlide.isLight ? 0.14 : 0.26, scale: 1.26 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
          aria-hidden="true"
        >
          <img
            src={activeModel?.mainImage || activeSlide.cat.fallbackHeroImage}
            alt=""
            className="h-full w-full object-cover blur-[42px] saturate-150"
          />
          <div
            className="absolute inset-0"
            style={{
              background: activeSlide.isLight
                ? "radial-gradient(circle at 25% 50%, rgba(242,239,233,0.84) 0%, rgba(242,239,233,0.45) 100%)"
                : "linear-gradient(115deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.12) 60%, rgba(0,0,0,0.48) 100%)"
            }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Main Stage Grid: Left Vertical Word Drum + Bottom HUD | Right Product Card */}
      <div className="relative z-10 flex h-full min-h-[inherit] flex-col justify-between p-5 sm:p-7">
        {/* Top Minimalist HUD Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: activeSlide.accent }}
            />
            <span
              className="font-mono text-[11px] font-bold tracking-[0.14em] uppercase"
              style={{ color: fgMuted }}
            >
              DIVISION {activeSlide.code} / {String(total).padStart(2, "0")}
            </span>
          </div>
          <span
            className="font-mono text-[10px] font-bold tracking-[0.14em] uppercase hidden sm:inline-block"
            style={{ color: fgMuted }}
          >
            WHEEL &bull; DRAG &bull; KEYS
          </span>
        </div>

        {/* Center Interactive Area: Vertical Depth-of-Field Word Drum & Sharp Product Card */}
        <div className="relative my-3 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_270px] items-center gap-4">
          {/* Vertical 3D Cylindrical Drum */}
          <div
            className="relative h-[220px] sm:h-[260px] flex items-center"
            style={{ perspective: "1000px" }}
          >
            {HERO_SLIDES.map((slide, idx) => {
              const offset = getCircularOffset(idx, activeIdx, total);
              const absOffset = Math.abs(offset);
              const isVisible = absOffset <= 2;

              const scaleVal = offset === 0 ? 1 : absOffset === 1 ? 0.82 : 0.66;
              const opacityVal = offset === 0 ? 1 : absOffset === 1 ? 0.35 : absOffset === 2 ? 0.14 : 0;
              const blurVal = offset === 0 ? 0 : absOffset === 1 ? 6 : 14;

              return (
                <motion.button
                  key={slide.cat.slug}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`Select division ${slide.code}: ${slide.title}`}
                  aria-current={offset === 0 ? "true" : undefined}
                  initial={false}
                  animate={{
                    y: offset * 70,
                    z: -absOffset * 95,
                    rotateX: offset * -16,
                    scale: scaleVal,
                    opacity: opacityVal,
                    filter: `blur(${blurVal}px)`
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 220,
                    damping: 28
                  }}
                  className="hero-drum-word absolute left-0 origin-left text-left bg-transparent border-0 p-0 cursor-pointer focus-visible:outline-none"
                  style={{
                    fontSize: "clamp(2.45rem, 4.5vw, 4.15rem)",
                    color: fgPrimary,
                    zIndex: offset === 0 ? 4 : 3 - absOffset,
                    pointerEvents: isVisible ? "auto" : "none"
                  }}
                >
                  {slide.word}
                </motion.button>
              );
            })}
          </div>

          {/* Right Foreground Crisp Service Product Card */}
          <div className="relative z-20 mx-auto w-full max-w-[270px] rounded-[20px] bg-white border border-black/10 shadow-[0_24px_56px_rgba(0,0,0,0.45)] overflow-hidden">
            <div className="relative aspect-square bg-white p-3.5 flex items-center justify-center overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.a
                  key={`${activeSlide.cat.slug}-${activeModel?.id}`}
                  href={prodUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-full w-full items-center justify-center"
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 1.04, y: -12 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  title={`Open ${activeModel?.name} in new tab`}
                >
                  <img
                    src={activeModel?.mainImage || activeSlide.cat.fallbackHeroImage}
                    alt={activeModel?.name || activeSlide.title}
                    className="h-full w-full object-contain"
                  />
                </motion.a>
              </AnimatePresence>

              {/* Inner Product Cycle Arrows */}
              <button
                type="button"
                onClick={(e) => shiftProductInSlide(-1, e)}
                aria-label={`Previous product in ${activeSlide.title}`}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border border-slate-900/15 bg-white/90 text-slate-900 text-[11px] shadow-sm transition hover:bg-slate-900 hover:text-white cursor-pointer"
              >
                <i className="fas fa-chevron-left" />
              </button>
              <button
                type="button"
                onClick={(e) => shiftProductInSlide(1, e)}
                aria-label={`Next product in ${activeSlide.title}`}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border border-slate-900/15 bg-white/90 text-slate-900 text-[11px] shadow-sm transition hover:bg-slate-900 hover:text-white cursor-pointer"
              >
                <i className="fas fa-chevron-right" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2.5 bg-[#061325] px-3.5 py-3 text-white border-t border-white/10">
              <div className="min-w-0">
                <div className="font-mono text-[10px] font-bold tracking-wider text-amber-400 uppercase truncate">
                  {String(activeProdIdx + 1).padStart(2, "0")} / {String(models.length).padStart(2, "0")} &bull; {activeModel?.price || "Price on Request"}
                </div>
                <a
                  href={prodUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate text-[13px] font-bold text-white hover:underline"
                >
                  {activeModel?.name}
                </a>
              </div>
              <a
                href={prodUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#1D4ED8]"
              >
                <span>Open</span>
                <i className="fas fa-arrow-up-right-from-square text-[10px]" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom HUD: Circular Down/Up Controls + 01/10 Counter + Kinetic Split-Character Title */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2 border-t"
          style={{ borderColor: activeSlide.isLight ? "rgba(13,13,15,0.12)" : "rgba(255,255,255,0.14)" }}
        >
          <div className="min-w-0 flex-1">
            <KineticSplitTitle
              text={activeSlide.title}
              slideKey={activeSlide.cat.slug}
              textColor={fgPrimary}
            />
            <div className="mt-1 flex items-center gap-3">
              <a
                href={catUrl}
                className="font-mono text-[11px] font-bold tracking-wider uppercase underline-offset-4 hover:underline"
                style={{ color: activeSlide.accent }}
              >
                Browse All {models.length} Models &rarr;
              </a>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              id="hero-slider-down"
              onClick={() => goStep(1)}
              aria-label="Next service division slide"
              className="flex h-10 w-10 items-center justify-center rounded-full border transition hover:scale-105 active:scale-95 cursor-pointer"
              style={{
                borderColor: hudBtnBorder,
                backgroundColor: hudBtnBg,
                color: fgPrimary
              }}
            >
              <i className="fas fa-arrow-down text-xs" />
            </button>
            <button
              type="button"
              id="hero-slider-up"
              onClick={() => goStep(-1)}
              aria-label="Previous service division slide"
              className="flex h-10 w-10 items-center justify-center rounded-full border transition hover:scale-105 active:scale-95 cursor-pointer"
              style={{
                borderColor: hudBtnBorder,
                backgroundColor: hudBtnBg,
                color: fgPrimary
              }}
            >
              <i className="fas fa-arrow-up text-xs" />
            </button>
            <span
              id="hero-slider-counter"
              className="ml-1 font-mono text-[13px] font-bold tabular-nums"
              style={{ color: fgPrimary }}
            >
              {String(activeIdx + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
