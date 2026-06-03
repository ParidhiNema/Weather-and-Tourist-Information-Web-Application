// ============================================
// models/SearchHistory.js - Mongoose Schema
// Stores searched locations and their data
// ============================================

const mongoose = require('mongoose');

const searchHistorySchema = new mongoose.Schema({
  // City name that was searched
  city: {
    type: String,
    required: true,
    trim: true,
  },
  // Country code (e.g., "GB", "US")
  country: {
    type: String,
    trim: true,
  },
  // Weather data snapshot at time of search
  temperature: {
    type: Number,
  },
  humidity: {
    type: Number,
  },
  windSpeed: {
    type: Number,
  },
  condition: {
    type: String,
  },
  icon: {
    type: String,
  },
  // Timestamp of when the search was performed
  searchedAt: {
    type: Date,
    default: Date.now,
  },
});

// Index for efficient querying by city and date
searchHistorySchema.index({ searchedAt: -1 });
searchHistorySchema.index({ city: 1 });

module.exports = mongoose.model('SearchHistory', searchHistorySchema);
