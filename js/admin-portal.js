import { escapeHtml } from "./shared-shell.js";
import {
  REQUEST_STATUSES,
  addAdminNoteToRequest,
  addProductToCategory,
  compressImageFile,
  deleteProductsInCategory,
  deleteQuoteRequest,
  exportStoreSnapshot,
  getCatalogStats,
  getLiveCategories,
  getLiveCategoryBySlug,
  getLiveLeadershipProfiles,
  getQuoteRequests,
  importStoreSnapshot,
  resetCatalogOverrides,
  resetLeadershipProfiles,
  saveLeadershipProfile,
  subscribeStoreChanges,
  updateCategoryMeta,
  updateProductInCategory,
  updateQuoteRequestStatus
} from "./svl-store.js";

// Authorized admin credentials (tab-ephemeral session only; password verified via SHA-256 hex)
const ADMIN_EMAIL = "svlmachines@gmail.com";
const ADMIN_PW_HASH = "054233d47fdb0a491df81c1ed47aa652dcc84e5828e3a6e403bad77d000bd9f5";
const TAB_SESSION_KEY = "svl_admin_tab_session_v1";

// ============================================================================
// PURE-JS SHA-256 FALLBACK (FOR HTTP / NON-LOCALHOST CONTEXTS WITHOUT SUBTLE)
// ============================================================================
function sha256FallbackHex(ascii) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
  const maxWord = Math.pow(2, 32);
  let result = "";
  const words = [];
  const asciiBitLength = ascii.length * 8;
  let hash = sha256FallbackHex.h || [];
  let k = sha256FallbackHex.k || [];
  let primeCounter = k.length;
  const isComposite = {};

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
    }
  }
  sha256FallbackHex.h = hash;
  sha256FallbackHex.k = k;
  hash = hash.slice(0);

  ascii += "\x80";
  while ((ascii.length % 64) - 56) ascii += "\x00";
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
      hash.length = 8;
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? "0" : "") + b.toString(16);
    }
  }
  return result;
}

async function computeSha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  if (window.crypto?.subtle) {
    const digest = await window.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join("");
  return sha256FallbackHex(binary);
}

// ============================================================================
// ADMIN APPLICATION STATE
// ============================================================================
const uiState = {
  activeTab: "catalog",
  selectedCategorySlug: "agricultural",
  productSearchQuery: "",
  selectedProductIds: new Set(),
  pendingAddImages: [],
  editingProduct: null, // { slug, id, gallery: [] }
  quickReplaceTarget: null, // { slug, id }
  reqSearchQuery: "",
  reqStatusFilter: "all",
  reqCategoryFilter: "all",
  reqSourceFilter: "all",
  reqSortField: "date",
  reqSortDir: "desc",
  activeDetailRequestId: null
};

// ============================================================================
// DOM REFS & HELPERS
// ============================================================================
const authScreen = document.getElementById("admin-auth-screen");
const workspaceEl = document.getElementById("admin-workspace");
const loginForm = document.getElementById("admin-login-form");
const loginIdInput = document.getElementById("admin-login-id");
const loginPwInput = document.getElementById("admin-login-password");
const loginErrEl = document.getElementById("admin-auth-error");
const pwToggleBtn = document.getElementById("admin-pw-toggle");
const toastEl = document.getElementById("admin-toast");

let toastTimer = null;
function showToast(msg, isError = false) {
  if (!toastEl) return;
  window.clearTimeout(toastTimer);
  toastEl.hidden = false;
  toastEl.textContent = msg;
  toastEl.classList.toggle("is-error", isError);
  toastTimer = window.setTimeout(() => {
    toastEl.hidden = true;
  }, 3800);
}

function formatBytesKB(bytes) {
  if (!bytes) return "0 KB";
  const kb = bytes / 1024;
  return kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${Math.round(kb)} KB`;
}

function formatDateTime(iso) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

// ============================================================================
// EPHEMERAL TAB SESSION AUTHENTICATION
// ============================================================================
function hasActiveTabSession() {
  try {
    return Boolean(window.sessionStorage.getItem(TAB_SESSION_KEY));
  } catch {
    return false;
  }
}

function createTabSessionToken() {
  const bytes = new Uint8Array(16);
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("") || String(Date.now());
}

function syncAuthView() {
  const authed = hasActiveTabSession();
  if (authScreen) authScreen.hidden = authed;
  if (workspaceEl) workspaceEl.hidden = !authed;
  if (authed) {
    renderAllSections();
  }
}

function lockAndLogout() {
  try {
    window.sessionStorage.removeItem(TAB_SESSION_KEY);
  } catch {
    // Ignore storage removal errors
  }
  if (loginForm) loginForm.reset();
  if (loginIdInput) loginIdInput.value = "";
  if (loginPwInput) loginPwInput.value = "";
  if (loginErrEl) loginErrEl.hidden = true;
  syncAuthView();
}

if (pwToggleBtn && loginPwInput) {
  pwToggleBtn.addEventListener("click", () => {
    const show = loginPwInput.type === "password";
    loginPwInput.type = show ? "text" : "password";
    pwToggleBtn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    pwToggleBtn.innerHTML = `<i class="fas fa-${show ? "eye-slash" : "eye"}" aria-hidden="true"></i>`;
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const enteredId = (loginIdInput?.value || "").trim().toLowerCase();
    const enteredPw = loginPwInput?.value || "";

    if (!enteredId || !enteredPw) {
      if (loginErrEl) {
        loginErrEl.hidden = false;
        loginErrEl.textContent = "Please enter both Admin Login ID and Password.";
      }
      return;
    }

    const enteredHash = await computeSha256Hex(enteredPw);
    if (enteredId !== ADMIN_EMAIL || enteredHash !== ADMIN_PW_HASH) {
      if (loginErrEl) {
        loginErrEl.hidden = false;
        loginErrEl.textContent = "Invalid Admin ID or Password. Please verify your credentials.";
      }
      return;
    }

    if (loginErrEl) loginErrEl.hidden = true;
    try {
      window.sessionStorage.setItem(TAB_SESSION_KEY, createTabSessionToken());
    } catch {
      // Fallback for restricted storage
    }
    if (loginIdInput) loginIdInput.value = "";
    if (loginPwInput) loginPwInput.value = "";
    syncAuthView();
  });
}

document.getElementById("admin-logout-btn")?.addEventListener("click", lockAndLogout);
document.getElementById("admin-topbar-logout-btn")?.addEventListener("click", lockAndLogout);

// ============================================================================
// NAVIGATION & TOPBAR SWITCHING
// ============================================================================
const TAB_TITLES = {
  catalog: {
    kicker: "SECTION 01 • CATALOG MANAGEMENT",
    title: "Categories & Products Manager"
  },
  profiles: {
    kicker: "SECTION 02 • HOMEPAGE LEADERSHIP",
    title: "3 Permanent Profile Cards"
  },
  requests: {
    kicker: "SECTION 03 • CUSTOMER QUOTATIONS",
    title: "Quote Requests Portal"
  }
};

function switchAdminTab(tabName) {
  uiState.activeTab = tabName;
  document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.adminTab === tabName);
  });
  document.querySelectorAll(".admin-section").forEach((sec) => {
    const active = sec.id === `sec-${tabName}`;
    sec.hidden = !active;
    sec.classList.toggle("is-active", active);
  });
  const meta = TAB_TITLES[tabName] || TAB_TITLES.catalog;
  const kickerEl = document.getElementById("admin-topbar-kicker");
  const titleEl = document.getElementById("admin-topbar-title");
  if (kickerEl) kickerEl.textContent = meta.kicker;
  if (titleEl) titleEl.textContent = meta.title;
  document.getElementById("admin-sidebar")?.classList.remove("is-open");
}

document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchAdminTab(btn.dataset.adminTab));
});

document.getElementById("admin-mobile-menu-btn")?.addEventListener("click", () => {
  document.getElementById("admin-sidebar")?.classList.toggle("is-open");
});

// ============================================================================
// SECTION 1: CATEGORIES & PRODUCTS CRUD
// ============================================================================
function renderStatsAndBadges() {
  const stats = getCatalogStats();
  const requests = getQuoteRequests();

  const navProd = document.getElementById("nav-badge-products");
  const navReq = document.getElementById("nav-badge-requests");
  const storageEl = document.getElementById("admin-storage-used");
  if (navProd) navProd.textContent = String(stats.totalProducts);
  if (navReq) navReq.textContent = String(requests.length);
  if (storageEl) storageEl.textContent = formatBytesKB(stats.storageBytesUsed);

  const totalEl = document.getElementById("stat-total-products");
  const addedEl = document.getElementById("stat-custom-added");
  const editedEl = document.getElementById("stat-edited-count");
  const renamedEl = document.getElementById("stat-renamed-cats");
  const deletedEl = document.getElementById("stat-deleted-count");
  if (totalEl) totalEl.textContent = String(stats.totalProducts);
  if (addedEl) addedEl.textContent = `${stats.customAddedCount} custom added`;
  if (editedEl) editedEl.textContent = String(stats.editedCount);
  if (renamedEl) renamedEl.textContent = `${stats.renamedCatsCount} categories renamed`;
  if (deletedEl) deletedEl.textContent = String(stats.deletedCount);
}

function renderCategoryRail() {
  const listEl = document.getElementById("admin-cat-list");
  if (!listEl) return;
  const cats = getLiveCategories();
  listEl.innerHTML = cats
    .map(
      (c) => `
      <button type="button" class="admin-cat-btn ${c.slug === uiState.selectedCategorySlug ? "is-active" : ""}" data-cat-slug="${escapeHtml(c.slug)}">
        <div>
          <span class="admin-cat-btn-code">CATEGORY ${escapeHtml(c.code)}</span>
          <span class="admin-cat-btn-title">${escapeHtml(c.title)}</span>
        </div>
        <span class="admin-cat-btn-count">${c.models.length}</span>
      </button>
    `
    )
    .join("");

  listEl.querySelectorAll(".admin-cat-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      uiState.selectedCategorySlug = btn.dataset.catSlug;
      uiState.productSearchQuery = "";
      uiState.selectedProductIds.clear();
      const searchEl = document.getElementById("admin-prod-search");
      if (searchEl) searchEl.value = "";
      renderCatalogSection();
    });
  });
}

function renderPendingAddPreviews() {
  const strip = document.getElementById("new-prod-previews");
  if (!strip) return;
  if (!uiState.pendingAddImages.length) {
    strip.innerHTML = "";
    return;
  }
  strip.innerHTML = uiState.pendingAddImages
    .map(
      (src, idx) => `
      <div class="admin-thumb-chip ${idx === 0 ? "is-primary" : ""}" title="${idx === 0 ? "Primary Product Image" : "Gallery Image"}">
        <img src="${escapeHtml(src)}" alt="Preview ${idx + 1}">
        <button type="button" class="admin-thumb-remove" data-remove-idx="${idx}" aria-label="Remove image">&times;</button>
      </div>
    `
    )
    .join("");

  strip.querySelectorAll(".admin-thumb-remove").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.removeIdx);
      uiState.pendingAddImages = uiState.pendingAddImages.filter((_, i) => i !== idx);
      renderPendingAddPreviews();
    });
  });
}

function updateSelectionUi(visibleModels) {
  const count = uiState.selectedProductIds.size;
  const bulkBtn = document.getElementById("admin-bulk-delete-btn");
  const clearBtn = document.getElementById("admin-clear-sel-btn");
  const selSpan = document.getElementById("admin-sel-count");
  const selInlineSpan = document.getElementById("admin-sel-count-inline");

  if (selSpan) selSpan.textContent = String(count);
  if (selInlineSpan) selInlineSpan.textContent = String(count);
  if (bulkBtn) bulkBtn.disabled = count === 0;
  if (clearBtn) clearBtn.hidden = count === 0;

  const selectAllBtn = document.getElementById("admin-select-all-btn");
  if (selectAllBtn && visibleModels) {
    const allSelected =
      visibleModels.length > 0 && visibleModels.every((m) => uiState.selectedProductIds.has(m.id));
    selectAllBtn.querySelector("span").textContent = allSelected
      ? "Unselect All Visible"
      : "Select All Visible";
  }
}

function renderCatalogSection() {
  renderStatsAndBadges();
  renderCategoryRail();

  const activeCat = getLiveCategoryBySlug(uiState.selectedCategorySlug);
  const codeEl = document.getElementById("active-cat-code");
  const titleInput = document.getElementById("cat-edit-title");
  const taglineInput = document.getElementById("cat-edit-tagline");
  const targetPill = document.getElementById("add-prod-target-cat");

  if (codeEl) codeEl.textContent = `PRODUCT CATEGORY ${activeCat.code}`;
  if (titleInput) titleInput.value = activeCat.title;
  if (taglineInput) taglineInput.value = activeCat.tagline || "";
  if (targetPill) targetPill.textContent = activeCat.title;

  const q = uiState.productSearchQuery.trim().toLowerCase();
  const visible = activeCat.models.filter((m) =>
    !q || m.name.toLowerCase().includes(q) || (m.description || "").toLowerCase().includes(q)
  );

  const countLabel = document.getElementById("admin-prod-count-label");
  if (countLabel) {
    countLabel.textContent = `Showing ${visible.length} of ${activeCat.models.length} products in ${activeCat.title}`;
  }

  const grid = document.getElementById("admin-product-grid");
  if (!grid) return;

  if (!visible.length) {
    grid.innerHTML = `<div class="admin-empty-box" style="grid-column:1/-1;">No products matched "${escapeHtml(q)}" in this category. Add a new product above or clear your search filter.</div>`;
    updateSelectionUi(visible);
    return;
  }

  grid.innerHTML = visible
    .map((m) => {
      const checked = uiState.selectedProductIds.has(m.id);
      const imgCount = (m.galleryImages || []).length || 1;
      const badge = m._isCustom ? "CUSTOM" : m._isEdited ? "EDITED" : `${imgCount} IMG`;
      return `
        <article class="admin-prod-card ${checked ? "is-selected" : ""}" data-prod-id="${escapeHtml(m.id)}">
          <div class="admin-prod-card-top">
            <label class="admin-prod-checkbox-label" title="Select product">
              <input type="checkbox" class="admin-prod-check" data-prod-id="${escapeHtml(m.id)}" ${checked ? "checked" : ""}>
            </label>
            <span class="admin-prod-flag">${escapeHtml(badge)}</span>
            <img src="${escapeHtml(m.mainImage || activeCat.fallbackHeroImage)}" alt="${escapeHtml(m.name)}" loading="lazy">
          </div>
          <div class="admin-prod-card-body">
            <h4 class="admin-prod-name">${escapeHtml(m.name)}</h4>
            <div class="admin-prod-sub">${escapeHtml(m.price || "Price on Request")}</div>
            <div class="admin-prod-actions">
              <button type="button" class="admin-icon-action" data-action="quick-img" data-prod-id="${escapeHtml(m.id)}" title="Replace Primary Image">
                <i class="fas fa-image" aria-hidden="true"></i>
                <span>Replace Img</span>
              </button>
              <button type="button" class="admin-icon-action" data-action="edit" data-prod-id="${escapeHtml(m.id)}" title="Edit Name & Gallery">
                <i class="fas fa-pen" aria-hidden="true"></i>
                <span>Edit</span>
              </button>
              <button type="button" class="admin-icon-action is-delete" data-action="delete" data-prod-id="${escapeHtml(m.id)}" title="Delete Product">
                <i class="fas fa-trash" aria-hidden="true"></i>
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll(".admin-prod-check").forEach((cb) => {
    cb.addEventListener("change", () => {
      const pid = cb.dataset.prodId;
      if (cb.checked) uiState.selectedProductIds.add(pid);
      else uiState.selectedProductIds.delete(pid);
      cb.closest(".admin-prod-card")?.classList.toggle("is-selected", cb.checked);
      updateSelectionUi(visible);
    });
  });

  grid.querySelectorAll("[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.action;
      const pid = btn.dataset.prodId;
      if (action === "edit") {
        openEditProductModal(activeCat.slug, pid);
      } else if (action === "quick-img") {
        uiState.quickReplaceTarget = { slug: activeCat.slug, id: pid };
        const quickInput = document.getElementById("quick-replace-image-input");
        if (quickInput) {
          quickInput.value = "";
          quickInput.click();
        }
      } else if (action === "delete") {
        const target = activeCat.models.find((item) => item.id === pid);
        const ok = window.confirm(`Delete "${target?.name || pid}" from ${activeCat.title}?`);
        if (!ok) return;
        deleteProductsInCategory(activeCat.slug, [pid]);
        uiState.selectedProductIds.delete(pid);
        showToast(`Deleted "${target?.name || "product"}" from ${activeCat.title}.`);
        renderCatalogSection();
      }
    });
  });

  updateSelectionUi(visible);
}

// Rename Category Form
document.getElementById("admin-cat-rename-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const titleVal = document.getElementById("cat-edit-title")?.value.trim();
  const taglineVal = document.getElementById("cat-edit-tagline")?.value.trim();
  try {
    updateCategoryMeta(uiState.selectedCategorySlug, {
      title: titleVal,
      tagline: taglineVal
    });
    showToast(`Category renamed to "${titleVal}". Storefront updated.`);
    renderCatalogSection();
    renderRequestFilters();
  } catch (err) {
    showToast(err.message, true);
  }
});

// Add Product Form + Image Upload
document.getElementById("new-prod-images")?.addEventListener("change", async (e) => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  try {
    for (const file of files) {
      const dataUrl = await compressImageFile(file, { maxSide: 850, quality: 0.8 });
      uiState.pendingAddImages.push(dataUrl);
    }
    renderPendingAddPreviews();
  } catch (err) {
    showToast(err.message, true);
  }
  e.target.value = "";
});

document.getElementById("admin-add-product-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("new-prod-name")?.value.trim();
  const price = document.getElementById("new-prod-price")?.value.trim();
  const description = document.getElementById("new-prod-desc")?.value.trim();

  try {
    const added = addProductToCategory(uiState.selectedCategorySlug, {
      name,
      price,
      description,
      galleryImages: [...uiState.pendingAddImages]
    });
    e.target.reset();
    uiState.pendingAddImages = [];
    renderPendingAddPreviews();
    showToast(`Added "${added.name}" cleanly into catalog.`);
    renderCatalogSection();
  } catch (err) {
    showToast(err.message, true);
  }
});

// Search, Select All, Clear Selection, Multi-Select Delete
document.getElementById("admin-prod-search")?.addEventListener("input", (e) => {
  uiState.productSearchQuery = e.target.value;
  renderCatalogSection();
});

document.getElementById("admin-select-all-btn")?.addEventListener("click", () => {
  const activeCat = getLiveCategoryBySlug(uiState.selectedCategorySlug);
  const q = uiState.productSearchQuery.trim().toLowerCase();
  const visible = activeCat.models.filter((m) =>
    !q || m.name.toLowerCase().includes(q) || (m.description || "").toLowerCase().includes(q)
  );
  const allSelected =
    visible.length > 0 && visible.every((m) => uiState.selectedProductIds.has(m.id));
  if (allSelected) {
    visible.forEach((m) => uiState.selectedProductIds.delete(m.id));
  } else {
    visible.forEach((m) => uiState.selectedProductIds.add(m.id));
  }
  renderCatalogSection();
});

document.getElementById("admin-clear-sel-btn")?.addEventListener("click", () => {
  uiState.selectedProductIds.clear();
  renderCatalogSection();
});

document.getElementById("admin-bulk-delete-btn")?.addEventListener("click", () => {
  const ids = Array.from(uiState.selectedProductIds);
  if (!ids.length) return;
  const activeCat = getLiveCategoryBySlug(uiState.selectedCategorySlug);
  const ok = window.confirm(
    `Delete ${ids.length} selected product(s) from "${activeCat.title}"? This updates the live storefront.`
  );
  if (!ok) return;
  const deleted = deleteProductsInCategory(activeCat.slug, ids);
  uiState.selectedProductIds.clear();
  showToast(`Deleted ${deleted} product(s) from ${activeCat.title}.`);
  renderCatalogSection();
});

// One-Click Quick Image Replacement on Any Product Card
document.getElementById("quick-replace-image-input")?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  const target = uiState.quickReplaceTarget;
  uiState.quickReplaceTarget = null;
  if (!file || !target) return;

  try {
    const dataUrl = await compressImageFile(file, { maxSide: 850, quality: 0.82 });
    updateProductInCategory(target.slug, target.id, { mainImage: dataUrl });
    showToast("Product image replaced and synced to storefront.");
    renderCatalogSection();
  } catch (err) {
    showToast(err.message, true);
  }
  e.target.value = "";
});

document.getElementById("admin-reset-catalog-btn")?.addEventListener("click", () => {
  if (!window.confirm("Reset all category renames, custom added products, and deleted products back to factory catalog defaults?")) {
    return;
  }
  resetCatalogOverrides();
  uiState.selectedProductIds.clear();
  showToast("Catalog reset to factory defaults.");
  renderCatalogSection();
  renderRequestFilters();
});

// ============================================================================
// EDIT PRODUCT MODAL (NAME + GALLERY REPLACEMENT)
// ============================================================================
const editProdModal = document.getElementById("admin-edit-product-modal");

function renderEditProductGallery() {
  const grid = document.getElementById("edit-prod-gallery-grid");
  if (!grid || !uiState.editingProduct) return;
  const gallery = uiState.editingProduct.gallery;
  grid.innerHTML = gallery
    .map(
      (src, idx) => `
      <div class="admin-edit-gal-item ${idx === 0 ? "is-primary" : ""}">
        <img src="${escapeHtml(src)}" alt="Gallery ${idx + 1}" title="${idx === 0 ? "Primary image" : "Click to set primary"}" data-set-primary="${idx}">
        ${
          gallery.length > 1
            ? `<button type="button" class="admin-thumb-remove" data-remove-gal="${idx}" aria-label="Remove image">&times;</button>`
            : ""
        }
      </div>
    `
    )
    .join("");

  grid.querySelectorAll("[data-set-primary]").forEach((img) => {
    img.addEventListener("click", () => {
      const idx = Number(img.dataset.setPrimary);
      if (idx <= 0) return;
      const g = uiState.editingProduct.gallery;
      const chosen = g[idx];
      uiState.editingProduct.gallery = [chosen, ...g.filter((_, i) => i !== idx)];
      renderEditProductGallery();
    });
  });

  grid.querySelectorAll("[data-remove-gal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.removeGal);
      if (uiState.editingProduct.gallery.length <= 1) return;
      uiState.editingProduct.gallery = uiState.editingProduct.gallery.filter((_, i) => i !== idx);
      renderEditProductGallery();
    });
  });
}

function openEditProductModal(slug, prodId) {
  const cat = getLiveCategoryBySlug(slug);
  const prod = cat.models.find((m) => m.id === prodId);
  if (!prod) return;

  const gallery = prod.galleryImages?.length
    ? [...prod.galleryImages]
    : [prod.mainImage || cat.fallbackHeroImage];

  uiState.editingProduct = { slug, id: prodId, gallery };
  document.getElementById("edit-prod-modal-kicker").textContent = `EDIT PRODUCT • ${cat.title}`;
  document.getElementById("edit-prod-name").value = prod.name;
  document.getElementById("edit-prod-price").value = prod.price || "Price on Request";
  document.getElementById("edit-prod-desc").value = prod.description || "";
  renderEditProductGallery();
  if (editProdModal) editProdModal.hidden = false;
}

function closeEditProductModal() {
  if (editProdModal) editProdModal.hidden = true;
  uiState.editingProduct = null;
}

document.getElementById("edit-prod-modal-close")?.addEventListener("click", closeEditProductModal);
document.getElementById("edit-prod-cancel-btn")?.addEventListener("click", closeEditProductModal);
editProdModal?.addEventListener("click", (e) => {
  if (e.target === editProdModal) closeEditProductModal();
});

document.getElementById("edit-prod-replace-primary")?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file || !uiState.editingProduct) return;
  try {
    const dataUrl = await compressImageFile(file, { maxSide: 850, quality: 0.82 });
    const rest = uiState.editingProduct.gallery.slice(1);
    uiState.editingProduct.gallery = [dataUrl, ...rest];
    renderEditProductGallery();
  } catch (err) {
    showToast(err.message, true);
  }
  e.target.value = "";
});

document.getElementById("edit-prod-add-gallery")?.addEventListener("change", async (e) => {
  const files = Array.from(e.target.files || []);
  if (!files.length || !uiState.editingProduct) return;
  try {
    for (const file of files) {
      const dataUrl = await compressImageFile(file, { maxSide: 850, quality: 0.8 });
      uiState.editingProduct.gallery.push(dataUrl);
    }
    renderEditProductGallery();
  } catch (err) {
    showToast(err.message, true);
  }
  e.target.value = "";
});

document.getElementById("admin-edit-product-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!uiState.editingProduct) return;
  const { slug, id, gallery } = uiState.editingProduct;
  const name = document.getElementById("edit-prod-name")?.value.trim();
  const price = document.getElementById("edit-prod-price")?.value.trim();
  const description = document.getElementById("edit-prod-desc")?.value.trim();

  try {
    updateProductInCategory(slug, id, {
      name,
      price,
      description,
      mainImage: gallery[0],
      galleryImages: gallery
    });
    closeEditProductModal();
    showToast(`Updated "${name}" successfully.`);
    renderCatalogSection();
  } catch (err) {
    showToast(err.message, true);
  }
});

// ============================================================================
// SECTION 2: 3 PERMANENT HOMEPAGE PROFILE CARDS
// ============================================================================
function renderProfilesSection() {
  const grid = document.getElementById("admin-profiles-grid");
  if (!grid) return;
  const profiles = getLiveLeadershipProfiles();

  grid.innerHTML = profiles
    .map(
      (p, idx) => `
      <form class="admin-profile-editor" data-profile-slot="${idx}">
        <div class="admin-card-head" style="margin-bottom:4px;">
          <div>
            <span class="admin-kicker">PERMANENT CARD 0${idx + 1}</span>
            <h3>Profile Card ${idx + 1}</h3>
          </div>
          <span class="admin-permanent-note">Permanent</span>
        </div>

        <div class="admin-profile-photo-preview">
          ${
            p.image
              ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}">`
              : `<div class="admin-profile-empty-photo"><i class="fas fa-user-tie" aria-hidden="true"></i><span>No photo uploaded (empty card frame)</span></div>`
          }
          <span class="admin-profile-pill-preview">${escapeHtml(p.pill)}</span>
        </div>

        <div class="admin-profile-photo-actions">
          <label class="admin-btn-ghost admin-btn-sm admin-file-btn">
            <i class="fas fa-camera" aria-hidden="true"></i>
            <span>${p.image ? "Replace Photo" : "Add Photo"}</span>
            <input type="file" accept="image/*" data-prof-photo-input="${idx}" hidden>
          </label>
          <button type="button" class="admin-btn-danger admin-btn-sm" data-prof-clear-photo="${idx}" ${p.image ? "" : "disabled"}>
            <i class="fas fa-ban" aria-hidden="true"></i>
            <span>Remove Photo</span>
          </button>
        </div>

        <label class="admin-toggle-line">
          <input type="checkbox" data-prof-director="${idx}" ${p.isDirector ? "checked" : ""}>
          <span>Highlight card with Gold Managing Director border &amp; accent</span>
        </label>

        <div class="admin-field">
          <label for="prof-pill-${idx}">Top Badge Pill</label>
          <input type="text" id="prof-pill-${idx}" value="${escapeHtml(p.pill)}" required>
        </div>

        <div class="admin-field">
          <label for="prof-name-${idx}">Full Name / Card Title</label>
          <input type="text" id="prof-name-${idx}" value="${escapeHtml(p.name)}" required>
        </div>

        <div class="admin-field">
          <label for="prof-desig-${idx}">Designation / Subtitle</label>
          <input type="text" id="prof-desig-${idx}" value="${escapeHtml(p.designation)}">
        </div>

        <div class="admin-field">
          <label for="prof-desc-${idx}">Description (Optional)</label>
          <textarea id="prof-desc-${idx}" rows="2" placeholder="Optional brief profile summary shown on homepage...">${escapeHtml(p.description)}</textarea>
        </div>

        <div class="admin-field">
          <label>Tags (${p.tags.length})</label>
          <div class="admin-tags-box" id="prof-tags-box-${idx}">
            ${p.tags
              .map(
                (tag, tIdx) => `
                <span class="admin-tag-chip">
                  <span>${escapeHtml(tag)}</span>
                  <button type="button" data-prof-del-tag="${idx}" data-tag-idx="${tIdx}" aria-label="Remove tag">&times;</button>
                </span>`
              )
              .join("")}
          </div>
          <div class="admin-tag-add-row">
            <input type="text" id="prof-new-tag-${idx}" placeholder="Add tag...">
            <button type="button" class="admin-btn-ghost admin-btn-sm" data-prof-add-tag="${idx}">Add Tag</button>
          </div>
        </div>

        <button type="submit" class="admin-btn-primary admin-btn-full">
          <i class="fas fa-floppy-disk" aria-hidden="true"></i>
          <span>Save Card ${idx + 1}</span>
        </button>
      </form>
    `
    )
    .join("");

  const readProfileDraft = (slotIdx) => ({
    pill: document.getElementById(`prof-pill-${slotIdx}`)?.value.trim(),
    name: document.getElementById(`prof-name-${slotIdx}`)?.value.trim(),
    designation: document.getElementById(`prof-desig-${slotIdx}`)?.value.trim(),
    description: document.getElementById(`prof-desc-${slotIdx}`)?.value.trim(),
    isDirector: Boolean(grid.querySelector(`[data-prof-director="${slotIdx}"]`)?.checked)
  });

  // Bind photo upload & clear (preserve unsaved text fields in the same card)
  grid.querySelectorAll("[data-prof-photo-input]").forEach((input) => {
    input.addEventListener("change", async () => {
      const slotIdx = Number(input.dataset.profPhotoInput);
      const file = input.files?.[0];
      if (!file) return;
      try {
        const draft = readProfileDraft(slotIdx);
        const dataUrl = await compressImageFile(file, { maxSide: 720, quality: 0.84 });
        saveLeadershipProfile(slotIdx, { ...draft, image: dataUrl });
        showToast(`Profile Card ${slotIdx + 1} photo updated.`);
        renderProfilesSection();
      } catch (err) {
        showToast(err.message, true);
      }
      input.value = "";
    });
  });

  grid.querySelectorAll("[data-prof-clear-photo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const slotIdx = Number(btn.dataset.profClearPhoto);
      saveLeadershipProfile(slotIdx, { ...readProfileDraft(slotIdx), image: "" });
      showToast(`Removed photo from Profile Card ${slotIdx + 1}.`);
      renderProfilesSection();
    });
  });

  // Bind tag add & remove (preserve unsaved text fields + Enter key support)
  grid.querySelectorAll("[data-prof-del-tag]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const slotIdx = Number(btn.dataset.profDelTag);
      const tagIdx = Number(btn.dataset.tagIdx);
      const card = getLiveLeadershipProfiles()[slotIdx];
      const nextTags = card.tags.filter((_, i) => i !== tagIdx);
      saveLeadershipProfile(slotIdx, { ...readProfileDraft(slotIdx), tags: nextTags });
      renderProfilesSection();
    });
  });

  const handleAddTag = (slotIdx) => {
    const inp = document.getElementById(`prof-new-tag-${slotIdx}`);
    const val = inp?.value.trim();
    if (!val) return;
    const card = getLiveLeadershipProfiles()[slotIdx];
    const draft = readProfileDraft(slotIdx);
    const nextTags = card.tags.includes(val) ? card.tags : [...card.tags, val];
    saveLeadershipProfile(slotIdx, { ...draft, tags: nextTags });
    renderProfilesSection();
  };

  grid.querySelectorAll("[data-prof-add-tag]").forEach((btn) => {
    btn.addEventListener("click", () => handleAddTag(Number(btn.dataset.profAddTag)));
  });

  grid.querySelectorAll("[id^='prof-new-tag-']").forEach((inp) => {
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const slotIdx = Number(inp.id.replace("prof-new-tag-", ""));
        handleAddTag(slotIdx);
      }
    });
  });

  // Bind Save Profile Form
  grid.querySelectorAll("[data-profile-slot]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const slotIdx = Number(form.dataset.profileSlot);
      const pill = document.getElementById(`prof-pill-${slotIdx}`)?.value.trim();
      const name = document.getElementById(`prof-name-${slotIdx}`)?.value.trim();
      const designation = document.getElementById(`prof-desig-${slotIdx}`)?.value.trim();
      const description = document.getElementById(`prof-desc-${slotIdx}`)?.value.trim();
      const pendingTag = document.getElementById(`prof-new-tag-${slotIdx}`)?.value.trim();
      const isDirector = Boolean(
        form.querySelector(`[data-prof-director="${slotIdx}"]`)?.checked
      );
      const currentTags = getLiveLeadershipProfiles()[slotIdx].tags || [];
      const nextTags =
        pendingTag && !currentTags.includes(pendingTag)
          ? [...currentTags, pendingTag]
          : currentTags;

      try {
        saveLeadershipProfile(slotIdx, {
          pill,
          name,
          designation,
          description,
          isDirector,
          tags: nextTags
        });
        showToast(`Saved Profile Card ${slotIdx + 1}. Homepage updated.`);
        renderProfilesSection();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

document.getElementById("admin-reset-profiles-btn")?.addEventListener("click", () => {
  if (!window.confirm("Reset all 3 permanent homepage profile cards back to default values?")) return;
  resetLeadershipProfiles();
  showToast("Homepage profile cards reset to defaults.");
  renderProfilesSection();
});

// ============================================================================
// SECTION 3: CUSTOMER QUOTE REQUESTS PORTAL & ASC/DESC SORT DROPDOWN
// ============================================================================
const SORT_LABELS = {
  date: "Date Requested",
  customerName: "Customer Name",
  productName: "Product Name",
  productCategory: "Product Category",
  status: "Status"
};

function renderRequestFilters() {
  const catSel = document.getElementById("req-filter-category");
  if (!catSel) return;
  const currentVal = uiState.reqCategoryFilter;
  const cats = getLiveCategories();
  catSel.innerHTML =
    `<option value="all">All Categories</option>` +
    cats.map((c) => `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.code)}. ${escapeHtml(c.title)}</option>`).join("");
  catSel.value = currentVal;
}

function syncSortDropdownUi() {
  const fieldLabel = SORT_LABELS[uiState.reqSortField] || "Date Requested";
  const dirWord = uiState.reqSortDir === "asc" ? "Asc" : "Desc";
  const arrow = uiState.reqSortDir === "asc" ? "↑" : "↓";

  const triggerLabel = document.getElementById("req-sort-label");
  const summaryEl = document.getElementById("req-sort-summary");
  const iconEl = document.getElementById("req-sort-icon");
  if (triggerLabel) triggerLabel.textContent = `Sort: ${fieldLabel} (${arrow} ${dirWord})`;
  if (summaryEl) {
    summaryEl.textContent = `Sorted by ${fieldLabel} (${uiState.reqSortDir === "asc" ? "Ascending" : "Descending"})`;
  }
  if (iconEl) {
    iconEl.className = `fas ${uiState.reqSortDir === "asc" ? "fa-arrow-down-short-wide" : "fa-arrow-up-wide-short"}`;
  }

  document.querySelectorAll(".admin-sort-option").forEach((opt) => {
    const f = opt.dataset.sortField;
    const isActive = f === uiState.reqSortField;
    opt.classList.toggle("is-active", isActive);
    const badge = opt.querySelector("[data-dir-badge]");
    if (badge) {
      badge.textContent = isActive ? `${arrow} ${dirWord}` : "Asc / Desc";
    }
  });
}

function getFilteredSortedRequests() {
  const all = getQuoteRequests();
  const q = uiState.reqSearchQuery.trim().toLowerCase();

  const filtered = all.filter((req) => {
    if (uiState.reqStatusFilter !== "all" && req.status !== uiState.reqStatusFilter) return false;
    if (uiState.reqCategoryFilter !== "all" && req.productCategorySlug !== uiState.reqCategoryFilter) {
      return false;
    }
    if (uiState.reqSourceFilter !== "all" && req.source !== uiState.reqSourceFilter) return false;
    if (q) {
      const hay = `${req.id} ${req.customerName} ${req.email} ${req.phone} ${req.company} ${req.location} ${req.productName} ${req.productCategory} ${req.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const factor = uiState.reqSortDir === "asc" ? 1 : -1;
  return [...filtered].sort((a, b) => {
    let cmp = 0;
    switch (uiState.reqSortField) {
      case "date":
        cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        break;
      case "customerName":
        cmp = (a.customerName || "").localeCompare(b.customerName || "");
        break;
      case "productName":
        cmp = (a.productName || "").localeCompare(b.productName || "");
        break;
      case "productCategory":
        cmp = (a.productCategory || "").localeCompare(b.productCategory || "");
        break;
      case "status":
        cmp = (a.status || "").localeCompare(b.status || "");
        break;
      default:
        cmp = 0;
    }
    return cmp * factor;
  });
}

function renderRequestsSection() {
  renderStatsAndBadges();
  renderRequestFilters();
  syncSortDropdownUi();

  const all = getQuoteRequests();
  const statsStrip = document.getElementById("requests-stats-strip");
  if (statsStrip) {
    const newCount = all.filter((r) => r.status === "New").length;
    const reviewCount = all.filter((r) => r.status === "In Review").length;
    const quotedCount = all.filter((r) => r.status === "Quoted" || r.status === "Closed").length;

    statsStrip.innerHTML = `
      <article class="admin-stat-card">
        <span class="admin-stat-label">Total Quote Requests</span>
        <strong class="admin-stat-value tabular-nums">${all.length}</strong>
        <span class="admin-stat-sub">Synced live from storefront forms</span>
      </article>
      <article class="admin-stat-card">
        <span class="admin-stat-label">New Inquiries</span>
        <strong class="admin-stat-value tabular-nums" style="color:var(--gold);">${newCount}</strong>
        <span class="admin-stat-sub">Awaiting engineering review</span>
      </article>
      <article class="admin-stat-card">
        <span class="admin-stat-label">In Review</span>
        <strong class="admin-stat-value tabular-nums" style="color:var(--cyan);">${reviewCount}</strong>
        <span class="admin-stat-sub">Active sourcing &amp; pricing</span>
      </article>
      <article class="admin-stat-card">
        <span class="admin-stat-label">Quoted / Closed</span>
        <strong class="admin-stat-value tabular-nums" style="color:#4ADE80;">${quotedCount}</strong>
        <span class="admin-stat-sub">Quotations dispatched</span>
      </article>
    `;
  }

  const sorted = getFilteredSortedRequests();
  const countEl = document.getElementById("req-visible-count");
  if (countEl) {
    countEl.textContent = `Showing ${sorted.length} of ${all.length} Quote Request(s)`;
  }

  const listEl = document.getElementById("admin-requests-list");
  if (!listEl) return;

  if (!sorted.length) {
    listEl.innerHTML = `<div class="admin-empty-box">No customer quote requests matched your active filters.</div>`;
    return;
  }

  listEl.innerHTML = sorted
    .map((req) => {
      const statusCls = `status-${String(req.status || "New").toLowerCase().replace(/\s+/g, "-")}`;
      const msgCount = (req.messages || []).length || 1;
      const thumbSrc = req.productImage || "assets/favicon.png";
      return `
        <article class="admin-request-row" data-req-id="${escapeHtml(req.id)}">
          <div class="admin-req-customer-col">
            <div class="admin-req-top-meta">
              <span class="admin-req-id">${escapeHtml(req.id)}</span>
              <span class="admin-req-status-pill ${statusCls}">${escapeHtml(req.status)}</span>
              <span class="admin-req-date">${escapeHtml(req.source || "Storefront Quote")}</span>
            </div>
            <h4>${escapeHtml(req.customerName)}</h4>
            <div class="admin-req-contact-line">
              <span><i class="fas fa-envelope" aria-hidden="true"></i> ${escapeHtml(req.email || "—")}</span>
              <span><i class="fas fa-phone" aria-hidden="true"></i> ${escapeHtml(req.phone || "—")}</span>
              ${req.location ? `<span><i class="fas fa-location-dot" aria-hidden="true"></i> ${escapeHtml(req.location)}</span>` : ""}
            </div>
            <p class="admin-req-msg-preview">${escapeHtml(req.description || "No description provided.")}</p>
          </div>

          <div class="admin-req-product-col">
            <div class="admin-req-product-box">
              <img src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(req.productName || "Requested Product")}">
              <div style="min-width:0;">
                <div class="admin-req-prod-name">${escapeHtml(req.productName || "General Equipment Inquiry")}</div>
                <div class="admin-req-prod-cat">${escapeHtml(req.productCategory || "Machinery")}</div>
              </div>
            </div>
          </div>

          <div class="admin-req-actions-col">
            <span class="admin-req-date tabular-nums">${escapeHtml(formatDateTime(req.createdAt))}</span>
            <button type="button" class="admin-btn-primary admin-btn-sm" data-open-req="${escapeHtml(req.id)}">
              <i class="fas fa-user-check" aria-hidden="true"></i>
              <span>View Full Details (${msgCount})</span>
            </button>
          </div>
        </article>
      `;
    })
    .join("");

  listEl.querySelectorAll("[data-open-req]").forEach((btn) => {
    btn.addEventListener("click", () => openRequestDetailModal(btn.dataset.openReq));
  });
}

// Custom Sort Dropdown (clicking active option toggles Asc <-> Desc cleanly)
const sortDropdownEl = document.getElementById("req-sort-dropdown");
const sortTriggerBtn = document.getElementById("req-sort-trigger");
const sortMenuEl = document.getElementById("req-sort-menu");

sortTriggerBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  const nextOpen = sortMenuEl.hidden;
  sortMenuEl.hidden = !nextOpen;
  sortTriggerBtn.setAttribute("aria-expanded", String(nextOpen));
});

document.querySelectorAll(".admin-sort-option").forEach((opt) => {
  opt.addEventListener("click", () => {
    const field = opt.dataset.sortField;
    if (uiState.reqSortField === field) {
      uiState.reqSortDir = uiState.reqSortDir === "asc" ? "desc" : "asc";
    } else {
      uiState.reqSortField = field;
      uiState.reqSortDir = "asc";
    }
    if (sortMenuEl) sortMenuEl.hidden = true;
    sortTriggerBtn?.setAttribute("aria-expanded", "false");
    renderRequestsSection();
  });
});

document.addEventListener("click", (e) => {
  if (sortDropdownEl && !sortDropdownEl.contains(e.target) && sortMenuEl && !sortMenuEl.hidden) {
    sortMenuEl.hidden = true;
    sortTriggerBtn?.setAttribute("aria-expanded", "false");
  }
});

document.getElementById("req-search-input")?.addEventListener("input", (e) => {
  uiState.reqSearchQuery = e.target.value;
  renderRequestsSection();
});
document.getElementById("req-filter-status")?.addEventListener("change", (e) => {
  uiState.reqStatusFilter = e.target.value;
  renderRequestsSection();
});
document.getElementById("req-filter-category")?.addEventListener("change", (e) => {
  uiState.reqCategoryFilter = e.target.value;
  renderRequestsSection();
});
document.getElementById("req-filter-source")?.addEventListener("change", (e) => {
  uiState.reqSourceFilter = e.target.value;
  renderRequestsSection();
});

// ============================================================================
// CUSTOMER FULL DETAILS & MESSAGES MODAL
// ============================================================================
const reqDetailModal = document.getElementById("admin-request-detail-modal");

function openRequestDetailModal(reqId) {
  const req = getQuoteRequests().find((r) => r.id === reqId);
  if (!req || !reqDetailModal) return;
  uiState.activeDetailRequestId = reqId;

  document.getElementById("req-detail-kicker").textContent = `${req.id} • ${req.source || "Storefront"}`;
  document.getElementById("req-detail-title").textContent = `${req.customerName} — Full Quote Profile`;

  const body = document.getElementById("req-detail-body");
  const msgs = Array.isArray(req.messages) && req.messages.length
    ? req.messages
    : [{ id: "init", sender: "customer", author: req.customerName, text: req.description, timestamp: req.createdAt }];

  body.innerHTML = `
    <div class="admin-detail-grid-2">
      <div class="admin-detail-box">
        <h4>Customer Profile</h4>
        <dl class="admin-detail-dl">
          <div><dt>Full Name</dt><dd>${escapeHtml(req.customerName)}</dd></div>
          <div><dt>Email</dt><dd><a href="mailto:${escapeHtml(req.email)}" style="color:var(--cyan);">${escapeHtml(req.email || "—")}</a></dd></div>
          <div><dt>Phone</dt><dd><a href="tel:${escapeHtml(req.phone)}" style="color:var(--cyan);">${escapeHtml(req.phone || "—")}</a></dd></div>
          <div><dt>Company</dt><dd>${escapeHtml(req.company || "Not specified")}</dd></div>
          <div><dt>Location</dt><dd>${escapeHtml(req.location || "See description below")}</dd></div>
          <div><dt>Received</dt><dd class="tabular-nums">${escapeHtml(formatDateTime(req.createdAt))}</dd></div>
          <div>
            <dt>Status</dt>
            <dd>
              <select id="detail-status-select" class="admin-select" style="min-height:36px;">
                ${REQUEST_STATUSES.map((st) => `<option value="${st}" ${req.status === st ? "selected" : ""}>${st}</option>`).join("")}
              </select>
            </dd>
          </div>
        </dl>
      </div>

      <div class="admin-detail-box">
        <h4>Requested Product Details</h4>
        <div class="admin-req-product-box" style="margin-bottom:12px;">
          <img src="${escapeHtml(req.productImage || "assets/favicon.png")}" alt="${escapeHtml(req.productName || "Product")}" style="width:76px;height:76px;">
          <div>
            <div class="admin-req-prod-name" style="font-size:15px;">${escapeHtml(req.productName || "General Equipment Inquiry")}</div>
            <div class="admin-req-prod-cat" style="margin-top:3px;">${escapeHtml(req.productCategory || "Machinery")}</div>
            <div style="font-size:12px;color:var(--cyan);margin-top:3px;">${escapeHtml(req.productPrice || "Price on Request")}</div>
          </div>
        </div>
        ${
          req.productUrl
            ? `<a href="${escapeHtml(req.productUrl)}" target="_blank" rel="noopener noreferrer" class="admin-btn-ghost admin-btn-sm">
                <i class="fas fa-up-right-from-square" aria-hidden="true"></i>
                <span>Open Product Specification Sheet</span>
              </a>`
            : ""
        }
        <div style="margin-top:12px;">
          <strong style="font-size:12px;color:var(--text-muted);display:block;margin-bottom:4px;">Submitted Inquiry / Specifications:</strong>
          <p style="font-size:13.5px;color:var(--white);line-height:1.5;">${escapeHtml(req.description || "No additional notes provided.")}</p>
        </div>
      </div>
    </div>

    <div class="admin-detail-box">
      <h4>Customer Messages &amp; Follow-Up History (${msgs.length})</h4>
      <div class="admin-msg-thread">
        ${msgs
          .map(
            (m) => `
            <div class="admin-msg-bubble ${m.sender === "admin" ? "is-admin" : ""}">
              <div class="admin-msg-meta">
                <span>${escapeHtml(m.author || (m.sender === "admin" ? "SVL Admin" : req.customerName))}</span>
                <span class="tabular-nums">${escapeHtml(formatDateTime(m.timestamp))}</span>
              </div>
              <div style="font-size:13.5px;color:var(--text-body);">${escapeHtml(m.text)}</div>
            </div>
          `
          )
          .join("")}
      </div>

      <form id="detail-add-msg-form" style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;">
        <input
          type="text"
          id="detail-msg-input"
          placeholder="Add internal follow-up note or quotation response..."
          style="flex:1 1 260px;background:rgba(8,22,42,0.92);border:1px solid var(--line-strong);border-radius:10px;padding:10px 12px;color:#fff;font-size:13.5px;"
          required
        >
        <button type="submit" class="admin-btn-primary admin-btn-sm">
          <i class="fas fa-paper-plane" aria-hidden="true"></i>
          <span>Add Message</span>
        </button>
      </form>
    </div>

    <div class="admin-modal-footer">
      <button type="button" class="admin-btn-danger admin-btn-sm" id="detail-delete-req-btn">
        <i class="fas fa-trash" aria-hidden="true"></i>
        <span>Delete Request</span>
      </button>
      <button type="button" class="admin-btn-primary admin-btn-sm" id="detail-done-btn">Done</button>
    </div>
  `;

  body.querySelector("#detail-status-select")?.addEventListener("change", (e) => {
    updateQuoteRequestStatus(req.id, e.target.value);
    showToast(`Status updated to "${e.target.value}".`);
    renderRequestsSection();
  });

  body.querySelector("#detail-add-msg-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = body.querySelector("#detail-msg-input");
    if (!inp?.value.trim()) return;
    addAdminNoteToRequest(req.id, inp.value.trim());
    openRequestDetailModal(req.id);
    renderRequestsSection();
  });

  body.querySelector("#detail-delete-req-btn")?.addEventListener("click", () => {
    if (!window.confirm(`Delete quote request ${req.id} from ${req.customerName}?`)) return;
    deleteQuoteRequest(req.id);
    closeRequestDetailModal();
    showToast(`Deleted request ${req.id}.`);
    renderRequestsSection();
  });

  body.querySelector("#detail-done-btn")?.addEventListener("click", closeRequestDetailModal);

  reqDetailModal.hidden = false;
}

function closeRequestDetailModal() {
  if (reqDetailModal) reqDetailModal.hidden = true;
  uiState.activeDetailRequestId = null;
}

document.getElementById("req-detail-close")?.addEventListener("click", closeRequestDetailModal);
reqDetailModal?.addEventListener("click", (e) => {
  if (e.target === reqDetailModal) closeRequestDetailModal();
});

// ============================================================================
// BACKUP EXPORT / IMPORT SYNC
// ============================================================================
document.getElementById("admin-export-json")?.addEventListener("click", () => {
  const blob = new Blob([exportStoreSnapshot()], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `svl-admin-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Exported SVL storefront & requests JSON backup.");
});

document.getElementById("admin-import-json")?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    importStoreSnapshot(text);
    renderAllSections();
    showToast("Imported SVL sync snapshot cleanly.");
  } catch (err) {
    showToast(err.message, true);
  }
  e.target.value = "";
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeEditProductModal();
    closeRequestDetailModal();
  }
});

// ============================================================================
// INIT & CROSS-TAB LIVE SYNC
// ============================================================================
function renderAllSections() {
  renderCatalogSection();
  renderProfilesSection();
  renderRequestsSection();
}

subscribeStoreChanges(() => {
  if (hasActiveTabSession()) {
    renderAllSections();
  }
});

syncAuthView();
