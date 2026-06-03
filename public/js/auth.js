// ============================================
// auth.js - Shared Authentication Logic
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  setupNavbar();
});

function setupNavbar() {
  const navLinks = document.getElementById('navLinks');
  if (!navLinks) return;

  const token = localStorage.getItem('token');
  const username = localStorage.getItem('username');

  // Find if Auth link exists to replace it, or just append it
  const existingAuthLink = navLinks.querySelector('.auth-link');
  if (existingAuthLink) existingAuthLink.remove();

  if (token && username) {
    // User is logged in
    
    // Add Favorites link
    const favBtn = document.createElement('a');
    favBtn.href = "/favorites";
    favBtn.innerHTML = `❤️ Favorites`;
    navLinks.appendChild(favBtn);

    const profileBtn = document.createElement('a');
    profileBtn.href = "/auth";
    profileBtn.className = "auth-link";
    profileBtn.innerHTML = `👋 ${username}`;
    navLinks.appendChild(profileBtn);

    const welcomeMsg = document.getElementById('welcomeMessage');
    if (welcomeMsg) {
      welcomeMsg.textContent = `Welcome back, ${username}! 👋`;
      welcomeMsg.style.display = 'block';
    }
  } else {
    // User is logged out
    const loginBtn = document.createElement('a');
    loginBtn.href = "/auth";
    loginBtn.className = "auth-link";
    loginBtn.innerHTML = `🔑 Login / Signup`;
    navLinks.appendChild(loginBtn);
  }
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  window.location.reload();
}

/**
 * Helper fetch that automatically attaches the JWT
 */
async function fetchWithAuth(url, options = {}) {
  const token = localStorage.getItem('token');
  
  if (!options.headers) {
    options.headers = {};
  }
  
  if (token) {
    options.headers['Authorization'] = `Bearer ${token}`;
  }

  return fetch(url, options);
}

// Make globally available
window.fetchWithAuth = fetchWithAuth;
window.isLoggedIn = () => !!localStorage.getItem('token');
