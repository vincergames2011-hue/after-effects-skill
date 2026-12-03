// Showcase of particles, a rigged character, shape morphing & liquid, and cartoon FX.
// Builds six comps in a "Claude new FX demos" folder and writes preview frames to
// <temp>/ae-skill-demos/. Re-running replaces that folder (and only that folder).
// Run: run-ae.ps1 -File examples\new-fx-showcase.jsx -TimeoutSec 400
var D = Folder.temp.fsName.replace(/\\/g, "/") + "/ae-skill-demos/";
new Folder(D).create();
var shots = {}, F = "Claude new FX demos";
// start clean: remove an earlier run's demo folder and everything in it
for (var ii = app.project.numItems; ii >= 1; ii--) { var it = app.project.item(ii); if (it instanceof FolderItem && it.name === F) { for (var jj = app.project.numItems; jj >= 1; jj--) { var x = app.project.item(jj); if (x.parentFolder === it) x.remove(); } it.remove(); break; } }
function shot(c, t, name) { shots[name] = snapshot(c, t, D + name + ".png"); }

// 1. particles
var p1 = newComp("Demo Particles A", { duration: 4, bg: "#0E1424", folder: F });
particles(p1, "snow"); particles(p1, "dust");
shot(p1, 1, "p_snow_dust");
var p2 = newComp("Demo Particles B", { duration: 4, bg: "#101010", folder: F });
particles(p2, "rain");
shot(p2, 1, "p_rain");
var p3 = newComp("Demo Particles C", { duration: 4, bg: "#120A08", folder: F });
particles(p3, "embers"); particles(p3, "sparks", { t: 0.5, pos: [960, 540] });
shot(p3, 0.8, "p_embers_sparks");
var p4 = newComp("Demo Particles D", { duration: 4, bg: "#140A26", folder: F });
var wand = addShape(p4, "star", { size: [60, 60], fill: "#FFE680", name: "Wand Tip" });
orbit(wand, { radius: 400, radiusY: 220, period: 3 });
particles(p4, "magic", { follow: wand });
particles(p4, "bubbles");
particles(p4, "smoke", { pos: [1500, 900] });
shot(p4, 2, "p_magic_bubbles_smoke");

// 2. character
var ch = newComp("Demo Character", { duration: 8, bg: "#DDEEF7", folder: F });
addShape(ch, "rect", { size: [1920, 200], fill: "#7CB66B", name: "Ground" });
tprop(ch.layer("Ground"), "position").setValue([960, 1018]);
var R = character(ch, { pos: [300, 920], color: "#2B2D42", skin: "#F2C29B" });
idle(R, 0, 1);
walk(R, 1, 3.5);
jump(R, 3.7, { dist: 150 });
wave(R, 5, 7);
idle(R, 4.9, 8);
shot(ch, 0.5, "c_idle"); shot(ch, 2.0, "c_walk1"); shot(ch, 2.25, "c_walk2"); shot(ch, 3.8, "c_crouch"); shot(ch, 4.2, "c_air"); shot(ch, 5.8, "c_wave");
var ch2 = newComp("Demo Run", { duration: 4, bg: "#F7E8DD", folder: F });
var R2 = character(ch2, { pos: [1600, 900], color: "#D7263D", name: "Runner" });
run(R2, 0, 3.5, { dir: -1 });
shot(ch2, 1.0, "c_run1"); shot(ch2, 1.16, "c_run2");

// 3. morph & liquid
var m = newComp("Demo Morph", { duration: 6, bg: "#1B1B2F", folder: F });
var mo = addMorph(m, ["circle", "star", "heart", "square", "drop"], [0.5, 1.5, 2.5, 3.5, 4.5], { colors: ["#4D8BFF", "#FFD400", "#FF4D5A", "#3DDC97", "#3AA0FF"], hold: 0.3, pos: [480, 540] });
liquidBlob(m, { pos: [1440, 300], size: 320, color: "#B26BFF" });
var g1 = addShape(m, "ellipse", { size: [200, 200], fill: "#3DDC97", name: "Goo A" });
var g2 = addShape(m, "ellipse", { size: [160, 160], fill: "#3DDC97", name: "Goo B" });
key(g1, "position", [[0, [1200, 800]], [3, [1420, 800]]], { ease: "smooth" });
key(g2, "position", [[0, [1700, 800]], [3, [1480, 800]]], { ease: "smooth" });
gooey(m, [g1, g2]);
liquidSplash(m, [960, 900], 2.0);
shot(m, 1.15, "m_mid_circle_star"); shot(m, 2.8, "m_heart"); shot(m, 2.3, "m_splash");

// 4. cartoon
var k = newComp("Demo Cartoon", { duration: 5, bg: "#FFF4DE", folder: F });
var ball = addShape(k, "ellipse", { size: [160, 160], fill: "#FF4D5A", name: "Ball" });
tprop(ball, "position").setValue([300, 700]);
toonMove(ball, 0.3, [1600, 700], { dur: 0.7 });
smear(ball, { stretch: false });
dustPuff(k, [1600, 790], 0.9);
var title = addText(k, "BOOM!", { size: 220, color: "#1B1B2F" });
tprop(title, "position").setValue([960, 300]);
boil(title);
speedLines(k, { style: "horizontal", color: "#E0C9A0", t0: 0.3, t1: 1.0 });
impactFrame(k, 2.0, { shake: title });
speedLines(k, { color: "#1B1B2F", t0: 3, t1: 5, name: "Focus Lines" });
shot(k, 0.65, "k_smear"); shot(k, 0.95, "k_puff"); shot(k, 2.0, "k_impact"); shot(k, 3.5, "k_focus");
return shots;
