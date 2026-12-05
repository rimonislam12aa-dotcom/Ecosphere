import * as THREE from 'three';
import { WeatherData, WeatherType } from '../types/terrarium';
import { proceduralAudio } from '../audio/proceduralAudio';
import { TerrariumMaterials } from './materials';

export interface WeatherSystem {
  group: THREE.Group;
  rainLines: THREE.LineSegments;
  snowParticles: THREE.Points;
  sunbeamMesh: THREE.Mesh;
  pollenParticles: THREE.Points;
  rainbowMesh: THREE.Mesh;
  lightningLight: THREE.PointLight;
  lightningBolt: THREE.LineSegments;
  splashRipples: THREE.InstancedMesh;
  wetness: number; // 0 to 1
  snowCover: number; // 0 to 1
  setWeather: (data: WeatherData) => void;
  update: (elapsed: number, delta: number, materials?: TerrariumMaterials) => void;
  triggerLightningStrike: () => void;
  fetchOpenWeatherMap: (cityName: string, apiKey?: string) => Promise<WeatherData>;
}

export function createWeatherSystem(): WeatherSystem {
  const weatherGroup = new THREE.Group();
  weatherGroup.name = 'WeatherSystem';

  // -------------------------------------------------------------
  // 1. Realistic Directional Rain Streaks (LineSegments with motion blur)
  // -------------------------------------------------------------
  const rainCount = 1400;
  const rainLinePositions = new Float32Array(rainCount * 2 * 3); // 2 vertices per line (start & end)
  const rainBasePositions: THREE.Vector3[] = [];
  const rainSpeeds: number[] = [];

  for (let i = 0; i < rainCount; i++) {
    const x = (Math.random() - 0.5) * 16;
    const y = Math.random() * 16;
    const z = (Math.random() - 0.5) * 16;
    rainBasePositions.push(new THREE.Vector3(x, y, z));
    rainSpeeds.push(0.35 + Math.random() * 0.2);

    const i6 = i * 6;
    // Start vertex
    rainLinePositions[i6] = x;
    rainLinePositions[i6 + 1] = y;
    rainLinePositions[i6 + 2] = z;
    // End vertex (streak tail)
    rainLinePositions[i6 + 3] = x;
    rainLinePositions[i6 + 4] = y - 0.45;
    rainLinePositions[i6 + 5] = z;
  }

  const rainGeom = new THREE.BufferGeometry();
  rainGeom.setAttribute('position', new THREE.BufferAttribute(rainLinePositions, 3));

  const rainLineMat = new THREE.LineBasicMaterial({
    color: 0xc7d2fe, // Soft blue-white
    transparent: true,
    opacity: 0.0, // Driven dynamically
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rainLines = new THREE.LineSegments(rainGeom, rainLineMat);
  weatherGroup.add(rainLines);

  // -------------------------------------------------------------
  // 2. Surface Impact Splash Rings / Ripples
  // -------------------------------------------------------------
  const maxSplashes = 60;
  const ringGeom = new THREE.RingGeometry(0.04, 0.16, 12);
  ringGeom.rotateX(-Math.PI / 2); // Flat horizontal on ground/water
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const splashRipples = new THREE.InstancedMesh(ringGeom, ringMat, maxSplashes);
  splashRipples.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  interface SplashInstance {
    x: number;
    y: number;
    z: number;
    scale: number;
    opacity: number;
    active: boolean;
  }
  const splashPool: SplashInstance[] = [];
  const dummyMatrix = new THREE.Matrix4();

  for (let i = 0; i < maxSplashes; i++) {
    splashPool.push({ x: 0, y: 1.15, z: 0, scale: 0, opacity: 0, active: false });
    dummyMatrix.makeScale(0, 0, 0);
    splashRipples.setMatrixAt(i, dummyMatrix);
  }
  splashRipples.instanceMatrix.needsUpdate = true;
  weatherGroup.add(splashRipples);

  const spawnSplash = (x: number, y: number, z: number) => {
    // Find inactive or oldest splash
    const available = splashPool.find((s) => !s.active) || splashPool[0];
    available.x = x;
    available.y = y;
    available.z = z;
    available.scale = 0.2;
    available.opacity = 0.7;
    available.active = true;
  };

  // -------------------------------------------------------------
  // 3. Realistic Tumbling Snowflakes with Turbulence & Spin
  // -------------------------------------------------------------
  const snowCount = 1200;
  const snowGeom = new THREE.BufferGeometry();
  const snowPositions = new Float32Array(snowCount * 3);
  const snowVelocities: { vx: number; vy: number; vz: number; rotSpeed: number; phase: number }[] = [];

  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 16;
    snowPositions[i * 3 + 1] = Math.random() * 15;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 16;

    snowVelocities.push({
      vx: (Math.random() - 0.5) * 0.015,
      vy: -0.02 - Math.random() * 0.025,
      vz: (Math.random() - 0.5) * 0.015,
      rotSpeed: 0.5 + Math.random() * 2.0,
      phase: Math.random() * Math.PI * 2,
    });
  }
  snowGeom.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));

  const snowMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.17,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const snowParticles = new THREE.Points(snowGeom, snowMat);
  weatherGroup.add(snowParticles);

  // -------------------------------------------------------------
  // 4. Sunshine Golden Hour Beams & Dancing Pollen / Dandelion Motes
  // -------------------------------------------------------------
  const sunbeamGeom = new THREE.CylinderGeometry(0.8, 7.5, 14, 16, 1, true);
  sunbeamGeom.rotateX(Math.PI / 4);
  sunbeamGeom.translate(0, 5, -4);
  const sunbeamMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sunbeamMesh = new THREE.Mesh(sunbeamGeom, sunbeamMat);
  weatherGroup.add(sunbeamMesh);

  // Floating golden pollen / dandelion motes
  const pollenCount = 70;
  const pollenGeom = new THREE.BufferGeometry();
  const pollenPositions = new Float32Array(pollenCount * 3);

  for (let i = 0; i < pollenCount; i++) {
    pollenPositions[i * 3] = (Math.random() - 0.5) * 8.0;
    pollenPositions[i * 3 + 1] = 1.2 + Math.random() * 3.5;
    pollenPositions[i * 3 + 2] = (Math.random() - 0.5) * 8.0;
  }
  pollenGeom.setAttribute('position', new THREE.BufferAttribute(pollenPositions, 3));

  const pollenMat = new THREE.PointsMaterial({
    color: 0xfde047, // Golden shimmer
    size: 0.12,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pollenParticles = new THREE.Points(pollenGeom, pollenMat);
  weatherGroup.add(pollenParticles);

  // -------------------------------------------------------------
  // 5. Prismatic Waterfall Rainbow Arch in Sunshine
  // -------------------------------------------------------------
  const rainbowGeom = new THREE.TorusGeometry(2.4, 0.22, 12, 32, Math.PI);
  rainbowGeom.rotateZ(Math.PI / 6);
  rainbowGeom.rotateY(-Math.PI / 5);
  rainbowGeom.translate(4.6, 0.2, 0.8);

  // Procedural rainbow canvas texture
  const rainbowCanvas = document.createElement('canvas');
  rainbowCanvas.width = 64;
  rainbowCanvas.height = 256;
  const rbCtx = rainbowCanvas.getContext('2d')!;
  const rbGrad = rbCtx.createLinearGradient(0, 0, 64, 0);
  rbGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
  rbGrad.addColorStop(0.2, 'rgba(239, 68, 68, 0.45)');  // Red
  rbGrad.addColorStop(0.35, 'rgba(249, 115, 22, 0.4)'); // Orange
  rbGrad.addColorStop(0.5, 'rgba(234, 179, 8, 0.45)');  // Yellow
  rbGrad.addColorStop(0.65, 'rgba(34, 197, 94, 0.4)');  // Green
  rbGrad.addColorStop(0.8, 'rgba(56, 189, 248, 0.45)'); // Blue
  rbGrad.addColorStop(0.95, 'rgba(168, 85, 247, 0.4)'); // Violet
  rbGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
  rbCtx.fillStyle = rbGrad;
  rbCtx.fillRect(0, 0, 64, 256);

  const rainbowTex = new THREE.CanvasTexture(rainbowCanvas);
  const rainbowMat = new THREE.MeshBasicMaterial({
    map: rainbowTex,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rainbowMesh = new THREE.Mesh(rainbowGeom, rainbowMat);
  weatherGroup.add(rainbowMesh);

  // -------------------------------------------------------------
  // 6. Branching 3D Lightning Bolt & Flash Light
  // -------------------------------------------------------------
  const lightningLight = new THREE.PointLight(0xa5b4fc, 0, 45, 1.2);
  lightningLight.position.set(0, 11, 0);
  weatherGroup.add(lightningLight);

  // Procedural jagged lightning bolt segments
  const boltSegments = 16;
  const boltPositions = new Float32Array(boltSegments * 2 * 3);
  const boltGeom = new THREE.BufferGeometry();
  boltGeom.setAttribute('position', new THREE.BufferAttribute(boltPositions, 3));

  const boltMat = new THREE.LineBasicMaterial({
    color: 0xe0e7ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    linewidth: 2,
  });
  const lightningBolt = new THREE.LineSegments(boltGeom, boltMat);
  weatherGroup.add(lightningBolt);

  const generateLightningPath = (originX: number, originZ: number) => {
    const pos = boltGeom.attributes.position as THREE.BufferAttribute;
    let cx = originX;
    let cy = 13.0;
    let cz = originZ;

    for (let i = 0; i < boltSegments; i++) {
      const i6 = i * 6;
      pos.setXYZ(i6 / 3, cx, cy, cz);

      // Jagged zig-zag down towards the island
      cx += (Math.random() - 0.5) * 1.8;
      cy -= 0.7 + Math.random() * 0.4;
      cz += (Math.random() - 0.5) * 1.8;

      pos.setXYZ(i6 / 3 + 1, cx, cy, cz);
    }
    pos.needsUpdate = true;
  };

  // State
  let currentWeather: WeatherData = {
    type: 'clear',
    temperature: 22,
    conditionText: 'Clear Sunshine',
    cityName: 'EcoSphere Island',
    humidity: 55,
    windSpeed: 3.2,
    cloudsPercent: 10,
    isLiveApi: false,
  };

  let wetness = 0; // 0 to 1
  let snowCover = 0; // 0 to 1
  let lightningTimer = 4.0;
  let isFlashing = false;

  const setWeather = (data: WeatherData) => {
    currentWeather = data;
    proceduralAudio.updateEnvironment(12, data.type, data.windSpeed);
  };

  const triggerLightningStrike = () => {
    const originX = (Math.random() - 0.5) * 10;
    const originZ = (Math.random() - 0.5) * 10;
    generateLightningPath(originX, originZ);

    boltMat.opacity = 1.0;
    lightningLight.intensity = 5.5 + Math.random() * 3.5;
    lightningLight.position.set(originX, 10, originZ);

    // Realistic delayed thunder rumble
    setTimeout(() => {
      proceduralAudio.playThunder();
    }, 250 + Math.random() * 350);

    // Strobe flicker
    setTimeout(() => {
      lightningLight.intensity = 1.8;
      boltMat.opacity = 0.5;
      setTimeout(() => {
        lightningLight.intensity = 4.2;
        boltMat.opacity = 0.9;
        setTimeout(() => {
          lightningLight.intensity = 0;
          boltMat.opacity = 0;
        }, 50);
      }, 40);
    }, 80);
  };

  // Update Loop
  const update = (elapsed: number, delta: number, materials?: TerrariumMaterials) => {
    const isRain = currentWeather.type === 'rain' || currentWeather.type === 'thunderstorm';
    const isSnow = currentWeather.type === 'snow';
    const isSun = currentWeather.type === 'clear';

    // 1. Wetness and Snow Accumulation Dynamics
    if (isRain) {
      wetness = THREE.MathUtils.damp(wetness, 1.0, 1.2, delta);
      snowCover = THREE.MathUtils.damp(snowCover, 0.0, 2.0, delta);
    } else if (isSnow) {
      snowCover = THREE.MathUtils.damp(snowCover, 1.0, 0.8, delta);
      wetness = THREE.MathUtils.damp(wetness, 0.2, 0.5, delta);
    } else {
      // Sunshine gradually dries surfaces and melts snow
      wetness = THREE.MathUtils.damp(wetness, 0.0, 0.4, delta);
      snowCover = THREE.MathUtils.damp(snowCover, 0.0, 0.35, delta);
    }

    // Apply wetness and frost to PBR materials for authentic physical response!
    if (materials) {
      // Wet glistening sheen: lower roughness, higher specular reflection
      const baseRockRoughness = 0.85;
      const baseGrassRoughness = 0.7;
      materials.rockMaterial.roughness = baseRockRoughness - wetness * 0.45;
      materials.grassMaterial.roughness = baseGrassRoughness - wetness * 0.35;
      materials.dirtMaterial.roughness = 0.95 - wetness * 0.5;

      // Snow frost tint
      if (snowCover > 0.02) {
        materials.grassMaterial.color.setRGB(
          0.22 + snowCover * 0.65,
          0.63 + snowCover * 0.35,
          0.41 + snowCover * 0.55
        );
      } else {
        materials.grassMaterial.color.setHex(0x38a169);
      }
    }

    // 2. Rain Lines Simulation & Ground Splashes
    const targetRainOp = isRain ? (currentWeather.type === 'thunderstorm' ? 0.85 : 0.65) : 0.0;
    rainLineMat.opacity = THREE.MathUtils.damp(rainLineMat.opacity, targetRainOp, 3.0, delta);

    if (rainLineMat.opacity > 0.01) {
      const pos = rainGeom.attributes.position as THREE.BufferAttribute;
      const windPushX = (currentWeather.windSpeed / 10) * -0.06;
      const streakLen = 0.48;

      for (let i = 0; i < rainCount; i++) {
        const base = rainBasePositions[i];
        base.x += windPushX;
        base.y -= rainSpeeds[i];

        // Impact ground check
        if (base.y < 1.15 && Math.abs(base.x) < 4.8 && Math.abs(base.z) < 4.8) {
          if (Math.random() > 0.85) {
            spawnSplash(base.x, 1.16, base.z);
          }
        }

        // Loop back to top
        if (base.y < -3.0) {
          base.y = 12.0 + Math.random() * 4.0;
          base.x = (Math.random() - 0.5) * 16;
          base.z = (Math.random() - 0.5) * 16;
        }

        const i6 = i * 6;
        // Start
        pos.setXYZ(i6 / 3, base.x, base.y, base.z);
        // End (angled by velocity streak)
        pos.setXYZ(i6 / 3 + 1, base.x - windPushX * 2.5, base.y + streakLen, base.z);
      }
      pos.needsUpdate = true;
    }

    // Update Splash Rings
    let hasActiveSplash = false;
    splashPool.forEach((splash, idx) => {
      if (splash.active) {
        hasActiveSplash = true;
        splash.scale += delta * 1.8;
        splash.opacity -= delta * 2.4;

        if (splash.opacity <= 0) {
          splash.active = false;
          dummyMatrix.makeScale(0, 0, 0);
        } else {
          dummyMatrix.makeTranslation(splash.x, splash.y, splash.z);
          const s = splash.scale;
          dummyMatrix.scale(new THREE.Vector3(s, s, s));
        }
        splashRipples.setMatrixAt(idx, dummyMatrix);
      }
    });
    if (hasActiveSplash) {
      splashRipples.instanceMatrix.needsUpdate = true;
      ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, 0.6, 6, delta);
    } else {
      ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, 0.0, 4, delta);
    }

    // 3. Tumbling Snowflakes
    const targetSnowOp = isSnow ? 0.85 : 0.0;
    snowMat.opacity = THREE.MathUtils.damp(snowMat.opacity, targetSnowOp, 3.0, delta);

    if (snowMat.opacity > 0.01) {
      const pos = snowGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        const vel = snowVelocities[i];
        vel.phase += delta * vel.rotSpeed;

        let x = pos.getX(i) + Math.sin(vel.phase) * 0.018;
        let y = pos.getY(i) + vel.vy;
        let z = pos.getZ(i) + Math.cos(vel.phase) * 0.018;

        if (y < -3.0) {
          y = 12.0 + Math.random() * 2.5;
          x = (Math.random() - 0.5) * 16;
          z = (Math.random() - 0.5) * 16;
        }
        pos.setXYZ(i, x, y, z);
      }
      pos.needsUpdate = true;
    }

    // 4. Sunshine Solar Beams & Pollen Motes
    const targetSunOp = isSun ? 0.09 : 0.0;
    sunbeamMat.opacity = THREE.MathUtils.damp(sunbeamMat.opacity, targetSunOp, 2.0, delta);
    pollenMat.opacity = THREE.MathUtils.damp(pollenMat.opacity, isSun ? 0.75 : 0.0, 2.0, delta);

    if (sunbeamMat.opacity > 0.01) {
      sunbeamMesh.rotation.y = elapsed * 0.035;
    }

    if (pollenMat.opacity > 0.01) {
      const pPos = pollenGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pollenCount; i++) {
        let x = pPos.getX(i) + Math.sin(elapsed * 0.8 + i) * 0.006;
        let y = pPos.getY(i) + Math.cos(elapsed * 0.6 + i) * 0.005;
        let z = pPos.getZ(i) + Math.sin(elapsed * 0.7 + i * 2) * 0.006;

        if (y > 4.5) y = 1.2;
        if (y < 1.1) y = 4.2;
        pPos.setXYZ(i, x, y, z);
      }
      pPos.needsUpdate = true;
    }

    // 5. Rainbow Arch (Visible during clear/rain transition or bright sunshine by the waterfall)
    const targetRainbowOp = (isSun || currentWeather.type === 'clouds') ? 0.55 : 0.0;
    rainbowMat.opacity = THREE.MathUtils.damp(rainbowMat.opacity, targetRainbowOp, 1.5, delta);

    // 6. Thunderstorm Lightning Periodic Trigger
    if (currentWeather.type === 'thunderstorm') {
      lightningTimer -= delta;
      if (lightningTimer <= 0) {
        triggerLightningStrike();
        lightningTimer = 4.5 + Math.random() * 7.5;
      }
    }
  };

  // OpenWeatherMap API Fetcher
  const fetchOpenWeatherMap = async (cityName: string, apiKey?: string): Promise<WeatherData> => {
    if (apiKey && apiKey.trim().length > 5) {
      try {
        const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cityName)}&units=metric&appid=${apiKey.trim()}`;
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          const weatherId = json.weather?.[0]?.id || 800;
          let type: WeatherType = 'clear';

          if (weatherId >= 200 && weatherId < 300) type = 'thunderstorm';
          else if (weatherId >= 300 && weatherId < 600) type = 'rain';
          else if (weatherId >= 600 && weatherId < 700) type = 'snow';
          else if (weatherId >= 700 && weatherId < 800) type = 'mist';
          else if (weatherId === 800) type = 'clear';
          else type = 'clouds';

          return {
            type,
            temperature: Math.round(json.main.temp),
            conditionText: json.weather?.[0]?.description || 'Clear Sky',
            cityName: json.name || cityName,
            humidity: json.main.humidity ?? 50,
            windSpeed: json.wind?.speed ?? 3.5,
            cloudsPercent: json.clouds?.all ?? 20,
            isLiveApi: true,
          };
        }
      } catch (err) {
        console.warn('Live API request failed, using fallback:', err);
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

    return {
      type: matched.type || 'clear',
      temperature: matched.temperature ?? 20,
      conditionText: matched.conditionText || 'Fair Weather',
      cityName,
      humidity: matched.humidity ?? 55,
      windSpeed: matched.windSpeed ?? 3.5,
      cloudsPercent: matched.cloudsPercent ?? 25,
      isLiveApi: false,
    };
  };

  return {
    group: weatherGroup,
    rainLines,
    snowParticles,
    sunbeamMesh,
    pollenParticles,
    rainbowMesh,
    lightningLight,
    lightningBolt,
    splashRipples,
    wetness,
    snowCover,
    setWeather,
    update,
    triggerLightningStrike,
    fetchOpenWeatherMap,
  };
}
