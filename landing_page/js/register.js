function initLandingRegister() {
  const cfg = window.LANDING_CONFIG || {};
  const API_BASE = cfg.API_BASE ?? '';
  const EMAIL_RE = cfg.EMAIL_RE || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_RE = cfg.PHONE_RE || /^[0-9+\-\s()]{7,22}$/;
  const regForm = document.getElementById('regForm');
  const formMsg = document.getElementById('formMsg');
  const submitBtn = document.getElementById('submitBtn');
  const successModal = document.getElementById('successModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const modalRestaurantName = document.getElementById('modalRestaurantName');

  function setFieldError(name, text) {
    if (!regForm) return;
    const errEl = regForm.querySelector(`.err[data-for="${name}"]`);
    if (errEl) errEl.textContent = text || '';

    const group = regForm.elements[name]?.closest('.form-group');
    if (group) {
      group.classList.toggle('invalid', Boolean(text));
    }
  }

  function clearAllErrors() {
    ['restaurantName', 'ownerName', 'email', 'phone', 'city', 'password'].forEach(name => {
        setFieldError(name, '');
    });
  }

  function validateFormData(data) {
    const errors = {};
    if (!data.restaurantName || data.restaurantName.length < 2) {
      errors.restaurantName = 'Please enter your restaurant name.';
    }
    if (!data.ownerName || data.ownerName.length < 2) {
      errors.ownerName = 'Please enter the owner or manager name.';
    }
    if (!data.email || !EMAIL_RE.test(data.email)) {
      errors.email = 'Please enter a valid work email address.';
    }
    if (!data.phone || !PHONE_RE.test(data.phone)) {
      errors.phone = 'Please enter a valid contact phone number.';
    }
    if (!data.city || data.city.length < 2) {
      errors.city = 'Please enter your venue city/location.';
    }
    if (!data.password || data.password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
    return errors;
  }

  if (regForm) {
    ['restaurantName', 'ownerName', 'email', 'phone', 'city', 'password'].forEach(fieldName => {
        const input = regForm.elements[fieldName];
        if (input) {
          input.addEventListener('blur', () => {
              const val = input.value.trim();
              const errs = validateFormData({ [fieldName]: val });
              setFieldError(fieldName, errs[fieldName] || '');
          });

          input.addEventListener('input', () => {
              const group = input.closest('.form-group');
              if (group && group.classList.contains('invalid')) {
                setFieldError(fieldName, '');
              }
          });
        }
    });

    regForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        clearAllErrors();

        if (formMsg) {
          formMsg.textContent = '';
          formMsg.className = 'form-msg';
        }

        const data = {
          business_name: regForm.elements.restaurantName.value.trim(),
          owner_name: regForm.elements.ownerName.value.trim(),
          email: regForm.elements.email.value.trim(),
          phone: regForm.elements.phone.value.trim(),
          address: regForm.elements.city.value.trim(),
          maps_url: regForm.elements.mapsUrl ? regForm.elements.mapsUrl.value.trim() : '',
          password: regForm.elements.password ? regForm.elements.password.value : ''
        };

        const errors = validateFormData({
            restaurantName: data.business_name,
            ownerName: data.owner_name,
            email: data.email,
            phone: data.phone,
            city: data.address,
            password: data.password
        });

        if (Object.keys(errors).length > 0) {
          Object.entries(errors).forEach(([key, value]) => {
              setFieldError(key, value);
          });

          const firstInvalid = regForm.querySelector('.form-group.invalid input');

          if (firstInvalid) firstInvalid.focus();

          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = '<span>Submitting Registration...</span>';
        }

        try {

          const response = await fetch(`${API_BASE}/api/restaurants/register`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
            },
              body: JSON.stringify(data)
          });

          const result = await response.json();

          if (response.ok && result.success) {

            showSuccessModal(data.business_name);

            regForm.reset();

          } else {

            if (formMsg) {
              formMsg.textContent = result.message || 'Registration failed. Please try again.';
              formMsg.className = 'form-msg bad';
            }

            console.error('Registration error:', result);
          }

        } catch (error) {

          console.error('API Error:', error);

          if (formMsg) {
            formMsg.textContent = 'Unable to connect to the server. Please try again.';
            formMsg.className = 'form-msg bad';
          }

        } finally {

          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Complete Registration</span><span class="circle-arrow">&rarr;</span>';
          }
        }
    });
  }

  function showSuccessModal(restaurantName) {
    if (!successModal) return;
    if (modalRestaurantName) {
      modalRestaurantName.textContent = `Thank you for registering "${restaurantName || 'your restaurant'}" with Loop Back. Your application is now pending review — our team will reach out shortly to activate your account.`;
    }
    successModal.classList.add('open');
    successModal.setAttribute('aria-hidden', 'false');
  }

  if (closeModalBtn && successModal) {
    closeModalBtn.addEventListener('click', () => {
        successModal.classList.remove('open');
        successModal.setAttribute('aria-hidden', 'true');
    });

    successModal.addEventListener('click', (e) => {
        if (e.target === successModal) {
          successModal.classList.remove('open');
          successModal.setAttribute('aria-hidden', 'true');
        }
    });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initLandingRegister);
} else {
  initLandingRegister();
}
