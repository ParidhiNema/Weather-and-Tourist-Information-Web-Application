// ============================================
// app.js - Home Page Logic
// Handles search, validation, and navigation
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  // ---- DOM Elements ----
  const searchInput = document.getElementById('searchInput');
  const searchBtn = document.getElementById('searchBtn');
  const searchError = document.getElementById('searchError');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');
  const loadingOverlay = document.getElementById('loadingOverlay');
  const cityChips = document.querySelectorAll('.city-chip');

  // ---- Mobile Menu Toggle ----
  mobileMenuBtn.addEventListener('click', () => {
    navLinks.classList.toggle('open');
  });

  // ---- Validation Functions ----
  function validateCity(city) {
    if (!city || city.trim() === '') {
      return { valid: false, message: '⚠️ Please enter a city name' };
    }
    if (city.trim().length < 2) {
      return { valid: false, message: '⚠️ City name must be at least 2 characters' };
    }
    if (city.trim().length > 85) {
      return { valid: false, message: '⚠️ City name is too long' };
    }
    if (!/^[a-zA-Z\s\-'.]+$/.test(city.trim())) {
      return { valid: false, message: '⚠️ City name can only contain letters, spaces, hyphens, and apostrophes' };
    }
    return { valid: true };
  }

  function showError(message) {
    searchError.textContent = message;
    searchError.classList.add('visible');
  }

  function hideError() {
    searchError.classList.remove('visible');
  }

  // ---- Search Handler ----
  function handleSearch() {
    const city = searchInput.value.trim();
    const validation = validateCity(city);

    if (!validation.valid) {
      showError(validation.message);
      searchInput.focus();
      return;
    }

    hideError();
    // Navigate to weather page with city param
    window.location.href = `/weather?city=${encodeURIComponent(city)}`;
  }

  // ---- Event Listeners ----
  searchBtn.addEventListener('click', handleSearch);

  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  });

  searchInput.addEventListener('input', () => {
    hideError();
  });

  // ---- Quick City Chips ----
  cityChips.forEach(chip => {
    chip.addEventListener('click', () => {
      const city = chip.dataset.city;
      searchInput.value = city;
      handleSearch();
    });
  });

  // ---- Focus search on page load ----
  searchInput.focus();
});
