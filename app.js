// Config
const API_URL = "http://localhost:8000";
const BASELINE_UBIGEO = "100403"; // Atalaya
const BASELINE_YEAR = 2024;

// Global state
let baselineFeatures = null;
let currentPrediction = 0;
let debounceTimer = null;

// UI Elements
const haValue = document.getElementById("ha-value");
const sliders = document.querySelectorAll("input[type=range]");

// Feature mapping: Slider Name -> API Feature Name
const DRIVER_MAPPING = {
  Mining: "Minería",
  Agriculture: "area_agropec",
  Infrastructure: "Infraestructura",
  Climate: "tmean", // Temperature anomaly
  Socioeconomic: ["Población", "dens_pob"], // Affects both
};

// Initialize
async function init() {
  try {
    // 1. Get Baseline
    const response = await fetch(`${API_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ubigeo: BASELINE_UBIGEO,
        overrides: { YEAR: BASELINE_YEAR },
        mode: "baseline" // Get raw 2024 baseline first
      }),
    });

    if (!response.ok) throw new Error("API Connection Failed");

    const data = await response.json();
    baselineFeatures = data.features; // Raw features before one-hot
    currentPrediction = data.predictions_ha[0];

    // Display initial value
    updateDisplay(currentPrediction);

    // Enable controls
    sliders.forEach(s => s.disabled = false);

    console.log("Baseline loaded:", baselineFeatures);

  } catch (err) {
    console.error(err);
    haValue.innerText = "Error";
    haValue.style.color = "red";
  }
}

// Update Prediction based on sliders
async function updatePrediction() {
  if (!baselineFeatures) return;

  const overrides = { YEAR: BASELINE_YEAR };

  // Calculate overrides based on sliders
  sliders.forEach(slider => {
    const driver = slider.dataset.driver;
    const pct = Number(slider.value) / 100; // e.g., 0.20
    const factor = 1 + pct; // e.g., 1.20

    const featureNames = DRIVER_MAPPING[driver];

    if (Array.isArray(featureNames)) {
      featureNames.forEach(f => {
        const baseVal = baselineFeatures[f] || 0;
        overrides[f] = baseVal * factor;
      });
    } else {
      const baseVal = baselineFeatures[featureNames] || 0;

      // Special case for Climate (Temperature) - additive instead of multiplicative?
      // The model likely uses tmean. Let's assume % increase in anomaly or raw temp?
      // For simplicity, let's treat it as a % increase in the value for now, 
      // though for temp degrees that might be physically slight. 
      // If tmean is ~25C, +10% is +2.5C. That's a huge impact. Reasonable for "Policy Lever".
      overrides[featureNames] = baseVal * factor;
    }
  });

  try {
    const response = await fetch(`${API_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ubigeo: BASELINE_UBIGEO,
        overrides: overrides,
        mode: "baseline" // Use our calculated overrides directly
      }),
    });

    const data = await response.json();
    const newPred = data.predictions_ha[0];
    updateDisplay(newPred);

  } catch (err) {
    console.error("Prediction update failed", err);
  }
}

function updateDisplay(val) {
  // Animate counter slightly? For now just set text.
  haValue.innerText = val.toFixed(2);
}

// UI Feedback & Event Listeners
sliders.forEach(slider => {
  const valueLabel = slider.parentElement.querySelector(".value");

  // Init label
  valueLabel.innerText = `${slider.value > 0 ? "+" : ""}${slider.value}%`;
  slider.disabled = true; // Disabled until baseline loads

  slider.addEventListener("input", () => {
    // 1. Update UI immediately
    valueLabel.innerText = `${slider.value > 0 ? "+" : ""}${slider.value}%`;

    // 2. Debounce API call
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(updatePrediction, 300);
  });
});

// Start
init();

