// Thromboseprophylaxe thumbnail — game hook "Mythos oder Fakt?" + clean 3D frames from the episode
// (scripts/grab_world.sh): a = clot of red cells in a fibrin mesh inside the vein (1:39),
// b = embolism in the lung (1:55). Callout words are said in the episode.
window.THUMB = {
  theme: "light",
  chip: "Prophylaxen-Reihe",
  headline: "THROMBOSE",
  headlineSize: 172,
  accent: "Mythos oder Fakt?",
  sub: "Einfach erklärt für Pflege-Azubis",
  callout: "Gerinnsel",
  variants: {
    a: {
      bg: { src: "world-a.png", x: 0, y: -300, w: 1920, h: 1080, scale: 1.35, origin: "75% 85%" },
      base: "#f1ebde",
      shade: "linear-gradient(90deg, #f1ebde 0%, #f1ebde 46%, rgba(241,235,222,0) 60%)",
      callout: { box: [1160, 110], from: [1330, 205], to: [1500, 450] },
    },
    b: {
      bg: { src: "world-b.png", x: 80, y: -40, w: 1920, h: 1080, scale: 1.08, origin: "60% 50%" },
      base: "#f1ebde",
      shade: "linear-gradient(90deg, #f1ebde 0%, #f1ebde 44%, rgba(241,235,222,0) 58%)",
      callout: { box: [1170, 110], from: [1380, 205], to: [1640, 640] },
      calloutText: "Lungenembolie",
    },
  },
};
