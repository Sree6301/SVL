import { CATEGORIES, buildCategoryUrl, buildProductUrl } from "./slv-catalog.js";

const CATALOG_KEY = "svl_admin_catalog_overrides_v1";
const PROFILES_KEY = "svl_admin_profiles_v1";
const REQUESTS_KEY = "svl_quote_requests_v1";
const REQUESTS_INIT_KEY = "svl_quote_requests_initialized_v1";
const SYNC_CHANNEL_NAME = "svl_store_sync_v1";

export const DEFAULT_LEADERSHIP_PROFILES = Object.freeze([
  {
    slot: 1,
    pill: "Managing Director",
    pillIcon: "fas fa-award",
    isDirector: true,
    image: "assets/team/managing-director.jpg",
    name: "Reddamma S",
    designation: "Managing Director — SVL Machines",
    description: "",
    tags: ["Managing Director", "Domestic Trading", "Global Trade & Export"]
  },
  {
    slot: 2,
    pill: "Managing Director",
    pillIcon: "fas fa-award",
    isDirector: false,
    image: "",
    name: "Reddamma S",
    designation: "Managing Director — SVL Machines",
    description: "",
    tags: ["Managing Director", "Domestic Trading", "Global Trade & Export"]
  },
  {
    slot: 3,
    pill: "Managing Director",
    pillIcon: "fas fa-award",
    isDirector: false,
    image: "",
    name: "Reddamma S",
    designation: "Managing Director — SVL Machines",
    description: "",
    tags: ["Managing Director", "Domestic Trading", "Global Trade & Export"]
  }
]);

export const REQUEST_STATUSES = ["New", "In Review", "Quoted", "Closed"];

let syncChannel = null;
try {
  if (typeof BroadcastChannel !== "undefined") {
    syncChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
  }
} catch {
  syncChannel = null;
}

function readJsonStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    if (err && (err.name === "QuotaExceededError" || err.code === 22)) {
      throw new Error(
        "Browser storage is full. Try replacing large images with smaller files or deleting unused custom products."
      );
    }
    throw err;
  }
}

function notifyStoreChange(scope = "all") {
  try {
    if (syncChannel) syncChannel.postMessage({ scope, at: Date.now() });
  } catch {
    // Ignore channel errors on restricted contexts
  }
  try {
    window.dispatchEvent(new CustomEvent("svl:store-updated", { detail: { scope, at: Date.now() } }));
  } catch {
    // Ignore custom event errors
  }
}

export function subscribeStoreChanges(callback) {
  if (typeof callback !== "function") return () => {};

  const onStorage = (e) => {
    if (!e.key || [CATALOG_KEY, PROFILES_KEY, REQUESTS_KEY].includes(e.key)) {
      callback({ scope: "storage", key: e.key });
    }
  };
  const onCustom = (e) => callback(e.detail || { scope: "local" });
  const onChannel = (e) => callback(e.data || { scope: "channel" });

  window.addEventListener("storage", onStorage);
  window.addEventListener("svl:store-updated", onCustom);
  if (syncChannel) syncChannel.addEventListener("message", onChannel);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("svl:store-updated", onCustom);
    if (syncChannel) syncChannel.removeEventListener("message", onChannel);
  };
}

function createEmptyCatalogOverrides() {
  return {
    categories: {},
    productEdits: {},
    addedProducts: {},
    deletedProductKeys: []
  };
}

export function getCatalogOverrides() {
  const raw = readJsonStorage(CATALOG_KEY, null);
  if (!raw || typeof raw !== "object") return createEmptyCatalogOverrides();
  return {
    categories: raw.categories && typeof raw.categories === "object" ? raw.categories : {},
    productEdits: raw.productEdits && typeof raw.productEdits === "object" ? raw.productEdits : {},
    addedProducts: raw.addedProducts && typeof raw.addedProducts === "object" ? raw.addedProducts : {},
    deletedProductKeys: Array.isArray(raw.deletedProductKeys) ? raw.deletedProductKeys : []
  };
}

function saveCatalogOverrides(next) {
  writeJsonStorage(CATALOG_KEY, next);
  notifyStoreChange("catalog");
}

function makeProductKey(slug, prodId) {
  return `${slug}::${prodId}`;
}

export function getLiveCategories() {
  const overrides = getCatalogOverrides();
  const deletedSet = new Set(overrides.deletedProductKeys);

  return CATEGORIES.map((baseCat) => {
    const catPatch = overrides.categories[baseCat.slug] || {};
    const customList = Array.isArray(overrides.addedProducts[baseCat.slug])
      ? overrides.addedProducts[baseCat.slug]
      : [];

    const mergedBase = (baseCat.models || [])
      .filter((m) => !deletedSet.has(makeProductKey(baseCat.slug, m.id)))
      .map((m) => {
        const edit = overrides.productEdits[makeProductKey(baseCat.slug, m.id)];
        if (!edit) return m;
        const gallery =
          Array.isArray(edit.galleryImages) && edit.galleryImages.length > 0
            ? edit.galleryImages
            : edit.mainImage
              ? [edit.mainImage, ...(m.galleryImages || []).slice(1)]
              : m.galleryImages;
        return {
          ...m,
          ...edit,
          mainImage: edit.mainImage || gallery?.[0] || m.mainImage,
          galleryImages: gallery,
          _isEdited: true
        };
      });

    const normalizedCustom = customList
      .filter((m) => !deletedSet.has(makeProductKey(baseCat.slug, m.id)))
      .map((m) => {
        const gallery =
          Array.isArray(m.galleryImages) && m.galleryImages.length > 0
            ? m.galleryImages
            : m.mainImage
              ? [m.mainImage]
              : [baseCat.fallbackHeroImage];
        return {
          price: "Price on Request",
          unit: "Unit",
          numericPrice: null,
          priceTier: "Custom Industrial Quotation",
          videoCode: null,
          specs: [],
          standards: ["ISO 9001:2015", "SVL Verified"],
          ...m,
          mainImage: m.mainImage || gallery[0] || baseCat.fallbackHeroImage,
          galleryImages: gallery,
          _isCustom: true
        };
      });

    const models = [...normalizedCustom, ...mergedBase];

    return {
      ...baseCat,
      title: catPatch.title?.trim() ? catPatch.title.trim() : baseCat.title,
      shortName: catPatch.title?.trim()
        ? catPatch.title.trim().split("&")[0].trim()
        : baseCat.shortName,
      tagline: catPatch.tagline !== undefined ? catPatch.tagline : baseCat.tagline,
      fallbackHeroImage: models[0]?.mainImage || baseCat.fallbackHeroImage,
      models,
      _baseTitle: baseCat.title,
      _baseTagline: baseCat.tagline
    };
  });
}

export function getLiveCategoryBySlug(slug) {
  const cats = getLiveCategories();
  if (!slug) return cats[0];
  const clean = String(slug).replace(/\.html?$/i, "").replace(/^\/+/, "");
  return cats.find((c) => c.slug === clean) || cats[0];
}

export function getLiveProductByParams(catSlug, prodId) {
  const category = getLiveCategoryBySlug(catSlug);
  const product = category.models.find((m) => m.id === prodId) || category.models[0];
  return { category, product };
}

export function getLiveProductsFlat() {
  const cats = getLiveCategories();
  const list = [];
  for (const category of cats) {
    for (const product of category.models) {
      list.push({ category, product });
    }
  }
  return list;
}

export function updateCategoryMeta(slug, { title, tagline }) {
  const baseCat = CATEGORIES.find((c) => c.slug === slug);
  if (!baseCat) throw new Error("Category not found.");

  const cleanTitle = String(title || "").trim();
  if (!cleanTitle) throw new Error("Category name cannot be empty.");

  const current = getCatalogOverrides();
  const nextCategories = {
    ...current.categories,
    [slug]: {
      title: cleanTitle,
      tagline: tagline !== undefined ? String(tagline).trim() : baseCat.tagline
    }
  };

  if (
    nextCategories[slug].title === baseCat.title &&
    nextCategories[slug].tagline === baseCat.tagline
  ) {
    delete nextCategories[slug];
  }

  saveCatalogOverrides({
    ...current,
    categories: nextCategories
  });
}

function slugifyProductName(name) {
  return String(name || "machine")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function addProductToCategory(slug, payload) {
  const baseCat = CATEGORIES.find((c) => c.slug === slug);
  if (!baseCat) throw new Error("Category not found.");

  const name = String(payload?.name || "").trim();
  if (!name) throw new Error("Product name is required.");

  const gallery = Array.isArray(payload?.galleryImages)
    ? payload.galleryImages.filter(Boolean)
    : payload?.mainImage
      ? [payload.mainImage]
      : [];

  if (!gallery.length) {
    throw new Error("Please upload at least one product image.");
  }

  const uniqueSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const id = `${slug}-${slugifyProductName(name)}-${uniqueSuffix}`;

  const newProduct = {
    id,
    name,
    price: String(payload?.price || "").trim() || "Price on Request",
    mainImage: gallery[0],
    galleryImages: gallery,
    description:
      String(payload?.description || "").trim() ||
      `${name} supplied under SVL Machines' ${getLiveCategoryBySlug(slug).title} category. Contact SVL Machines for pricing, technical sheets, and dispatch availability.`,
    createdAt: new Date().toISOString()
  };

  const current = getCatalogOverrides();
  const existingCustom = Array.isArray(current.addedProducts[slug])
    ? current.addedProducts[slug]
    : [];

  saveCatalogOverrides({
    ...current,
    addedProducts: {
      ...current.addedProducts,
      [slug]: [newProduct, ...existingCustom]
    }
  });

  return newProduct;
}

export function updateProductInCategory(slug, prodId, patch) {
  const baseCat = CATEGORIES.find((c) => c.slug === slug);
  if (!baseCat) throw new Error("Category not found.");

  const current = getCatalogOverrides();
  const existingCustom = Array.isArray(current.addedProducts[slug])
    ? current.addedProducts[slug]
    : [];

  const cleanName = patch.name !== undefined ? String(patch.name).trim() : undefined;
  if (cleanName !== undefined && !cleanName) {
    throw new Error("Product name cannot be empty.");
  }

  const customIndex = existingCustom.findIndex((m) => m.id === prodId);
  if (customIndex >= 0) {
    const oldItem = existingCustom[customIndex];
    const nextGallery =
      Array.isArray(patch.galleryImages) && patch.galleryImages.length > 0
        ? patch.galleryImages
        : patch.mainImage
          ? [patch.mainImage, ...(oldItem.galleryImages || []).slice(1)]
          : oldItem.galleryImages;

    const updatedItem = {
      ...oldItem,
      ...(cleanName !== undefined ? { name: cleanName } : {}),
      ...(patch.price !== undefined ? { price: String(patch.price).trim() || "Price on Request" } : {}),
      ...(patch.description !== undefined ? { description: String(patch.description).trim() } : {}),
      mainImage: patch.mainImage || nextGallery?.[0] || oldItem.mainImage,
      galleryImages: nextGallery
    };

    const nextCustomList = existingCustom.map((item, i) => (i === customIndex ? updatedItem : item));
    saveCatalogOverrides({
      ...current,
      addedProducts: {
        ...current.addedProducts,
        [slug]: nextCustomList
      }
    });
    return updatedItem;
  }

  const baseProd = (baseCat.models || []).find((m) => m.id === prodId);
  if (!baseProd) throw new Error("Product not found in this category.");

  const key = makeProductKey(slug, prodId);
  const prevEdit = current.productEdits[key] || {};
  const prevGallery = prevEdit.galleryImages || baseProd.galleryImages || [baseProd.mainImage];
  const nextGallery =
    Array.isArray(patch.galleryImages) && patch.galleryImages.length > 0
      ? patch.galleryImages
      : patch.mainImage
        ? [patch.mainImage, ...prevGallery.slice(1)]
        : prevGallery;

  const nextEdit = {
    ...prevEdit,
    ...(cleanName !== undefined ? { name: cleanName } : {}),
    ...(patch.price !== undefined ? { price: String(patch.price).trim() || "Price on Request" } : {}),
    ...(patch.description !== undefined ? { description: String(patch.description).trim() } : {}),
    mainImage: patch.mainImage || nextGallery?.[0] || prevEdit.mainImage || baseProd.mainImage,
    galleryImages: nextGallery
  };

  saveCatalogOverrides({
    ...current,
    productEdits: {
      ...current.productEdits,
      [key]: nextEdit
    }
  });
  return nextEdit;
}

export function deleteProductsInCategory(slug, prodIds) {
  const idList = Array.isArray(prodIds) ? prodIds.filter(Boolean) : [prodIds].filter(Boolean);
  if (!idList.length) return 0;

  const idSet = new Set(idList);
  const current = getCatalogOverrides();
  const customList = Array.isArray(current.addedProducts[slug]) ? current.addedProducts[slug] : [];
  const customIds = new Set(customList.map((m) => m.id));

  const nextCustomList = customList.filter((m) => !idSet.has(m.id));
  const nextEdits = { ...current.productEdits };
  const nextDeleted = new Set(current.deletedProductKeys);

  let removedCount = 0;
  for (const pid of idSet) {
    if (customIds.has(pid)) {
      removedCount += 1;
    } else {
      const k = makeProductKey(slug, pid);
      if (!nextDeleted.has(k)) {
        nextDeleted.add(k);
        removedCount += 1;
      }
      delete nextEdits[k];
    }
  }

  saveCatalogOverrides({
    ...current,
    addedProducts: {
      ...current.addedProducts,
      [slug]: nextCustomList
    },
    productEdits: nextEdits,
    deletedProductKeys: Array.from(nextDeleted)
  });

  return removedCount;
}

export function resetCatalogOverrides() {
  saveCatalogOverrides(createEmptyCatalogOverrides());
}

export function getCatalogStats() {
  const overrides = getCatalogOverrides();
  const cats = getLiveCategories();
  const totalProducts = cats.reduce((acc, c) => acc + c.models.length, 0);
  const customAddedCount = Object.values(overrides.addedProducts).reduce(
    (acc, list) => acc + (Array.isArray(list) ? list.length : 0),
    0
  );
  const editedCount = Object.keys(overrides.productEdits).length;
  const deletedCount = overrides.deletedProductKeys.length;
  const renamedCatsCount = Object.keys(overrides.categories).length;

  let storageBytesUsed = 0;
  try {
    for (const k of [CATALOG_KEY, PROFILES_KEY, REQUESTS_KEY]) {
      const val = window.localStorage.getItem(k);
      if (val) storageBytesUsed += val.length * 2;
    }
  } catch {
    storageBytesUsed = 0;
  }

  return {
    categoryCount: cats.length,
    totalProducts,
    customAddedCount,
    editedCount,
    deletedCount,
    renamedCatsCount,
    storageBytesUsed
  };
}

// ============================================================================
// 3 PERMANENT LEADERSHIP PROFILE CARDS
// ============================================================================

export function getLiveLeadershipProfiles() {
  const stored = readJsonStorage(PROFILES_KEY, null);
  return DEFAULT_LEADERSHIP_PROFILES.map((def, idx) => {
    const item = Array.isArray(stored) && stored[idx] && typeof stored[idx] === "object"
      ? stored[idx]
      : null;
    if (!item) return { ...def, tags: [...def.tags] };
    return {
      slot: idx + 1,
      pill: item.pill !== undefined ? String(item.pill).trim() || def.pill : def.pill,
      pillIcon: item.pillIcon || def.pillIcon,
      isDirector: typeof item.isDirector === "boolean" ? item.isDirector : def.isDirector,
      image: item.image !== undefined ? String(item.image) : def.image,
      name: item.name !== undefined ? String(item.name).trim() || def.name : def.name,
      designation:
        item.designation !== undefined ? String(item.designation).trim() : def.designation,
      description:
        item.description !== undefined ? String(item.description).trim() : def.description,
      tags: Array.isArray(item.tags)
        ? item.tags.map((t) => String(t).trim()).filter(Boolean)
        : [...def.tags]
    };
  });
}

export function saveLeadershipProfile(slotIndex, nextData) {
  if (slotIndex < 0 || slotIndex > 2) {
    throw new Error("Only the 3 permanent profile cards can be updated.");
  }
  const current = getLiveLeadershipProfiles();
  const def = DEFAULT_LEADERSHIP_PROFILES[slotIndex];
  const prev = current[slotIndex];

  const tags =
    nextData.tags === undefined
      ? [...(prev.tags || [])]
      : Array.isArray(nextData.tags)
        ? nextData.tags.map((t) => String(t).trim()).filter(Boolean)
        : String(nextData.tags)
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);

  const updated = current.map((card, idx) => {
    if (idx !== slotIndex) return card;
    return {
      ...prev,
      slot: idx + 1,
      pill: String(nextData.pill ?? prev.pill).trim() || def.pill,
      pillIcon: String(nextData.pillIcon ?? prev.pillIcon).trim() || def.pillIcon,
      isDirector: typeof nextData.isDirector === "boolean" ? nextData.isDirector : prev.isDirector,
      image: nextData.image !== undefined ? String(nextData.image) : prev.image,
      name: String(nextData.name ?? prev.name).trim() || def.name,
      designation: String(nextData.designation ?? prev.designation).trim(),
      description: String(nextData.description ?? prev.description).trim(),
      tags
    };
  });

  writeJsonStorage(PROFILES_KEY, updated);
  notifyStoreChange("profiles");
  return updated[slotIndex];
}

export function resetLeadershipProfiles() {
  const clean = DEFAULT_LEADERSHIP_PROFILES.map((d) => ({ ...d, tags: [...d.tags] }));
  writeJsonStorage(PROFILES_KEY, clean);
  notifyStoreChange("profiles");
  return clean;
}

// ============================================================================
// QUOTE REQUESTS PORTAL STORE
// ============================================================================

function buildSeedRequests() {
  return [
    {
      id: "REQ-20261210-1042",
      createdAt: "2026-12-10T09:15:00.000Z",
      source: "Product Specification Page",
      status: "New",
      customerName: "Arjun Mehta",
      email: "a.mehta@deccanagro.in",
      phone: "+91 98450 21490",
      company: "Deccan Agro Implements Pvt Ltd",
      location: "Hyderabad, Telangana",
      productCategorySlug: "agricultural",
      productCategory: "Agricultural & Farm Equipment",
      productId: "agricultural-agricultural-baler",
      productName: "Agricultural Baler",
      productImage: "assets/products/agricultural/agricultural-baler-1.jpg",
      productPrice: "Price on Request",
      productUrl: buildProductUrl("agricultural", "agricultural-baler"),
      description: "Require 4 PTO round hay baler units for FPO procurement in Telangana. Share ex-works pricing and delivery lead time.",
      messages: [
        {
          id: "msg-seed-1",
          sender: "customer",
          author: "Arjun Mehta",
          text: "Require 4 PTO round hay baler units for FPO procurement in Telangana. Share ex-works pricing and delivery lead time.",
          timestamp: "2026-12-10T09:15:00.000Z"
        }
      ]
    },
    {
      id: "REQ-20261209-1038",
      createdAt: "2026-12-09T14:40:00.000Z",
      source: "Homepage Product Quick Modal",
      status: "In Review",
      customerName: "Farhan Al-Mansoor",
      email: "procurement@gulfquarry.ae",
      phone: "+971 50 742 8810",
      company: "Gulf Quarry Infrastructure LLC",
      location: "Jebel Ali Port, UAE",
      productCategorySlug: "construction",
      productCategory: "Construction & Mining Equipment",
      productId: "construction-air-compressors",
      productName: "Air Compressors",
      productImage: "assets/products/construction/air-compressors-1.jpg",
      productPrice: "Price on Request",
      productUrl: buildProductUrl("construction", "air-compressors"),
      description: "Need CIF Jebel Ali quote for 2 diesel portable screw air compressors (60Hz compatible). Include packing list & FAT certificate details.",
      messages: [
        {
          id: "msg-seed-2",
          sender: "customer",
          author: "Farhan Al-Mansoor",
          text: "Need CIF Jebel Ali quote for 2 diesel portable screw air compressors (60Hz compatible). Include packing list & FAT certificate details.",
          timestamp: "2026-12-09T14:40:00.000Z"
        },
        {
          id: "msg-seed-2b",
          sender: "admin",
          author: "SVL Sales Desk",
          text: "Checked 40ft container schedule and 60Hz diesel configuration; awaiting supplier Proforma confirmation.",
          timestamp: "2026-12-09T16:10:00.000Z"
        }
      ]
    },
    {
      id: "REQ-20261208-1019",
      createdAt: "2026-12-08T11:05:00.000Z",
      source: "Homepage Quote Form",
      status: "Quoted",
      customerName: "Priya Nair",
      email: "priya.nair@malabarfoods.co.in",
      phone: "+91 94471 66302",
      company: "Malabar Fresh Packaging",
      location: "Kochi, Kerala",
      productCategorySlug: "food-processing",
      productCategory: "Food Processing & Packaging Machinery",
      productId: "",
      productName: "Automatic Vacuum Filling & Sealing Line",
      productImage: "assets/products/food-processing/aerosol-can-liquid-filling-valve-crimping-and-propellant-machines-1.jpg",
      productPrice: "Price on Request",
      productUrl: buildCategoryUrl("food-processing"),
      description: "Looking for 30-bottles/min SS316 food filling line with batch coding integration delivered to Kochi.",
      messages: [
        {
          id: "msg-seed-3",
          sender: "customer",
          author: "Priya Nair",
          text: "Looking for 30-bottles/min SS316 food filling line with batch coding integration delivered to Kochi.",
          timestamp: "2026-12-08T11:05:00.000Z"
        }
      ]
    }
  ];
}

function ensureRequestsInitialized() {
  try {
    if (!window.localStorage.getItem(REQUESTS_INIT_KEY)) {
      const existing = readJsonStorage(REQUESTS_KEY, null);
      if (!Array.isArray(existing) || !existing.length) {
        writeJsonStorage(REQUESTS_KEY, buildSeedRequests());
      }
      window.localStorage.setItem(REQUESTS_INIT_KEY, "1");
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getQuoteRequests() {
  ensureRequestsInitialized();
  const list = readJsonStorage(REQUESTS_KEY, []);
  return Array.isArray(list) ? list : [];
}

function saveQuoteRequests(list) {
  window.localStorage.setItem(REQUESTS_INIT_KEY, "1");
  writeJsonStorage(REQUESTS_KEY, list);
  notifyStoreChange("requests");
}

function tryResolveCategoryAndProduct(payload) {
  const cats = getLiveCategories();
  let matchedCat = payload.productCategorySlug
    ? cats.find((c) => c.slug === payload.productCategorySlug)
    : null;
  if (!matchedCat && payload.productCategory) {
    const lcCat = String(payload.productCategory).toLowerCase();
    matchedCat = cats.find(
      (c) => lcCat.includes(c.title.toLowerCase()) || lcCat.includes(c.slug)
    );
  }

  let matchedProd = null;
  if (matchedCat && payload.productId) {
    matchedProd = matchedCat.models.find((m) => m.id === payload.productId) || null;
  }
  if (!matchedProd && payload.productName) {
    const qName = String(payload.productName).trim().toLowerCase();
    const searchPool = matchedCat ? [matchedCat] : cats;
    for (const c of searchPool) {
      const hit = c.models.find((m) => m.name.toLowerCase() === qName)
        || c.models.find((m) => m.name.toLowerCase().includes(qName));
      if (hit) {
        matchedCat = c;
        matchedProd = hit;
        break;
      }
    }
  }

  return { matchedCat, matchedProd };
}

export function submitQuoteRequest(payload) {
  const list = getQuoteRequests();
  const now = new Date();
  const stamp = now.toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  const id = `REQ-${stamp}-${suffix}`;

  const { matchedCat, matchedProd } = tryResolveCategoryAndProduct(payload);
  const catSlug = matchedCat?.slug || payload.productCategorySlug || "";
  const catTitle = matchedCat?.title || payload.productCategory || "General Machinery Inquiry";
  const prodId = matchedProd?.id || payload.productId || "";
  const prodName = matchedProd?.name || payload.productName || "General Inquiry";
  const prodImg = payload.productImage || matchedProd?.mainImage || matchedCat?.fallbackHeroImage || "";
  const prodUrl =
    payload.productUrl ||
    (catSlug && prodId
      ? buildProductUrl(catSlug, prodId)
      : catSlug
        ? buildCategoryUrl(catSlug)
        : "products-and-services.html");

  const customerName = String(payload.customerName || "Customer").trim();
  const description = String(payload.description || "").trim();

  const record = {
    id,
    createdAt: now.toISOString(),
    source: payload.source || "Website Quote Form",
    status: "New",
    customerName,
    email: String(payload.email || "").trim(),
    phone: String(payload.phone || "").trim(),
    company: String(payload.company || "").trim(),
    location: String(payload.location || "").trim(),
    productCategorySlug: catSlug,
    productCategory: catTitle,
    productId: prodId,
    productName: prodName,
    productImage: prodImg,
    productPrice: payload.productPrice || matchedProd?.price || "Price on Request",
    productUrl: prodUrl,
    description,
    messages: [
      {
        id: `msg-${Date.now()}`,
        sender: "customer",
        author: customerName,
        text: description || `Requested quote for ${prodName}`,
        timestamp: now.toISOString()
      }
    ]
  };

  saveQuoteRequests([record, ...list]);
  return record;
}

export function updateQuoteRequestStatus(id, status) {
  if (!REQUEST_STATUSES.includes(status)) return;
  const list = getQuoteRequests();
  const next = list.map((item) => (item.id === id ? { ...item, status } : item));
  saveQuoteRequests(next);
}

export function addAdminNoteToRequest(id, text, author = "SVL Admin") {
  const cleanText = String(text || "").trim();
  if (!cleanText) return null;
  const list = getQuoteRequests();
  let createdMsg = null;
  const next = list.map((item) => {
    if (item.id !== id) return item;
    createdMsg = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sender: "admin",
      author,
      text: cleanText,
      timestamp: new Date().toISOString()
    };
    const prevMsgs = Array.isArray(item.messages) ? item.messages : [];
    return {
      ...item,
      messages: [...prevMsgs, createdMsg]
    };
  });
  saveQuoteRequests(next);
  return createdMsg;
}

export function deleteQuoteRequest(id) {
  const list = getQuoteRequests();
  saveQuoteRequests(list.filter((r) => r.id !== id));
}

export function bulkDeleteQuoteRequests(ids) {
  const idSet = new Set(Array.isArray(ids) ? ids : []);
  const list = getQuoteRequests();
  saveQuoteRequests(list.filter((r) => !idSet.has(r.id)));
}

// ============================================================================
// IMAGE COMPRESSION & SYNC BACKUP UTILITIES
// ============================================================================

export function compressImageFile(file, { maxSide = 900, quality = 0.82 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith("image/")) {
      reject(new Error("Please choose a valid image file (PNG, JPG, WEBP)."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported or corrupted image file."));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL("image/webp", quality);
        if (!dataUrl.startsWith("data:image/webp")) {
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function exportStoreSnapshot() {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      catalogOverrides: getCatalogOverrides(),
      profiles: getLiveLeadershipProfiles(),
      requests: getQuoteRequests()
    },
    null,
    2
  );
}

export function importStoreSnapshot(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Invalid SVL sync snapshot JSON.");
  }
  if (parsed.catalogOverrides) {
    saveCatalogOverrides(parsed.catalogOverrides);
  }
  if (Array.isArray(parsed.profiles) && parsed.profiles.length === 3) {
    writeJsonStorage(PROFILES_KEY, parsed.profiles);
    notifyStoreChange("profiles");
  }
  if (Array.isArray(parsed.requests)) {
    saveQuoteRequests(parsed.requests);
  }
}
