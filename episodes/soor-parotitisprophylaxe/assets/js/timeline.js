// Soor- und Parotitisprophylaxe — „Tatort Mund“ — the 2D timeline. Every entrance is keyed to a
// named cue (data.js: spoken time − 0.2 s). Scene windows, 3D fades and background come from the kit.
// Krimi UI: crime tape, Fallakte, numbered evidence markers, wanted cards, Pinnwand with red threads,
// stamps (FALL NICHT GELÖST · AKTE GESCHLOSSEN · FALL GELÖST).
(function () {
  var K = window.PWG.timeline({ transition: "fade" });
  var tl = K.tl, C = K.C, inn = K.inn, out = K.out, check = K.check, SH = K.SH;
  var by = SH.by;

  K.watermark([[C.fall, C.outro]]);

  // ---------------------------------------------------------------- helpers
  function hide(sels) { tl.set(sels, { autoAlpha: 0 }, 0); }
  function pop(sel, at) { tl.fromTo(sel, { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: "back.out(2.2)", immediateRender: false }, at); }
  function slam(sel, at, rot) {
    tl.fromTo(sel, { autoAlpha: 0, scale: 2.2, rotation: (rot || -10) * 2.4 }, { autoAlpha: 1, scale: 1, rotation: rot || -10, duration: 0.32, ease: "power4.in", immediateRender: false }, at);
    tl.to(sel, { scale: 1.06, duration: 0.12, yoyo: true, repeat: 1, ease: "sine.out" }, at + 0.32);
  }
  function hdr(sel, at) { inn(sel, at, { y: -16 }); }
  // 3D pins live outside the scenes: each is shown in explicit windows
  function pinWin(id, a, b) {
    tl.fromTo("#" + id, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: "power2.out", immediateRender: false }, a);
    out("#" + id, b, 0.3);
  }
  function draw(sel, at, dur) {
    document.querySelectorAll(sel).forEach(function (p) {
      var L = Math.ceil(p.getTotalLength ? p.getTotalLength() : 600) + 2;
      p.style.strokeDasharray = L;
      tl.fromTo(p, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: dur || 0.6, ease: "power2.inOut", immediateRender: false }, at);
      tl.set(p, { strokeDashoffset: L }, 0);
    });
  }

  // ---------------------------------------------------------------- pins
  hide("#pins > .anchor");
  pinWin("pin-gold", C.struempfe + 0.8, by.legs.b - 0.4);
  pinWin("pin-gold", C.geloest + 1.2, by.ende.b - 0.4);
  pinWin("pin-nasen", C.sauer, by.fall.b - 0.4);
  pinWin("pin-nasen", C.m2 + 0.3, C.m3);
  pinWin("pin-hand", C.handschuhe, by.spuren.b - 0.4);
  pinWin("pin-lampe", C.lampe, by.spuren.b - 0.4);
  pinWin("pin-spatel", C.spatel, by.spuren.b - 0.4);
  pinWin("pin-prothese", C.befund + 0.4, C.lampe_an + 0.8);
  pinWin("pin-zunge", C.zunge, by.befund.b - 0.4);
  pinWin("pin-wange", C.wange_i, by.befund.b - 0.4);
  pinWin("pin-backe", C.linke + 0.8, C.verd2);
  pinWin("pin-druese", C.druese, by.paro.b - 0.4);
  pinWin("pin-druese", C.arbeitet, by.praev.b - 0.4);

  // ---------------------------------------------------------------- 0 · cold open (dark)
  tl.set("#night", { opacity: 1 }, 0);
  tl.to("#night", { opacity: 0, duration: 0.5, ease: "power2.inOut" }, SH.STING - 0.3);
  hide(["#co-door", "#co1", "#co2", "#co3", "#co4"]);
  tl.fromTo("#co-tape1", { x: -2200 }, { x: 0, duration: 0.7, ease: "power3.out", immediateRender: false }, 0.05);
  tl.fromTo("#co-tape2", { x: 2200 }, { x: 0, duration: 0.7, ease: "power3.out", immediateRender: false }, 0.25);
  tl.set(["#co-tape1", "#co-tape2"], { x: 2200 }, 0);
  tl.set("#co-tape1", { x: -2200 }, 0);
  inn("#co-door", C.c_tatort + 0.6, { x: -30 });
  pop("#co1", C.c_tatort + 0.2);
  pop("#co2", C.c_opfer);
  out(["#co1", "#co2"], 5.6, 0.3);
  pop("#co3", 5.95);
  pop("#co4", C.c_heute);

  // ---------------------------------------------------------------- 1 · sting (jingle)
  var S0 = SH.STING;
  tl.fromTo("#st-burst", { autoAlpha: 0, rotation: 0 }, { autoAlpha: 1, rotation: 30, duration: 5, ease: "none", immediateRender: false }, S0);
  tl.fromTo("#st-brand", { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: "back.out(2.4)", immediateRender: false }, S0 + 0.1);
  inn("#st-reihe", S0 + 0.5, { y: -16, scale: 0.9, ease: "back.out(2)" });
  tl.fromTo("#st-title", { autoAlpha: 0, scale: 1.9, letterSpacing: "0.12em" }, { autoAlpha: 1, scale: 1, letterSpacing: "-0.02em", duration: 0.32, ease: "power4.in", immediateRender: false }, S0 + 1.0);
  tl.to("#st-title", { scale: 1.04, duration: 0.1, yoyo: true, repeat: 1 }, S0 + 1.33);
  tl.fromTo("#st-duell", { autoAlpha: 0, scale: 0.6, rotation: -8 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.5, ease: "back.out(2.2)", immediateRender: false }, S0 + 1.8);

  // ---------------------------------------------------------------- 2 · Willkommen
  hide(["#i-thema", "#i-bevor"]);
  inn("#i-folge", C.willkommen + 0.1);
  inn("#i-thema", C.thema, { fadeOnly: true, scale: 0.95, dur: 0.7 });
  inn("#i-bevor", C.bevor, { y: 14 });

  // ---------------------------------------------------------------- 3 · gold stockings
  hide(["#lg1", "#lg2", "#lg3", "#lg4", "#lg5"]);
  pop("#lg1", C.struempfe + 0.2);
  pop("#lg2", C.wette);
  pop("#lg3", 30.45);
  out(["#lg1", "#lg2"], C.warm - 0.3, 0.3);
  pop("#lg4", C.warm);
  pop("#lg5", C.verstehe);

  // ---------------------------------------------------------------- 4 · Der Fall (head)
  hide(["#fa-hdr", "#fa-akte", "#fa1", "#fa2", "#fa3", "#fa4", "#fa5", "#fa6", "#fa-q", "#fa-fuer"]);
  hdr("#fa-hdr", C.fall + 0.4);
  inn("#fa-akte", C.weber - 0.2, { x: 40, dur: 0.6 });
  inn("#fa1", C.woche, { x: -14 });
  inn("#fa2", C.anti, { x: -14 });
  inn("#fa3", C.sauer, { x: -14 });
  inn("#fa4", C.prothese, { x: -14 });
  inn("#fa5", C.trinkt, { x: -14 });
  inn("#fa6", C.isst, { x: -14 });
  out("#fa-akte", C.morgen - 0.3, 0.35);
  inn("#fa-q", C.morgen, { x: 30 });
  pop("#fa-fuer", C.fuer_uns);

  // ---------------------------------------------------------------- 5 · Spurensicherung (kit)
  hide(["#sp1", "#sp2", "#sp3", "#sp-erst", "#sp-nie", "#sp-card"]);
  inn("#sp-card", C.handschuhe - 0.3, { x: 30 });
  inn("#sp1", C.handschuhe, { x: -16 });
  inn("#sp2", C.lampe, { x: -16 });
  inn("#sp3", C.spatel, { x: -16 });
  inn("#sp-erst", C.erklaeren - 0.6, { y: 24 });
  inn("#sp-nie", C.niemand, { y: 10 });

  // ---------------------------------------------------------------- 6 · Befund (mouth)
  hide(["#bf-card", "#bf1", "#bf2", "#bf3", "#bf-v1"]);
  inn("#bf-card", C.belege - 0.2, { x: 30 });
  inn("#bf1", C.zunge, { x: -16 });
  inn("#bf2", C.wange_i, { x: -16 });
  inn("#bf3", C.geroetet, { y: 12 });
  slam("#bf-v1", C.verd1, -2);

  // ---------------------------------------------------------------- 7 · Soor (mouth)
  hide(["#so-card", "#so1", "#so2", "#so3", "#so4", "#so5", "#loop", "#ln1", "#ln2", "#ln3", "#ln-c", "#so-wange"]);
  inn("#so-card", C.hefe - 0.4, { x: 30 });
  inn("#so1", C.hefe, { x: -14 });
  inn("#so2", C.pilz, { x: -14 });
  inn("#so3", C.typisch, { x: -14 });
  inn("#so4", C.typisch + 0.3, { y: 10 });
  inn("#so5", C.deshalb, { x: -14 });
  out("#so-card", C.schlimmer - 0.3, 0.35);
  inn("#loop", C.schlimmer, { x: 30 });
  inn("#ln1", C.schlimmer + 0.3, { scale: 0.9, y: 0 });
  draw("#lp1", C.schlimmer + 0.8, 0.6);
  inn("#ln2", C.schlimmer + 1.2, { scale: 0.9, y: 0 });
  draw("#lp2", C.trocken - 0.4, 0.6);
  inn("#ln3", C.trocken, { scale: 0.9, y: 0 });
  draw("#lp3", C.teufel - 0.6, 0.6);
  pop("#ln-c", C.teufel);
  pop("#so-wange", C.haelt);

  // ---------------------------------------------------------------- 8 · Parotitis (head)
  hide(["#pa-card", "#pa1", "#pa2", "#pa-w", "#pw1", "#pw2", "#pw3", "#pw4"]);
  inn("#pa-card", C.ohr - 0.4, { x: 30 });
  inn("#pa1", C.ohr, { x: -16 });
  inn("#pa2", C.kauen_weh, { x: -16 });
  out("#pa-card", C.verd2 - 0.3, 0.35);
  inn("#pa-w", C.verd2, { x: 30 });
  inn("#pw1", C.p_def, { x: -14 });
  inn("#pw2", C.entsteht, { x: -14 });
  inn("#pw3", C.schwillt, { x: -14 });
  inn("#pw4", C.schwillt + 0.3, { y: 10 });

  // ---------------------------------------------------------------- 9 · Die Bande
  hide(["#bd-t", "#bd1", "#bd2", "#bd-st"]);
  inn("#bd-t", C.bande + 0.1, { y: 14 });
  tl.fromTo("#bd1", { autoAlpha: 0, x: -200, rotation: -12 }, { autoAlpha: 1, x: 0, rotation: -3, duration: 0.5, ease: "back.out(1.6)", immediateRender: false }, C.bande + 0.5);
  tl.fromTo("#bd2", { autoAlpha: 0, x: 200, rotation: 12 }, { autoAlpha: 1, x: 0, rotation: 2.5, duration: 0.5, ease: "back.out(1.6)", immediateRender: false }, C.bande + 0.8);
  slam("#bd-st", C.bande2, -6);

  // ---------------------------------------------------------------- 10 · Das Motiv (Pinnwand)
  hide(["#mo-photo", "#mo1", "#mo2", "#mo3", "#mo3s", "#mo4", "#mo5", "#mo-kauen", "#mo-st"]);
  pop("#mo-photo", C.warum_w);
  [["mo1", "#th1", C.m1], ["mo2", "#th2", C.m2], ["mo3", "#th3", C.m3], ["mo4", "#th4", C.m4], ["mo5", "#th5", C.m5]].forEach(function (d) {
    draw(d[1], d[2] - 0.1, 0.5);
    inn("#" + d[0], d[2] + 0.2, { x: -20 });
  });
  pop("#mo-kauen", C.kauen);
  out("#mo-kauen", C.ohne + 0.5, 0.3);
  inn("#mo3s", C.nicht_kaut, { y: 8 });
  tl.to("#mo3", { boxShadow: "0 0 0 4px rgba(46,204,145,.7), 0 16px 40px rgba(11,63,40,.16)", duration: 0.4 }, C.essen);
  tl.to("#mo3", { boxShadow: "0 0 0 0px rgba(46,204,145,0), 0 16px 40px rgba(11,63,40,.16)", duration: 0.4 }, C.m4 - 0.3);
  slam("#mo-st", C.tatmotiv, -7);

  // ---------------------------------------------------------------- 11 · Risiko
  hide(["#ri-sub", "#r1", "#r2", "#r3", "#r4", "#r5", "#ri-schirm"]);
  inn("#ri-sub", C.mehrere, { y: 14 });
  ["r1", "r2", "r3", "r4", "r5"].forEach(function (r) { pop("#" + r, C[r]); });
  inn("#ri-schirm", C.schirm, { y: 20 });

  // ---------------------------------------------------------------- 12 · Die Falle
  hide(["#fl-plan", "#fl-gel", "#fl-st", "#fl-warum", "#fl-jetzt", "#flc2s"]);
  inn("#fl-plan", C.plan + 0.2, { y: 24 });
  pop("#fl-gel", C.geloest_b);
  slam("#fl-st", C.nicht_geloest, -8);
  tl.to("#fl-plan", { opacity: 0.45, duration: 0.4 }, C.nicht_geloest + 0.4);
  inn("#fl-warum", C.schon_da, { x: 30 });
  inn("#fl-jetzt", C.arzt - 0.2, { x: 30 });
  check("#flc1", C.arzt, C.behandlung + 0.8);
  check("#flc2", C.doku, C.doku + 2.0);
  inn("#flc2s", C.schwell, { y: 8 });

  // ---------------------------------------------------------------- 13 · Prophylaxe
  hide(["#pr1", "#pr2", "#pr3", "#pr3o", "#pr4", "#pr5", "#pc1", "#pc2", "#pc3", "#pv-geheim", "#pv-kein", "#pv-saures", "#pv-arb", "#pv-haengt"]);
  inn("#pr1", C.p1, { x: -24 });
  inn("#pr2", C.p2, { x: -24 });
  inn("#pr3", C.p3, { x: -24 });
  pop("#pr3o", C.vergessen + 1.0);
  inn("#pr4", C.p4, { x: -24 });
  inn("#pr5", C.p5, { x: -24 });
  pop("#pc1", C.p5_tr);
  pop("#pc2", C.kaugummi);
  pop("#pc3", C.zitrone);
  pop("#pv-geheim", C.geheim);
  out("#pv-geheim", C.saures - 0.4, 0.3);
  pop("#pv-kein", C.kein_geheim);
  out("#pv-kein", C.saures - 0.4, 0.3);
  inn("#pv-saures", C.saures, { y: 20 });
  inn("#pv-arb", C.arbeitet, { y: 8 });
  pop("#pv-haengt", C.haengt);
  // the 3D layer changes sets inside this shot (mouth → denture → mouth → drinks → head): quick fade
  [C.p3, C.p4, C.p5, C.saures].forEach(function (x) {
    tl.to("#world", { opacity: 0, duration: 0.2, ease: "power1.in" }, x - 0.37);
    tl.to("#world", { opacity: 1, duration: 0.35, ease: "power1.out" }, x - 0.13);
  });

  // ---------------------------------------------------------------- 14 · Das Urteil
  hide(["#ur-hdr", "#uc1", "#uc2", "#uc3", "#uc4", "#uc5"]);
  slam("#ur-akte", C.akte_zu + 0.2, -6);
  out("#ur-akte", C.urteil + 0.4, 0.35);
  hdr("#ur-hdr", C.urteil + 0.6);
  inn("#uc1", C.u_soor, { y: 24 });
  inn("#uc2", C.u_paro, { y: 24 });
  inn("#uc3", C.u_haupt, { y: 24 });
  inn("#uc4", C.u_proph, { y: 24 });
  inn("#uc5", C.u_taeter, { y: 24 });

  // ---------------------------------------------------------------- 15 · Fall gelöst (legs)
  hide(["#en1", "#en2"]);
  slam("#en-gel", C.geloest + 0.1, -6);
  pop("#en1", C.und_ben);
  pop("#en2", C.stehen);

  // ---------------------------------------------------------------- outro
  inn("#o-brand", C.outro + 0.2, { y: -20 });
  inn("#o-abo", C.abo);
  inn("#o-kom", C.kommentare);
  inn("#o-bye", C.bis_bald);

  window.__pwgTimeline = tl;
})();
