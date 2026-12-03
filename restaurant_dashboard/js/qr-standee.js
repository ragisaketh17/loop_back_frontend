$("btn-copy-link")?.addEventListener("click", async () => {
    const url = $("counter-url-text").textContent;
    if (url && url !== "Loading...") {
      try {
        await navigator.clipboard.writeText(url);
        const btn = $("btn-copy-link");
        btn.textContent = "✓ Copied!";
        setTimeout(() => { btn.textContent = "📋 Copy Link"; }, 2000);
      } catch (e) {
        alert("Counter URL: " + url);
      }
    }
});

async function downloadStandeeWithDetails(rest) {
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 1400;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 1000, 1400);
  grad.addColorStop(0, "#280016");
  grad.addColorStop(1, "#440026");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1000, 1400);

  ctx.strokeStyle = "#FFD814";
  ctx.lineWidth = 14;
  ctx.strokeRect(30, 30, 940, 1340);

  ctx.fillStyle = "#FFD814";
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("↻ LOOP BACK LOYALTY BILLING COUNTER", 500, 110);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 54px Impact, sans-serif";
  const rName = (rest.name || "RESTAURANT").toUpperCase();
  ctx.fillText(rName, 500, 185);

  ctx.fillStyle = "#FFD814";
  ctx.font = "600 28px sans-serif";
  ctx.fillText(`Restaurant Owner: ${rest.owner || "Manager"}`, 500, 235);

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(160, 280, 680, 700, 28);
  } else {
    ctx.rect(160, 280, 680, 700);
  }
  ctx.fill();

  ctx.fillStyle = "#111111";
  ctx.font = "bold 25px sans-serif";
  ctx.fillText("SCAN WITH CAMERA TO COLLECT REWARDS", 500, 335);

  if (rest.qrCodeDataUrl) {
    const qrImg = new Image();
    qrImg.crossOrigin = "anonymous";
    await new Promise((resolve) => {
        qrImg.onload = resolve;
        qrImg.onerror = resolve;
        qrImg.src = rest.qrCodeDataUrl;
    });
    ctx.drawImage(qrImg, 210, 380, 580, 580);
  }

  ctx.fillStyle = "#666666";
  ctx.font = "500 22px sans-serif";
  ctx.fillText("Instant Visit Stamps · Zero App Download Required", 500, 1020);

  ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
  ctx.font = "600 22px sans-serif";
  ctx.fillText("Powered by Loop Back Loyalty Platform · Team Up!", 500, 1220);

  const dlLink = document.createElement("a");
  dlLink.download = `${(rest.name || "restaurant").toLowerCase().replace(/[^a-z0-9]/g, "-")}-standee-card.png`;
  dlLink.href = canvas.toDataURL("image/png");
  dlLink.click();
}

$("links-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("links-msg");
    const btn = $("links-save");
    msg.style.color = "";
    msg.textContent = "";
    btn.disabled = true;

    try {
      const res = await fetch("/admin/links", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
              instagramUrl: $("l-insta").value,
              facebookUrl: $("l-fb").value,
              googleReviewUrl: $("l-google").value,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 401) return showLogin();
      if (!res.ok) throw new Error(body.error || "Could not save.");

      $("l-insta").value = body.instagramUrl || "";
      $("l-fb").value = body.facebookUrl || "";
      $("l-google").value = body.googleReviewUrl || "";
      msg.style.color = "#17803d";
      msg.textContent = "Saved. Customers see the new links next time they open the page.";
    } catch (err) {
      msg.textContent = err.message;
    } finally {
      btn.disabled = false;
    }
});
