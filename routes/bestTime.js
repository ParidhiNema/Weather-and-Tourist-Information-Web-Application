// ============================================
// routes/bestTime.js - AI-Powered Best Time to Visit
// Uses Gemini AI for city-specific recommendations
// ============================================

const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');

router.get('/', async (req, res) => {
  const city = req.query.city;

  if (!city || city.trim() === '') {
    return res.status(400).json({ error: 'City query parameter is required' });
  }

  // Try Gemini AI first
  const GEMINI_KEY = process.env.GEMINI_API_KEY;
  if (GEMINI_KEY) {
    try {
      const genAI = new GoogleGenerativeAI(GEMINI_KEY);
      const model = genAI.getGenerativeModel({
        model: 'gemini-3-flash-preview',
        generationConfig: {
          temperature: 0.5,
          maxOutputTokens: 200,
        },
      });

      const prompt = `What is the best time to visit ${city}? Give a concise 2-sentence answer about the ideal months and why. Do not include any greetings, just the factual recommendation.`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const bestTime = response.text().trim();

      if (bestTime && bestTime.length > 10) {
        return res.json({
          success: true,
          city: city,
          bestTime: bestTime,
          source: 'ai',
        });
      }
    } catch (aiError) {
      console.warn('Gemini best-time failed, using fallback:', aiError.message);
    }
  }

  // Fallback: static month-based logic
  try {
    const month = new Date().getMonth();
    let bestTime = '';

    if (month >= 2 && month <= 4) {
      bestTime = 'March to May (Spring season) is a great time to visit.';
    } else if (month >= 5 && month <= 7) {
      bestTime = 'June to August can be warm, but good for travel depending on the location.';
    } else if (month >= 8 && month <= 10) {
      bestTime = 'September to November (Autumn) is ideal for pleasant weather.';
    } else {
      bestTime = 'December to February (Winter) is best for cold destinations or snow lovers.';
    }

    res.json({
      success: true,
      city: city,
      bestTime: bestTime,
      source: 'fallback',
    });
  } catch (error) {
    res.json({
      success: true,
      bestTime: 'Spring or Autumn are generally the best seasons for sightseeing.',
      source: 'fallback',
    });
  }
});

module.exports = router;