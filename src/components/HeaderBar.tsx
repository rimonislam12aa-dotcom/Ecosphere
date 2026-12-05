import React from 'react';
import { Droplets, CloudSun } from 'lucide-react';
import { PlantStatus, WeatherData } from '../types/terrarium';

interface HeaderBarProps {
  weather: WeatherData;
  plantStatus: PlantStatus;
  onOpenWeatherModal: () => void;
  onWaterPlant: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  weather,
  plantStatus,
  onOpenWeatherModal,
  onWaterPlant,
}) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 pointer-events-none">
      {/* Zone 1: Single text element wordmark */}
      <div className="flex items-center gap-2 pointer-events-auto">
        <a href="/" className="text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 drop-shadow-md">
          EcoSphere
        </a>
        <span className="hidden sm:inline text-xs text-slate-300/80 drop-shadow-xs font-normal">
          · 3D Virtual Terrarium
        </span>
      </div>

      {/* Zone 2: Clean unboxed atmospheric status */}
      <div className="hidden md:flex items-center gap-2 text-xs text-slate-200 pointer-events-auto bg-slate-950/60 border border-slate-800/80 px-3.5 py-1.5 rounded-full backdrop-blur-md shadow-lg">
        <span className="font-medium text-emerald-400">{weather.cityName}</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span>{weather.conditionText}</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span className="font-mono-numbers">{weather.temperature}°C</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span className="capitalize">{plantStatus.state}</span>
      </div>

      {/* Zone 3: Quick interactive triggers */}
      <div className="flex items-center gap-2 pointer-events-auto">
        <button
          onClick={onOpenWeatherModal}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700/80 rounded-xl text-xs font-medium backdrop-blur-sm transition-colors cursor-pointer shadow-md"
        >
          <CloudSun size={14} className="text-amber-300" />
          <span className="hidden sm:inline">Weather</span>
        </button>

        <button
          onClick={onWaterPlant}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-md transition-colors cursor-pointer"
        >
          <Droplets size={14} className="text-cyan-200" />
          <span>Water</span>
        </button>
      </div>
    </header>
  );
};
