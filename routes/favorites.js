const express = require('express');
const router = express.Router();
const User = require('../models/User');
const authenticateToken = require('../middleware/auth');

// Get all favorites for the logged-in user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    res.json({ success: true, favorites: user.favorites });
  } catch (error) {
    console.error('Fetch Favorites Error:', error.message);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// Toggle a favorite (Add if missing, Remove if exists)
router.post('/toggle', authenticateToken, async (req, res) => {
  const { placeName, city, description, category, rating } = req.body;
  if (!placeName || !city) {
    return res.status(400).json({ error: 'placeName and city are required to bookmark.' });
  }

  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    // Check if the place is already favorited (matching placeName and city)
    const existingIndex = user.favorites.findIndex(
      (fav) => fav.placeName === placeName && fav.city === city
    );

    if (existingIndex >= 0) {
      // It exists -> Remove it (Unfavorite)
      user.favorites.splice(existingIndex, 1);
      await user.save();
      return res.json({ success: true, isFavorited: false, message: 'Removed from favorites', favorites: user.favorites });
    } else {
      // It doesn't exist -> Add it (Favorite)
      user.favorites.push({ placeName, city, description, category, rating });
      await user.save();
      return res.json({ success: true, isFavorited: true, message: 'Added to favorites', favorites: user.favorites });
    }

  } catch (error) {
    console.error('Toggle Favorite Error:', error.message);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
