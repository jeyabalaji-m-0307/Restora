import * as THREE from 'three';
import { computeSeatWorldTransform } from '../../services/virtualDining/virtualDiningRules';
import type {
  ChairStyle,
  FurnitureMaterialFinish,
  LightingPreset,
  SeatStatus,
  VirtualFurnitureItem,
  VirtualSeat,
  VirtualVenueLayout,
} from '../../services/virtualDining/virtualDiningTypes';

export interface SeatMeshBundle {
  seatId: string;
  furnitureId: string;
  seat: VirtualSeat;
  furniture: VirtualFurnitureItem;
  hitMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  ringMaterial: THREE.MeshStandardMaterial;
  cushionMesh: THREE.Mesh;
  baseColorHex: number;
}

export interface ProceduralTexturePack {
  marble: THREE.CanvasTexture;
  travertine: THREE.CanvasTexture;
  gardenStone: THREE.CanvasTexture;
  velvet: THREE.CanvasTexture;
  walnut: THREE.CanvasTexture;
  oceanBackdrop: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4,
  isLinear = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isLinear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  // 1. Calacatta Gold & Platinum Veined Marble
  const marble = makeCanvasTexture(
    512,
    (ctx, w, h) => {
      const base = ctx.createLinearGradient(0, 0, w, h);
      base.addColorStop(0, '#F7F4EF');
      base.addColorStop(0.5, '#EFECE6');
      base.addColorStop(1, '#F5F1EB');
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);

      // Soft cloudy mineral patches
      for (let i = 0; i < 14; i++) {
        const cx = ((i * 89) % w);
        const cy = ((i * 131) % h);
        const r = 65 + (i % 4) * 32;
        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
        g.addColorStop(0, 'rgba(182, 168, 152, 0.14)');
        g.addColorStop(1, 'rgba(245, 241, 235, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // Organic curved veins (warm bronze + cool dove gray)
      for (let i = 0; i < 22; i++) {
        ctx.strokeStyle =
          i % 4 === 0
            ? 'rgba(154, 126, 94, 0.24)'
            : i % 2 === 0
            ? 'rgba(136, 128, 122, 0.2)'
            : 'rgba(190, 182, 174, 0.16)';
        ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.1;
        ctx.beginPath();
        let x = (i * 41) % w;
        let y = 0;
        ctx.moveTo(x, y);
        for (let step = 0; step < 9; step++) {
          const cpX = x + Math.sin(i * 1.3 + step * 0.85) * 38;
          const cpY = y + h / 18;
          x += Math.cos(i * 0.7 + step * 1.1) * 26;
          y += h / 9;
          ctx.quadraticCurveTo(cpX, cpY, x, y);
        }
        ctx.stroke();
      }
    },
    1,
    1,
    maxAnisotropy
  );

  // 2. Large-Format Honed Travertine Architectural Floor Slabs
  const travertine = makeCanvasTexture(
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#E8DFD3';
      ctx.fillRect(0, 0, w, h);
      const tile = w / 2;
      const tones = ['#EFE8DE', '#E9E0D3', '#ECE4D8', '#E6DDD0'];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = tones[r * 2 + c];
          ctx.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4);
          // Subtle travertine mineral streaks inside each slab
          for (let s = 0; s < 14; s++) {
            ctx.fillStyle = s % 2 === 0 ? 'rgba(111, 78, 55, 0.04)' : 'rgba(255, 255, 255, 0.08)';
            ctx.fillRect(
              c * tile + 4,
              r * tile + 8 + ((s * 19 + c * 11) % (tile - 16)),
              tile - 8,
              2 + (s % 3)
            );
          }
          ctx.strokeStyle = 'rgba(111, 78, 55, 0.16)';
          ctx.lineWidth = 2;
          ctx.strokeRect(c * tile + 1, r * tile + 1, tile - 2, tile - 2);
        }
      }
    },
    6,
    6,
    maxAnisotropy
  );

  // 3. Courtyard Garden Stone Pavers (for Garden Pavilion & Terrace)
  const gardenStone = makeCanvasTexture(
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#D9D2C5';
      ctx.fillRect(0, 0, w, h);
      const rows = 4;
      const cols = 2;
      const rw = w / cols;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (rw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * rw + offset;
          const y = r * rh;
          ctx.fillStyle = (r + c) % 2 === 0 ? '#E2DACD' : '#D7CFC0';
          ctx.fillRect(x + 3, y + 3, rw - 6, rh - 6);
          ctx.strokeStyle = 'rgba(84, 98, 76, 0.22)';
          ctx.lineWidth = 3;
          ctx.strokeRect(x + 2, y + 2, rw - 4, rh - 4);
        }
      }
    },
    3,
    2,
    maxAnisotropy
  );

  // 4. Micro-Woven Velvet / Bouclé Upholstery
  const velvet = makeCanvasTexture(
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? 'rgba(0, 0, 0, 0.045)' : 'rgba(255, 255, 255, 0.04)';
        ctx.fillRect(0, y, w, 1.5);
      }
      for (let x = 0; x < w; x += 6) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.02)';
        ctx.fillRect(x, 0, 1, h);
      }
    },
    2,
    2,
    maxAnisotropy
  );

  // 5. Bookmatched Espresso Walnut Hardwood Grain
  const walnut = makeCanvasTexture(
    512,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#4B3222');
      grad.addColorStop(0.5, '#593C2A');
      grad.addColorStop(1, '#482F20');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 76; i++) {
        ctx.strokeStyle =
          i % 3 === 0 ? 'rgba(28, 16, 9, 0.28)' : 'rgba(138, 98, 68, 0.16)';
        ctx.lineWidth = 1.5 + (i % 3);
        ctx.beginPath();
        const y0 = (i * 7) % h;
        ctx.moveTo(0, y0);
        for (let x = 0; x <= w; x += 64) {
          ctx.lineTo(x, y0 + Math.sin(x * 0.015 + i * 0.5) * 6);
        }
        ctx.stroke();
      }
    },
    1,
    1,
    maxAnisotropy
  );

  // 6. Atmospheric Twilight Coastal Horizon Backdrop
  const oceanBackdrop = makeCanvasTexture(
    512,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#101B32');
      grad.addColorStop(0.32, '#2B3A5E');
      grad.addColorStop(0.52, '#A77258');
      grad.addColorStop(0.61, '#ECC08E');
      grad.addColorStop(0.64, '#244A6E');
      grad.addColorStop(1, '#0C1E33');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft sunlit horizon glow band
      const sunGlow = ctx.createRadialGradient(w * 0.52, h * 0.6, 8, w * 0.52, h * 0.6, w * 0.44);
      sunGlow.addColorStop(0, 'rgba(255, 224, 178, 0.42)');
      sunGlow.addColorStop(1, 'rgba(255, 224, 178, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, w, h);

      // Subtle twilight shimmer ripples across water half
      for (let i = 0; i < 48; i++) {
        const y = h * 0.65 + (i / 48) * h * 0.34;
        const width = 36 + (i % 8) * 24;
        const x = w * 0.52 - width / 2 + Math.sin(i * 1.9) * 70;
        ctx.fillStyle = 'rgba(248, 210, 158, 0.2)';
        ctx.fillRect(x, y, width, 1.8);
      }
    },
    1,
    1,
    maxAnisotropy
  );

  // 7. Soft Radial Ground Contact Shadow Decal (grounds furniture on every GPU/SwiftShader)
  const contactShadow = makeCanvasTexture(
    128,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(24, 16, 12, 0.34)');
      g.addColorStop(0.55, 'rgba(24, 16, 12, 0.14)');
      g.addColorStop(1, 'rgba(24, 16, 12, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    1,
    1,
    1,
    false
  );
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  return {
    marble,
    travertine,
    gardenStone,
    velvet,
    walnut,
    oceanBackdrop,
    contactShadow,
    dispose: () => {
      marble.dispose();
      travertine.dispose();
      gardenStone.dispose();
      velvet.dispose();
      walnut.dispose();
      oceanBackdrop.dispose();
      contactShadow.dispose();
    },
  };
}

function getFinishColor(finish: FurnitureMaterialFinish): number {
  switch (finish) {
    case 'carrara_marble':
      return 0xf5f1eb;
    case 'espresso_walnut':
      return 0x523625;
    case 'champagne_bronze':
      return 0xc6a36e;
    case 'mocha_velvet':
      return 0x6f4e37;
    case 'ivory_travertine':
      return 0xe8dfd2;
    case 'lavender_velvet':
      return 0xb9accf;
  }
}

function getChairBaseColor(chairStyle: ChairStyle, finish: FurnitureMaterialFinish): number {
  if (finish === 'lavender_velvet') return 0x8f7fa8;
  if (chairStyle === 'leather_chair') return 0x583a28;
  if (chairStyle === 'designer_armchair') return 0x7a5942;
  if (chairStyle === 'terrace_chair') return 0xcabca9;
  if (chairStyle === 'sofa_cushion') return 0x6f4e37;
  return 0x634532;
}

/**
 * Updates the visual material state of a seat's refined architectural ring & cushion highlight.
 * Supports Available, Hovered, Selected, Reserved, Occupied, Unavailable, and Held-By-Other-Guest.
 */
export function applySeatVisualState(
  bundle: SeatMeshBundle,
  isSelected: boolean,
  isHovered: boolean,
  isHeldByOther = false
): void {
  const status: SeatStatus = bundle.seat.status;
  const ringMat = bundle.ringMaterial;
  const cushionMat = bundle.cushionMesh.material as THREE.MeshStandardMaterial;

  if (isSelected) {
    ringMat.color.setHex(0xe5c185);
    ringMat.emissive.setHex(0xc89643);
    ringMat.emissiveIntensity = 0.85;
    ringMat.opacity = 0.94;
    cushionMat.emissive.setHex(0x6f4e37);
    cushionMat.emissiveIntensity = 0.3;
    bundle.ringMesh.scale.setScalar(1.1);
    return;
  }

  bundle.ringMesh.scale.setScalar(1.0);

  if (isHeldByOther) {
    ringMat.color.setHex(0xd97706);
    ringMat.emissive.setHex(0xb45309);
    ringMat.emissiveIntensity = 0.55;
    ringMat.opacity = 0.85;
    cushionMat.emissive.setHex(0x78350f);
    cushionMat.emissiveIntensity = 0.14;
    return;
  }

  if (isHovered && status === 'available') {
    ringMat.color.setHex(0xe6e0f0);
    ringMat.emissive.setHex(0xc2b2db);
    ringMat.emissiveIntensity = 0.55;
    ringMat.opacity = 0.86;
    cushionMat.emissive.setHex(0x6f4e37);
    cushionMat.emissiveIntensity = 0.14;
    return;
  }

  cushionMat.emissive.setHex(0x000000);
  cushionMat.emissiveIntensity = 0;

  if (status === 'available') {
    ringMat.color.setHex(0xe5e4e2);
    ringMat.emissive.setHex(0x8e7258);
    ringMat.emissiveIntensity = 0.2;
    ringMat.opacity = 0.46;
  } else if (status === 'reserved') {
    ringMat.color.setHex(0xc88d55);
    ringMat.emissive.setHex(0x7e4c1e);
    ringMat.emissiveIntensity = 0.26;
    ringMat.opacity = 0.64;
  } else if (status === 'occupied') {
    ringMat.color.setHex(0x7c3e3e);
    ringMat.emissive.setHex(0x4d1d1d);
    ringMat.emissiveIntensity = 0.3;
    ringMat.opacity = 0.7;
  } else {
    ringMat.color.setHex(0x6f6b66);
    ringMat.emissive.setHex(0x000000);
    ringMat.emissiveIntensity = 0;
    ringMat.opacity = 0.28;
  }
}

/**
 * Builds the architectural restaurant pavilion shell:
 * Honed travertine marble floor, botanical garden stone courtyard inlay, coffered cove ceiling,
 * floor-to-ceiling panoramic ocean facade, fluted columns, bronze slatted private suite screen,
 * cascading crystal chandeliers, grand concierge desk, and sculpted olive planters + brass lanterns.
 */
export function buildLuxuryRestaurantArchitecture(
  layout: VirtualVenueLayout,
  textures: ProceduralTexturePack,
  isSoftwareGl: boolean
): THREE.Group {
  const arch = new THREE.Group();
  arch.name = 'restora-architecture';
  const rw = layout.roomWidth;
  const rd = layout.roomDepth;
  const ceilingH = 5.3;

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc8a56e,
    metalness: 0.86,
    roughness: 0.22,
  });

  const darkBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x3a2b21,
    metalness: 0.76,
    roughness: 0.34,
  });

  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xf1ebe3,
    roughness: 0.84,
    metalness: 0.03,
  });

  const walnutWallMat = new THREE.MeshStandardMaterial({
    map: textures.walnut,
    roughness: 0.46,
    metalness: 0.05,
  });

  const alabasterGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf7e7cf,
    emissive: 0xdca96a,
    emissiveIntensity: 0.38,
    roughness: 0.55,
  });

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xfff5e2,
    emissive: 0xffd592,
    emissiveIntensity: 0.88,
    roughness: 0.12,
    metalness: 0.24,
  });

  // 1. Honed Travertine Marble Main Floor (Y = 0)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(rw, rd),
    new THREE.MeshStandardMaterial({
      map: textures.travertine,
      roughness: 0.26,
      metalness: 0.06,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = !isSoftwareGl;
  arch.add(floor);

  // Botanical Garden & Terrace Stone Deck Inlay (South Promenade, Z = 4.6..8.4, offset Y=0.008)
  const gardenDeck = new THREE.Mesh(
    new THREE.PlaneGeometry(14.0, 3.8),
    new THREE.MeshStandardMaterial({
      map: textures.gardenStone,
      roughness: 0.76,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  gardenDeck.rotation.x = -Math.PI / 2;
  gardenDeck.position.set(-2.4, 0.008, 6.4);
  gardenDeck.receiveShadow = !isSoftwareGl;
  arch.add(gardenDeck);

  // Subtle champagne-brass architectural floor inlay strips
  const walkwayMat = new THREE.MeshStandardMaterial({
    color: 0xc5a269,
    metalness: 0.84,
    roughness: 0.26,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const northStrip = new THREE.Mesh(new THREE.PlaneGeometry(rw - 2.4, 0.09), walkwayMat);
  northStrip.rotation.x = -Math.PI / 2;
  northStrip.position.set(0, 0.012, -3.5);
  const southStrip = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 0.08), walkwayMat);
  southStrip.rotation.x = -Math.PI / 2;
  southStrip.position.set(-2.4, 0.014, 4.5);
  arch.add(northStrip, southStrip);

  // 2. Coffered Luxury Ceiling with Warm Recessed Cove Beams
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(rw, rd),
    new THREE.MeshStandardMaterial({ color: 0x2a1f18, roughness: 0.8 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = ceilingH;
  arch.add(ceiling);

  for (const bz of [-4.2, 0.4, 4.6]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(rw - 0.4, 0.22, 0.34), darkBronzeMat);
    beam.position.set(0, ceilingH - 0.11, bz);
    const coveStrip = new THREE.Mesh(new THREE.BoxGeometry(rw - 1.4, 0.04, 0.08), alabasterGlowMat);
    coveStrip.position.set(0, ceilingH - 0.23, bz);
    arch.add(beam, coveStrip);
  }

  // 3. Panoramic Ocean Glass Facade (North Wall, Z = -rd/2)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4e6f7,
    roughness: 0.08,
    metalness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.22 : 0.88,
    depthWrite: false,
  });
  const glassWall = new THREE.Mesh(new THREE.PlaneGeometry(rw, ceilingH), glassMat);
  glassWall.position.set(0, ceilingH / 2, -rd / 2 + 0.05);
  arch.add(glassWall);

  for (let x = -rw / 2; x <= rw / 2; x += 2.5) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.11, ceilingH, 0.18), darkBronzeMat);
    mullion.position.set(x, ceilingH / 2, -rd / 2 + 0.08);
    arch.add(mullion);
  }
  const topTransom = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.28, 0.26), darkBronzeMat);
  topTransom.position.set(0, ceilingH - 0.14, -rd / 2 + 0.1);
  const lowSill = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.22, 0.28), darkBronzeMat);
  lowSill.position.set(0, 0.11, -rd / 2 + 0.12);
  arch.add(topTransom, lowSill);

  // Twilight Ocean & Horizon Panoramic Backdrop outside glass facade
  const oceanSky = new THREE.Mesh(
    new THREE.PlaneGeometry(rw * 2.9, 17),
    new THREE.MeshBasicMaterial({ map: textures.oceanBackdrop })
  );
  oceanSky.position.set(0, 4.4, -rd / 2 - 12.5);
  arch.add(oceanSky);

  const waterDeck = new THREE.Mesh(
    new THREE.PlaneGeometry(rw * 2.4, 13),
    new THREE.MeshStandardMaterial({
      color: 0x1d3f5e,
      roughness: 0.12,
      metalness: 0.74,
    })
  );
  waterDeck.rotation.x = -Math.PI / 2;
  waterDeck.position.set(0, -0.04, -rd / 2 - 6.2);
  arch.add(waterDeck);

  // 4. Side Walls with Walnut Wainscoting & Backlit Alabaster Architectural Niches
  const buildSideWall = (xPos: number, rotY: number) => {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(rd, ceilingH), plasterMat);
    wall.position.set(xPos, ceilingH / 2, 0);
    wall.rotation.y = rotY;
    arch.add(wall);

    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, rd), walnutWallMat);
    wainscot.position.set(xPos + (xPos < 0 ? 0.04 : -0.04), 0.525, 0);
    arch.add(wainscot);

    for (const z of [-4.2, 0.6, 5.0]) {
      const panelGroup = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.1, 1.52), darkBronzeMat);
      const alabaster = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.86, 1.28), alabasterGlowMat);
      panelGroup.add(frame, alabaster);
      panelGroup.position.set(xPos + (xPos < 0 ? 0.06 : -0.06), 2.55, z);
      arch.add(panelGroup);
    }
  };
  buildSideWall(-rw / 2, Math.PI / 2);
  buildSideWall(rw / 2, -Math.PI / 2);

  // South Entrance Wall with Grand Portal Arch
  const southWallLeft = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.36, ceilingH, 0.24), plasterMat);
  southWallLeft.position.set(-rw * 0.32, ceilingH / 2, rd / 2);
  const southWallRight = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.36, ceilingH, 0.24), plasterMat);
  southWallRight.position.set(rw * 0.32, ceilingH / 2, rd / 2);
  const southHeader = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.3, 1.5, 0.26), darkBronzeMat);
  southHeader.position.set(0, ceilingH - 0.75, rd / 2);
  arch.add(southWallLeft, southWallRight, southHeader);

  // 5. Fluted Marble Columns & Private Dining Bronze Partition Screen
  const columnPositions: Array<[number, number]> = [
    [-5.0, -3.5],
    [4.6, -3.5],
    [-5.0, 4.2],
    [4.6, 4.2],
  ];
  const columnMarbleMat = new THREE.MeshStandardMaterial({
    map: textures.marble,
    roughness: 0.24,
    metalness: 0.05,
  });

  for (const [cx, cz] of columnPositions) {
    const colGroup = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.68), darkBronzeMat);
    plinth.position.y = 0.12;
    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.08, 18), brassMat);
    baseRing.position.y = 0.28;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.28, ceilingH - 0.56, 20),
      columnMarbleMat
    );
    shaft.position.y = ceilingH / 2;
    const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.22, 18), brassMat);
    capital.position.y = ceilingH - 0.11;
    colGroup.add(plinth, baseRing, shaft, capital);
    colGroup.position.set(cx, 0, cz);
    arch.add(colGroup);
  }

  // Bronze Architectural Slatted Screen dividing Private Dining Suite
  for (let z = -2.0; z <= 3.2; z += 0.38) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.65, 0.06), brassMat);
    slat.position.set(4.75, 1.825, z);
    arch.add(slat);
  }
  const screenTop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 5.6), darkBronzeMat);
  screenTop.position.set(4.75, 3.66, 0.6);
  arch.add(screenTop);

  // 6. Three Sculptural Cascading Crystal Chandeliers
  const chandelierCenters: Array<[number, number]> = [
    [-1.2, -0.6],
    [7.1, 0.6],
    [-3.2, -5.8],
  ];
  for (const [hx, hz] of chandelierCenters) {
    const chand = new THREE.Group();
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16), brassMat);
    canopy.position.y = ceilingH - 0.04;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.12, 8), brassMat);
    rod.position.y = ceilingH - 0.6;
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.034, 10, 28), brassMat);
    ringOuter.rotation.x = Math.PI / 2;
    ringOuter.position.y = ceilingH - 1.15;
    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.028, 10, 24), brassMat);
    ringInner.rotation.x = Math.PI / 2;
    ringInner.position.y = ceilingH - 1.44;
    const crystalCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 0.36, 0.66, 18, 1, true),
      crystalMat
    );
    crystalCore.position.y = ceilingH - 1.38;
    chand.add(canopy, rod, ringOuter, ringInner, crystalCore);
    chand.position.set(hx, 0, hz);
    arch.add(chand);
  }

  // 7. Grand Concierge Reception Desk (South-East)
  const reception = new THREE.Group();
  const deskBody = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.04, 0.72), walnutWallMat);
  deskBody.position.y = 0.52;
  const deskBrassInlay = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.05, 0.74), brassMat);
  deskBrassInlay.position.y = 0.22;
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.08, 0.86), columnMarbleMat);
  deskTop.position.y = 1.08;
  const deskLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.14, 12), brassMat);
  deskLampBase.position.set(0.85, 1.19, 0);
  const deskLampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.24, 12), crystalMat);
  deskLampShade.position.set(0.85, 1.36, 0);
  reception.add(deskBody, deskBrassInlay, deskTop, deskLampBase, deskLampShade);
  reception.position.set(6.8, 0, 6.7);
  arch.add(reception);

  // 8. Sculpted Limestone Botanical Planters & Garden Brass Bollard Lanterns
  const planterCoords: Array<[number, number, boolean]> = [
    [-8.8, -7.8, false],
    [8.8, -7.8, false],
    [-8.8, 7.2, true],
    [-0.3, 7.6, true],
    [4.1, 7.5, true],
    [4.2, 4.9, true],
  ];
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xded5c8, roughness: 0.78 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b5b3e, roughness: 0.7 });
  const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x527350, roughness: 0.68 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4433, roughness: 0.86 });

  for (const [px, pz, withLantern] of planterCoords) {
    const planter = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.31, 0.68, 16), stoneMat);
    pot.position.y = 0.34;
    const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 20), brassMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.67;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 1.35, 8), trunkMat);
    trunk.position.y = 1.25;
    const canopy1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 1), leafMat);
    canopy1.position.set(0, 2.02, 0);
    const canopy2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 1), leafLightMat);
    canopy2.position.set(0.28, 1.8, 0.16);
    const canopy3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 1), leafMat);
    canopy3.position.set(-0.24, 1.76, -0.14);
    planter.add(pot, potRim, trunk, canopy1, canopy2, canopy3);

    if (withLantern) {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.56, 10), darkBronzeMat);
      bollard.position.set(0.62, 0.28, 0);
      const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 10), crystalMat);
      lanternGlass.position.set(0.62, 0.65, 0);
      const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.06, 10), brassMat);
      lanternCap.position.set(0.62, 0.77, 0);
      planter.add(bollard, lanternGlass, lanternCap);
    }

    planter.position.set(px, 0, pz);
    arch.add(planter);
  }

  return arch;
}

/**
 * Builds composite architectural furniture (3–12 parts each) + every independently selectable seat
 * with grounded soft contact shadows and porcelain dining settings.
 */
export function buildFurnitureAndSeats(
  layout: VirtualVenueLayout,
  textures: ProceduralTexturePack,
  isSoftwareGl: boolean
): { group: THREE.Group; seatBundles: SeatMeshBundle[] } {
  const root = new THREE.Group();
  root.name = 'restora-furniture-root';
  const seatBundles: SeatMeshBundle[] = [];

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc8a56e,
    metalness: 0.88,
    roughness: 0.2,
  });
  const legMat = new THREE.MeshStandardMaterial({
    color: 0x38281e,
    metalness: 0.52,
    roughness: 0.36,
  });
  const candleGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b3,
    emissive: 0xffb85c,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xf8f6f2,
    roughness: 0.16,
    metalness: 0.04,
  });
  const stemGlassMat = new THREE.MeshStandardMaterial({
    color: 0xeef5fb,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.55,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });
  const gardenLeafMat = new THREE.MeshStandardMaterial({
    color: 0x456b47,
    roughness: 0.72,
  });

  for (const item of layout.furniture) {
    const fGroup = new THREE.Group();
    fGroup.position.set(item.x, 0, item.z);
    fGroup.rotation.y = -(item.rotationDeg * Math.PI) / 180;
    fGroup.scale.setScalar(item.scale);

    // Soft grounded floor contact shadow beneath every furniture piece
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(item.width * 1.45, item.depth * 1.45),
      shadowMat
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.013;
    fGroup.add(shadowPlane);

    const topColor = getFinishColor(item.materialFinish);
    const isMarble =
      item.materialFinish === 'carrara_marble' || item.materialFinish === 'ivory_travertine';
    const isWalnut = item.materialFinish === 'espresso_walnut';

    const topMat = new THREE.MeshStandardMaterial({
      color: topColor,
      map: isMarble ? textures.marble : isWalnut ? textures.walnut : textures.velvet,
      roughness: isMarble ? 0.18 : isWalnut ? 0.36 : 0.76,
      metalness: isMarble ? 0.06 : 0.04,
    });

    const isSofaOrLounge =
      item.category === 'two_seater_sofa' ||
      item.category === 'three_seater_sofa' ||
      item.category === 'curved_lounge_sofa' ||
      item.category === 'l_shaped_sofa';

    // --- 1. COMPOSITE ARCHITECTURAL FURNITURE BODY ---
    if (item.category === 'circular_marble_table' || item.category === 'ottoman_cluster') {
      const radius = Math.max(item.width, item.depth) * 0.5;
      const tableH = item.category === 'ottoman_cluster' ? 0.46 : 0.75;
      const baseFoot = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.42, radius * 0.48, 0.06, 22),
        brassMat
      );
      baseFoot.position.y = 0.03;
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.16, radius * 0.22, tableH - 0.1, 18),
        legMat
      );
      pedestal.position.y = tableH * 0.5;
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.24, radius * 0.17, 0.06, 18),
        brassMat
      );
      collar.position.y = tableH - 0.06;
      const topSlab = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius * 0.98, 0.065, 30),
        topMat
      );
      topSlab.position.y = tableH;
      topSlab.castShadow = !isSoftwareGl;
      topSlab.receiveShadow = !isSoftwareGl;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.016, 8, 30), brassMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = tableH;
      const candleHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.03, 12), brassMat);
      candleHolder.position.y = tableH + 0.045;
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.12, 12), candleGlowMat);
      candle.position.y = tableH + 0.11;
      fGroup.add(baseFoot, pedestal, collar, topSlab, rim, candleHolder, candle);
    } else if (isSofaOrLounge) {
      const sofaFrameMat = new THREE.MeshStandardMaterial({
        color: topColor,
        map: textures.velvet,
        roughness: 0.8,
      });
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(item.width, 0.2, item.depth * 0.88),
        legMat
      );
      plinth.position.set(0, 0.14, -0.05);
      const brassTrim = new THREE.Mesh(
        new THREE.BoxGeometry(item.width + 0.02, 0.04, item.depth * 0.9),
        brassMat
      );
      brassTrim.position.set(0, 0.05, -0.05);
      const backRest = new THREE.Mesh(
        new THREE.BoxGeometry(item.width, 0.6, 0.2),
        sofaFrameMat
      );
      backRest.position.set(0, 0.56, -item.depth * 0.38);
      backRest.castShadow = !isSoftwareGl;
      const leftArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.46, item.depth * 0.86),
        sofaFrameMat
      );
      leftArm.position.set(-item.width / 2 + 0.09, 0.43, -0.02);
      const rightArm = leftArm.clone();
      rightArm.position.x = item.width / 2 - 0.09;

      // Companion low Calacatta marble coffee table in front (+Z)
      const coffeeTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.05, 24),
        new THREE.MeshStandardMaterial({ map: textures.marble, roughness: 0.18 })
      );
      coffeeTop.position.set(0, 0.42, item.depth * 0.82);
      const coffeeRim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.014, 8, 24), brassMat);
      coffeeRim.rotation.x = Math.PI / 2;
      coffeeRim.position.set(0, 0.42, item.depth * 0.82);
      const coffeeBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 0.4, 16),
        brassMat
      );
      coffeeBase.position.set(0, 0.2, item.depth * 0.82);
      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.055, 0.14, 10),
        candleGlowMat
      );
      lantern.position.set(0, 0.51, item.depth * 0.82);

      fGroup.add(
        plinth,
        brassTrim,
        backRest,
        leftArm,
        rightArm,
        coffeeTop,
        coffeeRim,
        coffeeBase,
        lantern
      );
    } else if (item.category === 'private_booth') {
      // High-backed acoustic fluted banquette enclosure + marble table
      const boothVelvetMat = new THREE.MeshStandardMaterial({
        color: topColor,
        map: textures.velvet,
        roughness: 0.82,
      });
      const tableH = 0.75;
      const tableTop = new THREE.Mesh(
        new THREE.BoxGeometry(item.width * 0.74, 0.065, item.depth * 0.46),
        new THREE.MeshStandardMaterial({ map: textures.marble, roughness: 0.18 })
      );
      tableTop.position.y = tableH;
      const tablePed = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.2, tableH - 0.06, 16),
        brassMat
      );
      tablePed.position.y = (tableH - 0.06) / 2;

      const backWallN = new THREE.Mesh(
        new THREE.BoxGeometry(item.width + 0.14, 1.28, 0.14),
        boothVelvetMat
      );
      backWallN.position.set(0, 0.64, -item.depth * 0.56);
      const backWallS = backWallN.clone();
      backWallS.position.z = item.depth * 0.56;
      const brassCapN = new THREE.Mesh(
        new THREE.BoxGeometry(item.width + 0.18, 0.04, 0.16),
        brassMat
      );
      brassCapN.position.set(0, 1.29, -item.depth * 0.56);
      const brassCapS = brassCapN.clone();
      brassCapS.position.z = item.depth * 0.56;
      const candle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.05, 0.13, 12),
        candleGlowMat
      );
      candle.position.set(0, tableH + 0.095, 0);

      fGroup.add(tableTop, tablePed, backWallN, backWallS, brassCapN, brassCapS, candle);
    } else {
      // Rectangular, Square, Executive, Wooden, Outdoor Terrace, & Botanical Garden Dining Sets
      const tableH = 0.75;
      const topSlab = new THREE.Mesh(new THREE.BoxGeometry(item.width, 0.07, item.depth), topMat);
      topSlab.position.y = tableH;
      topSlab.castShadow = !isSoftwareGl;
      topSlab.receiveShadow = !isSoftwareGl;

      const brassApron = new THREE.Mesh(
        new THREE.BoxGeometry(item.width - 0.14, 0.05, item.depth - 0.14),
        brassMat
      );
      brassApron.position.y = tableH - 0.055;

      const legOffsets: Array<[number, number]> = [
        [-item.width * 0.42, -item.depth * 0.38],
        [item.width * 0.42, -item.depth * 0.38],
        [-item.width * 0.42, item.depth * 0.38],
        [item.width * 0.42, item.depth * 0.38],
      ];
      for (const [lx, lz] of legOffsets) {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.025, tableH - 0.04, 10),
          legMat
        );
        leg.position.set(lx, (tableH - 0.04) / 2, lz);
        const ferrule = new THREE.Mesh(
          new THREE.CylinderGeometry(0.033, 0.028, 0.1, 10),
          brassMat
        );
        ferrule.position.set(lx, 0.05, lz);
        fGroup.add(leg, ferrule);
      }

      const candle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.05, 0.14, 12),
        candleGlowMat
      );
      candle.position.set(0, tableH + 0.1, 0);
      fGroup.add(topSlab, brassApron, candle);

      // Botanical Garden Table Centerpiece (ceramic herb bowl + olive sprigs)
      if (item.category === 'garden_dining_set' || item.category === 'terrace_lounge_set') {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.09, 12), plateMat);
        bowl.position.set(0.32, tableH + 0.08, 0);
        const sprig = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), gardenLeafMat);
        sprig.position.set(0.32, tableH + 0.18, 0);
        fGroup.add(bowl, sprig);
      }
    }

    root.add(fGroup);

    // --- 2. INDIVIDUAL SELECTABLE SEATS (SYNCED 1:1 WITH 2D FLOOR PLAN) ---
    for (const seat of item.seats) {
      const tf = computeSeatWorldTransform(item, seat);
      const seatGroup = new THREE.Group();
      seatGroup.position.set(tf.x, 0, tf.z);
      seatGroup.rotation.y = tf.rotationRad;

      const baseHex = getChairBaseColor(seat.chairStyle, item.materialFinish);
      const cushionMat = new THREE.MeshStandardMaterial({
        color: baseHex,
        map: textures.velvet,
        roughness: seat.chairStyle === 'leather_chair' ? 0.42 : 0.78,
        metalness: 0.05,
      });

      let cushionMesh: THREE.Mesh;

      if (seat.chairStyle === 'sofa_cushion') {
        cushionMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.56), cushionMat);
        cushionMesh.position.y = 0.36;
        const pillow = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.28, 0.14),
          new THREE.MeshStandardMaterial({ color: 0xe6e0f0, roughness: 0.82 })
        );
        pillow.position.set(0, 0.54, -0.18);
        seatGroup.add(cushionMesh, pillow);
      } else {
        // Composite Luxury Dining Chair (8 parts + porcelain place setting & wine glass)
        const chairShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), shadowMat);
        chairShadow.rotation.x = -Math.PI / 2;
        chairShadow.position.y = 0.012;
        seatGroup.add(chairShadow);

        const legCoords: Array<[number, number]> = [
          [-0.2, -0.2],
          [0.2, -0.2],
          [-0.2, 0.2],
          [0.2, 0.2],
        ];
        for (const [cx, cz] of legCoords) {
          const cLeg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.02, 0.014, 0.44, 8),
            legMat
          );
          cLeg.position.set(cx, 0.22, cz);
          seatGroup.add(cLeg);
        }
        cushionMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.46), cushionMat);
        cushionMesh.position.y = 0.46;
        cushionMesh.castShadow = !isSoftwareGl;

        const backrest = new THREE.Mesh(
          new THREE.CylinderGeometry(0.26, 0.26, 0.42, 14, 1, true, Math.PI * 0.65, Math.PI * 0.7),
          cushionMat
        );
        backrest.position.set(0, 0.68, -0.04);
        backrest.material.side = THREE.DoubleSide;

        const brassRail = new THREE.Mesh(
          new THREE.TorusGeometry(0.26, 0.012, 8, 18, Math.PI * 0.72),
          brassMat
        );
        brassRail.rotation.x = Math.PI / 2;
        brassRail.rotation.z = Math.PI * 0.64;
        brassRail.position.set(0, 0.89, -0.04);

        // Porcelain dinner plate + crystal wine glass in front of dining chair
        if (!isSofaOrLounge) {
          const placePlate = new THREE.Mesh(
            new THREE.CylinderGeometry(0.13, 0.1, 0.015, 16),
            plateMat
          );
          placePlate.position.set(0, 0.79, 0.56);
          const wineGlass = new THREE.Mesh(
            new THREE.CylinderGeometry(0.032, 0.022, 0.14, 10),
            stemGlassMat
          );
          wineGlass.position.set(0.14, 0.86, 0.52);
          seatGroup.add(placePlate, wineGlass);
        }

        seatGroup.add(cushionMesh, backrest, brassRail);
      }

      // Refined architectural ground-level availability & selection ring
      const ringMaterial = new THREE.MeshStandardMaterial({
        color: 0xe5e4e2,
        emissive: 0x8e7258,
        emissiveIntensity: 0.2,
        transparent: true,
        opacity: 0.48,
        roughness: 0.3,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.35, 24), ringMaterial);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.02;
      seatGroup.add(ringMesh);

      // Dedicated invisible raycast collider box for effortless mouse/touch/WebXR selection
      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.98, 0.7),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 0.49;
      hitMesh.userData = { seatId: seat.id, furnitureId: item.id, seatCode: seat.seatCode };
      seatGroup.add(hitMesh);

      root.add(seatGroup);

      const bundle: SeatMeshBundle = {
        seatId: seat.id,
        furnitureId: item.id,
        seat,
        furniture: item,
        hitMesh,
        ringMesh,
        ringMaterial,
        cushionMesh,
        baseColorHex: baseHex,
      };
      applySeatVisualState(bundle, false, false, false);
      seatBundles.push(bundle);
    }
  }

  return { group: root, seatBundles };
}

export function getLightingRigConfig(preset: LightingPreset): {
  bgHex: number;
  fogHex: number;
  fogDensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  keyColorHex: number;
  keyIntensity: number;
  accentIntensity: number;
} {
  switch (preset) {
    case 'crystal_daylight':
      return {
        bgHex: 0xc9d8e6,
        fogHex: 0xc9d8e6,
        fogDensity: 0.014,
        hemiSkyHex: 0xe8f2ff,
        hemiGroundHex: 0x9b8068,
        hemiIntensity: 1.05,
        keyColorHex: 0xfff6e5,
        keyIntensity: 1.48,
        accentIntensity: 0.65,
      };
    case 'candlelit_royal':
      return {
        bgHex: 0x161116,
        fogHex: 0x1c1415,
        fogDensity: 0.02,
        hemiSkyHex: 0x9f8cc4,
        hemiGroundHex: 0x6f4e37,
        hemiIntensity: 0.68,
        keyColorHex: 0xffc680,
        keyIntensity: 1.22,
        accentIntensity: 1.28,
      };
    case 'champagne_evening':
      return {
        bgHex: 0x1e2230,
        fogHex: 0x24222c,
        fogDensity: 0.017,
        hemiSkyHex: 0xd8d2ec,
        hemiGroundHex: 0x7b5b44,
        hemiIntensity: 0.82,
        keyColorHex: 0xffe0b2,
        keyIntensity: 1.32,
        accentIntensity: 1.08,
      };
    case 'golden_twilight':
    default:
      return {
        bgHex: 0x20283d,
        fogHex: 0x2a2736,
        fogDensity: 0.016,
        hemiSkyHex: 0xe6e0f0,
        hemiGroundHex: 0x6f4e37,
        hemiIntensity: 0.86,
        keyColorHex: 0xffd59e,
        keyIntensity: 1.4,
        accentIntensity: 1.15,
      };
  }
}
