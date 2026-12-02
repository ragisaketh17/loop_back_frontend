/**
 * Loop Back — Super Admin Subpages Real-Time Controller
 * Powers: Restaurants, Customers, Rewards, Advertisements, Settings, Logs & Analytics.
 */

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  if (!page) return;

  switch (page) {
    case "restaurants":
      initRestaurantsPage();
      break;
    case "customers":
      initCustomersPage();
      break;
    case "rewards":
      initRewardsPage();
      break;
    case "advertisements":
    case "banners":
      initBannersPage();
      break;
    case "settings":
      initSettingsPage();
      break;
    case "activity-logs":
      initActivityLogsPage();
      break;
    case "analytics":
      initAnalyticsPage();
      break;
  }
});

function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

// ============================================================================
// 1. RESTAURANTS MANAGEMENT
// ============================================================================
async function initRestaurantsPage() {
  const tbody = document.getElementById("restaurantsTbody");
  const searchInput = document.getElementById("searchRestaurants");
  const statusFilter = document.getElementById("statusFilter");
  const addModal = document.getElementById("addRestaurantModal");
  const openAddBtn = document.getElementById("openAddRestaurantBtn");
  const closeAddBtn = document.getElementById("closeAddRestaurantBtn");
  const addForm = document.getElementById("addRestaurantForm");
  const pendingBadge = document.getElementById("pendingBadge");

  // Check URL params for pre-selected filter (e.g. ?filter=pending from dashboard)
  const urlParams = new URLSearchParams(window.location.search);
  const initialFilter = urlParams.get("filter") || urlParams.get("status");
  if (initialFilter && statusFilter) {
    statusFilter.value = initialFilter;
  }

  let allRestaurants = [];

  async function fetchRestaurants() {
    try {
      const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.restaurants);
      if (!res.ok) {
        if (tbody) {
          tbody.innerHTML = `<tr><td colspan="8" class="empty-state" style="color:#dc2626;">Failed to load restaurants (HTTP ${res.status}). Please check your login session or server connection.</td></tr>`;
        }
        return;
      }
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        allRestaurants = json.data;
        // Update pending badge count
        const pendingCount = allRestaurants.filter(r => r.status === "pending").length;
        if (pendingBadge) {
          pendingBadge.textContent = pendingCount;
          pendingBadge.style.display = pendingCount > 0 ? "inline-flex" : "none";
        }
        renderRestaurants();
      } else {
        if (tbody) {
          tbody.innerHTML = `<tr><td colspan="8" class="empty-state" style="color:#dc2626;">Error loading restaurants: ${escapeHTML(json.message || "Unknown error")}</td></tr>`;
        }
      }
    } catch (e) {
      console.warn("Fetch restaurants error:", e.message);
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="8" class="empty-state" style="color:#dc2626;">Unable to reach the server. Make sure the backend server is running. (${escapeHTML(e.message)})</td></tr>`;
      }
    }
  }

  function renderRestaurants() {
    if (!tbody) return;
    const query = (searchInput?.value || "").toLowerCase().trim();
    const status = statusFilter?.value || "all";

    const filtered = allRestaurants.filter(r => {
      const matchText = (r.business_name || "").toLowerCase().includes(query) ||
                        (r.owner_name || "").toLowerCase().includes(query) ||
                        (r.email || "").toLowerCase().includes(query) ||
                        (r.address || "").toLowerCase().includes(query);
      const matchStatus = status === "all" || (r.status || "active") === status;
      return matchText && matchStatus;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No matching restaurants found in the database.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(r => {
      const badgeClass = r.status === "active" ? "badge-success" : (r.status === "pending" ? "badge-warning" : "badge-danger");

      // Build action buttons based on status
      let actionButtons = "";
      if (r.status === "pending") {
        actionButtons = `
          <button class="btn btn-sm btn-primary" onclick="openRestaurantProfile(${r.id})">👁️ Profile & Banner</button>
          <button class="btn btn-sm btn-success" onclick="approveRestaurant(${r.id}, '${escapeHTML(r.business_name)}')">✓ Approve</button>
          <button class="btn btn-sm btn-danger" onclick="rejectRestaurant(${r.id}, '${escapeHTML(r.business_name)}')">✕ Reject</button>
        `;
      } else if (r.status === "active") {
        actionButtons = `
          <button class="btn btn-sm btn-primary" onclick="openRestaurantProfile(${r.id})">👁️ Profile & Banner</button>
          <button class="btn btn-sm btn-outline" onclick="changeRestaurantStatus(${r.id}, 'suspended')">Suspend</button>
          <button class="btn btn-sm btn-danger" onclick="deleteRestaurant(${r.id}, '${escapeHTML(r.business_name)}')">Delete</button>
        `;
      } else {
        // suspended
        actionButtons = `
          <button class="btn btn-sm btn-primary" onclick="openRestaurantProfile(${r.id})">👁️ Profile & Banner</button>
          <button class="btn btn-sm btn-success" onclick="changeRestaurantStatus(${r.id}, 'active')">Reactivate</button>
          <button class="btn btn-sm btn-danger" onclick="deleteRestaurant(${r.id}, '${escapeHTML(r.business_name)}')">Delete</button>
        `;
      }

      return `
        <tr ${r.status === "pending" ? 'style="background:rgba(255,216,20,0.08);"' : ""}>
          <td><strong>#${r.id}</strong></td>
          <td><b>${escapeHTML(r.business_name)}</b></td>
          <td>${escapeHTML(r.owner_name)}</td>
          <td>${escapeHTML(r.email)}<br><small class="muted">${escapeHTML(r.phone)}</small></td>
          <td>
            <div style="display:inline-flex;align-items:center;gap:4px;background:#fff8e6;border:1px solid #ffd54f;padding:3px 8px;border-radius:8px;">
              <button class="btn btn-xs btn-outline" style="padding:1px 6px;font-weight:bold;font-size:13px;" onclick="stepRestaurantRewardLimit(${r.id}, -1, ${r.reward_limit || 4})" title="Decrease offer limit">-</button>
              <strong style="color:#b78103;font-size:14px;min-width:20px;text-align:center;">${r.reward_limit || 4}</strong>
              <button class="btn btn-xs btn-outline" style="padding:1px 6px;font-weight:bold;font-size:13px;" onclick="stepRestaurantRewardLimit(${r.id}, 1, ${r.reward_limit || 4})" title="Increase offer limit">+</button>
              <small style="color:#785b00;margin-left:2px;">offers</small>
            </div>
          </td>
          <td>
            <div style="font-family:monospace;font-size:12px;background:#f8fafc;padding:6px 10px;border-radius:8px;border:1px solid #e2e8f0;display:inline-block;min-width:170px;">
              <div style="color:#475569;"><b>User:</b> ${escapeHTML(r.email)}</div>
              <div style="color:#64748b;margin-top:2px;"><b>Pass:</b> <span style="color:#64748b;font-weight:700;">•••••••• (Private)</span></div>
            </div>
            <div style="margin-top:4px;">
              <button class="btn btn-xs btn-outline" onclick="openCredentialsModal(${r.id})">🔑 Credentials Info</button>
            </div>
          </td>
          <td><span class="badge ${badgeClass}">${escapeHTML(r.status || "active")}</span></td>
          <td>
            <div class="action-group">
              ${actionButtons}
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  window.approveRestaurant = async (id, name) => {
    if (!confirm(`Approve "${name}" and make it active on Loop Back?`)) return;
    try {
      const res = await window.adminFetch(`/api/super-admin/restaurants/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "active" })
      });
      const data = await res.json();
      if (data.success) {
        window.showToast(`"${name}" has been approved and is now active!`, "success");
        fetchRestaurants();
      } else {
        window.showToast(data.message || "Failed to approve", "danger");
      }
    } catch (e) {
      window.showToast("Server error approving restaurant", "danger");
    }
  };

  window.rejectRestaurant = async (id, name) => {
    if (!confirm(`Reject the registration of "${name}"? They will be marked as suspended.`)) return;
    try {
      const res = await window.adminFetch(`/api/super-admin/restaurants/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "suspended" })
      });
      const data = await res.json();
      if (data.success) {
        window.showToast(`"${name}" registration has been rejected.`, "danger");
        fetchRestaurants();
      } else {
        window.showToast(data.message || "Failed to reject", "danger");
      }
    } catch (e) {
      window.showToast("Server error rejecting restaurant", "danger");
    }
  };

  window.changeRestaurantStatus = async (id, newStatus) => {
    try {
      const res = await window.adminFetch(`/api/super-admin/restaurants/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (data.success) {
        window.showToast(`Restaurant #${id} is now ${newStatus}.`);
        fetchRestaurants();
      } else {
        window.showToast(data.message || "Failed to update status", "danger");
      }
    } catch (e) {
      window.showToast("Server error updating status", "danger");
    }
  };

  window.deleteRestaurant = async (id, name) => {
    if (!confirm(`Are you sure you want to remove "${name}" from Loop Back?`)) return;
    try {
      const res = await window.adminFetch(`/api/super-admin/restaurants/${id}`, {
        method: "DELETE"
      });
      const data = await res.json();
      if (data.success) {
        window.showToast(`Restaurant "${name}" deleted.`);
        fetchRestaurants();
      } else {
        window.showToast(data.message || "Failed to delete", "danger");
      }
    } catch (e) {
      window.showToast("Server error deleting restaurant", "danger");
    }
  };

  window.stepRestaurantRewardLimit = async (id, delta, currentLimit) => {
    const nextLimit = Math.max(1, Math.min(50, (currentLimit || 4) + delta));
    if (nextLimit === currentLimit) return;
    try {
      const res = await window.adminFetch(`/api/super-admin/restaurants/${id}/reward-limit`, {
        method: "PATCH",
        body: JSON.stringify({ reward_limit: nextLimit })
      });
      const data = await res.json();
      if (data.success) {
        window.showToast(`Offer limit set to ${nextLimit}!`, "success");
        fetchRestaurants();
        fetchOfferRequests();
      } else {
        window.showToast(data.message || "Failed to update limit", "danger");
      }
    } catch (e) {
      window.showToast("Server error updating limit", "danger");
    }
  };

  window.promptChangeRewardLimit = async (id, name, current) => {
    const input = prompt(`Enter allowed offers limit for "${name}" (current: ${current}):\nRestaurant can create up to this number of reward offers.`, current);
    if (!input) return;
    const num = parseInt(input.trim(), 10);
    if (isNaN(num) || num < 1 || num > 50) {
      alert("Please enter a valid number between 1 and 50.");
      return;
    }
    try {
      const res = await window.adminFetch(`/api/super-admin/restaurants/${id}/reward-limit`, {
        method: "PATCH",
        body: JSON.stringify({ reward_limit: num })
      });
      const data = await res.json();
      if (data.success) {
        window.showToast(`Offer limit for "${name}" updated to ${num}!`, "success");
        fetchRestaurants();
        fetchOfferRequests();
      } else {
        window.showToast(data.message || "Failed to update limit", "danger");
      }
    } catch (e) {
      window.showToast("Server error updating limit", "danger");
    }
  };

  if (searchInput) searchInput.addEventListener("input", renderRestaurants);
  if (statusFilter) statusFilter.addEventListener("change", renderRestaurants);

  if (openAddBtn && addModal) {
    openAddBtn.addEventListener("click", () => addModal.classList.add("open"));
  }
  if (closeAddBtn && addModal) {
    closeAddBtn.addEventListener("click", () => addModal.classList.remove("open"));
  }

  if (addForm) {
    addForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        business_name: addForm.elements.business_name.value.trim(),
        owner_name: addForm.elements.owner_name.value.trim(),
        email: addForm.elements.email.value.trim(),
        phone: addForm.elements.phone.value.trim(),
        address: addForm.elements.address.value.trim(),
        status: addForm.elements.status.value
      };

      try {
        const res = await window.adminFetch("/api/super-admin/restaurants", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.success) {
          window.showToast("Restaurant added successfully!");
          addModal.classList.remove("open");
          addForm.reset();
          fetchRestaurants();
        } else {
          window.showToast(data.message || "Failed to create", "danger");
        }
      } catch (err) {
        window.showToast("Server connection error", "danger");
      }
    });
  }

  // --------------------------------------------------------------------------
  // Restaurant Profile & Customer Page Banner Modal
  // --------------------------------------------------------------------------
  const profileModal = document.getElementById("restaurantProfileModal");
  const closeProfileModalBtn = document.getElementById("closeProfileModalBtn");
  const closeProfileBtnBottom = document.getElementById("closeProfileBtnBottom");
  const profileForm = document.getElementById("restaurantProfileForm");
  const profBannerUrl = document.getElementById("profBannerUrl");
  const profBannerPreviewWrap = document.getElementById("profBannerPreviewWrap");
  const profBannerPreview = document.getElementById("profBannerPreview");

  function updateBannerPreview(url) {
    if (profBannerPreview && profBannerPreviewWrap) {
      if (url && (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/"))) {
        profBannerPreview.src = url;
        profBannerPreviewWrap.style.display = "block";
      } else {
        profBannerPreviewWrap.style.display = "none";
      }
    }
  }

  if (profBannerUrl) {
    profBannerUrl.addEventListener("input", (e) => updateBannerPreview(e.target.value.trim()));
  }

  if (closeProfileModalBtn && profileModal) {
    closeProfileModalBtn.addEventListener("click", () => profileModal.classList.remove("open"));
  }
  if (closeProfileBtnBottom && profileModal) {
    closeProfileBtnBottom.addEventListener("click", () => profileModal.classList.remove("open"));
  }

  window.openRestaurantProfile = async (id) => {
    try {
      const res = await window.adminFetch(`/api/super-admin/restaurants/${id}`);
      if (!res.ok) throw new Error("Failed to load restaurant profile");
      const json = await res.json();
      if (!json.success || !json.data) throw new Error(json.message || "Restaurant not found");

      const r = json.data;
      const modalTitle = document.getElementById("profileModalTitle");
      if (modalTitle) modalTitle.textContent = `Profile & Banner: ${r.business_name || ""} (#${r.id})`;

      const profRestId = document.getElementById("profRestId");
      if (profRestId) profRestId.value = r.id;

      const profBusinessName = document.getElementById("profBusinessName");
      if (profBusinessName) profBusinessName.value = r.business_name || "";

      const profOwnerName = document.getElementById("profOwnerName");
      if (profOwnerName) profOwnerName.value = r.owner_name || "";

      const profEmail = document.getElementById("profEmail");
      if (profEmail) profEmail.value = r.email || "";

      const profPhone = document.getElementById("profPhone");
      if (profPhone) profPhone.value = r.phone || "";

      const profAddress = document.getElementById("profAddress");
      if (profAddress) profAddress.value = r.address || "";

      const profStatus = document.getElementById("profStatus");
      if (profStatus) profStatus.value = r.status || "active";

      const profPassword = document.getElementById("profPassword");
      if (profPassword) profPassword.value = "";

      // Customer Page Banner fields
      if (profBannerUrl) profBannerUrl.value = r.banner_url || "";
      updateBannerPreview(r.banner_url || "");

      const profBannerTitle = document.getElementById("profBannerTitle");
      if (profBannerTitle) profBannerTitle.value = r.banner_title || "";

      const profBannerSubtitle = document.getElementById("profBannerSubtitle");
      if (profBannerSubtitle) profBannerSubtitle.value = r.banner_subtitle || "";

      const profInstagramUrl = document.getElementById("profInstagramUrl");
      if (profInstagramUrl) profInstagramUrl.value = r.instagram_url || "";

      const profRewardLimit = document.getElementById("profRewardLimit");
      if (profRewardLimit) profRewardLimit.value = r.reward_limit || 4;

      const profGoogleReviewUrl = document.getElementById("profGoogleReviewUrl");
      if (profGoogleReviewUrl) profGoogleReviewUrl.value = r.google_review_url || "";

      const profTotalVisits = document.getElementById("profTotalVisits");
      if (profTotalVisits) profTotalVisits.textContent = r.totalVisits ?? 0;

      const profTotalClaims = document.getElementById("profTotalClaims");
      if (profTotalClaims) profTotalClaims.textContent = r.totalClaims ?? 0;

      const profCredEmail = document.getElementById("profCredEmail");
      if (profCredEmail) profCredEmail.textContent = r.email || "";

      const profCredPass = document.getElementById("profCredPass");
      if (profCredPass) profCredPass.textContent = "•••••••• (Hidden for Privacy)";

      const profBtnCopyCreds = document.getElementById("profBtnCopyCreds");
      if (profBtnCopyCreds) {
        profBtnCopyCreds.onclick = () => {
          const text = `🍽️ Loop Back Restaurant Dashboard\nRestaurant: ${r.business_name}\nLogin URL: ${window.location.origin}/restaurant/dashboard.html\nUsername: ${r.email}\n(Use the password emailed to you on approval)`;
          navigator.clipboard.writeText(text).then(() => window.showToast("Login link & username copied!"));
        };
      }

      const profCustomerLink = document.getElementById("profCustomerLink");
      if (profCustomerLink) {
        profCustomerLink.href = `/customer?restaurantId=${r.id}`;
      }

      if (profileModal) profileModal.classList.add("open");
    } catch (err) {
      window.showToast(err.message || "Could not open restaurant profile", "danger");
    }
  };

  if (profileForm) {
    profileForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const restId = document.getElementById("profRestId")?.value;
      if (!restId) return;

      const payload = {
        business_name: profileForm.elements.business_name.value.trim(),
        owner_name: profileForm.elements.owner_name.value.trim(),
        email: profileForm.elements.email.value.trim(),
        phone: profileForm.elements.phone.value.trim(),
        address: profileForm.elements.address.value.trim(),
        status: profileForm.elements.status.value,
        banner_url: profileForm.elements.banner_url.value.trim(),
        banner_title: profileForm.elements.banner_title.value.trim(),
        banner_subtitle: profileForm.elements.banner_subtitle.value.trim(),
        instagram_url: profileForm.elements.instagram_url.value.trim(),
        google_review_url: profileForm.elements.google_review_url.value.trim(),
        reward_limit: parseInt(document.getElementById("profRewardLimit")?.value || "4", 10)
      };

      const passVal = profileForm.elements.password?.value.trim();
      if (passVal) {
        if (passVal.length < 6) {
          window.showToast("New password must be at least 6 characters.", "danger");
          return;
        }
        payload.password = passVal;
      }

      const saveBtn = document.getElementById("saveProfileBtn");
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = "Saving changes...";
      }

      try {
        const res = await window.adminFetch(`/api/super-admin/restaurants/${restId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.success) {
          window.showToast(data.message || "Profile and banner updated successfully!");
          if (profileModal) profileModal.classList.remove("open");
          fetchRestaurants();
        } else {
          window.showToast(data.message || "Failed to update profile", "danger");
        }
      } catch (err) {
        window.showToast("Connection error saving profile", "danger");
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = "Save Profile & Banner Changes";
        }
      }
    });
  }

  // --------------------------------------------------------------------------
  // Quick Credentials View & Share Modal
  // --------------------------------------------------------------------------
  const credModal = document.getElementById("restaurantCredentialsModal");
  const closeCredBtn = document.getElementById("closeCredentialsModalBtn");
  const closeCredBtn2 = document.getElementById("closeCredentialsModalBtn2");

  if (closeCredBtn && credModal) closeCredBtn.onclick = () => credModal.classList.remove("open");
  if (closeCredBtn2 && credModal) closeCredBtn2.onclick = () => credModal.classList.remove("open");

  window.openCredentialsModal = (id) => {
    const r = allRestaurants.find(x => x.id === Number(id));
    if (!r) return;

    const modalVenueName = document.getElementById("credModalVenueName");
    if (modalVenueName) modalVenueName.textContent = `${r.business_name} (#${r.id})`;

    const quickCredUrl = document.getElementById("quickCredUrl");
    if (quickCredUrl) quickCredUrl.value = `${window.location.origin}/restaurant/dashboard`;

    const quickCredEmail = document.getElementById("quickCredEmail");
    if (quickCredEmail) quickCredEmail.value = r.email;

    const quickCredPass = document.getElementById("quickCredPass");
    if (quickCredPass) quickCredPass.value = "•••••••• (Hidden for Privacy)";

    const btnCopyCredUrl = document.getElementById("btnCopyCredUrl");
    if (btnCopyCredUrl) btnCopyCredUrl.onclick = () => {
      navigator.clipboard.writeText(quickCredUrl.value).then(() => window.showToast("Login URL copied!"));
    };

    const btnCopyCredEmail = document.getElementById("btnCopyCredEmail");
    if (btnCopyCredEmail) btnCopyCredEmail.onclick = () => {
      navigator.clipboard.writeText(quickCredEmail.value).then(() => window.showToast("Username / Email copied!"));
    };

    const btnCopyFormattedCreds = document.getElementById("btnCopyFormattedCreds");
    if (btnCopyFormattedCreds) btnCopyFormattedCreds.onclick = () => {
      const msg = `🍽️ Loop Back Restaurant Dashboard\nRestaurant: ${r.business_name}\nLogin URL: ${window.location.origin}/restaurant/dashboard\nUsername: ${r.email}\n(Use the password emailed to you upon approval)`;
      navigator.clipboard.writeText(msg).then(() => window.showToast("Login link & username copied to clipboard!"));
    };

    const btnResendCredEmail = document.getElementById("btnResendCredEmail");
    if (btnResendCredEmail) {
      btnResendCredEmail.disabled = false;
      btnResendCredEmail.textContent = "📧 Resend Live Login Email";
      btnResendCredEmail.onclick = async () => {
        btnResendCredEmail.disabled = true;
        btnResendCredEmail.textContent = "Sending...";
        try {
          const res = await window.adminFetch(`/api/super-admin/restaurants/${r.id}/resend-credentials`, {
            method: "POST"
          });
          const data = await res.json();
          if (res.ok && data.success) {
            if (quickCredUrl && data.loginUrl) quickCredUrl.value = data.loginUrl;
            window.showToast(data.message || `Sent updated login link to ${r.email}!`, "success");
          } else {
            window.showToast(data.message || "Failed to send email.", "danger");
          }
        } catch (err) {
          window.showToast("Error sending email: " + err.message, "danger");
        } finally {
          btnResendCredEmail.disabled = false;
          btnResendCredEmail.textContent = "📧 Resend Live Login Email";
        }
      };
    }

    if (credModal) credModal.classList.add("open");
  };

  // --------------------------------------------------------------------------
  // Tab Switching: Venues vs Loyalty Rewards (Kept in Restaurants)
  // --------------------------------------------------------------------------
  const tabBtnRestaurants = document.getElementById("tabBtnRestaurants");
  const tabBtnRewards = document.getElementById("tabBtnRewards");
  const tabBtnOfferRequests = document.getElementById("tabBtnOfferRequests");
  const restaurantsTabContent = document.getElementById("restaurantsTabContent");
  const rewardsTabContent = document.getElementById("rewardsTabContent");
  const offerRequestsTabContent = document.getElementById("offerRequestsTabContent");
  const offerReqBadge = document.getElementById("offerReqBadge");
  const offerRequestsTbody = document.getElementById("offerRequestsTbody");

  async function fetchOfferRequests() {
    try {
      const res = await window.adminFetch("/api/super-admin/offer-limit-requests");
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        const pending = json.data.filter(x => x.status === "pending");
        if (offerReqBadge) {
          offerReqBadge.textContent = pending.length;
          offerReqBadge.style.display = pending.length > 0 ? "inline-block" : "none";
        }
        if (offerRequestsTbody) {
          if (json.data.length === 0) {
            offerRequestsTbody.innerHTML = '<tr><td colspan="8" class="empty-state">No offer limit increase applications yet.</td></tr>';
            return;
          }
          offerRequestsTbody.innerHTML = json.data.map(req => `
            <tr>
              <td><strong>#REQ-${req.id}</strong></td>
              <td><b>${escapeHTML(req.business_name)}</b><br><small class="muted">${escapeHTML(req.owner_name)} (${escapeHTML(req.email)})</small></td>
              <td><span style="font-weight:700;color:#64748b;">${req.current_limit || 4} offers</span></td>
              <td><span style="font-weight:800;color:#b45309;background:#fef3c7;padding:3px 8px;border-radius:6px;">${req.requested_limit} offers</span></td>
              <td><small>${escapeHTML(req.reason || "None specified")}</small></td>
              <td><span class="badge ${req.status === 'approved' ? 'badge-success' : (req.status === 'pending' ? 'badge-warning' : 'badge-danger')}">${escapeHTML(req.status)}</span></td>
              <td><small>${new Date(req.created_at).toLocaleDateString()}</small></td>
              <td>
                ${req.status === 'pending' ? `
                  <button class="btn btn-xs btn-success" onclick="approveOfferRequest(${req.id}, ${req.restaurant_id}, ${req.requested_limit}, '${escapeHTML(req.business_name)}')">✓ Approve ${req.requested_limit} Offers</button>
                ` : `<span class="muted" style="font-size:12px;">Processed</span>`}
              </td>
            </tr>
          `).join("");
        }
      }
    } catch (e) {
      console.warn("Failed to fetch offer limit requests:", e);
    }
  }

  window.approveOfferRequest = async (reqId, restId, requestedLimit, name) => {
    if (!confirm(`Approve increase to ${requestedLimit} offers for "${name}"?`)) return;
    try {
      const res = await window.adminFetch(`/api/super-admin/restaurants/${restId}/reward-limit`, {
        method: "PATCH",
        body: JSON.stringify({ reward_limit: requestedLimit })
      });
      const data = await res.json();
      if (data.success) {
        window.showToast(`Approved ${requestedLimit} offers limit for "${name}"!`, "success");
        fetchRestaurants();
        fetchOfferRequests();
      } else {
        window.showToast(data.message || "Failed to update limit", "danger");
      }
    } catch (e) {
      window.showToast("Error updating limit: " + e.message, "danger");
    }
  };

  if (tabBtnRestaurants && tabBtnOfferRequests) {
    tabBtnRestaurants.addEventListener("click", () => {
      tabBtnRestaurants.className = "btn btn-primary";
      tabBtnOfferRequests.className = "btn btn-secondary";
      restaurantsTabContent.style.display = "block";
      if (offerRequestsTabContent) offerRequestsTabContent.style.display = "none";
    });
    tabBtnOfferRequests.addEventListener("click", () => {
      tabBtnOfferRequests.className = "btn btn-primary";
      tabBtnRestaurants.className = "btn btn-secondary";
      restaurantsTabContent.style.display = "none";
      if (offerRequestsTabContent) offerRequestsTabContent.style.display = "block";
      fetchOfferRequests();
    });
  }

  fetchRestaurants();
  fetchOfferRequests();
}

// ============================================================================
// 2. CUSTOMERS MANAGEMENT
// ============================================================================
async function initCustomersPage() {
  const tbody = document.getElementById("customersTbody");
  const searchInput = document.getElementById("searchCustomers");

  let allCustomers = [];

  async function fetchCustomers() {
    try {
      const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.customers);
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        allCustomers = json.data;
        renderCustomers();
      }
    } catch (e) {
      console.warn("Fetch customers error:", e.message);
    }
  }

  function renderCustomers() {
    if (!tbody) return;
    const query = (searchInput?.value || "").toLowerCase().trim();

    const filtered = allCustomers.filter(c =>
      (c.email || "").toLowerCase().includes(query) ||
      (c.name || "").toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No customers recorded yet.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(c => `
      <tr>
        <td><strong>#${c.id}</strong></td>
        <td><b>${escapeHTML(c.name || c.email.split('@')[0])}</b></td>
        <td>${escapeHTML(c.email)}</td>
        <td><span class="badge badge-info">${Number(c.visitCount || 0)} visits</span></td>
        <td>${c.lastVisitAt ? new Date(c.lastVisitAt).toLocaleString("en-IN") : "Never"}</td>
        <td>
          <button class="btn btn-sm btn-danger" onclick="deleteCustomer(${c.id}, '${escapeHTML(c.email)}')">Remove</button>
        </td>
      </tr>
    `).join("");
  }

  window.deleteCustomer = async (id, email) => {
    if (!confirm(`Are you sure you want to remove customer account "${email}"?`)) return;
    try {
      const res = await window.adminFetch(`/api/super-admin/customers/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        window.showToast("Customer removed.");
        fetchCustomers();
      } else {
        window.showToast(json.message || "Failed to remove customer", "danger");
      }
    } catch (e) {
      window.showToast("Server error", "danger");
    }
  };

  if (searchInput) searchInput.addEventListener("input", renderCustomers);

  // --------------------------------------------------------------------------
  // Tab Switching: Customers vs Ads & Promotional Banners
  // --------------------------------------------------------------------------
  const tabBtnCustomers = document.getElementById("tabBtnCustomers");
  const tabBtnBanners = document.getElementById("tabBtnBanners");
  const customersTabContent = document.getElementById("customersTabContent");
  const bannersTabContent = document.getElementById("bannersTabContent");

  if (tabBtnCustomers && tabBtnBanners && customersTabContent && bannersTabContent) {
    tabBtnCustomers.addEventListener("click", () => {
      tabBtnCustomers.className = "btn btn-primary";
      tabBtnBanners.className = "btn btn-secondary";
      customersTabContent.style.display = "block";
      bannersTabContent.style.display = "none";
    });
    tabBtnBanners.addEventListener("click", () => {
      tabBtnBanners.className = "btn btn-primary";
      tabBtnCustomers.className = "btn btn-secondary";
      customersTabContent.style.display = "none";
      bannersTabContent.style.display = "block";
      initBannersPage();
    });
  }

  fetchCustomers();
}

// ============================================================================
// 3. REWARDS MANAGEMENT
// ============================================================================
async function initRewardsPage() {
  const tbody = document.getElementById("rewardsTbody");
  const addModal = document.getElementById("addRewardModal");
  const openAddBtn = document.getElementById("openAddRewardBtn");
  const closeAddBtn = document.getElementById("closeAddRewardBtn");
  const addForm = document.getElementById("addRewardForm");

  let allRewards = [];

  async function fetchRewards() {
    try {
      const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.rewards);
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        allRewards = json.data;
        renderRewards();
      }
    } catch (e) {
      console.warn("Fetch rewards error:", e.message);
    }
  }

  function renderRewards() {
    if (!tbody) return;
    if (allRewards.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No rewards created yet.</td></tr>';
      return;
    }

    tbody.innerHTML = allRewards.map(rw => {
      const badgeClass = rw.status === "active" ? "badge-success" : "badge-warning";
      return `
        <tr>
          <td><strong>#${rw.id}</strong></td>
          <td><b>${escapeHTML(rw.reward_name)}</b><br><small class="muted">${escapeHTML(rw.description || "")}</small></td>
          <td>${escapeHTML(rw.restaurant_name || "All Venues")}</td>
          <td>
            <div style="display:inline-flex;align-items:center;gap:4px;background:#f1f5f9;border:1px solid #cbd5e1;padding:3px 8px;border-radius:8px;">
              <button class="btn btn-xs btn-outline" style="padding:1px 6px;font-weight:bold;font-size:13px;" onclick="adjustRewardVisits(${rw.id}, -1, ${rw.visits_required})" title="Decrease milestone requirement">-</button>
              <span class="badge badge-info" style="font-size:12px;font-weight:700;margin:0 2px;">${rw.visits_required} Visits</span>
              <button class="btn btn-xs btn-outline" style="padding:1px 6px;font-weight:bold;font-size:13px;" onclick="adjustRewardVisits(${rw.id}, 1, ${rw.visits_required})" title="Increase milestone requirement">+</button>
            </div>
          </td>
          <td>${escapeHTML(rw.reward_type)} (${rw.reward_value > 0 ? rw.reward_value + '%' : 'Complimentary'})</td>
          <td><span class="badge ${badgeClass}">${rw.status}</span></td>
          <td>
            <div class="action-group">
              <button class="btn btn-sm ${rw.status === 'active' ? 'btn-outline' : 'btn-success'}" onclick="toggleRewardStatus(${rw.id}, '${rw.status}')">
                ${rw.status === 'active' ? 'Deactivate' : 'Activate'}
              </button>
              <button class="btn btn-sm btn-danger" onclick="deleteReward(${rw.id}, '${escapeHTML(rw.reward_name)}')">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  window.adjustRewardVisits = async (id, delta, currentVisits) => {
    const nextVisits = Math.max(1, (currentVisits || 1) + delta);
    if (nextVisits === currentVisits) return;
    try {
      const res = await window.adminFetch(`/api/super-admin/rewards/${id}/visits`, {
        method: "PATCH",
        body: JSON.stringify({ visits_required: nextVisits })
      });
      const data = await res.json();
      if (data.success) {
        window.showToast(`Milestone updated to ${nextVisits} visits!`, "success");
        fetchRewards();
      } else {
        window.showToast(data.message || "Failed to update milestone", "danger");
      }
    } catch (e) {
      window.showToast("Server error updating milestone", "danger");
    }
  };

  window.toggleRewardStatus = async (id, currentStatus) => {
    const nextStatus = currentStatus === "active" ? "inactive" : "active";
    try {
      const res = await window.adminFetch(`/api/super-admin/rewards/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (data.success) {
        window.showToast(`Reward is now ${nextStatus}.`);
        fetchRewards();
      }
    } catch (e) {
      window.showToast("Failed to toggle status", "danger");
    }
  };

  window.deleteReward = async (id, name) => {
    if (!confirm(`Delete reward "${name}"?`)) return;
    try {
      const res = await window.adminFetch(`/api/super-admin/rewards/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        window.showToast("Reward deleted.");
        fetchRewards();
      }
    } catch (e) {
      window.showToast("Server error", "danger");
    }
  };

  if (openAddBtn && addModal) openAddBtn.addEventListener("click", () => addModal.classList.add("open"));
  if (closeAddBtn && addModal) closeAddBtn.addEventListener("click", () => addModal.classList.remove("open"));

  if (addForm) {
    addForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        reward_name: addForm.elements.reward_name.value.trim(),
        description: addForm.elements.description.value.trim(),
        visits_required: Number(addForm.elements.visits_required.value),
        reward_type: addForm.elements.reward_type.value,
        reward_value: Number(addForm.elements.reward_value.value || 0),
        status: "active"
      };

      try {
        const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.rewards, {
          method: "POST",
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.success) {
          window.showToast("Reward added successfully!");
          addModal.classList.remove("open");
          addForm.reset();
          fetchRewards();
        } else {
          window.showToast(data.message || "Failed to add reward", "danger");
        }
      } catch (err) {
        window.showToast("Connection error", "danger");
      }
    });
  }

  fetchRewards();
}

// ============================================================================
// 4. BANNERS & ADVERTISEMENTS MANAGEMENT
// ============================================================================
async function initBannersPage() {
  const tbody = document.getElementById("bannersTbody");
  const addModal = document.getElementById("addBannerModal");
  const openAddBtn = document.getElementById("openAddBannerBtn");
  const closeAddBtn = document.getElementById("closeAddBannerBtn");
  const addForm = document.getElementById("addBannerForm");

  let allBanners = [];

  async function fetchBanners() {
    try {
      const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.banners);
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        allBanners = json.data;
        renderBanners();
      }
    } catch (e) {
      console.warn("Fetch banners error:", e.message);
    }
  }

  function renderBanners() {
    if (!tbody) return;
    if (allBanners.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No advertising campaigns found.</td></tr>';
      return;
    }

    tbody.innerHTML = allBanners.map(b => `
      <tr>
        <td><strong>#${b.id}</strong></td>
        <td>
          ${b.image_url ? `<img src="${escapeHTML(b.image_url)}" style="width:60px;height:40px;object-fit:cover;border-radius:6px;border:1px solid #e2e8f0;" alt="Banner">` : '<span class="muted" style="font-size:12px;">No image</span>'}
        </td>
        <td><b>${escapeHTML(b.title)}</b></td>
        <td>${escapeHTML(b.description)}</td>
        <td><span class="badge badge-info">${escapeHTML(b.placement)}</span></td>
        <td><span class="badge ${b.status === 'active' ? 'badge-success' : 'badge-warning'}">${b.status}</span></td>
        <td>
          <div class="action-group">
            <button class="btn btn-sm ${b.status === 'active' ? 'btn-outline' : 'btn-success'}" onclick="toggleBannerStatus(${b.id}, '${b.status}')">
              ${b.status === 'active' ? 'Deactivate' : 'Publish'}
            </button>
            <button class="btn btn-sm btn-danger" onclick="deleteBanner(${b.id}, '${escapeHTML(b.title)}')">Delete</button>
          </div>
        </td>
      </tr>
    `).join("");
  }

  window.toggleBannerStatus = async (id, status) => {
    const next = status === "active" ? "inactive" : "active";
    try {
      const res = await window.adminFetch(`/api/super-admin/banners/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: next })
      });
      const data = await res.json();
      if (data.success) {
        window.showToast(`Campaign is now ${next}.`);
        fetchBanners();
      }
    } catch (e) {
      window.showToast("Failed to update status", "danger");
    }
  };

  window.deleteBanner = async (id, title) => {
    if (!confirm(`Delete campaign "${title}"?`)) return;
    try {
      const res = await window.adminFetch(`/api/super-admin/banners/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        window.showToast("Campaign deleted.");
        fetchBanners();
      }
    } catch (e) {
      window.showToast("Server error", "danger");
    }
  };

  // Image upload handling for Add Banner Modal
  const bannerFileInput = document.getElementById("bannerImageFileInput");
  const bannerBase64Input = document.getElementById("bannerImageBase64");
  const bannerUrlInput = document.getElementById("bannerImageUrlInput");
  const bannerPreviewContainer = document.getElementById("bannerImagePreviewContainer");
  const bannerPreviewImg = document.getElementById("bannerImagePreview");
  const removeBannerImgBtn = document.getElementById("removeBannerImageBtn");

  if (bannerFileInput) {
    bannerFileInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        window.showToast("Please select a valid image file.", "danger");
        return;
      }
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        const base64 = loadEvent.target?.result;
        if (bannerBase64Input) bannerBase64Input.value = base64;
        if (bannerPreviewImg) bannerPreviewImg.src = base64;
        if (bannerPreviewContainer) bannerPreviewContainer.style.display = "block";
      };
      reader.readAsDataURL(file);
    });
  }

  if (removeBannerImgBtn) {
    removeBannerImgBtn.addEventListener("click", () => {
      if (bannerFileInput) bannerFileInput.value = "";
      if (bannerBase64Input) bannerBase64Input.value = "";
      if (bannerPreviewContainer) bannerPreviewContainer.style.display = "none";
      if (bannerPreviewImg) bannerPreviewImg.src = "";
    });
  }

  if (bannerUrlInput) {
    bannerUrlInput.addEventListener("input", () => {
      const url = bannerUrlInput.value.trim();
      if (url && !bannerBase64Input?.value) {
        if (bannerPreviewImg) bannerPreviewImg.src = url;
        if (bannerPreviewContainer) bannerPreviewContainer.style.display = "block";
      } else if (!url && !bannerBase64Input?.value) {
        if (bannerPreviewContainer) bannerPreviewContainer.style.display = "none";
      }
    });
  }

  if (openAddBtn && addModal) openAddBtn.addEventListener("click", () => addModal.classList.add("open"));
  if (closeAddBtn && addModal) closeAddBtn.addEventListener("click", () => addModal.classList.remove("open"));

  if (addForm) {
    addForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const imageUrl = bannerBase64Input?.value || addForm.elements.image_url?.value.trim() || "";
      const payload = {
        title: addForm.elements.title.value.trim(),
        description: addForm.elements.description.value.trim(),
        image_url: imageUrl,
        placement: addForm.elements.placement.value,
        redirect_url: addForm.elements.redirect_url.value.trim() || "#",
        status: "active"
      };

      try {
        const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.banners, {
          method: "POST",
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.success) {
          window.showToast("Campaign published successfully!");
          addModal.classList.remove("open");
          addForm.reset();
          if (bannerBase64Input) bannerBase64Input.value = "";
          if (bannerPreviewContainer) bannerPreviewContainer.style.display = "none";
          fetchBanners();
        } else {
          window.showToast(data.message || "Failed to add campaign", "danger");
        }
      } catch (err) {
        window.showToast("Connection error", "danger");
      }
    });
  }

  fetchBanners();
}

// ============================================================================
// 5. PLATFORM SETTINGS + ADMIN PROFILE
// ============================================================================
async function initSettingsPage() {
  const form = document.getElementById("platformSettingsForm");
  const profileForm = document.getElementById("adminProfileForm");
  const adminNameInput = document.getElementById("adminNameInput");
  const adminEmailInput = document.getElementById("adminEmailInput");
  const profileMsg = document.getElementById("profileMsg");
  const profileSaveBtn = document.getElementById("profileSaveBtn");

  // Load platform settings
  if (form) {
    async function loadSettings() {
      try {
        const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.settings);
        if (!res.ok) return;
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          json.data.forEach(item => {
            const input = form.elements[item.setting_key];
            if (input) {
              input.value = item.setting_value;
            }
          });
        }
      } catch (e) {
        console.warn("Load settings error:", e.message);
      }
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const settings = {
        platform_name: form.elements.platform_name?.value.trim(),
        support_email: form.elements.support_email?.value.trim(),
        auto_approve_venues: form.elements.auto_approve_venues?.value
      };
      if (form.elements.scan_cooldown_minutes) {
        settings.scan_cooldown_minutes = form.elements.scan_cooldown_minutes.value.trim();
      }

      try {
        const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.settings, {
          method: "POST",
          body: JSON.stringify({ settings })
        });
        const json = await res.json();
        if (json.success) {
          window.showToast("Platform configuration saved successfully!");
        } else {
          window.showToast(json.message || "Failed to save settings", "danger");
        }
      } catch (err) {
        window.showToast("Connection error saving settings", "danger");
      }
    });

    loadSettings();
  }

  // Load current admin info into profile form
  if (adminNameInput || adminEmailInput) {
    try {
      const meRes = await window.adminFetch("/api/super-admin/me");
      if (meRes.ok) {
        const meJson = await meRes.json();
        if (meJson.success && meJson.admin) {
          if (adminNameInput) adminNameInput.value = meJson.admin.name || "";
          if (adminEmailInput) adminEmailInput.value = meJson.admin.email || "";
        }
      }
    } catch (e) {
      console.warn("Could not load admin profile:", e.message);
    }
  }

  // Handle admin profile form submission
  if (profileForm) {
    profileForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (profileMsg) profileMsg.style.display = "none";

      const name = profileForm.elements.name?.value.trim();
      const email = profileForm.elements.email?.value.trim();
      const currentPassword = profileForm.elements.currentPassword?.value;
      const newPassword = profileForm.elements.newPassword?.value;
      const confirmPassword = profileForm.elements.confirmPassword?.value;

      // Client-side validation
      if (newPassword && newPassword !== confirmPassword) {
        showProfileMsg("New password and confirm password do not match.", "danger");
        return;
      }
      if (newPassword && newPassword.length < 6) {
        showProfileMsg("New password must be at least 6 characters.", "danger");
        return;
      }

      if (profileSaveBtn) {
        profileSaveBtn.disabled = true;
        profileSaveBtn.textContent = "Saving...";
      }

      try {
        const res = await window.adminFetch("/api/super-admin/profile", {
          method: "PATCH",
          body: JSON.stringify({ name, email, currentPassword, newPassword, confirmPassword })
        });
        const data = await res.json();

        if (data.success) {
          showProfileMsg(data.message, "success");
          window.showToast(data.message);
          // Clear password fields
          profileForm.elements.currentPassword.value = "";
          if (profileForm.elements.newPassword) profileForm.elements.newPassword.value = "";
          if (profileForm.elements.confirmPassword) profileForm.elements.confirmPassword.value = "";
          // If password or username changed, redirect to login after 2s
          if (data.passwordChanged) {
            setTimeout(() => {
              localStorage.removeItem("superAdminToken");
              window.location.href = "../login.html";
            }, 2000);
          }
        } else {
          showProfileMsg(data.message || "Failed to update profile.", "danger");
        }
      } catch (err) {
        showProfileMsg("Server connection error. Please try again.", "danger");
      } finally {
        if (profileSaveBtn) {
          profileSaveBtn.disabled = false;
          profileSaveBtn.textContent = "Update Account";
        }
      }
    });
  }

  function showProfileMsg(text, type) {
    if (!profileMsg) return;
    profileMsg.textContent = text;
    profileMsg.style.display = "block";
    profileMsg.style.background = type === "success" ? "rgba(72,187,120,0.15)" : "rgba(229,62,62,0.12)";
    profileMsg.style.color = type === "success" ? "#276749" : "#c53030";
    profileMsg.style.border = `1px solid ${type === "success" ? "#9ae6b4" : "#feb2b2"}`;
  }
}

// ============================================================================
// 6. ACTIVITY LOGS
// ============================================================================
async function initActivityLogsPage() {
  const tbody = document.getElementById("logsTbody");
  if (!tbody) return;

  try {
    const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.activityLogs);
    if (!res.ok) return;
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) {
      if (json.data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty-state">No audit logs recorded yet.</td></tr>';
        return;
      }
      tbody.innerHTML = json.data.map(log => `
        <tr>
          <td><strong>#${log.id}</strong></td>
          <td><b>${escapeHTML(log.action)}</b></td>
          <td>${escapeHTML(log.description || "—")}</td>
          <td>${new Date(log.created_at).toLocaleString("en-IN")}</td>
        </tr>
      `).join("");
    }
  } catch (e) {
    console.warn("Logs error:", e.message);
  }
}

// ============================================================================
// 7. ANALYTICS
// ============================================================================
async function initAnalyticsPage() {
  const visitsTbody = document.getElementById("analyticsVisitsTbody");
  const venuesTbody = document.getElementById("analyticsVenuesTbody");

  try {
    const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.analytics);
    if (!res.ok) return;
    const json = await res.json();
    if (json.success && json.data) {
      const { dailyVisits, topVenues } = json.data;

      if (visitsTbody && Array.isArray(dailyVisits)) {
        visitsTbody.innerHTML = dailyVisits.length === 0 ?
          '<tr><td colspan="2" class="empty-state">No visit data recorded yet.</td></tr>' :
          dailyVisits.map(d => `
            <tr>
              <td>${new Date(d.visit_date).toLocaleDateString("en-IN", { dateStyle: 'medium' })}</td>
              <td><b>${d.count} scans</b></td>
            </tr>
          `).join("");
      }

      if (venuesTbody && Array.isArray(topVenues)) {
        venuesTbody.innerHTML = topVenues.length === 0 ?
          '<tr><td colspan="2" class="empty-state">No venue data recorded yet.</td></tr>' :
          topVenues.map(v => `
            <tr>
              <td><b>${escapeHTML(v.business_name)}</b></td>
              <td><span class="badge badge-info">${v.total_scans} scans</span></td>
            </tr>
          `).join("");
      }
    }
  } catch (e) {
    console.warn("Analytics error:", e.message);
  }
}
