import React, { useEffect, useRef, useState } from "react";
import { CATEGORIES, buildCategoryUrl } from "../js/slv-catalog.js";
import { addSavedQuoteItem } from "../js/shared-shell.js";

const DIVISION_META = [
  { slug: "agricultural", title: "Agricultural & Farm Equipment", icon: "fas fa-tractor" },
  { slug: "construction", title: "Construction & Mining Equipment", icon: "fas fa-trowel-bricks" },
  { slug: "industrial", title: "Industrial & Manufacturing Equipment", icon: "fas fa-industry" },
  { slug: "food-processing", title: "Food Processing & Packaging Machinery", icon: "fas fa-gears" },
  { slug: "printing-machinery", title: "Printing Machinery & Equipment", icon: "fas fa-print" },
  { slug: "medical-cleaning", title: "Medical & Cleaning Equipment", icon: "fas fa-square-plus" },
  { slug: "recycling-waste", title: "Recycling & Waste Management Equipment", icon: "fas fa-recycle" },
  { slug: "commercial-vehicles", title: "Automobiles & Commercial Vehicles", icon: "fas fa-truck" },
  { slug: "power-tools", title: "Hardware, Power Tools & Equipments", icon: "fas fa-screwdriver-wrench" },
  { slug: "components-parts", title: "Components, Accessories & Spare Parts", icon: "fas fa-cogs" }
];

function wrapOffset(offset, halfWidth) {
  if (halfWidth <= 0) return 0;
  let next = offset % halfWidth;
  if (next < 0) next += halfWidth;
  return next;
}

function DivisionMarqueeRow({ cat, meta, isModalOpen, onSelectProduct }) {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const offsetRef = useRef(0);
  const isHoveredRef = useRef(false);
  const isVisibleRef = useRef(true);
  const dragStateRef = useRef({ active: false, startX: 0, startOffset: 0, moved: false });
  const manualPauseUntilRef = useRef(0);

  const models = cat.models || [];
  const items = models.length > 0 ? [...models, ...models] : [];

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;

    const io = new IntersectionObserver(
      (entries) => {
        isVisibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: "220px 0px" }
    );
    io.observe(viewport);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let lastTime = performance.now();

    const applyTransform = () => {
      const track = trackRef.current;
      if (!track) return;
      const halfWidth = track.scrollWidth / 2;
      offsetRef.current = wrapOffset(offsetRef.current, halfWidth);
      track.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
    };

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const paused =
        prefersReduced ||
        isModalOpen ||
        isHoveredRef.current ||
        dragStateRef.current.active ||
        !isVisibleRef.current ||
        now < manualPauseUntilRef.current;

      if (!paused && trackRef.current) {
        const speedPxPerSec = 42;
        offsetRef.current += speedPxPerSec * dt;
        applyTransform();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isModalOpen]);

  const shiftByDelta = (deltaPx) => {
    const track = trackRef.current;
    if (!track) return;
    const halfWidth = track.scrollWidth / 2;
    offsetRef.current = wrapOffset(offsetRef.current + deltaPx, halfWidth);
    track.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
    manualPauseUntilRef.current = performance.now() + 900;
  };

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;
    const onWheel = (e) => {
      const horizontalIntent = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
      if (!horizontalIntent) return;
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > 0 ? e.deltaX : e.deltaY;
      shiftByDelta(delta);
    };
    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", onWheel);
  }, []);

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startOffset: offsetRef.current,
      moved: false
    };
  };

  const handlePointerMove = (e) => {
    const st = dragStateRef.current;
    if (!st.active) return;
    const dx = e.clientX - st.startX;
    if (Math.abs(dx) > 6) {
      st.moved = true;
    }
    if (st.moved && trackRef.current) {
      const halfWidth = trackRef.current.scrollWidth / 2;
      offsetRef.current = wrapOffset(st.startOffset - dx, halfWidth);
      trackRef.current.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
    }
  };

  const handlePointerEnd = () => {
    if (dragStateRef.current.moved) {
      manualPauseUntilRef.current = performance.now() + 700;
    }
    dragStateRef.current.active = false;
  };

  const handleCardClick = (model) => {
    if (dragStateRef.current.moved) {
      dragStateRef.current.moved = false;
      return;
    }
    onSelectProduct({ cat, meta, model });
  };

  return (
    <section
      className="svl-marquee-band"
      aria-label={meta.title}
      onMouseEnter={() => {
        isHoveredRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
        dragStateRef.current.active = false;
      }}
    >
      <div className="container">
        <div className="svl-marquee-head">
          <div className="svl-marquee-title-wrap">
            <span className="svl-marquee-icon" aria-hidden="true">
              <i className={meta.icon} />
            </span>
            <h2 className="svl-marquee-title">{meta.title}</h2>
          </div>

          <a href={buildCategoryUrl(cat.slug)} className="svl-marquee-badge">
            INDUSTRIAL CERTIFIED
          </a>
        </div>
      </div>

      <div
        ref={viewportRef}
        className="svl-marquee-viewport"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <div ref={trackRef} className="svl-marquee-track">
          {items.map((model, idx) => (
            <button
              type="button"
              key={`${cat.slug}-${model.id}-${idx}`}
              className="svl-marquee-item"
              onClick={() => handleCardClick(model)}
            >
              <div className="svl-marquee-img-box">
                <img
                  src={model.mainImage || cat.fallbackHeroImage}
                  alt={model.name}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
              </div>
              <span className="svl-marquee-name">{model.name}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProductQuickModal({ selection, onClose }) {
  const images =
    selection.model.galleryImages?.length > 0
      ? selection.model.galleryImages
      : [selection.model.mainImage || selection.cat.fallbackHeroImage];
  const [activeImg, setActiveImg] = useState(images[0]);
  const [buyerName, setBuyerName] = useState("");
  const [buyerContact, setBuyerContact] = useState("");
  const [submittedMsg, setSubmittedMsg] = useState("");

  useEffect(() => {
    setActiveImg(images[0]);
    setSubmittedMsg("");
  }, [selection]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleSubmit = (e) => {
    e.preventDefault();
    addSavedQuoteItem(selection.model.name);
    setSubmittedMsg(
      `Quote request submitted for "${selection.model.name}". We will contact ${buyerName.trim() || "you"} shortly.`
    );
    setBuyerName("");
    setBuyerContact("");
  };

  return (
    <div
      className="svl-quick-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="svl-quick-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="svl-quick-modal-card">
        <button
          type="button"
          className="svl-quick-modal-close"
          onClick={onClose}
          aria-label="Close product window"
        >
          <i className="fas fa-xmark" />
        </button>

        <div className="svl-quick-modal-media">
          <img src={activeImg} alt={selection.model.name} />
        </div>

        {images.length > 1 && (
          <div className="svl-quick-modal-thumbs">
            {images.map((src, i) => (
              <button
                type="button"
                key={src + i}
                className={`svl-quick-thumb-btn ${activeImg === src ? "is-active" : ""}`}
                onClick={() => setActiveImg(src)}
                aria-label={`View image ${i + 1}`}
              >
                <img src={src} alt={`${selection.model.name} ${i + 1}`} />
              </button>
            ))}
          </div>
        )}

        <h3 id="svl-quick-modal-title" className="svl-quick-modal-title">
          {selection.model.name}
        </h3>

        <form className="svl-quick-quote-form" onSubmit={handleSubmit}>
          <div className="svl-quick-quote-fields">
            <input
              type="text"
              placeholder="Your Name"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Phone / Email"
              value={buyerContact}
              onChange={(e) => setBuyerContact(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="svl-quick-quote-submit">
            <i className="fas fa-paper-plane" />
            <span>Request Quote</span>
          </button>
          {submittedMsg && (
            <div className="svl-quick-quote-status" role="status">
              {submittedMsg}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export function EditorialStackSection() {
  const [selected, setSelected] = useState(null);

  return (
    <div className="svl-marquee-stack">
      {DIVISION_META.map((meta) => {
        const cat = CATEGORIES.find((c) => c.slug === meta.slug);
        if (!cat) return null;
        return (
          <DivisionMarqueeRow
            key={meta.slug}
            cat={cat}
            meta={meta}
            isModalOpen={selected !== null}
            onSelectProduct={setSelected}
          />
        );
      })}

      {selected && (
        <ProductQuickModal selection={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
