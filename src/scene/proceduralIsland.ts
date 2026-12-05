import * as THREE from 'three';
import { TerrariumMaterials } from './materials';

export interface FloatingIslandStructure {
  group: THREE.Group;
  waterfallMistParticles: THREE.Points;
  waterMesh: THREE.Mesh;
  waterfallMesh: THREE.Mesh;
  satelliteIslands: THREE.Group[];
  update: (elapsed: number, delta: number, windSpeed?: number) => void;
  createWaterRipple: (x: number, z: number) => void;
}

/**
 * Creates the stylized floating island with 10+ distinct procedural components,
 * flowing stream UV animation, cascading waterfall with billowing mist, and satellite rocks.
 */
export function createProceduralIsland(materials: TerrariumMaterials): FloatingIslandStructure {
  const islandGroup = new THREE.Group();
  islandGroup.name = 'FloatingIsland';

  // 1. Primary Rock Base (Inverted faceted mountain core with stalactites)
  const baseGeom = new THREE.ConeGeometry(5.2, 7.5, 9, 7, false);
  baseGeom.rotateX(Math.PI);
  baseGeom.translate(0, -3.7, 0);

  const posAttr = baseGeom.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const noise = Math.sin(posAttr.getX(i) * 3) * Math.cos(posAttr.getZ(i) * 3) * 0.35;
    const droop = y < -2 ? (y + 2) * 0.15 : 0;
    posAttr.setX(i, posAttr.getX(i) + noise * (1 - y / 5));
    posAttr.setZ(i, posAttr.getZ(i) + noise * (1 - y / 5));
    if (y < -3.5) {
      posAttr.setY(i, y + droop + Math.sin(i * 1.5) * 0.4);
    }
  }
  baseGeom.computeVertexNormals();

  const rockBase = new THREE.Mesh(baseGeom, materials.rockMaterial);
  rockBase.castShadow = true;
  rockBase.receiveShadow = true;
  islandGroup.add(rockBase);

  // 2. Earth / Soil Rim Ledge
  const soilGeom = new THREE.CylinderGeometry(5.4, 5.0, 1.2, 10, 2);
  soilGeom.translate(0, 0.4, 0);
  const sPos = soilGeom.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const z = sPos.getZ(i);
    const angle = Math.atan2(z, x);
    const variation = Math.sin(angle * 5) * 0.3 + Math.cos(angle * 3) * 0.2;
    sPos.setX(i, x * (1 + variation * 0.1));
    sPos.setZ(i, z * (1 + variation * 0.1));
  }
  soilGeom.computeVertexNormals();
  const soilLedge = new THREE.Mesh(soilGeom, materials.dirtMaterial);
  soilLedge.receiveShadow = true;
  soilLedge.castShadow = true;
  islandGroup.add(soilLedge);

  // 3. Top Lush Grass Plateau
  const grassGeom = new THREE.CylinderGeometry(5.3, 5.4, 0.4, 24, 4);
  grassGeom.translate(0, 1.1, 0);
  const gPos = grassGeom.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i);
    const y = gPos.getY(i);
    const z = gPos.getZ(i);
    if (y > 1.0) {
      const hill = Math.sin(x * 0.5 + 0.8) * Math.cos(z * 0.5) * 0.35;
      const pondDepression = (x > 1.2 && x < 4.2 && z > -1.5 && z < 2.0) ? -0.45 : 0;
      gPos.setY(i, y + hill + pondDepression);
    }
  }
  grassGeom.computeVertexNormals();
  const grassTop = new THREE.Mesh(grassGeom, materials.grassMaterial);
  grassTop.receiveShadow = true;
  grassTop.castShadow = true;
  islandGroup.add(grassTop);

  // 4. Stylized Pond & Stream Bed
  const pondGeom = new THREE.CylinderGeometry(1.6, 1.4, 0.25, 16);
  pondGeom.translate(2.7, 0.88, 0.4);
  const pondWater = new THREE.Mesh(pondGeom, materials.waterMaterial);
  islandGroup.add(pondWater);

  // Stream channel exiting island into waterfall
  const streamGeom = new THREE.BoxGeometry(0.9, 0.2, 1.8);
  streamGeom.translate(3.9, 0.82, 0.6);
  streamGeom.rotateY(-0.2);
  const streamWater = new THREE.Mesh(streamGeom, materials.waterMaterial);
  islandGroup.add(streamWater);

  // 5. Cascading Waterfall Ribbon with UV flow
  const waterfallGeom = new THREE.PlaneGeometry(0.85, 4.2, 6, 16);
  waterfallGeom.rotateY(Math.PI / 2);
  waterfallGeom.translate(4.7, -1.2, 0.6);
  const waterfallMesh = new THREE.Mesh(waterfallGeom, materials.waterMaterial);
  islandGroup.add(waterfallMesh);

  // 6. Waterfall Mist Particles with Buoyancy and Wind Dispersion
  const mistCount = 180;
  const mistGeom = new THREE.BufferGeometry();
  const mistPositions = new Float32Array(mistCount * 3);
  const mistVelocities = new Float32Array(mistCount * 3);

  for (let i = 0; i < mistCount; i++) {
    mistPositions[i * 3] = 4.7 + (Math.random() - 0.5) * 0.6;
    mistPositions[i * 3 + 1] = -3.2 - Math.random() * 1.5;
    mistPositions[i * 3 + 2] = 0.6 + (Math.random() - 0.5) * 0.7;

    mistVelocities[i * 3] = (Math.random() - 0.5) * 0.02;
    mistVelocities[i * 3 + 1] = -0.015 - Math.random() * 0.025;
    mistVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
  }
  mistGeom.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));

  const mistMat = new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.18,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const waterfallMistParticles = new THREE.Points(mistGeom, mistMat);
  islandGroup.add(waterfallMistParticles);

  // 7. Interactive Pond Surface Ripples
  const rippleGroup = new THREE.Group();
  islandGroup.add(rippleGroup);

  const createWaterRipple = (x: number, z: number) => {
    const rip = new THREE.Mesh(
      new THREE.RingGeometry(0.05, 0.15, 16),
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    rip.rotateX(-Math.PI / 2);
    rip.position.set(x, 0.96, z);
    rip.userData = { scale: 0.2, opacity: 0.75 };
    rippleGroup.add(rip);
  };

  // 8. Surrounding Floating Satellite Islets
  const satelliteIslands: THREE.Group[] = [];
  const satelliteConfigs = [
    { x: -5.8, y: -0.5, z: 2.8, scale: 0.75, speed: 0.6, phase: 0 },
    { x: 5.4, y: 1.2, z: -4.2, scale: 0.55, speed: 0.8, phase: 2.1 },
    { x: -3.5, y: -1.8, z: -5.0, scale: 0.65, speed: 0.5, phase: 4.2 },
  ];

  satelliteConfigs.forEach((cfg) => {
    const satGroup = new THREE.Group();
    satGroup.position.set(cfg.x, cfg.y, cfg.z);

    const satRockGeom = new THREE.ConeGeometry(0.9 * cfg.scale, 1.8 * cfg.scale, 6);
    satRockGeom.rotateX(Math.PI);
    satRockGeom.translate(0, -0.9 * cfg.scale, 0);
    const satRock = new THREE.Mesh(satRockGeom, materials.rockMaterial);
    satRock.castShadow = true;
    satGroup.add(satRock);

    const satGrassGeom = new THREE.CylinderGeometry(0.9 * cfg.scale, 0.95 * cfg.scale, 0.2 * cfg.scale, 6);
    satGrassGeom.translate(0, 0.1 * cfg.scale, 0);
    const satGrass = new THREE.Mesh(satGrassGeom, materials.grassMaterial);
    satGroup.add(satGrass);

    const tinyCrystalGeom = new THREE.OctahedronGeometry(0.22 * cfg.scale);
    tinyCrystalGeom.translate(0, 0.3 * cfg.scale, 0);
    const tinyCrystal = new THREE.Mesh(tinyCrystalGeom, materials.crystalMaterial);
    satGroup.add(tinyCrystal);

    islandGroup.add(satGroup);
    satGroup.userData = { initialY: cfg.y, speed: cfg.speed, phase: cfg.phase };
    satelliteIslands.push(satGroup);
  });

  // 9. Decorative Rock Boulders & River Stones
  const boulderConfigs = [
    { x: 1.5, y: 1.3, z: 1.1, s: 0.45 },
    { x: 3.4, y: 1.2, z: -0.5, s: 0.35 },
    { x: 2.1, y: 1.15, z: 1.8, s: 0.28 },
    { x: -3.2, y: 1.25, z: 1.5, s: 0.55 },
    { x: -2.8, y: 1.2, z: -2.6, s: 0.4 },
  ];
  boulderConfigs.forEach((b) => {
    const bGeom = new THREE.DodecahedronGeometry(b.s, 1);
    bGeom.translate(0, b.s * 0.7, 0);
    const bMesh = new THREE.Mesh(bGeom, materials.stonePropMaterial);
    bMesh.position.set(b.x, b.y, b.z);
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    islandGroup.add(bMesh);
  });

  // 10. Glowing Geode Crystals
  const geodeGroup = new THREE.Group();
  geodeGroup.position.set(-2.2, 1.25, 2.8);
  for (let i = 0; i < 5; i++) {
    const cGeom = new THREE.CylinderGeometry(0.04, 0.14, 0.65 + i * 0.1, 5);
    cGeom.translate(0, 0.3, 0);
    const cMesh = new THREE.Mesh(cGeom, materials.crystalMaterial);
    cMesh.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * Math.PI, (Math.random() - 0.5) * 0.4);
    cMesh.position.set((Math.random() - 0.5) * 0.3, 0, (Math.random() - 0.5) * 0.3);
    geodeGroup.add(cMesh);
  }
  islandGroup.add(geodeGroup);

  // 11. Mushrooms with Bioluminescent Night Glow
  const mushroomGroup = new THREE.Group();
  const mushroomMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.4,
    emissive: 0x991b1b,
    emissiveIntensity: 0.25,
  });
  const mStalkMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.8 });

  for (let i = 0; i < 7; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 1.0 + Math.random() * 2.5;
    const mx = Math.cos(angle) * dist;
    const mz = Math.sin(angle) * dist;
    if (mx > 1.2 && mx < 4.2 && mz > -1.5 && mz < 2.0) continue;

    const m = new THREE.Group();
    m.position.set(mx, 1.25, mz);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.15, 6), mStalkMat);
    stalk.position.y = 0.075;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.1, 7), mushroomMat);
    cap.position.y = 0.16;
    m.add(stalk);
    m.add(cap);
    m.scale.setScalar(0.7 + Math.random() * 0.5);
    mushroomGroup.add(m);
  }
  islandGroup.add(mushroomGroup);

  // 12. Wooden Observation Pier by the pond
  const dockGroup = new THREE.Group();
  dockGroup.position.set(1.6, 1.15, 0.4);
  dockGroup.rotation.y = 0.4;
  for (let i = 0; i < 3; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.22), materials.woodDockMaterial);
    plank.position.set(0, 0, i * 0.25 - 0.25);
    plank.castShadow = true;
    dockGroup.add(plank);
  }
  islandGroup.add(dockGroup);

  // Soft Radial Contact Grounding Shadow
  const shadowPlaneGeom = new THREE.PlaneGeometry(9, 9);
  shadowPlaneGeom.rotateX(-Math.PI / 2);
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d')!;
  const sgrad = sctx.createRadialGradient(64, 64, 10, 64, 64, 64);
  sgrad.addColorStop(0, 'rgba(0, 0, 0, 0.4)');
  sgrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.15)');
  sgrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 128, 128);

  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.35,
  });
  const shadowMesh = new THREE.Mesh(shadowPlaneGeom, shadowMat);
  shadowMesh.position.y = -6.5;
  islandGroup.add(shadowMesh);

  // Animation Update
  const update = (elapsed: number, delta: number, windSpeed: number = 3.2) => {
    // 1. Floating island harmonic hovering
    islandGroup.position.y = Math.sin(elapsed * 0.7) * 0.12;
    islandGroup.rotation.z = Math.sin(elapsed * 0.35) * 0.015;
    islandGroup.rotation.x = Math.cos(elapsed * 0.45) * 0.012;

    // 2. Satellite islands individual floating
    satelliteIslands.forEach((sat) => {
      const { initialY, speed, phase } = sat.userData;
      sat.position.y = initialY + Math.sin(elapsed * speed + phase) * 0.25;
      sat.rotation.y += delta * 0.2 * speed;
    });

    // 3. Flowing Waterfall Vertices / UV displacement
    const wfPos = waterfallGeom.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < wfPos.count; i++) {
      const y = wfPos.getY(i);
      const ripple = Math.sin(elapsed * 12.0 + y * 5.0) * 0.025;
      wfPos.setZ(i, ripple);
    }
    wfPos.needsUpdate = true;

    // 4. Waterfall mist particles animation with wind dispersion
    const pos = mistGeom.attributes.position as THREE.BufferAttribute;
    const windPushX = -(windSpeed / 10) * 0.02;

    for (let i = 0; i < mistCount; i++) {
      let y = pos.getY(i) + mistVelocities[i * 3 + 1];
      let x = pos.getX(i) + mistVelocities[i * 3] + windPushX;
      let z = pos.getZ(i) + mistVelocities[i * 3 + 2];

      if (y < -5.5) {
        y = -3.2;
        x = 4.7 + (Math.random() - 0.5) * 0.5;
        z = 0.6 + (Math.random() - 0.5) * 0.5;
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;

    // 5. Expand & Fade Water Ripples
    for (let i = rippleGroup.children.length - 1; i >= 0; i--) {
      const rip = rippleGroup.children[i] as THREE.Mesh;
      rip.userData.scale += delta * 1.5;
      rip.userData.opacity -= delta * 1.8;

      rip.scale.set(rip.userData.scale, rip.userData.scale, 1);
      (rip.material as THREE.MeshBasicMaterial).opacity = Math.max(0, rip.userData.opacity);

      if (rip.userData.opacity <= 0) {
        rippleGroup.remove(rip);
      }
    }
  };

  return {
    group: islandGroup,
    waterfallMistParticles,
    waterMesh: pondWater,
    waterfallMesh,
    satelliteIslands,
    update,
    createWaterRipple,
  };
}
