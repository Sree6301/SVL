import React, { useCallback, useEffect, useRef, useState } from "react";

const BG_VIDEOS = [
  "assets/bg-videos/construction-machinery.mp4",
  "assets/bg-videos/industrial-machinery.mp4",
  "assets/bg-videos/food-processing-machinery.mp4",
  "assets/bg-videos/printing-machinery.mp4",
  "assets/bg-videos/medical-equipment.mp4"
];

const CROSSFADE_SEC = 1.1;
const CROSSFADE_MS = CROSSFADE_SEC * 1000;

export function ScrollBackgroundStage() {
  const [activeSlot, setActiveSlot] = useState(0);
  const [slotIndices, setSlotIndices] = useState([0, -1]);

  const videoRefs = [useRef(null), useRef(null)];
  const activeSlotRef = useRef(0);
  const activeVideoIdxRef = useRef(0);
  const isCrossfadingRef = useRef(false);
  const standbyPreloadedRef = useRef(false);
  const cleanupTimerRef = useRef(null);

  useEffect(() => {
    window.__SVL_BG_VIDEO__ = {
      activeSlot,
      activeIndex: slotIndices[activeSlot],
      src: BG_VIDEOS[slotIndices[activeSlot]] || "",
      total: BG_VIDEOS.length
    };
  }, [activeSlot, slotIndices]);

  // Ensure silent playback without audio tracks and preload standby once clip 0 starts playing
  const forceSilent = (videoEl) => {
    if (!videoEl) return;
    videoEl.muted = true;
    videoEl.defaultMuted = true;
    videoEl.volume = 0;
  };

  const ensureStandbyPreloaded = useCallback(() => {
    if (standbyPreloadedRef.current) return;
    standbyPreloadedRef.current = true;
    const nextIdx = (activeVideoIdxRef.current + 1) % BG_VIDEOS.length;
    setSlotIndices((prev) => [prev[0], nextIdx]);
  }, []);

  const advanceToNextVideo = useCallback(() => {
    if (isCrossfadingRef.current) return;

    const curSlot = activeSlotRef.current;
    const nextSlot = curSlot === 0 ? 1 : 0;
    const curEl = videoRefs[curSlot].current;
    const nextEl = videoRefs[nextSlot].current;
    const nextIdx = (activeVideoIdxRef.current + 1) % BG_VIDEOS.length;

    if (!nextEl) return;

    isCrossfadingRef.current = true;
    forceSilent(nextEl);

    try {
      nextEl.currentTime = 0;
    } catch {
      // Ignore if seek before metadata
    }

    const playPromise = nextEl.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {});
    }

    activeSlotRef.current = nextSlot;
    activeVideoIdxRef.current = nextIdx;
    setActiveSlot(nextSlot);

    if (cleanupTimerRef.current) {
      window.clearTimeout(cleanupTimerRef.current);
    }

    cleanupTimerRef.current = window.setTimeout(() => {
      if (curEl) {
        curEl.pause();
        try {
          curEl.currentTime = 0;
        } catch {
          // Ignore seek errors while swapping src
        }
      }
      const upcomingIdx = (nextIdx + 1) % BG_VIDEOS.length;
      setSlotIndices((prev) => {
        const updated = [...prev];
        updated[curSlot] = upcomingIdx;
        return updated;
      });
      isCrossfadingRef.current = false;
    }, CROSSFADE_MS + 120);
  }, []);

  // Kick off initial muted video immediately on mount & guard against stalled timers
  useEffect(() => {
    const v0 = videoRefs[0].current;
    forceSilent(v0);
    if (v0) {
      const p = v0.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    }

    const fallbackPreload = window.setTimeout(ensureStandbyPreloaded, 350);

    const monitorId = window.setInterval(() => {
      if (isCrossfadingRef.current) return;
      const curSlot = activeSlotRef.current;
      const curEl = videoRefs[curSlot].current;
      if (!curEl) return;

      forceSilent(curEl);
      const { duration, currentTime, ended, paused } = curEl;

      if (paused && !ended && document.visibilityState === "visible") {
        const p = curEl.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }

      if (ended || (Number.isFinite(duration) && duration > CROSSFADE_SEC + 0.8 && duration - currentTime <= CROSSFADE_SEC)) {
        advanceToNextVideo();
      }
    }, 250);

    return () => {
      window.clearTimeout(fallbackPreload);
      window.clearInterval(monitorId);
      if (cleanupTimerRef.current) window.clearTimeout(cleanupTimerRef.current);
    };
  }, [advanceToNextVideo, ensureStandbyPreloaded]);

  const handleTimeUpdate = (slotIdx) => {
    if (slotIdx !== activeSlotRef.current || isCrossfadingRef.current) return;
    const el = videoRefs[slotIdx].current;
    if (!el) return;
    if (el.currentTime > 0.2) {
      ensureStandbyPreloaded();
    }
    const { duration, currentTime } = el;
    if (Number.isFinite(duration) && duration > CROSSFADE_SEC + 0.8 && duration - currentTime <= CROSSFADE_SEC) {
      advanceToNextVideo();
    }
  };

  const handleEnded = (slotIdx) => {
    if (slotIdx === activeSlotRef.current) {
      advanceToNextVideo();
    }
  };

  const handleError = (slotIdx) => {
    if (slotIdx === activeSlotRef.current) {
      isCrossfadingRef.current = false;
      advanceToNextVideo();
    }
  };

  return (
    <div className="svl-bg-video-stage" aria-hidden="true">
      {[0, 1].map((slotIdx) => {
        const vidIndex = slotIndices[slotIdx];
        const src = vidIndex >= 0 ? BG_VIDEOS[vidIndex] : undefined;
        const isActive = activeSlot === slotIdx;

        return (
          <video
            key={slotIdx}
            ref={videoRefs[slotIdx]}
            className={`svl-bg-video ${isActive ? "is-active" : ""}`}
            src={src}
            autoPlay={slotIdx === 0}
            muted
            playsInline
            preload={src ? "auto" : "none"}
            controls={false}
            disablePictureInPicture
            onPlaying={slotIdx === 0 ? ensureStandbyPreloaded : undefined}
            onTimeUpdate={() => handleTimeUpdate(slotIdx)}
            onEnded={() => handleEnded(slotIdx)}
            onError={() => handleError(slotIdx)}
          />
        );
      })}
      <div className="svl-bg-scrim" />
    </div>
  );
}
