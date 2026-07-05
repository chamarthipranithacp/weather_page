/**
 * Weather Dashboard Main Application Controller
 * Manages UI interactions, maps, local storage state, notifications,
 * dynamic greetings, canvas particle systems, and widget rendering.
 */

// UI DOM Cache
const DOM = {
  loader: document.getElementById('loader'),
  app: document.getElementById('app'),
  searchInput: document.getElementById('search-input'),
  searchBtn: document.getElementById('search-btn'),
  suggestionsList: document.getElementById('suggestions-list'),
  currentCity: document.getElementById('current-city'),
  currentDate: document.getElementById('current-date'),
  currentTemp: document.getElementById('current-temp'),
  currentWeatherSvg: document.getElementById('current-weather-svg'),
  currentDescription: document.getElementById('current-description'),
  currentFeels: document.getElementById('current-feels'),
  cardUv: document.getElementById('card-uv'),
  cardPressure: document.getElementById('card-pressure'),
  favoritesGrid: document.getElementById('favorites-grid'),
  recentsList: document.getElementById('recents-list'),
  favoriteToggleBtn: document.getElementById('favorite-toggle-btn'),
  greetingBanner: document.getElementById('greeting-banner'),
  dateTimeBar: document.getElementById('date-time-bar'),
  unitCBtn: document.getElementById('unit-c-btn'),
  unitFBtn: document.getElementById('unit-f-btn'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  themeIconSun: document.getElementById('theme-icon-sun'),
  themeIconMoon: document.getElementById('theme-icon-moon'),
  gpsBtn: document.getElementById('gps-btn'),
  shareBtn: document.getElementById('share-btn'),
  refreshBtn: document.getElementById('refresh-btn'),
  settingsBtn: document.getElementById('settings-btn'),
  alertsBannerContainer: document.getElementById('alerts-banner-container'),
  hourlyScroll: document.getElementById('hourly-scroll'),
  weeklyList: document.getElementById('weekly-list'),
  toastContainer: document.getElementById('toast-container'),
  
  // Highlight Widget fields
  highlightAqi: document.getElementById('highlight-aqi'),
  aqiBarFill: document.getElementById('aqi-bar-fill'),
  aqiLabel: document.getElementById('aqi-label'),
  aqiDesc: document.getElementById('aqi-desc'),
  aqiPm25: document.getElementById('aqi-pm25'),
  aqiPm10: document.getElementById('aqi-pm10'),
  windCompassArrow: document.getElementById('wind-compass-arrow'),
  highlightWindSpeed: document.getElementById('highlight-wind-speed'),
  highlightWindDir: document.getElementById('highlight-wind-dir'),
  highlightWindGust: document.getElementById('highlight-wind-gust'),
  sunArcGlow: document.getElementById('sun-arc-glow'),
  solarIcon: document.getElementById('solar-icon'),
  timeSunrise: document.getElementById('time-sunrise'),
  timeSunset: document.getElementById('time-sunset'),
  timeDaylength: document.getElementById('time-daylength'),
  uvMeterFill: document.getElementById('uv-meter-fill'),
  highlightUv: document.getElementById('highlight-uv'),
  uvRisk: document.getElementById('uv-risk'),
  highlightRainVol: document.getElementById('highlight-rain-vol'),
  precipProbabilityText: document.getElementById('precipitation-probability-text'),
  precipProbabilityFill: document.getElementById('precip-probability-fill'),
  snowfallVolumeText: document.getElementById('snowfall-volume-text'),
  highlightHumidity: document.getElementById('highlight-humidity'),
  humidityProgressFill: document.getElementById('humidity-progress-fill'),
  highlightDewpoint: document.getElementById('highlight-dewpoint'),
  highlightVisibility: document.getElementById('highlight-visibility'),
  visibilityProgressFill: document.getElementById('visibility-progress-fill'),
  highlightCloudcover: document.getElementById('highlight-cloudcover'),
  
  // Settings Modal DOM
  settingsBackdrop: document.getElementById('settings-backdrop'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
  modalCancelBtn: document.getElementById('modal-cancel-btn'),
  modalSaveBtn: document.getElementById('modal-save-btn'),
  providerSelect: document.getElementById('provider-select'),
  weatherApiKeyInput: document.getElementById('weatherapi-key-input'),
  openWeatherKeyInput: document.getElementById('openweather-key-input'),
  weatherApiKeyGroup: document.getElementById('weatherapi-key-group'),
  openWeatherKeyGroup: document.getElementById('openweather-key-group'),

  // Map Controls
  mapLayerRadar: document.getElementById('map-layer-radar'),
  mapLayerWindy: document.getElementById('map-layer-windy'),
  weatherMapContainer: document.getElementById('weather-map'),
  ambientOverlay: document.getElementById('weather-bg-overlay')
};

// Global App State
let parsedFavorites = [];
try {
  const stored = localStorage.getItem('favorites');
  parsedFavorites = stored ? JSON.parse(stored) : [];
  if (!Array.isArray(parsedFavorites)) parsedFavorites = [];
} catch (e) {
  parsedFavorites = [];
}
parsedFavorites = parsedFavorites.filter(fav => fav && typeof fav === 'object' && typeof fav.name === 'string' && fav.lat && fav.lon);

let parsedRecents = [];
try {
  const stored = localStorage.getItem('recent_searches');
  parsedRecents = stored ? JSON.parse(stored) : [];
  if (!Array.isArray(parsedRecents)) parsedRecents = [];
} catch (e) {
  parsedRecents = [];
}
parsedRecents = parsedRecents.filter(recent => recent && typeof recent === 'object' && typeof recent.name === 'string' && recent.lat && recent.lon);

const STATE = {
  tempUnit: localStorage.getItem('temp_unit') || 'C', // 'C' or 'F'
  theme: localStorage.getItem('theme') || 'dark', // 'dark' or 'light'
  favorites: parsedFavorites,
  recentSearches: parsedRecents,
  currentCoords: null, // {lat, lon, name, country}
  weatherData: null,
  activeMapLayer: 'radar', // 'radar' or 'windy'
  mapInstance: null,
  radarLayerInstance: null,
  autoRefreshInterval: null
};

// Animated SVGs for Weather states
const SVG_ICONS = {
  sunny: `
    <svg class="weather-svg-sunny" viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="18" fill="#f59e0b" class="sun-core"/>
      <g stroke="#f59e0b" stroke-width="4" stroke-linecap="round" class="sun-core">
        <line x1="50" y1="12" x2="50" y2="22" />
        <line x1="50" y1="78" x2="50" y2="88" />
        <line x1="12" y1="50" x2="22" y2="50" />
        <line x1="78" y1="50" x2="88" y2="50" />
        <line x1="23.1" y1="23.1" x2="30.2" y2="30.2" />
        <line x1="69.8" y1="69.8" x2="76.9" y2="76.9" />
        <line x1="23.1" y1="76.9" x2="30.2" y2="69.8" />
        <line x1="69.8" y1="30.2" x2="76.9" y2="23.1" />
      </g>
    </svg>`,
  
  'partly-cloudy': `
    <svg class="weather-svg-cloudy" viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <g class="sun-behind">
        <circle cx="38" cy="38" r="14" fill="#f59e0b"/>
      </g>
      <path d="M46 68h20a12 12 0 0 0 4-23.3A15 15 0 0 0 41 38a12 12 0 0 0-12 11.2A10 10 0 0 0 34 68Z" fill="#e2e8f0" opacity="0.85" class="cloud-back"/>
      <path d="M30 76h30a15 15 0 0 0 5-29.2A18 18 0 0 0 45 38a15 15 0 0 0-15 14A12 12 0 0 0 30 76Z" fill="#ffffff" class="cloud-front"/>
    </svg>`,
  
  cloudy: `
    <svg class="weather-svg-cloudy" viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <path d="M26 64h22a13 13 0 0 0 4-25.3A16 16 0 0 0 35 32a13 13 0 0 0-13 12A11 11 0 0 0 26 64Z" fill="#94a3b8" opacity="0.75" class="cloud-back"/>
      <path d="M42 78h32a16 16 0 0 0 5-31.2A20 20 0 0 0 58 36a16 16 0 0 0-16 15A13 13 0 0 0 42 78Z" fill="#cbd5e1" class="cloud-front"/>
    </svg>`,
  
  fog: `
    <svg class="weather-svg-fog" viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <path d="M30 55h40a15 15 0 0 0 5-29.2A18 18 0 0 0 45 18a15 15 0 0 0-15 14A12 12 0 0 0 30 55Z" fill="#cbd5e1" opacity="0.5"/>
      <g stroke="#e2e8f0" stroke-width="4" stroke-linecap="round">
        <line x1="20" y1="62" x2="80" y2="62" />
        <line x1="25" y1="70" x2="75" y2="70" />
        <line x1="35" y1="78" x2="65" y2="78" />
      </g>
    </svg>`,
  
  drizzle: `
    <svg class="weather-svg-rainy" viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <path d="M30 65h35a14 14 0 0 0 5-27.2A16 16 0 0 0 46 26a14 14 0 0 0-14 13A11 11 0 0 0 30 65Z" fill="#94a3b8" class="cloud-body"/>
      <g stroke="#60a5fa" stroke-width="3" stroke-linecap="round" class="rain-drops">
        <line x1="36" y1="74" x2="32" y2="82" />
        <line x1="48" y1="74" x2="44" y2="82" />
        <line x1="60" y1="74" x2="56" y2="82" />
      </g>
    </svg>`,
  
  rain: `
    <svg class="weather-svg-rainy" viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <path d="M30 60h35a14 14 0 0 0 5-27.2A16 16 0 0 0 46 21a14 14 0 0 0-14 13A11 11 0 0 0 30 60Z" fill="#475569" class="cloud-body"/>
      <g stroke="#3b82f6" stroke-width="4" stroke-linecap="round" class="rain-drops">
        <line x1="35" y1="70" x2="30" y2="85" />
        <line x1="47" y1="70" x2="42" y2="85" />
        <line x1="59" y1="70" x2="54" y2="85" />
      </g>
    </svg>`,

  showers: `
    <svg class="weather-svg-rainy" viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <g class="sun-behind">
        <circle cx="34" cy="32" r="12" fill="#f59e0b"/>
      </g>
      <path d="M32 64h32a13 13 0 0 0 5-25.2A15 15 0 0 0 47 26a13 13 0 0 0-13 12A10 10 0 0 0 32 64Z" fill="#64748b" class="cloud-body"/>
      <g stroke="#60a5fa" stroke-width="3.5" stroke-linecap="round" class="rain-drops">
        <line x1="38" y1="72" x2="34" y2="84" />
        <line x1="48" y1="72" x2="44" y2="84" />
        <line x1="58" y1="72" x2="54" y2="84" />
      </g>
    </svg>`,

  snow: `
    <svg class="weather-svg-snowy" viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <path d="M30 62h35a14 14 0 0 0 5-27.2A16 16 0 0 0 46 23a14 14 0 0 0-14 13A11 11 0 0 0 30 62Z" fill="#cbd5e1" class="cloud-body"/>
      <!-- Small snowflakes -->
      <g fill="#93c5fd">
        <circle cx="35" cy="74" r="3.5" class="snowflake"/>
        <circle cx="48" cy="78" r="3.5" class="snowflake"/>
        <circle cx="61" cy="73" r="3.5" class="snowflake"/>
      </g>
    </svg>`,

  thunderstorm: `
    <svg class="weather-svg-stormy" viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <path d="M30 58h35a14 14 0 0 0 5-27.2A16 16 0 0 0 46 19a14 14 0 0 0-14 13A11 11 0 0 0 30 58Z" fill="#1e293b" class="cloud-body"/>
      <path d="M48 56 L40 70 h8 L44 84 L56 68 h-8 Z" fill="#eab308" class="lightning-bolt"/>
    </svg>`
};

/* ==========================================================================
   Ambient Particle System (Canvas FX Overlay)
   ========================================================================== */

class AmbientParticleSystem {
  constructor() {
    this.canvas = DOM.ambientCanvas;
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.mode = 'night'; // sunny, cloudy, rainy, snowy, night, fog
    this.animationId = null;
    this.resizeListener = this.resize.bind(this);
    
    window.addEventListener('resize', this.resizeListener);
    this.resize();
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  setMode(weatherBgClass) {
    this.mode = weatherBgClass;
    this.particles = [];
    
    let particleCount = 40;
    if (this.mode === 'rainy' || this.mode === 'stormy') particleCount = 120;
    else if (this.mode === 'snowy') particleCount = 80;
    else if (this.mode === 'fog') particleCount = 30;

    for (let i = 0; i < particleCount; i++) {
      this.particles.push(this.createParticle(true));
    }

    if (this.animationId) cancelAnimationFrame(this.animationId);
    this.animate();
  }

  createParticle(randomY = false) {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const y = randomY ? Math.random() * h : -10;

    switch (this.mode) {
      case 'sunny':
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 4 + 1,
          vx: (Math.random() - 0.5) * 0.2,
          vy: -Math.random() * 0.3 - 0.1,
          alpha: Math.random() * 0.5 + 0.1,
          color: '251, 191, 36' // Golden glow
        };
      case 'rainy':
      case 'stormy':
        return {
          x: Math.random() * w,
          y: y,
          length: Math.random() * 15 + 10,
          speed: Math.random() * 12 + 15,
          opacity: Math.random() * 0.2 + 0.1
        };
      case 'snowy':
        return {
          x: Math.random() * w,
          y: y,
          r: Math.random() * 3 + 1.5,
          speed: Math.random() * 1.5 + 0.8,
          drift: (Math.random() - 0.5) * 0.5,
          opacity: Math.random() * 0.6 + 0.2
        };
      case 'fog':
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 50 + 30,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.1,
          opacity: Math.random() * 0.08 + 0.02
        };
      case 'night':
      default:
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 1.5 + 0.5,
          twinkleSpeed: Math.random() * 0.03 + 0.005,
          twinklePhase: Math.random() * Math.PI * 2,
          opacity: Math.random() * 0.7 + 0.3
        };
    }
  }

  animate() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const w = this.canvas.width;
    const h = this.canvas.height;

    this.particles.forEach((p, idx) => {
      if (this.mode === 'night') {
        p.twinklePhase += p.twinkleSpeed;
        const currentOpacity = p.opacity * (Math.sin(p.twinklePhase) * 0.3 + 0.7);
        this.ctx.fillStyle = `rgba(255, 255, 255, ${currentOpacity})`;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        this.ctx.fill();
      } 
      else if (this.mode === 'sunny') {
        p.y += p.vy;
        p.x += p.vx;
        if (p.y < 0) p.y = h + 10;
        this.ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        this.ctx.fill();
      }
      else if (this.mode === 'rainy' || this.mode === 'stormy') {
        p.y += p.speed;
        p.x -= p.speed * 0.15; // angled fall
        if (p.y > h) {
          this.particles[idx] = this.createParticle(false);
        } else {
          this.ctx.strokeStyle = `rgba(156, 163, 175, ${p.opacity})`;
          this.ctx.lineWidth = 1.5;
          this.ctx.beginPath();
          this.ctx.moveTo(p.x, p.y);
          this.ctx.lineTo(p.x - p.length * 0.15, p.y + p.length);
          this.ctx.stroke();
        }
      }
      else if (this.mode === 'snowy') {
        p.y += p.speed;
        p.x += p.drift;
        if (p.y > h) {
          this.particles[idx] = this.createParticle(false);
        } else {
          this.ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
          this.ctx.beginPath();
          this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }
      else if (this.mode === 'fog') {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -p.r) p.x = w + p.r;
        if (p.x > w + p.r) p.x = -p.r;
        
        const fogGlow = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        fogGlow.addColorStop(0, `rgba(203, 213, 225, ${p.opacity})`);
        fogGlow.addColorStop(0.8, `rgba(203, 213, 225, ${p.opacity * 0.2})`);
        fogGlow.addColorStop(1, 'rgba(203, 213, 225, 0)');
        
        this.ctx.fillStyle = fogGlow;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        this.ctx.fill();
      }
    });

    this.animationId = requestAnimationFrame(this.animate.bind(this));
  }

  destroy() {
    window.removeEventListener('resize', this.resizeListener);
    if (this.animationId) cancelAnimationFrame(this.animationId);
  }
}

let ambientSystem;

// Initialize particle system
function initAmbientFX() {
  DOM.ambientCanvas = document.getElementById('ambient-canvas');
  ambientSystem = new AmbientParticleSystem();
  ambientSystem.setMode(STATE.theme === 'dark' ? 'night' : 'sunny');
}

/* ==========================================================================
   Toast Notification System
   ========================================================================== */

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let iconSvg = '';
  if (type === 'success') {
    iconSvg = `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;
  } else if (type === 'error') {
    iconSvg = `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
  } else {
    iconSvg = `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
  }

  toast.innerHTML = `
    ${iconSvg}
    <span>${message}</span>
  `;
  
  DOM.toastContainer.appendChild(toast);
  
  // Slide out and remove
  setTimeout(() => {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => {
      toast.remove();
    });
  }, 3500);
}

/* ==========================================================================
   Theme & Unit Switchers
   ========================================================================== */

function setTheme(theme) {
  STATE.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
  
  if (theme === 'dark') {
    DOM.themeIconSun.style.display = 'none';
    DOM.themeIconMoon.style.display = 'block';
    if (STATE.weatherData) {
      updateBackground(STATE.weatherData.current.bg);
    } else {
      ambientSystem.setMode('night');
    }
  } else {
    DOM.themeIconSun.style.display = 'block';
    DOM.themeIconMoon.style.display = 'none';
    if (STATE.weatherData) {
      updateBackground(STATE.weatherData.current.bg);
    } else {
      ambientSystem.setMode('sunny');
    }
  }
}

function setTempUnit(unit) {
  STATE.tempUnit = unit;
  localStorage.setItem('temp_unit', unit);
  
  if (unit === 'C') {
    DOM.unitCBtn.classList.add('active');
    DOM.unitFBtn.classList.remove('active');
  } else {
    DOM.unitCBtn.classList.remove('active');
    DOM.unitFBtn.classList.add('active');
  }
  
  // Re-render display fields
  if (STATE.weatherData) {
    renderCurrentWeather(STATE.weatherData);
    renderHourlyForecast(STATE.weatherData);
    renderWeeklyForecast(STATE.weatherData);
    renderWeatherHighlights(STATE.weatherData);
  }
}

function convertTemp(celsius) {
  if (STATE.tempUnit === 'F') {
    return Math.round((celsius * 9/5) + 32);
  }
  return Math.round(celsius);
}

function updateBackground(bgClass) {
  // Clear all background classes
  DOM.ambientOverlay.className = 'weather-bg-overlay';
  
  let targetClass = bgClass;
  // Fallback if light theme and night/stormy layout
  if (STATE.theme === 'light') {
    if (bgClass === 'night') targetClass = 'sunny'; // map night to sunny
    if (bgClass === 'stormy' || bgClass === 'rainy') targetClass = 'fog'; // soften storms
  }
  
  DOM.ambientOverlay.classList.add(targetClass);
  ambientSystem.setMode(targetClass);
}

/* ==========================================================================
   Dynamic Greeting & Time Update
   ========================================================================== */

function updateGreetingAndTime() {
  const now = new Date();
  const hrs = now.getHours();
  let greeting = 'Good Morning ☀️';
  
  if (hrs >= 12 && hrs < 17) {
    greeting = 'Good Afternoon 🌤';
  } else if (hrs >= 17 && hrs < 21) {
    greeting = 'Good Evening 🌇';
  } else if (hrs >= 21 || hrs < 5) {
    greeting = 'Good Night 🌙';
  }
  
  DOM.greetingBanner.textContent = greeting;
  
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' });
  DOM.dateTimeBar.textContent = `${dateStr} | ${timeStr}`;
}

/* ==========================================================================
   Favorite Cities Logic
   ========================================================================== */

function renderFavorites() {
  DOM.favoritesGrid.innerHTML = '';
  
  if (STATE.favorites.length === 0) {
    DOM.favoritesGrid.innerHTML = `<span class="aqi-desc-text" style="padding: 10px 0;">No favorite cities saved.</span>`;
    return;
  }
  
  STATE.favorites.forEach((fav, idx) => {
    const card = document.createElement('div');
    card.className = 'fav-city-card';
    card.style.animation = 'fadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) both';
    card.style.animationDelay = `${idx * 0.04}s`;
    
    // Attempt to load weather from cache to show temp on favorite card if needed, or fetch dynamically later
    card.innerHTML = `
      <div class="city-info-mini">
        <span class="city-name-mini">${fav.name}</span>
        <span class="country-lbl">${fav.state ? fav.state + ', ' : ''}${fav.country}</span>
      </div>
      <div class="weather-info-mini">
        <button class="btn-remove-fav" data-city="${fav.name}" aria-label="Remove favorite">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>
    `;
    
    card.addEventListener('click', (e) => {
      if (e.target.closest('.btn-remove-fav')) return; // ignore delete click
      fetchAndRender(fav.lat, fav.lon, fav.name);
    });
    
    card.querySelector('.btn-remove-fav').addEventListener('click', (e) => {
      e.stopPropagation();
      removeFavorite(fav.name);
    });
    
    DOM.favoritesGrid.appendChild(card);
  });
}

function addFavorite(cityObj) {
  if (!cityObj || !cityObj.name) return;
  if (STATE.favorites.some(fav => (fav?.name || '').toLowerCase() === (cityObj.name || '').toLowerCase())) {
    showToast(`${cityObj.name} is already in Favorites!`, 'info');
    return;
  }
  
  STATE.favorites.push(cityObj);
  localStorage.setItem('favorites', JSON.stringify(STATE.favorites));
  renderFavorites();
  updateFavoriteToggleState();
  showToast(`✔ Added ${cityObj.name} to Favorites`, 'success');
}

function removeFavorite(cityName) {
  if (!cityName) return;
  STATE.favorites = STATE.favorites.filter(fav => (fav?.name || '').toLowerCase() !== (cityName || '').toLowerCase());
  localStorage.setItem('favorites', JSON.stringify(STATE.favorites));
  renderFavorites();
  updateFavoriteToggleState();
  showToast(`Removed ${cityName} from Favorites`, 'info');
}

function updateFavoriteToggleState() {
  if (STATE.currentCoords && STATE.currentCoords.name && STATE.favorites.some(fav => (fav?.name || '').toLowerCase() === (STATE.currentCoords.name || '').toLowerCase())) {
    DOM.favoriteToggleBtn.classList.add('active');
  } else {
    DOM.favoriteToggleBtn.classList.remove('active');
  }
}

/* ==========================================================================
   Recent Searches Logic
   ========================================================================== */

function renderRecents() {
  DOM.recentsList.innerHTML = '';
  
  if (STATE.recentSearches.length === 0) {
    DOM.recentsList.innerHTML = `<span class="aqi-desc-text" style="padding: 10px 0;">No recent searches.</span>`;
    return;
  }
  
  STATE.recentSearches.forEach((recent, idx) => {
    const item = document.createElement('div');
    item.className = 'recent-city-item';
    item.style.animation = 'fadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) both';
    item.style.animationDelay = `${idx * 0.04}s`;
    item.innerHTML = `
      <div class="city-info-mini">
        <span class="city-name-mini">${recent.name}</span>
        <span class="country-lbl">${recent.country}</span>
      </div>
      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
    `;
    
    item.addEventListener('click', () => {
      fetchAndRender(recent.lat, recent.lon, recent.name);
    });
    
    DOM.recentsList.appendChild(item);
  });
}

function addRecentSearch(cityObj) {
  // Remove duplicate if exists
  STATE.recentSearches = STATE.recentSearches.filter(
    item => item.name.toLowerCase() !== cityObj.name.toLowerCase()
  );
  
  // Add to front
  STATE.recentSearches.unshift(cityObj);
  
  // Keep last 10
  if (STATE.recentSearches.length > 10) {
    STATE.recentSearches.pop();
  }
  
  localStorage.setItem('recent_searches', JSON.stringify(STATE.recentSearches));
  localStorage.setItem('last_searched_city', JSON.stringify(cityObj));
  renderRecents();
}

/* ==========================================================================
   Search & Autocomplete suggestions
   ========================================================================== */

let debounceTimer;

async function handleSearchInput(e) {
  const query = e.target.value.trim();
  
  if (query.length < 2) {
    DOM.suggestionsList.classList.remove('active');
    DOM.suggestionsList.innerHTML = '';
    return;
  }
  
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(async () => {
    DOM.suggestionsList.innerHTML = `<li class="suggestion-loading">Searching cities...</li>`;
    DOM.suggestionsList.classList.add('active');
    
    try {
      const results = await window.weatherService.searchCities(query);
      
      DOM.suggestionsList.innerHTML = '';
      if (results.length === 0) {
        DOM.suggestionsList.innerHTML = `<li class="suggestion-loading">No cities found.</li>`;
        return;
      }
      
      results.forEach((city) => {
        const li = document.createElement('li');
        li.className = 'suggestion-item';
        li.innerHTML = `
          <span class="suggestion-main">${city.name}</span>
          <span class="suggestion-sub">${city.state ? city.state + ', ' : ''}${city.country}</span>
        `;
        
        li.addEventListener('click', () => {
          DOM.searchInput.value = '';
          DOM.suggestionsList.classList.remove('active');
          fetchAndRender(city.lat, city.lon, city.name);
        });
        
        DOM.suggestionsList.appendChild(li);
      });
    } catch (err) {
      DOM.suggestionsList.innerHTML = `<li class="suggestion-loading" style="color: var(--color-danger)">Search failed. Try again.</li>`;
    }
  }, 350); // 350ms debounce
}

/* ==========================================================================
   Dynamic UI Renderers
   ========================================================================== */

function renderCurrentWeather(data) {
  const cur = data.current;
  DOM.currentCity.textContent = data.city;
  DOM.currentTemp.textContent = convertTemp(cur.temp);
  DOM.currentDescription.textContent = cur.description;
  DOM.currentFeels.textContent = convertTemp(cur.feelsLike);
  
  // Set date
  const now = new Date();
  DOM.currentDate.textContent = now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' });
  
  // Inject SVG
  DOM.currentWeatherSvg.innerHTML = SVG_ICONS[cur.icon] || SVG_ICONS['partly-cloudy'];
  
  // Sidebar card stats
  DOM.cardUv.textContent = cur.uvIndex.toFixed(0);
  DOM.cardPressure.textContent = `${Math.round(cur.pressure)} hPa`;
  
  // Update theme backgrounds
  updateBackground(cur.bg);
}

function renderHourlyForecast(data) {
  DOM.hourlyScroll.innerHTML = '';
  
  data.hourly.forEach((hour, idx) => {
    const card = document.createElement('div');
    card.className = 'hourly-card glass-card';
    card.style.animation = 'fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both';
    card.style.animationDelay = `${idx * 0.03}s`;
    
    const iconHtml = SVG_ICONS[hour.icon] || SVG_ICONS['partly-cloudy'];
    
    card.innerHTML = `
      <span class="hourly-time">${hour.time}</span>
      <div style="width: 40px; height: 40px; display: flex; align-items: center; justify-content: center;">
        ${iconHtml}
      </div>
      <span class="hourly-temp">${convertTemp(hour.temp)}°</span>
      <div class="hourly-precip">
        <svg class="hourly-precip-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22a7 7 0 0 0 5-12.191V5.5a2.5 2.5 0 0 0-5 0v1.958A4.982 4.982 0 0 0 10 12v3a3 3 0 0 0 2 7Z"/></svg>
        <span>${hour.rainProb}%</span>
      </div>
      <span class="hourly-wind">${Math.round(hour.windSpeed)} km/h</span>
    `;
    DOM.hourlyScroll.appendChild(card);
  });
}

function renderWeeklyForecast(data) {
  DOM.weeklyList.innerHTML = '';
  
  data.daily.forEach((day, idx) => {
    const row = document.createElement('div');
    row.className = 'weekly-row';
    row.style.animation = 'fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both';
    row.style.animationDelay = `${idx * 0.05}s`;
    
    const iconHtml = SVG_ICONS[day.icon] || SVG_ICONS['partly-cloudy'];
    
    row.innerHTML = `
      <span class="weekly-day">${day.dayName}</span>
      <div class="weekly-icon-desc">
        <div class="weekly-icon">${iconHtml}</div>
        <span class="weekly-desc-label">${day.description}</span>
      </div>
      <div class="weekly-temp-range">
        <span class="temp-min-lbl">${convertTemp(day.minTemp)}°</span>
        <span class="temp-max-lbl">${convertTemp(day.maxTemp)}°</span>
      </div>
    `;
    DOM.weeklyList.appendChild(row);
  });
}

function renderWeatherHighlights(data) {
  const cur = data.current;
  
  // 1. AQI
  DOM.highlightAqi.textContent = cur.aqi;
  DOM.aqiBarFill.style.width = `${Math.min(100, (cur.aqi / 300) * 100)}%`;
  DOM.aqiBarFill.style.backgroundColor = cur.aqiColor;
  DOM.aqiLabel.textContent = cur.aqiLabel;
  DOM.aqiLabel.style.color = cur.aqiColor;
  DOM.aqiDesc.textContent = cur.aqiDesc;
  DOM.aqiPm25.textContent = cur.pm2_5;
  DOM.aqiPm10.textContent = cur.pm10;
  
  // 2. Wind details & Compass rotation
  DOM.highlightWindSpeed.textContent = `${Math.round(cur.windSpeed)} km/h`;
  DOM.highlightWindGust.textContent = `${Math.round(cur.windGust)} km/h`;
  
  // Calculate cardinal direction
  const degrees = cur.windDir;
  let cardinal = 'N';
  if (degrees > 22.5 && degrees <= 67.5) cardinal = 'NE';
  else if (degrees > 67.5 && degrees <= 112.5) cardinal = 'E';
  else if (degrees > 112.5 && degrees <= 157.5) cardinal = 'SE';
  else if (degrees > 157.5 && degrees <= 202.5) cardinal = 'S';
  else if (degrees > 202.5 && degrees <= 247.5) cardinal = 'SW';
  else if (degrees > 247.5 && degrees <= 292.5) cardinal = 'W';
  else if (degrees > 292.5 && degrees <= 337.5) cardinal = 'NW';
  DOM.highlightWindDir.textContent = `${cardinal} (${degrees}°)`;
  
  // Rotate compass arrow
  DOM.windCompassArrow.style.transform = `rotate(${degrees}deg)`;
  
  // 3. Sunrise & Sunset Solar Arc calculation
  DOM.timeSunrise.textContent = cur.sunrise;
  DOM.timeSunset.textContent = cur.sunset;
  DOM.timeDaylength.textContent = cur.dayLength;
  
  // Solar position calculation
  try {
    const now = new Date();
    const curMin = now.getHours() * 60 + now.getMinutes();
    
    const [srH, srM] = cur.sunrise.split(':').map(Number);
    const [ssH, ssM] = cur.sunset.split(':').map(Number);
    const srMin = srH * 60 + srM;
    const ssMin = ssH * 60 + ssM;
    
    if (curMin >= srMin && curMin <= ssMin) {
      const progress = (curMin - srMin) / (ssMin - srMin);
      
      // Calculate coordinates on parabola: x from 5 to 95, y peaked in middle
      const cx = 5 + 90 * progress;
      const cy = 45 - 40 * Math.sin(progress * Math.PI);
      
      DOM.solarIcon.setAttribute('cx', cx.toString());
      DOM.solarIcon.setAttribute('cy', cy.toString());
      
      // Draw progress arc dashoffset
      const pathLength = 160; // approximate length of parabolic stroke
      DOM.sunArcGlow.setAttribute('stroke-dashoffset', (pathLength - pathLength * progress).toString());
    } else {
      // Night: Put sun at horizon
      DOM.solarIcon.setAttribute('cx', '5');
      DOM.solarIcon.setAttribute('cy', '45');
      DOM.sunArcGlow.setAttribute('stroke-dashoffset', '160');
    }
  } catch (err) {
    console.error("Solar arc calculation error", err);
  }
  
  // 4. UV Index
  DOM.highlightUv.textContent = cur.uvIndex.toFixed(1);
  let uvPercentage = (cur.uvIndex / 12);
  // semi circle rotation maps 0-12 range to -45deg to 135deg rotation (180deg range)
  let uvRotation = -45 + uvPercentage * 180;
  DOM.uvMeterFill.style.transform = `rotate(${uvRotation}deg)`;
  
  let riskText = 'Low';
  if (cur.uvIndex >= 3 && cur.uvIndex < 6) riskText = 'Moderate';
  else if (cur.uvIndex >= 6 && cur.uvIndex < 8) riskText = 'High';
  else if (cur.uvIndex >= 8 && cur.uvIndex < 11) riskText = 'Very High';
  else if (cur.uvIndex >= 11) riskText = 'Extreme';
  DOM.uvRisk.textContent = riskText;
  
  // 5. Rain/Precipitation
  DOM.highlightRainVol.textContent = `${cur.rainVolume.toFixed(1)} mm`;
  DOM.precipProbabilityText.textContent = `Rain probability: ${data.hourly[0]?.rainProb || 0}%`;
  DOM.precipProbabilityFill.style.width = `${data.hourly[0]?.rainProb || 0}%`;
  DOM.snowfallVolumeText.textContent = cur.snowVolume > 0 ? `Snowfall volume: ${cur.snowVolume} mm` : 'No Snowfall recorded';
  
  // 6. Humidity
  DOM.highlightHumidity.textContent = `${cur.humidity}%`;
  DOM.humidityProgressFill.style.width = `${cur.humidity}%`;
  DOM.highlightDewpoint.textContent = `Dew point: ${convertTemp(cur.dewPoint)}°`;
  
  // 7. Visibility & Clouds
  DOM.highlightVisibility.textContent = `${cur.visibility.toFixed(1)} km`;
  // visibility standard max is 10km, normalize progress bar width
  DOM.visibilityProgressFill.style.width = `${Math.min(100, (cur.visibility / 10) * 100)}%`;
  DOM.highlightCloudcover.textContent = `Cloud cover: ${cur.cloudCover}%`;
}

function renderAlerts(data) {
  DOM.alertsBannerContainer.innerHTML = '';
  
  if (!data.alerts || data.alerts.length === 0) {
    DOM.alertsBannerContainer.style.display = 'none';
    return;
  }
  
  DOM.alertsBannerContainer.style.display = 'block';
  
  data.alerts.forEach((alert) => {
    const banner = document.createElement('div');
    banner.className = 'alert-banner';
    banner.innerHTML = `
      <svg class="alert-icon" xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      <div class="alert-content">
        <span class="alert-title">${alert.event}</span>
        <span class="alert-msg">${alert.description}</span>
        <div class="alert-meta">
          <span>Source: <strong>${alert.sender}</strong></span>
          <span>Ends: <strong>${alert.ends}</strong></span>
        </div>
      </div>
    `;
    DOM.alertsBannerContainer.appendChild(banner);
  });
}

/* ==========================================================================
   Leaflet and Windy Map Management
   ========================================================================== */

async function updateMap(lat, lon) {
  // If map is set to Windy Embed iframe mode
  if (STATE.activeMapLayer === 'windy') {
    renderWindyEmbed(lat, lon);
    return;
  }
  
  // Leaflet map setup
  DOM.weatherMapContainer.innerHTML = ''; // Clear container
  const mapDiv = document.createElement('div');
  mapDiv.id = 'map-instance-element';
  mapDiv.style.width = '100%';
  mapDiv.style.height = '100%';
  DOM.weatherMapContainer.appendChild(mapDiv);
  
  try {
    const map = L.map('map-instance-element', {
      center: [lat, lon],
      zoom: 9,
      zoomControl: true,
      attributionControl: false
    });
    
    // Add base openstreetmap layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
    
    // Overlay city marker
    L.marker([lat, lon]).addTo(map);
    
    STATE.mapInstance = map;
    
    // Add real-time radar layer from RainViewer (free API)
    try {
      const rvRes = await fetch('https://api.rainviewer.com/public/weather-maps.json');
      if (rvRes.ok) {
        const rvData = await rvRes.json();
        const timestamps = rvData.radar?.past || [];
        if (timestamps.length > 0) {
          const latestTime = timestamps[timestamps.length - 1].time;
          
          const radarTileUrl = `https://tilecache.rainviewer.com/v2/radar/${latestTime}/256/{z}/{x}/{y}/2/1_1.png`;
          const radarLayer = L.tileLayer(radarTileUrl, {
            opacity: 0.65,
            zIndex: 100
          });
          radarLayer.addTo(map);
          STATE.radarLayerInstance = radarLayer;
        }
      }
    } catch (err) {
      console.warn("Failed fetching RainViewer radar layers", err);
    }
  } catch (err) {
    console.error("Leaflet map initialization failed", err);
  }
}

function renderWindyEmbed(lat, lon) {
  DOM.weatherMapContainer.innerHTML = '';
  const iframe = document.createElement('iframe');
  iframe.src = `https://embed.windy.com/embed2.html?lat=${lat}&lon=${lon}&zoom=6&level=surface&overlay=wind&menu=&message=&marker=true&calendar=now&pressure=&type=map&location=coordinates&detail=&metricWind=default&metricTemp=default`;
  iframe.style.width = '100%';
  iframe.style.height = '100%';
  iframe.style.border = 'none';
  iframe.style.borderRadius = '24px';
  DOM.weatherMapContainer.appendChild(iframe);
}

function handleMapLayerChange(layer) {
  STATE.activeMapLayer = layer;
  if (layer === 'radar') {
    DOM.mapLayerRadar.classList.add('active');
    DOM.mapLayerWindy.classList.remove('active');
  } else {
    DOM.mapLayerRadar.classList.remove('active');
    DOM.mapLayerWindy.classList.add('active');
  }
  
  if (STATE.currentCoords) {
    updateMap(STATE.currentCoords.lat, STATE.currentCoords.lon);
  }
}

/* ==========================================================================
   Share Summary Generation
   ========================================================================== */

function shareWeatherSummary() {
  if (!STATE.weatherData) return;
  const data = STATE.weatherData;
  const cur = data.current;
  
  const greeting = DOM.greetingBanner.textContent.split(' ')[0] + ' ' + DOM.greetingBanner.textContent.split(' ')[1];
  const summary = `📍 ${data.city}, ${data.country || ''}
${cur.description}
🌡 Temp: ${convertTemp(cur.temp)}°${STATE.tempUnit} (Feels like: ${convertTemp(cur.feelsLike)}°${STATE.tempUnit})
💧 Humidity: ${cur.humidity}%
💨 Wind: ${Math.round(cur.windSpeed)} km/h
🌍 AetherWeather Dashboard Summary`;

  navigator.clipboard.writeText(summary)
    .then(() => {
      showToast('✔ Weather summary copied to clipboard!', 'success');
    })
    .catch((err) => {
      showToast('❌ Copy summary failed.', 'error');
    });
}

/* ==========================================================================
   Core Fetch Controller
   ========================================================================== */

async function fetchAndRender(lat, lon, cityName = '') {
  // Show Loading Screen
  DOM.loader.classList.remove('hide');
  
  try {
    const data = await window.weatherService.fetchWeather(lat, lon, cityName);
    STATE.weatherData = data;
    
    // Save to state coords
    STATE.currentCoords = {
      name: data.city,
      country: data.country,
      lat: data.lat,
      lon: data.lon,
      state: ''
    };
    
    // Update Layout
    renderCurrentWeather(data);
    renderHourlyForecast(data);
    renderWeeklyForecast(data);
    renderWeatherHighlights(data);
    renderAlerts(data);
    
    // Update map
    await updateMap(data.lat, data.lon);
    
    // History & Favorites state sync
    addRecentSearch(STATE.currentCoords);
    updateFavoriteToggleState();
    
    showToast(`✔ Weather for ${data.city} updated!`, 'success');
  } catch (err) {
    console.error("Dashboard update failed", err);
    showToast("❌ Unable to fetch weather data. Check your API key or network connection.", "error");
  } finally {
    // Hide Loader
    DOM.loader.classList.add('hide');
  }
}

/* ==========================================================================
   Geolocation API
   ========================================================================== */

function handleGeolocation() {
  if (!navigator.geolocation) {
    showToast("❌ Geolocation is not supported by your browser", "error");
    return;
  }
  
  showToast("Detecting your location...", "info");
  
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      fetchAndRender(lat, lon);
    },
    (error) => {
      console.warn("Geolocation permission error", error);
      let errorMsg = "Location access denied.";
      if (error.code === error.TIMEOUT) errorMsg = "Location request timed out.";
      else if (error.code === error.POSITION_UNAVAILABLE) errorMsg = "Location coordinates unavailable.";
      
      showToast(`❌ ${errorMsg} loading fallback...`, "error");
      
      // Load fallback city (Hyderabad)
      fetchAndRender(window.DEFAULT_COORDS.lat, window.DEFAULT_COORDS.lon, window.DEFAULT_COORDS.name);
    },
    { timeout: 8000 }
  );
}

/* ==========================================================================
   Settings Modal Handlers
   ========================================================================== */

function openSettings() {
  DOM.providerSelect.value = window.weatherService.provider;
  DOM.weatherApiKeyInput.value = window.weatherService.weatherApiKey;
  DOM.openWeatherKeyInput.value = window.weatherService.openWeatherKey;
  
  handleProviderSelectChange();
  DOM.settingsBackdrop.classList.add('active');
}

function closeSettings() {
  DOM.settingsBackdrop.classList.remove('active');
}

function handleProviderSelectChange() {
  const provider = DOM.providerSelect.value;
  if (provider === 'weather_api') {
    DOM.weatherApiKeyGroup.style.display = 'block';
    DOM.openWeatherKeyGroup.style.display = 'none';
  } else if (provider === 'open_weather') {
    DOM.weatherApiKeyGroup.style.display = 'none';
    DOM.openWeatherKeyGroup.style.display = 'block';
  } else {
    DOM.weatherApiKeyGroup.style.display = 'none';
    DOM.openWeatherKeyGroup.style.display = 'none';
  }
}

function saveSettings() {
  const provider = DOM.providerSelect.value;
  const weatherKey = DOM.weatherApiKeyInput.value.trim();
  const openWeatherKey = DOM.openWeatherKeyInput.value.trim();
  
  window.weatherService.setProvider(provider, {
    weatherApiKey: weatherKey,
    openWeatherKey: openWeatherKey
  });
  
  closeSettings();
  showToast("✔ API Provider preferences saved", "success");
  
  // Reload current weather with new provider
  if (STATE.currentCoords) {
    fetchAndRender(STATE.currentCoords.lat, STATE.currentCoords.lon, STATE.currentCoords.name);
  }
}

/* ==========================================================================
   Auto-Refresh Mechanism
   ========================================================================== */

function initAutoRefresh() {
  if (STATE.autoRefreshInterval) clearInterval(STATE.autoRefreshInterval);
  
  // Refresh every 10 minutes (600,000 milliseconds)
  STATE.autoRefreshInterval = setInterval(() => {
    if (STATE.currentCoords) {
      console.log("Auto-refreshing weather data...");
      fetchAndRender(STATE.currentCoords.lat, STATE.currentCoords.lon, STATE.currentCoords.name);
    }
  }, 600000);
}

/* ==========================================================================
   Initialization and Event Listeners
   ========================================================================== */

function bindEventListeners() {
  // Search
  DOM.searchInput.addEventListener('input', handleSearchInput);
  DOM.searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      const val = DOM.searchInput.value.trim();
      if (val.length >= 2) {
        DOM.suggestionsList.classList.remove('active');
        // Geocode directly or fetch suggestions first
        window.weatherService.searchCities(val)
          .then(results => {
            if (results.length > 0) {
              const bestMatch = results[0];
              DOM.searchInput.value = '';
              fetchAndRender(bestMatch.lat, bestMatch.lon, bestMatch.name);
            } else {
              showToast("❌ City not found", "error");
            }
          })
          .catch(() => {
            showToast("❌ Search failed", "error");
          });
      }
    }
  });
  
  DOM.searchBtn.addEventListener('click', () => {
    const val = DOM.searchInput.value.trim();
    if (val.length >= 2) {
      DOM.searchInput.value = '';
      DOM.suggestionsList.classList.remove('active');
      window.weatherService.searchCities(val)
        .then(results => {
          if (results.length > 0) {
            fetchAndRender(results[0].lat, results[0].lon, results[0].name);
          } else {
            showToast("❌ City not found", "error");
          }
        });
    }
  });

  // Hide search suggestions on click outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrapper')) {
      DOM.suggestionsList.classList.remove('active');
    }
  });

  // Favorite toggle
  DOM.favoriteToggleBtn.addEventListener('click', () => {
    if (!STATE.currentCoords || !STATE.currentCoords.name) return;
    const isFav = STATE.favorites.some(fav => (fav?.name || '').toLowerCase() === (STATE.currentCoords.name || '').toLowerCase());
    if (isFav) {
      removeFavorite(STATE.currentCoords.name);
    } else {
      addFavorite(STATE.currentCoords);
    }
  });

  // Unit switchers
  DOM.unitCBtn.addEventListener('click', () => setTempUnit('C'));
  DOM.unitFBtn.addEventListener('click', () => setTempUnit('F'));

  // Theme switcher
  DOM.themeToggleBtn.addEventListener('click', () => {
    const newTheme = STATE.theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
  });

  // GPS
  DOM.gpsBtn.addEventListener('click', handleGeolocation);

  // Share
  DOM.shareBtn.addEventListener('click', shareWeatherSummary);

  // Refresh
  DOM.refreshBtn.addEventListener('click', () => {
    if (STATE.currentCoords) {
      fetchAndRender(STATE.currentCoords.lat, STATE.currentCoords.lon, STATE.currentCoords.name);
    }
  });

  // Settings
  DOM.settingsBtn.addEventListener('click', openSettings);
  DOM.modalCloseBtn.addEventListener('click', closeSettings);
  DOM.modalCancelBtn.addEventListener('click', closeSettings);
  DOM.modalSaveBtn.addEventListener('click', saveSettings);
  DOM.providerSelect.addEventListener('change', handleProviderSelectChange);
  
  // Map overlays
  DOM.mapLayerRadar.addEventListener('click', () => handleMapLayerChange('radar'));
  DOM.mapLayerWindy.addEventListener('click', () => handleMapLayerChange('windy'));
}

// Entry Point
window.addEventListener('DOMContentLoaded', () => {
  initAmbientFX();
  bindEventListeners();
  initCardTilt();
  
  // Set defaults
  setTheme(STATE.theme);
  setTempUnit(STATE.tempUnit);
  renderFavorites();
  renderRecents();
  
  // Clock update
  updateGreetingAndTime();
  setInterval(updateGreetingAndTime, 1000);
  
  // Auto-refresh init
  initAutoRefresh();

  // Load last searched city or request Geolocation initially
  const lastSearched = localStorage.getItem('last_searched_city');
  if (lastSearched) {
    const cachedCoords = JSON.parse(lastSearched);
    fetchAndRender(cachedCoords.lat, cachedCoords.lon, cachedCoords.name);
  } else {
    // Attempt GPS
    handleGeolocation();
  }
});

/* ==========================================================================
   Custom 3D Tilt Parallax Effect for Glass Cards
   ========================================================================== */
function initCardTilt() {
  document.addEventListener('mousemove', (e) => {
    const card = e.target.closest('.glass-card');
    if (!card) return;
    
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left; // x position within element
    const y = e.clientY - rect.top;  // y position within element
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    // Tilt calculations (max tilt 6 degrees)
    const tiltX = ((centerY - y) / centerY) * 6;
    const tiltY = ((x - centerX) / centerX) * 6;
    
    card.style.transform = `perspective(1000px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) translateY(-5px)`;
    card.style.boxShadow = `0 20px 40px rgba(59, 130, 246, 0.25), 0 0 20px rgba(59, 130, 246, 0.15)`;
    card.style.borderColor = `rgba(59, 130, 246, 0.45)`;
  });
  
  document.addEventListener('mouseout', (e) => {
    const card = e.target.closest('.glass-card');
    if (!card) return;
    
    if (!card.contains(e.relatedTarget)) {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)';
      card.style.boxShadow = '';
      card.style.borderColor = '';
    }
  });
}
