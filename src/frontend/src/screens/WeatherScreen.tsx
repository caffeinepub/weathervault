import {
  Droplets,
  Lock,
  MapPin,
  MoreVertical,
  RefreshCw,
  Thermometer,
  Wind,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useFetchWeather } from "../hooks/useQueries";

interface WeatherScreenProps {
  onPrivateAccess: () => void;
}

interface HourlyItem {
  time: string;
  emoji: string;
  temp: number;
}

interface DailyItem {
  day: string;
  emoji: string;
  hi: number;
  lo: number;
}

interface WeatherData {
  city: string;
  temp: number;
  condition: string;
  emoji: string;
  hi: number;
  lo: number;
  wind: number;
  humidity: number;
  feelsLike: number;
  hourly: HourlyItem[];
  daily: DailyItem[];
}

function getWeatherEmoji(code: number): string {
  if (code === 0) return "☀️";
  if (code <= 2) return "⛅";
  if (code === 3) return "☁️";
  if (code <= 49) return "🌫️";
  if (code <= 57) return "🌧️";
  if (code <= 67) return "🌧️";
  if (code <= 77) return "❄️";
  if (code <= 82) return "🌦️";
  if (code <= 86) return "🌨️";
  if (code <= 99) return "⛈️";
  return "🌡️";
}

function getWeatherCondition(code: number): string {
  if (code === 0) return "Clear Sky";
  if (code <= 2) return "Partly Cloudy";
  if (code === 3) return "Overcast";
  if (code <= 49) return "Foggy";
  if (code <= 57) return "Drizzle";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Showers";
  if (code <= 86) return "Heavy Snow";
  if (code <= 99) return "Thunderstorm";
  return "Unknown";
}

const MOCK_HOURLY: HourlyItem[] = [
  { time: "Now", emoji: "⛅", temp: 22 },
  { time: "1PM", emoji: "☀️", temp: 24 },
  { time: "2PM", emoji: "☀️", temp: 25 },
  { time: "3PM", emoji: "⛅", temp: 24 },
  { time: "4PM", emoji: "⛅", temp: 23 },
  { time: "5PM", emoji: "🌥️", temp: 21 },
  { time: "6PM", emoji: "🌦️", temp: 19 },
  { time: "7PM", emoji: "🌧️", temp: 18 },
];

const MOCK_DAILY: DailyItem[] = [
  { day: "Today", emoji: "⛅", hi: 25, lo: 17 },
  { day: "Tue", emoji: "☀️", hi: 27, lo: 18 },
  { day: "Wed", emoji: "🌧️", hi: 20, lo: 15 },
  { day: "Thu", emoji: "⛈️", hi: 18, lo: 13 },
  { day: "Fri", emoji: "🌦️", hi: 21, lo: 14 },
  { day: "Sat", emoji: "☀️", hi: 26, lo: 16 },
  { day: "Sun", emoji: "⛅", hi: 24, lo: 15 },
];

const MOCK_WEATHER: WeatherData = {
  city: "Your Location",
  temp: 22,
  condition: "Partly Cloudy",
  emoji: "⛅",
  hi: 25,
  lo: 17,
  wind: 12,
  humidity: 65,
  feelsLike: 21,
  hourly: MOCK_HOURLY,
  daily: MOCK_DAILY,
};

function parseWeatherData(json: string, city: string): WeatherData {
  try {
    const data = JSON.parse(json);

    if (data.current) {
      const curr = data.current;
      const code = curr.weather_code ?? curr.weathercode ?? 0;
      const temp = Math.round(curr.temperature_2m ?? curr.temperature ?? 20);
      const feelsLike = Math.round(curr.apparent_temperature ?? temp);
      const wind = Math.round(curr.wind_speed_10m ?? curr.windspeed ?? 0);
      const humidity =
        curr.relative_humidity_2m ?? curr.relativehumidity_2m ?? 60;

      const daily: DailyItem[] = [];
      const days = ["Today", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      if (data.daily) {
        const maxTemps = data.daily.temperature_2m_max ?? [];
        const minTemps = data.daily.temperature_2m_min ?? [];
        const codes = data.daily.weather_code ?? data.daily.weathercode ?? [];
        for (let i = 0; i < Math.min(7, maxTemps.length); i++) {
          daily.push({
            day: days[i] ?? `Day ${i + 1}`,
            emoji: getWeatherEmoji(codes[i] ?? 0),
            hi: Math.round(maxTemps[i] ?? temp + 3),
            lo: Math.round(minTemps[i] ?? temp - 5),
          });
        }
      }

      const hourly: HourlyItem[] = [];
      if (data.hourly) {
        const hTemps = data.hourly.temperature_2m ?? [];
        const hCodes =
          data.hourly.weather_code ?? data.hourly.weathercode ?? [];
        const hTimes = data.hourly.time ?? [];
        const now = new Date();
        const currentHour = now.getHours();
        let start = 0;
        for (let i = 0; i < hTimes.length; i++) {
          const t = new Date(hTimes[i]);
          if (t.getHours() >= currentHour && t.getDate() === now.getDate()) {
            start = i;
            break;
          }
        }
        for (let i = start; i < Math.min(start + 8, hTemps.length); i++) {
          const t = new Date(hTimes[i]);
          const label = i === start ? "Now" : `${t.getHours()}:00`;
          hourly.push({
            time: label,
            emoji: getWeatherEmoji(hCodes[i] ?? 0),
            temp: Math.round(hTemps[i] ?? temp),
          });
        }
      }

      return {
        city,
        temp,
        condition: getWeatherCondition(code),
        emoji: getWeatherEmoji(code),
        hi: daily[0]?.hi ?? temp + 3,
        lo: daily[0]?.lo ?? temp - 5,
        wind,
        humidity,
        feelsLike,
        hourly: hourly.length > 0 ? hourly : MOCK_HOURLY,
        daily: daily.length > 0 ? daily : MOCK_DAILY,
      };
    }

    if (data.main && data.weather) {
      const code = data.weather[0]?.id ?? 800;
      const temp = Math.round(data.main.temp - 273.15);
      const feelsLike = Math.round(data.main.feels_like - 273.15);
      const wind = Math.round(data.wind?.speed ?? 0);
      const humidity = data.main.humidity ?? 60;
      return {
        city: data.name ?? city,
        temp,
        condition: data.weather[0]?.description ?? "Clear",
        emoji:
          code >= 200 && code < 300
            ? "⛈️"
            : code >= 300 && code < 600
              ? "🌧️"
              : code >= 600 && code < 700
                ? "❄️"
                : code >= 700 && code < 800
                  ? "🌫️"
                  : code === 800
                    ? "☀️"
                    : "⛅",
        hi: Math.round((data.main.temp_max ?? data.main.temp) - 273.15),
        lo: Math.round((data.main.temp_min ?? data.main.temp) - 273.15),
        wind,
        humidity,
        feelsLike,
        hourly: MOCK_HOURLY,
        daily: MOCK_DAILY,
      };
    }

    return { ...MOCK_WEATHER, city };
  } catch {
    return { ...MOCK_WEATHER, city };
  }
}

export default function WeatherScreen({ onPrivateAccess }: WeatherScreenProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(
    null,
  );
  const [cityName, setCityName] = useState("Your Location");
  const menuRef = useRef<HTMLDivElement>(null);

  const {
    data: weatherJson,
    refetch,
    isLoading,
  } = useFetchWeather(coords?.lat ?? null, coords?.lon ?? null);

  const weatherData: WeatherData = weatherJson
    ? parseWeatherData(weatherJson, cityName)
    : { ...MOCK_WEATHER, city: cityName };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
          fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&format=json`,
          )
            .then((r) => r.json())
            .then((d) => {
              const city =
                d.address?.city ||
                d.address?.town ||
                d.address?.village ||
                d.address?.county ||
                "Your Location";
              setCityName(city);
            })
            .catch(() => {});
        },
        () => {
          setCoords({ lat: 51.5, lon: -0.12 });
          setCityName("London");
        },
      );
    }
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="relative min-h-screen overflow-y-auto">
      <div
        className="fixed inset-0 z-0"
        style={{
          backgroundImage:
            "url('/assets/generated/weather-bg.dim_1080x1920.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div
        className="fixed inset-0 z-0"
        style={{
          background:
            "linear-gradient(160deg, oklch(0.50 0.16 240 / 0.75) 0%, oklch(0.45 0.18 290 / 0.80) 100%)",
        }}
      />

      <div className="relative z-10 min-h-screen flex flex-col">
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between px-5 pt-12 pb-4"
        >
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌤️</span>
            <span className="text-white font-bold text-xl tracking-tight">
              WeatherVault
            </span>
          </div>
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              data-ocid="weather.menu.button"
              onClick={() => setMenuOpen((v) => !v)}
              className="w-10 h-10 rounded-full glass-card flex items-center justify-center text-white hover:bg-white/20 transition-colors"
            >
              <MoreVertical size={20} />
            </button>
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  data-ocid="weather.dropdown_menu"
                  initial={{ opacity: 0, scale: 0.92, y: -8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92, y: -8 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-12 w-48 bg-white rounded-2xl shadow-card-hover overflow-hidden z-50"
                >
                  <button
                    type="button"
                    data-ocid="weather.refresh.button"
                    onClick={() => {
                      setMenuOpen(false);
                      refetch();
                    }}
                    className="flex items-center gap-3 w-full px-4 py-3 text-sm text-foreground hover:bg-muted transition-colors"
                  >
                    <RefreshCw size={16} className="text-primary" />
                    Refresh
                  </button>
                  <div className="h-px bg-border" />
                  <button
                    type="button"
                    data-ocid="weather.private_access.button"
                    onClick={() => {
                      setMenuOpen(false);
                      onPrivateAccess();
                    }}
                    className="flex items-center gap-3 w-full px-4 py-3 text-sm text-foreground hover:bg-muted transition-colors"
                  >
                    <Lock size={16} className="text-secondary" />
                    City
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.header>

        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="px-5 pt-4 pb-8 text-center"
        >
          <div className="flex items-center justify-center gap-2 mb-1">
            <MapPin size={16} className="text-white/70" />
            <h1 className="text-white text-2xl font-bold tracking-tight">
              {weatherData.city}
            </h1>
          </div>
          <p className="text-white/70 text-sm mb-6">Today, {today}</p>

          <div className="flex items-center justify-center gap-6">
            <div>
              <div className="text-white font-black text-8xl leading-none tracking-tighter">
                {isLoading ? "--" : weatherData.temp}°
              </div>
              <div className="text-white/90 text-xl font-medium mt-2">
                {weatherData.condition}
              </div>
              <div className="text-white/70 text-sm mt-1">
                H:{weatherData.hi}° · L:{weatherData.lo}°
              </div>
            </div>
            <div className="text-7xl">{weatherData.emoji}</div>
          </div>

          <div className="flex items-center justify-center gap-4 mt-6">
            <div className="glass-card rounded-2xl px-4 py-3 flex items-center gap-2">
              <Wind size={16} className="text-white/70" />
              <div>
                <div className="text-white text-xs font-medium">
                  {weatherData.wind} km/h
                </div>
                <div className="text-white/60 text-xs">Wind</div>
              </div>
            </div>
            <div className="glass-card rounded-2xl px-4 py-3 flex items-center gap-2">
              <Droplets size={16} className="text-white/70" />
              <div>
                <div className="text-white text-xs font-medium">
                  {weatherData.humidity}%
                </div>
                <div className="text-white/60 text-xs">Humidity</div>
              </div>
            </div>
            <div className="glass-card rounded-2xl px-4 py-3 flex items-center gap-2">
              <Thermometer size={16} className="text-white/70" />
              <div>
                <div className="text-white text-xs font-medium">
                  {weatherData.feelsLike}°
                </div>
                <div className="text-white/60 text-xs">Feels Like</div>
              </div>
            </div>
          </div>
        </motion.section>

        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex-1 bg-white/95 rounded-t-[2.5rem] pt-6 pb-10 px-5"
        >
          <section className="mb-6">
            <h2 className="font-bold text-foreground text-base mb-3">
              Hour-by-Hour Forecast
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
              {weatherData.hourly.map((h) => (
                <div
                  key={h.time}
                  className="flex-shrink-0 rounded-2xl shadow-card px-3 py-4 flex flex-col items-center gap-1 min-w-[64px]"
                  style={{
                    background:
                      h.time === "Now"
                        ? "linear-gradient(135deg, oklch(0.60 0.13 240 / 0.12), oklch(0.57 0.15 290 / 0.12))"
                        : "white",
                    border:
                      h.time === "Now"
                        ? "1.5px solid oklch(0.60 0.13 240 / 0.3)"
                        : "1px solid oklch(0.90 0.01 250)",
                  }}
                >
                  <span className="text-muted-foreground text-xs font-medium">
                    {h.time}
                  </span>
                  <span className="text-2xl">{h.emoji}</span>
                  <span className="text-foreground text-sm font-bold">
                    {h.temp}°
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-bold text-foreground text-base mb-3">
              7-Day Forecast
            </h2>
            <div className="flex flex-col gap-2">
              {weatherData.daily.map((d) => (
                <div
                  key={d.day}
                  className="flex items-center justify-between bg-white rounded-2xl shadow-card px-4 py-3 border border-border"
                >
                  <span className="text-foreground font-medium text-sm w-12">
                    {d.day}
                  </span>
                  <span className="text-2xl">{d.emoji}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-foreground font-bold text-sm">
                      {d.hi}°
                    </span>
                    <span className="text-muted-foreground text-sm">
                      {d.lo}°
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="mt-8 text-center">
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()}. Built with ❤️ using{" "}
              <a
                href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                caffeine.ai
              </a>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
