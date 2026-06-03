const axios = require('axios');
const key = 'b7633d109e7c4f2cbe789b1c5a01cb71';
const city = 'Toronto';

async function test() {
  try {
    const geoURL = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(city)}&limit=1&apiKey=${key}`;
    console.log('Geocoding URL:', geoURL);
    const geoRes = await axios.get(geoURL);
    
    if (geoRes.data.features && geoRes.data.features.length > 0) {
      const loc = geoRes.data.features[0].properties;
      console.log('Lat:', loc.lat, 'Lon:', loc.lon);
      
      const placesURL = `https://api.geoapify.com/v2/places?categories=tourism.sights,tourism.attraction&filter=circle:${loc.lon},${loc.lat},10000&limit=6&apiKey=${key}`;
      console.log('Places URL:', placesURL);
      
      try {
        const placesRes = await axios.get(placesURL);
        console.log('Places Success:', placesRes.data.features.length);
      } catch (err) {
        console.error('PLACES ERROR:', err.response?.data || err.message);
      }
    }
  } catch(e) {
    console.error('GEO ERROR:', e.response?.data || e.message);
  }
}
test();
