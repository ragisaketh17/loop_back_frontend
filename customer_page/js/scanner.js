function initCustomerScanner() {
  const triggerScanModal = document.getElementById('triggerScanModal');
  const dockScanPill = document.getElementById('dockScanPill');
  const scannerModal = document.getElementById('scannerModal');
  const closeScanModal = document.getElementById('closeScanModal');

  let html5QrScanner = null;
  let isCameraActive = false;

  let qrLibPromise = null;
  function loadQrScannerLib() {
    if (typeof Html5Qrcode !== 'undefined') return Promise.resolve();
    if (qrLibPromise) return qrLibPromise;
    qrLibPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = '/customer_page/js/html5-qrcode.min.js';
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('Failed to load scanner module'));
        document.body.appendChild(s);
    });
    return qrLibPromise;
  }

  async function startCameraScanner() {
    const statusMsg = document.getElementById('cameraStatusMsg');
    if (typeof Html5Qrcode === 'undefined') {
      if (statusMsg) statusMsg.textContent = "Loading camera scanner...";
      try {
        await loadQrScannerLib();
      } catch (_) {
        if (statusMsg) statusMsg.textContent = "Camera module not ready. Select a restaurant below.";
        return;
      }
    }
    if (typeof Html5Qrcode === 'undefined') {
      if (statusMsg) statusMsg.textContent = "Camera module not ready. Select a restaurant below.";
      return;
    }

    try {
      if (!html5QrScanner) {
        html5QrScanner = new Html5Qrcode("qr-reader");
      }
      if (statusMsg) statusMsg.textContent = "Starting camera... Please allow camera access.";

      await html5QrScanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 220, height: 220 }
      },
        (decodedText, decodedResult) => {

          if (statusMsg) statusMsg.textContent = "✓ QR Scanned! Opening restaurant web page...";
          stopCameraScanner().then(() => {
              handleScannedQrResult(decodedText);
          });
      },
        (errorMessage) => {

        }
      );
      isCameraActive = true;
      if (statusMsg) statusMsg.textContent = "📷 Camera active! Point at the restaurant's billing standee QR.";
    } catch (err) {
      console.warn("Camera start failed:", err);
      isCameraActive = false;
      if (statusMsg) statusMsg.textContent = "Camera access denied or unavailable. Use the quick selector below.";
    }
  }

  async function stopCameraScanner() {
    if (html5QrScanner && isCameraActive) {
      try {
        await html5QrScanner.stop();
      } catch (e) {
        console.warn("Camera stop error:", e);
      }
      isCameraActive = false;
    }
  }

  function handleScannedQrResult(qrText) {
    if (!qrText) return;
    let targetRestaurantId = 1;

    try {

      const urlObj = new URL(qrText, window.location.origin);
      const rid = urlObj.searchParams.get("restaurantId") ||
        urlObj.searchParams.get("restaurant_id") ||
        urlObj.searchParams.get("venue");
      if (rid) {
        targetRestaurantId = parseInt(rid, 10);
      }
    } catch (e) {

      const match = qrText.match(/restaurantId[=:]\s*(\d+)/i) || qrText.match(/id[=:]\s*(\d+)/i);
      if (match) targetRestaurantId = parseInt(match[1], 10);
    }

    window.location.href = `/scan?restaurantId=${targetRestaurantId}`;
  }

  function openScanner() {
    if (!scannerModal) return;
    scannerModal.classList.add('open');
    scannerModal.setAttribute('aria-hidden', 'false');
    startCameraScanner();
  }

  function closeScanner() {
    if (!scannerModal) return;
    stopCameraScanner();
    scannerModal.classList.remove('open');
    scannerModal.setAttribute('aria-hidden', 'true');
  }

  if (triggerScanModal) triggerScanModal.addEventListener('click', openScanner);
  if (dockScanPill) dockScanPill.addEventListener('click', openScanner);
  if (closeScanModal) closeScanModal.addEventListener('click', closeScanner);

}
