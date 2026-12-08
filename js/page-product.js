import {
  COMPANY,
  getProductByParams,
  buildCategoryUrl
} from "./slv-catalog.js";
import { escapeHtml, initSharedShell, addSavedQuoteItem } from "./shared-shell.js";

initSharedShell({ activeNav: "products" });

const params = new URLSearchParams(window.location.search);
const { category, product } = getProductByParams(params.get("cat"), params.get("id"));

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
    addSavedQuoteItem(product.name);
    if (pdpStatus) {
      pdpStatus.hidden = false;
      pdpStatus.textContent = `Quotation request for "${product.name}" registered for ${buyer}. Call ${COMPANY.phone} for immediate dispatch terms.`;
    }
    pdpForm.reset();
  });
}
