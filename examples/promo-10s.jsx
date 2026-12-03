// 10-second studio promo built from templates: logo reveal, colour wipe,
// kinetic type, counter and a lower third.
// Run: run-ae.ps1 -File examples\promo-10s.jsx   (add -DryRun to test without After Effects)
var c = newComp("Promo10", { duration: 10, bg: "#0E0E14" });
var logo = logoReveal(c, "NOVA", { t: 0.3, accent: "#FFD400", tagline: "DESIGN STUDIO" });
var w = colorWipe(c, 2.6, { color: "#FFD400" });
logo.logo.outPoint = w.coveredAt; logo.ring.outPoint = w.coveredAt; logo.rays.outPoint = w.coveredAt; logo.tagline.outPoint = w.coveredAt;
var words = kineticType(c, ["WE", "MAKE", "THINGS", "MOVE"], [3.2, 3.7, 4.2, 4.9], { colors: ["#FFFFFF", "#FFD400"] });
var stat = counter(c, 0, 250, 6.2, 7.6, { suffix: "+ PROJECTS", size: 120 });
trim(stat, 6.2, 10);
lowerThird(c, "NOVA STUDIO", "novastudio.example", { t: 7.8, hold: 2, accent: "#FFD400" });
return describe("Promo10").comps[0].layers.length + " layers";
