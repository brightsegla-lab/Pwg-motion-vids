// Kontrakturenprophylaxe — 3D layer (primitives only, no external models, no textures).
// Every motion is a pure function of t (and the cues in data.js).
// Realism step (Folge 5): an image-based studio environment (PMREM of a softbox room, built in code)
// lights physical materials — skin with sheen, glossy cartilage, bone, fabric with sheen, brushed metal.
//   legs — cold open: Nora's legs in mint MTS (the lost bet)
//   knee — Basis: seated knee in cutaway; the hamstring shortens, the range of motion (arc) shrinks → steif
//   arm  — Fall 1: fist + flexed elbow; passive exercises finger → wrist → elbow → shoulder, back to neutral,
//          hand into Schalenstellung (thumb opposite the index finger)
//   bed  — Fall 2: heavy blanket pushes the feet down (Spitzfuß) → Bettbogen, 90° with padded Fußstütze,
//          ankle exercises, heels (Dekubitus). Boss-Fall: soft mattress (sinks in), roll under the knees → removed
//   hip  — Fall 3: hip joint; Ben's abduction → STOPP; the femoral head leaves the socket (luxieren)
import { createWorld, P, lerp, clamp } from "./clay3d.js";

const C = window.CUES;
const W = createWorld();
const { THREE, add, clay, cyl, sphere } = W;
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

/* ================================================================== LEGS (cold open) */
const legsScene = scene3d();
const LS = {};
{
  LS.ped = add(legsScene, cyl(0.85, 0.06, 96), new THREE.MeshPhysicalMaterial({ color: 0xdfe9e2, roughness: 0.5, clearcoat: 0.4 }), [0, 0.03, 0]);
  LS.g = new THREE.Group();
  legsScene.add(LS.g);
  const skin = skinMat(0xefc3a1);
  const mts = fabric(0x55cfa2, { sheenColor: new THREE.Color(0xe6fff4), roughness: 0.8 });
  const band = new THREE.MeshPhysicalMaterial({ color: 0xf6f2e9, roughness: 0.6, sheen: 1 });
  [-1, 1].forEach((side) => {
    const g = new THREE.Group();
    g.position.set(side * 0.2, 0.06, 0);
    g.rotation.y = side * 0.12;
    LS.g.add(g);
    const inner = new THREE.Group();
    inner.scale.x = side < 0 ? -1 : 1;
    g.add(inner);
    add(inner, deformLeg(latheFrom(PROF)), skin);
    const ft = buildFoot(inner, skin);
    // stocking: leg up to the thigh band, foot cover with the inspection opening at the toes
    add(inner, deformLeg(latheFrom(PROF.slice(1, -2), 1.035, 0.1, 1.82), 0.012), mts, [0, 0, 0], [0, 0, 0], { cast: false });
    const fc = add(ft.fg, footGeo(), mts, [0, 0, -0.004], [0, 0, 0], { cast: false });
    fc.scale.set(1.08, 1.06, 0.9);
    add(inner, new THREE.TorusGeometry(0.205, 0.016, 12, 72), band, [0, 1.8, 0.01], [Math.PI / 2, 0, 0]).scale.set(1.05, 1.18, 1);
  });
}
function renderLegs(t, shot) {
  LS.g.rotation.y = -0.5 + (t - shot.a) * 0.045;
  const keys = [
    { t: 0, p: [0.9, 1.05, 4.6], l: [0, 1.0, 0], o: 460 },
    { t: C.c_woche, p: [0.7, 0.55, 3.1], l: [0, 0.45, 0.05], o: 460, d: 3.0 },
    { t: C.c_revanche, p: [1.0, 1.1, 4.9], l: [0, 1.0, 0], o: 460, d: 2.5 },
  ];
  W.applyCam(W.camAt(keys, t), t, 0.03);
  W.pin(el("pin-mts"), [-0.32, 0.9, 0.1]);
  W.renderer.render(legsScene, W.camera);
}

/* ================================================================== KNEE (Basis) */
// Seated leg, side view: thigh horizontal (hip at −x), knee at the origin of K.knee, the shank swings
// between flexion angles. θ = 0 → leg straight out, θ = π/2 → hanging down.
const kneeScene = scene3d(0xe4ece6); // anatomy sets: pale mint studio for contrast with bone
const K = {};
{
  K.root = new THREE.Group();
  K.root.position.set(0, 1.15, 0);
  kneeScene.add(K.root);
  // seat
  add(kneeScene, slab(1.2, 0.9, 0.5, 0.12), fabric(0xdfe9e2), [-0.75, 0.62, 0]);
  add(kneeScene, cyl(0.04, 0.6), metal(), [-0.35, 0.3, 0.3]);
  add(kneeScene, cyl(0.04, 0.6), metal(), [-0.35, 0.3, -0.3]);
  const bone = boneMat(), cart = cartMat();
  K.bone = bone;
  // femur: shaft + condyles
  const fem = add(K.root, new THREE.CapsuleGeometry(0.055, 0.9, 12, 32), bone, [-0.56, 0.0, 0], [0, 0, Math.PI / 2]);
  const cond = add(K.root, sphere(0.1, 48, 32), bone, [-0.03, -0.01, 0]);
  cond.scale.set(1.0, 0.95, 1.25);
  K.cartF = add(K.root, sphere(0.106, 48, 32, 0, Math.PI * 2, 0, Math.PI), cart, [-0.02, -0.01, 0]);
  K.cartF.scale.set(1.0, 0.95, 1.22);
  K.cartF.material = cartMat();
  K.cartF.material.transparent = true;
  K.cartF.material.opacity = 0.55;
  // shank (tibia, cartilage plateau, foot) in a pivot at the knee
  K.shank = new THREE.Group();
  K.root.add(K.shank);
  const tib = add(K.shank, new THREE.CapsuleGeometry(0.05, 0.78, 12, 32), bone, [0.52, 0, 0], [0, 0, Math.PI / 2]);
  const plat = add(K.shank, cyl(0.095, 0.07, 48), bone, [0.14, 0, 0], [0, 0, Math.PI / 2]);
  plat.scale.set(1, 1, 1.25);
  const pc = add(K.shank, cyl(0.1, 0.018, 48), cart, [0.098, 0, 0], [0, 0, Math.PI / 2]);
  pc.scale.set(1, 1, 1.25);
  const foot = new THREE.Group();
  foot.position.set(0.98, 0, 0);
  K.shank.add(foot);
  const fm = new THREE.Mesh(footGeo(), skinMat(0xefc3a1, { transparent: true, opacity: 0.85 }));
  fm.matrixAutoUpdate = false;
  fm.matrix.makeBasis(V3(0, 0, -1), V3(-1, 0, 0), V3(0, 1, 0)).scale(V3(1.25, 1.25, 1.25)).setPosition(-0.08, 0, 0);
  fm.castShadow = true;
  foot.add(fm);
  // patella on the front
  K.pat = add(K.root, sphere(0.045, 32, 24), bone, [0.02, 0.12, 0]);
  K.pat.scale.set(1.1, 0.55, 1.2);
  // muscles: quadriceps (top of thigh), hamstrings (under the thigh → back of the shank)
  K.quad = add(K.root, sphere(1, 48, 32), muscleMat(), [0, 0, 0]);
  K.ham = add(K.root, sphere(1, 48, 32), muscleMat(), [0, 0, 0]);
  K.tendon = add(K.root, cyl(1, 1, 16), new THREE.MeshPhysicalMaterial({ color: 0xf4ead8, roughness: 0.35, clearcoat: 0.6 }), [0, 0, 0]);
  // skin shell (translucent) — thigh + shank
  const shell = skinMat(0xefc3a1, { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  K.shellT = add(K.root, new THREE.CapsuleGeometry(0.17, 0.85, 12, 40), shell, [-0.52, 0, 0], [0, 0, Math.PI / 2], { cast: false });
  K.shellT.scale.set(1, 1, 1.05);
  K.shellS = add(K.shank, new THREE.CapsuleGeometry(0.12, 0.72, 12, 40), shell, [0.5, -0.02, 0], [0, 0, Math.PI / 2], { cast: false });
  // range-of-motion arc (rebuilt per frame)
  K.arcMat = new THREE.MeshBasicMaterial({ color: 0x2ecc91, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  K.arc = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 8, 1, 0, 1), K.arcMat);
  K.arc.position.z = 0.24;
  K.root.add(K.arc);
}
function kneeRange(t) {
  // [θmin, θmax] (radians): healthy → contracture (b_dauer … b_steif); the timeline replays it (b_vier, b_monate)
  const H = [0.0, 2.1], M = [0.45, 1.5], S = [0.75, 0.86];
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  let r = H;
  if (t < C.b_schnell) {
    r = mix(H, M, P(t, C.b_dauer + 0.6, 2.2));
    r = mix(r, [0.6, 1.25], P(t, C.b_beugen + 0.4, 1.8));
    r = mix(r, S, P(t, C.b_steif + 0.4, 1.6));
  } else {
    r = H; // the timeline card replays it: healthy → first changes → contracture
    r = mix(r, M, P(t, C.b_vier + 0.3, 2.0));
    r = mix(r, S, P(t, C.b_monate + 0.3, 2.0));
  }
  return r;
}
function renderKnee(t, shot) {
  const [a, b] = kneeRange(t);
  const stiff = clamp((2.1 - (b - a)) / 2.0); // 0 healthy … 1 locked
  // smooth swing between the limits (period 3.2 s)
  const ph = 0.5 - 0.5 * Math.cos(((t - shot.a) / 3.2) * Math.PI * 2);
  const th = lerp(a, b, ph);
  K.shank.rotation.z = -th;
  // muscle anchors
  const thighBack = V3(-0.62, -0.1, 0), thighTop = V3(-0.7, 0.1, 0);
  const shankBack = V3(0.24 * Math.cos(-th) + 0.07 * Math.sin(-th), 0.24 * Math.sin(-th) - 0.07 * Math.cos(-th), 0);
  const tub = V3(0.16 * Math.cos(-th) - 0.06 * Math.sin(-th), 0.16 * Math.sin(-th) + 0.06 * Math.cos(-th), 0);
  between(K.ham, thighBack, shankBack, 0.06 + 0.025 * stiff);
  between(K.quad, thighTop, V3(-0.06, 0.11, 0), 0.06);
  between(K.tendon, V3(0.02, 0.12, 0), tub, 0.016);
  K.ham.material.emissiveIntensity = 0.55 * stiff * (0.8 + 0.2 * Math.sin(t * 4));
  // arc: drawn over [a, b] measured from the straight leg, downwards
  K.arc.geometry.dispose();
  K.arc.geometry = new THREE.RingGeometry(0.46, 0.53, Math.max(4, Math.round((b - a) * 24)), 1, -b, Math.max(0.01, b - a));
  K.arcMat.color.copy(MINT).lerp(RED, stiff);
  const keys = [
    { t: shot.a, p: [0.0, 1.45, 4.4], l: [0.05, 0.85, 0], o: 260 },
    { t: C.b_dauer, p: [0.1, 1.25, 3.5], l: [0.1, 0.85, 0], o: 260, d: 2 },
    { t: C.b_schnell, p: [0.0, 1.45, 4.4], l: [0.05, 0.85, 0], o: 260, d: 2 },
  ];
  W.applyCam(W.camAt(keys, t), t, 0.02);
  W.pin(el("pin-muskel"), [-0.25 + K.root.position.x, 1.15 - 0.17, 0.05]);
  W.renderer.render(kneeScene, W.camera);
}

/* ================================================================== ARM (Fall 1) */
// Right arm lying on a pillow, palm down; shoulder at the origin, arm along +x.
const armScene = scene3d();
const A = {};
{
  const skin = skinMat(0xeec0a0);
  A.skin = skin;
  add(armScene, slab(2.3, 1.0, 0.22, 0.2, 0.08), fabric(0xf4f1ea), [0.55, 0.11, 0]);
  A.sh = new THREE.Group();
  A.sh.position.set(-0.35, 0.36, 0);
  armScene.add(A.sh);
  // torso edge + shoulder ball
  add(A.sh, sphere(0.13, 48, 32), skin, [-0.04, 0, 0]).scale.set(1, 0.85, 1.05);
  add(A.sh, new THREE.CapsuleGeometry(0.085, 0.5, 12, 40), skin, [0.3, 0, 0], [0, 0, Math.PI / 2]).scale.set(1, 1, 0.92);
  A.el = new THREE.Group();
  A.el.position.set(0.62, 0, 0);
  A.sh.add(A.el);
  add(A.el, sphere(0.075, 32, 24), skin);
  const fore = new THREE.LatheGeometry([[0.001, -0.01], [0.062, 0.0], [0.068, 0.12], [0.058, 0.32], [0.045, 0.48], [0.043, 0.52], [0.001, 0.53]].map((p) => new THREE.Vector2(p[0], p[1])), 64);
  const fm = add(A.el, fore, skin, [0, 0, 0], [0, 0, -Math.PI / 2]);
  fm.scale.set(1, 1, 0.78);
  A.wr = new THREE.Group();
  A.wr.position.set(0.52, 0, 0);
  A.el.add(A.wr);
  // palm (deformed sphere), fingers (3 phalanges each), thumb
  const palm = add(A.wr, sphere(1, 48, 32), skin, [0.07, 0, 0]);
  palm.scale.set(0.085, 0.03, 0.068);
  A.fingers = [];
  const F = [[0.04, 0.0, [0.05, 0.032, 0.024], 0.0135], [0.014, 0.008, [0.055, 0.035, 0.025], 0.014], [-0.012, 0.004, [0.052, 0.033, 0.024], 0.0132], [-0.036, -0.01, [0.042, 0.026, 0.02], 0.0118]];
  F.forEach(([z, dx, L, r]) => {
    const segs = [];
    let parent = A.wr, x0 = 0.15 + dx;
    L.forEach((l, i) => {
      const g = new THREE.Group();
      g.position.set(i ? L[i - 1] : x0, 0, i ? 0 : z);
      parent.add(g);
      add(g, new THREE.CapsuleGeometry(r * (1 - i * 0.1), l, 8, 20), skin, [l / 2, 0, 0], [0, 0, Math.PI / 2]).scale.set(1, 1, 1.05);
      if (i === 2) add(g, sphere(r * 0.75, 20, 12), NAIL, [l * 0.7, r * 0.78, 0], [0, 0, 0], { cast: false }).scale.set(1.2, 0.3, 1);
      segs.push(g);
      parent = g;
    });
    A.fingers.push(segs);
  });
  // thumb: base on the radial side (−z), two segments
  A.th0 = new THREE.Group();
  A.th0.position.set(0.04, -0.005, -0.06);
  A.wr.add(A.th0);
  add(A.th0, new THREE.CapsuleGeometry(0.017, 0.045, 8, 20), skin, [0.03, 0, -0.012], [0, 0.4, Math.PI / 2]);
  A.th1 = new THREE.Group();
  A.th1.position.set(0.06, 0, -0.022);
  A.th0.add(A.th1);
  add(A.th1, new THREE.CapsuleGeometry(0.0155, 0.035, 8, 20), skin, [0.025, 0, 0], [0, 0, Math.PI / 2]);
  A.th2 = new THREE.Group();
  A.th2.position.set(0.05, 0, 0);
  A.th1.add(A.th2);
  add(A.th2, new THREE.CapsuleGeometry(0.014, 0.022, 8, 20), skin, [0.018, 0, 0], [0, 0, Math.PI / 2]);
  add(A.th2, sphere(0.011, 20, 12), NAIL, [0.026, 0.011, 0], [0, 0, 0], { cast: false }).scale.set(1.2, 0.3, 1);
  // palm-side cushion for the Schalenstellung (a rolled towel)
  A.roll = add(A.wr, new THREE.CapsuleGeometry(0.04, 0.1, 12, 24), fabric(0x9fe3c8), [0.11, -0.065, 0], [Math.PI / 2, 0, 0]);
}
// poses: s shoulder, e elbow, w wrist (flexion +), f finger curl per joint, tb thumb opposition
const POSE = {
  spast: { s: 0.0, e: 1.75, w: 0.45, f: 1.45, tb: 0.15 },
  neutral: { s: 0.0, e: 0.25, w: -0.1, f: 0.25, tb: 0.35 },
  schale: { s: 0.0, e: 0.25, w: -0.15, f: 0.55, tb: 1.0 },
};
function blend(a, b, k) { const o = {}; for (const key in a) o[key] = lerp(a[key], b[key], k); return o; }
function renderArm(t, shot) {
  let p = POSE.spast;
  // passive exercises: each joint starts on its word, moves through its range (≈ every 1.8 s), all return to neutral
  const end = C.f1_neutral + 0.4;
  const osc = (a, per) => (t < a || t > end ? 0 : 0.5 - 0.5 * Math.cos(((t - a) / per) * Math.PI * 2)) * (1 - P(t, end - 0.8, 0.8));
  const toEx = P(t, C.f1_finger - 0.2, 0.8);
  p = blend(POSE.spast, { s: 0, e: 1.2, w: 0.1, f: 1.2, tb: 0.2 }, toEx);
  const ex = {
    f: -1.05 * osc(C.f1_finger, 1.8),
    w: -0.55 * osc(C.f1_hg, 1.8),
    e: -0.95 * osc(C.f1_eb, 2.0),
    s: 0.55 * osc(C.f1_sch, 2.2),
  };
  p = { s: p.s + ex.s, e: p.e + ex.e, w: p.w + ex.w, f: p.f + ex.f, tb: p.tb };
  p = blend(p, POSE.neutral, P(t, C.f1_neutral, 1.0));
  p = blend(p, POSE.schale, P(t, C.f1_schale - 0.3, 1.2));
  A.sh.rotation.z = p.s;
  A.el.rotation.y = p.e;
  A.wr.rotation.z = -p.w;
  A.fingers.forEach((segs, i) => segs.forEach((g, j) => { g.rotation.z = -p.f * [0.9, 1.15, 0.8][j] * (1 + i * 0.04); }));
  A.th0.rotation.set(-0.9 * p.tb, -0.25 + 0.55 * p.tb, -0.2 * p.tb);
  A.th1.rotation.z = -0.25 - 0.35 * (1 - p.tb) * (p.f / 1.45);
  A.th2.rotation.z = -0.3 * (p.f / 1.45);
  // towel roll under the palm in the Schalenstellung
  const rk = P(t, C.f1_schale, 0.8);
  A.roll.visible = rk > 0.01;
  A.roll.scale.setScalar(Math.max(0.001, rk));
  A.sh.updateMatrixWorld(true);
  // camera: whole arm → hand close-up for the Schalenstellung
  const keys = [
    { t: shot.a, p: [0.55, 2.0, 2.4], l: [0.25, 0.35, -0.15], o: 400 },
    { t: C.f1_faust, p: [0.5, 1.55, 1.55], l: [0.3, 0.38, -0.3], o: 400, d: 1.8 },
    { t: C.f1_a, p: [0.75, 1.9, 2.6], l: [0.4, 0.4, -0.05], o: 400, d: 1.6 },
    { t: C.f1_hand - 0.2, p: [1.2, 1.15, 1.25], l: [0.85, 0.38, -0.12], o: 400, d: 1.8 },
  ];
  W.applyCam(W.camAt(keys, t), t, 0.015);
  const at = (g, v) => { const w = g.localToWorld(v.clone()); return [w.x, w.y, w.z]; };
  W.pin(el("pin-faust"), at(A.wr, V3(0.16, 0.04, 0)));
  const jt = t < C.f1_hg ? at(A.fingers[1][1], V3(0, 0.02, 0)) : t < C.f1_eb ? at(A.wr, V3(0, 0.05, 0)) : t < C.f1_sch ? at(A.el, V3(0, 0.08, 0)) : at(A.sh, V3(0, 0.12, 0));
  W.pin(el("pin-j"), jt);
  W.pin(el("pin-neutral"), at(A.el, V3(0.3, 0.07, 0)));
  W.pin(el("pin-schale"), at(A.wr, V3(0.13, 0.05, -0.03)));
  W.renderer.render(armScene, W.camera);
}

/* ================================================================== BED (Fall 2, Boss-Fall) */
// Bed along x: feet at −x, head at +x. Mattress top at y = MT.
const bedScene = scene3d();
const B = {};
const MT = 1.0;
const HIPX = 0.15; // hip joint x (the legs run to −x from here)
{
  const frameM = metal(0xd6dbe0);
  // frame, legs, head/foot boards
  add(bedScene, new THREE.BoxGeometry(4.6, 0.12, 2.0), frameM, [0.2, MT - 0.36, 0]);
  [[-1.95, 0.9], [-1.95, -0.9], [2.35, 0.9], [2.35, -0.9]].forEach(([x, z]) => add(bedScene, cyl(0.05, MT - 0.36), frameM, [x, (MT - 0.36) / 2, z]));
  add(bedScene, slab(0.08, 2.0, 0.9, 0.03, 0.02), new THREE.MeshPhysicalMaterial({ color: 0xe9e4da, roughness: 0.5, clearcoat: 0.5 }), [2.5, MT + 0.05, 0]);
  add(bedScene, slab(0.08, 2.0, 0.55, 0.03, 0.02), new THREE.MeshPhysicalMaterial({ color: 0xe9e4da, roughness: 0.5, clearcoat: 0.5 }), [-2.12, MT - 0.08, 0]);
  B.mat = add(bedScene, slab(4.4, 1.9, 0.3, 0.12, 0.08), fabric(0xe8eef2), [0.2, MT - 0.15, 0]);
  B.matMat = B.mat.material;
  add(bedScene, slab(0.8, 1.2, 0.2, 0.22, 0.09), fabric(0xffffff), [1.95, MT + 0.07, 0]);
  // patient (Herr B. / Herr M.): head, torso, arms, legs with knee + ankle joints
  B.body = new THREE.Group();
  bedScene.add(B.body);
  const skin = skinMat(0xeabd9d);
  B.skin = skin;
  const gown = fabric(0xbfe3d4);
  add(B.body, sphere(0.25, 48, 32), skin, [2.0, MT + 0.3, 0]).scale.set(1.05, 0.95, 0.9);
  add(B.body, new THREE.CapsuleGeometry(0.33, 0.95, 16, 40), gown, [1.05, MT + 0.22, 0], [0, 0, Math.PI / 2]).scale.set(0.62, 1, 1.25);
  add(B.body, new THREE.CapsuleGeometry(0.085, 0.95, 12, 24), skin, [1.05, MT + 0.12, 0.52], [0, 0, Math.PI / 2]);
  add(B.body, new THREE.CapsuleGeometry(0.085, 0.95, 12, 24), skin, [1.05, MT + 0.12, -0.52], [0, 0, Math.PI / 2]);
  add(B.body, new THREE.CapsuleGeometry(0.3, 0.2, 12, 40), gown, [0.35, MT + 0.2, 0], [0, 0, Math.PI / 2]).scale.set(0.6, 1, 1.25);
  B.legs = [-1, 1].map((side) => {
    const hip = new THREE.Group();
    hip.position.set(HIPX, MT + 0.17, side * 0.2);
    B.body.add(hip);
    const ori = new THREE.Group(); // leg-local frame: +y → world +x (towards the hip), toes (+z) → world +y
    ori.rotation.set(0, 0, -Math.PI / 2);
    hip.add(ori);
    const ori2 = new THREE.Group();
    ori2.rotation.y = -Math.PI / 2;
    ori.add(ori2);
    const mir = new THREE.Group();
    mir.scale.x = side < 0 ? 1 : -1;
    ori2.add(mir);
    const thigh = new THREE.Group(); // pivot at the hip (leg-local y = 2.0)
    mir.add(thigh);
    add(thigh, deformLeg(latheFrom(PROF, 1, 1.0, 2.0)), skin, [0, -2.0, 0]);
    const knee = new THREE.Group();
    knee.position.y = -0.93; // knee at leg-local y = 1.07
    thigh.add(knee);
    add(knee, deformLeg(latheFrom(PROF, 1, -1, 1.12)), skin, [0, -1.07, 0]);
    add(knee, sphere(0.112, 32, 24), skin, [0, 0, 0]);
    const shankBase = new THREE.Group();
    shankBase.position.y = -1.07;
    knee.add(shankBase);
    const ft = buildFoot(shankBase, skin);
    // heel marker (Dekubitus risk)
    const heel = add(shankBase, sphere(0.06, 24, 16), new THREE.MeshBasicMaterial({ color: 0xd9362b, transparent: true, opacity: 0, depthWrite: false }), [0, 0.06, -0.09], [0, 0, 0], { cast: false });
    return { hip, thigh, knee, ft, heel, shankBase };
  });
  // blanket: draped plane, height field recomputed per frame
  const BW = 4.0, BD = 2.3;
  B.blGeo = new THREE.PlaneGeometry(BW, BD, 120, 60).rotateX(-Math.PI / 2);
  B.blMat = fabric(0xc9d6e4, { side: THREE.DoubleSide, transparent: true, opacity: 1, sheenColor: new THREE.Color(0xf2f6ff) });
  B.blanket = add(bedScene, B.blGeo, B.blMat, [-0.15, 0, 0]);
  B.bl0 = Float32Array.from(B.blGeo.attributes.position.array);
  // Bettbogen (two arches over the feet), Fußstütze (padded board), knee roll
  B.bogen = new THREE.Group();
  bedScene.add(B.bogen);
  const arch = (x) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) { const a = Math.PI * (i / 24); pts.push(V3(x, MT + 0.02 + Math.sin(a) * 0.62, Math.cos(a) * 0.75)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.022, 10);
  };
  add(B.bogen, arch(-1.55), metal(0xe2e6ea));
  add(B.bogen, arch(-1.05), metal(0xe2e6ea));
  add(B.bogen, new THREE.CylinderGeometry(0.018, 0.018, 0.5, 10), metal(0xe2e6ea), [-1.3, MT + 0.64, 0], [0, 0, Math.PI / 2]);
  B.stuetze = add(bedScene, slab(0.14, 1.2, 0.5, 0.05, 0.05), fabric(0xbfe3d4), [-2.0, MT + 0.25, 0]);
  B.stM = B.stuetze.material;
  B.rolle = add(bedScene, new THREE.CapsuleGeometry(0.16, 0.9, 12, 32), fabric(0xf1d9a6), [HIPX - 0.93, MT + 0.12, 0], [Math.PI / 2, 0, 0]);
}
const tmpV = new THREE.Vector3();
function legPose(L, hipFlex, kneeFlex, plantar) {
  L.thigh.rotation.x = -hipFlex;
  L.knee.rotation.x = kneeFlex;
  L.ft.piv.rotation.x = plantar;
}
function renderBed(t, shot) {
  const boss = shot.id === "boss";
  // ---- state
  let plantar = 0, bogen = 0, stuetze = 0, heel = 0, rolle = 0, knee = 0, sink = 0, xray = 0, cover = 1;
  if (!boss) {
    plantar = 0.15 + 0.85 * P(t, C.f2_decke + 0.4, 2.0);
    xray = P(t, C.f2_haengen, 1.0);
    bogen = P(t, C.f2_bogen + 0.3, 1.2);
    stuetze = P(t, C.f2_stuetze, 1.0);
    plantar = lerp(plantar, 0, Math.max(bogen * 0.4, P(t, C.f2_90 + 0.6, 1.4)));
    const ex = t > C.f2_zehen - 0.2 && t < C.f2_haken - 0.3 ? 0.5 - 0.5 * Math.cos(((t - C.f2_zehen + 0.2) / 1.6) * Math.PI * 2) : 0;
    plantar += -0.32 * ex * P(t, C.f2_zehen - 0.2, 0.6);
    heel = P(t, C.f2_durch, 0.8);
  } else {
    cover = 0.45; // blanket over the torso only
    rolle = 1 - P(t, C.br_gestreckt, 1.4);
    knee = 0.32 * rolle;
    sink = 0.11 * (1 - P(t, C.br_matr + 1.0, 1.6));
    plantar = 0.25;
  }
  B.body.position.y = -sink;
  B.legs.forEach((L) => legPose(L, knee, 2 * knee, plantar));
  B.legs.forEach((L) => { L.heel.material.opacity = heel * (0.45 + 0.2 * Math.sin(t * 5)); });
  B.matMat.color.setHex(boss ? 0xf3ead8 : 0xe8eef2);
  B.bogen.visible = bogen > 0.01;
  B.bogen.position.y = (1 - bogen) * -0.7;
  B.bogen.scale.set(1, Math.max(0.001, bogen), 1);
  B.stuetze.visible = stuetze > 0.01 && !boss;
  B.stuetze.position.x = -2.0 - (1 - stuetze) * 0.6;
  B.stM.color.setHex(0xbfe3d4).lerp(RED, boss ? 0 : 0.6 * P(t, C.f2_wider, 0.8) * (1 - P(t, C.f2_ferse, 0.8)));
  B.rolle.visible = boss && rolle > 0.01;
  B.rolle.scale.setScalar(Math.max(0.001, rolle));
  // ---- blanket height field: rests on the body, the feet (toe height from the foot angle), the arches
  B.body.updateMatrixWorld(true);
  const toes = B.legs.map((L) => L.ft.fg.localToWorld(tmpV.set(0, 0.07, 0.26)).clone());
  const knees = B.legs.map((L) => L.knee.localToWorld(tmpV.set(0, 0, 0)).clone());
  const pos = B.blGeo.attributes.position, b0 = B.bl0;
  const ox = B.blanket.position.x;
  const xMin = cover < 1 ? HIPX - 0.05 : -2.05, xMax = 1.55;
  for (let i = 0; i < pos.count; i++) {
    const x = b0[i * 3] + ox, z = b0[i * 3 + 2];
    let h = MT + 0.03 - sink * 0.6;
    // legs: two rounded ridges from the hip to the ankles; torso
    const legH = (zc, kn) => {
      const dz = Math.abs(z - zc);
      const along = clamp((x - (-1.85)) / (HIPX + 0.3 + 1.85));
      const r = 0.12 + 0.1 * along;
      const kneeBump = kn.y - MT - 0.1;
      const kx = Math.exp(-Math.pow((x - kn.x) / 0.55, 2)) * Math.max(0, kneeBump);
      return dz < r * 1.6 ? MT - sink + (0.16 + 0.12 * along + kx) * Math.sqrt(Math.max(0, 1 - Math.pow(dz / (r * 1.6), 2))) : 0;
    };
    if (x > -1.9) h = Math.max(h, legH(-0.2, knees[0]), legH(0.2, knees[1]));
    if (x > HIPX - 0.1) h = Math.max(h, MT - sink + 0.44 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(z) / 0.62, 2))));
    // feet: tent up to the toes
    toes.forEach((tp) => {
      const d = Math.hypot((x - tp.x) * 1.4, z - tp.z);
      h = Math.max(h, tp.y + 0.02 - d * d * 1.6);
    });
    // Bettbogen lifts the blanket over the lower legs/feet
    if (bogen > 0.01 && x < -0.9) h = Math.max(h, MT + 0.02 + bogen * 0.64 * Math.sqrt(Math.max(0, 1 - Math.pow(z / 0.78, 2))));
    // drape over the mattress edges
    const ez = Math.abs(z) - 0.95;
    if (ez > 0) h = Math.min(h, MT + 0.02) - ez * 1.4;
    const ex2 = xMin - x;
    if (ex2 > 0) h = cover < 1 ? -5 : Math.min(h, MT + 0.02) - ex2 * 1.6; // Boss-Fall: legs uncovered
    if (x > xMax) h = -5;
    pos.setY(i, h);
  }
  pos.needsUpdate = true;
  B.blGeo.computeVertexNormals();
  B.blMat.opacity = 1 - 0.55 * xray;
  B.blMat.depthWrite = xray < 0.05;
  // ---- camera
  let keys;
  if (!boss) keys = [
    { t: shot.a, p: [-4.6, 3.3, 3.6], l: [-0.6, 1.1, 0], o: 400, f: 32 },
    { t: C.f2_decke, p: [-3.7, 2.1, 2.2], l: [-1.55, 1.15, 0], o: 400, d: 2.0 },
    { t: C.f2_bogen - 0.2, p: [-4.3, 2.7, 3.0], l: [-1.2, 1.2, 0], o: 400, d: 1.8 },
    { t: C.f2_stuetze - 0.4, p: [-1.2, 1.9, 3.1], l: [-1.75, 1.15, 0], o: 400, d: 1.8 },
    { t: C.f2_durch, p: [-1.0, 1.8, 2.9], l: [-1.75, 1.1, 0], o: 400, d: 1.8 },
  ];
  else keys = [
    { t: shot.a, p: [-1.2, 3.4, 5.6], l: [0.2, 1.0, 0], o: 0, f: 32 },
    { t: C.boss_m, p: [-1.0, 2.6, 5.4], l: [0.0, 1.0, 0], o: 400, d: 2.0 },
    { t: C.bm_rolle, p: [-1.9, 2.0, 4.0], l: [-0.75, 1.1, 0], o: 400, d: 1.8 },
    { t: C.bm_frage, p: [-1.0, 2.6, 5.4], l: [0.0, 1.0, 0], o: 400, d: 2.0 },
    { t: C.br_rolle, p: [-1.9, 2.0, 4.0], l: [-0.75, 1.1, 0], o: 400, d: 1.8 },
    { t: C.br_matr, p: [-0.4, 1.9, 4.6], l: [0.3, 0.95, 0], o: 400, d: 1.8 },
  ];
  W.applyCam(W.camAt(keys, t), t, 0.02);
  const l0 = B.legs[1];
  W.pin(el("pin-decke"), [-1.2, MT + 0.45, 0.35]);
  const tp = toes[1];
  W.pin(el("pin-spitz"), [tp.x, tp.y + 0.05, tp.z]);
  W.pin(el("pin-bogen"), [-1.3, MT + 0.68, 0.1]);
  W.pin(el("pin-stuetze"), [-2.0, MT + 0.45, 0.45]);
  const hp = l0.shankBase.localToWorld(tmpV.set(0, 0.06, -0.09));
  W.pin(el("pin-ferse"), [hp.x, hp.y, hp.z]);
  W.pin(el("pin-rolle"), [HIPX - 0.93, MT + 0.3, 0.5]);
  W.pin(el("pin-matr"), [0.7, MT - 0.05, 0.95]);
  W.renderer.render(bedScene, W.camera);
}

/* ================================================================== HIP (Fall 3) */
// Right hip, front view (lateral = +x): socket (acetabulum) in the pelvis, femur with head, neck,
// trochanters and shaft; a translucent hip/thigh silhouette for context.
const hipScene = scene3d(0xe4ece6);
const H = {};
const HC = V3(0, 1.45, 0); // centre of the femoral head
const AX = V3(-0.89, 0.45, 0).normalize(); // socket axis (points into the pelvis, medial-up)
function capBetween(parent, a, b, r, mat) {
  const d = b.clone().sub(a), len = d.length();
  const m = add(parent, new THREE.CapsuleGeometry(r, Math.max(0.001, len), 12, 32), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}
{
  const bone = boneMat(), cart = cartMat();
  H.bone = bone;
  H.pelvis = new THREE.Group();
  hipScene.add(H.pelvis);
  const wing = add(H.pelvis, sphere(1, 64, 40), bone, [-0.16, 1.86, -0.06], [0, -0.45, 0.3]);
  wing.scale.set(0.33, 0.34, 0.065);
  capBetween(H.pelvis, V3(-0.42, 2.12, 0.02), V3(0.1, 2.0, -0.12), 0.035, bone); // iliac crest
  const mass = add(H.pelvis, sphere(0.19, 48, 32), bone, [HC.x - 0.12, HC.y + 0.02, -0.02]);
  mass.scale.set(0.85, 1.0, 0.95);
  capBetween(H.pelvis, V3(HC.x - 0.14, HC.y - 0.12, 0.06), V3(-0.62, 1.22, 0.1), 0.05, bone); // pubic ramus
  capBetween(H.pelvis, V3(HC.x - 0.1, HC.y - 0.16, -0.06), V3(-0.18, 1.0, -0.08), 0.065, bone); // ischium
  capBetween(H.pelvis, V3(-0.62, 1.22, 0.1), V3(-0.2, 1.0, -0.08), 0.04, bone);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, AX);
  const cup = add(H.pelvis, new THREE.SphereGeometry(0.165, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), boneMat());
  cup.position.copy(HC); cup.quaternion.copy(q); cup.material.side = THREE.DoubleSide;
  H.cupMat = cup.material;
  const lin = add(H.pelvis, new THREE.SphereGeometry(0.15, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), cart);
  lin.position.copy(HC); lin.quaternion.copy(q); lin.material = cartMat(); lin.material.side = THREE.DoubleSide;
  const rim = add(H.pelvis, new THREE.TorusGeometry(0.165, 0.02, 12, 64), bone);
  rim.position.copy(HC); rim.quaternion.setFromUnitVectors(V3(0, 0, 1), AX);
  // femur in a pivot at the head centre
  H.fem = new THREE.Group();
  H.fem.position.copy(HC);
  hipScene.add(H.fem);
  H.head = add(H.fem, sphere(0.13, 48, 32), bone);
  const hc = add(H.fem, sphere(0.137, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.5), cart);
  hc.quaternion.copy(q);
  capBetween(H.fem, V3(0.05, -0.04, 0), V3(0.26, -0.2, 0), 0.068, bone); // neck
  add(H.fem, sphere(0.095, 32, 24), bone, [0.33, -0.22, -0.02]).scale.set(0.9, 1.35, 0.9); // greater trochanter
  add(H.fem, sphere(0.055, 24, 16), bone, [0.17, -0.36, 0.04]); // lesser trochanter
  capBetween(H.fem, V3(0.3, -0.3, 0), V3(0.2, -1.2, 0), 0.07, bone); // shaft
  // context: translucent hip + thigh
  const shell = skinMat(0xefc3a1, { transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide });
  capBetween(H.fem, V3(0.15, -0.3, 0), V3(0.12, -1.15, 0), 0.24, shell).castShadow = false;
  H.glow = add(hipScene, sphere(0.19, 32, 24), new THREE.MeshBasicMaterial({ color: 0xd9362b, transparent: true, opacity: 0, depthWrite: false }), [HC.x + 0.03, HC.y, HC.z + 0.02], [0, 0, 0], { cast: false });
}
function renderHip(t, shot) {
  const trap = shot.id === "f3hip";
  // Ben's idea: abduct + rotate (f3_spreiz) — interrupted by STOPP; in the trap shot: luxation
  const abd = trap ? 0.22 : 0.22 * P(t, C.f3_spreiz, 1.4);
  const rot = trap ? 0.2 : 0.2 * P(t, C.f3_spreiz + 0.8, 1.2);
  const lux = trap ? P(t, C.f3_lux + 0.6, 0.7) : 0;
  H.fem.rotation.set(0, rot + 0.35 * lux, abd + 0.12 * lux);
  H.fem.position.set(HC.x + 0.26 * lux, HC.y - 0.13 * lux, HC.z + 0.1 * lux);
  const pain = trap ? 0.45 + 0.35 * lux : 0.4 * P(t, C.f3_schmerz, 1.0);
  H.glow.material.opacity = pain * (0.3 + 0.1 * Math.sin(t * 4.5));
  H.bone.emissiveIntensity = 0.1 * lux;
  H.cupMat.emissiveIntensity = 0.45 * lux;
  const keys = trap ? [
    { t: shot.a, p: [0.7, 1.7, 5.0], l: [-0.05, 1.3, 0], o: 360 },
    { t: C.f3_lux, p: [0.6, 1.6, 4.0], l: [0.05, 1.35, 0], o: 360, d: 1.6 },
  ] : [
    { t: shot.a, p: [0.9, 1.7, 6.0], l: [-0.05, 1.15, 0], o: 400 },
    { t: C.f3_op, p: [0.7, 1.7, 5.0], l: [-0.05, 1.3, 0], o: 400, d: 2.0 },
    { t: C.f3_spreiz - 0.5, p: [0.7, 1.55, 5.4], l: [0.0, 1.1, 0], o: 400, d: 1.5 },
  ];
  W.applyCam(W.camAt(keys, t), t, 0.02);
  W.pin(el("pin-kopf"), [HC.x + 0.26 * lux - 0.02, HC.y + 0.13, HC.z + 0.15]);
  W.renderer.render(hipScene, W.camera);
}

W.mount({ legs: renderLegs, knee: renderKnee, arm: renderArm, bed: renderBed, hip: renderHip });
