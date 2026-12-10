import {
  COMPANY,
  buildCategoryUrl,
  buildProductUrl
} from "./slv-catalog.js";
import { escapeHtml, initSharedShell, addSavedQuoteItem } from "./shared-shell.js";
import { getLiveProductByParams, submitQuoteRequest } from "./svl-store.js";

initSharedShell({ activeNav: "products" });

const params = new URLSearchParams(window.location.search);
const { category, product } = getLiveProductByParams(params.get("cat"), params.get("id"));

document.title = `${product.name} — ${COMPANY.legalName}`;

const catUrl = buildCategoryUrl(category.slug);
const catBreadcrumb = document.getElementById("pdp-cat-breadcrumb");
const prodBreadcrumb = document.getElementById("pdp-prod-breadcrumb");
const catPill = document.getElementById("pdp-category-pill");
const titleEl = document.getElementById("pdp-title");
const mainImg = document.getElementById("pdp-main-img");
const thumbStrip = document.getElementById("pdp-thumb-strip");
const videoCard = document.getElementById("pdp-video-card");
const videoIframe = document.getElementById("pdp-video-iframe");
const quoteSubtitle = document.getElementById("pdp-quote-subtitle");

if (catBreadcrumb) {
  catBreadcrumb.textContent = category.title;
  catBreadcrumb.href = catUrl;
}
if (prodBreadcrumb) prodBreadcrumb.textContent = product.name;
if (catPill) {
  catPill.textContent = `${category.code} • ${category.title}`;
  catPill.href = catUrl;
}
if (titleEl) titleEl.textContent = product.name;
if (quoteSubtitle) quoteSubtitle.textContent = `Request price & dispatch availability for ${product.name}.`;

const images = product.galleryImages?.length ? product.galleryImages : [product.mainImage];
if (mainImg && images[0]) {
  mainImg.src = images[0];
  mainImg.alt = product.name;
}

if (thumbStrip && images.length > 0) {
  thumbStrip.innerHTML = images
    .map(
      (imgPath, idx) => `
      <button type="button" class="pdp-thumb-btn ${idx === 0 ? "is-active" : ""}" data-img="${escapeHtml(imgPath)}" aria-label="View angle ${idx + 1}">
        <img src="${escapeHtml(imgPath)}" alt="${escapeHtml(product.name)} view ${idx + 1}">
      </button>
    `
    )
    .join("");

  thumbStrip.querySelectorAll(".pdp-thumb-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (mainImg) mainImg.src = btn.dataset.img;
      thumbStrip.querySelectorAll(".pdp-thumb-btn").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
    });
  });
}

if (product.videoCode && videoCard && videoIframe) {
  videoCard.hidden = false;
  videoIframe.src = `https://www.youtube.com/embed/${encodeURIComponent(product.videoCode)}?rel=0`;
}

const pdpForm = document.getElementById("pdp-quote-form");
const pdpStatus = document.getElementById("pdp-q-status");
if (pdpForm) {
  pdpForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const buyer = document.getElementById("pdp-q-name")?.value.trim() || "Buyer";
    const buyerEmail = document.getElementById("pdp-q-email")?.value.trim() || "";
    const buyerPhone = document.getElementById("pdp-q-phone")?.value.trim() || "";
    const buyerNotes = document.getElementById("pdp-q-notes")?.value.trim() || "";

    addSavedQuoteItem(product.name);
    submitQuoteRequest({
      source: "Product Specification Page",
      customerName: buyer,
      email: buyerEmail,
      phone: buyerPhone,
      productId: product.id,
      productName: product.name,
      productCategory: category.title,
      productCategorySlug: category.slug,
      productImage: images[0] || product.mainImage || category.fallbackHeroImage,
      productPrice: product.price || "Price on Request",
      productUrl: buildProductUrl(category.slug, product.id),
      description: buyerNotes
    });

    if (pdpStatus) {
      pdpStatus.hidden = false;
      pdpStatus.textContent = `Quotation request for "${product.name}" registered for ${buyer}${buyerEmail ? ` (${buyerEmail})` : ""}. Call ${COMPANY.phone} for immediate dispatch terms.`;
    }
    pdpForm.reset();
  });
}

// Suggested Products in Same Category
const relatedSection = document.getElementById("pdp-related-section");
const relatedGrid = document.getElementById("pdp-related-grid");
const relatedAllLink = document.getElementById("pdp-related-all-link");
const relatedHeading = document.getElementById("pdp-related-heading");

if (relatedAllLink) relatedAllLink.href = catUrl;
if (relatedHeading) relatedHeading.textContent = `Suggested Products in ${category.title}`;

if (relatedGrid) {
  const siblings = category.models.filter((m) => m.id !== product.id).slice(0, 4);
  if (!siblings.length && relatedSection) {
    relatedSection.style.display = "none";
  } else {
    relatedGrid.innerHTML = siblings
      .map((m) => {
        const u = buildProductUrl(category.slug, m.id);
        return `
          <article class="product-card">
            <a href="${u}" target="_blank" rel="noopener noreferrer" class="product-thumb-box" title="Open ${escapeHtml(m.name)}">
              <img src="${escapeHtml(m.mainImage)}" alt="${escapeHtml(m.name)}" loading="lazy">
            </a>
            <div class="product-card-body">
              <span class="product-card-cat">${escapeHtml(category.title)}</span>
              <h3 class="product-card-title"><a href="${u}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.name)}</a></h3>
              <div class="product-card-footer">
                <a href="${u}" target="_blank" rel="noopener noreferrer" class="btn-view-product">
                  <span>View &amp; Request Quote</span>
                  <i class="fas fa-arrow-up-right-from-square"></i>
                </a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }
}
