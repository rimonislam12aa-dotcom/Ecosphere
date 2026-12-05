import * as THREE from 'three';
import { TerrariumMaterials } from './materials';

export interface EcosystemEntities {
  group: THREE.Group;
  update: (elapsed: number, delta: number, isNight: boolean, windSpeed: number) => void;
}

/**
 * Creates highly realistic animated living elements:
 * - Flocking birds with aerodynamic flight banking and flap-glide cycles
 * - Butterflies with organic fluttering and flower perching/takeoff physics
 * - Volumetric drifting clouds with wind shear response
 * - Bioluminescent night fireflies with Brownian motion
 * - Serpentine multi-joint swimming koi fish in the island pond
 */
export function createEcosystemEntities(materials: TerrariumMaterials): EcosystemEntities {
  const ecosystemGroup = new THREE.Group();
  ecosystemGroup.name = 'EcosystemEntities';

  // -------------------------------------------------------------
  // 1. Aerodynamic Flocking Birds with Flight Banking & Swooping
  // -------------------------------------------------------------
  const birdGroup = new THREE.Group();
  ecosystemGroup.add(birdGroup);

  interface BirdActor {
    group: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    radius: number;
    altitude: number;
    speed: number;
    phase: number;
    swoopTimer: number;
    isSwooping: boolean;
  }
  const birds: BirdActor[] = [];

  const birdMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.6,
    metalness: 0.1,
    flatShading: true,
  });

  const birdBeakMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.5,
  });

  for (let i = 0; i < 4; i++) {
    const bGroup = new THREE.Group();

    // Fuselage / body
    const bodyGeom = new THREE.ConeGeometry(0.09, 0.45, 5);
    bodyGeom.rotateX(Math.PI / 2);
    const body = new THREE.Mesh(bodyGeom, birdMat);
    bGroup.add(body);

    // Beak
    const beakGeom = new THREE.ConeGeometry(0.04, 0.12, 4);
    beakGeom.rotateX(Math.PI / 2);
    beakGeom.translate(0, 0, 0.28);
    const beak = new THREE.Mesh(beakGeom, birdBeakMat);
    bGroup.add(beak);

    // Left Wing
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(-0.42, 0.09);
    wingShape.lineTo(-0.36, -0.16);
    wingShape.closePath();
    const wingGeom = new THREE.ShapeGeometry(wingShape);
    wingGeom.rotateX(Math.PI / 2);

    const leftWing = new THREE.Mesh(wingGeom, birdMat);
    leftWing.position.set(-0.06, 0.02, 0);
    bGroup.add(leftWing);

    // Right Wing
    const rightWingGeom = wingGeom.clone();
    rightWingGeom.scale(-1, 1, 1);
    const rightWing = new THREE.Mesh(rightWingGeom, birdMat);
    rightWing.position.set(0.06, 0.02, 0);
    bGroup.add(rightWing);

    birdGroup.add(bGroup);
    birds.push({
      group: bGroup,
      leftWing,
      rightWing,
      radius: 7.2 + i * 1.4,
      altitude: 3.8 + i * 0.9,
      speed: 0.36 + (i % 2) * 0.07,
      phase: i * 1.57,
      swoopTimer: 8 + Math.random() * 12,
      isSwooping: false,
    });
  }

  // -------------------------------------------------------------
  // 2. Realistic Butterflies with Perching & Takeoff States
  // -------------------------------------------------------------
  const butterflyGroup = new THREE.Group();
  ecosystemGroup.add(butterflyGroup);

  type ButterflyState = 'flying' | 'perched';

  interface ButterflyActor {
    group: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    state: ButterflyState;
    currentPos: THREE.Vector3;
    targetPos: THREE.Vector3;
    perchSpot: THREE.Vector3;
    perchTimer: number;
    flightTimer: number;
    wingAngle: number;
    paletteColor: number;
  }
  const butterflies: ButterflyActor[] = [];

  const butterflyPalettes = [
    0x38bdf8, // Azure Blue
    0xf97316, // Monarch Orange
    0xa855f7, // Amethyst
    0xfacc15, // Golden Swallowtail
    0x34d399, // Emerald Mint
    0xf43f5e, // Ruby Crimson
  ];

  // Designated flower & stone perching spots on the island
  const perchSpots = [
    new THREE.Vector3(-1.8, 1.45, 1.2),  // Rock ledge
    new THREE.Vector3(1.4, 1.35, 1.6),   // Flower cluster
    new THREE.Vector3(-0.6, 2.8, -0.8),  // Tree branch bough
    new THREE.Vector3(2.1, 1.3, -1.2),   // Mossy rock
    new THREE.Vector3(0.8, 3.1, 0.6),    // Canopy blossom
    new THREE.Vector3(-2.2, 1.35, -1.8), // Garden flora
  ];

  for (let i = 0; i < 6; i++) {
    const bfGroup = new THREE.Group();

    const wingMat = new THREE.MeshStandardMaterial({
      color: butterflyPalettes[i],
      side: THREE.DoubleSide,
      roughness: 0.4,
      metalness: 0.1,
      transparent: true,
      opacity: 0.94,
    });

    const bWingShape = new THREE.Shape();
    bWingShape.moveTo(0, 0);
    bWingShape.bezierCurveTo(-0.08, 0.13, -0.22, 0.11, -0.18, 0.02);
    bWingShape.bezierCurveTo(-0.2, -0.07, -0.09, -0.13, 0, -0.05);
    bWingShape.closePath();

    const bWingGeom = new THREE.ShapeGeometry(bWingShape);

    const leftWing = new THREE.Mesh(bWingGeom, wingMat);
    leftWing.position.set(-0.012, 0, 0);
    bfGroup.add(leftWing);

    const rightWingGeom = bWingGeom.clone();
    rightWingGeom.scale(-1, 1, 1);
    const rightWing = new THREE.Mesh(rightWingGeom, wingMat);
    rightWing.position.set(0.012, 0, 0);
    bfGroup.add(rightWing);

    const thorax = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.11, 4), birdMat);
    thorax.rotation.x = Math.PI / 2;
    bfGroup.add(thorax);

    bfGroup.scale.setScalar(0.75 + (i % 3) * 0.15);
    butterflyGroup.add(bfGroup);

    const spot = perchSpots[i % perchSpots.length];
    bfGroup.position.copy(spot);

    butterflies.push({
      group: bfGroup,
      leftWing,
      rightWing,
      state: 'flying',
      currentPos: spot.clone().add(new THREE.Vector3(0, 1.0, 0)),
      targetPos: spot.clone().add(new THREE.Vector3(0, 1.2, 0)),
      perchSpot: spot,
      perchTimer: 0,
      flightTimer: 3 + Math.random() * 5,
      wingAngle: 0,
      paletteColor: butterflyPalettes[i],
    });
  }

  // -------------------------------------------------------------
  // 3. Volumetric Drifting Clouds
  // -------------------------------------------------------------
  const cloudsGroup = new THREE.Group();
  ecosystemGroup.add(cloudsGroup);

  interface CloudActor {
    group: THREE.Group;
    speed: number;
    initialZ: number;
  }
  const clouds: CloudActor[] = [];

  const cloudConfigs = [
    { x: -9, y: 5.5, z: -4, scale: 1.4, speed: 0.38 },
    { x: -3, y: 6.8, z: 5, scale: 1.15, speed: 0.32 },
    { x: 5, y: 5.0, z: -6, scale: 1.6, speed: 0.42 },
    { x: 11, y: 6.2, z: 2, scale: 1.25, speed: 0.36 },
    { x: -15, y: 7.2, z: 0, scale: 1.5, speed: 0.28 },
  ];

  cloudConfigs.forEach((cfg) => {
    const cCluster = new THREE.Group();
    cCluster.position.set(cfg.x, cfg.y, cfg.z);

    const puffCount = 5;
    for (let p = 0; p < puffCount; p++) {
      const puffGeom = new THREE.DodecahedronGeometry(0.75 + Math.random() * 0.45, 1);
      const puff = new THREE.Mesh(puffGeom, materials.cloudMaterial);
      puff.position.set(
        (p - 2) * 0.7 + (Math.random() - 0.5) * 0.3,
        (Math.random() - 0.5) * 0.3,
        (Math.random() - 0.5) * 0.5
      );
      puff.castShadow = true;
      cCluster.add(puff);
    }

    cCluster.scale.setScalar(cfg.scale);
    cloudsGroup.add(cCluster);
    clouds.push({
      group: cCluster,
      speed: cfg.speed,
      initialZ: cfg.z,
    });
  });

  // -------------------------------------------------------------
  // 4. Bioluminescent Fireflies (Night motes with Brownian drift)
  // -------------------------------------------------------------
  const fireflyCount = 45;
  const fireflyGeom = new THREE.BufferGeometry();
  const fireflyPositions = new Float32Array(fireflyCount * 3);
  const fireflyVelocities = new Float32Array(fireflyCount * 3);

  for (let i = 0; i < fireflyCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const rad = 0.6 + Math.random() * 4.2;
    fireflyPositions[i * 3] = Math.cos(angle) * rad;
    fireflyPositions[i * 3 + 1] = 1.3 + Math.random() * 2.2;
    fireflyPositions[i * 3 + 2] = Math.sin(angle) * rad;

    fireflyVelocities[i * 3] = (Math.random() - 0.5) * 0.015;
    fireflyVelocities[i * 3 + 1] = (Math.random() - 0.5) * 0.01;
    fireflyVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.015;
  }
  fireflyGeom.setAttribute('position', new THREE.BufferAttribute(fireflyPositions, 3));

  const fireflyMat = new THREE.PointsMaterial({
    color: 0x4ade80,
    size: 0.18,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fireflies = new THREE.Points(fireflyGeom, fireflyMat);
  ecosystemGroup.add(fireflies);

  // -------------------------------------------------------------
  // 5. Serpentine Multi-Joint Swimming Koi in the Pond
  // -------------------------------------------------------------
  const koiGroup = new THREE.Group();
  ecosystemGroup.add(koiGroup);

  const koiMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.25,
    metalness: 0.1,
  });

  interface KoiActor {
    group: THREE.Group;
    bodyMesh: THREE.Mesh;
    tailMesh: THREE.Mesh;
    angle: number;
    speed: number;
    radius: number;
  }
  const koiFish: KoiActor[] = [];

  for (let k = 0; k < 2; k++) {
    const kGroup = new THREE.Group();

    // Head/body
    const kBody = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.26, 6), koiMat);
    kBody.rotateX(Math.PI / 2);
    kGroup.add(kBody);

    // Tail fin
    const kTail = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.13), koiMat);
    kTail.rotateX(Math.PI / 2);
    kTail.position.set(0, 0, -0.19);
    kGroup.add(kTail);

    kGroup.position.set(2.7, 0.92, 0.4);
    koiGroup.add(kGroup);
    koiFish.push({
      group: kGroup,
      bodyMesh: kBody,
      tailMesh: kTail,
      angle: k * Math.PI,
      speed: 0.65 + k * 0.2,
      radius: 0.6 + k * 0.15,
    });
  }

  // -------------------------------------------------------------
  // Realistic Animation Update Loop
  // -------------------------------------------------------------
  const update = (elapsed: number, delta: number, isNight: boolean, windSpeed: number) => {
    // 1. Birds Aerodynamic Flight & Banking Simulation
    birds.forEach((b) => {
      b.phase += delta * b.speed;
      b.swoopTimer -= delta;

      // Occasional graceful swoop towards tree
      let swoopAltitudeOffset = 0;
      if (b.swoopTimer <= 0 && !b.isSwooping) {
        b.isSwooping = true;
      }
      if (b.isSwooping) {
        swoopAltitudeOffset = -Math.sin((b.phase % Math.PI)) * 1.2;
        if (swoopAltitudeOffset >= -0.05 && b.swoopTimer < -2.0) {
          b.isSwooping = false;
          b.swoopTimer = 10 + Math.random() * 15;
        }
      }

      const x = Math.cos(b.phase) * b.radius;
      const z = Math.sin(b.phase) * b.radius;
      const y = b.altitude + Math.sin(b.phase * 2) * 0.5 + swoopAltitudeOffset;

      b.group.position.set(x, y, z);

      // Tangent direction
      const nextX = Math.cos(b.phase + 0.05) * b.radius;
      const nextZ = Math.sin(b.phase + 0.05) * b.radius;
      b.group.lookAt(nextX, y, nextZ);

      // Authentic aerodynamic banking (rolls into circular orbit)
      const bankingAngle = -0.38 + (windSpeed / 20) * -0.15;
      b.group.rotation.z = bankingAngle;

      // Flap cadence: faster during swoop climb, gentle glide during descent
      const isAscending = Math.cos(b.phase * 2) > -0.2;
      if (isAscending) {
        const flap = Math.sin(elapsed * 15 + b.phase) * 0.75;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;
      } else {
        // Glide posture
        b.leftWing.rotation.z = THREE.MathUtils.damp(b.leftWing.rotation.z, 0.08, 6, delta);
        b.rightWing.rotation.z = THREE.MathUtils.damp(b.rightWing.rotation.z, -0.08, 6, delta);
      }
    });

    // 2. Butterflies Perching & Takeoff State Machine
    butterflies.forEach((bf, idx) => {
      if (bf.state === 'flying') {
        bf.flightTimer -= delta;

        // Move towards target
        bf.currentPos.lerp(bf.targetPos, Math.min(1.0, delta * 1.8));

        // Add organic fluttering noise
        const noiseY = Math.sin(elapsed * 4 + idx) * 0.08;
        bf.group.position.set(bf.currentPos.x, bf.currentPos.y + noiseY, bf.currentPos.z);
        bf.group.lookAt(bf.targetPos.x, bf.targetPos.y, bf.targetPos.z);

        // High frequency wing fluttering
        const flap = Math.sin(elapsed * 26 + idx * 2.5) * 0.85;
        bf.leftWing.rotation.y = flap;
        bf.rightWing.rotation.y = -flap;

        // Check if arrived near destination
        if (bf.currentPos.distanceTo(bf.targetPos) < 0.25 || bf.flightTimer <= 0) {
          // Choose whether to perch or find new flight waypoint
          if (Math.random() > 0.4) {
            // Perch on spot
            bf.state = 'perched';
            bf.perchTimer = 2.5 + Math.random() * 3.5;
            bf.group.position.copy(bf.perchSpot);
            bf.group.rotation.set(0, Math.random() * Math.PI * 2, 0);
          } else {
            // New flight target around tree
            const angle = Math.random() * Math.PI * 2;
            const rad = 1.0 + Math.random() * 2.8;
            bf.targetPos.set(Math.cos(angle) * rad, 1.6 + Math.random() * 2.2, Math.sin(angle) * rad);
            bf.flightTimer = 3 + Math.random() * 4;
          }
        }
      } else {
        // Perched state: resting on flower/stone with occasional slow wing twitches
        bf.perchTimer -= delta;

        // Gentle resting wing fold with occasional twitch
        const twitch = Math.sin(elapsed * 1.5 + idx) > 0.95 ? Math.sin(elapsed * 18) * 0.3 : 0;
        const foldAngle = 0.25 + twitch;
        bf.leftWing.rotation.y = foldAngle;
        bf.rightWing.rotation.y = -foldAngle;

        if (bf.perchTimer <= 0) {
          // Take off into flight!
          bf.state = 'flying';
          bf.flightTimer = 4 + Math.random() * 4;
          bf.targetPos.set(
            bf.perchSpot.x + (Math.random() - 0.5) * 3,
            bf.perchSpot.y + 1.2 + Math.random() * 1.5,
            bf.perchSpot.z + (Math.random() - 0.5) * 3
          );
        }
      }
    });

    // 3. Clouds drift across the sky with wind acceleration
    const cloudWindMult = 1.0 + (windSpeed / 4.5);
    clouds.forEach((c) => {
      c.group.position.x += delta * c.speed * cloudWindMult;
      if (c.group.position.x > 18) {
        c.group.position.x = -18;
      }
    });

    // 4. Bioluminescent Fireflies at Night
    const targetFireflyOpacity = isNight ? 0.92 : 0.0;
    fireflyMat.opacity = THREE.MathUtils.damp(fireflyMat.opacity, targetFireflyOpacity, 2.0, delta);

    if (fireflyMat.opacity > 0.05) {
      const pos = fireflyGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fireflyCount; i++) {
        let x = pos.getX(i) + fireflyVelocities[i * 3] + Math.sin(elapsed * 2 + i) * 0.007;
        let y = pos.getY(i) + fireflyVelocities[i * 3 + 1] + Math.cos(elapsed * 1.5 + i) * 0.005;
        let z = pos.getZ(i) + fireflyVelocities[i * 3 + 2] + Math.sin(elapsed * 1.8 + i) * 0.007;

        if (y < 1.3 || y > 3.8) fireflyVelocities[i * 3 + 1] *= -1;
        const rad = Math.sqrt(x * x + z * z);
        if (rad > 4.6) {
          x *= 0.98;
          z *= 0.98;
        }

        pos.setXYZ(i, x, y, z);
      }
      pos.needsUpdate = true;
    }

    // 5. Serpentine Swimming Koi Fish with Fluid Spine Motion
    koiFish.forEach((k) => {
      k.angle += delta * k.speed;
      const kx = 2.7 + Math.cos(k.angle) * k.radius;
      const kz = 0.4 + Math.sin(k.angle) * k.radius;
      k.group.position.set(kx, 0.9, kz);

      const nextA = k.angle + 0.1;
      k.group.lookAt(2.7 + Math.cos(nextA) * k.radius, 0.9, 0.4 + Math.sin(nextA) * k.radius);

      // Spine wave oscillation
      const spineWave = Math.sin(elapsed * 7 * k.speed);
      k.bodyMesh.rotation.y = spineWave * 0.15;
      k.tailMesh.rotation.y = spineWave * 0.45;
    });
  };

  return {
    group: ecosystemGroup,
    update,
  };
}
