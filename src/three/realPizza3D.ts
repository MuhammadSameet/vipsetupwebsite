import * as THREE from 'three';

export interface RealPizzaRig {
  root: THREE.Group;
  pizzaBody: THREE.Group;
  shadowPlane: THREE.Mesh;
  update: (dt: number, elapsed: number, depthFactor: number) => void;
  dispose: () => void;
}

/**
 * Generates an authentic stone-oven flour-dusted golden baked pizza underside texture.
 */
function createBakedUndersideTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 24, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#c89555');
  grad.addColorStop(0.7, '#b07638');
  grad.addColorStop(0.92, '#824b1f');
  grad.addColorStop(1, '#582e12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 700; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * (size * 0.48);
    const x = size / 2 + Math.cos(a) * r;
    const y = size / 2 + Math.sin(a) * r;
    const rad = 2 + rand() * 14;
    const dark = rand() > 0.35;
    ctx.fillStyle = dark
      ? `rgba(42, 20, 9, ${0.06 + rand() * 0.22})`
      : `rgba(248, 232, 202, ${0.07 + rand() * 0.14})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

/**
 * Generates a soft realistic studio drop-shadow texture placed behind/under the floating pizza.
 */
function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(38, 16, 8, 0.34)');
  grad.addColorStop(0.45, 'rgba(38, 16, 8, 0.16)');
  grad.addColorStop(0.78, 'rgba(38, 16, 8, 0.04)');
  grad.addColorStop(1, 'rgba(38, 16, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Generates a natural subtle rising oven steam wisp sprite.
 */
function createSteamSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 252, 246, 0.22)');
  grad.addColorStop(0.5, 'rgba(255, 248, 238, 0.08)');
  grad.addColorStop(1, 'rgba(255, 248, 238, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Builds a silky-smooth, closed 3D volumetric pizza mesh with:
 * - Sculpted plump wood-fired outer cornicione crust
 * - Seamless rounded crust lip wrapping smoothly into the baked underside
 * - Exact contour fitting to match the real hand-stretched crust silhouette of the photograph
 */
function buildVolumetricPizzaGeometry(
  radius = 2.15,
  radialSegs = 128,
  topRings = 28,
  edgeSegs = 12,
): {
  topGeo: THREE.BufferGeometry;
  bottomGeo: THREE.BufferGeometry;
  applyContourShape: (contourRadii: Float32Array) => void;
} {
  const profileTopY = (t: number): number => {
    if (t < 0.75) {
      return 0.095 + 0.012 * Math.cos(t * Math.PI * 1.2);
    }
    const u = (t - 0.75) / 0.25;
    const pillow = Math.sin(u * Math.PI);
    return 0.095 + pillow * 0.19;
  };

  const totalRings = topRings + edgeSegs;
  const stride = radialSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ringRNorms: number[] = [];
  const ringYs: number[] = [];

  for (let ri = 0; ri <= totalRings; ri++) {
    let rNorm = 0;
    let y = 0;
    let uvScale = 0;

    if (ri <= topRings) {
      const t = ri / topRings;
      rNorm = t;
      y = profileTopY(t);
      uvScale = t;
    } else {
      const e = (ri - topRings) / edgeSegs;
      const theta = e * Math.PI;
      const yTopEdge = profileTopY(1);
      const yBottomEdge = -0.095;
      const bulge = Math.sin(theta) * (0.072 / radius);
      rNorm = THREE.MathUtils.lerp(1.0, 0.96, e * e) + bulge;
      y = THREE.MathUtils.lerp(yTopEdge, yBottomEdge, 0.5 - 0.5 * Math.cos(theta));
      uvScale = 0.955 + Math.sin(theta) * 0.032;
    }

    ringRNorms.push(rNorm);
    ringYs.push(y);

    for (let ai = 0; ai <= radialSegs; ai++) {
      const a = (ai / radialSegs) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const rWorld = rNorm * radius;
      positions.push(cosA * rWorld, y, sinA * rWorld);

      const u = 0.5 + cosA * uvScale * 0.494;
      const v = 0.5 - sinA * uvScale * 0.494;
      uvs.push(u, v);
    }
  }

  for (let ri = 0; ri < totalRings; ri++) {
    for (let ai = 0; ai < radialSegs; ai++) {
      const a = ri * stride + ai;
      const b = (ri + 1) * stride + ai;
      const c = (ri + 1) * stride + (ai + 1);
      const d = ri * stride + (ai + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  topGeo.setIndex(indices);
  topGeo.computeVertexNormals();

  // Matching baked stone-oven underside cap
  const botRings = 10;
  const botPositions: number[] = [];
  const botUvs: number[] = [];
  const botIndices: number[] = [];

  for (let ri = 0; ri <= botRings; ri++) {
    const t = ri / botRings;
    for (let ai = 0; ai <= radialSegs; ai++) {
      const a = (ai / radialSegs) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const rWorld = t * radius * 0.96;
      const y = -0.095 - (1 - t * t) * 0.016;
      botPositions.push(cosA * rWorld, y, sinA * rWorld);
      botUvs.push(0.5 + cosA * t * 0.48, 0.5 + sinA * t * 0.48);
    }
  }

  for (let ri = 0; ri < botRings; ri++) {
    for (let ai = 0; ai < radialSegs; ai++) {
      const a = ri * stride + ai;
      const b = (ri + 1) * stride + ai;
      const c = (ri + 1) * stride + (ai + 1);
      const d = ri * stride + (ai + 1);
      botIndices.push(a, b, d);
      botIndices.push(b, c, d);
    }
  }

  const bottomGeo = new THREE.BufferGeometry();
  bottomGeo.setAttribute('position', new THREE.Float32BufferAttribute(botPositions, 3));
  bottomGeo.setAttribute('uv', new THREE.Float32BufferAttribute(botUvs, 2));
  bottomGeo.setIndex(botIndices);
  bottomGeo.computeVertexNormals();

  const applyContourShape = (contourRadii: Float32Array) => {
    const topPos = topGeo.getAttribute('position') as THREE.BufferAttribute;
    const botPos = bottomGeo.getAttribute('position') as THREE.BufferAttribute;
    const samples = contourRadii.length;

    const sampleContour = (angle: number) => {
      const norm = ((angle % (Math.PI * 2)) + Math.PI * 2) / (Math.PI * 2);
      const idx = Math.floor(norm * samples) % samples;
      return contourRadii[idx];
    };

    for (let ri = 0; ri <= totalRings; ri++) {
      const rNorm = ringRNorms[ri];
      const y = ringYs[ri];
      for (let ai = 0; ai <= radialSegs; ai++) {
        const a = (ai / radialSegs) * Math.PI * 2;
        const factor = sampleContour(a);
        const rWorld = rNorm * radius * factor;
        const idx = ri * stride + ai;
        topPos.setXYZ(idx, Math.cos(a) * rWorld, y, Math.sin(a) * rWorld);
      }
    }
    topPos.needsUpdate = true;
    topGeo.computeVertexNormals();

    for (let ri = 0; ri <= botRings; ri++) {
      const t = ri / botRings;
      const y = -0.095 - (1 - t * t) * 0.016;
      for (let ai = 0; ai <= radialSegs; ai++) {
        const a = (ai / radialSegs) * Math.PI * 2;
        const factor = sampleContour(a);
        const rWorld = t * radius * 0.96 * factor;
        const idx = ri * stride + ai;
        botPos.setXYZ(idx, Math.cos(a) * rWorld, y, Math.sin(a) * rWorld);
      }
    }
    botPos.needsUpdate = true;
    bottomGeo.computeVertexNormals();
  };

  return { topGeo, bottomGeo, applyContourShape };
}

/**
 * Extracts the exact hand-stretched crust contour from the real pizza photo and creates
 * a crisp, 100% original-color polar-bleed texture with zero white backdrop halo.
 */
function processRealPizzaPhoto(
  imageUrl: string,
  maxAniso: number,
  onReady: (result: { colorMap: THREE.CanvasTexture; contourRadii: Float32Array }) => void,
) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const texSize = 1024;
    const rawCanvas = document.createElement('canvas');
    rawCanvas.width = texSize;
    rawCanvas.height = texSize;
    const rawCtx = rawCanvas.getContext('2d', { willReadFrequently: true })!;
    rawCtx.drawImage(img, 0, 0, texSize, texSize);
    const rawData = rawCtx.getImageData(0, 0, texSize, texSize).data;

    let sumX = 0;
    let sumY = 0;
    let count = 0;
    for (let y = 0; y < texSize; y += 4) {
      for (let x = 0; x < texSize; x += 4) {
        const off = (y * texSize + x) * 4;
        const luma = 0.299 * rawData[off] + 0.587 * rawData[off + 1] + 0.114 * rawData[off + 2];
        if (luma < 228) {
          sumX += x;
          sumY += y;
          count++;
        }
      }
    }
    const srcCx = count > 100 ? sumX / count : texSize * 0.5;
    const srcCy = count > 100 ? sumY / count : texSize * 0.5;

    const ANG_SAMPLES = 360;
    const rawRadii = new Float32Array(ANG_SAMPLES);
    const maxR = texSize * 0.495;
    let avgR = 0;

    for (let i = 0; i < ANG_SAMPLES; i++) {
      const a = (i / ANG_SAMPLES) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      let foundR = texSize * 0.42;

      for (let r = maxR; r > texSize * 0.22; r -= 1.5) {
        const px = Math.round(srcCx + cosA * r);
        const py = Math.round(srcCy + sinA * r);
        if (px < 0 || px >= texSize || py < 0 || py >= texSize) continue;
        const off = (py * texSize + px) * 4;
        const luma = 0.299 * rawData[off] + 0.587 * rawData[off + 1] + 0.114 * rawData[off + 2];
        if (luma < 218) {
          // Step inward 5px to eliminate 100% of any white studio cutout pixels on the crust rim
          foundR = Math.max(texSize * 0.22, r - 5);
          break;
        }
      }
      rawRadii[i] = foundR;
      avgR += foundR;
    }
    avgR /= ANG_SAMPLES;

    const smoothRadii = new Float32Array(ANG_SAMPLES);
    const contourFactors = new Float32Array(ANG_SAMPLES);
    for (let i = 0; i < ANG_SAMPLES; i++) {
      let acc = 0;
      const win = 5;
      for (let k = -win; k <= win; k++) {
        acc += rawRadii[(i + k + ANG_SAMPLES) % ANG_SAMPLES];
      }
      smoothRadii[i] = acc / (win * 2 + 1);
      contourFactors[i] = THREE.MathUtils.clamp(smoothRadii[i] / avgR, 0.94, 1.06);
    }

    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = texSize;
    colorCanvas.height = texSize;
    const colorCtx = colorCanvas.getContext('2d')!;
    const outImg = colorCtx.createImageData(texSize, texSize);

    const half = texSize * 0.5;
    for (let y = 0; y < texSize; y++) {
      const dy = (y - half) / half;
      for (let x = 0; x < texSize; x++) {
        const dx = (x - half) / half;
        const dist = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx);
        const normAng = ((ang % (Math.PI * 2)) + Math.PI * 2) / (Math.PI * 2);
        const angIdx = Math.floor(normAng * ANG_SAMPLES) % ANG_SAMPLES;
        const edgeRadius = smoothRadii[angIdx];

        const sampleDist = Math.min(dist, 0.992);
        const scale = dist > 0.0001 ? sampleDist / dist : 0;
        const sx = Math.min(
          texSize - 1,
          Math.max(0, Math.round(srcCx + dx * scale * edgeRadius)),
        );
        const sy = Math.min(
          texSize - 1,
          Math.max(0, Math.round(srcCy + dy * scale * edgeRadius)),
        );

        const sOff = (sy * texSize + sx) * 4;
        const dOff = (y * texSize + x) * 4;

        outImg.data[dOff] = rawData[sOff];
        outImg.data[dOff + 1] = rawData[sOff + 1];
        outImg.data[dOff + 2] = rawData[sOff + 2];
        outImg.data[dOff + 3] = 255;
      }
    }

    colorCtx.putImageData(outImg, 0, 0);

    const colorMap = new THREE.CanvasTexture(colorCanvas);
    colorMap.anisotropy = Math.min(16, maxAniso);
    colorMap.minFilter = THREE.LinearMipmapLinearFilter;
    colorMap.magFilter = THREE.LinearFilter;
    colorMap.generateMipmaps = true;

    onReady({ colorMap, contourRadii: contourFactors });
  };
  img.src = imageUrl;
}

/**
 * Custom true-color photographic 3D shader:
 * Preserves 100% of the real pizza photograph's authentic natural colors (ZERO washed-out PBR bleaching or plastic sheen)
 * while applying subtle, lifelike 3D directional curvature shading & warm oven rim-glow on the puffed crust!
 */
function createTrueColorFoodShaderMaterial(fallbackColor: THREE.Color): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: null },
      uHasMap: { value: 0 },
      uFallback: { value: fallbackColor },
      uLightDir: { value: new THREE.Vector3(0.32, 0.76, 0.56).normalize() },
      uRimColor: { value: new THREE.Color('#ffda9e') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vUv = uv;
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPosition.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec3 uFallback;
      uniform vec3 uLightDir;
      uniform vec3 uRimColor;

      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 baseColor = uHasMap > 0.5 ? texture2D(uMap, vUv).rgb : uFallback;

        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Gentle natural 3D volumetric shading across the curved puffed crust (keeps original photo crisp & natural!)
        float ndl = dot(N, uLightDir);
        float shade = mix(0.76, 1.04, smoothstep(-0.35, 0.78, ndl));

        // Subtle warm oven rim highlight only on steep curved crust edges
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        vec3 rim = uRimColor * fresnel * 0.12;

        vec3 finalRgb = clamp(baseColor * shade + rim, 0.0, 1.0);
        gl_FragColor = vec4(finalRgb, 1.0);
      }
    `,
  });
}

/**
 * Creates a 100% natural, crisp real-photo 3D volumetric Three.js Pizza rig
 * with exact crust silhouette, true-color photographic shading, floating soft drop-shadow,
 * and gentle rising hot oven steam.
 */
export function createReal3DPizzaRig(imageUrl: string, maxAniso: number): RealPizzaRig {
  const root = new THREE.Group();
  const pizzaBody = new THREE.Group();
  root.add(pizzaBody);

  const { topGeo, bottomGeo, applyContourShape } = buildVolumetricPizzaGeometry(2.15);
  const bottomTex = createBakedUndersideTexture(maxAniso);

  const topMat = createTrueColorFoodShaderMaterial(new THREE.Color('#d28d48'));
  const bottomMat = createTrueColorFoodShaderMaterial(new THREE.Color('#b07638'));
  bottomMat.uniforms.uMap.value = bottomTex;
  bottomMat.uniforms.uHasMap.value = 1;

  const topMesh = new THREE.Mesh(topGeo, topMat);
  pizzaBody.add(topMesh);

  const bottomMesh = new THREE.Mesh(bottomGeo, bottomMat);
  pizzaBody.add(bottomMesh);

  // Realistic soft studio drop-shadow positioned in world space slightly behind/below the floating pizza
  const shadowTex = createSoftShadowTexture();
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(5.1, 5.1),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    }),
  );

  // Subtle natural rising oven steam wisps
  const steamTex = createSteamSpriteTexture();
  const steamSprites: Array<{
    sprite: THREE.Sprite;
    phase: number;
    angle: number;
    radius: number;
    speed: number;
  }> = [];
  const steamGroup = new THREE.Group();
  root.add(steamGroup);

  for (let i = 0; i < 5; i++) {
    const sMat = new THREE.SpriteMaterial({
      map: steamTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    const sprite = new THREE.Sprite(sMat);
    steamGroup.add(sprite);
    steamSprites.push({
      sprite,
      phase: i / 5,
      angle: i * 1.25,
      radius: 0.4 + (i % 3) * 0.42,
      speed: 0.24 + (i % 2) * 0.06,
    });
  }

  let loadedColorMap: THREE.CanvasTexture | null = null;
  let disposed = false;

  // Hide mesh briefly until real photo finishes decoding so user never sees a blank placeholder disc
  pizzaBody.visible = false;

  processRealPizzaPhoto(imageUrl, maxAniso, ({ colorMap, contourRadii }) => {
    if (disposed) {
      colorMap.dispose();
      return;
    }
    loadedColorMap = colorMap;
    topMat.uniforms.uMap.value = colorMap;
    topMat.uniforms.uHasMap.value = 1;
    applyContourShape(contourRadii);
    pizzaBody.visible = true;
  });

  const update = (dt: number, elapsed: number, depthFactor: number) => {
    // Continuous smooth 360-degree self-spin of the 3D real pizza
    pizzaBody.rotation.y += dt * 0.62;

    // Shadow stays subtly stronger when close in front and softer when orbiting away behind text
    const shadowMat = shadowPlane.material as THREE.MeshBasicMaterial;
    shadowMat.opacity = THREE.MathUtils.lerp(0.22, 0.58, depthFactor);

    for (let i = 0; i < steamSprites.length; i++) {
      const s = steamSprites[i];
      const life = (elapsed * s.speed + s.phase) % 1;
      const sway = Math.sin(elapsed * 1.3 + s.angle) * 0.22;
      // Local -Z points upward in world space when pizza tilts toward the camera
      s.sprite.position.set(
        Math.cos(s.angle) * s.radius + sway,
        0.22 + life * 0.35,
        -0.9 - life * 1.35,
      );
      const scale = 0.65 + life * 1.05;
      s.sprite.scale.set(scale, scale, 1);
      const mat = s.sprite.material as THREE.SpriteMaterial;
      mat.opacity = Math.sin(life * Math.PI) * 0.14;
    }
  };

  const dispose = () => {
    disposed = true;
    topGeo.dispose();
    bottomGeo.dispose();
    topMat.dispose();
    bottomMat.dispose();
    bottomTex.dispose();
    shadowPlane.geometry.dispose();
    (shadowPlane.material as THREE.Material).dispose();
    shadowTex.dispose();
    steamTex.dispose();
    if (loadedColorMap) loadedColorMap.dispose();
    steamSprites.forEach((s) => (s.sprite.material as THREE.Material).dispose());
  };

  return { root, pizzaBody, shadowPlane, update, dispose };
}
