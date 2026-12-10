import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';

export const BUSINESS_LINES_3D = [
  { id: 'izzistack', label: 'Izzistack', sub: 'B2B SaaS ERP', color: 0x2563eb, hex: '#2563eb', x: -3.4, z: -1.6 },
  { id: 'bittybe', label: 'Bittybe', sub: 'App Sosial 18+', color: 0xe11d48, hex: '#e11d48', x: 0.0, z: -2.4 },
  { id: 'clipforge', label: 'ClipForge AI', sub: 'Auto-Clipper', color: 0x7c3aed, hex: '#7c3aed', x: 3.4, z: -1.6 },
  { id: 'media_yt', label: 'Media & YouTube', sub: '8 Akun + 3 Kanal', color: 0x0891b2, hex: '#0891b2', x: 3.4, z: 1.8 },
  { id: 'freelance', label: 'Konsultasi IT', sub: 'Jasa & 72 SEO', color: 0x059669, hex: '#059669', x: 0.0, z: 2.5 },
  { id: 'kiddosia_com', label: 'Kiddosia & Store', sub: 'Inkubasi D2C', color: 0xd97706, hex: '#d97706', x: -3.4, z: 1.8 },
];

function computeLineHeight(id, m) {
  switch (id) {
    case 'izzistack':
      return (m.izzistack?.ok ? 2.1 : 1.0) + Math.min(1.0, (m.izzistack?.tenant_aktif || 0) / 10);
    case 'bittybe':
      return (m.bittybe?.ok ? 1.9 : 1.0) + Math.min(0.9, (m.bittybe?.pengguna || 0) / 50);
    case 'clipforge':
      return 1.6 + Math.min(1.4, ((m.clipper?.link_submit_ok || 0) * 0.14) + ((m.clipper?.verified_views_total || 0) / 200));
    case 'media_yt':
      return 1.7 + Math.min(1.3, ((m.media_sosmed?.video_terender || 0) / 250));
    case 'freelance':
      return 1.5 + Math.min(1.0, (m.freelance?.url_blog_di_sitemap || 0) / 100);
    case 'kiddosia_com':
      return 1.05 + Math.min(0.55, (m.digital_commerce?.modul_tersedia || 0) * 0.1);
    default:
      return 1.4;
  }
}

export function mountBusinessEcosystem3D(container, metrikData, opts = {}) {
  if (!container) return null;
  container.innerHTML = '';

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = Boolean(reducedMotion);
  let selectedId = opts.selectedId || 'all';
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
    container.innerHTML = '<div class="viz3d-fallback">Mode grafis 2D aktif (WebGL tidak tersedia). Pilih salah satu dari 6 lini bisnis di samping untuk melihat rincian.</div>';
    return null;
  }

  const hud = document.createElement('div');
  hud.className = 'viz3d-hud';
  hud.innerHTML = `
    <div class="viz3d-hud-left">
      <span class="viz3d-chip">3D Kampus 6 Lini PT CBA</span>
      <span id="viz3d-focus-label" class="viz3d-focus">Klik menara 3D untuk membedah lini bisnis</span>
    </div>
    <div class="viz3d-hud-actions">
      <button type="button" class="btn btn-sm viz3d-btn" data-3d-action="toggle">${paused ? 'Putar 3D' : 'Jeda 3D'}</button>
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
  const h = Math.max(240, stage.clientHeight || 310);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
  camera.position.set(0, 5.8, 9.8);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  stage.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 6.2;
  controls.maxDistance = 15.5;
  controls.maxPolarAngle = Math.PI * 0.45;
  controls.minPolarAngle = Math.PI * 0.15;
  controls.target.set(0, 0.7, 0);

  scene.add(new THREE.AmbientLight(0xe2e8f0, 0.95));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
  keyLight.position.set(6, 12, 8);
  scene.add(keyLight);
  const fillLight = new THREE.PointLight(0x38bdf8, 1.2, 24);
  fillLight.position.set(-6, 5, -4);
  scene.add(fillLight);

  const campusGroup = new THREE.Group();
  scene.add(campusGroup);

  const grid = new THREE.GridHelper(13, 13, 0x334155, 0x1e293b);
  grid.position.y = -0.02;
  grid.material.opacity = 0.42;
  grid.material.transparent = true;
  campusGroup.add(grid);

  // Central Holding Core Disc
  const hubPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.1, 0.22, 32),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x1e40af, emissiveIntensity: 0.4, metalness: 0.65, roughness: 0.25 })
  );
  hubPad.position.y = 0.11;
  campusGroup.add(hubPad);

  const hubCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.5, metalness: 0.75, roughness: 0.2 })
  );
  hubCrystal.position.y = 0.85;
  campusGroup.add(hubCrystal);

  const clickableObjects = [];
  const towerVisuals = [];
  const labelEntries = [];

  BUSINESS_LINES_3D.forEach((ln) => {
    const towerH = computeLineHeight(ln.id, metrikData || {});
    const blockerCnt = Number(blockersMap[ln.id] || 0);

    // Subtle ground cable to Holding Hub
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(ln.x * 0.5, 0.14, ln.z * 0.5),
      new THREE.Vector3(ln.x, 0.08, ln.z)
    );
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.028, 6, false),
      new THREE.MeshBasicMaterial({ color: ln.color, transparent: true, opacity: 0.45 })
    );
    campusGroup.add(cable);

    // Base plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.16, 1.45),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.55 })
    );
    plinth.position.set(ln.x, 0.08, ln.z);
    campusGroup.add(plinth);

    // Glass-metal main business tower
    const towerMat = new THREE.MeshStandardMaterial({
      color: ln.color,
      emissive: ln.color,
      emissiveIntensity: 0.3,
      roughness: 0.2,
      metalness: 0.55,
    });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.95, towerH, 0.95), towerMat);
    tower.position.set(ln.x, 0.16 + towerH * 0.5, ln.z);
    tower.userData = { lineId: ln.id, title: ln.label };
    campusGroup.add(tower);
    clickableObjects.push(tower);

    // Status halo ring at tower crown (amber/rose if waiting owner, emerald if clear)
    const haloColor = blockerCnt > 0 ? 0xf59e0b : 0x10b981;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.045, 12, 32),
      new THREE.MeshStandardMaterial({ color: haloColor, emissive: haloColor, emissiveIntensity: 0.6, roughness: 0.3 })
    );
    halo.rotation.x = Math.PI * 0.5;
    halo.position.set(ln.x, 0.25 + towerH + 0.18, ln.z);
    campusGroup.add(halo);

    towerVisuals.push({ lineId: ln.id, tower, halo, baseHaloY: halo.position.y, phase: ln.x + ln.z });

    // Clean anchored label button
    const anchor = new THREE.Object3D();
    anchor.position.set(ln.x, 0.35 + towerH + 0.45, ln.z);
    campusGroup.add(anchor);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'viz3d-tag';
    btn.dataset.lineId = ln.id;
    btn.style.setProperty('--tag-accent', ln.hex);
    btn.innerHTML = `<span class="viz3d-tag-dot"></span><span>${ln.label}</span>`;
    btn.addEventListener('click', () => {
      selectedId = ln.id;
      syncHighlight();
      onSelectLine(selectedId);
    });
    labelsLayer.appendChild(btn);
    labelEntries.push({ el: btn, obj: anchor, lineId: ln.id });
  });

  function syncHighlight() {
    const lbl = hud.querySelector('#viz3d-focus-label');
    const activeObj = BUSINESS_LINES_3D.find((x) => x.id === selectedId);
    if (lbl) {
      lbl.textContent = activeObj
        ? `Dipilih: ${activeObj.label} (${activeObj.sub})`
        : 'Menampilkan 6 Lini Mandiri PT CBA';
    }
    clickableObjects.forEach((mesh) => {
      const match = selectedId === 'all' || mesh.userData.lineId === selectedId;
      if (mesh.material) {
        mesh.material.opacity = match ? 1 : 0.35;
        mesh.material.transparent = !match;
      }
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
      btn.textContent = paused ? 'Putar 3D' : 'Jeda 3D';
    } else if (act === 'reset') {
      camera.position.set(0, 5.8, 9.8);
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
    const t = clock.getElapsedTime();
    if (!paused) {
      campusGroup.rotation.y += 0.0018;
      hubCrystal.rotation.y += 0.012;
      towerVisuals.forEach((tv) => {
        tv.halo.position.y = tv.baseHaloY + Math.sin(t * 2.1 + tv.phase) * 0.04;
      });
    }
    controls.update();
    updateLabels();
    renderer.render(scene, camera);
  }
  animate();

  const ro = new ResizeObserver(() => {
    if (disposed) return;
    const nw = Math.max(280, stage.clientWidth || container.clientWidth);
    const nh = Math.max(220, stage.clientHeight || 310);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });
  ro.observe(stage);

  return {
    setSelected(id) {
      selectedId = id || 'all';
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
