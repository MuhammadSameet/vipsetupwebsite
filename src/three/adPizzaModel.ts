import * as THREE from 'three';

export interface AdPizzaRig {
  root: THREE.Group;
  turntable: THREE.Group;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

function makeRng(seedStart: number) {
  let s = seedStart;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * High-res procedural wood-fired blistered sourdough crust texture + matching bump map.
 */
function createArtisanCrustTextures(maxAniso: number) {
  const size = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const ctx = colCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = makeRng(8813);

  // Warm golden wood-fired dough base
  ctx.fillStyle = '#cf8c43';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle baked tonal mottling
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 34;
    const tone = rand();
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    if (tone < 0.45) {
      g.addColorStop(0, 'rgba(232, 184, 114, 0.28)');
      g.addColorStop(1, 'rgba(232, 184, 114, 0)');
    } else if (tone < 0.8) {
      g.addColorStop(0, 'rgba(156, 86, 30, 0.26)');
      g.addColorStop(1, 'rgba(156, 86, 30, 0)');
    } else {
      // Wood-fired leopard char blisters
      g.addColorStop(0, 'rgba(42, 18, 7, 0.68)');
      g.addColorStop(0.55, 'rgba(84, 38, 14, 0.35)');
      g.addColorStop(1, 'rgba(84, 38, 14, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Raised crust blisters in bump map
    const bg = bCtx.createRadialGradient(x, y, 1, x, y, r * 0.8);
    bg.addColorStop(0, tone >= 0.8 ? 'rgba(255,255,255,0.45)' : 'rgba(220,220,220,0.22)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bg;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Semolina flour dusting & oven grain
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.6;
    ctx.fillStyle =
      rand() > 0.3
        ? `rgba(250, 236, 206, ${0.06 + rand() * 0.14})`
        : `rgba(70, 32, 12, ${0.08 + rand() * 0.16})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1);
  map.anisotropy = Math.min(8, maxAniso);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1);
  bumpMap.anisotropy = Math.min(8, maxAniso);

  return { map, bumpMap };
}

/**
 * High-res procedural bubbling melted mozzarella & golden cheddar cheese texture + bump map.
 */
function createMeltedCheeseTextures(maxAniso: number) {
  const size = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const ctx = colCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = makeRng(3197);

  // Rich melted mozzarella cream-gold base
  const baseGrad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size * 0.52);
  baseGrad.addColorStop(0, '#f7d682');
  baseGrad.addColorStop(0.65, '#f2c563');
  baseGrad.addColorStop(0.92, '#d98c35');
  baseGrad.addColorStop(1, '#a9321c'); // crimson sauce peek at crust moat
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);

  // Melted mozzarella creamy pools, cheddar swirls & golden oven-browned bubbles
  for (let i = 0; i < 460; i++) {
    const a = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * size * 0.45;
    const x = size / 2 + Math.cos(a) * dist;
    const y = size / 2 + Math.sin(a) * dist;
    const r = 6 + rand() * 24;
    const kind = rand();

    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    if (kind < 0.5) {
      // Creamy melted mozzarella patches
      g.addColorStop(0, 'rgba(255, 245, 212, 0.72)');
      g.addColorStop(1, 'rgba(255, 245, 212, 0)');
    } else if (kind < 0.78) {
      // Golden cheddar melt
      g.addColorStop(0, 'rgba(240, 168, 42, 0.55)');
      g.addColorStop(1, 'rgba(240, 168, 42, 0)');
    } else if (kind < 0.92) {
      // Toasted golden-brown cheese blister spots
      g.addColorStop(0, 'rgba(138, 62, 18, 0.62)');
      g.addColorStop(0.55, 'rgba(182, 98, 28, 0.28)');
      g.addColorStop(1, 'rgba(182, 98, 28, 0)');
    } else {
      // Rich red tomato sauce peeking through melted pockets
      g.addColorStop(0, 'rgba(176, 30, 20, 0.68)');
      g.addColorStop(1, 'rgba(176, 30, 20, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Bubbly bump height
    const bg = bCtx.createRadialGradient(x, y, 1, x, y, r * 0.9);
    bg.addColorStop(0, kind > 0.92 ? 'rgba(40,40,40,0.45)' : 'rgba(245,245,245,0.35)');
    bg.addColorStop(1, 'rgba(120,120,120,0)');
    bCtx.fillStyle = bg;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Crushed dried oregano & chili flakes sprinkled naturally across melted cheese
  for (let i = 0; i < 420; i++) {
    const a = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * size * 0.44;
    const x = size / 2 + Math.cos(a) * dist;
    const y = size / 2 + Math.sin(a) * dist;
    ctx.fillStyle = rand() > 0.35 ? 'rgba(54, 78, 30, 0.72)' : 'rgba(178, 34, 18, 0.78)';
    ctx.fillRect(x, y, 2 + rand() * 2.5, 1.5 + rand() * 2);
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, maxAniso);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = Math.min(8, maxAniso);

  return { map, bumpMap };
}

/**
 * Marbled crispy charred pepperoni cup texture.
 */
function createPepperoniTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makeRng(6211);

  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0, '#a82218');
  grad.addColorStop(0.7, '#8f1912');
  grad.addColorStop(0.9, '#5e100b');
  grad.addColorStop(1, '#2b0905'); // crispy charred rim
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Authentic marbled fat & spice flecks
  for (let i = 0; i < 140; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * size * 0.42;
    const x = size / 2 + Math.cos(a) * r;
    const y = size / 2 + Math.sin(a) * r;
    const rad = 2 + rand() * 5.5;
    ctx.fillStyle =
      rand() > 0.25
        ? `rgba(244, 178, 146, ${0.28 + rand() * 0.32})`
        : `rgba(60, 10, 6, ${0.35 + rand() * 0.3})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

/**
 * Smoky char-grilled Chicken Tikka spice texture.
 */
function createChickenTikkaTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makeRng(9041);

  ctx.fillStyle = '#c45b22';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 20;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    const t = rand();
    if (t < 0.45) {
      g.addColorStop(0, 'rgba(226, 126, 52, 0.5)');
      g.addColorStop(1, 'rgba(226, 126, 52, 0)');
    } else if (t < 0.8) {
      g.addColorStop(0, 'rgba(148, 44, 16, 0.48)');
      g.addColorStop(1, 'rgba(148, 44, 16, 0)');
    } else {
      // Charred tandoori grill spots
      g.addColorStop(0, 'rgba(32, 14, 7, 0.72)');
      g.addColorStop(1, 'rgba(32, 14, 7, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

/**
 * Builds a single organic 3D curled crispy pepperoni cup mesh geometry.
 */
function createPepperoniCupGeometry(radius = 0.2): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.008),
    new THREE.Vector2(radius * 0.45, 0.01),
    new THREE.Vector2(radius * 0.78, 0.022),
    new THREE.Vector2(radius * 0.96, 0.052), // signature curled crispy rim
    new THREE.Vector2(radius, 0.044),
    new THREE.Vector2(radius * 0.92, 0.012),
    new THREE.Vector2(radius * 0.5, 0.0),
    new THREE.Vector2(0.0, 0.0),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a realistic arched 3D fresh basil leaf geometry.
 */
function createBasilLeafGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.09, 0.05, 0.12, 0.16, 0, 0.28);
  shape.bezierCurveTo(-0.12, 0.16, -0.09, 0.05, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 10);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Natural arch along length & slight V-cup along central leaf vein
    const arch = Math.sin((y / 0.28) * Math.PI) * 0.042;
    const cup = Math.abs(x) * 0.22;
    pos.setZ(i, arch + cup);
  }
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an irregular sculpted 3D char-grilled chicken tikka chunk.
 */
function createChickenChunkGeometry(seed: number): THREE.BufferGeometry {
  const rand = makeRng(seed);
  const geo = new THREE.IcosahedronGeometry(0.115, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 0.82 + 0.32 * Math.sin(x * 16 + seed) * Math.cos(z * 14 - seed) + rand() * 0.06;
    pos.setXYZ(i, x * n * 1.15, y * n * 0.68, z * n * 1.05);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a wedge section of the 3D pizza (either the 7-slice main pie OR the 1 animated hero slice)
 * with sculpted wood-fired cornicione crust, rich tomato sauce edge, bubbly melted mozzarella bed,
 * and baked golden crust underside.
 */
function buildPizzaSectorGroup(
  startAngle: number,
  arcAngle: number,
  radius: number,
  materials: {
    crustMat: THREE.MeshStandardMaterial;
    sauceMat: THREE.MeshStandardMaterial;
    cheeseMat: THREE.MeshStandardMaterial;
    cutDoughMat: THREE.MeshStandardMaterial;
  },
  disposables: { geometries: THREE.BufferGeometry[] },
): THREE.Group {
  const group = new THREE.Group();
  const radialSegs = Math.max(12, Math.round((arcAngle / (Math.PI * 2)) * 72));

  // 1. Baked dough base wedge
  const baseGeo = new THREE.CylinderGeometry(
    radius * 0.94,
    radius * 0.91,
    0.095,
    radialSegs,
    1,
    false,
    startAngle,
    arcAngle,
  );
  disposables.geometries.push(baseGeo);
  const baseMesh = new THREE.Mesh(baseGeo, materials.crustMat);
  baseMesh.position.y = 0.048;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // 2. Plump wood-fired outer cornicione crust rim (organic blistered torus arc)
  const crustTubeGeo = new THREE.TorusGeometry(radius * 0.92, 0.118, 18, radialSegs, arcAngle);
  const cPos = crustTubeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const z = cPos.getZ(i);
    const ang = Math.atan2(y, x);
    const blister = 1 + 0.055 * Math.sin(ang * 11 + z * 8) + 0.035 * Math.cos(ang * 17);
    cPos.setXYZ(i, x * blister, y * blister, z * (0.86 + 0.08 * Math.sin(ang * 9)));
  }
  crustTubeGeo.computeVertexNormals();
  disposables.geometries.push(crustTubeGeo);

  const crustRim = new THREE.Mesh(crustTubeGeo, materials.crustMat);
  // Align TorusGeometry (XY plane, starting +X) with CylinderGeometry (XZ plane, theta from +Z toward +X)
  crustRim.rotation.x = Math.PI / 2;
  crustRim.rotation.z = Math.PI / 2 - startAngle - arcAngle;
  crustRim.position.y = 0.112;
  crustRim.castShadow = true;
  crustRim.receiveShadow = true;
  group.add(crustRim);

  // 3. Rich crimson San Marzano tomato sauce ring peeking cleanly under the cheese
  const sauceGeo = new THREE.CylinderGeometry(
    radius * 0.855,
    radius * 0.855,
    0.022,
    radialSegs,
    1,
    false,
    startAngle,
    arcAngle,
  );
  disposables.geometries.push(sauceGeo);
  const sauceMesh = new THREE.Mesh(sauceGeo, materials.sauceMat);
  sauceMesh.position.y = 0.098;
  sauceMesh.receiveShadow = true;
  group.add(sauceMesh);

  // 4. Sculpted bubbling melted mozzarella & golden cheddar bed (organically wavy surface!)
  const cheeseGeo = new THREE.CylinderGeometry(
    radius * 0.815,
    radius * 0.825,
    0.038,
    radialSegs,
    1,
    false,
    startAngle,
    arcAngle,
  );
  const chPos = cheeseGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < chPos.count; i++) {
    const y = chPos.getY(i);
    if (y > 0) {
      const x = chPos.getX(i);
      const z = chPos.getZ(i);
      const bubble = 0.011 * Math.sin(x * 9 + z * 7) * Math.cos(z * 11 - x * 5);
      chPos.setY(i, y + bubble);
    }
  }
  cheeseGeo.computeVertexNormals();
  disposables.geometries.push(cheeseGeo);

  const cheeseMesh = new THREE.Mesh(cheeseGeo, materials.cheeseMat);
  cheeseMesh.position.y = 0.118;
  cheeseMesh.castShadow = true;
  cheeseMesh.receiveShadow = true;
  group.add(cheeseMesh);

  // 5. Cut-slice cross-section dough walls along startAngle & endAngle so lifted slice looks solid baked bread!
  const endAngle = startAngle + arcAngle;
  [startAngle, endAngle].forEach((edgeAng) => {
    const wallGeo = new THREE.BoxGeometry(0.016, 0.11, radius * 0.94);
    disposables.geometries.push(wallGeo);
    const wall = new THREE.Mesh(wallGeo, materials.cutDoughMat);
    const midR = radius * 0.47;
    wall.position.set(Math.sin(edgeAng) * midR, 0.072, Math.cos(edgeAng) * midR);
    wall.rotation.y = edgeAng;
    group.add(wall);
  });

  return group;
}

/**
 * Builds a complete, broadcast-advertisement quality 3D Three.js Pizza Model:
 * - Compact, crisp real-world proportions (radius = 1.28)
 * - 7-slice main wood-fired pie + 1 animated Hero Slice that lifts slightly & pulls elastic golden mozzarella strands!
 * - Real sculpted 3D toppings casting crisp self-shadows: curled crispy pepperoni cups, smoky char-grilled chicken tikka chunks,
 *   hollow green jalapeno rings, arched veined fresh basil leaves, and glossy crimson sriracha ribbons!
 */
export function createAdPizzaModel(maxAniso: number): AdPizzaRig {
  const root = new THREE.Group();
  const turntable = new THREE.Group();
  root.add(turntable);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const radius = 1.28;
  const sliceArc = Math.PI / 4; // 8 authentic slices (45° each)
  const heroStart = -sliceArc * 0.5; // Hero slice centered cleanly at +Z (front)

  // Procedural photorealistic PBR food textures
  const crustTex = createArtisanCrustTextures(maxAniso);
  const cheeseTex = createMeltedCheeseTextures(maxAniso);
  const pepTex = createPepperoniTexture(maxAniso);
  const tikkaTex = createChickenTikkaTexture(maxAniso);
  textures.push(crustTex.map, crustTex.bumpMap, cheeseTex.map, cheeseTex.bumpMap, pepTex, tikkaTex);

  const crustMat = new THREE.MeshStandardMaterial({
    map: crustTex.map,
    bumpMap: crustTex.bumpMap,
    bumpScale: 0.032,
    roughness: 0.86,
    metalness: 0.0,
    envMapIntensity: 0.35,
  });

  const cutDoughMat = new THREE.MeshStandardMaterial({
    color: 0xeed8aa,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.25,
  });

  const sauceMat = new THREE.MeshStandardMaterial({
    color: 0xa41c14,
    roughness: 0.32,
    metalness: 0.02,
    envMapIntensity: 0.45,
  });

  const cheeseMat = new THREE.MeshStandardMaterial({
    map: cheeseTex.map,
    bumpMap: cheeseTex.bumpMap,
    bumpScale: 0.022,
    roughness: 0.42,
    metalness: 0.0,
    envMapIntensity: 0.45,
  });

  const pepMat = new THREE.MeshStandardMaterial({
    map: pepTex,
    roughness: 0.34,
    metalness: 0.02,
    envMapIntensity: 0.55,
  });

  const tikkaMat = new THREE.MeshStandardMaterial({
    map: tikkaTex,
    roughness: 0.68,
    metalness: 0.0,
    envMapIntensity: 0.3,
  });

  const jalapenoMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a24,
    roughness: 0.35,
    metalness: 0.0,
    envMapIntensity: 0.45,
  });

  const basilMat = new THREE.MeshStandardMaterial({
    color: 0x296e28,
    roughness: 0.52,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.35,
  });

  const srirachaMat = new THREE.MeshStandardMaterial({
    color: 0xc61c14,
    roughness: 0.16,
    metalness: 0.04,
    envMapIntensity: 0.75,
  });

  const strandCheeseMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0x3d2204,
    emissiveIntensity: 0.2,
    roughness: 0.26,
    metalness: 0.0,
    envMapIntensity: 0.6,
  });

  materials.push(
    crustMat,
    cutDoughMat,
    sauceMat,
    cheeseMat,
    pepMat,
    tikkaMat,
    jalapenoMat,
    basilMat,
    srirachaMat,
    strandCheeseMat,
  );

  // Build 7-slice Main Pie + 1 Hero Pull Slice
  const mainPieGroup = buildPizzaSectorGroup(
    heroStart + sliceArc,
    Math.PI * 2 - sliceArc,
    radius,
    { crustMat, sauceMat, cheeseMat, cutDoughMat },
    { geometries },
  );
  turntable.add(mainPieGroup);

  const heroSliceGroup = buildPizzaSectorGroup(
    heroStart,
    sliceArc,
    radius,
    { crustMat, sauceMat, cheeseMat, cutDoughMat },
    { geometries },
  );
  turntable.add(heroSliceGroup);

  // Helper to attach toppings cleanly to either the Hero Slice or Main Pie based on azimuth angle
  const attachToOwner = (mesh: THREE.Object3D, theta: number) => {
    // Normalize angle relative to heroStart in [-sliceArc/2, +sliceArc/2]
    let diff = ((theta - 0 + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= sliceArc * 0.48) {
      heroSliceGroup.add(mesh);
    } else {
      mainPieGroup.add(mesh);
    }
  };

  // Shared sculpted 3D topping geometries
  const pepGeo = createPepperoniCupGeometry(0.175);
  const jalapenoGeo = new THREE.TorusGeometry(0.088, 0.024, 10, 20);
  const basilGeo = createBasilLeafGeometry();
  geometries.push(pepGeo, jalapenoGeo, basilGeo);

  const rand = makeRng(2026);

  // 1. 15 Real 3D Curled Crispy Pepperoni Cups (2 on hero slice, 13 across main pie)
  const pepCoords: Array<[number, number]> = [
    [0.0, 0.44],
    [0.14, 0.82],
    [0.62, 0.72],
    [1.05, 0.48],
    [1.38, 0.84],
    [1.88, 0.56],
    [2.32, 0.8],
    [2.78, 0.45],
    [3.16, 0.82],
    [3.68, 0.58],
    [4.12, 0.84],
    [4.62, 0.48],
    [5.05, 0.8],
    [5.54, 0.54],
    [5.86, 0.82],
  ];
  pepCoords.forEach(([ang, rNorm]) => {
    const r = rNorm * radius;
    const pep = new THREE.Mesh(pepGeo, pepMat);
    pep.position.set(Math.sin(ang) * r, 0.138, Math.cos(ang) * r);
    pep.rotation.set((rand() - 0.5) * 0.12, rand() * Math.PI * 2, (rand() - 0.5) * 0.12);
    const s = 0.88 + rand() * 0.24;
    pep.scale.set(s, 1, s);
    pep.castShadow = true;
    pep.receiveShadow = true;
    attachToOwner(pep, ang);
  });

  // 2. 16 Real 3D Char-Grilled Chicken Tikka Chunks
  const tikkaCoords: Array<[number, number]> = [
    [-0.16, 0.76],
    [0.18, 0.54],
    [0.54, 0.44],
    [0.88, 0.82],
    [1.26, 0.58],
    [1.68, 0.84],
    [2.12, 0.42],
    [2.56, 0.72],
    [2.98, 0.62],
    [3.42, 0.44],
    [3.88, 0.76],
    [4.34, 0.56],
    [4.84, 0.78],
    [5.28, 0.46],
    [5.72, 0.72],
    [0.02, 0.22],
  ];
  tikkaCoords.forEach(([ang, rNorm], idx) => {
    const chunkGeo = createChickenChunkGeometry(500 + idx * 71);
    geometries.push(chunkGeo);
    const chunk = new THREE.Mesh(chunkGeo, tikkaMat);
    const r = rNorm * radius;
    chunk.position.set(Math.sin(ang) * r, 0.168, Math.cos(ang) * r);
    chunk.rotation.set(rand() * 0.5, rand() * Math.PI * 2, rand() * 0.5);
    chunk.castShadow = true;
    chunk.receiveShadow = true;
    attachToOwner(chunk, ang);
  });

  // 3. 11 Real 3D Hollow Green Jalapeno Rings
  const jalapenoCoords: Array<[number, number]> = [
    [-0.08, 0.64],
    [0.72, 0.56],
    [1.52, 0.64],
    [2.05, 0.78],
    [2.68, 0.84],
    [3.3, 0.72],
    [4.0, 0.48],
    [4.48, 0.8],
    [5.12, 0.62],
    [5.66, 0.42],
    [2.3, 0.3],
  ];
  jalapenoCoords.forEach(([ang, rNorm]) => {
    const ring = new THREE.Mesh(jalapenoGeo, jalapenoMat);
    const r = rNorm * radius;
    ring.position.set(Math.sin(ang) * r, 0.148, Math.cos(ang) * r);
    ring.rotation.set(Math.PI / 2 + (rand() - 0.5) * 0.15, (rand() - 0.5) * 0.15, rand() * Math.PI * 2);
    ring.castShadow = true;
    ring.receiveShadow = true;
    attachToOwner(ring, ang);
  });

  // 4. 9 Real 3D Arched Fresh Basil Leaves
  const basilCoords: Array<[number, number]> = [
    [0.06, 0.66],
    [0.92, 0.62],
    [1.76, 0.46],
    [2.48, 0.52],
    [3.22, 0.52],
    [3.92, 0.64],
    [4.72, 0.62],
    [5.44, 0.66],
    [1.18, 0.28],
  ];
  basilCoords.forEach(([ang, rNorm]) => {
    const leaf = new THREE.Mesh(basilGeo, basilMat);
    const r = rNorm * radius;
    leaf.position.set(Math.sin(ang) * r, 0.162, Math.cos(ang) * r);
    leaf.rotation.set((rand() - 0.5) * 0.15, rand() * Math.PI * 2, (rand() - 0.5) * 0.15);
    leaf.castShadow = true;
    attachToOwner(leaf, ang);
  });

  // 5. Glossy Crimson Sriracha Drizzle Ribbons curving naturally across the pizza
  const drizzleAngles = [
    [0.55, 1.55],
    [1.95, 3.05],
    [3.45, 4.55],
    [4.95, 5.8],
  ];
  drizzleAngles.forEach(([a0, a1]) => {
    const pts: THREE.Vector3[] = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = THREE.MathUtils.lerp(a0, a1, t);
      const r = (0.34 + 0.36 * Math.sin(t * Math.PI * 2.2) * 0.5 + 0.22) * radius;
      pts.push(new THREE.Vector3(Math.sin(a) * r, 0.156 + Math.sin(t * Math.PI) * 0.012, Math.cos(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.014, 6, false);
    geometries.push(tubeGeo);
    const tube = new THREE.Mesh(tubeGeo, srirachaMat);
    mainPieGroup.add(tube);
  });

  // Hero slice signature sriracha zig-zag
  {
    const hPts = [
      new THREE.Vector3(-0.18, 0.156, 0.85),
      new THREE.Vector3(0.14, 0.16, 0.68),
      new THREE.Vector3(-0.1, 0.16, 0.48),
      new THREE.Vector3(0.06, 0.156, 0.28),
    ];
    const hCurve = new THREE.CatmullRomCurve3(hPts);
    const hTubeGeo = new THREE.TubeGeometry(hCurve, 18, 0.014, 6, false);
    geometries.push(hTubeGeo);
    heroSliceGroup.add(new THREE.Mesh(hTubeGeo, srirachaMat));
  }

  // 6. Live Stretching Molten Mozzarella Cheese Pull Strands between the lifting Hero Slice and Main Pie!
  const strandGeo = new THREE.CylinderGeometry(0.013, 0.02, 1, 8);
  geometries.push(strandGeo);

  interface CheeseStrand {
    mesh: THREE.Mesh;
    pieAnchor: THREE.Vector3;
    sliceAnchor: THREE.Vector3;
    thickness: number;
  }
  const strands: CheeseStrand[] = [];
  const strandSideAngles = [heroStart, heroStart + sliceArc];
  const strandRadii = [0.24, 0.42, 0.6, 0.78, 0.94];

  strandSideAngles.forEach((edgeAng) => {
    strandRadii.forEach((rFrac, i) => {
      const r = rFrac * radius;
      const sx = Math.sin(edgeAng) * r;
      const sz = Math.cos(edgeAng) * r;
      const mesh = new THREE.Mesh(strandGeo, strandCheeseMat);
      mesh.castShadow = true;
      turntable.add(mesh);
      strands.push({
        mesh,
        pieAnchor: new THREE.Vector3(sx, 0.115, sz),
        sliceAnchor: new THREE.Vector3(sx, 0.115, sz),
        thickness: 0.72 + (i % 3) * 0.28,
      });
    });
  });

  // Pre-allocated vectors for zero-GC cheese strand animation
  const tmpTop = new THREE.Vector3();
  const tmpMid = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);

  const update = (dt: number, elapsed: number) => {
    // Smooth 360° commercial turntable rotation
    turntable.rotation.y += dt * 0.56;

    // Rhythmic broadcast-commercial Hero Slice Cheese-Pull cycle (lifts smoothly & pulls glossy mozzarella strands!)
    const cycle = (elapsed * 0.38) % 1;
    // Smooth bell curve: rests -> lifts smoothly with cheese stretch -> eases cleanly back
    const pull = Math.pow(Math.sin(cycle * Math.PI), 1.35);

    const liftY = pull * 0.34;
    const slideZ = pull * 0.16;
    const pitchX = -pull * 0.2;

    heroSliceGroup.position.set(0, liftY, slideZ);
    heroSliceGroup.rotation.x = pitchX;
    heroSliceGroup.updateMatrix();

    // Stretch all 10 molten mozzarella cheese strands cleanly between pie edge & lifted hero slice
    for (let i = 0; i < strands.length; i++) {
      const s = strands[i];
      if (pull < 0.03) {
        s.mesh.visible = false;
        continue;
      }
      s.mesh.visible = true;
      tmpTop.copy(s.sliceAnchor).applyMatrix4(heroSliceGroup.matrix);
      tmpDir.subVectors(tmpTop, s.pieAnchor);
      const len = tmpDir.length();
      if (len < 0.008) {
        s.mesh.visible = false;
        continue;
      }
      tmpMid.addVectors(s.pieAnchor, tmpTop).multiplyScalar(0.5);
      s.mesh.position.copy(tmpMid);
      s.mesh.quaternion.setFromUnitVectors(upVec, tmpDir.normalize());
      // Realistic elastic thinning as cheese stretches longer!
      const thin = Math.max(0.32, (1 - pull * 0.52) * s.thickness);
      s.mesh.scale.set(thin, len, thin);
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { root, turntable, update, dispose };
}
