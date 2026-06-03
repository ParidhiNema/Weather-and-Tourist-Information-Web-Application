// ============================================
// routes/history.js - Search History Routes
// Manages search history stored in MongoDB
// ============================================

const express = require('express');
const router = express.Router();
const SearchHistory = require('../models/SearchHistory');

/**
 * GET /api/history
 * Returns the most recent search history entries
 */
router.get('/', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const history = await SearchHistory.find()
      .sort({ searchedAt: -1 })
      .limit(limit)
      .lean();

    res.json({
      success: true,
      data: history,
      count: history.length,
    });
  } catch (error) {
    // If MongoDB isn't connected, return empty array
    if (error.name === 'MongooseError' || error.name === 'MongoServerError') {
      return res.json({
        success: true,
        data: [],
        count: 0,
        message: 'Database not available. History is not being tracked.',
      });
    }
    console.error('History fetch error:', error.message);
    res.status(500).json({ error: 'Failed to fetch search history.' });
  }
});

/**
 * DELETE /api/history
 * Clears all search history
 */
router.delete('/', async (req, res) => {
  try {
    await SearchHistory.deleteMany({});
    res.json({
      success: true,
      message: 'Search history cleared successfully.',
    });
  } catch (error) {
    if (error.name === 'MongooseError' || error.name === 'MongoServerError') {
      return res.json({
        success: true,
        message: 'Database not available. No history to clear.',
      });
    }
    console.error('History clear error:', error.message);
    res.status(500).json({ error: 'Failed to clear search history.' });
  }
});

module.exports = router;
