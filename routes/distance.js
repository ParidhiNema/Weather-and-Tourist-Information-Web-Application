// ============================================
// routes/distance.js - Distance & Route Tracking
// Uses OSRM (free, no API key) for routing
// ============================================

const express = require('express');
const router = express.Router();
const axios = require('axios');

/**
 * Helper: Geocode a city name to lat/lon using Geoapify
 */
async function geocodeCity(cityName) {
  const GEOAPIFY_KEY = process.env.GEOAPIFY_API_KEY;
  if (!GEOAPIFY_KEY) throw new Error('Geocoding not available');

  const url = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(cityName)}&limit=1&apiKey=${GEOAPIFY_KEY}`;
  const res = await axios.get(url);

  if (res.data.features && res.data.features.length > 0) {
    const props = res.data.features[0].properties;
    return {
      lat: props.lat,
      lon: props.lon,
      name: props.city || props.name || cityName,
      country: props.country || '',
    };
  }
  throw new Error(`Could not geocode "${cityName}"`);
}

/**
 * GET /api/distance?from=London&to=Paris
 * Returns driving distance, duration, and route geometry
 */
router.get('/distance', async (req, res) => {
  try {
    const { from, to } = req.query;

    if (!from || !to) {
      return res.status(400).json({ error: '"from" and "to" query parameters are required' });
    }

    // Geocode both cities
    const [origin, destination] = await Promise.all([
      geocodeCity(from),
      geocodeCity(to),
    ]);

    // Calculate straight-line (haversine) distance
    const straightLineKm = haversineDistance(origin.lat, origin.lon, destination.lat, destination.lon);

    // Try OSRM for driving route
    let routeData = null;
    try {
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=full&geometries=geojson`;
      const osrmRes = await axios.get(osrmUrl, { timeout: 8000 });

      if (osrmRes.data.code === 'Ok' && osrmRes.data.routes.length > 0) {
        const route = osrmRes.data.routes[0];
        routeData = {
          distanceKm: (route.distance / 1000).toFixed(1),
          durationMinutes: Math.round(route.duration / 60),
          durationFormatted: formatDuration(route.duration),
          geometry: route.geometry, // GeoJSON LineString
        };
      }
    } catch (osrmError) {
      console.warn('OSRM routing failed (cities may be on different continents):', osrmError.message);
    }

    res.json({
      success: true,
      origin: { name: origin.name, country: origin.country, lat: origin.lat, lon: origin.lon },
      destination: { name: destination.name, country: destination.country, lat: destination.lat, lon: destination.lon },
      straightLineKm: straightLineKm.toFixed(1),
      route: routeData, // null if no driving route exists (e.g., cross-ocean)
    });

  } catch (error) {
    console.error('Distance API error:', error.message);
    res.status(500).json({ error: error.message || 'Failed to calculate distance' });
  }
});

/**
 * Haversine formula for straight-line distance between two points
 */
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (hours === 0) return `${minutes} min`;
  return `${hours}h ${minutes}m`;
}

module.exports = router;
