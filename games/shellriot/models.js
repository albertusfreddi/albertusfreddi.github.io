import * as THREE from "/vendor/three.module.min.js";
import { BLOONS } from "./data.js";

// ============================================================================
// SKY ENVIRONMENT + GROUND CONTACT AO SHADOWS
// ============================================================================
export function createSkyEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "#5CC8FF");
  grad.addColorStop(0.42, "#C7F0FF");
  grad.addColorStop(0.54, "#FFF7DE");
  grad.addColorStop(0.75, "#59A944");
  grad.addColorStop(1, "#2A5E2C");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 128);
  const sunG = g.createRadialGradient(185, 32, 2, 185, 32, 26);
  sunG.addColorStop(0, "rgba(255,255,245,1)");
  sunG.addColorStop(0.4, "rgba(255,248,210,0.65)");
  sunG.addColorStop(1, "rgba(255,248,210,0)");
  g.fillStyle = sunG;
  g.fillRect(140, 0, 90, 70);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })));
  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT.texture;
}

let _shadowTex = null;
function getShadowTex() {
  if (_shadowTex) return _shadowTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 8, 64, 64, 60);
  r.addColorStop(0, "rgba(10, 18, 22, 0.5)");
  r.addColorStop(0.6, "rgba(10, 18, 22, 0.22)");
  r.addColorStop(1, "rgba(10, 18, 22, 0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  _shadowTex = new THREE.CanvasTexture(c);
  return _shadowTex;
}

export function makeContactShadow(radius = 0.85, opacity = 0.72) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: getShadowTex(), transparent: true, opacity, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.035;
  return m;
}

const _matCache = new Map();
function vinylMat(color, roughness = 0.44, metalness = 0.05, extra = {}) {
  const key = `${color}|${roughness}|${metalness}|${extra.emissive || ""}|${extra.emissiveIntensity || 0}`;
  if (!extra.map && !extra.bumpMap && _matCache.has(key)) return _matCache.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  if (!extra.map && !extra.bumpMap) _matCache.set(key, m);
  return m;
}

// Shared procedural cobblestone road texture + bump map
const _roadTexCache = new Map();
function getCobbleRoadTextures(edgeCol, midCol, centerCol, pebbleCol) {
  const key = `${edgeCol}_${midCol}_${centerCol}`;
  if (_roadTexCache.has(key)) return _roadTexCache.get(key);
  const c = document.createElement("canvas"); c.width = 256; c.height = 512;
  const g = c.getContext("2d");
  const bc = document.createElement("canvas"); bc.width = 256; bc.height = 512;
  const bg = bc.getContext("2d");

  const grad = g.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, edgeCol); grad.addColorStop(0.14, midCol);
  grad.addColorStop(0.5, centerCol); grad.addColorStop(0.86, midCol); grad.addColorStop(1, edgeCol);
  g.fillStyle = grad; g.fillRect(0, 0, 256, 512);
  bg.fillStyle = "#808080"; bg.fillRect(0, 0, 256, 512);

  // Realistic interlocking stone cobbles + mortar grooves
  let s = 9187;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    const cols = 5;
    const shift = (row % 2) * 24;
    for (let col = -1; col <= cols; col++) {
      const x = col * 48 + shift + 4;
      if (x < 18 || x > 206) continue;
      const w = 40 + (rnd() - 0.5) * 5;
      const h = 25 + (rnd() - 0.5) * 4;
      g.fillStyle = rnd() > 0.5 ? "rgba(255,255,245,0.14)" : "rgba(20,14,10,0.12)";
      g.strokeStyle = "rgba(30,20,12,0.34)";
      g.lineWidth = 2;
      g.beginPath(); g.roundRect(x, y + 3, w, h, 6); g.fill(); g.stroke();

      bg.fillStyle = "#D4D4D4"; bg.strokeStyle = "#262626"; bg.lineWidth = 3;
      bg.beginPath(); bg.roundRect(x, y + 3, w, h, 6); bg.fill(); bg.stroke();
    }
  }
  // Raised border curb stripes on U=0..0.11 and U=0.89..1.0
  g.fillStyle = pebbleCol;
  g.fillRect(0, 0, 26, 512); g.fillRect(230, 0, 26, 512);
  g.fillStyle = "rgba(255,255,255,0.25)";
  for (let y = 0; y < 512; y += 32) {
    g.fillRect(2, y + 2, 22, 26); g.fillRect(232, y + 2, 22, 26);
    bg.fillStyle = "#FFFFFF"; bg.fillRect(2, y + 2, 22, 26); bg.fillRect(232, y + 2, 22, 26);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.ClampToEdgeWrapping; map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.ClampToEdgeWrapping; bumpMap.wrapT = THREE.RepeatWrapping;
  const out = { map, bumpMap };
  _roadTexCache.set(key, out);
  return out;
}

// Build extruded 3D stone-curbed road ribbon mesh along the curve!
function buildRoadRibbonMesh(trackCurve, pal) {
  const segs = 200;
  const halfW = 1.42;
  const curbW = 0.24;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const totalLen = trackCurve.getLength();

  // Cross-section profile: [-halfW, 0.01] -> [-halfW+curbW, 0.13] -> [-halfW+curbW+0.05, 0.075] -> [halfW-curbW-0.05, 0.075] -> [halfW-curbW, 0.13] -> [halfW, 0.01]
  const profile = [
    [-halfW, 0.01, 0.0],
    [-halfW + curbW * 0.5, 0.135, 0.08],
    [-halfW + curbW, 0.075, 0.13],
    [0, 0.085, 0.5],
    [halfW - curbW, 0.075, 0.87],
    [halfW - curbW * 0.5, 0.135, 0.92],
    [halfW, 0.01, 1.0],
  ];
  const cols = profile.length;

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = trackCurve.getPointAt(t);
    const tan = trackCurve.getTangentAt(t);
    const nx = -tan.z, nz = tan.x;
    const vCoord = (t * totalLen) / 3.4;
    for (let k = 0; k < cols; k++) {
      const [off, py, uCoord] = profile[k];
      positions.push(pt.x + nx * off, py, pt.z + nz * off);
      normals.push(0, 1, 0);
      uvs.push(uCoord, vCoord);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let k = 0; k < cols - 1; k++) {
      const a = i * cols + k, b = a + 1, c = a + cols, d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const { map, bumpMap } = getCobbleRoadTextures(pal.pathEdge, pal.pathMid, pal.pathCenter, pal.pebble);
  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.16,
    roughness: 0.72,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

// Custom GLSL Animated Caustic Water / Molten Lava ShaderMaterial (threejs-shaders)
function createLiquidShaderMaterial(pal, theme) {
  const isLava = theme === "volcano";
  const isSwamp = theme === "swamp";
  const isCosmic = theme === "cosmic";
  const deepCol = new THREE.Color(isLava ? "#9A1B08" : isSwamp ? "#114B2F" : isCosmic ? "#1E1B4B" : "#0369A1");
  const shallowCol = new THREE.Color(pal.water);
  const foamCol = new THREE.Color(pal.foam);
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: deepCol },
      uShallow: { value: shallowCol },
      uFoam: { value: foamCol },
      uIsLava: { value: isLava ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      uniform float uTime;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec3 pos = position;
        float dist = length(uv - 0.5) * 2.0;
        pos.z += sin(uv.x * 14.0 + uTime * 2.4) * cos(uv.y * 14.0 - uTime * 1.9) * 0.025 * (1.0 - smoothstep(0.75, 1.0, dist));
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uFoam;
      uniform float uIsLava;

      float wave(vec2 p) {
        float w1 = sin(p.x * 12.0 + uTime * 1.8) * cos(p.y * 11.0 - uTime * 1.4);
        float w2 = sin((p.x + p.y) * 16.0 - uTime * 2.3);
        return (w1 + w2 * 0.6) * 0.5 + 0.5;
      }
      void main() {
        vec2 centered = vUv - 0.5;
        float r = length(centered) * 2.0;
        if (r > 1.0) discard;
        float c1 = wave(vUv * 1.6);
        float c2 = wave(vUv * 2.7 + vec2(0.3, -0.2));
        float caustic = smoothstep(0.56, 0.88, c1 * 0.6 + c2 * 0.5);
        vec3 col = mix(uDeep, uShallow, smoothstep(0.0, 0.85, r) * 0.65 + 0.35);
        col = mix(col, uFoam, caustic * (uIsLava > 0.5 ? 0.65 : 0.35));

        // Animated shoreline foam wave
        float shoreWave = smoothstep(0.84 + sin(uTime * 2.8 + r * 12.0) * 0.03, 0.98, r);
        col = mix(col, uFoam, shoreWave * 0.88);

        // Fresnel sky highlight
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(0.0, dot(viewDir, vec3(0.0, 1.0, 0.0))), 3.0);
        col += vec3(0.28, 0.42, 0.52) * fresnel * (1.0 - uIsLava * 0.7);

        gl_FragColor = vec4(col, 0.96);
      }
    `,
    transparent: true,
  });
}

// ============================================================================
// 10 RICH BIOME DIORAMA TERRAINS (Supports All 1,000 Maps!)
// ============================================================================
const BIOME_PALETTES = {
  meadow:    { a: "#4FC241", b: "#389D32", c: "#6ED851", pathEdge: "#AA7B46", pathMid: "#E2BA7B", pathCenter: "#F0D19A", pebble: "#C4975E", water: "#1DB4E5", shore: "#97A876", foam: "#E0F9FF", blade: "rgba(25,92,28,0.22)", flowers: ["#FFF59D","#F9A8D4","#FFFFFF","#93C5FD"] },
  tropical:  { a: "#43BC45", b: "#2E9636", c: "#60D44F", pathEdge: "#B58546", pathMid: "#EBC783", pathCenter: "#F6DAA3", pebble: "#CFA35E", water: "#14B8E4", shore: "#F5D999", foam: "#E0F9FF", blade: "rgba(20,90,34,0.22)", flowers: ["#FEF08A","#FB7185","#FFFFFF","#38BDF8"] },
  volcano:   { a: "#5B3831", b: "#3E2421", c: "#74453B", pathEdge: "#271717", pathMid: "#534648", pathCenter: "#705F61", pebble: "#8E7370", water: "#F97316", shore: "#291817", foam: "#FEF08A", blade: "rgba(249,115,22,0.18)", flowers: ["#FB923C","#FACC15","#EF4444"] },
  glacier:   { a: "#D9F0FC", b: "#A9D8F2", c: "#F1FAFF", pathEdge: "#6495B8", pathMid: "#94C3E2", pathCenter: "#BFE0F5", pebble: "#E2F2FC", water: "#0EA5E9", shore: "#E0F2FE", foam: "#FFFFFF", blade: "rgba(56,130,180,0.16)", flowers: ["#BAE6FD","#FFFFFF","#A5F3FC"] },
  swamp:     { a: "#3E5F47", b: "#284033", c: "#4F7857", pathEdge: "#261B38", pathMid: "#574373", pathCenter: "#725B91", pebble: "#8D75AB", water: "#22C55E", shore: "#1E3A2F", foam: "#A7F3D0", blade: "rgba(168,85,247,0.2)", flowers: ["#C084FC","#4ADE80","#F472B6"] },
  citadel:   { a: "#E7DFCA", b: "#CBBF9E", c: "#F8F3E4", pathEdge: "#B48B3B", pathMid: "#F2E2B3", pathCenter: "#FFF6D6", pebble: "#D9B664", water: "#38BDF8", shore: "#FACC15", foam: "#FEF9C3", blade: "rgba(180,139,59,0.15)", flowers: ["#FDE047","#93C5FD","#FFFFFF"] },
  desert:    { a: "#E8B968", b: "#C79240", c: "#F6D58F", pathEdge: "#9A6228", pathMid: "#D69E54", pathCenter: "#ECC07B", pebble: "#B87A38", water: "#0EA5E9", shore: "#FDE68A", foam: "#E0F9FF", blade: "rgba(154,98,40,0.2)", flowers: ["#FEF08A","#FB923C","#4ADE80"] },
  sakura:    { a: "#7DC668", b: "#589D4A", c: "#9EE080", pathEdge: "#A8707D", pathMid: "#E6C7CE", pathCenter: "#FFF0F4", pebble: "#F9A8D4", water: "#38BDF8", shore: "#FBCFE8", foam: "#FFFFFF", blade: "rgba(244,114,182,0.25)", flowers: ["#F472B6","#FBCFE8","#FFFFFF","#FEF08A"] },
  clockwork: { a: "#7A5B44", b: "#543D2C", c: "#947056", pathEdge: "#2E2018", pathMid: "#B08956", pathCenter: "#D9B47E", pebble: "#F59E0B", water: "#0284C7", shore: "#D97706", foam: "#FEF3C7", blade: "rgba(245,158,11,0.18)", flowers: ["#F59E0B","#FDE68A","#38BDF8"] },
  cosmic:    { a: "#232959", b: "#121536", c: "#343B7D", pathEdge: "#4C1D95", pathMid: "#6D28D9", pathCenter: "#A78BFA", pebble: "#E0E7FF", water: "#38BDF8", shore: "#818CF8", foam: "#F5D0FE", blade: "rgba(167,139,250,0.22)", flowers: ["#FDE047","#38BDF8","#F472B6","#E0E7FF"] },
};

export function buildMapScene(mapDef) {
  const root = new THREE.Group();
  const animatables = { windmills: [], waters: [], waterShaders: [], windShaders: [], lilies: [], lighthouseBeams: [], clouds: [], trees: [], crystals: [] };

  const curvePts = mapDef.waypoints.map(([x, z]) => new THREE.Vector3(x, 0.08, z));
  const trackCurve = new THREE.CatmullRomCurve3(curvePts, false, "catmullrom", 0.36);
  const trackSamples = trackCurve.getSpacedPoints(220);

  const W = 92;
  const H = 96;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const g = canvas.getContext("2d");
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bgCtx = bumpCanvas.getContext("2d");
  bgCtx.fillStyle = "#808080";
  bgCtx.fillRect(0, 0, 512, 512);

  const toU = (x) => ((x + W / 2) / W) * canvas.width;
  const toV = (z) => ((z + H / 2) / H) * canvas.height;

  const pal = BIOME_PALETTES[mapDef.theme] || BIOME_PALETTES.meadow;
  const bg = g.createRadialGradient(512, 512, 60, 512, 512, 720);
  bg.addColorStop(0, pal.c);
  bg.addColorStop(0.52, pal.a);
  bg.addColorStop(1, pal.b);
  g.fillStyle = bg;
  g.fillRect(0, 0, canvas.width, canvas.height);

  let seed = mapDef.stageNum * 1337 + 77;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Subtle realistic mowed turf contour bands + micro-grain (ZERO ugly giant circles!)
  for (let band = -14; band <= 14; band++) {
    if (band % 2 === 0) continue;
    g.fillStyle = "rgba(255,255,235,0.032)";
    g.save();
    g.rotate(0.18);
    g.fillRect(-200, 512 + band * 42, 1500, 21);
    g.restore();
  }
  for (let i = 0; i < 2200; i++) {
    const gx = rand() * canvas.width;
    const gy = rand() * canvas.height;
    g.fillStyle = i % 3 === 0 ? "rgba(255,255,240,0.09)" : "rgba(12,24,14,0.09)";
    g.fillRect(gx, gy, 2.2, 3.5);
    bgCtx.fillStyle = i % 2 === 0 ? "#9A9A9A" : "#666666";
    bgCtx.fillRect(gx * 0.5, gy * 0.5, 2, 2);
  }

  // Soft Sandy/Stone Bank & Contact AO under Water Zones
  for (const wz of mapDef.waterZones) {
    const cx = toU(wz.x);
    const cy = toV(wz.z);
    const rx = (wz.rx / W) * canvas.width;
    const ry = (wz.rz / H) * canvas.height;
    const bankGrad = g.createRadialGradient(cx, cy, rx * 0.7, cx, cy, rx + 18);
    bankGrad.addColorStop(0, "rgba(10,20,30,0.45)");
    bankGrad.addColorStop(0.65, pal.shore);
    bankGrad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = bankGrad;
    g.beginPath(); g.ellipse(cx, cy, rx + 18, ry + 18, 0, 0, Math.PI * 2); g.fill();
  }

  // Soft Contact AO shadow underneath the 3D Cobblestone Road
  g.save();
  g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 42; g.strokeStyle = "rgba(12, 16, 22, 0.34)";
  g.beginPath();
  trackSamples.forEach((p, idx) => {
    if (idx === 0) g.moveTo(toU(p.x), toV(p.z));
    else g.lineTo(toU(p.x), toV(p.z));
  });
  g.stroke();
  g.restore();

  // Wildflowers / glowing embers / snowflakes / swamp spores
  for (let i = 0; i < 140; i++) {
    const fx = (rand() - 0.5) * 38, fz = (rand() - 0.5) * 26;
    if (trackSamples.some((p) => Math.hypot(p.x - fx, p.z - fz) < 2.2)) continue;
    if (mapDef.waterZones.some((wz) => ((fx - wz.x) / (wz.rx + 1)) ** 2 + ((fz - wz.z) / (wz.rz + 1)) ** 2 < 1)) continue;
    g.fillStyle = pal.flowers[i % pal.flowers.length];
    for (let k = 0; k < 3; k++) {
      g.beginPath(); g.arc(toU(fx) + (rand() - 0.5) * 7, toV(fz) + (rand() - 0.5) * 7, 2.0, 0, Math.PI * 2); g.fill();
    }
  }

  const groundTex = new THREE.CanvasTexture(canvas);
  groundTex.colorSpace = THREE.SRGBColorSpace;
  groundTex.anisotropy = 8;
  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.MeshStandardMaterial({ map: groundTex, bumpMap: bumpTex, bumpScale: 0.14, roughness: 0.86 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // Extruded 3D Cobblestone Road Ribbon with Raised Stone Curbs!
  const roadMesh = buildRoadRibbonMesh(trackCurve, pal);
  root.add(roadMesh);

  // Glowing Entrance Direction Chevron on 3D Road
  const p0 = trackCurve.getPointAt(0.03), tan0 = trackCurve.getTangentAt(0.03);
  const arrowMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 0.9, 3),
    new THREE.MeshBasicMaterial({ color: "#FEF08A", transparent: true, opacity: 0.85 }),
  );
  arrowMesh.rotation.x = Math.PI / 2;
  arrowMesh.position.set(p0.x, 0.14, p0.z);
  arrowMesh.rotation.y = Math.atan2(tan0.x, tan0.z);
  root.add(arrowMesh);

  // 1-Draw-Call Instanced 3D Swaying Grass Blades & Pebbles!
  const bladeGeo = new THREE.ConeGeometry(0.11, 0.55, 4);
  bladeGeo.translate(0, 0.27, 0);
  const grassCol = mapDef.theme === "volcano" ? "#EA580C" : mapDef.theme === "glacier" ? "#BAE6FD" : mapDef.theme === "desert" ? "#CA8A04" : mapDef.theme === "cosmic" ? "#818CF8" : mapDef.theme === "sakura" ? "#86EFAC" : "#4ADE80";
  const grassMat = new THREE.MeshStandardMaterial({ color: grassCol, roughness: 0.72 });
  grassMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = { value: 0 };
    animatables.windShaders.push(sh);
    sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       float sway = sin(uTime * 2.6 + instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2] * 0.5) * 0.14 * position.y;
       transformed.x += sway;`,
    );
  };
  const grassInst = new THREE.InstancedMesh(bladeGeo, grassMat, 190);
  const dummy = new THREE.Object3D();
  let gIdx = 0;
  for (let i = 0; i < 320 && gIdx < 190; i++) {
    const gx = (rand() - 0.5) * 40, gz = (rand() - 0.5) * 28;
    if (trackSamples.some((p) => Math.hypot(p.x - gx, p.z - gz) < 2.1)) continue;
    if (mapDef.waterZones.some((wz) => ((gx - wz.x) / (wz.rx + 0.8)) ** 2 + ((gz - wz.z) / (wz.rz + 0.8)) ** 2 < 1)) continue;
    dummy.position.set(gx, 0, gz);
    dummy.rotation.set((rand() - 0.5) * 0.2, rand() * Math.PI * 2, (rand() - 0.5) * 0.2);
    dummy.scale.setScalar(0.75 + rand() * 0.65);
    dummy.updateMatrix();
    grassInst.setMatrixAt(gIdx++, dummy.matrix);
  }
  grassInst.count = gIdx;
  root.add(grassInst);

  // Custom GLSL Caustic Water / Molten Lava / Mystic Swamp Pools + 3D Stone Rim!
  const waterShaderMat = createLiquidShaderMaterial(pal, mapDef.theme);
  animatables.waterShaders.push(waterShaderMat);
  for (const wz of mapDef.waterZones) {
    const wg = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 44), waterShaderMat);
    disc.rotation.x = -Math.PI / 2;
    disc.scale.set(wz.rx, wz.rz, 1);
    disc.position.y = 0.045;
    wg.add(disc);

    // 3D Sculpted Stone Rim Rocks around the pond
    const rockCount = 12;
    for (let r = 0; r < rockCount; r++) {
      const a = (r / rockCount) * Math.PI * 2;
      const stone = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28 + (r % 3) * 0.07, 0),
        vinylMat(mapDef.theme === "volcano" ? "#3B282A" : mapDef.theme === "glacier" ? "#CBD5E1" : "#94A3B8", 0.82),
      );
      stone.scale.set(1.25, 0.52, 1.0);
      stone.position.set(Math.cos(a) * wz.rx * 1.02, 0.08, Math.sin(a) * wz.rz * 1.02);
      stone.rotation.y = a;
      wg.add(stone);
    }

    if (mapDef.theme === "meadow" || mapDef.theme === "tropical" || mapDef.theme === "sakura") {
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 0.4;
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 16, 1, false, 0.2, Math.PI * 1.85), vinylMat("#38B049", 0.55));
        pad.position.set(Math.cos(a) * wz.rx * 0.52, 0.07, Math.sin(a) * wz.rz * 0.52);
        if (i === 0) {
          const lotus = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), vinylMat("#F472B6", 0.35));
          lotus.scale.set(1.2, 0.65, 1.2); lotus.position.y = 0.1; pad.add(lotus);
        }
        wg.add(pad);
        animatables.lilies.push({ mesh: pad, phase: i * 1.7 });
      }
    }
    wg.position.set(wz.x, 0, wz.z);
    root.add(wg);
  }

  addTrackGate(root, trackSamples[1], trackCurve.getTangent(0.01), "#22C55E");
  addTrackGate(root, trackSamples[trackSamples.length - 2], trackCurve.getTangent(0.99), "#EF4444");

  for (const ob of mapDef.obstacles) {
    const prop = buildScenicProp(ob.kind, animatables);
    prop.position.set(ob.x, 0, ob.z);
    root.add(prop);
  }

  const edgePropKind =
    mapDef.theme === "tropical" ? "palm"
    : mapDef.theme === "volcano" ? "volcanoRock"
    : mapDef.theme === "glacier" ? "snowPine"
    : mapDef.theme === "swamp" ? "giantShroom"
    : mapDef.theme === "citadel" ? "pillarGold"
    : mapDef.theme === "desert" ? "cactus"
    : mapDef.theme === "sakura" ? "sakuraTree"
    : mapDef.theme === "clockwork" ? "gearTower"
    : mapDef.theme === "cosmic" ? "nebulaCrystal"
    : "oak";

  const edgeCoords = [
    [-17.0, -9.8], [-11.5, -10.8], [-2.0, -11.2], [4.0, -10.8], [12.0, -10.4], [17.2, -9.8],
    [-17.2, 9.8], [-4.0, 11.2], [8.5, 11.0], [17.2, 10.2],
  ];
  for (const [tx, tz] of edgeCoords) {
    const tr = buildScenicProp(edgePropKind, animatables);
    tr.position.set(tx, 0, tz);
    tr.scale.setScalar(0.88 + ((Math.abs(tx * 5 + tz * 3) % 5) * 0.06));
    root.add(tr);
  }

  // Drifting clouds / volcanic ash clouds
  for (let i = 0; i < 3; i++) {
    const cg = new THREE.Group();
    const cMat = new THREE.MeshStandardMaterial({ color: mapDef.theme === "volcano" ? "#57534E" : "#FFFFFF", roughness: 0.9, transparent: true, opacity: 0.45 });
    [[-1.1, 0, 0, 1.3], [0.1, 0.3, 0.1, 1.6], [1.3, -0.05, -0.1, 1.15]].forEach(([x, y, z, r]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cMat);
      puff.position.set(x, y, z); cg.add(puff);
    });
    cg.position.set(-20 + i * 18, 15.5, -10 + i * 7);
    root.add(cg);
    animatables.clouds.push(cg);
  }

  return { root, trackCurve, trackSamples, animatables };
}

function makeLiquidTex(baseCol, rippleCol) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = baseCol; g.fillRect(0, 0, 256, 256);
  g.fillStyle = rippleCol; g.globalAlpha = 0.36;
  for (let i = 0; i < 24; i++) {
    g.beginPath(); g.ellipse((i * 47) % 256, (i * 83) % 256, 28, 7, 0.2, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function addTrackGate(root, pos, tan, color) {
  const g = new THREE.Group();
  const postMat = vinylMat("#784826", 0.72), capMat = vinylMat(color, 0.3);
  [-1.35, 1.35].forEach((side) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.35, 10), postMat);
    post.position.set(side, 0.67, 0); post.castShadow = true; g.add(post);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), capMat);
    orb.position.set(side, 1.4, 0); g.add(orb);
  });
  g.position.set(pos.x, 0, pos.z);
  g.rotation.y = Math.atan2(tan.x, tan.z);
  root.add(g);
}

function buildScenicProp(kind, animatables) {
  const g = new THREE.Group();
  if (kind === "oak") {
    g.add(makeContactShadow(1.6, 0.55));
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 1.85, 10), vinylMat("#7D4E2A", 0.78));
    trunk.position.y = 0.92; trunk.castShadow = true; g.add(trunk);
    const canopy = new THREE.Group(); canopy.position.y = 2.05;
    const cols = ["#2FB344", "#45C84D", "#259638", "#61D859"];
    [[0, 0.45, 0, 1.15], [-0.7, 0.05, 0.4, 0.85], [0.72, 0.1, 0.35, 0.88], [0.1, 0.15, -0.72, 0.86]].forEach(([x, y, z, r], i) => {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), vinylMat(cols[i], 0.65));
      puff.position.set(x, y, z); puff.castShadow = true; canopy.add(puff);
    });
    g.add(canopy); animatables.trees.push({ mesh: canopy, phase: Math.random() * 6 });
  } else if (kind === "pine" || kind === "snowPine") {
    const snowy = kind === "snowPine";
    g.add(makeContactShadow(1.3, 0.5));
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 1.4, 8), vinylMat("#6B4226", 0.8));
    trunk.position.y = 0.7; g.add(trunk);
    [[1.35, 1.4, 1.5, snowy ? "#3B82A6" : "#1E7D45"], [1.05, 1.35, 2.35, snowy ? "#7DD3FC" : "#269952"], [0.72, 1.25, 3.15, snowy ? "#F0F9FF" : "#34B364"]].forEach(([r, h, y, c]) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), vinylMat(c, 0.65));
      cone.position.y = y; cone.castShadow = true; g.add(cone);
    });
  } else if (kind === "palm") {
    g.add(makeContactShadow(1.4, 0.48));
    for (let s = 0; s < 5; s++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.22 - s * 0.02, 0.28 - s * 0.02, 0.85, 9), vinylMat("#9B6435", 0.75));
      seg.position.set(s * 0.18, 0.4 + s * 0.75, 0); seg.rotation.z = -0.14; g.add(seg);
    }
    const crown = new THREE.Group(); crown.position.set(0.85, 4.05, 0);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 7), vinylMat(i % 2 ? "#2EB845" : "#43CF56", 0.55));
      leaf.scale.set(0.45, 0.14, 2.35); leaf.position.set(Math.sin(a) * 1.15, -0.05, Math.cos(a) * 1.15); leaf.rotation.y = a; leaf.rotation.x = 0.38; crown.add(leaf);
    }
    g.add(crown); animatables.trees.push({ mesh: crown, phase: Math.random() * 6 });
  } else if (kind === "windmill") {
    g.add(makeContactShadow(1.85, 0.55));
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 1.32, 3.6, 12), vinylMat("#F5EBDC", 0.65));
    tower.position.y = 1.8; tower.castShadow = true; g.add(tower);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.2, 12), vinylMat("#D9483B", 0.52));
    roof.position.y = 4.15; g.add(roof);
    const hub = new THREE.Group(); hub.position.set(0, 3.1, 0.95);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2;
      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.75, 0.05), vinylMat("#FEFCE8", 0.6));
      sail.position.set(0.22, 1.18, 0.04); arm.add(sail); hub.add(arm);
    }
    g.add(hub); animatables.windmills.push(hub);
  } else if (kind === "cottage") {
    g.add(makeContactShadow(2.0, 0.55));
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.65, 1.9), vinylMat("#FFF3DC", 0.7));
    wall.position.y = 0.82; wall.castShadow = true; g.add(wall);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.0, 1.35, 4), vinylMat("#E14B3C", 0.55));
    roof.position.y = 2.3; roof.rotation.y = Math.PI / 4; g.add(roof);
    g.rotation.y = -0.38;
  } else if (kind === "lighthouse") {
    g.add(makeContactShadow(1.85, 0.55));
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.25, 4.0, 18), vinylMat("#FFFDF7", 0.5));
    base.position.y = 2.0; g.add(base);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.08, 1.05, 18), vinylMat("#EF4444", 0.45));
    stripe.position.y = 2.1; g.add(stripe);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.72, 16), new THREE.MeshBasicMaterial({ color: "#FEF08A" }));
    glass.position.y = 4.35; g.add(glass);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.86, 0.95, 16), vinylMat("#DC2626", 0.42));
    cap.position.y = 5.15; g.add(cap);
    const spin = new THREE.Group(); spin.position.y = 4.35;
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 7.2, 14, 1, true), new THREE.MeshBasicMaterial({ color: "#FEF08A", transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
    beam.rotation.z = Math.PI / 2; beam.position.x = 3.6; spin.add(beam); g.add(spin);
    animatables.lighthouseBeams.push(spin);
  } else if (kind === "volcanoRock") {
    g.add(makeContactShadow(1.5, 0.6));
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 1.35, 1.9, 8), vinylMat("#3B282A", 0.85));
    cone.position.y = 0.95; cone.castShadow = true; g.add(cone);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 8), new THREE.MeshBasicMaterial({ color: "#FB923C" }));
    glow.position.y = 1.92; g.add(glow);
  } else if (kind === "crystalRed" || kind === "crystalPurple" || kind === "iceSpire") {
    const col = kind === "crystalRed" ? "#F97316" : kind === "crystalPurple" ? "#C084FC" : "#38BDF8";
    g.add(makeContactShadow(1.1, 0.5));
    const mat = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.15, clearcoat: 1.0, emissive: col, emissiveIntensity: 0.25 });
    const main = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), mat);
    main.scale.set(0.75, 2.2, 0.75); main.position.y = 1.35; main.castShadow = true; g.add(main);
    const side = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), mat);
    side.scale.set(0.75, 1.8, 0.75); side.position.set(0.55, 0.78, 0.2); side.rotation.z = -0.35; g.add(side);
    animatables.crystals.push({ mesh: main, phase: Math.random() * 6 });
  } else if (kind === "giantShroom") {
    g.add(makeContactShadow(1.3, 0.55));
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.4, 10), vinylMat("#EDE9FE", 0.6));
    stem.position.y = 0.7; g.add(stem);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), vinylMat("#9333EA", 0.4, 0.05, { emissive: "#7E22CE", emissiveIntensity: 0.3 }));
    cap.position.y = 1.35; cap.castShadow = true; g.add(cap);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: "#4ADE80" }));
      dot.position.set(Math.cos(a) * 0.68, 1.82, Math.sin(a) * 0.68); g.add(dot);
    }
  } else if (kind === "pillarGold") {
    g.add(makeContactShadow(1.3, 0.5));
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 2.8, 12), vinylMat("#FEFCE8", 0.35));
    col.position.y = 1.4; col.castShadow = true; g.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.3, 1.25), vinylMat("#FACC15", 0.25, 0.75));
    cap.position.y = 2.88; g.add(cap);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), vinylMat("#38BDF8", 0.15, 0.2, { emissive: "#0284C7", emissiveIntensity: 0.5 }));
    orb.position.y = 3.55; g.add(orb);
    animatables.crystals.push({ mesh: orb, phase: Math.random() * 6 });
  } else if (kind === "pyramid") {
    g.add(makeContactShadow(1.8, 0.55));
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(1.65, 2.5, 4), vinylMat("#EAB308", 0.65));
    pyr.position.y = 1.25; pyr.rotation.y = Math.PI / 4; pyr.castShadow = true; g.add(pyr);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.65, 4), vinylMat("#FEF08A", 0.25, 0.7));
    tip.position.y = 2.22; tip.rotation.y = Math.PI / 4; g.add(tip);
  } else if (kind === "cactus") {
    g.add(makeContactShadow(1.0, 0.45));
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.5, 6, 10), vinylMat("#16A34A", 0.65));
    body.position.y = 1.05; body.castShadow = true; g.add(body);
    const arm1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.65, 6, 8), vinylMat("#15803D", 0.65));
    arm1.position.set(0.42, 1.25, 0); arm1.rotation.z = -0.5; g.add(arm1);
    const arm2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.55, 6, 8), vinylMat("#22C55E", 0.65));
    arm2.position.set(-0.38, 0.95, 0); arm2.rotation.z = 0.55; g.add(arm2);
  } else if (kind === "sakuraTree") {
    g.add(makeContactShadow(1.6, 0.5));
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.85, 10), vinylMat("#5C3A28", 0.78));
    trunk.position.y = 0.92; trunk.castShadow = true; g.add(trunk);
    const canopy = new THREE.Group(); canopy.position.y = 2.15;
    const cols = ["#F472B6", "#F9A8D4", "#FBCFE8", "#EC4899"];
    [[0, 0.45, 0, 1.15], [-0.75, 0.08, 0.4, 0.88], [0.75, 0.12, 0.35, 0.9], [0.1, 0.18, -0.7, 0.86]].forEach(([x, y, z, r], i) => {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), vinylMat(cols[i], 0.58));
      puff.position.set(x, y, z); puff.castShadow = true; canopy.add(puff);
    });
    g.add(canopy); animatables.trees.push({ mesh: canopy, phase: Math.random() * 6 });
  } else if (kind === "torii") {
    g.add(makeContactShadow(1.7, 0.5));
    const redMat = vinylMat("#DC2626", 0.42), darkMat = vinylMat("#1E293B", 0.5);
    [-0.9, 0.9].forEach((x) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 2.5, 10), redMat);
      p.position.set(x, 1.25, 0); p.castShadow = true; g.add(p);
    });
    const beam1 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.24, 0.32), redMat);
    beam1.position.y = 2.42; g.add(beam1);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.18, 0.42), darkMat);
    cap.position.y = 2.62; g.add(cap);
    const beam2 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.2), redMat);
    beam2.position.y = 1.92; g.add(beam2);
  } else if (kind === "gearTower") {
    g.add(makeContactShadow(1.4, 0.55));
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.85, 2.2, 10), vinylMat("#78350F", 0.42, 0.55));
    base.position.y = 1.1; base.castShadow = true; g.add(base);
    const gear = new THREE.Group(); gear.position.y = 2.45;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.15, 8, 16), vinylMat("#F59E0B", 0.25, 0.8));
    gear.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.2), vinylMat("#FBBF24", 0.25, 0.8));
      tooth.position.set(Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0); tooth.rotation.z = a; gear.add(tooth);
    }
    g.add(gear); animatables.windmills.push(gear);
  } else if (kind === "nebulaCrystal") {
    g.add(makeContactShadow(1.2, 0.5));
    const mat = new THREE.MeshPhysicalMaterial({ color: "#818CF8", roughness: 0.12, clearcoat: 1.0, emissive: "#6366F1", emissiveIntensity: 0.55 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), mat);
    core.scale.set(0.8, 2.2, 0.8); core.position.y = 1.65; g.add(core);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 24), new THREE.MeshBasicMaterial({ color: "#38BDF8" }));
    halo.rotation.x = Math.PI / 2.4; halo.position.y = 1.65; g.add(halo);
    animatables.crystals.push({ mesh: core, phase: Math.random() * 6 });
  } else {
    g.add(makeContactShadow(1.1, 0.48));
    const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82, 0), vinylMat("#94A3B8", 0.85));
    r1.scale.set(1.25, 0.72, 1.0); r1.position.y = 0.42; r1.castShadow = true; g.add(r1);
  }
  return g;
}

// ============================================================================
// 12 DIVERSE 3D TOWERS (FANTASY, STEAMPUNK, ELEMENTAL — NOT JUST MONKEYS!)
// ============================================================================
function buildHumanoidTower({ skin = "#F6C89F", suit = "#166534", scale = 1.0, pointyEars = false }) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);
  root.add(makeContactShadow(0.75, 0.65));
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const skinMat = vinylMat(skin, 0.52), suitMat = vinylMat(suit, 0.45), darkMat = vinylMat("#1A1310", 0.2);
  const whiteMat = new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.18 });

  [-0.2, 0.2].forEach((fx) => {
    const boot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), vinylMat("#334155", 0.5));
    boot.scale.set(0.95, 0.68, 1.35); boot.position.set(fx, 0.12, 0.06); bodyPivot.add(boot);
  });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.34, 8, 14), suitMat);
  torso.position.y = 0.58; torso.castShadow = true; bodyPivot.add(torso);

  const headGroup = new THREE.Group(); headGroup.position.y = 1.24; bodyPivot.add(headGroup);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 14), skinMat);
  head.castShadow = true; headGroup.add(head);

  if (pointyEars) {
    [-0.44, 0.44].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 6), skinMat);
      ear.position.set(ex, 0.04, 0); ear.rotation.z = ex < 0 ? 1.2 : -1.2; headGroup.add(ear);
    });
  }
  [-0.14, 0.14].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), whiteMat);
    eye.position.set(ex, 0.05, 0.34); headGroup.add(eye);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), darkMat);
    pup.position.set(ex, 0.05, 0.4); headGroup.add(pup);
  });

  const weaponPivot = new THREE.Group(); weaponPivot.position.set(0.4, 0.72, 0.12);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.28, 6, 8), suitMat);
  arm.rotation.x = Math.PI / 2; arm.position.z = 0.16; weaponPivot.add(arm);
  bodyPivot.add(weaponPivot);

  const upgradeGroup = new THREE.Group(); bodyPivot.add(upgradeGroup);
  root.userData = { bodyPivot, headGroup, weaponPivot, upgradeGroup, poseVelocity: 0, poseRecoil: 0 };
  return root;
}

export function createTowerMesh(kind) {
  if (kind === "hero") {
    const m = buildHumanoidTower({ skin: "#F6C89F", suit: "#1D4ED8", scale: 1.16 });
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.8, 0.08), vinylMat("#DC2626", 0.5));
    cape.position.set(0, 0.58, -0.34); cape.rotation.x = 0.28; m.userData.bodyPivot.add(cape);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.08, 10, 20), vinylMat("#FACC15", 0.25, 0.7));
    crown.rotation.x = Math.PI / 2; crown.position.y = 0.24; m.userData.headGroup.add(crown);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.055, 8, 18, Math.PI * 1.15), vinylMat("#38BDF8", 0.2, 0.4, { emissive: "#0284C7", emissiveIntensity: 0.5 }));
    bow.rotation.set(0, Math.PI / 2, -Math.PI / 2); bow.position.set(0.08, 0.05, 0.38); m.userData.weaponPivot.add(bow);
    return m;
  }

  if (kind === "archer") {
    const m = buildHumanoidTower({ skin: "#F6C89F", suit: "#15803D", pointyEars: true });
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.65, 10), vinylMat("#22C55E", 0.55));
    hood.position.set(0, 0.36, -0.06); hood.rotation.x = -0.25; m.userData.headGroup.add(hood);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 16, Math.PI * 1.1), vinylMat("#92400E", 0.65));
    bow.rotation.set(0, Math.PI / 2, -Math.PI / 2); bow.position.set(0.06, 0.04, 0.38); m.userData.weaponPivot.add(bow);
    return m;
  }

  if (kind === "boomerang") {
    const m = buildHumanoidTower({ skin: "#92400E", suit: "#D97706" });
    // Sculpted Tribal Tiki Mask!
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.26), vinylMat("#78350F", 0.65));
    mask.position.set(0, 0.04, 0.28); m.userData.headGroup.add(mask);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.3), vinylMat("#EF4444", 0.45));
    stripe.position.set(0, 0.28, 0.28); m.userData.headGroup.add(stripe);
    const boom = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 16, Math.PI * 0.88), vinylMat("#38BDF8", 0.25, 0.35));
    boom.rotation.x = Math.PI / 2; boom.position.set(0.12, 0.05, 0.44); m.userData.weaponPivot.add(boom);
    return m;
  }

  if (kind === "alchemist") {
    const m = buildHumanoidTower({ skin: "#84CC16", suit: "#4D7C0F", pointyEars: true });
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.36, 8, 12), new THREE.MeshPhysicalMaterial({ color: "#A3E635", roughness: 0.14, clearcoat: 1.0 }));
    tank.position.set(0, 0.72, -0.38); m.userData.bodyPivot.add(tank);
    [-0.14, 0.14].forEach((gx) => {
      const gog = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 16), vinylMat("#1E293B", 0.35));
      gog.position.set(gx, 0.06, 0.39); m.userData.headGroup.add(gog);
    });
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.65, 12), vinylMat("#65A30D", 0.35, 0.25));
    noz.rotation.x = Math.PI / 2; noz.position.set(0, 0.02, 0.44); m.userData.weaponPivot.add(noz);
    return m;
  }

  if (kind === "sniper") {
    const m = buildHumanoidTower({ skin: "#F6C89F", suit: "#14532D" });
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), vinylMat("#166534", 0.55));
    beret.scale.set(1.12, 0.66, 1.08); beret.position.set(0.05, 0.2, -0.02); beret.rotation.z = -0.18; m.userData.headGroup.add(beret);
    const rifle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.45, 10), vinylMat("#1E293B", 0.28, 0.8));
    rifle.rotation.x = Math.PI / 2; rifle.position.set(-0.06, 0.06, 0.68); m.userData.weaponPivot.add(rifle);
    return m;
  }

  if (kind === "tack") {
    const root = new THREE.Group(); root.add(makeContactShadow(0.88, 0.68));
    const bodyPivot = new THREE.Group(); root.add(bodyPivot);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.86, 16), vinylMat("#DC2626", 0.32, 0.18));
    drum.position.y = 0.45; drum.castShadow = true; bodyPivot.add(drum);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), vinylMat("#FACC15", 0.25, 0.6));
    cap.position.y = 0.88; bodyPivot.add(cap);
    const nMat = vinylMat("#334155", 0.28, 0.78);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.36, 10), nMat);
      noz.position.set(Math.sin(a) * 0.68, 0.55, Math.cos(a) * 0.68);
      noz.rotation.z = -Math.sin(a) * (Math.PI / 2); noz.rotation.x = Math.cos(a) * (Math.PI / 2); bodyPivot.add(noz);
    }
    const upgradeGroup = new THREE.Group(); bodyPivot.add(upgradeGroup);
    root.userData = { bodyPivot, weaponPivot: bodyPivot, upgradeGroup, poseVelocity: 0, poseRecoil: 0, isTurret: true };
    return root;
  }

  if (kind === "bomb") {
    const root = new THREE.Group(); root.add(makeContactShadow(0.92, 0.68));
    const bodyPivot = new THREE.Group(); root.add(bodyPivot);
    [-0.55, 0.55].forEach((wx) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.16, 14), vinylMat("#854D0E", 0.65));
      w.rotation.z = Math.PI / 2; w.position.set(wx, 0.38, 0); w.castShadow = true; bodyPivot.add(w);
    });
    const weaponPivot = new THREE.Group(); weaponPivot.position.set(0, 0.62, 0);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.46, 1.35, 16), vinylMat("#1E293B", 0.26, 0.75));
    barrel.rotation.x = Math.PI / 2 - 0.22; barrel.castShadow = true; weaponPivot.add(barrel);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.065, 8, 18), vinylMat("#FACC15", 0.25, 0.78));
    ring.position.set(0, 0.16, 0.62); weaponPivot.add(ring);
    bodyPivot.add(weaponPivot);
    const upgradeGroup = new THREE.Group(); bodyPivot.add(upgradeGroup);
    root.userData = { bodyPivot, weaponPivot, upgradeGroup, poseVelocity: 0, poseRecoil: 0, isTurret: true };
    return root;
  }

  // NEW TOWER #8: FROST MAGE (Sapphire Wizard Spire + Hovering Spinning Ice Crystal!)
  if (kind === "frost") {
    const root = new THREE.Group(); root.add(makeContactShadow(0.9, 0.62));
    const bodyPivot = new THREE.Group(); root.add(bodyPivot);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.76, 1.05, 8), vinylMat("#0369A1", 0.35, 0.2));
    ped.position.y = 0.52; ped.castShadow = true; bodyPivot.add(ped);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.1, 8, 12), vinylMat("#E0F2FE", 0.2, 0.2));
    collar.rotation.x = Math.PI / 2; collar.position.y = 1.04; bodyPivot.add(collar);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.46, 0),
      new THREE.MeshPhysicalMaterial({ color: "#7DD3FC", roughness: 0.1, clearcoat: 1.0, emissive: "#0284C7", emissiveIntensity: 0.45 }),
    );
    crystal.scale.set(0.82, 1.55, 0.82); crystal.position.y = 1.78; crystal.castShadow = true; bodyPivot.add(crystal);
    const upgradeGroup = new THREE.Group(); bodyPivot.add(upgradeGroup);
    root.userData = { bodyPivot, weaponPivot: bodyPivot, spinPart: crystal, upgradeGroup, poseVelocity: 0, poseRecoil: 0, isTurret: true };
    return root;
  }

  // NEW TOWER #9: TESLA COIL (Steampunk Copper Coil + Glowing Plasma Orb!)
  if (kind === "tesla") {
    const root = new THREE.Group(); root.add(makeContactShadow(0.92, 0.65));
    const bodyPivot = new THREE.Group(); root.add(bodyPivot);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.8, 0.44, 12), vinylMat("#334155", 0.35, 0.65));
    base.position.y = 0.22; base.castShadow = true; bodyPivot.add(base);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.45, 12), vinylMat("#B45309", 0.3, 0.78));
    core.position.y = 1.05; core.castShadow = true; bodyPivot.add(core);
    [0.72, 1.08, 1.44].forEach((ry) => {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.08, 8, 18), vinylMat("#F59E0B", 0.25, 0.82));
      coil.rotation.x = Math.PI / 2; coil.position.y = ry; bodyPivot.add(coil);
    });
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 16, 14),
      new THREE.MeshStandardMaterial({ color: "#67E8F9", roughness: 0.12, emissive: "#06B6D4", emissiveIntensity: 0.85 }),
    );
    orb.position.y = 2.02; bodyPivot.add(orb);
    const upgradeGroup = new THREE.Group(); bodyPivot.add(upgradeGroup);
    root.userData = { bodyPivot, weaponPivot: bodyPivot, spinPart: orb, upgradeGroup, poseVelocity: 0, poseRecoil: 0, isTurret: true };
    return root;
  }

  // NEW TOWER #10: FLAME DRAGON BRAZIER (Golden Dragon Head Turret!)
  if (kind === "dragon") {
    const root = new THREE.Group(); root.add(makeContactShadow(0.95, 0.66));
    const bodyPivot = new THREE.Group(); root.add(bodyPivot);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.78, 0.85, 10), vinylMat("#7F1D1D", 0.45, 0.25));
    base.position.y = 0.42; base.castShadow = true; bodyPivot.add(base);
    const weaponPivot = new THREE.Group(); weaponPivot.position.set(0, 1.1, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.55, 0.92), vinylMat("#DC2626", 0.32, 0.2));
    head.castShadow = true; weaponPivot.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.56), vinylMat("#B91C1C", 0.35, 0.2));
    snout.position.set(0, -0.05, 0.56); weaponPivot.add(snout);
    [-0.26, 0.26].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 6), vinylMat("#FACC15", 0.28, 0.7));
      horn.position.set(hx, 0.38, -0.25); horn.rotation.x = -0.55; weaponPivot.add(horn);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: "#FEF08A" }));
      eye.position.set(hx * 1.15, 0.1, 0.34); weaponPivot.add(eye);
    });
    const flameCore = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: "#FB923C" }));
    flameCore.position.set(0, -0.05, 0.85); weaponPivot.add(flameCore);
    bodyPivot.add(weaponPivot);
    const upgradeGroup = new THREE.Group(); bodyPivot.add(upgradeGroup);
    root.userData = { bodyPivot, weaponPivot, upgradeGroup, poseVelocity: 0, poseRecoil: 0, isTurret: true };
    return root;
  }

  if (kind === "boat") {
    const root = new THREE.Group();
    const bodyPivot = new THREE.Group(); root.add(bodyPivot);
    const hull = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.55), vinylMat("#92400E", 0.68));
    hull.scale.set(0.86, 0.62, 1.38); hull.position.y = 0.56; hull.castShadow = true; bodyPivot.add(hull);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 8), vinylMat("#78350F", 0.75));
    mast.position.set(0, 1.45, -0.18); bodyPivot.add(mast);
    const sail = new THREE.Mesh(new THREE.SphereGeometry(0.76, 12, 10, 0, Math.PI * 0.65, 0.2, Math.PI * 0.7), vinylMat("#FEF9C3", 0.65, 0, { side: THREE.DoubleSide }));
    sail.position.set(0, 1.62, -0.05); sail.rotation.y = Math.PI * 0.18; bodyPivot.add(sail);
    [-0.68, 0.68].forEach((cx) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.48, 10), vinylMat("#1E293B", 0.3, 0.75));
      c.rotation.z = Math.PI / 2; c.position.set(cx, 0.56, 0.05); bodyPivot.add(c);
    });
    const upgradeGroup = new THREE.Group(); bodyPivot.add(upgradeGroup);
    root.userData = { bodyPivot, weaponPivot: bodyPivot, upgradeGroup, poseVelocity: 0, poseRecoil: 0, isBoat: true };
    return root;
  }

  // Crystal & Gold Farm
  const root = new THREE.Group(); root.add(makeContactShadow(1.25, 0.58));
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.14, 0.22, 12), vinylMat("#64748B", 0.8));
  soil.position.y = 0.11; bodyPivot.add(soil);
  const bigCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.65, 0),
    new THREE.MeshPhysicalMaterial({ color: "#FACC15", roughness: 0.16, metalness: 0.35, clearcoat: 1.0, emissive: "#CA8A04", emissiveIntensity: 0.3 }),
  );
  bigCrystal.scale.set(0.85, 1.7, 0.85); bigCrystal.position.y = 1.15; bigCrystal.castShadow = true; bodyPivot.add(bigCrystal);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), vinylMat(i % 2 ? "#38BDF8" : "#FDE047", 0.2, 0.35));
    gem.scale.set(0.8, 1.5, 0.8); gem.position.set(Math.cos(a) * 0.62, 0.62, Math.sin(a) * 0.62); gem.rotation.z = -Math.cos(a) * 0.3; bodyPivot.add(gem);
  }
  const upgradeGroup = new THREE.Group(); bodyPivot.add(upgradeGroup);
  root.userData = { bodyPivot, weaponPivot: bodyPivot, spinPart: bigCrystal, upgradeGroup, poseVelocity: 0, poseRecoil: 0, isFarm: true };
  return root;
}

export function applyTowerVisualUpgrades(mesh, tower) {
  const ug = mesh.userData.upgradeGroup;
  if (!ug) return;
  while (ug.children.length) ug.remove(ug.children[0]);

  if (tower.kind === "hero") {
    const lv = tower.level || 1;
    if (lv >= 5) {
      const aura = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.96, 28), new THREE.MeshBasicMaterial({ color: lv >= 8 ? "#F97316" : "#FACC15", transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
      aura.rotation.x = -Math.PI / 2; aura.position.y = 0.08; ug.add(aura);
    }
    mesh.scale.setScalar(1.16 + Math.min(0.22, (lv - 1) * 0.02));
    return;
  }

  const [t0, t1, t2] = tower.tiers || [0, 0, 0];
  const total = t0 + t1 + t2;
  if (total === 0) return;
  const topPath = t0 >= t1 && t0 >= t2 ? 0 : t1 >= t2 ? 1 : 2;
  const maxT = Math.max(t0, t1, t2);
  const col = ["#EF4444", "#38BDF8", "#FACC15"][topPath];

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.88 + maxT * 0.04, 24), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; ug.add(ring);

  if (maxT >= 3) {
    [-0.45, 0.45].forEach((sx) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), vinylMat(col, 0.25, 0.65));
      p.position.set(sx, 0.92, 0); ug.add(p);
    });
  }
  if (maxT >= 4) {
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.075, 10, 18), vinylMat("#FDE047", 0.16, 0.88, { emissive: "#EAB308", emissiveIntensity: 0.4 }));
    crown.rotation.x = Math.PI / 2; crown.position.y = 2.05; ug.add(crown);
  }
  mesh.scale.setScalar(1 + Math.min(0.24, total * 0.036));
}

// Shared Pooled Geometries & Materials for Zero-GC 60/120 FPS Combat!
const PROJ_GEOS = {
  sphere24: new THREE.SphereGeometry(0.24, 10, 8),
  sphere34: new THREE.SphereGeometry(0.34, 10, 8),
  sphere20: new THREE.SphereGeometry(0.2, 10, 8),
  sphere13: new THREE.SphereGeometry(0.13, 8, 8),
  sphere11: new THREE.SphereGeometry(0.11, 8, 8),
  icicle: new THREE.ConeGeometry(0.13, 0.62, 6),
  boomerang: new THREE.TorusGeometry(0.28, 0.065, 8, 14, Math.PI * 0.95),
  glaive: new THREE.TorusGeometry(0.26, 0.055, 8, 16),
  missile: new THREE.CapsuleGeometry(0.12, 0.34, 6, 10),
  spikeball: new THREE.IcosahedronGeometry(0.28, 0),
  juggernaut: new THREE.IcosahedronGeometry(0.44, 0),
  blade: new THREE.CylinderGeometry(0.28, 0.28, 0.05, 8),
  tack: new THREE.ConeGeometry(0.08, 0.34, 6),
  arrow: new THREE.ConeGeometry(0.1, 0.56, 6),
  dartTip: new THREE.ConeGeometry(0.08, 0.44, 6),
  dartFin: new THREE.BoxGeometry(0.16, 0.04, 0.14),
  eyeWhite: new THREE.SphereGeometry(0.085, 8, 8),
  eyePupil: new THREE.SphereGeometry(0.045, 6, 6),
  glueSphere: new THREE.SphereGeometry(1, 10, 8),
  iceBox: new THREE.BoxGeometry(1, 1.05, 1),
};
const BASIC_MATS = {
  yellow: new THREE.MeshBasicMaterial({ color: "#FEF08A" }),
  fireHalo: new THREE.MeshBasicMaterial({ color: "#F97316", transparent: true, opacity: 0.65 }),
  cyan: new THREE.MeshBasicMaterial({ color: "#38BDF8" }),
  gold: new THREE.MeshBasicMaterial({ color: "#FACC15" }),
  white: new THREE.MeshBasicMaterial({ color: "#FFFFFF" }),
  pupil: new THREE.MeshBasicMaterial({ color: "#0F172A" }),
  glueCoat: new THREE.MeshStandardMaterial({ color: "#A3E635", roughness: 0.18, transparent: true, opacity: 0.62 }),
  iceCoat: new THREE.MeshStandardMaterial({ color: "#7DD3FC", roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.48 }),
};
const _bloonMatCache = new Map();
function getBloonMat(kind, camo, def) {
  const key = `${kind}_${camo ? 1 : 0}`;
  if (_bloonMatCache.has(key)) return _bloonMatCache.get(key);
  const useTex = camo || def.rainbow || def.striped;
  const m = new THREE.MeshStandardMaterial({
    color: useTex ? "#FFFFFF" : def.color,
    map: useTex ? getSpecialBloonTex(kind, camo) : null,
    roughness: def.metallic ? 0.2 : def.ceramic ? 0.42 : 0.18,
    metalness: def.metallic ? 0.85 : 0.08,
  });
  _bloonMatCache.set(key, m);
  return m;
}
const bloonLathePts = [
  new THREE.Vector2(0.02, -0.58), new THREE.Vector2(0.11, -0.56), new THREE.Vector2(0.05, -0.47),
  new THREE.Vector2(0.30, -0.30), new THREE.Vector2(0.46, 0.02), new THREE.Vector2(0.44, 0.30),
  new THREE.Vector2(0.28, 0.50), new THREE.Vector2(0.0, 0.56),
];
const standardBloonGeo = new THREE.LatheGeometry(bloonLathePts, 18);
const heartBloonGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.42);
  s.bezierCurveTo(0.46, -0.1, 0.52, 0.38, 0.22, 0.45);
  s.bezierCurveTo(0.08, 0.48, 0.02, 0.36, 0, 0.28);
  s.bezierCurveTo(-0.02, 0.36, -0.08, 0.48, -0.22, 0.45);
  s.bezierCurveTo(-0.52, 0.38, -0.46, -0.1, 0, -0.42);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 3 });
  geo.center();
  return geo;
})();

const specialTexCache = {};
function getSpecialBloonTex(kind, camo) {
  const key = `${kind}_${camo ? "c" : "n"}`;
  if (specialTexCache[key]) return specialTexCache[key];
  const c = document.createElement("canvas"); c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  if (kind === "rainbow") {
    ["#EF4444", "#F97316", "#FACC15", "#22C55E", "#3B82F6", "#A855F7"].forEach((col, i) => {
      g.fillStyle = col; g.fillRect(0, (i * 128) / 6, 128, 24);
    });
  } else if (kind === "zebra") {
    g.fillStyle = "#F8FAFC"; g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#0F172A"; for (let i = 0; i < 6; i++) g.fillRect(i * 22, 0, 10, 128);
  } else {
    g.fillStyle = BLOONS[kind].color; g.fillRect(0, 0, 128, 128);
  }
  if (camo) {
    const blotches = ["#166534", "#365314", "#84CC16", "#14532D"];
    for (let i = 0; i < 18; i++) {
      g.fillStyle = blotches[i % 4];
      g.beginPath(); g.ellipse((i * 37) % 128, (i * 53) % 128, 18, 11, i * 0.7, 0, Math.PI * 2); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  specialTexCache[key] = t;
  return t;
}

export function createBloonMesh(kind, { camo = false, regrow = false, fortified = false, family = "slime" } = {}) {
  const def = BLOONS[kind];
  const root = new THREE.Group();

  // 1. MASSIVE BIOME FINAL BOSS (MOAB / BFB / ZOMG / BAD with unique Biome Boss details!)
  if (def.isMoab) {
    const sc = kind === "bad" ? 1.55 : kind === "zomg" ? 1.42 : kind === "bfb" ? 1.25 : 1.0;
    root.add(makeContactShadow(1.75 * sc, 0.58));
    const hullGroup = new THREE.Group(); hullGroup.position.y = 1.75;

    const hull = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.78 * sc, 1.9 * sc, 12, 20),
      new THREE.MeshPhysicalMaterial({ color: def.color, roughness: 0.24, metalness: 0.25, clearcoat: 0.85 }),
    );
    hull.rotation.x = Math.PI / 2; hull.castShadow = true; hullGroup.add(hull);

    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.81 * sc, 0.81 * sc, 0.46 * sc, 18), vinylMat(def.accent, 0.28, 0.35));
    stripe.rotation.x = Math.PI / 2; stripe.position.z = 0.35 * sc; hullGroup.add(stripe);

    // Biome Boss Signature Appendages!
    if (family === "imp") {
      // Flapping Magma Dragon Wings + Horns!
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.75 * sc, 0.1, 1.05 * sc), vinylMat("#F97316", 0.35, 0.1, { emissive: "#EA580C", emissiveIntensity: 0.35 }));
        wing.position.set(side * 1.15 * sc, 0.25 * sc, -0.1); wing.rotation.z = side * 0.25; hullGroup.add(wing);
      });
    } else if (family === "crab") {
      // Kraken Airship Tentacles!
      for (let i = 0; i < 4; i++) {
        const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * sc, 0.05 * sc, 1.3 * sc, 8), vinylMat("#A855F7", 0.4));
        tent.position.set((i - 1.5) * 0.42 * sc, -0.75 * sc, -0.4 * sc); tent.rotation.x = -0.35; hullGroup.add(tent);
      }
    } else if (family === "yeti") {
      // Ice Leviathan Crystal Spikes along dorsal spine!
      for (let i = 0; i < 3; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.28 * sc, 0.9 * sc, 6), vinylMat("#BAE6FD", 0.15, 0.2));
        sp.position.set(0, 0.95 * sc, (i - 1) * 0.65 * sc); hullGroup.add(sp);
      }
    }

    const props = [];
    [-0.6 * sc, 0.6 * sc].forEach((px) => {
      const pHub = new THREE.Group(); pHub.position.set(px, -0.15 * sc, -1.32 * sc);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.58 * sc, 0.11 * sc, 0.05), vinylMat("#FACC15", 0.28, 0.72));
      pHub.add(blade);
      const b2 = blade.clone(); b2.rotation.z = Math.PI / 2; pHub.add(b2);
      hullGroup.add(pHub); props.push(pHub);
    });
    if (fortified) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.84 * sc, 0.11 * sc, 8, 22), vinylMat("#FACC15", 0.25, 0.85));
      hullGroup.add(band);
    }

    const iceCube = new THREE.Mesh(new THREE.BoxGeometry(2.2 * sc, 1.8 * sc, 3.2 * sc), new THREE.MeshPhysicalMaterial({ color: "#7DD3FC", roughness: 0.1, transparent: true, opacity: 0.42, clearcoat: 1 }));
    iceCube.position.y = 1.75; iceCube.visible = false; root.add(iceCube);

    root.add(hullGroup);
    root.userData = { hullGroup, props, iceCube, isMoab: true };
    return root;
  }

  // 2. BIOME MINI-BOSS (Ronde 10 — Crowned Giant Biome Titan!)
  if (def.isMiniBoss) {
    root.add(makeContactShadow(1.3, 0.6));
    const mbCol = family === "imp" ? "#EA580C" : family === "yeti" ? "#38BDF8" : family === "shroom" ? "#9333EA" : family === "crab" ? "#E11D48" : family === "drone" ? "#EAB308" : "#D97706";
    const body = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.95, 1),
      new THREE.MeshPhysicalMaterial({ color: mbCol, roughness: 0.28, metalness: 0.3, clearcoat: 0.8 }),
    );
    body.position.y = 1.15; body.castShadow = true; root.add(body);

    // Golden Crown + Glowing Angry Eyes!
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.12, 8, 16), vinylMat("#FACC15", 0.2, 0.85));
    crown.rotation.x = Math.PI / 2; crown.position.y = 2.02; root.add(crown);
    [-0.32, 0.32].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: "#FEF08A" }));
      eye.position.set(ex, 1.35, 0.82); root.add(eye);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 6), vinylMat("#F8FAFC", 0.35));
      horn.position.set(ex * 2.1, 1.75, 0.15); horn.rotation.z = ex < 0 ? 0.55 : -0.55; root.add(horn);
    });
    const glueCoat = new THREE.Mesh(new THREE.SphereGeometry(1.12, 12, 10), new THREE.MeshPhysicalMaterial({ color: "#A3E635", roughness: 0.15, transparent: true, opacity: 0.55 }));
    glueCoat.position.y = 1.15; glueCoat.visible = false; root.add(glueCoat);
    const iceCube = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 2.1), new THREE.MeshPhysicalMaterial({ color: "#7DD3FC", roughness: 0.1, transparent: true, opacity: 0.45, clearcoat: 1 }));
    iceCube.position.y = 1.15; iceCube.visible = false; root.add(iceCube);
    root.userData = { body, glueCoat, iceCube };
    return root;
  }

  // 3. BIOME-DISTINCT EXPRESSIVE 3D MONSTERS (Zero-GC Pooled Materials & Geometries!)
  root.add(makeContactShadow(def.r * 0.98, 0.5));
  const mat = getBloonMat(kind, camo, def);

  const body = new THREE.Group();
  body.position.y = 0.86;
  const sc = def.r / 0.44;
  body.scale.setScalar(sc);

  const core = new THREE.Mesh(regrow ? heartBloonGeo : standardBloonGeo, mat);
  core.castShadow = true;
  body.add(core);

  // Expressive Fierce Eyes on EVERY Monster so they look like living 3D creatures!
  [-0.15, 0.15].forEach((ex) => {
    const ew = new THREE.Mesh(PROJ_GEOS.eyeWhite, BASIC_MATS.white);
    ew.position.set(ex, 0.14, 0.39);
    const ep = new THREE.Mesh(PROJ_GEOS.eyePupil, BASIC_MATS.pupil);
    ep.position.set(0, 0, 0.055);
    ew.add(ep);
    body.add(ew);
  });

  if (!regrow) {
    if (family === "crab") {
      [-0.38, 0.38].forEach((cx) => {
        const claw = new THREE.Mesh(PROJ_GEOS.sphere20, mat);
        claw.scale.set(0.85, 0.7, 1.25);
        claw.position.set(cx, -0.08, 0.36); body.add(claw);
      });
    } else if (family === "imp") {
      [-0.22, 0.22].forEach((hx) => {
        const horn = new THREE.Mesh(PROJ_GEOS.tack, vinylMat("#1E293B", 0.35));
        horn.position.set(hx, 0.52, 0.05); horn.rotation.z = hx < 0 ? 0.38 : -0.38; body.add(horn);
      });
    } else if (family === "yeti") {
      const sp = new THREE.Mesh(PROJ_GEOS.spikeball, vinylMat("#E0F2FE", 0.18));
      sp.scale.setScalar(0.85); sp.position.set(0, 0.56, 0); body.add(sp);
    } else if (family === "shroom") {
      const cap = new THREE.Mesh(PROJ_GEOS.sphere34, vinylMat("#A855F7", 0.35, 0, { emissive: "#7E22CE", emissiveIntensity: 0.35 }));
      cap.scale.set(1.45, 0.65, 1.45); cap.position.y = 0.42; body.add(cap);
    } else if (family === "drone") {
      [-0.48, 0.48].forEach((wx) => {
        const wing = new THREE.Mesh(PROJ_GEOS.dartFin, vinylMat("#FACC15", 0.25, 0.8));
        wing.scale.set(2.3, 1.8, 1.5); wing.position.set(wx, 0.15, -0.05); wing.rotation.z = wx < 0 ? 0.3 : -0.3; body.add(wing);
      });
    }
  }
  root.add(body);

  if (fortified) {
    const fBand = new THREE.Mesh(PROJ_GEOS.glaive, vinylMat("#94A3B8", 0.25, 0.85));
    fBand.scale.setScalar(def.r * 3.8);
    fBand.rotation.x = Math.PI / 2; fBand.position.y = 0.88; root.add(fBand);
  }

  const glueCoat = new THREE.Mesh(PROJ_GEOS.glueSphere, BASIC_MATS.glueCoat);
  glueCoat.scale.setScalar(def.r * 1.14);
  glueCoat.position.y = 0.88; glueCoat.visible = false; root.add(glueCoat);

  const iceCube = new THREE.Mesh(PROJ_GEOS.iceBox, BASIC_MATS.iceCoat);
  iceCube.scale.setScalar(def.r * 2.25);
  iceCube.position.y = 0.88; iceCube.visible = false; root.add(iceCube);

  root.userData = { body, glueCoat, iceCube, mat };
  return root;
}

// ============================================================================
// PHYSICAL 3D PROJECTILES (100% Zero-GC Shared Geometry & Material Pool!)
// ============================================================================
export function createProjectileMesh(type, hot = false) {
  if (type === "fireball") {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(PROJ_GEOS.sphere24, BASIC_MATS.yellow));
    g.add(new THREE.Mesh(PROJ_GEOS.sphere34, BASIC_MATS.fireHalo));
    return g;
  }
  if (type === "icicle") {
    const m = new THREE.Mesh(PROJ_GEOS.icicle, vinylMat("#BAE6FD", 0.15, 0.2, { emissive: "#38BDF8", emissiveIntensity: 0.4 }));
    m.rotation.x = Math.PI / 2;
    return m;
  }
  if (type === "boomerang" || type === "kylie") {
    const col = hot ? "#F97316" : type === "kylie" ? "#A855F7" : "#38BDF8";
    const m = new THREE.Mesh(PROJ_GEOS.boomerang, vinylMat(col, 0.25, 0.35, hot ? { emissive: "#EA580C", emissiveIntensity: 0.6 } : {}));
    m.rotation.x = Math.PI / 2;
    return m;
  }
  if (type === "glaive") {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(PROJ_GEOS.glaive, vinylMat("#E2E8F0", 0.18, 0.88));
    ring.rotation.x = Math.PI / 2; g.add(ring);
    g.add(new THREE.Mesh(PROJ_GEOS.sphere13, BASIC_MATS.cyan));
    return g;
  }
  if (type === "bomb" || type === "missile") {
    const g = new THREE.Group();
    const m = new THREE.Mesh(type === "missile" ? PROJ_GEOS.missile : PROJ_GEOS.sphere24, vinylMat(type === "missile" ? "#EF4444" : "#1E293B", 0.25, 0.7));
    if (type === "missile") m.rotation.x = Math.PI / 2;
    g.add(m);
    const spark = new THREE.Mesh(PROJ_GEOS.sphere11, BASIC_MATS.gold);
    spark.position.set(0, 0.08, -0.2); g.add(spark);
    return g;
  }
  if (type === "spikeball" || type === "juggernaut") {
    return new THREE.Mesh(type === "juggernaut" ? PROJ_GEOS.juggernaut : PROJ_GEOS.spikeball, vinylMat("#475569", 0.3, 0.85));
  }
  if (type === "glue") {
    return new THREE.Mesh(PROJ_GEOS.sphere20, BASIC_MATS.glueCoat);
  }
  if (type === "blade") {
    return new THREE.Mesh(PROJ_GEOS.blade, vinylMat("#E2E8F0", 0.2, 0.9));
  }
  if (type === "tack") {
    const m = new THREE.Mesh(PROJ_GEOS.tack, vinylMat(hot ? "#F97316" : "#334155", 0.25, 0.7));
    m.rotation.x = Math.PI / 2; return m;
  }
  if (type === "grape") {
    return new THREE.Mesh(PROJ_GEOS.sphere13, vinylMat(hot ? "#F97316" : "#991B1B", 0.25, 0.5));
  }
  if (type === "arrow" || type === "bolt") {
    const m = new THREE.Mesh(PROJ_GEOS.arrow, type === "arrow" ? BASIC_MATS.cyan : BASIC_MATS.gold);
    m.rotation.x = Math.PI / 2; return m;
  }
  const g = new THREE.Group();
  const tip = new THREE.Mesh(PROJ_GEOS.dartTip, vinylMat("#E2E8F0", 0.25, 0.75));
  tip.rotation.x = Math.PI / 2; g.add(tip);
  const fin = new THREE.Mesh(PROJ_GEOS.dartFin, vinylMat("#22C55E", 0.4));
  fin.position.z = -0.18; g.add(fin);
  return g;
}

export function createBananaMesh(isCrate = false) {
  if (isCrate) {
    return new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.55), vinylMat("#F59E0B", 0.35, 0.25, { emissive: "#B45309", emissiveIntensity: 0.3 }));
  }
  return new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshPhysicalMaterial({ color: "#FDE047", roughness: 0.15, metalness: 0.3, clearcoat: 1, emissive: "#EAB308", emissiveIntensity: 0.38 }),
  );
}
