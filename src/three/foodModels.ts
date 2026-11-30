import * as THREE from 'three';

export type CulinaryModelKey = 'pizza' | 'burger' | 'fries';

export interface AnimatedDishRig {
  key: CulinaryModelKey;
  root: THREE.Group;
  /** Advance TV-commercial choreography for normalized act progress t in [0, 1] */
  update: (t: number, dt: number, elapsed: number) => void;
  dispose: () => void;
}

// ---------- High-Detail Procedural PBR Textures (Color + Bump, Zero 404s) ----------
function makeFoodTexturePair(
  baseHex: string,
  highlightHex: string,
  charHex: string,
  maxAnisotropy: number,
  density = 2200,
  charSpots = 0,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random so textures look crisp & organic every load
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < density; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.2 + rand() * 6.5;
    const bright = rand() > 0.45;
    ctx.fillStyle = bright ? highlightHex : charHex;
    ctx.globalAlpha = 0.08 + rand() * 0.24;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = bright ? '#c8c8c8' : '#3a3a3a';
    bctx.globalAlpha = 0.14 + rand() * 0.28;
    bctx.beginPath();
    bctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bctx.fill();
  }

  // Wood-fired blister char spots (great for artisan pizza crust)
  for (let i = 0; i < charSpots; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 14;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
    grad.addColorStop(0, 'rgba(38,18,8,0.82)');
    grad.addColorStop(0.65, 'rgba(92,42,14,0.38)');
    grad.addColorStop(1, 'rgba(92,42,14,0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  bctx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function makeBriocheTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#B55B18');
  grad.addColorStop(0.35, '#D8822A');
  grad.addColorStop(0.78, '#E6A045');
  grad.addColorStop(1, '#F1C27A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,220,160,0.12)' : 'rgba(110,45,10,0.1)';
    ctx.beginPath();
    ctx.arc(rand() * 512, rand() * 512, 1 + rand() * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeVipCartonTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#D4261E');
  grad.addColorStop(0.65, '#B51A14');
  grad.addColorStop(1, '#85100C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Luxury gold double-frame echoing menu.png
  ctx.strokeStyle = '#FFB412';
  ctx.lineWidth = 8;
  ctx.strokeRect(26, 26, 460, 460);
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, 428, 428);

  // Gold ribbon banner
  ctx.fillStyle = '#FFB412';
  ctx.fillRect(68, 178, 376, 86);

  ctx.fillStyle = '#B51A14';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('VIP SETUP', 256, 240);

  ctx.fillStyle = '#FFFDF9';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('LOADED FRIES', 256, 314);

  ctx.fillStyle = '#FFB412';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('KARACHI · FRESH & CRISPY', 256, 354);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeSteamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(255,250,242,0.42)');
  grad.addColorStop(0.5, 'rgba(255,245,230,0.14)');
  grad.addColorStop(1, 'rgba(255,245,230,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export function makeContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(42,18,12,0.52)');
  grad.addColorStop(0.55, 'rgba(42,18,12,0.18)');
  grad.addColorStop(1, 'rgba(42,18,12,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function createLuxuryPlinth(radius = 1.85): THREE.Group {
  const group = new THREE.Group();
  const baseGeo = new THREE.CylinderGeometry(radius, radius + 0.1, 0.16, 64);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x261c18,
    roughness: 0.72,
    metalness: 0.12,
  });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 0.08;
  base.receiveShadow = true;
  base.castShadow = true;
  group.add(base);

  const ringGeo = new THREE.TorusGeometry(radius + 0.02, 0.03, 18, 84);
  const ringMat = new THREE.MeshPhysicalMaterial({
    color: 0xffb412,
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.7,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.16;
  group.add(ring);

  return group;
}

// Reusable easing helpers
function easeOutBack(x: number): number {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

// ---------- Rising Culinary Steam Particles ----------
function createSteamRig(count = 10): {
  group: THREE.Group;
  update: (elapsed: number, baseY: number) => void;
} {
  const group = new THREE.Group();
  const tex = makeSteamTexture();
  const sprites: { sprite: THREE.Sprite; phase: number; radius: number; speed: number }[] = [];

  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: 0.25,
    });
    const sprite = new THREE.Sprite(mat);
    const phase = i / count;
    const radius = 0.2 + (i % 4) * 0.26;
    const speed = 0.22 + (i % 3) * 0.06;
    group.add(sprite);
    sprites.push({ sprite, phase, radius, speed });
  }

  return {
    group,
    update: (elapsed, baseY) => {
      for (let i = 0; i < sprites.length; i++) {
        const s = sprites[i];
        const cycle = (elapsed * s.speed + s.phase) % 1;
        const angle = elapsed * 0.6 + i * 1.4;
        s.sprite.position.set(
          Math.cos(angle) * s.radius * (0.5 + cycle * 0.7),
          baseY + cycle * 1.45,
          Math.sin(angle) * s.radius * (0.5 + cycle * 0.7),
        );
        const sc = 0.55 + cycle * 1.1;
        s.sprite.scale.set(sc, sc, 1);
        const fade = Math.sin(cycle * Math.PI);
        (s.sprite.material as THREE.SpriteMaterial).opacity = fade * 0.34;
      }
    },
  };
}

// ============================================================================
// ACT 1: VIP SP SRIRACHA PIZZA — Slice Lifting Out + Melted Cheese Pull & Snap!
// ============================================================================
export function createPizzaPullRig(maxAnisotropy: number): AnimatedDishRig {
  const root = new THREE.Group();
  root.name = 'tv_pizza_pull';

  const crustPair = makeFoodTexturePair('#D89644', '#F1C67E', '#6E3712', maxAnisotropy, 1800, 26);
  const cheesePair = makeFoodTexturePair('#FFF0B2', '#FFE07A', '#CC8A20', maxAnisotropy, 1800, 8);
  const tikkaPair = makeFoodTexturePair('#B84214', '#DE6B24', '#4A1806', maxAnisotropy, 1200, 6);

  const crustMat = new THREE.MeshStandardMaterial({
    map: crustPair.map,
    bumpMap: crustPair.bumpMap,
    bumpScale: 0.045,
    roughness: 0.74,
    metalness: 0.02,
  });

  const sauceMat = new THREE.MeshStandardMaterial({
    color: 0xa81c16,
    roughness: 0.38,
    metalness: 0.02,
  });

  const cheeseMat = new THREE.MeshPhysicalMaterial({
    map: cheesePair.map,
    bumpMap: cheesePair.bumpMap,
    bumpScale: 0.022,
    roughness: 0.22,
    metalness: 0.0,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
  });

  const pepMat = new THREE.MeshPhysicalMaterial({
    color: 0xa31914,
    roughness: 0.28,
    clearcoat: 0.55,
  });

  const tikkaMat = new THREE.MeshStandardMaterial({
    map: tikkaPair.map,
    bumpMap: tikkaPair.bumpMap,
    bumpScale: 0.04,
    roughness: 0.78,
  });

  const jalapenoMat = new THREE.MeshPhysicalMaterial({
    color: 0x358f28,
    roughness: 0.22,
    clearcoat: 0.75,
  });

  const srirachaMat = new THREE.MeshPhysicalMaterial({
    color: 0xd91c16,
    roughness: 0.1,
    clearcoat: 1.0,
  });

  // Wooden peel board + plinth
  const board = createLuxuryPlinth(1.92);
  const woodGeo = new THREE.CylinderGeometry(1.78, 1.82, 0.1, 64);
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x613b21, roughness: 0.68 });
  const woodDisc = new THREE.Mesh(woodGeo, woodMat);
  woodDisc.position.y = 0.21;
  woodDisc.receiveShadow = true;
  board.add(woodDisc);

  const handleGeo = new THREE.BoxGeometry(0.46, 0.09, 1.0);
  const handle = new THREE.Mesh(handleGeo, woodMat);
  handle.position.set(0, 0.21, 2.15);
  handle.castShadow = true;
  board.add(handle);
  root.add(board);

  // Build Pizza as 7 Static Slices (315°) + 1 Animated Pulling Slice (45° facing viewer +Z)
  const sliceAngle = Math.PI / 4; // 45°
  const heroStartAngle = -sliceAngle / 2; // centered directly on +Z (theta=0 in cylinder space)
  const pizzaRadius = 1.54;
  const baseY = 0.34;

  // Helper to construct a wedge (either 315° main pie or 45° hero slice)
  function buildPizzaWedge(thetaStart: number, thetaLength: number, isHeroSlice: boolean): THREE.Group {
    const g = new THREE.Group();

    // Dough bed
    const doughGeo = new THREE.CylinderGeometry(
      pizzaRadius,
      pizzaRadius * 0.98,
      0.13,
      isHeroSlice ? 14 : 56,
      1,
      false,
      thetaStart,
      thetaLength,
    );
    const dough = new THREE.Mesh(doughGeo, crustMat);
    dough.castShadow = true;
    dough.receiveShadow = true;
    g.add(dough);

    // Puffed blistered crust rim arc matching exact thetaStart..thetaLength
    // CylinderGeometry theta=0 is +Z, rotating CCW around +Y: x = r*sin(t), z = r*cos(t)
    const rimPts: THREE.Vector3[] = [];
    const segs = isHeroSlice ? 14 : 64;
    for (let i = 0; i <= segs; i++) {
      const a = thetaStart + (i / segs) * thetaLength;
      const puff = Math.sin(a * 11) * 0.025;
      rimPts.push(new THREE.Vector3(Math.sin(a) * (pizzaRadius - 0.05), 0.09 + puff, Math.cos(a) * (pizzaRadius - 0.05)));
    }
    const rimCurve = new THREE.CatmullRomCurve3(rimPts);
    const rimGeo = new THREE.TubeGeometry(rimCurve, segs * 2, 0.165, 14, false);
    const rim = new THREE.Mesh(rimGeo, crustMat);
    rim.castShadow = true;
    rim.receiveShadow = true;
    g.add(rim);

    // Tomato sauce layer
    const sauceGeo = new THREE.CylinderGeometry(
      pizzaRadius - 0.14,
      pizzaRadius - 0.14,
      0.04,
      isHeroSlice ? 12 : 48,
      1,
      false,
      thetaStart,
      thetaLength,
    );
    const sauce = new THREE.Mesh(sauceGeo, sauceMat);
    sauce.position.y = 0.068;
    g.add(sauce);

    // Melted bubbling mozzarella layer
    const chGeo = new THREE.CylinderGeometry(
      pizzaRadius - 0.17,
      pizzaRadius - 0.16,
      0.06,
      isHeroSlice ? 12 : 48,
      1,
      false,
      thetaStart,
      thetaLength,
    );
    const ch = new THREE.Mesh(chGeo, cheeseMat);
    ch.position.y = 0.105;
    ch.receiveShadow = true;
    g.add(ch);

    // Slice toppings distributed strictly inside thetaStart..thetaStart+thetaLength
    const pepGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.042, 20);
    const tikkaGeo = new THREE.DodecahedronGeometry(0.135, 1);
    const jalaGeo = new THREE.TorusGeometry(0.105, 0.028, 10, 18);

    const numSlices = isHeroSlice ? 1 : 7;
    for (let s = 0; s < numSlices; s++) {
      const midA = thetaStart + (s + 0.5) * sliceAngle;

      // Pepperoni 1 (outer)
      const p1 = new THREE.Mesh(pepGeo, pepMat);
      p1.position.set(Math.sin(midA - 0.12) * 0.98, 0.145, Math.cos(midA - 0.12) * 0.98);
      p1.castShadow = true;
      g.add(p1);

      // Pepperoni 2 (inner)
      const p2 = new THREE.Mesh(pepGeo, pepMat);
      p2.position.set(Math.sin(midA + 0.14) * 0.54, 0.148, Math.cos(midA + 0.14) * 0.54);
      p2.castShadow = true;
      g.add(p2);

      // Tandoori Chicken Tikka Chunk
      const tk = new THREE.Mesh(tikkaGeo, tikkaMat);
      tk.position.set(Math.sin(midA + 0.14) * 0.95, 0.17, Math.cos(midA + 0.14) * 0.95);
      tk.scale.set(1.25, 0.72, 0.95);
      tk.rotation.set(s * 0.9, midA, s * 0.5);
      tk.castShadow = true;
      g.add(tk);

      // Jalapeno Ring
      const j = new THREE.Mesh(jalaGeo, jalapenoMat);
      j.rotation.x = Math.PI / 2;
      j.position.set(Math.sin(midA - 0.04) * 0.74, 0.165, Math.cos(midA - 0.04) * 0.74);
      g.add(j);

      // Glossy Sriracha zigzag ribbon across slice
      const srPts = [
        new THREE.Vector3(Math.sin(midA - 0.18) * 1.15, 0.185, Math.cos(midA - 0.18) * 1.15),
        new THREE.Vector3(Math.sin(midA + 0.15) * 0.85, 0.195, Math.cos(midA + 0.15) * 0.85),
        new THREE.Vector3(Math.sin(midA - 0.12) * 0.55, 0.19, Math.cos(midA - 0.12) * 0.55),
        new THREE.Vector3(Math.sin(midA + 0.08) * 0.3, 0.185, Math.cos(midA + 0.08) * 0.3),
      ];
      const srGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(srPts), 22, 0.024, 8, false);
      const sr = new THREE.Mesh(srGeo, srirachaMat);
      g.add(sr);
    }

    return g;
  }

  const pieGroup = new THREE.Group();
  pieGroup.position.y = baseY;
  root.add(pieGroup);

  const mainPie = buildPizzaWedge(heroStartAngle + sliceAngle, Math.PI * 2 - sliceAngle, false);
  pieGroup.add(mainPie);

  const heroSlice = buildPizzaWedge(heroStartAngle, sliceAngle, true);
  pieGroup.add(heroSlice);

  // ---------- 14 Dynamic Stretching & Snapping Molten Cheese Strands! ----------
  const strandMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe58a,
    roughness: 0.16,
    metalness: 0.0,
    clearcoat: 0.95,
    sheen: 0.6,
    sheenColor: new THREE.Color(0xfff6d1),
  });

  // Each strand has an upper segment + lower segment so when it snaps ("cheez tuttay hua"),
  // both broken ends recoil naturally onto the lifted slice and resting pie!
  interface CheeseStrand {
    upperMesh: THREE.Mesh;
    lowerMesh: THREE.Mesh;
    edgeAngle: number;
    radiusDist: number;
    snapThreshold: number; // progress at which this strand breaks!
    thickness: number;
    sagBias: number;
  }

  const strandGeo = new THREE.CylinderGeometry(1, 1, 1, 8);
  const strands: CheeseStrand[] = [];
  const strandContainer = new THREE.Group();
  pieGroup.add(strandContainer);

  for (let i = 0; i < 14; i++) {
    const isLeftEdge = i % 2 === 0;
    const edgeAngle = isLeftEdge ? heroStartAngle : heroStartAngle + sliceAngle;
    const radiusDist = 0.24 + (Math.floor(i / 2) / 6.2) * (pizzaRadius - 0.42);
    const snapThreshold = 0.56 + (i % 5) * 0.045; // staggered realistic cheese snapping!
    const thickness = 0.022 + (i % 3) * 0.01;
    const sagBias = 0.04 + (i % 4) * 0.018;

    const upperMesh = new THREE.Mesh(strandGeo, strandMat);
    const lowerMesh = new THREE.Mesh(strandGeo, strandMat);
    upperMesh.visible = false;
    lowerMesh.visible = false;
    strandContainer.add(upperMesh, lowerMesh);
    strands.push({ upperMesh, lowerMesh, edgeAngle, radiusDist, snapThreshold, thickness, sagBias });
  }

  // Subtle hot steam wisps
  const steam = createSteamRig(9);
  root.add(steam.group);

  // Pre-allocated scratch vectors (zero GC in render loop!)
  const _pBottom = new THREE.Vector3();
  const _pTop = new THREE.Vector3();
  const _pMid = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _quat = new THREE.Quaternion();

  function positionCylinderBetween(
    mesh: THREE.Mesh,
    a: THREE.Vector3,
    b: THREE.Vector3,
    radius: number,
  ) {
    _dir.subVectors(b, a);
    const len = _dir.length();
    if (len < 0.008) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    mesh.position.addVectors(a, b).multiplyScalar(0.5);
    _dir.normalize();
    _quat.setFromUnitVectors(_up, _dir);
    mesh.quaternion.copy(_quat);
    mesh.scale.set(radius, len, radius);
  }

  // Slight dramatic commercial tilt toward viewer
  root.rotation.x = 0.24;

  return {
    key: 'pizza',
    root,
    update: (t, _dt, elapsed) => {
      // Gentle cinematic turntable sway so viewer sees the slice pull from the best commercial angle
      root.rotation.y = Math.sin(t * Math.PI * 1.4 - 0.4) * 0.55;

      // Phase 1 (0.14 -> 0.72): Hero slice lifts up & pulls forward toward camera
      const liftPhase = clamp01((t - 0.14) / 0.58);
      const liftEase = easeInOutCubic(liftPhase);
      const floatBob = t > 0.72 ? Math.sin((t - 0.72) * 18) * 0.035 : 0;

      const sliceY = liftEase * 1.18 + floatBob;
      const sliceZ = liftEase * 0.62;
      const slicePitch = -liftEase * 0.16; // slight delicious tip forward

      heroSlice.position.set(0, sliceY, sliceZ);
      heroSlice.rotation.set(slicePitch, 0, 0);

      // Update all 14 molten mozzarella strands stretching & snapping!
      for (let i = 0; i < strands.length; i++) {
        const s = strands[i];
        const rx = Math.sin(s.edgeAngle) * s.radiusDist;
        const rz = Math.cos(s.edgeAngle) * s.radiusDist;

        _pBottom.set(rx, 0.11, rz);
        // Compute corresponding point on the lifted, slightly pitched hero slice
        const cosP = Math.cos(slicePitch);
        const sinP = Math.sin(slicePitch);
        const localY = 0.11;
        const topY = sliceY + localY * cosP - rz * sinP;
        const topZ = sliceZ + localY * sinP + rz * cosP;
        _pTop.set(rx, topY, topZ);

        if (liftPhase < 0.03) {
          s.upperMesh.visible = false;
          s.lowerMesh.visible = false;
          continue;
        }

        if (t < s.snapThreshold) {
          // Intact stretching molten cheese bridge! Thins organically as stretch grows
          const tension = clamp01((t - 0.14) / (s.snapThreshold - 0.14));
          const rad = s.thickness * (1 - tension * 0.62);
          _pMid.addVectors(_pBottom, _pTop).multiplyScalar(0.5);
          _pMid.y -= s.sagBias * (1 - tension * 0.5);

          positionCylinderBetween(s.lowerMesh, _pBottom, _pMid, rad * 1.05);
          positionCylinderBetween(s.upperMesh, _pMid, _pTop, rad);
        } else {
          // SNAPPED! ("cheez tuttay hua") — broken halves recoil smoothly back toward slice & pie
          const snapAge = clamp01((t - s.snapThreshold) / 0.18);
          const recoil = easeOutCubic(snapAge);
          const hangLen = Math.max(0.01, (1 - recoil) * 0.32);

          // Upper snapped cheese string dangling & recoiling under the lifted slice
          _pMid.set(_pTop.x, _pTop.y - hangLen, _pTop.z - hangLen * 0.15);
          positionCylinderBetween(s.upperMesh, _pMid, _pTop, s.thickness * (0.45 + recoil * 0.35));

          // Lower snapped cheese string collapsing back onto the hot pizza edge
          _pMid.set(_pBottom.x, _pBottom.y + hangLen * 0.6, _pBottom.z + hangLen * 0.15);
          positionCylinderBetween(s.lowerMesh, _pBottom, _pMid, s.thickness * (0.45 + recoil * 0.35));

          if (snapAge >= 0.98) {
            s.upperMesh.visible = false;
            s.lowerMesh.visible = false;
          }
        }
      }

      steam.update(elapsed, 0.68);
    },
    dispose: () => {
      disposeObject3D(root);
      strandGeo.dispose();
      strandMat.dispose();
    },
  };
}

// ============================================================================
// ACT 2: ZINGRO PRO MAX BURGER — Cinematic Layer-by-Layer Assembly Animation!
// ============================================================================
export function createBurgerBuildRig(maxAnisotropy: number): AnimatedDishRig {
  const root = new THREE.Group();
  root.name = 'tv_burger_assembly';

  const briocheTex = makeBriocheTexture(maxAnisotropy);
  const crunchPair = makeFoodTexturePair('#C86D18', '#F2AD3B', '#6E3208', maxAnisotropy, 2800, 12);

  root.add(createLuxuryPlinth(1.78));

  interface BurgerLayer {
    obj: THREE.Object3D;
    targetY: number;
    startT: number;
    dropHeight: number;
    spinStart: number;
  }

  const layers: BurgerLayer[] = [];

  // Layer 1: Heel Brioche Bun
  const bunMat = new THREE.MeshPhysicalMaterial({
    map: briocheTex,
    roughness: 0.44,
    clearcoat: 0.25,
  });
  const heel = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.02, 0.3, 48), bunMat);
  heel.castShadow = true;
  heel.receiveShadow = true;
  root.add(heel);
  layers.push({ obj: heel, targetY: 0.31, startT: 0.04, dropHeight: 2.2, spinStart: 0.3 });

  // Layer 2: Creamy Mayo Garlic Sauce Swirl
  const sauceMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff5db,
    roughness: 0.15,
    clearcoat: 0.92,
  });
  const sauce = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.13, 0.09, 44), sauceMat);
  root.add(sauce);
  layers.push({ obj: sauce, targetY: 0.48, startT: 0.14, dropHeight: 2.3, spinStart: -0.6 });

  // Layer 3: Crisp Ruffled Iceberg Lettuce
  const lettuceGeo = new THREE.TorusGeometry(0.96, 0.17, 14, 42);
  const lPos = lettuceGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const x = lPos.getX(i);
    const y = lPos.getY(i);
    const z = lPos.getZ(i);
    const a = Math.atan2(y, x);
    lPos.setZ(i, z + Math.sin(a * 10) * 0.1);
  }
  lettuceGeo.computeVertexNormals();
  const lettuceGroup = new THREE.Group();
  const lettuceMesh = new THREE.Mesh(
    lettuceGeo,
    new THREE.MeshStandardMaterial({ color: 0x57a82e, roughness: 0.56, side: THREE.DoubleSide }),
  );
  lettuceMesh.rotation.x = Math.PI / 2;
  lettuceMesh.scale.set(1.15, 1.15, 0.68);
  lettuceMesh.castShadow = true;
  lettuceGroup.add(lettuceMesh);
  root.add(lettuceGroup);
  layers.push({ obj: lettuceGroup, targetY: 0.58, startT: 0.24, dropHeight: 2.6, spinStart: 1.1 });

  // Layer 4: Juicy Ruby Tomato Slices
  const tomatoGroup = new THREE.Group();
  const tomatoMat = new THREE.MeshPhysicalMaterial({
    color: 0xcf241c,
    roughness: 0.18,
    clearcoat: 0.95,
  });
  const tGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.085, 32);
  const t1 = new THREE.Mesh(tGeo, tomatoMat);
  t1.position.set(-0.36, 0, 0.16);
  const t2 = new THREE.Mesh(tGeo, tomatoMat);
  t2.position.set(0.38, 0.015, -0.15);
  tomatoGroup.add(t1, t2);
  root.add(tomatoGroup);
  layers.push({ obj: tomatoGroup, targetY: 0.69, startT: 0.34, dropHeight: 2.7, spinStart: -0.8 });

  // Layer 5: Extra-Thick Double-Crunch Golden Zinger Fillet
  const filletGeo = new THREE.SphereGeometry(1.22, 48, 28);
  const fPos = filletGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const y = fPos.getY(i);
    const z = fPos.getZ(i);
    const crunch =
      Math.sin(x * 8.0 + y * 5.2) * 0.075 +
      Math.cos(z * 8.6 - x * 4.8) * 0.07 +
      Math.sin((x + z) * 15) * 0.04;
    fPos.setXYZ(i, x * (1.07 + crunch), y * 0.36 + crunch * 0.32, z * (1.04 + crunch));
  }
  filletGeo.computeVertexNormals();
  const fillet = new THREE.Mesh(
    filletGeo,
    new THREE.MeshStandardMaterial({
      map: crunchPair.map,
      bumpMap: crunchPair.bumpMap,
      bumpScale: 0.065,
      roughness: 0.84,
      metalness: 0.03,
    }),
  );
  fillet.castShadow = true;
  fillet.receiveShadow = true;
  root.add(fillet);
  layers.push({ obj: fillet, targetY: 0.96, startT: 0.45, dropHeight: 3.1, spinStart: 0.6 });

  // Layer 6: Melted Aged Cheddar Cheese Drape
  const chGeo = new THREE.BoxGeometry(1.88, 0.07, 1.88, 14, 1, 14);
  const cPos = chGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const z = cPos.getZ(i);
    const dist = Math.hypot(x, z);
    cPos.setY(i, y - Math.max(0, dist - 0.74) * 0.36);
  }
  chGeo.computeVertexNormals();
  const cheddar = new THREE.Mesh(
    chGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xffb400,
      roughness: 0.22,
      clearcoat: 0.72,
    }),
  );
  cheddar.rotation.y = Math.PI / 4;
  cheddar.castShadow = true;
  root.add(cheddar);
  layers.push({ obj: cheddar, targetY: 1.24, startT: 0.56, dropHeight: 3.0, spinStart: -0.9 });

  // Layer 7: Glazed Sesame Brioche Crown Bun (LatheGeometry + 76 Instanced Sesame Seeds)
  const crownGroup = new THREE.Group();
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20) * (Math.PI * 0.52);
    pts.push(new THREE.Vector2(Math.sin(a) * 1.18, Math.cos(a) * 0.66));
  }
  pts.push(new THREE.Vector2(1.13, -0.02));
  pts.push(new THREE.Vector2(0, -0.02));
  const crown = new THREE.Mesh(
    new THREE.LatheGeometry(pts, 52),
    new THREE.MeshPhysicalMaterial({
      map: briocheTex,
      roughness: 0.34,
      clearcoat: 0.45,
      clearcoatRoughness: 0.35,
    }),
  );
  crown.castShadow = true;
  crown.receiveShadow = true;
  crownGroup.add(crown);

  const seedGeo = new THREE.SphereGeometry(0.034, 8, 6);
  seedGeo.scale(1.65, 0.55, 0.85);
  const seedMat = new THREE.MeshStandardMaterial({ color: 0xf9ebd0, roughness: 0.48 });
  const seeds = new THREE.InstancedMesh(seedGeo, seedMat, 76);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 76; i++) {
    const phi = Math.acos(1 - (i + 0.5) / (76 * 1.35));
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const sx = Math.sin(phi) * Math.cos(theta) * 1.18;
    const sz = Math.sin(phi) * Math.sin(theta) * 1.18;
    const sy = Math.cos(phi) * 0.665;
    dummy.position.set(sx, sy, sz);
    dummy.lookAt(sx * 2, sy * 2 + 0.45, sz * 2);
    dummy.rotateZ((i * 1.2) % Math.PI);
    dummy.scale.setScalar(0.88 + (i % 4) * 0.08);
    dummy.updateMatrix();
    seeds.setMatrixAt(i, dummy.matrix);
  }
  seeds.instanceMatrix.needsUpdate = true;
  seeds.computeBoundingSphere();
  crownGroup.add(seeds);

  root.add(crownGroup);
  layers.push({ obj: crownGroup, targetY: 1.35, startT: 0.68, dropHeight: 3.3, spinStart: 0.7 });

  const steam = createSteamRig(8);
  root.add(steam.group);

  return {
    key: 'burger',
    root,
    update: (t, _dt, elapsed) => {
      // Smooth continuous commercial turntable rotation
      root.rotation.y = t * Math.PI * 1.5;

      for (let i = 0; i < layers.length; i++) {
        const L = layers[i];
        const localT = clamp01((t - L.startT) / 0.14);
        if (localT <= 0.001) {
          L.obj.visible = false;
          continue;
        }
        L.obj.visible = true;
        const eased = easeOutBack(localT);
        L.obj.position.y = L.targetY + (1 - eased) * L.dropHeight;
        // Subtle spin settle during drop
        if (i === 5) {
          // Cheddar keeps 45° diamond orientation
          L.obj.rotation.y = Math.PI / 4 + (1 - easeOutCubic(localT)) * L.spinStart;
        } else {
          L.obj.rotation.y = (1 - easeOutCubic(localT)) * L.spinStart;
        }
        // Subtle tactile squash & stretch at impact
        const impactBounce = localT > 0.75 && localT < 1 ? Math.sin((localT - 0.75) * Math.PI * 4) * 0.05 : 0;
        L.obj.scale.set(1 + impactBounce, 1 - impactBounce * 1.2, 1 + impactBounce);
      }

      // Final proud slight float once fully assembled
      if (t > 0.84) {
        const hold = (t - 0.84) / 0.16;
        root.position.y = Math.sin(hold * Math.PI) * 0.08;
      } else {
        root.position.y = 0;
      }

      steam.update(elapsed, 1.35);
    },
    dispose: () => {
      disposeObject3D(root);
    },
  };
}

// ============================================================================
// ACT 3: VIP LOADED FRIES — Golden Fries Flying & Caught in VIP Dish + Cheese Pour!
// ============================================================================
export function createFriesCatchRig(maxAnisotropy: number): AnimatedDishRig {
  const root = new THREE.Group();
  root.name = 'tv_fries_catch';

  const cartonTex = makeVipCartonTexture(maxAnisotropy);
  const fryPair = makeFoodTexturePair('#F3BA3B', '#FFE07A', '#B56E12', maxAnisotropy, 1400, 4);

  root.add(createLuxuryPlinth(1.75));

  // Catching Dish Assembly (Carton tilts & catches fries dynamically!)
  const catchGroup = new THREE.Group();
  root.add(catchGroup);

  const boxGeo = new THREE.BoxGeometry(1.52, 1.22, 0.88);
  const bPos = boxGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    if (bPos.getY(i) < 0) {
      bPos.setX(i, bPos.getX(i) * 0.78);
      bPos.setZ(i, bPos.getZ(i) * 0.76);
    }
  }
  boxGeo.computeVertexNormals();

  const sideMat = new THREE.MeshStandardMaterial({ color: 0xb01a14, roughness: 0.42, metalness: 0.08 });
  const frontMat = new THREE.MeshStandardMaterial({ map: cartonTex, roughness: 0.38, metalness: 0.08 });
  const insideMat = new THREE.MeshStandardMaterial({ color: 0x261a16, roughness: 0.85 });

  const carton = new THREE.Mesh(boxGeo, [sideMat, sideMat, insideMat, sideMat, frontMat, frontMat]);
  carton.position.y = 0.78;
  carton.castShadow = true;
  carton.receiveShadow = true;
  catchGroup.add(carton);

  const goldRim = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.06, 0.92),
    new THREE.MeshPhysicalMaterial({ color: 0xffb412, metalness: 0.9, roughness: 0.18 }),
  );
  goldRim.position.y = 1.38;
  catchGroup.add(goldRim);

  // 42 Individual Crisp Golden Fries launched in parabolic catch arcs!
  const fryCount = 42;
  const fryGeo = new THREE.BoxGeometry(0.115, 1.18, 0.115);
  const fryMat = new THREE.MeshStandardMaterial({
    map: fryPair.map,
    bumpMap: fryPair.bumpMap,
    bumpScale: 0.03,
    roughness: 0.7,
    metalness: 0.02,
  });
  const friesMesh = new THREE.InstancedMesh(fryGeo, fryMat, fryCount);
  friesMesh.castShadow = true;
  friesMesh.receiveShadow = true;
  friesMesh.frustumCulled = false; // dynamic flight arcs!

  interface FryFlight {
    targetPos: THREE.Vector3;
    targetRot: THREE.Euler;
    startPos: THREE.Vector3;
    startT: number;
    duration: number;
    scaleY: number;
  }

  const flights: FryFlight[] = [];
  const color = new THREE.Color();
  for (let i = 0; i < fryCount; i++) {
    const row = Math.floor(i / 11);
    const col = i % 11;
    const tx = (col - 5) * 0.125 + Math.sin(i * 2.1) * 0.035;
    const tz = (row - 1.5) * 0.17 + Math.cos(i * 1.9) * 0.035;
    const ty = 1.54 + Math.sin(i * 1.7) * 0.16;

    const sideSign = i % 2 === 0 ? -1 : 1;
    const startPos = new THREE.Vector3(
      tx * 2.4 + sideSign * (1.2 + (i % 5) * 0.3),
      4.4 + (i % 6) * 0.45,
      tz * 1.8 + Math.cos(i) * 0.8,
    );

    const targetRot = new THREE.Euler(
      Math.cos(i * 2.5) * 0.22,
      (i * 0.45) % Math.PI,
      -tx * 0.34 + Math.sin(i * 3.1) * 0.08,
    );

    flights.push({
      targetPos: new THREE.Vector3(tx, ty, tz),
      targetRot,
      startPos,
      startT: 0.05 + (i / fryCount) * 0.48,
      duration: 0.19,
      scaleY: 0.86 + (i % 4) * 0.11,
    });

    color.setHSL(0.11 + (i % 5) * 0.005, 0.88, 0.56 + (i % 3) * 0.04);
    friesMesh.setColorAt(i, color);
  }
  if (friesMesh.instanceColor) friesMesh.instanceColor.needsUpdate = true;
  catchGroup.add(friesMesh);

  // Molten Cheddar Cheese Topping & Spiced Chicken Bites + Sriracha Drizzle
  const cheeseGeo = new THREE.SphereGeometry(0.82, 28, 18);
  const cAttr = cheeseGeo.attributes.position;
  for (let i = 0; i < cAttr.count; i++) {
    const x = cAttr.getX(i);
    const y = cAttr.getY(i);
    const z = cAttr.getZ(i);
    cAttr.setXYZ(i, x * 1.15, y * 0.32 + Math.sin(x * 7) * 0.075, z * 0.72);
  }
  cheeseGeo.computeVertexNormals();
  const moltenCheese = new THREE.Mesh(
    cheeseGeo,
    new THREE.MeshPhysicalMaterial({ color: 0xffb600, roughness: 0.15, clearcoat: 0.95 }),
  );
  moltenCheese.position.y = 2.02;
  moltenCheese.castShadow = true;
  catchGroup.add(moltenCheese);

  const toppingGroup = new THREE.Group();
  const biteGeo = new THREE.DodecahedronGeometry(0.145, 1);
  const biteMat = new THREE.MeshStandardMaterial({ color: 0xba4f14, roughness: 0.82 });
  const bitePos: [number, number, number][] = [
    [-0.4, 0.08, 0.1],
    [0.05, 0.16, -0.05],
    [0.42, 0.06, 0.12],
    [-0.14, 0.12, 0.22],
    [0.24, 0.15, -0.18],
  ];
  for (const [bx, by, bz] of bitePos) {
    const bite = new THREE.Mesh(biteGeo, biteMat);
    bite.position.set(bx, by, bz);
    bite.castShadow = true;
    toppingGroup.add(bite);
  }

  const zigPts = [
    new THREE.Vector3(-0.68, 0.18, 0.24),
    new THREE.Vector3(-0.36, 0.27, -0.2),
    new THREE.Vector3(-0.04, 0.31, 0.22),
    new THREE.Vector3(0.32, 0.28, -0.18),
    new THREE.Vector3(0.66, 0.19, 0.18),
  ];
  const drizzle = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(zigPts), 48, 0.032, 10, false),
    new THREE.MeshPhysicalMaterial({ color: 0xd91c16, roughness: 0.1, clearcoat: 1.0 }),
  );
  toppingGroup.add(drizzle);
  toppingGroup.position.y = 2.12;
  catchGroup.add(toppingGroup);

  const steam = createSteamRig(8);
  root.add(steam.group);

  const _dummy = new THREE.Object3D();

  return {
    key: 'fries',
    root,
    update: (t, _dt, elapsed) => {
      root.rotation.y = Math.sin(t * Math.PI * 1.4 - 0.3) * 0.52;

      // Dynamic catching motion of the VIP carton as waves of fries land inside!
      const catchActive = t > 0.06 && t < 0.72;
      const catchWave = catchActive ? Math.sin(t * 28) * 0.065 : 0;
      catchGroup.position.y = Math.abs(catchWave) * -0.9;
      catchGroup.rotation.z = catchWave * 1.1;

      // Animate all 42 golden fries flying in parabolic arcs & getting caught inside carton!
      for (let i = 0; i < fryCount; i++) {
        const f = flights[i];
        const lt = clamp01((t - f.startT) / f.duration);
        if (lt <= 0.001) {
          _dummy.position.set(0, -10, 0);
          _dummy.scale.setScalar(0.001);
          _dummy.updateMatrix();
          friesMesh.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        const e = easeOutCubic(lt);
        const arcY = Math.sin(lt * Math.PI) * 0.75;
        _dummy.position.lerpVectors(f.startPos, f.targetPos, e);
        _dummy.position.y += arcY;
        _dummy.rotation.set(
          f.targetRot.x + (1 - e) * 3.8,
          f.targetRot.y + (1 - e) * 2.2,
          f.targetRot.z + (1 - e) * 3.1,
        );
        _dummy.scale.set(1, f.scaleY, 1);
        _dummy.updateMatrix();
        friesMesh.setMatrixAt(i, _dummy.matrix);
      }
      friesMesh.instanceMatrix.needsUpdate = true;

      // Molten Cheddar Pour lands right after fries are caught (0.64 -> 0.80)
      const chT = clamp01((t - 0.62) / 0.16);
      moltenCheese.visible = chT > 0.01;
      if (chT > 0.01) {
        const ce = easeOutBack(chT);
        moltenCheese.position.y = 2.02 + (1 - ce) * 1.8;
        moltenCheese.scale.set(ce, 0.5 + ce * 0.5, ce);
      }

      // Crispy Chicken Bites & Sriracha Ribbon drop cleanly on top (0.74 -> 0.88)
      const topT = clamp01((t - 0.72) / 0.16);
      toppingGroup.visible = topT > 0.01;
      if (topT > 0.01) {
        const te = easeOutBack(topT);
        toppingGroup.position.y = 2.12 + (1 - te) * 2.0;
        toppingGroup.scale.setScalar(0.4 + te * 0.6);
      }

      steam.update(elapsed, 1.95);
    },
    dispose: () => {
      disposeObject3D(root);
    },
  };
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat) continue;
        const std = mat as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.bumpMap?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        mat.dispose();
      }
    }
    if ((obj as THREE.Sprite).isSprite) {
      const sp = obj as THREE.Sprite;
      (sp.material as THREE.SpriteMaterial).map?.dispose();
      sp.material.dispose();
    }
  });
}
