/**
 * Weather Dashboard API Module
 * Handles interactions with Open-Meteo (default, keyless),
 * WeatherAPI.com, and OpenWeatherMap (requires user-provided key).
 */

const API_PROVIDERS = {
  OPEN_METEO: 'open_meteo',
  WEATHER_API: 'weather_api',
  OPEN_WEATHER: 'open_weather'
};

// Default coordinates (Hyderabad, India) if geolocation/search fails initially
const DEFAULT_COORDS = { lat: 17.3850, lon: 78.4867, name: "Hyderabad", country: "India", state: "Telangana" };

// Weather code mappings to standard weather states
const WMO_CODE_MAP = {
  0: { label: 'Clear Sky', icon: 'sunny', bg: 'sunny' },
  1: { label: 'Mainly Clear', icon: 'partly-cloudy', bg: 'sunny' },
  2: { label: 'Partly Cloudy', icon: 'partly-cloudy', bg: 'cloudy' },
  3: { label: 'Overcast', icon: 'cloudy', bg: 'cloudy' },
  45: { label: 'Fog', icon: 'fog', bg: 'fog' },
  48: { label: 'Depositing Rime Fog', icon: 'fog', bg: 'fog' },
  51: { label: 'Light Drizzle', icon: 'drizzle', bg: 'rainy' },
  53: { label: 'Moderate Drizzle', icon: 'drizzle', bg: 'rainy' },
  55: { label: 'Dense Drizzle', icon: 'drizzle', bg: 'rainy' },
  56: { label: 'Light Freezing Drizzle', icon: 'drizzle', bg: 'rainy' },
  57: { label: 'Dense Freezing Drizzle', icon: 'drizzle', bg: 'rainy' },
  61: { label: 'Slight Rain', icon: 'rain', bg: 'rainy' },
  63: { label: 'Moderate Rain', icon: 'rain', bg: 'rainy' },
  65: { label: 'Heavy Rain', icon: 'rain', bg: 'rainy' },
  66: { label: 'Light Freezing Rain', icon: 'rain', bg: 'rainy' },
  67: { label: 'Heavy Freezing Rain', icon: 'rain', bg: 'rainy' },
  71: { label: 'Slight Snowfall', icon: 'snow', bg: 'snowy' },
  73: { label: 'Moderate Snowfall', icon: 'snow', bg: 'snowy' },
  75: { label: 'Heavy Snowfall', icon: 'snow', bg: 'snowy' },
  77: { label: 'Snow Grains', icon: 'snow', bg: 'snowy' },
  80: { label: 'Slight Rain Showers', icon: 'showers', bg: 'rainy' },
  81: { label: 'Moderate Rain Showers', icon: 'showers', bg: 'rainy' },
  82: { label: 'Violent Rain Showers', icon: 'showers', bg: 'rainy' },
  85: { label: 'Slight Snow Showers', icon: 'snow', bg: 'snowy' },
  86: { label: 'Heavy Snow Showers', icon: 'snow', bg: 'snowy' },
  95: { label: 'Thunderstorm', icon: 'thunderstorm', bg: 'stormy' },
  96: { label: 'Thunderstorm with Slight Hail', icon: 'thunderstorm', bg: 'stormy' },
  99: { label: 'Thunderstorm with Heavy Hail', icon: 'thunderstorm', bg: 'stormy' }
};

/**
 * Returns weather configuration based on code
 */
function getWeatherState(code) {
  return WMO_CODE_MAP[code] || { label: 'Unknown Weather', icon: 'partly-cloudy', bg: 'cloudy' };
}

/**
 * Maps AQI number to qualitative levels (US AQI index)
 */
function getAqiLabel(aqi) {
  if (aqi <= 50) return { label: 'Good', color: '#10b981', desc: 'Air quality is satisfactory, and air pollution poses little or no risk.' };
  if (aqi <= 100) return { label: 'Moderate', color: '#f59e0b', desc: 'Air quality is acceptable. However, active children and adults should limit outdoor exertion.' };
  if (aqi <= 150) return { label: 'Unhealthy for Sensitive Groups', color: '#f97316', desc: 'Members of sensitive groups may experience health effects.' };
  if (aqi <= 200) return { label: 'Unhealthy', color: '#ef4444', desc: 'Everyone may begin to experience health effects; sensitive members more seriously.' };
  if (aqi <= 300) return { label: 'Very Unhealthy', color: '#8b5cf6', desc: 'Health alert: everyone may experience more serious health effects.' };
  return { label: 'Hazardous', color: '#7f1d1d', desc: 'Health warning of emergency conditions: everyone is more likely to be affected.' };
}

/**
 * Weather utility class handling API requests and translations
 */
class WeatherService {
  constructor() {
    this.provider = localStorage.getItem('weather_provider') || API_PROVIDERS.OPEN_METEO;
    this.weatherApiKey = localStorage.getItem('weather_api_key') || '';
    this.openWeatherKey = localStorage.getItem('open_weather_key') || '';
  }

  setProvider(provider, keys = {}) {
    this.provider = provider;
    localStorage.setItem('weather_provider', provider);
    if (keys.weatherApiKey !== undefined) {
      this.weatherApiKey = keys.weatherApiKey;
      localStorage.setItem('weather_api_key', keys.weatherApiKey);
    }
    if (keys.openWeatherKey !== undefined) {
      this.openWeatherKey = keys.openWeatherKey;
      localStorage.setItem('open_weather_key', keys.openWeatherKey);
    }
  }

  /**
   * Search query suggestions/geocoding
   */
  async searchCities(query) {
    if (!query || query.trim().length < 2) return [];

    // WeatherAPI handles search with its own autocomplete
    if (this.provider === API_PROVIDERS.WEATHER_API && this.weatherApiKey) {
      try {
        const res = await fetch(`https://api.weatherapi.com/v1/search.json?key=${this.weatherApiKey}&q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const list = await res.json();
          return list.map(item => ({
            name: item.name,
            state: item.region,
            country: item.country,
            lat: item.lat,
            lon: item.lon,
            formatted: `${item.name}${item.region ? ', ' + item.region : ''}, ${item.country}`
          }));
        }
      } catch (err) {
        console.warn("WeatherAPI Autocomplete failed, falling back to Open-Meteo", err);
      }
    }

    // Default & fallback: Open-Meteo Geocoding
    try {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=10&language=en&format=json`);
      if (!res.ok) throw new Error("Geocoding failed");
      const data = await res.json();
      if (!data.results) return [];

      return data.results.map(item => ({
        name: item.name,
        state: item.admin1 || '',
        country: item.country || '',
        lat: item.latitude,
        lon: item.longitude,
        formatted: `${item.name}${item.admin1 ? ', ' + item.admin1 : ''}, ${item.country || ''}`
      }));
    } catch (e) {
      console.error("Geocoding error", e);
      throw e;
    }
  }

  /**
   * Main fetch method. Returns normalized data structure.
   */
  async fetchWeather(lat, lon, cityName = '') {
    if (this.provider === API_PROVIDERS.WEATHER_API && this.weatherApiKey) {
      return this._fetchFromWeatherApi(lat, lon, cityName);
    } else if (this.provider === API_PROVIDERS.OPEN_WEATHER && this.openWeatherKey) {
      return this._fetchFromOpenWeather(lat, lon, cityName);
    } else {
      return this._fetchFromOpenMeteo(lat, lon, cityName);
    }
  }

  /**
   * Internal Open-Meteo fetch implementation (default)
   */
  async _fetchFromOpenMeteo(lat, lon, cityName) {
    try {
      // 1. Fetch weather and forecast details
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,precipitation_probability,precipitation,rain,showers,snowfall,snow_depth,weather_code,pressure_msl,visibility,wind_speed_10m,uv_index,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,daylight_duration,uv_index_max,precipitation_sum,rain_sum,showers_sum,snowfall_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant&timezone=auto`;
      const weatherRes = await fetch(weatherUrl);
      if (!weatherRes.ok) throw new Error("Open-Meteo forecast service failed");
      const wData = await weatherRes.json();

      // 2. Fetch air quality details
      let aqiData = null;
      try {
        const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone`;
        const aqiRes = await fetch(aqiUrl);
        if (aqiRes.ok) aqiData = await aqiRes.json();
      } catch (err) {
        console.warn("Failed to fetch Air Quality data", err);
      }

      // Map dynamic location name if not provided
      let finalCity = cityName;
      let finalCountry = '';
      if (!cityName) {
        finalCity = `Location (${Number(lat).toFixed(2)}, ${Number(lon).toFixed(2)})`;
      }

      // Extract current data
      const current = wData.current;
      const daily = wData.daily;
      const hourly = wData.hourly;

      // Match nearest hourly index for details that might be hourly-only (like visibility, UV, dew point)
      const currentHourStr = new Date().toISOString().substring(0, 14) + "00"; // format YYYY-MM-DDTHH:00
      let curHourIdx = hourly.time.findIndex(t => t.startsWith(currentHourStr));
      if (curHourIdx === -1) curHourIdx = 0;

      const uvVal = current.uv_index !== undefined ? current.uv_index : (hourly.uv_index ? hourly.uv_index[curHourIdx] : 0);
      const visVal = current.visibility !== undefined ? current.visibility / 1000 : (hourly.visibility ? hourly.visibility[curHourIdx] / 1000 : 10);
      const dewVal = current.dew_point_2m !== undefined ? current.dew_point_2m : (hourly.dew_point_2m ? hourly.dew_point_2m[curHourIdx] : 12);

      // Sunrise/Sunset formatting
      const todaySunrise = daily.sunrise[0] ? new Date(daily.sunrise[0]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '06:00';
      const todaySunset = daily.sunset[0] ? new Date(daily.sunset[0]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '18:00';

      // Day length format
      const durationSec = daily.daylight_duration[0] || 43200;
      const hrs = Math.floor(durationSec / 3600);
      const mins = Math.round((durationSec % 3600) / 60);

      // AQI mappings
      const rawAqi = aqiData?.current?.us_aqi || 35;
      const aqiMeta = getAqiLabel(rawAqi);

      // Construct Alerts (Mocked for Open-Meteo based on extreme weather codes or wind gusts)
      const alerts = [];
      const code = current.weather_code;
      const windSpeed = current.wind_speed_10m;
      const tempMax = daily.temperature_2m_max[0];
      
      if (code >= 95) {
        alerts.push({
          event: "Thunderstorm Warning",
          description: "A severe thunderstorm has been detected or is forecasted. Expect strong lightning, potential hail, and temporary flooding.",
          sender: "Open-Meteo Analysis",
          ends: "Tonight"
        });
      } else if (code === 65 || code === 82) {
        alerts.push({
          event: "Heavy Rain / Flood Advisory",
          description: "Heavy rain is expected to accumulate. Exercise caution near low-lying roads and stream crossings.",
          sender: "Open-Meteo Analysis",
          ends: "Later Today"
        });
      } else if (windSpeed > 45) {
        alerts.push({
          event: "High Wind Warning",
          description: `Gale force winds of up to ${windSpeed.toFixed(1)} km/h are active in the area. Secure loose outdoor objects.`,
          sender: "Open-Meteo Analysis",
          ends: "Evening"
        });
      } else if (tempMax > 40) {
        alerts.push({
          event: "Extreme Heat Advisory",
          description: `Maximum temperature forecasted up to ${tempMax}°C. Stay hydrated and avoid outdoor exposure during peak hours.`,
          sender: "Open-Meteo Analysis",
          ends: "Sunset"
        });
      }

      const weatherState = getWeatherState(code);

      // Standardized payload
      return {
        provider: 'Open-Meteo',
        city: finalCity,
        country: finalCountry,
        lat: Number(lat),
        lon: Number(lon),
        current: {
          temp: current.temperature_2m,
          feelsLike: current.apparent_temperature,
          humidity: current.relative_humidity_2m,
          windSpeed: current.wind_speed_10m,
          windDir: current.wind_direction_10m,
          windGust: current.wind_gusts_10m,
          pressure: current.pressure_msl,
          visibility: visVal,
          uvIndex: uvVal,
          sunrise: todaySunrise,
          sunset: todaySunset,
          dayLength: `${hrs}h ${mins}m`,
          dewPoint: dewVal,
          cloudCover: current.cloud_cover,
          weatherCode: code,
          description: weatherState.label,
          icon: weatherState.icon,
          bg: weatherState.bg,
          isDay: current.is_day === 1,
          aqi: rawAqi,
          aqiLabel: aqiMeta.label,
          aqiColor: aqiMeta.color,
          aqiDesc: aqiMeta.desc,
          pm2_5: aqiData?.current?.pm2_5 || 7.5,
          pm10: aqiData?.current?.pm10 || 11.2,
          carbonMonoxide: aqiData?.current?.carbon_monoxide || 250,
          nitrogenDioxide: aqiData?.current?.nitrogen_dioxide || 10,
          sulphurDioxide: aqiData?.current?.sulphur_dioxide || 2,
          ozone: aqiData?.current?.ozone || 30,
          rainVolume: current.rain || 0,
          snowVolume: current.snowfall || 0
        },
        hourly: hourly.time.slice(0, 24).map((timeStr, idx) => {
          const hourWCode = hourly.weather_code[idx];
          const hrState = getWeatherState(hourWCode);
          return {
            time: new Date(timeStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
            temp: hourly.temperature_2m[idx],
            weatherCode: hourWCode,
            description: hrState.label,
            icon: hrState.icon,
            rainProb: hourly.precipitation_probability ? hourly.precipitation_probability[idx] : 0,
            windSpeed: hourly.wind_speed_10m[idx],
            isDay: hourly.is_day ? hourly.is_day[idx] === 1 : true
          };
        }),
        daily: daily.weather_code.map((wCode, idx) => {
          const dayState = getWeatherState(wCode);
          const dateObj = new Date(daily.sunrise[idx] || Date.now() + idx * 86400000);
          const dayName = idx === 0 ? 'Today' : dateObj.toLocaleDateString([], { weekday: 'short' });
          return {
            dayName: dayName,
            date: dateObj.toISOString().split('T')[0],
            maxTemp: daily.temperature_2m_max[idx],
            minTemp: daily.temperature_2m_min[idx],
            weatherCode: wCode,
            description: dayState.label,
            icon: dayState.icon,
            rainProb: daily.precipitation_probability_max ? daily.precipitation_probability_max[idx] : 0
          };
        }),
        alerts: alerts
      };
    } catch (e) {
      console.error("Failed fetching from Open-Meteo", e);
      throw e;
    }
  }

  /**
   * Internal WeatherAPI.com fetch implementation (with key)
   */
  async _fetchFromWeatherApi(lat, lon, cityName) {
    try {
      const url = `https://api.weatherapi.com/v1/forecast.json?key=${this.weatherApiKey}&q=${lat},${lon}&days=7&aqi=yes&alerts=yes`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("WeatherAPI request failed");
      const data = await res.json();

      const current = data.current;
      const forecastDay = data.forecast.forecastday;
      const todayForecast = forecastDay[0];

      // Convert UV, AQI, and other units
      const rawAqi = Math.round(current.air_quality['us-epa-index']) || 1;
      let mappedAqi = 25;
      if (rawAqi === 1) mappedAqi = 25;
      else if (rawAqi === 2) mappedAqi = 75;
      else if (rawAqi === 3) mappedAqi = 125;
      else if (rawAqi === 4) mappedAqi = 175;
      else if (rawAqi === 5) mappedAqi = 250;
      else if (rawAqi === 6) mappedAqi = 350;

      const aqiMeta = getAqiLabel(mappedAqi);

      const isDay = current.is_day === 1;
      const description = current.condition.text;
      
      let icon = 'partly-cloudy';
      let bg = 'cloudy';
      const condCode = current.condition.code;
      if (condCode === 1000) { icon = 'sunny'; bg = 'sunny'; } // Clear/Sunny
      else if ([1003, 1006].includes(condCode)) { icon = 'partly-cloudy'; bg = 'cloudy'; }
      else if ([1009, 1030, 1135, 1147].includes(condCode)) { icon = 'fog'; bg = 'fog'; }
      else if ([1063, 1150, 1153, 1180, 1183, 1186, 1189, 1240].includes(condCode)) { icon = 'drizzle'; bg = 'rainy'; }
      else if ([1192, 1195, 1201, 1243, 1246].includes(condCode)) { icon = 'rain'; bg = 'rainy'; }
      else if ([1066, 1069, 1114, 1117, 1210, 1213, 1216, 1219, 1222, 1225, 1255, 1258].includes(condCode)) { icon = 'snow'; bg = 'snowy'; }
      else if ([1087, 1273, 1276, 1279, 1282].includes(condCode)) { icon = 'thunderstorm'; bg = 'stormy'; }

      const apiAlerts = data.alerts?.alert || [];
      const alerts = apiAlerts.map(alert => ({
        event: alert.event,
        description: alert.desc || alert.headline,
        sender: alert.sender_name || 'Meteorological Authority',
        ends: alert.ends ? new Date(alert.ends).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Later'
      }));

      const currentHour = new Date().getHours();
      const todayHours = todayForecast.hour;
      const tomorrowHours = forecastDay[1] ? forecastDay[1].hour : [];
      const combinedHours = [...todayHours, ...tomorrowHours];
      const sliceStart = currentHour;

      const hourly = combinedHours.slice(sliceStart, sliceStart + 24).map(h => {
        let hIcon = 'partly-cloudy';
        const hCode = h.condition.code;
        if (hCode === 1000) hIcon = 'sunny';
        else if ([1063, 1150, 1153, 1180, 1183, 1186, 1189, 1240].includes(hCode)) hIcon = 'drizzle';
        else if ([1192, 1195].includes(hCode)) hIcon = 'rain';
        else if ([1087, 1273, 1276].includes(hCode)) hIcon = 'thunderstorm';
        else if (hCode >= 1210 && hCode <= 1225) hIcon = 'snow';

        return {
          time: h.time.split(' ')[1], // get HH:MM
          temp: h.temp_c,
          weatherCode: h.condition.code,
          description: h.condition.text,
          icon: hIcon,
          rainProb: h.chance_of_rain || 0,
          windSpeed: h.wind_kph,
          isDay: h.is_day === 1
        };
      });

      return {
        provider: 'WeatherAPI',
        city: cityName || data.location.name,
        country: data.location.country,
        lat: Number(lat),
        lon: Number(lon),
        current: {
          temp: current.temp_c,
          feelsLike: current.feelslike_c,
          humidity: current.humidity,
          windSpeed: current.wind_kph,
          windDir: current.wind_degree,
          windGust: current.gust_kph,
          pressure: current.pressure_mb,
          visibility: current.vis_km,
          uvIndex: current.uv,
          sunrise: todayForecast.astro.sunrise,
          sunset: todayForecast.astro.sunset,
          dayLength: '12h 00m', // default placeholder
          dewPoint: current.dewpoint_c || 10,
          cloudCover: current.cloud,
          weatherCode: current.condition.code,
          description: description,
          icon: icon,
          bg: bg,
          isDay: isDay,
          aqi: mappedAqi,
          aqiLabel: aqiMeta.label,
          aqiColor: aqiMeta.color,
          aqiDesc: aqiMeta.desc,
          pm2_5: current.air_quality.pm2_5.toFixed(1),
          pm10: current.air_quality.pm10.toFixed(1),
          carbonMonoxide: Math.round(current.air_quality.co),
          nitrogenDioxide: current.air_quality.no2.toFixed(1),
          sulphurDioxide: current.air_quality.so2.toFixed(1),
          ozone: current.air_quality.o3.toFixed(1),
          rainVolume: current.precip_mm || 0,
          snowVolume: 0
        },
        hourly: hourly,
        daily: forecastDay.map((d, idx) => {
          let dIcon = 'partly-cloudy';
          const dCode = d.day.condition.code;
          if (dCode === 1000) dIcon = 'sunny';
          else if (dCode >= 1063 && dCode <= 1189) dIcon = 'drizzle';
          else if (dCode >= 1192 && dCode <= 1201) dIcon = 'rain';
          else if (dCode >= 1210 && dCode <= 1225) dIcon = 'snow';
          else if (dCode >= 1273 && dCode <= 1282) dIcon = 'thunderstorm';

          const dateObj = new Date(d.date);
          const dayName = idx === 0 ? 'Today' : dateObj.toLocaleDateString([], { weekday: 'short' });

          return {
            dayName: dayName,
            date: d.date,
            maxTemp: d.day.maxtemp_c,
            minTemp: d.day.mintemp_c,
            weatherCode: dCode,
            description: d.day.condition.text,
            icon: dIcon,
            rainProb: d.day.daily_chance_of_rain || 0
          };
        }),
        alerts: alerts
      };
    } catch (e) {
      console.error("Failed fetching from WeatherAPI", e);
      throw e;
    }
  }

  /**
   * Internal OpenWeatherMap fetch implementation (with key)
   */
  async _fetchFromOpenWeather(lat, lon, cityName) {
    try {
      const curRes = await fetch(`https://api.openweathermap.org/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${this.openWeatherKey}`);
      if (!curRes.ok) throw new Error("OpenWeather current API failed");
      const curData = await curRes.json();

      const fcRes = await fetch(`https://api.openweathermap.org/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${this.openWeatherKey}`);
      if (!fcRes.ok) throw new Error("OpenWeather forecast API failed");
      const fcData = await fcRes.json();

      let aqiVal = 50;
      try {
        const polRes = await fetch(`https://api.openweathermap.org/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${this.openWeatherKey}`);
        if (polRes.ok) {
          const polData = await polRes.json();
          const indices = [0, 25, 75, 125, 175, 250];
          const rawIndex = polData.list[0]?.main?.aqi || 1;
          aqiVal = indices[rawIndex] || 50;
        }
      } catch (err) {
        console.warn("AQI fetch failed for OpenWeather", err);
      }

      const aqiMeta = getAqiLabel(aqiVal);

      const weather = curData.weather[0];
      const main = curData.main;
      const wind = curData.wind;
      const id = weather.id;

      let icon = 'partly-cloudy';
      let bg = 'cloudy';
      if (id >= 200 && id < 300) { icon = 'thunderstorm'; bg = 'stormy'; }
      else if (id >= 300 && id < 600) { icon = 'rain'; bg = 'rainy'; }
      else if (id >= 600 && id < 700) { icon = 'snow'; bg = 'snowy'; }
      else if (id >= 700 && id < 800) { icon = 'fog'; bg = 'fog'; }
      else if (id === 800) { icon = 'sunny'; bg = 'sunny'; }

      const sunriseTime = new Date(curData.sys.sunrise * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      const sunsetTime = new Date(curData.sys.sunset * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

      const hourly = fcData.list.slice(0, 8).map(item => {
        const itemTime = new Date(item.dt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        const code = item.weather[0].id;
        let hIcon = 'partly-cloudy';
        if (code >= 200 && code < 300) hIcon = 'thunderstorm';
        else if (code >= 300 && code < 600) hIcon = 'rain';
        else if (code >= 600 && code < 700) hIcon = 'snow';
        else if (code === 800) hIcon = 'sunny';

        return {
          time: itemTime,
          temp: item.main.temp,
          weatherCode: code,
          description: item.weather[0].description,
          icon: hIcon,
          rainProb: Math.round((item.pop || 0) * 100),
          windSpeed: item.wind.speed * 3.6,
          isDay: item.sys.pod === 'd'
        };
      });

      const dailyMap = {};
      fcData.list.forEach(item => {
        const dateStr = new Date(item.dt * 1000).toISOString().split('T')[0];
        if (!dailyMap[dateStr]) {
          dailyMap[dateStr] = [];
        }
        dailyMap[dateStr].push(item);
      });

      const daily = Object.keys(dailyMap).slice(0, 7).map((dateStr, idx) => {
        const items = dailyMap[dateStr];
        let maxT = -99;
        let minT = 99;
        const codeCounts = {};
        let dominantCode = 800;
        let maxProb = 0;

        items.forEach(it => {
          if (it.main.temp_max > maxT) maxT = it.main.temp_max;
          if (it.main.temp_min < minT) minT = it.main.temp_min;
          
          const code = it.weather[0].id;
          codeCounts[code] = (codeCounts[code] || 0) + 1;
          if ((it.pop || 0) > maxProb) maxProb = it.pop;
        });

        let maxCount = 0;
        for (const code in codeCounts) {
          if (codeCounts[code] > maxCount) {
            maxCount = codeCounts[code];
            dominantCode = Number(code);
          }
        }

        let dIcon = 'partly-cloudy';
        let desc = 'Cloudy';
        if (dominantCode >= 200 && dominantCode < 300) { dIcon = 'thunderstorm'; desc = 'Thunderstorm'; }
        else if (dominantCode >= 300 && dominantCode < 600) { dIcon = 'rain'; desc = 'Rain'; }
        else if (dominantCode >= 600 && dominantCode < 700) { dIcon = 'snow'; desc = 'Snow'; }
        else if (dominantCode === 800) { dIcon = 'sunny'; desc = 'Clear Sky'; }

        const dateObj = new Date(dateStr);
        const dayName = idx === 0 ? 'Today' : dateObj.toLocaleDateString([], { weekday: 'short' });

        return {
          dayName: dayName,
          date: dateStr,
          maxTemp: maxT,
          minTemp: minT,
          weatherCode: dominantCode,
          description: desc,
          icon: dIcon,
          rainProb: Math.round(maxProb * 100)
        };
      });

      return {
        provider: 'OpenWeather',
        city: cityName || curData.name,
        country: curData.sys.country,
        lat: Number(lat),
        lon: Number(lon),
        current: {
          temp: main.temp,
          feelsLike: main.feels_like,
          humidity: main.humidity,
          windSpeed: wind.speed * 3.6,
          windDir: wind.deg || 0,
          windGust: (wind.gust || wind.speed) * 3.6,
          pressure: main.pressure,
          visibility: (curData.visibility || 10000) / 1000,
          uvIndex: 5,
          sunrise: sunriseTime,
          sunset: sunsetTime,
          dayLength: '12h 00m',
          dewPoint: main.temp - ((100 - main.humidity) / 5),
          cloudCover: curData.clouds?.all || 0,
          weatherCode: weather.id,
          description: weather.description,
          icon: icon,
          bg: bg,
          isDay: curData.weather[0].icon.includes('d'),
          aqi: aqiVal,
          aqiLabel: aqiMeta.label,
          aqiColor: aqiMeta.color,
          aqiDesc: aqiMeta.desc,
          pm2_5: 5.0,
          pm10: 10.0,
          carbonMonoxide: 200,
          nitrogenDioxide: 5.0,
          sulphurDioxide: 1.0,
          ozone: 25.0,
          rainVolume: curData.rain?.['1h'] || 0,
          snowVolume: curData.snow?.['1h'] || 0
        },
        hourly: hourly,
        daily: daily,
        alerts: []
      };
    } catch (e) {
      console.error("Failed fetching from OpenWeather", e);
      throw e;
    }
  }
}

// Instantiate and expose globally
window.weatherService = new WeatherService();
window.API_PROVIDERS = API_PROVIDERS;
window.DEFAULT_COORDS = DEFAULT_COORDS;
