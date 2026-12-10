import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

const assetUrl = (rel) => new URL(rel, import.meta.url).href;

export const OFFICE_DESKS = [
  { id: 'izzistack', label: 'Izzistack', sub: 'B2B SaaS ERP', color: 0x2563eb, hex: '#2563eb', x: -3.2, z: -2.2, rotY: 0, avatar: assetUrl('./deskrpg/characters/office/office-ara.glb') },
  { id: 'bittybe', label: 'Bittybe', sub: 'App Sosial 18+', color: 0xe11d48, hex: '#e11d48', x: 0.0, z: -2.2, rotY: 0, avatar: assetUrl('./deskrpg/characters/office/office-yena.glb') },
  { id: 'clipforge', label: 'ClipForge AI', sub: 'Auto-Clipper', color: 0x7c3aed, hex: '#7c3aed', x: 3.2, z: -2.2, rotY: 0, avatar: assetUrl('./deskrpg/characters/office/office-chan.glb') },
  { id: 'media_yt', label: 'Media & YouTube', sub: '8 Akun + 3 Kanal', color: 0x0891b2, hex: '#0891b2', x: -3.2, z: 2.2, rotY: Math.PI, avatar: assetUrl('./deskrpg/characters/office/office-haena.glb') },
  { id: 'freelance', label: 'Konsultasi IT', sub: 'Jasa & 72 SEO', color: 0x059669, hex: '#059669', x: 0.0, z: 2.2, rotY: Math.PI, avatar: assetUrl('./deskrpg/characters/office/office-jiho.glb') },
  { id: 'kiddosia_com', label: 'Kiddosia & Store', sub: 'Persiapan D2C', color: 0xd97706, hex: '#d97706', x: 3.2, z: 2.2, rotY: Math.PI, avatar: assetUrl('./deskrpg/characters/office/office-tae.glb') },
];

export function mountBusinessEcosystem3D(container, metrikData, opts = {}) {
  if (!container) return null;
  container.innerHTML = '';

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = Boolean(reducedMotion);
  let selectedId = opts.selectedId || 'izzistack';
  const blockersMap = opts.blockersMap || {};
  const onSelectLine = typeof opts.onSelectLine === 'function' ? opts.onSelectLine : () => {};

  let glOk = false;
  try {
    const testCanvas = document.createElement('canvas');
    glOk = Boolean(window.WebGLRenderingContext && (testCanvas.getContext('webgl2') || testCanvas.getContext('webgl')));
  } catch {
    glOk = false;
  }
  if (!glOk) {
    container.innerHTML = '<div class="viz3d-fallback">Mode 2D aktif (WebGL tidak tersedia). Pilih salah satu dari 6 lini bisnis di samping.</div>';
    return null;
  }

  const hud = document.createElement('div');
  hud.className = 'viz3d-hud';
  hud.innerHTML = `
    <div class="viz3d-hud-left">
      <span class="viz3d-chip">Kantor Virtual 3D PT CBA</span>
      <span id="viz3d-focus-label" class="viz3d-focus">Klik meja divisi untuk melihat status &amp; detail</span>
    </div>
    <div class="viz3d-hud-actions">
      <button type="button" class="btn btn-sm viz3d-btn" data-3d-action="toggle">${paused ? 'Putar' : 'Jeda'}</button>
      <button type="button" class="btn btn-sm viz3d-btn" data-3d-action="reset">Reset Kamera</button>
    </div>
  `;
  container.appendChild(hud);

  const stage = document.createElement('div');
  stage.className = 'viz3d-canvas-host';
  container.appendChild(stage);

  const labelsLayer = document.createElement('div');
  labelsLayer.className = 'viz3d-labels';
  container.appendChild(labelsLayer);

  const w = Math.max(300, stage.clientWidth || container.clientWidth || 640);
  const h = Math.max(250, stage.clientHeight || 340);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x26354d);
  scene.fog = new THREE.Fog(0x26354d, 18, 36);

  const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
  camera.position.set(0, 5.4, 7.8);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 4.8;
  controls.maxDistance = 14.0;
  controls.maxPolarAngle = Math.PI * 0.45;
  controls.minPolarAngle = Math.PI * 0.14;
  controls.target.set(0, 0.65, 0);

  // Warm Bright Studio Office Lighting
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  scene.add(new THREE.HemisphereLight(0xffffff, 0x64748b, 1.9));
  const frontFill = new THREE.DirectionalLight(0xe0f2fe, 0.9);
  frontFill.position.set(-5, 6, 8);
  scene.add(frontFill);
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.7);
  sun.position.set(6, 11, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 25;
  sun.shadow.camera.left = -7;
  sun.shadow.camera.right = 7;
  sun.shadow.camera.top = 7;
  sun.shadow.camera.bottom = -7;
  scene.add(sun);

  const roomGroup = new THREE.Group();
  scene.add(roomGroup);

  // Oak Wood Floor + Subtle Walls
  const texLoader = new THREE.TextureLoader();
  const oakTex = texLoader.load(assetUrl('./deskrpg/shared/surfaces/oak-color.webp'), (tx) => {
    tx.wrapS = THREE.RepeatWrapping;
    tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(6, 5);
    tx.colorSpace = THREE.SRGBColorSpace;
  });
  const floorMat = new THREE.MeshStandardMaterial({ map: oakTex, color: 0xf8fafc, roughness: 0.72, metalness: 0.05 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.16, 8.6), floorMat);
  floor.position.y = -0.08;
  floor.receiveShadow = true;
  roomGroup.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.8, 0.18), wallMat);
  backWall.position.set(0, 1.4, -4.3);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  // Glass Accent Strip on Back Wall
  const glassStrip = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 0.08, 0.22),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  glassStrip.position.set(0, 2.2, -4.28);
  roomGroup.add(glassStrip);

  const gltfLoader = new GLTFLoader();
  const mixers = [];
  const clickableObjects = [];
  const deskRings = {};
  const labelEntries = [];
  const staticCache = new Map();
  const pendingQueue = [];
  let activeLoads = 0;

  function pumpQueue() {
    while (activeLoads < 2 && pendingQueue.length > 0) {
      const job = pendingQueue.shift();
      activeLoads += 1;
      gltfLoader.load(
        job.url,
        (gltf) => {
          activeLoads -= 1;
          job.resolve(gltf);
          pumpQueue();
        },
        undefined,
        () => {
          activeLoads -= 1;
          job.resolve(null);
          pumpQueue();
        }
      );
    }
  }

  function loadGltfQueued(url) {
    return new Promise((resolve) => {
      pendingQueue.push({ url, resolve });
      pumpQueue();
    });
  }

  function loadStaticCached(url) {
    if (!staticCache.has(url)) {
      staticCache.set(url, loadGltfQueued(url));
    }
    return staticCache.get(url);
  }

  function enableShadows(obj) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }

  function loadProp(url, x, y, z, scale = 1, rotY = 0) {
    loadStaticCached(url).then((gltf) => {
      if (!gltf) return;
      const model = gltf.scene.clone(true);
      model.position.set(x, y, z);
      model.scale.setScalar(scale);
      model.rotation.y = rotY;
      enableShadows(model);
      roomGroup.add(model);
    });
  }

  // Load Center Executive Lounge & Server Rack
  loadProp(assetUrl('./deskrpg/shared/furniture/woven-rug-v1.glb'), 0, 0.01, 0, 1.1, 0);
  loadProp(assetUrl('./deskrpg/shared/furniture/round-table-v1.glb'), 0, 0, 0, 0.95, 0);
  loadProp(assetUrl('./deskrpg/shared/landscape/ficus-v1.glb'), -5.2, 0, -3.5, 1.15, 0);
  loadProp(assetUrl('./deskrpg/shared/landscape/ficus-v1.glb'), 5.2, 0, -3.5, 1.15, 0.6);
  loadProp(assetUrl('./deskrpg/shared/tech/tech-server-rack-v1.glb'), -5.2, 0, 0.2, 1.0, Math.PI * 0.5);
  loadProp(assetUrl('./deskrpg/shared/furniture/mobile-board-v1.glb'), 5.1, 0, 0.2, 1.0, -Math.PI * 0.5);

  // Build 6 Real Business Unit Workstations + Animated Office Staff
  OFFICE_DESKS.forEach((d, idx) => {
    const deskGroup = new THREE.Group();
    deskGroup.position.set(d.x, 0, d.z);
    deskGroup.rotation.y = d.rotY;
    roomGroup.add(deskGroup);

    // Colored Floor Zone Mat (clickable hit target)
    const matGeo = new THREE.BoxGeometry(2.2, 0.03, 1.9);
    const matMaterial = new THREE.MeshStandardMaterial({
      color: d.color,
      emissive: d.color,
      emissiveIntensity: 0.16,
      roughness: 0.6,
    });
    const zoneMat = new THREE.Mesh(matGeo, matMaterial);
    zoneMat.position.y = 0.015;
    zoneMat.receiveShadow = true;
    zoneMat.userData = { lineId: d.id };
    deskGroup.add(zoneMat);
    clickableObjects.push(zoneMat);

    // Selection Outline Ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.15, 32),
      new THREE.MeshBasicMaterial({ color: d.color, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;
    deskGroup.add(ring);
    deskRings[d.id] = ring;

    // Status Beacon above desk (green if smooth, amber if waiting owner)
    const blockerCnt = Number(blockersMap[d.id] || 0);
    const beaconColor = blockerCnt > 0 ? 0xf59e0b : 0x10b981;
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16),
      new THREE.MeshStandardMaterial({ color: beaconColor, emissive: beaconColor, emissiveIntensity: 0.8 })
    );
    beacon.position.set(0, 1.85, 0);
    deskGroup.add(beacon);

    // Invisible larger click collider so clicking avatar/desk is effortless
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 2.0, 1.8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.y = 1.0;
    hitBox.userData = { lineId: d.id };
    deskGroup.add(hitBox);
    clickableObjects.push(hitBox);

    // Load Real Workstation + Chair (cached/cloned) + Staff GLB (queued)
    loadStaticCached(assetUrl('./deskrpg/shared/furniture/workstation-v1.glb')).then((g) => {
      if (!g) return;
      const m = g.scene.clone(true);
      m.position.set(0, 0, -0.15);
      m.scale.setScalar(0.92);
      enableShadows(m);
      deskGroup.add(m);
    });
    loadStaticCached(assetUrl('./deskrpg/shared/furniture/office-chair-v1.glb')).then((g) => {
      if (!g) return;
      const m = g.scene.clone(true);
      m.position.set(0, 0, 0.48);
      m.scale.setScalar(0.9);
      m.rotation.y = Math.PI;
      enableShadows(m);
      deskGroup.add(m);
    });
    loadGltfQueued(d.avatar).then((g) => {
      if (!g) return;
      const av = g.scene;
      av.position.set(0, 0.02, 0.45);
      av.scale.setScalar(0.95);
      av.rotation.y = Math.PI;
      enableShadows(av);
      deskGroup.add(av);
      if (g.animations && g.animations.length) {
        const mixer = new THREE.AnimationMixer(av);
        const action = mixer.clipAction(g.animations[0]);
        action.play();
        action.time = idx * 0.7;
        mixers.push(mixer);
      }
    });

    // Label Tag
    const anchor = new THREE.Object3D();
    anchor.position.set(d.x, 2.55, d.z);
    roomGroup.add(anchor);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'viz3d-tag';
    btn.dataset.lineId = d.id;
    btn.style.setProperty('--tag-accent', d.hex);
    btn.innerHTML = `<span class="viz3d-tag-dot"></span><span>${d.label}</span>`;
    btn.addEventListener('click', () => {
      selectedId = d.id;
      syncHighlight();
      onSelectLine(selectedId);
    });
    labelsLayer.appendChild(btn);
    labelEntries.push({ el: btn, obj: anchor, lineId: d.id });
  });

  function syncHighlight() {
    const lbl = hud.querySelector('#viz3d-focus-label');
    const activeObj = OFFICE_DESKS.find((x) => x.id === selectedId);
    if (lbl) {
      lbl.textContent = activeObj
        ? `Meja Aktif: ${activeObj.label} (${activeObj.sub})`
        : 'Menampilkan 6 Meja Divisi PT CBA';
    }
    Object.entries(deskRings).forEach(([id, ring]) => {
      const active = selectedId === 'all' || selectedId === id;
      ring.material.opacity = active ? 0.95 : 0.18;
      ring.scale.setScalar(selectedId === id ? 1.12 : 1.0);
    });
    labelEntries.forEach((entry) => {
      entry.el.classList.toggle('is-active', selectedId === entry.lineId);
      entry.el.classList.toggle('is-dim', selectedId !== 'all' && selectedId !== entry.lineId);
    });
  }
  syncHighlight();

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };

  renderer.domElement.addEventListener('pointerdown', (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickableObjects, false);
    if (hits.length && hits[0].object.userData.lineId) {
      selectedId = hits[0].object.userData.lineId;
      syncHighlight();
      onSelectLine(selectedId);
    }
  });

  hud.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-3d-action]');
    if (!btn) return;
    const act = btn.dataset['3dAction'];
    if (act === 'toggle') {
      paused = !paused;
      btn.textContent = paused ? 'Putar' : 'Jeda';
    } else if (act === 'reset') {
      camera.position.set(0, 6.8, 9.6);
      controls.target.set(0, 0.7, 0);
      controls.update();
    }
  });

  const projVec = new THREE.Vector3();
  let rafId = 0;
  let disposed = false;
  const clock = new THREE.Clock();

  function updateLabels() {
    const cw = stage.clientWidth || w;
    const ch = stage.clientHeight || h;
    labelEntries.forEach(({ el, obj }) => {
      obj.getWorldPosition(projVec);
      projVec.project(camera);
      const visible = projVec.z >= -1 && projVec.z <= 1;
      const sx = (projVec.x * 0.5 + 0.5) * cw;
      const sy = (-projVec.y * 0.5 + 0.5) * ch;
      el.style.opacity = visible ? '' : '0';
      el.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -50%)`;
    });
  }

  function animate() {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = clock.getDelta();
    if (!paused) {
      roomGroup.rotation.y += 0.0008;
      mixers.forEach((m) => m.update(dt));
    }
    controls.update();
    updateLabels();
    renderer.render(scene, camera);
  }
  animate();

  const ro = new ResizeObserver(() => {
    if (disposed) return;
    const nw = Math.max(280, stage.clientWidth || container.clientWidth);
    const nh = Math.max(240, stage.clientHeight || 340);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });
  ro.observe(stage);

  return {
    setSelected(id) {
      selectedId = id || 'izzistack';
      syncHighlight();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    },
  };
}
