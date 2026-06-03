// ============================================
// weather.js - Weather & Tourist Page Logic
// Fetches weather, tourist, image, and map data
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  // ---- DOM Elements ----
  const searchInput = document.getElementById('searchInput');
  const searchBtn = document.getElementById('searchBtn');
  const searchError = document.getElementById('searchError');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');
  const loadingOverlay = document.getElementById('loadingOverlay');
  const cityDisplay = document.getElementById('cityDisplay');
  const weatherContent = document.getElementById('weatherContent');
  const noCityMessage = document.getElementById('noCityMessage');
  const demoBanner = document.getElementById('demoBanner');
  const pageHeader = document.getElementById('pageHeader');

  // Weather display elements
  const weatherLocation = document.getElementById('weatherLocation');
  const weatherDate = document.getElementById('weatherDate');
  const weatherTemp = document.getElementById('weatherTemp');
  const weatherDesc = document.getElementById('weatherDesc');
  const weatherIconLarge = document.getElementById('weatherIconLarge');
  const feelsLike = document.getElementById('feelsLike');
  const humidity = document.getElementById('humidity');
  const windSpeed = document.getElementById('windSpeed');
  const tempRange = document.getElementById('tempRange');
  const pressure = document.getElementById('pressure');
  const visibility = document.getElementById('visibility');
  const forecastGrid = document.getElementById('forecastGrid');

  // Tourist display elements
  const touristSection = document.getElementById('touristSection');
  const touristTitle = document.getElementById('touristTitle');
  const touristDesc = document.getElementById('touristDesc');
  const bestTime = document.getElementById('bestTime');
  const touristPlacesGrid = document.getElementById('touristPlacesGrid');

  // Hero image elements
  const destinationHero = document.getElementById('destinationHero');
  const heroImage = document.getElementById('heroImage');
  const heroCity = document.getElementById('heroCity');
  const heroCountry = document.getElementById('heroCountry');
  const heroCredit = document.getElementById('heroCredit');

  // Distance elements
  const fromCity = document.getElementById('fromCity');
  const toCity = document.getElementById('toCity');
  const calcDistanceBtn = document.getElementById('calcDistanceBtn');
  const distanceResults = document.getElementById('distanceResults');
  const distanceNote = document.getElementById('distanceNote');

  // Leaflet map
  let leafletMap = null;
  let markersLayer = null;
  let routeLayer = null;
  let currentCityName = '';

  // ---- Mobile Menu ----
  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', () => {
      navLinks.classList.toggle('open');
    });
  }

  // ---- Weather Icon Mapper ----
  function getWeatherEmoji(condition) {
    const map = {
      'Clear': '☀️', 'Clouds': '☁️', 'Rain': '🌧️', 'Drizzle': '🌦️',
      'Thunderstorm': '⛈️', 'Snow': '🌨️', 'Mist': '🌫️', 'Haze': '🌫️',
      'Fog': '🌫️', 'Smoke': '🌫️', 'Dust': '🌪️', 'Tornado': '🌪️',
    };
    return map[condition] || '🌤️';
  }

  // ---- Toast Notification ----
  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
  }

  // ---- Validation ----
  function validateCity(city) {
    if (!city || city.trim() === '') return { valid: false, message: '⚠️ Please enter a city name' };
    if (city.trim().length < 2) return { valid: false, message: '⚠️ City name must be at least 2 characters' };
    if (!/^[a-zA-Z\s\-\'.]+$/.test(city.trim())) return { valid: false, message: '⚠️ Invalid city name format' };
    return { valid: true };
  }

  function showError(message) {
    searchError.textContent = message;
    searchError.classList.add('visible');
  }

  function hideError() {
    searchError.classList.remove('visible');
  }

  // ---- Star Rating Helper ----
  // Safely renders star characters for any rating value.
  // Handles null, undefined, NaN, and out-of-range values.
  function renderStars(rating) {
    const r = parseFloat(rating);
    if (isNaN(r) || r < 0) return '☆☆☆☆☆';
    const clamped = Math.min(5, Math.max(0, r));
    const fullStars = Math.floor(clamped);
    const halfStar = (clamped % 1) >= 0.3 && (clamped % 1) < 0.8;
    const fullFive = (clamped % 1) >= 0.8;
    const filled = fullStars + (fullFive ? 1 : 0);
    let stars = '★'.repeat(filled);
    if (halfStar && !fullFive) stars += '½';
    const empties = 5 - filled - (halfStar && !fullFive ? 1 : 0);
    stars += '☆'.repeat(Math.max(0, empties));
    return stars;
  }

  // ---- Validate Rating for Display ----
  // Returns a clean number string like "4.3" — never null/NaN/blank.
  function getDisplayRating(rating) {
    const r = parseFloat(rating);
    if (isNaN(r) || r < 0) return '4.0';
    return Math.min(5, Math.max(0, r)).toFixed(1);
  }

  // ---- Category CSS Class Helper ----
  function getCategoryClass(category) {
    const map = { 'Landmark': 'landmark', 'Historical': 'historical', 'Museum': 'museum', 'Nature': 'nature', 'Attraction': 'attraction' };
    return map[category] || 'landmark';
  }

  // ---- Escape HTML ----
  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/'/g, "&#39;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // ---- Toggle Favorite ----
  window.toggleFavorite = async (btn, placeName, city, description, category, rating) => {
    if (!window.isLoggedIn || !window.isLoggedIn()) {
      alert('Please log in to save favorites');
      window.location.href = '/auth';
      return;
    }
    
    const isHearted = btn.textContent === '❤️';
    btn.textContent = isHearted ? '🤍' : '❤️';
    btn.classList.add('pop-animation');
    setTimeout(() => btn.classList.remove('pop-animation'), 300);
    
    try {
      const res = await window.fetchWithAuth('/api/favorites/toggle', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ placeName, city, description, category, rating })
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed');
      showToast(d.message, 'success');
    } catch (e) {
      btn.textContent = isHearted ? '❤️' : '🤍';
      showToast('Failed to toggle favorite', 'error');
    }
  };

  // ---- Review Modal Logic ----
  const reviewModal = document.getElementById('reviewModal');
  const reviewForm = document.getElementById('reviewForm');
  const starRatingInput = document.getElementById('starRatingInput');
  const reviewRatingVal = document.getElementById('reviewRatingVal');
  const reviewLoginWarning = document.getElementById('reviewLoginWarning');
  const submitReviewBtn = document.getElementById('submitReviewBtn');
  let currentReviewPlace = '';
  let currentReviewCity = '';

  window.openReviewModal = async (placeName, city) => {
    currentReviewPlace = placeName;
    currentReviewCity = city;
    
    document.getElementById('reviewModalTitle').textContent = placeName;
    reviewModal.classList.remove('hidden');
    document.getElementById('reviewListContainer').innerHTML = '<p style="text-align:center; color:gray;">Loading reviews...</p>';
    
    updateInteractiveStars(0);
    document.getElementById('reviewCommentBody').value = '';

    if (!window.isLoggedIn()) {
      reviewLoginWarning.classList.remove('hidden');
      submitReviewBtn.disabled = true;
      submitReviewBtn.style.opacity = '0.5';
    } else {
      reviewLoginWarning.classList.add('hidden');
      submitReviewBtn.disabled = false;
      submitReviewBtn.style.opacity = '1';
    }

    try {
      const res = await fetch(`/api/feedback/${encodeURIComponent(city)}/${encodeURIComponent(placeName)}`);
      const data = await res.json();
      if (!res.ok) throw new Error();

      document.getElementById('modalAvgRating').textContent = data.avgRating;
      document.getElementById('modalTotalReviews').textContent = `${data.totalReviews} reviews`;
      document.getElementById('modalAvgStars').textContent = renderStars(Number(data.avgRating));

      if (data.reviews.length === 0) {
        document.getElementById('reviewListContainer').innerHTML = '<p style="text-align:center; color:gray; padding:20px;">No reviews yet. Be the first!</p>';
      } else {
        document.getElementById('reviewListContainer').innerHTML = data.reviews.map(r => `
          <div class="single-review">
            <div class="review-meta">
              <span class="username">${escapeHtml(r.username)}</span>
              <span class="date">${new Date(r.createdAt).toLocaleDateString()}</span>
            </div>
            <div style="color:var(--accent); font-size:1.1rem; margin-bottom:5px;">${renderStars(r.rating)} <span style="font-size:0.8rem;color:var(--text-muted);">${getDisplayRating(r.rating)}/5</span></div>
            <p>${escapeHtml(r.comment)}</p>
          </div>
        `).join('');
      }
    } catch(e) {
      document.getElementById('reviewListContainer').innerHTML = '<p style="text-align:center; color:red;">Failed to load reviews.</p>';
    }
  };

  window.closeReviewModal = () => {
    reviewModal.classList.add('hidden');
  };

  // Interactive stars
  function updateInteractiveStars(val) {
    reviewRatingVal.value = val;
    Array.from(starRatingInput.children).forEach(star => {
      const starVal = parseInt(star.getAttribute('data-value'));
      if (starVal <= val) star.classList.add('active');
      else star.classList.remove('active');
    });
  }

  Array.from(starRatingInput.children).forEach(star => {
    star.addEventListener('click', (e) => {
      if(!window.isLoggedIn()) return;
      const val = parseInt(e.target.getAttribute('data-value'));
      updateInteractiveStars(val);
    });
  });

  reviewForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!window.isLoggedIn()) return;
    
    const rating = parseInt(reviewRatingVal.value);
    if (rating === 0) {
      alert('Please select a star rating first.');
      return;
    }

    const comment = document.getElementById('reviewCommentBody').value.trim();

    try {
      const res = await window.fetchWithAuth('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ placeName: currentReviewPlace, city: currentReviewCity, rating, comment })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit review');
      showToast('Review submitted!', 'success');
      openReviewModal(currentReviewPlace, currentReviewCity);
    } catch(err) {
      showToast(err.message, 'error');
    }
  });

  // =======================================
  // CITY-LEVEL REVIEWS
  // =======================================
  const cityReviewForm = document.getElementById('cityReviewForm');
  const cityStarInput = document.getElementById('cityStarInput');
  const cityRatingVal = document.getElementById('cityRatingVal');
  const cityReviewComment = document.getElementById('cityReviewComment');
  const cityCharCount = document.getElementById('cityCharCount');
  const citySubmitReviewBtn = document.getElementById('citySubmitReviewBtn');
  const cityReviewLoginMsg = document.getElementById('cityReviewLoginMsg');

  // Mask email for display: show first 3 chars + ***@domain
  function maskEmail(email) {
    if (!email) return '***';
    const [local, domain] = email.split('@');
    if (!domain) return '***';
    const visible = local.substring(0, 3);
    return `${visible}***@${domain}`;
  }

  // Render filled/empty stars for 0-5 range
  function renderStarsCity(rating) {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  }

  // Update interactive city star input
  function updateCityStars(val) {
    cityRatingVal.value = val;
    Array.from(cityStarInput.children).forEach(star => {
      const starVal = parseInt(star.getAttribute('data-value'));
      if (starVal <= val && starVal > 0) star.classList.add('active');
      else star.classList.remove('active');
      // Special handling for 0-star button
      if (starVal === 0) {
        star.classList.toggle('active', val === 0);
      }
    });
  }

  // Star click handlers
  if (cityStarInput) {
    Array.from(cityStarInput.children).forEach(star => {
      star.addEventListener('click', () => {
        if (!window.isLoggedIn || !window.isLoggedIn()) return;
        const val = parseInt(star.getAttribute('data-value'));
        updateCityStars(val);
      });
      // Hover preview
      star.addEventListener('mouseenter', () => {
        if (!window.isLoggedIn || !window.isLoggedIn()) return;
        const val = parseInt(star.getAttribute('data-value'));
        Array.from(cityStarInput.children).forEach(s => {
          const sv = parseInt(s.getAttribute('data-value'));
          if (sv === 0) {
            s.classList.toggle('hover', val === 0);
          } else {
            s.classList.toggle('hover', sv <= val && val > 0);
          }
        });
      });
      star.addEventListener('mouseleave', () => {
        Array.from(cityStarInput.children).forEach(s => s.classList.remove('hover'));
      });
    });
  }

  // Character counter
  if (cityReviewComment) {
    cityReviewComment.addEventListener('input', () => {
      cityCharCount.textContent = cityReviewComment.value.length;
    });
  }

  // Load city reviews from API
  async function loadCityReviews(city) {
    const reviewList = document.getElementById('cityReviewList');
    const statsDiv = document.getElementById('cityReviewStats');

    reviewList.innerHTML = '<p class="review-placeholder loading-pulse">Loading reviews...</p>';
    document.getElementById('cityReviewsSubtitle').textContent = `See what travelers say about ${city}`;

    // Toggle form state
    if (window.isLoggedIn && window.isLoggedIn()) {
      cityReviewLoginMsg.classList.add('hidden');
      citySubmitReviewBtn.disabled = false;
      citySubmitReviewBtn.style.opacity = '1';
      cityReviewComment.disabled = false;
    } else {
      cityReviewLoginMsg.classList.remove('hidden');
      citySubmitReviewBtn.disabled = true;
      citySubmitReviewBtn.style.opacity = '0.5';
      cityReviewComment.disabled = true;
    }

    try {
      const res = await fetch(`/api/city-reviews/${encodeURIComponent(city)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load reviews');

      // Update stats
      document.getElementById('cityAvgRating').textContent = data.avgRating.toFixed(1);
      document.getElementById('cityAvgStars').textContent = renderStarsCity(Math.round(data.avgRating));
      document.getElementById('cityTotalReviews').textContent = `${data.totalReviews} review${data.totalReviews !== 1 ? 's' : ''}`;

      // Rating distribution bars
      const maxCount = Math.max(...data.distribution, 1);
      document.getElementById('cityRatingBars').innerHTML = [5, 4, 3, 2, 1, 0].map(star => `
        <div class="rating-bar-row">
          <span class="bar-label">${star}★</span>
          <div class="bar-track">
            <div class="bar-fill" style="width: ${(data.distribution[star] / maxCount) * 100}%"></div>
          </div>
          <span class="bar-count">${data.distribution[star]}</span>
        </div>
      `).join('');

      // Review list
      if (data.reviews.length === 0) {
        reviewList.innerHTML = '<p class="review-placeholder">No reviews yet. Be the first to share your experience!</p>';
      } else {
        reviewList.innerHTML = data.reviews.map(r => {
          const date = new Date(r.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
          const initial = (r.username || 'U').charAt(0).toUpperCase();
          const colors = ['#4f6df5', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6', '#ef4444'];
          const color = colors[initial.charCodeAt(0) % colors.length];
          return `
            <div class="city-review-card">
              <div class="review-card-header">
                <div class="review-avatar" style="background: ${color}">${initial}</div>
                <div class="review-user-info">
                  <span class="review-username">${escapeHtml(r.username)}</span>
                  <span class="review-email">${maskEmail(r.email)}</span>
                </div>
                <div class="review-date-badge">${date}</div>
              </div>
              <div class="review-stars-row">${renderStarsCity(r.rating)} <span class="rating-num">${r.rating}/5</span></div>
              <p class="review-comment-text">${escapeHtml(r.comment)}</p>
            </div>
          `;
        }).join('');
      }

    } catch (err) {
      reviewList.innerHTML = '<p class="review-placeholder" style="color:var(--danger);">Failed to load reviews.</p>';
    }
  }

  // Submit city review
  if (cityReviewForm) {
    cityReviewForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!window.isLoggedIn || !window.isLoggedIn()) {
        showToast('Please log in to submit a review', 'error');
        return;
      }

      const rating = parseInt(cityRatingVal.value);
      if (rating < 0) {
        showToast('Please select a star rating (0-5)', 'error');
        return;
      }

      const comment = cityReviewComment.value.trim();
      if (!comment) {
        showToast('Please write a review comment', 'error');
        return;
      }

      citySubmitReviewBtn.disabled = true;
      citySubmitReviewBtn.textContent = '⏳ Submitting...';

      try {
        const res = await window.fetchWithAuth('/api/city-reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ city: currentCityName, rating, comment })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to submit review');

        showToast(data.message, 'success');
        cityReviewComment.value = '';
        cityCharCount.textContent = '0';
        updateCityStars(-1);

        // Reload reviews
        loadCityReviews(currentCityName);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        citySubmitReviewBtn.disabled = false;
        citySubmitReviewBtn.textContent = 'Publish Review';
      }
    });
  }

  // ---- Fetch Best Time to Visit (Gemini AI) ----
  async function fetchBestTime(city) {
    try {
      bestTime.querySelector('span').textContent = "⏳ Getting AI recommendation...";
      const res = await fetch(`/api/best-time?city=${encodeURIComponent(city)}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      bestTime.querySelector('span').textContent = `Best time to visit: ${data.bestTime}`;
      if (data.source === 'ai') {
        bestTime.querySelector('span').innerHTML = `<strong>✨ AI Recommendation:</strong> ${data.bestTime}`;
      }
    } catch (e) {
      bestTime.querySelector('span').textContent = "Best time to visit: Spring or Autumn are generally best.";
    }
  }

  // ---- Fetch Destination Image ----
  async function fetchDestinationImage(cityName, country) {
    try {
      const res = await fetch(`/api/destination-image?location=${encodeURIComponent(cityName)}`);
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      if (data.success && data.image) {
        heroImage.src = data.image.url;
        heroImage.alt = data.image.alt;
        heroCity.textContent = cityName;
        heroCountry.textContent = country || '';
        heroCredit.innerHTML = `📷 Photo by <a href="${data.image.creditLink}?utm_source=weatherexplorer&utm_medium=referral" target="_blank" rel="noopener">${escapeHtml(data.image.credit)}</a> on <a href="https://unsplash.com?utm_source=weatherexplorer&utm_medium=referral" target="_blank" rel="noopener">Unsplash</a>`;
        destinationHero.classList.remove('hidden');
        pageHeader.classList.add('hidden');
      }
    } catch (e) {
      // No hero image — just keep the page header visible
      destinationHero.classList.add('hidden');
      pageHeader.classList.remove('hidden');
    }
  }

  // ---- Initialize Leaflet Map ----
  function initLeafletMap(lat, lon, cityName, places) {
    const mapContainer = document.getElementById('leafletMap');
    
    // Destroy existing map if any
    if (leafletMap) {
      leafletMap.remove();
      leafletMap = null;
    }

    leafletMap = L.map(mapContainer).setView([lat, lon], 13);

    // OpenStreetMap tiles (completely free)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(leafletMap);

    // City center marker
    const cityIcon = L.divIcon({
      className: 'city-marker',
      html: '<div class="marker-pin city-pin">📍</div>',
      iconSize: [30, 42],
      iconAnchor: [15, 42],
      popupAnchor: [0, -35],
    });

    L.marker([lat, lon], { icon: cityIcon })
      .addTo(leafletMap)
      .bindPopup(`<strong>${cityName}</strong><br>City Center`)
      .openPopup();

    // Add markers for tourist places
    if (places && places.length > 0) {
      markersLayer = L.layerGroup().addTo(leafletMap);

      const categoryEmojis = {
        'Landmark': '🏛️', 'Historical': '🏰', 'Museum': '🖼️',
        'Nature': '🌿', 'Attraction': '⭐',
      };

      const bounds = [[lat, lon]];

      places.forEach((place, i) => {
        if (place.lat && place.lon) {
          const emoji = categoryEmojis[place.category] || '📌';
          const placeIcon = L.divIcon({
            className: 'place-marker',
            html: `<div class="marker-pin place-pin">${emoji}</div>`,
            iconSize: [30, 42],
            iconAnchor: [15, 42],
            popupAnchor: [0, -35],
          });

          L.marker([place.lat, place.lon], { icon: placeIcon })
            .addTo(markersLayer)
            .bindPopup(`
              <div class="map-popup">
                <strong>${escapeHtml(place.name)}</strong>
                <br><span style="color:#4f6df5;font-weight:600;font-size:0.8rem;">${place.category}</span>
                <br><span style="color:#f59e0b;">${renderStars(place.rating)}</span> ${getDisplayRating(place.rating)}/5
              </div>
            `);

          bounds.push([place.lat, place.lon]);
        }
      });

      // Fit map to show all markers
      if (bounds.length > 1) {
        leafletMap.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      }
    }

    // Fix Leaflet rendering issue when container was hidden
    setTimeout(() => {
      leafletMap.invalidateSize();
    }, 300);
  }

  // ---- Fetch Both Weather AND Tourist Data ----
  async function fetchCityData(city) {
    loadingOverlay.classList.add('active');
    hideError();

    try {
      // Fetch weather, tourist, and image data in parallel
      const [weatherRes, touristRes] = await Promise.all([
        fetch(`/api/weather/${encodeURIComponent(city)}`),
        fetch(`/api/tourist/${encodeURIComponent(city)}`),
      ]);
      
      // Async fetch for best time to visit
      fetchBestTime(city);

      const weatherResult = await weatherRes.json();
      const touristResult = await touristRes.json();

      if (!weatherRes.ok) {
        throw new Error(weatherResult.error || 'Failed to fetch weather data');
      }

      let userFavorites = [];
      if (window.isLoggedIn && window.isLoggedIn()) {
        try {
          const favRes = await window.fetchWithAuth('/api/favorites');
          const favData = await favRes.json();
          if (favData.success) userFavorites = favData.favorites;
        } catch(e) {}
      }

      // Display weather
      displayWeather(weatherResult.data, weatherResult.forecast);

      // Fetch destination image
      fetchDestinationImage(weatherResult.data.city, weatherResult.data.country);

      // Display tourist info
      if (touristRes.ok && touristResult.success) {
        displayTourist(touristResult.data, userFavorites);
      }

      // Load city reviews
      loadCityReviews(weatherResult.data.city);

      showToast(`Loaded weather & tourist info for ${weatherResult.data.city}`, 'success');

    } catch (error) {
      showToast(error.message, 'error');
      showError(`❌ ${error.message}`);
      noCityMessage.classList.remove('hidden');
      weatherContent.classList.add('hidden');
      destinationHero.classList.add('hidden');
      pageHeader.classList.remove('hidden');
    } finally {
      loadingOverlay.classList.remove('active');
    }
  }

  // ---- Display Weather Data ----
  function displayWeather(data, forecast) {
    noCityMessage.classList.add('hidden');
    weatherContent.classList.remove('hidden');
    currentCityName = data.city;

    // Show demo banner if in demo mode
    if (data.demo) {
      demoBanner.classList.remove('hidden');
    } else {
      demoBanner.classList.add('hidden');
    }

    // Main weather card
    cityDisplay.textContent = `${data.city}, ${data.country}`;
    weatherLocation.textContent = `${data.city}, ${data.country}`;
    weatherDate.textContent = new Date().toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    weatherTemp.textContent = `${data.temperature}°C`;
    weatherDesc.textContent = data.description;
    weatherIconLarge.textContent = getWeatherEmoji(data.condition);

    // Detail cards
    feelsLike.textContent = `${data.feels_like}°C`;
    humidity.textContent = `${data.humidity}%`;
    windSpeed.textContent = `${data.windSpeed} m/s`;
    tempRange.textContent = `${data.temp_min}° / ${data.temp_max}°`;
    pressure.textContent = `${data.pressure} hPa`;
    visibility.textContent = `${(data.visibility / 1000).toFixed(1)} km`;

    // Dynamic gradient based on weather
    const gradients = {
      'Clear': 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)',
      'Clouds': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      'Rain': 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      'Drizzle': 'linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)',
      'Thunderstorm': 'linear-gradient(135deg, #434343 0%, #000000 100%)',
      'Snow': 'linear-gradient(135deg, #e6e9f0 0%, #eef1f5 100%)',
      'Mist': 'linear-gradient(135deg, #bdc3c7 0%, #2c3e50 100%)',
      'Haze': 'linear-gradient(135deg, #bdc3c7 0%, #2c3e50 100%)',
    };
    const mainCard = document.getElementById('weatherMain');
    mainCard.style.background = gradients[data.condition] || gradients['Clouds'];

    if (['Clear', 'Snow'].includes(data.condition)) {
      mainCard.style.color = '#1e293b';
    } else {
      mainCard.style.color = '#ffffff';
    }

    // 5-day forecast
    if (forecast && forecast.length > 0) {
      forecastGrid.innerHTML = forecast.map(day => `
        <div class="forecast-card">
          <div class="forecast-day">${day.day}</div>
          <div class="forecast-icon">${getWeatherEmoji(day.condition)}</div>
          <div class="forecast-temp">${day.temp_max}°C</div>
          <div class="forecast-temp-min">${day.temp_min}°C</div>
        </div>
      `).join('');
    }

    // Update URL
    const url = new URL(window.location);
    url.searchParams.set('city', data.city);
    window.history.replaceState({}, '', url);
  }

  // ---- Display Tourist Data ----
  function displayTourist(data, userFavorites = []) {
    touristSection.classList.remove('hidden');

    touristTitle.textContent = `🏛️ Top Attractions in ${data.city}`;
    touristDesc.textContent = data.description;

    // Set distance tracker "to" field
    toCity.value = data.city;
    currentCityName = data.city;

    // Show AI summary if description is detailed
    const aiSummary = document.getElementById('aiSummary');
    const aiSummaryText = document.getElementById('aiSummaryText');
    if (data.description && data.description.length > 50 && data.source !== 'generic') {
      aiSummaryText.textContent = data.description;
      aiSummary.style.display = 'block';
    }

    // Tourist places cards
    touristPlacesGrid.innerHTML = data.places.map(place => {
      const isFav = userFavorites.some(f => f.placeName === place.name && f.city === data.city);
      const heartIcon = isFav ? '❤️' : '🤍';
      const displayRating = getDisplayRating(place.rating);
      
      return `
      <div class="tourist-card">
        <button class="review-btn" onclick="openReviewModal('${escapeHtml(place.name)}', '${escapeHtml(data.city)}')">💬 Reviews</button>
        <button class="favorite-btn" onclick="toggleFavorite(this, '${escapeHtml(place.name)}', '${escapeHtml(data.city)}', '${escapeHtml(place.description)}', '${escapeHtml(place.category)}', ${displayRating})">${heartIcon}</button>
        <span class="place-category ${getCategoryClass(place.category)}">${place.category}</span>
        <h3>${escapeHtml(place.name)}</h3>
        <p>${escapeHtml(place.description)}</p>
        <div class="place-rating">
          <span class="stars">${renderStars(displayRating)}</span>
          <span>${displayRating}/5</span>
        </div>
      </div>
    `}).join('');

    // Initialize Leaflet map if we have lat/lon
    if (data.lat && data.lon) {
      initLeafletMap(data.lat, data.lon, data.city, data.places);
    } else {
      // No lat/lon from tourist data, try geocoding from Geoapify
      // The map section will just remain hidden
      const mapSection = document.querySelector('.map-section');
      if (mapSection) mapSection.style.display = 'none';
    }
  }

  // ---- Distance Calculator ----
  calcDistanceBtn.addEventListener('click', async () => {
    const from = fromCity.value.trim();
    const to = toCity.value.trim();

    if (!from) {
      showToast('Please enter an origin city', 'error');
      fromCity.focus();
      return;
    }
    if (!to) {
      showToast('No destination set — search for a city first', 'error');
      return;
    }

    calcDistanceBtn.disabled = true;
    calcDistanceBtn.textContent = '⏳ Calculating...';
    distanceResults.classList.add('hidden');
    distanceNote.classList.add('hidden');

    try {
      const res = await fetch(`/api/distance?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Failed to calculate distance');

      // Show straight-line distance
      document.getElementById('straightDistance').textContent = `${data.straightLineKm} km`;

      if (data.route) {
        // Driving route available
        document.getElementById('drivingDistance').textContent = `${data.route.distanceKm} km`;
        document.getElementById('drivingTime').textContent = data.route.durationFormatted;

        // Draw route on map
        if (leafletMap && data.route.geometry) {
          if (routeLayer) {
            leafletMap.removeLayer(routeLayer);
          }

          const routeCoords = data.route.geometry.coordinates.map(c => [c[1], c[0]]);
          routeLayer = L.polyline(routeCoords, {
            color: '#4f6df5',
            weight: 4,
            opacity: 0.8,
            dashArray: '10, 10',
          }).addTo(leafletMap);

          // Add origin marker
          const originIcon = L.divIcon({
            className: 'origin-marker',
            html: '<div class="marker-pin origin-pin">🚩</div>',
            iconSize: [30, 42],
            iconAnchor: [15, 42],
            popupAnchor: [0, -35],
          });

          L.marker([data.origin.lat, data.origin.lon], { icon: originIcon })
            .addTo(leafletMap)
            .bindPopup(`<strong>${data.origin.name}</strong><br>Origin`)
            .openPopup();

          // Fit bounds to show the full route
          const bounds = routeLayer.getBounds();
          leafletMap.fitBounds(bounds, { padding: [50, 50] });
        }
      } else {
        // No driving route (e.g., cross-ocean)
        document.getElementById('drivingDistance').textContent = 'N/A (no road route)';
        document.getElementById('drivingTime').textContent = 'N/A';
        distanceNote.textContent = '⚠️ No driving route found — these cities may be separated by ocean. The straight-line distance is shown above.';
        distanceNote.classList.remove('hidden');
      }

      distanceResults.classList.remove('hidden');
      showToast(`Distance calculated: ${from} → ${to}`, 'success');

    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      calcDistanceBtn.disabled = false;
      calcDistanceBtn.textContent = 'Calculate Distance';
    }
  });

  // Allow Enter key in from-city input
  fromCity.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      calcDistanceBtn.click();
    }
  });

  // ---- Search Handler ----
  function handleSearch() {
    const city = searchInput.value.trim();
    const validation = validateCity(city);
    if (!validation.valid) {
      showError(validation.message);
      return;
    }
    hideError();
    fetchCityData(city);
  }

  searchBtn.addEventListener('click', handleSearch);
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSearch();
  });
  searchInput.addEventListener('input', hideError);

  // ---- Load city from URL params ----
  const params = new URLSearchParams(window.location.search);
  const cityParam = params.get('city');
  if (cityParam) {
    searchInput.value = cityParam;
    fetchCityData(cityParam);
  } else {
    noCityMessage.classList.remove('hidden');
    weatherContent.classList.add('hidden');
  }
});
