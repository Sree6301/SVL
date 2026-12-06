import fs from "node:fs";
import path from "node:path";

const SOURCE_ROOT = "G:/SVL/.Github/Images";
const DEST_ROOT = "G:/SVL/assets/products";
const OUT_JSON = "G:/SVL/js/catalog-images.json";

const FOLDER_MAP = [
  { srcDir: "Agricultural & Farm Equipment", key: "agricultural" },
  { srcDir: "Construction & Mining Equipment", key: "construction" },
  { srcDir: "Industrial & Manufacturing Equipment", key: "industrial" },
  { srcDir: "Food Processing & Packaging Machinery", key: "food-processing" },
  { srcDir: "Printing Machinery & Equipment", key: "printing-machinery" },
  { srcDir: "Medical & Cleaning Equipment", key: "medical-cleaning" },
  { srcDir: "Recycling & Waste Management Equipment", key: "recycling-waste" },
  { srcDir: "Automobile & Commercial Vehicles", key: "commercial-vehicles" },
  { srcDir: "Hardware , Power Tools & Equipments", key: "power-tools" },
  { srcDir: "Component ,Accessories & Spare Parts", key: "components-parts" }
];

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[–—]/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

fs.mkdirSync(DEST_ROOT, { recursive: true });
fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });

const manifest = {};
let totalProducts = 0;
let totalImages = 0;

for (const { srcDir, key } of FOLDER_MAP) {
  const srcPath = path.join(SOURCE_ROOT, srcDir);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing source folder: ${srcPath}`);
  }

  const destDir = path.join(DEST_ROOT, key);
  fs.rmSync(destDir, { recursive: true, force: true });
  fs.mkdirSync(destDir, { recursive: true });

  const allFiles = fs
    .readdirSync(srcPath, { recursive: true })
    .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
    .sort();

  const grouped = new Map();
  for (const rel of allFiles) {
    const baseName = path
      .basename(rel)
      .replace(/\.[^.]+$/, "")
      .replace(/[,.\s]+$/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!grouped.has(baseName)) grouped.set(baseName, []);
    grouped.get(baseName).push(rel);
  }

  const products = [];
  const usedSlugs = new Set();

  for (const [productName, files] of grouped.entries()) {
    let baseSlug = slugify(productName) || "item";
    while (usedSlugs.has(baseSlug)) baseSlug += "-x";
    usedSlugs.add(baseSlug);

    const outUrls = [];
    files.forEach((rel, idx) => {
      const ext = path.extname(rel).toLowerCase() === ".jpeg" ? ".jpg" : path.extname(rel).toLowerCase();
      const outFileName = `${baseSlug}-${idx + 1}${ext}`;
      const srcFile = path.join(srcPath, rel);
      const dstFile = path.join(destDir, outFileName);
      fs.copyFileSync(srcFile, dstFile);
      outUrls.push(`assets/products/${key}/${outFileName}`);
    });

    products.push({
      id: `${key}-${baseSlug}`,
      name: productName,
      images: outUrls
    });
  }

  manifest[key] = products;
  totalProducts += products.length;
  totalImages += allFiles.length;
  process.stdout.write(`${key}: ${products.length} products, ${allFiles.length} images copied.\n`);
}

fs.writeFileSync(OUT_JSON, JSON.stringify(manifest, null, 2), "utf8");
process.stdout.write(`TOTAL: ${totalProducts} unique products, ${totalImages} images -> ${OUT_JSON}\n`);
