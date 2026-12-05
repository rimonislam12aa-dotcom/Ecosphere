import * as THREE from 'three';
import { proceduralAudio } from '../audio/proceduralAudio';

export interface WateringEffectSystem {
  group: THREE.Group;
  triggerWatering: (wasRevived: boolean) => void;
  update: (elapsed: number, delta: number) => void;
}

export function createWateringEffect(): WateringEffectSystem {
  const effectGroup = new THREE.Group();
  effectGroup.name = 'WateringEffect';

  // 1. Miniature Raincloud Puff hovering over the tree
  const cloudGroup = new THREE.Group();
  cloudGroup.position.set(-0.2, 5.8, -0.2); // Positioned above central tree
  cloudGroup.scale.setScalar(0.001); // Initially hidden
  effectGroup.add(cloudGroup);

  const cloudPuffMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd, // Soft baby blue raincloud
    roughness: 0.8,
    metalness: 0.05,
    flatShading: true,
  });

  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + Math.random() * 0.25, 1), cloudPuffMat);
    puff.position.set((i - 1.5) * 0.35, (Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.25);
    cloudGroup.add(puff);
  }

  // 2. Sparkling Droplets Cascade
  const dropCount = 180;
  const dropGeom = new THREE.BufferGeometry();
  const dropPositions = new Float32Array(dropCount * 3);
  const dropVelocities = new Float32Array(dropCount * 3);

  for (let i = 0; i < dropCount; i++) {
    dropPositions[i * 3] = -0.2 + (Math.random() - 0.5) * 1.8;
    dropPositions[i * 3 + 1] = 5.6;
    dropPositions[i * 3 + 2] = -0.2 + (Math.random() - 0.5) * 1.8;

    dropVelocities[i * 3] = (Math.random() - 0.5) * 0.01;
    dropVelocities[i * 3 + 1] = -0.15 - Math.random() * 0.1;
    dropVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.01;
  }
  dropGeom.setAttribute('position', new THREE.BufferAttribute(dropPositions, 3));

  const dropMat = new THREE.PointsMaterial({
    color: 0x38bdf8,
    size: 0.14,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dropPoints = new THREE.Points(dropGeom, dropMat);
  effectGroup.add(dropPoints);

  // 3. Ascending Life / Rejuvenation Motes
  const moteCount = 60;
  const moteGeom = new THREE.BufferGeometry();
  const motePositions = new Float32Array(moteCount * 3);
  const moteVelocities = new Float32Array(moteCount * 3);

  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = -0.2 + (Math.random() - 0.5) * 2.2;
    motePositions[i * 3 + 1] = 1.3 + Math.random() * 0.5;
    motePositions[i * 3 + 2] = -0.2 + (Math.random() - 0.5) * 2.2;

    moteVelocities[i * 3] = (Math.random() - 0.5) * 0.02;
    moteVelocities[i * 3 + 1] = 0.04 + Math.random() * 0.04;
    moteVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
  }
  moteGeom.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));

  const moteMat = new THREE.PointsMaterial({
    color: 0x4ade80, // Emerald glowing motes
    size: 0.22,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motePoints = new THREE.Points(moteGeom, moteMat);
  effectGroup.add(motePoints);

  let effectTimer = 0;
  let activeDuration = 2.4;

  const triggerWatering = (wasRevived: boolean) => {
    effectTimer = activeDuration;
    if (wasRevived) {
      proceduralAudio.playRevivalSfx();
      moteMat.color.setHex(0xfbbf24); // Golden revival radiance
    } else {
      proceduralAudio.playWateringSfx();
      moteMat.color.setHex(0x4ade80); // Emerald growth radiance
    }

    // Reset droplet heights
    const pos = dropGeom.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < dropCount; i++) {
      pos.setXYZ(
        i,
        -0.2 + (Math.random() - 0.5) * 1.8,
        5.6 + Math.random() * 0.4,
        -0.2 + (Math.random() - 0.5) * 1.8
      );
    }
    pos.needsUpdate = true;

    // Reset mote heights
    const mPos = moteGeom.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < moteCount; i++) {
      mPos.setXYZ(
        i,
        -0.2 + (Math.random() - 0.5) * 2.4,
        1.2 + Math.random() * 0.8,
        -0.2 + (Math.random() - 0.5) * 2.4
      );
    }
    mPos.needsUpdate = true;
  };

  const update = (elapsed: number, delta: number) => {
    if (effectTimer > 0) {
      effectTimer = Math.max(0, effectTimer - delta);
      const progress = 1.0 - (effectTimer / activeDuration);

      // Cloud appearance & disappearance curve
      let targetCloudScale = 0.001;
      if (progress < 0.2) {
        targetCloudScale = progress / 0.2;
      } else if (progress < 0.8) {
        targetCloudScale = 1.0;
      } else {
        targetCloudScale = (1.0 - progress) / 0.2;
      }
      cloudGroup.scale.setScalar(Math.max(0.001, targetCloudScale));

      // Droplet animation
      dropMat.opacity = Math.min(0.9, targetCloudScale * 1.2);
      const dPos = dropGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dropCount; i++) {
        let y = dPos.getY(i) + dropVelocities[i * 3 + 1];
        if (y < 1.4) {
          y = 5.6 + Math.random() * 0.3;
        }
        dPos.setY(i, y);
      }
      dPos.needsUpdate = true;

      // Ascending motes animation
      moteMat.opacity = Math.min(0.9, targetCloudScale * 1.5);
      const mPos = moteGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < moteCount; i++) {
        let y = mPos.getY(i) + moteVelocities[i * 3 + 1];
        let x = mPos.getX(i) + moteVelocities[i * 3] + Math.sin(elapsed * 4 + i) * 0.005;
        let z = mPos.getZ(i) + moteVelocities[i * 3 + 2] + Math.cos(elapsed * 4 + i) * 0.005;

        if (y > 4.8) {
          y = 1.2;
          x = -0.2 + (Math.random() - 0.5) * 2.2;
          z = -0.2 + (Math.random() - 0.5) * 2.2;
        }
        mPos.setXYZ(i, x, y, z);
      }
      mPos.needsUpdate = true;
    } else {
      cloudGroup.scale.setScalar(0.001);
      dropMat.opacity = 0;
      moteMat.opacity = 0;
    }
  };

  return {
    group: effectGroup,
    triggerWatering,
    update,
  };
}
