const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const authenticateToken = require('../middleware/auth');

// @route   GET /api/feedback/me
// @desc    Get all reviews authored by the currently logged-in user
// @access  Private
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const reviews = await Review.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, reviews });
  } catch (error) {
    console.error('Error fetching user reviews:', error);
    res.status(500).json({ error: 'Server error fetching user reviews' });
  }
});

// @route   GET /api/feedback/:city/:placeName
// @desc    Get all reviews for a specific place
// @access  Public
router.get('/:city/:placeName', async (req, res) => {
  try {
    const { city, placeName } = req.params;
    
    // Decode URI specifically just in case
    const decodedCity = decodeURIComponent(city);
    const decodedPlace = decodeURIComponent(placeName);

    const reviews = await Review.find({ 
      placeName: decodedPlace, 
      city: decodedCity 
    }).sort({ createdAt: -1 });

    // Calculate average rating
    let avgRating = 0;
    if (reviews.length > 0) {
      const sum = reviews.reduce((acc, curr) => acc + curr.rating, 0);
      avgRating = (sum / reviews.length).toFixed(1);
    }

    res.json({ success: true, reviews, avgRating, totalReviews: reviews.length });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ error: 'Server error fetching reviews' });
  }
});

// @route   POST /api/feedback
// @desc    Add a review for an attraction
// @access  Private
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { placeName, city, rating, comment } = req.body;

    if (!placeName || !city || !rating) {
      return res.status(400).json({ error: 'Place, city, and rating are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    // Check if user already reviewed this place
    const existingReview = await Review.findOne({ 
      userId: req.user.id, 
      placeName, 
      city 
    });

    if (existingReview) {
      // Update existing review instead of creating duplicate
      existingReview.rating = rating;
      existingReview.comment = comment;
      await existingReview.save();
      return res.json({ success: true, message: 'Review updated successfully', review: existingReview });
    }

    // Create new review
    const newReview = new Review({
      userId: req.user.id,
      username: req.user.username,
      placeName,
      city,
      rating,
      comment
    });

    await newReview.save();
    res.status(201).json({ success: true, message: 'Review published successfully', review: newReview });

  } catch (error) {
    console.error('Error saving review:', error);
    res.status(500).json({ error: 'Server error saving review' });
  }
});

module.exports = router;
