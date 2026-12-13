// Scene windows in absolute audio seconds, derived from the named cues (data.js).
// Shared by the 2D timeline, the 3D world and the orbs, so every layer cuts on the same frame.
// Fallbeispiel-Duell: each Fall (f1, f2, f3+stopp+f3hip+f3b, boss+bossm) is self-contained
// so it can be cut into a 9:16 Short.   set → 3D set (world3d.js)
(function () {
  var C = window.CUES;
  var END = 515.01;
  var STING = 19.0; // timing.json intro_music[0]: the jingle sting after the cold open
  var list = [
    { id: "cold", a: 0, b: STING, set: "legs" },
    { id: "sting", a: STING, b: C.willkommen },
    { id: "rules", a: C.willkommen, b: C.basis },
    { id: "basis", a: C.basis, b: C.urs, set: "knee" },
    { id: "urs", a: C.urs, b: C.bereit },
    { id: "f1", a: C.bereit, b: C.f1_bonus, set: "arm" },
    { id: "f1b", a: C.f1_bonus, b: C.f2 },
    { id: "f2", a: C.f2, b: C.f3, set: "bed" },
    { id: "f3", a: C.f3, b: C.stopp, set: "hip" },
    { id: "stopp", a: C.stopp, b: C.f3_keine },
    { id: "f3hip", a: C.f3_keine, b: C.f3_statt, set: "hip" },
    { id: "f3b", a: C.f3_statt, b: C.boss },
    { id: "boss", a: C.boss, b: C.bm_mob, set: "bed" },
    { id: "bossm", a: C.bm_mob, b: C.doppelt },
    { id: "win", a: C.doppelt, b: C.summary },
    { id: "sum", a: C.summary, b: C.outro },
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
