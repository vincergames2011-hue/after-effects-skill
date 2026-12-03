// Self-test for lib.jsx. Run once After Effects is installed:
//   powershell -NoProfile -ExecutionPolicy Bypass -File run-ae.ps1 -File selftest.jsx -TimeoutSec 300
// Works in a temporary folder "__claude_selftest" inside the open project and deletes it afterwards
// (set KEEP = true to inspect). Returns {passed, failed, results:[{name, ok, info}]}.
var KEEP = false;
var results = [], passed = 0, failed = 0;
function test(name, fn) {
    try { var info = fn(); results.push({ name: name, ok: true, info: info === undefined ? "" : info }); passed++; }
    catch (e) { results.push({ name: name, ok: false, info: String(e) + (e.line ? " (line " + e.line + ")" : "") }); failed++; }
}
function assert(cond, msg) { if (!cond) throw new Error("assert failed: " + msg); }
function near(a, b, tol) { return Math.abs(a - b) <= (tol || 0.5); }
var SIM = !!app.isSimulator;   // true in the dry-run simulator (no expression evaluation, no pixels)
// layer-space point -> comp space from the layer's own transform values (2D, no parent)
function toCompManual(l, pt, t) {
    var A = tprop(l, "anchor").valueAtTime(t, false), P = tprop(l, "position").valueAtTime(t, false);
    var S = tprop(l, "scale").valueAtTime(t, false), r = tprop(l, "rotation").valueAtTime(t, false) * Math.PI / 180;
    var x = (pt[0] - A[0]) * S[0] / 100, y = (pt[1] - A[1]) * S[1] / 100;
    return [P[0] + x * Math.cos(r) - y * Math.sin(r), P[1] + x * Math.sin(r) + y * Math.cos(r)];
}

// remember what was in the project so cleanup removes exactly what the test added (comps, solids, imports)
var __before = {};
for (var __i = 1; __i <= app.project.numItems; __i++) __before[app.project.item(__i).id] = true;
var F = folder("__claude_selftest");
var c, txt, box, nul, solid;

test("newComp", function () { c = newComp("__selftest", { duration: 6, fps: 25, folder: "__claude_selftest" }); assert(c.frameRate === 25, "fps"); });
test("AE.json escapes quotes, backslashes, newlines", function () {
    var j = AE.json({ s: 'say "hi"\\ path\nnext' });
    assert(j === '{"s":"say \\"hi\\"\\\\ path\\nnext"}', "got " + j);
});
test("trim() sets in then out (AE slides on inPoint)", function () {
    var l = addSolid(c, "TrimMe", "#808080");
    trim(l, 0.5, 1.0);
    assert(near(l.inPoint, 0.5, 1e-4) && near(l.outPoint, 1.0, 1e-4), "in/out = " + l.inPoint + "/" + l.outPoint);
});
test("f(frames)", function () { assert(near(f(25, c), 1, 1e-6), "25f = 1s"); });
test("addSolid", function () { solid = addSolid(c, "BG", "#274E9D"); assert(solid.name === "BG" && solid.containingComp === c, "solid in comp"); });
test("addAdjustment", function () { assert(addAdjustment(c, "ADJ").adjustmentLayer, "adj flag"); });
test("addNull", function () { nul = addNull(c, "CTRL"); assert(nul.nullLayer, "null"); });
test("addText", function () { txt = addText(c, "HELLO", { size: 120, color: "#ffffff", tracking: 40, name: "Title" }); assert(txt.name === "Title", "name"); });
test("addShape rect/ellipse/star", function () {
    box = addShape(c, "rect", { size: [300, 200], fill: "#E0000C", name: "Box" });
    addShape(c, "ellipse", { size: [100, 100], name: "Dot" });
    addShape(c, "star", { size: [200, 200], points: 5, stroke: "#ffffff", fill: null, name: "Star" });
    return c.numLayers + " layers";
});

test("setAnchor keeps art in place (scaled + rotated + keyed)", function () {
    tprop(box, "scale").setValue([150, 80]); tprop(box, "rotation").setValue(30);
    key(box, "position", [[0, [800, 500]], [1, [1000, 500]]], { ease: "linear" });
    var r = box.sourceRectAtTime(0, false), corner = [r.left, r.top];
    var before = toCompManual(box, corner, 0.5);
    setAnchor(box, "bottom");
    var after = toCompManual(box, corner, 0.5);
    assert(near(before[0], after[0], 0.01) && near(before[1], after[1], 0.01), "moved from " + String(before) + " to " + String(after));
    assert(!near(tprop(box, "anchor").value[1], 0, 0.01), "anchor actually moved");
    return "corner stayed at " + after[0].toFixed(1) + "," + after[1].toFixed(1);
});

test("key + easy ease", function () {
    var p = key(txt, "opacity", [[0, 0], [0.5, 100]]);
    assert(p.numKeys === 2, "2 keys");
    assert(p.keyOutInterpolationType(1) === KeyframeInterpolationType.BEZIER, "bezier");
    assert(near(p.keyOutTemporalEase(1)[0].influence, 33.33, 0.1), "33%");
});
test("key snappy curve only touches its own keys", function () {
    var p = key(solid, "rotation", [[0, 0], [1, 10]], { ease: "linear" });
    key(solid, "rotation", [[2, 0], [3, 45]], { ease: "snappy" });
    assert(p.keyOutInterpolationType(1) === KeyframeInterpolationType.LINEAR, "earlier key still linear");
    assert(near(p.keyOutTemporalEase(3)[0].influence, 10, 0.1), "first key out 10%");
    assert(near(p.keyInTemporalEase(4)[0].influence, 90, 0.1), "last key in 90%");
});
test("hold keys", function () {
    var p = key(nul, "opacity", [[0, 100], [1, 0]], { ease: "hold" });
    assert(p.keyOutInterpolationType(1) === KeyframeInterpolationType.HOLD, "hold");
});

test("fadeUp", function () { var l = addText(c, "SUB", { size: 50 }); fadeUp(l, 0.5); assert(tprop(l, "position").numKeys === 2 && tprop(l, "opacity").numKeys === 2, "keys"); });
test("popIn + drift", function () { var l = addText(c, "POP", { size: 80 }); popIn(l, 0, { drift: 130, driftEnd: 4 }); assert(tprop(l, "scale").numKeys === 3, "3 scale keys"); assert(near(tprop(l, "scale").valueAtTime(4, false)[0], 130), "130%"); });
test("springUp", function () { var l = addShape(c, "rect", { size: [80, 300], name: "bld1" }); springUp(l, 0); assert(near(tprop(l, "scale").valueAtTime(0, false)[1], 0), "Y=0 at start"); assert(l.motionBlur, "mb"); });
test("dropBounce", function () { var l = addShape(c, "ellipse", { size: [80, 80], name: "Pin" }); dropBounce(l, 1); assert(tprop(l, "scale").numKeys === 3 && tprop(l, "position").numKeys === 2, "keys"); });
test("drift", function () { var l = addShape(c, "ellipse", { size: [200, 60], name: "cloud1" }); drift(l, 0, 6, [80, 0]); assert(tprop(l, "position").keyOutInterpolationType(1) === KeyframeInterpolationType.LINEAR, "linear"); });
test("spin", function () { var l = addShape(c, "polygon", { size: [200, 200], name: "Wheel" }); spin(l, 0, 6, 0.2); assert(near(tprop(l, "rotation").valueAtTime(6, false), 72), "0.2 rev = 72deg"); });
test("kenBurns in/out/pan", function () { var l = addSolid(c, "Still", "#888888"); kenBurns(l, "in"); var m = addSolid(c, "Still2", "#777777"); kenBurns(m, "pan"); assert(tprop(m, "position").numKeys === 2, "pan keys"); });
test("stagger", function () { var a = addNull(c, "s1"), b = addNull(c, "s2"), d = addNull(c, "s3"); stagger([a, b, d], f(4, c)); assert(near(d.startTime, f(8, c), 1e-4), "8f"); });
test("wipeOut", function () { var l = addSolid(c, "Clip", "#336633"); wipeOut(l, 2); assert(near(l.outPoint, 2.5, 0.05), "trimmed at 2.5s"); });
test("addEffect + blend", function () { addEffect(solid, "ADBE Gaussian Blur 2"); blend(txt, "screen"); assert(txt.blendingMode === BlendingMode.SCREEN, "screen"); });
test("trackMatte alpha", function () { var m = addText(c, "MATTE", { size: 200 }); var tgt = addSolid(c, "Fill", "#ffcc00"); tgt.moveAfter(m); trackMatte(tgt, m, "alpha"); return "ok"; });
test("addMask + keyed maskRect", function () {
    var m = addMask(box, { mode: "subtract", feather: 50 });
    key(box, m.property("ADBE Mask Shape"), [[0, maskRect(-150, -100, 150, 200)], [1, maskRect(-300, -100, 150, 200)]]);
    assert(m.property("ADBE Mask Shape").numKeys === 2, "mask keys");
});
test("marker", function () { marker(c, 2, "beat"); assert(c.markerProperty.numKeys === 1, "1 marker"); });
test("parent + motionBlur", function () { parent([txt], nul); assert(txt.parent === nul, "parented"); motionBlur(txt); assert(c.motionBlur, "comp mb"); });
test("expressions: wiggle / loopKeys / overshoot", function () {
    var l = addShape(c, "ellipse", { size: [50, 50], name: "Fly" });
    wiggle(l, "position", 2, 30);
    key(l, "rotation", [[0, 0], [1, 90]]); loopKeys(l, "rotation", "pingpong");
    var g = addShape(c, "rect", { size: [100, 100], name: "Bouncy" });
    key(g, "scale", [[0, [0, 0]], [0.4, [100, 100]]], { ease: "linear" }); overshoot(g, "scale");  // must ARRIVE with speed
    if (SIM) return "expressions set (values not evaluated in simulator)";
    var v = tprop(g, "scale").valueAtTime(0.5, false);
    assert(Math.abs(v[0] - 100) > 0.01, "overshoot changes value after last key");
    return "scale@0.5s=" + v[0].toFixed(2);
});
test("addPath + drawOn + fromCenter", function () {
    var l = addPath(c, [[200, 900], [960, 700], [1700, 900]], { stroke: "#ffffff", strokeWidth: 12, name: "Route" });
    drawOn(l, 0, 1);
    var u = addPath(c, [[600, 1000], [1300, 1000]], { name: "Underline" });
    drawOn(u, 1, 1.5, { fromCenter: true });
});
test("repeater", function () { var l = addShape(c, "rect", { size: [20, 120], name: "Burst" }); repeater(l, 12, [0, 0], { rotation: 30 }); });
test("textCascade", function () { var l = addText(c, "CASCADING TITLE", { size: 90, name: "Cascade" }); textCascade(l, 0.5, { dur: 1, by: "chars" }); return "animators: " + l.property("ADBE Text Properties").property("ADBE Text Animators").numProperties; });
test("3D: make3D + camera + dolly + light", function () {
    make3D([solid, box]);
    var cam = addCamera(c, "Cam", 2666);
    dolly(cam, 0, 4, 400);
    addLight(c, "spot", "Key", "#fff2dd", 120);
    assert(cam.property("ADBE Transform Group").property("ADBE Position").numKeys === 2, "dolly keys");
});
// ---- pro templates (each in its own comp so they don't overlap) ----
test("template lowerThird", function () {
    var k = newComp("__lt", { duration: 8, folder: "__claude_selftest" });
    var r = lowerThird(k, "JANE DOE", "Motion Designer", { t: 0.5, hold: 3 });
    assert(r.title.parent === r.rig && r.sub.parent === r.rig, "parented to rig");
    assert(tprop(r.bar, "scale").numKeys === 4, "bar in+out keys");
    return k.numLayers + " layers";
});
test("template logoReveal (text logo + tagline)", function () {
    var k = newComp("__logo", { duration: 4, bg: "#101018", folder: "__claude_selftest" });
    var r = logoReveal(k, "ACME", { t: 0.3, accent: "#E0000C", tagline: "MAKE IT MOVE" });
    assert(r.ring && r.rays && r.tagline, "parts made");
    assert(tprop(r.logo, "scale").expression.length > 0, "overshoot expression on logo");
});
test("template kineticType (beat times)", function () {
    var k = newComp("__kin", { duration: 4, folder: "__claude_selftest" });
    var ws = kineticType(k, ["THIS", "IS", "KINETIC", "TYPE"], [0, 0.5, 1.0, 1.6], { colors: ["#FFFFFF", "#FFD400"] });
    assert(ws.length === 4 && near(ws[1].inPoint, 0.5, 1e-6) && near(ws[1].outPoint, 1.0, 1e-6), "cut on next word");
});
test("template counter", function () {
    var k = newComp("__cnt", { duration: 3, folder: "__claude_selftest" });
    var l = counter(k, 0, 12500, 0, 2, { prefix: "$", suffix: "+" });
    assert(l.property("ADBE Text Properties").property("ADBE Text Document").expression.indexOf("Count") >= 0, "expression set");
    assert(l.property("ADBE Effect Parade").property("Count").property(1).numKeys === 2, "Count slider keyed");
    if (!SIM) { var tx = l.property("ADBE Text Properties").property("ADBE Text Document").valueAtTime(2.5, false).text; assert(tx === "$12,500+", "final text " + tx); }
});
test("template pushTransition + colorWipe", function () {
    var k = newComp("__tr", { duration: 4, folder: "__claude_selftest" });
    var a = addSolid(k, "A", "#3366CC"), b = addSolid(k, "B", "#CC3366");
    pushTransition(a, b, 1.5, { dir: "left" });
    assert(near(a.outPoint, 2.0, 1e-6), "A ends after push");
    var w = colorWipe(k, 2.5, { color: "#FFFFFF" });
    assert(w.coveredAt > 2.5 && w.coveredAt < 3.2, "coveredAt sensible: " + w.coveredAt);
});
test("template typewriter + callout", function () {
    var k = newComp("__tw", { duration: 4, folder: "__claude_selftest" });
    var t = addText(k, "Hello, world.", { size: 80 });
    typewriter(t, 0.2, 20);
    var co = callout(k, [800, 600], [1100, 400], "Engine", { t: 1 });
    assert(co.line && co.label, "callout parts");
});

// ---- animation library v2 ----
var A2;
function kc(l, pr) { return tprop(l, pr).numKeys; }
test("anim: slideIn/slideOut land on the set position", function () {
    A2 = newComp("__anim", { duration: 8, folder: "__claude_selftest" });
    var l = addShape(A2, "rect", { size: [200, 120], name: "Slider" });
    tprop(l, "position").setValue([700, 400]);
    slideIn(l, 0.5, { from: "left", dur: 0.5 });
    var v = tprop(l, "position").valueAtTime(1.0, false);
    assert(near(v[0], 700) && near(v[1], 400), "landed at " + String(v));
    assert(tprop(l, "position").valueAtTime(0.5, false)[0] < 700, "starts left");
    slideOut(l, 3, { to: "right", dur: 0.5 });
    assert(near(l.outPoint, 3.5, 1e-4), "trimmed at exit end: " + l.outPoint);
});
test("anim: bounceIn bakes overshoot keys", function () {
    var l = addShape(A2, "ellipse", { size: [100, 100], name: "Bouncer" });
    bounceIn(l, 1, { dur: 0.6 });
    assert(kc(l, "scale") === 5, "5 scale keys");
    assert(tprop(l, "scale").valueAtTime(1 + 0.6 * 0.45, false)[0] > 100, "overshoots past 100");
    assert(near(tprop(l, "scale").valueAtTime(1.6, false)[0], 100), "settles at 100");
});
test("anim: blurIn uses one Claude Blur effect", function () {
    var l = addText(A2, "BLUR", { size: 80, name: "Blurry" });
    blurIn(l, 0.2); animateOut(l, 4, "blur");
    var ep = l.property("ADBE Effect Parade");
    assert(ep.numProperties === 1, "one blur effect, got " + ep.numProperties);
    assert(ep.property(1).property(1).numKeys === 4, "4 blur keys");
});
test("anim: rotateIn / flipIn (3D)", function () {
    var a = addShape(A2, "star", { size: [150, 150], name: "Rot" }); rotateIn(a, 0.5);
    assert(near(tprop(a, "rotation").valueAtTime(1.0, false), 0), "rotation lands at 0");
    var b = addShape(A2, "rect", { size: [150, 200], name: "Card" }); flipIn(b, 0.5, { axis: "y" });
    assert(b.threeDLayer && kc(b, "ADBE Rotate Y") === 2, "3D flip keys");
});
test("anim: maskReveal + wipe out", function () {
    var l = addText(A2, "REVEAL", { size: 100, name: "Revealed" });
    var m = maskReveal(l, 0.5, { from: "left" });
    assert(m.property("ADBE Mask Shape").numKeys === 2, "mask keyed");
    animateOut(l, 3, "wipeLeft");
    assert(l.property("ADBE Mask Parade").numProperties === 2, "second mask for exit");
    assert(l.property("ADBE Mask Parade").property(2).maskMode === MaskMode.INTERSECT, "exit mask intersects");
});
test("anim: trackingIn + textCascade blur/rotation", function () {
    var l = addText(A2, "TRACKING", { size: 90, name: "Track" }); trackingIn(l, 0.3, { from: 300 });
    var an = l.property("ADBE Text Properties").property("ADBE Text Animators");
    assert(an.property(1).property("ADBE Text Animator Properties").property("ADBE Text Tracking Amount").numKeys === 2, "tracking keyed");
    var m = addText(A2, "SOFT CASCADE", { size: 70, name: "Soft" }); textCascade(m, 0.5, { blur: 20, rotation: 30, dist: 0 });
    var pr = m.property("ADBE Text Properties").property("ADBE Text Animators").property(1).property("ADBE Text Animator Properties");
    assert(pr.property("ADBE Text Blur") && pr.property("ADBE Text Rotation"), "blur + rotation animators");
});
test("anim: bounceDrop decays and lands", function () {
    var l = addShape(A2, "ellipse", { size: [120, 120], name: "Ball" });
    tprop(l, "position").setValue([960, 900]);
    bounceDrop(l, 0.5, { height: 500, bounces: 3 });
    var p = tprop(l, "position");
    assert(p.numKeys >= 6, "keys: " + p.numKeys);
    assert(p.keyInInterpolationType(2) === KeyframeInterpolationType.LINEAR, "floor key linear");
    var last = p.keyValue(p.numKeys), floorY = p.keyValue(2)[1];
    assert(near(last[1], floorY), "ends on the floor");
    assert(p.keyValue(1)[1] < p.keyValue(3)[1], "second height lower than first");
});
test("anim: animateIn every style", function () {
    var styles = IN_STYLES.split(" "), done = [];
    for (var i = 0; i < styles.length; i++) {
        var l = addText(A2, "S" + i, { size: 60, name: "Style " + styles[i] });
        animateIn(l, 0.2, styles[i]);
        done.push(styles[i]);
    }
    return done.length + " styles";
});
test("anim: animateOut every style + staggerIn", function () {
    var styles = OUT_STYLES.split(" ");
    for (var i = 0; i < styles.length; i++) {
        var l = addShape(A2, "rect", { size: [80, 80], name: "Out " + styles[i] });
        animateOut(l, 2, styles[i], { dur: 0.4 });
        assert(near(l.outPoint, 2.4, 1e-4), styles[i] + " trims at 2.4, got " + l.outPoint);
    }
    var row = [addText(A2, "A", { size: 50 }), addText(A2, "B", { size: 50 }), addText(A2, "C", { size: 50 })];
    staggerIn(row, 1, "fromBottom", 0.1);
    assert(near(tprop(row[2], "position").keyTime(1), 1.2, 1e-4), "third starts 0.2s later");
    return styles.length + " exits";
});
test("anim: loops (shake/pulse/hover/orbit/flicker)", function () {
    var n = addNull(A2, "Shaker"); shake(n, 1, { dur: 0.5, amp: 40 });
    var a = addShape(A2, "ellipse", { size: [60, 60], name: "Pulse" }); pulse(a);
    var b = addShape(A2, "ellipse", { size: [60, 60], name: "Hover" }); hover(b);
    var d = addShape(A2, "ellipse", { size: [30, 30], name: "Moon" }); orbit(d, { radius: 300, period: 4 });
    var e = addText(A2, "OPEN", { size: 80, name: "Neon" }); flicker(e, 0, 2);
    if (SIM) return "expressions set (not evaluated in simulator)";
    var v1 = tprop(n, "position").valueAtTime(1.2, false), v0 = tprop(n, "position").valueAtTime(0.5, false);
    assert(!near(v1[0], v0[0], 0.01) || !near(v1[1], v0[1], 0.01), "shake moves during window");
    var o = tprop(d, "position").valueAtTime(1, false);
    assert(near(Math.sqrt(Math.pow(o[0] - 960, 2) + Math.pow(o[1] - 540, 2)), 300, 1), "orbit radius 300");
    return "orbit@1s " + o[0].toFixed(0) + "," + o[1].toFixed(0);
});
test("anim: glitch returns to rest", function () {
    var l = addText(A2, "GLITCH", { size: 100, name: "Glitchy" });
    var p0 = tprop(l, "position").value;
    glitch(l, 1, { dur: 0.4 });
    var v = tprop(l, "position").valueAtTime(1.5, false);
    assert(near(v[0], p0[0]) && near(v[1], p0[1]), "back at rest");
    assert(tprop(l, "position").keyOutInterpolationType(1) === KeyframeInterpolationType.HOLD, "hold keys");
});
test("anim: pathFollow + parallax", function () {
    var l = addShape(A2, "polygon", { size: [60, 60], name: "Plane" });
    var p = pathFollow(l, [[200, 800], [700, 300], [1300, 700], [1700, 250]], 0, 3, { autoOrient: true });
    assert(p.numKeys === 4, "4 keys");
    var ls = [addSolid(A2, "Far", "#222233"), addSolid(A2, "Mid", "#333344"), addSolid(A2, "Near", "#444455")];
    parallax(ls, 0, 8, -300);
    assert(tprop(ls[2], "position").valueAtTime(8, false)[0] < tprop(ls[0], "position").valueAtTime(8, false)[0], "near moves more");
});
test("anim: highlight marker + underline", function () {
    var l = addText(A2, "IMPORTANT", { size: 90, color: "#111111", name: "Hi" });
    var h = highlight(l, 1);
    assert(h.index === l.index + 1, "marker sits right under the text");
    var u = highlight(l, 1.2, { style: "underline", color: "#FF4D5A" });
    assert(kc(u, "scale") === 2, "underline grows");
});
test("graphics: burst + confetti (precomposed)", function () {
    var g = newComp("__gfx", { duration: 5, folder: "__claude_selftest" });
    var b = burst(g, [960, 540], 0.5, { rays: 12 });
    assert(near(b.ring.outPoint, 0.5 + 14 * g.frameDuration, 1e-3), "burst trimmed");
    var cf = confetti(g, 1, { count: 12 });
    assert(cf.source && cf.source.numLayers === 12, "12 pieces in precomp");
    if (SIM) return "ok";
    var piece = cf.source.layer(1), a = tprop(piece, "position").valueAtTime(1.0, false), z = tprop(piece, "position").valueAtTime(1.6, false);
    assert(!near(a[1], z[1], 1), "confetti moves");
});
test("graphics: progressBar / barChart / donut / countdown", function () {
    var g = newComp("__info", { duration: 6, folder: "__claude_selftest" });
    var pb = progressBar(g, 0.5, 2.5, { to: 75 });
    assert(pb.label && pb.bar, "parts");
    var ch = barChart(g, [12, 30, 22, 45], { labels: ["Q1", "Q2", "Q3", "Q4"], t: 0.3 });
    assert(ch.bars.length === 4 && ch.labels.length === 4, "4 bars + labels");
    var dn = donut(g, 68, 0.5);
    assert(dn.arc && dn.label, "donut parts");
    var cd = countdown(g, 3, 0, { each: 1 });
    assert(cd.length === 6, "3 numbers + 3 rings");
    if (SIM) return "ok";
    var txt = dn.label.property("ADBE Text Properties").property("ADBE Text Document").valueAtTime(3, false).text;
    assert(txt === "68%", "donut label at end: " + txt);
    return "donut label " + txt;
});
test("transitions: iris / zoom / dissolve / whip", function () {
    var g = newComp("__trans2", { duration: 8, folder: "__claude_selftest" });
    var ir = irisTransition(g, 1, { color: "#FF4D5A" });
    assert(ir.coveredAt > 1, "iris coveredAt");
    var a = addSolid(g, "A", "#335577"), b = addSolid(g, "B", "#775533"), c2 = addSolid(g, "C", "#557733"), d = addSolid(g, "D", "#553377");
    trim(b, 3, 8); trim(c2, 5, 8); trim(d, 6.5, 8);
    zoomTransition(a, b, 2.5); crossDissolve(b, c2, 4.5); whipPan(c2, d, 6.0);
    assert(a.outPoint < 3 && near(b.outPoint, 5.0, 1e-4), "outs cut");
    assert(near(b.inPoint, 2.5, 1e-4), "incoming starts at transition");
});
test("looks + templates: gradientBg / vignette / titleCard / slideshow", function () {
    var g = newComp("__look", { duration: 10, folder: "__claude_selftest" });
    var tc = titleCard(g, "THE TITLE", "A SUBTITLE", { hold: 4 });
    assert(tc.bg && tc.bg.index === g.numLayers, "gradient at the bottom");
    var v = vignette(g);
    assert(v.index === 1, "vignette on top");
    var h = newComp("__show", { duration: 10, folder: "__claude_selftest" });
    var ss = [addSolid(h, "P1", "#884444"), addSolid(h, "P2", "#448844"), addSolid(h, "P3", "#444488")];
    slideshow(h, ss, { each: 3, transition: "dissolve" });
    assert(near(ss[1].inPoint, 3, 1e-4) && near(ss[0].outPoint, 3.5, 1e-4), "timing");
    assert(ss[2].index < ss[1].index, "later slides on top");
});

// ---- footage + export (test media made with ffmpeg if available) ----
var FF = _ffmpeg(), TMP = Folder.temp.fsName.replace(/\\/g, "/") + "/claude_selftest_media";
new Folder(TMP).create();
function ffmake(args, out) { if (SIM) { var f0 = new File(out); f0.open("w"); f0.write("sim"); f0.close(); return out; } var log = _shell('"' + FF + '" -v error -y ' + args + ' "' + out + '"'); if (!new File(out).exists) throw new Error("ffmpeg could not make " + out + ": " + log); return out; }
// ---- particles, characters, morphing & liquid, cartoon FX ----
var nx = null;
test("particles: every preset builds (CC Particle Systems II)", function () {
    nx = newComp("__selftest_fx", { duration: 6, fps: 25, folder: "__claude_selftest" });
    var names = _keys(PARTICLES), out = [];
    for (var i = 0; i < names.length; i++) {
        var l = particles(nx, names[i], { t: names[i] === "sparks" ? 1 : 0 });
        assert(l.property("ADBE Effect Parade").property("Claude Particles"), names[i] + ": no effect");
        out.push(names[i]);
    }
    var sp = nx.layer("Particles sparks"), rate = sp.property("ADBE Effect Parade").property("Claude Particles").property("CC Particle Systems II-0001");
    assert(rate.numKeys >= 2 && rate.valueAtTime(0.5, false) === 0 && rate.valueAtTime(1.02, false) > 0 && rate.valueAtTime(2, false) === 0, "sparks burst keys");
    assert(nx.layer("Particles snow").startTime < 0, "snow is pre-rolled so the frame starts full");
    var thrown = false; try { particles(nx, "lava"); } catch (e) { thrown = /unknown preset/.test(String(e)); }
    assert(thrown, "unknown preset throws a helpful error");
    return out.join(", ");
});
test("character: rig + idle / walk / jump / wave / run (expressions evaluate)", function () {
    var R = character(nx, { pos: [300, 900], name: "TestChar" });
    assert(R.thighR.parent === R.root && R.shinR.parent === R.thighR && R.armR.parent === R.torso && R.head.parent === R.torso, "parenting");
    idle(R, 0, 1); walk(R, 1, 3); jump(R, 3.2, { dist: 100 }); wave(R, 4.5, 5.8);
    var R2 = character(nx, { pos: [1600, 900], name: "TestRunner" });
    run(R2, 0, 2, { dir: -1 });
    if (SIM) return "built (expressions are checked in real AE)";
    var rp = tprop(R.root, "position"), x1 = rp.valueAtTime(1.0, false)[0], x3 = rp.valueAtTime(3.0, false)[0];
    var A = R.acts[1], expect = A.speed * (2 - 0.3);                 // ramps of 0.3 s at both ends
    assert(near(x3 - x1, expect, 5), "walk travel " + (x3 - x1).toFixed(1) + " expected " + expect.toFixed(1));
    var th = tprop(R.thighR, "rotation"), swing = Math.abs(th.valueAtTime(1.75, false) - th.valueAtTime(2.25, false));
    assert(swing > 20, "legs swing (" + swing.toFixed(1) + " deg)");
    var g = rp.valueAtTime(0, false)[1], apex = rp.valueAtTime(3.2 + 0.2 + 0.275, false)[1];
    assert(g - apex > R.u * 1.5, "jump goes up (" + (g - apex).toFixed(0) + " px)");
    assert(tprop(R.armR, "rotation").valueAtTime(5.2, false) < -120, "wave raises the arm");
    assert(tprop(R2.root, "scale").valueAtTime(1, false)[0] < 0, "running left mirrors the rig");
    assert(tprop(R2.root, "position").valueAtTime(1.5, false)[0] < 1500, "runner moves left");
    return "walk " + (x3 - x1).toFixed(0) + " px in 2 s, jump " + (g - apex).toFixed(0) + " px";
});
test("morph: shapePath types + addMorph / morphTo / liquidBlob", function () {
    var types = ["circle", "square", "triangle", "diamond", "hexagon", "star", "heart", "drop", "blob"];
    for (var i = 0; i < types.length; i++) assert(shapePath(types[i], { n: 32 }).vertices.length === 32, types[i] + " has 32 points");
    var sq = shapePath("square", { n: 32, size: 200 }), hasCorner = false;
    for (var k = 0; k < 32; k++) if (near(sq.vertices[k][0], 100, 1e-6) && near(sq.vertices[k][1], -100, 1e-6)) hasCorner = true;
    assert(hasCorner, "square keeps its exact corner");
    var m = addMorph(nx, ["circle", "star", "heart"], [0, 1, 2], { colors: ["#4D8BFF", "#FFD400", "#FF4D5A"] });
    assert(_pathProp(m).numKeys === 3 && _fillProp(m).numKeys === 3, "path + colour keys");
    morphTo(m, 3, "square", { color: "#3DDC97" });
    assert(_pathProp(m).numKeys === 5, "morphTo adds 2 keys");
    var bad = false; try { addMorph(nx, [shapePath("circle", { n: 12 }), shapePath("star", { n: 16 })], [0, 1]); } catch (e) { bad = /points/.test(String(e)); }
    assert(bad, "different point counts are refused");
    var b = liquidBlob(nx, { n: 12 });
    if (!SIM) {
        var v0 = _pathProp(b).valueAtTime(0, false).vertices, v1 = _pathProp(b).valueAtTime(0.7, false).vertices;
        assert(v0.length === 12 && Math.abs(v0[0][1] - v1[0][1]) > 0.5, "blob path wobbles over time");
    }
    return "9 shape types, 32 points each";
});
test("liquid: gooey + liquidSplash", function () {
    var a = addShape(nx, "ellipse", { size: [200, 200] }), b2 = addShape(nx, "ellipse", { size: [200, 200] });
    var g = gooey(nx, [a, b2]);
    assert(g.source instanceof CompItem && g.property("ADBE Effect Parade").property("Claude Goo Levels"), "gooey precomp with blur + levels");
    var s = liquidSplash(nx, [960, 800], 1);
    assert(s.source instanceof CompItem && s.source.numLayers >= 15, "splash has a core + 14 drops");
});
test("cartoon: squashStretch / smear / toonMove / speedLines / impactFrame / boil / dustPuff", function () {
    var ball = addShape(nx, "ellipse", { size: [100, 100], name: "ToonBall" });
    tprop(ball, "position").setValue([200, 500]);
    toonMove(ball, 0.5, [1600, 500], { dur: 0.6 });
    smear(ball, { stretch: false });
    assert(tprop(ball, "position").numKeys === 5, "toonMove: antic > fast > overshoot > settle keys");
    var lines = speedLines(nx, { t0: 1, t1: 2 }), hz = speedLines(nx, { style: "horizontal", t0: 0, t1: 1 });
    assert(lines.property("ADBE Root Vectors Group").numProperties === 56 && hz.property("ADBE Root Vectors Group").numProperties === 26, "line counts");
    var imp = impactFrame(nx, 2);
    assert(near(imp.invert.outPoint - imp.invert.inPoint, nx.frameDuration, 1e-4) && imp.threshold, "1-frame invert + threshold frame");
    var t2 = addText(nx, "BOIL"); boil(t2);
    assert(t2.property("ADBE Effect Parade").property("Claude Boil"), "boil effect");
    var pf = dustPuff(nx, [800, 900], 1.5);
    assert(pf.source instanceof CompItem && pf.source.numLayers === 7, "dust puff precomp");
    if (SIM) return "built";
    var sx = tprop(ball, "scale").valueAtTime(0.5 + 0.6 * 0.45, false)[0];
    assert(sx > 105, "stretches while it moves fast (scale x " + sx.toFixed(1) + ")");
    var bl = ball.property("ADBE Effect Parade").property("Claude Smear").property("ADBE Motion Blur-0002").valueAtTime(0.77, false);
    assert(bl > 20, "smear blur grows with speed (" + bl.toFixed(0) + ")");
    return "stretch x " + sx.toFixed(0) + "%, smear " + bl.toFixed(0) + " px";
});
test("footage: keyOut on a green-screen clip", function () {
    if (!FF) return "skipped: no ffmpeg to make a test clip";
    var clip = ffmake('-f lavfi -i "color=c=0x00B140:s=640x360:d=2:r=25" -vf "drawbox=x=220:y=100:w=200:h=160:color=red@1:t=fill" -c:v libx264 -pix_fmt yuv420p', TMP + "/green.mp4");
    var k = newComp("__key", { width: 640, height: 360, duration: 2, folder: "__claude_selftest" });
    var l = importFile(clip, { comp: k, folder: "__claude_selftest" });
    var kl = keyOut(l, { color: "#00B140" });
    var ep = l.property("ADBE Effect Parade");
    assert(kl && ep.property("Claude Spill"), "keylight + spill added");
    var sc = kl.property("Screen Colour").value;
    assert(near(sc[1], 0xB1 / 255, 0.01), "screen colour set: " + String(sc));
    return ep.numProperties + " effects";
});
test("footage: audioBeats finds the beats", function () {
    if (!FF) return "skipped: no ffmpeg to make a test track";
    var wav = ffmake('-f lavfi -i "sine=frequency=880:duration=3" -af "volume=\'if(gte(t,0.25)*lt(mod(t-0.25,0.5),0.06),1,0.02)\':eval=frame"', TMP + "/beats.wav");
    var k = newComp("__audio", { duration: 3, folder: "__claude_selftest" });
    var l = importFile(wav, { comp: k, folder: "__claude_selftest" });
    var b = audioBeats(l, { threshold: 0.5, minGap: 0.2, markers: true });
    if (SIM) return b.length + " beats (simulated amplitude)";
    assert(b.length >= 5 && b.length <= 7, "about 6 beats, got " + b.length + ": " + b.join(", "));
    assert(near(b[0], 0.25, 0.05) && near(b[1] - b[0], 0.5, 0.05), "on time: " + b.join(", "));
    assert(k.numLayers === 1, "amplitude layer removed");
    return b.length + " beats: " + b.join(", ");
});
test("export: 2x mp4 / mov alpha / tif sequence / gif / queueInAME fallback, then snapshot still works", function () {
    if (!SIM && app.project.file && app.project.dirty && !/^claude_render_/.test(app.project.file.name)) return "skipped: exporting would save your open project (" + app.project.file.name + ") - run the self-test in an untitled or saved project";
    var k = newComp("__export", { width: 480, height: 270, duration: 1, folder: "__claude_selftest", bg: "#203040" });
    var l = addText(k, "EXPORT", { size: 60 }); animateIn(l, 0, "pop");
    var out = [], r;
    r = exportVideo(k, TMP + "/t.mp4", { quality: "low" }); assert(r.bytes > 0, "mp4 written"); out.push(r.engine + ": mp4 " + r.bytes);
    r = exportVideo(k, TMP + "/t2.mp4", { quality: "medium" }); assert(r.bytes > 0, "second mp4 written"); out.push("mp4 #2 " + r.bytes);
    r = exportVideo(k, TMP + "/t.mov", { alpha: true }); assert(r.bytes > 0, "mov written"); out.push(r.file.replace(/^.*[\\\/]/, "") + " " + r.bytes);
    r = exportVideo(k, TMP + "/seq_[#####].tif", { start: 0, end: 0.2 }); assert(r.frames === 5, "5 tif frames, got " + r.frames); out.push("tif seq " + r.frames + "f");
    if (FF || SIM) { r = exportVideo(k, TMP + "/t.gif", { fps: 10, width: 240 }); assert(r.bytes > 0, "gif written"); out.push("gif " + r.bytes); }
    r = queueInAME(k, TMP + "/ame.mp4"); out.push(r.note || "ame");
    var left = 0; for (var i = 1; i <= app.project.renderQueue.numItems; i++) if (app.project.renderQueue.item(i).comp === k) left++;
    assert(left === 0, "render queue cleaned up (" + left + " left)");
    var png = snapshot(k, 0.5, TMP + "/after_export.png"); assert(new File(png).exists, "snapshot after exports"); out.push("snapshot ok");
    return out.join(" | ");
});

test("precompose", function () { var a = addNull(c, "p1"), b = addNull(c, "p2"); var pc = precompose(c, [a, b], "__selftest_pre"); pc.parentFolder = F; assert(pc.numLayers === 2, "2 layers inside"); });
test("describe", function () { var d = describe("__selftest"); assert(d.comps.length === 1 && d.comps[0].layers.length > 10, "layers listed"); return d.comps[0].layers.length + " layers"; });

var png = Folder.temp.fsName + "/claude_selftest.png";
test("snapshot", function () { return snapshot(c, 1.5, png); });
test("importFile (the snapshot PNG)", function () { var l = importFile(png, { comp: c, folder: "__claude_selftest" }); assert(l.source.width === 1920, "1920 wide"); });
test("render templates available", function () {
    var rq = app.project.renderQueue.items.add(c);
    var names = rq.outputModule(1).templates, h264 = [];
    for (var i = 0; i < names.length; i++) if (/H\.264/i.test(names[i])) h264.push(names[i]);
    rq.remove();
    return h264.length ? "H.264: " + h264.join(" | ") : "no H.264 template (render() will fall back to High Quality; prefer queueInAME)";
});
test("aiToShapes", function () { return "skipped: needs an Illustrator file. Test manually: aiToShapes(importFile('x.ai',{comp:c}))"; });

if (!KEEP) {
    try {
        var added = [];
        for (var i = 1; i <= app.project.numItems; i++) if (!__before[app.project.item(i).id]) added.push(app.project.item(i));
        for (var j = added.length - 1; j >= 0; j--) { try { added[j].remove(); } catch (e1) {} }   // already gone with its folder
    } catch (e) { results.push({ name: "cleanup", ok: false, info: String(e) }); }
}
if (!KEEP) { try { var mf = new Folder(TMP).getFiles(); for (var z = 0; z < mf.length; z++) mf[z].remove(); new Folder(TMP).remove(); } catch (ez) {} }
return { aeVersion: app.version, passed: passed, failed: failed, results: results, snapshot: png };
