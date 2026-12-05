import * as THREE from "/vendor/three.module.min.js";

const _matPool = new Map();
function vMat(color, roughness = 0.42, metalness = 0.08, extra = {}) {
  const k = `${color}|${roughness}|${metalness}|${extra.emissive || ""}|${extra.emissiveIntensity || 0}`;
  if (!extra.transparent && _matPool.has(k)) return _matPool.get(k);
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  if (!extra.transparent) _matPool.set(k, m);
  return m;
}

// Custom GLSL Animated 3D Seabed with Sunlit Coral-Sand Ripples & Turquoise Caustics!
export function createCausticSeabedMaterial(baseHex, sandHex, accentHex, zoneNum) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBase: { value: new THREE.Color(baseHex) },
      uSand: { value: new THREE.Color(sandHex || "#E5CFA0") },
      uAccent: { value: new THREE.Color(accentHex) },
      uCausticStrength: { value: zoneNum === 1 ? 0.56 : zoneNum === 2 ? 0.36 : 0.24 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vElev;
      void main() {
        vUv = uv * 13.0;
        vec3 pos = position;
        float dune = sin(pos.x * 0.24) * cos(pos.y * 0.22) * 0.72 + sin(pos.x * 1.15 + pos.y * 0.75) * 0.1;
        pos.z += dune;
        vElev = dune;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vElev;
      uniform float uTime;
      uniform vec3 uBase;
      uniform vec3 uSand;
      uniform vec3 uAccent;
      uniform float uCausticStrength;

      float causticLace(vec2 p) {
        float a = sin(p.x * 3.2 + uTime * 1.25 + sin(p.y * 2.8 - uTime * 0.85));
        float b = cos(p.y * 3.5 - uTime * 1.05 + cos(p.x * 3.0 + uTime * 1.15));
        float v = abs(a + b);
        return pow(max(0.0, 1.0 - v * 0.68), 3.2);
      }
      void main() {
        float c1 = causticLace(vUv);
        float c2 = causticLace(vUv * 1.55 + vec2(2.1, -1.7));
        float caust = clamp(c1 + c2 * 0.75, 0.0, 1.25);
        float ripple = sin(vWorld.x * 3.8 + sin(vWorld.z * 1.2)) * 0.045;
        float sandBlend = clamp(vElev * 0.52 + 0.36 + ripple, 0.0, 0.68);
        vec3 col = mix(uBase, uSand, sandBlend);
        col += uAccent * caust * uCausticStrength;
        float distFade = smoothstep(42.0, 9.0, length(vWorld.xz));
        gl_FragColor = vec4(col * (0.48 + 0.52 * distFade), 1.0);
      }
    `,
  });
}

// Sleek Realistic Articulated 3D Scuba Diver
export function createDiverRig() {
  const root = new THREE.Group();
  root.scale.setScalar(0.78);
  const body = new THREE.Group();
  root.add(body);

  const wetsuit = vMat("#0F172A", 0.34, 0.14);
  const accent = vMat("#F59E0B", 0.28, 0.18);
  const cyanStripe = vMat("#06B6D4", 0.25, 0.22);
  const tankMat = vMat("#FACC15", 0.22, 0.62);
  const steel = vMat("#E2E8F0", 0.2, 0.85);
  const visorMat = new THREE.MeshStandardMaterial({ color: "#38BDF8", roughness: 0.06, metalness: 0.7, emissive: "#0284C7", emissiveIntensity: 0.32 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.68, 10, 16), wetsuit);
  torso.rotation.x = Math.PI / 2;
  torso.castShadow = true;
  body.add(torso);

  const harness = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.33, 0.34, 14), accent);
  harness.rotation.x = Math.PI / 2;
  harness.position.z = 0.12;
  body.add(harness);

  [-0.16, 0.16].forEach((tx) => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.72, 12), tankMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(tx, 0.36, 0.02);
    body.add(tank);
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), steel);
    valve.rotation.x = Math.PI / 2;
    valve.position.set(tx, 0.36, 0.42);
    body.add(valve);
  });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), wetsuit);
  head.position.set(0, 0.08, 0.68);
  body.add(head);

  const maskFrame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.16), accent);
  maskFrame.position.set(0, 0.08, 0.88);
  body.add(maskFrame);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.15, 0.18), visorMat);
  visor.position.set(0, 0.08, 0.89);
  body.add(visor);

  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.18, 10), vMat("#FEF08A", 0.2, 0.5, { emissive: "#FEF08A", emissiveIntensity: 1.1 }));
  lamp.rotation.x = Math.PI / 2;
  lamp.position.set(0, 0.28, 0.88);
  body.add(lamp);

  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(2.1, 7.6, 18, 1, true),
    new THREE.MeshBasicMaterial({ color: "#BAE6FD", transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }),
  );
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 0.15, 4.6);
  body.add(beam);

  [-0.36, 0.36].forEach((ax, idx) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.44, 6, 8), wetsuit);
    arm.rotation.x = Math.PI / 2;
    arm.rotation.z = idx === 0 ? 0.18 : -0.12;
    arm.position.set(ax, -0.04, 0.38);
    body.add(arm);
  });

  const harpoonGun = new THREE.Group();
  harpoonGun.position.set(0.38, -0.06, 0.68);
  harpoonGun.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.86), steel));
  const spear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.48, 6), vMat("#38BDF8", 0.2, 0.85, { emissive: "#0284C7", emissiveIntensity: 0.5 }));
  spear.rotation.x = Math.PI / 2;
  spear.position.z = 0.62;
  harpoonGun.add(spear);
  body.add(harpoonGun);

  const flippers = [];
  [-0.17, 0.17].forEach((lx) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, -0.04, -0.46);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 6, 8), wetsuit);
    thigh.rotation.x = Math.PI / 2;
    thigh.position.z = -0.22;
    legPivot.add(thigh);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.12, 10), cyanStripe);
    stripe.rotation.x = Math.PI / 2;
    stripe.position.z = -0.32;
    legPivot.add(stripe);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.64), cyanStripe);
    fin.position.set(0, 0, -0.68);
    legPivot.add(fin);
    body.add(legPivot);
    flippers.push(legPivot);
  });

  root.userData = { body, flippers, beam, harpoonGun };
  return root;
}

// Sculpted 3D Reef Corals, Table Plates, Tube Sponges, Sea Anemones & Multi-Blade Kelp!
function buildCoralFormation(typeIdx, col, accentCol) {
  const g = new THREE.Group();
  const rockMat = vMat("#334E68", 0.86, 0.05);
  const coralMat = vMat(col, 0.42, 0.06, { emissive: col, emissiveIntensity: 0.14 });
  const tipMat = vMat(accentCol, 0.28, 0.1, { emissive: accentCol, emissiveIntensity: 0.35 });

  // Calcified Reef Rock Outcrop Base
  const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), rockMat);
  baseRock.scale.set(1.45, 0.58, 1.25);
  baseRock.position.y = -3.45;
  g.add(baseRock);

  const kind = typeIdx % 4;
  if (kind === 0) {
    // 1. Multi-Branch 3D Staghorn / Antler Coral
    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2 + 0.2;
      const limb = new THREE.Group();
      limb.position.set(Math.cos(a) * 0.22, -3.15, Math.sin(a) * 0.22);
      limb.rotation.z = Math.cos(a) * 0.48;
      limb.rotation.x = Math.sin(a) * 0.48;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.12, 1.15, 7), coralMat);
      stem.position.y = 0.55;
      limb.add(stem);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), tipMat);
      tip.position.y = 1.14;
      limb.add(tip);
      // Secondary fork branch
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.62, 6), coralMat);
      fork.position.set(0.16, 0.78, 0);
      fork.rotation.z = -0.55;
      limb.add(fork);
      g.add(limb);
    }
  } else if (kind === 1) {
    // 2. Tiered Scalloped Table / Plate Coral
    for (let t = 0; t < 3; t++) {
      const r = 0.95 - t * 0.2;
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.72, 0.14, 14), coralMat);
      plate.position.set((t - 1) * 0.28, -3.05 + t * 0.34, (t % 2) * 0.18);
      g.add(plate);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.045, 6, 16), tipMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.copy(plate.position);
      g.add(rim);
    }
  } else if (kind === 2) {
    // 3. Clustered Caribbean Tube Sponges
    const offsets = [[-0.28, -0.15, 1.35], [0.26, 0.14, 1.05], [0.02, -0.26, 1.62], [-0.15, 0.28, 0.88]];
    for (const [ox, oz, h] of offsets) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.13, h, 10, 1, true), coralMat);
      tube.material.side = THREE.DoubleSide;
      tube.position.set(ox, -3.2 + h * 0.5, oz);
      tube.rotation.z = ox * 0.35;
      g.add(tube);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.04, 6, 12), tipMat);
      lip.rotation.x = Math.PI / 2;
      lip.position.set(ox - ox * 0.15, -3.2 + h, oz);
      g.add(lip);
    }
  } else {
    // 4. Bioluminescent Sea Anemone Crown
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), coralMat);
    bulb.scale.set(1.2, 0.75, 1.2);
    bulb.position.y = -3.08;
    g.add(bulb);
    for (let k = 0; k < 10; k++) {
      const ka = (k / 10) * Math.PI * 2;
      const tent = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.52, 5, 8), tipMat);
      tent.position.set(Math.cos(ka) * 0.34, -2.72, Math.sin(ka) * 0.34);
      tent.rotation.z = -Math.cos(ka) * 0.42;
      tent.rotation.x = Math.sin(ka) * 0.42;
      g.add(tent);
    }
  }
  return g;
}

// Curved Multi-Blade Sea Kelp Stalk (replaces plain cylinder stick!)
function buildSeaKelp(height = 3.8) {
  const stalk = new THREE.Group();
  const stemMat = vMat("#0D9488", 0.52, 0.05);
  const leafMat = vMat("#10B981", 0.44, 0.08, { emissive: "#047857", emissiveIntensity: 0.18 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, height, 7), stemMat);
  stem.position.y = height * 0.5;
  stalk.add(stem);
  const leaves = Math.floor(height * 1.4);
  for (let l = 0; l < leaves; l++) {
    const side = l % 2 === 0 ? 1 : -1;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), leafMat);
    leaf.scale.set(1.8, 0.32, 0.55);
    leaf.position.set(side * 0.24, 0.55 + (l / leaves) * (height - 0.6), 0);
    leaf.rotation.z = side * 0.38;
    stalk.add(leaf);
  }
  return stalk;
}

// 3D Submersible Diving Bell / Extraction Cage (replaces giant screen-cutting yellow pole!)
function buildSubmersibleBell() {
  const bell = new THREE.Group();
  const yellowSteel = vMat("#FACC15", 0.28, 0.55, { emissive: "#CA8A04", emissiveIntensity: 0.18 });
  const darkSteel = vMat("#334155", 0.35, 0.8);
  const beaconMat = new THREE.MeshBasicMaterial({ color: "#4ADE80" });

  // Floor Deck Platform Ring
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.12, 10, 24), yellowSteel);
  baseRing.rotation.x = Math.PI / 2;
  bell.add(baseRing);
  const grate = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.08, 18), darkSteel);
  bell.add(grate);

  // 4 Safety Cage Struts + Domed Submersible Canopy
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.9, 8), yellowSteel);
    bar.position.set(Math.cos(a) * 0.98, 0.95, Math.sin(a) * 0.98);
    bell.add(bar);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.08, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), yellowSteel);
  dome.position.y = 1.82;
  bell.add(dome);

  // Flashing Green Extraction Beacon + Thin Steel Winch Cable (subtle, never blocks view!)
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), beaconMat);
  beacon.position.y = 2.98;
  bell.add(beacon);

  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 10, 6), darkSteel);
  cable.position.y = 7.9;
  bell.add(cable);

  return bell;
}

// Scenic Underwater Environment
export function buildUnderwaterZone(zoneDef) {
  const root = new THREE.Group();
  const anim = { kelps: [], rays: [], vents: [], seabedShader: null, school: null, bell: null };

  const seabedShader = createCausticSeabedMaterial(zoneDef.floorCol, zoneDef.sandCol, zoneDef.ambient, zoneDef.num);
  anim.seabedShader = seabedShader;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(88, 88, 56, 56), seabedShader);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3.8;
  root.add(floor);

  // Volumetric Sunlit God-Rays
  const rayMat = new THREE.MeshBasicMaterial({
    color: zoneDef.ambient,
    transparent: true,
    opacity: zoneDef.num === 1 ? 0.095 : 0.055,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (let i = 0; i < 6; i++) {
    const ray = new THREE.Mesh(new THREE.ConeGeometry(2.8, 16, 12, 1, true), rayMat);
    ray.position.set(-14 + i * 5.6, 3.8, -10 + (i % 3) * 6.5);
    ray.rotation.z = 0.2;
    root.add(ray);
    anim.rays.push(ray);
  }

  // 3D Submersible Diving Bell & Glowing Extraction Landing Pad at (0, 8.5)!
  const bell = buildSubmersibleBell();
  bell.position.set(0, -2.9, 8.5);
  root.add(bell);
  anim.bell = bell;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.55, 2.05, 36),
    new THREE.MeshBasicMaterial({ color: "#4ADE80", transparent: true, opacity: 0.82, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, -3.52, 8.5);
  root.add(ring);

  // Oxygen Bubble Vent Fissures
  const ventCoords = [[-11, 2], [11, -2], [0, -11]];
  for (const [vx, vz] of ventCoords) {
    const vg = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.3, 1.05, 10), vMat("#1E293B", 0.85));
    rock.position.y = -3.35; vg.add(rock);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.52, 14), new THREE.MeshBasicMaterial({ color: "#38BDF8" }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = -2.81; vg.add(glow);
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.24, 5.8, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: "#7DD3FC", transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }),
    );
    col.position.y = 0.1; vg.add(col);
    vg.position.set(vx, 0, vz);
    root.add(vg);
    anim.vents.push({ x: vx, z: vz, col });
  }

  // Rich Coral Reef Palette per Zone
  const coralCols = zoneDef.num === 1
    ? [["#FB7185", "#FDA4AF"], ["#F97316", "#FDE047"], ["#38BDF8", "#A5F3FC"], ["#C084FC", "#F0ABFC"], ["#F43F5E", "#FEF08A"]]
    : zoneDef.num === 2
      ? [["#38BDF8", "#BAE6FD"], ["#F59E0B", "#FEF08A"], ["#64748B", "#94A3B8"], ["#14B8A6", "#99F6E4"]]
      : zoneDef.num === 3
        ? [["#C084FC", "#E9D5FF"], ["#2DD4BF", "#99F6E4"], ["#F472B6", "#FBCFE8"]]
        : [["#F97316", "#FEF08A"], ["#EF4444", "#FCA5A5"], ["#FB923C", "#FDE047"]];

  for (let i = 0; i < 42; i++) {
    const a = i * 2.39996;
    const rad = 4.0 + (i / 42) * 20.5;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad - 1.5;
    if (Math.hypot(x, z - 8.5) < 3.6) continue;

    const [cMain, cTip] = coralCols[i % coralCols.length];
    let g;
    if (zoneDef.num === 2 && i % 4 === 0) {
      g = new THREE.Group();
      const timber = vMat("#5C3A21", 0.86);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.8, 0.36), timber);
      rib.position.y = -1.6; rib.rotation.z = x < 0 ? -0.34 : 0.34; g.add(rib);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.25, 0.65), timber);
      plank.position.set(0, -3.2, 0); plank.rotation.y = a; g.add(plank);
    } else if (zoneDef.num >= 3 && i % 3 === 0) {
      g = new THREE.Group();
      for (let q = 0; q < 3; q++) {
        const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.58 - q * 0.1, 0), vMat(cMain, 0.16, 0.25, { emissive: cMain, emissiveIntensity: 0.55 }));
        crys.scale.set(0.65, 2.4 - q * 0.4, 0.65);
        crys.position.set((q - 1) * 0.38, -2.3 - q * 0.2, (q % 2) * 0.2);
        crys.rotation.z = (q - 1) * 0.24;
        g.add(crys);
      }
    } else {
      g = buildCoralFormation(i, cMain, cTip);
    }

    if (i % 2 === 0) {
      const kelp = buildSeaKelp(3.2 + (i % 3) * 0.85);
      kelp.position.set(0.68, -3.55, 0.28);
      g.add(kelp);
      anim.kelps.push({ mesh: kelp, phase: i * 0.85 });
    }

    g.position.set(x, 0, z);
    g.rotation.y = (i * 1.7) % (Math.PI * 2);
    root.add(g);
  }

  // Ambient 1-Draw-Call School of 28 Tropical Anthias / Damselfish!
  const fishGeo = new THREE.OctahedronGeometry(0.16, 1);
  fishGeo.scale(0.55, 0.85, 1.9);
  const fishMat = vMat(zoneDef.num >= 3 ? "#67E8F9" : "#FBBF24", 0.22, 0.35, { emissive: zoneDef.num >= 3 ? "#0284C7" : "#F59E0B", emissiveIntensity: 0.28 });
  const school = new THREE.InstancedMesh(fishGeo, fishMat, 28);
  root.add(school);
  anim.school = { mesh: school, dummy: new THREE.Object3D(), count: 28 };

  return { root, anim };
}

// Detailed Marine Species & Sculpted Relics!
export function createLootMesh(def) {
  const g = new THREE.Group();
  const mat = vMat(def.color, 0.2, def.kind === "crown" || def.kind === "chest" || def.kind === "compass" ? 0.72 : 0.14, {
    emissive: def.color,
    emissiveIntensity: def.uvOnly ? 0.8 : 0.22,
  });

  if (def.kind === "clown" || def.kind === "tuna" || def.kind === "fish") {
    const isClown = def.kind === "clown";
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), mat);
    body.scale.set(0.58, 0.88, 1.62);
    g.add(body);
    if (isClown) {
      // Iconic Clownfish White Bands!
      const whiteMat = vMat("#FFFFFF", 0.3, 0.05);
      [-0.25, 0.08, 0.38].forEach((bz, idx) => {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.36 - idx * 0.03, 0.36 - idx * 0.03, 0.13, 12), whiteMat);
        band.rotation.x = Math.PI / 2;
        band.scale.set(0.68, 1, 0.92);
        band.position.z = bz;
        g.add(band);
      });
    } else {
      // Silver-Belly Tuna Countershading + Yellow Dorsal Finlets
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), vMat("#E0F2FE", 0.2, 0.55));
      belly.scale.set(0.52, 0.65, 1.48);
      belly.position.y = -0.1;
      g.add(belly);
    }
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 4), isClown ? mat : vMat("#FACC15", 0.3));
    dorsal.position.set(0, 0.38, -0.05); dorsal.rotation.x = -0.38; g.add(dorsal);
    [-0.24, 0.24].forEach((px) => {
      const pec = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.2), mat);
      pec.position.set(px, -0.05, 0.18); pec.rotation.z = px < 0 ? 0.35 : -0.35; g.add(pec);
    });
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.55, 4), mat);
    tail.rotation.x = Math.PI / 2; tail.scale.set(0.35, 1, 1.15); tail.position.z = -0.82;
    g.add(tail);
    [-0.19, 0.19].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshBasicMaterial({ color: "#FFFFFF" }));
      eye.position.set(ex, 0.1, 0.44); g.add(eye);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), new THREE.MeshBasicMaterial({ color: "#0F172A" }));
      pup.position.set(ex * 1.08, 0.1, 0.49); g.add(pup);
    });
    g.userData.tail = tail;
  } else if (def.kind === "manta") {
    // Graceful Winged Manta Ray!
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), mat);
    core.scale.set(1.1, 0.32, 1.45);
    g.add(core);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), vMat("#F8FAFC", 0.35));
    belly.scale.set(1.0, 0.22, 1.3); belly.position.y = -0.06; g.add(belly);
    const wingGeo = new THREE.ConeGeometry(0.65, 1.15, 4);
    const wingL = new THREE.Mesh(wingGeo, mat);
    wingL.rotation.z = Math.PI / 2; wingL.scale.set(0.22, 1, 0.9); wingL.position.set(-0.62, 0, 0.05);
    const wingR = new THREE.Mesh(wingGeo, mat);
    wingR.rotation.z = -Math.PI / 2; wingR.scale.set(0.22, 1, 0.9); wingR.position.set(0.62, 0, 0.05);
    g.add(wingL, wingR);
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.01, 1.1, 6), mat);
    whip.rotation.x = Math.PI / 2; whip.position.z = -1.05; g.add(whip);
    g.userData.wings = [wingL, wingR];
  } else if (def.kind === "pearl") {
    // Open Giant Fluted Clam cradling a Luminous Pearl!
    const shellMat = vMat("#F472B6", 0.45, 0.12);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.34, 0.22, 12), shellMat);
    lower.position.y = -0.18; g.add(lower);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.34, 0.18, 12), shellMat);
    upper.position.set(0, 0.14, -0.28); upper.rotation.x = -0.82; g.add(upper);
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), vMat("#FFFFFF", 0.08, 0.35, { emissive: "#E0F2FE", emissiveIntensity: 0.55 }));
    pearl.position.y = 0.05; g.add(pearl);
  } else if (def.kind === "amphora") {
    // Sculpted Terracotta Amphora Vase with Handles!
    const clay = vMat("#C2410C", 0.52, 0.08, { emissive: "#9A3412", emissiveIntensity: 0.2 });
    const gold = vMat("#FACC15", 0.25, 0.7);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), clay);
    belly.scale.set(1, 1.32, 1); g.add(belly);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.36, 12), clay);
    neck.position.y = 0.48; g.add(neck);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 14), gold);
    lip.rotation.x = Math.PI / 2; lip.position.y = 0.65; g.add(lip);
    [-0.28, 0.28].forEach((hx) => {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 12, Math.PI), gold);
      h.position.set(hx, 0.34, 0); h.rotation.z = hx < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(h);
    });
  } else if (def.kind === "compass") {
    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 16), mat);
    g.add(casing);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.18, 16), vMat("#0F172A", 0.2));
    g.add(dial);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.52), new THREE.MeshBasicMaterial({ color: "#38BDF8" }));
    g.add(needle);
  } else if (def.kind === "chest") {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.68), vMat("#78350F", 0.58));
    g.add(box);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 10, 1, false, 0, Math.PI), vMat("#92400E", 0.52));
    lid.rotation.z = Math.PI / 2; lid.position.y = 0.32; g.add(lid);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.14, 0.72), mat);
    band.position.y = 0.18; g.add(band);
  } else if (def.kind === "crown") {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.13, 10, 18), mat);
    ring.rotation.x = Math.PI / 2; g.add(ring);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 5), mat);
      tip.position.set(Math.cos(a) * 0.42, 0.25, Math.sin(a) * 0.42); g.add(tip);
    }
  } else {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), mat);
    gem.scale.set(0.8, 1.35, 0.8);
    g.add(gem);
  }

  const isSwimming = def.kind === "clown" || def.kind === "tuna" || def.kind === "manta" || def.kind === "fish";
  if (!isSwimming) {
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.78, 24),
      new THREE.MeshBasicMaterial({ color: def.uvOnly ? "#C084FC" : "#FEF08A", transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
    );
    halo.rotation.x = -Math.PI / 2; halo.position.y = -0.48;
    g.add(halo);
  }
  return g;
}

export function createHazardMesh(kind) {
  const g = new THREE.Group();
  if (kind === "jelly") {
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshStandardMaterial({ color: "#F472B6", roughness: 0.14, transparent: true, opacity: 0.86, emissive: "#EC4899", emissiveIntensity: 0.62 }),
    );
    g.add(bell);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshBasicMaterial({ color: "#FDF2F8" }));
    core.position.y = 0.18; g.add(core);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.012, 1.35, 6), new THREE.MeshBasicMaterial({ color: "#FBCFE8" }));
      t.position.set(Math.cos(a) * 0.36, -0.68, Math.sin(a) * 0.36); g.add(t);
    }
  } else if (kind === "shark" || kind === "angler") {
    const isAng = kind === "angler";
    const mat = vMat(isAng ? "#4C1D95" : "#475569", 0.3, 0.2);
    const belly = vMat("#E2E8F0", 0.42);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.44, 1.45, 8, 14), mat);
    body.rotation.x = Math.PI / 2; g.add(body);
    const under = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 1.15, 6, 10), belly);
    under.rotation.x = Math.PI / 2; under.position.y = -0.14; g.add(under);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.78, 4), mat);
    fin.position.set(0, 0.58, -0.05); fin.rotation.x = -0.35; g.add(fin);
    [-0.54, 0.54].forEach((px) => {
      const pec = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.34), mat);
      pec.position.set(px, -0.1, 0.25); pec.rotation.z = px < 0 ? 0.3 : -0.3; g.add(pec);
    });
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.78, 4), mat);
    tail.rotation.x = Math.PI / 2; tail.scale.set(0.35, 1, 1.2); tail.position.z = -1.2; g.add(tail);
    if (isAng) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.65, 6), mat);
      stalk.position.set(0, 0.48, 0.72); stalk.rotation.x = 0.65; g.add(stalk);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), new THREE.MeshBasicMaterial({ color: "#67E8F9" }));
      bulb.position.set(0, 0.64, 1.02); g.add(bulb);
    }
    g.userData.tail = tail;
  } else {
    // BOSS: Giant Abyssal Kraken!
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.65, 20, 16),
      vMat("#991B1B", 0.26, 0.16, { emissive: "#7F1D1D", emissiveIntensity: 0.45 }),
    );
    dome.scale.set(1.0, 1.28, 1.0); g.add(dome);
    [-0.65, 0.65].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), new THREE.MeshBasicMaterial({ color: "#FEF08A" }));
      eye.position.set(ex, 0.15, 1.35); g.add(eye);
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.1), new THREE.MeshBasicMaterial({ color: "#0F172A" }));
      slit.position.set(ex, 0.15, 1.65); g.add(slit);
    });
    const tents = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.06, 3.4, 8), vMat("#B91C1C", 0.38));
      tent.position.set(Math.cos(a) * 1.45, -1.65, Math.sin(a) * 1.45);
      tent.rotation.z = Math.cos(a) * 0.45;
      g.add(tent); tents.push(tent);
    }
    g.userData.tents = tents;
  }
  return g;
}
