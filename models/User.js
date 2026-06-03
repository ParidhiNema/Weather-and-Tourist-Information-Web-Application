const mongoose = require('mongoose');

const favoriteSchema = new mongoose.Schema({
  placeName: { type: String, required: true },
  city: { type: String, required: true },
  description: { type: String },
  category: { type: String },
  rating: { type: Number }
});

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  favorites: [favoriteSchema],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
