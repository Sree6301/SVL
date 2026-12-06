import {
  CATEGORIES,
  getCategoryBySlug,
  buildCategoryUrl,
  buildProductUrl
} from "./slv-catalog.js";
import { escapeHtml, initSharedShell } from "./shared-shell.js";

const params = new URLSearchParams(window.location.search);
let slug = params.get("cat");
if (!slug) {
  const pathName = window.location.pathname.replace(/^\/+|\/+$/g, "");
  if (pathName && pathName !== "category.html") {
    slug = pathName.replace(/\.html?$/i, "");
  }
}

const slugsList = (slug || "").split(",").map((s) => s.trim()).filter(Boolean);
const isCombined = slugsList.length > 1;
const customTitle = params.get("title");
const baseCats = isCombined ? slugsList.map((s) => getCategoryBySlug(s)) : [getCategoryBySlug(slug)];

const activeCat = isCombined
  ? {
      ...baseCats[0],
      title: customTitle || baseCats.map((c) => c.title).join(" & "),
      tagline: baseCats.map((c) => c.shortName).join(" • "),
      introText: baseCats.map((c) => c.introText).join(" "),
      models: baseCats.flatMap((c) => c.models.map((m) => ({ ...m, _catSlug: c.slug, _catTitle: c.title })))
    }
  : {
      ...baseCats[0],
      title: customTitle || baseCats[0].title,
      models: baseCats[0].models.map((m) => ({ ...m, _catSlug: baseCats[0].slug, _catTitle: baseCats[0].title }))
    };

const activeNavKey =
  activeCat.slug === "power-tools"
    ? "accessories"
    : activeCat.slug === "components-parts"
      ? "components"
      : "products";

initSharedShell({ activeNav: activeNavKey });
document.title = `${activeCat.title} (${activeCat.models.length} Products) — SVL Machines`;

const breadcrumbTitle = document.getElementById("cat-breadcrumb-title");
const pageCode = document.getElementById("cat-page-code");
const pageTagline = document.getElementById("cat-page-tagline");
const pageTitle = document.getElementById("cat-page-title");
const pageIntro = document.getElementById("cat-page-intro");
const switchSelect = document.getElementById("cat-switch-select");
const sortSelect = document.getElementById("cat-sort-select");
const filterInput = document.getElementById("cat-filter-input");
const gridEl = document.getElementById("cat-products-grid");

if (breadcrumbTitle) breadcrumbTitle.textContent = activeCat.title;
if (pageCode) pageCode.textContent = `Division ${activeCat.code} / ${String(CATEGORIES.length).padStart(2, "0")} • ${activeCat.models.length} Products`;
if (pageTagline) pageTagline.textContent = activeCat.tagline;
if (pageTitle) pageTitle.textContent = activeCat.title;
if (pageIntro) pageIntro.textContent = activeCat.introText || activeCat.metaDescription;

if (switchSelect) {
  switchSelect.innerHTML = CATEGORIES.map(
    (c) => `<option value="${escapeHtml(c.slug)}" ${c.slug === activeCat.slug ? "selected" : ""}>${escapeHtml(c.code)}. ${escapeHtml(c.title)} (${c.models.length})</option>`
  ).join("");
  switchSelect.addEventListener("change", () => {
    window.location.href = buildCategoryUrl(switchSelect.value);
  });
}

function renderProducts() {
  if (!gridEl) return;
  const q = (filterInput?.value || "").trim().toLowerCase();
  const sortMode = sortSelect?.value || "default";

  let list = [...activeCat.models];
  if (q) {
    list = list.filter((m) => {
      const specTxt = (m.specs || []).map((s) => `${s.label} ${s.value}`).join(" ");
      return `${m.name} ${m.description} ${specTxt}`.toLowerCase().includes(q);
    });
  }

  if (sortMode === "price-asc") {
    list.sort((a, b) => (a.numericPrice ?? Number.MAX_SAFE_INTEGER) - (b.numericPrice ?? Number.MAX_SAFE_INTEGER));
  } else if (sortMode === "price-desc") {
    list.sort((a, b) => (b.numericPrice ?? -1) - (a.numericPrice ?? -1));
  } else if (sortMode === "name-asc") {
    list.sort((a, b) => a.name.localeCompare(b.name));
  }

  if (!list.length) {
    gridEl.innerHTML = `<p style="color:var(--text-muted);padding:20px 0;">No products matched "${escapeHtml(q)}" in ${escapeHtml(activeCat.title)}.</p>`;
    return;
  }

  gridEl.innerHTML = list
    .map((m) => {
      const mCatSlug = m._catSlug || activeCat.slug;
      const mCatTitle = m._catTitle || activeCat.title;
      const prodUrl = buildProductUrl(mCatSlug, m.id);
      const topSpecs = (m.specs || []).slice(0, 3);
      return `
        <article class="product-card">
          <a href="${prodUrl}" target="_blank" rel="noopener noreferrer" class="product-thumb-box" title="Open details for ${escapeHtml(m.name)} in new tab">
            <img src="${escapeHtml(m.mainImage)}" alt="${escapeHtml(m.name)}">
            ${m.videoCode ? `<span class="product-video-badge"><i class="fas fa-play"></i> Demo Video</span>` : ""}
          </a>
          <div class="product-card-body">
            <span class="product-card-cat">${escapeHtml(mCatTitle)}</span>
            <h2 class="product-card-title"><a href="${prodUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.name)}</a></h2>
            <div class="product-card-price">${escapeHtml(m.price)}${m.unit && !m.price.includes("/") && m.numericPrice ? ` <span style="font-size:11.5px;color:var(--text-muted);">/ ${escapeHtml(m.unit)}</span>` : ""}</div>
            ${
              topSpecs.length
                ? `<div class="product-mini-specs">${topSpecs
                    .map(
                      (s) =>
                        `<div class="product-mini-spec-row"><span>${escapeHtml(s.label)}</span><span>${escapeHtml(s.value)}</span></div>`
                    )
                    .join("")}</div>`
                : ""
            }
            <div class="product-card-footer">
              <a href="${prodUrl}" target="_blank" rel="noopener noreferrer" class="btn-view-product">
                <span>View Product Details</span>
                <i class="fas fa-arrow-up-right-from-square"></i>
              </a>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

renderProducts();
if (filterInput) filterInput.addEventListener("input", renderProducts);
if (sortSelect) sortSelect.addEventListener("change", renderProducts);
