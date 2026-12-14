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
// Anatomical model of the oral cavity, like a 3D anatomy atlas: upper and lower jaw cut out as blocks of
// gum (no face, no lips), opened at the back like a hinge. Lower jaw: natural teeth (incisors, canines,
// premolars, molars with cusps) in scalloped gingiva, the tongue (papillae, median groove) on the floor of
// the mouth. Upper jaw: Frau Weber's full denture (acrylic base + teeth) on the toothless ridge; under it
// the hard palate with its ridges, at the back the soft palate with the uvula, the palatal arches and
// tonsils in front of the dark throat. Left and right the inner cheeks join the two jaws. Moist, glossy
// mucosa (clearcoat) that can dry out. All procedural, deterministic.
const mouthScene = scene3d(0xf1ebde);
const M = {};
// ---- deterministic value noise (for papillae and colour variation)
const hash3 = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(xf), v = s(yf), w = s(zf);
  let r = 0;
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) for (let dz = 0; dz < 2; dz++)
    r += hash3(xi + dx, yi + dy, zi + dz) * (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w);
  return r;
}
const sst = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
// ---- vertex colours: base colour with soft blotches (mucosa is never one flat pink)
function tint(geo, hex, amt = 0.08, freq = 6, hex2 = null, fn = null) {
  const p = geo.attributes.position, c = new THREE.Color(hex), c2 = hex2 ? new THREE.Color(hex2) : null, out = [];
  const tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = vnoise(x * freq, y * freq, z * freq) - 0.5;
    tmp.copy(c);
    if (c2 && fn) tmp.lerp(c2, clamp(fn(x, y, z)));
    tmp.offsetHSL(0, n * amt * 0.6, n * amt);
    out.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(out, 3));
  return geo;
}
const wet = (o = {}) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.45, clearcoat: 0.9, clearcoatRoughness: 0.1, sheen: 0.0, emissive: 0xff2a1a, emissiveIntensity: 0, ...o });
{
  M.root = new THREE.Group();
  M.root.position.set(0, 1.15, 0);
  mouthScene.add(M.root);

  // ---- the dental arch: centre line of the teeth (front = +z), arc-length parametrised
  const ARCH = new THREE.CatmullRomCurve3([
    [-0.6, 0, -0.42], [-0.58, 0, -0.12], [-0.5, 0, 0.2], [-0.37, 0, 0.45], [-0.2, 0, 0.6], [0, 0, 0.65],
    [0.2, 0, 0.6], [0.37, 0, 0.45], [0.5, 0, 0.2], [0.58, 0, -0.12], [0.6, 0, -0.42],
  ].map((a) => V3(...a)), false, "centripetal");
  const LEN = ARCH.getLength();
  const frame = (u) => {
    const p = ARCH.getPointAt(clamp(u)), T = ARCH.getTangentAt(clamp(u));
    return { p, T, N: V3(-T.z, 0, T.x) }; // N = outward (labial / buccal)
  };
  // teeth of one quadrant from the midline backwards: [type, width along the arch]
  const TSZ = 1.75;
  const QUAD = [["i1", 0.088], ["i2", 0.07], ["c", 0.078], ["p", 0.07], ["p", 0.07], ["m", 0.1], ["m", 0.094]].map(([t, w]) => [t, w * TSZ]);
  const SLOTS = [];
  {
    let s = 0.004;
    QUAD.forEach(([type, w], k) => {
      const du = (s + w / 2) / LEN;
      SLOTS.push({ type, w, u: 0.5 + du, k }, { type, w, u: 0.5 - du, k });
      s += w + 0.006;
    });
  }
  const UEND = Math.min(0.985, 0.5 + (QUAD.reduce((a, q) => a + q[1] + 0.006, 0) + 0.08) / LEN); // last molar + retromolar pad
  // gum margin height along the arch: dips at tooth centres, papillae between the teeth
  function papilla(u) {
    let best = 1;
    SLOTS.forEach((sl) => { const d = Math.abs(u - sl.u) * LEN / (sl.w / 2); best = Math.min(best, d); });
    return sst(0.55, 1.0, best); // 0 at tooth centre, 1 between teeth
  }

  // ---- tooth crowns (local: x along the arch, z outward, y towards the bite; root hidden in the gum)
  const toothCache = {};
  function toothGeo(type) {
    if (toothCache[type]) return toothCache[type];
    const g = new THREE.SphereGeometry(1, 48, 40);
    const q = g.attributes.position;
    const D = { i1: [0.084, 0.058, 0.115], i2: [0.066, 0.054, 0.105], c: [0.074, 0.074, 0.122], p: [0.068, 0.082, 0.092], m: [0.096, 0.098, 0.088] }[type].map((v) => v * TSZ);
    const se = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
    for (let i = 0; i < q.count; i++) {
      const x0 = q.getX(i), y0 = q.getY(i), z0 = q.getZ(i);
      const molar = type === "m" || type === "p";
      let x = se(x0, molar ? 0.55 : 0.7), z = se(z0, molar ? 0.55 : 0.75);
      let y = se(y0, type === "c" ? 0.6 : 0.42);
      const top = clamp(y);                       // 0 at the neck … 1 at the biting edge
      let X = x * D[0] / 2, Z = z * D[1] / 2;
      let H = y > 0 ? y * D[2] * 0.64 : y * D[2] * 0.5;
      const neck = 1 - 0.25 * clamp(-y) - 0.08 * (1 - top) * (y > 0 ? 1 : 0);
      X *= neck; Z *= neck;
      if (type === "i1" || type === "i2") {
        Z *= 1 - 0.68 * Math.pow(top, 1.4);        // thin incisal edge, shovel shape seen from the side
        X *= 1 + 0.1 * top;                        // a little wider at the edge
        Z -= 0.008 * top * top;                    // lingual concavity
        Z += 0.006 * (1 - x * x) * top;            // labial convexity
      } else if (type === "c") {
        const tip = Math.pow(top, 1.8);
        X *= 1 - 0.3 * tip; Z *= 1 - 0.3 * tip;
        H += D[2] * 0.04 * tip * (1 - Math.abs(x));
      } else {
        // occlusal table: cusps (2 premolar, 4 molar) and a central fissure
        const cx = type === "m" ? Math.abs(Math.cos(x * Math.PI * 0.95)) : 1;
        const cz = Math.abs(Math.cos(z * Math.PI * 0.9));
        const cusp = cx * cz * sst(0.55, 1, top);
        const fiss = Math.exp(-(z * z) / 0.025) * sst(0.7, 1, top) + (type === "m" ? Math.exp(-(x * x) / 0.02) * sst(0.75, 1, top) * 0.6 : 0);
        H += D[2] * (0.1 * cusp - 0.12 * fiss);
      }
      q.setXYZ(i, X, H, Z);
    }
    g.computeVertexNormals();
    return (toothCache[type] = g);
  }
  const enamel = new THREE.MeshPhysicalMaterial({ color: 0xf2ead8, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.4, sheenColor: new THREE.Color(0xfff6e4), emissive: 0x3a2a10, emissiveIntensity: 0.02 });
  const enamelD = new THREE.MeshPhysicalMaterial({ color: 0xfbf7ee, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 }); // denture teeth: a bit too white, as they are
  function setTeeth(parent, upper, mat) {
    SLOTS.forEach((sl) => {
      const { p, T, N } = frame(sl.u);
      const m = add(parent, toothGeo(sl.type), mat, [p.x, 0, p.z], [0, 0, 0]);
      const basis = upper ? new THREE.Matrix4().makeBasis(T.clone().negate(), V3(0, -1, 0), N) : new THREE.Matrix4().makeBasis(T, V3(0, 1, 0), N);
      m.quaternion.setFromRotationMatrix(basis);
      m.position.y = upper ? -0.015 : 0.015;
      // slight tilt of the incisors outwards (labial inclination)
      if (sl.type[0] === "i") m.rotateX(upper ? -0.18 : 0.12);
    });
  }

  // ---- gum ridge: a profile swept along the arch, scalloped at the teeth, rounded closed ends
  // profile (n = outward, y = up), from inner base → crest → outer base, then the flat cut face
  function gumGeo(opt) {
    const NU = 180, NS = 30, NB = 8, pos = [], idx = [], col = [];
    const u0 = 1 - UEND, u1 = UEND;
    const cG = new THREE.Color(opt.color), cM = new THREE.Color(opt.margin || opt.color), cC = new THREE.Color(0xf0c9b8), tmp = new THREE.Color();
    const ROW = NS + 1 + NB;
    for (let a = 0; a <= NU; a++) {
      const u = lerp(u0, u1, a / NU);
      const { p, N } = frame(u);
      const end = Math.min(sst(0, 0.06, u - u0), sst(0, 0.06, u1 - u));
      const k = Math.max(0.02, Math.sqrt(end));
      const pap = opt.scallop ? papilla(u) : 0.5;
      const ring = [];
      for (let b = 0; b <= NS; b++) {
        const th = Math.PI * (b / NS); // inner base → crest → outer base
        const n = -Math.cos(th) * opt.w * (1 + 0.12 * Math.sin(th)) * (opt.lean ? 1 + opt.lean * (-Math.cos(th)) : 1);
        let y = Math.sin(th) * opt.h + opt.crest * Math.pow(Math.sin(th), 3) * (pap - 0.5);
        ring.push([n, y, Math.pow(Math.sin(th), 8)]);
      }
      for (let b = 1; b <= NB; b++) { const f = b / (NB + 1); ring.push([lerp(opt.w, -opt.w, f), -opt.depth, -1]); }
      ring.forEach(([n, y, m]) => {
        const nn = n * k, yy = opt.base + (y + (m < 0 ? 0 : 0)) * k - (m < 0 ? 0 : 0);
        const Y = m < 0 ? opt.base - opt.depth * (0.3 + 0.7 * k) : opt.base + y * k - opt.depth * 0.3 * (1 - k);
        pos.push(p.x + N.x * nn, opt.sign * Y, p.z + N.z * nn);
        if (m < 0) tmp.copy(cC); else tmp.copy(cG).lerp(cM, m * 0.8);
        const nz = vnoise(p.x * 9, Y * 9, p.z * 9 + n * 9) - 0.5;
        if (m >= 0) tmp.offsetHSL(0, nz * 0.06, nz * 0.07);
        col.push(tmp.r, tmp.g, tmp.b);
      });
    }
    for (let a = 0; a < NU; a++) for (let b = 0; b < ROW; b++) {
      const b1 = (b + 1) % ROW, i = a * ROW + b, j = (a + 1) * ROW + b, i1 = a * ROW + b1, j1 = (a + 1) * ROW + b1;
      opt.sign > 0 ? idx.push(i, i1, j, i1, j1, j) : idx.push(i, j, i1, i1, j, j1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  // vaulted surface in the upper jaw: rows along the arch from the front to the back, columns from the left
  // inner ridge edge to the right one; optional soft palate rows hanging behind
  function vaultGeo(o) {
    const NA = 40, NV = 36, NR = o.soft ? 14 : 0, pos = [], idx = [], col = [];
    const uE = UEND - 0.02, c1 = new THREE.Color(o.color), c2 = new THREE.Color(o.back || o.color), tmp = new THREE.Color();
    const edge = (u, side) => { const { p, N } = frame(side > 0 ? u : 1 - u); return V3(p.x - N.x * o.inset, 0, p.z - N.z * o.inset); };
    const rows = [];
    for (let a = 0; a <= NA; a++) {
      const u = lerp(0.5, uE, Math.pow(a / NA, 0.8));
      const L = edge(u, -1), Rr = edge(u, 1), row = [];
      const depth = o.vault * sst(0, 0.22, (u - 0.5) / (uE - 0.5));
      for (let b = 0; b <= NV; b++) {
        const v = b / NV, P3 = L.clone().lerp(Rr, v);
        const rug = (u - 0.5) / (uE - 0.5) < 0.35 ? 0.006 * Math.sin((u - 0.5) * 260) * Math.sin(v * Math.PI) : 0;
        P3.y = o.y + depth * Math.pow(Math.sin(v * Math.PI), 0.7) + rug;
        row.push([P3, 0]);
      }
      rows.push(row);
    }
    let uv = null;
    for (let r = 1; r <= NR; r++) {
      const f = r / NR, last = rows[NA], row = [];
      for (let b = 0; b <= NV; b++) {
        const v = b / NV, B = last[b][0], side = Math.abs(2 * v - 1);
        const drop = 0.07 + 0.2 * Math.pow(side, 2.2);
        row.push([V3(B.x * (1 - 0.15 * f), B.y - drop * Math.pow(f, 1.3), B.z - 0.13 * f), f]);
      }
      rows.push(row);
    }
    if (o.soft) { const c = rows[rows.length - 1][NV / 2][0]; uv = [c.x, c.y - 0.05, c.z + 0.005]; }
    rows.forEach((row) => row.forEach(([P3, f]) => {
      pos.push(P3.x, P3.y, P3.z);
      const n = vnoise(P3.x * 10, P3.y * 10, P3.z * 10) - 0.5;
      tmp.copy(c1).lerp(c2, f).offsetHSL(0, n * 0.06, n * 0.07);
      col.push(tmp.r, tmp.g, tmp.b);
    }));
    for (let a = 0; a < rows.length - 1; a++) for (let b = 0; b < NV; b++) {
      const i = a * (NV + 1) + b, j = i + NV + 1;
      idx.push(i, i + 1, j, i + 1, j + 1, j);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return { geo: g, uvula: uv };
  }
  // ---- materials
  M.gumMat = wet({ side: THREE.DoubleSide });
  const acrylPlate = new THREE.MeshPhysicalMaterial({ color: 0xe9707e, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06 });
  M.mucMat = wet({ side: THREE.DoubleSide });
  M.tongueMat = wet({ roughness: 0.62, clearcoat: 0.55, clearcoatRoughness: 0.3, sheen: 0.8 });
  M.acrylMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.2, transmission: 0.06, thickness: 0.05 });
  const cutMat = new THREE.MeshPhysicalMaterial({ color: 0xe9b9a8, roughness: 0.7, sheen: 0.4, sheenColor: new THREE.Color(0xfff0e6) });
  M.wetMats = [M.gumMat, M.mucMat, M.tongueMat];

  // ---- LOWER JAW (hinge at the back)
  M.lowerHinge = new THREE.Group();
  M.lowerHinge.position.set(0, -0.14, -0.5);
  M.lowerHinge.rotation.x = 0.32;
  M.root.add(M.lowerHinge);
  M.lower = new THREE.Group();
  M.lower.position.set(0, 0, 0.5);
  M.lowerHinge.add(M.lower);
  {
    add(M.lower, gumGeo({ w: 0.2, h: 0.17, base: -0.15, depth: 0.12, crest: 0.035, sign: 1, scallop: true, color: 0xd2606f, margin: 0xb8404f }), M.gumMat);
    setTeeth(M.lower, false, enamel);
    // floor of the mouth (under the tongue)
    const fl = add(M.lower, tint(sphere(1, 64, 32), 0xb9505f, 0.1, 5), M.mucMat, [0, -0.08, -0.04], [0, 0, 0], { cast: false });
    fl.scale.set(0.42, 0.06, 0.46);
  }
  // tongue: broad at the back, rounded tip, domed, median groove, papillae (vertex noise), back part
  // dropping towards the throat
  {
    const g = new THREE.SphereGeometry(1, 120, 90);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      let x = q.getX(i), y = q.getY(i), z = q.getZ(i);
      const front = clamp(z), back = clamp(-z);
      x *= 1 - 0.32 * front * front;                          // narrower tip
      if (y > 0) y *= 0.62 + 0.38 * (1 - front * front);    // flatter towards the tip
      else y *= 0.45;                                          // flat underside
      if (y > 0) y -= 0.1 * Math.exp(-(x * x) / 0.012) * (0.5 + 0.5 * (1 - front));   // median groove
      y -= 0.25 * back * back;                                 // root of the tongue goes down
      const pp = vnoise(x * 34, y * 34, z * 34) * clamp(y * 3);
      y += 0.03 * pp;
      q.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    tint(g, 0xc96270, 0.16, 22, 0xa04050, (x, y, z) => clamp(-z) * 0.8);
    M.tongue = add(M.lower, g, M.tongueMat, [0, 0.0, -0.08]);
    M.tongue.scale.set(0.34, 0.16, 0.5);
    M.tongueY = (x, z) => { // world-ish height of the tongue surface (lower-local) for plaques
      const X = x / 0.34, Z = (z + 0.08) / 0.5, r = 1 - X * X - Z * Z;
      if (r <= 0) return 0.0;
      const front = clamp(Z), back = clamp(-Z);
      let y = Math.sqrt(r) * (0.62 + 0.38 * (1 - front * front));
      y -= 0.1 * Math.exp(-(X * X) / 0.012) * (0.5 + 0.5 * (1 - front));
      y -= 0.25 * back * back;
      return 0.0 + y * 0.16;
    };
  }

  // ---- UPPER JAW: toothless ridge + palate; the denture sits on it
  M.upperHinge = new THREE.Group();
  M.upperHinge.position.set(0, 0.14, -0.5);
  M.upperHinge.rotation.x = -0.5;
  M.root.add(M.upperHinge);
  M.upper = new THREE.Group();
  M.upper.position.set(0, 0, 0.5);
  M.upperHinge.add(M.upper);
  {
    add(M.upper, gumGeo({ w: 0.19, h: 0.11, base: -0.15, depth: 0.1, crest: 0, sign: -1, scallop: false, color: 0xcf6270 }), M.gumMat);
    // hard palate (vaulted roof between the inner edges of the ridge) continuing into the soft palate,
    // which hangs back and down as an arch; the uvula at its centre
    const pv = vaultGeo({ inset: 0.185, y: 0.15, vault: 0.13, soft: true, color: 0xc9606f, back: 0xa83a4c });
    add(M.upper, pv.geo, M.mucMat, [0, 0, 0], [0, 0, 0], { cast: false });
    M.uvula = add(M.upper, tint(new THREE.CapsuleGeometry(0.03, 0.07, 10, 24), 0xc85866, 0.08, 20), M.mucMat, pv.uvula, [0.35, 0, 0]);
    M.uvula.scale.set(1, 1, 0.85);
  }
  // throat: the back wall of the cavity (posterior pharynx), concave towards the front, darkening to the
  // opening of the throat in the middle
  {
    const g = new THREE.SphereGeometry(0.55, 64, 48, Math.PI * 1.2, Math.PI * 0.6, Math.PI * 0.22, Math.PI * 0.56);
    tint(g, 0xb04454, 0.12, 7, 0x3c0a12, (x, y, z) => 1.2 - Math.hypot(x * 2.6, y * 3.0));
    const th = add(M.root, g, M.mucMat, [0, 0.0, -0.2], [0, 0, 0], { cast: false });
    th.scale.set(1, 0.85, 0.9);
  }
  // ---- inner cheeks: a membrane from the upper ridge to the lower gum along the back teeth, bulging out
  M.root.updateMatrixWorld(true);
  M.cheeks = [];
  [-1, 1].forEach((side) => { // both inner cheeks
    const NU = 40, NV = 18, pos = [], idx = [];
    const uA = side > 0 ? 0.69 : 1 - UEND + 0.01, uB = side > 0 ? UEND - 0.01 : 0.31;
    const inv = new THREE.Matrix4().copy(M.root.matrixWorld).invert();
    for (let a = 0; a <= NU; a++) {
      const u = lerp(uA, uB, a / NU);
      const { p, N } = frame(u);
      const lo = M.lower.localToWorld(V3(p.x + N.x * 0.17, -0.06, p.z + N.z * 0.17)).applyMatrix4(inv);
      const hi = M.upper.localToWorld(V3(p.x + N.x * 0.17, 0.08, p.z + N.z * 0.17)).applyMatrix4(inv);
      const edge = Math.min(sst(0, 0.25, a / NU), sst(0, 0.25, 1 - a / NU));
      // front edge = the corner of the mouth: the membrane narrows there in a soft curve
      const fromFront = side > 0 ? a / NU : 1 - a / NU;
      const pinch = 0.18 + 0.82 * Math.sqrt(sst(0, 0.45, fromFront));
      const mid = lo.clone().lerp(hi, 0.5);
      for (let b = 0; b <= NV; b++) {
        const v = b / NV;
        const P3 = mid.clone().lerp(lo.clone().lerp(hi, v), pinch);
        const bulge = Math.sin(v * Math.PI) * (0.05 + 0.09 * edge) * (0.4 + 0.6 * pinch);
        P3.x += N.x * bulge; P3.z += N.z * bulge;
        pos.push(P3.x, P3.y, P3.z);
      }
    }
    for (let a = 0; a < NU; a++) for (let b = 0; b < NV; b++) { const i = a * (NV + 1) + b, j = i + NV + 1; idx.push(i, j, i + 1, i + 1, j, j + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    tint(g, 0xc85868, 0.12, 8);
    const mesh = add(M.root, g, M.mucMat, [0, 0, 0], [0, 0, 0], { cast: false });
    M.cheeks.push({ side, pos, NU, NV, mesh, uA, uB });
  });

  // ---- the full upper denture: acrylic base (palate + flange) + too-white teeth
  M.denture = new THREE.Group();
  M.upper.add(M.denture);
  {
    const base = gumGeo({ w: 0.205, h: 0.13, base: -0.125, depth: 0.0, crest: 0.035, sign: -1, scallop: true, color: 0xe9707e, margin: 0xe06272 });
    add(M.denture, base, M.acrylMat);
    add(M.denture, vaultGeo({ inset: 0.2, y: 0.125, vault: 0.12, soft: false, color: 0xe46a79 }).geo, M.acrylMat, [0, 0, 0], [0, 0, 0], { cast: false });
    setTeeth(M.denture, true, enamelD);
  }

  // ---- white plaques (Soor) with red halos: on the tongue and on the inner cheeks
  const plq = new THREE.MeshPhysicalMaterial({ color: 0xfbfaf2, roughness: 0.95, emissive: 0xffffff, emissiveIntensity: 0.12 });
  const halo = new THREE.MeshPhysicalMaterial({ color: 0xd8303a, roughness: 0.6, transparent: true, opacity: 0.6, depthWrite: false });
  M.spots = [];
  const curd = (r, seed) => { // cottage-cheese-like lump: a flattened blob with a few bumps
    const g = new THREE.SphereGeometry(r, 28, 14);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i), y = q.getY(i), z = q.getZ(i);
      const k = 1 + 0.35 * (vnoise(x / r * 2 + seed, y / r * 2, z / r * 2 + seed) - 0.5);
      q.setXYZ(i, x * k, Math.max(-0.2 * r, y * 0.32 * k), z * k);
    }
    g.computeVertexNormals();
    return g;
  };
  const TS = [[-0.12, 0.04, 0.05], [0.1, 0.16, 0.04], [0.15, -0.12, 0.045], [-0.05, -0.24, 0.042], [0.0, 0.3, 0.03], [-0.17, 0.2, 0.03], [0.05, -0.02, 0.028]];
  TS.forEach(([x, z, r], i) => {
    const g = new THREE.Group();
    g.position.set(x, M.tongueY(x, z) - 0.004, z);
    g.rotation.set(-(z) * 0.5, 0, x * 0.6);
    M.lower.add(g);
    const h = add(g, new THREE.CircleGeometry(r * 2.2, 40), halo, [0, 0.003, 0], [-Math.PI / 2, 0, 0], { cast: false });
    h.scale.set(1.2, 0.85, 1);
    const s = add(g, curd(r * 1.25, i * 3.1), plq, [0, 0.006, 0], [0, i * 0.9, 0], { cast: false });
    M.spots.push({ g, h, s, d: i * 0.12 });
  });
  // cheek plaques: on the membrane (parametric point + inward normal)
  const CS = [[-1, 0.72, 0.42, 0.055], [-1, 0.55, 0.3, 0.045], [-1, 0.86, 0.62, 0.04], [1, 0.3, 0.45, 0.05], [1, 0.16, 0.62, 0.04], [1, 0.42, 0.3, 0.038]];
  CS.forEach(([side, a, v, r], i) => {
    const ch = M.cheeks.find((c) => c.side === side);
    const ai = Math.round(a * ch.NU), bi = Math.round(v * ch.NV), id = (ai * (ch.NV + 1) + bi) * 3;
    const nrm = ch.mesh.geometry.attributes.normal;
    const P3 = V3(ch.pos[id], ch.pos[id + 1], ch.pos[id + 2]);
    let n = V3(nrm.array[id], nrm.array[id + 1], nrm.array[id + 2]).normalize();
    if (n.x * side > 0) n.negate(); // point into the mouth
    const g = new THREE.Group();
    g.position.copy(P3).addScaledVector(n, 0.004);
    g.quaternion.setFromUnitVectors(UP, n);
    M.root.add(g);
    const h = add(g, new THREE.CircleGeometry(r * 2.1, 40), halo, [0, 0.003, 0], [-Math.PI / 2, 0, 0], { cast: false });
    h.scale.set(1.2, 0.85, 1);
    const s = add(g, curd(r * 1.25, 20 + i * 2.3), plq, [0, 0.006, 0], [0, i, 0], { cast: false });
    M.spots.push({ g, h, s, d: (TS.length + i) * 0.12 });
  });

  // ---- the lamp: a warm spotlight + a visible soft beam cone (cold open only)
  M.spot = new THREE.SpotLight(0xfff1c8, 0, 9, 0.34, 0.6, 1.2);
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
  if (cold) { lamp = P(t, 0.4, 0.8); sweep = Math.sin(t * 0.9) * 0.5 * (1 - P(t, C.c_opfer, 1.2)); }
  else if (id === "befund") lamp = P(t, C.lampe_an, 0.5);
  else if (id === "soor") lamp = 1 - P(t, C.teufel, 1);
  else if (opt.lamp) lamp = opt.lamp;
  M.spot.intensity = lamp * 45;
  const from = V3(1.3 + sweep, 2.8, 3.0), to = V3(sweep * 0.4, 1.05, -0.2);
  M.spot.position.copy(from);
  M.spot.target.position.copy(to);
  beamTo(from, to);
  M.beamMat.opacity = lamp * dark * 0.12;
  // denture out ("Prothese raus"): it drops off the ridge and leaves towards the viewer, to the right
  let out = 0;
  if (id === "befund") out = P(t, C.befund + 0.4, 1.1);
  if (id === "soor" || opt.noDenture) out = 1;
  M.denture.position.set(out * 1.3, -out * 0.5, out * 1.6);
  M.denture.rotation.set(out * 0.5, -out * 0.4, 0);
  M.denture.visible = out < 0.98;
  // Soor: plaques + redness
  let plaque = 0;
  if (cold) plaque = 0.85;
  if (id === "befund") plaque = P(t, C.belege, 1.4);
  if (id === "soor") plaque = 1;
  const red = id === "befund" ? P(t, C.geroetet, 1) : id === "soor" ? 1 : cold ? 0.6 : 0;
  M.spots.forEach((s) => {
    const k = clamp(plaque * 1.6 - s.d * 0.6);
    s.g.visible = k > 0.01;
    s.s.scale.setScalar(Math.max(0.001, k));
    s.h.material.opacity = 0.5 * red;
    s.h.visible = red > 0.01 && k > 0.01;
  });
  M.wetMats.forEach((m) => (m.emissiveIntensity = 0.1 * red));
  // dry ↔ moist mucosa
  const moist = opt.moist !== undefined ? opt.moist : id === "soor" ? 1 - P(t, C.trocken, 1.2) * 0.85 : 0.75;
  M.gumMat.clearcoat = M.mucMat.clearcoat = 0.1 + 0.9 * moist;
  M.gumMat.clearcoatRoughness = M.mucMat.clearcoatRoughness = 0.5 - 0.4 * moist;
  M.tongueMat.clearcoat = 0.05 + 0.6 * moist;
  M.gumMat.roughness = M.mucMat.roughness = 0.75 - moist * 0.35;
  // camera: three-quarter view from the front right, slightly above (like an anatomy atlas)
  let keys;
  const VA = [0.9, 2.15, 5.1], VB = [0.75, 2.1, 4.4], LA = [0, 1.22, -0.1], LB = [0, 1.26, -0.15];
  if (cold) keys = [{ t: 0, p: VA, l: LA, o: 0, f: 30 }, { t: C.c_opfer, p: VB, l: LB, o: 0, f: 30, d: 3 }, { t: C.c_krimi, p: VA, l: LA, o: 0, f: 30, d: 2 }];
  else if (id === "befund") keys = [{ t: 0, p: VA, l: [0, 1.25, 0], o: 360 }, { t: C.belege, p: VB, l: LB, o: 360, d: 2.5 }];
  else if (id === "soor") keys = [{ t: 0, p: VB, l: LB, o: 360 }, { t: C.typisch, p: VA, l: LA, o: 380, d: 2.5 }];
  else keys = opt.keys || [{ t: 0, p: VA, l: LA, o: -420 }];
  W.applyCam(W.camAt(keys, t), t, 0.02);
  M.root.updateMatrixWorld(true);
  W.pin(el("pin-zunge"), M.spots[0].g.getWorldPosition(V3(0, 0, 0)).toArray());
  W.pin(el("pin-wange"), M.spots[TS_LEN + 3].g.getWorldPosition(V3(0, 0, 0)).toArray());
  W.pin(el("pin-prothese"), M.denture.localToWorld(V3(0.0, -0.12, 0.66)).toArray());
  W.renderer.render(mouthScene, W.camera);
}
const TS_LEN = 7;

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
  if (t < C.p3 - 0.15) return renderMouth(t, shot, { lamp: P(t, C.p2, 0.6), noDenture: true, moist: 0.5, keys: [{ t: 0, p: [1.9, 2.2, 6.2], l: [0, 1.15, -0.1], o: -560 }, { t: C.p2, p: [1.5, 2.05, 5.4], l: [0, 1.1, -0.15], o: -560, d: 2 }] });
  if (t < C.p4 - 0.15) return renderKit(t, shot, { dent: true, keys: [{ t: 0, p: [0.3, 1.15, 1.75], l: [-0.1, 0.12, 0.05], o: -560 }] });
  if (t < C.p5 - 0.15) return renderMouth(t, shot, { lamp: 0.6, noDenture: true, moist: 0.3 + 0.7 * P(t, C.p4 + 0.6, 1.5), keys: [{ t: 0, p: [1.5, 2.05, 5.4], l: [0, 1.1, -0.15], o: -560 }] });
  if (t < C.saures - 0.15) return renderKit(t, shot, { drinks: true, keys: [{ t: 0, p: [0.1, 1.75, 3.0], l: [0, 0.2, 0], o: -560 }] });
  return renderHead(t, shot, { prev: true, keys: [{ t: 0, p: [1.0, 1.6, -3.4], l: [0.05, 1.36, -0.2], o: -520 }, { t: C.kaut, p: [1.2, 1.65, -3.7], l: [0.05, 1.38, -0.1], o: -520, d: 2 }] });
}

W.mount({ legs: renderLegs, mouth: renderMouth, head: renderHead, kit: renderKit, praev: renderPraev });
