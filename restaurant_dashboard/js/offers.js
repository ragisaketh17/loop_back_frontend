function oeMessage(text, ok) {
  const m = $("oe-msg");
  m.className = "err" + (ok ? " ok" : "");
  m.textContent = text;
}

function renderOfferRows() {
  const list = $("oe-list");
  list.replaceChildren();

  offerRows.forEach((o, i) => {
      const row = document.createElement("div");
      row.className = "oe-row";

      const field = (cls, type, key, placeholder) => {
        const inp = document.createElement("input");
        inp.className = cls;
        inp.type = type;
        inp.value = o[key] ?? "";
        inp.placeholder = placeholder;
        inp.setAttribute("aria-label", placeholder);
        inp.addEventListener("input", () => { o[key] = inp.value; });
        return inp;
      };

      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn light";
      del.style.border = "1px solid var(--line)";
      del.textContent = "Delete";
      del.addEventListener("click", () => {
          offerRows.splice(i, 1);
          updateOfferLimitUI();
          renderOfferRows();
      });

      row.append(
        field("oe-v", "number", "minVisits", "Visits"),
        field("oe-i", "text", "icon", "Icon"),
        field("oe-t", "text", "headline", "Title"),
        field("oe-m", "text", "text", "Message shown to diner"),
        del
      );
      list.append(row);
  });
}

const toRows = (offers) =>
  offers.map((o) => ({
      minVisits: o.minVisits,
      icon: o.icon,
      headline: o.headline,
      text: o.text,
}));

function updateOfferLimitUI() {
  const count = offerRows.length;
  const curCountEl = $("current-offers-count");
  const maxLimitEl = $("max-offers-limit");
  const maxLimitTextEl = $("max-offers-limit-text");
  const sideBadgeEl = $("side-offers-badge");
  const applyLimitVal = $("apply-current-limit-val");

  if (curCountEl) curCountEl.textContent = count;
  if (maxLimitEl) maxLimitEl.textContent = currentOfferLimit;
  if (maxLimitTextEl) maxLimitTextEl.textContent = currentOfferLimit;
  if (sideBadgeEl) sideBadgeEl.textContent = `${count}/${currentOfferLimit} Max`;
  if (applyLimitVal) applyLimitVal.value = `${currentOfferLimit} offers (currently using ${count})`;

  const addBtn = $("oe-add");
  if (addBtn) {
    if (count >= currentOfferLimit) {
      addBtn.style.opacity = "0.6";
      addBtn.title = `You have reached your limit of ${currentOfferLimit} offers. Click 'Apply for More Offers' to request an increase.`;
    } else {
      addBtn.style.opacity = "1";
      addBtn.title = "";
    }
  }
}

async function loadOffers() {
  try {
    const res = await fetch("/admin/offers");
    if (res.status === 401) return showLogin();
    if (!res.ok) throw new Error("Failed to load offers");
    const json = await res.json();
    offerRows = toRows(json.offers || []);
    if (json.rewardLimit) {
      currentOfferLimit = Number(json.rewardLimit);
    }
    updateOfferLimitUI();
    renderOfferRows();
  } catch (e) {
    oeMessage("Could not load the offers from server.", false);
  }
}

$("oe-add")?.addEventListener("click", () => {
    if (offerRows.length >= currentOfferLimit) {
      oeMessage(
        `You have reached your limit of ${currentOfferLimit} offers. Please click 'Apply for More Offers' to request an increase from Super Admin.`,
        false
      );
      $("apply-more-offers-modal")?.showModal();
      return;
    }
    const max = offerRows.reduce((m, o) => Math.max(m, Number(o.minVisits) || 0), 0);
    offerRows.push({ minVisits: max + 1, icon: "🎁", headline: "", text: "" });
    updateOfferLimitUI();
    renderOfferRows();
});

$("oe-save")?.addEventListener("click", async () => {
    oeMessage("", false);
    const btn = $("oe-save");
    btn.disabled = true;

    try {
      const res = await fetch("/admin/offers", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
              offers: offerRows.map((o) => ({
                    minVisits: Number(o.minVisits),
                    icon: o.icon,
                    headline: o.headline,
                    text: o.text,
            })),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 401) return showLogin();
      if (!res.ok) throw new Error(body.error || "Could not save the offers.");

      offerRows = toRows(body.offers);
      if (body.rewardLimit) currentOfferLimit = Number(body.rewardLimit);
      updateOfferLimitUI();
      renderOfferRows();
      oeMessage("Saved. Customers see the new offers next time they open the page.", true);
      load();
    } catch (err) {
      oeMessage(err.message, false);
    } finally {
      btn.disabled = false;
    }
});

$("oe-reset")?.addEventListener("click", async () => {
    if (!window.confirm("Reset all offers to the built-in defaults?")) return;
    try {
      const res = await fetch("/admin/offers/reset", { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (res.status === 401) return showLogin();
      if (!res.ok) throw new Error(body.error || "Could not reset.");

      offerRows = toRows(body.offers);
      updateOfferLimitUI();
      renderOfferRows();
      oeMessage("Offers reset to the defaults.", true);
      load();
    } catch (err) {
      oeMessage(err.message, false);
    }
});

$("btn-apply-more-offers")?.addEventListener("click", () => {
    const msg = $("apply-offers-msg");
    if (msg) msg.textContent = "";
    $("apply-more-offers-modal")?.showModal();
});
$("apply-close-btn")?.addEventListener("click", () => $("apply-more-offers-modal")?.close());
$("apply-close-x")?.addEventListener("click", () => $("apply-more-offers-modal")?.close());

$("apply-offers-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const reqLimit = Number($("apply-requested-limit").value);
    const reason = $("apply-reason").value.trim();
    const msg = $("apply-offers-msg");
    const btn = $("apply-submit-btn");
    msg.style.color = "var(--err)";
    msg.textContent = "";
    btn.disabled = true;

    try {
      const res = await fetch("/admin/apply-more-offers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
              requestedLimit: reqLimit,
              reason: reason,
              restaurant_id: selectedRestaurantId || 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit request.");
      alert("Your application for " + reqLimit + " offers has been submitted to Super Admin!");
      $("apply-more-offers-modal")?.close();
    } catch (err) {
      msg.textContent = err.message || "Failed to submit application.";
    } finally {
      btn.disabled = false;
    }
});
