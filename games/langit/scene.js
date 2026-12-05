import * as THREE from "/vendor/three.module.min.js";
import { arenas, GEAR, ground, launchGuide, resolveMove, rigs } from "./rules.mjs";
import { makePilotRig } from "./pilots.js";

export function makeArena(canvas) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-29, 29, 14, -14, .1, 240);
  const light = new THREE.DirectionalLight(0xffe3ac, 2.35);
  light.position.set(-15, 25, 18);
  const rim = new THREE.DirectionalLight(0x8fbdfc, 1.45);
  rim.position.set(12, 6, -11);
  scene.add(light, rim, new THREE.HemisphereLight(0xffecd4, 0x7382a2, 1.65));
  const terrainGroup = new THREE.Group();
  const horizon = new THREE.Group();
  const craft = new THREE.Group();
  const cargo = new THREE.Group();
  const effects = new THREE.Group();
  scene.add(horizon, terrainGroup, craft, cargo, effects);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(200, 140), new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tick: { value: 0 }, hue: { value: new THREE.Color(0x4a797d) } },
    vertexShader: `varying vec3 world; void main() {
      world = (modelMatrix * vec4(position, 1.)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`,
    fragmentShader: `varying vec3 world; uniform float tick; uniform vec3 hue;
      void main() {
        float drift = sin(world.x * .30 + .6 * sin(world.z * .24 + tick)) * 1.8;
        float waves = sin(world.z * 1.12 + drift + tick * 1.4) + .45 * sin(world.z * 2.6 - world.x * .27 - tick * .8);
        float flecks = pow(max(0., sin(world.x * .48 + world.z * .71 + tick)), 4.);
        float ripples = smoothstep(.61, 1.36, waves) * flecks;
        float sunset = exp(-abs(world.x + 19.) * .078) * (.10 + ripples * .16);
        vec3 blue = hue * (.57 + waves * .045) + vec3(.01, .035, .04);
        float nearWater = smoothstep(-62., -9., world.z);
        gl_FragColor = vec4(mix(blue, vec3(.91, .72, .48), sunset + ripples * .055), nearWater * (.16 + ripples * .11));
        #include <colorspace_fragment>
      }`,
  }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -8.5, -17);
  scene.add(water);

  function mesh(group, geometry, color, x, y, z) {
    const object = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: .72 }));
    object.position.set(x, y, z);
    group.add(object);
    return object;
  }
  function clear(group) {
    group.traverse(node => {
      if (node.geometry) { node.geometry.dispose(); node.material.dispose(); }
    });
    group.clear();
  }
  const earthMap = new THREE.TextureLoader().load("./arena-sandstone.webp");
  earthMap.colorSpace = THREE.SRGBColorSpace;
  earthMap.wrapS = earthMap.wrapT = THREE.RepeatWrapping;
  earthMap.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const turfPixels = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) {
    const x = (i % 64) * Math.PI / 32, y = Math.floor(i / 64) * Math.PI / 32;
    const speckle = (Math.imul(i + 11, 1103515245) >>> 24) / 255;
    const tone = 180 + Math.sin(x * 3 + y * 2) * 17 + Math.sin(x * 6 - y * 9) * 14 + speckle * 39;
    turfPixels.set([tone, tone, tone, 255], i * 4);
  }
  const turfMap = new THREE.DataTexture(turfPixels, 64, 64);
  turfMap.colorSpace = THREE.SRGBColorSpace;
  turfMap.wrapS = turfMap.wrapT = THREE.RepeatWrapping;
  turfMap.magFilter = THREE.LinearFilter;
  turfMap.minFilter = THREE.LinearMipmapLinearFilter;
  turfMap.generateMipmaps = true;
  turfMap.needsUpdate = true;

  function earthMesh(vertices, depth, color, texture) {
    const uv = [];
    const colors = [];
    const shade = new THREE.Color();
    for (let i = 0; i < vertices.length; i += 3) {
      const [x, y, z] = [vertices[i], vertices[i + 1], vertices[i + 2]];
      uv.push(x * .145 + y * .02, y * .16 + z * .13);
      const jitter = Math.sin(x * 1.2 + y * 2.1) * .065 + Math.sin(x * 2.7 + z) * .045;
      shade.setScalar(Math.max(.28, .99 - depth[i / 3] * .062 + jitter));
      colors.push(shade.r, shade.g, shade.b);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: .93,
      map: texture, bumpMap: texture, bumpScale: texture === earthMap ? .13 : .055 });
    if (texture === earthMap) material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `
        vec4 stoneTexel = texture2D(map, vMapUv);
        float stoneLight = dot(stoneTexel.rgb, vec3(.2126, .7152, .0722));
        diffuseColor.rgb *= mix(vec3(.19 + stoneLight * .82), stoneTexel.rgb, .29);
      `);
    };
    terrainGroup.add(new THREE.Mesh(geo, material));
  }

  function profileMesh(terrain, low, z, color, texture = null) {
    const vertices = [], depth = [];
    for (let i = 1; i < terrain.length; i++) {
      const x = -26 + (i - 1) * .5, right = x + .5;
      const y = terrain[i - 1], nextY = terrain[i];
      const top = y, nextTop = nextY;
      const lo = Math.min(top, low(y, x)), rlo = Math.min(nextTop, low(nextY, right));
      vertices.push(x, lo, z, right, rlo, z, x, top, z,
        x, top, z, right, rlo, z, right, nextTop, z);
      depth.push(y - lo, nextY - rlo, y - top, y - top, nextY - rlo, nextY - nextTop);
    }
    earthMesh(vertices, depth, color, texture);
  }
  function floorMesh(terrain, color) {
    const vertices = [];
    for (let i = 1; i < terrain.length; i++) {
      const x = -26 + (i - 1) * .5;
      const left = terrain[i - 1], right = terrain[i];
      vertices.push(x, left, .7, x + .5, right, .7, x, left, -2.6,
        x, left, -2.6, x + .5, right, .7, x + .5, right, -2.6);
    }
    earthMesh(vertices, new Array(vertices.length / 3).fill(0), color, turfMap);
  }
  function buildHorizon(map, arena) {
    clear(horizon);
    const painted = [0, 1, 2, 4].includes(arena);
    scene.fog = new THREE.FogExp2(map.sky, .009);
    water.material.uniforms.hue.value.setHex(map.sky).lerp(new THREE.Color(0x437b82), .55);
    canvas.classList.add("painted-scenery");
    canvas.style.setProperty("--arena-backdrop", painted ? "url('./arena-karst.webp')" : "url('./arena-volcanic.webp')");
    const color = new THREE.Color(map.sky);
    canvas.style.setProperty("--arena-sky", `linear-gradient(173deg, #${color.clone().multiplyScalar(.56).getHexString()}, #${color.getHexString()} 43%, #d3a181 68%, #63868a)`);
    canvas.style.setProperty("--arena-wash", `linear-gradient(180deg,#${color.getHexString()}18 10%,#${color.getHexString()}30 50%,#173d4f48)`);
    if (arena === 0 || arena === 2) {
      for (let i = 0; i < 6; i++) {
        const x = 7 + i * 3;
        const y = -1 + (i % 2) * .8;
        mesh(horizon, new THREE.BoxGeometry(2.1, .3, 4), map.trim, x, y, -10);
        mesh(horizon, new THREE.BoxGeometry(.16, 2.6, .16), 0x624f46, x - .6, y - 1, -8.5);
        const frame = mesh(horizon, new THREE.ConeGeometry(1.65, .8, 4), 0x71504b, x, y + 1.5, -10);
        frame.rotation.y = Math.PI / 4;
      }
    } else if (arena === 4 || arena === 1) {
      mesh(horizon, new THREE.CylinderGeometry(.59, 1.15, 8, 8), 0xdbcda7, 18, 3, -13);
      mesh(horizon, new THREE.CylinderGeometry(1, 1, .8, 8), 0x735b61, 18, 7, -13);
      mesh(horizon, new THREE.ConeGeometry(1.07, 1.5, 8), map.trim, 18, 8.3, -13);
      const lamp = mesh(horizon, new THREE.SphereGeometry(.54, 10, 8), map.trim, 18, 7.65, -13);
      lamp.material.emissive.setHex(0xd38645);
    }
  }
  function terrainDetails(terrain, map) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute([
      -.10,0,0, .07,0,0, -.22,.57,0, -.03,0,0, .14,0,0, .25,.46,0,
      -.09,0,.04, .09,0,.04, .045,.68,.07,
    ], 3));
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ color: map.land, roughness: .85 });
    material.side = THREE.DoubleSide;
    const tufts = new THREE.InstancedMesh(geometry, material, 130);
    const pose = new THREE.Object3D();
    let count = 0;
    for (let i = 0; i < 130; i++) {
      const x = -25 + (i % 65) * .78 + (i >= 65 ? .24 : 0);
      const y = ground(terrain, x);
      if (y < -2.7 || Math.abs(ground(terrain, x + .3) - ground(terrain, x - .3)) > .43) continue;
      const sway = Math.sin(i * 1.73);
      pose.position.set(x, y + .05, i >= 65 ? -.43 : -1.8 - Math.abs(sway) * .62);
      pose.rotation.set(0, i * .72, sway * .27);
      pose.scale.setScalar(.64 + Math.abs(sway) * .62);
      pose.updateMatrix();
      tufts.setMatrixAt(count, pose.matrix);
      tufts.setColorAt(count++, new THREE.Color(i % 4 ? 0xcbe99e : 0xffd594));
    }
    tufts.count = count;
    terrainGroup.add(tufts);

    const stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.27, 1),
      new THREE.MeshStandardMaterial({ color: 0xd1b08e, roughness: .97 }), 32);
    for (let i = 0; i < 32; i++) {
      const x = -25.4 + i * 1.6 + Math.sin(i * 2.531) * .34;
      const variation = Math.cos(i * 1.7);
      pose.position.set(x, ground(terrain, x) + .06, -.1 - Math.abs(variation) * 1.5);
      pose.rotation.set(.16, i * 1.4, .25 * variation);
      pose.scale.set(.54 + Math.abs(variation), .31 + Math.abs(variation) * .31, .85);
      pose.updateMatrix();
      stones.setMatrixAt(i, pose.matrix);
      stones.setColorAt(i, new THREE.Color(i % 4 ? 0x9b8d76 : 0xe7d3ab));
    }
    terrainGroup.add(stones);
  }
  function buildRig(player, actor, state) {
    const vehicle = new THREE.Group();
    const tint = rigs[player.rig].tint;
    const face = state.players[1 - actor].x > player.x ? 1 : -1;
    vehicle.position.set(player.x, ground(state.terrain, player.x) + .08, 0);
    vehicle.scale.set(face * 1.24, 1.24, 1.24);
    craft.add(vehicle);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.15, 20), new THREE.MeshBasicMaterial({ color: 0x152829, transparent: true, opacity: .28, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.y = .5;
    shadow.position.y = .009;
    vehicle.add(shadow);
    const turret = makePilotRig(vehicle, player.rig, tint, mesh, player.gear);
    if (player.shield) mesh(vehicle, new THREE.TorusGeometry(1.48, .07, 7, 36), 0x9bead4, 0, 1.39, .2);
    if (player.hp === 0) vehicle.rotation.z = face * -.38;
    return { vehicle, turret, face };
  }

  let parcels = [];
  function showSupplies(state) {
    const existing = new Set(state.turn === 0 ? [] : parcels.map(parcel => parcel.id));
    clear(cargo);
    parcels = (state.crates ?? []).map(crate => {
      const landing = ground(state.terrain, crate.x);
      const paint = GEAR[crate.gear].color;
      const group = new THREE.Group();
      group.position.set(crate.x, landing, .3);
      cargo.add(group);
      mesh(group, new THREE.BoxGeometry(.88, .56, .74), 0x31475d, 0, .31, 0);
      mesh(group, new THREE.BoxGeometry(.94, .12, .80), paint, 0, .59, 0).material.roughness = .45;
      for (const x of [-.27, .27]) {
        mesh(group, new THREE.BoxGeometry(.11, .59, .79), 0xe1ad72, x, .34, 0);
      }
      const seal = mesh(group, new THREE.OctahedronGeometry(.15), paint, 0, .31, .43);
      seal.material.emissive.setHex(paint).multiplyScalar(.32);
      const cover = new THREE.Group();
      group.add(cover);
      const canopy = mesh(cover, new THREE.SphereGeometry(.66, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), paint, 0, 1.49, 0);
      canopy.scale.set(1, .49, .76);
      for (const sign of [-1, 1]) {
        const cord = mesh(cover, new THREE.BoxGeometry(.024, .94, .024), 0xe4ddca, sign * .26, 1.05, .17);
        cord.rotation.z = -sign * .34;
      }
      cover.visible = false;
      return { id: crate.id, landing, group, cover, born: existing.has(crate.id) ? -1000 : performance.now() };
    });
  }

  const lit = (geometry, color) => {
    const object = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color }));
    effects.add(object);
    object.visible = false;
    return object;
  };
  const balls = Array.from({ length: 3 }, () => lit(new THREE.SphereGeometry(.22, 10, 7), 0xffdf91));
  const trail = Array.from({ length: 12 }, () => lit(new THREE.SphereGeometry(.11, 7, 5), 0xffb061));
  const guide = Array.from({ length: 30 }, (_, index) => lit(new THREE.SphereGeometry(.12 - (index % 10) * .006, 8, 6), 0xffe7a7));
  let guideState, guideKey, guidePaths = [];
  const arrow = lit(new THREE.ConeGeometry(.24, .42, 3), 0xffe182);
  arrow.rotation.z = Math.PI;
  const impactParticles = Array.from({ length: 13 }, () => lit(new THREE.IcosahedronGeometry(.16, 0), 0xffbd68));
  const ring = lit(new THREE.TorusGeometry(.7, .055, 8, 28), 0xffd994);
  const flareCanvas = document.createElement("canvas");
  flareCanvas.width = flareCanvas.height = 64;
  const flarePaint = flareCanvas.getContext("2d");
  const gradient = flarePaint.createRadialGradient(32, 32, 2, 32, 32, 31);
  gradient.addColorStop(0, "rgba(255,255,215,1)");
  gradient.addColorStop(.26, "rgba(255,186,78,.76)");
  gradient.addColorStop(1, "rgba(255,117,33,0)");
  flarePaint.fillStyle = gradient;
  flarePaint.fillRect(0, 0, 64, 64);
  const flareMap = new THREE.CanvasTexture(flareCanvas);
  flareMap.colorSpace = THREE.SRGBColorSpace;
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  effects.add(flare);
  ring.visible = false;
  let currentArena = -1;
  let vehicles = [];
  const pointInView = new THREE.Vector3();
  const muzzle = new THREE.Vector3();
  let cameraX = 0;
  let cameraY = 4.5;
  let viewWidth = 24;

  return {
    set(state) {
      const map = arenas[state.arena];
      if (currentArena !== state.arena) { currentArena = state.arena; buildHorizon(map, state.arena); }
      clear(terrainGroup);
      const stone = new THREE.Color(state.arena >= 5 ? 0xe0aa84 : 0xcdc3a7).lerp(new THREE.Color(map.land), .19);
      const ledge = new THREE.Color(map.land).lerp(new THREE.Color(0x9aab50), .4);
      profileMesh(state.terrain, (y,x) => Math.min(y, -7.8 + Math.sin(x * .39) * .65 + Math.sin(x * 1.6) * .29 + Math.abs(x / 27) * 1.1), .65, stone, earthMap);
      profileMesh(state.terrain, (y, x) => y - .72 - Math.sin(x * .82) * .22 - Math.sin(x * 3) * .12, .70, ledge, turfMap);
      profileMesh(state.terrain, (y,x) => y - .13 - Math.abs(Math.sin(x * 2.7)) * .18, .72, new THREE.Color(map.trim).lerp(ledge, .62));
      floorMesh(state.terrain, ledge);
      terrainDetails(state.terrain, map);
      clear(craft);
      vehicles = state.players.map((player, actor) => buildRig(player, actor, state));
      showSupplies(state);
    },
    aim(state, enabled, angle, move, gear, power, ammo) {
      const active = state && vehicles[state.active];
      if (active && enabled) {
        const x = resolveMove(state, state.active, move, gear);
        active.vehicle.position.set(x, ground(state.terrain, x) + .08, 0);
        active.face = state.players[1 - state.active].x < x ? -1 : 1;
        active.vehicle.scale.x = active.face * 1.24;
        active.turret.rotation.z = angle * Math.PI / 180;
        const key = `${state.turn}/${state.wind}/${state.active}/${angle}/${power}/${x}/${gear}/${ammo}`;
        if (guideState !== state || guideKey !== key) {
          guideState = state;
          guideKey = key;
          guidePaths = launchGuide(state, angle, power, x, gear, ammo);
        }
      }
      arrow.visible = Boolean(active && state.winner === null);
      if (arrow.visible) arrow.position.set(active.vehicle.position.x, active.vehicle.position.y + 4.05, .85);
      for (const [i, dot] of guide.entries()) {
        const point = active && enabled && guidePaths[Math.floor(i / 10)]?.[(i % 10) + 2];
        dot.visible = Boolean(point);
        if (point) dot.position.set(point[0], point[1], .65);
      }
    },
    labelPosition(seat, target) {
      const vehicle = vehicles[seat]?.vehicle;
      if (!vehicle) return;
      pointInView.set(vehicle.position.x, vehicle.position.y + 4.58, .85).project(camera);
      target.style.visibility = Math.abs(pointInView.x) > 1.06 ? "hidden" : "";
      target.style.left = `clamp(48px, ${(pointInView.x + 1) * 50}%, calc(100% - 48px))`;
      target.style.top = `${(1 - pointInView.y) * 50}%`;
    },
    frame(shots, phase, focusSeat, shooter) {
      const time = performance.now();
      water.material.uniforms.tick.value = reducedMotion.matches ? 0 : time * .00052;
      for (const parcel of parcels) {
        const drop = reducedMotion.matches ? 0 : Math.max(0, 1 - (time - parcel.born) / 560);
        parcel.group.position.y = parcel.landing + drop * 3.2;
        parcel.cover.visible = drop > 0;
        parcel.group.rotation.z = drop * Math.sin(time * .016) * .12;
      }
      const paths = shots ?? [];
      const firingRig = shooter === undefined ? null : vehicles[shooter];
      if (firingRig && paths[0]?.path.length > 1) {
        const [start, next] = paths[0].path;
        firingRig.turret.rotation.z = Math.atan2(next[1] - start[1], Math.abs(next[0] - start[0]));
        firingRig.turret.position.x = .58 - .32 * Math.exp(-phase * 14);
        muzzle.set(1.26, 0, .2);
        firingRig.turret.localToWorld(muzzle);
      }
      balls.forEach((ball, i) => {
        ball.visible = Boolean(paths[i]) && phase < .86;
        if (!ball.visible) return;
        const path = paths[i].path;
        const point = path[Math.min(path.length - 1, Math.floor(phase / .86 * path.length))];
        ball.position.set(point[0], point[1], .25);
        if (firingRig && path.length > 1 && phase < .105) ball.position.lerp(muzzle, 1 - phase / .105);
      });
      for (const [i, ember] of trail.entries()) {
        const path = paths[i % 3]?.path;
        const t = phase - (Math.floor(i / 3) + 1) * .034;
        ember.visible = Boolean(path && t >= 0 && t < .86 && phase < .91);
        if (ember.visible) {
          const point = path[Math.floor(t / .86 * (path.length - 1))];
          ember.position.set(point[0], point[1], .25);
          ember.scale.setScalar(1 - Math.floor(i / 3) * .18);
        }
      }
      ring.visible = paths.some(shot => shot.impact) && phase >= .75 && phase < 1;
      const hit = ring.visible && paths.find(item => item.impact);
      if (ring.visible) {
        ring.position.set(hit.x, hit.y, .35);
        ring.scale.setScalar(.3 + (phase - .75) * 8);
      }
      for (const [i, particle] of impactParticles.entries()) {
        particle.visible = Boolean(hit);
        if (hit) {
          const angle = i * 2.39;
          const reach = (phase - .75) * (5 + i % 4 * 2);
          particle.position.set(hit.x + Math.cos(angle) * reach, hit.y + Math.abs(Math.sin(angle)) * reach, .7);
          particle.scale.setScalar(Math.max(.15, (1 - phase) * 5));
        }
      }
      flare.visible = Boolean(hit || balls[0].visible);
      if (hit) {
        flare.position.set(hit.x, hit.y, .5);
        flare.scale.setScalar(2.4 + (phase - .75) * 11);
        flare.material.opacity = 1 - (phase - .75) * 4;
      } else if (balls[0].visible) {
        flare.position.copy(balls[0].position);
        flare.scale.setScalar(1.18);
        flare.material.opacity = .8;
      }
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = renderer.getPixelRatio();
      if (Math.abs(canvas.width - width * ratio) > 1 || Math.abs(canvas.height - height * ratio) > 1) {
        renderer.setSize(width, height, false);
      }
      const focalPoint = focusSeat === undefined ? 0 : (balls[0].visible ? balls[0].position.x : vehicles[focusSeat]?.vehicle.position.x ?? 0);
      const zoom = focusSeat === undefined ? 1 : 1.65;
      const blend = reducedMotion.matches ? 1 : .17;
      const spread = Math.max(22.5, ...vehicles.map(({ vehicle }) => Math.abs(vehicle.position.x) + 4.2));
      const shotHeight = balls[0].visible ? Math.max(0, Math.min(9, (balls[0].position.y - 7) * .68)) : 0;
      const focalHeight = focusSeat === undefined ? 4.5 + shotHeight
        : (balls[0].visible ? balls[0].position.y + .75 : (vehicles[focusSeat]?.vehicle.position.y ?? 0) + 1.95);
      const targetWidth = Math.max(spread, width / height * 8.45);
      viewWidth += (targetWidth - viewWidth) * blend;
      const halfHeight = viewWidth * height / width;
      Object.assign(camera, { left: -viewWidth, right: viewWidth, top: halfHeight, bottom: -halfHeight });
      cameraX += (focalPoint - cameraX) * blend;
      cameraY += (focalHeight - cameraY) * blend;
      const dip = hit && !reducedMotion.matches ? Math.sin((phase - .75) * 85) * (1 - phase) * .7 : 0;
      camera.position.set(cameraX, cameraY + 3.9 + dip, 44);
      camera.lookAt(cameraX, cameraY, 0);
      camera.zoom += (zoom - camera.zoom) * blend;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    },
  };
}
