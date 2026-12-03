// Claude After Effects helper library (ExtendScript, ES3: no let/const/arrow functions, no Array.indexOf, no native JSON).
// ExtendScript traps verified in AE 2027:
//   * chained ternaries  a ? x : b ? y : z  give WRONG results -> use if/else
//   * "text" + array  or  "text" + errorObject  throws -> wrap with String(...)
//   * setting layer.inPoint slides the layer -> use trim(l, in, out)
// Loaded automatically by run-ae.ps1 before your code. Every helper takes layer/comp OBJECTS or NAMES.
// Times are in SECONDS; use f(n) to convert frames -> seconds for the active comp.

var AE = {};

// ---------- JSON (ExtendScript has no JSON object) ----------
AE.json = function (v) {
    var t = typeof v, i, out;
    if (v === null || t === "undefined") return "null";
    if (t === "number") return isFinite(v) ? String(v) : "null";
    if (t === "boolean") return String(v);
    if (t === "string") {
        // char-by-char: ExtendScript's replace() treats backslashes in replacement strings differently (verified in AE 2027)
        out = '"';
        for (i = 0; i < v.length; i++) {
            var ch = v.charAt(i), cc = v.charCodeAt(i);
            if (ch === '"') out += '\\"';
            else if (ch === "\\") out += "\\\\";
            else if (ch === "\n") out += "\\n";
            else if (ch === "\r") out += "\\r";
            else if (ch === "\t") out += "\\t";
            else if (cc < 32) out += "\\u" + ("000" + cc.toString(16)).slice(-4);
            else out += ch;
        }
        return out + '"';
    }
    if (v instanceof Array) {
        out = [];
        for (i = 0; i < v.length; i++) out.push(AE.json(v[i]));
        return "[" + out.join(",") + "]";
    }
    if (t === "object") {
        out = [];
        for (var k in v) { if (v.hasOwnProperty(k) && typeof v[k] !== "function") out.push(AE.json(String(k)) + ":" + AE.json(v[k])); }
        return "{" + out.join(",") + "}";
    }
    return AE.json(String(v));
};

// ---------- lookup ----------
function proj() { return app.project || app.newProject(); }

function comp(nameOrComp) {
    if (nameOrComp && typeof nameOrComp === "object") return nameOrComp;
    if (!nameOrComp) {
        var a = app.project.activeItem;
        if (a && a instanceof CompItem) return a;
        throw new Error("No comp given and no active comp");
    }
    for (var i = 1; i <= app.project.numItems; i++) {
        var it = app.project.item(i);
        if (it instanceof CompItem && it.name === nameOrComp) return it;
    }
    throw new Error("Comp not found: " + nameOrComp);
}

function layer(c, nameOrIndexOrLayer) {
    if (nameOrIndexOrLayer && typeof nameOrIndexOrLayer === "object") return nameOrIndexOrLayer;
    c = comp(c);
    var l = (typeof nameOrIndexOrLayer === "number") ? c.layer(nameOrIndexOrLayer) : c.layers.byName(nameOrIndexOrLayer);
    if (!l) throw new Error("Layer not found: " + nameOrIndexOrLayer + " in " + c.name);
    return l;
}

function folder(name, parent) {
    parent = parent || app.project.rootFolder;
    for (var i = 1; i <= parent.numItems; i++) {
        var it = parent.item(i);
        if (it instanceof FolderItem && it.name === name) return it;
    }
    return parent.items.addFolder(name);
}

// frames -> seconds in the given (or active) comp
function f(n, c) { return n * comp(c).frameDuration; }

// ---------- transform property shortcuts ----------
var PROP = {
    anchor: "ADBE Anchor Point", position: "ADBE Position", scale: "ADBE Scale",
    rotation: "ADBE Rotate Z", opacity: "ADBE Opacity"
};
function tprop(l, name) {
    var mn = PROP[name] || name;
    var p = l.property("ADBE Transform Group").property(mn);
    if (!p) throw new Error('Unknown transform property "' + name + '" on ' + l.name + ' (use anchor, position, scale, rotation, opacity or an "ADBE ..." matchName)');
    return p;
}

// pad a short array value (e.g. [x,y]) to the property's real dimension (2D layer scale is [x,y,z])
function fitValue(prop, v) {
    if (!(v instanceof Array)) return v;
    var cur = prop.value;
    if (!(cur instanceof Array) || cur.length <= v.length) return v;
    var out = v.slice(0);
    for (var i = v.length; i < cur.length; i++) out.push(cur[i]);
    return out;
}

// ---------- create ----------
function newComp(name, opts) {
    opts = opts || {};
    var c = app.project.items.addComp(name, opts.width || 1920, opts.height || 1080, 1,
        opts.duration || 10, opts.fps || 25);
    if (opts.bg) c.bgColor = col(opts.bg);
    if (opts.folder) c.parentFolder = folder(opts.folder);
    c.openInViewer();
    return c;
}

function rgb(hex) { // "#274E9D" -> [r,g,b] 0..1
    hex = hex.replace("#", "");
    return [parseInt(hex.substr(0, 2), 16) / 255, parseInt(hex.substr(2, 2), 16) / 255, parseInt(hex.substr(4, 2), 16) / 255];
}
function col(c) { return (typeof c === "string") ? rgb(c) : c; }

function addSolid(c, name, color, opts) {
    c = comp(c); opts = opts || {};
    return c.layers.addSolid(col(color || [1, 1, 1]), name, opts.width || c.width, opts.height || c.height, 1, c.duration);
}

function addAdjustment(c, name) {
    var l = addSolid(c, name || "Adjustment", [1, 1, 1]);
    l.adjustmentLayer = true;
    return l;
}

function addNull(c, name) {
    var l = comp(c).layers.addNull();
    if (name) l.name = name;
    return l;
}

// text: opts {size, color, font (PostScript name), tracking, leading, justify:"left|center|right", box:[w,h]}
AE.defaultFont = "Arial-BoldMT"; // PostScript name; change per project (e.g. "Montserrat-Bold")
function addText(c, str, opts) {
    c = comp(c); opts = opts || {};
    var l = opts.box ? c.layers.addBoxText(opts.box, str) : c.layers.addText(str);
    var p = l.property("ADBE Text Properties").property("ADBE Text Document");
    var td = p.value;
    if (typeof td.resetCharStyle === "function") td.resetCharStyle();
    td.fontSize = opts.size || 100;
    td.fillColor = col(opts.color || [1, 1, 1]);
    td.applyFill = true;
    // resetCharStyle falls back to a serif (Times) - always set a clean sans default
    td.font = opts.font || AE.defaultFont;
    if (opts.tracking !== undefined) td.tracking = opts.tracking;
    if (opts.leading !== undefined) { td.autoLeading = false; td.leading = opts.leading; }
    var j = opts.justify || "center";
    td.justification = ParagraphJustification.CENTER_JUSTIFY;
    if (j === "left") td.justification = ParagraphJustification.LEFT_JUSTIFY;
    else if (j === "right") td.justification = ParagraphJustification.RIGHT_JUSTIFY;
    p.setValue(td);
    centerAnchor(l);
    tprop(l, "position").setValue([c.width / 2, c.height / 2]);
    if (opts.name) l.name = opts.name;
    return l;
}

// shape: type "rect"|"ellipse"|"star"|"polygon"; opts {size:[w,h], fill, stroke, strokeWidth, roundness, points, name}
function addShape(c, type, opts) {
    c = comp(c); opts = opts || {};
    var l = c.layers.addShape();
    var grp = l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
    var v = grp.property("ADBE Vectors Group");
    var size = opts.size || [400, 400];
    if (type === "ellipse") {
        v.addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue(size);
    } else if (type === "star" || type === "polygon") {
        var s = v.addProperty("ADBE Vector Shape - Star");
        s.property("ADBE Vector Star Type").setValue(type === "star" ? 1 : 2);
        s.property("ADBE Vector Star Points").setValue(opts.points || 5);
        s.property("ADBE Vector Star Outer Radius").setValue(size[0] / 2);
        if (type === "star") s.property("ADBE Vector Star Inner Radius").setValue(size[0] / 4);
    } else {
        var r = v.addProperty("ADBE Vector Shape - Rect");
        r.property("ADBE Vector Rect Size").setValue(size);
        if (opts.roundness) r.property("ADBE Vector Rect Roundness").setValue(opts.roundness);
    }
    if (opts.stroke) {
        var st = v.addProperty("ADBE Vector Graphic - Stroke");
        st.property("ADBE Vector Stroke Color").setValue(col(opts.stroke));
        st.property("ADBE Vector Stroke Width").setValue(opts.strokeWidth || 10);
    }
    if (opts.fill !== null) {
        var fl = v.addProperty("ADBE Vector Graphic - Fill");
        fl.property("ADBE Vector Fill Color").setValue(col(opts.fill || [1, 1, 1]));
    }
    tprop(l, "position").setValue([c.width / 2, c.height / 2]);
    if (opts.name) l.name = opts.name;
    return l;
}

// import a file; opts {comp: name/obj to add into, folder, asComp:true for layered PSD/AI}
function importFile(path, opts) {
    opts = opts || {};
    var io = new ImportOptions(new File(path));
    if (opts.asComp && io.canImportAs(ImportAsType.COMP_CROPPED_LAYERS)) io.importAs = ImportAsType.COMP_CROPPED_LAYERS;
    var item = app.project.importFile(io);
    if (opts.folder) item.parentFolder = folder(opts.folder);
    if (opts.comp) return comp(opts.comp).layers.add(item);
    return item;
}

// Illustrator layer -> editable shapes (course: Create Shapes from Vector Layer); deletes the original
function aiToShapes(l) {
    var c = l.containingComp;
    for (var i = 1; i <= c.numLayers; i++) c.layer(i).selected = false;
    l.selected = true;
    var before = c.numLayers;
    var id = app.findMenuCommandId("Create Shapes from Vector Layer");
    if (!id) id = 3973;                       // same command in non-English AE
    app.executeCommand(id);
    if (c.numLayers === before) throw new Error("aiToShapes: conversion failed for " + l.name + " (is it an Illustrator layer?)");
    var shape = c.layer(l.index - 1);        // AE puts the new shape layer directly above
    var name = l.name;
    l.remove();
    shape.name = name.replace(/\.ai$/i, "");
    return shape;
}

// ---------- anchor ----------
// where: "center" | "bottom" (baseline centre) | "top" | "left" | "right" | "bottomleft" | "bottomright"
function setAnchor(l, where, t) {
    t = t || 0;
    var r = l.sourceRectAtTime(t, false);
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    where = where || "center";
    if (where.indexOf("bottom") >= 0) y = r.top + r.height;
    if (where.indexOf("top") >= 0) y = r.top;
    if (where.indexOf("left") >= 0) x = r.left;
    if (where.indexOf("right") >= 0) x = r.left + r.width;
    var ap = tprop(l, "anchor");
    var oldA = ap.valueAtTime(t, false);
    if (ap.numKeys > 0) throw new Error("setAnchor: anchor point is keyframed on " + l.name);
    // Art stays put if position moves by R(S * (newA - oldA)) (rotation + scale aware)
    var sc = tprop(l, "scale").valueAtTime(t, false);
    var rot = tprop(l, "rotation").valueAtTime(t, false) * Math.PI / 180;
    var d = anchorDelta([x - oldA[0], y - oldA[1]], sc, rot);
    ap.setValue(fitValue(ap, [x, y]));
    shiftPosition(l, d[0], d[1]);
    return l;
}

// pure math (unit-testable): layer-space offset -> comp-space offset
function anchorDelta(off, scale, rotRad) {
    var sx = off[0] * scale[0] / 100, sy = off[1] * scale[1] / 100;
    var c = Math.cos(rotRad), s = Math.sin(rotRad);
    return [sx * c - sy * s, sx * s + sy * c];
}

// move a layer's position (static value or EVERY keyframe) by dx,dy; handles separated dimensions
function shiftPosition(l, dx, dy) {
    var tg = l.property("ADBE Transform Group"), pos = tg.property("ADBE Position");
    function shift(p, delta) {
        if (p.numKeys === 0) { p.setValue(delta(p.value)); return; }
        for (var k = 1; k <= p.numKeys; k++) p.setValueAtKey(k, delta(p.keyValue(k)));
    }
    if (pos.dimensionsSeparated) {
        shift(tg.property("ADBE Position_0"), function (v) { return v + dx; });
        shift(tg.property("ADBE Position_1"), function (v) { return v + dy; });
    } else {
        shift(pos, function (v) { var o = v.slice(0); o[0] += dx; o[1] += dy; return o; });
    }
}
function centerAnchor(l) { return setAnchor(l, "center"); }

// ---------- keyframes ----------
// key(l, "position", [[0,[960,700]], [0.5,[960,540]]], {ease:"easy"|"linear"|"inout", influence:33})
// prop may be a name from PROP, a Property object, or a matchName on the transform group.
function key(l, prop, pairs, opts) {
    opts = opts || {};
    var p = (typeof prop === "object") ? prop : tprop(l, prop);
    if (!p) throw new Error("key: property not found: " + prop);
    var i;
    for (i = 0; i < pairs.length; i++) p.setValueAtTime(pairs[i][0], fitValue(p, pairs[i][1]));
    if (opts.ease === "linear") return p;
    if (opts.ease === "hold") { for (i = 0; i < pairs.length; i++) hold(p, keyIndexAt(p, pairs[i][0])); return p; }
    // ease only the keys set here; curve presets shape the first/last key like the Graph Editor
    var curve = EASE_CURVES[opts.ease] || [opts.influence || 33.33, opts.influence || 33.33];
    var first = keyIndexAt(p, pairs[0][0]), last = keyIndexAt(p, pairs[pairs.length - 1][0]);
    for (i = 0; i < pairs.length; i++) {
        var k = keyIndexAt(p, pairs[i][0]);
        // NOTE: no chained ?: anywhere in this file - ExtendScript evaluates them wrongly (verified in AE 2027)
        var inf = 33.33;
        if (k === first) inf = curve[0];
        else if (k === last) inf = curve[1];
        ease(p, inf, k, k);
    }
    return p;
}

// Graph-Editor style curves: [outgoing influence on FIRST key, incoming influence on LAST key]
//  easy     = F9 default (33/33)
//  snappy   = leaves fast, long soft landing (UI/text slam-ins, "expo out")
//  smooth   = slow start, slow settle (camera moves, big objects)
//  anticip  = slow wind-up, quick arrival (things launching away)
var EASE_CURVES = { easy: [33.33, 33.33], snappy: [10, 90], smooth: [75, 75], anticip: [85, 15] };

// index of the key at exactly time t (nearestKeyIndex gave wrong indices in AE 2027 - verified)
function keyIndexAt(p, t) {
    for (var k = 1; k <= p.numKeys; k++) if (Math.abs(p.keyTime(k) - t) < 1e-4) return k;
    throw new Error("No keyframe at " + t + "s on " + p.name);
}

// Trim a layer to [inP, outP]. In AE setting inPoint SLIDES the layer (keeps its length), so set in first, then out.
function trim(l, inP, outP) {
    if (inP !== undefined && inP !== null) l.inPoint = inP;
    if (outP !== undefined && outP !== null) l.outPoint = outP;
    return l;
}

function hold(p, k) { p.setInterpolationTypeAtKey(k, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD); return p; }

// Easy Ease on every key of a property (F9). Visually equals the course rule:
// Ease Out on first key, Easy Ease in the middle, Ease In on last.
function ease(p, influence, fromKey, toKey) {
    influence = influence || 33.33;
    var t = p.propertyValueType;
    var n = 1;
    if (t === PropertyValueType.TwoD) n = 2;
    else if (t === PropertyValueType.ThreeD) n = 3;
    var arr = [];
    for (var d = 0; d < n; d++) arr.push(new KeyframeEase(0, influence));
    var a = fromKey || 1, b = toKey || p.numKeys;
    for (var k = a; k <= b; k++) {
        p.setInterpolationTypeAtKey(k, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
        p.setTemporalEaseAtKey(k, arr, arr);
    }
    return p;
}

// set Revolutions-style rotation (course: London Eye 0.2 revs over the shot)
function spin(l, t0, t1, revolutions) {
    var r = tprop(l, "rotation"), v = r.valueAtTime(t0, false);
    key(l, r, [[t0, v], [t1, v + 360 * (revolutions || 1)]], { ease: "linear" });
    return l;
}

function motionBlur(layers, on) {
    if (!(layers instanceof Array)) layers = [layers];
    for (var i = 0; i < layers.length; i++) {
        layers[i].motionBlur = (on !== false);
        layers[i].containingComp.motionBlur = true;
    }
}

// ---------- course recipes ----------
// Subtle entrance: rise from `dist` px below + opacity 0->100, eased (Ep19)
function fadeUp(l, t, opts) {
    opts = opts || {}; var d = opts.dur || 0.5, dist = (opts.dist === undefined) ? 60 : opts.dist;
    var pos = tprop(l, "position"), p = pos.valueAtTime(t, false);
    key(l, "position", [[t, [p[0], p[1] + dist]], [t + d, [p[0], p[1]]]], { ease: opts.ease });
    key(l, "opacity", [[t, 0], [t + d, 100]], { ease: opts.ease });
    return l;
}

// Punch-in title: scale from->100 in dur, then slow drift to `drift`% until driftEnd (Ep33)
function popIn(l, t, opts) {
    opts = opts || {}; var d = opts.dur || 0.5, fr = (opts.from === undefined) ? 15 : opts.from;
    key(l, "scale", [[t, [fr, fr]], [t + d, [100, 100]]], { ease: opts.ease });
    key(l, "opacity", [[t, 0], [t + d, 100]]);
    if (opts.drift) {
        var s = tprop(l, "scale");
        s.setValueAtTime(opts.driftEnd || (t + 4), fitValue(s, [opts.drift, opts.drift]));
        ease(s, 33.33, s.numKeys, s.numKeys);
    }
    return l;
}

// Spring up from the ground: anchor bottom, Y scale 0->100 (Ep46)
function springUp(l, t, opts) {
    opts = opts || {}; var d = opts.dur || 0.5;
    setAnchor(l, "bottom", t);
    key(l, "scale", [[t, [100, 0]], [t + d, [100, 100]]]);
    motionBlur(l);
    return l;
}

// Drop + squash landing (Ep34): drop 6f, squash at +4f, recover at +8f, anchor at bottom
function dropBounce(l, t, opts) {
    opts = opts || {}; var c = l.containingComp, h = opts.height || 300, sq = opts.squash || 80;
    setAnchor(l, "bottom", t);
    var p = tprop(l, "position").valueAtTime(t, false);
    var land = t + f(6, c);
    key(l, "position", [[t, [p[0], p[1] - h]], [land, [p[0], p[1]]]]);
    key(l, "opacity", [[t, 0], [land, 100]], { ease: "linear" });
    key(l, "scale", [[land, [100, 100]], [land + f(4, c), [100 + (100 - sq) / 2, sq]], [land + f(8, c), [100, 100]]]);
    motionBlur(l);
    return l;
}

// Slow linear drift across the rest of the shot (clouds, background zoom)
function drift(l, t0, t1, delta) {
    var p = tprop(l, "position"), v = p.valueAtTime(t0, false);
    key(l, "position", [[t0, v], [t1, [v[0] + delta[0], v[1] + (delta[1] || 0)]]], { ease: "linear" });
    return l;
}

// Ken Burns on a still (Ep43): mode "in" | "out" | "pan" ; uses layer in/out points
function kenBurns(l, mode, amount) {
    amount = amount || 115;
    var a = l.inPoint, b = l.outPoint - l.containingComp.frameDuration;
    if (mode === "out") key(l, "scale", [[a, [amount, amount]], [b, [100, 100]]], { ease: "linear" });
    else if (mode === "pan") {
        var p = tprop(l, "position").valueAtTime(a, false);
        key(l, "scale", [[a, [amount, amount]]], { ease: "linear" });
        key(l, "position", [[a, [p[0] - 60, p[1]]], [b, [p[0] + 60, p[1]]]], { ease: "linear" });
    } else key(l, "scale", [[a, [100, 100]], [b, [amount, amount]]], { ease: "linear" });
    return l;
}

// Offset layers in time so they animate one after another (Ep34/40/46)
function stagger(layers, offset) {
    for (var i = 0; i < layers.length; i++) layers[i].startTime += i * offset;
    return layers;
}

// Linear Wipe transition OUT on a top clip at time t (Ep38): angle -75, dur 0.5s
function wipeOut(l, t, opts) {
    opts = opts || {};
    var fx = addEffect(l, "ADBE Linear Wipe");
    fx.property(2).setValue(opts.angle === undefined ? -75 : opts.angle); // Wipe Angle
    if (opts.feather) fx.property(3).setValue(opts.feather);
    key(l, fx.property(1), [[t, 0], [t + (opts.dur || 0.5), 100]]);     // Transition Completion
    l.outPoint = t + (opts.dur || 0.5);
    return l;
}

// ---------- layers & comps ----------
function addEffect(l, matchOrName) { return l.property("ADBE Effect Parade").addProperty(matchOrName); }

function applyPreset(l, ffxPath, t) {
    var c = l.containingComp;
    if (t !== undefined) c.time = t;          // preset keys start at the CTI
    for (var i = 1; i <= c.numLayers; i++) c.layer(i).selected = false;
    l.selected = true;
    l.applyPreset(new File(ffxPath));
    return l;
}

function parent(children, p) {
    if (!(children instanceof Array)) children = [children];
    for (var i = 0; i < children.length; i++) children[i].parent = p;
}

function precompose(c, layers, name) {
    c = comp(c);
    var idx = [];
    for (var i = 0; i < layers.length; i++) idx.push(layers[i].index);
    return c.layers.precompose(idx, name, true);
}

// mode: "multiply","screen","overlay","add","softlight","hardlight","normal", ...
function blend(l, mode) {
    var map = { normal: "NORMAL", multiply: "MULTIPLY", screen: "SCREEN", overlay: "OVERLAY", add: "ADD",
        softlight: "SOFT_LIGHT", hardlight: "HARD_LIGHT", lineardodge: "LINEAR_DODGE", difference: "DIFFERENCE",
        darken: "DARKEN", lighten: "LIGHTEN", color: "COLOR", luminosity: "LUMINOSITY" };
    var bm = BlendingMode[map[mode.toLowerCase()] || mode.toUpperCase()];
    if (bm === undefined) throw new Error("blend: unknown mode " + mode);
    l.blendingMode = bm;
    return l;
}

// type: "alpha" | "alphaInverted" | "luma" | "lumaInverted"
function trackMatte(target, matte, type) {
    var map = { alpha: "ALPHA", alphaInverted: "ALPHA_INVERTED", luma: "LUMA", lumaInverted: "LUMA_INVERTED" };
    var tt = TrackMatteType[map[type || "alpha"]];
    if (typeof target.setTrackMatte === "function") { target.setTrackMatte(matte, tt); }      // AE 2023+
    else { matte.moveBefore(target); target.trackMatteType = tt; }                          // older AE
    matte.enabled = false;                          // matte stays active while hidden (like the UI does)
    return target;
}

// rectangle mask on a layer; opts {rect:[x,y,w,h] in layer space, mode:"add|subtract|intersect", feather}
function addMask(l, opts) {
    opts = opts || {};
    var r = opts.rect, src = l.sourceRectAtTime(0, false);
    if (!r) r = [src.left, src.top, src.width, src.height];
    var m = l.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    var s = new Shape();
    s.vertices = [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]];
    s.closed = true;
    m.property("ADBE Mask Shape").setValue(s);
    var modes = { add: MaskMode.ADD, subtract: MaskMode.SUBTRACT, intersect: MaskMode.INTERSECT, none: MaskMode.NONE };
    m.maskMode = modes[opts.mode || "add"];
    if (opts.feather) m.property("ADBE Mask Feather").setValue([opts.feather, opts.feather]);
    return m;
}
// helper to build a mask shape for keyframing: maskRect(x,y,w,h)
function maskRect(x, y, w, h) {
    var s = new Shape();
    s.vertices = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; s.closed = true; return s;
}

function marker(c, t, label) {
    comp(c).markerProperty.setValueAtTime(t, new MarkerValue(label || ""));
}

// ---------- expressions (beyond the course; see references/advanced.md) ----------
function expr(l, prop, code) {
    var p = (typeof prop === "object") ? prop : tprop(l, prop);
    p.expression = code;
    p.valueAtTime(0, false);                        // force AE to evaluate so expressionError is filled
    if (p.expressionError) throw new Error("Expression error on " + l.name + ": " + p.expressionError);
    return p;
}
function wiggle(l, prop, freq, amp) { return expr(l, prop, "wiggle(" + (freq || 2) + "," + (amp || 20) + ")"); }
// type: "cycle" | "pingpong" | "offset" | "continue" (needs >= 2 keys, except continue)
function loopKeys(l, prop, type) { return expr(l, prop, 'loopOut("' + (type || "cycle") + '")'); }
// Overshoot + settle after the last keyframe (the "inertial bounce" expression).
// The last key must ARRIVE with speed: use ease:"linear" (or Ease Out only), not Easy Ease/snappy, or nothing happens.
function overshoot(l, prop, amp, freq, decay) {
    return expr(l, prop, [
        "var amp=" + (amp || 0.06) + ", freq=" + (freq || 2.5) + ", decay=" + (decay || 6) + ", n=0;",
        "if (numKeys > 0) { n = nearestKey(time).index; if (key(n).time > time) n--; }",
        "if (n > 0 && n == numKeys) { var t = time - key(n).time;",
        "  var v = velocityAtTime(key(n).time - thisComp.frameDuration/10);",
        "  add(value, mul(v, amp*Math.sin(freq*t*2*Math.PI)/Math.exp(decay*t))); } else value;"  // add/mul work in both expression engines
    ].join("\n"));
}

// ---------- shape power tools ----------
// open/closed bezier path as a stroked shape layer. points in comp px: [[x,y],...]
function addPath(c, points, opts) {
    c = comp(c); opts = opts || {};
    var l = c.layers.addShape();
    tprop(l, "anchor").setValue([0, 0]);
    tprop(l, "position").setValue([0, 0]);          // layer space == comp space, so points are comp pixels
    var grp = l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
    var pg = grp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group");
    var s = new Shape(); s.vertices = points; s.closed = !!opts.closed;
    if (opts.inTangents) s.inTangents = opts.inTangents;
    if (opts.outTangents) s.outTangents = opts.outTangents;
    pg.property("ADBE Vector Shape").setValue(s);
    var v = l.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group");
    var st = v.addProperty("ADBE Vector Graphic - Stroke");
    st.property("ADBE Vector Stroke Color").setValue(col(opts.stroke || [1, 1, 1]));
    st.property("ADBE Vector Stroke Width").setValue(opts.strokeWidth || 10);
    st.property("ADBE Vector Stroke Line Cap").setValue(opts.cap === "butt" ? 1 : 2); // 2 = round
    if (opts.fill) l.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group")
        .addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(col(opts.fill));
    if (opts.name) l.name = opts.name;
    return l;
}

// Trim Paths draw-on: stroke animates End 0->100 between t0..t1 (lines, outlines, handwriting)
function drawOn(l, t0, t1, opts) {
    opts = opts || {};
    l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Filter - Trim");
    var trim = l.property("ADBE Root Vectors Group").property("ADBE Vector Filter - Trim");
    var prop = trim.property(opts.fromCenter ? "ADBE Vector Trim Start" : "ADBE Vector Trim End");
    if (opts.fromCenter) {
        trim.property("ADBE Vector Trim Start").setValue(50); trim.property("ADBE Vector Trim End").setValue(50);
        key(l, trim.property("ADBE Vector Trim Start"), [[t0, 50], [t1, 0]], { ease: opts.ease || "snappy" });
        key(l, trim.property("ADBE Vector Trim End"), [[t0, 50], [t1, 100]], { ease: opts.ease || "snappy" });
    } else {
        key(l, prop, [[t0, 0], [t1, 100]], { ease: opts.ease || "snappy" });
    }
    return trim;
}

// Repeater: copies of the shape, each offset by [dx,dy] (+ rotation/scale)
function repeater(l, copies, offset, opts) {
    opts = opts || {};
    l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Filter - Repeater");
    var r = l.property("ADBE Root Vectors Group").property("ADBE Vector Filter - Repeater");
    r.property("ADBE Vector Repeater Copies").setValue(copies || 3);
    var tr = r.property("ADBE Vector Repeater Transform");
    tr.property("ADBE Vector Repeater Position").setValue(offset || [100, 0]);
    if (opts.rotation) tr.property("ADBE Vector Repeater Rotation").setValue(opts.rotation);
    if (opts.scale) tr.property("ADBE Vector Repeater Scale").setValue(opts.scale);
    return r;
}

// ---------- text animators (per-character) ----------
// Characters fade/rise in one after another. by: "chars"|"words"|"lines"; shape: "ramp" (soft, default) | "square" (hard, typewriter)
// opts {dur:1, dist:40 (px rise), scale (% start), blur (px start), rotation (deg start), ease}
function textCascade(l, t, opts) {
    opts = opts || {};
    var dur = opts.dur || 1, dist = (opts.dist === undefined) ? 40 : opts.dist;
    var tp = function () { return l.property("ADBE Text Properties").property("ADBE Text Animators"); };
    tp().addProperty("ADBE Text Animator");
    var ai = tp().numProperties;
    var A = function () { return tp().property(ai); };
    A().name = "Claude Cascade";
    A().property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity");
    A().property("ADBE Text Animator Properties").property("ADBE Text Opacity").setValue(0);
    if (dist) {
        A().property("ADBE Text Animator Properties").addProperty("ADBE Text Position 3D");
        A().property("ADBE Text Animator Properties").property("ADBE Text Position 3D").setValue([0, dist, 0]);
    }
    if (opts.blur) {
        A().property("ADBE Text Animator Properties").addProperty("ADBE Text Blur");
        A().property("ADBE Text Animator Properties").property("ADBE Text Blur").setValue([opts.blur, opts.blur]);
    }
    if (opts.rotation) {
        A().property("ADBE Text Animator Properties").addProperty("ADBE Text Rotation");
        A().property("ADBE Text Animator Properties").property("ADBE Text Rotation").setValue(opts.rotation);
    }
    if (opts.scale) {
        A().property("ADBE Text Animator Properties").addProperty("ADBE Text Scale 3D");
        A().property("ADBE Text Animator Properties").property("ADBE Text Scale 3D").setValue([opts.scale, opts.scale, 100]);
    }
    if (A().property("ADBE Text Selectors").numProperties === 0) A().property("ADBE Text Selectors").addProperty("ADBE Text Selector");
    var sel = function () { return A().property("ADBE Text Selectors").property(1); };
    var ramp = false;
    try { // Advanced > Based On + Shape: Ramp Up = soft overlap between characters
        var basis = { chars: 1, words: 3, lines: 4 }[opts.by || "chars"];
        sel().property("ADBE Text Range Advanced").property("ADBE Text Range Type2").setValue(basis);
        if (opts.shape !== "square") {
            sel().property("ADBE Text Range Advanced").property("ADBE Text Range Shape").setValue(2);
            ramp = true;
        }
    } catch (e) {}
    // Ramp Up needs Offset -100 -> 100 (all hidden -> all shown); Square needs 0 -> 100
    key(l, sel().property("ADBE Text Percent Offset"), [[t, ramp ? -100 : 0], [t + dur, 100]], { ease: opts.ease || "easy" });
    return l;
}

// ---------- 3D, cameras, lights ----------
function make3D(layers, on) {
    if (!(layers instanceof Array)) layers = [layers];
    for (var i = 0; i < layers.length; i++) layers[i].threeDLayer = (on !== false);
    return layers;
}
// zoom: lens zoom in px (~ 1-node camera). 50mm on 1920 wide comp ~ 2666
function addCamera(c, name, zoom) {
    c = comp(c);
    var cam = c.layers.addCamera(name || "Camera", [c.width / 2, c.height / 2]);
    if (zoom) cam.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(zoom);
    return cam;
}
// Smooth push-in: move camera (and its point of interest) forward by dz over t0..t1
function dolly(cam, t0, t1, dz, opts) {
    opts = opts || {};
    var tg = cam.property("ADBE Transform Group");
    var p = tg.property("ADBE Position"), poi = tg.property("ADBE Anchor Point");
    var pv = p.valueAtTime(t0, false), av = poi.valueAtTime(t0, false);
    var dx = opts.dx || 0, dy = opts.dy || 0;
    key(cam, p, [[t0, pv], [t1, [pv[0] + dx, pv[1] + dy, pv[2] + dz]]], { ease: opts.ease || "smooth" });
    key(cam, poi, [[t0, av], [t1, [av[0] + dx, av[1] + dy, av[2] + dz]]], { ease: opts.ease || "smooth" });
    return cam;
}
// type: "spot"|"point"|"ambient"|"parallel"
function addLight(c, type, name, color, intensity) {
    c = comp(c);
    var l = c.layers.addLight(name || "Light", [c.width / 2, c.height / 2]);
    var map = { spot: LightType.SPOT, point: LightType.POINT, ambient: LightType.AMBIENT, parallel: LightType.PARALLEL };
    l.lightType = map[type || "spot"];
    var o = l.property("ADBE Light Options Group");
    if (color) o.property("ADBE Light Color").setValue(col(color));
    if (intensity) o.property("ADBE Light Intensity").setValue(intensity);
    return l;
}

// ---------- PRO TEMPLATES: finished, good-looking builds in one call ----------
// All return the layers they made, so you can tweak them afterwards.

// identity null (anchor 0,0 at 0,0) so parenting never shifts children's coordinates
function rigNull(c, name) {
    var n = addNull(c, name);
    tprop(n, "anchor").setValue([0, 0]); tprop(n, "position").setValue([0, 0]);
    return n;
}

// Lower third: accent bar springs up, title slides in, subtitle cascades in by words, all exit together.
// opts {t:0.5, hold:4, x:150, y:900, accent:"#E0000C", color:"#FFFFFF", font, titleSize:64, subSize:36}
function lowerThird(c, title, sub, opts) {
    c = comp(c); opts = opts || {};
    var t = (opts.t === undefined) ? 0.5 : opts.t, hold = opts.hold || 4, x = opts.x || 150, y = opts.y || 900;
    var ts = opts.titleSize || 64, ss = opts.subSize || 36, fr = c.frameDuration, i;
    var rig = rigNull(c, "Lower Third - " + title);
    // Layout from the block's bottom edge y: subtitle sits on y, title above it, bar spans title cap-top to y.
    var gap = Math.round(ss * 0.4), capTop = y - (sub ? ss + gap : 0) - ts * 0.72;
    var bar = addShape(c, "rect", { size: [10, Math.round(y - capTop)], fill: opts.accent || "#E0000C", name: "LT Bar" });
    setAnchor(bar, "bottom");                       // anchor first, THEN place (setAnchor keeps art in place)
    tprop(bar, "position").setValue([x, y]);
    key(bar, "scale", [[t, [100, 0]], [t + 8 * fr, [100, 100]]], { ease: "snappy" });
    var tt = addText(c, title, { size: ts, color: opts.color || "#FFFFFF", font: opts.font, justify: "left", tracking: 20, name: "LT Title" });
    setAnchor(tt, "left");
    tprop(tt, "position").setValue([x + 30, capTop + ts * 0.36]);
    var tp = tprop(tt, "position").value;
    key(tt, "position", [[t + 4 * fr, [tp[0] - 40, tp[1]]], [t + 16 * fr, tp]], { ease: "snappy" });
    key(tt, "opacity", [[t + 4 * fr, 0], [t + 12 * fr, 100]]);
    var st = null, layers = [bar, tt];
    if (sub) {
        st = addText(c, sub, { size: ss, color: opts.color || "#FFFFFF", font: opts.font, justify: "left", tracking: 40, name: "LT Sub" });
        setAnchor(st, "left");
        tprop(st, "position").setValue([x + 30, y - ss * 0.5]);
        textCascade(st, t + 10 * fr, { dur: 0.6, dist: 20, by: "words", ease: "snappy" });
        layers.push(st);
    }
    var out = t + hold;
    for (i = 0; i < layers.length; i++) key(layers[i], "opacity", [[out, 100], [out + 8 * fr, 0]], { ease: "smooth" });
    key(bar, "scale", [[out, [100, 100]], [out + 8 * fr, [100, 0]]], { ease: "anticip" });
    for (i = 0; i < layers.length; i++) layers[i].outPoint = Math.min(c.duration, out + 10 * fr);
    parent(layers, rig);
    motionBlur(layers);
    return { rig: rig, bar: bar, title: tt, sub: st };
}

// Logo reveal: stroke ring draws on and bursts out, rays flash, logo pops with overshoot, optional tagline.
// logo: a layer (imported logo / text / shape) or a string (made into big text). opts {t:0.3, color, accent, tagline}
function logoReveal(c, logo, opts) {
    c = comp(c); opts = opts || {};
    var t = (opts.t === undefined) ? 0.3 : opts.t, fr = c.frameDuration, accent = opts.accent || "#FFFFFF";
    if (typeof logo === "string") logo = addText(c, logo, { size: 180, color: opts.color || "#FFFFFF", tracking: 50, name: "Logo" });
    var r = logo.sourceRectAtTime(t, false), sc = tprop(logo, "scale").value;
    var d = Math.max(r.width * sc[0] / 100, r.height * sc[1] / 100) * 1.25;
    var center = tprop(logo, "position").value;
    var ring = addShape(c, "ellipse", { size: [d, d], stroke: accent, strokeWidth: 6, fill: null, name: "Reveal Ring" });
    tprop(ring, "position").setValue([center[0], center[1]]);
    drawOn(ring, t, t + 12 * fr);
    key(ring, "scale", [[t + 12 * fr, [100, 100]], [t + 24 * fr, [135, 135]]], { ease: "snappy" });
    key(ring, "opacity", [[t + 14 * fr, 100], [t + 24 * fr, 0]], { ease: "linear" });
    var rays = addShape(c, "rect", { size: [6, d * 0.18], fill: accent, name: "Reveal Rays" });
    tprop(rays, "position").setValue([center[0], center[1]]);
    rays.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group")
        .property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Position").setValue([0, -d * 0.62]);
    repeater(rays, 12, [0, 0], { rotation: 30 });
    key(rays, "scale", [[t + 12 * fr, [60, 60]], [t + 22 * fr, [120, 120]]], { ease: "snappy" });
    key(rays, "opacity", [[t + 12 * fr, 0], [t + 14 * fr, 100], [t + 22 * fr, 0]], { ease: "linear" });
    key(logo, "scale", [[t + 10 * fr, [0, 0]], [t + 18 * fr, [sc[0], sc[1]]]], { ease: "linear" });
    overshoot(logo, "scale", 0.05, 2.2, 7);
    key(logo, "opacity", [[t + 10 * fr, 0], [t + 12 * fr, 100]], { ease: "linear" });
    motionBlur([logo, ring, rays]);
    var tag = null;
    if (opts.tagline) {
        tag = addText(c, opts.tagline, { size: 42, color: opts.color || "#FFFFFF", tracking: 200, name: "Tagline" });
        tprop(tag, "position").setValue([center[0], center[1] + r.height * sc[1] / 200 + 80]);
        textCascade(tag, t + 22 * fr, { dur: 0.7, dist: 0, by: "chars" });
    }
    return { logo: logo, ring: ring, rays: rays, tagline: tag };
}

// Kinetic typography: one word at a time, centred, rotating through 4 entrance styles, cut on the next word.
// times: array of start seconds (sync to beats/voice) or a number = seconds per word. opts {t0:0, size:180, colors:[...]}
function kineticType(c, words, times, opts) {
    c = comp(c); opts = opts || {};
    var t0 = opts.t0 || 0, size = opts.size || 180, fr = c.frameDuration, out = [], i;
    var colors = opts.colors || ["#FFFFFF"], starts = [];
    for (i = 0; i < words.length; i++) starts.push((times instanceof Array) ? times[i] : t0 + i * (times || 0.45));
    for (i = 0; i < words.length; i++) {
        var w = addText(c, words[i], { size: size, color: colors[i % colors.length], tracking: 20, name: "Word " + (i + 1) + " " + words[i] });
        var s = starts[i], e = (i + 1 < words.length) ? starts[i + 1] : Math.min(c.duration, s + 1.5);
        trim(w, s, e);
        var style = i % 4;
        if (style === 0) popIn(w, s, { from: 40, dur: 6 * fr, ease: "snappy" });
        else if (style === 1) fadeUp(w, s, { dist: 80, dur: 6 * fr, ease: "snappy" });
        else if (style === 2) {
            var p = tprop(w, "position").value;
            key(w, "position", [[s, [p[0] + 300, p[1]]], [s + 6 * fr, p]], { ease: "snappy" });
            key(w, "opacity", [[s, 0], [s + 3 * fr, 100]], { ease: "linear" });
        } else textCascade(w, s, { dur: 8 * fr, dist: 60, by: "chars", ease: "snappy" });
        if (style !== 0) key(w, "scale", [[s, [100, 100]], [e, [106, 106]]], { ease: "linear" });   // keep it alive
        motionBlur(w);
        out.push(w);
    }
    return out;
}

// Animated number counter (Source Text expression driven by a keyed "Count" slider). opts {prefix, suffix, decimals:0, commas:true, size:160, color, justify, ease:"smooth"}
function counter(c, from, to, t0, t1, opts) {
    c = comp(c); opts = opts || {};
    var l = addText(c, String(to), { size: opts.size || 160, color: opts.color || "#FFFFFF", justify: opts.justify, name: opts.name || "Counter" });
    // A 0..100 "Count" slider keyed with the SAME easing as the shape it labels (bar, arc, progress) keeps number and motion in sync.
    addEffect(l, "ADBE Slider Control");
    var ep = l.property("ADBE Effect Parade");
    ep.property(ep.numProperties).name = "Count";
    key(l, l.property("ADBE Effect Parade").property("Count").property("ADBE Slider Control-0001"), [[t0, 0], [t1, 100]], { ease: opts.ease || "smooth" });
    var code = [
        "var v = " + from + " + (" + to + " - " + from + ") * effect(\"Count\")(1) / 100;",
        "var s = v.toFixed(" + (opts.decimals || 0) + ");",
        (opts.commas === false) ? "" : "var parts = s.split('.'); parts[0] = parts[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g, ','); s = parts.join('.');",
        "'" + (opts.prefix || "") + "' + s + '" + (opts.suffix || "") + "';"
    ].join("\n");
    expr(l, l.property("ADBE Text Properties").property("ADBE Text Document"), code);
    return l;
}

// Push transition: outgoing layer slides away, incoming slides in behind it (smooth, motion blur).
// dir = direction of travel: "left"|"right"|"up"|"down". Both layers should cover the frame.
function pushTransition(outL, inL, t, opts) {
    opts = opts || {};
    var c = outL.containingComp, dur = opts.dur || 0.5, dir = opts.dir || "left";
    var dx = 0, dy = 0;
    if (dir === "left") dx = -c.width;
    else if (dir === "right") dx = c.width;
    else if (dir === "up") dy = -c.height;
    else if (dir === "down") dy = c.height;
    var po = tprop(outL, "position").valueAtTime(t, false), pi = tprop(inL, "position").valueAtTime(t, false);
    key(outL, "position", [[t, po], [t + dur, [po[0] + dx, po[1] + dy]]], { ease: opts.ease || "smooth" });
    key(inL, "position", [[t, [pi[0] - dx, pi[1] - dy]], [t + dur, pi]], { ease: opts.ease || "smooth" });
    if (inL.inPoint > t) trim(inL, t, inL.outPoint);   // keep its end where it was
    outL.outPoint = t + dur;
    motionBlur([outL, inL]);
    return [outL, inL];
}

// Full-frame colour wipe (course Ep35 idea): sweeps in, holds, sweeps out. Cut the layers underneath
// at result.coveredAt. opts {color:"#FFFFFF", dur: seconds in/out (default 8 frames), hold:0.3, dir:"left"|"right"}
function colorWipe(c, t, opts) {
    c = comp(c); opts = opts || {};
    var fr = c.frameDuration, din = (opts.dur || 8 * fr), hold = (opts.hold === undefined) ? 0.3 : opts.hold;
    var w = addShape(c, "rect", { size: [c.width * 1.3, c.height * 1.1], fill: opts.color || "#FFFFFF", name: "Colour Wipe" });
    var cx = c.width / 2, cy = c.height / 2, off = c.width * 1.3, sgn = (opts.dir === "right") ? -1 : 1;
    key(w, "position", [[t, [cx + sgn * off, cy]], [t + din, [cx, cy]]], { ease: "snappy" });
    key(w, "position", [[t + din + hold, [cx, cy]], [t + 2 * din + hold, [cx - sgn * off, cy]]], { ease: "anticip" });
    trim(w, t, Math.min(c.duration, t + 2 * din + hold + fr));
    motionBlur(w);
    return { layer: w, coveredAt: t + din + hold / 2 };
}

// Typewriter: characters appear one by one (hard edge, constant speed). cps = characters per second.
function typewriter(l, t, cps) {
    var txt = l.property("ADBE Text Properties").property("ADBE Text Document").value.text;
    return textCascade(l, t, { dur: Math.max(0.1, txt.length / (cps || 18)), dist: 0, by: "chars", shape: "square", ease: "linear" });
}

// Callout: dot pops on a point, a line draws to the label, the label fades up.
// point/labelAt: comp px [x,y]. opts {t:0, color:"#FFFFFF", size:40}
function callout(c, point, labelAt, label, opts) {
    c = comp(c); opts = opts || {};
    var t = opts.t || 0, fr = c.frameDuration, colr = opts.color || "#FFFFFF";
    var dot = addShape(c, "ellipse", { size: [18, 18], fill: colr, name: "Callout Dot" });
    tprop(dot, "position").setValue(point);
    key(dot, "scale", [[t, [0, 0]], [t + 4 * fr, [100, 100]]], { ease: "linear" });
    overshoot(dot, "scale", 0.05, 2.5, 7);
    var line = addPath(c, [point, labelAt], { stroke: colr, strokeWidth: 3, name: "Callout Line" });
    drawOn(line, t + 4 * fr, t + 14 * fr);
    var txt = addText(c, label, { size: opts.size || 40, color: colr, justify: "left", name: "Callout Label" });
    setAnchor(txt, "left");
    tprop(txt, "position").setValue([labelAt[0] + 16, labelAt[1]]);
    fadeUp(txt, t + 12 * fr, { dist: 20, dur: 10 * fr, ease: "snappy" });
    motionBlur([dot, txt]);
    return { dot: dot, line: line, label: txt };
}

// ======================================================================
// ---------- ANIMATION LIBRARY: entrances, exits, loops, transitions, text, graphics ----------
// Entrances animate FROM a hidden/offset state TO what the layer looks like at the end of the move,
// so set position/scale/rotation first: those are the "landed" values. Exits do the reverse and trim the layer.
// Common opts: dur (seconds), ease ("snappy" for entrances, "anticip" for exits by default).
// One-call menu: animateIn(l, t, style) / animateOut(l, t, style) / staggerIn(layers, t, style, gap).

function _merge(a, b) { var o = {}, k; for (k in a) if (a.hasOwnProperty(k)) o[k] = a[k]; for (k in b) if (b.hasOwnProperty(k)) o[k] = b[k]; return o; }
function _op(l, t) { return tprop(l, "opacity").valueAtTime(t, false); }
function _sc(l, t) { var s = tprop(l, "scale").valueAtTime(t, false); return [s[0], s[1]]; }
function _trimEnd(l, t) { if (t < l.outPoint && t > l.inPoint) l.outPoint = t; return l; }
function _rnd(seed) { var s = seed || 1; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
// Gaussian blur "Blurriness" property, reusing one "Claude Blur" effect per layer
function _blurFx(l) {
    var ep = l.property("ADBE Effect Parade"), fx = ep.property("Claude Blur");
    if (!fx) { addEffect(l, "ADBE Gaussian Blur 2"); fx = ep.property(ep.numProperties); fx.name = "Claude Blur"; }
    return l.property("ADBE Effect Parade").property("Claude Blur").property("ADBE Gaussian Blur 2-0001");
}
// comp-space box of an unparented, unrotated layer at time t
function _compBox(l, t) {
    var r = l.sourceRectAtTime(t, false), A = tprop(l, "anchor").valueAtTime(t, false), P = tprop(l, "position").valueAtTime(t, false), S = tprop(l, "scale").valueAtTime(t, false);
    return { left: P[0] + (r.left - A[0]) * S[0] / 100, top: P[1] + (r.top - A[1]) * S[1] / 100, width: r.width * S[0] / 100, height: r.height * S[1] / 100 };
}
// ellipse Shape for masks (layer space): centre cx,cy, size w,h
function maskEllipse(cx, cy, w, h) {
    var k = 0.5523, rx = w / 2, ry = h / 2, s = new Shape();
    s.vertices = [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]];
    s.inTangents = [[-k * rx, 0], [0, -k * ry], [k * rx, 0], [0, k * ry]];
    s.outTangents = [[k * rx, 0], [0, k * ry], [-k * rx, 0], [0, -k * ry]];
    s.closed = true;
    return s;
}

// ----- entrances -----
// Slide in from a side. opts {from:"left"|"right"|"up"|"down", dist (default 1/4 frame), dur:0.5, fade:true}
function slideIn(l, t, opts) {
    opts = opts || {};
    var d = opts.dur || 0.5, c = l.containingComp, from = opts.from || "left", dist = opts.dist;
    if (dist === undefined) { if (from === "up" || from === "down") dist = c.height * 0.25; else dist = c.width * 0.25; }
    var p = tprop(l, "position").valueAtTime(t + d, false), s = p.slice(0), op = _op(l, t + d);
    if (from === "left") s[0] -= dist; else if (from === "right") s[0] += dist; else if (from === "up") s[1] -= dist; else s[1] += dist;
    key(l, "position", [[t, s], [t + d, p]], { ease: opts.ease || "snappy" });
    if (opts.fade !== false) key(l, "opacity", [[t, 0], [t + Math.min(d, 0.25), op]], { ease: "linear" });
    motionBlur(l);
    return l;
}
// Scale 0 -> 112 -> 96 -> 101 -> 100 (baked keys, so it survives later keyframes). opts {dur:0.6, amount:0.12}
function bounceIn(l, t, opts) {
    opts = opts || {};
    var d = opts.dur || 0.6, a = opts.amount || 0.12, s = _sc(l, t + d), op = _op(l, t + d);
    function S(m) { return [s[0] * m, s[1] * m]; }
    key(l, "scale", [[t, S(0)], [t + d * 0.45, S(1 + a)], [t + d * 0.7, S(1 - a / 3)], [t + d * 0.85, S(1 + a / 10)], [t + d, S(1)]], { ease: "easy" });
    key(l, "opacity", [[t, 0], [t + Math.min(0.12, d / 4), op]], { ease: "linear" });
    motionBlur(l);
    return l;
}
// Out-of-focus to sharp with a slight scale settle. opts {dur:0.6, amount:40 (blur), scale:108 (% start)}
function blurIn(l, t, opts) {
    opts = opts || {};
    var d = opts.dur || 0.6, amt = opts.amount || 40, k = opts.scale || 108, s = _sc(l, t + d), op = _op(l, t + d);
    key(l, _blurFx(l), [[t, amt], [t + d, 0]], { ease: opts.ease || "snappy" });
    key(l, "opacity", [[t, 0], [t + d * 0.6, op]], { ease: "linear" });
    if (k !== 100) key(l, "scale", [[t, [s[0] * k / 100, s[1] * k / 100]], [t + d, s]], { ease: opts.ease || "snappy" });
    return l;
}
// Spin + grow in. opts {dur:0.5, angle:-30, from:60 (% scale)}
function rotateIn(l, t, opts) {
    opts = opts || {};
    var d = opts.dur || 0.5, a = (opts.angle === undefined) ? -30 : opts.angle, m = (opts.from || 60) / 100;
    var r = tprop(l, "rotation").valueAtTime(t + d, false), s = _sc(l, t + d), op = _op(l, t + d);
    key(l, "rotation", [[t, r + a], [t + d, r]], { ease: opts.ease || "snappy" });
    key(l, "scale", [[t, [s[0] * m, s[1] * m]], [t + d, s]], { ease: opts.ease || "snappy" });
    key(l, "opacity", [[t, 0], [t + d * 0.5, op]], { ease: "linear" });
    motionBlur(l);
    return l;
}
// 3D card flip in (makes the layer 3D). opts {axis:"y"|"x", angle:90, dur:0.6}
function flipIn(l, t, opts) {
    opts = opts || {};
    var d = opts.dur || 0.6, ax = (opts.axis === "x") ? "ADBE Rotate X" : "ADBE Rotate Y";
    make3D(l);
    var r = tprop(l, ax).valueAtTime(t + d, false), op = _op(l, t + d);
    key(l, ax, [[t, r + (opts.angle || 90)], [t + d, r]], { ease: opts.ease || "snappy" });
    key(l, "opacity", [[t, 0], [t + d * 0.3, op]], { ease: "linear" });
    return l;
}
// Reveal with a growing rectangle mask. opts {from:"left"|"right"|"top"|"bottom"|"center", dur:0.6, feather, reverse (hide instead)}
function maskReveal(l, t, opts) {
    opts = opts || {};
    var d = opts.dur || 0.6, from = opts.from || "left", pad = 8, r = l.sourceRectAtTime(t + d, false);
    var x = r.left - pad, y = r.top - pad, w = r.width + 2 * pad, h = r.height + 2 * pad, start;
    if (from === "right") start = maskRect(x + w, y, 0, h);
    else if (from === "top") start = maskRect(x, y, w, 0);
    else if (from === "bottom") start = maskRect(x, y + h, w, 0);
    else if (from === "center") start = maskRect(x + w / 2, y, 0, h);
    else start = maskRect(x, y, 0, h);
    var mp = l.property("ADBE Mask Parade");
    mp.addProperty("ADBE Mask Atom");
    var m = mp.property(mp.numProperties);
    m.name = "Claude Reveal";
    if (mp.numProperties > 1) m.maskMode = MaskMode.INTERSECT;
    if (opts.feather) m.property("ADBE Mask Feather").setValue([opts.feather, opts.feather]);
    var full = maskRect(x, y, w, h), pairs = [[t, start], [t + d, full]], e = opts.ease || "snappy";
    if (opts.reverse) { pairs = [[t, full], [t + d, start]]; e = opts.ease || "anticip"; }
    key(l, m.property("ADBE Mask Shape"), pairs, { ease: e });
    return m;
}
// Letters fly together from wide tracking (text). opts {from:200, dur:1}  (keep from*chars small enough to stay in frame)
function trackingIn(l, t, opts) {
    opts = opts || {};
    var d = opts.dur || 1, from = (opts.from === undefined) ? 200 : opts.from, op = _op(l, t + d);
    var tp = function () { return l.property("ADBE Text Properties").property("ADBE Text Animators"); };
    tp().addProperty("ADBE Text Animator");
    var ai = tp().numProperties;
    var A = function () { return tp().property(ai); };
    A().name = "Claude Tracking";
    A().property("ADBE Text Animator Properties").addProperty("ADBE Text Tracking Amount");
    if (A().property("ADBE Text Selectors").numProperties === 0) A().property("ADBE Text Selectors").addProperty("ADBE Text Selector");
    key(l, A().property("ADBE Text Animator Properties").property("ADBE Text Tracking Amount"), [[t, from], [t + d, 0]], { ease: opts.ease || "snappy" });
    key(l, "opacity", [[t, 0], [t + d * 0.4, op]], { ease: "linear" });
    return l;
}
// Multi-bounce drop with decaying height and squash on each landing (anchor moved to bottom).
// opts {height:400, bounces:3, decay:0.45 (height kept per bounce), fall:0.5 (s), squash:0.25}
function bounceDrop(l, t, opts) {
    opts = opts || {};
    var c = l.containingComp, fr = c.frameDuration, H = opts.height || 400, n = (opts.bounces === undefined) ? 3 : opts.bounces;
    var keep = opts.decay || 0.45, fall = opts.fall || 0.5, i;
    setAnchor(l, "bottom", t);
    var pos = tprop(l, "position"), p = pos.valueAtTime(t, false), floorY = p[1];
    function at(y) { var q = p.slice(0); q[1] = y; return q; }
    var pairs = [[t, at(floorY - H)]], floors = [], tt = t + fall, h = H;
    pairs.push([tt, at(floorY)]); floors.push(tt);
    for (i = 0; i < n; i++) {
        h *= keep;
        var up = fall * Math.sqrt(h / H);
        if (up < 2 * fr) break;
        pairs.push([tt + up, at(floorY - h)]);
        tt += 2 * up;
        pairs.push([tt, at(floorY)]); floors.push(tt);
    }
    for (i = 0; i < pairs.length; i++) pos.setValueAtTime(pairs[i][0], fitValue(pos, pairs[i][1]));
    for (i = 0; i < pairs.length; i++) {
        var k = keyIndexAt(pos, pairs[i][0]);
        if (i % 2 === 1) pos.setInterpolationTypeAtKey(k, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR); // hits the floor at speed
        else ease(pos, 60, k, k);                                                                                              // floats at the top
    }
    if (opts.squash !== false) {
        var s = _sc(l, t), sq = opts.squash || 0.25;
        for (i = 0; i < floors.length; i++) {
            var gapNext = (i + 1 < floors.length) ? floors[i + 1] - floors[i] : 1;
            if (gapNext < 6 * fr) break;
            var a = sq * Math.pow(keep, i), ft = floors[i];
            key(l, "scale", [[ft - fr, s], [ft, [s[0] * (1 + a / 2), s[1] * (1 - a)]], [ft + 4 * fr, s]], { ease: "easy" });
        }
    }
    motionBlur(l);
    return l;
}

// ----- exits -----
// Slide away to a side. opts {to:"left"|"right"|"up"|"down", dist, dur:0.5, fade:true}
function slideOut(l, t, opts) {
    opts = opts || {};
    var d = opts.dur || 0.5, c = l.containingComp, to = opts.to || "left", dist = opts.dist;
    if (dist === undefined) { if (to === "up" || to === "down") dist = c.height * 0.25; else dist = c.width * 0.25; }
    var p = tprop(l, "position").valueAtTime(t, false), e = p.slice(0), op = _op(l, t);
    if (to === "left") e[0] -= dist; else if (to === "right") e[0] += dist; else if (to === "up") e[1] -= dist; else e[1] += dist;
    key(l, "position", [[t, p], [t + d, e]], { ease: opts.ease || "anticip" });
    if (opts.fade !== false) key(l, "opacity", [[t + d * 0.5, op], [t + d, 0]], { ease: "linear" });
    motionBlur(l);
    _trimEnd(l, t + d);
    return l;
}

// ----- one-call menus -----
var IN_STYLES = "fade fadeUp fadeDown fromLeft fromRight fromTop fromBottom pop bounce blur zoom rotate flipX flipY " +
    "wipeRight wipeLeft wipeDown wipeUp wipeCenter drop bounceDrop spring tracking cascade cascadeWords blurCascade typewriter";
function animateIn(l, t, style, opts) {
    opts = opts || {}; style = style || "fadeUp";
    var d = opts.dur || 0.5;
    if (style === "fade") { var op = _op(l, t + d); key(l, "opacity", [[t, 0], [t + d, op]], { ease: opts.ease || "easy" }); }
    else if (style === "fadeUp") fadeUp(l, t, _merge({ ease: "snappy", dur: d }, opts));
    else if (style === "fadeDown") fadeUp(l, t, _merge({ ease: "snappy", dur: d, dist: -60 }, opts));
    else if (style === "fromLeft") slideIn(l, t, _merge(opts, { from: "left" }));
    else if (style === "fromRight") slideIn(l, t, _merge(opts, { from: "right" }));
    else if (style === "fromTop") slideIn(l, t, _merge(opts, { from: "up" }));
    else if (style === "fromBottom") slideIn(l, t, _merge(opts, { from: "down" }));
    else if (style === "pop") popIn(l, t, _merge({ from: 0, ease: "snappy", dur: d }, opts));
    else if (style === "bounce") bounceIn(l, t, opts);
    else if (style === "blur") blurIn(l, t, opts);
    else if (style === "zoom") blurIn(l, t, _merge({ scale: 150, amount: 30, dur: 0.6 }, opts));
    else if (style === "rotate") rotateIn(l, t, opts);
    else if (style === "flipX") flipIn(l, t, _merge(opts, { axis: "x" }));
    else if (style === "flipY") flipIn(l, t, _merge(opts, { axis: "y" }));
    else if (style === "wipeRight") maskReveal(l, t, _merge(opts, { from: "left" }));
    else if (style === "wipeLeft") maskReveal(l, t, _merge(opts, { from: "right" }));
    else if (style === "wipeDown") maskReveal(l, t, _merge(opts, { from: "top" }));
    else if (style === "wipeUp") maskReveal(l, t, _merge(opts, { from: "bottom" }));
    else if (style === "wipeCenter") maskReveal(l, t, _merge(opts, { from: "center" }));
    else if (style === "drop") dropBounce(l, t, opts);
    else if (style === "bounceDrop") bounceDrop(l, t, opts);
    else if (style === "spring") springUp(l, t, opts);
    else if (style === "tracking") trackingIn(l, t, opts);
    else if (style === "cascade") textCascade(l, t, _merge({ dur: 0.8, by: "chars", ease: "snappy" }, opts));
    else if (style === "cascadeWords") textCascade(l, t, _merge({ dur: 0.8, by: "words", ease: "snappy" }, opts));
    else if (style === "blurCascade") textCascade(l, t, _merge({ dur: 1, by: "chars", blur: 20, dist: 0, ease: "smooth" }, opts));
    else if (style === "typewriter") typewriter(l, t, opts.cps);
    else throw new Error('animateIn: unknown style "' + style + '". Styles: ' + IN_STYLES);
    return l;
}
var OUT_STYLES = "fade fadeDown fadeUp toLeft toRight toTop toBottom shrink blur zoom wipeLeft wipeRight wipeUp wipeDown";
function animateOut(l, t, style, opts) {
    opts = opts || {}; style = style || "fade";
    var d = opts.dur || 0.4, op = _op(l, t), s = _sc(l, t), e2 = opts.ease || "anticip";
    if (style === "fade") key(l, "opacity", [[t, op], [t + d, 0]], { ease: opts.ease || "easy" });
    else if (style === "fadeDown" || style === "fadeUp") {
        var p = tprop(l, "position").valueAtTime(t, false), e = p.slice(0), dist = opts.dist || 40;
        if (style === "fadeDown") e[1] += dist; else e[1] -= dist;
        key(l, "position", [[t, p], [t + d, e]], { ease: e2 });
        key(l, "opacity", [[t, op], [t + d, 0]], { ease: "linear" });
    }
    else if (style === "toLeft") slideOut(l, t, _merge(_merge({ dur: d }, opts), { to: "left" }));
    else if (style === "toRight") slideOut(l, t, _merge(_merge({ dur: d }, opts), { to: "right" }));
    else if (style === "toTop") slideOut(l, t, _merge(_merge({ dur: d }, opts), { to: "up" }));
    else if (style === "toBottom") slideOut(l, t, _merge(_merge({ dur: d }, opts), { to: "down" }));
    else if (style === "shrink") {
        key(l, "scale", [[t, s], [t + d, [0, 0]]], { ease: e2 });
        key(l, "opacity", [[t + d * 0.6, op], [t + d, 0]], { ease: "linear" });
    }
    else if (style === "blur" || style === "zoom") {
        var m = (style === "zoom") ? 2.5 : 1.1;
        key(l, _blurFx(l), [[t, 0], [t + d, opts.amount || 40]], { ease: e2 });
        key(l, "scale", [[t, s], [t + d, [s[0] * m, s[1] * m]]], { ease: e2 });
        key(l, "opacity", [[t + d * 0.3, op], [t + d, 0]], { ease: "linear" });
    }
    else if (style === "wipeLeft") maskReveal(l, t, _merge(opts, { from: "left", reverse: true, dur: d }));
    else if (style === "wipeRight") maskReveal(l, t, _merge(opts, { from: "right", reverse: true, dur: d }));
    else if (style === "wipeUp") maskReveal(l, t, _merge(opts, { from: "top", reverse: true, dur: d }));
    else if (style === "wipeDown") maskReveal(l, t, _merge(opts, { from: "bottom", reverse: true, dur: d }));
    else throw new Error('animateOut: unknown style "' + style + '". Styles: ' + OUT_STYLES);
    if (style.indexOf("to") !== 0) motionBlur(l);
    _trimEnd(l, t + d);
    return l;
}
// Same entrance on several layers, one after another. gap in seconds (default 3 frames)
function staggerIn(layers, t, style, gap, opts) {
    var g = (gap === undefined) ? f(3, layers[0].containingComp) : gap;
    for (var i = 0; i < layers.length; i++) animateIn(layers[i], t + i * g, style, opts);
    return layers;
}
function staggerOut(layers, t, style, gap, opts) {
    var g = (gap === undefined) ? f(2, layers[0].containingComp) : gap;
    for (var i = 0; i < layers.length; i++) animateOut(layers[i], t + i * g, style, opts);
    return layers;
}

// ----- idle loops & motion (expressions; one expression per property, so put shake on a parent null) -----
// Decaying camera-shake style jitter between t and t+dur. opts {dur:0.5, amp:30, freq:18, prop:"position"}
function shake(l, t, opts) {
    opts = opts || {};
    return expr(l, opts.prop || "position", [
        "var T0 = " + t + ", T1 = " + (t + (opts.dur || 0.5)) + ";",
        "if (time < T0 || time > T1) { value; } else {",
        "  var k = 1 - (time - T0) / (T1 - T0), w = wiggle(" + (opts.freq || 18) + ", " + (opts.amp || 30) + ");",
        "  var o = value.slice(0); o[0] += (w[0] - value[0]) * k; o[1] += (w[1] - value[1]) * k; o; }"
    ].join("\n"));
}
// Breathing scale loop (keeps keyframed scale). opts {amount:0.04, period:1.2, t:0 (start)}
function pulse(l, opts) {
    opts = opts || {};
    return expr(l, "scale", [
        "if (time < " + (opts.t || 0) + ") { value; } else {",
        "  var s = 1 + " + (opts.amount || 0.04) + " * Math.sin(2 * Math.PI * (time - " + (opts.t || 0) + ") / " + (opts.period || 1.2) + ");",
        "  var o = value.slice(0); o[0] *= s; o[1] *= s; o; }"
    ].join("\n"));
}
// Gentle up/down float (icons, product shots). opts {amp:12, period:3, phase:0 (deg)}
function hover(l, opts) {
    opts = opts || {};
    return expr(l, "position", "var o = value.slice(0); o[1] += " + (opts.amp || 12) + " * Math.sin(2 * Math.PI * time / " + (opts.period || 3) +
        " + " + ((opts.phase || 0) * Math.PI / 180).toFixed(4) + "); o;");
}
// Circle/ellipse orbit around a point. opts {center:[x,y], radius:200, radiusY, period:4, phase:0 (deg)}
function orbit(l, opts) {
    opts = opts || {};
    var c = l.containingComp, ctr = opts.center || [c.width / 2, c.height / 2], rx = opts.radius || 200, ry = opts.radiusY || rx;
    return expr(l, "position", [
        "var a = 2 * Math.PI * time / " + (opts.period || 4) + " + " + ((opts.phase || 0) * Math.PI / 180).toFixed(4) + ";",
        "var o = value.slice(0); o[0] = " + ctr[0] + " + " + rx + " * Math.cos(a); o[1] = " + ctr[1] + " + " + ry + " * Math.sin(a); o;"
    ].join("\n"));
}
// Neon/old-light flicker on opacity between t0 and t1. opts {rate:15 (changes/s), chance:0.45, min:15 (% opacity when off)}
function flicker(l, t0, t1, opts) {
    opts = opts || {};
    var lo = (opts.min === undefined) ? 15 : opts.min;
    return expr(l, "opacity", [
        "if (time < " + t0 + " || time > " + t1 + ") { value; } else {",
        "  posterizeTime(" + (opts.rate || 15) + "); seedRandom(index, false);",
        "  if (random() < " + (opts.chance || 0.45) + ") { value * " + (lo / 100) + "; } else { value; } }"
    ].join("\n"));
}
// Digital glitch: held position/scale/opacity jumps for dur, then back to normal. opts {dur:0.4, amount:40, seed}
function glitch(l, t, opts) {
    opts = opts || {};
    var fr = l.containingComp.frameDuration, d = opts.dur || 0.4, a = opts.amount || 40, rnd = _rnd(opts.seed || 3);
    var p = tprop(l, "position").valueAtTime(t, false), s = _sc(l, t), op = _op(l, t), pp = [], sp = [], opp = [], i;
    var steps = Math.max(1, Math.floor(d / (2 * fr)));
    for (i = 0; i < steps; i++) {
        var k = t + i * 2 * fr, q = p.slice(0);
        q[0] += (rnd() - 0.5) * 2 * a; q[1] += (rnd() - 0.5) * a * 0.3;
        pp.push([k, q]); sp.push([k, [s[0] * (1 + rnd() * 0.25), s[1]]]); opp.push([k, (rnd() < 0.25) ? op * 0.3 : op]);
    }
    pp.push([t + d, p]); sp.push([t + d, s]); opp.push([t + d, op]);
    key(l, "position", pp, { ease: "hold" }); key(l, "scale", sp, { ease: "hold" }); key(l, "opacity", opp, { ease: "hold" });
    return l;
}
// Move along points (comp px) at constant speed, eased at the ends, smooth corners (roving keys). opts {ease:"smooth", autoOrient}
function pathFollow(l, points, t0, t1, opts) {
    opts = opts || {};
    var i, total = 0, seg = [0], pairs = [];
    for (i = 1; i < points.length; i++) {
        var dx = points[i][0] - points[i - 1][0], dy = points[i][1] - points[i - 1][1];
        total += Math.sqrt(dx * dx + dy * dy); seg.push(total);
    }
    for (i = 0; i < points.length; i++) pairs.push([t0 + (t1 - t0) * (total ? seg[i] / total : i / (points.length - 1)), points[i]]);
    var p = key(l, "position", pairs, { ease: opts.ease || "smooth" });
    for (i = 1; i < points.length - 1; i++) { try { p.setRovingAtKey(keyIndexAt(p, pairs[i][0]), true); } catch (e) {} }
    if (opts.autoOrient && typeof AutoOrientType !== "undefined") l.autoOrient = AutoOrientType.ALONG_PATH;
    motionBlur(l);
    return p;
}
// Layers drift by dx * depth (depth 0..1; default back-to-front by array order) for a parallax camera move.
function parallax(layers, t0, t1, dx, opts) {
    opts = opts || {};
    for (var i = 0; i < layers.length; i++) {
        var depth = opts.depths ? opts.depths[i] : (i + 1) / layers.length;
        drift(layers[i], t0, t1, [dx * depth, (opts.dy || 0) * depth]);
    }
    return layers;
}

// ----- text extras -----
// Marker highlight (or underline) that grows behind a layer. opts {color:"#FFD400", style:"marker"|"underline", pad:20, dur:0.4}
function highlight(target, t, opts) {
    opts = opts || {};
    var c = target.containingComp, b = _compBox(target, t), pad = (opts.pad === undefined) ? 20 : opts.pad, under = (opts.style === "underline");
    var h = b.height * 1.2 + pad, cy = b.top + b.height / 2;
    if (under) { h = Math.max(6, Math.round(b.height * 0.1)); cy = b.top + b.height + pad * 0.6 + h / 2; }
    var bar = addShape(c, "rect", { size: [b.width + 2 * pad, h], fill: opts.color || "#FFD400", name: "Highlight " + target.name });
    setAnchor(bar, "left");
    tprop(bar, "position").setValue([b.left - pad, cy]);
    if (!under) bar.moveAfter(target);
    key(bar, "scale", [[t, [0, 100]], [t + (opts.dur || 0.4), [100, 100]]], { ease: "snappy" });
    return bar;
}

// ----- graphics -----
// Impact burst: ring expands + rays shoot out (clicks, hits, sparkle). opts {color, rays:10, radius:120, strokeWidth:8}
function burst(c, pos, t, opts) {
    c = comp(c); opts = opts || {};
    var fr = c.frameDuration, colr = opts.color || "#FFFFFF", n = opts.rays || 10, R = opts.radius || 120, end = Math.min(c.duration, t + 14 * fr);
    var ring = addShape(c, "ellipse", { size: [R * 2, R * 2], stroke: colr, strokeWidth: opts.strokeWidth || 8, fill: null, name: "Burst Ring" });
    tprop(ring, "position").setValue(pos);
    key(ring, "scale", [[t, [0, 0]], [t + 10 * fr, [100, 100]]], { ease: "snappy" });
    key(ring, "opacity", [[t + 4 * fr, 100], [t + 12 * fr, 0]], { ease: "linear" });
    var rays = addShape(c, "rect", { size: [6, R * 0.35], fill: colr, name: "Burst Rays" });
    tprop(rays, "position").setValue(pos);
    rays.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group")
        .property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Position").setValue([0, -R]);
    repeater(rays, n, [0, 0], { rotation: 360 / n });
    key(rays, "scale", [[t, [40, 40]], [t + 10 * fr, [130, 130]]], { ease: "snappy" });
    key(rays, "opacity", [[t, 0], [t + 2 * fr, 100], [t + 12 * fr, 0]], { ease: "linear" });
    trim(ring, t, end); trim(rays, t, end);
    return { ring: ring, rays: rays };
}
// Confetti cannon (expression physics), precomposed into one layer. opts {count:40, origin:[x,y], colors, speed:1400, spread:1.6 (rad), gravity:1600, life:2.5, seed}
function confetti(c, t, opts) {
    c = comp(c); opts = opts || {};
    var n = opts.count || 40, o = opts.origin || [c.width / 2, c.height * 0.75], rnd = _rnd(opts.seed || 7);
    var cols = opts.colors || ["#FF4D5A", "#FFD400", "#3DDC97", "#4D8BFF", "#FFFFFF"], life = opts.life || 2.5, end = Math.min(c.duration, t + life), out = [], i;
    for (i = 0; i < n; i++) {
        var w = 12 + Math.round(rnd() * 12);
        var p = addShape(c, "rect", { size: [w, Math.round(w * 0.55)], fill: cols[i % cols.length], name: "Confetti " + (i + 1) });
        tprop(p, "position").setValue([o[0], o[1]]);
        tprop(p, "rotation").setValue(Math.round(rnd() * 360));
        var ang = -Math.PI / 2 + (rnd() - 0.5) * (opts.spread || 1.6), sp = (opts.speed || 1400) * (0.55 + rnd() * 0.6);
        var vx = (Math.cos(ang) * sp).toFixed(1), vy = (Math.sin(ang) * sp).toFixed(1), T = "var t = Math.max(0, time - " + t + ");\n";
        expr(p, "position", T + "var o = value.slice(0); o[0] += " + vx + " * (1 - Math.exp(-1.2 * t)) / 1.2; o[1] += " + vy + " * t + 0.5 * " + (opts.gravity || 1600) + " * t * t; o;");
        expr(p, "rotation", T + "value + " + Math.round((rnd() - 0.5) * 1440) + " * t;");
        expr(p, "scale", T + "[value[0], value[1] * Math.cos(t * " + (4 + rnd() * 8).toFixed(2) + ")];");
        expr(p, "opacity", T + "linear(t, " + (life * 0.7).toFixed(2) + ", " + life + ", 100, 0);");
        trim(p, t, end);
        out.push(p);
    }
    if (opts.precomp === false) return out;
    var pc = precompose(c, out, opts.name || "Confetti");
    for (i = 1; i <= c.numLayers; i++) if (c.layer(i).source === pc) return c.layer(i);
    return pc;
}
// Progress bar with rounded ends and a % label. opts {x, y, width:900, height:18, color, track, to:100, label:true}
function progressBar(c, t0, t1, opts) {
    c = comp(c); opts = opts || {};
    var w = opts.width || 900, h = opts.height || 18, x = (opts.x === undefined) ? (c.width - w) / 2 : opts.x, y = opts.y || c.height * 0.75, to = opts.to || 100;
    var track = addPath(c, [[x, y], [x + w, y]], { stroke: opts.track || "#FFFFFF", strokeWidth: h, name: "Progress Track" });
    key(track, "opacity", [[t0 - Math.min(t0, 0.3), 0], [t0, opts.trackOpacity || 20]], { ease: "linear" });
    var bar = addPath(c, [[x, y], [x + w, y]], { stroke: opts.color || "#3DDC97", strokeWidth: h, name: "Progress Fill" });
    bar.property("ADBE Root Vectors Group").addProperty("ADBE Vector Filter - Trim");
    key(bar, bar.property("ADBE Root Vectors Group").property("ADBE Vector Filter - Trim").property("ADBE Vector Trim End"), [[t0, 0], [t1, to]], { ease: opts.ease || "smooth" });
    key(bar, "opacity", [[t0, 0], [t0 + c.frameDuration, 100]], { ease: "linear" });
    var label = null;
    if (opts.label !== false) {
        label = counter(c, 0, to, t0, t1, { suffix: "%", size: opts.labelSize || Math.max(30, h * 2), justify: "right", name: "Progress Label", color: opts.labelColor, ease: opts.ease || "smooth" });
        setAnchor(label, "bottomright");
        tprop(label, "position").setValue([x + w, y - h - 14]);
        key(label, "opacity", [[t0 - Math.min(t0, 0.3), 0], [t0 + 0.01, 100]], { ease: "linear" });
    }
    return { track: track, bar: bar, label: label };
}
// Animated bar chart: axis draws, bars spring up staggered, values count up and ride the bar tops, labels fade up.
// opts {labels, colors, x, y (baseline), width:1200, height:500, max, t:0, stagger:4 (frames), prefix, suffix, decimals}
function barChart(c, values, opts) {
    c = comp(c); opts = opts || {};
    var n = values.length, W = opts.width || 1200, H = opts.height || 500, x0 = (opts.x === undefined) ? (c.width - W) / 2 : opts.x;
    var y0 = opts.y || c.height * 0.8, t = opts.t || 0, fr = c.frameDuration, max = opts.max || 0, i, out = { bars: [], values: [], labels: [], axis: null };
    if (!max) for (i = 0; i < n; i++) max = Math.max(max, values[i]);
    var slot = W / n, bw = slot * (opts.barWidth || 0.6), cols = opts.colors || ["#4D8BFF"];
    out.axis = addPath(c, [[x0, y0], [x0 + W, y0]], { stroke: opts.axisColor || "#FFFFFF", strokeWidth: 3, cap: "butt", name: "Chart Axis" });
    tprop(out.axis, "opacity").setValue(60);
    drawOn(out.axis, t, t + 12 * fr);
    for (i = 0; i < n; i++) {
        var ti = t + 6 * fr + i * (opts.stagger || 4) * fr, h = Math.max(2, H * values[i] / max), cx = x0 + slot * (i + 0.5);
        var b = addShape(c, "rect", { size: [bw, h], fill: cols[i % cols.length], name: "Bar " + (i + 1) });
        setAnchor(b, "bottom");
        tprop(b, "position").setValue([cx, y0 - 2]);
        key(b, "scale", [[ti, [100, 0]], [ti + 14 * fr, [100, 100]]], { ease: "snappy" });
        var v = counter(c, 0, values[i], ti, ti + 14 * fr, { size: opts.valueSize || 40, prefix: opts.prefix, suffix: opts.suffix, decimals: opts.decimals, color: opts.valueColor, ease: "snappy", name: "Value " + (i + 1) });
        key(v, "position", [[ti, [cx, y0 - 40]], [ti + 14 * fr, [cx, y0 - h - 36]]], { ease: "snappy" });
        key(v, "opacity", [[ti, 0], [ti + 4 * fr, 100]], { ease: "linear" });
        out.bars.push(b); out.values.push(v);
        if (opts.labels && opts.labels[i] !== undefined) {
            var lb = addText(c, String(opts.labels[i]), { size: opts.labelSize || 32, color: opts.labelColor || "#FFFFFF", name: "Label " + (i + 1) });
            tprop(lb, "position").setValue([cx, y0 + 44]);
            fadeUp(lb, ti, { dist: 15, dur: 10 * fr, ease: "snappy" });
            out.labels.push(lb);
        }
    }
    return out;
}
// Donut / ring chart: arc sweeps to percent (round caps) with a counting % label. opts {radius:180, width:36, color, track, position, dur:1.2, label:true}
function donut(c, percent, t, opts) {
    c = comp(c); opts = opts || {};
    var R = opts.radius || 180, sw = opts.width || 36, pos = opts.position || [c.width / 2, c.height / 2], d = opts.dur || 1.2, fr = c.frameDuration;
    var track = addShape(c, "ellipse", { size: [2 * R, 2 * R], stroke: opts.track || "#FFFFFF", strokeWidth: sw, fill: null, name: "Donut Track" });
    tprop(track, "position").setValue(pos);
    key(track, "scale", [[t, [85, 85]], [t + 0.4, [100, 100]]], { ease: "snappy" });
    key(track, "opacity", [[t, 0], [t + 0.3, opts.trackOpacity || 18]], { ease: "linear" });
    var arc = addShape(c, "ellipse", { size: [2 * R, 2 * R], stroke: opts.color || "#3DDC97", strokeWidth: sw, fill: null, name: "Donut Arc" });
    tprop(arc, "position").setValue(pos);
    arc.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Line Cap").setValue(2);
    arc.property("ADBE Root Vectors Group").addProperty("ADBE Vector Filter - Trim");
    key(arc, arc.property("ADBE Root Vectors Group").property("ADBE Vector Filter - Trim").property("ADBE Vector Trim End"), [[t, 0], [t + d, percent]], { ease: opts.ease || "smooth" });
    key(arc, "opacity", [[t, 0], [t + fr, 100]], { ease: "linear" });
    var label = null;
    if (opts.label !== false) {
        label = counter(c, 0, percent, t, t + d, { suffix: "%", size: opts.labelSize || Math.round(R * 0.55), color: opts.labelColor, ease: opts.ease || "smooth", name: "Donut Label" });
        tprop(label, "position").setValue(pos);
        key(label, "opacity", [[t, 0], [t + 0.3, 100]], { ease: "linear" });
    }
    return { track: track, arc: arc, label: label };
}
// 3-2-1 countdown: each number punches in and shrinks while a ring draws around it. opts {each:1, size:360, color, accent, ring:true}
function countdown(c, from, t, opts) {
    c = comp(c); opts = opts || {};
    var each = Math.max(0.5, opts.each || 1), fr = c.frameDuration, out = [], i;
    for (i = 0; i < from; i++) {
        var n = from - i, ti = t + i * each, te = Math.min(c.duration, ti + each);
        var l = addText(c, String(n), { size: opts.size || 360, color: opts.color || "#FFFFFF", name: "Count " + n });
        trim(l, ti, te);
        key(l, "scale", [[ti, [160, 160]], [ti + 8 * fr, [100, 100]], [te, [90, 90]]], { ease: "snappy" });
        key(l, "opacity", [[ti, 0], [ti + 4 * fr, 100], [te - 6 * fr, 100], [te, 0]], { ease: "linear" });
        if (opts.ring !== false) {
            var rs = opts.ringSize || Math.round((opts.size || 360) * 1.45);
            var r = addShape(c, "ellipse", { size: [rs, rs], stroke: opts.accent || "#FF4D5A", strokeWidth: 10, fill: null, name: "Count Ring " + n });
            drawOn(r, ti, te, { ease: "linear" });
            trim(r, ti, te);
            out.push(r);
        }
        out.push(l);
    }
    return out;
}
// Circle grows from a point to cover the frame, holds, shrinks away (cut underneath at coveredAt).
// opts {color:"#FFFFFF", center:[x,y], dur (s, default 12f), hold:0.2}
function irisTransition(c, t, opts) {
    c = comp(c); opts = opts || {};
    var fr = c.frameDuration, d = opts.dur || 12 * fr, hold = (opts.hold === undefined) ? 0.2 : opts.hold, ctr = opts.center || [c.width / 2, c.height / 2];
    var dx = Math.max(ctr[0], c.width - ctr[0]), dy = Math.max(ctr[1], c.height - ctr[1]), D = 2 * Math.sqrt(dx * dx + dy * dy) + 20;
    var l = addShape(c, "ellipse", { size: [D, D], fill: opts.color || "#FFFFFF", name: "Iris" });
    tprop(l, "position").setValue(ctr);
    key(l, "scale", [[t, [0, 0]], [t + d, [100, 100]]], { ease: "snappy" });
    key(l, "scale", [[t + d + hold, [100, 100]], [t + 2 * d + hold, [0, 0]]], { ease: "anticip" });
    trim(l, t, Math.min(c.duration, t + 2 * d + hold + fr));
    return { layer: l, coveredAt: t + d + hold / 2 };
}
// Zoom-through: outgoing rushes at the camera and blurs away, incoming settles in from 150% out of a blur. opts {dur:0.5, inFrom:1.5}
function zoomTransition(outL, inL, t, opts) {
    opts = opts || {};
    var c = outL.containingComp, d = opts.dur || 0.5, h = d / 2;
    var so = _sc(outL, t), si = _sc(inL, t + d), oo = _op(outL, t), oi = _op(inL, t + d);
    key(outL, "scale", [[t, so], [t + h, [so[0] * 2.5, so[1] * 2.5]]], { ease: "anticip" });
    key(outL, _blurFx(outL), [[t, 0], [t + h, 60]], { ease: "anticip" });
    key(outL, "opacity", [[t + h * 0.5, oo], [t + h, 0]], { ease: "linear" });
    if (inL.inPoint > t) trim(inL, t, inL.outPoint);
    var k = opts.inFrom || 1.5;   // >1 so full-frame layers never show borders
    key(inL, "scale", [[t + h * 0.5, [si[0] * k, si[1] * k]], [t + d, si]], { ease: "snappy" });
    key(inL, _blurFx(inL), [[t + h * 0.5, 60], [t + d, 0]], { ease: "snappy" });
    key(inL, "opacity", [[t + h * 0.5, 0], [t + h, oi]], { ease: "linear" });
    outL.outPoint = t + h + c.frameDuration;
    motionBlur([outL, inL]);
    return [outL, inL];
}
// Classic cross dissolve: incoming (moved on top) fades in, outgoing is cut when it's fully covered. opts {dur:0.5}
function crossDissolve(outL, inL, t, opts) {
    opts = opts || {};
    var d = opts.dur || 0.5, oi = _op(inL, t + d);
    if (inL.inPoint > t) trim(inL, t, inL.outPoint);
    key(inL, "opacity", [[t, 0], [t + d, oi]], { ease: "linear" });
    if (inL.index > outL.index) inL.moveBefore(outL);
    outL.outPoint = t + d;
    return [outL, inL];
}
// Whip pan: a fast push with directional blur streaks. opts {dir:"left"|"right"|"up"|"down", dur:0.3}
function whipPan(outL, inL, t, opts) {
    opts = opts || {};
    var d = opts.dur || 0.3, dir = opts.dir || "left", ang = (dir === "up" || dir === "down") ? 0 : 90, ls = [outL, inL], i;
    pushTransition(outL, inL, t, { dir: dir, dur: d, ease: "smooth" });
    for (i = 0; i < 2; i++) {
        var ep = ls[i].property("ADBE Effect Parade");
        addEffect(ls[i], "ADBE Motion Blur");
        ls[i].property("ADBE Effect Parade").property(ep.numProperties).property("ADBE Motion Blur-0001").setValue(ang);
        var len = ls[i].property("ADBE Effect Parade").property(ls[i].property("ADBE Effect Parade").numProperties).property("ADBE Motion Blur-0002");
        if (i === 0) key(ls[i], len, [[t, 0], [t + d, 150]], { ease: "smooth" });
        else key(ls[i], len, [[t, 150], [t + d, 0]], { ease: "smooth" });
    }
    return ls;
}

// ----- backgrounds & looks -----
// Full-frame gradient (bottom of the stack), slowly drifting. opts {radial:false, animate:true, name}
function gradientBg(c, c1, c2, opts) {
    c = comp(c); opts = opts || {};
    var l = addSolid(c, opts.name || "Gradient BG", [0, 0, 0]);
    l.moveToEnd();
    addEffect(l, "ADBE Ramp");
    var g = function (i) { var ep = l.property("ADBE Effect Parade"); return ep.property(ep.numProperties).property("ADBE Ramp-000" + i); };
    var s0 = [c.width / 2, 0], e0 = [c.width / 2, c.height];
    if (opts.radial) { s0 = [c.width / 2, c.height * 0.45]; e0 = [c.width * 1.05, c.height * 1.1]; }
    g(1).setValue(s0); g(2).setValue(col(c1)); g(3).setValue(e0); g(4).setValue(col(c2));
    g(5).setValue(opts.radial ? 2 : 1);
    if (opts.animate !== false) key(l, g(1), [[0, s0], [c.duration, [s0[0] + c.width * 0.12, s0[1] + c.height * 0.06]]], { ease: "smooth" });
    return l;
}
// Dark feathered edges on top of everything. opts {amount:55 (opacity), feather:400}
function vignette(c, opts) {
    c = comp(c); opts = opts || {};
    var l = addSolid(c, "Vignette", [0, 0, 0]);
    var mp = l.property("ADBE Mask Parade");
    mp.addProperty("ADBE Mask Atom");
    var m = mp.property(mp.numProperties);
    m.property("ADBE Mask Shape").setValue(maskEllipse(c.width / 2, c.height / 2, c.width * 1.05, c.height * 1.1));
    m.maskMode = MaskMode.SUBTRACT;
    m.property("ADBE Mask Feather").setValue([opts.feather || 400, opts.feather || 400]);
    tprop(l, "opacity").setValue(opts.amount || 55);
    l.moveToBeginning();
    return l;
}

// ----- more templates -----
// Title card: radial gradient bg, title tracks in, accent line draws from the centre, subtitle blur-cascades.
// opts {t:0.2, accent, bg:[c1,c2] | false, size:150, subSize:48, color, hold (s: then everything fades out)}
function titleCard(c, title, sub, opts) {
    c = comp(c); opts = opts || {};
    var t = (opts.t === undefined) ? 0.2 : opts.t, accent = opts.accent || "#FF4D5A", bg = null, st = null, i;
    if (opts.bg !== false) bg = gradientBg(c, (opts.bg && opts.bg[0]) || "#232838", (opts.bg && opts.bg[1]) || "#0B0D14", { radial: true });
    var tt = addText(c, title, { size: opts.size || 150, color: opts.color || "#FFFFFF", tracking: 40, name: "Title" });
    var cy = c.height / 2 - (sub ? 40 : 0);
    tprop(tt, "position").setValue([c.width / 2, cy]);
    var r = tt.sourceRectAtTime(t, false), half = r.width / 2, ly = cy + r.height / 2 + 40;
    trackingIn(tt, t, { from: 160, dur: 1.2 });
    key(tt, "scale", [[t, [100, 100]], [t + (opts.hold || 6), [104, 104]]], { ease: "linear" });     // keep it alive
    var line = addPath(c, [[c.width / 2 - half, ly], [c.width / 2 + half, ly]], { stroke: accent, strokeWidth: 6, name: "Title Line" });
    drawOn(line, t + 0.4, t + 1.1, { fromCenter: true });
    if (sub) {
        st = addText(c, sub, { size: opts.subSize || 48, color: opts.color || "#FFFFFF", tracking: 300, name: "Subtitle" });
        tprop(st, "position").setValue([c.width / 2, ly + 70]);
        textCascade(st, t + 0.8, { dur: 0.9, by: "chars", dist: 0, blur: 12, ease: "smooth" });
    }
    if (opts.hold) {
        var outs = [tt, line];
        if (st) outs.push(st);
        for (i = 0; i < outs.length; i++) animateOut(outs[i], t + opts.hold, "blur", { dur: 0.5 });
    }
    return { bg: bg, title: tt, line: line, sub: st };
}
// Slideshow of layers (stills/footage/precomps): each gets `each` seconds with a slow Ken Burns, joined by transitions.
// opts {each:3, transition:"dissolve"|"push"|"zoom"|"whip"|"cut", transDur:0.5, dir, kenBurns:true, zoom:112}
function slideshow(c, layers, opts) {
    c = comp(c); opts = opts || {};
    var each = opts.each || 3, td = opts.transDur || 0.5, tr = opts.transition || "dissolve", i;
    for (i = 0; i < layers.length; i++) {
        var l = layers[i], s = i * each, e = Math.min(c.duration, (i + 1) * each + ((i < layers.length - 1) ? td : 0));
        if (i > 0) l.moveBefore(layers[i - 1]);
        l.startTime = s;
        trim(l, s, e);
        if (opts.kenBurns !== false) kenBurns(l, (i % 2) ? "out" : "in", opts.zoom || 112);
    }
    for (i = 1; i < layers.length; i++) {
        var tt = i * each;
        if (tr === "push") pushTransition(layers[i - 1], layers[i], tt, { dur: td, dir: opts.dir || "left" });
        else if (tr === "zoom") zoomTransition(layers[i - 1], layers[i], tt, { dur: td });
        else if (tr === "whip") whipPan(layers[i - 1], layers[i], tt, { dur: Math.min(td, 0.35), dir: opts.dir || "left" });
        else if (tr === "cut") layers[i - 1].outPoint = tt;
        else crossDissolve(layers[i - 1], layers[i], tt, { dur: td });
    }
    return layers;
}

// ======================================================================
// ---------- PARTICLES, CHARACTERS, MORPHING & LIQUID, CARTOON FX ----------
function _n(x) { return String(Math.round(x * 1000) / 1000); }
function _keys(o) { var a = [], k; for (k in o) if (o.hasOwnProperty(k)) a.push(k); return a; }
function _mix(a, b, k) { a = col(a); b = col(b); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
function _rgba(c) { c = col(c); return [c[0], c[1], c[2], 1]; }
// precompose layers and return the new precomp LAYER (not the item)
function _precompLayer(c, layers, name) {
    var pc = precompose(c, layers, name);
    for (var i = 1; i <= c.numLayers; i++) if (c.layer(i).source === pc) return c.layer(i);
    throw new Error("precompose made no layer for " + name);
}

// ----- particles (CC Particle Systems II, ships with AE) -----
// Sizes, speeds and gravity are CC Particle Systems II units, tuned for a 1920x1080 comp.
var PARTICLES = {
    sparks:  { type: 1, rate: 3, life: 0.8, vel: 2.4, grav: 1.6, size: [0.15, 0.05], colors: ["#FFF6C8", "#FF6A00"], area: "point", add: true, burst: 0.12 },
    snow:    { type: 4, rate: 0.6, life: 9, vel: 0.05, grav: 0.05, size: [0.12, 0.12], colors: ["#FFFFFF", "#DCE8FF"], area: "top", opacity: 0.9 },
    rain:    { type: 1, rate: 3, life: 1.6, vel: 0, grav: 2.5, size: [0.3, 0.3], colors: ["#CFE2FF", "#9DB8E8"], area: "top", opacity: 0.55 },
    dust:    { type: 4, rate: 0.25, life: 8, vel: 0.08, grav: -0.01, size: [0.06, 0.09], colors: ["#FFF2D0", "#FFFFFF"], area: "full", opacity: 0.35, add: true },
    embers:  { type: 4, rate: 0.6, life: 3.5, vel: 0.3, grav: -0.25, size: [0.25, 0.04], colors: ["#FFD27A", "#FF3B00"], area: "bottom", add: true },
    magic:   { type: 2, rate: 0.8, life: 1.2, vel: 0.4, grav: -0.1, size: [0.35, 0.05], colors: ["#FFFFFF", "#B26BFF"], area: "point", add: true },
    bubbles: { type: 7, rate: 0.3, life: 6, vel: 0.1, grav: -0.12, size: [0.6, 1.0], colors: ["#DFF6FF", "#9EDCFF"], area: "bottom", opacity: 0.8 },
    smoke:   { type: 4, rate: 0.5, life: 3, vel: 0.15, grav: -0.15, size: [0.4, 1.4], colors: ["#BBBBBB", "#555555"], area: "point", opacity: 0.12 }
};
// particles(c, "snow"|"rain"|"dust"|"embers"|"sparks"|"magic"|"bubbles"|"smoke", opts)
// opts {t (start), t1 (stop emitting), pos:[x,y], radius:[rx,ry], follow: layer (emitter rides on it, e.g. a magic wand),
//       rate, life, vel, grav, size:[birth,death], scale (size multiplier), colors:[birth,death], opacity, burst (s, one-shot),
//       preroll (s; default: area presets start already full), glow, seed, name}
function particles(c, preset, opts) {
    c = comp(c); opts = opts || {};
    if (!PARTICLES[preset]) throw new Error('particles: unknown preset "' + preset + '" (use ' + _keys(PARTICLES).join(", ") + ")");
    var o = _merge(PARTICLES[preset], opts), W = c.width, H = c.height, t = opts.t || 0, t1 = opts.t1;
    var l = c.layers.addSolid([0, 0, 0], opts.name || ("Particles " + preset), W, H, 1, c.duration);
    addEffect(l, "CC Particle Systems II");
    var ep = l.property("ADBE Effect Parade");
    ep.property(ep.numProperties).name = "Claude Particles";
    function P(id) { return l.property("ADBE Effect Parade").property("Claude Particles").property("CC Particle Systems II-" + id); }
    var pos = [W / 2, H / 2], rad = [6, 6];
    if (o.area === "top") { pos = [W / 2, -30]; rad = [W * 0.52, 10]; }
    else if (o.area === "bottom") { pos = [W / 2, H + 30]; rad = [W * 0.52, 10]; }
    else if (o.area === "full") { rad = [W / 2, H / 2]; }
    if (opts.pos) pos = opts.pos;
    if (opts.radius) rad = (opts.radius instanceof Array) ? opts.radius : [opts.radius, opts.radius];
    P("0004").setValue(pos); P("0005").setValue(Math.min(1000, rad[0])); P("0006").setValue(Math.min(1000, rad[1]));   // AE caps the radius at 1000
    P("0002").setValue(o.life); P("0009").setValue(1); P("0010").setValue(o.vel); P("0012").setValue(o.grav);
    P("0018").setValue(o.type);
    var k = o.scale || 1;
    P("0019").setValue(o.size[0] * k); P("0020").setValue(o.size[1] * k);
    P("0023").setValue(o.opacity || 0.75);
    P("0025").setValue(_rgba(o.colors[0])); P("0026").setValue(_rgba(o.colors[1] || o.colors[0]));
    if (opts.seed !== undefined) P("0030").setValue(opts.seed);
    var fr = c.frameDuration, pairs = [];
    if (o.burst && opts.burst !== false) {                         // one-shot: emit for `burst` seconds at t
        if (t > 0) pairs.push([0, 0]);
        pairs.push([t, o.rate]); pairs.push([t + Math.max(fr, o.burst), 0]);
        key(l, P("0001"), pairs, { ease: "hold" });
        trim(l, null, Math.min(c.duration, t + o.burst + o.life + 0.2));
    } else {
        P("0001").setValue(o.rate);
        var pre = opts.preroll;
        if (pre === undefined) pre = (o.area === "point" || t > 0) ? 0 : o.life;
        if (t > 0) { pairs.push([0, 0]); pairs.push([t, o.rate]); }
        if (t1 !== undefined && t1 < c.duration) { if (!pairs.length) pairs.push([0, o.rate]); pairs.push([t1, 0]); }
        if (pairs.length) key(l, P("0001"), pairs, { ease: "hold" });
        if (pre > 0) { l.startTime = -pre; l.inPoint = 0; l.outPoint = c.duration; }   // the simulation runs `pre` s before the comp starts
    }
    if (opts.follow) {
        P("0011").setValue(25);                                      // inherit some of the emitter's velocity
        expr(l, P("0004"), 'var L = thisComp.layer("' + opts.follow.name + '"), p = L.toComp(L.anchorPoint); [p[0], p[1]];');
    }
    if (o.add) l.blendingMode = BlendingMode.ADD;
    if (opts.glow) { addEffect(l, "ADBE Glo2"); }
    return l;
}

// ----- character rig (shape-layer puppet) + walk / run / idle / wave / jump -----
// character(c, {pos:[x, groundY], height:420, color, backColor, skin, eyes:true, shadow:true, name:"Char"})
// Joints are parented (Root null at the hips > torso > head/arms; Root > thighs > shins); anchors sit on the joints,
// so every part rotates like a puppet. Facing right; walking left mirrors the root.
function character(c, opts) {
    c = comp(c); opts = opts || {};
    var H = opts.height || 420, u = H / 8, nm = opts.name || "Char";
    var x = opts.pos ? opts.pos[0] : c.width / 2, ground = opts.pos ? opts.pos[1] : c.height * 0.85;
    var body = opts.color || "#2B2D42", back = col(opts.backColor || _mix(body, "#000000", 0.35)), skin = opts.skin || body, w = opts.lineWidth || Math.round(u * 0.42);
    var R = { u: u, ground: ground, name: nm, acts: [] };
    if (opts.shadow !== false) {
        R.shadow = addShape(c, "ellipse", { size: [u * 2.4, u * 0.45], fill: "#000000", name: nm + " Shadow" });
        tprop(R.shadow, "opacity").setValue(22);
        tprop(R.shadow, "position").setValue([x, ground]);
    }
    var root = addNull(c, nm + " Root");
    tprop(root, "anchor").setValue([0, 0]); tprop(root, "position").setValue([x, ground - 4 * u]);
    R.root = root;
    function limb(name, pts, colr, par, at) {
        var l = addPath(c, pts, { stroke: colr, strokeWidth: w, name: nm + " " + name });
        l.parent = par; tprop(l, "position").setValue(at);
        return l;
    }
    // back limbs first (drawn behind), then torso + head, then front limbs
    R.armL = limb("Arm L", [[0, 0], [0, 1.4 * u]], back, root, [0, -2.25 * u]);
    R.foreL = limb("Forearm L", [[0, 0], [0, 1.3 * u]], back, R.armL, [0, 1.4 * u]);
    R.thighL = limb("Thigh L", [[0, 0], [0, 2 * u]], back, root, [0, 0]);
    R.shinL = limb("Shin L", [[0, 0], [0, 2 * u], [0.45 * u, 2 * u]], back, R.thighL, [0, 2 * u]);
    R.torso = limb("Torso", [[0, 0], [0, -2.5 * u]], body, root, [0, 0]);
    // the arms hang from the torso so they lean with it: re-parent after the torso exists
    R.armL.parent = R.torso; tprop(R.armL, "position").setValue([0, -2.25 * u]);
    var hd = c.layers.addShape(); hd.name = nm + " Head";
    function ell(l, name, ctr, size, colr) {
        l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        var gi = l.property("ADBE Root Vectors Group").numProperties;
        var G = function () { return l.property("ADBE Root Vectors Group").property(gi); };
        G().name = name;
        G().property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue(size);
        G().property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(col(colr));
        G().property("ADBE Vector Transform Group").property("ADBE Vector Position").setValue(ctr);
        return G();
    }
    if (opts.eyes !== false) {                                         // groups added first are drawn on top
        var e1 = ell(hd, "Eye R", [0.5 * u, -0.85 * u], [0.17 * u, 0.24 * u], opts.eyeColor || "#1B1B2F");
        var e2 = ell(hd, "Eye L", [0.15 * u, -0.85 * u], [0.17 * u, 0.24 * u], opts.eyeColor || "#1B1B2F");
        var blink = "var p = 3.7, s = (time + 0.4) % p; (s < 0.12) ? [100, 12] : [100, 100];";
        hd.property("ADBE Root Vectors Group").property("Eye R").property("ADBE Vector Transform Group").property("ADBE Vector Scale").expression = blink;
        hd.property("ADBE Root Vectors Group").property("Eye L").property("ADBE Vector Transform Group").property("ADBE Vector Scale").expression = blink;
    }
    ell(hd, "Head", [0.1 * u, -0.8 * u], [1.35 * u, 1.5 * u], skin);
    hd.parent = R.torso; tprop(hd, "anchor").setValue([0, 0]); tprop(hd, "position").setValue([0, -2.5 * u]);
    R.head = hd;
    R.thighR = limb("Thigh R", [[0, 0], [0, 2 * u]], body, root, [0, 0]);
    R.shinR = limb("Shin R", [[0, 0], [0, 2 * u], [0.45 * u, 2 * u]], body, R.thighR, [0, 2 * u]);
    R.armR = limb("Arm R", [[0, 0], [0, 1.4 * u]], body, R.torso, [0, -2.25 * u]);
    R.foreR = limb("Forearm R", [[0, 0], [0, 1.3 * u]], body, R.armR, [0, 1.4 * u]);
    if (R.shadow) {
        expr(R.shadow, "position", 'var r = thisComp.layer("' + root.name + '"); [r.transform.position[0], value[1]];');
        expr(R.shadow, "scale", 'var r = thisComp.layer("' + root.name + '"), up = Math.max(0, ' + _n(ground - 4 * u) + ' - r.transform.position[1]); var k = Math.max(0.4, 1 - up / ' + _n(6 * u) + '); [value[0] * k, value[1] * k];');
    }
    return R;
}
// Rig your own art: rig({root, torso, head, thighL, shinL, thighR, shinR, armL, foreL, armR, foreR}, {legLength})
// Each layer's anchor must sit on its joint (hip, knee, shoulder, elbow, neck) and the parenting must already be set.
function rig(parts, opts) {
    opts = opts || {};
    var R = { acts: [], u: (opts.legLength || 200) / 4, name: parts.root ? parts.root.name : "Rig" }, k;
    for (k in parts) if (parts.hasOwnProperty(k)) R[k] = parts[k];
    if (!R.root) throw new Error("rig: needs at least a root layer (the hips)");
    return R;
}
// expression helpers shared by every rig expression
var _RIG_PRE = [
    "function env(t,a,b,r){ if(t<=a||t>=b) return 0; return Math.min(1,(t-a)/r,(b-t)/r); }",
    "function integ(t,a,b,r){ if(t<=a) return 0; var T=Math.min(t,b), x=T-a; if(x<=r) return x*x/(2*r); var s=r/2; if(T<=b-r) return s+(T-a-r); s+=b-a-2*r; var y=T-(b-r); return s+y-y*y/(2*r); }",
    "function pw(t,T,V){ if(t<=T[0]) return V[0]; for(var i=1;i<T.length;i++){ if(t<=T[i]){ var s=(t-T[i-1])/(T[i]-T[i-1]); s=s*s*(3-2*s); return V[i-1]+(V[i]-V[i-1])*s; } } return V[V.length-1]; }",
    "function jy(t,a,c,air,l,d,h){ var x=t-a; if(x<=0||x>=c+air+l) return 0; if(x<c){ var s=x/c; return d*s*s*(3-2*s); } x-=c; if(x<air){ var q=x/air; return d*(1-q)-h*4*q*(1-q); } x-=air; return d*0.8*Math.sin(Math.PI*x/l); }"
].join("\n");
var _RIG_PARTS = ["torso", "head", "thighL", "shinL", "thighR", "shinR", "armL", "foreL", "armR", "foreR"];
function _rigApply(R) {
    var T = {}, i, j, dirs = [];
    function add(part, s) { if (!T[part]) T[part] = []; T[part].push(s); }
    for (i = 0; i < R.acts.length; i++) {
        var A = R.acts[i], a = _n(A.a), b = _n(A.b), r = _n(Math.max(0.05, Math.min(A.ramp, (A.b - A.a) / 2)));
        var E = "env(time," + a + "," + b + "," + r + ")";
        if (A.type === "walk") {
            var W = "(2*Math.PI*(time-" + a + ")/" + _n(A.period) + ")";
            add("thighR", E + "*(" + _n(-A.swing) + "*Math.sin(" + W + "))");
            add("thighL", E + "*(" + _n(A.swing) + "*Math.sin(" + W + "))");
            add("shinR", E + "*(" + _n(A.knee) + "*Math.max(0,Math.cos(" + W + "))+" + _n(A.kneeBase) + ")");
            add("shinL", E + "*(" + _n(A.knee) + "*Math.max(0,-Math.cos(" + W + "))+" + _n(A.kneeBase) + ")");
            add("armR", E + "*(" + _n(A.arm) + "*Math.sin(" + W + "))");
            add("armL", E + "*(" + _n(-A.arm) + "*Math.sin(" + W + "))");
            add("foreR", E + "*(" + _n(-A.elbow) + "-6*Math.sin(" + W + "))");
            add("foreL", E + "*(" + _n(-A.elbow) + "+6*Math.sin(" + W + "))");
            add("torso", E + "*" + _n(A.lean));
            add("head", E + "*" + _n(-A.lean * 0.6));
            add("ry", E + "*" + _n(A.bob) + "*Math.abs(Math.sin(" + W + "))");
            if (!A.inPlace) add("rx", _n(A.dir * A.speed) + "*integ(time," + a + "," + b + "," + r + ")");
            dirs.push([A.a, A.dir]);
        } else if (A.type === "idle") {
            var Wi = "(2*Math.PI*time/3.2)";
            add("torso", E + "*1.5*Math.sin(" + Wi + ")");
            add("head", E + "*(-1)*Math.sin(" + Wi + "+0.8)");
            add("armR", E + "*4*Math.sin(" + Wi + "+0.6)");
            add("armL", E + "*(-3)*Math.sin(" + Wi + "+0.6)");
            add("foreR", E + "*(-8)");
            add("foreL", E + "*(-8)");
            add("ry", E + "*" + _n(R.u * 0.04) + "*Math.sin(2*" + Wi + ")");
        } else if (A.type === "wave") {
            add("armR", E + "*(-150)");                                   // upper arm up past the head
            add("foreR", E + "*(-25+28*Math.sin(2*Math.PI*2.2*(time-" + a + ")))");   // hand waves above the head
            add("head", E + "*(-4)");
        } else if (A.type === "jump") {
            var c0 = A.crouch, ai = A.air, ld = A.land, t0 = A.a;
            var TT = "[" + [t0, t0 + c0, t0 + c0 + 0.12, t0 + c0 + ai - 0.1, t0 + c0 + ai, t0 + c0 + ai + ld * 0.4, t0 + c0 + ai + ld].join(",") + "]";
            add("ry", "jy(time," + a + "," + _n(c0) + "," + _n(ai) + "," + _n(ld) + "," + _n(R.u * 0.5) + "," + _n(A.height) + ")");
            add("thighR", "pw(time," + TT + ",[0,-55,10,-35,-10,-45,0])");
            add("thighL", "pw(time," + TT + ",[0,-50,15,-30,-5,-40,0])");
            add("shinR", "pw(time," + TT + ",[0,95,5,60,20,80,0])");
            add("shinL", "pw(time," + TT + ",[0,90,10,55,20,75,0])");
            add("torso", "pw(time," + TT + ",[0,25,-5,5,5,20,0])");
            add("armR", "pw(time," + TT + ",[0,50,-160,-120,-40,30,0])");
            add("armL", "pw(time," + TT + ",[0,45,-150,-110,-35,25,0])");
            add("foreR", "pw(time," + TT + ",[0,-20,-10,-30,-20,-30,0])");
            add("foreL", "pw(time," + TT + ",[0,-20,-10,-30,-20,-30,0])");
            if (A.dist) { add("rx", _n(A.dist) + "*pw(time,[" + _n(t0 + c0) + "," + _n(t0 + c0 + ai) + "],[0,1])"); dirs.push([A.a, A.dist < 0 ? -1 : 1]); }
        }
    }
    for (j = 0; j < _RIG_PARTS.length; j++) {
        var part = _RIG_PARTS[j];
        if (!R[part]) continue;
        if (!T[part]) { tprop(R[part], "rotation").expression = ""; continue; }
        expr(R[part], "rotation", _RIG_PRE + "\nvalue + (" + T[part].join(" + ") + ");");
    }
    expr(R.root, "position", _RIG_PRE + "\nvar o = value.slice(0); o[0] += " + (T.rx ? T.rx.join(" + ") : "0") + "; o[1] += " + (T.ry ? T.ry.join(" + ") : "0") + "; o;");
    if (dirs.length) {
        dirs.sort(function (p, q) { return p[0] - q[0]; });
        var s = "var d = " + dirs[0][1] + ";";
        for (i = 1; i < dirs.length; i++) s += " if (time >= " + _n(dirs[i][0]) + ") d = " + dirs[i][1] + ";";
        expr(R.root, "scale", s + " var o = value.slice(0); o[0] = d * Math.abs(value[0]); o;");
    }
    return R;
}
// walk(R, t0, t1, {dir:1 (right)|-1, inPlace (for a scrolling background), period:1.0 (s per 2 steps), swing:22 (hip deg), speed (px/s)})
// The travel speed is worked out from the stride so the feet don't slide.
function walk(R, t0, t1, opts) {
    opts = opts || {};
    var run = opts.style === "run";
    var A = { type: "walk", a: t0, b: t1, ramp: opts.ramp || 0.3, dir: opts.dir || 1, inPlace: !!opts.inPlace,
        period: opts.period || (run ? 0.62 : 1.0), swing: opts.swing || (run ? 40 : 22), knee: run ? 95 : 45, kneeBase: run ? 20 : 4,
        arm: run ? 45 : 22, elbow: run ? 80 : 15, lean: run ? 12 : 3, bob: run ? -R.u * 0.3 : R.u * 0.12 };
    A.speed = opts.speed || (16 * R.u * Math.sin(A.swing * Math.PI / 180) / A.period);
    R.acts.push(A);
    return _rigApply(R);
}
function run(R, t0, t1, opts) { return walk(R, t0, t1, _merge(opts || {}, { style: "run" })); }
function idle(R, t0, t1) { R.acts.push({ type: "idle", a: t0, b: t1, ramp: 0.4 }); return _rigApply(R); }
function wave(R, t0, t1) { R.acts.push({ type: "wave", a: t0, b: t1, ramp: 0.25 }); return _rigApply(R); }
// jump(R, t, {height:2.5*u px, air:0.55 (s), dist:0 (px forward)}): crouch (anticipation) > launch > airborne tuck > land squash
function jump(R, t, opts) {
    opts = opts || {};
    var cr = opts.crouch || 0.2, ai = opts.air || 0.55, ld = opts.land || 0.22;
    R.acts.push({ type: "jump", a: t, b: t + cr + ai + ld, ramp: 0.1, crouch: cr, air: ai, land: ld,
        height: opts.height || R.u * 2.5, dist: opts.dist || 0 });
    return _rigApply(R);
}

// ----- shape morphing & liquid -----
// resample a closed polygon (corners, clockwise) to exactly n points, keeping every corner
function _polyResample(cs, n) {
    var m = cs.length, L = [], tot = 0, i, j;
    if (n < m) throw new Error("shapePath: n must be at least " + m);
    for (i = 0; i < m; i++) { var a = cs[i], b = cs[(i + 1) % m], dx = b[0] - a[0], dy = b[1] - a[1]; L.push(Math.sqrt(dx * dx + dy * dy)); tot += L[i]; }
    var cnt = [], used = 0, rem = [];
    for (i = 0; i < m; i++) { var x = L[i] / tot * n, f = Math.max(1, Math.floor(x)); cnt.push(f); used += f; rem.push(x - Math.floor(x)); }
    while (used < n) { var bi = 0; for (i = 1; i < m; i++) if (rem[i] > rem[bi]) bi = i; cnt[bi]++; rem[bi] -= 1; used++; }
    while (used > n) { var si = -1; for (i = 0; i < m; i++) if (cnt[i] > 1 && (si < 0 || rem[i] < rem[si])) si = i; cnt[si]--; rem[si] += 1; used--; }
    var pts = [], sharp = [];
    for (i = 0; i < m; i++) {
        var p = cs[i], q = cs[(i + 1) % m];
        for (j = 0; j < cnt[i]; j++) { pts.push([p[0] + (q[0] - p[0]) * j / cnt[i], p[1] + (q[1] - p[1]) * j / cnt[i]]); sharp.push(true); }
    }
    return { pts: pts, smooth: sharp, sharpAll: true };
}
function _toShape(pts, smooth, sx, sy) {
    var n = pts.length, v = [], ins = [], outs = [], i;
    for (i = 0; i < n; i++) v.push([pts[i][0] * sx, pts[i][1] * sy]);
    for (i = 0; i < n; i++) {
        var a = v[(i + n - 1) % n], b = v[(i + 1) % n], t = [0, 0];
        if (smooth[i]) t = [(b[0] - a[0]) / 6, (b[1] - a[1]) / 6];
        outs.push(t); ins.push([-t[0], -t[1]]);
    }
    var s = new Shape(); s.vertices = v; s.inTangents = ins; s.outTangents = outs; s.closed = true;
    return s;
}
// shapePath(type, {size:300 or [w,h], n:32 (points; keep it the same for shapes you morph between), points:5, inner:0.45, seed, wobble})
// types: circle, square, triangle, diamond, hexagon, star, heart, drop, blob. Every shape starts at the top and runs clockwise,
// so morphs between them don't twist.
function shapePath(type, opts) {
    opts = opts || {};
    var n = opts.n || 32, sz = opts.size || 300, sx = (sz instanceof Array) ? sz[0] / 2 : sz / 2, sy = (sz instanceof Array) ? sz[1] / 2 : sz / 2;
    var pts = [], sm = [], i, th, cs = [];
    if (type === "circle" || type === "blob") {
        var rnd = _rnd(opts.seed || 5), wob = (type === "blob") ? (opts.wobble || 0.18) : 0, ph1 = rnd() * 6.28, ph2 = rnd() * 6.28, ph3 = rnd() * 6.28;
        for (i = 0; i < n; i++) {
            th = -Math.PI / 2 + 2 * Math.PI * i / n;
            var rr = 1 + wob * (0.55 * Math.sin(2 * th + ph1) + 0.3 * Math.sin(3 * th + ph2) + 0.15 * Math.sin(5 * th + ph3));
            pts.push([rr * Math.cos(th), rr * Math.sin(th)]); sm.push(true);
        }
        return _toShape(pts, sm, sx, sy);
    }
    if (type === "heart") {
        if (n % 2) n++;
        var raw = [], minY = 1e9, maxY = -1e9;
        for (i = 0; i < n; i++) {
            th = 2 * Math.PI * i / n;
            var hx = 16 * Math.pow(Math.sin(th), 3), hy = -(13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th));
            raw.push([hx, hy]); if (hy < minY) minY = hy; if (hy > maxY) maxY = hy;
        }
        var cy = (minY + maxY) / 2, hh = (maxY - minY) / 2;
        for (i = 0; i < n; i++) { pts.push([raw[i][0] / 16, (raw[i][1] - cy) / hh]); sm.push(i !== 0 && i !== n / 2); }
        return _toShape(pts, sm, sx, sy);
    }
    if (type === "drop") {
        for (i = 0; i < n; i++) {
            th = 2 * Math.PI * i / n;
            pts.push([1.25 * Math.sin(th) * Math.sin(th / 2), -Math.cos(th)]); sm.push(i !== 0);
        }
        return _toShape(pts, sm, sx, sy);
    }
    if (type === "square") cs = [[0, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]];
    else if (type === "diamond") cs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    else if (type === "triangle") cs = [[0, -1], [0.866, 0.5], [-0.866, 0.5]];
    else if (type === "hexagon") { for (i = 0; i < 6; i++) { th = -Math.PI / 2 + i * Math.PI / 3; cs.push([Math.cos(th), Math.sin(th)]); } }
    else if (type === "star") {
        var k = opts.points || 5, inn = opts.inner || 0.45;
        for (i = 0; i < 2 * k; i++) { th = -Math.PI / 2 + i * Math.PI / k; var rs = (i % 2) ? inn : 1; cs.push([rs * Math.cos(th), rs * Math.sin(th)]); }
    } else throw new Error('shapePath: unknown type "' + type + '" (circle, square, triangle, diamond, hexagon, star, heart, drop, blob)');
    var rs2 = _polyResample(cs, n);
    var flat = []; for (i = 0; i < rs2.pts.length; i++) flat.push(false);
    return _toShape(rs2.pts, flat, sx, sy);
}
function _asShape(s, n, size) { return (typeof s === "string") ? shapePath(s, { n: n, size: size }) : s; }
function _pathProp(l) {
    return l.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").property("ADBE Vector Shape - Group").property("ADBE Vector Shape");
}
function _fillProp(l) {
    return l.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").property("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color");
}
// One shape layer whose outline morphs through shapes at times. shapes: type names or Shape objects (same point count).
// opts {size:300, n:32, pos, colors:[...] (one per shape, morphs too), stroke, strokeWidth, ease:"smooth", hold:0 (s each shape rests), name}
function addMorph(c, shapes, times, opts) {
    c = comp(c); opts = opts || {};
    var n = opts.n || 32, size = opts.size || 300, i;
    var l = c.layers.addShape();
    l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
    l.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group");
    var first = _asShape(shapes[0], n, size);
    _pathProp(l).setValue(first);
    if (opts.stroke) {
        var st = l.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
        st.property("ADBE Vector Stroke Color").setValue(col(opts.stroke));
        st.property("ADBE Vector Stroke Width").setValue(opts.strokeWidth || 8);
    }
    if (opts.fill !== null) {
        l.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
        _fillProp(l).setValue(col((opts.colors && opts.colors[0]) || opts.fill || "#FF4D5A"));
    }
    tprop(l, "position").setValue(opts.pos || [c.width / 2, c.height / 2]);
    l.name = opts.name || "Morph";
    var pairs = [], cp = [];
    for (i = 0; i < shapes.length; i++) {
        var sh = _asShape(shapes[i], n, size);
        if (sh.vertices.length !== first.vertices.length) throw new Error("addMorph: shape " + (i + 1) + " has " + sh.vertices.length + " points, the first has " + first.vertices.length + " (use the same n)");
        pairs.push([times[i], sh]);
        if (opts.hold && i < shapes.length - 1) pairs.push([times[i] + opts.hold, sh]);
        if (opts.colors && opts.fill !== null) { cp.push([times[i], col(opts.colors[i % opts.colors.length])]); if (opts.hold && i < shapes.length - 1) cp.push([times[i] + opts.hold, col(opts.colors[i % opts.colors.length])]); }
    }
    if (pairs.length > 1) key(l, _pathProp(l), pairs, { ease: opts.ease || "smooth" });
    if (cp.length > 1) key(l, _fillProp(l), cp, { ease: opts.ease || "smooth" });
    return l;
}
// add one more morph to an addMorph layer: from whatever it is at t to `shape` at t+dur
function morphTo(l, t, shape, opts) {
    opts = opts || {};
    var p = _pathProp(l), cur = p.valueAtTime(t, false), d = opts.dur || 0.6;
    var sh = _asShape(shape, cur.vertices.length, opts.size || 300);
    key(l, p, [[t, cur], [t + d, sh]], { ease: opts.ease || "smooth" });
    if (opts.color) key(l, _fillProp(l), [[t, _fillProp(l).valueAtTime(t, false)], [t + d, col(opts.color)]], { ease: opts.ease || "smooth" });
    return l;
}
// Living, wobbling liquid blob (path expression, loops forever). opts {size:300, color, wobble:0.12, speed:1, n:12, pos, seed, name}
function liquidBlob(c, opts) {
    c = comp(c); opts = opts || {};
    var l = addMorph(c, ["circle"], [0], { n: opts.n || 12, size: opts.size || 300, colors: [opts.color || "#4D8BFF"], pos: opts.pos, name: opts.name || "Liquid Blob" });
    var rnd = _rnd(opts.seed || 11), R = (opts.size || 300) / 2, A = opts.wobble || 0.12, S = opts.speed || 1;
    expr(l, _pathProp(l), [
        "var N = " + (opts.n || 12) + ", R = " + _n(R) + ", A = " + _n(A) + ", S = " + _n(S) + ", P = [], I = [], O = [], i;",
        "for (i = 0; i < N; i++) { var th = 2*Math.PI*i/N - Math.PI/2;",
        "  var rr = R*(1 + A*(0.55*Math.sin(2*th + time*1.3*S + " + _n(rnd() * 6) + ") + 0.3*Math.sin(3*th - time*1.7*S + " + _n(rnd() * 6) + ") + 0.15*Math.sin(5*th + time*2.3*S + " + _n(rnd() * 6) + ")));",
        "  P.push([rr*Math.cos(th), rr*Math.sin(th)]); }",
        "for (i = 0; i < N; i++) { var a = P[(i+N-1)%N], b = P[(i+1)%N], t = [(b[0]-a[0])/6, (b[1]-a[1])/6]; O.push(t); I.push([-t[0], -t[1]]); }",
        "createPath(P, I, O, true);"
    ].join("\n"));
    return l;
}
// Gooey/metaball look: shapes that touch melt together like liquid. Precomposes the layers, then blur + a hard alpha threshold.
// opts {blur:25 (bigger = more merging), name}. Returns the precomp layer.
function gooey(c, layers, opts) {
    c = comp(c); opts = opts || {};
    var pl = _precompLayer(c, layers, opts.name || "Gooey");
    addEffect(pl, "ADBE Gaussian Blur 2");
    var ep = pl.property("ADBE Effect Parade");
    ep.property(ep.numProperties).name = "Claude Goo Blur";
    pl.property("ADBE Effect Parade").property("Claude Goo Blur").property("ADBE Gaussian Blur 2-0001").setValue(opts.blur || 25);
    addEffect(pl, "ADBE Pro Levels2");
    ep = pl.property("ADBE Effect Parade");
    ep.property(ep.numProperties).name = "Claude Goo Levels";
    pl.property("ADBE Effect Parade").property("Claude Goo Levels").property("ADBE Pro Levels2-0032").setValue(0.42);   // Alpha Input Black
    pl.property("ADBE Effect Parade").property("Claude Goo Levels").property("ADBE Pro Levels2-0033").setValue(0.58);   // Alpha Input White
    return pl;
}
// Liquid splash: a drop hits at pos, droplets fly out and fall, all melting together (gooey). opts {color, drops:14, size:90, spread:1.4, speed:900, gravity:2200, name}
function liquidSplash(c, pos, t, opts) {
    c = comp(c); opts = opts || {};
    var colr = opts.color || "#3AA0FF", n = opts.drops || 14, S = opts.size || 90, rnd = _rnd(opts.seed || 21), fr = c.frameDuration, out = [], i;
    var core = addShape(c, "ellipse", { size: [S * 2, S * 1.3], fill: colr, name: "Splash Core" });
    tprop(core, "position").setValue(pos);
    key(core, "scale", [[t, [20, 20]], [t + 4 * fr, [130, 70]], [t + 14 * fr, [60, 30]], [t + 24 * fr, [0, 0]]], { ease: "easy" });
    out.push(core);
    for (i = 0; i < n; i++) {
        var d = S * (0.25 + rnd() * 0.35), p = addShape(c, "ellipse", { size: [d, d], fill: colr, name: "Drop " + (i + 1) });
        tprop(p, "position").setValue(pos);
        var ang = -Math.PI / 2 + (rnd() - 0.5) * 2 * (opts.spread || 1.4), sp = (opts.speed || 900) * (0.45 + rnd() * 0.7);
        var T = "var t = Math.max(0, time - " + _n(t) + ");\n";
        expr(p, "position", T + "var o = value.slice(0); o[0] += " + _n(Math.cos(ang) * sp) + " * t; o[1] += " + _n(Math.sin(ang) * sp) + " * t + 0.5 * " + (opts.gravity || 2200) + " * t * t; o;");
        expr(p, "scale", T + "var k = (t <= 0) ? 0 : Math.max(0, 1 - t / " + _n(0.7 + rnd() * 0.5) + "); [value[0] * k, value[1] * k];");
        out.push(p);
    }
    for (i = 0; i < out.length; i++) trim(out[i], t, Math.min(c.duration, t + 1.4));
    var g = gooey(c, out, { blur: opts.blur || 14, name: opts.name || "Liquid Splash" });
    return g;
}

// ----- cartoon FX -----
// Squash & stretch from the layer's own speed (stretches along the direction it moves, squashes across; keeps volume).
// opts {amount:0.25 (stretch per 1000 px/s), max:0.6}
function squashStretch(l, opts) {
    opts = opts || {};
    return expr(l, "scale", [
        "var v = transform.position.velocity, sp = Math.sqrt(v[0]*v[0] + v[1]*v[1]);",
        "if (sp < 1) { value; } else {",
        "  var a = Math.min(" + _n(opts.max || 0.6) + ", " + _n(opts.amount || 0.25) + " * sp / 1000), e = 2 * v[0]*v[0] / (sp*sp) - 1, k = Math.pow(1 + a, e);",
        "  var o = value.slice(0); o[0] *= k; o[1] /= k; o; }"
    ].join("\n"));
}
// Smear: motion-direction blur that grows with speed (cartoon smear frames) + squash & stretch. opts {amount:0.06, max:150, stretch:true}
function smear(l, opts) {
    opts = opts || {};
    addEffect(l, "ADBE Motion Blur");
    var ep = l.property("ADBE Effect Parade");
    ep.property(ep.numProperties).name = "Claude Smear";
    var fx = function () { return l.property("ADBE Effect Parade").property("Claude Smear"); };
    expr(l, fx().property("ADBE Motion Blur-0001"), "var v = transform.position.velocity; Math.atan2(v[0], -v[1]) * 180 / Math.PI;");
    expr(l, fx().property("ADBE Motion Blur-0002"), "var v = transform.position.velocity; Math.min(" + _n(opts.max || 150) + ", " + _n(opts.amount || 0.06) + " * Math.sqrt(v[0]*v[0] + v[1]*v[1]));");
    if (opts.stretch !== false) squashStretch(l, opts);
    return l;
}
// Cartoon move with anticipation, overshoot and settle, plus squash & stretch: toonMove(l, t, [x,y], {dur:0.6, back:0.12, over:0.08})
function toonMove(l, t, to, opts) {
    opts = opts || {};
    var d = opts.dur || 0.6, p0 = tprop(l, "position").valueAtTime(t, false), dx = to[0] - p0[0], dy = to[1] - p0[1];
    var bk = opts.back || 0.12, ov = opts.over || 0.08;
    function at(k) { var q = p0.slice(0); q[0] = p0[0] + dx * k; q[1] = p0[1] + dy * k; return q; }
    key(l, "position", [[t, at(0)], [t + d * 0.3, at(-bk)], [t + d * 0.62, at(1 + ov)], [t + d * 0.82, at(1 - ov * 0.3)], [t + d, at(1)]], { ease: "easy" });
    if (opts.stretch !== false) squashStretch(l, { amount: opts.amount || 0.2 });
    return l;
}
// Anime speed lines. style "radial" (focus lines rushing at a point) | "horizontal" (streaks flying past).
// opts {style, color:"#FFFFFF", count, center:[x,y], inner:0.32 (clear radius, fraction of the frame width), t0, t1, fps:12, dir:"left"|"right", speed:2600, name}
function speedLines(c, opts) {
    c = comp(c); opts = opts || {};
    var W = c.width, H = c.height, rnd = _rnd(opts.seed || 9), colr = col(opts.color || "#FFFFFF"), i;
    var l = c.layers.addShape(); l.name = opts.name || "Speed Lines";
    tprop(l, "anchor").setValue([0, 0]);
    var horiz = (opts.style === "horizontal"), n = opts.count || (horiz ? 26 : 56);
    var root = function () { return l.property("ADBE Root Vectors Group"); };
    for (i = 0; i < n; i++) {
        root().addProperty("ADBE Vector Group");
        var gi = root().numProperties, G = function () { return root().property(gi); };
        G().property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group");
        var s = new Shape(), pts;
        if (horiz) {
            var len = W * (0.12 + rnd() * 0.3), th = 4 + rnd() * 8;
            pts = [[0, -th / 2], [len, 0], [0, th / 2]];
            var y = rnd() * H, x0 = rnd() * (W + len), sp = (opts.speed || 2600) * (0.6 + rnd() * 0.8), span = W + len;
            var sign = (opts.dir === "right") ? 1 : -1;
            G().property("ADBE Vector Transform Group").property("ADBE Vector Position").expression =
                "var x = (" + _n(x0) + " + " + sign + " * " + _n(sp) + " * time) % " + _n(span) + "; if (x < 0) x += " + _n(span) + "; [x - " + _n(len) + ", " + _n(y) + "];";
        } else {
            var R2 = Math.sqrt(W * W + H * H) * 0.75, r1 = W * (opts.inner || 0.32) * (0.8 + rnd() * 0.5), a = 2 * Math.PI * i / n + (rnd() - 0.5) * 0.08, wd = 0.004 + rnd() * 0.014;
            pts = [[Math.cos(a - wd) * R2, Math.sin(a - wd) * R2], [Math.cos(a) * r1, Math.sin(a) * r1], [Math.cos(a + wd) * R2, Math.sin(a + wd) * R2]];
        }
        s.vertices = pts; s.closed = true;
        G().property("ADBE Vectors Group").property(1).property("ADBE Vector Shape").setValue(s);
        G().property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(colr);
    }
    if (horiz) {
        tprop(l, "position").setValue([0, 0]);
    } else {
        tprop(l, "position").setValue(opts.center || [W / 2, H / 2]);
        var F = opts.fps || 12;
        expr(l, "rotation", "posterizeTime(" + F + "); seedRandom(3, false); value + random(-6, 6);");
        expr(l, "scale", "posterizeTime(" + F + "); seedRandom(4, false); var k = random(96, 106); [value[0] * k / 100, value[1] * k / 100];");
    }
    trim(l, opts.t0 || 0, (opts.t1 === undefined) ? c.duration : opts.t1);
    return l;
}
// Impact frames: 1-2 frames of inverted black/white (threshold) with focus lines, then back to normal. opts {frames:2, lines:true, shake: layer}
function impactFrame(c, t, opts) {
    c = comp(c); opts = opts || {};
    var fr = c.frameDuration, nf = opts.frames || 2, out = {};
    if (opts.lines !== false) out.lines = speedLines(c, { color: "#000000", t0: t, t1: t + nf * fr, name: "Impact Lines", inner: 0.22, center: opts.center });
    var a1 = addAdjustment(c, "Impact Invert");
    addEffect(a1, "ADBE Threshold2"); addEffect(a1, "ADBE Invert");
    trim(a1, t, t + fr);
    out.invert = a1;
    if (nf > 1) {
        var a2 = addAdjustment(c, "Impact Threshold");
        addEffect(a2, "ADBE Threshold2");
        trim(a2, t + fr, t + nf * fr);
        out.threshold = a2;
    }
    if (opts.shake) shake(opts.shake, t, { dur: 0.35, amp: 28 });
    return out;
}
// Hand-drawn line boil: the outline jitters a few times a second, like redrawn animation frames. opts {amount:3, size:12, fps:8}
function boil(l, opts) {
    opts = opts || {};
    addEffect(l, "ADBE Turbulent Displace");
    var ep = l.property("ADBE Effect Parade");
    ep.property(ep.numProperties).name = "Claude Boil";
    var fx = function () { return l.property("ADBE Effect Parade").property("Claude Boil"); };
    fx().property("ADBE Turbulent Displace-0002").setValue(opts.amount || 3);
    fx().property("ADBE Turbulent Displace-0003").setValue(opts.size || 12);
    expr(l, fx().property("ADBE Turbulent Displace-0006"), "posterizeTime(" + (opts.fps || 8) + "); seedRandom(index, false); random(0, 3600);");
    return l;
}
// Cartoon dust puff (landings, skids, quick exits): soft clouds burst out sideways and fade. opts {color:"#FFFFFF", count:6, size:70, spread:160, name}
function dustPuff(c, pos, t, opts) {
    c = comp(c); opts = opts || {};
    var n = opts.count || 7, S = opts.size || 90, sp = opts.spread || 170, rnd = _rnd(opts.seed || 13), out = [], i, fr = c.frameDuration;
    for (i = 0; i < n; i++) {
        var side = (i % 2) ? 1 : -1, d = S * (0.6 + rnd() * 0.6), p = addShape(c, "ellipse", { size: [d, d], fill: opts.color || "#D8CFC0", name: "Puff " + (i + 1) });
        var dx = side * sp * (0.4 + rnd() * 0.8), dy = -S * (0.1 + rnd() * 0.5), dur = 0.35 + rnd() * 0.25;
        tprop(p, "position").setValue(pos);
        key(p, "position", [[t, pos], [t + dur, [pos[0] + dx, pos[1] + dy]]], { ease: "snappy" });
        key(p, "scale", [[t, [0, 0]], [t + dur * 0.35, [100, 100]], [t + dur, [20, 20]]], { ease: "easy" });
        key(p, "opacity", [[t + dur * 0.5, 100], [t + dur, 0]], { ease: "linear" });
        trim(p, t, Math.min(c.duration, t + dur + fr));
        out.push(p);
    }
    return _precompLayer(c, out, opts.name || "Dust Puff");
}

// ---------- footage: keying, audio beats ----------
// Green/blue screen key: Keylight (screen colour picked by you or sampled), spill suppression, edge choke.
// opts {color:"#00B140" (screen colour), choke:1, softness:1, clipBlack:20, clipWhite:80}
function keyOut(l, opts) {
    opts = opts || {};
    var ep = l.property("ADBE Effect Parade");
    addEffect(l, "Keylight 906");
    var kl = ep.property(ep.numProperties);
    kl.name = "Claude Keylight";
    var sc = col(opts.color || "#00B140");
    _setFxByName(kl, ["Screen Colour", "Screen Color"], sc);
    // Keylight's parameters are one flat list ("Screen Matte" is only a heading): Clip Black = 906-0012, Clip White = 906-0013
    _setFxByName(kl, ["Keylight 906-0012", "Clip Black"], (opts.clipBlack === undefined) ? 20 : opts.clipBlack);
    _setFxByName(kl, ["Keylight 906-0013", "Clip White"], (opts.clipWhite === undefined) ? 80 : opts.clipWhite);
    addEffect(l, "ADBE Spill2");                                   // Advanced Spill Suppressor
    l.property("ADBE Effect Parade").property(l.property("ADBE Effect Parade").numProperties).name = "Claude Spill";
    if (opts.choke !== 0) {
        try {
            addEffect(l, "ADBE Matte Choker");
            var mc = l.property("ADBE Effect Parade").property(l.property("ADBE Effect Parade").numProperties);
            mc.name = "Claude Choke";
            _setFxByName(mc, ["Choke 1"], opts.choke || 1);
            _setFxByName(mc, ["Geometric Softness 1"], (opts.softness === undefined) ? 1 : opts.softness);
        } catch (e) {}
    }
    return l.property("ADBE Effect Parade").property("Claude Keylight");
}
function _fxChild(g, names) {
    for (var i = 0; i < names.length; i++) { var p = null; try { p = g.property(names[i]); } catch (e) {} if (p) return p; }
    return null;
}
function _setFxByName(g, names, v) {
    var p = _fxChild(g, names);
    if (!p) throw new Error("Effect parameter not found: " + names.join(" / ") + " on " + g.name);
    p.setValue(v);
    return p;
}

// Beat/hit times from an audio (or video-with-audio) layer: runs "Convert Audio to Keyframes", picks loudness peaks.
// opts {threshold:0.5 (0..1 of the loudest), minGap:0.2 (s), channel:"both"|"left"|"right", keepLayer:false, markers:false}
// Returns an array of seconds in comp time - feed it to kineticType(), stagger, marker() etc.
function audioBeats(l, opts) {
    opts = opts || {};
    var c = l.containingComp, i;
    for (i = 1; i <= c.numLayers; i++) c.layer(i).selected = false;
    l.selected = true;
    var before = c.numLayers;
    var id = app.findMenuCommandId("Convert Audio to Keyframes");
    if (!id) id = 4218;
    c.openInViewer();
    app.executeCommand(id);
    if (c.numLayers === before) throw new Error("audioBeats: Convert Audio to Keyframes made nothing (does " + l.name + " have audio?)");
    var amp = c.layer(1);                                           // AE adds "Audio Amplitude" on top
    var chan = { both: 3, left: 1, right: 2 }[opts.channel || "both"];
    var sl = amp.property("ADBE Effect Parade").property(chan).property(1);
    var n = sl.numKeys, maxV = 0, vals = [], times = [];
    for (i = 1; i <= n; i++) { vals.push(sl.keyValue(i)); times.push(sl.keyTime(i)); if (vals[i - 1] > maxV) maxV = vals[i - 1]; }
    var thr = maxV * ((opts.threshold === undefined) ? 0.5 : opts.threshold), gap = (opts.minGap === undefined) ? 0.2 : opts.minGap, beats = [], last = -1e9;
    for (i = 0; i < n; i++) {
        // a beat = the loudness crossing the threshold upwards (an onset), at least minGap after the last one
        var prev = (i > 0) ? vals[i - 1] : 0;
        if (vals[i] >= thr && prev < thr && times[i] - last >= gap) { beats.push(times[i]); last = times[i]; }
    }
    if (opts.markers) for (i = 0; i < beats.length; i++) marker(c, beats[i], "beat " + (i + 1));
    if (!opts.keepLayer) amp.remove();
    return beats;
}

// ---------- inspect / output ----------
function layerType(l) {
    if (l instanceof TextLayer) return "text";
    if (l instanceof ShapeLayer) return "shape";
    if (l instanceof CameraLayer) return "camera";
    if (l instanceof LightLayer) return "light";
    if (l.nullLayer) return "null";
    if (l.adjustmentLayer) return "adjustment";
    if (l.source instanceof CompItem) return "precomp";
    if (l.source && l.source.mainSource instanceof SolidSource) return "solid";
    return "footage";
}
function describe(c) {
    var out = { project: app.project.file ? app.project.file.fsName : null, aeVersion: app.version, comps: [] };
    for (var i = 1; i <= app.project.numItems; i++) {
        var it = app.project.item(i);
        if (!(it instanceof CompItem)) continue;
        if (c && it.name !== c) continue;
        var ci = { name: it.name, w: it.width, h: it.height, fps: it.frameRate, duration: it.duration, layers: [] };
        for (var j = 1; j <= it.numLayers; j++) {
            var l = it.layer(j), keys = [];
            var tg = l.property("ADBE Transform Group");
            for (var k = 1; k <= tg.numProperties; k++) if (tg.property(k).numKeys > 0) keys.push(tg.property(k).name + ":" + tg.property(k).numKeys);
            ci.layers.push({ index: j, name: l.name, inPoint: l.inPoint, outPoint: l.outPoint, startTime: l.startTime, type: layerType(l),
                parent: l.parent ? l.parent.name : null, enabled: l.enabled, keys: keys });
        }
        out.comps.push(ci);
    }
    return out;
}

// Render one frame to PNG so Claude can look at the result with the Read tool
function snapshot(c, t, pngPath, opts) {
    c = comp(c); opts = opts || {};
    var file = new File(pngPath);
    if (file.exists) file.remove();
    // The PNG keeps alpha, so the comp background colour would be lost (white text on nothing).
    // Put a temporary solid in the bg colour underneath, like the comp viewer shows. {alpha:true} skips it.
    var bg = null;
    if (!opts.alpha) {
        bg = c.layers.addSolid(c.bgColor, "__snapshotBG", c.width, c.height, c.pixelAspect, c.duration);
        bg.moveToEnd();
    }
    try {
        c.saveFrameToPng(t, file);
        // saveFrameToPng can return before the file is written: wait up to 15s
        for (var i = 0; i < 150 && !file.exists; i++) $.sleep(100);
        if (!file.exists) throw new Error("snapshot: PNG was not written: " + file.fsName);
        $.sleep(200);
    } finally {
        if (bg) { var src = bg.source; bg.remove(); try { src.remove(); } catch (e) {} }
    }
    return file.fsName;
}

function save(path) {
    if (path) app.project.save(new File(path)); else app.project.save();
    return app.project.file ? app.project.file.fsName : null;
}

// Delete what a render would overwrite (AE would otherwise block on an "already exists. Overwrite?" dialog).
// overwrite:false = throw instead. Image sequences: removes the old numbered frames of the same name.
function _clearOutput(outPath, overwrite, rq) {
    var f = new File(outPath), m = /^(.*)\[(#+)\](.*)$/.exec(f.name), old = [], i;
    if (m) {
        var all = f.parent.getFiles(), pre = m[1].toLowerCase(), suf = m[3].toLowerCase(), nd = m[2].length;
        for (i = 0; i < all.length; i++) {
            if (!(all[i] instanceof File)) continue;
            var nm = decodeURI(all[i].name).toLowerCase(), mid = nm.substring(pre.length, nm.length - suf.length);
            if (nm.length === pre.length + nd + suf.length && nm.indexOf(pre) === 0 && nm.substring(nm.length - suf.length) === suf && /^[0-9]+$/.test(mid)) old.push(all[i]);
        }
    } else if (f.exists) old.push(f);
    if (!old.length) return;
    if (overwrite === false) { if (rq) try { rq.remove(); } catch (e0) {} throw new Error("render: " + old[0].fsName + " already exists (overwrite:false)"); }
    for (i = 0; i < old.length; i++) if (!old[i].remove()) throw new Error("render: cannot overwrite " + old[i].fsName + " (open in another app?)");
}

// Run a command line through a temp .bat (no cmd.exe quote-stripping surprises, paths with spaces are fine). Returns its output.
function _shell(cmdLine) {
    var stamp = String(new Date().getTime()) + String(Math.floor(Math.random() * 1e6));
    var bat = new File(Folder.temp.fsName + "/claude_cmd_" + stamp + ".bat"), log = new File(Folder.temp.fsName + "/claude_cmd_" + stamp + ".log");
    bat.encoding = "UTF-8"; bat.lineFeed = "Windows";
    bat.open("w"); bat.writeln("@echo off"); bat.writeln("chcp 65001 >nul"); bat.writeln(cmdLine.replace(/%/g, "%%") + ' > "' + log.fsName + '" 2>&1'); bat.close();
    try { system.callSystem('"' + bat.fsName + '"'); }
    catch (e) {
        bat.remove();
        if (/permission/i.test(String(e)))
            throw new Error("AE blocks scripts from running other programs (needed for aerender / ffmpeg). Turn on Edit > Preferences > Scripting & Expressions > " +
                            "\"Allow Scripts to Write Files and Access Network\", or render with opts.engine:\"ae\". (" + String(e) + ")");
        throw e;
    }
    var out = "";
    if (log.exists) { log.encoding = "UTF-8"; log.open("r"); out = log.read(); log.close(); log.remove(); }
    bat.remove();
    return out;
}

// aerender.exe (AE's separate command-line renderer), or null
function _aerender() {
    if ($.global.__claudeAerender !== undefined) return $.global.__claudeAerender;
    var cand = [], hit = null;
    try { cand.push(Folder.appPackage.fsName + "/aerender.exe"); } catch (e) {}
    cand.push("C:/Program Files/Adobe/Adobe After Effects " + (2000 + parseInt(app.version, 10)) + "/Support Files/aerender.exe");
    for (var i = 0; i < cand.length && !hit; i++) { var f = new File(cand[i]); if (f.exists) hit = f.fsName; }
    $.global.__claudeAerender = hit;
    return hit;
}

// Pick an output-module template whose name contains `part` (case-insensitive), or null. The list is read once per session.
function _templates() {
    if ($.global.__claudeTemplates) return $.global.__claudeTemplates;
    var c = app.project.items.addComp("__tpl_probe", 16, 16, 1, 1, 25), rq = app.project.renderQueue.items.add(c), names = rq.outputModule(1).templates;
    rq.remove(); c.remove();
    $.global.__claudeTemplates = names;
    return names;
}
function _template(part) {
    var names = _templates();
    for (var i = 0; i < names.length; i++) if (names[i].toLowerCase().indexOf(part.toLowerCase()) >= 0) return names[i];
    return null;
}

// Render one comp to a file. template: an Output Module template name (default: an H.264 template, else High Quality).
// opts {start, end (s), overwrite (default true), engine}
//   engine "aerender" (default on Windows when aerender.exe exists): renders in AE's separate command-line renderer.
//     Some AE installs break after the first in-app render of a session ("Error Code 3", then every later render and
//     snapshot fails until AE restarts) - aerender sidesteps that and keeps the open AE responsive to scripts.
//     aerender reads the project FILE, so: an untitled project is saved to a temp .aep first, a project with unsaved
//     changes is saved in place (the result's note says which). A saved project with no changes is not touched.
//   engine "ae": AE's own Render Queue in this session (other queued items are paused and restored).
// Returns {file, template, bytes, engine, note?} (+ firstFrame, frames for image sequences).
function render(c, outPath, template, opts) {
    c = comp(c); opts = opts || {};
    var wasDirty = (opts._wasDirty !== undefined) ? opts._wasDirty : app.project.dirty;
    var names = _templates(), ok = null, i;
    var wanted = template ? [template] : [];
    for (i = 0; i < names.length; i++) if (/H\.264/i.test(names[i])) wanted.push(names[i]);
    wanted.push("High Quality");
    for (i = 0; i < wanted.length && !ok; i++) for (var j = 0; j < names.length; j++) if (names[j] === wanted[i]) { ok = wanted[i]; break; }
    if (template && ok !== template) throw new Error("render: template not found: " + template + ". Available: " + names.join(" | "));
    var s = opts.start || 0, e = (opts.end === undefined) ? c.duration : opts.end;
    if (e <= s) throw new Error("render: end (" + e + ") must be after start (" + s + ")");
    var dir = new File(outPath).parent;
    if (!dir.exists && !dir.create()) throw new Error("render: cannot create the output folder " + dir.fsName);
    _clearOutput(outPath, opts.overwrite);                          // an existing file makes AE stop on a modal "Overwrite?" dialog
    var engine = opts.engine || (_aerender() ? "aerender" : "ae");
    var res = (engine === "aerender") ? _renderAerender(c, outPath, ok, s, e, wasDirty) : _renderInAE(c, outPath, ok, s, e, opts);
    res.engine = engine; res.template = ok;
    // check the output (image sequences: the first numbered frame)
    var seq = /\[(#+)\]/.exec(res.file), check = res.file;
    if (seq) {
        var n = String(Math.round(s * c.frameRate));
        while (n.length < seq[1].length) n = "0" + n;
        check = res.file.replace(seq[0], n);
    }
    var f = new File(check);
    if (!f.exists) throw new Error("render: finished but no " + (seq ? "first frame" : "file") + " at " + check + (res.log ? " | " + res.log : ""));
    delete res.log;
    res.bytes = f.length;
    if (seq) { res.firstFrame = f.fsName; res.frames = Math.round(e * c.frameRate) - Math.round(s * c.frameRate); }
    return res;
}

function _renderInAE(c, outPath, tpl, s, e, opts) {
    var q = app.project.renderQueue, i, paused = [];
    var rq = q.items.add(c);
    rq.timeSpanStart = s; rq.timeSpanDuration = e - s;
    var om = rq.outputModule(1);
    om.applyTemplate(tpl);
    om.file = new File(outPath);
    for (i = 1; i <= q.numItems; i++) {
        var it = q.item(i);
        if (it !== rq && it.status === RQItemStatus.QUEUED) { it.render = false; paused.push(it); }
    }
    try { q.render(); }
    finally { for (i = 0; i < paused.length; i++) { try { paused[i].render = true; } catch (e2) {} } }
    var real = om.file.fsName;                                      // AE may change the extension to match the format
    if (!opts.keepInQueue) { try { rq.remove(); } catch (e3) {} }
    return { file: real };
}

function _renderAerender(c, outPath, tpl, s, e, wasDirty) {
    var exe = _aerender();
    if (!exe) throw new Error("render: aerender.exe not found - use opts.engine:\"ae\"");
    // aerender picks a comp by name: it must be unique
    var same = 0;
    for (var i = 1; i <= app.project.numItems; i++) if (app.project.item(i) instanceof CompItem && app.project.item(i).name === c.name) same++;
    if (same !== 1) throw new Error("render: " + same + " comps are called \"" + c.name + "\" - rename one, or use opts.engine:\"ae\"");
    var note = null;
    if (!app.project.file) {
        var tmp = new File(Folder.temp.fsName + "/claude_render_" + new Date().getTime() + ".aep");
        app.project.save(tmp);
        note = "the untitled project was saved to " + tmp.fsName + " so aerender could read it";
    } else if (wasDirty || app.project.dirty) {
        if (wasDirty && !/^claude_render_/.test(app.project.file.name)) note = "saved your project (" + app.project.file.fsName + ") so aerender could read the latest changes";
        app.project.save();
    }
    var fps = c.frameRate, off = Math.round(c.displayStartTime * fps);
    var sf = Math.round(s * fps) + off, ef = Math.round(e * fps) - 1 + off;
    var cmd = '"' + exe + '" -project "' + app.project.file.fsName + '" -comp "' + c.name + '" -RStemplate "Best Settings" -OMtemplate "' + tpl +
              '" -output "' + new File(outPath).fsName + '" -s ' + sf + ' -e ' + ef + ' -close DO_NOT_SAVE_CHANGES';
    var log = _shell(cmd);
    var r = { file: _realOutput(outPath, log), log: String(log).replace(/\s+/g, " ").slice(-400) };
    if (note) r.note = note;
    if (/aerender ERROR|ERROR:/i.test(log) && !new File(r.file).exists) throw new Error("render (aerender): " + r.log);
    return r;
}
// AE may change the extension to fit the format (e.g. .mp4 -> .mov): find the file it actually wrote
function _realOutput(outPath, log) {
    var f = new File(outPath);
    if (f.exists || /\[#+\]/.test(f.name)) return f.fsName;
    var base = f.name.replace(/\.[^.]*$/, ""), all = f.parent.getFiles(), newest = null;
    for (var i = 0; i < all.length; i++) {
        if (!(all[i] instanceof File)) continue;
        if (decodeURI(all[i].name).replace(/\.[^.]*$/, "") === base && (!newest || all[i].modified > newest.modified)) newest = all[i];
    }
    return newest ? newest.fsName : f.fsName;
}

// ffmpeg (for GIF / MP4 conversion), found on PATH or in the usual Windows install folders. opts.ffmpeg = full path override.
function _ffmpeg(opts) {
    if (opts && opts.ffmpeg) return opts.ffmpeg;
    if ($.global.__claudeFF !== undefined) return $.global.__claudeFF;
    var cand = [], env = function (n) { var v = $.getenv(n); return v ? String(v).replace(/\\/g, "/") : null; }, i, j;
    var lad = env("LOCALAPPDATA"), pf = env("ProgramFiles"), up = env("USERPROFILE"), choco = env("ChocolateyInstall");
    if (lad) {
        cand.push(lad + "/Microsoft/WinGet/Links/ffmpeg.exe");
        var pk = new Folder(lad + "/Microsoft/WinGet/Packages"), pks = pk.exists ? pk.getFiles() : [];
        for (i = 0; i < pks.length; i++) {
            if (!(pks[i] instanceof Folder) || !/ffmpeg/i.test(pks[i].name)) continue;
            var sub = pks[i].getFiles();
            for (j = 0; j < sub.length; j++) if (sub[j] instanceof Folder) cand.push(sub[j].fsName + "/bin/ffmpeg.exe");
            cand.push(pks[i].fsName + "/bin/ffmpeg.exe");
        }
    }
    if (pf) cand.push(pf + "/ffmpeg/bin/ffmpeg.exe");
    if (choco) cand.push(choco + "/bin/ffmpeg.exe");
    if (up) cand.push(up + "/scoop/shims/ffmpeg.exe");
    cand.push("C:/ffmpeg/bin/ffmpeg.exe");
    var hit = null;
    for (i = 0; i < cand.length && !hit; i++) if (new File(cand[i]).exists) hit = new File(cand[i]).fsName;
    if (!hit) {                                                     // last resort: on PATH
        var out = "";
        try { out = system.callSystem("ffmpeg -version"); } catch (e) {}
        if (out && out.indexOf("ffmpeg version") >= 0) hit = "ffmpeg";
    }
    $.global.__claudeFF = hit;
    return hit;
}

// One-call export by file extension:
//   .mp4  H.264 (opts.quality "low"|"medium"|"high" = 5/15/40 Mbps, default "high")
//   .mov  High Quality (opts.alpha:true = with alpha, for overlays/lower thirds)
//   .gif  renders a temp MP4, then ffmpeg palette GIF (opts.fps:15, opts.width:960) - needs ffmpeg (found automatically, or opts.ffmpeg)
//   .tif  TIFF image sequence with alpha: put [#####] in the name, e.g. "C:/out/shot_[#####].tif"
// opts also take start/end (seconds), overwrite, engine (see render). Returns {file, template, bytes, engine, note?}.
function exportVideo(c, outPath, opts) {
    c = comp(c); opts = _merge({}, opts || {});
    if (opts._wasDirty === undefined) opts._wasDirty = app.project.dirty;
    var ext = String(outPath).toLowerCase().replace(/^.*\./, ""), tpl = null;
    if (ext === "mp4") {
        var mb = { low: "5 Mbps", medium: "15 Mbps", high: "40 Mbps" }[opts.quality || "high"];
        tpl = _template(mb) || _template("H.264");
        if (!tpl) throw new Error("exportVideo: no H.264 template in this AE. Use .mov, or queueInAME()");
        return render(c, outPath, tpl, opts);
    }
    if (ext === "mov") {
        tpl = opts.alpha ? _template("High Quality with Alpha") : _template("High Quality");
        return render(c, outPath, tpl, opts);
    }
    if (ext === "tif" || ext === "tiff") {
        if (String(outPath).indexOf("[#") < 0) throw new Error('exportVideo: image sequences need [#####] in the file name, e.g. "shot_[#####].tif"');
        return render(c, outPath, _template("TIFF Sequence with Alpha"), opts);
    }
    if (ext === "gif") {
        var ff = _ffmpeg(opts);
        if (!ff) throw new Error("exportVideo: GIF needs ffmpeg (install it, e.g. winget install ffmpeg, or pass opts.ffmpeg = full path). Export .mp4 instead.");
        var tmp = String(outPath).replace(/\.gif$/i, "") + "__tmp.mp4";
        var r = render(c, tmp, _template("40 Mbps") || _template("H.264"), opts);
        var fps = opts.fps || 15, w = opts.width || 960, gif = new File(outPath);
        if (gif.exists) gif.remove();
        var vf = "fps=" + fps + ",scale=" + w + ":-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a";
        var log = _shell('"' + ff + '" -v error -y -i "' + r.file + '" -vf "' + vf + '" -loop 0 "' + new File(outPath).fsName + '"');
        new File(r.file).remove();
        gif = new File(outPath);
        if (!gif.exists) throw new Error("exportVideo: ffmpeg did not write the GIF: " + log);
        var g = { file: gif.fsName, template: "ffmpeg gif " + fps + "fps " + w + "px", bytes: gif.length, engine: r.engine };
        if (r.note) g.note = r.note;
        return g;
    }
    throw new Error("exportVideo: unsupported extension ." + ext + " (use mp4, mov, gif or tif)");
}

// Send to Adobe Media Encoder (doesn't block AE). If Media Encoder isn't installed, renders with render() instead.
function queueInAME(c, outPath) {
    c = comp(c);
    var hasAME = true;
    try { hasAME = !!BridgeTalk.getSpecifier("ame"); } catch (e) {}
    if (!hasAME) { var r = render(c, outPath); r.note = "Media Encoder is not installed: rendered with " + r.engine + " instead" + (r.note ? "; " + r.note : ""); return r; }
    var rq = app.project.renderQueue.items.add(c);
    rq.outputModule(1).file = new File(outPath);
    app.project.renderQueue.queueInAME(true);
    return { file: outPath, note: "queued in Media Encoder (it renders in the background)" };
}
