// Kontrakturenprophylaxe thumbnail — game hook "Fallbeispiel-Duell" + clean 3D frames from the episode
// (scripts/grab_world.sh): a = Boss-Fall, Herr M. with the thick roll under the knees (5:30),
// b = knee cutaway, shortened muscles, range of motion shrinking (1:02). Callout words are said in the episode.
window.THUMB = {
  theme: "light",
  chip: "Prophylaxen-Reihe",
  headline: "KONTRAKTUR",
  headlineSize: 150,
  accent: "Fallbeispiel-Duell",
  sub: "Einfach erklärt für Pflege-Azubis",
  callout: "alle Fehler?",
  variants: {
    a: {
      bg: { src: "world-a.png", x: 940, y: 330, w: 1920, h: 1080, scale: 0.72, origin: "0% 0%" },
      base: "#f1ebde",
      shade: "linear-gradient(90deg, #f1ebde 0%, #f1ebde 44%, rgba(241,235,222,0) 58%)",
      callout: { box: [1300, 200], from: [1500, 300], to: [1370, 760] },
    },
    b: {
      bg: { src: "world-b.png", x: 860, y: 40, w: 1920, h: 1080, scale: 1.0, origin: "40% 40%" },
      base: "#e4ece6",
      shade: "linear-gradient(90deg, #e4ece6 0%, #e4ece6 44%, rgba(228,236,230,0) 58%)",
      callout: { box: [1440, 110], from: [1560, 205], to: [1560, 430] },
      calloutText: "steif",
    },
  },
};
