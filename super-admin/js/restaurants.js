function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      }[c]));
}

async function initRestaurantsPage() {
  const tbody = document.getElementById("restaurantsTbody");
  const searchInput = document.getElementById("searchRestaurants");
  const statusFilter = document.getElementById("statusFilter");
  const addModal = document.getElementById("addRestaurantModal");
  const openAddBtn = document.getElementById("openAddRestaurantBtn");
  const closeAddBtn = document.getElementById("closeAddRestaurantBtn");
  const addForm = document.getElementById("addRestaurantForm");
  const pendingBadge = document.getElementById("pendingBadge");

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
          const text = `🍽️ Loop Back Restaurant Dashboard\nRestaurant: ${r.business_name}\nLogin URL: ${window.location.origin}/restaurant\nUsername: ${r.email}\n(Use the password emailed to you on approval)`;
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
    if (quickCredUrl) quickCredUrl.value = `${window.location.origin}/restaurant`;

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
      const msg = `🍽️ Loop Back Restaurant Dashboard\nRestaurant: ${r.business_name}\nLogin URL: ${window.location.origin}/restaurant\nUsername: ${r.email}\n(Use the password emailed to you upon approval)`;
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

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initRestaurantsPage);
  } else {
    initRestaurantsPage();
  }
