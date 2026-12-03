function initLandingNavigation() {
  const API_BASE = window.LOOPBACK_API_BASE || (window.location.protocol === 'file:' ? 'http://localhost:5000' : '');
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_RE = /^[0-9+\-\s()]{7,22}$/;

  window.LANDING_CONFIG = { API_BASE, EMAIL_RE, PHONE_RE };
  const header = document.getElementById('mainHeader');
  const mobileToggle = document.getElementById('mobileToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  const backToTopBtn = document.getElementById('backToTop');
  const yearSpan = document.getElementById('year');

  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }

  window.addEventListener('scroll', () => {
      const scrollPos = window.scrollY;
      if (header) {
        header.classList.toggle('scrolled', scrollPos > 20);
      }
      if (backToTopBtn) {
        backToTopBtn.classList.toggle('visible', scrollPos > 400);
      }
  }, { passive: true });

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (window.location.pathname !== '/home.html') {
          window.history.pushState({ hash: '#top' }, '', '/home.html');
        }
    });
  }

  const LANDING_HASH_ROUTES = {
    '#top': '/home.html',
    '#portals': '/portals.html',
    '#features': '/features.html',
    '#how': '/how-it-works.html',
    '#faq': '/faq.html',
    '#register': '/register.html'
  };

  function scrollToSectionByRoute(pathname, smooth = false) {
    const clean = String(pathname || '').toLowerCase();
    for (const [hash, route] of Object.entries(LANDING_HASH_ROUTES)) {
      if (clean === route) {
        const el = document.querySelector(hash);
        if (el) el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
        break;
      }
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
          const hash = anchor.getAttribute('href');
          const target = hash ? document.querySelector(hash) : null;
          if (!target) return;
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth' });
          const nextRoute = LANDING_HASH_ROUTES[hash];
          if (nextRoute && window.location.pathname !== nextRoute) {
            window.history.pushState({ hash }, '', nextRoute);
          }
      });
  });

  window.addEventListener('popstate', () => scrollToSectionByRoute(window.location.pathname, true));
  scrollToSectionByRoute(window.location.pathname, false);

  function toggleMobileMenu(forceClose = false) {
    if (!mobileMenu || !mobileToggle) return;
    const isOpen = forceClose ? false : !mobileMenu.classList.contains('open');

    mobileToggle.classList.toggle('is-active', isOpen);
    mobileMenu.classList.toggle('open', isOpen);
    mobileToggle.setAttribute('aria-expanded', String(isOpen));
    mobileMenu.setAttribute('aria-hidden', String(!isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  if (mobileToggle) {
    mobileToggle.addEventListener('click', () => toggleMobileMenu());
  }

  if (mobileMenu) {
    mobileMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => toggleMobileMenu(true));
    });
  }

  document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenu && mobileMenu.classList.contains('open')) {
        toggleMobileMenu(true);
      }
  });

  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach(item => {
      const btn = item.querySelector('.faq-btn');
      if (!btn) return;

      btn.addEventListener('click', () => {
          const isActive = item.classList.contains('active');

          faqItems.forEach(other => {
              other.classList.remove('active');
              const otherBtn = other.querySelector('.faq-btn');
              if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          });

          if (!isActive) {
            item.classList.add('active');
            btn.setAttribute('aria-expanded', 'true');
          }
      });
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initLandingNavigation);
} else {
  initLandingNavigation();
}
