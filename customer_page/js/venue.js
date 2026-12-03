const $ = (id) => document.getElementById(id);

const topbar = $('topbar');
const who = $('who');
const logoutBtn = $('logout');
const strip = $('strip');
const loginView = $('login-view');
const rewardsView = $('rewards-view');

const emailForm = $('email-form');
const otpForm = $('otp-form');
const emailInput = $('email');
const otpInput = $('otp');
const emailError = $('email-error');
const emailHint = $('email-hint');
const otpError = $('otp-error');
const sendCodeBtn = $('send-code-btn');
const verifyBtn = $('verify-btn');
const resendCodeBtn = $('resend-code-btn');
const changeEmailBtn = $('change-email-btn');
const sentToEmail = $('sent-to-email');
const devHint = $('dev-hint');
const otpEmailRow = $('otp-email-row');
const otpEmailInput = $('otp-email-input');

const visitCount = $('visit-count');
const visitWord = $('visit-word');
const tracker = $('tracker');
const detail = $('detail');
const detailHeadline = $('detail-headline');
const detailChip = $('detail-chip');
const detailText = $('detail-text');
const viewAllBtn = $('view-all');
const claimBtn = $('claim-btn');
const nextEl = $('next');
const toast = $('toast');

const rewardsPage = $('rewards-page');
const pageTitle = $('page-title');
const pageSub = $('page-sub');
const timeline = $('timeline');
const pageBack = $('page-back');
const pageGoBack = $('page-go-back');

const popup = $('visit-popup');
const popupTitle = $('popup-title');
const popupSub = $('popup-sub');
const popupReward = $('popup-reward');
const popupRewardIcon = $('popup-reward-icon');
const popupRewardTitle = $('popup-reward-title');
const popupRewardText = $('popup-reward-text');
const popupView = $('popup-view');
const popupClose = $('popup-close');

let state = null;
let selectedIndex = 0;
let popupRewardIndex = -1;
let toastTimer = null;

const STATUS_TEXT = { claimed: 'Claimed', available: 'Available', locked: 'Locked' };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function checkEmailHint(email) {
  if (!emailHint) return;
  const val = email.trim().toLowerCase();
  const hasAt = val.includes('@');

  if (hasAt && val.length > 3 && !val.endsWith('@gmail.com') && !val.includes('@gmail.com')) {
    emailHint.hidden = false;
  } else {
    emailHint.hidden = true;
  }
}

let links = {
  google: 'https://maps.app.goo.gl/ZKZcpaGzFNWCkcwy5',
  instagram: 'https://www.instagram.com/bombay_chaat_bhandar',
  facebook: 'https://www.facebook.com/share/1FKFLpPrDz/',
  rating: ''
};
let stripData = null;

const isReal = (url) => Boolean(url) && !/YOUR_PAGE|YOUR_PLACE_ID/.test(url);

const GOOGLE_G = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
</svg>`;

const INSTA_SVG = `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5zm8.9 1.4a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z"/></svg>`;
const FB_SVG = `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.87.24-1.46 1.5-1.46h1.6V4.95A21.4 21.4 0 0 0 14.27 4.8c-2.3 0-3.87 1.4-3.87 3.98V11H7.7v3h2.7v8h3.1z"/></svg>`;

const SOCIAL = [
  { key: 'google', cls: 'google', label: 'Review us on Google', html: GOOGLE_G },
  { key: 'instagram', cls: 'insta', label: 'Follow us on Instagram', html: INSTA_SVG },
  { key: 'facebook', cls: 'fb', label: 'Like us on Facebook', html: FB_SVG }
];

function buildIcon(offer, index, signedIn) {

  const social = signedIn ? SOCIAL[index] : null;
  const url = social ? links[social.key] : '';

  if (social && isReal(url)) {
    const a = document.createElement('a');
    a.className = `icon social ${social.cls}`;
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', social.label);
    a.innerHTML = social.html;

    if (social.key === 'google' && links.rating) {
      const badge = document.createElement('span');
      badge.className = 'g-rating';
      badge.textContent = `${links.rating} ★`;
      a.append(badge);
    }
    return a;
  }

  const span = document.createElement('span');
  span.className = 'icon';
  span.setAttribute('aria-hidden', 'true');
  span.textContent = offer.icon;
  return span;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function ordinal(n) {
  const suffixes = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0]);
}

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const month = d.toLocaleString('en-IN', { month: 'short' }).toUpperCase();
  return `${d.getDate()} ${month} '${String(d.getFullYear()).slice(-2)}`;
}

async function parseResponse(res) {
  try {
    const text = await res.text();
    return text ? JSON.parse(text) : {};
  } catch (_) {
    return {};
  }
}

function showEmailError(message) {
  if (emailError) {
    emailError.textContent = message;
    emailError.hidden = !message;
    if (emailInput) emailInput.setAttribute('aria-invalid', message ? 'true' : 'false');
  }
}

function showOtpError(message) {
  if (otpError) {
    otpError.textContent = message;
    otpError.hidden = !message;
    if (otpInput) otpInput.setAttribute('aria-invalid', message ? 'true' : 'false');
  }
}

function showError(message) {
  showEmailError(message);
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
}

function showVisitPopup(data) {

  const index = data.offers.findIndex(
    (offer) => offer.minVisits === data.visits && offer.status !== 'claimed'
  );
  const reward = index >= 0 ? data.offers[index] : null;

  popupTitle.textContent = `${ordinal(data.visits)} visit completed!`;

  if (reward) {
    popupSub.textContent =
      data.visits === 1 ? 'Welcome! Here is your reward.' : 'You unlocked a new reward!';
    popupRewardIcon.textContent = reward.icon;
    popupRewardTitle.textContent = reward.headline;
    popupRewardText.textContent = reward.text;
  } else if (data.next) {
    popupSub.textContent =
      `${plural(data.next.visitsAway, 'more visit')} to unlock "${data.next.headline}".`;
  } else {
    popupSub.textContent = 'You have unlocked every reward. Thank you!';
  }

  popupReward.hidden = !reward;
  popupView.hidden = !reward;
  popupRewardIndex = index;

  popup.hidden = false;
  document.body.style.overflow = 'hidden';
  (reward ? popupView : popupClose).focus();
}

function closePopup() {
  popup.hidden = true;
  document.body.style.overflow = '';
}

function renderStrip(offers, visits) {
  stripData = { offers, visits };
  strip.replaceChildren();
  offers.forEach((offer, index) => {
      const locked = visits !== null && visits < offer.minVisits;

      const card = document.createElement('div');
      card.className = 'offer-card' + (locked ? ' locked' : '');

      const title = document.createElement('h3');
      const [first, ...rest] = offer.headline.split(' ');
      title.append(first, document.createElement('br'), rest.join(' '));
      card.append(title);

      if (locked || offer.status === 'claimed') {
        const small = document.createElement('small');
        small.textContent = locked
          ? `Unlocks at ${plural(offer.minVisits, 'visit')}`
          : 'Claimed ✓';
        card.append(small);
      }

      card.append(buildIcon(offer, index, visits !== null));
      strip.append(card);
  });
  strip.hidden = offers.length === 0;
}

function renderTracker() {
  const { offers, visits } = state;
  tracker.replaceChildren();

  offers.forEach((offer, index) => {
      if (index > 0) {
        const prev = offers[index - 1];
        const share = (visits - prev.minVisits) / (offer.minVisits - prev.minVisits);
        const pct = Math.max(0, Math.min(1, share)) * 100;

        const link = document.createElement('div');
        link.className = 'link';
        const fill = document.createElement('i');
        fill.style.width = `${pct}%`;
        link.append(fill);
        tracker.append(link);
      }

      const step = document.createElement('div');
      step.className = 'step';

      const button = document.createElement('button');
      button.type = 'button';
      button.className =
        'coupon' + (offer.unlocked ? '' : ' locked') + (index === selectedIndex ? ' selected' : '');
      button.textContent = offer.unlocked ? '✓' : '%';
      button.setAttribute('aria-label', `${offer.headline}, ${STATUS_TEXT[offer.status]}`);
      button.addEventListener('click', () => selectStep(index));

      const label = document.createElement('span');
      label.className = 'step-label';
      label.textContent = plural(offer.minVisits, 'visit');

      step.append(button, label);
      tracker.append(step);
  });
}

function positionArrow() {
  const selected = tracker.querySelector('.coupon.selected');
  if (!selected) return;
  const box = selected.getBoundingClientRect();
  const x = box.left + box.width / 2 - detail.getBoundingClientRect().left;
  detail.style.setProperty('--arrow-x', `${x}px`);
}

function renderDetail() {
  const offer = state.offers[selectedIndex];

  detailHeadline.textContent = offer.headline;
  detailChip.textContent = STATUS_TEXT[offer.status];
  detailChip.className =
    'chip' + (offer.status === 'claimed' ? ' ok' : offer.status === 'available' ? ' avail' : '');

  if (offer.status === 'claimed') {
    detailText.textContent = `Reward claimed on ${formatDate(offer.claimedAt)}`;
  } else if (offer.status === 'available') {
    detailText.textContent = offer.text;
  } else {
    const left = offer.minVisits - state.visits;
    detailText.textContent =
      `Unlocks at ${plural(offer.minVisits, 'visit')} · ${plural(left, 'more visit')} to go`;
  }

  claimBtn.hidden = offer.status !== 'available';
  positionArrow();
}

function selectStep(index) {
  selectedIndex = index;
  renderTracker();
  renderDetail();

  const offer = state?.offers?.[index];
  if (offer) {
    if (!offer.unlocked) {
      const left = offer.minVisits - (state.visits || 0);
      showToast(`🎯 You are close to this reward! (${left} more visit${left === 1 ? '' : 's'} to unlock "${offer.headline}")`);
    } else if (offer.status === 'available') {
      showToast(`🎉 Reward Unlocked! Claim "${offer.headline}" now!`);
    } else if (offer.status === 'claimed') {
      showToast(`✓ You already claimed "${offer.headline}".`);
    }
  }
}

function timelineItem(offer, index) {
  const { offers, visits } = state;

  const li = document.createElement('li');
  li.className = `tl-item ${offer.status}`;

  const rail = document.createElement('div');
  rail.className = 'tl-rail';

  const icon = document.createElement('span');
  icon.className = 'coupon mini' + (offer.unlocked ? '' : ' locked');
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = offer.unlocked ? '✓' : '%';
  rail.append(icon);

  if (index < offers.length - 1) {
    const nextOffer = offers[index + 1];
    const share = (visits - offer.minVisits) / (nextOffer.minVisits - offer.minVisits);
    const pct = Math.max(0, Math.min(1, share)) * 100;

    const line = document.createElement('div');
    line.className = 'tl-line';
    const fill = document.createElement('i');
    fill.style.height = `${pct}%`;
    line.append(fill);
    rail.append(line);
  }

  const body = document.createElement('div');
  body.className = 'tl-body';

  const top = document.createElement('div');
  top.className = 'tl-top';

  const title = document.createElement('strong');
  title.className = 'tl-title';
  title.textContent = offer.headline;
  top.append(title);

  if (offer.status !== 'locked') {
    const chip = document.createElement('span');
    chip.className = 'tl-chip' + (offer.status === 'available' ? ' avail' : '');
    chip.textContent = STATUS_TEXT[offer.status];
    top.append(chip);
  }

  const text = document.createElement('p');
  text.className = 'tl-text';
  if (offer.status === 'claimed') {
    text.textContent = `Reward claimed on ${formatDate(offer.claimedAt)}`;
  } else if (offer.status === 'available') {
    text.textContent = offer.text;
  } else {
    const left = offer.minVisits - visits;
    text.textContent = `Visit ${plural(left, 'more time')} to unlock this reward!`;
  }

  body.append(top, text);

  if (offer.status === 'available') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'claim-small';
    button.textContent = 'Claim reward';
    button.addEventListener('click', () => claimOffer(offer));
    body.append(button);
  }

  li.append(rail, body);
  return li;
}

function renderPage() {
  const { offers, next } = state;

  if (next) {
    pageTitle.textContent = 'Visit more to win rewards!';
    pageSub.textContent = `Visit ${plural(next.visitsAway, 'more time')} to unlock`;
  } else {
    pageTitle.textContent = 'All rewards unlocked!';
    pageSub.textContent = 'You have unlocked every reward 🎉';
  }

  timeline.replaceChildren();
  offers.forEach((offer, index) => timeline.append(timelineItem(offer, index)));
}

function openPage() {
  if (!state) return;
  renderPage();
  rewardsPage.hidden = false;
  rewardsPage.scrollTop = 0;
  document.body.style.overflow = 'hidden';
  pageBack.focus();
}

function closePage() {
  rewardsPage.hidden = true;
  document.body.style.overflow = '';
  if (!rewardsView.hidden) viewAllBtn.focus();
}

async function claimOffer(offer) {
  const confirmPopup = $('claim-confirm-popup');
  const confirmHeadline = $('claim-confirm-headline');
  const confirmCancel = $('claim-confirm-cancel');
  const confirmProceed = $('claim-confirm-proceed');

  const successPopup = $('claim-success-popup');
  const successHeadline = $('claim-success-headline');
  const successCode = $('claim-success-code');
  const successClose = $('claim-success-close');

  if (!confirmPopup) return;

  if (confirmHeadline) confirmHeadline.textContent = offer.headline;
  confirmPopup.hidden = false;
  document.body.style.overflow = 'hidden';

  const cleanup = () => {
    confirmPopup.hidden = true;
    document.body.style.overflow = '';
    confirmCancel.onclick = null;
    confirmProceed.onclick = null;
  };

  confirmCancel.onclick = cleanup;

  confirmProceed.onclick = async () => {
    confirmProceed.disabled = true;
    confirmProceed.textContent = 'Claiming...';
    try {
      const res = await fetch('/api/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ minVisits: offer.minVisits, restaurantId: currentRestaurantId })
      });
      const data = await parseResponse(res);
      if (!res.ok) throw new Error(data.error || 'Could not claim. Try again.');

      cleanup();
      showRewards(data, true);

      if (successPopup) {
        if (successHeadline) successHeadline.textContent = offer.headline;
        if (successCode) {
          successCode.textContent = data.voucherCode || `LB-${currentRestaurantId}-${offer.minVisits}V`;
        }
        successPopup.hidden = false;
        document.body.style.overflow = 'hidden';
        if (successClose) {
          successClose.onclick = () => {
            successPopup.hidden = true;
            document.body.style.overflow = '';
          };
        }
      } else {
        showToast('Reward claimed 🎉');
      }
    } catch (err) {
      cleanup();
      showToast(err.message);
    } finally {
      confirmProceed.disabled = false;
      confirmProceed.textContent = 'Confirm Claim';
    }
  };
}

function showRewards(data, keepSelection = false) {
  clearPendingEmail();
  state = data;
  if (!keepSelection) selectedIndex = Math.max(0, data.currentIndex);

  who.textContent = data.email;
  visitCount.textContent = data.visits;
  visitWord.textContent = data.visits === 1 ? 'visit' : 'visits';

  const scroll = strip.scrollLeft;
  renderStrip(data.offers, data.visits);
  strip.scrollLeft = scroll;

  topbar.hidden = false;
  loginView.hidden = true;
  rewardsView.hidden = false;

  renderTracker();
  renderDetail();

  if (data.next) {
    nextEl.textContent =
      `${plural(data.next.visitsAway, 'more visit')} to unlock "${data.next.headline}"`;
  } else {
    nextEl.textContent = 'You have unlocked every reward 🎉';
  }
  nextEl.hidden = false;

  if (!rewardsPage.hidden) renderPage();
}

let pendingEmail = '';

function savePendingEmail(email) {
  pendingEmail = email || '';
  try { sessionStorage.setItem('otp_email', pendingEmail); } catch (_) {}
}

function loadPendingEmail() {
  try { pendingEmail = sessionStorage.getItem('otp_email') || ''; } catch (_) {}
  return pendingEmail;
}

function clearPendingEmail() {
  pendingEmail = '';
  try { sessionStorage.removeItem('otp_email'); } catch (_) {}
}

function showLogin(offers, restoreOtpStep) {
  state = null;
  closePopup();
  closePage();
  topbar.hidden = true;
  rewardsView.hidden = true;
  loginView.hidden = false;

  const saved = loadPendingEmail();

  if (restoreOtpStep && saved) {
    if (emailForm) emailForm.hidden = true;
    if (otpForm) otpForm.hidden = false;
    if (sentToEmail) sentToEmail.textContent = saved;
    if (devHint) devHint.hidden = true;

    if (otpEmailRow) { otpEmailRow.style.display = 'block'; }
    if (otpEmailInput) { otpEmailInput.value = saved; }
    showOtpError('');
    if (otpInput) otpInput.focus();
  } else {
    clearPendingEmail();
    if (emailForm) emailForm.hidden = false;
    if (otpForm) otpForm.hidden = true;
    if (otpEmailRow) otpEmailRow.style.display = 'none';
    if (devHint) devHint.hidden = true;
    showEmailError('');
    showOtpError('');
  }

  renderStrip(offers || [], null);
}

emailInput?.addEventListener('input', () => {
    checkEmailHint(emailInput.value);
    if (emailHint && !emailHint.hidden) showEmailError('');
});

emailForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    showEmailError('');

    try {
      const email = String(emailInput?.value || '').trim().toLowerCase();

      if (!email || !EMAIL_PATTERN.test(email)) {
        showEmailError('Please enter a valid email address (e.g. yourname@gmail.com).');
        if (emailInput) emailInput.focus();
        return;
      }

      sendCodeBtn.disabled = true;
      sendCodeBtn.textContent = 'Sending code...';

      const res = await fetch('/api/send-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, restaurantId: currentRestaurantId, source: 'scan', isScan: true })
      });
      const data = await parseResponse(res);
      if (!res.ok) throw new Error(data.error || 'Could not send verification code.');

      savePendingEmail(email);
      if (sentToEmail) sentToEmail.textContent = email;
      if (devHint) {
        if (data.devMode && data.fallback) {
          devHint.textContent = '⚡ ' + (data.message || 'Email delivery failed. Check your server console for the 6-digit OTP code.');
        } else {
          devHint.innerHTML = '⚡ <strong>Dev Mode:</strong> No SMTP email is configured in <code>.env</code>. Check your terminal/server console for the 6-digit OTP code!';
        }
        devHint.hidden = !data.devMode;
      }
      if (emailHint) emailHint.hidden = true;
      if (otpEmailRow) otpEmailRow.style.display = 'none';
      emailForm.hidden = true;
      otpForm.hidden = false;
      showOtpError('');
      if (otpInput) {
        otpInput.value = '';
        otpInput.focus();
      }
      showToast(data.message || 'Verification code sent!');
    } catch (err) {
      showEmailError(err.message || 'Could not send code. Please try again.');
    } finally {
      sendCodeBtn.disabled = false;
      sendCodeBtn.textContent = 'Send Verification Code';
    }
});

otpForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    showOtpError('');

    try {
      const code = String(otpInput?.value || '').trim();

      if (!code || !/^\d{6}$/.test(code)) {
        showOtpError('Please enter a valid 6-digit code.');
        if (otpInput) otpInput.focus();
        return;
      }

      const email =
        pendingEmail ||
        String(otpEmailInput?.value || '').trim().toLowerCase() ||
        String(emailInput?.value || '').trim().toLowerCase();

      if (!email || !EMAIL_PATTERN.test(email)) {
        showOtpError('Email address is missing or invalid. Please use "Change email" to go back.');
        if (otpEmailRow) otpEmailRow.style.display = 'block';
        if (otpEmailInput) otpEmailInput.focus();
        return;
      }

      verifyBtn.disabled = true;
      verifyBtn.textContent = 'Verifying...';

      const res = await fetch('/api/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, code, restaurantId: currentRestaurantId })
      });
      const data = await parseResponse(res);
      if (!res.ok) throw new Error(data.error || 'Invalid or expired code.');

      try {
        localStorage.setItem('lb_customer_session', 'active');
        localStorage.setItem('lb_customer_email', data.email || email);
      } catch (_) {}

      showRewards(data);
      if (data.newVisit) showVisitPopup(data);
    } catch (err) {
      showOtpError(err.message || 'Verification failed. Please try again.');
    } finally {
      verifyBtn.disabled = false;
      verifyBtn.textContent = 'Verify & Sign In';
    }
});

resendCodeBtn?.addEventListener('click', async () => {
    showOtpError('');
    const email =
      pendingEmail ||
      String(otpEmailInput?.value || '').trim().toLowerCase() ||
      String(emailInput?.value || '').trim().toLowerCase();

    if (!email || !EMAIL_PATTERN.test(email)) {
      if (otpEmailRow) otpEmailRow.style.display = 'block';
      showOtpError('Enter your email address above, then click Resend.');
      if (otpEmailInput) otpEmailInput.focus();
      return;
    }

    resendCodeBtn.disabled = true;
    resendCodeBtn.textContent = 'Resending...';

    try {
      const res = await fetch('/api/send-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, restaurantId: currentRestaurantId, source: 'scan', isScan: true })
      });
      const data = await parseResponse(res);
      if (!res.ok) throw new Error(data.error || 'Could not resend code.');
      savePendingEmail(email);
      if (sentToEmail) sentToEmail.textContent = email;
      if (otpEmailRow) otpEmailRow.style.display = 'none';
      showToast('New code sent to your email!');
    } catch (err) {
      showOtpError(err.message);
    } finally {
      setTimeout(() => {
          resendCodeBtn.disabled = false;
          resendCodeBtn.textContent = 'Resend code';
      }, 4000);
    }
});

changeEmailBtn?.addEventListener('click', () => {
    clearPendingEmail();
    otpForm.hidden = true;
    emailForm.hidden = false;
    showEmailError('');
    if (emailHint) emailHint.hidden = true;
    if (emailInput) {
      emailInput.focus();
      emailInput.select();
    }
});

logoutBtn.addEventListener('click', async () => {
    try { await fetch('/api/logout', { method: 'POST', credentials: 'include' }); } catch (_) { }
    try {
      localStorage.removeItem('lb_customer_session');
      localStorage.removeItem('lb_customer_email');
      sessionStorage.removeItem('lb_customer_session');
      sessionStorage.removeItem('lb_customer_email');
    } catch (_) {}
    if (emailInput) emailInput.value = '';
    if (otpInput) otpInput.value = '';
    clearPendingEmail();
    init();
});

viewAllBtn.addEventListener('click', openPage);
pageBack.addEventListener('click', closePage);
pageGoBack.addEventListener('click', closePage);

claimBtn.addEventListener('click', () => {
    if (state) claimOffer(state.offers[selectedIndex]);
});

popupClose.addEventListener('click', closePopup);
popupView.addEventListener('click', () => {
    const index = popupRewardIndex;
    closePopup();
    if (state && index >= 0) {
      selectStep(index);
      detail.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
});
popup.addEventListener('click', (event) => {
    if (event.target === popup) closePopup();
});

document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!popup.hidden) closePopup();
    else if (!rewardsPage.hidden) closePage();
});

window.addEventListener('resize', () => { if (state) positionArrow(); });

const urlParams = new URLSearchParams(location.search);
const currentRestaurantId = Number(urlParams.get('restaurantId') || urlParams.get('restaurant_id') || sessionStorage.getItem('lb_restaurant_id') || 1);
sessionStorage.setItem('lb_restaurant_id', currentRestaurantId);

async function loadReviewLink() {
  try {
    const res = await (window.__earlyConfigPromise && window.__earlyRid === currentRestaurantId
        ? window.__earlyConfigPromise
        : fetch('/api/config?restaurantId=' + currentRestaurantId));
    window.__earlyConfigPromise = null;
    const data = await parseResponse(res);

    if (data.restaurant) {
      const rest = data.restaurant;
      const fest = document.querySelector('.fest');
      if (fest && (rest.bannerTitle || rest.name)) {
        const title = (rest.bannerTitle || rest.name).trim();
        const words = title.split(/\s+/);
        if (words.length <= 1) {
          fest.innerHTML = title.toUpperCase();
        } else if (words.length === 2) {
          fest.innerHTML = `${words[0]}<br>${words[1]}`.toUpperCase();
        } else if (words.length === 3) {
          fest.innerHTML = `${words[0]}<br>${words[1]} ${words[2]}`.toUpperCase();
        } else {
          const mid = Math.ceil(words.length / 2);
          fest.innerHTML = `${words.slice(0, mid).join(' ')}<br>${words.slice(mid).join(' ')}`.toUpperCase();
        }
        if (title.length > 20) {
          fest.style.fontSize = 'clamp(1.6rem, 8vw, 2.3rem)';
        } else if (title.length > 14) {
          fest.style.fontSize = 'clamp(1.8rem, 9.5vw, 2.7rem)';
        }
      }
      if (rest.logo) {
        const logoBadge = document.getElementById('venue-logo-badge');
        const logoImg = document.getElementById('venue-logo-img');
        if (logoBadge && logoImg) {
          logoImg.src = rest.logo;
          logoBadge.style.display = 'block';
        }
      }
      if (rest.name) {
        document.title = rest.name;
      }
      if (rest.bannerSubtitle) {
        const cta = document.querySelector('.cta');
        if (cta) cta.textContent = rest.bannerSubtitle;
      }
      const mapsLink = document.getElementById('venue-maps-link');
      const addrText = document.getElementById('venue-address-text');
      if (mapsLink && (rest.mapsUrl || rest.address)) {
        mapsLink.href = rest.mapsUrl || ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([rest.name, rest.address].filter(Boolean).join(', ')));
        if (addrText) addrText.textContent = rest.address || 'Directions';
        mapsLink.hidden = false;
      }
      if (rest.bannerUrl) {
        const hero = document.querySelector('.hero');
        if (hero) {
          hero.style.backgroundImage = `linear-gradient(rgba(59, 0, 33, 0.8), rgba(59, 0, 33, 0.95)), url('${rest.bannerUrl}')`;
          hero.style.backgroundSize = 'cover';
          hero.style.backgroundPosition = 'center';
        }
      } else {
        const hero = document.querySelector('.hero');
        if (hero) {
          hero.style.backgroundImage = 'none';
          hero.style.background = 'var(--wine)';
        }
      }
    }

    links = {
      google: data.googleReviewUrl || links.google,
      instagram: data.instagramUrl || links.instagram,
      facebook: data.facebookUrl || links.facebook,
      rating: data.googleRating || links.rating
    };

    if (stripData) {
      const scroll = strip.scrollLeft;
      renderStrip(stripData.offers, stripData.visits);
      strip.scrollLeft = scroll;
    }

    const link = $('review-link');
    if (link && data.googleReviewUrl) {
      link.href = data.googleReviewUrl;
      link.hidden = false;
    }
  } catch (_) { }
}

const whoChip = $('who-chip');
const profilePopup = $('customer-profile-popup');
const profilePopupClose = $('profile-popup-close');
const popupProfileEmail = $('popup-profile-email');
const popupProfileVisits = $('popup-profile-visits');

if (whoChip) {
  whoChip.addEventListener('click', () => {
      if (popupProfileEmail) {
        popupProfileEmail.textContent = state?.user?.email || (who ? who.textContent : 'My Loyalty Pass');
      }
      if (popupProfileVisits) {
        popupProfileVisits.textContent = `${state?.visits || 0} visits`;
      }
      if (profilePopup) profilePopup.hidden = false;
  });
}

if (profilePopupClose) {
  profilePopupClose.addEventListener('click', () => {
      if (profilePopup) profilePopup.hidden = true;
  });
}

async function init() {
  const counted = urlParams.get('counted') === '1';
  const authError = urlParams.get('error');

  const cleanQuery = new URLSearchParams();
  cleanQuery.set('restaurantId', currentRestaurantId);
  history.replaceState(null, '', location.pathname + '?' + cleanQuery.toString());

  if (authError === 'invalid-code') clearPendingEmail();

  const hasPendingOtp = Boolean(loadPendingEmail());

  try {
    const res = await (window.__earlyMePromise && window.__earlyRid === currentRestaurantId
        ? window.__earlyMePromise
        : fetch('/api/me?restaurantId=' + currentRestaurantId, { credentials: 'include' }));
    window.__earlyMePromise = null;
    const data = await parseResponse(res);
    if (res.ok) {
      showRewards(data);
      if (counted) showVisitPopup(data);
      return;
    }

    showLogin(data?.offers || [], hasPendingOtp);
    if (authError === 'invalid-code') {
      clearPendingEmail();
      showEmailError('Verification link was invalid or expired. Please enter your email to get a new code.');
    }
    return;
  } catch (_) { }

  showLogin([], hasPendingOtp);
  if (authError === 'invalid-code') {
    clearPendingEmail();
    showEmailError('Verification link was invalid or expired. Please enter your email to get a new code.');
  }
}

loadReviewLink();
init();
