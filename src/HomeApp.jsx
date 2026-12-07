import React from "react";
import { createRoot } from "react-dom/client";
import { ScrollBackgroundStage } from "./ScrollBackgroundStage.jsx";
import { HeroVerticalSlider } from "./HeroVerticalSlider.jsx";
import { EditorialStackSection } from "./EditorialStackCards.jsx";

const scrollBgEl = document.getElementById("scroll-bg-root");
if (scrollBgEl) {
  createRoot(scrollBgEl).render(<ScrollBackgroundStage />);
}

const heroStageEl = document.getElementById("hero-visual-stage");
if (heroStageEl) {
  createRoot(heroStageEl).render(<HeroVerticalSlider />);
}

const productsEl = document.getElementById("products");
if (productsEl) {
  createRoot(productsEl).render(<EditorialStackSection />);
}
