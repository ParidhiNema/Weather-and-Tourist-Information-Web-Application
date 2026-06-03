const express = require('express');
const router = express.Router();
const CityReview = require('../models/CityReview');
const User = require('../models/User');
const authenticateToken = require('../middleware/auth');

// @route   GET /api/city-reviews/:city
// @desc    Get all reviews for a specific city
// @access  Public
router.get('/:city', async (req, res) => {
  try {
    const city = decodeURIComponent(req.params.city);

    const reviews = await CityReview.find({ city: { $regex: new RegExp(`^${city}$`, 'i') } })
      .sort({ createdAt: -1 });

    // Calculate average rating
    let avgRating = 0;
    if (reviews.length > 0) {
      const sum = reviews.reduce((acc, curr) => acc + curr.rating, 0);
      avgRating = (sum / reviews.length).toFixed(1);
    }

    // Build rating distribution (0-5)
    const distribution = [0, 0, 0, 0, 0, 0]; // index 0 = 0 stars, index 5 = 5 stars
    reviews.forEach(r => {
      distribution[r.rating]++;
    });

    res.json({
      success: true,
      reviews,
      avgRating: parseFloat(avgRating),
      totalReviews: reviews.length,
      distribution
    });
  } catch (error) {
    console.error('Error fetching city reviews:', error);
    res.status(500).json({ error: 'Server error fetching city reviews' });
  }
});

// @route   POST /api/city-reviews
// @desc    Add or update a review for a city (one review per user per city)
// @access  Private
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { city, rating, comment } = req.body;

    if (!city || rating === undefined || rating === null) {
      return res.status(400).json({ error: 'City and rating are required' });
    }

    const numRating = Number(rating);
    if (isNaN(numRating) || numRating < 0 || numRating > 5 || !Number.isInteger(numRating)) {
      return res.status(400).json({ error: 'Rating must be an integer between 0 and 5' });
    }

    if (!comment || comment.trim().length === 0) {
      return res.status(400).json({ error: 'Review comment is required' });
    }

    if (comment.trim().length > 1000) {
      return res.status(400).json({ error: 'Review comment must be 1000 characters or less' });
    }

    // Get user email from database
    const user = await User.findById(req.user.id).select('email username');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if user already reviewed this city
    const existingReview = await CityReview.findOne({
      userId: req.user.id,
      city: { $regex: new RegExp(`^${city}$`, 'i') }
    });

    if (existingReview) {
      // Update existing review
      existingReview.rating = numRating;
      existingReview.comment = comment.trim();
      existingReview.username = user.username;
      existingReview.email = user.email;
      await existingReview.save();
      return res.json({
        success: true,
        message: 'Your review has been updated!',
        review: existingReview
      });
    }

    // Create new review
    const newReview = new CityReview({
      userId: req.user.id,
      username: user.username,
      email: user.email,
      city,
      rating: numRating,
      comment: comment.trim()
    });

    await newReview.save();
    res.status(201).json({
      success: true,
      message: 'Review published successfully!',
      review: newReview
    });

  } catch (error) {
    // Handle duplicate key error (race condition)
    if (error.code === 11000) {
      return res.status(400).json({ error: 'You have already reviewed this city. Your review will be updated.' });
    }
    console.error('Error saving city review:', error);
    res.status(500).json({ error: 'Server error saving review' });
  }
});

// @route   DELETE /api/city-reviews/:reviewId
// @desc    Delete own review
// @access  Private
router.delete('/:reviewId', authenticateToken, async (req, res) => {
  try {
    const review = await CityReview.findById(req.params.reviewId);
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    if (review.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own reviews' });
    }

    await CityReview.findByIdAndDelete(req.params.reviewId);
    res.json({ success: true, message: 'Review deleted successfully' });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({ error: 'Server error deleting review' });
  }
});

module.exports = router;
