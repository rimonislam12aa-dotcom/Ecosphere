import * as THREE from 'three';

/**
 * Procedural PBR materials and procedural canvas textures for EcoSphere.
 * 100% self-contained with zero 404 dependencies.
 */

// Helpers for procedural canvas textures
function createNoiseCanvas(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// 1. Procedural Cliff Rock Texture (Stratified layered rock)
export function createRockTexture(): THREE.CanvasTexture {
  return createNoiseCanvas(512, 512, (ctx) => {
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 512, 512);

    // Sedimentary strata bands
    for (let y = 0; y < 512; y += 4) {
      const shade = Math.floor(60 + Math.sin(y * 0.05) * 20 + Math.random() * 25);
      ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 12})`;
      ctx.fillRect(0, y, 512, 4);
    }

    // Cracks and flecks
    for (let i = 0; i < 3000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const size = 1 + Math.random() * 3;
      const brightness = Math.random() > 0.5 ? 200 : 30;
      ctx.fillStyle = `rgba(${brightness}, ${brightness}, ${brightness}, 0.15)`;
      ctx.fillRect(x, y, size, size);
    }
  });
}

// 2. Procedural Grass Texture (Vibrant stylized meadow)
export function createGrassTexture(): THREE.CanvasTexture {
  return createNoiseCanvas(512, 512, (ctx) => {
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle meadow tufts and tonal gradients
    for (let i = 0; i < 6000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const g = 170 + Math.floor(Math.random() * 60);
      const r = 25 + Math.floor(Math.random() * 45);
      const b = 50 + Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.3)`;
      ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
    }
  });
}

// 3. Procedural Tree Bark Texture (Gnarled stylized wood grain)
export function createBarkTexture(): THREE.CanvasTexture {
  return createNoiseCanvas(256, 512, (ctx) => {
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(0, 0, 256, 512);

    // Vertical grain grooves
    for (let x = 0; x < 256; x += 3) {
      const offset = Math.sin(x * 0.1) * 15;
      const dark = 40 + Math.floor(Math.random() * 35);
      ctx.strokeStyle = `rgba(${dark + 20}, ${dark}, ${dark * 0.6}, 0.4)`;
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      ctx.moveTo(x + offset, 0);
      ctx.lineTo(x + offset + (Math.random() * 6 - 3), 512);
      ctx.stroke();
    }
  });
}

// 4. Procedural Water Normal / Ripple Texture
export function createWaterRippleTexture(): THREE.CanvasTexture {
  return createNoiseCanvas(256, 256, (ctx) => {
    ctx.fillStyle = '#8080ff'; // flat tangent space normal
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 80; i++) {
      const cx = Math.random() * 256;
      const cy = Math.random() * 256;
      const radius = 8 + Math.random() * 30;

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, 'rgba(180, 180, 255, 0.4)');
      grad.addColorStop(0.5, 'rgba(100, 100, 255, 0.2)');
      grad.addColorStop(1, 'rgba(128, 128, 255, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export interface TerrariumMaterials {
  rockMaterial: THREE.MeshStandardMaterial;
  grassMaterial: THREE.MeshStandardMaterial;
  dirtMaterial: THREE.MeshStandardMaterial;
  barkMaterial: THREE.MeshStandardMaterial;
  foliageMaterials: THREE.MeshStandardMaterial[];
  blossomMaterial: THREE.MeshStandardMaterial;
  waterMaterial: THREE.MeshStandardMaterial;
  cloudMaterial: THREE.MeshStandardMaterial;
  crystalMaterial: THREE.MeshPhysicalMaterial;
  stonePropMaterial: THREE.MeshStandardMaterial;
  woodDockMaterial: THREE.MeshStandardMaterial;
}

export function createTerrariumMaterials(): TerrariumMaterials {
  const rockTex = createRockTexture();
  rockTex.repeat.set(2, 2);

  const grassTex = createGrassTexture();
  grassTex.repeat.set(3, 3);

  const barkTex = createBarkTexture();
  barkTex.repeat.set(1, 3);

  const rockMaterial = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    map: rockTex,
    roughness: 0.85,
    metalness: 0.1,
    flatShading: true,
  });

  const dirtMaterial = new THREE.MeshStandardMaterial({
    color: 0x5b3a29,
    roughness: 0.95,
    metalness: 0.05,
    flatShading: true,
  });

  const grassMaterial = new THREE.MeshStandardMaterial({
    color: 0x38a169,
    map: grassTex,
    roughness: 0.7,
    metalness: 0.05,
    flatShading: false,
  });

  const barkMaterial = new THREE.MeshStandardMaterial({
    color: 0x6d4c41,
    map: barkTex,
    roughness: 0.8,
    metalness: 0.05,
    flatShading: true,
  });

  // Multiple canopy foliage material layers for vibrant color variation and health reaction
  const foliageMaterials = [
    new THREE.MeshStandardMaterial({
      color: 0x22c55e, // Vibrant Emerald
      roughness: 0.65,
      metalness: 0.05,
      flatShading: true,
    }),
    new THREE.MeshStandardMaterial({
      color: 0x16a34a, // Deep Forest
      roughness: 0.65,
      metalness: 0.05,
      flatShading: true,
    }),
    new THREE.MeshStandardMaterial({
      color: 0x4ade80, // Spring Light Green
      roughness: 0.6,
      metalness: 0.05,
      flatShading: true,
    }),
  ];

  const blossomMaterial = new THREE.MeshStandardMaterial({
    color: 0xf472b6, // Soft Rose Cherry Blossom
    roughness: 0.5,
    metalness: 0.1,
    emissive: 0x831843,
    emissiveIntensity: 0.25,
  });

  const waterMaterial = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.82,
    roughness: 0.15,
    metalness: 0.2,
    depthWrite: false,
  });

  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.9,
    metalness: 0.0,
    transparent: true,
    opacity: 0.88,
    flatShading: true,
  });

  const crystalMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    transmission: 0.6,
    opacity: 0.9,
    transparent: true,
    roughness: 0.15,
    metalness: 0.1,
    ior: 1.5,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
  });

  const stonePropMaterial = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.75,
    metalness: 0.1,
    flatShading: true,
  });

  const woodDockMaterial = new THREE.MeshStandardMaterial({
    color: 0x854d0e,
    roughness: 0.8,
    metalness: 0.05,
  });

  return {
    rockMaterial,
    grassMaterial,
    dirtMaterial,
    barkMaterial,
    foliageMaterials,
    blossomMaterial,
    waterMaterial,
    cloudMaterial,
    crystalMaterial,
    stonePropMaterial,
    woodDockMaterial,
  };
}
