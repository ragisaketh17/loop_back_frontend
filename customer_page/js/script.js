function initCustomerApp() {
  const API_BASE = window.LOOPBACK_API_BASE || (window.location.origin.includes(':5000') ? '' : '');

  const urlParams = new URLSearchParams(window.location.search);
  let selectedRestaurantId = parseInt(urlParams.get('restaurantId') || '1', 10);
  if (isNaN(selectedRestaurantId) || selectedRestaurantId < 1) selectedRestaurantId = 1;

  const magicEmail = urlParams.get('email');
  const verifiedParam = urlParams.get('verified');
  if (magicEmail && verifiedParam === '1') {
    const cleanEmail = magicEmail.trim().toLowerCase();
    localStorage.setItem('lb_customer_session', 'active');
    localStorage.setItem('lb_customer_email', cleanEmail);
    sessionStorage.setItem('lb_customer_session', 'active');
    sessionStorage.setItem('lb_customer_email', cleanEmail);
  }

  let currentCustomerEmail = localStorage.getItem('lb_customer_email') || sessionStorage.getItem('lb_customer_email') || '';
  let currentVisitCount = 0;
  let restaurantData = null;
  let currentOffers = [];

  const toastEl = document.getElementById('lbToast');
  function showToast(message, duration = 3000) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    setTimeout(() => toastEl.classList.remove('show'), duration);
  }

  function escapeHTML(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const customerLoginScreen = document.getElementById('customerLoginScreen');
  const customerAppScreen = document.getElementById('customerAppScreen');
  const currentCustomerName = document.getElementById('currentCustomerName');
  const openCustomerLoginBtn = document.getElementById('openCustomerLoginBtn');
  const customerProfileModal = document.getElementById('customerProfileModal');
  const closeProfileModalBtn = document.getElementById('closeProfileModalBtn');
  const profileModalEmail = document.getElementById('profileModalEmail');
  const profileSignOutActionBtn = document.getElementById('profileSignOutActionBtn');

  function showLoginScreen() {
    if (customerProfileModal) customerProfileModal.style.display = 'none';
    if (customerLoginScreen) customerLoginScreen.style.display = 'flex';
    if (customerAppScreen) customerAppScreen.style.display = 'none';
    loginStepEmail.classList.add('active');
    loginStepOtp.classList.remove('active');
    if (custEmailInput) custEmailInput.value = currentCustomerEmail || '';
    if (emailLoginMsg) emailLoginMsg.textContent = '';
  }

  function showAppScreen() {
    if (customerLoginScreen) customerLoginScreen.style.display = 'none';
    if (customerAppScreen) customerAppScreen.style.display = 'flex';
    if (!urlParams.get('restaurantId') && !customerAppScreen?.dataset.routeSynced) {
      if (customerAppScreen) customerAppScreen.dataset.routeSynced = '1';
      const initialView = resolveCustomerViewFromPath(window.location.pathname);
      switchView(initialView, false);
      const cleanRoute = CUSTOMER_VIEW_ROUTES[initialView] || '/customer/home.html';
      if (window.location.pathname !== cleanRoute) {
        window.history.replaceState({ viewName: initialView }, '', cleanRoute + window.location.search);
      }
    }
    updateCustomerUiState();
    loadAppData();
  }

  function updateCustomerUiState() {
    if (currentCustomerEmail) {
      if (currentCustomerName) {
        currentCustomerName.textContent = currentCustomerEmail.split('@')[0];
      }
      if (profileModalEmail) {
        profileModalEmail.textContent = currentCustomerEmail;
      }
      const pve = document.getElementById('profileViewEmail');
      if (pve) pve.textContent = currentCustomerEmail;
    } else {
      if (currentCustomerName) {
        currentCustomerName.textContent = 'Diner';
      }
    }
  }

  if (closeProfileModalBtn) {
    closeProfileModalBtn.addEventListener('click', () => {
        if (customerProfileModal) customerProfileModal.style.display = 'none';
    });
  }

  const handleSignOut = async () => {
    try {
      await fetch(`${API_BASE}/api/logout`, { method: 'POST', credentials: 'include' });
    } catch (_) {}
    localStorage.removeItem('lb_customer_session');
    localStorage.removeItem('lb_customer_email');
    sessionStorage.removeItem('lb_customer_session');
    sessionStorage.removeItem('lb_customer_email');
    currentCustomerEmail = '';
    showToast("Signed out successfully.");
    showLoginScreen();
  };

  if (profileSignOutActionBtn) {
    profileSignOutActionBtn.addEventListener('click', handleSignOut);
  }
  const profileViewSignOutBtn = document.getElementById('profileViewSignOutBtn');
  if (profileViewSignOutBtn) {
    profileViewSignOutBtn.addEventListener('click', handleSignOut);
  }

  async function checkTabSession() {
    const isLocalActive = localStorage.getItem('lb_customer_session') === 'active' ||
      sessionStorage.getItem('lb_customer_session') === 'active';
    if (isLocalActive) {
      currentCustomerEmail = localStorage.getItem('lb_customer_email') || sessionStorage.getItem('lb_customer_email') || '';
      showAppScreen();
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/me?restaurantId=${selectedRestaurantId}`, { credentials: 'include' });
      if (res.ok) {
        const meData = await res.json();
        if (meData && meData.email) {
          currentCustomerEmail = meData.email;
          localStorage.setItem('lb_customer_session', 'active');
          localStorage.setItem('lb_customer_email', currentCustomerEmail);
          sessionStorage.setItem('lb_customer_session', 'active');
          sessionStorage.setItem('lb_customer_email', currentCustomerEmail);
          showAppScreen();
          return;
        }
      }
    } catch (_) {}

    showLoginScreen();
  }

  const dockButtons = document.querySelectorAll('.dock-btn');
  const views = {
    home: document.getElementById('viewHome'),
    history: document.getElementById('viewHistory'),
    explore: document.getElementById('viewExplore'),
    profile: document.getElementById('viewProfile')
  };

  const CUSTOMER_VIEW_ROUTES = {
    home: '/customer/home.html',
    history: '/customer/history.html',
    explore: '/customer/explore.html',
    profile: '/customer/profile.html'
  };

  function resolveCustomerViewFromPath(pathname) {
    const clean = String(pathname || '').toLowerCase();
    for (const [viewName, route] of Object.entries(CUSTOMER_VIEW_ROUTES)) {
      if (clean === route || clean.endsWith('/' + viewName + '.html')) {
        return viewName;
      }
    }
    return 'home';
  }

  function switchView(viewName, pushUrl = true) {
    dockButtons.forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-target') === viewName);
    });

    Object.entries(views).forEach(([name, el]) => {
        if (!el) return;
        el.classList.toggle('active', name === viewName);
    });

    if (pushUrl && !urlParams.get('restaurantId') && CUSTOMER_VIEW_ROUTES[viewName]) {
      const nextRoute = CUSTOMER_VIEW_ROUTES[viewName];
      if (window.location.pathname !== nextRoute) {
        window.history.pushState({ viewName }, '', nextRoute + window.location.search);
      }
    }

    const scrollBody = document.querySelector('.app-scroll-body');
    if (scrollBody) scrollBody.scrollTop = 0;

    if (viewName === 'history') {
      loadHistoryData();
    }
  }

  window.addEventListener('popstate', () => {
      if (customerAppScreen && customerAppScreen.style.display !== 'none') {
        switchView(resolveCustomerViewFromPath(window.location.pathname), false);
      }
  });

  dockButtons.forEach(btn => {
      btn.addEventListener('click', () => {
          const targetView = btn.getAttribute('data-target');
          if (targetView) switchView(targetView, true);
      });
  });

  const loginStepEmail = document.getElementById('loginStepEmail');
  const loginStepOtp = document.getElementById('loginStepOtp');
  const customerEmailForm = document.getElementById('customerEmailForm');
  const custEmailInput = document.getElementById('custEmailInput');
  const emailLoginMsg = document.getElementById('emailLoginMsg');
  const sendOtpSubmitBtn = document.getElementById('sendOtpSubmitBtn');

  const customerOtpForm = document.getElementById('customerOtpForm');
  const otpTargetEmail = document.getElementById('otpTargetEmail');
  const otpVerifyMsg = document.getElementById('otpVerifyMsg');
  const verifyOtpSubmitBtn = document.getElementById('verifyOtpSubmitBtn');
  const backToEmailBtn = document.getElementById('backToEmailBtn');
  const resendOtpBtn = document.getElementById('resendOtpBtn');
  const otpDigits = document.querySelectorAll('.otp-digit');

  let pendingOtpEmail = '';

  async function requestOtp(email) {
    emailLoginMsg.textContent = '';
    sendOtpSubmitBtn.disabled = true;
    sendOtpSubmitBtn.innerHTML = '<span>Sending Passcode...</span>';

    try {
      const res = await fetch(`${API_BASE}/api/send-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, restaurantId: selectedRestaurantId, source: 'landing', isScan: false })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send passcode.');

      pendingOtpEmail = email;
      if (otpTargetEmail) otpTargetEmail.textContent = email;

      loginStepEmail.classList.remove('active');
      loginStepOtp.classList.add('active');
      if (data.code) {
        const codeStr = String(data.code);
        otpDigits.forEach((d, idx) => { if (codeStr[idx]) d.value = codeStr[idx]; });
        showToast(`Code: ${data.code} (Dev/Console mode)`);
      } else {
        if (otpDigits[0]) otpDigits[0].focus();
        showToast("One-time passcode sent to your email!");
      }
    } catch (err) {
      emailLoginMsg.textContent = err.message || 'Error sending passcode.';
    } finally {
      sendOtpSubmitBtn.disabled = false;
      sendOtpSubmitBtn.innerHTML = '<span>Get One-Time Passcode</span> <span class="btn-arrow">&rarr;</span>';
    }
  }

  if (customerEmailForm) {
    customerEmailForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = custEmailInput.value.trim().toLowerCase();
        if (!email) return;
        requestOtp(email);
    });
  }

  otpDigits.forEach((digit, idx) => {
      digit.addEventListener('input', (e) => {
          const val = e.target.value;
          if (val.length === 1 && idx < otpDigits.length - 1) {
            otpDigits[idx + 1].focus();
          }
      });
      digit.addEventListener('keydown', (e) => {
          if (e.key === 'Backspace' && !digit.value && idx > 0) {
            otpDigits[idx - 1].focus();
          }
      });
  });

  function getEnteredOtp() {
    return Array.from(otpDigits).map(d => d.value.trim()).join('');
  }

  if (customerOtpForm) {
    customerOtpForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const otp = getEnteredOtp();
        if (otp.length < 6) {
          otpVerifyMsg.textContent = "Please enter all 6 digits.";
          return;
        }

        otpVerifyMsg.textContent = '';
        verifyOtpSubmitBtn.disabled = true;
        verifyOtpSubmitBtn.innerHTML = '<span>Verifying...</span>';

        try {
          const res = await fetch(`${API_BASE}/api/verify-otp`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  email: pendingOtpEmail,
                  code: otp,
                  otp: otp,
                  restaurantId: selectedRestaurantId
              })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Incorrect passcode.');

          localStorage.setItem('lb_customer_session', 'active');
          localStorage.setItem('lb_customer_email', pendingOtpEmail);
          sessionStorage.setItem('lb_customer_session', 'active');
          sessionStorage.setItem('lb_customer_email', pendingOtpEmail);
          currentCustomerEmail = pendingOtpEmail;

          showToast("Passcode verified! Welcome to Loop Back.");
          showAppScreen();
        } catch (err) {
          otpVerifyMsg.textContent = err.message || 'Passcode verification failed.';
        } finally {
          verifyOtpSubmitBtn.disabled = false;
          verifyOtpSubmitBtn.innerHTML = '<span>Verify &amp; Open My Pass</span> <span class="btn-arrow">&rarr;</span>';
        }
    });
  }

  if (backToEmailBtn) {
    backToEmailBtn.addEventListener('click', () => {
        loginStepOtp.classList.remove('active');
        loginStepEmail.classList.add('active');
        if (custEmailInput) custEmailInput.focus();
    });
  }

  if (resendOtpBtn) {
    resendOtpBtn.addEventListener('click', () => {
        if (pendingOtpEmail) requestOtp(pendingOtpEmail);
    });
  }

  async function loadAppData() {
    await Promise.all([
        fetchActiveRestaurantAndStatus(),
        loadActiveAdBanner(),
        loadExploreDirectory()
    ]);
    loadHistoryData();
  }

  async function fetchActiveRestaurantAndStatus() {
    try {

      const meRes = await fetch(`${API_BASE}/api/me?restaurantId=${selectedRestaurantId}`, { credentials: 'include' });
      if (meRes.ok) {
        const meData = await meRes.json();
        currentVisitCount = Number(meData.visits || 0);
        currentOffers = meData.offers || [];
        if (meData.email && !currentCustomerEmail) {
          currentCustomerEmail = meData.email;
          localStorage.setItem('lb_customer_session', 'active');
          localStorage.setItem('lb_customer_email', currentCustomerEmail);
          updateCustomerUiState();
        }
      } else if (meRes.status === 401) {
        localStorage.removeItem('lb_customer_session');
        localStorage.removeItem('lb_customer_email');
        sessionStorage.removeItem('lb_customer_session');
        sessionStorage.removeItem('lb_customer_email');
        showLoginScreen();
        return;
      }

      const restRes = await fetch(`${API_BASE}/api/customer/restaurants?email=${encodeURIComponent(currentCustomerEmail)}`);
      if (restRes.ok) {
        const json = await restRes.json();
        if (json.success && Array.isArray(json.data)) {
          restaurantData = json.data.find(r => Number(r.id) === selectedRestaurantId) || json.data[0];
          if (restaurantData) {
            renderActiveVenueCard(restaurantData, currentVisitCount);
          }
        }
      }

      renderTimeline(currentVisitCount, restaurantData);
    } catch (err) {
      console.warn("Failed to load customer status:", err);
    }
  }

  function renderActiveVenueCard(venue, visits) {
    const nameEl = document.getElementById('activeVenueName');
    const addrEl = document.getElementById('activeVenueAddress');
    const stampsEl = document.getElementById('activeVenueStamps');
    const bannerEl = document.getElementById('activeVenueBanner');
    const timelineVenue = document.getElementById('timelineVenueName');

    if (nameEl) nameEl.textContent = venue.business_name || 'Partner Restaurant';
    if (addrEl) addrEl.textContent = venue.address || 'Checkout Counter Scan Point';
    if (stampsEl) stampsEl.textContent = `⭐ Visit #${visits || 1}`;
    if (timelineVenue) timelineVenue.textContent = venue.business_name || 'Restaurant Checkout';

    if (bannerEl && venue.banner_url) {
      bannerEl.style.backgroundImage = `url('${venue.banner_url}')`;
    }

    setupSocialMediaLink('venueInstagram', venue.instagram_url, visits, 1, 'Instagram');
    setupSocialMediaLink('venueFacebook', venue.facebook_url, visits, 1, 'Facebook');
    setupSocialMediaLink('venueGoogleReview', venue.google_review_url, visits, 1, 'Google Review');
  }

  function setupSocialMediaLink(elementId, targetUrl, visits, requiredVisits, platformName) {
    const link = document.getElementById(elementId);
    if (!link) return;

    const isUnlocked = visits >= requiredVisits;
    const lockIndicator = document.getElementById(elementId.replace('venue', 'lock'));

    if (!targetUrl || targetUrl.trim() === '') {
      link.style.display = 'none';
      return;
    }

    link.style.display = 'flex';

    if (isUnlocked) {
      link.classList.remove('locked-social');
      link.classList.add('unlocked-social');
      if (lockIndicator) lockIndicator.textContent = '✓';
      link.onclick = (e) => {
        e.preventDefault();
        window.open(targetUrl, '_blank');
      };
    } else {
      link.classList.add('locked-social');
      link.classList.remove('unlocked-social');
      if (lockIndicator) lockIndicator.textContent = '🔒';
      link.onclick = (e) => {
        e.preventDefault();
        showToast(`🔒 ${platformName} perk unlocks on your 1st meal visit! Complete your checkout scan to unlock.`);
      };
    }
  }

  function renderTimeline(visits, venue) {
    const timeline = document.getElementById('visitTimeline');
    if (!timeline) return;

    const venueName = venue ? venue.business_name : 'Partner Restaurant';
    let itemsHtml = '';
    const count = Math.max(1, visits);

    for (let i = count; i >= 1; i--) {
      itemsHtml += `
                <div class="history-item">
                    <div class="history-icon-badge ${i === count ? 'yellow-badge' : ''}">✓</div>
                    <div class="history-info">
                        <strong>${escapeHTML(venueName)}</strong>
                        <small>Billing Counter Checkout &bull; Visit #${i}</small>
                    </div>
                    <span class="history-stamp">+1 Stamp</span>
                </div>
            `;
    }

    timeline.innerHTML = itemsHtml;
  }

  async function loadHistoryData() {
    try {
      const email = currentCustomerEmail || '';
      const res = await fetch(`${API_BASE}/api/customer/profile?email=${encodeURIComponent(email)}`, { credentials: 'include' });
      if (!res.ok) return;
      const json = await res.json();
      if (!json.success || !json.data) return;

      const data = json.data;
      const totalVisits = Number(data.visitCount || currentVisitCount || 0);
      const historyList = Array.isArray(data.history) ? data.history : [];
      const claimsList = Array.isArray(data.claims) ? data.claims : [];

      const histTotalVisitsEl = document.getElementById('histTotalVisits');
      const histClaimedCountEl = document.getElementById('histClaimedCount');
      const histCurrentVenueVisitsEl = document.getElementById('histCurrentVenueVisits');
      const historyVisitsBadgeEl = document.getElementById('historyVisitsBadge');

      if (histTotalVisitsEl) histTotalVisitsEl.textContent = totalVisits;
      if (histClaimedCountEl) histClaimedCountEl.textContent = claimsList.length;
      if (histCurrentVenueVisitsEl) histCurrentVenueVisitsEl.textContent = currentVisitCount;
      if (historyVisitsBadgeEl) historyVisitsBadgeEl.textContent = `Total Visits: ${totalVisits}`;

      updateMilestoneTracker(currentVisitCount);

      const timelineList = document.getElementById('historyTimelineList');
      if (timelineList) {
        if (historyList.length === 0) {
          const fallbackVenue = (restaurantData && restaurantData.business_name) ? restaurantData.business_name : 'Checkout Counter';
          timelineList.innerHTML = `
                        <div class="history-item">
                            <div class="history-icon-badge yellow-badge">✓</div>
                            <div class="history-info">
                                <strong>${escapeHTML(fallbackVenue)}</strong>
                                <small>Today &bull; Visit #${currentVisitCount || 1}</small>
                            </div>
                            <span class="history-stamp">+1 Stamp</span>
                        </div>
                    `;
        } else {
          timelineList.innerHTML = historyList.map((item, idx) => {
              const dateStr = item.at ? new Date(item.at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recent visit';
              const vNum = historyList.length - idx;
              return `
                            <div class="history-item">
                                <div class="history-icon-badge ${idx === 0 ? 'yellow-badge' : ''}">✓</div>
                                <div class="history-info">
                                    <strong>${escapeHTML(item.restaurant_name || 'Restaurant Checkout')}</strong>
                                    <small>${dateStr} &bull; Stamp #${vNum}</small>
                                </div>
                                <span class="history-stamp">+1 Stamp</span>
                            </div>
                        `;
          }).join('');
        }
      }

      const vouchersList = document.getElementById('historyVouchersList');
      const vouchersBadge = document.getElementById('vouchersCountBadge');
      if (vouchersBadge) vouchersBadge.textContent = `${claimsList.length} Claimed`;

      if (vouchersList) {
        if (claimsList.length === 0) {
          vouchersList.innerHTML = '<p class="muted" style="font-size:12px;text-align:center;padding:12px;color:var(--color-muted);">No claimed vouchers yet. Keep dining to claim rewards!</p>';
        } else {
          vouchersList.innerHTML = claimsList.map(c => {
              const dateStr = c.at ? new Date(c.at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Active';
              const code = c.voucher_code || c.code || 'VOUCHER';
              return `
                            <div class="history-voucher-card">
                                <div class="v-left">
                                    <strong>${escapeHTML(c.reward_name || 'Loyalty Reward')}</strong>
                                    <small>Claimed on ${dateStr} &bull; ${c.status || 'Active'}</small>
                                </div>
                                <span class="history-voucher-code-chip">${escapeHTML(code)}</span>
                            </div>
                        `;
          }).join('');
        }
      }
    } catch (err) {
      console.warn("Failed to load history data:", err);
    }
  }

  function updateMilestoneTracker(visits) {
    let offers = currentOffers;
    if (!offers || offers.length === 0) {
      offers = [
        { minVisits: 1, headline: "5% Off Your Next Meal" },
        { minVisits: 3, headline: "10% Off Your Entire Bill" },
        { minVisits: 5, headline: "15% Off Your Entire Bill" }
      ];
    }

    const nextMilestone = offers.find(o => Number(o.minVisits) > visits) || offers[offers.length - 1];
    if (!nextMilestone) return;

    const target = Number(nextMilestone.minVisits || 3);
    const pct = Math.min(100, Math.round((visits / target) * 100));

    const nameEl = document.getElementById('trackerRewardName');
    const targetEl = document.getElementById('trackerMilestoneTarget');
    const venueEl = document.getElementById('trackerVenueName');
    const fillEl = document.getElementById('progressBarFill');
    const labelEl = document.getElementById('progressCollectedLabel');
    const pctEl = document.getElementById('progressPctLabel');
    const tipEl = document.getElementById('trackerTipText');
    const badgeEl = document.getElementById('visitsRemainingBadge');

    if (nameEl) nameEl.textContent = nextMilestone.headline;
    if (targetEl) targetEl.textContent = `Milestone: ${target} Visits`;
    if (venueEl && restaurantData) venueEl.textContent = `At ${restaurantData.business_name}`;
    if (fillEl) fillEl.style.width = `${pct}%`;
    if (labelEl) labelEl.textContent = `${visits} of ${target} visits collected`;
    if (pctEl) pctEl.textContent = `${pct}% complete`;

    const diff = target - visits;
    if (diff > 0) {
      if (tipEl) tipEl.innerHTML = `⚡ Only <strong>${diff} more meal visit(s)</strong> needed to unlock!`;
      if (badgeEl) badgeEl.textContent = `${diff} Visit${diff > 1 ? 's' : ''} Left`;
    } else {
      if (tipEl) tipEl.innerHTML = `🎉 <strong>Milestone Reached!</strong> Reward unlocked for you!`;
      if (badgeEl) badgeEl.textContent = `Unlocked!`;
    }

    const slotContainer = document.getElementById('stampProgressRow');
    if (slotContainer) {
      slotContainer.replaceChildren();
      const totalSlots = Math.max(5, target);
      for (let i = 1; i <= totalSlots; i++) {
        const slot = document.createElement('div');
        if (i <= visits) {
          slot.className = 'stamp-slot active';
          slot.textContent = '✓';
        } else if (i === target) {
          slot.className = 'stamp-slot next-target';
          slot.textContent = '🎁';
        } else {
          slot.className = 'stamp-slot';
          slot.textContent = String(i);
        }
        slot.style.cursor = 'pointer';
        slot.title = 'Tap to see reward progress';
        slot.addEventListener('click', () => {
            const remaining = Math.max(0, target - visits);
            if (remaining > 0) {
              showToast(`🎯 You are close to this reward! (${remaining} more visit${remaining === 1 ? '' : 's'} needed)`);
            } else {
              showToast(`🎉 Reward Unlocked! Claim at the counter!`);
            }
        });
        slotContainer.appendChild(slot);
      }
    }
  }

  async function loadExploreDirectory() {
    const homeGrid = document.getElementById('homeRegisteredVenuesGrid');
    const exploreGrid = document.getElementById('exploreVenuesGrid');
    const badge = document.getElementById('venueCountBadge');

    try {
      const res = await fetch(`${API_BASE}/api/customer/restaurants?email=${encodeURIComponent(currentCustomerEmail)}`);
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        const venues = json.data;
        if (badge) badge.textContent = `${venues.length} Registered Venues`;

        const cardsHtml = venues.map(v => {
            const fallbackMaps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([v.business_name, v.address].filter(Boolean).join(', '))}`;
            const navUrl = v.mapsUrl || fallbackMaps;
            return `
                    <div class="explore-card">
                        <div class="explore-card-top">
                            <div class="explore-avatar">🍽️</div>
                            <div class="explore-meta">
                                <strong>${escapeHTML(v.business_name)}</strong>
                                <small>${escapeHTML(v.address || 'Loop Back Partner Venue')}</small>
                            </div>
                            <span class="rating-badge">★ 4.9</span>
                        </div>
                        <div class="explore-perk-teaser">
                            <span class="perk-ico">🎁</span>
                            <span>Reward: ${v.firstRewardMilestone ? `Milestone at ${v.firstRewardMilestone} visits` : 'Free reward on 3rd visit'}</span>
                        </div>
                        <div class="explore-action-row" style="gap:8px;flex-wrap:wrap;">
                            <span class="distance-pill">${v.customerVisits > 0 ? `${v.customerVisits} Visits Logged` : 'Registered Venue'}</span>
                            <div style="display:flex;gap:6px;margin-left:auto;align-items:center;">
                                ${navUrl ? `<a href="${escapeHTML(navUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:4px;padding:7px 10px;border-radius:8px;background:#eef2ff;color:#1d4ed8;font-size:11.5px;font-weight:700;text-decoration:none;border:1px solid #c7d2fe;">📍 Maps</a>` : ''}
                                <button type="button" class="explore-btn" onclick="openVenueLoyalty(${v.id})">Scan QR &rarr;</button>
                            </div>
                        </div>
                    </div>
                `;
        }).join('');

        if (homeGrid) homeGrid.innerHTML = cardsHtml;
        if (exploreGrid) exploreGrid.innerHTML = cardsHtml;
      }
    } catch (e) {
      console.warn("Explore load error:", e);
    }
  }

  window.selectVenue = (id) => {
    selectedRestaurantId = id;
    openVenueLoyalty(id);
  };

  window.openVenueLoyalty = () => {
    openScanner();
    showToast("📷 Point your camera at the restaurant QR code");
  };

  async function loadActiveAdBanner() {
    const adBox = document.getElementById('superAdminAd');
    if (!adBox) return;
    try {
      const res = await fetch(`${API_BASE}/api/customer/banners`);
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        const banner = json.data[0];
        adBox.innerHTML = `
                    <div class="ad-pill-tag">FEATURED CAMPAIGN</div>
                    <div class="ad-body">
                        <div class="ad-copy">
                            <h4>${escapeHTML(banner.title)}</h4>
                            <p>${escapeHTML(banner.description)}</p>
                        </div>
                        <span class="ad-emoji">⚡</span>
                    </div>
                `;
      }
    } catch (e) {
      console.warn("Banner error:", e);
    }
  }
  if (typeof initCustomerScanner === "function") initCustomerScanner();
  checkTabSession();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCustomerApp);
} else {
  initCustomerApp();
}
