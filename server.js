// ============================================
// server.js - Express Server Entry Point
// Weather and Tourist Information Web Application
// ============================================
require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');


const app = express();
const PORT = process.env.PORT || 3000;

// ---- Middleware ----
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// ---- MongoDB Connection ----
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/weather-tourist-app';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => {
    console.warn('⚠️  MongoDB connection failed. Running without database.', err.message);
    console.log('   Search history will not be persisted.');
  });

// ---- API Routes ----
const weatherRoutes = require('./routes/weather');
const touristRoutes = require('./routes/tourist');
const historyRoutes = require('./routes/history');
const bestTimeRoutes = require('./routes/bestTime');
const authRoutes = require('./routes/auth');
const favoritesRoutes = require('./routes/favorites');
const itineraryRoutes = require('./routes/itinerary');
const feedbackRoutes = require('./routes/feedback');
const cityReviewRoutes = require('./routes/cityReviews');
const imageRoutes = require('./routes/images');
const distanceRoutes = require('./routes/distance');

app.use('/api/weather', weatherRoutes);
app.use('/api/tourist', touristRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/best-time', bestTimeRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/itinerary', itineraryRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/city-reviews', cityReviewRoutes);
app.use('/api', imageRoutes);
app.use('/api', distanceRoutes);

// ---- HTML Page Routes ----
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/weather', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'weather.html'));
});

app.get('/history', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'history.html'));
});

app.get('/auth', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'auth.html'));
});

app.get('/favorites', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'favorites.html'));
});

app.get('/itinerary', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'itinerary.html'));
});

// ---- 404 Handler ----
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ---- Error Handler ----
app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ---- Start Server ----
app.listen(PORT, () => {
  console.log(`🌤️  Weather Tourist App running at http://localhost:${PORT}`);
});
