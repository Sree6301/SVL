import React, { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { CATEGORIES, buildCategoryUrl, buildProductUrl } from "../js/slv-catalog.js";

function getCompactSpecLine(cat, model) {
  const specs = model?.specs || [];
  const drive = specs.find((s) => s.label.toLowerCase().includes("drive"))?.value;
  const cfg = specs.find((s) => s.label.toLowerCase().includes("configuration"))?.value;
  return drive || cfg || cat.tagline;
}

function EditorialDispatchCard({ cat, index, total }) {
  const slotRef = useRef(null);
  const [prodIdx, setProdIdx] = useState(0);

  const models = cat.models || [];
  const activeModel = models[prodIdx] || models[0];
  const prodUrl = buildProductUrl(cat.slug, activeModel?.id || "");
  const catUrl = buildCategoryUrl(cat.slug);

  // Gentle scroll-linked cover scale as each sequential card enters the viewport
  const { scrollYProgress: enterProgress } = useScroll({
    target: slotRef,
    offset: ["start end", "center center"]
  });
  const coverScale = useTransform(enterProgress, [0, 1], [1.08, 1]);

  const shiftProduct = (delta) => {
    if (!models.length) return;
    setProdIdx((prev) => (prev + delta + models.length) % models.length);
  };

  return (
    <div
      ref={slotRef}
      className="ed-card-slot"
      id={`card-${index + 1}`}
    >
      <article className="ed-dispatch-card is-glass-card">
        <div className="ed-dispatch-grid">
          {/* Asymmetric Left Cover Column + Arrow Shift Controls */}
          <div className="ed-media-column">
            <div className="ed-cover-stage">
              <button
                type="button"
                className="ed-arrow-btn"
                onClick={() => shiftProduct(-1)}
                aria-label={`Previous product in ${cat.title}`}
              >
                <i className="fas fa-chevron-left" />
              </button>

              <a
                href={prodUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ed-cover-viewport"
                title={`Open ${activeModel?.name || cat.title} in new tab`}
              >
                <motion.div className="ed-cover-zoom-wrap" style={{ scale: coverScale }}>
                  <img
                    src={activeModel?.mainImage || cat.fallbackHeroImage}
                    alt={activeModel?.name || cat.title}
                    className="ed-cover-img"
                  />
                </motion.div>
              </a>

              <button
                type="button"
                className="ed-arrow-btn"
                onClick={() => shiftProduct(1)}
                aria-label={`Next product in ${cat.title}`}
              >
                <i className="fas fa-chevron-right" />
              </button>
            </div>

            <div className="ed-product-caption">
              <div className="ed-product-caption-row">
                <span className="ed-mono-counter">
                  {String(prodIdx + 1).padStart(2, "0")} / {String(models.length).padStart(2, "0")}
                </span>
                <span className="ed-mono-price">{activeModel?.price || "Price on Request"}</span>
              </div>
              <a
                href={prodUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ed-product-link"
              >
                {activeModel?.name}
              </a>
              <p className="ed-product-sub">{getCompactSpecLine(cat, activeModel)}</p>
            </div>
          </div>

          {/* Right Editorial Dispatch Column */}
          <div className="ed-copy-column">
            <div className="ed-dispatch-meta">
              <span
                className="ed-division-chip"
                style={{ "--div-accent": cat.accent }}
              >
                <span className="ed-accent-dot" />
                DISPATCH {cat.code} / {String(total).padStart(2, "0")}
              </span>
              <span className="ed-mono-count">{models.length} CATALOGED UNITS</span>
            </div>

            <h3 className="ed-serif-heading">{cat.title}</h3>
            <p className="ed-lead-copy">{cat.introText}</p>

            <div className="ed-spec-footnote">
              <span>LOGISTICS // {cat.freightNote}</span>
            </div>

            <div className="ed-card-footer">
              <div className="ed-cta-group">
                <a href={catUrl} className="ed-btn-primary">
                  <span>Browse All {models.length} Products</span>
                  <i className="fas fa-arrow-right" />
                </a>
                <a
                  href={prodUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ed-btn-secondary"
                >
                  <span>View Product Page</span>
                  <i className="fas fa-arrow-up-right-from-square" />
                </a>
              </div>

              <a
                href={prodUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ed-circle-action"
                aria-label={`Inspect ${activeModel?.name || cat.title}`}
              >
                <i className="fas fa-plus" />
              </a>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

export function EditorialStackSection() {
  return (
    <div className="ed-stack-wrapper">
      <div className="ed-stack-header">
        <span className="ed-header-eyebrow">ARCHIVE INDEX // 10 INDUSTRIAL DIVISIONS</span>
        <h2 className="ed-header-serif">Certified Equipment Across Every Division</h2>
        <p className="ed-header-lead">
          Explore all 10 machinery divisions sequentially in order, or shift left and right inside any card to preview catalog units.
        </p>
      </div>

      <div className="ed-cards-track">
        {CATEGORIES.map((cat, idx) => (
          <EditorialDispatchCard
            key={cat.slug}
            cat={cat}
            index={idx}
            total={CATEGORIES.length}
          />
        ))}
      </div>
    </div>
  );
}
