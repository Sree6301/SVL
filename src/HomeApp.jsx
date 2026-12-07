import React from "react";
import { createRoot } from "react-dom/client";
import { ScrollBackgroundStage } from "./ScrollBackgroundStage.jsx";
import { HeroVerticalSlider } from "./HeroVerticalSlider.jsx";
import { EditorialStackSection } from "./EditorialStackCards.jsx";
import { AboutParticleGlobe } from "./AboutParticleGlobe.jsx";

const scrollBgEl = document.getElementById("scroll-bg-root");
if (scrollBgEl) {
  createRoot(scrollBgEl).render(<ScrollBackgroundStage />);
}

const aboutGlobeEl = document.getElementById("about-globe-bg");
if (aboutGlobeEl) {
  createRoot(aboutGlobeEl).render(<AboutParticleGlobe />);
}

const aboutSliderEl = document.getElementById("about-division-slider") || document.getElementById("hero-visual-stage");
if (aboutSliderEl) {
  createRoot(aboutSliderEl).render(<HeroVerticalSlider />);
}

const productsEl = document.getElementById("products");
if (productsEl) {
  createRoot(productsEl).render(<EditorialStackSection />);
}
