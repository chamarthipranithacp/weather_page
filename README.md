# AetherWeather - Premium Weather Dashboard

AetherWeather is a modern, responsive, and highly interactive Weather Dashboard built using pure HTML, CSS, and vanilla JavaScript. The dashboard fetches real-time meteorological data and offers high-fidelity visualizers, animations, and detailed weather maps.

---

## 🌟 Key Features

- 🌍 **Search Location**: Search weather by city name, state, country, or zip code with instant autocomplete suggestions.
- 📍 **Geolocation Detection**: Instantly detects your current location using the browser Geolocation API and loads local weather.
- 🌤 **Current Weather Overview**: Displays current temperature, feels-like, humidity, wind speed, pressure, visibility, UV index, and weather description.
- 🌦 **Hourly Forecast (Next 24h)**: Displays hourly temperature, weather conditions, rain probability, and wind speed in a touch-friendly horizontally scrollable panel.
- 📅 **7-Day Forecast**: Shows a weekly weather forecast detailing conditions, min/max ranges, and weather codes.
- 📊 **Advanced Meteorological Highlights**:
  - **Air Quality Index (AQI)**: Interactive gauge displaying US AQI, PM2.5, PM10, and qualitative air health guidelines.
  - **Wind Compass**: Dynamic interactive SVG compass showing wind speed, gusts, and rotating pointer.
  - **Sun & Moon Arc**: An SVG parabolic arc visualizer tracking solar coordinates relative to sunrise/sunset and current day length.
  - **UV Index Gauge**: Circular dial highlighting UV index and risk assessment.
  - **Precipitation Tracker**: Displays rain probability, rain volume, and snowfall details.
  - **Humidity, Visibility & Cloud Cover**: Modern metrics cards with smooth progress bars.
- 🗺 **Interactive Weather Radar Map**:
  - **Rain Radar Layer**: Integrates a real-time precipitation overlay powered by RainViewer API on a customized Leaflet base map.
  - **Wind Map Layer**: Quick-toggle to an interactive Windy.com overlay.
- ❤️ **Favorites**: Bookmark favorite cities to Local Storage for quick loading.
- 🕒 **Recent Searches**: Keeps track of the last 10 searched locations for immediate retrieval.
- 🌡 **Instant Unit Switcher**: Easily toggle temperatures between Celsius (°C) and Fahrenheit (°F).
- 🌙 **Dark & Light Mode**: Seamless dark and light themes with transition animations, saved to Local Storage.
- 🌈 **Dynamic Backgrounds**: Responsive canvas particle effects and color gradients matching current weather (Sunny, Stormy, Snow, Rain, Fog, Night).
- 🔔 **Severe Weather Alerts**: Banner notification system calling attention to extreme weather warnings.
- 🔗 **Share Weather**: Generates a quick text summary of current weather conditions copyable to the clipboard.

---

## 📁 Project Directory Structure

```
Weather-Dashboard/
│
├── index.html            # Main HTML markup and UI structure
├── style.css             # Glassmorphic layout, themes and animated SVG icons
├── script.js             # State manager, canvas renderer, geocoder and DOM controller
│
├── api/
│   └── weather.js        # Normalized client for Open-Meteo, WeatherAPI & OpenWeatherMap
│
├── assets/
│   ├── icons/            # SVG/static icon resources (Placeholder README)
│   ├── images/           # Layout assets (Placeholder README)
│   ├── backgrounds/      # Background layers (Placeholder README)
│   └── animations/       # Custom animation containers (Placeholder README)
│
└── README.md             # Project documentation and guide
```

---

## 🛠 Tech Stack

- **Structure**: HTML5
- **Styling**: CSS3 (Vanilla CSS variables, Flexbox, Grid, custom keyframe animations)
- **Programming Logic**: Vanilla ES6 JavaScript (Async/Await, canvas rendering)
- **Maps**: Leaflet.js (Map container, layers and markers)
- **Default Meteorological APIs**: 
  - [Open-Meteo API](https://open-meteo.com/) (Forecasts & Geocoding suggestions)
  - [RainViewer API](https://www.rainviewer.com/api.html) (Radar map tile layers)
  - [Windy.com API](https://embed.windy.com) (Wind iframe widgets)

---

## 🚀 How to Run Locally

Since this is a client-side web application, running it is extremely simple:

1. **Method 1: Direct File Launch**
   Double-click `index.html` to open the dashboard directly in any modern browser.

2. **Method 2: Static Server (Recommended)**
   To enable all modern features and prevent potential browser security flags, host the files on a local server.
   If you have Python installed, execute the following command in the project directory:
   ```bash
   python -m http.server 8000
   ```
   Then open your browser and navigate to `http://localhost:8000`.

---

## ⚙ API Configuration

By default, the application runs on **Open-Meteo**, which does **not** require any API keys. 

If you prefer to use **WeatherAPI.com** or **OpenWeatherMap**:
1. Click the **Gear Settings Icon** in the top header control bar.
2. Select your preferred Weather Provider.
3. Paste your API key in the password field.
4. Click **Save Changes**. The dashboard will automatically update and fetch details using your new provider!
5. Preferences are safely saved to your browser's local storage.
