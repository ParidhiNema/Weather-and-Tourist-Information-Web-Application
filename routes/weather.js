// ============================================
// routes/weather.js - Weather API Routes
// Fetches real-time weather from OpenWeatherMap
// ============================================

const express = require('express');
const router = express.Router();
const axios = require('axios');
const SearchHistory = require('../models/SearchHistory');

// Demo/fallback weather data for when API key is not set
const DEMO_WEATHER = {
  london: { temp: 12, feels_like: 10, humidity: 72, wind_speed: 5.2, condition: 'Clouds', description: 'overcast clouds', icon: '04d', country: 'GB', temp_min: 9, temp_max: 14, pressure: 1015, visibility: 10000 },
  paris: { temp: 15, feels_like: 13, humidity: 65, wind_speed: 3.8, condition: 'Clear', description: 'clear sky', icon: '01d', country: 'FR', temp_min: 12, temp_max: 18, pressure: 1020, visibility: 10000 },
  'new york': { temp: 8, feels_like: 5, humidity: 55, wind_speed: 7.1, condition: 'Rain', description: 'light rain', icon: '10d', country: 'US', temp_min: 5, temp_max: 11, pressure: 1008, visibility: 8000 },
  tokyo: { temp: 18, feels_like: 17, humidity: 60, wind_speed: 4.5, condition: 'Clear', description: 'clear sky', icon: '01d', country: 'JP', temp_min: 15, temp_max: 21, pressure: 1018, visibility: 10000 },
  mumbai: { temp: 32, feels_like: 35, humidity: 78, wind_speed: 3.2, condition: 'Haze', description: 'haze', icon: '50d', country: 'IN', temp_min: 29, temp_max: 34, pressure: 1010, visibility: 5000 },
  delhi: { temp: 28, feels_like: 30, humidity: 45, wind_speed: 4.0, condition: 'Clouds', description: 'scattered clouds', icon: '03d', country: 'IN', temp_min: 24, temp_max: 32, pressure: 1012, visibility: 6000 },
  dubai: { temp: 35, feels_like: 38, humidity: 40, wind_speed: 6.0, condition: 'Clear', description: 'clear sky', icon: '01d', country: 'AE', temp_min: 30, temp_max: 38, pressure: 1008, visibility: 10000 },
  sydney: { temp: 22, feels_like: 21, humidity: 68, wind_speed: 5.5, condition: 'Clouds', description: 'broken clouds', icon: '04d', country: 'AU', temp_min: 19, temp_max: 25, pressure: 1016, visibility: 10000 },
  rome: { temp: 20, feels_like: 19, humidity: 58, wind_speed: 3.0, condition: 'Clear', description: 'clear sky', icon: '01d', country: 'IT', temp_min: 17, temp_max: 23, pressure: 1019, visibility: 10000 },
  singapore: { temp: 30, feels_like: 34, humidity: 85, wind_speed: 2.5, condition: 'Rain', description: 'moderate rain', icon: '10d', country: 'SG', temp_min: 28, temp_max: 32, pressure: 1009, visibility: 7000 },
  bangkok: { temp: 33, feels_like: 37, humidity: 75, wind_speed: 3.0, condition: 'Clouds', description: 'scattered clouds', icon: '03d', country: 'TH', temp_min: 30, temp_max: 35, pressure: 1010, visibility: 9000 },
  istanbul: { temp: 16, feels_like: 14, humidity: 62, wind_speed: 4.8, condition: 'Clouds', description: 'few clouds', icon: '02d', country: 'TR', temp_min: 13, temp_max: 19, pressure: 1017, visibility: 10000 },
  barcelona: { temp: 19, feels_like: 18, humidity: 60, wind_speed: 4.2, condition: 'Clear', description: 'clear sky', icon: '01d', country: 'ES', temp_min: 16, temp_max: 22, pressure: 1018, visibility: 10000 },
  cairo: { temp: 27, feels_like: 26, humidity: 35, wind_speed: 5.0, condition: 'Clear', description: 'clear sky', icon: '01d', country: 'EG', temp_min: 23, temp_max: 31, pressure: 1013, visibility: 10000 },
  berlin: { temp: 10, feels_like: 8, humidity: 70, wind_speed: 5.5, condition: 'Rain', description: 'light rain', icon: '10d', country: 'DE', temp_min: 7, temp_max: 13, pressure: 1012, visibility: 9000 },
};

// Generate demo forecast data
function generateDemoForecast(baseTemp) {
  const conditions = ['Clear', 'Clouds', 'Rain', 'Drizzle', 'Clear'];
  const icons = ['01d', '04d', '10d', '09d', '01d'];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  return days.map((day, i) => ({
    day,
    temp_max: Math.round(baseTemp + Math.random() * 4 - 1),
    temp_min: Math.round(baseTemp - 3 + Math.random() * 3),
    condition: conditions[i],
    icon: icons[i],
    humidity: Math.round(50 + Math.random() * 30),
    wind_speed: +(2 + Math.random() * 5).toFixed(1),
  }));
}

/**
 * GET /api/weather/:city
 * Fetches current weather data for the given city
 */
router.get('/:city', async (req, res) => {
  try {
    const city = req.params.city.trim();

    // Validate city name
    if (!city) {
      return res.status(400).json({ error: 'City name is required' });
    }
    if (!/^[a-zA-Z\s\-'.]+$/.test(city)) {
      return res.status(400).json({ error: 'Invalid city name. Use only letters, spaces, hyphens, and apostrophes.' });
    }

    const API_KEY = process.env.OPENWEATHER_API_KEY;
    let weatherData;
    let forecastData;

    // Use real API if a valid key is provided
    if (API_KEY && API_KEY !== 'demo') {
      try {
        // Current weather
        const weatherResponse = await axios.get(
          `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`
        );
        const w = weatherResponse.data;
        weatherData = {
          city: w.name,
          country: w.sys.country,
          temperature: Math.round(w.main.temp),
          feels_like: Math.round(w.main.feels_like),
          temp_min: Math.round(w.main.temp_min),
          temp_max: Math.round(w.main.temp_max),
          humidity: w.main.humidity,
          pressure: w.main.pressure,
          windSpeed: w.wind.speed,
          visibility: w.visibility,
          condition: w.weather[0].main,
          description: w.weather[0].description,
          icon: w.weather[0].icon,
        };

        // 5-day forecast
        try {
          const forecastResponse = await axios.get(
            `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`
          );
          const fData = forecastResponse.data.list;
          // Get one entry per day (noon readings)
          const dailyMap = {};
          fData.forEach(entry => {
            const date = entry.dt_txt.split(' ')[0];
            const hour = parseInt(entry.dt_txt.split(' ')[1].split(':')[0]);
            if (!dailyMap[date] || Math.abs(hour - 12) < Math.abs(parseInt(dailyMap[date].dt_txt.split(' ')[1].split(':')[0]) - 12)) {
              dailyMap[date] = entry;
            }
          });
          forecastData = Object.values(dailyMap).slice(0, 5).map(entry => ({
            day: new Date(entry.dt * 1000).toLocaleDateString('en-US', { weekday: 'short' }),
            temp_max: Math.round(entry.main.temp_max),
            temp_min: Math.round(entry.main.temp_min),
            condition: entry.weather[0].main,
            icon: entry.weather[0].icon,
            humidity: entry.main.humidity,
            wind_speed: entry.wind.speed,
          }));
        } catch (e) {
          forecastData = generateDemoForecast(weatherData.temperature);
        }
      } catch (apiError) {
        if (apiError.response && apiError.response.status === 404) {
          return res.status(404).json({ error: `City "${city}" not found. Please check the spelling and try again.` });
        }
        if (apiError.response && apiError.response.status === 401) {
          console.warn('Invalid API key, falling back to demo data');
          // Fall through to demo data
        } else {
          throw apiError;
        }
      }
    }

    // Fallback to demo data
    if (!weatherData) {
      const demoKey = city.toLowerCase();
      const demo = DEMO_WEATHER[demoKey];
      if (demo) {
        weatherData = {
          city: city.charAt(0).toUpperCase() + city.slice(1),
          country: demo.country,
          temperature: demo.temp,
          feels_like: demo.feels_like,
          temp_min: demo.temp_min,
          temp_max: demo.temp_max,
          humidity: demo.humidity,
          pressure: demo.pressure,
          windSpeed: demo.wind_speed,
          visibility: demo.visibility,
          condition: demo.condition,
          description: demo.description,
          icon: demo.icon,
        };
        forecastData = generateDemoForecast(demo.temp);
      } else {
        // Generate random weather for unknown cities in demo mode
        const randTemp = Math.round(10 + Math.random() * 25);
        const conditions = ['Clear', 'Clouds', 'Rain', 'Drizzle', 'Mist'];
        const icons = ['01d', '04d', '10d', '09d', '50d'];
        const randIdx = Math.floor(Math.random() * conditions.length);
        weatherData = {
          city: city.charAt(0).toUpperCase() + city.slice(1).toLowerCase(),
          country: '??',
          temperature: randTemp,
          feels_like: randTemp - 2,
          temp_min: randTemp - 3,
          temp_max: randTemp + 3,
          humidity: Math.round(40 + Math.random() * 40),
          pressure: Math.round(1005 + Math.random() * 20),
          windSpeed: +(2 + Math.random() * 8).toFixed(1),
          visibility: 10000,
          condition: conditions[randIdx],
          description: conditions[randIdx].toLowerCase(),
          icon: icons[randIdx],
          demo: true,
        };
        forecastData = generateDemoForecast(randTemp);
      }
    }

    // Save to search history (non-blocking)
    try {
      const historyEntry = new SearchHistory({
        city: weatherData.city,
        country: weatherData.country,
        temperature: weatherData.temperature,
        humidity: weatherData.humidity,
        windSpeed: weatherData.windSpeed,
        condition: weatherData.condition,
        icon: weatherData.icon,
      });
      historyEntry.save().catch(err => console.warn('Failed to save history:', err.message));
    } catch (e) {
      // MongoDB might not be connected — that's fine
    }

    res.json({
      success: true,
      data: weatherData,
      forecast: forecastData,
    });

  } catch (error) {
    console.error('Weather API error:', error.message);
    res.status(500).json({ error: 'Failed to fetch weather data. Please try again later.' });
  }
});

module.exports = router;
