import React, { useState } from 'react';
import {
  Droplets,
  Sun,
  Moon,
  CloudSun,
  Volume2,
  VolumeX,
  ChevronDown,
  ChevronUp,
  RotateCw,
  Sparkles,
  CloudRain,
  Eye,
  Wind,
} from 'lucide-react';
import { CameraPreset, PlantStatus, WeatherData } from '../types/terrarium';

interface ControlDockProps {
  plantStatus: PlantStatus;
  weather: WeatherData;
  timeOfDay: number;
  setTimeOfDay: (time: number) => void;
  isAutoTime: boolean;
  setIsAutoTime: (val: boolean) => void;
  isAutoRotate: boolean;
  setIsAutoRotate: (val: boolean) => void;
  audioMuted: boolean;
  toggleAudioMute: () => void;
  activePreset: CameraPreset;
  onSelectPreset: (preset: CameraPreset) => void;
  onWaterPlant: () => void;
  onOpenWeatherModal: () => void;
  onShakeTree: () => void;
  onWindGust: () => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  plantStatus,
  weather,
  timeOfDay,
  setTimeOfDay,
  isAutoTime,
  setIsAutoTime,
  isAutoRotate,
  setIsAutoRotate,
  audioMuted,
  toggleAudioMute,
  activePreset,
  onSelectPreset,
  onWaterPlant,
  onOpenWeatherModal,
  onShakeTree,
  onWindGust,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'vitality' | 'cycle' | 'camera'>('vitality');

  const hours = Math.floor(timeOfDay);
  const minutes = Math.floor((timeOfDay - hours) * 60);
  const timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

  const getPlantStateColor = (state: string) => {
    switch (state) {
      case 'thriving': return 'text-emerald-400 bg-emerald-950/60 border-emerald-800/80';
      case 'healthy': return 'text-green-400 bg-green-950/60 border-green-800/80';
      case 'thirsty': return 'text-amber-400 bg-amber-950/60 border-amber-800/80';
      case 'withered': return 'text-orange-400 bg-orange-950/60 border-orange-800/80';
      case 'dead': return 'text-slate-400 bg-slate-900 border-slate-700';
      default: return 'text-emerald-400 bg-emerald-950/60 border-emerald-800/80';
    }
  };

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 z-30 transition-transform duration-300 ease-out ${
        isCollapsed ? 'translate-y-[calc(100%-38px)]' : 'translate-y-0'
      }`}
      style={{
        bottom: '20px',
        width: 'min(940px, 94vw)',
      }}
    >
      {/* Collapse / Expand Toggle Button */}
      <div className="flex justify-center mb-1">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center gap-1.5 px-3 py-1 bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-white rounded-full text-xs font-medium shadow-lg transition-colors cursor-pointer"
          title="Toggle Cinema Mode (H)"
        >
          {isCollapsed ? (
            <>
              <ChevronUp size={14} />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown size={14} />
              <span>Cinema Mode</span>
            </>
          )}
        </button>
      </div>

      {/* Main Glassmorphic Dock Container */}
      <div className="bg-slate-900/95 border border-slate-700/80 rounded-2xl shadow-2xl p-3 sm:p-4 text-slate-100 backdrop-blur-md">
        {/* Top Dock Bar: Quick Telemetry & Nav Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          {/* Plant Health & Hydration Glance */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-300">Tree Health</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border capitalize ${getPlantStateColor(plantStatus.state)}`}>
                {plantStatus.state}
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <span className="text-xs text-slate-400">Hydration:</span>
              <div className="w-20 bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-700">
                <div
                  className={`h-full transition-all duration-300 ${
                    plantStatus.hydration > 50
                      ? 'bg-emerald-500'
                      : plantStatus.hydration > 25
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${plantStatus.hydration}%` }}
                />
              </div>
              <span className="text-xs font-mono-numbers text-slate-300">{Math.round(plantStatus.hydration)}%</span>
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="flex items-center gap-1 p-1 bg-slate-950/70 border border-slate-800 rounded-xl">
            <button
              onClick={() => setActiveTab('vitality')}
              className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                activeTab === 'vitality'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Vitality & Care
            </button>
            <button
              onClick={() => setActiveTab('cycle')}
              className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                activeTab === 'cycle'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Atmosphere & Sun
            </button>
            <button
              onClick={() => setActiveTab('camera')}
              className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                activeTab === 'camera'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Views
            </button>
          </div>

          {/* Audio, Wind & Orbit Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={onWindGust}
              className="p-2 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Trigger Wind Gust (W)"
            >
              <Wind size={16} className="text-teal-300" />
            </button>

            <button
              onClick={toggleAudioMute}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                audioMuted
                  ? 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white'
                  : 'bg-emerald-950/40 border-emerald-700/60 text-emerald-400 hover:bg-emerald-900/50'
              }`}
              title={audioMuted ? 'Unmute Nature Sounds' : 'Mute Sounds'}
            >
              {audioMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>

            <button
              onClick={() => setIsAutoRotate(!isAutoRotate)}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                isAutoRotate
                  ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-400'
                  : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white'
              }`}
              title={isAutoRotate ? 'Pause Orbit Rotation' : 'Resume Auto Orbit'}
            >
              <RotateCw size={16} />
            </button>
          </div>
        </div>

        {/* Tab 1: Vitality & Care */}
        {activeTab === 'vitality' && (
          <div className="pt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                onClick={onWaterPlant}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-lg shadow-emerald-950/50 hover:shadow-emerald-900/70 transition-all cursor-pointer active:scale-95"
              >
                <Droplets size={16} className="text-cyan-200" />
                <span>
                  {plantStatus.state === 'dead' || plantStatus.state === 'withered'
                    ? 'Revive Terrarium'
                    : 'Water Plant'}
                </span>
              </button>

              <button
                onClick={onShakeTree}
                className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-slate-200 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                title="Trigger spring sway & leaf rustle"
              >
                <Sparkles size={14} className="text-pink-300" />
                <span>Sway Tree</span>
              </button>

              <button
                onClick={onWindGust}
                className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-slate-200 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                title="Trigger dynamic atmospheric wind gust"
              >
                <Wind size={14} className="text-teal-300" />
                <span>Wind Gust</span>
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="hidden md:inline">Click tree to sway · Click pond to ripple</span>
              <span className="font-mono-numbers">Waters: {plantStatus.totalWaters}</span>
            </div>
          </div>
        )}

        {/* Tab 2: Atmosphere & Day-Night Cycle */}
        {activeTab === 'cycle' && (
          <div className="pt-3 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-white">Time:</span>
                <span className="text-xs font-mono-numbers text-emerald-400 bg-slate-950/70 px-2 py-0.5 rounded-md border border-slate-800">
                  {timeStr}
                </span>
                <button
                  onClick={() => setIsAutoTime(!isAutoTime)}
                  className={`text-[11px] px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                    isAutoTime
                      ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-300'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  {isAutoTime ? 'Auto Running' : 'Paused'}
                </button>
              </div>

              {/* Quick Time Presets */}
              <div className="flex items-center gap-1.5">
                {[
                  { label: 'Dawn', hour: 6, icon: Sun },
                  { label: 'Noon', hour: 12, icon: CloudSun },
                  { label: 'Sunset', hour: 18.5, icon: Sun },
                  { label: 'Night', hour: 23, icon: Moon },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() => {
                      setTimeOfDay(preset.hour);
                      setIsAutoTime(false);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>

              {/* Weather Trigger Badge */}
              <button
                onClick={onOpenWeatherModal}
                className="flex items-center gap-1.5 px-3 py-1 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-200 transition-colors cursor-pointer"
              >
                <CloudRain size={13} className="text-cyan-300" />
                <span>{weather.cityName}: {weather.conditionText} ({weather.temperature}°C)</span>
              </button>
            </div>

            <input
              type="range"
              min="0"
              max="24"
              step="0.1"
              value={timeOfDay}
              onChange={(e) => {
                setTimeOfDay(parseFloat(e.target.value));
                setIsAutoTime(false);
              }}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
          </div>
        )}

        {/* Tab 3: Camera Presets */}
        {activeTab === 'camera' && (
          <div className="pt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {[
                { id: 'overview', label: 'Panoramic Orbit' },
                { id: 'tree', label: 'Central Tree' },
                { id: 'waterfall', label: 'Waterfall Grotto' },
                { id: 'canopy', label: 'Top-Down Zen' },
              ].map((cam) => (
                <button
                  key={cam.id}
                  onClick={() => onSelectPreset(cam.id as CameraPreset)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    activePreset === cam.id
                      ? 'bg-emerald-950/40 border-emerald-600/70 text-emerald-300'
                      : 'bg-slate-800/70 hover:bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  <Eye size={13} />
                  <span>{cam.label}</span>
                </button>
              ))}
            </div>

            <div className="text-[11px] text-slate-400">
              Drag to freely orbit · Scroll to zoom
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
