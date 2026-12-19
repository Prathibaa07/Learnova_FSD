const DEFAULT_API_BASE = "https://learnova-backend-yx0a.onrender.com/api";

window.APP_CONFIG = {
  API_BASE: (window.__LEARNOVA_API_BASE__ || localStorage.getItem("LEARNOVA_API_BASE") || DEFAULT_API_BASE).replace(/\/$/, "")
};
