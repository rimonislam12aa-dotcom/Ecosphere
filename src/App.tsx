import React, { useState, useEffect, useCallback } from 'react';
import { EcoSphereCanvas } from './components/EcoSphereCanvas';
import { ControlDock } from './components/ControlDock';
import { HeaderBar } from './components/HeaderBar';
import { WeatherModal } from './components/WeatherModal';
import { CameraPreset, PlantStatus, WeatherData } from './types/terrarium';
import { proceduralAudio } from './audio/proceduralAudio';

export default function App() {
  // 1. Atmosphere & Weather State
  const [weather, setWeather] = useState<WeatherData>({
    type: 'clear',
    temperature: 22,
    conditionText: 'Crisp Sunshine',
    cityName: 'EcoSphere Island',
    humidity: 52,
    windSpeed: 3.2,
    cloudsPercent: 15,
    isLiveApi: false,
  });
  const [isWeatherModalOpen, setIsWeatherModalOpen] = useState(false);
  const [isWeatherLoading, setIsWeatherLoading] = useState(false);

  // 2. Solar Day-Night Cycle State
  const [timeOfDay, setTimeOfDay] = useState<number>(11.5);
  const [isAutoTime, setIsAutoTime] = useState<boolean>(true);

  // 3. Camera & Controls State
  const [isAutoRotate, setIsAutoRotate] = useState<boolean>(true);
  const [activePreset, setActivePreset] = useState<CameraPreset>('overview');

  // 4. Plant Vitality & Health State
  const [plantStatus, setPlantStatus] = useState<PlantStatus>({
    hydration: 75,
    health: 88,
    state: 'thriving',
    lastWatered: Date.now(),
    blossomCount: 24,
    totalWaters: 0,
  });

  // Action triggers
  const [wateringTriggerCount, setWateringTriggerCount] = useState(0);
  const [shakeTreeTriggerCount, setShakeTreeTriggerCount] = useState(0);
  const [windGustTriggerCount, setWindGustTriggerCount] = useState(0);

  // 5. Audio State
  const [audioMuted, setAudioMuted] = useState(false);

  const toggleAudioMute = useCallback(() => {
    setAudioMuted((prev) => {
      const next = !prev;
      proceduralAudio.setMuted(next);
      return next;
    });
  }, []);

  // Water Plant Handler
  const handleWaterPlant = useCallback(() => {
    proceduralAudio.resume();

    setPlantStatus((prev) => {
      const newHydration = Math.min(100, prev.hydration + 35);
      const wasDead = prev.state === 'dead' || prev.state === 'withered';
      const newHealth = wasDead ? 45 : Math.min(100, prev.health + 20);

      return {
        ...prev,
        hydration: newHydration,
        health: newHealth,
        lastWatered: Date.now(),
        totalWaters: prev.totalWaters + 1,
      };
    });

    setWateringTriggerCount((c) => c + 1);
  }, []);

  // Shake Tree Handler
  const handleShakeTree = useCallback(() => {
    proceduralAudio.resume();
    setShakeTreeTriggerCount((c) => c + 1);
  }, []);

  // Wind Gust Handler
  const handleWindGust = useCallback(() => {
    proceduralAudio.resume();
    setWindGustTriggerCount((c) => c + 1);
  }, []);

  // Select Weather / City Handler
  const handleSelectWeather = useCallback(async (cityName: string, apiKey?: string) => {
    setIsWeatherLoading(true);
    try {
      if (apiKey && apiKey.trim().length > 5) {
        const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cityName)}&units=metric&appid=${apiKey.trim()}`;
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          const weatherId = json.weather?.[0]?.id || 800;
          let type: WeatherData['type'] = 'clear';
          if (weatherId >= 200 && weatherId < 300) type = 'thunderstorm';
          else if (weatherId >= 300 && weatherId < 600) type = 'rain';
          else if (weatherId >= 600 && weatherId < 700) type = 'snow';
          else if (weatherId >= 700 && weatherId < 800) type = 'mist';
          else if (weatherId === 800) type = 'clear';
          else type = 'clouds';

          setWeather({
            type,
            temperature: Math.round(json.main.temp),
            conditionText: json.weather?.[0]?.description || 'Clear Sky',
            cityName: json.name || cityName,
            humidity: json.main.humidity ?? 50,
            windSpeed: json.wind?.speed ?? 3.5,
            cloudsPercent: json.clouds?.all ?? 20,
            isLiveApi: true,
          });
          setIsWeatherModalOpen(false);
          setIsWeatherLoading(false);
          return;
        }
      }

      const presets: Record<string, Partial<WeatherData>> = {
        'Tokyo': { type: 'clear', temperature: 19, conditionText: 'Sunny & Pleasant', humidity: 48, windSpeed: 2.8, cloudsPercent: 15 },
        'London': { type: 'rain', temperature: 13, conditionText: 'Intermittent Light Rain', humidity: 82, windSpeed: 4.5, cloudsPercent: 85 },
        'Honolulu': { type: 'clear', temperature: 27, conditionText: 'Tropical Sunshine', humidity: 62, windSpeed: 5.2, cloudsPercent: 20 },
        'Reykjavik': { type: 'snow', temperature: -2, conditionText: 'Crystalline Snowfall', humidity: 78, windSpeed: 6.8, cloudsPercent: 90 },
        'Singapore': { type: 'thunderstorm', temperature: 30, conditionText: 'Tropical Thunderstorm', humidity: 90, windSpeed: 7.5, cloudsPercent: 95 },
        'San Francisco': { type: 'mist', temperature: 16, conditionText: 'Pacific Coastal Fog', humidity: 88, windSpeed: 4.0, cloudsPercent: 60 },
        'Paris': { type: 'clouds', temperature: 17, conditionText: 'Overcast & Soft Breeze', humidity: 65, windSpeed: 3.1, cloudsPercent: 70 },
      };

      const matched = presets[cityName] || {
        type: 'clear',
        temperature: 21,
        conditionText: 'Fair Weather',
        humidity: 50,
        windSpeed: 3.0,
        cloudsPercent: 20,
      };

      setWeather({
        type: matched.type || 'clear',
        temperature: matched.temperature ?? 20,
        conditionText: matched.conditionText || 'Fair Weather',
        cityName,
        humidity: matched.humidity ?? 55,
        windSpeed: matched.windSpeed ?? 3.5,
        cloudsPercent: matched.cloudsPercent ?? 25,
        isLiveApi: false,
      });
      setIsWeatherModalOpen(false);
    } catch (err) {
      console.warn('Weather fetch error:', err);
    } finally {
      setIsWeatherLoading(false);
    }
  }, []);

  // Keyboard Shortcuts: Space to water, T to sway, W for wind gust
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleWaterPlant();
      } else if (e.key === 't' || e.key === 'T') {
        handleShakeTree();
      } else if (e.key === 'w' || e.key === 'W') {
        handleWindGust();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleWaterPlant, handleShakeTree, handleWindGust]);

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-slate-950 font-sans">
      {/* 3D WebGL Canvas Viewport */}
      <EcoSphereCanvas
        weather={weather}
        timeOfDay={timeOfDay}
        setTimeOfDay={setTimeOfDay}
        isAutoTime={isAutoTime}
        isAutoRotate={isAutoRotate}
        activePreset={activePreset}
        plantStatus={plantStatus}
        setPlantStatus={setPlantStatus}
        wateringTriggerCount={wateringTriggerCount}
        shakeTreeTriggerCount={shakeTreeTriggerCount}
        windGustTriggerCount={windGustTriggerCount}
      />

      {/* Top Navigation Bar */}
      <HeaderBar
        weather={weather}
        plantStatus={plantStatus}
        onOpenWeatherModal={() => setIsWeatherModalOpen(true)}
        onWaterPlant={handleWaterPlant}
      />

      {/* Unified Bottom Control Dock */}
      <ControlDock
        plantStatus={plantStatus}
        weather={weather}
        timeOfDay={timeOfDay}
        setTimeOfDay={setTimeOfDay}
        isAutoTime={isAutoTime}
        setIsAutoTime={setIsAutoTime}
        isAutoRotate={isAutoRotate}
        setIsAutoRotate={setIsAutoRotate}
        audioMuted={audioMuted}
        toggleAudioMute={toggleAudioMute}
        activePreset={activePreset}
        onSelectPreset={setActivePreset}
        onWaterPlant={handleWaterPlant}
        onOpenWeatherModal={() => setIsWeatherModalOpen(true)}
        onShakeTree={handleShakeTree}
        onWindGust={handleWindGust}
      />

      {/* Weather & Microclimate Synchronization Modal */}
      <WeatherModal
        isOpen={isWeatherModalOpen}
        onClose={() => setIsWeatherModalOpen(false)}
        currentWeather={weather}
        onSelectWeather={handleSelectWeather}
        isLoading={isWeatherLoading}
      />
    </div>
  );
}
