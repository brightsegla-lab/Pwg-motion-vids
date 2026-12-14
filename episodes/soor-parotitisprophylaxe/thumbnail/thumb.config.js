// Soor- und Parotitisprophylaxe thumbnail — Krimi hook "Tatort Mund" + clean 3D frames from the episode
// (scripts/grab_world.sh): a = anatomical mouth model (open jaws, palate, tongue), white plaques on the tongue (1:40),
// b = Frau Weber's swollen parotid gland with bacteria, nasal cannula (2:20). Callout words are said in the episode.
window.THUMB = {
  theme: "light",
  chip: "Prophylaxen-Reihe",
  headline: "SOOR & PAROTITIS",
  headlineSize: 112,
  accent: "Tatort Mund",
  sub: "Einfach erklärt für Pflege-Azubis",
  callout: "weiße Beläge",
  variants: {
    a: {
      bg: { src: "world-a.png", x: 880, y: 0, w: 1920, h: 1080, scale: 1.0, origin: "0% 0%" },
      base: "#f1ebde",
      shade: "linear-gradient(90deg, #f1ebde 0%, #f1ebde 44%, rgba(241,235,222,0) 58%)",
      callout: { box: [1220, 170], from: [1420, 260], to: [1438, 628] },
    },
    b: {
      bg: { src: "world-b.png", x: 900, y: 40, w: 1920, h: 1080, scale: 1.0, origin: "0% 0%" },
      base: "#e4ece6",
      shade: "linear-gradient(90deg, #e4ece6 0%, #e4ece6 44%, rgba(228,236,230,0) 58%)",
      callout: { box: [1250, 120], from: [1430, 210], to: [1560, 540] },
      calloutText: "geschwollen",
    },
  },
};
