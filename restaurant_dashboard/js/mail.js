function getMailTemplates(venueName) {
  const name = venueName || "Our Restaurant";
  return {
    offer: {
      subject: `🎁 Special Loyalty Offer Waiting at ${name}!`,
      message: `Hi there!\n\nAs a valued Loop Back diner at ${name}, we have a special reward waiting for you on your next visit.\n\nJust scan our counter QR code when you dine in to collect your visit stamp and unlock your discount!`
  },
    miss_you: {
      subject: `👋 We Miss You at ${name} — Come Grab a Bite!`,
      message: `Hello!\n\nIt's been a little while since your last visit to ${name}. Stop by this week for your favorite dishes and add another visit stamp toward your next free reward!\n\nWe look forward to hosting you soon.`
  },
    weekend: {
      subject: `🎉 Weekend Special & Loyalty Perks at ${name}!`,
      message: `Happy Weekend!\n\nCelebrate with friends and family at ${name}. Dine with us this weekend and scan at the billing counter to keep progressing toward your VIP rewards!`
  },
    thank_you: {
      subject: `⭐ Thank You for Dining at ${name}!`,
      message: `Thank you for visiting ${name}!\n\nWe appreciate your support and hope you loved your meal. Your loyalty stamps are saved — see you again soon for your next reward!`
  },
    custom: {
      subject: `Update from ${name}`,
      message: ""
    }
  };
}

function updateMailPreview() {
  const venue = window.__currentRestaurantInfo?.name || "Restaurant";
  const addr = window.__currentRestaurantInfo?.address || "";
  if ($("mail-preview-venue")) $("mail-preview-venue").textContent = venue.toUpperCase();
  if ($("mail-preview-subject")) $("mail-preview-subject").textContent = $("mail-subject")?.value.trim() || "Email Subject";
  if ($("mail-preview-body")) $("mail-preview-body").textContent = $("mail-message")?.value || "Write your message...";
  if ($("mail-preview-address")) $("mail-preview-address").textContent = addr || venue;
  if ($("mail-preview-location-box")) {
    $("mail-preview-location-box").style.display = $("mail-include-location")?.checked ? "block" : "none";
  }
}

function applyMailTemplate(tplKey) {
  const venue = window.__currentRestaurantInfo?.name || "Restaurant";
  const tpls = getMailTemplates(venue);
  const tpl = tpls[tplKey] || tpls.offer;
  if ($("mail-subject")) $("mail-subject").value = tpl.subject;
  if ($("mail-message")) $("mail-message").value = tpl.message;
  document.querySelectorAll(".mail-tpl-btn").forEach((btn) => {
      const active = btn.getAttribute("data-tpl") === tplKey;
      btn.style.background = active ? "#FFD814" : "";
      btn.style.color = active ? "#111" : "";
      btn.style.fontWeight = active ? "700" : "";
  });
  updateMailPreview();
}

function populateMailPage(rest, customerList) {
  const sel = $("mail-customer-select");
  if (sel) {
    const prev = sel.value;
    sel.replaceChildren();
    const defaultOpt = document.createElement("option");
    defaultOpt.value = "";
    defaultOpt.textContent = `-- Choose a diner (${(customerList || []).length} total) --`;
    sel.append(defaultOpt);
    (customerList || []).forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c.email || "";
        opt.textContent = `${c.email || ""} (${c.visits || 0} visits)`;
        sel.append(opt);
    });
    if (prev) sel.value = prev;
  }
  const targetSel = $("mail-target-type");
  if (targetSel && targetSel.options[1]) {
    targetSel.options[1].textContent = `All Customers of This Restaurant (${(customerList || []).length})`;
  }
  if ($("mail-subject") && !$("mail-subject").value) {
    applyMailTemplate("offer");
  } else {
    updateMailPreview();
  }
}

function openCustomerMailComposer(email) {
  switchDashPage("page-mail");
  if ($("mail-target-type")) $("mail-target-type").value = "single";
  if ($("mail-single-recipient-wrap")) $("mail-single-recipient-wrap").style.display = "block";
  if ($("mail-customer-select")) $("mail-customer-select").value = email || "";
  if ($("mail-recipient-email")) $("mail-recipient-email").value = email || "";
  if (!$("mail-subject")?.value) applyMailTemplate("offer");
  updateMailPreview();
}

document.querySelectorAll(".mail-tpl-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyMailTemplate(btn.getAttribute("data-tpl")));
});

$("mail-target-type")?.addEventListener("change", (e) => {
    const isSingle = e.target.value === "single";
    if ($("mail-single-recipient-wrap")) $("mail-single-recipient-wrap").style.display = isSingle ? "block" : "none";
});

$("mail-customer-select")?.addEventListener("change", (e) => {
    if ($("mail-recipient-email") && e.target.value) {
      $("mail-recipient-email").value = e.target.value;
    }
});

["mail-subject", "mail-message"].forEach((id) => {
    $(id)?.addEventListener("input", updateMailPreview);
});
$("mail-include-location")?.addEventListener("change", updateMailPreview);

$("customer-mail-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("mail-status-msg");
    const btn = $("mail-send-btn");
    const targetType = $("mail-target-type")?.value || "single";
    const recipientEmail = $("mail-recipient-email")?.value.trim() || $("mail-customer-select")?.value || "";
    const subject = $("mail-subject")?.value.trim();
    const message = $("mail-message")?.value.trim();
    const includeLocation = Boolean($("mail-include-location")?.checked);

    if (msg) {
      msg.style.color = "";
      msg.textContent = "";
    }
    if (targetType === "single" && !recipientEmail) {
      if (msg) msg.textContent = "Please choose or enter a customer email address.";
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.textContent = "Sending email...";
    }

    try {
      const res = await fetch("/admin/mail-customers" + (selectedRestaurantId ? `?restaurantId=${selectedRestaurantId}` : ""), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetType, recipientEmail, subject, message, includeLocation })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (msg) {
          msg.style.color = "#c34b4b";
          msg.textContent = data.error || "Failed to send email.";
        }
      } else {
        if (msg) {
          msg.style.color = "#10b981";
          msg.textContent = "✓ " + (data.message || "Email sent successfully!");
        }
        setTimeout(() => { if (msg) msg.textContent = ""; }, 5000);
      }
    } catch (err) {
      if (msg) {
        msg.style.color = "#c34b4b";
        msg.textContent = "Network error sending email.";
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "📤 Send Email to Customer";
      }
    }
});
