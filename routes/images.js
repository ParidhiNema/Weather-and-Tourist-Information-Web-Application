// ============================================
// routes/images.js - Unsplash Destination Images
// Fetches beautiful destination photos
// ============================================

const express = require('express');
const router = express.Router();
const axios = require('axios');

// Fallback gradient images when Unsplash is unavailable
const FALLBACK_IMAGES = {
  london: { url: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=1200&q=80', credit: 'Unsplash', creditLink: '#' },
  paris: { url: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&q=80', credit: 'Unsplash', creditLink: '#' },
  tokyo: { url: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1200&q=80', credit: 'Unsplash', creditLink: '#' },
  'new york': { url: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=1200&q=80', credit: 'Unsplash', creditLink: '#' },
  dubai: { url: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&q=80', credit: 'Unsplash', creditLink: '#' },
  mumbai: { url: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=1200&q=80', credit: 'Unsplash', creditLink: '#' },
  rome: { url: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=1200&q=80', credit: 'Unsplash', creditLink: '#' },
  sydney: { url: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=1200&q=80', credit: 'Unsplash', creditLink: '#' },
};

/**
 * GET /api/destination-image?location=Paris
 * Returns a beautiful destination photo from Unsplash
 */
router.get('/destination-image', async (req, res) => {
  try {
    const location = req.query.location;
    if (!location) {
      return res.status(400).json({ error: 'Location query parameter is required' });
    }

    const UNSPLASH_KEY = process.env.UNSPLASH_ACCESS_KEY;

    // Try Unsplash API first
    if (UNSPLASH_KEY && UNSPLASH_KEY !== 'YOUR_KEY_HERE') {
      try {
        const response = await axios.get('https://api.unsplash.com/search/photos', {
          params: {
            query: `${location} city landmark travel`,
            per_page: 1,
            orientation: 'landscape',
            content_filter: 'high',
          },
          headers: {
            Authorization: `Client-ID ${UNSPLASH_KEY}`,
          },
        });

        if (response.data.results && response.data.results.length > 0) {
          const photo = response.data.results[0];
          return res.json({
            success: true,
            image: {
              url: photo.urls.regular,
              smallUrl: photo.urls.small,
              alt: photo.alt_description || `${location} destination photo`,
              credit: photo.user.name,
              creditLink: photo.user.links.html,
              blurHash: photo.blur_hash,
            },
          });
        }
      } catch (apiError) {
        console.warn('Unsplash API error:', apiError.message);
      }
    }

    // Fallback to curated images
    const key = location.toLowerCase();
    const fallback = FALLBACK_IMAGES[key];
    if (fallback) {
      return res.json({
        success: true,
        image: {
          url: fallback.url,
          smallUrl: fallback.url,
          alt: `${location} destination photo`,
          credit: fallback.credit,
          creditLink: fallback.creditLink,
        },
      });
    }

    // Generic fallback
    res.json({
      success: true,
      image: {
        url: `https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&q=80`,
        smallUrl: `https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=600&q=80`,
        alt: `${location} travel destination`,
        credit: 'Unsplash',
        creditLink: 'https://unsplash.com',
      },
    });
  } catch (error) {
    console.error('Image API error:', error.message);
    res.status(500).json({ error: 'Failed to fetch destination image' });
  }
});

module.exports = router;
