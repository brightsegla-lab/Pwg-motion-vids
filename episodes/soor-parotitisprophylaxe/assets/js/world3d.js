// Soor- und Parotitisprophylaxe — „Tatort Mund“ — 3D layer (primitives only, no external models, no textures).
// Every motion is a pure function of t (and the cues in data.js). Studio environment light + physical
// materials as in Folge 5.
//   legs  — Ben's legs, this time in GOLD stockings (he lost the bet) — intro + ending
//   mouth — dental model: lower arch + tongue + inner-cheek walls, the denture as hinged upper arch; lamp; white plaques + redness (Soor);
//           the denture comes out; dry ↔ moist mucosa. Dark version for the cold open (Tatort)
//   head  — clay head in profile: ear, cheek, parotid gland (Ohrspeicheldrüse) + its duct to the mouth,
//           nasal cannula with oxygen; swelling in front of the ear, saliva flow, bacteria, chewing
//   kit   — Spurensicherung tray: gloves, small lamp, spatula; later denture + brush, tea with lemon, gum
//   praev — the five prevention steps: switches between mouth / kit / head under the 2D list
import { createWorld, P, lerp, clamp } from "./clay3d.js";

const C = window.CUES;
const W = createWorld();
const { THREE, add, clay, cyl, sphere, box, tube } = W;
const win = (t, a, b, d = 0.5) => P(t, a, d) * (1 - P(t, b - d, d)); // 0→1→0 inside [a, b]
const el = (id) => document.getElementById(id);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);

/* ================================================================== environment (IBL) */
// A softbox studio built from emissive panels, prefiltered once with PMREM → scene.environment.
const envTex = (() => {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0xb9b1a3);
  const box = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: 0xcfc6b6, side: THREE.BackSide }));
  box.position.y = 4;
  room.add(box);
  const panel = (w, h, pos, rot, hex, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.rotation.set(...rot);
    room.add(m);
  };
  panel(8, 4, [0, 9.8, 0], [Math.PI / 2, 0, 0], 0xffffff, 3.2); // top softbox
  panel(5, 5, [8, 4, 5], [0, -Math.PI / 3, 0], 0xfff3e2, 4.0); // warm key
  panel(4, 6, [-9.5, 4, -2], [0, Math.PI / 2, 0], 0xd8fff0, 1.8); // mint fill
  panel(12, 1.2, [0, 2, -9.8], [0, 0, 0], 0xffffff, 1.4); // back strip
  const pm = new THREE.PMREMGenerator(W.renderer);
  const rt = pm.fromScene(room, 0.03);
  pm.dispose();
  return rt.texture;
})();
function scene3d(bg = 0xf1ebde) {
  const s = W.studioScene(bg);
  s.environment = envTex;
  s.environmentIntensity = 0.55;
  s.children.forEach((o) => {
    if (o.isHemisphereLight) o.intensity = 0.75;
    if (o.isDirectionalLight && o.castShadow) o.intensity = 1.9;
  });
  return s;
}

/* ================================================================== materials */
const skinMat = (hex = 0xefc3a1, o = {}) => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.5, sheen: 0.6, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xffd6c2), clearcoat: 0.08, clearcoatRoughness: 0.55, emissive: 0xff5a2b, emissiveIntensity: 0, ...o });
const boneMat = () => new THREE.MeshPhysicalMaterial({ color: 0xe2cca2, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5, emissive: 0xd9362b, emissiveIntensity: 0 });
const cartMat = () => new THREE.MeshPhysicalMaterial({ color: 0xcfe6ee, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.12, transmission: 0.15, thickness: 0.05 });
const muscleMat = () => new THREE.MeshPhysicalMaterial({ color: 0xb2433b, roughness: 0.45, sheen: 0.8, sheenColor: new THREE.Color(0xff9a8a), clearcoat: 0.3, clearcoatRoughness: 0.35, emissive: 0xd9362b, emissiveIntensity: 0 });
const fabric = (hex, o = {}) => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.92, sheen: 1, sheenRoughness: 0.7, sheenColor: new THREE.Color(0xffffff), ...o });
const metal = (hex = 0xc9ced3) => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.32, metalness: 0.85 });
const RED = new THREE.Color(0xd9362b), MINT = new THREE.Color(0x2ecc91);

// capsule stretched between two points (muscles, bones)
function between(mesh, a, b, r) {
  const d = b.clone().sub(a), len = d.length();
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, d.normalize());
  mesh.scale.set(r, mesh.geometry.type === "SphereGeometry" ? len / 2 : len, r);
}
const unitCapsule = () => new THREE.CapsuleGeometry(1, 1, 12, 32).scale(1, 0.5, 1).translate(0, 0, 0); // length ≈ 1 + 2r; scaled per use
// rounded slab (mattress, pillow, padding): extruded rounded rectangle, centred
function slab(w, d, h, r, bevel = 0.04) {
  const s = new THREE.Shape();
  const x = -w / 2 + r, y = -d / 2 + r, ww = w - 2 * r, dd = d - 2 * r;
  s.moveTo(x, y - r + r); s.absarc(x, y, r, Math.PI, 1.5 * Math.PI); s.lineTo(x + ww, y - r); s.absarc(x + ww, y, r, 1.5 * Math.PI, 2 * Math.PI);
  s.lineTo(x + ww + r, y + dd); s.absarc(x + ww, y + dd, r, 0, 0.5 * Math.PI); s.lineTo(x, y + dd + r); s.absarc(x, y + dd, r, 0.5 * Math.PI, Math.PI);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 16 });
  g.translate(0, 0, -(h - 2 * bevel) / 2);
  g.rotateX(-Math.PI / 2);
  return g;
}

/* ================================================================== leg (from Folge 4, anatomical lathe) */
const PROF = [[0.001, 0.1], [0.052, 0.105], [0.062, 0.16], [0.066, 0.24], [0.085, 0.36], [0.118, 0.5], [0.138, 0.63], [0.132, 0.76], [0.115, 0.9], [0.106, 1.0], [0.112, 1.08], [0.13, 1.22], [0.165, 1.45], [0.198, 1.7], [0.218, 1.92], [0.001, 2.0]];
const bell = (y, c, w) => Math.exp(-((y - c) * (y - c)) / (2 * w * w));
function legShape(x, y, z) {
  const r = Math.hypot(x, z) || 1e-6, nx = x / r, nz = z / r;
  let k = 1;
  const back = Math.max(0, -nz), front = Math.max(0, nz), med = Math.max(0, -nx), lat = Math.max(0, nx);
  k += 0.3 * bell(y, 0.66, 0.15) * back * (0.75 + 0.35 * med);
  k += 0.08 * bell(y, 0.42, 0.12) * back;
  k -= 0.1 * bell(y, 0.6, 0.25) * front * (1 - Math.abs(nx));
  k += 0.2 * bell(y, 1.07, 0.045) * Math.pow(front, 3);
  k -= 0.08 * bell(y, 1.07, 0.05) * Math.pow(back, 2);
  k += 0.24 * bell(y, 0.16, 0.028) * Math.pow(lat, 4);
  k += 0.22 * bell(y, 0.19, 0.03) * Math.pow(med, 4);
  k += 0.07 * bell(y, 1.5, 0.3) * (back + front * 0.6) - 0.05 * bell(y, 1.5, 0.3) * Math.abs(nx);
  k += 0.1 * bell(y, 1.3, 0.12) * med;
  return k;
}
function deformLeg(geo, extra = 0) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = legShape(x, y, z) + extra;
    p.setXYZ(i, x * k, y, z * k);
  }
  geo.computeVertexNormals();
  return geo;
}
function latheFrom(prof, k = 1, y0 = -1, y1 = 9) {
  const sp = new THREE.SplineCurve(prof.filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => new THREE.Vector2(p[0] * k, p[1])));
  return new THREE.LatheGeometry(sp.getPoints(120), 96);
}
function footGeo() {
  const g = new THREE.SphereGeometry(1, 120, 80);
  const p = g.attributes.position;
  const sq = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  for (let i = 0; i < p.count; i++) {
    const sx = sq(p.getX(i), 0.62), sy = sq(p.getY(i), 0.8), sz = sq(p.getZ(i), 0.55);
    const Z = 0.08 + sz * 0.155;
    const u = (Z + 0.075) / 0.31;
    const half = 0.041 + 0.027 * ss(0, 0.72, u) - 0.007 * ss(0.78, 1, u);
    const top = 0.082 + 0.045 * ss(0, 0.22, u) - 0.087 * ss(0.25, 1, u);
    let Y = sy > 0 ? sy * top : sy * 0.012;
    if (sy < 0.2 && sx < 0 && u > 0.2 && u < 0.72) Y += 0.02 * Math.sin(((u - 0.2) / 0.52) * Math.PI) * Math.min(1, -sx * 1.4) * (1 - Math.max(0, sy) * 4);
    Y = Math.max(0.003, Y + 0.012);
    p.setXYZ(i, sx * half, Y, Z);
  }
  g.computeVertexNormals();
  return g;
}
const NAIL = new THREE.MeshPhysicalMaterial({ color: 0xf7ddd3, roughness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.2 });
// foot (+ toes) into a group whose origin is the ankle pivot (leg-local y = 0.15)
function buildFoot(parent, skin) {
  const piv = new THREE.Group();
  piv.position.y = 0.15;
  parent.add(piv);
  const fg = new THREE.Group();
  fg.scale.setScalar(1.3);
  fg.position.y = -0.15;
  piv.add(fg);
  const foot = add(fg, footGeo(), skin);
  const TOES = [[-0.038, 0.214, 0.02, 0.04], [-0.01, 0.222, 0.0128, 0.026], [0.012, 0.216, 0.0122, 0.024], [0.031, 0.205, 0.0115, 0.021], [0.048, 0.19, 0.0108, 0.017]];
  TOES.forEach(([x, z, r, l]) => {
    const tg = new THREE.Group();
    tg.position.set(x, r * 0.92 + 0.004, z);
    tg.rotation.set(0.1, x * 1.2, 0);
    fg.add(tg);
    const m = add(tg, new THREE.CapsuleGeometry(r, l, 8, 20), skin, [0, 0, l / 2], [Math.PI / 2, 0, 0]);
    m.scale.set(1.12, 0.84, 1);
    const tip = add(tg, sphere(r * 1.02, 24, 16), skin, [0, -r * 0.1, l + r * 0.1]);
    tip.scale.set(1.08, 0.82, 0.92);
    const nail = add(tg, sphere(r * 0.74, 24, 12), NAIL, [0, r * 0.6, l + r * 0.02], [0.28, 0, 0], { cast: false });
    nail.scale.set(1, 0.26, 0.92);
  });
  return { piv, fg, foot };
}

const SH = window.SHOTS;
const hold = (t, a, b) => (t >= a && t < b ? 1 : 0);
const smooth = (t, a, b) => clamp((t - a) / (b - a));

/* ================================================================== LEGS (intro + ending): gold stockings */
const legsScene = scene3d();
const LS = {};
{
  add(legsScene, cyl(0.85, 0.06, 96), new THREE.MeshPhysicalMaterial({ color: 0xf3e6c4, roughness: 0.5, clearcoat: 0.4 }), [0, 0.03, 0]);
  LS.g = new THREE.Group();
  legsScene.add(LS.g);
  const skin = skinMat(0xe9b896);
  const mts = fabric(0xf2c23a, { sheenColor: new THREE.Color(0xfff2c0), roughness: 0.78 });
  const band = new THREE.MeshPhysicalMaterial({ color: 0xf6f2e9, roughness: 0.6, sheen: 1 });
  [-1, 1].forEach((side) => {
    const g = new THREE.Group();
    g.position.set(side * 0.21, 0.06, 0);
    g.rotation.y = side * 0.12;
    LS.g.add(g);
    const inner = new THREE.Group();
    inner.scale.set(side < 0 ? -1.06 : 1.06, 1, 1.06); // a little sturdier than Nora's
    g.add(inner);
    add(inner, deformLeg(latheFrom(PROF)), skin);
    const ft = buildFoot(inner, skin);
    add(inner, deformLeg(latheFrom(PROF.slice(1, -2), 1.035, 0.1, 1.82), 0.012), mts, [0, 0, 0], [0, 0, 0], { cast: false });
    const fc = add(ft.fg, footGeo(), mts, [0, 0, -0.004], [0, 0, 0], { cast: false });
    fc.scale.set(1.08, 1.06, 0.9);
    add(inner, new THREE.TorusGeometry(0.205, 0.016, 12, 72), band, [0, 1.8, 0.01], [Math.PI / 2, 0, 0]).scale.set(1.05, 1.18, 1);
  });
}
function renderLegs(t, shot) {
  LS.g.rotation.y = -0.45 + (t - shot.a) * 0.05;
  const keys = shot.id === "legs"
    ? [{ t: 0, p: [1.0, 1.1, 4.9], l: [0, 1.0, 0], o: 420 }, { t: C.warm, p: [0.7, 0.6, 3.2], l: [0, 0.5, 0.05], o: 420, d: 3 }]
    : [{ t: 0, p: [1.0, 1.1, 4.9], l: [0, 1.0, 0], o: 0 }, { t: C.stehen, p: [0.8, 0.8, 3.9], l: [0, 0.8, 0], o: 0, d: 3 }];
  W.applyCam(W.camAt(keys, t), t, 0.03);
  W.pin(el("pin-gold"), [-0.34, 0.95, 0.1]);
  W.renderer.render(legsScene, W.camera);
}

/* ================================================================== MOUTH (cold open, Befund, Soor, prevention) */
// A dental model (like the jaw model at the dentist), seen from the front and a little above: the lower
// arch (gum + natural teeth) with the tongue lying inside it, short inner-cheek walls left and right,
// and the upper arch = Frau Weber's full denture (pink palate plate + teeth) on a hinge at the back —
// it opens like the model's jaw and comes out completely. No face, no lips: a clinical object.
const mouthScene = scene3d(0xf1ebde);
const M = {};
{
  M.root = new THREE.Group();
  M.root.position.set(0, 1.2, 0);
  mouthScene.add(M.root);
  const RX = 0.74, RZ = 0.8, WID = 0.3, A0 = Math.PI * 0.6;
  // horseshoe (or full plate) in the xz plane, thickness along +y from 0
  function arch(full, depth = 0.05) {
    const s = new THREE.Shape();
    const N = 48;
    for (let i = 0; i <= N; i++) {
      const a = -A0 + (2 * A0 * i) / N;
      const x = Math.sin(a) * RX, y = -Math.cos(a) * RZ;
      i === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
    }
    if (!full) for (let i = N; i >= 0; i--) {
      const a = -A0 + (2 * A0 * i) / N;
      s.lineTo(Math.sin(a) * (RX - WID), -Math.cos(a) * (RZ - WID));
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.06, bevelSegments: 8, curveSegments: 24 });
    g.rotateX(-Math.PI / 2); // shape y → −z (front = +z), extrusion → +y
    return g;
  }
  const tooth = new THREE.MeshPhysicalMaterial({ color: 0xf7f3ea, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const toothGeo = new THREE.CapsuleGeometry(0.05, 0.06, 6, 16);
  function teeth(parent, y, down) {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = -A0 * 0.9 + (1.8 * A0 * i) / (n - 1);
      const back = Math.min(1, Math.abs(a) / (A0 * 0.9));
      const m = add(parent, toothGeo, tooth, [Math.sin(a) * (RX - WID / 2), y, Math.cos(a) * (RZ - WID / 2)]);
      m.rotation.y = a;
      m.scale.set(0.9 + back * 0.55, down ? 1.05 - back * 0.25 : 0.95 - back * 0.25, 0.75 + back * 0.55);
    }
  }
  // pedestal (model base)
  add(M.root, cyl(1.08, 0.08, 96), new THREE.MeshPhysicalMaterial({ color: 0xf3ece0, roughness: 0.45, clearcoat: 0.5 }), [0, -0.62, -0.05]);
  // lower jaw: gum arch, mouth floor, tongue, natural teeth, inner-cheek walls
  M.gumMat = new THREE.MeshPhysicalMaterial({ color: 0xe0868f, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25, sheen: 0.4, sheenColor: new THREE.Color(0xffc4c4), emissive: 0xff2a1a, emissiveIntensity: 0 });
  M.muc = new THREE.MeshPhysicalMaterial({ color: 0xd06a72, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.4, side: THREE.DoubleSide, emissive: 0xff2a1a, emissiveIntensity: 0 });
  M.lower = new THREE.Group();
  M.lower.position.set(0, -0.5, 0);
  M.root.add(M.lower);
  add(M.lower, arch(false), M.gumMat);
  const floor = add(M.lower, cyl(0.5, 0.06, 64), M.muc, [0, 0.0, -0.08], [0, 0, 0], { cast: false });
  floor.scale.set(1, 1, 1.1);
  M.tongueMat = new THREE.MeshPhysicalMaterial({ color: 0xdc7c80, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.35, sheen: 0.6, sheenColor: new THREE.Color(0xffb7b0), emissive: 0xff2a1a, emissiveIntensity: 0 });
  // tongue: long and flat, tapered to the tip (front), with a shallow midline groove
  const tg = sphere(1, 96, 64);
  {
    const q = tg.attributes.position;
    for (let i = 0; i < q.count; i++) {
      let x = q.getX(i), y = q.getY(i), z = q.getZ(i);
      x *= 1 - 0.28 * Math.max(0, z);
      if (y > 0) y *= 1 - 0.45 * Math.exp(-((x / 0.16) ** 2)) * (0.4 + 0.6 * (1 - Math.abs(z)));
      q.setXYZ(i, x, y, z);
    }
    tg.computeVertexNormals();
  }
  M.tongue = add(M.lower, tg, M.tongueMat, [0, 0.06, -0.04]);
  M.tongue.scale.set(0.34, 0.1, 0.5);
  teeth(M.lower, 0.15, false);
  // inner cheeks: two thick, soft tissue walls hugging the back teeth (annulus sectors, rounded)
  M.cheek = new THREE.MeshPhysicalMaterial({ color: 0xe39a9c, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.35, sheen: 0.5, sheenColor: new THREE.Color(0xffc8c0), emissive: 0xff2a1a, emissiveIntensity: 0 });
  [-1, 1].forEach((side) => {
    const sh = new THREE.Shape(), N = 24, c = side * Math.PI / 2, h = 0.6;
    for (let i = 0; i <= N; i++) { const a = c - h + (2 * h * i) / N; i ? sh.lineTo(Math.sin(a) * 1.03, -Math.cos(a) * 0.99) : sh.moveTo(Math.sin(a) * 1.03, -Math.cos(a) * 0.99); }
    for (let i = N; i >= 0; i--) { const a = c - h + (2 * h * i) / N; sh.lineTo(Math.sin(a) * 0.94, -Math.cos(a) * 0.9); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 8, curveSegments: 24 });
    g.rotateX(-Math.PI / 2);
    // each wall leans outwards a little (pivot at its base) so its inner side faces the camera
    const piv = new THREE.Group();
    piv.position.set(side * 1.0, 0, 0);
    piv.rotation.z = -side * 0.45;
    M.lower.add(piv);
    add(piv, g, M.cheek, [-side * 1.0, 0.0, -0.05], [0, 0, 0], { cast: false });
    M["cheek" + (side < 0 ? "L" : "R")] = piv;
  });
  // upper jaw = the full denture, on a hinge at the back of the model
  M.hinge = new THREE.Group();
  M.hinge.position.set(0, -0.06, -0.42);
  M.root.add(M.hinge);
  M.denture = new THREE.Group();
  M.hinge.add(M.denture);
  const plate = add(M.denture, arch(true, 0.06), M.gumMat, [0, 0, 0.42]);
  plate.scale.set(1, 1, 1);
  teeth(M.denture, -0.06, true);
  M.denture.children.slice(1).forEach((m) => (m.position.z += 0.42));
  // white plaques (Soor): on the tongue and on the inner cheeks, each with a red halo
  const plq = new THREE.MeshPhysicalMaterial({ color: 0xfbfaf4, roughness: 0.95, emissive: 0xffffff, emissiveIntensity: 0.18 });
  const halo = new THREE.MeshPhysicalMaterial({ color: 0xe0303a, roughness: 0.6, transparent: true, opacity: 0.6 });
  M.spots = [];
  const tongueY = (x, z) => 0.06 + 0.1 * Math.sqrt(Math.max(0, 1 - (x / 0.3) ** 2 - ((z + 0.04) / 0.5) ** 2));
  const SP = [
    [-0.12, -0.02, 0.05], [0.09, 0.1, 0.04], [0.14, -0.17, 0.045], [-0.05, -0.3, 0.04], [0.0, 0.24, 0.03], [-0.15, 0.15, 0.03],
    ["L", 0.25, -0.02, 0.062], ["L", 0.17, -0.32, 0.045], ["L", 0.29, 0.26, 0.04], ["R", 0.26, 0.04, 0.058], ["R", 0.16, -0.28, 0.045], ["R", 0.29, 0.3, 0.036],
  ];
  SP.forEach((e, i) => {
    const g = new THREE.Group();
    let r;
    if (typeof e[0] === "string") {
      const side = e[0] === "L" ? -1 : 1, z = e[2] - 0.05;
      r = e[3];
      const ang = Math.acos(Math.max(-1, Math.min(1, -z / 0.86)));
      g.position.set(side * Math.sin(ang) * 0.9 - side * 1.0, e[1], z);
      g.rotation.set(0, -side * (Math.PI / 2 - ang) * 0.8, side * Math.PI / 2); // local up → towards the centre
    } else {
      const [x, z] = e;
      r = e[2];
      g.position.set(x, tongueY(x, z) - 0.008, z);
    }
    (typeof e[0] === "string" ? M["cheek" + e[0]] : M.lower).add(g);
    r *= 1.4;
    const h = add(g, new THREE.CircleGeometry(r * 1.6, 40), halo, [0, 0.002, 0], [-Math.PI / 2, 0, 0], { cast: false });
    h.scale.set(1.25, 0.85, 1);
    const s = add(g, sphere(r, 24, 12), plq, [0, 0.004, 0], [0, i * 0.7, 0], { cast: false });
    M.spots.push({ g, h, s, d: i * 0.14 });
  });
  // the lamp: a warm spotlight onto the model + a visible soft beam cone
  M.spot = new THREE.SpotLight(0xfff1c8, 0, 8, 0.32, 0.6, 1.2);
  mouthScene.add(M.spot, M.spot.target);
  M.beamMat = new THREE.MeshBasicMaterial({ color: 0xfff3c9, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  M.beam = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.4, 48, 1, true), M.beamMat);
  mouthScene.add(M.beam);
  M.amb = mouthScene.children.filter((o) => o.isLight && o !== M.spot);
  M.ambI = M.amb.map((o) => o.intensity);
  M.bgLight = new THREE.Color(0xf1ebde);
  M.bgDark = new THREE.Color(0x14201b);
}
function beamTo(from, to) {
  const d = to.clone().sub(from), len = d.length();
  M.beam.position.copy(from).add(to).multiplyScalar(0.5);
  M.beam.quaternion.setFromUnitVectors(UP, d.normalize().negate());
  M.beam.scale.set(1, len / 3.4, 1);
}
function renderMouth(t, shot, opt = {}) {
  const id = shot.id;
  const cold = id === "cold";
  // darkness (cold open): the room is dark, only the lamp sweeps
  const dark = cold ? 1 - P(t, C.c_krimi, 1.2) * 0.55 : 0;
  mouthScene.background.copy(M.bgLight).lerp(M.bgDark, dark);
  M.amb.forEach((o, i) => (o.intensity = M.ambI[i] * (1 - dark * 0.88)));
  mouthScene.environmentIntensity = 0.55 * (1 - dark * 0.85);
  // lamp
  let lamp = 0, sweep = 0;
  if (cold) { lamp = P(t, 0.4, 0.8); sweep = Math.sin(t * 0.9) * 0.6 * (1 - P(t, C.c_opfer, 1.2)); }
  else if (id === "befund") lamp = P(t, C.lampe_an, 0.5);
  else if (id === "soor") lamp = 1 - P(t, C.teufel, 1);
  else if (opt.lamp) lamp = opt.lamp;
  M.spot.intensity = lamp * 60;
  const from = V3(1.6 + sweep, 3.0, 3.0), to = V3(sweep * 0.6, 0.8, -0.05);
  M.spot.position.copy(from);
  M.spot.target.position.copy(to);
  beamTo(from, to);
  M.beamMat.opacity = lamp * dark * 0.12;
  // denture out ("Prothese raus") — and in praev the denture is cleaned on the tray (kit)
  let out = 0;
  if (id === "befund") out = P(t, C.befund + 0.4, 1.1);
  if (id === "soor" || opt.noDenture) out = 1;
  M.hinge.rotation.x = (cold ? -0.55 : -0.3) - out * 0.5;
  M.denture.position.set(out * 1.5, out * 0.9, out * 1.4);
  M.denture.rotation.x = out * 0.4;
  M.denture.visible = out < 0.98;
  // Soor: plaques + redness
  let plaque = 0;
  if (id === "cold") plaque = 0.85;
  if (id === "befund") plaque = P(t, C.belege, 1.4);
  if (id === "soor") plaque = 1;
  const red = id === "befund" ? P(t, C.geroetet, 1) : id === "soor" ? 1 : id === "cold" ? 0.6 : 0;
  M.spots.forEach((s, i) => {
    const k = clamp(plaque * 1.6 - s.d * 0.6);
    s.g.visible = k > 0.01;
    s.s.scale.setScalar(1);
    s.s.scale.set((1.2 - (i % 3) * 0.15) * k, 0.28 * k, (0.9 + (i % 2) * 0.25) * k);
    s.h.material.opacity = 0.55 * red;
    s.h.visible = red > 0.01 && k > 0.01;
  });
  M.muc.emissiveIntensity = 0.12 * red;
  M.cheek.emissiveIntensity = 0.1 * red;
  M.gumMat.emissiveIntensity = 0.06 * red;
  M.tongueMat.emissiveIntensity = 0.1 * red;
  // dry ↔ moist mucosa
  const moist = opt.moist !== undefined ? opt.moist : id === "soor" ? 1 - P(t, C.trocken, 1.2) * 0.85 : 0.55;
  M.muc.clearcoat = M.tongueMat.clearcoat = M.cheek.clearcoat = 0.05 + moist;
  M.muc.roughness = M.tongueMat.roughness = M.cheek.roughness = 0.75 - moist * 0.45;
  // camera
  let keys;
  if (cold) keys = [{ t: 0, p: [0.7, 2.9, 4.4], l: [0, 0.85, 0], o: 0, f: 30 }, { t: C.c_opfer, p: [0.3, 2.5, 2.9], l: [0, 0.8, -0.05], o: 0, f: 30, d: 3 }, { t: C.c_krimi, p: [0.6, 2.7, 3.8], l: [0, 0.85, 0], o: 0, f: 30, d: 2 }];
  else if (id === "befund") keys = [{ t: 0, p: [0.5, 2.8, 4.0], l: [0, 1.15, 0], o: 360 }, { t: C.belege, p: [0.3, 3.0, 3.6], l: [0, 0.8, -0.05], o: 360, d: 2.5 }];
  else if (id === "soor") keys = [{ t: 0, p: [0.3, 3.0, 3.6], l: [0, 0.8, -0.05], o: 360 }, { t: C.typisch, p: [0.4, 2.7, 3.6], l: [0, 0.85, 0], o: 380, d: 2.5 }];
  else keys = opt.keys || [{ t: 0, p: [0.4, 2.7, 3.6], l: [0, 0.85, 0], o: -420 }];
  W.applyCam(W.camAt(keys, t), t, 0.02);
  W.pin(el("pin-zunge"), [0.05, 0.95, 0.0]);
  M.root.updateMatrixWorld(true);
  W.pin(el("pin-wange"), M.spots[6].g.getWorldPosition(V3(0, 0, 0)).toArray());
  W.pin(el("pin-prothese"), M.denture.localToWorld(V3(0.0, 0.05, 1.2)).toArray());
  W.renderer.render(mouthScene, W.camera);
}

/* ================================================================== HEAD (Fallakte, Parotitis, Motiv, prevention) */
// Clay head in profile looking to +x; the patient's LEFT side faces the camera (−z).
const headScene = scene3d(0xe4ece6);
const HD = {};
{
  HD.root = new THREE.Group();
  HD.root.position.set(0, 1.45, 0);
  headScene.add(HD.root);
  HD.skin = skinMat(0xe8b896, { transparent: true, opacity: 1 });
  const skin = HD.skin;
  // cranium + face + jaw (the jaw is its own group: chewing)
  const cran = add(HD.root, sphere(0.5, 96, 64), skin, [-0.04, 0.16, 0]);
  cran.scale.set(1.08, 1.02, 0.92);
  const face = add(HD.root, sphere(0.42, 96, 64), skin, [0.14, -0.05, 0]);
  face.scale.set(0.9, 1.05, 0.88);
  HD.jaw = new THREE.Group();
  HD.jaw.position.set(-0.08, -0.12, 0); // hinge in front of the ear
  HD.root.add(HD.jaw);
  const chin = add(HD.jaw, sphere(0.3, 64, 48), skin, [0.28, -0.24, 0]);
  chin.scale.set(1.0, 0.75, 1.15);
  add(HD.root, cyl(0.2, 0.7, 48), skin, [-0.08, -0.62, 0], [0, 0, 0.12]);
  // nose, lips, closed eye, brow
  const nose = add(HD.root, new THREE.ConeGeometry(0.075, 0.2, 32), skin, [0.53, 0.02, 0], [0, 0, -Math.PI / 2 - 0.35]);
  nose.scale.set(1, 1, 1.25);
  add(HD.root, sphere(0.06, 24, 16), skin, [0.56, -0.04, 0]).scale.set(1, 0.8, 1.5);
  const lip = new THREE.MeshPhysicalMaterial({ color: 0xc9786f, roughness: 0.4, clearcoat: 0.4 });
  add(HD.root, new THREE.CapsuleGeometry(0.035, 0.16, 8, 16), lip, [0.49, -0.2, 0], [Math.PI / 2, 0, 0]);
  add(HD.jaw, new THREE.CapsuleGeometry(0.035, 0.15, 8, 16), lip, [0.56, -0.15, 0], [Math.PI / 2, 0, 0]);
  const lid = new THREE.MeshStandardMaterial({ color: 0x6d4f3f, roughness: 0.8 });
  add(HD.root, new THREE.TorusGeometry(0.055, 0.01, 8, 24, Math.PI), lid, [0.36, 0.12, -0.27], [0, -0.55, Math.PI]);
  // ear (left, facing the camera) — a flattened torus + lobe
  const ear = add(HD.root, new THREE.TorusGeometry(0.085, 0.035, 16, 48), skin, [-0.16, 0.02, -0.43], [0, 0.25, 0]);
  ear.scale.set(0.8, 1.3, 1);
  add(HD.root, sphere(0.04, 16, 12), skin, [-0.16, -0.11, -0.43]);
  // hair cap (silver)
  const hair = new THREE.MeshPhysicalMaterial({ color: 0xd9d6d0, roughness: 0.65, sheen: 1, sheenColor: new THREE.Color(0xffffff) });
  const cap = add(HD.root, new THREE.SphereGeometry(0.53, 96, 48, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, [-0.1, 0.17, 0], [0, 0, 0.55]);
  cap.scale.set(1.06, 1, 0.97);
  // parotid gland (in front of and below the ear) — visible through the skin in x-ray moments
  HD.glMat = new THREE.MeshPhysicalMaterial({ color: 0xe9a36b, roughness: 0.45, clearcoat: 0.5, emissive: 0xd9362b, emissiveIntensity: 0, transparent: true, opacity: 0 });
  HD.gland = add(HD.root, sphere(0.13, 48, 32), HD.glMat, [-0.04, -0.12, -0.33], [0, 0, 0], { cast: false });
  HD.gland.scale.set(0.8, 1.25, 0.55);
  // swelling of the cheek in front of the ear
  HD.swell = add(HD.root, sphere(0.2, 64, 48), skin, [-0.02, -0.12, -0.3]);
  HD.swell.scale.set(0.01, 0.01, 0.01);
  // duct from the gland to the mouth (inside the cheek), saliva drops, bacteria
  HD.duct = new THREE.CatmullRomCurve3([V3(0.0, -0.1, -0.33), V3(0.17, -0.12, -0.33), V3(0.32, -0.16, -0.27), V3(0.42, -0.19, -0.16)]);
  HD.ductMat = new THREE.MeshPhysicalMaterial({ color: 0xf0c49a, roughness: 0.4, transparent: true, opacity: 0 });
  add(HD.root, new THREE.TubeGeometry(HD.duct, 48, 0.014, 10), HD.ductMat, [0, 0, 0], [0, 0, 0], { cast: false });
  const saliva = new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, roughness: 0.05, clearcoat: 1, transmission: 0.3, transparent: true, opacity: 0.95, emissive: 0x4fb4ff, emissiveIntensity: 0.4 });
  HD.drops = [];
  for (let i = 0; i < 14; i++) HD.drops.push(add(HD.root, sphere(0.022, 16, 12), saliva, [0, 0, 0], [0, 0, 0], { cast: false }));
  const bact = new THREE.MeshPhysicalMaterial({ color: 0x5f9e3a, roughness: 0.6, emissive: 0x3a7d1e, emissiveIntensity: 0.25 });
  HD.bact = [];
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39996, r = 0.05 + (i % 4) * 0.025;
    const b = add(HD.root, new THREE.CapsuleGeometry(0.014, 0.03, 4, 10), bact, [-0.04 + Math.cos(a) * r * 0.8, -0.12 + Math.sin(a) * r * 1.3, -0.4 - (i % 3) * 0.01], [0, 0, a], { cast: false });
    HD.bact.push(b);
  }
  // nasal cannula (oxygen): tube over the ear, across the cheek to the nose, O2 dots flowing in
  HD.can = new THREE.CatmullRomCurve3([V3(-0.4, -0.55, -0.2), V3(-0.22, 0.12, -0.47), V3(-0.1, 0.1, -0.46), V3(0.2, -0.03, -0.38), V3(0.45, -0.06, -0.12), V3(0.52, -0.08, -0.05)]);
  const canMat = new THREE.MeshPhysicalMaterial({ color: 0xcfeef5, roughness: 0.15, transmission: 0.4, thickness: 0.02, clearcoat: 1 });
  add(HD.root, new THREE.TubeGeometry(HD.can, 120, 0.016, 12), canMat, [0, 0, 0], [0, 0, 0], { cast: false });
  const o2 = new THREE.MeshBasicMaterial({ color: 0x9fe3ff, transparent: true, opacity: 0 });
  HD.o2 = [];
  for (let i = 0; i < 10; i++) HD.o2.push(add(HD.root, sphere(0.014, 12, 8), o2, [0, 0, 0], [0, 0, 0], { cast: false }));
  HD.o2Mat = o2;
  // pillow behind the head (she lies in bed)
  add(headScene, slab(1.6, 1.0, 0.32, 0.14), fabric(0xf6f2e9), [-0.45, 0.85, 0], [0, 0, 0.1]);
}
function renderHead(t, shot, opt = {}) {
  const id = shot.id;
  // x-ray: skin turns translucent so the gland and its duct show
  let xray = 0, swell = 0, inflamed = 0, flow = 0.5, bacteria = 0, chew = 0, o2 = 0;
  if (id === "fall") { o2 = P(t, C.sauer, 0.8); }
  if (id === "paro") {
    swell = P(t, C.linke, 1.4);
    xray = P(t, C.druese, 1) * 0.7;
    inflamed = P(t, C.p_def, 1);
    flow = 0.5 - P(t, C.speichel1, 1.2) * 0.42;
    bacteria = P(t, C.bakt1, 1.5);
    o2 = 0.6;
  }
  if (id === "motiv") {
    swell = 1; inflamed = 0.6; xray = 0.55;
    o2 = win(t, C.m2, C.m3, 0.6);
    flow = C.kauen <= t ? 0.12 + 0.7 * win(t, C.kauen, C.nicht_kaut, 0.5) : 0.12;
    bacteria = t >= C.ohne ? 1 : t >= C.nicht_kaut ? 0.5 + 0.5 * P(t, C.nicht_kaut + 1.5, 2) : 0.6;
    chew = win(t, C.kauen, C.nicht_kaut, 0.5);
  }
  if (opt.prev) { xray = 0.65; swell = 0.4 * (1 - P(t, C.arbeitet, 2.5)); inflamed = 0.5 * (1 - P(t, C.arbeitet, 2.5)); flow = 0.3 + 0.6 * P(t, C.saures, 1); bacteria = 0.4 * (1 - P(t, C.saures + 1, 2)); chew = win(t, C.kaut, C.haengt + 1.5, 0.5); }
  HD.skin.opacity = 1 - xray * 0.5;
  HD.skin.depthWrite = xray < 0.05;
  HD.glMat.opacity = xray > 0.01 ? 0.25 + xray : 0;
  const pulse = opt.prev ? 1 + 0.06 * Math.sin(t * 6) * P(t, C.saures, 1) : 1;
  HD.gland.scale.set(0.8 * (1 + swell * 0.25) * pulse, 1.25 * (1 + swell * 0.25) * pulse, 0.55 * (1 + swell * 0.25));
  HD.glMat.emissiveIntensity = inflamed * (0.45 + 0.15 * Math.sin(t * 4));
  HD.glMat.color.setHex(inflamed > 0.3 ? 0xe6866b : 0xe9a36b);
  const s = 0.01 + swell;
  HD.swell.scale.set(0.55 * s, 0.8 * s, 0.32 * s);
  HD.skin.emissiveIntensity = 0;
  HD.ductMat.opacity = xray > 0.01 ? 0.4 + xray * 0.5 : 0;
  // saliva drops along the duct (gland → mouth); speed + density follow the flow
  HD.drops.forEach((d, i) => {
    const on = i / HD.drops.length < flow * 1.1 && xray > 0.05;
    d.visible = on;
    if (!on) return;
    const u = (t * (0.15 + flow * 0.4) + i / HD.drops.length) % 1;
    d.position.copy(HD.duct.getPoint(u));
  });
  HD.bact.forEach((b, i) => {
    const k = clamp(bacteria * 1.4 - (i / HD.bact.length) * 0.6);
    b.visible = k > 0.02 && xray > 0.05;
    b.scale.setScalar(k);
    b.rotation.z = i * 2.4 + t * 0.6;
  });
  // chewing: the jaw opens/closes
  HD.jaw.rotation.z = -chew * (0.06 + 0.06 * Math.sin(t * 7.5));
  // oxygen dots along the cannula into the nose
  HD.o2Mat.opacity = o2 * 0.9;
  HD.o2.forEach((d, i) => {
    d.visible = o2 > 0.02;
    const u = 0.35 + ((t * 0.22 + i / HD.o2.length) % 1) * 0.65;
    d.position.copy(HD.can.getPoint(u));
  });
  // camera: from the patient's left, slightly front
  let keys;
  if (id === "fall") keys = [{ t: 0, p: [1.3, 1.75, -3.6], l: [0.05, 1.42, 0], o: 360 }, { t: C.sauer, p: [1.0, 1.6, -2.6], l: [0.15, 1.4, -0.1], o: 360, d: 2.5 }, { t: C.prothese, p: [1.4, 1.75, -3.6], l: [0.05, 1.42, 0], o: 360, d: 2.5 }];
  else if (id === "paro") keys = [{ t: 0, p: [1.2, 1.65, -3.4], l: [0.05, 1.4, 0], o: 360 }, { t: C.ohr, p: [0.55, 1.45, -2.3], l: [0.0, 1.33, -0.25], o: 360, d: 2.5 }, { t: C.bande, p: [1.0, 1.6, -3.1], l: [0.05, 1.38, 0], o: 360, d: 2 }];
  else if (id === "motiv") keys = [{ t: 0, p: [1.1, 1.6, -3.3], l: [0.05, 1.38, -0.1], o: -680 }, { t: C.kauen, p: [0.6, 1.45, -2.4], l: [0.05, 1.33, -0.25], o: -680, d: 2 }, { t: C.m4, p: [1.1, 1.6, -3.3], l: [0.05, 1.38, -0.1], o: -680, d: 2 }];
  else keys = opt.keys || [{ t: 0, p: [0.8, 1.5, -2.8], l: [0.05, 1.36, -0.2], o: -420 }];
  W.applyCam(W.camAt(keys, t), t, 0.02);
  W.pin(el("pin-druese"), [-0.04, 1.33, -0.45]);
  W.pin(el("pin-nasen"), [0.45, 1.39, -0.12]);
  W.pin(el("pin-backe"), [-0.02, 1.3, -0.5]);
  W.renderer.render(headScene, W.camera);
}

/* ================================================================== KIT (Spurensicherung, prevention props) */
const kitScene = scene3d();
const KT = {};
{
  KT.tray = add(kitScene, slab(2.4, 1.5, 0.08, 0.12), new THREE.MeshPhysicalMaterial({ color: 0xe3e7ea, roughness: 0.3, metalness: 0.4, clearcoat: 0.6 }), [0, 0.04, 0]);
  // glove (mint nitrile): palm + 4 fingers + thumb, lying flat
  const nitrile = new THREE.MeshPhysicalMaterial({ color: 0x7fd8c0, roughness: 0.35, clearcoat: 0.6, sheen: 0.4 });
  function glove(x, z, ry) {
    const g = new THREE.Group();
    g.position.set(x, 0.1, z);
    g.rotation.y = ry;
    kitScene.add(g);
    const palm = add(g, sphere(0.16, 32, 16), nitrile);
    palm.scale.set(1.0, 0.22, 1.2);
    [-0.09, -0.03, 0.03, 0.09].forEach((fx, i) => add(g, new THREE.CapsuleGeometry(0.03, 0.13 + (i === 1 || i === 2 ? 0.03 : 0), 6, 12), nitrile, [fx, 0.0, -0.27 - (i === 1 || i === 2 ? 0.015 : 0)], [Math.PI / 2, 0, 0]).scale.set(1, 1, 0.6));
    add(g, new THREE.CapsuleGeometry(0.032, 0.1, 6, 12), nitrile, [0.17, 0, -0.06], [Math.PI / 2, 0, 0.7]).scale.set(1, 1, 0.6);
    const cuff = add(g, cyl(0.15, 0.16, 32), nitrile, [0, 0, 0.24], [Math.PI / 2, 0, 0]);
    cuff.scale.set(1, 1, 0.25);
    return g;
  }
  KT.glove = new THREE.Group();
  kitScene.add(KT.glove);
  KT.g1 = glove(-0.75, 0.05, 0.25);
  KT.g2 = glove(-0.45, 0.18, -0.1);
  // small lamp (pen light): metal body, black cap, a glowing tip
  KT.lamp = new THREE.Group();
  kitScene.add(KT.lamp);
  add(KT.lamp, cyl(0.045, 0.62, 32), metal(0x9aa3ab), [0, 0, 0], [0, 0, Math.PI / 2]);
  add(KT.lamp, cyl(0.05, 0.08, 32), new THREE.MeshStandardMaterial({ color: 0x2c3a34, roughness: 0.5 }), [-0.33, 0, 0], [0, 0, Math.PI / 2]);
  KT.tip = add(KT.lamp, sphere(0.04, 24, 12), W.glow(0xfff1c0, 0), [0.32, 0, 0]);
  add(KT.lamp, box(0.12, 0.012, 0.02), metal(0x6f7a83), [-0.1, 0.05, 0]);
  // wooden spatula
  const wood = new THREE.MeshPhysicalMaterial({ color: 0xdcc08e, roughness: 0.75, sheen: 0.3 });
  KT.spat = add(kitScene, new THREE.CapsuleGeometry(0.075, 0.9, 8, 24), wood, [0.55, 0.09, 0.3], [Math.PI / 2, 0, 1.2]);
  KT.spat.scale.set(1, 1, 0.12);
  // denture (upper) + toothbrush, for "Prothese reinigen"
  KT.dent = new THREE.Group();
  kitScene.add(KT.dent);
  const tooth = new THREE.MeshPhysicalMaterial({ color: 0xf7f3ea, roughness: 0.22, clearcoat: 0.8 });
  const gum = new THREE.MeshPhysicalMaterial({ color: 0xe08a93, roughness: 0.3, clearcoat: 0.9 });
  const tg = new THREE.CapsuleGeometry(0.05, 0.06, 6, 16);
  for (let i = 0; i < 10; i++) {
    const a = -1.05 + (2.1 * i) / 9;
    add(KT.dent, tg, tooth, [Math.sin(a) * 0.38, 0.13, Math.cos(a) * 0.32]).rotation.set(0, a, 0);
  }
  const plate = add(KT.dent, new THREE.TorusGeometry(0.36, 0.055, 16, 64, Math.PI * 0.72), gum, [0, 0.03, 0], [Math.PI / 2, 0, Math.PI * 0.14]);
  plate.scale.set(1.05, 0.9, 1);
  KT.dirt = add(KT.dent, sphere(0.09, 24, 12), new THREE.MeshStandardMaterial({ color: 0xf2efe0, roughness: 1, transparent: true, opacity: 0.9 }), [-0.2, 0.17, 0.2]);
  KT.dirt.scale.set(1.6, 0.25, 1);
  KT.brush = new THREE.Group();
  kitScene.add(KT.brush);
  add(KT.brush, new THREE.CapsuleGeometry(0.03, 0.75, 8, 16), new THREE.MeshPhysicalMaterial({ color: 0x2ecc91, roughness: 0.3, clearcoat: 0.8 }), [0, 0, 0], [0, 0, Math.PI / 2]);
  add(KT.brush, box(0.16, 0.09, 0.06), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), [0.38, -0.06, 0]);
  // tea cup with lemon, glass of water, chewing gum
  KT.drinks = new THREE.Group();
  kitScene.add(KT.drinks);
  const cer = new THREE.MeshPhysicalMaterial({ color: 0xf6f2e9, roughness: 0.25, clearcoat: 0.8 });
  const cup = add(KT.drinks, new THREE.CylinderGeometry(0.22, 0.17, 0.32, 48, 1, true), cer, [-0.5, 0.24, 0]);
  cup.material.side = THREE.DoubleSide;
  add(KT.drinks, cyl(0.17, 0.02, 48), cer, [-0.5, 0.09, 0]);
  add(KT.drinks, new THREE.TorusGeometry(0.09, 0.025, 12, 32), cer, [-0.28, 0.25, 0], [0, 0, 0]);
  add(KT.drinks, cyl(0.21, 0.01, 48), new THREE.MeshPhysicalMaterial({ color: 0xe0b347, roughness: 0.1, clearcoat: 1, transmission: 0.2 }), [-0.5, 0.36, 0]);
  const lemon = add(KT.drinks, cyl(0.12, 0.025, 48), new THREE.MeshPhysicalMaterial({ color: 0xf7e26b, roughness: 0.45, clearcoat: 0.6 }), [-0.53, 0.38, 0.02], [0.2, 0, 0.15]);
  add(KT.drinks, new THREE.TorusGeometry(0.12, 0.012, 8, 48), new THREE.MeshPhysicalMaterial({ color: 0xf2c400, roughness: 0.4 }), [-0.53, 0.385, 0.02], [Math.PI / 2 + 0.2, 0.15, 0]);
  KT.water = new THREE.Group();
  KT.drinks.add(KT.water);
  add(KT.water, new THREE.CylinderGeometry(0.15, 0.13, 0.42, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.02, transparent: true, opacity: 0.5, side: THREE.DoubleSide }), [0.3, 0.29, -0.15]);
  add(KT.water, cyl(0.135, 0.3, 48), new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.55 }), [0.3, 0.23, -0.15]);
  KT.gum = new THREE.Group();
  KT.drinks.add(KT.gum);
  const pack = add(KT.gum, slab(0.42, 0.22, 0.06, 0.04, 0.012), new THREE.MeshPhysicalMaterial({ color: 0x2ecc91, roughness: 0.4, clearcoat: 0.6 }), [0.55, 0.12, 0.35], [0, 0.4, 0]);
  [0, 1].forEach((i) => add(KT.gum, slab(0.16, 0.1, 0.04, 0.03, 0.01), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5 }), [0.2 + i * 0.12, 0.11, 0.5 + i * 0.05], [0, 0.2 + i * 0.3, 0]));
}
const drop = (t, a, h = 0.6) => { const k = P(t, a, 0.6); return [k, (1 - k) * h]; };
function renderKit(t, shot, opt = {}) {
  const id = shot.id;
  const isSp = id === "spuren";
  // items: Spurensicherung (gloves, lamp, spatula) / denture + brush / drinks
  const [kg, hg] = isSp ? drop(t, C.handschuhe) : [0, 0];
  const [kl, hl] = isSp ? drop(t, C.lampe) : [0, 0];
  const [ks, hs] = isSp ? drop(t, C.spatel) : [0, 0];
  [KT.g1, KT.g2].forEach((g, i) => { g.visible = kg > 0.01; g.position.y = 0.1 + hg + i * 0.02; g.scale.setScalar(Math.max(0.01, kg)); });
  KT.lamp.visible = kl > 0.01; KT.lamp.position.set(0.05, 0.13 + hl, -0.35); KT.lamp.rotation.y = 0.15; KT.lamp.scale.setScalar(Math.max(0.01, kl));
  KT.tip.material.emissiveIntensity = isSp ? 2.5 * P(t, C.lampe + 0.5, 0.5) : 0;
  KT.spat.visible = ks > 0.01; KT.spat.position.y = 0.09 + hs; KT.spat.scale.set(ks, ks, 0.12 * ks);
  const dentOn = !!opt.dent, drinksOn = !!opt.drinks;
  KT.dent.visible = dentOn; KT.brush.visible = dentOn;
  if (dentOn) {
    KT.dent.position.set(-0.15, 0.08, 0.05);
    KT.dent.rotation.y = 0.3;
    const sc = P(t, C.p3_rein, 0.6) * (1 - P(t, C.p3_drunter + 0.5, 0.6));
    KT.brush.position.set(0.1 + Math.sin(t * 9) * 0.06 * sc, 0.32 - (1 - sc) * 0.05 + sc * -0.05, 0.12);
    KT.brush.rotation.set(0, 0.4, -0.2);
    KT.dirt.scale.set(1.6 * (1 - P(t, C.p3_rein + 0.4, 1.5)), 0.25, 1);
    KT.dirt.visible = KT.dirt.scale.x > 0.02;
  }
  KT.drinks.visible = drinksOn;
  if (drinksOn) {
    KT.water.visible = t >= C.p5_tr - 0.3; KT.water.scale.setScalar(P(t, C.p5_tr - 0.3, 0.5) + 0.001);
    KT.gum.visible = t >= C.kaugummi - 0.3; KT.gum.scale.setScalar(P(t, C.kaugummi - 0.3, 0.5) + 0.001);
    KT.drinks.children.slice(0, 6).forEach((c) => (c.visible = t >= C.zitrone - 0.3));
    KT.drinks.rotation.y = (t - C.p5) * 0.04;
  }
  const keys = isSp
    ? [{ t: 0, p: [0.0, 2.2, 2.6], l: [0, 0.1, 0], o: 360 }, { t: C.erklaeren, p: [0.4, 1.7, 2.1], l: [0, 0.1, 0], o: 360, d: 3 }]
    : opt.keys || [{ t: 0, p: [0.2, 1.6, 2.2], l: [0, 0.15, 0], o: -420 }];
  W.applyCam(W.camAt(keys, t), t, 0.02);
  W.pin(el("pin-hand"), [-0.6, 0.15, 0.1]);
  W.pin(el("pin-lampe"), [0.3, 0.16, -0.35]);
  W.pin(el("pin-spatel"), [0.7, 0.1, 0.35]);
  W.renderer.render(kitScene, W.camera);
}

/* ================================================================== PRAEV (five prevention steps, 3D on the right) */
// Sub-scenes switch with the steps; the 2D timeline fades #world around each switch.
function renderPraev(t, shot) {
  if (t < C.p3 - 0.15) return renderMouth(t, shot, { lamp: P(t, C.p2, 0.6), noDenture: true, moist: 0.5, keys: [{ t: 0, p: [0.5, 3.0, 4.6], l: [0, 0.85, 0], o: -600 }, { t: C.p2, p: [0.3, 2.8, 3.9], l: [0, 0.8, -0.05], o: -600, d: 2 }] });
  if (t < C.p4 - 0.15) return renderKit(t, shot, { dent: true, keys: [{ t: 0, p: [0.3, 1.15, 1.75], l: [-0.1, 0.12, 0.05], o: -560 }] });
  if (t < C.p5 - 0.15) return renderMouth(t, shot, { lamp: 0.6, noDenture: true, moist: 0.3 + 0.7 * P(t, C.p4 + 0.6, 1.5), keys: [{ t: 0, p: [0.3, 2.8, 3.9], l: [0, 0.8, -0.05], o: -600 }] });
  if (t < C.saures - 0.15) return renderKit(t, shot, { drinks: true, keys: [{ t: 0, p: [0.1, 1.75, 3.0], l: [0, 0.2, 0], o: -560 }] });
  return renderHead(t, shot, { prev: true, keys: [{ t: 0, p: [1.0, 1.6, -3.4], l: [0.05, 1.36, -0.2], o: -520 }, { t: C.kaut, p: [1.2, 1.65, -3.7], l: [0.05, 1.38, -0.1], o: -520, d: 2 }] });
}

W.mount({ legs: renderLegs, mouth: renderMouth, head: renderHead, kit: renderKit, praev: renderPraev });
