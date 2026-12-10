import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST = path.join(ROOT, "dist");

const HTML_PAGES = [
  "index.html",
  "category.html",
  "product.html",
  "products-and-services.html",
  "profile.html",
  "photos.html",
  "corporate-video.html",
  "testimonial.html",
  "sitemap.html",
  "admin.html"
];

const STATIC_ROOT_FILES = [
  ".nojekyll",
  "SVL Logo.png",
  "SVL-Logo-cropped.png",
  "SVL-Logo-trans.png"
];

const STATIC_DIRS = ["css", "js", "vendor", "assets"];

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

for (const file of [...HTML_PAGES, ...STATIC_ROOT_FILES]) {
  const src = path.join(ROOT, file);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required root file for Vercel dist build: ${file}`);
  }
  fs.copyFileSync(src, path.join(DIST, file));
}

for (const dir of STATIC_DIRS) {
  const src = path.join(ROOT, dir);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required directory for Vercel dist build: ${dir}`);
  }
  fs.cpSync(src, path.join(DIST, dir), { recursive: true });
}

const requiredVideos = [
  "assets/bg-videos/construction-machinery.mp4",
  "assets/bg-videos/industrial-machinery.mp4",
  "assets/bg-videos/food-processing-machinery.mp4",
  "assets/bg-videos/printing-machinery.mp4",
  "assets/bg-videos/medical-equipment.mp4"
];

// Sanity verify critical compiled assets in dist
const requiredInDist = [
  "index.html",
  "admin.html",
  "css/tailwind-hero.bundle.css",
  "js/home-app.bundle.js",
  "js/slv-catalog.js",
  "js/svl-store.js",
  "js/admin-portal.js",
  ...requiredVideos
];

for (const rel of requiredInDist) {
  if (!fs.existsSync(path.join(DIST, rel))) {
    throw new Error(`Verification failed: ${rel} missing from dist/`);
  }
}

process.stdout.write(`Vercel dist ready (${HTML_PAGES.length} pages, ${requiredVideos.length} background videos).\n`);
