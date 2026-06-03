// ============================================
// routes/tourist.js - Tourist Information Routes
// Returns curated tourist data for popular cities
// ============================================

const express = require('express');
const router = express.Router();
const axios = require('axios');

// ---- Centralized Rating Helper ----
// Generates a stable, deterministic rating from a place name string.
// This avoids random ratings changing on every refresh.
function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + ch;
    hash |= 0; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

/**
 * getValidRating(rawRating, placeName)
 * Returns a valid rating rounded to 1 decimal place, always between 1.0 and 5.0.
 *
 * - If rawRating is a valid number in [0, 5], it is clamped to [1.0, 5.0] and rounded.
 * - If rawRating is null/undefined/NaN/blank, a stable fallback (4.0-4.8) is derived
 *   from a hash of the placeName so the value doesn't change on refresh.
 */
function getValidRating(rawRating, placeName = '') {
  const num = parseFloat(rawRating);
  if (!isNaN(num) && num >= 0) {
    // Clamp to [1.0, 5.0] and round to 1 decimal
    return parseFloat(Math.min(5.0, Math.max(1.0, num)).toFixed(1));
  }
  // Stable deterministic fallback based on place name
  const h = hashString(placeName || 'unknown');
  return parseFloat((4.0 + (h % 9) / 10).toFixed(1)); // produces 4.0 - 4.8
}

// Curated tourist information database
const TOURIST_DATA = {
  london: {
    city: 'London',
    country: 'United Kingdom',
    bestTimeToVisit: 'March to May (Spring) for pleasant weather and blooming gardens',
    description: 'London, the capital of England, is a vibrant metropolis blending historic grandeur with modern culture. From royal palaces to world-class museums, the city offers an unforgettable experience.',
    places: [
      { name: 'Big Ben & Houses of Parliament', description: 'The iconic clock tower and the seat of British democracy, standing tall along the River Thames.', rating: 4.8, category: 'Landmark' },
      { name: 'Tower of London', description: 'A historic castle and former royal residence housing the Crown Jewels, with over 900 years of history.', rating: 4.7, category: 'Historical' },
      { name: 'British Museum', description: 'One of the world\'s greatest museums with a vast collection spanning two million years of human history.', rating: 4.8, category: 'Museum' },
      { name: 'Buckingham Palace', description: 'The official residence of the British monarch, famous for the Changing of the Guard ceremony.', rating: 4.6, category: 'Landmark' },
      { name: 'London Eye', description: 'A giant Ferris wheel offering panoramic views of the city skyline and the River Thames.', rating: 4.5, category: 'Attraction' },
      { name: 'Hyde Park', description: 'One of London\'s largest parks, perfect for a leisurely stroll, boating, or a visit to Kensington Palace.', rating: 4.6, category: 'Nature' },
    ],
  },
  paris: {
    city: 'Paris',
    country: 'France',
    bestTimeToVisit: 'April to June and September to November for mild weather and fewer crowds',
    description: 'Paris, the City of Light, is synonymous with romance, art, and gastronomy. Its iconic landmarks, charming streets, and world-renowned cuisine make it one of the most visited cities in the world.',
    places: [
      { name: 'Eiffel Tower', description: 'The iconic iron lattice tower and global symbol of France, offering breathtaking views from its observation decks.', rating: 4.7, category: 'Landmark' },
      { name: 'Louvre Museum', description: 'The world\'s largest art museum, home to the Mona Lisa and thousands of masterpieces spanning centuries.', rating: 4.8, category: 'Museum' },
      { name: 'Notre-Dame Cathedral', description: 'A masterpiece of French Gothic architecture on the Île de la Cité, currently under restoration.', rating: 4.6, category: 'Historical' },
      { name: 'Champs-Élysées', description: 'The most famous avenue in Paris, lined with luxury shops, cafés, and theaters.', rating: 4.5, category: 'Landmark' },
      { name: 'Montmartre & Sacré-Cœur', description: 'A charming hilltop neighborhood with bohemian charm and a stunning white basilica overlooking the city.', rating: 4.7, category: 'Historical' },
      { name: 'Palace of Versailles', description: 'A lavish royal château with ornate gardens, the Hall of Mirrors, and centuries of French royal history.', rating: 4.8, category: 'Historical' },
    ],
  },
  'new york': {
    city: 'New York',
    country: 'United States',
    bestTimeToVisit: 'April to June and September to November for comfortable temperatures',
    description: 'New York City, the Big Apple, is a global center for finance, culture, and entertainment. Its iconic skyline, diverse neighborhoods, and endless energy make it truly the city that never sleeps.',
    places: [
      { name: 'Statue of Liberty', description: 'An iconic symbol of freedom and democracy, gifted by France, standing on Liberty Island.', rating: 4.7, category: 'Landmark' },
      { name: 'Central Park', description: 'An 843-acre urban oasis in the heart of Manhattan with lakes, gardens, and walking trails.', rating: 4.8, category: 'Nature' },
      { name: 'Times Square', description: 'The dazzling commercial hub known as the Crossroads of the World, glowing with neon lights.', rating: 4.5, category: 'Landmark' },
      { name: 'Empire State Building', description: 'An Art Deco skyscraper offering stunning 360-degree views of the Manhattan skyline.', rating: 4.7, category: 'Landmark' },
      { name: 'Metropolitan Museum of Art', description: 'One of the world\'s largest and finest art museums with a collection of over two million works.', rating: 4.8, category: 'Museum' },
      { name: 'Brooklyn Bridge', description: 'A historic suspension bridge connecting Manhattan and Brooklyn with iconic views of the skyline.', rating: 4.6, category: 'Landmark' },
    ],
  },
  tokyo: {
    city: 'Tokyo',
    country: 'Japan',
    bestTimeToVisit: 'March to May (cherry blossoms) and September to November (autumn foliage)',
    description: 'Tokyo is a fascinating blend of ultra-modern technology and traditional Japanese culture. From neon-lit skyscrapers to serene temples, the city offers an extraordinary contrast at every turn.',
    places: [
      { name: 'Senso-ji Temple', description: 'Tokyo\'s oldest and most significant Buddhist temple in the historic Asakusa district.', rating: 4.7, category: 'Historical' },
      { name: 'Tokyo Tower', description: 'An iconic communications and observation tower inspired by the Eiffel Tower, glowing orange and white.', rating: 4.5, category: 'Landmark' },
      { name: 'Meiji Shrine', description: 'A tranquil Shinto shrine surrounded by a lush forest in the heart of bustling Shibuya.', rating: 4.7, category: 'Historical' },
      { name: 'Shibuya Crossing', description: 'The world\'s busiest pedestrian crossing, a must-see spectacle of organized chaos.', rating: 4.6, category: 'Landmark' },
      { name: 'Akihabara', description: 'The vibrant electronics and anime district, a paradise for tech enthusiasts and otaku culture fans.', rating: 4.5, category: 'Attraction' },
      { name: 'Imperial Palace', description: 'The primary residence of the Emperor of Japan, surrounded by beautiful gardens and moats.', rating: 4.6, category: 'Historical' },
    ],
  },
  mumbai: {
    city: 'Mumbai',
    country: 'India',
    bestTimeToVisit: 'October to February for cool, dry weather and festival season',
    description: 'Mumbai, the City of Dreams, is India\'s financial capital and entertainment hub. From Bollywood to street food, colonial architecture to modern skyscrapers, Mumbai is a city of contrasts.',
    places: [
      { name: 'Gateway of India', description: 'An iconic arch monument built during the British Raj, overlooking the Arabian Sea.', rating: 4.6, category: 'Landmark' },
      { name: 'Marine Drive', description: 'A scenic 3.6 km promenade along the coast, nicknamed the Queen\'s Necklace for its nighttime lights.', rating: 4.7, category: 'Landmark' },
      { name: 'Elephanta Caves', description: 'UNESCO World Heritage rock-cut cave temples dedicated to Lord Shiva on Elephanta Island.', rating: 4.5, category: 'Historical' },
      { name: 'Chhatrapati Shivaji Terminus', description: 'A UNESCO-listed Victorian Gothic railway station and a masterpiece of architecture.', rating: 4.7, category: 'Historical' },
      { name: 'Juhu Beach', description: 'Mumbai\'s most famous beach, known for its street food stalls and stunning sunsets.', rating: 4.3, category: 'Nature' },
      { name: 'Siddhivinayak Temple', description: 'One of the most revered Hindu temples in Mumbai, dedicated to Lord Ganesha.', rating: 4.6, category: 'Historical' },
    ],
  },
  delhi: {
    city: 'Delhi',
    country: 'India',
    bestTimeToVisit: 'October to March for pleasant weather and festive celebrations',
    description: 'Delhi, India\'s capital, is a city that beautifully merges ancient history with modern urbanity. With Mughal-era monuments, vibrant bazaars, and a thriving food scene, it\'s a feast for the senses.',
    places: [
      { name: 'Red Fort', description: 'A magnificent Mughal-era fortress and UNESCO World Heritage Site in Old Delhi.', rating: 4.6, category: 'Historical' },
      { name: 'India Gate', description: 'A war memorial arch standing at the heart of New Delhi, surrounded by lush lawns.', rating: 4.7, category: 'Landmark' },
      { name: 'Qutub Minar', description: 'The tallest brick minaret in the world, a UNESCO site showcasing Indo-Islamic architecture.', rating: 4.7, category: 'Historical' },
      { name: 'Humayun\'s Tomb', description: 'A stunning Mughal garden tomb that inspired the design of the Taj Mahal.', rating: 4.6, category: 'Historical' },
      { name: 'Lotus Temple', description: 'A Bahá\'í House of Worship in the shape of a lotus flower, open to all faiths.', rating: 4.5, category: 'Landmark' },
      { name: 'Chandni Chowk', description: 'One of the oldest and busiest markets in India, famous for street food and spices.', rating: 4.4, category: 'Attraction' },
    ],
  },
  dubai: {
    city: 'Dubai',
    country: 'UAE',
    bestTimeToVisit: 'November to March for cooler temperatures and outdoor activities',
    description: 'Dubai is a futuristic city of superlatives — the tallest buildings, largest malls, and most luxurious resorts. Yet it also preserves its Arabian heritage in historic districts and gold souks.',
    places: [
      { name: 'Burj Khalifa', description: 'The world\'s tallest building at 828m, offering unmatched views from its observation decks.', rating: 4.8, category: 'Landmark' },
      { name: 'Dubai Mall', description: 'One of the world\'s largest malls with an aquarium, ice rink, and over 1200 shops.', rating: 4.7, category: 'Attraction' },
      { name: 'Palm Jumeirah', description: 'An iconic man-made island shaped like a palm tree, home to luxury hotels and resorts.', rating: 4.6, category: 'Landmark' },
      { name: 'Dubai Marina', description: 'A stunning waterfront district with skyscrapers, restaurants, and a vibrant nightlife scene.', rating: 4.6, category: 'Landmark' },
      { name: 'Gold Souk', description: 'A traditional market in Deira with dazzling displays of gold jewelry and precious stones.', rating: 4.5, category: 'Attraction' },
      { name: 'Desert Safari', description: 'An exhilarating adventure with dune bashing, camel rides, and traditional Arabian entertainment.', rating: 4.7, category: 'Attraction' },
    ],
  },
  sydney: {
    city: 'Sydney',
    country: 'Australia',
    bestTimeToVisit: 'September to November and March to May for mild weather',
    description: 'Sydney is Australia\'s sparkling harbour city, known for its iconic Opera House, stunning beaches, and outdoor lifestyle. It perfectly blends natural beauty with cosmopolitan charm.',
    places: [
      { name: 'Sydney Opera House', description: 'An architectural marvel and UNESCO World Heritage Site, hosting world-class performances.', rating: 4.8, category: 'Landmark' },
      { name: 'Sydney Harbour Bridge', description: 'An iconic steel arch bridge offering bridge climbs with panoramic harbour views.', rating: 4.7, category: 'Landmark' },
      { name: 'Bondi Beach', description: 'Australia\'s most famous beach, perfect for surfing, coastal walks, and vibrant café culture.', rating: 4.6, category: 'Nature' },
      { name: 'Taronga Zoo', description: 'A world-class zoo with stunning harbour views, home to over 4000 animals.', rating: 4.5, category: 'Attraction' },
      { name: 'The Rocks', description: 'Sydney\'s historic neighbourhood with cobblestone lanes, markets, and colonial architecture.', rating: 4.5, category: 'Historical' },
      { name: 'Royal Botanic Garden', description: 'A lush 30-hectare garden on the harbour foreshore, perfect for peaceful walks.', rating: 4.6, category: 'Nature' },
    ],
  },
  rome: {
    city: 'Rome',
    country: 'Italy',
    bestTimeToVisit: 'April to June and September to October for comfortable sightseeing weather',
    description: 'Rome, the Eternal City, is an open-air museum with nearly 3000 years of art, architecture, and culture. Every cobblestone street reveals layers of history from Ancient Roman ruins to Renaissance masterpieces.',
    places: [
      { name: 'Colosseum', description: 'The iconic ancient amphitheatre that once hosted gladiatorial contests for 50,000 spectators.', rating: 4.8, category: 'Historical' },
      { name: 'Vatican City & St. Peter\'s Basilica', description: 'The world\'s smallest independent state, home to the Pope and the Sistine Chapel.', rating: 4.9, category: 'Historical' },
      { name: 'Trevi Fountain', description: 'The largest Baroque fountain in Rome, legendary for granting wishes when you toss a coin.', rating: 4.7, category: 'Landmark' },
      { name: 'Roman Forum', description: 'The ruins of ancient Rome\'s political and social center, a fascinating walk through history.', rating: 4.6, category: 'Historical' },
      { name: 'Pantheon', description: 'A perfectly preserved 2000-year-old temple with an awe-inspiring domed ceiling.', rating: 4.8, category: 'Historical' },
      { name: 'Spanish Steps', description: 'A monumental staircase of 135 steps, a popular meeting point and fashion hub.', rating: 4.5, category: 'Landmark' },
    ],
  },
  singapore: {
    city: 'Singapore',
    country: 'Singapore',
    bestTimeToVisit: 'February to April for the driest months, though it\'s great year-round',
    description: 'Singapore is a dazzling city-state that punches well above its weight with futuristic architecture, pristine gardens, and an incredible food scene blending Malay, Chinese, and Indian influences.',
    places: [
      { name: 'Marina Bay Sands', description: 'An iconic integrated resort with a stunning infinity pool and SkyPark atop three towers.', rating: 4.7, category: 'Landmark' },
      { name: 'Gardens by the Bay', description: 'Futuristic nature park with towering Supertrees, a cloud forest, and flower dome.', rating: 4.8, category: 'Nature' },
      { name: 'Sentosa Island', description: 'A resort island with beaches, Universal Studios, and the S.E.A. Aquarium.', rating: 4.6, category: 'Attraction' },
      { name: 'Merlion Park', description: 'Home to Singapore\'s iconic half-lion, half-fish statue spouting water into the harbour.', rating: 4.4, category: 'Landmark' },
      { name: 'Chinatown', description: 'A vibrant district with temples, hawker centres, and colourful shophouses.', rating: 4.5, category: 'Attraction' },
      { name: 'Orchard Road', description: 'Singapore\'s premier shopping boulevard with luxury malls, boutiques, and dining.', rating: 4.5, category: 'Attraction' },
    ],
  },
  bangkok: {
    city: 'Bangkok',
    country: 'Thailand',
    bestTimeToVisit: 'November to February for cool, dry weather',
    description: 'Bangkok is a city of contrasts where ancient temples stand beside modern skyscrapers. Known for its vibrant street life, ornate shrines, and legendary street food, it\'s a sensory overload in the best way.',
    places: [
      { name: 'Grand Palace', description: 'The former royal residence and one of Bangkok\'s most iconic landmarks with intricate architecture.', rating: 4.7, category: 'Historical' },
      { name: 'Wat Pho', description: 'Home to a 46-metre-long reclining golden Buddha and the birthplace of Thai massage.', rating: 4.7, category: 'Historical' },
      { name: 'Chatuchak Weekend Market', description: 'One of the world\'s largest outdoor markets with over 15,000 stalls selling everything imaginable.', rating: 4.6, category: 'Attraction' },
      { name: 'Wat Arun', description: 'The Temple of Dawn, a stunning riverside temple adorned with colourful porcelain.', rating: 4.7, category: 'Historical' },
      { name: 'Khao San Road', description: 'The famous backpacker street with vibrant nightlife, street food, and eclectic shops.', rating: 4.3, category: 'Attraction' },
      { name: 'Jim Thompson House', description: 'A museum showcasing Thai architecture and art, once home to the American silk entrepreneur.', rating: 4.5, category: 'Museum' },
    ],
  },
  istanbul: {
    city: 'Istanbul',
    country: 'Turkey',
    bestTimeToVisit: 'April to May and September to November for mild weather',
    description: 'Istanbul straddles two continents and blends Eastern and Western cultures in a mesmerizing tapestry. From the Byzantine Hagia Sophia to the Ottoman Grand Bazaar, every corner tells a story.',
    places: [
      { name: 'Hagia Sophia', description: 'A masterpiece of Byzantine architecture, once a cathedral, then a mosque, now a museum-mosque.', rating: 4.8, category: 'Historical' },
      { name: 'Blue Mosque', description: 'An iconic mosque with six minarets and stunning blue Iznik tiles adorning its interior.', rating: 4.7, category: 'Historical' },
      { name: 'Grand Bazaar', description: 'One of the oldest and largest covered markets in the world with over 4000 shops.', rating: 4.6, category: 'Attraction' },
      { name: 'Topkapi Palace', description: 'The opulent residence of Ottoman sultans for nearly 400 years, now a fascinating museum.', rating: 4.7, category: 'Historical' },
      { name: 'Bosphorus Cruise', description: 'A scenic boat tour along the strait dividing Europe and Asia with stunning views.', rating: 4.6, category: 'Attraction' },
      { name: 'Basilica Cistern', description: 'An ancient underground water reservoir with 336 marble columns and an eerie atmosphere.', rating: 4.5, category: 'Historical' },
    ],
  },
  barcelona: {
    city: 'Barcelona',
    country: 'Spain',
    bestTimeToVisit: 'May to June and September to October for warm weather without extreme heat',
    description: 'Barcelona is a vibrant Mediterranean city where Gaudí\'s fantastical architecture meets golden beaches. Its unique blend of Catalan culture, world-class cuisine, and lively atmosphere is irresistible.',
    places: [
      { name: 'Sagrada Família', description: 'Antoni Gaudí\'s unfinished masterpiece, a breathtaking basilica that has been under construction since 1882.', rating: 4.9, category: 'Landmark' },
      { name: 'Park Güell', description: 'A whimsical public park featuring Gaudí\'s colourful mosaic work and stunning city views.', rating: 4.7, category: 'Nature' },
      { name: 'La Rambla', description: 'Barcelona\'s most famous tree-lined pedestrian street, bustling with performers and cafés.', rating: 4.4, category: 'Landmark' },
      { name: 'Gothic Quarter', description: 'A labyrinth of medieval streets, hidden squares, and centuries-old buildings in the city centre.', rating: 4.6, category: 'Historical' },
      { name: 'Casa Batlló', description: 'A stunning Gaudí-designed building with a dragon-scale roof and organic flowing facade.', rating: 4.7, category: 'Landmark' },
      { name: 'Barceloneta Beach', description: 'The city\'s most popular beach with golden sand, seafood restaurants, and a lively vibe.', rating: 4.5, category: 'Nature' },
    ],
  },
  cairo: {
    city: 'Cairo',
    country: 'Egypt',
    bestTimeToVisit: 'October to April for cooler temperatures and comfortable exploration',
    description: 'Cairo, the City of a Thousand Minarets, is a gateway to ancient wonders. From the Great Pyramids to bustling bazaars, it offers a glimpse into one of the world\'s oldest civilizations.',
    places: [
      { name: 'Great Pyramids of Giza', description: 'The last surviving Wonder of the Ancient World, standing for over 4500 years.', rating: 4.9, category: 'Historical' },
      { name: 'Great Sphinx', description: 'The iconic limestone statue with a lion\'s body and human head, guarding the pyramids.', rating: 4.7, category: 'Historical' },
      { name: 'Egyptian Museum', description: 'Home to the world\'s largest collection of ancient Egyptian artifacts, including Tutankhamun\'s treasures.', rating: 4.6, category: 'Museum' },
      { name: 'Khan el-Khalili Bazaar', description: 'A labyrinthine souk from the 14th century, filled with spices, jewelry, and handicrafts.', rating: 4.5, category: 'Attraction' },
      { name: 'Al-Azhar Mosque', description: 'One of Cairo\'s oldest mosques and a center of Islamic learning founded in 970 AD.', rating: 4.5, category: 'Historical' },
      { name: 'Nile River Cruise', description: 'A relaxing dinner cruise along the Nile with views of Cairo\'s illuminated skyline.', rating: 4.4, category: 'Attraction' },
    ],
  },
  berlin: {
    city: 'Berlin',
    country: 'Germany',
    bestTimeToVisit: 'May to September for warm weather and outdoor festivals',
    description: 'Berlin is a city reinvented — a dynamic capital where cutting-edge art, turbulent history, and vibrant nightlife converge. It\'s both a monument to the past and a beacon of modern creativity.',
    places: [
      { name: 'Brandenburg Gate', description: 'Berlin\'s most iconic landmark and a symbol of German reunification.', rating: 4.7, category: 'Landmark' },
      { name: 'Berlin Wall Memorial', description: 'A preserved section of the Wall with a documentation center telling the story of division.', rating: 4.6, category: 'Historical' },
      { name: 'Museum Island', description: 'A UNESCO World Heritage Site with five world-renowned museums on a river island.', rating: 4.8, category: 'Museum' },
      { name: 'Reichstag Building', description: 'The German parliament building with a stunning glass dome offering panoramic views.', rating: 4.6, category: 'Landmark' },
      { name: 'East Side Gallery', description: 'The longest remaining stretch of the Berlin Wall, transformed into an open-air art gallery.', rating: 4.5, category: 'Attraction' },
      { name: 'Checkpoint Charlie', description: 'The famous Cold War crossing point between East and West Berlin, now a museum landmark.', rating: 4.3, category: 'Historical' },
    ],
  },
};

/**
 * GET /api/tourist/:city
 * Returns tourist information for the given city
 */
router.get('/:city', async (req, res) => {
  try {
    const city = req.params.city.trim();

    // Validate city name
    if (!city) {
      return res.status(400).json({ error: 'City name is required' });
    }
    if (!/^[a-zA-Z\s\-'.]+$/.test(city)) {
      return res.status(400).json({ error: 'Invalid city name format.' });
    }

    const GEOAPIFY_KEY = process.env.GEOAPIFY_API_KEY;
    const OPENTRIPMAP_KEY = process.env.OPENTRIPMAP_API_KEY;

    // 1. Try OpenTripMap API First (primary live source)
    if (OPENTRIPMAP_KEY && OPENTRIPMAP_KEY !== 'YOUR_KEY_HERE') {
      try {
        console.log(`Attempting OpenTripMap fetch for city: ${city}`);
        
        // Step A: Geocode city using OpenTripMap's own geocoder
        const geoUrl = `https://api.opentripmap.com/0.1/en/places/geoname?name=${encodeURIComponent(city)}&apikey=${OPENTRIPMAP_KEY}`;
        const geoRes = await axios.get(geoUrl);
        
        if (geoRes.data && geoRes.data.lat && geoRes.data.lon) {
          const lat = geoRes.data.lat;
          const lon = geoRes.data.lon;
          const realName = geoRes.data.name || city;
          const country = geoRes.data.country || 'Unknown';

          // Step B: Fetch tourist POIs within 10km radius, rated > 1 (to filter junk)
          const placesUrl = `https://api.opentripmap.com/0.1/en/places/radius?radius=10000&lon=${lon}&lat=${lat}&kinds=interesting_places,architecture,historic,museums,natural,cultural&rate=2&format=json&limit=8&apikey=${OPENTRIPMAP_KEY}`;
          const placesRes = await axios.get(placesUrl);

          if (placesRes.data && placesRes.data.length > 0) {
            // Step C: Fetch details for each place (to get descriptions)
            const detailedPlaces = await Promise.all(
              placesRes.data
                .filter(p => p.name && p.name.trim() !== '')
                .slice(0, 6)
                .map(async (p) => {
                  try {
                    const detailUrl = `https://api.opentripmap.com/0.1/en/places/xid/${p.xid}?apikey=${OPENTRIPMAP_KEY}`;
                    const detailRes = await axios.get(detailUrl);
                    const d = detailRes.data;

                    // Map OpenTripMap kinds to our categories
                    let cat = 'Attraction';
                    const kinds = (d.kinds || '').toLowerCase();
                    if (kinds.includes('historic') || kinds.includes('fortification')) cat = 'Historical';
                    else if (kinds.includes('museum')) cat = 'Museum';
                    else if (kinds.includes('natural') || kinds.includes('gardens') || kinds.includes('park')) cat = 'Nature';
                    else if (kinds.includes('architecture') || kinds.includes('monument') || kinds.includes('tower')) cat = 'Landmark';

                    // Build description from Wikipedia extract or fallback
                    let description = '';
                    if (d.wikipedia_extracts && d.wikipedia_extracts.text) {
                      description = d.wikipedia_extracts.text.substring(0, 200);
                      if (d.wikipedia_extracts.text.length > 200) description += '...';
                    } else if (d.info && d.info.descr) {
                      description = d.info.descr.substring(0, 200);
                    } else {
                      description = `A notable ${cat.toLowerCase()} attraction in ${realName}.`;
                    }

                    return {
                      name: d.name || p.name,
                      description: description,
                      rating: getValidRating(d.rate ? (d.rate / 3) * 5 : null, d.name || p.name),
                      category: cat,
                      lat: d.point ? d.point.lat : p.point.lat,
                      lon: d.point ? d.point.lon : p.point.lon,
                    };
                  } catch (detailErr) {
                    return {
                      name: p.name,
                      description: `A notable attraction in ${realName}.`,
                      rating: getValidRating(null, p.name),
                      category: 'Attraction',
                      lat: p.point.lat,
                      lon: p.point.lon,
                    };
                  }
                })
            );

            if (detailedPlaces.length > 0) {
              return res.json({
                success: true,
                data: {
                  city: realName,
                  country: country,
                  lat: lat,
                  lon: lon,
                  bestTimeToVisit: 'Loading AI recommendation...',
                  description: `Explore the top-rated attractions and landmarks in ${realName}, ${country}.`,
                  places: detailedPlaces.map(p => ({ ...p, rating: getValidRating(p.rating, p.name) })),
                  isLive: true,
                  source: 'opentripmap',
                },
              });
            }
          }
        }
      } catch (otmError) {
        console.warn('OpenTripMap failed, trying Geoapify:', otmError.message);
      }
    }

    // 2. Try Geoapify as secondary live source
    if (GEOAPIFY_KEY && GEOAPIFY_KEY !== 'YOUR_KEY_HERE' && GEOAPIFY_KEY !== '') {
      try {
        console.log(`Attempting Geoapify fetch for city: ${city}`);
        // Step A: Geocode the city name to get lat/lon
        const geoURL = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(city)}&limit=1&apiKey=${GEOAPIFY_KEY}`;
        const geoRes = await axios.get(geoURL);

        if (geoRes.data.features && geoRes.data.features.length > 0) {
          const loc = geoRes.data.features[0].properties;
          const lat = loc.lat;
          const lon = loc.lon;
          const realName = loc.city || loc.name || city;
          const country = loc.country || 'Unknown';

          // Step B: Fetch tourist attractions within a 10km radius
          const placesURL = `https://api.geoapify.com/v2/places?categories=tourism.sights,tourism.attraction&filter=circle:${lon},${lat},10000&limit=6&apiKey=${GEOAPIFY_KEY}`;
          const placesRes = await axios.get(placesURL);

          if (placesRes.data.features && placesRes.data.features.length > 0) {
            const places = placesRes.data.features
              .filter(p => p.properties.name) // Ensure the place has a name
              .map(p => {
                const props = p.properties;
                
                // Map Geoapify categories to our app categories
                let cat = 'Attraction';
                if (props.categories) {
                  if (props.categories.includes('historic')) cat = 'Historical';
                  else if (props.categories.includes('tourism.museum') || props.categories.includes('building.museum')) cat = 'Museum';
                  else if (props.categories.includes('natural') || props.categories.includes('national_park') || props.categories.includes('park')) cat = 'Nature';
                  else if (props.categories.includes('building') || props.categories.includes('bridge') || props.categories.includes('tourism.sights.bridge')) cat = 'Landmark';
                }

                const stableRating = getValidRating(null, props.name);
                
                return {
                  name: props.name,
                  description: props.formatted || `A notable attraction located in ${realName}.`,
                  rating: stableRating,
                  category: cat,
                  lat: props.lat,
                  lon: props.lon,
                };
              });

            if (places.length > 0) {
              return res.json({
                success: true,
                data: {
                  city: realName,
                  country: country,
                  lat: lat,
                  lon: lon,
                  bestTimeToVisit: 'Spring or Autumn are generally the best seasons for sightseeing.',
                  description: `Explore the top attractions and landmarks in ${realName}.`,
                  places: places,
                  isLive: true,
                  source: 'geoapify',
                },
              });
            }
          } else {
            console.log('Geoapify Places API returned 0 features.');
          }
        } else {
          console.log('Geoapify Geocoding API returned 0 features.');
        }
      } catch (apiError) {
        console.warn('Geoapify failed, falling back to curated data:', apiError.message);
        if (apiError.response) console.log('Response data:', apiError.response.data);
      }
    }

    // 2. Fallback to our Curated Offline Data
    const cityKey = city.toLowerCase();
    const touristInfo = TOURIST_DATA[cityKey];

    if (touristInfo) {
      return res.json({
        success: true,
        data: touristInfo,
      });
    }

    // Fallback: generate generic tourist response for unknown cities
    res.json({
      success: true,
      data: {
        city: city.charAt(0).toUpperCase() + city.slice(1).toLowerCase(),
        country: 'Unknown',
        bestTimeToVisit: 'Spring and Autumn are generally the best seasons to visit most destinations.',
        description: `${city.charAt(0).toUpperCase() + city.slice(1).toLowerCase()} is a wonderful destination waiting to be explored. While we don't have detailed information in our database yet, we encourage you to discover its unique culture, history, and natural beauty.`,
        places: [
          { name: 'City Center', description: 'Explore the heart of the city with its main attractions, shops, and local cuisine.', rating: 4.0, category: 'Landmark' },
          { name: 'Local Markets', description: 'Visit the local markets to experience authentic culture, food, and handcrafted goods.', rating: 4.0, category: 'Attraction' },
          { name: 'Historical District', description: 'Discover the historical roots of the city through its architecture and heritage sites.', rating: 4.0, category: 'Historical' },
          { name: 'Nature Parks', description: 'Enjoy the natural beauty surrounding the city with parks, gardens, and scenic viewpoints.', rating: 4.0, category: 'Nature' },
        ],
        isGeneric: true,
      },
    });

  } catch (error) {
    console.error('Tourist API error:', error.message);
    res.status(500).json({ error: 'Failed to fetch tourist information.' });
  }
});

module.exports = router;
