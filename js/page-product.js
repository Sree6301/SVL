import {
  COMPANY,
  getProductByParams,
  buildCategoryUrl,
  buildProductUrl
} from "./slv-catalog.js";
import { escapeHtml, initSharedShell, addSavedQuoteItem } from "./shared-shell.js";

initSharedShell({ activeNav: "products" });

const params = new URLSearchParams(window.location.search);
const { category, product } = getProductByParams(params.get("cat"), params.get("id"));

const priceDisplay =
  product.price && product.unit && !product.price.includes("/") && product.numericPrice
    ? `${product.price} / ${product.unit}`
    : product.price;

document.title = `${product.name} (${priceDisplay}) — ${COMPANY.legalName}`;

const catUrl = buildCategoryUrl(category.slug);
const catBreadcrumb = document.getElementById("pdp-cat-breadcrumb");
const prodBreadcrumb = document.getElementById("pdp-prod-breadcrumb");
const catPill = document.getElementById("pdp-category-pill");
const titleEl = document.getElementById("pdp-title");
const priceEl = document.getElementById("pdp-price");
const tierEl = document.getElementById("pdp-price-tier");
const mainImg = document.getElementById("pdp-main-img");
const thumbStrip = document.getElementById("pdp-thumb-strip");
const videoCard = document.getElementById("pdp-video-card");
const videoIframe = document.getElementById("pdp-video-iframe");
const specTable = document.getElementById("pdp-spec-table");
const descEl = document.getElementById("pdp-description");
const stdsEl = document.getElementById("pdp-standards");
const commercialTable = document.getElementById("pdp-commercial-table");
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
if (priceEl) priceEl.textContent = priceDisplay;
if (tierEl) tierEl.textContent = product.priceTier || "Industrial Equipment";
if (quoteSubtitle) quoteSubtitle.textContent = `Model: ${product.name} • Reference Price: ${priceDisplay}`;

// Gallery setup (deduplicated local images)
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

if (specTable) {
  if (product.specs && product.specs.length > 0) {
    specTable.innerHTML = `<tbody>${product.specs
      .map((s) => `<tr><th>${escapeHtml(s.label)}</th><td>${escapeHtml(s.value)}</td></tr>`)
      .join("")}</tbody>`;
  } else {
    specTable.innerHTML = `<tbody>
      <tr><th>Category</th><td>${escapeHtml(category.title)}</td></tr>
      <tr><th>Supply Model</th><td>${escapeHtml(product.name)}</td></tr>
      <tr><th>Pricing Unit</th><td>${escapeHtml(product.unit || "Unit")}</td></tr>
      <tr><th>Supplier</th><td>${escapeHtml(COMPANY.legalName)}</td></tr>
    </tbody>`;
  }
}

if (descEl) descEl.textContent = product.description;

if (stdsEl) {
  if (product.standards && product.standards.length > 0) {
    stdsEl.innerHTML = product.standards.map((st) => `<span class="std-chip">${escapeHtml(st)} Compliant</span>`).join("");
  } else {
    stdsEl.innerHTML = `<span class="std-chip">Quality Inspected</span><span class="std-chip">Industrial Grade</span>`;
  }
}

if (commercialTable) {
  const isHeavyDiv = ["construction", "commercial-vehicles", "recycling-waste", "industrial"].includes(category.slug);
  commercialTable.innerHTML = `<tbody>
    <tr><th>Supplier Legal Name</th><td>${escapeHtml(COMPANY.legalName)} (${escapeHtml(COMPANY.gstin)})</td></tr>
    <tr><th>Price Structure &amp; Quote</th><td>${escapeHtml(priceDisplay)} (${escapeHtml(product.priceTier || "Industrial Quotation")})</td></tr>
    <tr><th>Dispatch &amp; Freight Logistics</th><td>${escapeHtml(category.freightNote || (isHeavyDiv ? "Ro-Ro / Containerized Breakbulk Ocean & Road Freight" : "Protected Export Crating • Road / Air Freight"))}</td></tr>
    <tr><th>Accepted Payment Modes</th><td>${escapeHtml(COMPANY.paymentModes.join(", "))}</td></tr>
    <tr><th>Official Bankers</th><td>${escapeHtml(COMPANY.bankers.join(" & "))}</td></tr>
  </tbody>`;
}

// Inline PDP Quote Form
const pdpForm = document.getElementById("pdp-quote-form");
const pdpStatus = document.getElementById("pdp-q-status");
if (pdpForm) {
  pdpForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const buyer = document.getElementById("pdp-q-name")?.value.trim() || "Buyer";
    addSavedQuoteItem(product.name);
    if (pdpStatus) {
      pdpStatus.hidden = false;
      pdpStatus.textContent = `Quotation request for "${product.name}" (${priceDisplay}) registered for ${buyer}. Call ${COMPANY.phone} for immediate dispatch terms.`;
    }
    pdpForm.reset();
  });
}

// Related Products
const relatedGrid = document.getElementById("pdp-related-grid");
const relatedAllLink = document.getElementById("pdp-related-all-link");
const relatedHeading = document.getElementById("pdp-related-heading");

if (relatedAllLink) relatedAllLink.href = catUrl;
if (relatedHeading) relatedHeading.textContent = `More Instruments in ${category.title}`;

if (relatedGrid) {
  const siblings = category.models.filter((m) => m.id !== product.id).slice(0, 4);
  if (!siblings.length) {
    document.getElementById("pdp-related-section").style.display = "none";
  } else {
    relatedGrid.innerHTML = siblings
      .map((m) => {
        const u = buildProductUrl(category.slug, m.id);
        return `
          <article class="product-card">
            <a href="${u}" target="_blank" rel="noopener noreferrer" class="product-thumb-box">
              <img src="${escapeHtml(m.mainImage)}" alt="${escapeHtml(m.name)}" loading="lazy">
            </a>
            <div class="product-card-body">
              <span class="product-card-cat">${escapeHtml(category.title)}</span>
              <h3 class="product-card-title"><a href="${u}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.name)}</a></h3>
              <div class="product-card-price">${escapeHtml(m.price)}</div>
              <div class="product-card-footer">
                <a href="${u}" target="_blank" rel="noopener noreferrer" class="btn-view-product"><span>Open Product Page</span><i class="fas fa-arrow-up-right-from-square"></i></a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }
}
