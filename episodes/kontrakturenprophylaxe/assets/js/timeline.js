// Kontrakturenprophylaxe — „Fallbeispiel-Duell“ — the 2D timeline. Every entrance is keyed to a
// named cue (data.js: spoken time − 0.2 s). Scene windows, 3D fades and background come from the kit.
// Duel UI: scoreboard Ben : Nora, patient files (Akte), 5-s countdown (ticking clock in the audio),
// verdicts, the trap (STOPP + FALLE stamp), Boss-Fall banner.
(function () {
  var K = window.PWG.timeline({ transition: "fade" });
  var tl = K.tl, C = K.C, inn = K.inn, out = K.out, check = K.check, SH = K.SH;
  var CD = [[120.183, 125.183], [187.541, 192.541], [251.553, 256.553], [333.706, 338.706]]; // timing.json countdowns

  K.watermark([[C.willkommen, C.stopp], [C.f3_keine, C.outro]]);

  // ---------------------------------------------------------------- helpers
  function hide(sels) { tl.set(sels, { autoAlpha: 0 }, 0); }
  var shown = { b: 0, n: 0 };
  function score(side, idx, plusId, at) {
    var spans = document.querySelectorAll("#n" + side + " span");
    tl.to(spans[shown[side]], { autoAlpha: 0, y: -18, duration: 0.25, ease: "power2.in" }, at);
    tl.fromTo(spans[idx], { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: "back.out(2.2)", immediateRender: false }, at + 0.2);
    shown[side] = idx;
    tl.fromTo("#" + plusId, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out", immediateRender: false }, at);
    tl.to("#" + plusId, { autoAlpha: 0, y: -16, duration: 0.5, ease: "power2.in" }, at + 1.8);
    tl.to("#score", { scale: 1.07, duration: 0.18, yoyo: true, repeat: 1, ease: "sine.out" }, at + 0.15);
  }
  function countdown(i) {
    var a = CD[i - 1][0], b = CD[i - 1][1], p = "#cd" + i;
    tl.fromTo(p, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: "power2.out", immediateRender: false }, a - 0.15);
    tl.fromTo(p + " .cd-ring", { scale: 0.7 }, { scale: 1, duration: 0.45, ease: "back.out(1.8)", immediateRender: false }, a - 0.15);
    tl.fromTo(p + "-fg", { strokeDashoffset: 0 }, { strokeDashoffset: 804.2, duration: b - a, ease: "none", immediateRender: false }, a);
    tl.to(p + "-fg", { stroke: "#D9362B", duration: 1.2, ease: "none" }, b - 1.6);
    for (var k = 0; k < 5; k++) tl.fromTo(p + " .cd-clock", { scale: 1.12 }, { scale: 1, duration: 0.3, ease: "power2.out", immediateRender: false }, a + k);
    tl.to(p, { autoAlpha: 0, duration: 0.3, ease: "power2.in" }, b - 0.05);
  }
  function pop(sel, at) { tl.fromTo(sel, { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: "back.out(2.2)", immediateRender: false }, at); }
  function slam(sel, at, rot) {
    tl.fromTo(sel, { autoAlpha: 0, scale: 2.2, rotation: (rot || -10) * 2.4 }, { autoAlpha: 1, scale: 1, rotation: rot || -10, duration: 0.32, ease: "power4.in", immediateRender: false }, at);
    tl.to(sel, { scale: 1.06, duration: 0.12, yoyo: true, repeat: 1, ease: "sine.out" }, at + 0.32);
  }
  function hdr(sel, at) { inn(sel, at, { y: -16 }); }

  // ---------------------------------------------------------------- 0 · cold open
  hide(["#co1", "#co2", "#co3", "#co4", "#pin-mts"]);
  pop("#co1", C.c_struempfe);
  inn("#pin-mts", C.c_struempfe + 0.4, { fadeOnly: true });
  pop("#co2", C.c_wette);
  pop("#co3", C.c_woche);
  out(["#co1", "#co2", "#co3"], C.c_revanche - 0.4, 0.35);
  pop("#co4", C.c_revanche);

  // ---------------------------------------------------------------- 1 · sting (jingle)
  var S0 = SH.STING;
  tl.fromTo("#st-burst", { autoAlpha: 0, rotation: 0 }, { autoAlpha: 1, rotation: 30, duration: 5, ease: "none", immediateRender: false }, S0);
  tl.fromTo("#st-brand", { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: "back.out(2.4)", immediateRender: false }, S0 + 0.1);
  inn("#st-reihe", S0 + 0.5, { y: -16, scale: 0.9, ease: "back.out(2)" });
  tl.fromTo("#st-title", { autoAlpha: 0, scale: 1.9, letterSpacing: "0.12em" }, { autoAlpha: 1, scale: 1, letterSpacing: "-0.02em", duration: 0.32, ease: "power4.in", immediateRender: false }, S0 + 1.0);
  tl.to("#st-title", { scale: 1.04, duration: 0.1, yoyo: true, repeat: 1 }, S0 + 1.33);
  tl.fromTo("#st-duell", { autoAlpha: 0, scale: 0.6, rotation: -8 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.5, ease: "back.out(2.2)", immediateRender: false }, S0 + 1.8);

  // ---------------------------------------------------------------- 2 · Willkommen + rules
  hide(["#r-hdr", "#r1", "#r2", "#r3", "#r-stake", "#r-angst"]);
  inn("#r-folge", C.willkommen + 0.1);
  inn("#r-thema", C.title, { fadeOnly: true, scale: 0.95, dur: 0.7 });
  inn("#r-duell", C.duell, { y: 14 });
  out("#r-title", C.fbd - 0.2, 0.35);
  hdr("#r-hdr", C.fbd + 0.1);
  inn("#r1", C.r_drei, { y: 30 });
  inn("#r2", C.r_punkt, { y: 30 });
  inn("#r3", C.r_boss, { y: 30 });
  inn("#r-stake", C.verliert, { y: 24 });
  pop("#r-angst", C.angst);
  hide("#scorebox");
  inn("#scorebox", C.r_punkt + 0.6, { y: -30, dur: 0.6, ease: "back.out(1.6)" });
  out("#scorebox", C.summary - 0.3, 0.5);

  // ---------------------------------------------------------------- 3 · Basis (knee)
  hide(["#b-card", "#b-r1", "#b-r2", "#b-time", "#b-t1", "#b-t2", "#b-allg", "#pin-muskel"]);
  inn("#b-card", C.b_dauer - 0.3, { x: 30 });
  inn("#b-r1", C.b_beugen, { x: -16 });
  inn("#b-r2", C.b_steif, { x: -16 });
  inn("#pin-muskel", C.b_dauer + 0.8, { fadeOnly: true });
  out("#pin-muskel", C.b_schnell - 0.3, 0.3);
  out("#b-card", C.b_schnell - 0.3, 0.35);
  inn("#b-time", C.b_schnell + 0.1, { x: 30 });
  inn("#b-t1", C.b_vier, { x: -16 });
  tl.to("#b-fill", { scaleY: 0.45, duration: 1.4, ease: "power2.inOut" }, C.b_vier + 0.3);
  inn("#b-t2", C.b_monate, { x: -16 });
  tl.to("#b-fill", { scaleY: 1, duration: 1.4, ease: "power2.inOut" }, C.b_monate + 0.3);
  inn("#b-allg", C.b_allg, { y: 14 });

  // ---------------------------------------------------------------- 4 · Ursachen
  // Ben names the first three causes → card with name; Nora explains → its line appears
  inn("#u1", C.ub_neuro, { y: 30 });
  inn("#u2", C.ub_derma, { y: 30 });
  inn("#u3", C.ub_myo, { y: 30 });
  hide(["#u1 .t", "#u2 .t", "#u3 .t"]);
  inn("#u1 .t", C.u_neuro, { y: 12 });
  inn("#u2 .t", C.u_derma, { y: 12 });
  inn("#u3 .t", C.u_myo, { y: 12 });
  inn("#u4", C.u_gelenk, { y: 30 });
  inn("#u5", C.u_psycho, { y: 30 });

  // ---------------------------------------------------------------- 5 · Fall 1 (arm)
  hide(["#f1-akte", "#f1a1", "#f1a2", "#f1a3l", "#f1a3", "#f1a4", "#f1q", "#f1-ans", "#f1-art", "#pin-faust", "#pin-j", "#pin-schale", "#pin-neutral"]);
  hdr("#f1-hdr", C.bereit + 0.6);
  inn("#f1-akte", C.f1 - 0.3, { x: 40, dur: 0.6 });
  inn("#f1a1", C.f1 + 0.4, { x: -14 });
  inn("#f1a2", C.f1_hemi, { x: -14 });
  inn("#f1a3l", C.f1_faust, { fadeOnly: true });
  inn("#f1a3", C.f1_faust, { x: -14 });
  inn("#f1a4", C.f1_ell, { x: -14 });
  inn("#pin-faust", C.f1_faust + 0.3, { fadeOnly: true });
  out("#pin-faust", C.f1_passiv, 0.3);
  pop("#f1q", C.f1_frage);
  countdown(1);
  out("#f1-akte", C.f1_a - 0.3, 0.35);
  inn("#f1-ans", C.f1_a - 0.1, { x: 30 });
  pop("#f1-art", C.f1_a);
  check("#f1c1", C.f1_passiv, C.f1_sch + 0.8);
  ["j1", "j2", "j3", "j4"].forEach(function (j, i) {
    var at = [C.f1_finger, C.f1_hg, C.f1_eb, C.f1_sch][i];
    tl.fromTo("#" + j, { color: "#36463E" }, { color: "#1B8F5A", fontWeight: 800, duration: 0.2, immediateRender: false }, at);
    tl.set("#pj" + (i + 1), { display: "inline" }, at);
    if (i) tl.set("#pj" + i, { display: "none" }, at);
  });
  inn("#pin-j", C.f1_finger, { fadeOnly: true, dur: 0.3 });
  out("#pin-j", C.f1_vors, 0.3);
  check("#f1c2", C.f1_vors, C.f1_fuenf + 1.6);
  check("#f1c3", C.f1_neutral, C.f1_neutral + 1.8);
  inn("#pin-neutral", C.f1_neutral + 0.6, { fadeOnly: true });
  out("#pin-neutral", C.f1_lager, 0.3);
  check("#f1c4", C.f1_hand, C.f1_daumen + 1.4);
  inn("#pin-schale", C.f1_schale, { fadeOnly: true });
  check("#f1c5", C.f1_physio, C.f1_physio + 2.6);

  // ---------------------------------------------------------------- 6 · Fall 1 bonus (stairs)
  hide(["#sx1", "#sx2", "#sx3", "#sx4", "#sx-res", "#sx-ok"]);
  inn("#sx1", C.f1_stufe, { y: 40 });
  inn("#sx2", C.f1_aa, { y: 40 });
  inn("#sx3", C.f1_aktiv, { y: 40 });
  inn("#sx4", C.f1_resist, { y: 40 });
  slam("#sx-ok", C.f1_sauber, -8);
  inn("#sx-res", C.f1_res, { y: 16 });
  score("b", 1, "pb1", C.p_1_0);

  // ---------------------------------------------------------------- 7 · Fall 2 (bed)
  hide(["#f2-akte", "#f2a1", "#f2a2", "#f2a3", "#f2a4", "#f2-kenn", "#f2-ans", "#f2-spitz", "#f2-sonder", "#f2n1", "#f2n2", "#f2n3", "#f2-haken", "#f2-wid", "#f2-deku", "#f2-f1",
    "#pin-decke", "#pin-spitz", "#pin-bogen", "#pin-stuetze", "#pin-ferse"]);
  hdr("#f2-hdr", C.f2 + 0.2);
  inn("#f2-akte", C.f2_bett - 0.3, { x: 40, dur: 0.6 });
  inn("#f2a1", C.f2_bett, { x: -14 });
  inn("#f2a2", C.f2_decke, { x: -14 });
  inn("#f2a3", C.f2_haengen, { x: -14 });
  inn("#f2a4", C.f2_schien, { x: -14 });
  pop("#f2-kenn", C.f2_kenn);
  inn("#pin-decke", C.f2_decke + 0.4, { fadeOnly: true });
  out("#pin-decke", C.f2_haengen, 0.3);
  inn("#pin-spitz", C.f2_haengen + 0.4, { fadeOnly: true });
  out("#pin-spitz", C.f2_bogen, 0.3);
  countdown(2);
  out("#f2-akte", C.f2_spitz - 0.3, 0.35);
  inn("#f2-ans", C.f2_spitz - 0.1, { x: 30 });
  pop("#f2-spitz", C.f2_spitz + 0.5);
  inn("#f2-sonder", C.f2_sonder, { y: 10 });
  inn("#f2n1", C.f2_bogen, { x: -20 });
  inn("#pin-bogen", C.f2_bogen + 0.8, { fadeOnly: true });
  out("#pin-bogen", C.f2_90, 0.3);
  inn("#f2n2", C.f2_90, { x: -20 });
  inn("#pin-stuetze", C.f2_stuetze, { fadeOnly: true });
  out("#pin-stuetze", C.f2_sprung, 0.3);
  inn("#f2n3", C.f2_sprung, { x: -20 });
  out("#f2-ans", C.f2_haken - 0.3, 0.35);
  inn("#f2-haken", C.f2_haken - 0.1, { x: 30 });
  inn("#f2-wid", C.f2_wider, { y: 14 });
  inn("#pin-ferse", C.f2_durch, { fadeOnly: true });
  pop("#f2-deku", C.f2_deku);
  pop("#f2-f1", C.f2_folge1);
  check("#f2c", C.f2_ferse, C.f2_ferse + 2.6);
  score("n", 1, "pn1", C.p_1_1);

  // ---------------------------------------------------------------- 8 · Fall 3 (hip)
  hide(["#f3-akte", "#f3a1", "#f3a2", "#f3a3", "#f3q", "#f3-ben"]);
  inn("#f3-akte", C.f3_frau - 0.3, { x: 40, dur: 0.6 });
  inn("#f3a1", C.f3_op, { x: -14 });
  inn("#f3a2", C.f3_schmerz, { x: -14 });
  inn("#f3a3", C.f3_schon, { x: -14 });
  pop("#f3q", C.f3_frage);
  countdown(3);
  pop("#f3-ben", C.f3_huefte);

  // ---------------------------------------------------------------- 9 · STOPP
  tl.fromTo("#sp-t", { autoAlpha: 0, scale: 2.4 }, { autoAlpha: 1, scale: 1, duration: 0.25, ease: "power4.in", immediateRender: false }, C.stopp + 0.15);
  tl.to("#sp-t", { x: 14, duration: 0.05, yoyo: true, repeat: 7, ease: "none" }, C.stopp + 0.45);

  // ---------------------------------------------------------------- 10 · the trap (hip luxation)
  hide(["#f3-lux", "#f3-falle", "#pin-kopf"]);
  inn("#f3-lux", C.f3_lux, { x: 30 });
  inn("#pin-kopf", C.f3_raus, { fadeOnly: true });
  slam("#f3-falle", C.f3_falle + 0.6, -10);

  // ---------------------------------------------------------------- 11 · stattdessen
  hide(["#f3-res", "#f3-naeher"]);
  check("#f3c1", C.f3_m1, C.f3_m1b + 1.6);
  check("#f3c2", C.f3_m2, C.f3_m2 + 3.4);
  check("#f3c3", C.f3_m3, C.f3_m3 + 2.0);
  check("#f3c4", C.f3_m4, C.f3_m4 + 2.6);
  inn("#f3-res", C.f3_rettung, { x: 30 });
  score("n", 2, "pn2", C.p_2_1);
  pop("#f3-naeher", C.f3_naeher);

  // ---------------------------------------------------------------- 12 · Boss-Fall (bed)
  hide(["#bo-hdr", "#bo-akte", "#bma1", "#bma2", "#bma3", "#bma4", "#bma5", "#bmq", "#bo-risk", "#rk1", "#rk2", "#rk3", "#rk4", "#pin-rolle", "#pin-matr", ".bs"]);
  tl.fromTo("#bo-banner .bb", { autoAlpha: 0, scale: 2, rotation: -6 }, { autoAlpha: 1, scale: 1, rotation: -2, duration: 0.35, ease: "power4.in", immediateRender: false }, C.boss + 0.4);
  pop("#bo-banner .bs", C.boss_dop);
  out("#bo-banner", C.boss_m - 0.4, 0.4);
  hdr("#bo-hdr", C.boss_m);
  inn("#bo-akte", C.boss_m, { x: 40, dur: 0.6 });
  inn("#bma1", C.bm_dep, { x: -14 });
  inn("#bma2", C.bm_zehn, { x: -14 });
  inn("#bma3", C.bm_matr, { x: -14 });
  inn("#bma4", C.bm_rolle, { x: -14 });
  inn("#bma5", C.bm_knie, { x: -14 });
  pop("#bmq", C.bm_frage);
  inn("#pin-matr", C.bm_matr + 0.4, { fadeOnly: true });
  out("#pin-matr", C.bm_rolle, 0.3);
  inn("#pin-rolle", C.bm_rolle + 0.6, { fadeOnly: true });
  out("#pin-rolle", C.bm_frage, 0.3);
  countdown(4);
  out("#bo-akte", C.br_immo - 0.3, 0.35);
  inn("#bo-risk", C.br_immo - 0.1, { x: 30 });
  inn("#rk1", C.br_immo + 0.4, { x: -20 });
  inn("#rk2", C.br_psy, { x: -20 });
  inn("#rk3", C.br_rolle, { x: -20 });
  tl.fromTo("#pin-rolle", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, immediateRender: false }, C.br_rolle + 0.3);
  out("#pin-rolle", C.br_gestreckt + 0.8, 0.3);
  inn("#rk4", C.br_matr, { x: -20 });
  tl.fromTo("#pin-matr", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, immediateRender: false }, C.br_matr + 0.3);
  out("#pin-matr", C.bm_mob - 0.6, 0.3);

  // ---------------------------------------------------------------- 13 · Boss-Fall measures
  hide(["#mk2", "#mk3", "#mk4", "#kamm", "#kl1", "#kl2", "#kl3", "#kl4", "#bm-mot"]);
  inn("#mk1", C.bm_mob + 0.2, { x: -20 });
  inn("#mk2", C.bm_alltag, { x: -20 });
  inn("#mk3", C.bm_haare, { x: -20 });
  inn("#kamm", C.bm_haare + 0.2, { scale: 0.95, y: 0 });
  [C.bm_finger, C.bm_hand, C.bm_eb, C.bm_sch].forEach(function (at, i) {
    tl.to("#kj" + (i + 1), { fill: "#2ECC91", stroke: "#1B8F5A", duration: 0.25 }, at);
    tl.fromTo("#kj" + (i + 1), { scale: 1.6, svgOrigin: "0 0" }, { scale: 1, duration: 0.35, ease: "back.out(2)", immediateRender: false }, at);
    inn("#kl" + (i + 1), at, { y: 10 });
  });
  inn("#mk4", C.bm_letzt, { x: -20 });
  inn("#bm-mot", C.bm_motiv, { y: 14 });

  // ---------------------------------------------------------------- 14 · result 3 : 4
  hide(["#w-rev", "#w-sock", "#w-klappe"]);
  inn("#w-zus", C.doppelt, { y: 20 });
  score("b", 2, "pb2", C.p_4_3);
  score("n", 3, "pn3", C.p_4_3 + 0.1);
  tl.fromTo("#score-glow", { opacity: 0 }, { opacity: 1, duration: 0.5, immediateRender: false }, C.fuer_mich);
  tl.fromTo("#w-rev", { autoAlpha: 0, scale: 1.6 }, { autoAlpha: 1, scale: 1, duration: 0.4, ease: "power4.in", immediateRender: false }, C.revanche);
  inn("#w-sock", C.deine, { y: 20 });
  tl.fromTo("#w-sock .sock", { x: 520, rotation: 20 }, { x: 0, rotation: 0, duration: 0.9, ease: "power3.out", immediateRender: false }, C.deine + 0.4);
  pop("#w-klappe", C.klappe);

  // ---------------------------------------------------------------- 15 · summary
  hide(["#zs1", "#zs2", "#zs3"]);
  inn("#zs1", C.s_aktiv - 0.3, { y: 30 });
  [["z11", C.s_aktiv], ["z12", C.s_passiv], ["z13", C.s_fuenf], ["z14", C.s_neutral], ["z15", C.s_schmerz]].forEach(function (d) { inn("#" + d[0], d[1], { x: -14 }); });
  inn("#zs2", C.s_lager, { y: 30 });
  [["z21", C.s_nn], ["z22", C.s_rolle], ["z23", C.s_weich], ["z24", C.s_bogen]].forEach(function (d) { inn("#" + d[0], d[1], { x: -14 }); });
  inn("#zs3", C.s_hop, { y: 30 });
  inn("#z31", C.s_finger, { x: -14 });
  inn("#z32", C.s_physio, { x: -14 });

  // ---------------------------------------------------------------- outro
  inn("#o-brand", C.outro + 0.2, { y: -20 });
  inn("#o-abo", C.abo);
  inn("#o-kom", C.kommentare);
  inn("#o-bye", C.bis);

  window.__pwgTimeline = tl;
})();
