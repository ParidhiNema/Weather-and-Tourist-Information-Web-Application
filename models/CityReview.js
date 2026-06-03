const mongoose = require('mongoose');

const CityReviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  username: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  city: {
    type: String,
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 0,
    max: 5
  },
  comment: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  }
}, { timestamps: true });

// Compound index: one review per user per city
CityReviewSchema.index({ userId: 1, city: 1 }, { unique: true });
// Index for fast query by city
CityReviewSchema.index({ city: 1, createdAt: -1 });

module.exports = mongoose.model('CityReview', CityReviewSchema);
