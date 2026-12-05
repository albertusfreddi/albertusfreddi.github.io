import * as THREE from "/vendor/three.module.min.js";

function vMat(c, r = 0.48, m = 0.06, extra = {}) {
  return new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });
}

// High-Detail Multi-Story Architectural Facade Texture (Warm Cornices, Shutters, Shopfronts!)
const _facadeCache = new Map();
function makeBuildingFacadeMat(wallHex, litHex = "#FEF3C7", cols = 4, rows = 3, awningHex = "") {
  const key = `${wallHex}_${litHex}_${cols}_${rows}_${awningHex}`;
  if (_facadeCache.has(key)) return _facadeCache.get(key);
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = wallHex; g.fillRect(0, 0, 256, 256);

  // Subtle stone/stucco horizontal courses
  g.fillStyle = "rgba(15,23,42,0.10)";
  for (let y = 0; y < 256; y += 16) g.fillRect(0, y, 256, 1.5);

  // Ground-floor stone plinth
  g.fillStyle = "rgba(30,41,59,0.18)";
  g.fillRect(0, 212, 256, 44);

  // Floor cornice ledges
  g.fillStyle = "rgba(255,255,255,0.45)";
  for (let r = 1; r <= rows; r++) g.fillRect(0, (r * 204) / rows, 256, 5);

  const cellW = 256 / cols, cellH = 198 / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const wx = col * cellW + cellW * 0.24;
      const wy = 10 + r * cellH + cellH * 0.16;
      const ww = cellW * 0.52, wh = cellH * 0.6;
      g.fillStyle = "#1E293B";
      g.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      g.fillStyle = (r + col) % 3 === 0 ? "#BAE6FD" : litHex;
      g.fillRect(wx, wy, ww, wh);
      // Window mullions + sill
      g.fillStyle = "#334155";
      g.fillRect(wx + ww * 0.47, wy, 2.5, wh);
      g.fillRect(wx, wy + wh * 0.48, ww, 2);
      g.fillStyle = "#F8FAFC";
      g.fillRect(wx - 4, wy + wh + 1, ww + 8, 4);
    }
  }

  if (awningHex) {
    for (let s = 0; s < 8; s++) {
      g.fillStyle = s % 2 === 0 ? awningHex : "#FFFFFF";
      g.fillRect(18 + s * 27.5, 204, 27.5, 14);
    }
  }
  g.fillStyle = "#475569";
  g.fillRect(104, 216, 48, 40);
  g.fillStyle = "#FEF08A";
  g.fillRect(112, 222, 32, 28);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
  _facadeCache.set(key, m);
  return m;
}

// Extruded Pitched Gable Roof (Authentic Mediterranean / Nusantara Tile Roof — NO Pyramid Cubes!)
function createGableRoof(w, h, d, roofCol) {
  const shape = new THREE.Shape();
  const hw = w * 0.54;
  shape.moveTo(-hw, 0);
  shape.lineTo(0, h);
  shape.lineTo(hw, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d * 1.08, bevelEnabled: false });
  geo.translate(0, 0, -d * 0.54);
  const mesh = new THREE.Mesh(geo, vMat(roofCol, 0.46));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildTownhouse(w, h, d, wallCol, roofCol, cols = 4, rows = 3, awningCol = "") {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeBuildingFacadeMat(wallCol, "#FEF3C7", cols, rows, awningCol));
  body.position.y = h * 0.5;
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);

  const roof = createGableRoof(w, Math.min(0.85, h * 0.36), d, roofCol);
  roof.position.y = h;
  g.add(roof);

  // Brick Chimney
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.22), vMat("#7C2D12", 0.7));
  chim.position.set(w * 0.24, h + 0.32, -d * 0.18);
  chim.castShadow = true;
  g.add(chim);
  return g;
}

function buildModernBuilding(w, h, d, wallCol, trimCol, cols = 4, rows = 3) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeBuildingFacadeMat(wallCol, "#E0F2FE", cols, rows));
  body.position.y = h * 0.5;
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);

  // Parapet Cornice + Rooftop HVAC Units
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.16, d + 0.12), vMat(trimCol, 0.38));
  parapet.position.y = h + 0.06;
  parapet.castShadow = true;
  g.add(parapet);

  const hvac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.26, d * 0.32), vMat("#CBD5E1", 0.4, 0.45));
  hvac.position.set(-w * 0.18, h + 0.22, -d * 0.12);
  g.add(hvac);
  return g;
}

function buildLushTree(scale = 1, kind = "oak") {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 0.72, 7), vMat("#6B4423", 0.82));
  trunk.position.y = 0.35; trunk.castShadow = true; g.add(trunk);
  if (kind === "cypress") {
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 9), vMat("#1F7A3F", 0.68));
    crown.position.y = 1.08; crown.castShadow = true; g.add(crown);
  } else {
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.44, 1), vMat("#2D9348", 0.65));
    c1.position.set(0, 0.86, 0); c1.castShadow = true; g.add(c1);
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), vMat("#55A630", 0.65));
    c2.position.set(0.2, 1.02, 0.12); c2.castShadow = true; g.add(c2);
  }
  g.scale.setScalar(scale);
  return g;
}

function buildStreetLamp() {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.15, 7), vMat("#1E293B", 0.4, 0.7));
  post.position.y = 0.58; g.add(post);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: "#FEF08A" }));
  globe.position.y = 1.2; g.add(globe);
  return g;
}

function buildSailboat(hullHex = "#0284C7") {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.2, 1.45, 10), vMat(hullHex, 0.32));
  hull.rotation.z = Math.PI / 2; hull.scale.set(1, 1, 0.58); g.add(hull);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 0.44), vMat("#FFFFFF", 0.4));
  deck.position.y = 0.16; g.add(deck);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.65, 6), vMat("#E2E8F0", 0.3, 0.6));
  mast.position.set(0.05, 0.95, 0); g.add(mast);
  // Crisp White Mainsail!
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0); sailShape.lineTo(0, 1.38); sailShape.lineTo(-0.78, 0.1); sailShape.closePath();
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), vMat("#FFFBEB", 0.4, 0, { side: THREE.DoubleSide }));
  sail.position.set(0.05, 0.28, 0); sail.castShadow = true; g.add(sail);
  return g;
}

// Sculpted Organic 3D Harbor Peninsula Terrain (Replaces flat rectangular neon-green slab!)
function buildSculptedPeninsula() {
  const grp = new THREE.Group();

  // 1. Stone & Limestone Cliff Base Peninsula Shape
  const cliffShape = new THREE.Shape();
  cliffShape.moveTo(-13.2, -5.2);
  cliffShape.quadraticCurveTo(-14.2, 0.5, -12.6, 5.2);
  cliffShape.lineTo(-4.5, 5.4);
  cliffShape.quadraticCurveTo(0, 5.7, 4.8, 5.1);
  cliffShape.quadraticCurveTo(9.5, 4.6, 12.8, 3.6);
  cliffShape.quadraticCurveTo(14.0, -0.5, 12.6, -5.4);
  cliffShape.quadraticCurveTo(0, -6.6, -13.2, -5.2);

  const cliffGeo = new THREE.ExtrudeGeometry(cliffShape, {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.18,
    bevelSegments: 2,
  });
  cliffGeo.rotateX(Math.PI / 2);
  const cliffMesh = new THREE.Mesh(cliffGeo, vMat("#94A3B8", 0.82));
  cliffMesh.position.y = 0.22;
  cliffMesh.receiveShadow = true;
  grp.add(cliffMesh);

  // 2. Warm Natural Emerald Turf Top Layer
  const turfGeo = new THREE.ExtrudeGeometry(cliffShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.06, bevelSegments: 2 });
  turfGeo.rotateX(Math.PI / 2);
  turfGeo.scale(0.975, 1, 0.96);
  const turfMesh = new THREE.Mesh(turfGeo, vMat("#4CA64C", 0.78));
  turfMesh.position.y = 0.34;
  turfMesh.receiveShadow = true;
  grp.add(turfMesh);

  // 3. Golden Sandy Beach Cove on Southeast Shore
  const beach = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.2, 0.24, 18), vMat("#F3D59B", 0.82));
  beach.scale.set(1.35, 1, 0.62);
  beach.position.set(8.2, -0.16, 4.35);
  beach.receiveShadow = true;
  grp.add(beach);

  // 4. Concrete Port Industrial Apron on Dermaga (West)
  const portApron = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.08, 8.6), vMat("#CBD5E1", 0.72));
  portApron.position.set(-8.8, 0.34, 0.2);
  portApron.receiveShadow = true;
  grp.add(portApron);

  // 5. Warm Stone Civic Plaza in Center (Pasar & City Hall)
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.07, 5.4), vMat("#E2D6C5", 0.68));
  plaza.position.set(0, 0.34, -1.2);
  plaza.receiveShadow = true;
  grp.add(plaza);

  // Civic Marble Fountain in Front of City Hall
  const fRing = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.86, 0.22, 18), vMat("#F8FAFC", 0.35));
  fRing.position.set(0, 0.44, 0.35); grp.add(fRing);
  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.25, 16), vMat("#38BDF8", 0.15, 0.2, { emissive: "#0284C7", emissiveIntensity: 0.25 }));
  fWater.position.set(0, 0.45, 0.35); grp.add(fWater);
  const fSpire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 10), vMat("#BAE6FD", 0.2));
  fSpire.position.set(0, 0.72, 0.35); grp.add(fSpire);

  // 6. Rolling Multi-Tiered Terraced Green Hills on Bukit (East, clear behind boulevard!)
  const hill1 = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.7, 1.15, 20), vMat("#3D9942", 0.78));
  hill1.position.set(8.2, 0.88, -2.55); hill1.receiveShadow = true; hill1.castShadow = true; grp.add(hill1);
  const hill2 = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.3, 0.95, 16), vMat("#4EAD4E", 0.76));
  hill2.position.set(9.4, 1.65, -3.4); hill2.receiveShadow = true; hill2.castShadow = true; grp.add(hill2);

  // Distant Scenic Mountain Silhouette Islands Across the Bay
  [[-16, -18, 6.5, 4.2], [14, -20, 7.8, 4.8], [0, -23, 9.2, 5.4]].forEach(([mx, mz, mr, mh]) => {
    const mtn = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 14), vMat("#3B7A9E", 0.88));
    mtn.position.set(mx, mh * 0.38 - 0.5, mz);
    grp.add(mtn);
  });

  return grp;
}

export function buildHarborCity() {
  const root = new THREE.Group();
  const refs = {
    waterTower: null,
    clinicPlus: null,
    turbines: [],
    buses: [],
    boats: [],
    clouds: [],
    craneArm: null,
    lighthouseBeam: null,
    seaShader: null,
    buildings: { dermaga: [], pasar: [], bukit: [] },
  };

  // Custom GLSL Sunlit Sapphire-Turquoise Harbor Water Shader with Foam & Sun Glint!
  const seaShader = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vWorld;
      uniform float uTime;
      void main() {
        vec3 pos = position;
        pos.z += sin(pos.x * 0.55 + uTime * 2.0) * cos(pos.y * 0.65 - uTime * 1.5) * 0.08;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorld;
      uniform float uTime;
      void main() {
        float w1 = sin(vWorld.x * 1.5 + uTime * 2.1) * cos(vWorld.z * 1.6 - uTime * 1.7);
        float w2 = sin((vWorld.x + vWorld.z) * 2.8 - uTime * 2.6);
        vec3 deep = vec3(0.04, 0.39, 0.64);
        vec3 shallow = vec3(0.12, 0.72, 0.84);
        float nearIsland = 1.0 - smoothstep(4.2, 13.5, max(abs(vWorld.x) - 11.2, abs(vWorld.z) - 4.5));
        vec3 col = mix(deep, shallow, nearIsland * 0.78 + 0.22);
        float glint = smoothstep(0.58, 0.94, w1 * 0.6 + w2 * 0.5);
        col += vec3(0.98, 0.94, 0.78) * glint * 0.36;
        float wallSurf = smoothstep(6.3, 5.1, vWorld.z) * step(-5.2, vWorld.z) * step(abs(vWorld.x), 13.2);
        float foamWave = sin(vWorld.x * 3.0 + uTime * 3.2) * 0.5 + 0.5;
        col = mix(col, vec3(0.97, 0.99, 1.0), wallSurf * foamWave * 0.68);
        float horizonFade = smoothstep(18.0, 46.0, length(vWorld.xz));
        col = mix(col, vec3(0.58, 0.85, 0.98), horizonFade * 0.9);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  refs.seaShader = seaShader;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(110, 88, 60, 48), seaShader);
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.35; root.add(sea);

  // Sculpted Peninsula + Civic Plaza + Beach Cove + Distant Islands!
  root.add(buildSculptedPeninsula());

  // Soft Volumetric Coastal Clouds
  [[-10, 9.5, -10], [2, 10.4, -12], [12, 9.2, -9]].forEach(([cx, cy, cz]) => {
    const cg = new THREE.Group();
    const cMat = vMat("#FFFFFF", 0.85);
    [[0, 0, 1.1], [-0.9, -0.15, 0.8], [0.95, -0.12, 0.85]].forEach(([ox, oy, r]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cMat);
      puff.scale.set(1.35, 0.65, 0.9); puff.position.set(ox, oy, 0); cg.add(puff);
    });
    cg.position.set(cx, cy, cz);
    root.add(cg);
    refs.clouds.push(cg);
  });

  // Coastal Asphalt Boulevard + Sidewalks + Crosswalks + Streetlamps
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.08, 2.35), vMat("#E2E8F0", 0.68));
  sidewalk.position.set(0, 0.36, 2.25); sidewalk.receiveShadow = true; root.add(sidewalk);
  const road = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.1, 1.72), vMat("#334155", 0.74));
  road.position.set(0, 0.37, 2.25); road.receiveShadow = true; root.add(road);
  for (let lx = -10.5; lx <= 10.5; lx += 2.1) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.11, 0.11), new THREE.MeshBasicMaterial({ color: "#FEF08A" }));
    dash.position.set(lx, 0.378, 2.25); root.add(dash);
  }
  for (const sx of [-9.4, -5.2, -1.6, 1.8, 5.4, 9.0]) {
    const lamp = buildStreetLamp();
    lamp.position.set(sx, 0.38, 1.2);
    root.add(lamp);
  }
  [[-5.6, 0.8, "oak"], [-2.2, 0.8, "cypress"], [2.2, 0.8, "cypress"], [5.6, 0.8, "oak"], [6.8, 3.6, "oak"], [9.8, 3.5, "cypress"], [-4.2, -3.9, "oak"], [4.4, -3.9, "oak"]].forEach(([tx, tz, k]) => {
    const tr = buildLushTree(0.95, k);
    tr.position.set(tx, 0.36, tz);
    root.add(tr);
  });

  // DISTRICT 1 (LEFT): DERMAGA — Lighthouse Headland, Container Stacks, Crane, Cargo Ship & Warehouses!
  const pier = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 4.0), vMat("#8C5A32", 0.72));
  pier.position.set(-9.4, 0.12, 6.2); pier.castShadow = true; pier.receiveShadow = true; root.add(pier);

  // Iconic Red-and-White Harbor Lighthouse on West Point!
  const lhGroup = new THREE.Group();
  lhGroup.position.set(-12.2, 0.36, 4.1);
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 1.1, 12), vMat("#F8FAFC", 0.45));
  lhBase.position.y = 0.55; lhBase.castShadow = true; lhGroup.add(lhBase);
  const lhMid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.45, 0.9, 12), vMat("#DC2626", 0.45));
  lhMid.position.y = 1.55; lhMid.castShadow = true; lhGroup.add(lhMid);
  const lhTop = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.8, 12), vMat("#F8FAFC", 0.45));
  lhTop.position.y = 2.4; lhTop.castShadow = true; lhGroup.add(lhTop);
  const lhCap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.45, 12), vMat("#991B1B", 0.4));
  lhCap.position.y = 3.18; lhGroup.add(lhCap);
  const lhBeam = new THREE.Group(); lhBeam.position.y = 2.9;
  lhBeam.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: "#FEF08A" })));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.6, 10, 1, true), new THREE.MeshBasicMaterial({ color: "#FEF08A", transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  cone.rotation.z = Math.PI / 2; cone.position.x = 1.8; lhBeam.add(cone);
  lhGroup.add(lhBeam);
  root.add(lhGroup);
  refs.lighthouseBeam = lhBeam;

  // Colorful Stacked Shipping Containers at Dermaga!
  const contColors = ["#EF4444", "#2563EB", "#F59E0B", "#10B981", "#0284C7"];
  [[-11.2, 0.2, 0], [-11.2, 0.2, 1], [-10.3, 0.2, 0], [-9.2, 5.2, 0]].forEach(([cx, cz, tier], i) => {
    const cBox = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.48, 1.48), vMat(contColors[i % contColors.length], 0.42, 0.25));
    cBox.position.set(cx, 0.62 + tier * 0.5, cz);
    cBox.castShadow = true;
    root.add(cBox);
  });

  // Animated Yellow Gantry Crane
  const craneBase = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.35, 0.75), vMat("#FACC15", 0.35, 0.45));
  craneBase.position.set(-10.6, 1.35, 4.6); craneBase.castShadow = true; root.add(craneBase);
  const craneArm = new THREE.Group();
  craneArm.position.set(-10.6, 2.55, 4.6);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 0.24), vMat("#EAB308", 0.35, 0.5));
  boom.position.set(1.1, 0.25, 0); boom.rotation.z = 0.2; craneArm.add(boom);
  root.add(craneArm);
  refs.craneArm = craneArm;

  // Container Freighter Ship + 2 White-Sailed Yachts in the Harbor!
  const freighter = new THREE.Group();
  const fHull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 1.15), vMat("#B91C1C", 0.38));
  fHull.castShadow = true; freighter.add(fHull);
  const fBridge = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.85, 0.92), vMat("#FFFFFF", 0.4));
  fBridge.position.set(-1.1, 0.65, 0); fBridge.castShadow = true; freighter.add(fBridge);
  [-0.1, 0.75].forEach((ox, idx) => {
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.4, 0.88), vMat(idx ? "#2563EB" : "#F59E0B", 0.4));
    c1.position.set(ox, 0.46, 0); freighter.add(c1);
  });
  freighter.position.set(-6.6, -0.08, 7.3);
  root.add(freighter);
  refs.boats.push({ mesh: freighter, phase: 0 });

  const yacht1 = buildSailboat("#0284C7");
  yacht1.position.set(1.8, -0.14, 7.1);
  root.add(yacht1);
  refs.boats.push({ mesh: yacht1, phase: 1.7 });

  const yacht2 = buildSailboat("#10B981");
  yacht2.position.set(7.4, -0.14, 6.6);
  yacht2.rotation.y = -0.45;
  root.add(yacht2);
  refs.boats.push({ mesh: yacht2, phase: 3.2 });

  // Dermaga Port Buildings (Modern Port Authority + Gabled Cannery)
  const portAuth = buildModernBuilding(2.2, 2.25, 1.85, "#E0F2FE", "#0284C7", 4, 3);
  portAuth.position.set(-9.4, 0.36, -2.0); root.add(portAuth);
  const cannery = buildTownhouse(2.1, 1.85, 1.75, "#FEF3C7", "#B45309", 4, 2, "#D97706");
  cannery.position.set(-6.7, 0.36, -1.8); root.add(cannery);
  refs.buildings.dermaga.push(portAuth, cannery);

  // Unlockable Menara Air Bersih (Bill 1)
  const wt = new THREE.Group();
  const wtLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.58, 1.95, 10), vMat("#CBD5E1", 0.4, 0.55));
  wtLeg.position.y = 0.98; wtLeg.castShadow = true; wt.add(wtLeg);
  const wtTank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.18, 18), vMat("#38BDF8", 0.22, 0.3, { emissive: "#0284C7", emissiveIntensity: 0.32 }));
  wtTank.position.y = 2.4; wtTank.castShadow = true; wt.add(wtTank);
  wt.position.set(-7.8, 0.36, 0.35); wt.visible = false; root.add(wt);
  refs.waterTower = wt;

  // DISTRICT 2 (CENTER): PASAR — Grand Neoclassical City Hall + Gabled Market Townhouses!
  const hallGroup = new THREE.Group();
  hallGroup.position.set(0, 0.36, -2.45);
  const steps = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 2.9), vMat("#E2E8F0", 0.6));
  steps.position.y = 0.11; hallGroup.add(steps);
  const hallBody = new THREE.Mesh(new THREE.BoxGeometry(3.3, 2.55, 2.35), makeBuildingFacadeMat("#FFFBEB", "#FDE68A", 5, 3));
  hallBody.position.y = 1.4; hallBody.castShadow = true; hallBody.receiveShadow = true; hallGroup.add(hallBody);
  [-1.25, -0.75, -0.25, 0.25, 0.75, 1.25].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 2.35, 10), vMat("#FFFFFF", 0.35));
    col.position.set(px, 1.35, 1.26); col.castShadow = true; hallGroup.add(col);
  });
  // Triangular Classical Portico Pediment!
  const pediment = createGableRoof(3.2, 0.68, 0.55, "#F8FAFC");
  pediment.position.set(0, 2.58, 1.12);
  hallGroup.add(pediment);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({ color: "#FEF08A" }));
  clockFace.position.set(0, 2.84, 1.42); hallGroup.add(clockFace);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.14, 0.46, 18), vMat("#FEF3C7", 0.42));
  drum.position.y = 2.88; drum.castShadow = true; hallGroup.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.04, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), vMat("#D97706", 0.22, 0.72));
  dome.position.y = 3.08; dome.castShadow = true; hallGroup.add(dome);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.75, 8), vMat("#FACC15", 0.2, 0.85));
  spire.position.y = 4.35; hallGroup.add(spire);
  root.add(hallGroup);

  [
    [-3.2, -0.85, "#FFFBEB", "#C2410C", "#DC2626"],
    [3.2, -0.85, "#FEF3C7", "#0F766E", "#059669"],
    [-4.5, -2.65, "#E0F2FE", "#9A3412", ""],
    [4.4, -2.65, "#FCE7F3", "#9D174D", ""],
  ].forEach(([x, z, wc, rc, awn]) => {
    const shop = buildTownhouse(1.72, 1.62, 1.5, wc, rc, 3, 2, awn);
    shop.position.set(x, 0.36, z); root.add(shop);
    refs.buildings.pasar.push(shop);
  });

  // Coastal Transit Buses
  for (let i = 0; i < 2; i++) {
    const bus = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.66, 0.68), vMat(i === 0 ? "#FACC15" : "#38BDF8", 0.28, 0.15));
    chassis.position.y = 0.42; chassis.castShadow = true; bus.add(chassis);
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.62), vMat("#FFFFFF", 0.35));
    roofCap.position.y = 0.78; bus.add(roofCap);
    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.24, 0.71), vMat("#0F172A", 0.15, 0.5));
    winStrip.position.y = 0.5; bus.add(winStrip);
    [-0.45, 0.45].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.74, 10), vMat("#1E293B", 0.7));
      wheel.rotation.x = Math.PI / 2; wheel.position.set(wx, 0.15, 0); bus.add(wheel);
    });
    bus.position.set(-8 + i * 10, 0.42, i === 0 ? 1.9 : 2.58);
    bus.visible = i === 0;
    root.add(bus); refs.buses.push({ mesh: bus, dir: i === 0 ? 1 : -1 });
  }

  // DISTRICT 3 (RIGHT): BUKIT — Modern Coastal Hospital + Villa + Unlockable Wind Turbines!
  const clinic = buildModernBuilding(2.5, 1.95, 1.8, "#FFFFFF", "#0284C7", 4, 2);
  clinic.position.set(8.0, 1.45, -2.1); root.add(clinic);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 0.1), new THREE.MeshBasicMaterial({ color: "#EF4444" }));
  cross.position.set(8.0, 2.75, -1.15); root.add(cross);
  const crossV = cross.clone(); crossV.rotation.z = Math.PI / 2; root.add(crossV);

  const villa = buildTownhouse(1.55, 1.45, 1.4, "#FFFBEB", "#C2410C", 3, 2);
  villa.position.set(6.1, 0.36, -0.55); root.add(villa);
  refs.buildings.bukit.push(clinic, villa);

  const cWing = buildModernBuilding(1.6, 2.35, 1.5, "#E0F2FE", "#0369A1", 3, 3);
  cWing.position.set(10.0, 1.45, -1.95); cWing.visible = false; root.add(cWing);
  refs.clinicPlus = cWing;

  [[6.4, -3.1, 1.45], [10.3, -2.9, 2.1]].forEach(([tx, tz, ty]) => {
    const tg = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 3.5, 10), vMat("#F8FAFC", 0.3));
    pole.position.y = 1.75; pole.castShadow = true; tg.add(pole);
    const hub = new THREE.Group(); hub.position.set(0, 3.45, 0.18);
    for (let b = 0; b < 3; b++) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.4, 0.04), vMat("#FFFFFF", 0.25));
      bl.position.y = 0.68;
      const piv = new THREE.Group(); piv.rotation.z = (b * Math.PI * 2) / 3; piv.add(bl); hub.add(piv);
    }
    tg.add(hub); tg.position.set(tx, ty, tz); tg.visible = false; root.add(tg);
    refs.turbines.push({ group: tg, hub });
  });

  return { root, refs };
}
