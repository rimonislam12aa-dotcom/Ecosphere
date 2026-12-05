import React, { useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createTerrariumMaterials, TerrariumMaterials } from '../scene/materials';
import { createProceduralIsland } from '../scene/proceduralIsland';
import { createProceduralTree } from '../scene/proceduralTree';
import { createEcosystemEntities } from '../scene/ecosystemEntities';
import { createWeatherSystem } from '../scene/weatherSystem';
import { createDayNightCycle } from '../scene/dayNightCycle';
import { createWateringEffect } from '../scene/wateringEffect';
import { CameraPreset, PlantState, PlantStatus, WeatherData } from '../types/terrarium';
import { proceduralAudio } from '../audio/proceduralAudio';

interface EcoSphereCanvasProps {
  weather: WeatherData;
  timeOfDay: number;
  setTimeOfDay: React.Dispatch<React.SetStateAction<number>>;
  isAutoTime: boolean;
  isAutoRotate: boolean;
  activePreset: CameraPreset;
  plantStatus: PlantStatus;
  setPlantStatus: React.Dispatch<React.SetStateAction<PlantStatus>>;
  wateringTriggerCount: number;
  shakeTreeTriggerCount: number;
  windGustTriggerCount: number;
}

export const EcoSphereCanvas: React.FC<EcoSphereCanvasProps> = ({
  weather,
  timeOfDay,
  setTimeOfDay,
  isAutoTime,
  isAutoRotate,
  activePreset,
  plantStatus,
  setPlantStatus,
  wateringTriggerCount,
  shakeTreeTriggerCount,
  windGustTriggerCount,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  // References for mutable simulation instances across frames
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const materialsRef = useRef<TerrariumMaterials | null>(null);
  const treeRef = useRef<ReturnType<typeof createProceduralTree> | null>(null);
  const islandRef = useRef<ReturnType<typeof createProceduralIsland> | null>(null);
  const ecosystemRef = useRef<ReturnType<typeof createEcosystemEntities> | null>(null);
  const weatherSystemRef = useRef<ReturnType<typeof createWeatherSystem> | null>(null);
  const dayNightRef = useRef<ReturnType<typeof createDayNightCycle> | null>(null);
  const wateringEffectRef = useRef<ReturnType<typeof createWateringEffect> | null>(null);

  // Camera preset transitions
  const targetCamPos = useRef(new THREE.Vector3(9.5, 6.2, 11.5));
  const targetCamLook = useRef(new THREE.Vector3(0, 1.8, 0));
  const isTransitioningCam = useRef(false);

  // Wind gust dynamic state
  const windGustSpeed = useRef(0);

  // Keep latest state in ref to avoid re-binding loop
  const latestProps = useRef({
    weather,
    timeOfDay,
    isAutoTime,
    isAutoRotate,
    activePreset,
    plantStatus,
  });

  useEffect(() => {
    latestProps.current = {
      weather,
      timeOfDay,
      isAutoTime,
      isAutoRotate,
      activePreset,
      plantStatus,
    };
  }, [weather, timeOfDay, isAutoTime, isAutoRotate, activePreset, plantStatus]);

  // Handle camera presets
  useEffect(() => {
    isTransitioningCam.current = true;
    switch (activePreset) {
      case 'overview':
        targetCamPos.current.set(9.5, 6.2, 11.5);
        targetCamLook.current.set(0, 1.8, 0);
        break;
      case 'tree':
        targetCamPos.current.set(2.4, 3.8, 3.2);
        targetCamLook.current.set(-0.2, 3.2, -0.2);
        break;
      case 'waterfall':
        targetCamPos.current.set(7.5, 0.4, 3.2);
        targetCamLook.current.set(4.0, 0.2, 0.6);
        break;
      case 'canopy':
        targetCamPos.current.set(0.1, 14.5, 0.1);
        targetCamLook.current.set(0, 1.5, 0);
        break;
    }
  }, [activePreset]);

  // Handle weather changes in 3D system
  useEffect(() => {
    if (weatherSystemRef.current) {
      weatherSystemRef.current.setWeather(weather);
    }
  }, [weather]);

  // Handle external watering trigger
  const prevWateringRef = useRef(wateringTriggerCount);
  useEffect(() => {
    if (wateringTriggerCount > prevWateringRef.current) {
      prevWateringRef.current = wateringTriggerCount;

      const wasRevived = plantStatus.state === 'dead' || plantStatus.state === 'withered';
      if (wateringEffectRef.current) {
        wateringEffectRef.current.triggerWatering(wasRevived);
      }
      if (treeRef.current) {
        treeRef.current.triggerWateringGlow();
        treeRef.current.triggerSway(0.18);
      }
    }
  }, [wateringTriggerCount, plantStatus.state]);

  // Handle tree shake trigger
  const prevShakeRef = useRef(shakeTreeTriggerCount);
  useEffect(() => {
    if (shakeTreeTriggerCount > prevShakeRef.current) {
      prevShakeRef.current = shakeTreeTriggerCount;
      if (treeRef.current) {
        treeRef.current.triggerSway(0.32);
      }
      proceduralAudio.playTreeRustle();
    }
  }, [shakeTreeTriggerCount]);

  // Handle wind gust impulse
  const prevGustRef = useRef(windGustTriggerCount);
  useEffect(() => {
    if (windGustTriggerCount > prevGustRef.current) {
      prevGustRef.current = windGustTriggerCount;
      windGustSpeed.current = 10.0; // 10m/s gust
      if (treeRef.current) {
        treeRef.current.triggerSway(0.38);
      }
      proceduralAudio.playTreeRustle();
    }
  }, [windGustTriggerCount]);

  // Raycaster click interaction for clicking tree and pond water
  const handlePointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    proceduralAudio.resume();

    if (!mountRef.current || !cameraRef.current || !sceneRef.current || !treeRef.current) return;
    const rect = mountRef.current.getBoundingClientRect();
    const mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const mouseY = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), cameraRef.current);

    // 1. Check tree click
    const treeHits = raycaster.intersectObjects(treeRef.current.clickableObjects, true);
    if (treeHits.length > 0) {
      treeRef.current.triggerSway(0.28);
      proceduralAudio.playTreeRustle();
      return;
    }

    // 2. Check pond water click
    if (islandRef.current) {
      const waterHits = raycaster.intersectObject(islandRef.current.waterMesh);
      if (waterHits.length > 0) {
        const hit = waterHits[0].point;
        islandRef.current.createWaterRipple(hit.x, hit.z);
        proceduralAudio.playWateringSfx();
      }
    }
  }, []);

  // Main WebGL Initialization and render loop
  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;

    // 1. Detect Software WebGL
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Setup Scene & Camera
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(9.5, 6.2, 11.5);
    cameraRef.current = camera;

    // 3. Initialize Procedural Audio Listener
    proceduralAudio.init(camera);

    // 4. Setup Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 5. Studio Environment Map (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 6. Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.45;
    controls.minDistance = 4.0;
    controls.maxDistance = 26.0;
    controls.maxPolarAngle = Math.PI / 2 + 0.12;
    controls.target.set(0, 1.8, 0);

    controls.addEventListener('start', () => {
      isTransitioningCam.current = false;
    });
    controlsRef.current = controls;

    // 7. Instantiate Scene Subsystems
    const materials = createTerrariumMaterials();
    materialsRef.current = materials;

    const island = createProceduralIsland(materials);
    scene.add(island.group);
    islandRef.current = island;

    const tree = createProceduralTree(materials);
    scene.add(tree.group);
    treeRef.current = tree;

    const ecosystem = createEcosystemEntities(materials);
    scene.add(ecosystem.group);
    ecosystemRef.current = ecosystem;

    const weatherSystem = createWeatherSystem();
    scene.add(weatherSystem.group);
    weatherSystemRef.current = weatherSystem;

    const dayNight = createDayNightCycle(scene);
    scene.add(dayNight.group);
    dayNightRef.current = dayNight;

    const wateringEffect = createWateringEffect();
    scene.add(wateringEffect.group);
    wateringEffectRef.current = wateringEffect;

    // 8. Animation & Simulation Loop
    const clock = new THREE.Clock();
    let animFrameId = 0;

    const tick = () => {
      const delta = Math.min(0.1, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      const { weather: curWeather, isAutoTime: autoTime, isAutoRotate: autoRotate } = latestProps.current;

      // Wind gust decay
      if (windGustSpeed.current > 0) {
        windGustSpeed.current = Math.max(0, windGustSpeed.current - delta * 3.5);
      }
      const effectiveWindSpeed = curWeather.windSpeed + windGustSpeed.current;

      // A. Dynamic Day-Night Cycle Advancement
      if (autoTime) {
        setTimeOfDay((prev) => {
          const next = (prev + delta * 0.2) % 24;
          return next;
        });
      }

      const curHour = latestProps.current.timeOfDay;
      const isNight = curHour < 5.5 || curHour > 19.5;

      // B. Update Subsystems with Realistic Dynamic Physics
      island.update(elapsed, delta, effectiveWindSpeed);
      tree.update(elapsed, delta, effectiveWindSpeed);
      ecosystem.update(elapsed, delta, isNight, effectiveWindSpeed);
      weatherSystem.update(elapsed, delta, materialsRef.current || undefined);
      dayNight.update(curHour, curWeather.type, scene, delta);
      wateringEffect.update(elapsed, delta);

      // C. Plant Health & Hydration Continuous Simulation
      setPlantStatus((prev) => {
        let newHydration = prev.hydration;
        let newHealth = prev.health;

        if (curWeather.type === 'rain' || curWeather.type === 'thunderstorm') {
          newHydration = Math.min(100, newHydration + delta * 0.85);
        } else {
          const drainRate = curWeather.type === 'snow' ? 0.08 : (curHour > 10 && curHour < 16 ? 0.28 : 0.16);
          newHydration = Math.max(0, newHydration - delta * drainRate);
        }

        if (newHydration < 20) {
          newHealth = Math.max(0, newHealth - delta * 0.45);
        } else if (newHydration < 45) {
          newHealth = Math.max(10, newHealth - delta * 0.15);
        } else if (newHydration >= 55) {
          newHealth = Math.min(100, newHealth + delta * 0.35);
        }

        let state: PlantState = 'thriving';
        if (newHealth <= 5 || newHydration <= 0) state = 'dead';
        else if (newHealth <= 25 || newHydration < 20) state = 'withered';
        else if (newHealth <= 55 || newHydration < 45) state = 'thirsty';
        else if (newHealth <= 80) state = 'healthy';
        else state = 'thriving';

        return {
          ...prev,
          hydration: newHydration,
          health: newHealth,
          state,
        };
      });

      tree.updateHealthVisuals(latestProps.current.plantStatus.health, latestProps.current.plantStatus.state, delta);

      // D. Controls & Camera Handling
      controls.autoRotate = autoRotate;
      if (isTransitioningCam.current) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.current.x, 3.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.current.y, 3.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.current.z, 3.5, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, targetCamLook.current.x, 3.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, targetCamLook.current.y, 3.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, targetCamLook.current.z, 3.5, delta);

        if (camera.position.distanceTo(targetCamPos.current) < 0.15) {
          isTransitioningCam.current = false;
        }
      }
      controls.update();

      // Render Scene
      renderer.render(scene, camera);
      animFrameId = requestAnimationFrame(tick);
    };

    animFrameId = requestAnimationFrame(tick);

    // 9. Resize Handling
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', handleResize);
      proceduralAudio.dispose();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [setTimeOfDay, setPlantStatus]);

  return (
    <div
      ref={mountRef}
      onPointerDown={handlePointerDown}
      className="absolute inset-0 w-full h-full overflow-hidden touch-none"
      style={{ cursor: 'grab' }}
    />
  );
};
