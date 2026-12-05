import * as THREE from 'three';
import { TerrariumMaterials } from './materials';
import { PlantState } from '../types/terrarium';

export interface ProceduralTreeStructure {
  group: THREE.Group;
  trunkMesh: THREE.Mesh;
  branchMeshes: THREE.Mesh[];
  foliageMeshes: THREE.Mesh[];
  blossomMeshes: THREE.Mesh[];
  fallingParticles: THREE.Points;
  clickableObjects: THREE.Object3D[];
  triggerSway: (impulse?: number) => void;
  updateHealthVisuals: (health: number, state: PlantState, delta: number) => void;
  update: (elapsed: number, delta: number, windSpeed?: number) => void;
  triggerWateringGlow: () => void;
}

/**
 * Creates the hero central tree with multi-tier second-order spring physics,
 * hierarchical branch lag, wind aerodynamic reaction, and responsive health states.
 */
export function createProceduralTree(materials: TerrariumMaterials): ProceduralTreeStructure {
  const treeGroup = new THREE.Group();
  treeGroup.name = 'CentralTree';
  treeGroup.position.set(-0.2, 1.25, -0.2); // Sits flush on top of the island

  const clickableObjects: THREE.Object3D[] = [];
  const branchMeshes: THREE.Mesh[] = [];
  const foliageMeshes: THREE.Mesh[] = [];
  const blossomMeshes: THREE.Mesh[] = [];

  // 1. Root System (Gnarled flared roots clasping the earth)
  const rootGroup = new THREE.Group();
  const rootAngles = [0, 1.2, 2.5, 3.8, 5.0];
  rootAngles.forEach((angle, idx) => {
    const rootLen = 1.0 + (idx % 2) * 0.4;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.4, 0),
      new THREE.Vector3(Math.cos(angle) * (rootLen * 0.4), 0.2, Math.sin(angle) * (rootLen * 0.4)),
      new THREE.Vector3(Math.cos(angle) * rootLen, 0.0, Math.sin(angle) * rootLen),
      new THREE.Vector3(Math.cos(angle) * (rootLen * 1.15), -0.25, Math.sin(angle) * (rootLen * 1.15)),
    ]);
    const rootGeom = new THREE.TubeGeometry(curve, 12, 0.18 - idx * 0.015, 6, false);
    const rootMesh = new THREE.Mesh(rootGeom, materials.barkMaterial);
    rootMesh.castShadow = true;
    rootMesh.receiveShadow = true;
    rootGroup.add(rootMesh);
    clickableObjects.push(rootMesh);
  });
  treeGroup.add(rootGroup);

  // 2. Trunk Architecture (Spiraling CatmullRom spline)
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.12, 0.9, -0.05),
    new THREE.Vector3(-0.08, 1.8, 0.1),
    new THREE.Vector3(0.05, 2.7, -0.05),
    new THREE.Vector3(0.0, 3.4, 0.0),
  ]);
  const trunkGeom = new THREE.TubeGeometry(trunkCurve, 20, 0.38, 8, false);
  const tPos = trunkGeom.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const y = tPos.getY(i);
    const taper = Math.max(0.35, 1.0 - (y / 3.4) * 0.65);
    tPos.setX(i, tPos.getX(i) * taper);
    tPos.setZ(i, tPos.getZ(i) * taper);
  }
  trunkGeom.computeVertexNormals();

  const trunkMesh = new THREE.Mesh(trunkGeom, materials.barkMaterial);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  treeGroup.add(trunkMesh);
  clickableObjects.push(trunkMesh);

  // 3. Spreading Branch Network with Hierarchical Physics Nodes
  const branchConfigs = [
    { start: [0.05, 2.4, -0.05], end: [1.2, 3.2, -0.8], radius: 0.14, lagPhase: 0.2 },
    { start: [-0.05, 2.5, 0.05], end: [-1.3, 3.3, 0.7], radius: 0.14, lagPhase: 0.4 },
    { start: [0.08, 2.8, 0.1], end: [0.9, 3.7, 0.9], radius: 0.12, lagPhase: 0.6 },
    { start: [-0.08, 2.7, -0.08], end: [-0.9, 3.6, -1.0], radius: 0.12, lagPhase: 0.8 },
    { start: [0.0, 3.2, 0.0], end: [0.0, 4.2, 0.1], radius: 0.11, lagPhase: 1.0 },
  ];

  branchConfigs.forEach((cfg, idx) => {
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(...(cfg.start as [number, number, number])),
      new THREE.Vector3(
        (cfg.start[0] + cfg.end[0]) * 0.5 + (Math.random() - 0.5) * 0.2,
        (cfg.start[1] + cfg.end[1]) * 0.5 + 0.1,
        (cfg.start[2] + cfg.end[2]) * 0.5 + (Math.random() - 0.5) * 0.2
      ),
      new THREE.Vector3(...(cfg.end as [number, number, number])),
    ]);
    const bGeom = new THREE.TubeGeometry(bCurve, 10, cfg.radius, 6, false);
    const bMesh = new THREE.Mesh(bGeom, materials.barkMaterial);
    bMesh.castShadow = true;
    bMesh.userData = {
      baseRotX: 0,
      baseRotZ: 0,
      lagPhase: cfg.lagPhase,
      index: idx,
    };
    treeGroup.add(bMesh);
    branchMeshes.push(bMesh);
    clickableObjects.push(bMesh);
  });

  // 4. Tiered Volumetric Foliage Clusters (Canopy Puffs)
  const canopyGroup = new THREE.Group();
  canopyGroup.name = 'CanopyGroup';
  treeGroup.add(canopyGroup);

  const foliageConfigs = [
    // Central crown
    { pos: [0.0, 4.2, 0.1], scale: [1.5, 1.2, 1.5], matIdx: 0, lag: 0.1 },
    { pos: [0.2, 4.7, 0.0], scale: [1.1, 0.9, 1.1], matIdx: 2, lag: 0.2 },
    // Outer boughs
    { pos: [1.4, 3.3, -0.9], scale: [1.2, 0.95, 1.2], matIdx: 1, lag: 0.35 },
    { pos: [-1.5, 3.4, 0.8], scale: [1.3, 1.0, 1.25], matIdx: 0, lag: 0.4 },
    { pos: [1.0, 3.8, 1.0], scale: [1.15, 0.9, 1.15], matIdx: 2, lag: 0.5 },
    { pos: [-1.0, 3.7, -1.1], scale: [1.2, 0.95, 1.2], matIdx: 1, lag: 0.55 },
    // Lower skirt accents
    { pos: [0.6, 2.9, -1.2], scale: [0.85, 0.7, 0.85], matIdx: 0, lag: 0.65 },
    { pos: [-1.1, 3.0, -0.4], scale: [0.85, 0.7, 0.85], matIdx: 2, lag: 0.7 },
    { pos: [1.2, 3.1, 0.5], scale: [0.8, 0.65, 0.8], matIdx: 1, lag: 0.75 },
  ];

  foliageConfigs.forEach((cfg, idx) => {
    const geom = new THREE.IcosahedronGeometry(1.0, 1);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));
      v.normalize().multiplyScalar(1.0 + Math.sin(i * 3.7) * 0.15 + (Math.random() - 0.5) * 0.08);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geom.computeVertexNormals();

    const mat = materials.foliageMaterials[cfg.matIdx];
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    mesh.scale.set(cfg.scale[0], cfg.scale[1], cfg.scale[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    mesh.userData = {
      baseScale: new THREE.Vector3(cfg.scale[0], cfg.scale[1], cfg.scale[2]),
      basePos: new THREE.Vector3(cfg.pos[0], cfg.pos[1], cfg.pos[2]),
      baseY: cfg.pos[1],
      lag: cfg.lag,
      index: idx,
    };

    canopyGroup.add(mesh);
    foliageMeshes.push(mesh);
    clickableObjects.push(mesh);
  });

  // 5. Blooming Blossoms & Hanging Spirit Fruits
  const blossomGroup = new THREE.Group();
  blossomGroup.name = 'BlossomGroup';
  treeGroup.add(blossomGroup);

  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2 + Math.random() * 0.3;
    const rad = 0.8 + Math.random() * 1.4;
    const y = 3.0 + Math.random() * 1.6;

    const bGeom = new THREE.DodecahedronGeometry(0.12, 0);
    const bMesh = new THREE.Mesh(bGeom, materials.blossomMaterial);
    bMesh.position.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
    bMesh.userData = {
      basePos: new THREE.Vector3(Math.cos(angle) * rad, y, Math.sin(angle) * rad),
      seed: i,
    };
    blossomGroup.add(bMesh);
    blossomMeshes.push(bMesh);
  }

  // 6. Interactive Falling Petal / Leaf Particles with Aerodynamic Tumbling
  const particleCount = 70;
  const pGeom = new THREE.BufferGeometry();
  const pPositions = new Float32Array(particleCount * 3);
  const pVelocities: { vx: number; vy: number; vz: number; flutterPhase: number; spinSpeed: number }[] = [];

  for (let i = 0; i < particleCount; i++) {
    pPositions[i * 3] = (Math.random() - 0.5) * 3.2;
    pPositions[i * 3 + 1] = 2.0 + Math.random() * 3.0;
    pPositions[i * 3 + 2] = (Math.random() - 0.5) * 3.2;

    pVelocities.push({
      vx: (Math.random() - 0.5) * 0.015,
      vy: -0.012 - Math.random() * 0.018,
      vz: (Math.random() - 0.5) * 0.015,
      flutterPhase: Math.random() * Math.PI * 2,
      spinSpeed: 1.5 + Math.random() * 3.0,
    });
  }
  pGeom.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));

  const pMat = new THREE.PointsMaterial({
    color: 0xf472b6,
    size: 0.15,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const fallingParticles = new THREE.Points(pGeom, pMat);
  treeGroup.add(fallingParticles);

  // 7. Multi-Tier Physics Spring Simulation State
  let trunkSwayZ = 0;
  let trunkVelZ = 0;
  let trunkSwayX = 0;
  let trunkVelX = 0;

  // Secondary branch spring state
  let branchSwayZ = 0;
  let branchVelZ = 0;

  const trunkStiffness = 32.0;
  const trunkDamping = 4.2;

  const triggerSway = (impulse = 0.26) => {
    trunkVelZ += impulse;
    trunkVelX += (Math.random() - 0.5) * impulse * 0.5;

    // Burst falling petals
    const pos = pGeom.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < particleCount; i++) {
      if (Math.random() > 0.4) {
        pos.setY(i, 3.5 + Math.random() * 1.3);
        pos.setX(i, (Math.random() - 0.5) * 2.4);
        pos.setZ(i, (Math.random() - 0.5) * 2.4);
      }
    }
    pos.needsUpdate = true;
  };

  // Health colors
  const thrivingColor = new THREE.Color(0x22c55e);
  const healthyColor = new THREE.Color(0x4ade80);
  const thirstyColor = new THREE.Color(0xd97706);
  const witheredColor = new THREE.Color(0x78350f);
  const deadColor = new THREE.Color(0x64748b);

  let currentHealthColor = thrivingColor.clone();
  let currentScaleMult = 1.0;
  let wateringGlowTimer = 0;

  const triggerWateringGlow = () => {
    wateringGlowTimer = 1.8;
  };

  const updateHealthVisuals = (health: number, state: PlantState, delta: number) => {
    let targetColor = thrivingColor;
    let targetScale = 1.0;
    let blossomVis = true;

    if (state === 'dead' || health <= 5) {
      targetColor = deadColor;
      targetScale = 0.22;
      blossomVis = false;
    } else if (state === 'withered' || health <= 25) {
      targetColor = witheredColor;
      targetScale = 0.55;
      blossomVis = false;
    } else if (state === 'thirsty' || health <= 50) {
      targetColor = thirstyColor;
      targetScale = 0.82;
      blossomVis = true;
    } else if (health <= 75) {
      targetColor = healthyColor;
      targetScale = 0.95;
      blossomVis = true;
    } else {
      targetColor = thrivingColor;
      targetScale = 1.05;
      blossomVis = true;
    }

    currentHealthColor.lerp(targetColor, Math.min(1.0, delta * 3.0));
    currentScaleMult = THREE.MathUtils.damp(currentScaleMult, targetScale, 4.0, delta);

    foliageMeshes.forEach((mesh) => {
      const base = mesh.userData.baseScale as THREE.Vector3;
      mesh.scale.set(
        base.x * currentScaleMult,
        base.y * currentScaleMult,
        base.z * currentScaleMult
      );

      const droopOffset = state === 'withered' || state === 'dead' ? -0.32 : (state === 'thirsty' ? -0.12 : 0);
      mesh.position.y = mesh.userData.baseY + droopOffset;

      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.color.copy(currentHealthColor);

      if (wateringGlowTimer > 0) {
        mat.emissive.setHex(0x10b981);
        mat.emissiveIntensity = (wateringGlowTimer / 1.8) * 0.45;
      } else {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    });

    if (wateringGlowTimer > 0) {
      wateringGlowTimer = Math.max(0, wateringGlowTimer - delta);
    }

    blossomMeshes.forEach((b) => {
      b.visible = blossomVis;
      const bMat = b.material as THREE.MeshStandardMaterial;
      if (state === 'thirsty') {
        bMat.color.setHex(0xfbbf24);
      } else {
        bMat.color.setHex(0xf472b6);
      }
    });

    if (state === 'dead') {
      pMat.color.setHex(0x94a3b8);
    } else if (state === 'withered') {
      pMat.color.setHex(0xb45309);
    } else {
      pMat.color.setHex(0xf472b6);
    }
  };

  const update = (elapsed: number, delta: number, windSpeed: number = 3.2) => {
    // 1. Wind Gust Force & Ambient Aerodynamics
    const windIntensity = (windSpeed / 5.0);
    const ambientWindZ = Math.sin(elapsed * (1.6 + windIntensity * 0.8)) * (0.015 + windIntensity * 0.02)
      + Math.cos(elapsed * 2.3) * 0.01;
    const ambientWindX = Math.sin(elapsed * 1.2) * 0.012;

    // Second-order spring physics on trunk
    const springForceZ = -trunkStiffness * trunkSwayZ;
    const dampingForceZ = -trunkDamping * trunkVelZ;
    trunkVelZ += (springForceZ + dampingForceZ) * delta;
    trunkSwayZ += trunkVelZ * delta;

    const springForceX = -trunkStiffness * trunkSwayX;
    const dampingForceX = -trunkDamping * trunkVelX;
    trunkVelX += (springForceX + dampingForceX) * delta;
    trunkSwayX += trunkVelX * delta;

    // Apply combined physics sway to main trunk
    treeGroup.rotation.z = ambientWindZ + trunkSwayZ;
    treeGroup.rotation.x = ambientWindX + trunkSwayX;

    // 2. Hierarchical Secondary Branch Lag Physics
    const branchStiffness = 45.0;
    const branchDampingFactor = 5.0;
    const bSpring = -branchStiffness * (branchSwayZ - trunkSwayZ * 0.8);
    const bDamp = -branchDampingFactor * branchVelZ;
    branchVelZ += (bSpring + bDamp) * delta;
    branchSwayZ += branchVelZ * delta;

    branchMeshes.forEach((branch) => {
      const { lagPhase } = branch.userData;
      branch.rotation.z = Math.sin(elapsed * 2.5 + lagPhase) * (0.02 + windIntensity * 0.02) + branchSwayZ * 0.4;
    });

    // 3. Foliage Clusters Aerodynamic Fluttering & Breathing
    foliageMeshes.forEach((fMesh) => {
      const { lag, basePos } = fMesh.userData;
      const flutter = Math.sin(elapsed * 4.0 + lag * 8.0) * (0.01 + windIntensity * 0.025);
      fMesh.rotation.z = flutter;
      fMesh.rotation.x = Math.cos(elapsed * 3.2 + lag * 6.0) * (0.01 + windIntensity * 0.02);

      // Subtle volumetric breathing
      const breath = 1.0 + Math.sin(elapsed * 2.0 + lag * 4.0) * 0.025;
      const baseS = fMesh.userData.baseScale as THREE.Vector3;
      fMesh.scale.set(
        baseS.x * currentScaleMult * breath,
        baseS.y * currentScaleMult * breath,
        baseS.z * currentScaleMult * breath
      );
    });

    // 4. Blossoms Gentle Flutter
    blossomMeshes.forEach((b) => {
      const { basePos, seed } = b.userData;
      b.position.y = (basePos as THREE.Vector3).y + Math.sin(elapsed * 3.0 + seed) * 0.04;
    });

    // 5. Falling Petals Realistic Aerodynamic Tumbling
    const pos = pGeom.attributes.position as THREE.BufferAttribute;
    const windPushX = -windIntensity * 0.015;

    for (let i = 0; i < particleCount; i++) {
      const p = pVelocities[i];
      p.flutterPhase += delta * p.spinSpeed;

      let x = pos.getX(i) + p.vx + windPushX + Math.sin(p.flutterPhase) * 0.012;
      let y = pos.getY(i) + p.vy;
      let z = pos.getZ(i) + p.vz + Math.cos(p.flutterPhase) * 0.012;

      // When touching island ground or waterfall rim, loop back
      if (y < 0.1) {
        y = 3.3 + Math.random() * 1.3;
        x = (Math.random() - 0.5) * 2.4;
        z = (Math.random() - 0.5) * 2.4;
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
  };

  return {
    group: treeGroup,
    trunkMesh,
    branchMeshes,
    foliageMeshes,
    blossomMeshes,
    fallingParticles,
    clickableObjects,
    triggerSway,
    updateHealthVisuals,
    update,
    triggerWateringGlow,
  };
}
