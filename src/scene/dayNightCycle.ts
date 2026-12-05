import * as THREE from 'three';
import { WeatherType } from '../types/terrarium';

export interface DayNightCycleSystem {
  group: THREE.Group;
  sunLight: THREE.DirectionalLight;
  moonLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  sunMesh: THREE.Mesh;
  moonMesh: THREE.Mesh;
  starField: THREE.Points;
  update: (hour: number, weather: WeatherType, scene: THREE.Scene, delta: number) => void;
}

export function createDayNightCycle(scene: THREE.Scene): DayNightCycleSystem {
  const cycleGroup = new THREE.Group();
  cycleGroup.name = 'DayNightCycle';

  // 1. Sun Directional Light (Primary Key Light with PCF soft shadows)
  const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 1.0;
  sunLight.shadow.camera.far = 35.0;
  const shadowDist = 8.5;
  sunLight.shadow.camera.left = -shadowDist;
  sunLight.shadow.camera.right = shadowDist;
  sunLight.shadow.camera.top = shadowDist;
  sunLight.shadow.camera.bottom = -shadowDist;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.02;
  cycleGroup.add(sunLight);

  // Sun Orb Visual Mesh
  const sunGeom = new THREE.SphereGeometry(0.85, 16, 16);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const sunMesh = new THREE.Mesh(sunGeom, sunMat);
  cycleGroup.add(sunMesh);

  // 2. Moon Directional Light (Secondary Rim/Fill at night)
  const moonLight = new THREE.DirectionalLight(0xc7d2fe, 0.4);
  moonLight.castShadow = false; // Keep shadow casters <= 3 for performance
  cycleGroup.add(moonLight);

  // Moon Orb Visual Mesh
  const moonGeom = new THREE.SphereGeometry(0.65, 16, 16);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xe0e7ff });
  const moonMesh = new THREE.Mesh(moonGeom, moonMat);
  cycleGroup.add(moonMesh);

  // 3. Hemisphere Light (Atmospheric sky vs ground ambient bounce)
  const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x166534, 0.6);
  cycleGroup.add(hemiLight);

  // 4. Starfield Background (Visible at night & twilight)
  const starCount = 900;
  const starGeom = new THREE.BufferGeometry();
  const starPositions = new Float32Array(starCount * 3);

  for (let i = 0; i < starCount; i++) {
    // Distribute on an outer hemisphere
    const u = Math.random();
    const v = Math.random();
    const theta = u * 2.0 * Math.PI;
    const phi = Math.acos(2.0 * v - 1.0);
    const radius = 28.0;

    starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = Math.abs(radius * Math.cos(phi)) + 1.0; // Keep in sky hemisphere
    starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }
  starGeom.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));

  const starMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.16,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const starField = new THREE.Points(starGeom, starMat);
  cycleGroup.add(starField);

  // Initialize Fog
  scene.fog = new THREE.FogExp2(0xbae6fd, 0.018);

  // Sky colors palette
  const skyColors = {
    dawnSky: new THREE.Color(0xfdba74),     // Peach
    dawnFog: new THREE.Color(0xf472b6),     // Pink
    noonSky: new THREE.Color(0x38bdf8),     // Light Sky Blue
    noonFog: new THREE.Color(0xbae6fd),     // Cyan Mist
    sunsetSky: new THREE.Color(0xf97316),   // Deep Orange
    sunsetFog: new THREE.Color(0xec4899),   // Magenta/Crimson
    nightSky: new THREE.Color(0x060913),    // Midnight Blue
    nightFog: new THREE.Color(0x0b0f19),    // Obsidian
    stormSky: new THREE.Color(0x1e293b),    // Storm Slate
    snowFog: new THREE.Color(0x94a3b8),     // Frost
  };

  const currentSkyColor = new THREE.Color();
  const currentFogColor = new THREE.Color();

  const update = (hour: number, weather: WeatherType, sc: THREE.Scene, delta: number) => {
    // Convert 24-hour time to solar angle (0 = midnight, 6 = sunrise, 12 = noon, 18 = sunset)
    const solarAngle = ((hour - 6) / 24) * Math.PI * 2;
    const sunDist = 18.0;

    const sunX = Math.cos(solarAngle) * sunDist;
    const sunY = Math.sin(solarAngle) * sunDist;
    const sunZ = Math.sin(solarAngle * 0.5) * 4.0; // Subtle seasonal tilt

    sunLight.position.set(sunX, Math.max(-2, sunY), sunZ);
    sunLight.target.position.set(0, 1.5, 0);
    sunLight.target.updateMatrixWorld();
    sunMesh.position.set(sunX, sunY, sunZ);

    // Moon is opposite to the sun
    const moonX = -sunX;
    const moonY = -sunY;
    const moonZ = -sunZ;
    moonLight.position.set(moonX, Math.max(-2, moonY), moonZ);
    moonLight.target.position.set(0, 1.5, 0);
    moonLight.target.updateMatrixWorld();
    moonMesh.position.set(moonX, moonY, moonZ);

    const isDay = sunY > 0;
    const sunElevation = Math.max(0, Math.min(1, sunY / sunDist));

    // Dynamic sun/moon light intensities
    let targetSunIntensity = isDay ? 1.8 * Math.pow(sunElevation, 0.6) : 0;
    let targetMoonIntensity = !isDay ? 0.35 : 0;

    // Atmospheric weather dampening
    if (weather === 'thunderstorm') {
      targetSunIntensity *= 0.15;
      targetMoonIntensity *= 0.1;
    } else if (weather === 'rain' || weather === 'clouds') {
      targetSunIntensity *= 0.55;
    } else if (weather === 'snow') {
      targetSunIntensity *= 0.75;
    }

    sunLight.intensity = THREE.MathUtils.damp(sunLight.intensity, targetSunIntensity, 3, delta);
    moonLight.intensity = THREE.MathUtils.damp(moonLight.intensity, targetMoonIntensity, 3, delta);

    // Sun light color temperature curve
    if (hour >= 5.0 && hour <= 7.0) {
      // Dawn
      sunLight.color.setHex(0xfdba74);
    } else if (hour >= 16.5 && hour <= 19.5) {
      // Sunset / Golden hour
      sunLight.color.setHex(0xf97316);
    } else {
      // Crisp noon
      sunLight.color.setHex(0xfff7ed);
    }

    // Determine target sky & fog color
    let targetSky = skyColors.noonSky;
    let targetFog = skyColors.noonFog;

    if (weather === 'thunderstorm') {
      targetSky = skyColors.stormSky;
      targetFog = skyColors.stormSky;
    } else if (weather === 'snow') {
      targetSky = isDay ? skyColors.snowFog : skyColors.nightSky;
      targetFog = skyColors.snowFog;
    } else if (hour >= 5.0 && hour < 7.5) {
      // Dawn
      targetSky = skyColors.dawnSky;
      targetFog = skyColors.dawnFog;
    } else if (hour >= 7.5 && hour < 16.5) {
      // Day
      targetSky = skyColors.noonSky;
      targetFog = skyColors.noonFog;
    } else if (hour >= 16.5 && hour < 19.5) {
      // Sunset
      targetSky = skyColors.sunsetSky;
      targetFog = skyColors.sunsetFog;
    } else {
      // Night
      targetSky = skyColors.nightSky;
      targetFog = skyColors.nightFog;
    }

    // Smooth sky and fog interpolation
    currentSkyColor.lerp(targetSky, Math.min(1.0, delta * 2.5));
    currentFogColor.lerp(targetFog, Math.min(1.0, delta * 2.5));

    sc.background = currentSkyColor;
    if (sc.fog) {
      sc.fog.color.copy(currentFogColor);
    }

    // Starfield visibility at night
    const starOpacityTarget = (!isDay && weather !== 'thunderstorm' && weather !== 'rain') ? 0.9 : 0.0;
    starMat.opacity = THREE.MathUtils.damp(starMat.opacity, starOpacityTarget, 2, delta);

    // Subtle star twinkle
    if (starMat.opacity > 0.05) {
      starMat.size = 0.15 + Math.sin(hour * 10 + sunElevation) * 0.03;
    }

    // Hemisphere light color adjustments
    hemiLight.color.copy(currentSkyColor);
    hemiLight.groundColor.setHex(isDay ? 0x166534 : 0x052e16);
    hemiLight.intensity = isDay ? 0.65 : 0.2;
  };

  return {
    group: cycleGroup,
    sunLight,
    moonLight,
    hemiLight,
    sunMesh,
    moonMesh,
    starField,
    update,
  };
}
