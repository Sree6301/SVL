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
  "sitemap.html"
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

// Copy only sequenced JPEG frames from Main/ (excluding source Main Video.mp4)
const mainSrc = path.join(ROOT, "Main");
const mainDest = path.join(DIST, "Main");
fs.mkdirSync(mainDest, { recursive: true });
const frameFiles = fs
  .readdirSync(mainSrc)
  .filter((name) => /^ezgif-frame-\d+\.jpg$/.test(name))
  .sort();

if (frameFiles.length < 238) {
  throw new Error(`Expected 238 frames in Main/, found ${frameFiles.length}`);
}

for (const frame of frameFiles) {
  fs.copyFileSync(path.join(mainSrc, frame), path.join(mainDest, frame));
}

// Sanity verify critical compiled assets in dist
const requiredInDist = [
  "index.html",
  "css/tailwind-hero.bundle.css",
  "js/home-app.bundle.js",
  "js/slv-catalog.js",
  "Main/ezgif-frame-001.jpg",
  "Main/ezgif-frame-238.jpg"
];

for (const rel of requiredInDist) {
  if (!fs.existsSync(path.join(DIST, rel))) {
    throw new Error(`Verification failed: ${rel} missing from dist/`);
  }
}

process.stdout.write(`Vercel dist ready (${HTML_PAGES.length} pages, ${frameFiles.length} sequence frames).\n`);
