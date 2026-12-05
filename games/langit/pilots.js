import * as THREE from "/vendor/three.module.min.js";

export const PILOTS = [
  { name: "Aru", color: "#84f3cb", animal: "Kancil", initials: "AR", build: "Pelontar tabung bambu · pion ringan" },
  { name: "Banyu", color: "#ffae77", animal: "Badak", initials: "BA", build: "Pelontar bongkah · pion berantai" },
  { name: "Suri", color: "#b7b7ff", animal: "Kuntul", initials: "SU", build: "Pelontar kembar · pion dengan sirip" },
  { name: "Nila", color: "#55cce5", animal: "Berang-berang", initials: "NI", build: "Dua lontaran berdekatan" },
  { name: "Jati", color: "#bac45a", animal: "Rangkong", initials: "JA", build: "Tiga proyektil pola kipas" },
  { name: "Pala", color: "#f6805c", animal: "Panda merah", initials: "PA", build: "Dentuman jarak menengah" },
  { name: "Giri", color: "#91a8b3", animal: "Kerbau", initials: "GI", build: "Penggali medan berbobot" },
  { name: "Mega", color: "#f7cc63", animal: "Owa", initials: "ME", build: "Gerak lincah dan tembakan cepat" },
  { name: "Kala", color: "#c685d8", animal: "Kalong", initials: "KA", build: "Dua tembakan rapat" },
  { name: "Rimba", color: "#77d277", animal: "Tokek", initials: "RI", build: "Perpindahan fleksibel dan ledakan lebar" },
];

const BRASS = 0xe7ac63;
const DARK = 0x23323e;
const CREAM = 0xffecd4;

export function makePilotRig(vehicle, pilot, tint, mesh, gear = []) {
  const rig = [0, 1, 2, 0, 2, 0, 1, 0, 2, 0][pilot];
  function ellipsoid(color, x, y, z, a, b, c) {
    const part = mesh(vehicle, new THREE.SphereGeometry(1, 16, 12), color, x, y, z);
    part.scale.set(a, b, c);
    return part;
  }
  function box(color, x, y, z, a, b, c) {
    const radius = Math.min(a, b, c) * .17;
    if (radius < .035) return mesh(vehicle, new THREE.BoxGeometry(a, b, c), color, x, y, z);
    const contour = new THREE.Shape();
    const w = a / 2 - radius, h = b / 2 - radius;
    contour.moveTo(-w, -h);
    contour.lineTo(w, -h); contour.lineTo(w, h); contour.lineTo(-w, h); contour.closePath();
    const geometry = new THREE.ExtrudeGeometry(contour, { depth: c - 2 * radius, bevelEnabled: true,
      bevelThickness: radius, bevelSize: radius, bevelSegments: 2, steps: 1 });
    geometry.translate(0, 0, -c / 2 + radius);
    return mesh(vehicle, geometry, color, x, y, z);
  }
  function tube(parent, color, x, y, z, radius, length) {
    const shape = mesh(parent, new THREE.CylinderGeometry(radius, radius, length, 12), color, x, y, z);
    shape.rotation.z = Math.PI / 2;
    return shape;
  }
  function wheel(x, z, radius) {
    const y = radius + .02;
    const outside = z + Math.sign(z) * .17;
    mesh(vehicle, new THREE.CylinderGeometry(radius, radius, .3, 18), rig === 1 ? 0x382f31 : 0x3e3029, x, y, z).rotation.x = Math.PI / 2;
    const lip = mesh(vehicle, new THREE.TorusGeometry(radius * .72, radius * .095, 6, 16), BRASS, x, y, outside);
    lip.material.roughness = .39;
    mesh(vehicle, new THREE.CylinderGeometry(radius * .38, radius * .48, .09, 12), tint, x, y, outside).rotation.x = Math.PI / 2;
    ellipsoid(BRASS, x, y, outside + Math.sign(z) * .05, radius * .22, radius * .22, .075);
  }

  for (const z of [-.59, .59]) {
    if (rig === 1) box(DARK, 0, .38, z, 2.85, .5, .32);
    for (const x of rig === 1 ? [-1.02, 0, 1.02] : [-.89, .82]) wheel(x, z, rig === 1 ? .38 : .33);
    tube(vehicle, rig === 2 ? 0x6c82b8 : 0x7a5036, .04, .66, z, .17, 2.28);
  }
  const hull = ellipsoid(tint, 0, .88, 0, rig === 1 ? 1.53 : 1.27, .48, .75);
  hull.material.roughness = .36;
  const undercarriage = box(0x594033, 0, .61, 0, rig === 1 ? 2.75 : 2.22, .22, .98);
  undercarriage.rotation.z = -.025;
  box(DARK, -.38, 1.11, 0, .85, .22, 1.05);
  for (const z of [-.69, .69]) {
    const trim = box(BRASS, -.05, .84, z, 1.44, .13, .105);
    trim.material.roughness = .44;
    for (const x of [-.72, -.24, .24, .69]) ellipsoid(0xffdd98, x, .90, z * 1.10, .074, .074, .04);
    const lamp = ellipsoid(0xffca77, 1.01, .82, z * .8, .215, .155, .135);
    lamp.material.emissive.setHex(0x6c2f08);
  }
  if (rig === 1) {
    for (const z of [-.49, .49]) box(0x995143, .7, 1.11, z, .81, .27, .34).rotation.z = -.16;
    box(BRASS, 1.22, .72, 0, .26, .46, .94).rotation.z = .12;
  } else if (rig === 2) {
    for (const z of [-.92, .92]) {
      box(0x6071b3, -.5, .89, z, 1.12, .12, .68).rotation.y = z * .53;
      box(BRASS, -.68, .99, z, .81, .07, .22).rotation.y = z * .53;
      ellipsoid(0xfada83, -1.02, 1.19, z * .75, .19, .24, .2).material.emissive.setHex(0x9a5318);
    }
  } else {
    const pennant = box(0x4fc4ad, -1.12, 2.26, -.39, .72, .32, .03);
    pennant.rotation.z = .14;
    box(BRASS, -1.03, 1.67, -.39, .048, 1.3, .05);
  }

  const color = [0xc9824c, 0x9693ac, 0xf7f3e1, 0x59888c, 0x424d49, 0xce7042, 0x8b827d, 0xbe9860, 0x796696, 0x6baf64][pilot];
  ellipsoid(tint, -.58, 1.37, 0, .46, .47, .43);
  ellipsoid(color, -.56, 1.98, 0, .59, .57, .52);
  if (pilot === 3 || pilot === 5 || pilot === 7 || pilot === 9) {
    ellipsoid(pilot === 9 ? 0xc4db62 : CREAM, -.23, 1.86, .03, .37, .28, .36);
    ellipsoid(DARK, .05, 1.96, .12, .12, .09, .13);
    for (const z of [-.39, .39]) ellipsoid(color, -.86, 2.27, z, .22, pilot === 5 ? .28 : .2, .19);
    if (pilot === 9) for (let i = 0; i < 4; i++) ellipsoid(0xc9de68, -.98 + i * .17, 2.35, 0, .09, .19, .07);
  } else if (pilot === 8) {
    for (const z of [-.32, .32]) mesh(vehicle, new THREE.ConeGeometry(.23, .77, 3), tint, -.76, 2.52, z).rotation.z = .34;
    ellipsoid(0xa28abc, -.23, 1.85, .08, .23, .19, .3);
  } else if (rig === 0) {
    ellipsoid(CREAM, -.13, 1.84, .02, .39, .28, .36);
    ellipsoid(DARK, .10, 1.99, .12, .14, .105, .13);
    for (const z of [-.32, .32]) {
      ellipsoid(color, -.86, 2.49, z, .19, .49, .17).rotation.z = .37;
      ellipsoid(0xf6aa8a, -.83, 2.51, z + .10, .098, .33, .072).rotation.z = .37;
    }
    ellipsoid(BRASS, -.41, 2.29, .37, .26, .13, .13);
    ellipsoid(0x307981, -.35, 2.29, .46, .133, .087, .054);
  } else if (rig === 1) {
    ellipsoid(0xbab0b9, -.12, 1.80, .04, .53, .31, .41);
    mesh(vehicle, new THREE.ConeGeometry(.21, .57, 10), CREAM, .13, 2.12, .09).rotation.z = -.37;
    for (const z of [-.37, .37]) ellipsoid(color, -.87, 2.36, z, .20, .27, .16).rotation.z = .26;
    ellipsoid(0xad473e, -.63, 2.26, 0, .52, .21, .49);
  } else {
    ellipsoid(CREAM, -.24, 1.94, 0, .32, .31, .34);
    mesh(vehicle, new THREE.ConeGeometry(.23, .85, 10), 0xf4a643, .24, 1.86, 0).rotation.z = -1.53;
    for (let i = 0; i < 3; i++) ellipsoid(CREAM, -.85 - .11 * i, 2.35 - .08 * i, .12 * i, .11, .32, .1).rotation.z = .63;
    ellipsoid(0x3d4786, -.63, 1.52, .32, .44, .11, .18);
  }
  for (const z of [-.43, .43]) {
    ellipsoid(CREAM, -.25, 2.02, z, .14, .19, .095);
    ellipsoid(DARK, -.19, 2.025, z * 1.14, .075, .12, .043);
    ellipsoid(0xffffff, -.17, 2.081, z * 1.23, .024, .028, .019);
    const eyebrow = ellipsoid(0x473b3f, -.25, 2.213, z * 1.045, .132, .037, .039);
    eyebrow.rotation.z = -.18;
  }
  if (pilot === 6) for (const z of [-.48, .48]) ellipsoid(CREAM, -.67, 2.39, z, .15, .17, .36).rotation.x = z * 1.4;

  const dyes = [0x9cc7bf, 0xb78b68, 0xc5dce2, 0xffca66, 0xaf9cff, 0xff9fbf];
  const equipped = gear.map(id => id ? dyes[Number(id[2])] : null);
  if (equipped[0]) {
    if (gear[0][0] === "0") {
      const shell = mesh(vehicle, new THREE.SphereGeometry(.62, 18, 10, 0, Math.PI * 2, 0, Math.PI * .51),
        BRASS, -.56, 2.15, 0);
      shell.scale.set(1.02, .81, .87);
      shell.material.roughness = .38;
      ellipsoid(equipped[0], -.53, 2.17, .08, .64, .13, .49);
    } else {
      ellipsoid(0x4c4d79, -.53, 2.34, .03, .63, .15, .5);
      const bolt = box(equipped[0], -.17, 2.35, .49, .14, .18, .05);
      bolt.rotation.z = .31;
    }
  }
  if (equipped[1]) {
    const vest = gear[1][0] === "5";
    ellipsoid(vest ? 0xbc653d : 0x397b8d, -.57, 1.42, .22, .49, .39, .37);
    const trim = box(equipped[1], -.57, 1.53, .585, .62, .11, .048);
    trim.rotation.z = -.1;
    if (vest) for (const x of [-.82,-.39]) box(BRASS, x, 1.32, .55, .16, .17, .058);
  }
  if (equipped[2]) {
    for (const z of [-.47, .47]) {
      if (gear[2][0] === "2") {
        mesh(vehicle, new THREE.TorusGeometry(.151, .045, 7, 16), BRASS, -.21, 2.055, z * 1.12);
        const glass = ellipsoid(0x51c2d1, -.21, 2.055, z * 1.20, .126, .109, .042);
        glass.material.emissive.setHex(0x13505e);
      } else {
        const visor = box(equipped[2], -.19, 2.064, z * 1.14, .34, .20, .09);
        visor.rotation.z = -.09;
        visor.material.roughness = .3;
      }
    }
  }
  if (equipped[3]) {
    if (gear[3][0] === "3") {
      box(BRASS, -1.26, 1.76, -.57, .055, 1.43, .052);
      box(equipped[3], -1.53, 2.35, -.57, .59, .29, .037).rotation.z = -.12;
    } else {
      for (const z of [-.62,.62]) {
        const kite = mesh(vehicle, new THREE.ConeGeometry(.4, .98, 3), equipped[3], -1.11, 1.7, z);
        kite.scale.set(1, 1, .24);
        kite.rotation.z = .56;
        box(BRASS, -1.11, 1.71, z + .045, .045, .76, .048).rotation.z = .56;
      }
    }
  }

  const turret = new THREE.Group();
  turret.position.set(.58, 1.43, .04);
  turret.rotation.z = .8;
  vehicle.add(turret);
  for (const z of rig === 2 ? [-.27, .34] : [.2]) {
    const barrel = rig === 1 ? .27 : .208;
    tube(turret, DARK, .33, 0, z, barrel + .035, .67);
    const cylinder = tube(turret, tint, .71, 0, z, barrel, .95);
    cylinder.material.roughness = .33;
    for (const x of [.47, .84]) tube(turret, BRASS, x, 0, z, barrel + .028, .095);
    const muzzle = mesh(turret, new THREE.TorusGeometry(barrel * .87, barrel * .24, 8, 20), BRASS, 1.22, 0, z);
    muzzle.rotation.y = Math.PI / 2;
    muzzle.material.roughness = .37;
    tube(turret, 0x221b1f, 1.19, 0, z, barrel * .68, .035);
  }
  return turret;
}
