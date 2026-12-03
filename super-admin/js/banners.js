function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      }[c]));
}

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

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBannersPage);
  } else {
    initBannersPage();
  }
