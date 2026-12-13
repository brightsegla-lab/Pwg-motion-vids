// Scene windows in absolute audio seconds, derived from the named cues (data.js).
// Shared by the 2D timeline, the 3D world and the orbs, so every layer cuts on the same frame.
// „Tatort Mund“: Fallakte → Spurensicherung → Befund → two suspects → Motiv → the trap → prevention →
// verdict.   set → 3D set (world3d.js)
(function () {
  var C = window.CUES;
  var END = 427.11;
  var STING = 10.921; // timing.json intro_music[0]: the jingle sting after the cold open
  var list = [
    { id: "cold", a: 0, b: STING, set: "mouth" },
    { id: "sting", a: STING, b: C.willkommen },
    { id: "intro", a: C.willkommen, b: C.struempfe },
    { id: "legs", a: C.struempfe, b: C.fall, set: "legs" },
    { id: "fall", a: C.fall, b: C.spuren, set: "head" },
    { id: "spuren", a: C.spuren, b: C.befund, set: "kit" },
    { id: "befund", a: C.befund, b: C.steckt, set: "mouth" },
    { id: "soor", a: C.steckt, b: C.linke, set: "mouth" },
    { id: "paro", a: C.linke, b: C.bande, set: "head" },
    { id: "bande", a: C.bande, b: C.motiv },
    { id: "motiv", a: C.motiv, b: C.punkt, set: "head" },
    { id: "risiko", a: C.punkt, b: C.plan },
    { id: "falle", a: C.plan, b: C.verhindern },
    { id: "praev", a: C.verhindern, b: C.akte_zu, set: "praev" },
    { id: "urteil", a: C.akte_zu, b: C.geloest },
    { id: "ende", a: C.geloest, b: C.outro, set: "legs" },
    { id: "outro", a: C.outro, b: END },
  ];
  var by = {};
  list.forEach(function (s) { by[s.id] = s; });
  window.SHOTS = { list: list, by: by, END: END, STING: STING };
  window.SHOTS.at = function (t) {
    var cur = list[0];
    for (var i = 0; i < list.length; i++) if (t >= list[i].a) cur = list[i];
    return cur;
  };
})();
