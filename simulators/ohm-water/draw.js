// All diagrams share one physical solution. SVG geometry is rebuilt only on input.
(function () {
  "use strict";
  const ns = "http://www.w3.org/2000/svg";
  const ice = "#92efff", white = "#f4fbff", honey = "#ffda80", edge = "#102438";
  function element(parent, kind, attrs = {}, text) {
    const el = document.createElementNS(ns, kind);
    for (const [key, val] of Object.entries(attrs)) el.setAttribute(key, val);
    if (text !== undefined) el.textContent = text;
    parent.append(el);
    return el;
  }
  const group = (p, x = 0, y = 0, extra = {}) => element(p, "g", { transform: "translate(" + x + " " + y + ")", ...extra });
  const color = (name) => "url(#ow-" + name + ")";
  const disc = (p, x, y, r, fill, stroke = "none", sw = 1) =>
    element(p, "circle", { cx: x, cy: y, r, fill, stroke, "stroke-width": sw });
  const rect = (p, x, y, width, height, rx, fill, stroke = "none") =>
    element(p, "rect", { x, y, width, height, rx, fill, stroke });
  const line = (p, d, stroke, width, fill = "none", more) => element(p, "path",
    { d, stroke, fill, "stroke-width": width, "stroke-linecap": "round", "stroke-linejoin": "round", ...more });
  const label = (p, x, y, str, fill = white, size = 18, anchor = "middle") =>
    element(p, "text", { x, y, fill, "font-size": size, "text-anchor": anchor }, str);
  const n = (v) => String(+v.toFixed(3));
  const amp = (v) => n(v) + " A";
  const many = (count, center, pitch) => Array.from({ length: count }, (_, i) => center + (i - (count - 1) / 2) * pitch);
  const section = (a, b, y) => "M" + a + " " + y + "H" + b;
  const vertical = (x, a, b) => "M" + x + " " + a + "V" + b;
  const between = (a, b, step, count) => a + (b - a) * step / count;

  function paints(svg, definitions) {
    const defs = element(svg, "defs");
    for (const [name, stops] of Object.entries(definitions)) {
      const radial = name === "halo" || name === "glass" || name === "pump";
      const grad = element(defs, radial ? "radialGradient" : "linearGradient", { id: "ow-" + name });
      stops.forEach(([c, opacity = 1], i) => element(grad, "stop", {
        offset: i / (stops.length - 1), "stop-color": c, "stop-opacity": opacity,
      }));
    }
  }

  function arrow(p, x, y, angle, fill) {
    const a = group(p, x, y);
    line(a, "M-13 0 H10 M4 -6 L11 0 4 6", fill, 3, "none", { transform: "rotate(" + angle + ")" });
  }
  function rotor(p, x, y, radius, kind, turns, detail = false, branch = 0) {
    const holder = group(p, x, y, { class: detail ? kind + "-detail" : kind, "data-radius": radius });
    const base = element(holder, "g", { transform: "scale(" + radius / 40 + ")" });
    const pump = kind === "pump";
    disc(base, 0, 3, 41, "#071726", "#071726", 2);
    disc(base, 0, 0, 40, color(pump ? "steel" : "brass"), "#081c2b", 1.5);
    disc(base, 0, 0, 36, color("pump"), pump ? "#188cb5" : "#a7541c", 2);
    const spinner = group(base, 0, 0, { class: "rotor" });
    turns.push({ el: spinner, pump, branch });
    if (pump) {
      for (let i = 0; i < 6; i++) {
        line(spinner, "M-6 -3 Q-18 -17 -3 -29 Q10 -29 14 -23 Q-2 -22 5 -5 Z",
          "#13788a", 1, color("blade"), { transform: "rotate(" + i * 60 + ")" });
      }
      for (const v of [-1, 1]) {
        disc(base, 0, v * 38, 1.6, "#2f4658");
        disc(base, v * 38, 0, 1.6, "#2f4658");
      }
    } else {
      for (let i = 0; i < 10; i++) {
        const blade = element(spinner, "g", { transform: "rotate(" + i * 36 + ")" });
        line(blade, "M0 -8V-33", "#f6b059", 4);
        line(blade, "M-10 -35L5 -43L9 -38L-6 -30Z", "#834218", 1.5, color("brass"));
        line(blade, "M-9 -35L5 -42", "#fff0b0", 1.4);
      }
      disc(spinner, 0, 0, 28, "none", "#d37d2f", 3.6);
      disc(spinner, 0, 0, 27, "none", "#ffe4a0", 1.2);
      disc(spinner, 0, -27, 3.6, "#fffbe9", "#8d3f14", 1);
    }
    disc(base, 0, 0, 10, color(pump ? "steel" : "brass"), edge, 1.6);
    disc(base, 0, 0, 4.5, "#173048", "#4a677e", 1.5);
  }

  // On each manifold, flow changes by exactly one branch at each junction.
  // A series chain may follow a staircase (water) or one straight lead (circuit).
  function plumbing(s, top, low, left, right, middle, segment, junction) {
    const inlet = left[left.length - 1];
    left.forEach((x, i) => {
      const parallel = s.sources > 1;
      const a = parallel ? low : between(low, top, i, s.cells);
      const b = parallel ? top : between(low, top, i + 1, s.cells);
      segment(vertical(x, a, b), 1 / s.sources, "source");
      if (i === 0) return;
      const prev = left[i - 1];
      if (parallel) {
        segment(section(prev, x, top), i / s.cells, "branch", true);
        segment(section(x, prev, low), i / s.cells, "branch", true);
        junction(x, top);
        junction(x, low);
      } else if (x !== prev) segment(section(prev, x, a), 1, "step", true);
    });
    segment(section(inlet, middle, top), 1, "feed");
    segment(section(middle, right[0], top), 1, "outlet");
    segment(section(right[s.loads[0].count - 1], left[s.cells - s.lifts], low), 1, "return");

    const positions = [];
    let remaining = 1;
    s.loads.forEach(({ count, fraction }, branch) => {
      const start = positions.length, last = start + count - 1;
      for (let j = 0; j < count; j++) {
        const i = start + j, x = right[i];
        const a = between(top, low, j, count), b = between(top, low, j + 1, count);
        if (j && x !== right[i - 1]) segment(section(right[i - 1], x, a), fraction, "step");
        segment(vertical(x, a, b), fraction, "load");
        positions.push({ x, y: (a + b) / 2, branch });
      }
      remaining -= fraction;
      if (branch + 1 < s.branches) {
        const next = last + 1;
        segment(section(right[start], right[next], top), remaining, "branch");
        segment(section(right[next + s.loads[branch + 1].count - 1], right[last], low), remaining, "branch");
        junction(right[start], top);
        junction(right[last], low);
      }
    });
    return positions;
  }

  function branchText(s) {
    const read = (l) => n(l.lampVoltage) + " V、" + amp(l.lampCurrent) + "、" + n(l.lampPower) + " W";
    return s.mixed ? "AとBはそれぞれ" + read(s.loads[0]) + "。Cは" + read(s.loads[1]) :
      "1個あたり" + read(s.loads[0]);
  }

  function badge(p, x, y, i) {
    const c = i < 2 ? ice : honey;
    disc(p, x, y, 13, "#0e293e", c, 1.5);
    label(p, x, y + 6, "ABC"[i], c, 18);
  }

  function water(svg, s, flows, turns) {
    svg.replaceChildren();
    svg.setAttribute("aria-label", "ポンプ" + s.cells + "台で" + n(s.voltage) + " V分の水位差。水車" +
      s.lamps + "台。対応する豆電球は" + branchText(s) + "。");
    paints(svg, {
      steel: [["#5f899c"], ["#ebfbff"], ["#89b2c2"], ["#dbeaff"], ["#426378"]],
      brass: [["#ae541b"], ["#f29532"], ["#fff0a3"], ["#f5b449"], ["#90420b"]],
      blade: [["#0a9caa"], ["#a2fff1"], ["#4fdacc"]],
      pump: [["#173748"], ["#143953"], ["#081d2c"]],
    });
    const low = 288, top = low - 52 * s.voltage, mid = (top + low) / 2;
    const xs = many(s.cells, 181, 73);
    const end = s.mixed ? [472, 472, 631] : many(s.lamps, 545, s.lamps === 2 ? 134 : 95);
    const valve = 330;
    const guide = group(svg), banks = group(svg), tubes = group(svg), dots = group(svg), parts = group(svg);
    const dash = { "stroke-dasharray": "4 6" };
    const guideColor = "#88b8d2";
    for (const y of [low, top]) {
      line(guide, section(24, 666, y), "#638ca9", 1.2, "none", dash);
      line(guide, section(30, 62, y), guideColor, 2);
    }
    line(guide, vertical(46, top + 4, low - 4), guideColor, 2);
    for (const [y, d] of [[top, 1], [low, -1]]) {
      line(guide, "M39 " + (y + d * 12) + " L46 " + (y + d * 3) + " 53 " + (y + d * 12), ice, 2);
    }
    for (let i = 1; i < 9; i++) {
      line(guide, section(i % 2 ? 40 : 34, 46, low - i * 26), "#89aac3", 1.8);
    }
    rect(guide, 9, top - 40, 75, 29, 6, "#132e45");
    label(guide, 46, top - 18, n(s.voltage) + " V", ice, 21).id = "headValue";
    label(guide, 46, low + 29, "0 V", "#b1ccdc", 17);
    // Preserve the ruler (52 drawing units per volt) even for the smallest drops.
    // The enlarged views above the pipes use the same rotor phase as the originals.
    if (top >= 150) {
      const detail = group(parts, 0, 65, { class: "insets" });
      const insets = s.mixed ? [
        [142, "wheel", "水車 A・B", s.loads[0].lampCurrent, ice, 0],
        [444, "wheel", "水車 C", s.loads[1].lampCurrent, honey, 1],
      ] : [
        [140, "pump", "ポンプ", s.cellCurrent, "#92f6ea", 0],
        [440, "wheel", "水車", s.loads[0].lampCurrent, honey, 0],
      ];
      for (const [x, type, name, value, c, branch] of insets) {
        disc(detail, x, 0, 51, "#0b2235", "#476783", 1.5);
        rotor(detail, x, 0, 42, type, turns, true, branch);
        label(detail, x + 66, -8, name + "の拡大", c, 19, "start");
        label(detail, x + 66, 21, "1台 " + amp(value), white, 20, "start");
      }
    }
    const depth = (low - top) / s.drops;
    const pipe = Math.min(1, depth / 48);
    const span = (d, fraction, type, supply) => {
      // A closed valve holds up the supply side. The empty side is outlined.
      const filled = s.closed || type === "feed" || type === "source" || type === "return" ||
        supply;
      line(banks, d, "#061723", 29 * pipe);
      line(banks, d, "#638da5", 25 * pipe);
      line(tubes, d, filled ? "#0d5680" : "#142f45", 21 * pipe);
      if (!filled) return;
      line(tubes, d, "#0988c0", 17 * pipe);
      line(tubes, d, "#27b9e4", 11 * pipe);
      line(tubes, d, "#6ae4f6", 4.5 * pipe);
      if (s.closed) {
        const el = line(dots, d, "#f4ffff", Math.max(3, 6 * pipe), "none", {
          class: "flow " + type, "stroke-dasharray": "5 23", "data-rate": fraction,
        });
        flows.push({ el, fraction });
      }
    };
    const positions = plumbing(s, top, low, xs, end, valve, span, (x, y) => disc(banks, x, y, 16, color("steel")));
    const pos = (i, steps, up) => steps === 1 ? mid : between(up ? low : top, up ? top : low, i + .5, steps);
    // A pump lifts one cell's worth of head. The next pump starts at that level.
    xs.forEach((x, i) => {
      const y = pos(i, s.lifts, true);
      const r = Math.min(32, (low - top) / (s.lifts * 2) - 5);
      rotor(parts, x, y, r, "pump", turns);
      if (s.closed && i === xs.length - 1) arrow(parts, x + r + 15, y, -90, ice);
    });
    const r = Math.min(s.lamps === 3 ? 34 : 44, depth * .39);
    if (s.mixed) {
      label(parts, end[0], top - 19, amp(s.loads[0].lampCurrent), ice, 19);
      label(parts, end[2], top - 19, amp(s.loads[1].lampCurrent), honey, 19);
    }
    positions.forEach(({ x, y, branch }, i) => {
      const cx = x - r * .94;
      rotor(parts, cx, y, r, "wheel", turns, false, branch);
      if (s.mixed) badge(parts, cx - r - 20, y, i);
      if (s.closed) {
        // The descending stream strikes the right-hand blades (clockwise).
        line(parts, vertical(x + 5 * pipe, y - r * .62, y + r * .62), "#58dcff", 5 * pipe, "none", { opacity: .46 });
        if (i === end.length - 1 || (s.mixed && i === 0)) arrow(parts, x + 22, y, 90, ice);
      }
    });
    // The shut-off valve is paired with the electrical switch.
    const gate = group(parts, valve, top, { class: "valve" });
    rect(gate, -19, -14, 38, 28, 6, color("steel"), "#102a3d");
    rect(gate, -13, -9, 26, 18, 4, s.closed ? "#16c0d7" : "#733341");
    line(gate, s.closed ? "M-10 0H10" : "M0 -10V10", s.closed ? "#cefaff" : "#ffa59c", 5);
    label(parts, valve, top - 24, s.closed ? amp(s.current) : "閉じた弁", s.closed ? ice : "#ffb0a4", 20);
    if (s.closed) {
      arrow(parts, valve + 64, top - 30, 0, ice);
      arrow(parts, valve, low - 26, 180, ice);
    }
    label(parts, 175, 325, "ポンプ × " + s.cells, "#92f6ea", 19);
    label(parts, 543, 325, "水車 × " + s.lamps, honey, 19);
  }

  function cell(p, x, y, scale, symbols) {
    const g = element(p, "g", { class: "cell", transform: "translate(" + x + " " + y + ") scale(" + scale + ")" });
    if (symbols) {
      rect(g, -6, -8, 12, 16, 0, "#0f2a41");
      line(g, "M-25 -7H25", white, 2.6);
      line(g, "M-13 7H13", white, 7);
      label(g, -18, -16, "+", "#ffb78a", 22);
      label(g, -18, 29, "−", ice, 22);
      return;
    }
    rect(g, -9, -46, 18, 10, 2, color("nickel"));
    rect(g, -18, 36, 36, 6, 3, color("nickel"));
    rect(g, -21, -40, 42, 80, 5, color("cell"), "#345769");
    rect(g, -21, -40, 42, 25, 4, color("copper"));
    rect(g, -21, -20, 42, 6, 0, color("copper"));
    rect(g, -21, -15, 42, 3, 0, "#fae3ae");
    line(g, "M-6 -27H6M0 -33V-21M-6 28H6", white, 3);
    line(g, "M-15 -8V32", "#99f7ef", 2, "none", { opacity: .45 });
  }

  function bulb(p, x, y, scale, symbols, m) {
    const g = element(p, "g", { class: "bulb", "data-light": m.light,
      transform: "translate(" + x + " " + y + ") scale(" + scale + ")" });
    const glow = m.light;
    if (glow > 0) disc(g, 0, symbols ? 0 : -8, 46 + 52 * glow, color("halo")).setAttribute("opacity", glow);
    if (symbols) {
      disc(g, 0, 0, 25, "#0e293e", white, 3);
      disc(g, 0, 0, 23, "#ffc035").setAttribute("opacity", glow);
      line(g, "M-17 -17L17 17M-17 17L17 -17", white, 3.5);
      return;
    }
    const shape = "M-13 20C-13 7 -31 8 -31 -13A31 31 0 1 1 31 -13C31 8 13 7 13 20Z";
    line(g, shape, "#c6d6da", 1.8, color("glass"));
    line(g, shape, honey, 2.5, "#ffc025", { opacity: glow });
    line(g, "M-7 20L-12 -13M7 20L12 -13", "#60452c", 2.5);
    const filament = "M-12 -13l4 5 4 -7 4 7 4 -7 4 7 4 -5";
    if (glow > 0) {
      disc(g, 0, -11, 41, color("halo")).setAttribute("opacity", glow);
      line(g, filament, "#fffaa9", 8, "none", { opacity: glow * .63 });
    }
    line(g, filament, glow > 0 ? "#fffde0" : "#b5c4cb", 2.6);
    line(g, "M-22 -17Q-20 -29 -9 -33", white, 4, "none", { opacity: .7 });
    rect(g, -9, 36, 18, 7, 3, color("nickel"));
    rect(g, -14, 18, 28, 20, 6, color("nickel"), edge);
    for (const k of [19, 25, 31]) rect(g, -15, k, 30, 4, 2, color("nickel"), "#667889");
  }

  function electric(svg, s, motion, flows, symbols) {
    svg.replaceChildren();
    svg.setAttribute("aria-label", "電池" + s.cells + "個、豆電球" + s.lamps + "個。全体で" + amp(s.current) +
      "。" + branchText(s) + "。スイッチは" + (s.closed ? "入" : "切") + "。");
    paints(svg, {
      nickel: [["#5c7988"], ["#d0e0e5"], ["#91a9b2"], ["#ecf5f8"], ["#52687a"]],
      copper: [["#b25018"], ["#ffa349"], ["#ef842c"], ["#cd5d17"], ["#9b3906"]],
      cell: [["#0d5866"], ["#16a6a3"], ["#0c8989"], ["#106773"], ["#144357"]],
      glass: [["#203f53"], ["#29475f"], ["#456072"], ["#254356"]],
      halo: [["#fffbc0"], ["#ffdf78", .88], ["#ffbb31", .40], ["#ffb625", .13], ["#ffb625", 0]],
    });
    const top = 52, low = 288, mid = (top + low) / 2, sw = 237;
    const left = many(s.cells, s.sources === 3 ? 104 : 85, s.sources > 1 ? 67 : 0);
    const right = s.mixed ? [315, 315, 449] : many(s.lamps, s.branches === 3 ? 380 : 383, s.branches === 3 ? 83 : s.branches === 2 ? 123 : 0);
    const wires = group(svg), dots = group(svg), parts = group(svg);
    function segment(d, fraction, role) {
      if (role === "feed") d = section(left[left.length - 1], sw - 24, top);
      if (role === "outlet") d = section(sw + 24, right[0], top);
      line(wires, d, "#05131f", 9);
      line(wires, d, symbols ? white : "#a2bdcd", symbols ? 3 : 5.5);
      if (!s.closed) return;
      const el = line(dots, d, "#ffdf75", 6.5, "none", {
        class: "charge " + role, "stroke-dasharray": "2 26", "data-rate": fraction,
      });
      flows.push({ el, fraction });
    }
    const positions = plumbing(s, top, low, left, right, sw, segment, (x, y) => disc(parts, x, y, 5.5, white));
    const cy = (i, steps) => steps === 1 ? mid : between(top, low, i + .5, steps);
    const cellScale = s.lifts === 3 ? .70 : s.lifts === 2 || s.sources === 3 ? 1 : 1.27;
    const bulbScale = s.drops === 3 ? .73 : s.drops === 2 || s.branches === 3 ? 1.03 : 1.26;
    left.forEach((x, i) => cell(parts, x, cy(i, s.lifts), cellScale, symbols));
    positions.forEach(({ x, y, branch }, i) => {
      bulb(parts, x, y, bulbScale, symbols, motion.loads[branch]);
      if (s.mixed) badge(parts, x - 53, y, i);
    });
    if (s.closed) {
      segment(section(sw - 24, sw + 24, top), 1, "switch");
      arrow(parts, sw + 91, top - 28, 0, honey);
      arrow(parts, sw, low + 23, 180, honey);
      if (s.mixed) {
        arrow(parts, right[0], mid, 90, honey);
        arrow(parts, right[2], low - 34, 90, honey);
      } else if (s.drops === 1) right.forEach(x => arrow(parts, x, low - 34, 90, honey));
      else arrow(parts, right[0] + 52, mid, 90, honey);
      if (s.lifts === 1) left.forEach(x => arrow(parts, x, top + 34, -90, honey));
      else arrow(parts, left[0] - 52, mid, -90, honey);
    } else {
      line(parts, "M" + (sw - 24) + " " + top + "l44 -23", "#fb967b", 5);
    }
    for (const side of [-1, 1]) disc(parts, sw + side * 24, top, 6, "#263246", white, 2.4);
    label(parts, sw, s.closed ? 31 : 85, s.closed ? "電流 " + amp(s.current) : "切　" + n(s.switchVoltage) + " V",
      s.closed ? honey : "#ffb6a8", 20);
    label(parts, left[0] + (left[left.length - 1] - left[0]) / 2, 324, "電池 × " + s.cells, "#92f6ea", 19);
    label(parts, (right[0] + right[right.length - 1]) / 2, 324, "豆電球 × " + s.lamps, honey, 19);
  }

  function draw(s, symbols) {
    const motion = window.OhmWater.motion(s);
    const flows = [], turns = [];
    water(document.getElementById("water"), s, flows, turns);
    electric(document.getElementById("circuit"), s, motion, flows, symbols);
    return function paint(phase, dt) {
      // Retain phase when R, emf, or the connections change.
      phase.travel = (phase.travel + motion.mainSpeed * dt) % (28 * 6);
      phase.pump = (phase.pump + 360 * motion.pumpRps * dt) % 360;
      const first = phase.wheels[0];
      motion.loads.forEach((load, i) => {
        const previous = s.mixed ? phase.wheels[i] : first;
        phase.wheels[i] = (previous + 360 * load.wheelRps * dt) % 360;
      });
      for (const f of flows) f.el.setAttribute("stroke-dashoffset", -phase.travel * f.fraction);
      for (const r of turns) r.el.setAttribute("transform", "rotate(" + (r.pump ? phase.pump : phase.wheels[r.branch]) + ")");
    };
  }
  window.drawOhmWater = draw;
})();
