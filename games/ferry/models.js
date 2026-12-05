import * as THREE from "/vendor/three.module.min.js";

function vMat(c, r = 0.44, m = 0.08, extra = {}) {
  return new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });
}

function makeTeakWoodTexture() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#8B4C24"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 64; i++) {
    g.fillStyle = i % 2 === 0 ? "rgba(42,18,6,0.18)" : "rgba(255,214,158,0.10)";
    g.fillRect(0, i * 4, 256, 2);
  }
  // Deck plank seams
  g.strokeStyle = "rgba(30,12,4,0.35)";
  g.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeGalleyTileTexture() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  const sz = 64;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      g.fillStyle = (x + y) % 2 === 0 ? "#F3E5AB" : "#C86D44";
      g.fillRect(x * sz, y * sz, sz, sz);
      g.strokeStyle = "rgba(48,24,12,0.28)";
      g.lineWidth = 3;
      g.strokeRect(x * sz + 1.5, y * sz + 1.5, sz - 3, sz - 3);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(8, 6);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeNorenTexture(label) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#991B1B"; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = "#FEF08A"; g.lineWidth = 6;
  g.strokeRect(8, 8, 240, 112);
  g.fillStyle = "#FEF3C7";
  g.font = "900 34px 'Trebuchet MS', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(label, 128, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Helper for expressive 3D face details (eyes with white catchlight, brows, nose, ears, blush!)
function attachCharacterFace(headGroup, skinHex, browHex = "#3B2314") {
  const skinMat = vMat(skinHex, 0.44);
  const browMat = vMat(browHex, 0.6);
  const scleraMat = new THREE.MeshBasicMaterial({ color: "#FFFFFF" });
  const pupilMat = new THREE.MeshBasicMaterial({ color: "#0F172A" });
  const blushMat = new THREE.MeshBasicMaterial({ color: "#FB7185", transparent: true, opacity: 0.38 });

  // Ears
  [-0.38, 0.38].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat);
    ear.position.set(ex, 0, 0.02);
    headGroup.add(ear);
  });
  // Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), skinMat);
  nose.position.set(0, -0.02, 0.39);
  headGroup.add(nose);

  // Expressive Eyes + Catchlights + Brows + Warm Blush
  [-0.14, 0.14].forEach((ex, idx) => {
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), scleraMat);
    eyeW.scale.set(0.95, 1.15, 0.55);
    eyeW.position.set(ex, 0.05, 0.35);
    headGroup.add(eyeW);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), pupilMat);
    pupil.scale.set(1, 1.15, 0.6);
    pupil.position.set(ex, 0.05, 0.38);
    headGroup.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), scleraMat);
    glint.position.set(ex + 0.02, 0.075, 0.405);
    headGroup.add(glint);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.04), browMat);
    brow.position.set(ex, 0.15, 0.36);
    brow.rotation.z = idx === 0 ? 0.08 : -0.08;
    headGroup.add(brow);

    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.065, 10), blushMat);
    blush.position.set(ex * 1.45, -0.05, 0.355);
    blush.rotation.y = ex < 0 ? -0.32 : 0.32;
    headGroup.add(blush);
  });
}

// Red Cushioned Diner Stool + Porcelain Place Setting at each seat
function buildDinerStoolAndSetting() {
  const g = new THREE.Group();
  const chrome = vMat("#E2E8F0", 0.18, 0.88);
  const cushion = vMat("#DC2626", 0.38, 0.08);
  const porcelain = vMat("#F8FAFC", 0.2, 0.1);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.08, 16), chrome);
  base.position.set(0, -1.14, -2.6); g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 12), chrome);
  pole.position.set(0, -0.76, -2.6); g.add(pole);
  const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 16), chrome);
  footRing.rotation.x = Math.PI / 2; footRing.position.set(0, -0.82, -2.6); g.add(footRing);
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.46, 0.18, 18), cushion);
  seat.position.set(0, -0.36, -2.6); g.add(seat);
  const seatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.03, 8, 18), chrome);
  seatTrim.rotation.x = Math.PI / 2; seatTrim.position.set(0, -0.36, -2.6); g.add(seatTrim);

  // Bamboo Placemat + Tea Cup + Chopsticks on Counter
  const mat = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.02, 0.56), vMat("#D97706", 0.75));
  mat.position.set(0, 0.42, -1.45); g.add(mat);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.18, 12), vMat("#0D9488", 0.3));
  cup.position.set(0.32, 0.51, -1.42); g.add(cup);
  const chop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.04), vMat("#78350F", 0.6));
  chop.position.set(-0.06, 0.44, -1.24); g.add(chop);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.06, 16), porcelain);
  plate.position.set(-0.06, 0.45, -1.48); g.add(plate);
  return g;
}

// Lifebuoy Ring for Ferry Railing
function buildLifebuoy() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.15, 10, 20), vMat("#EF4444", 0.38));
  g.add(ring);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.34), vMat("#FFFFFF", 0.4));
    band.position.set(Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0);
    band.rotation.z = a;
    g.add(band);
  }
  return g;
}

export function buildFerryCabin() {
  const root = new THREE.Group();
  const anim = { lanterns: [], seaShader: null, island: null, beaconRot: null };

  // Custom GLSL Moonlight Ocean Wave Shader outside the panoramic ferry deck!
  const seaShader = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.z += sin(pos.x * 0.6 + uTime * 2.1) * 0.28 + cos(pos.y * 0.9 - uTime * 1.6) * 0.18;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      uniform float uTime;
      void main() {
        float w = sin(vWorld.x * 1.4 + uTime * 2.4) * cos(vWorld.z * 1.8 - uTime * 1.9);
        vec3 deep = vec3(0.03, 0.11, 0.26);
        vec3 crest = vec3(0.12, 0.38, 0.62);
        vec3 col = mix(deep, crest, smoothstep(-0.4, 0.8, w));
        float moonDist = abs(vWorld.x + 5.2);
        float moonGlint = smoothstep(5.8, 0.0, moonDist) * smoothstep(0.42, 0.92, sin(vWorld.z * 4.5 - uTime * 3.5 + w * 2.0));
        col += vec3(0.99, 0.90, 0.56) * moonGlint * 0.82;
        float horizonFade = smoothstep(13.0, 28.0, -vWorld.z);
        col = mix(col, vec3(0.05, 0.12, 0.25), horizonFade * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  anim.seaShader = seaShader;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(62, 30, 48, 24), seaShader);
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, -1.65, -16); root.add(sea);

  // Starry Night Sky Stars + Glowing Full Moon
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.55, 20, 16), new THREE.MeshBasicMaterial({ color: "#FEF3C7" }));
  moon.position.set(-5.2, 6.6, -20); root.add(moon);
  const moonHalo = new THREE.Mesh(new THREE.CircleGeometry(3.4, 24), new THREE.MeshBasicMaterial({ color: "#FDE68A", transparent: true, opacity: 0.2 }));
  moonHalo.position.set(-5.2, 6.6, -20.2); root.add(moonHalo);

  // Drifting Distant Island with Rotating Lighthouse Beam!
  const isl = new THREE.Group();
  isl.add(new THREE.Mesh(new THREE.ConeGeometry(3.0, 2.0, 14), vMat("#1E3A5F", 0.88)));
  const lh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.95, 12), vMat("#F8FAFC", 0.42));
  lh.position.y = 1.5; isl.add(lh);
  const redBand = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.45, 12), vMat("#EF4444", 0.42));
  redBand.position.y = 1.5; isl.add(redBand);
  const beaconRot = new THREE.Group(); beaconRot.position.y = 2.5;
  beaconRot.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: "#FEF08A" })));
  const beamCone = new THREE.Mesh(new THREE.ConeGeometry(1.0, 6.0, 12, 1, true), new THREE.MeshBasicMaterial({ color: "#FEF08A", transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
  beamCone.rotation.z = Math.PI / 2; beamCone.position.x = 3.0; beaconRot.add(beamCone);
  isl.add(beaconRot);
  isl.position.set(7.8, -0.55, -15.5);
  root.add(isl);
  anim.island = isl;
  anim.beaconRot = beaconRot;

  // Materials: Checkered Galley Tile Floor + Polished Teak Foredeck + White Ferry Railings!
  const teakTex = makeTeakWoodTexture();
  const tileTex = makeGalleyTileTexture();
  const woodDark = vMat("#432210", 0.58);
  const woodPolished = new THREE.MeshStandardMaterial({ map: teakTex, bumpMap: teakTex, bumpScale: 0.04, roughness: 0.3, metalness: 0.08 });
  const tileFloorMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.34, metalness: 0.06 });
  const whiteHull = vMat("#F8FAFC", 0.35, 0.12);
  const brass = vMat("#FACC15", 0.22, 0.82);
  const copper = vMat("#C25E1A", 0.24, 0.78);

  // Warm Checkered Terracotta/Cream Interior Floor (extends all the way under foreground!)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 20), tileFloorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -1.18, 3.2);
  floor.receiveShadow = true;
  root.add(floor);

  // Exterior Teak Ferry Foredeck + White Ship Railings + Lifebuoys!
  const foredeck = new THREE.Mesh(new THREE.BoxGeometry(20, 0.32, 3.8), woodPolished);
  foredeck.position.set(0, -1.3, -7.2);
  root.add(foredeck);
  const hullLip = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.55, 0.35), whiteHull);
  hullLip.position.set(0, -1.12, -9.05);
  root.add(hullLip);
  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 20, 10), whiteHull);
  topRail.rotation.z = Math.PI / 2; topRail.position.set(0, -0.1, -8.95);
  root.add(topRail);
  const midRail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 20, 8), whiteHull);
  midRail.rotation.z = Math.PI / 2; midRail.position.set(0, -0.55, -8.95);
  root.add(midRail);
  for (let rx = -9; rx <= 9; rx += 2.25) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8), whiteHull);
    post.position.set(rx, -0.6, -8.95);
    root.add(post);
  }
  [-4.5, 4.5].forEach((bx) => {
    const buoy = buildLifebuoy();
    buoy.position.set(bx, -0.42, -8.82);
    root.add(buoy);
  });

  // Open Panoramic Cabin Frame + Japanese/Nusantara Red Noren Curtains!
  const backLowWall = new THREE.Mesh(new THREE.BoxGeometry(19, 1.15, 0.38), woodDark);
  backLowWall.position.set(0, -0.62, -5.3); root.add(backLowWall);
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.72, 0.65), woodDark);
  topBeam.position.set(0, 4.75, -4.6); root.add(topBeam);
  [-8.2, -3.2, 3.2, 8.2].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 6.0, 0.45), woodDark);
    pillar.position.set(px, 1.8, -5.1); root.add(pillar);
  });

  // 3 Warm Red Noren Menu Curtains hanging along the top beam!
  const norenLabels = ["🍜 MIE KUAH", "🍛 KARI LAUT", "🔥 LAKSA VIP"];
  [-5.4, 0, 5.4].forEach((nx, i) => {
    const noren = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1.05),
      new THREE.MeshStandardMaterial({ map: makeNorenTexture(norenLabels[i]), roughness: 0.65, emissive: "#7F1D1D", emissiveIntensity: 0.22 }),
    );
    noren.position.set(nx, 3.92, -4.25);
    root.add(noren);
  });

  // Side Wooden Shelving Units with Stacked Ramen Bowls & Spice Jars!
  [-7.2, 7.2].forEach((sx) => {
    const unit = new THREE.Group();
    unit.position.set(sx, 0.5, -1.2);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.2, 1.6), woodDark);
    unit.add(back);
    [-0.4, 0.45, 1.3].forEach((sy) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 1.72), woodPolished);
      shelf.position.y = sy; unit.add(shelf);
      for (let b = 0; b < 3; b++) {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.11, 0.14, 12), vMat(b % 2 ? "#FEF3C7" : "#38BDF8", 0.25));
        bowl.position.set(sx < 0 ? 0.42 : -0.42, sy + 0.12 + b * 0.08, -0.35 + b * 0.35);
        unit.add(bowl);
      }
    });
    root.add(unit);
  });

  // Glowing Warm Paper Izakaya Lanterns
  [-4.4, 0, 4.4].forEach((lx, i) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 4.55, -1.6);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), woodDark);
    cord.position.y = -0.35; lg.add(cord);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.44, 16, 12),
      new THREE.MeshStandardMaterial({ color: "#FEF08A", emissive: "#F59E0B", emissiveIntensity: 1.05, roughness: 0.32 }),
    );
    orb.scale.set(0.95, 1.26, 0.95); orb.position.y = -0.95; lg.add(orb);
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.08, 12), woodDark);
    capTop.position.y = -0.42; lg.add(capTop);
    const light = new THREE.PointLight("#FDBA74", 2.8, 15);
    light.position.y = -1.05; lg.add(light);
    root.add(lg);
    anim.lanterns.push({ mesh: lg, phase: i * 1.4 });
  });

  // Polished Teak Serving Counter + 4 Red Diner Barstools & Tableware!
  const counter = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.5, 1.9), woodDark);
  counter.position.set(0, -0.45, -1.35); counter.castShadow = true; root.add(counter);
  const counterFrontPanel = new THREE.Mesh(new THREE.BoxGeometry(12.8, 1.15, 1.96), vMat("#7C3F1D", 0.55));
  counterFrontPanel.position.set(0, -0.48, -1.35); root.add(counterFrontPanel);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.2, 2.2), woodPolished);
  counterTop.position.set(0, 0.34, -1.35); root.add(counterTop);

  [-4.2, -1.4, 1.4, 4.2].forEach((seatX) => {
    const st = buildDinerStoolAndSetting();
    st.position.x = seatX;
    root.add(st);
  });

  // Bamboo Steamers & Condiment Caddy on Serving Counter
  [-5.8, 5.8].forEach((bx) => {
    for (let s = 0; s < 3; s++) {
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.18, 14), vMat("#D9A05B", 0.68));
      basket.position.set(bx, 0.52 + s * 0.19, -1.1); root.add(basket);
    }
  });

  // Foreground Kitchen Prep Counter + Cutting Board + Rice Pot + 2 Cast-Iron Woks!
  const stoveCounter = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.25, 2.3), woodDark);
  stoveCounter.position.set(0, -0.58, 2.55); stoveCounter.castShadow = true; root.add(stoveCounter);
  const stoveTop = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.14, 2.45), vMat("#CBD5E1", 0.28, 0.68));
  stoveTop.position.set(0, 0.08, 2.55); root.add(stoveTop);

  // Center Cutting Board with Fresh Veggies & Knife!
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.92), vMat("#E5C08D", 0.6));
  board.position.set(0, 0.19, 2.55); root.add(board);
  [[-0.3, 0.1, "#22C55E"], [-0.1, -0.12, "#FB923C"], [0.18, 0.08, "#EF4444"]].forEach(([vx, vz, vc]) => {
    const item = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10), vMat(vc, 0.4));
    item.position.set(vx, 0.26, 2.55 + vz); root.add(item);
  });
  // Left Brass Stockpot & Right Porcelain Bowl Stack on Stove Counter
  const stockPot = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.44, 0.62, 16), brass);
  stockPot.position.set(-5.3, 0.45, 2.5); root.add(stockPot);
  for (let b = 0; b < 4; b++) {
    const bw = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.18, 0.14, 14), whiteHull);
    bw.position.set(5.3, 0.22 + b * 0.11, 2.5); root.add(bw);
  }

  const stoveRefs = [];
  [-2.6, 2.6].forEach((sx) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 0.15, 2.5);
    const hob = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 1.0, 0.14, 18), vMat("#0F172A", 0.35, 0.78));
    sg.add(hob);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.54, 0.62, 20), copper);
    pot.position.y = 0.46; sg.add(pot);
    [-0.9, 0.9].forEach((hx) => {
      const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.038, 6, 12), brass);
      hdl.position.set(hx, 0.68, 0); sg.add(hdl);
    });
    const soup = new THREE.Group();
    const broth = new THREE.Mesh(new THREE.CircleGeometry(0.76, 18), new THREE.MeshStandardMaterial({ color: "#F59E0B", emissive: "#D97706", emissiveIntensity: 0.45, roughness: 0.18 }));
    broth.rotation.x = -Math.PI / 2; soup.add(broth);
    [[-0.24, 0.16, "#4ADE80"], [0.24, -0.14, "#FEF08A"], [0.04, -0.26, "#FB923C"], [-0.12, -0.18, "#F8FAFC"]].forEach(([gx, gz, gc]) => {
      const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), vMat(gc, 0.38));
      chunk.position.set(gx, 0.05, gz); soup.add(chunk);
    });
    soup.position.y = 0.73; soup.visible = false;
    soup.material = broth.material;
    sg.add(soup);

    const flame = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.095, 8, 18), new THREE.MeshBasicMaterial({ color: "#38BDF8" }));
    flame.rotation.x = Math.PI / 2; flame.position.y = 0.14; flame.visible = false; sg.add(flame);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.048, 8, 20), brass);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.77; sg.add(rim);
    root.add(sg);
    stoveRefs.push({ group: sg, pot, soup, flame });
  });

  // Sculpted Expressive 3D Master Chef!
  const chef = new THREE.Group();
  const coatMat = vMat("#FFFFFF", 0.46);
  const skinMat = vMat("#F6C89F", 0.44);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.92, 16), coatMat);
  torso.position.y = 0.62; chef.add(torso);
  const neckerchief = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.08, 8, 16), vMat("#DC2626", 0.42));
  neckerchief.rotation.x = Math.PI / 2; neckerchief.position.y = 1.08; chef.add(neckerchief);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.68, 0.18), vMat("#B91C1C", 0.48));
  apron.position.set(0, 0.54, 0.36); chef.add(apron);

  const headGrp = new THREE.Group();
  headGrp.position.y = 1.46;
  headGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.41, 18, 16), skinMat));
  attachCharacterFace(headGrp, "#F6C89F", "#3B2314");
  const stache = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.065, 0.09), vMat("#3B2314", 0.58));
  stache.position.set(0, -0.1, 0.39); headGrp.add(stache);
  // Chef Toque Hat with Red Ribbon
  const toqueBand = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.37, 0.12, 16), vMat("#DC2626", 0.45));
  toqueBand.position.y = 0.34; headGrp.add(toqueBand);
  const toqueBase = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.38, 0.34, 16), coatMat);
  toqueBase.position.y = 0.52; headGrp.add(toqueBase);
  const toqueTop = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 12), coatMat);
  toqueTop.scale.set(1.08, 0.72, 1.08); toqueTop.position.y = 0.78; headGrp.add(toqueTop);
  chef.add(headGrp);

  const rightArm = new THREE.Group();
  rightArm.position.set(-0.48, 0.96, 0.08);
  const rLimb = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 6, 8), coatMat);
  rLimb.rotation.x = Math.PI / 2.5; rLimb.position.set(0, -0.12, 0.22); rightArm.add(rLimb);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), skinMat);
  rHand.position.set(0, -0.22, 0.42); rightArm.add(rHand);
  const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.78, 6), vMat("#92400E", 0.6));
  ladle.rotation.x = Math.PI / 2.2; ladle.position.set(0, -0.25, 0.62); rightArm.add(ladle);
  chef.add(rightArm);

  const leftArm = new THREE.Group();
  leftArm.position.set(0.48, 0.94, 0.1);
  const lLimb = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.38, 6, 8), coatMat);
  lLimb.rotation.z = -0.35; lLimb.rotation.x = 0.45; lLimb.position.set(0.06, -0.14, 0.14); leftArm.add(lLimb);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), skinMat);
  lHand.position.set(0.14, -0.28, 0.28); leftArm.add(lHand);
  chef.add(leftArm);

  chef.position.set(0, -0.34, 0.75);
  chef.userData = { rightArm };
  root.add(chef);

  return { root, anim, stoveRefs, chef };
}

// Detailed Stylized 3D Ferry Passengers (Hair, Face, Coat Lapels, Collar, Hands!)
export function createPassengerMesh(pDef) {
  const g = new THREE.Group();
  const coatMat = pDef.vip
    ? vMat(pDef.coat, 0.24, 0.18, { emissive: pDef.coat, emissiveIntensity: 0.22 })
    : vMat(pDef.coat, 0.46);
  const skinMat = vMat(pDef.skin, 0.44);
  const hatMat = vMat(pDef.hat, 0.42);
  const shirtMat = vMat("#F8FAFC", 0.4);

  // Seated Coat Torso + White Shirt Collar + Jacket Lapels
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.88, 16), coatMat);
  torso.position.y = 0.56;
  torso.castShadow = true;
  g.add(torso);

  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.14), shirtMat);
  shirt.position.set(0, 0.72, 0.33);
  g.add(shirt);

  [-0.16, 0.16].forEach((lx) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.16), hatMat);
    lapel.position.set(lx, 0.7, 0.34);
    lapel.rotation.z = lx < 0 ? -0.14 : 0.14;
    g.add(lapel);
  });

  // Arms resting forward toward the counter + Sculpted Hands
  [-0.43, 0.43].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.42, 6, 8), coatMat);
    arm.position.set(ax, 0.64, 0.26);
    arm.rotation.x = 1.05;
    arm.rotation.z = ax < 0 ? -0.15 : 0.15;
    g.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), skinMat);
    hand.position.set(ax * 0.86, 0.52, 0.52);
    g.add(hand);
  });

  // Expressive Head + Hair + Character-Specific Hat!
  const headGrp = new THREE.Group();
  headGrp.position.y = 1.36;
  headGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.39, 18, 16), skinMat));
  attachCharacterFace(headGrp, pDef.skin, "#1E293B");

  // Sculpted Hair Back/Sides
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.405, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), vMat("#1E293B", 0.65));
  hairBack.rotation.x = -0.35;
  hairBack.position.set(0, 0.04, -0.03);
  headGrp.add(hairBack);

  if (pDef.vip) {
    // Stylish VIP Velvet Beret + Golden Star Emblem!
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), hatMat);
    beret.scale.set(1.08, 0.42, 1.05);
    beret.position.set(0.06, 0.34, 0.02);
    beret.rotation.z = -0.16;
    headGrp.add(beret);
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), vMat("#FACC15", 0.2, 0.8, { emissive: "#F59E0B", emissiveIntensity: 0.6 }));
    badge.position.set(0, 0.34, 0.38);
    headGrp.add(badge);
  } else {
    // Classic Maritime Peaked Cap / Fisherman Beanie!
    const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.39, 0.22, 16), hatMat);
    capCrown.position.y = 0.34;
    headGrp.add(capCrown);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.05, 14, 1, false, -Math.PI * 0.45, Math.PI * 0.9), vMat("#0F172A", 0.35));
    visor.position.set(0, 0.25, 0.14);
    headGrp.add(visor);
  }

  g.add(headGrp);
  return g;
}
