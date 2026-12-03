// Explainer scene using the animation menu: staggered list, highlight, donut chart,
// bouncing icon, tidy exit. Writes a preview frame to the temp folder.
// Run: run-ae.ps1 -File examples\explainer.jsx   (add -DryRun to test without After Effects)
var c = newComp("Explainer", { duration: 8, bg: "#12141C" });
gradientBg(c, "#1E2333", "#0C0E15", { radial: true });
var head = addText(c, "WHY IT WORKS", { size: 64, tracking: 120 });
tprop(head, "position").setValue([960, 160]);
animateIn(head, 0.2, "tracking");
var pts = [];
var lines = ["Faster setup", "Half the cost", "Zero downtime"];
for (var i = 0; i < lines.length; i++) {
    var l = addText(c, lines[i], { size: 54, justify: "left" });
    setAnchor(l, "left");
    tprop(l, "position").setValue([300, 380 + i * 110]);
    pts.push(l);
}
staggerIn(pts, 0.8, "fromLeft", f(4));                    // list slides in, 4 frames apart
highlight(pts[1], 1.8, { style: "underline", color: "#FF4D5A" });
donut(c, 50, 1.2, { position: [1400, 500], radius: 170 });
var icon = addShape(c, "star", { size: [90, 90], fill: "#FFD400", name: "Star" });
tprop(icon, "position").setValue([1400, 800]);
animateIn(icon, 2.2, "bounce"); hover(icon, { amp: 10 });
staggerOut(pts.concat([head]), 6.8, "fade");               // tidy exit
vignette(c);
return snapshot(c, 3, Folder.temp.fsName + "/explainer.png");
