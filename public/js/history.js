// ============================================
// history.js - Search History & About Page Logic
// Fetches and displays search history from DB
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  // ---- DOM Elements ----
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');
  const historyList = document.getElementById('historyList');
  const historyEmpty = document.getElementById('historyEmpty');
  const historyActions = document.getElementById('historyActions');
  const historyCount = document.getElementById('historyCount');
  const clearBtn = document.getElementById('clearBtn');

  // ---- Mobile Menu ----
  mobileMenuBtn.addEventListener('click', () => {
    navLinks.classList.toggle('open');
  });

  // ---- Toast ----
  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
  }

  // ---- Weather Emoji ----
  function getWeatherEmoji(condition) {
    const map = {
      'Clear': '☀️', 'Clouds': '☁️', 'Rain': '🌧️', 'Drizzle': '🌦️',
      'Thunderstorm': '⛈️', 'Snow': '🌨️', 'Mist': '🌫️', 'Haze': '🌫️',
    };
    return map[condition] || '🌤️';
  }

  // ---- Time Ago ----
  function timeAgo(dateString) {
    const now = new Date();
    const past = new Date(dateString);
    const diffMs = now - past;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);

    if (diffSec < 60) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return past.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  // ---- Fetch History ----
  async function fetchHistory() {
    try {
      const response = await fetch('/api/history');
      const result = await response.json();

      if (result.success && result.data.length > 0) {
        displayHistory(result.data);
      } else {
        showEmpty(result.message);
      }
    } catch (error) {
      showEmpty('Unable to load history. Database may not be connected.');
    }
  }

  // ---- Display History ----
  function displayHistory(data) {
    historyEmpty.classList.add('hidden');
    historyActions.style.display = 'flex';
    historyCount.textContent = `Recent Searches (${data.length})`;

    historyList.innerHTML = data.map(item => `
      <div class="history-item" data-city="${item.city}" onclick="window.location.href='/weather?city=${encodeURIComponent(item.city)}'">
        <div>
          <div class="history-city">${getWeatherEmoji(item.condition)} ${item.city}</div>
          <div class="history-country">${item.country || ''}</div>
        </div>
        <div class="history-weather">
          <div>
            <div class="history-temp">${item.temperature}°C</div>
            <div class="history-condition">${item.condition}</div>
          </div>
          <div class="history-time">${timeAgo(item.searchedAt)}</div>
        </div>
      </div>
    `).join('');
  }

  // ---- Show Empty State ----
  function showEmpty(message) {
    historyList.innerHTML = '';
    historyEmpty.classList.remove('hidden');
    historyActions.style.display = 'none';
    if (message) {
      historyEmpty.querySelector('p').textContent = message;
    }
  }

  // ---- Clear History ----
  clearBtn.addEventListener('click', async () => {
    if (!confirm('Are you sure you want to clear all search history?')) return;

    try {
      const response = await fetch('/api/history', { method: 'DELETE' });
      const result = await response.json();
      if (result.success) {
        showToast('History cleared successfully', 'success');
        showEmpty();
      }
    } catch (error) {
      showToast('Failed to clear history', 'error');
    }
  });

  // ---- Initialize ----
  fetchHistory();
});
