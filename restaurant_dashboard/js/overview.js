function fillRows(tbody, rows) {
  tbody.replaceChildren();
  for (const cells of rows) {
    const tr = document.createElement("tr");
    for (const v of cells) tr.append(el("td", String(v)));
    tbody.append(tr);
  }
}

function showCards(s, g) {
  const items = [
    ["Google rating", g && g.rating ? g.rating.toFixed(1) + " ★" : "-"],
    ["Customers", s.customers],
    ["Total visits", s.totalVisits],
    ["Visited today", s.visitedToday],
    ["Visited in last 7 days", s.visited7Days],
    ["New customers today", s.newToday],
    ["Rewards claimed", s.claimed],
    ["Claimed today", s.claimedToday],
  ];

  $("cards").replaceChildren(
      ...items.map(([label, n]) => {
        const c = document.createElement("div");
        c.className = "stat-card";
        c.append(el("div", n, "s-num"), el("div", label, "s-label"));
        return c;
    })
  );
}

function showOffers(offers) {
  fillRows(
    $("offers-body"),
    offers.map((o) => [
        o.headline,
        `${o.minVisits} visit${o.minVisits === 1 ? "" : "s"}`,
        o.unlocked,
        o.claimed,
        o.unlocked - o.claimed,
    ])
  );
}

function closeAllDetails() {
  document.querySelectorAll("#customers-body .detail-row").forEach((r) => r.remove());
  document.querySelectorAll("#customers-body tr.open").forEach((r) => r.classList.remove("open"));
}

function showCustomers() {
  const q = $("search").value.trim().toLowerCase();
  const list = customers.filter((c) => c.email.includes(q));
  const tbody = $("customers-body");
  tbody.replaceChildren();

  let reopen = null;
  for (const c of list) {
    const tr = document.createElement("tr");
    const first = document.createElement("td");
    first.append(el("span", "▾", "arrow"), document.createTextNode(c.email));
    tr.append(first);

    for (const v of [c.visits, c.claimed, fmtTime(c.lastVisit), fmtDay(c.joined)]) {
      tr.append(el("td", String(v)));
    }

    const actionTd = document.createElement("td");
    const mailBtn = document.createElement("button");
    mailBtn.type = "button";
    mailBtn.className = "btn light";
    mailBtn.style.cssText = "padding:4px 10px;font-size:11.5px;border:1px solid var(--line);";
    mailBtn.textContent = "📧 Mail";
    mailBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openCustomerMailComposer(c.email);
    });
    actionTd.append(mailBtn);
    tr.append(actionTd);

    tr.addEventListener("click", () => toggleCustomer(tr, c.email));
    tbody.append(tr);

    if (c.email === openEmail) reopen = [tr, c.email];
  }

  $("customers-empty").hidden = list.length > 0;
  if (reopen) toggleCustomer(reopen[0], reopen[1]);
}

async function toggleCustomer(tr, email) {
  const next = tr.nextElementSibling;
  const wasOpen = next && next.classList.contains("detail-row");
  closeAllDetails();

  if (wasOpen) {
    openEmail = null;
    return;
  }

  openEmail = email;
  tr.classList.add("open");

  const row = document.createElement("tr");
  row.className = "detail-row";
  const td = document.createElement("td");
  td.colSpan = 6;
  td.append(el("div", "Loading...", "panel muted"));
  row.append(td);
  tr.after(row);

  try {
    const res = await fetch("/admin/customer?email=" + encodeURIComponent(email));
    if (res.status === 401) return showLogin();
    if (!res.ok) throw new Error("Server replied " + res.status);
    renderPanel(td, await res.json());
  } catch (e) {
    console.error("Customer panel error:", e);
    td.replaceChildren(el("div", "Could not load this customer (" + e.message + ").", "panel muted"));
  }
}

function renderPanel(td, c) {
  const panel = document.createElement("div");
  panel.className = "panel";

  const hasLog = c.visits.length > 0;
  const firstIso = hasLog ? c.visits[0] : c.joined;
  const lastIso = hasLog ? c.visits[c.visits.length - 1] : c.lastVisit;

  const facts = document.createElement("div");
  facts.className = "facts";
  for (const [label, value] of [
      ["First visit", fmtFull(firstIso)],
      ["Last visit", fmtFull(lastIso)],
      ["Total visits", c.totalVisits],
      ["Joined", fmtFull(c.joined)],
  ]) {
    const f = document.createElement("div");
    f.className = "fact";
    f.append(el("b", label), el("span", String(value)));
    facts.append(f);
  }
  panel.append(facts);

  panel.append(el("h3", "Visit history (1st to last)"));
  if (!hasLog) {
    panel.append(el("div", "Individual visits are recorded from the latest update onwards. Showing join date as first visit.", "muted"));
  }
  c.visits.forEach((iso, i) => {
      const row = document.createElement("div");
      row.className = "vrow";
      const gap =
        i === 0
        ? "First visit"
        : `${Math.round((new Date(iso) - new Date(c.visits[i - 1])) / 864e5)} day(s) after previous visit`;
      const box = document.createElement("div");
      box.append(el("div", fmtFull(iso)), el("div", gap, "muted"));
      row.append(el("span", i + 1, "vnum"), box);
      panel.append(row);
  });

  panel.append(el("h3", "Rewards claimed"));
  if (!c.claims.length) panel.append(el("div", "None yet.", "muted"));
  c.claims.forEach((x) => panel.append(el("div", `${x.reward} · ${fmtFull(x.claimedAt)}`)));

  td.replaceChildren(panel);
}

function showReviews(g) {
  const sum = $("g-summary");
  sum.replaceChildren();
  if (g && g.rating) {
    sum.append(el("b", g.rating.toFixed(1)), document.createTextNode(` ★  from ${g.count} Google reviews`));
    if (g.updatedAt) sum.append(el("span", `  · updated ${fmtFull(g.updatedAt)}`, "muted"));
  }

  const list = $("g-list");
  list.replaceChildren();
  const reviews = (g && g.reviews) || [];
  for (const r of reviews) {
    const row = document.createElement("div");
    row.className = "rv";
    const top = document.createElement("div");
    top.className = "rv-top";
    top.append(el("strong", r.author || "Google user"), el("span", starText(r.stars), "stars"), el("span", fmtDay(r.publishedAt), "muted"));
    row.append(top);
    if (r.text) row.append(el("p", r.text));
    list.append(row);
  }

  const empty = $("g-empty");
  empty.textContent =
    g && g.rating
    ? 'Google reports ' + g.count + ' ratings but returned no review text for this listing. Click "Refresh reviews" to try again.'
    : "No rating saved yet. Add GOOGLE_PLACES_API_KEY and GOOGLE_PLACE_ID in your configuration, then refresh.";
  empty.hidden = reviews.length > 0;
}

function showClaims(claims) {
  fillRows(
    $("claims-body"),
    claims.map((c) => [c.email, c.reward, fmtTime(c.claimedAt)])
  );
  $("claims-empty").hidden = claims.length > 0;
}
