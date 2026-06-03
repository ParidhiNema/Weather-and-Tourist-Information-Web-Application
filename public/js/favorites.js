// ============================================
// favorites.js - Fetches and renders user favorites
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  const loadingOverlay = document.getElementById('loadingOverlay');
  const favoritesGrid = document.getElementById('favoritesGrid');
  const noFavoritesMsg = document.getElementById('noFavoritesMsg');
  
  const myReviewsList = document.getElementById('myReviewsList');
  const noReviewsMsg = document.getElementById('noReviewsMsg');

  // Redirect if not logged in
  if (!window.isLoggedIn || !window.isLoggedIn()) {
    window.location.href = '/auth';
    return;
  }

  // ---- Escape HTML for inline handlers ----
  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/'/g, "&#39;").replace(/"/g, "&quot;");
  }

  // ---- Star Rating Helper ----
  // Same safe version as weather.js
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

  function getDisplayRating(rating) {
    const r = parseFloat(rating);
    if (isNaN(r) || r < 0) return '4.0';
    return Math.min(5, Math.max(0, r)).toFixed(1);
  }

  // ---- Category Color Helper ----
  function getCategoryClass(category) {
    const map = {
      'Landmark': 'landmark',
      'Historical': 'historical',
      'Museum': 'museum',
      'Nature': 'nature',
      'Attraction': 'attraction',
    };
    return map[category] || 'landmark';
  }

  // ---- Fetch and Display Favorites ----
  async function loadFavorites() {
    loadingOverlay.classList.add('active');

    try {
      const res = await window.fetchWithAuth('/api/favorites');
      if (!res.ok) throw new Error('Failed to load favorites');
      
      const data = await res.json();
      
      if (data.favorites && data.favorites.length > 0) {
        favoritesGrid.innerHTML = data.favorites.map(place => `
          <div class="tourist-card" id="card-${escapeHtml(place.placeName)}-${escapeHtml(place.city)}">
            <button class="favorite-btn" onclick="removeFavorite('${escapeHtml(place.placeName)}', '${escapeHtml(place.city)}')">❤️</button>
            <span class="place-category ${getCategoryClass(place.category)}">${place.category || 'Location'}</span>
            <h3>${place.placeName}</h3>
            <p style="color: var(--primary); font-weight: 500; font-size: 0.85rem; margin-top: -5px; margin-bottom: 10px;">📍 ${place.city}</p>
            <p>${place.description || ''}</p>
            <div class="place-rating">
              <span class="stars">${renderStars(place.rating)}</span>
              <span>${getDisplayRating(place.rating)}/5</span>
            </div>
          </div>
        `).join('');
      } else {
        noFavoritesMsg.classList.remove('hidden');
      }

    } catch (error) {
      console.error(error);
      noFavoritesMsg.classList.remove('hidden');
    } finally {
      loadingOverlay.classList.remove('active');
    }
  }

  // ---- Remove Favorite Action ----
  window.removeFavorite = async (placeName, city) => {
    try {
      const res = await window.fetchWithAuth('/api/favorites/toggle', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ placeName, city, description: "", category: "", rating: 0 })
      });
      const d = await res.json();
      if (!res.ok) throw new Error('Failed');

      // Remove the card visually
      const cardId = `card-${placeName}-${city}`;
      const cardElement = document.getElementById(cardId);
      if (cardElement) {
        cardElement.style.display = 'none';
      }

      // Check if grid is now functionally empty
      let visibleCards = false;
      Array.from(favoritesGrid.children).forEach(c => {
         if (c.style.display !== 'none') visibleCards = true;
      });

      if (!visibleCards) {
         noFavoritesMsg.classList.remove('hidden');
      }

    } catch (e) {
      alert('Failed to remove favorite.');
    }
  };

  // ---- Fetch and Display User Reviews ----
  async function loadMyReviews() {
    try {
      const res = await window.fetchWithAuth('/api/feedback/me');
      if (!res.ok) throw new Error('Failed to load reviews');
      
      const data = await res.json();
      
      if (data.reviews && data.reviews.length > 0) {
        myReviewsList.innerHTML = data.reviews.map(r => `
          <div class="tourist-card" style="margin-bottom: 20px; position:relative; display:block;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 8px;">
               <h3 style="margin:0;">${escapeHtml(r.placeName)}</h3>
               <span style="font-size:0.85rem; color:var(--text-muted);">${new Date(r.createdAt).toLocaleDateString()}</span>
            </div>
            <p style="color: var(--primary); font-weight: 500; font-size: 0.85rem; margin-top: 0px; margin-bottom: 10px;">📍 ${escapeHtml(r.city)}</p>
            <div style="color:var(--accent); font-size:1.1rem; margin-bottom:10px;">${renderStars(r.rating)} <span style="font-size:0.8rem;color:var(--text-muted);">${getDisplayRating(r.rating)}/5</span></div>
            <p style="margin-top:0; color:var(--text-secondary);">${escapeHtml(r.comment || 'No comment provided.')}</p>
          </div>
        `).join('');
      } else {
        noReviewsMsg.classList.remove('hidden');
      }
    } catch (error) {
      console.error(error);
      noReviewsMsg.classList.remove('hidden');
    }
  }

  // Run on mount
  loadFavorites();
  loadMyReviews();
});
