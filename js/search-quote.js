// Modular Search Modal & Quote Form Controller for SVL Machines

export function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function initQuoteAndSearch({ state, lenis, onSelectModel }) {
  const quoteForm = document.getElementById("svl-quote-form");
  const quoteCategorySelect = document.getElementById("quote-category");
  const quoteModelInput = document.getElementById("quote-model");
  const quoteStatusMsg = document.getElementById("quote-status-msg");
  const rfqCountEl = document.getElementById("rfq-count");

  const searchModal = document.getElementById("search-modal");
  const searchOpenBtn = document.getElementById("search-open-btn");
  const searchCloseBtn = document.getElementById("search-close-btn");
  const searchInput = document.getElementById("search-modal-input");
  const searchResults = document.getElementById("search-results");

  function scrollToSection(target) {
    if (lenis) {
      lenis.scrollTo(target, { offset: -72, duration: 0.9 });
    } else {
      document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
    }
  }

  function addModelToQuote(cat, model) {
    if (quoteCategorySelect) quoteCategorySelect.value = cat.id;
    if (quoteModelInput) quoteModelInput.value = model.name;
    if (!state.rfqItems.includes(model.name)) {
      state.rfqItems.push(model.name);
      if (rfqCountEl) rfqCountEl.textContent = `${state.rfqItems.length} Selected`;
    }
    scrollToSection("#quote");
  }

  const rfqPillBtn = document.getElementById("rfq-pill-btn");
  if (rfqPillBtn) {
    rfqPillBtn.addEventListener("click", () => scrollToSection("#quote"));
  }

  if (quoteForm) {
    quoteForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("quote-name")?.value.trim() || "Partner";
      const catText = quoteCategorySelect?.options[quoteCategorySelect.selectedIndex]?.text || "Machinery";
      if (quoteStatusMsg) {
        quoteStatusMsg.hidden = false;
        quoteStatusMsg.textContent = `Quote request received for ${name} (${catText}). Our engineering desk will respond within 24 hours.`;
      }
      quoteForm.reset();
    });
  }

  function renderSearchResults(query) {
    if (!searchResults) return;
    const q = query.trim().toLowerCase();
    const hits = [];

    for (let cIdx = 0; cIdx < state.categories.length; cIdx++) {
      const cat = state.categories[cIdx];
      for (let mIdx = 0; mIdx < cat.models.length; mIdx++) {
        const m = cat.models[mIdx];
        if (!q || m.name.toLowerCase().includes(q) || cat.title.toLowerCase().includes(q)) {
          hits.push({ cIdx, mIdx, cat, m });
        }
        if (hits.length >= 24) break;
      }
      if (hits.length >= 24) break;
    }

    if (hits.length === 0) {
      searchResults.innerHTML = `<p style="padding:12px;color:var(--text-muted);font-size:13.5px;">No matching equipment found.</p>`;
      return;
    }

    searchResults.innerHTML = hits
      .map(({ cIdx, mIdx, cat, m }) => {
        const img = (Array.isArray(m.images) && m.images[0]) || m.image || cat.fallbackHeroImage;
        return `
          <button type="button" class="search-result-item" data-cidx="${cIdx}" data-midx="${mIdx}">
            <img src="${escapeHtml(img)}" alt="${escapeHtml(m.name)}" loading="lazy">
            <div>
              <div style="font-size:13.5px;font-weight:700;">${escapeHtml(m.name)}</div>
              <div style="font-size:11.5px;color:var(--cyan);">${escapeHtml(cat.code)} • ${escapeHtml(cat.title)}</div>
            </div>
          </button>
        `;
      })
      .join("");

    searchResults.querySelectorAll(".search-result-item").forEach((item) => {
      item.addEventListener("click", () => {
        const cIdx = Number(item.dataset.cidx);
        const mIdx = Number(item.dataset.midx);
        closeSearchModal();
        onSelectModel(cIdx, mIdx);
      });
    });
  }

  function openSearchModal() {
    if (!searchModal) return;
    state.lastModalTrigger = document.activeElement;
    searchModal.hidden = false;
    if (lenis) lenis.stop();
    renderSearchResults("");
    setTimeout(() => searchInput?.focus(), 40);
  }

  function closeSearchModal() {
    if (!searchModal || searchModal.hidden) return;
    searchModal.hidden = true;
    if (lenis) lenis.start();
    if (state.lastModalTrigger && typeof state.lastModalTrigger.focus === "function") {
      state.lastModalTrigger.focus();
    }
  }

  if (searchOpenBtn) searchOpenBtn.addEventListener("click", openSearchModal);
  if (searchCloseBtn) searchCloseBtn.addEventListener("click", closeSearchModal);
  if (searchModal) {
    searchModal.addEventListener("click", (e) => {
      if (e.target === searchModal) closeSearchModal();
    });
  }
  if (searchInput) {
    searchInput.addEventListener("input", (e) => renderSearchResults(e.target.value));
  }

  return { addModelToQuote, openSearchModal, closeSearchModal };
}
