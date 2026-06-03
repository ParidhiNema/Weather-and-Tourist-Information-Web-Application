// ============================================
// itinerary.js - AI Itinerary Generator logic
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('itineraryForm');
    const generateBtn = document.getElementById('generateBtn');
    const errorMsg = document.getElementById('errorMsg');
    const resultContainer = document.getElementById('resultContainer');
    const renderedItinerary = document.getElementById('renderedItinerary');
    const loadingSkeleton = document.getElementById('loadingSkeleton');

    function showError(msg) {
        errorMsg.textContent = msg;
        errorMsg.classList.add('visible');
    }

    function hideError() {
        errorMsg.classList.remove('visible');
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideError();

        const city = document.getElementById('city').value.trim();
        const days = document.getElementById('days').value;
        const preferences = document.getElementById('preferences').value.trim();

        if (!city) {
            showError("⚠️ Please enter a destination city.");
            return;
        }

        // Set Loading State
        generateBtn.disabled = true;
        generateBtn.innerHTML = `<span>Crafting...</span> ⏳`;
        resultContainer.classList.add('hidden');
        loadingSkeleton.classList.remove('hidden');

        try {
            const response = await fetch('/api/itinerary/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ city, days, preferences })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to generate itinerary');
            }

            // Parse Markdown into HTML securely
            const htmlContent = marked.parse(data.itinerary);
            
            // Render
            renderedItinerary.innerHTML = `<div class="markdown-body">${htmlContent}</div>`;
            
            loadingSkeleton.classList.add('hidden');
            resultContainer.classList.remove('hidden');

        } catch (error) {
            loadingSkeleton.classList.add('hidden');
            showError(`❌ ${error.message}`);
        } finally {
            generateBtn.disabled = false;
            generateBtn.innerHTML = `<span>Generate My Itinerary</span> 🚀`;
        }
    });

    // Load city from URL if passed (e.g. from weather page)
    const params = new URLSearchParams(window.location.search);
    const cityParam = params.get('city');
    if (cityParam) {
        document.getElementById('city').value = cityParam;
    }
});
