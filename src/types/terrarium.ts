export type WeatherType = 'clear' | 'clouds' | 'rain' | 'thunderstorm' | 'snow' | 'mist';

export interface WeatherData {
  type: WeatherType;
  temperature: number; // in Celsius
  conditionText: string;
  cityName: string;
  humidity: number; // 0-100%
  windSpeed: number; // m/s
  cloudsPercent: number; // 0-100%
  isLiveApi: boolean;
}

export type PlantState = 'thriving' | 'healthy' | 'thirsty' | 'withered' | 'dead';

export interface PlantStatus {
  hydration: number; // 0 - 100
  health: number; // 0 - 100
  state: PlantState;
  lastWatered: number; // timestamp
  blossomCount: number;
  totalWaters: number;
}

export type CameraPreset = 'overview' | 'tree' | 'waterfall' | 'canopy';

export interface EcosystemControls {
  timeOfDay: number; // 0 - 24 hours
  timeSpeed: number; // 1x, 2x, 5x, 0 = paused
  isAutoTime: boolean;
  isAutoRotate: boolean;
  orbitSpeed: number;
  audioMuted: boolean;
  audioVolume: number;
  activePreset: CameraPreset;
  selectedCity: string;
}
