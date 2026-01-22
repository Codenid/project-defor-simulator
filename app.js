// Baseline prediction from API
const BASE_HA = 69.9866;

// SHAP group weights (normalized)
const SHAP_WEIGHTS = {
  Mining: 0.00457,
  Infrastructure: 0.03822,
  Agriculture: 0.16314,
  Forest: 0.32371,
  Hydrology: 0.00202,
  Climate: 0.24200,
  Socioeconomic: 0.04344,
  Geography: 0.06980,
  Other: 0.11306
};

const haValue = document.getElementById("ha-value");
const sliders = document.querySelectorAll("input[type=range]");

// Recalcula impacto
function recalc() {
  let delta = 0;

  sliders.forEach(slider => {
    const driver = slider.dataset.driver;
    const pct = Number(slider.value) / 100;
    const weight = SHAP_WEIGHTS[driver] || 0;
    delta += BASE_HA * weight * pct;
  });

  const result = BASE_HA + delta;
  haValue.innerText = result.toFixed(2);
}

// UI feedback
sliders.forEach(slider => {
  const valueLabel = slider.parentElement.querySelector(".value");
  valueLabel.innerText = `${slider.value > 0 ? "+" : ""}${slider.value}%`;

  slider.addEventListener("input", () => {
    valueLabel.innerText = `${slider.value > 0 ? "+" : ""}${slider.value}%`;
    recalc();
  });
});
