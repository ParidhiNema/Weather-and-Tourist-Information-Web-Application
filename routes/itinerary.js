const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require("@google/generative-ai");


const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Fallback itinerary generator when Gemini is unavailable
function generateFallbackItinerary(city, numDays, preferences) {
  const timeSlots = [
    { time: 'Morning (9:00 AM)', type: 'Cultural / Historical site' },
    { time: 'Late Morning (11:00 AM)', type: 'Museum or Gallery' },
    { time: 'Afternoon (2:00 PM)', type: 'Landmark or Viewpoint' },
    { time: 'Late Afternoon (4:00 PM)', type: 'Park or Nature spot' },
    { time: 'Evening (6:30 PM)', type: 'Local dining area or Night market' },
  ];

  let md = `> *Note: This itinerary was generated offline. For AI-powered personalized recommendations, please try again later.*\n\n`;
  
  for (let day = 1; day <= numDays; day++) {
    md += `## Day ${day}: Exploring ${city}\n\n`;
    const slotsForDay = timeSlots.slice(0, Math.min(4 + Math.floor(Math.random() * 2), 5));
    slotsForDay.forEach(slot => {
      md += `- **${slot.time}** — Visit a popular ${slot.type} in ${city}\n`;
    });
    md += `\n`;
    if (day < numDays) {
      md += `---\n\n`;
    }
  }
  
  md += `\n### 💡 Tips for ${city}\n`;
  md += `- Start your day early to avoid crowds at popular attractions\n`;
  md += `- Check local opening hours as they may vary by season\n`;
  md += `- Consider purchasing a city pass for discounted entry to multiple sites\n`;
  md += `- Keep some flexibility in your schedule for spontaneous discoveries\n`;
  
  if (preferences) {
    md += `\n*Your preferences (${preferences}) should be factored in when selecting specific venues.*\n`;
  }
  
  return md;
}

router.post('/generate', async (req, res) => {
  try {
    const { city, days, preferences } = req.body;

    if (!city || !days) {
      return res.status(400).json({ error: 'City and Number of days are required.' });
    }

    const numDays = parseInt(days);
    if (isNaN(numDays) || numDays < 1 || numDays > 14) {
      return res.status(400).json({ error: 'Days must be a number between 1 and 14.' });
    }

    const prompt = `
You are an expert travel planner. Create a structured travel itinerary for a trip to ${city}.

Inputs:
- City: ${city}
- Number of days: ${numDays}
- Preferences: ${preferences || 'General popular tourist attractions'}

Please generate a day-wise itinerary that includes:
- A clear heading for each day
- A list of specific places to visit each day
- The best time of day to visit each place (Morning, Afternoon, or Evening) based on typical weather conditions, crowd levels, and lighting for that specific city.

Make the output structured using Markdown. Keep it clear, concise, and easy to read. Use bullet points and bold text where appropriate. Do NOT include any intro/outro fluff text, just return the itinerary starting with Day 1.
`;

    // Try Gemini AI
    try {
      const model = genAI.getGenerativeModel({
        model: "gemini-3-flash-preview",
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1500,
        },
      });

      const result = await model.generateContent(
        `You are a professional travel assistant. You formulate crisp, well-structured travel itineraries.\n\n${prompt}`
      );

      const response = await result.response;
      const itineraryMarkdown = response.text().trim();

      return res.json({ success: true, itinerary: itineraryMarkdown, source: 'ai' });
    } catch (aiError) {
      console.warn('Gemini itinerary failed, using fallback:', aiError.message);
      
      // Fallback: generate a basic itinerary structure
      const fallbackItinerary = generateFallbackItinerary(city, numDays, preferences);
      return res.json({ success: true, itinerary: fallbackItinerary, source: 'fallback' });
    }
  } catch (error) {
    console.error('Itinerary generation error:', error);
    res.status(500).json({ error: 'Failed to generate itinerary. Please try again later.' });
  }
});

module.exports = router;
