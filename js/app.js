import {
  CATEGORIES,
  buildCategoryUrl,
  buildProductUrl
} from "./slv-catalog.js";
import { escapeHtml, initSharedShell } from "./shared-shell.js";

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const Lenis = window.Lenis;

if (gsap && ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
}

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const lenis = Lenis
  ? new Lenis({
      duration: prefersReducedMotion ? 0.01 : 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !prefersReducedMotion,
      wheelMultiplier: 1,
      touchMultiplier: 1.25
    })
  : null;

if (lenis && ScrollTrigger) {
  lenis.on("scroll", ScrollTrigger.update);
}

function scrollToTarget(target, offset = -72) {
  if (lenis) {
    lenis.scrollTo(target, { offset, duration: prefersReducedMotion ? 0 : 0.85 });
  } else if (typeof target === "number") {
    window.scrollTo({ top: target, behavior: "smooth" });
  } else {
    document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
  }
}

initSharedShell({
  activeNav: "home",
  onQuoteJump: () => scrollToTarget("#quote", -72)
});

// Populate 10-category quote select
const quoteCategorySelect = document.getElementById("quote-category");
const quoteForm = document.getElementById("svl-quote-form");
const quoteStatusMsg = document.getElementById("quote-status-msg");

if (quoteCategorySelect) {
  quoteCategorySelect.innerHTML =
    `<option value="" disabled selected>Select Service Category (01 – 10)</option>` +
    CATEGORIES.map(
      (c) => `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.code)}. ${escapeHtml(c.title)}</option>`
    ).join("");
}

if (quoteForm) {
  quoteForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("quote-name")?.value.trim() || "Partner";
    const catText = quoteCategorySelect?.options[quoteCategorySelect.selectedIndex]?.text || "Machinery Equipment";
    if (quoteStatusMsg) {
      quoteStatusMsg.hidden = false;
      quoteStatusMsg.textContent = `Quote request submitted for ${name} (${catText}). Call 8618548652 / 07942550642 for immediate priority response.`;
    }
    quoteForm.reset();
  });
}

// Smooth anchor scrolling for local anchors (#products, #quote)
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    const href = link.getAttribute("href");
    if (!href || href === "#") return;
    if (document.querySelector(href)) {
      e.preventDefault();
      scrollToTarget(href, -72);
    }
  });
});

// Hero right-stage interactive vertical stack slider is mounted by js/hero-slider.bundle.js into #hero-visual-stage

// ============================================================================
// GSAP SCROLL PROGRESS & SCENE CHOREOGRAPHY
// ============================================================================
// (#products editorial sticky card stack is rendered by js/editorial-stack.bundle.js via React + Framer Motion)
if (gsap && ScrollTrigger) {
  gsap.to(".scroll-progress-bar", {
    scaleX: 1,
    ease: "none",
    scrollTrigger: {
      trigger: document.body,
      start: "top top",
      end: "bottom bottom",
      scrub: true
    }
  });
}

if (gsap) {
  const onTick = (time) => {
    if (lenis) lenis.raf(time * 1000);
  };
  gsap.ticker.add(onTick);
  gsap.ticker.lagSmoothing(0);
}

window.addEventListener("resize", () => {
  if (lenis) lenis.resize();
  if (ScrollTrigger) ScrollTrigger.refresh();
});

window.addEventListener("load", () => {
  if (lenis) lenis.resize();
  if (ScrollTrigger) ScrollTrigger.refresh();
  if (window.location.hash === "#quote" || window.location.hash === "#contact") {
    setTimeout(() => scrollToTarget(window.location.hash, -72), 140);
  }
});
