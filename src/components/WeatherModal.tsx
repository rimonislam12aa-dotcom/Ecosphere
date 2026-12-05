import React, { useState } from 'react';
import { WeatherData } from '../types/terrarium';
import { X, CloudRain, Sun, CloudLightning, Snowflake, Cloud, Wind, Search, Key } from 'lucide-react';

interface WeatherModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentWeather: WeatherData;
  onSelectWeather: (cityName: string, apiKey?: string) => Promise<void>;
  isLoading: boolean;
}

const GLOBAL_PRESETS = [
  { city: 'Tokyo', desc: 'Sunny & Crisp', icon: Sun, temp: 19 },
  { city: 'London', desc: 'Light Rain', icon: CloudRain, temp: 13 },
  { city: 'Honolulu', desc: 'Tropical Sunshine', icon: Sun, temp: 27 },
  { city: 'Reykjavik', desc: 'Gentle Snowfall', icon: Snowflake, temp: -2 },
  { city: 'Singapore', desc: 'Thunderstorm', icon: CloudLightning, temp: 30 },
  { city: 'San Francisco', desc: 'Coastal Mist', icon: Wind, temp: 16 },
  { city: 'Paris', desc: 'Overcast Sky', icon: Cloud, temp: 17 },
];

export const WeatherModal: React.FC<WeatherModalProps> = ({
  isOpen,
  onClose,
  currentWeather,
  onSelectWeather,
  isLoading,
}) => {
  const [inputCity, setInputCity] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);

  if (!isOpen) return null;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCity.trim()) return;
    onSelectWeather(inputCity.trim(), apiKey.trim() || undefined);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-6 text-slate-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-lg font-semibold text-white tracking-tight">Ecosystem Atmosphere</h3>
            <p className="text-xs text-slate-400 mt-0.5">Real-time weather & OpenWeatherMap synchronization</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search City Input */}
        <form onSubmit={handleSearchSubmit} className="mt-4">
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Search Any City Worldwide
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="e.g. Kyoto, Seattle, Oslo, Bali..."
                value={inputCity}
                onChange={(e) => setInputCity(e.target.value)}
                className="w-full bg-slate-800/90 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !inputCity.trim()}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold tracking-wide transition-colors whitespace-nowrap"
            >
              <Search size={14} />
              {isLoading ? 'Syncing...' : 'Sync'}
            </button>
          </div>
        </form>

        {/* Optional OpenWeatherMap API Key */}
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowKeyInput(!showKeyInput)}
            className="text-xs text-slate-400 hover:text-emerald-400 flex items-center gap-1.5 transition-colors"
          >
            <Key size={12} />
            <span>{showKeyInput ? 'Hide API Key option' : 'Add custom OpenWeatherMap API Key (Optional)'}</span>
          </button>

          {showKeyInput && (
            <div className="mt-2 p-3 bg-slate-950/70 border border-slate-800 rounded-xl">
              <label className="block text-[11px] text-slate-400 mb-1">
                OpenWeatherMap API Key
              </label>
              <input
                type="password"
                placeholder="Paste key here (fallback simulation runs automatically without key)"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-hidden focus:border-emerald-500"
              />
            </div>
          )}
        </div>

        {/* Global Weather Presets */}
        <div className="mt-5">
          <div className="text-xs font-medium text-slate-300 mb-2">
            Preset Microclimates
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {GLOBAL_PRESETS.map((preset) => {
              const Icon = preset.icon;
              const isCurrent = currentWeather.cityName === preset.city;
              return (
                <button
                  key={preset.city}
                  type="button"
                  onClick={() => {
                    onSelectWeather(preset.city, apiKey.trim() || undefined);
                  }}
                  className={`flex flex-col text-left p-2.5 rounded-xl border transition-all ${
                    isCurrent
                      ? 'bg-emerald-950/40 border-emerald-500/70 text-emerald-200'
                      : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60 text-slate-200 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-1">
                    <span className="text-xs font-semibold">{preset.city}</span>
                    <Icon size={14} className={isCurrent ? 'text-emerald-400' : 'text-slate-400'} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate max-w-[90px]">{preset.desc}</span>
                    <span className="font-mono-numbers">{preset.temp}°C</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Current Active Info Footer */}
        <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Active: <strong className="text-white">{currentWeather.cityName}</strong> ({currentWeather.conditionText})</span>
          <span className="font-mono-numbers">{currentWeather.temperature}°C · {currentWeather.humidity}% Hum</span>
        </div>
      </div>
    </div>
  );
};
