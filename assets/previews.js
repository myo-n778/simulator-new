// Scalable textbook figures. These small diagrams are drawn only as they approach
// the viewport. No simulator, WebGL context or animation starts in the catalog.
(() => {
  "use strict";
  const ink = "#26395b",
    blue = "#1658be",
    orange = "#ce5c18",
    red = "#dd3c42",
    soft = "#95a9c5",
    cyan = "#47b4e4",
    green = "#138976",
    pale = "#e1efff";
  const pi = Math.PI,
    turn = 2 * pi,
    { sin, cos, exp } = Math;
  function draw(canvas, id) {
    const g = canvas.getContext("2d");
    if (!g) return;
    canvas.width = 600;
    canvas.height = 300;
    g.scale(2, 2);
    g.lineJoin = g.lineCap = "round";
    function finish(color = ink, w = 1.7, fill, dash = []) {
      if (fill) {
        g.fillStyle = fill;
        g.fill();
      }
      if (w) {
        g.strokeStyle = color;
        g.lineWidth = w;
        g.setLineDash(dash);
        g.stroke();
        g.setLineDash([]);
      }
    }
    function path(pts, color, w, fill, dash) {
      g.beginPath();
      for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      finish(color, w, fill, dash);
    }
    const line = (x, y, X, Y, c, w, dash) => path([x, y, X, Y], c, w, null, dash);
    const dotted = (x, y, X, Y, color = soft) => line(x, y, X, Y, color, 1.45, [4, 4]);
    function box(x, y, w, h, fill = pale, c = ink, r = 2) {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      finish(c, c ? 1.45 : 0, fill);
    }
    function oval(x, y, rx, ry = rx, c = ink, w = 1.5, fill, dash, a = 0, b = turn) {
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, a, b);
      finish(c, w, fill, dash);
    }
    function ball(x, y, r, c = blue) {
      oval(x, y, r, r, c, 1.2, c);
    }
    function arrow(x, y, X, Y, c = blue, w = 2.2) {
      const a = Math.atan2(Y - y, X - x),
        s = Math.min(Math.hypot(X - x, Y - y) * 0.4, 5 + w * 1.7);
      line(x, y, X - 0.7 * s * cos(a), Y - 0.7 * s * sin(a), c, w);
      path(
        [X, Y, X - s * cos(a - 0.43), Y - s * sin(a - 0.43), X - s * cos(a + 0.43), Y - s * sin(a + 0.43)],
        c,
        0,
        c,
      );
    }
    function label(text, x, y, c = ink, size = 19) {
      g.fillStyle = c;
      g.font = "italic 600 " + size + "px Georgia, 'Times New Roman', serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, x, y);
    }
    function curve(fn, c = blue, w = 2.35, dashes, n = 140) {
      const pts = [];
      for (let i = 0; i <= n; i++) pts.push(...fn(i / n));
      path(pts, c, w, null, dashes);
    }
    function axes(x = 38, y = 123, xLabel = "x", yLabel = "y", right = 268) {
      arrow(x, y, right, y, ink, 1.5);
      arrow(x, y, x, 14, ink, 1.5);
      label(xLabel, right + 10, y + 2, ink, 16);
      label(yLabel, x - 13, 16, ink, 16);
    }
    function track(y = 112, x = 18, X = 282) {
      for (let i = x + 8; i < X; i += 7) line(i, y + 1, i - 7, y + 9, "#b2c6df", 1.15);
      line(x, y, X, y, ink, 2);
    }
    function cart(x, y, c, tag, car = false) {
      const fill = c + "2b";
      if (car) {
        g.beginPath();
        g.moveTo(x - 46, y - 9);
        g.lineTo(x - 45, y - 25);
        g.lineTo(x - 29, y - 31);
        g.quadraticCurveTo(x - 13, y - 56, x + 19, y - 34);
        g.lineTo(x + 29, y - 27);
        g.quadraticCurveTo(x + 51, y - 25, x + 47, y - 8);
        g.closePath();
        finish(ink, 1.5, fill);
        path([x - 24, y - 30, x - 12, y - 39, x - 5, y - 39, x - 5, y - 30, x - 24, y - 30], ink, 1.2, pale);
        path([x - 1, y - 30, x - 1, y - 39, x + 9, y - 38, x + 21, y - 29, x - 1, y - 30], ink, 1.2, pale);
        line(x - 1, y - 25, x - 1, y - 15, c, 1.1);
        line(x + 38, y - 20, x + 44, y - 20, "white", 3);
      } else {
        box(x - 39, y - 44, 78, 33, fill, c, 3);
        label(tag, x, y - 28);
      }
      for (const X of [x - 26, x + 26]) {
        ball(X, y - 8, 8, ink);
        oval(X, y - 8, 3, 3, ink, 1, "#ecf3ff");
      }
    }
    function spring(x, y, X, Y, count = 9) {
      const dx = X - x,
        dy = Y - y,
        d = Math.hypot(dx, dy);
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(dy, dx));
      const pts = [0, 0, 7, 0];
      for (let i = 0; i < count * 2; i++) pts.push(8 + ((d - 16) * (i + 0.5)) / (count * 2), i % 2 ? 8 : -8);
      pts.push(d - 7, 0, d, 0);
      path(pts, ink, 1.9);
      g.restore();
    }
    function nucleus(x, y, r = 15) {
      for (let i = 0; i < 8; i++)
        ball(x + 0.69 * r * cos((i * pi) / 4), y + 0.69 * r * sin((i * pi) / 4), 0.45 * r, i % 3 ? blue : orange);
      ball(x, y, 0.55 * r, orange);
    }
    const wave = (x, X, y, a, n, c = blue, f = () => 1) =>
      curve((t) => [x + t * (X - x), y - a * sin(turn * n * t) * f(t)], c);
    const palette = ["#e8493f", "#f4911a", "#eabd16", "#1bb77b", "#1189d9", "#3253e5", "#8d47db"];
    function fieldGrid(x = 50, X = 239) {
      for (let a = x; a <= X; a += 32)
        for (let b = 27; b <= 125; b += 31) {
          line(a - 3, b - 3, a + 3, b + 3, soft, 1.4);
          line(a + 3, b - 3, a - 3, b + 3, soft, 1.4);
        }
    }
    switch (id) {
      case "momentum":
      case "relative-velocity": {
        const car = id === "relative-velocity";
        if (car) {
          box(8, 111, 284, 23, "#e1e8f0", null);
          for (let i = 18; i < 270; i += 54) line(i, 122, i + 29, 122, "white", 3);
          line(9, 111, 291, 111, ink);
        } else track();
        cart(77, 111, blue, "m₁", car);
        cart(218, 111, car ? red : orange, "m₂", car);
        arrow(49, 44, 105, 44);
        arrow(197, 44, 238, 44, car ? red : orange);
        label("v₁", 77, 29);
        label("v₂", 217, 29);
        break;
      }
      case "restitution": {
        axes(38, 123, "x", "");
        let x = 54;
        curve((t) => [x + 33 * t, 23 + 100 * t * t], blue, 2, [4, 4]);
        ball(x, 23, 9);
        for (const [i, h] of [100, 50, 25, 12.5].entries()) {
          dotted(38, 123 - h, x, 123 - h);
          if (i < 3) label("h" + "₀₁₂₃"[i], 20, 124 - h, ink, 14);
          if (i > 0) ball(x, 123 - h, 5);
          const a = Math.sqrt(h) * 3.3;
          x += a;
          if (i < 3) {
            ball(x, 122, 3.6);
            const b = a / Math.SQRT2;
            curve((t) => [x + 2 * b * t, 123 - 2 * h * t * (1 - t)], blue, 2, [4, 4]);
            x += b;
          }
        }
        break;
      }
      case "uniform-circular-motion":
        oval(141, 79, 58, 58, "#788da9", 1.65, null, [4, 4]);
        line(141, 79, 187.4, 44.2);
        arrow(187, 44, 163, 12, red);
        label("v", 189, 16, red);
        label("r", 155, 51);
        label("O", 134, 96);
        ball(141, 79, 3, ink);
        ball(187.4, 44.2, 10);
        break;
      case "ellipse-string":
      case "kepler-orbit":
      case "planet-retrograde":
      case "gravitation": {
        const k = id === "kepler-orbit",
          p = id === "planet-retrograde";
        if (id === "gravitation") {
          dotted(76, 78, 227, 78);
          ball(76, 78, 37);
          ball(227, 78, 20, orange);
          arrow(113, 78, 147, 78);
          arrow(207, 78, 173, 78, orange);
          label("F", 130, 61);
          label("F", 190, 61);
          line(76, 125, 227, 125, soft);
          label("r", 151, 113);
          break;
        }
        oval(146, 77, 105, 56, soft, 1.9);
        if (p) {
          oval(146, 77, 55, 30, soft);
          ball(146, 77, 13, orange);
          ball(196, 89, 9);
          ball(246, 94, 7, red);
          dotted(196, 89, 281, 98);
          arrow(176, 48, 197, 55);
          break;
        }
        const a = 146 - Math.sqrt(105 ** 2 - 56 ** 2);
        const x = 146 + 105 * cos(-1.18),
          y = 77 + 56 * sin(-1.18);
        if (k) {
          path([a, 77, x, y, 251, 77, a, 77], orange, 1.5, "#ffcf8260");
          ball(a, 77, 14, orange);
          ball(x, y, 8);
          arrow(x + 9, y + 2, x + 52, y + 12);
        } else {
          path([a, 77, x, y, 292 - a, 77], blue, 2.2);
          ball(a, 77, 5, orange);
          ball(292 - a, 77, 5, orange);
          label("F₁", a, 96);
          label("F₂", 292 - a, 96);
          ball(x, y, 6);
        }
        break;
      }
      case "car-vertical-throw":
        track(126);
        cart(199, 125, blue, "", true);
        curve((t) => [51 + 148 * t, 80 - 224 * t * (1 - t)], orange, 2.1, [5, 4]);
        ball(125, 24, 8, orange);
        dotted(199, 26, 199, 81);
        arrow(193, 61, 247, 61);
        label("v", 222, 46);
        break;
      case "projectile":
        axes();
        track(124, 38, 255);
        curve((t) => [38 + 211 * t, 123 - 360 * t * (1 - t)], blue, 2.1, [5, 4]);
        arrow(38, 123, 73, 63, red);
        label("v₀", 60, 53, red);
        ball(144, 33, 6);
        oval(38, 123, 31, 31, ink, 1.2, null, [], -1.04, 0);
        label("θ", 76, 103);
        break;
      case "pendulum":
      case "conical-pendulum":
        track(16, 90, 203);
        dotted(146, 17, 146, 125);
        line(146, 17, 198, 110, ink, 2.3);
        if (id === "pendulum") {
          dotted(146, 17, 94, 110);
          oval(146, 17, 106.6, 106.6, blue, 1.6, null, [4, 4], 1.06, 2.08);
          g.globalAlpha = 0.32;
          ball(94, 110, 12);
          ball(146, 124, 12);
          g.globalAlpha = 1;
        } else {
          oval(146, 110, 52, 18, blue, 1.9, null, [4, 3]);
          arrow(156, 128, 132, 128);
        }
        oval(146, 17, 39, 39, ink, 1.3, null, [], 1.06, pi / 2);
        label("θ", 160, 70);
        ball(198, 110, 12);
        ball(146, 17, 3, ink);
        break;
      case "spring-vertical":
        track(15, 109, 181);
        spring(145, 16, 145, 98);
        label("k", 171, 50);
        box(122, 98, 46, 34, "#cce5ff", blue);
        label("m", 145, 115);
        break;
      case "double-spring":
        track(110, 31, 265);
        box(31, 46, 9, 64, "#bfd2e6");
        box(256, 46, 9, 64, "#bfd2e6");
        spring(40, 86, 123, 86, 8);
        spring(173, 86, 256, 86, 8);
        box(123, 65, 50, 44, pale, blue);
        label("m", 148, 87);
        label("k₁", 82, 57);
        label("k₂", 215, 57);
        arrow(147, 39, 191, 39);
        label("x", 205, 36);
        break;
      case "spring-horizontal":
      case "spring-oscillation":
        if (id === "spring-oscillation") {
          axes(39, 80, "t", "x");
          line(39, 80, 39, 134, ink, 1.5);
          for (const s of [-1, 1]) {
            dotted(39, 80 + s * 39, 256, 80 + s * 39);
            label(s < 0 ? "A" : "−A", 21, 80 + s * 39, ink, 15);
          }
          wave(39, 256, 80, 39, 2.5);
        } else {
          track();
          box(37, 42, 10, 69, "#bfd2e6");
          spring(47, 87, 160, 87);
          label("k", 95, 59);
          box(160, 65, 54, 46, "#9acbff", blue);
          label("m", 187, 88);
          arrow(188, 47, 244, 47);
          label("x", 213, 32);
        }
        break;
      case "force-and-motion":
      case "non-inertial-frame":
        track();
        box(96, 59, 74, 52, "#a7d6ff", blue, 4);
        label("m", 133, 85);
        arrow(171, 83, 251, 83, red, 3);
        label("F", 213, 66, red);
        arrow(117, 35, 177, 35);
        label("a", 146, 20, blue);
        if (id === "non-inertial-frame") {
          arrow(95, 83, 21, 83, orange);
          label("−ma", 54, 66, orange);
        }
        break;
      case "ladder":
      case "rod-tension":
        track(127, 60, 262);
        line(66, 18, 66, 126, ink, 4);
        if (id === "ladder") {
          for (let k = 0; k < 2; k++) line(67, 26 + k * 14, 199 - k * 17, 126, orange, 3);
          for (let i = 1; i < 9; i++) line(67 + i * 13.2, 26 + i * 10, 67 + i * 11.5, 40 + i * 8.6, orange, 2);
          arrow(69, 35, 119, 35);
          arrow(191, 124, 191, 75);
          arrow(132, 79, 132, 119, red);
        } else {
          line(66, 30, 236, 93);
          line(66, 93, 236, 93, orange, 6);
          ball(66, 93, 5, ink);
          arrow(234, 92, 164, 66);
          label("T", 203, 60);
          arrow(151, 94, 151, 132, red);
          label("mg", 123, 120);
        }
        break;
      case "inclined-block":
      case "banked-curve":
      case "rolling-motion":
      case "mechanical-energy":
        path([37, 55, 251, 119, 37, 119, 37, 55], ink, 1.7, pale);
        g.save();
        g.translate(125, 81.32);
        g.rotate(Math.atan2(64, 214));
        if (id === "rolling-motion") {
          ball(0, -26, 26);
          line(0, -26, 0, -51);
          ball(0, -26, 3, ink);
          arrow(29, -26, 95, -26);
        } else if (id === "banked-curve") cart(14, 0, blue, "", true);
        else {
          box(-23, -35, 46, 35, "#93caff", blue);
          label("m", 0, -19);
          arrow(31, -20, 98, -20);
        }
        g.restore();
        if (id === "mechanical-energy") {
          dotted(92, 77, 92, 119);
          label("h", 79, 96);
        } else if (id === "inclined-block") {
          arrow(130, 64, 130, 109, red);
          arrow(130, 64, 144, 18, green);
        }
        break;
      case "center-of-mass-disk":
        oval(144, 76, 57, 57, blue, 2, "#cce5ff");
        oval(170, 76, 25, 25, blue, 1.6, "#f7fbff");
        dotted(62, 76, 238, 76);
        ball(144, 76, 3, ink);
        label("O", 148, 95);
        ball(138, 76, 4, red);
        label("G", 130, 57, red);
        break;
      case "coupled-pulley-dynamics":
      case "pulley-work": {
        const fixed = id === "coupled-pulley-dynamics";
        track(13, 87, 205);
        line(145, 14, 145, 45);
        oval(145, 45, 22, 22, ink, 2, pale);
        ball(145, 45, 4, ink);
        line(123, 45, 123, 98);
        line(167, 45, 167, 74);
        if (fixed) {
          box(146, 74, 42, 38, "#ffe0ad", orange);
          label("m₂", 167, 93);
        } else {
          oval(189, 74, 22, 22, ink, 2, "#ffe0ad");
          line(211, 74, 211, 13);
          line(189, 74, 189, 113);
          box(171, 113, 36, 20, "#a6d6ff", blue);
        }
        if (fixed) {
          box(105, 98, 36, 29, "#a6d6ff", blue);
          label("m₁", 123, 113);
        } else arrow(123, 97, 123, 134, red);
        break;
      }
      case "resultant-velocity":
      case "collision-2d":
        if (id === "resultant-velocity") {
          box(17, 29, 253, 92, pale, null);
          arrow(72, 113, 72, 40);
          arrow(72, 40, 222, 40, orange);
          dotted(72, 113, 222, 113);
          dotted(222, 113, 222, 40);
          arrow(72, 113, 222, 40, green, 3);
          label("v₁", 53, 75);
          label("v₂", 142, 24);
        } else {
          arrow(59, 84, 126, 84);
          ball(51, 84, 13);
          ball(143, 84, 14, orange);
          arrow(157, 76, 221, 31, orange);
          arrow(154, 94, 187, 135);
          dotted(144, 84, 254, 84);
        }
        break;
      case "loop-coaster":
        track(125);
        path([23, 27, 46, 75, 74, 111, 108, 125, 270, 125], blue, 3.6);
        oval(166, 76, 49, 49, blue, 3.6);
        ball(166, 36, 8, orange);
        arrow(148, 36, 100, 36, red);
        label("v", 118, 20);
        break;
      case "air-resistance":
        axes(43, 124, "t", "v");
        dotted(43, 35, 257, 35);
        curve((t) => [43 + 208 * t, 124 - 89 * (1 - exp(-5 * t))]);
        label("vₜ", 26, 35);
        line(43, 124, 85, 34, orange, 1.7, [5, 4]);
        break;
      case "rigid-equilibrium":
        track(122, 100, 205);
        path([123, 122, 150, 75, 177, 122, 123, 122], ink, 1.5, pale);
        line(43, 73, 252, 73, ink, 6);
        arrow(75, 26, 75, 70);
        arrow(243, 35, 243, 70, red);
        label("F₁", 52, 40);
        label("F₂", 217, 41);
        ball(150, 75, 5, orange);
        break;
      case "rigid-body-rotation":
      case "angular-momentum":
        oval(140, 80, 49, 49, blue, 1.8, pale);
        line(91, 80, 189, 80, ink, 2.6);
        ball(140, 80, 5, ink);
        ball(189, 80, 9, orange);
        if (id === "angular-momentum") {
          ball(91, 80, 9, orange);
          arrow(180, 80, 152, 80);
          arrow(101, 80, 128, 80);
        } else {
          arrow(189, 78, 189, 19, red);
          label("F", 209, 38, red);
        }
        oval(140, 80, 61, 61, blue, 2, null, [], 3.2, 4.9);
        arrow(138, 19, 157, 21);
        label("ω", 82, 33);
        break;
      case "galton-board":
        for (let i = 0; i < 6; i++) for (let j = 0; j <= i; j++) ball(150 - i * 14 + 28 * j, 20 + 14 * i, 3, ink);
        for (let i = -3; i < 4; i++)
          box(140 + i * 28, 133 - 34 * exp((-i * i) / 3), 20, 34 * exp((-i * i) / 3), "#89beff", blue);
        path([135, 10, 135, 26, 148, 39, 134, 53, 147, 67, 133, 81, 146, 96], orange, 2.4);
        ball(134, 54, 5, orange);
        break;
      case "dice-roll":
        for (const [x, y, n, c] of [
          [67, 32, 5, blue],
          [162, 49, 3, red],
        ]) {
          box(x, y, 70, 70, "white", c, 12);
          for (const [a, b] of [
            [16, 16],
            [35, 35],
            [54, 54],
            [16, 54],
            [54, 16],
          ].slice(0, n))
            oval(x + a, y + b, 6, 6, c, 0, c);
        }
        break;
      case "bowling":
        path([114, 13, 186, 13, 258, 142, 42, 142, 114, 13], "#c4a977", 1.3, "#ffefd2");
        for (let i = 0; i < 3; i++)
          for (let j = 0; j <= i; j++) {
            const x = 150 + (j - i / 2) * 21,
              y = 50 - i * 10;
            oval(x, y, 7, 12, soft, 1.3, "white");
            oval(x, y - 13, 5, 6, soft, 1.3, "white");
            line(x - 4, y - 7, x + 4, y - 7, red, 3);
          }
        ball(117, 115, 21);
        arrow(128, 93, 145, 68);
        break;
      case "venus":
        ball(62, 76, 28, orange);
        oval(204, 76, 20, 20, ink, 1, "#315387");
        oval(135, 76, 43, 55, soft, 1.5, null, [5, 4]);
        for (const a of [-1.1, 0.75, pi]) {
          const x = 135 + 43 * cos(a),
            y = 76 + 55 * sin(a);
          dotted(x, y, 204, 76);
          ball(x, y, 10, orange);
        }
        break;
      case "ideal-gas-process":
        axes(46, 124, "V", "p");
        for (const [a, c] of [
          [34, blue],
          [60, orange],
        ])
          curve((t) => [46 + a + 144 * t, 124 - (85 * a) / (a + 144 * t)], c, 2.6);
        label("T₂", 193, 69, orange);
        label("T₁", 134, 113, blue);
        break;
      case "gas-molecule":
      case "entropy-process":
      case "brownian-diffusion":
        box(45, 23, 202, 105, "#e5f3ff", ink, 4);
        for (let i = 0; i < 24; i++) {
          const x = 62 + (i % 6) * 30 + 6 * sin(i * 7),
            y = 39 + Math.floor(i / 6) * 25 + 6 * cos(i * 9);
          if (id === "gas-molecule") arrow(x, y, x + 15 * cos(i * 3.6), y + 13 * sin(i * 3.6), soft, 1.4);
          ball(x, y, 4.5, id === "entropy-process" && i % 2 ? orange : blue);
        }
        if (id === "brownian-diffusion") {
          path([72, 65, 123, 71, 106, 106, 140, 87, 134, 44, 171, 59, 166, 81, 199, 93, 183, 109], orange, 2);
          ball(183, 109, 11, orange);
        } else if (id === "entropy-process") dotted(146, 23, 146, 128, ink);
        break;
      case "heat-engine":
        box(86, 12, 120, 20, "#ffd5b5", orange);
        box(86, 118, 120, 20, "#badfff", blue);
        label("T₁", 146, 23, ink, 16);
        label("T₂", 146, 129, ink, 16);
        arrow(146, 34, 146, 55, orange);
        arrow(146, 95, 146, 116);
        oval(146, 75, 20, 20, ink, 1.7, pale);
        oval(146, 75, 11, 11, blue, 1.8, null, [], 0, 5.2);
        arrow(149, 64, 156, 69);
        arrow(167, 75, 237, 75, green);
        label("W", 209, 60);
        label("Q₁", 116, 46);
        label("Q₂", 116, 104);
        break;
      case "calorimetry":
        for (const x of [56, 176]) {
          const c = x === 56 ? orange : blue;
          box(x, 61, 68, 52, c + "4d", null);
          path([x, 38, x, 114, x + 68, 114, x + 68, 38], ink, 2);
          line(x, 61, x + 67, 61, c, 1.8);
          ball(x + 33, 94, 8, c);
          line(x + 33, 90, x + 33, 21, ink, 8);
          line(x + 33, 90, x + 33, 21, "white", 5);
          line(x + 33, 94, x + 33, x === 56 ? 34 : 67, c, 3.1);
        }
        arrow(130, 81, 168, 81, red);
        label("Q", 150, 62);
        break;
      case "thermal-conduction":
        box(
          42,
          53,
          210,
          46,
          (() => {
            const gradient = g.createLinearGradient(42, 0, 252, 0);
            gradient.addColorStop(0, "#ff9971");
            gradient.addColorStop(1, "#7cbbfa");
            return gradient;
          })(),
          ink,
          4,
        );
        label("T₁", 64, 33);
        label("T₂", 229, 33);
        arrow(89, 116, 199, 116, orange, 2.8);
        label("Q", 146, 78);
        break;
      case "thermal-expansion":
        for (let i = 0; i < 2; i++) {
          line(50, 41 + i * 9, 237, 41 + i * 9, i ? blue : orange, 8);
          curve((t) => [50 + 187 * t, 91 + 9 * i + 28 * t * t], i ? blue : orange, 8);
        }
        arrow(147, 55, 147, 86, red);
        label("ΔT", 175, 70);
        break;
      case "newton-cooling":
      case "radioactive-decay": {
        const cooling = id === "newton-cooling";
        axes(47, 124, "t", cooling ? "T" : "N");
        const end = cooling ? 94 : 124;
        dotted(47, end, 253, end);
        curve((t) => [47 + 204 * t, end - (end - 25) * Math.pow(0.5, 5 * t)], cooling ? orange : blue);
        if (cooling) label("T₀", 26, 95);
        else
          for (let i = 1; i < 3; i++) {
            const x = 47 + i * 40.8,
              y = 124 - 99 * Math.pow(0.5, i);
            dotted(x, 124, x, y);
            dotted(47, y, x, y);
            ball(x, y, 4, orange);
            label(i === 1 ? "T" : "2T", x, 137, ink, 15);
          }
        break;
      }
      case "phase-diagram":
        axes(38, 124, "T", "p");
        curve((t) => [38 + 72 * t, 124 - 39 * t * t], blue);
        line(110, 85, 134, 17, blue, 2.35);
        curve((t) => [110 + 124 * t, 85 - 57 * t * t - 9 * t], blue);
        ball(110, 85, 5, orange);
        ball(234, 19, 5, red);
        label("固体", 73, 54, ink, 14);
        label("液体", 166, 43, ink, 14);
        label("気体", 202, 95, ink, 14);
        break;
      case "wave":
      case "function-graph":
      case "wave-packet":
      case "beats":
        axes(32, 80, "x", "y");
        line(32, 80, 32, 136, ink, 1.5);
        if (id === "function-graph") {
          wave(32, 253, 80, 41, 1.5);
          curve((t) => [32 + 221 * t, 80 - 41 * cos(3 * pi * t)], orange);
        } else if (id === "wave") {
          wave(32, 252, 80, 39, 2.35);
          arrow(137, 23, 205, 23, orange);
          label("v", 216, 21);
        } else {
          const f = id === "beats" ? (t) => sin(t * 2 * pi) : (t) => exp(-35 * (t - 0.5) ** 2);
          for (const s of [-1, 1]) curve((t) => [32 + 224 * t, 80 + s * 46 * f(t)], soft, 1.5, [4, 4]);
          wave(32, 256, 80, 46, 12, blue, f);
        }
        break;
      case "air-column-resonance":
      case "string-standing-wave": {
        const tube = id === "air-column-resonance";
        if (tube) path([257, 31, 41, 31, 41, 120, 257, 120], ink, 3);
        else for (const x of [41, 257]) box(x - 4, 29, 8, 92, pale);
        dotted(41, 76, 257, 76);
        for (const s of [1, -1]) wave(41, 257, 76, 36 * s, tube ? 0.75 : 1.5, s === 1 ? blue : cyan);
        for (let x = 41; x <= 257; x += tube ? 144 : 72) ball(x, 76, 4, orange);
        break;
      }
      case "wave-reflection":
      case "wave-transmission": {
        const wall = id === "wave-reflection";
        if (wall) box(239, 23, 11, 104, pale);
        else dotted(147, 16, 147, 132, ink);
        const mid = wall ? 239 : 147;
        line(32, 77, mid, 77, soft);
        curve((t) => [
          32 + (mid - 32) * t,
          77 - 40 * exp(-130 * (t - 0.33) ** 2) + 29 * exp(-125 * (t - 0.78) ** 2),
        ]);
        arrow(54, 25, 100, 25);
        arrow(mid - 9, 121, mid - 48, 121, orange);
        if (!wall) {
          curve((t) => [147 + 117 * t, 77 - 27 * exp(-75 * (t - 0.48) ** 2)], orange, 3);
          arrow(184, 37, 226, 37, orange);
        }
        break;
      }
      case "circular-wave":
        oval(73, 77, 45, 45, ink);
        line(28, 77, 266, 77, soft);
        line(73, 23, 73, 131, soft);
        line(73, 77, 95.5, 38, blue, 2);
        dotted(95.5, 38, 153, 38);
        wave(132, 258, 77, 45, 1);
        ball(95.5, 38, 6, orange);
        ball(153, 38, 5, orange);
        break;
      case "light-rgb":
        box(31, 14, 232, 123, "#101b39", null, 9);
        g.globalCompositeOperation = "lighter";
        for (const [x, y, c] of [
          [147, 55, "#ee1410"],
          [122, 94, "#00e01a"],
          [172, 94, "#0410e9"],
        ])
          oval(x, y, 35, 35, c, 0, c);
        g.globalCompositeOperation = "source-over";
        break;
      case "sound-intensity":
      case "doppler-effect":
      case "interference-general": {
        const two = id === "interference-general",
          move = id === "doppler-effect";
        if (two) {
          for (const x of [106, 187]) {
            for (let i = 1; i < 6; i++) oval(x, 75, 13 * i, 13 * i, blue + "a9", 1.6);
            ball(x, 75, 6, orange);
          }
        } else {
          for (let i = 1; i <= 5; i++) {
            const x = move ? 149 - i * 9 : 111;
            oval(x, 76, 13 * i, 13 * i, blue, 1.8);
          }
          const x = move ? 149 : 111;
          ball(x, 76, 9, orange);
          label("S", x, 54);
          if (move) arrow(161, 76, 199, 76, orange);
          else {
            arrow(122, 76, 210, 76, green);
            label("r", 190, 58);
          }
          ball(230, 76, 8, green);
          label("O", 230, 55);
        }
        break;
      }
      case "huygens-diffraction":
      case "young-experiment":
      case "diffraction-grating": {
        const n = id === "young-experiment" ? 2 : id === "diffraction-grating" ? 6 : 1;
        for (let i = 0; i < 5; i++) line(38 + i * 15, 24, 38 + i * 15, 127, blue, 1.6);
        let y = 18;
        for (let i = 0; i < n; i++) {
          const next = 75 + (i - (n - 1) / 2) * (n === 2 ? 45 : 18);
          line(114, y, 114, next - 4, ink, 5);
          y = next + 4;
          for (let r = 15; r <= 120; r += 15)
            oval(
              114,
              next,
              r,
              r,
              blue + (n === 6 ? "4d" : "bb"),
              1.55,
              null,
              [],
              -Math.min(1.52, 57 / r),
              Math.min(1.52, 57 / r),
            );
        }
        line(114, y, 114, 133, ink, 5);
        if (n > 1) {
          box(251, 21, 13, 108, "#203451", null);
          for (let i = -3; i <= 3; i++) box(251, 73 + i * 16, 13, n === 2 ? 7 : 3, cyan, null);
        }
        break;
      }
      case "refraction":
      case "thin-film-interference": {
        const film = id === "thin-film-interference";
        box(21, film ? 57 : 77, 249, film ? 41 : 60, "#badeff", null);
        if (film) {
          line(21, 57, 270, 57, blue);
          line(21, 98, 270, 98, blue);
          arrow(82, 13, 119, 57, red);
          arrow(119, 57, 157, 13, orange);
          line(119, 57, 138, 98, red, 2);
          line(138, 98, 157, 57, red, 2);
          arrow(157, 57, 194, 13, red);
        } else {
          dotted(144, 12, 144, 139, ink);
          line(21, 77, 270, 77, blue);
          arrow(62, 20, 144, 77, red);
          arrow(144, 77, 179, 134, red);
          arrow(144, 77, 226, 20, orange, 1.6);
          label("n₁", 43, 59);
          label("n₂", 43, 105);
        }
        break;
      }
      case "air-wedge-interference":
        path([45, 107, 250, 63, 250, 74, 45, 118, 45, 107], blue, 1.7, pale);
        box(45, 118, 205, 11, pale, blue);
        for (let x = 85; x <= 231; x += 49) arrow(x, 19, x, 105 - (x - 45) * 0.215, orange);
        label("d", 265, 97);
        break;
      case "newton-rings":
      case "electron-diffraction":
        if (id === "newton-rings") {
          for (let i = 14; i >= 0; i--)
            oval(148, 75, Math.sqrt(i + 1) * 16, Math.sqrt(i + 1) * 16, blue, 0, i % 2 ? "#cadfff" : blue);
        } else {
          box(78, 8, 141, 133, "#142747", null, 8);
          for (const r of [19, 34, 52, 59]) oval(148, 75, r, r, "#5ae9ce", 2.5);
          ball(148, 75, 7, cyan);
        }
        break;
      case "prism-dispersion":
        path([88, 124, 147, 20, 206, 124, 88, 124], ink, 1.7, "#c6e8ffac");
        arrow(27, 91, 120, 68, ink);
        palette.forEach((c, i) => path([120, 68, 174 + i * 0.2, 68 + i * 0.44, 268, 84 + i * 8], c, 2.7));
        break;
      case "convex-lens":
      case "spherical-mirror": {
        const lens = id === "convex-lens",
          x = lens ? 150 : 237;
        line(23, 76, 268, 76, soft);
        if (lens) oval(150, 76, 11, 57, blue, 1.5, "#badfff9c");
        else oval(338, 76, 101, 101, blue, 3, null, [], pi - 0.57, pi + 0.57);
        arrow(x - 108, 76, x - 108, 39, ink, 3);
        path([x - 108, 39, x, 39, x + (lens ? 1 : -1) * 108, 113], orange, 1.8);
        if (lens) path([42, 39, 258, 113], red, 1.7);
        else path([129, 39, 237, 113, 129, 113], red, 1.6);
        for (const a of lens ? [-54, 54] : [-54]) {
          ball(x + a, 76, 3.2, ink);
          label("F", x + a, 92, ink, 15);
        }
        arrow(x + (lens ? 108 : -108), 76, x + (lens ? 108 : -108), 113, blue, 3);
        break;
      }
      case "polarization":
        for (let i = 0; i < 9; i++) {
          const x = 26 + i * 12;
          line(x - 8, 75 - 32 * sin(i), x + 8, 75 + 32 * sin(i), soft, 1.7);
        }
        box(127, 22, 37, 106, "#a1dafa86", blue);
        for (let x = 134; x < 163; x += 8) line(x, 27, x, 123, blue, 1.3);
        wave(166, 263, 75, 34, 1.5);
        arrow(185, 25, 238, 25, orange);
        break;
      case "forced-resonance":
      case "ac-circuit":
        axes(38, 125, id === "ac-circuit" ? "f" : "ω", id === "ac-circuit" ? "I" : "A");
        for (let i = 0; i < 2; i++)
          curve(
            (t) => [38 + 210 * t, 124 - 17 / Math.sqrt(0.032 + i * 0.1 + (1 - 4 * t * t) ** 2)],
            i === 0 ? blue : orange,
          );
        dotted(143, 29, 143, 124);
        label(id === "ac-circuit" ? "f₀" : "ω₀", 143, 138, ink, 16);
        break;
      case "reverse-belt":
        box(30, 87, 230, 39, pale, ink, 19);
        for (let i = 0; i < 6; i++) oval(50 + 38 * i, 106, 13, 13, ink, 1.5, "white");
        arrow(197, 137, 115, 137, red);
        ball(126, 45, 12);
        line(126, 57, 141, 83, blue, 5);
        line(126, 57, 110, 83, blue, 5);
        arrow(152, 45, 218, 45);
        break;
      case "coulomb-force":
        for (const d of [-1, 1]) {
          const x=150+50*d;
          ball(x,68,19,red);
          line(x-9,68,x+9,68,"white",3);
          line(x,59,x,77,"white",3);
          arrow(x+d*22,68,x+d*76,68,blue,3.4);
          dotted(x,90,x,117);
        }
        line(100,108,200,108,ink,1.6);
        label("r",150,123);
        break;
      case "electric-field-lines":
        for (let n=0;n<12;n++) {
          const a=n*turn/12;
          arrow(130+19*cos(a),75+19*sin(a),130+65*cos(a),75+65*sin(a),blue,1.8);
        }
        ball(130,75,17,red);
        line(122,75,138,75,"white",3);
        line(130,67,130,83,"white",3);
        arrow(208,75,265,75,green,3.2);
        ball(208,75,5,green);
        label("P",207,56,green);
        break;
      case "gauss-law":
        oval(150,77,63,63,blue,1.7,pale);
        oval(150,77,63,18,cyan,1.3,null,[4,4]);
        oval(150,77,19,63,cyan,1.3,null,[4,4]);
        for(let i=0;i<8;i++) {
          const a=(i+.5)*turn/8;
          arrow(150+40*cos(a),77+40*sin(a),150+75*cos(a),77+75*sin(a),orange);
        }
        ball(150,77,12,red);
        line(144,77,156,77,"white",2.5);
        line(150,71,150,83,"white",2.5);
        break;
      case "electric-potential-work":
        for (const r of [22,38,54]) oval(124,80,r,r,blue,1.45,null,[4,4]);
        ball(124,80,12,red);
        line(118,80,130,80,"white",2.4);
        line(124,74,124,86,"white",2.4);
        dotted(124,26,178,80);
        oval(124,80,54,54,orange,2.9,null,[],1.5*pi,turn);
        ball(124,26,5.4,ink);
        ball(178,80,5.4,ink);
        label("B",106,18);label("A",194,79);
        arrow(178,80,245,80,green);
        break;
      case "parallel-plate-capacitor":
        path([98,63,51,63,51,134,144,134],ink,2);
        path([202,63,249,63,249,134,156,134],ink,2);
        line(144,122,144,146,ink,2.5);
        line(156,127,156,141,ink,2.5);
        box(85,16,16,94,"#fabcb4",red);box(199,16,16,94,pale,blue);
        for(const y of [28,51,74,97]) {
          label("+",93,y,red,15);label("−",207,y,blue,15);
          arrow(110,y,190,y,green,2.1);
        }
        break;
      case "leaf-electroscope":
        box(113,53,122,82,"#e6f3fa",soft,12);
        box(106,133,136,8,ink,ink,3);
        line(174,30,174,79,orange,6);
        for(const d of [-1,1]){
          line(174,78,174+d*31,117,"#d69517",6);
          label("+",174+d*42,106,red,17);
        }
        box(158,46,32,12,ink,ink,3);
        box(143,23,62,13,"#f4be57",orange,6);
        box(37,17,88,24,red,red,8);
        for(const x of [51,71,91,111])label("+",x,29,"white",16);
        for(const x of [153,174,195])label("−",x,14,blue,18);
        break;
      case "electric-field":
        for (const s of [-1, 1])
          for (const amp of [25, 51, 76]) {
            g.beginPath();
            g.moveTo(77, 75);
            g.bezierCurveTo(108 - amp, 75 + s * amp, 187 + amp, 75 + s * amp, 218, 75);
            finish(blue, 1.6);
            arrow(139, 75 + s * 0.75 * amp, 156, 75 + s * 0.75 * amp, blue, 1.8);
          }
        arrow(77, 75, 157, 75);
        line(155, 75, 218, 75, blue, 1.8);
        for (const [x, c, sign] of [
          [77, red, "+"],
          [218, blue, "−"],
        ]) {
          ball(x, 75, 15, c);
          label(sign, x, 74, ink, 22);
        }
        break;
      case "meter-lab": {
        path([35, 65, 35, 30, 256, 30, 256, 125, 35, 125, 35, 83], ink, 3);
        line(18,65,52,65,ink,3);
        line(26,83,44,83,ink,6);
        label("+",19,51,red,16);
        oval(110,30,21,21,green,2.6,"#dbf9ef");
        label("A",110,30,ink,23);
        path([155,30,155,90,256,90],blue,3);
        for(const x of [155,256]) ball(x,30,4,ink);
        oval(204,90,22,22,blue,2.6,"#deebff");
        label("V",204,90,ink,22);
        oval(204,30,18,18,orange,2.5,"#ffe898");
        line(192,18,216,42,ink,2.2);
        line(192,42,216,18,ink,2.2);
        break;
      }
      case "ohm-water": {
        const loop = [36, 122, 36, 29, 134, 29, 134, 122, 36, 122];
        path(loop, blue, 10);
        path(loop, "#92ddfc", 6);
        arrow(67, 18, 100, 18, blue);
        arrow(100, 133, 67, 133, blue);
        oval(36, 76, 17, 17, green, 2, "#d1fff7");
        for (let i = 0; i < 8; i++) {
          const a = turn * i / 8;
          line(36, 76, 36 + 12 * cos(a), 76 + 12 * sin(a), green, 3);
        }
        ball(36, 76, 4, ink);
        oval(109, 76, 25, 25, orange, 3, "#fff0cb");
        for (let i = 0; i < 10; i++) {
          const a = turn * i / 10;
          line(109, 76, 109 + 25 * cos(a), 76 + 25 * sin(a), orange, 2);
        }
        ball(109, 76, 5, orange);
        path([180, 67, 180, 29, 259, 29, 259, 122, 180, 122, 180, 83], ink, 2.8);
        line(164, 67, 196, 67, ink, 2.8);
        line(172, 83, 188, 83, ink, 6);
        arrow(204, 18, 232, 18, orange);
        oval(259, 76, 21, 21, orange, 2, "#ffed9c");
        path([245, 61, 273, 91], ink, 2.6);
        path([245, 91, 273, 61], ink, 2.6);
        for (const i of [-1, 1]) for (const j of [-1, 1])
          line(259 + i * 20, 76 + j * 20, 259 + i * 26, 76 + j * 26, orange, 2);
        break;
      }
      case "dc-circuit":
      case "capacitor":
      case "internal-resistance":
      case "lr-circuit":
      case "rc-circuit": {
        const split = id === "dc-circuit" || id === "capacitor";
        const cap = (x, y) => {
          for (const dx of [-5, 5]) line(x + dx, y - 15, x + dx, y + 15, blue, 3.2);
          line(x - 19, y, x - 5, y);
          line(x + 5, y, x + 19, y);
        };
        const res = (x, y) => box(x - 20, y - 8, 40, 16, "#ffdfb8", orange);
        const circuit = (y) => {
          line(65, y, 128, y);
          line(167, y, 231, y);
          if (id === "capacitor") cap(147, y);
          else if (id === "lr-circuit") {
            for (let i = 0; i < 4; i++) oval(132.5 + 10 * i, y, 5, 9, blue, 2.2, null, [], pi, turn);
          } else res(147, y);
        };
        path([130, 116, 65, 116, 65, 38]);
        path([231, 38, 231, 116, 148, 116]);
        circuit(38);
        if (split) circuit(78);
        line(130, 116, 134, 116);
        line(134, 100, 134, 132, ink, 2.6);
        line(143, 108, 143, 124, ink, 3);
        line(143, 116, 148, 116);
        if (id === "rc-circuit") {
          box(224, 66, 14, 12, "#f5f9ff", null, 0);
          line(216, 65, 246, 65, blue, 3);
          line(216, 79, 246, 79, blue, 3);
          label("C", 257, 72);
        }
        if (id === "internal-resistance" || id === "lr-circuit") res(190, 116);
        label(id === "capacitor" ? "C₁" : id === "lr-circuit" ? "L" : "R", 148, 18);
        arrow(65, 95, 65, 58, red);
        label("I", 48, 74, red);
        break;
      }
      case "wheatstone-bridge":
        path([149, 17, 58, 72, 149, 127, 240, 72, 149, 17]);
        line(58, 72, 240, 72);
        for (let i = 0; i < 4; i++) {
          g.save();
          g.translate(149 + (i % 2 ? 46 : -46), 72 + (i < 2 ? -28 : 28));
          g.rotate([-0.54, 0.54, 0.54, -0.54][i]);
          box(-19, -8, 38, 16, i === 3 ? pale : "#ffdfb8", i === 3 ? blue : orange);
          g.restore();
        }
        oval(149, 72, 17, 17, ink, 1.6, "white");
        label("G", 149, 72);
        label("Rₓ", 221, 120, blue);
        break;
      case "magnetic-field-current":
        for (let i = 0; i < 3; i++) {
          const x = 146 - 35 - 31 * i;
          oval(146, 78, 146 - x, 15 + i * 9, blue, 1.8);
          arrow(134, 93 + i * 9, 154, 93 + i * 9);
        }
        arrow(146, 133, 146, 12, orange, 4.5);
        label("I", 166, 26);
        label("B", 229, 124, blue);
        break;
      case "parallel-current-force":
        for (let i = 0; i < 2; i++) {
          const x = i ? 211 : 86;
          line(x, 20, x, 129, orange, 6);
          arrow(x, 69, x, 24, ink, 2.9);
          label(i ? "I₂" : "I₁", x + 20, 36);
          arrow(x, 86, x + (i ? -48 : 48), 86);
          label("F", x + (i ? -26 : 26), 68, blue);
        }
        break;
      case "coil-ring-induction":
        for (const s of [-1, 1]) {
          for (let i = 0; i < 3; i++) oval(147 + s * 75, 78, 16 + i * 12, 33 + i * 12, blue + "cb", 1.6);
          arrow(147 + s * 23, 96, 147 + s * 23, 56);
        }
        oval(147, 82, 80, 28, orange, 5);
        oval(147, 82, 19, 8, "#df9f09", 4);
        for (const x of [127, 167]) oval(x, 82, 11, 20, red, 1.7);
        arrow(147, 44, 147, 79, red);
        break;
      case "electromagnetic-induction":
        for (const [x, c, t] of [
          [30, red, "N"],
          [215, blue, "S"],
        ]) {
          box(x, 34, 50, 83, c + "40", c, 5);
          label(t, x + 25, 76, c, 24);
        }
        for (let y = 43; y < 118; y += 22) arrow(84, y, 211, y, soft, 1.7);
        path([118, 47, 178, 20, 178, 104, 118, 131, 118, 47], orange, 4);
        dotted(148, 10, 148, 140, ink);
        oval(148, 80, 28, 10, blue, 2, null, [], 0, 4.9);
        arrow(122, 84, 121, 73);
        break;
      case "transformer":
        box(67, 29, 161, 92, "#e3ebf6", ink, 10);
        box(101, 52, 93, 46, "white", ink, 5);
        for (const [x, count, c] of [
          [83, 8, blue],
          [211, 4, orange],
        ]) {
          for (let i = 0; i < count; i++) oval(x, 48 + (i * 56) / (count - 1), 27, 6, c, 2);
          label(x === 83 ? "N₁" : "N₂", x, 15);
        }
        arrow(121, 40, 175, 40, green);
        arrow(175, 109, 121, 109, green);
        break;
      case "motional-emf":
        fieldGrid();
        path([247, 44, 43, 44, 43, 109, 247, 109], ink, 3.5);
        line(155, 36, 155, 117, orange, 7);
        arrow(167, 78, 225, 78);
        label("v", 197, 61);
        arrow(155, 100, 155, 51, red, 2.5);
        label("I", 136, 76);
        break;
      case "velocity-selector":
      case "hall-effect":
        if (id === "hall-effect") box(49, 41, 200, 69, "#c9e5ff", blue, 4);
        else for (const y of [37, 115]) line(48, y, 249, y, ink, 4);
        fieldGrid(68, 232);
        arrow(41, 76, 244, 76);
        ball(144, 76, 8, orange);
        arrow(144, 76, 144, 42, red);
        arrow(144, 76, 144, 109, green);
        label("+", 48, 23);
        label("−", 48, 131);
        label("v", 216, 61);
        break;
      case "magnetic-lorentz":
      case "mass-spectrometer":
      case "cyclotron":
        fieldGrid();
        if (id === "cyclotron") {
          curve((t) => [145 + (2 + t * 60) * cos(7 * turn * t), 77 + (2 + t * 60) * sin(7 * turn * t)], blue, 1.7);
          ball(207, 77, 6, orange);
        } else if (id === "mass-spectrometer") {
          line(39, 120, 254, 120, ink, 3);
          for (const [r, c] of [
            [89, blue],
            [58, orange],
          ])
            oval(63 + r, 120, r, r, c, 2.5, null, [], pi, turn);
          arrow(63, 133, 63, 89, ink);
        } else {
          oval(141, 77, 54, 54, blue, 2.5);
          ball(195, 77, 9, orange);
          arrow(195, 77, 195, 21);
          arrow(195, 77, 144, 77, red);
          label("F", 164, 59, red);
          label("v", 214, 38);
        }
        break;
      case "photoelectric-effect":
        box(47, 104, 205, 25, "#ccd6df", ink);
        curve((t) => [41 + 93 * t, 25 + 79 * t + 6 * sin(10 * pi * t)], "#8c46de", 2.3);
        label("hν", 83, 29);
        for (let i = 0; i < 3; i++) {
          const x = 134 + 28 * i;
          arrow(x, 103, x + 32, 50 - i * 7, blue);
          ball(x + 32, 50 - i * 7, 6);
        }
        label("e⁻", 221, 22);
        break;
      case "atomic-spectrum":
        nucleus(96, 75, 9);
        for (const r of [24, 41, 58]) oval(96, 75, r, r, soft, 1.7);
        ball(137, 34, 6);
        arrow(133, 38, 113, 58, blue);
        wave(147, 228, 45, 6, 5, red);
        box(180, 77, 77, 31, ink, null);
        for (let i = 0; i < 5; i++)
          line(188 + i * i * 3.7, 78, 188 + i * i * 3.7, 107, palette[6 - i - (i === 4 ? 2 : 0)], 2.7);
        break;
      case "rutherford-scattering":
        nucleus(151, 75, 16);
        for (let i = 0; i < 3; i++) {
          const y = 32 + 15 * i;
          curve((t) => [33 + 199 * t, y - (11 + 15 * i) * Math.pow(t, 3 + i)], blue, 2.1);
          ball(53, y, 5, orange);
        }
        curve((t) => [33 + 102 * sin(t * 2.7), 74 + 56 * t * t], red);
        break;
      case "xray-bragg":
        for (let y = 78; y <= 117; y += 39) {
          dotted(38, y, 262, y);
          for (let i = 0; i < 7; i++) ball(43 + 35 * i, y, 6);
        }
        for (let i = 0; i < 2; i++) {
          const x = 113 + i * 35,
            y = 78 + i * 39;
          line(x - 81, y - 57, x, y, orange, 2.4);
          arrow(x, y, x + 81, y - 57, orange);
        }
        label("d", 264, 98);
        label("θ", 79, 67);
        break;
      case "compton-scattering":
        wave(27, 133, 74, 9, 6);
        ball(133, 74, 8);
        curve((t) => [133 + 107 * t, 74 - 47 * t + 8 * sin(8 * pi * t)], orange, 2.2);
        arrow(133, 74, 231, 124);
        label("e⁻", 243, 127);
        dotted(133, 74, 250, 74);
        label("θ", 180, 62);
        break;
      case "nuclear-reaction":
        nucleus(59, 55, 18);
        nucleus(59, 104, 14);
        arrow(94, 80, 161, 80, green, 2.8);
        nucleus(207, 80, 28);
        label("ΔE", 129, 57);
        ball(244, 34, 6, orange);
        break;
      case "binding-energy-curve":
        axes(39, 125, "A", "E/A");
        curve((t) => [39 + 217 * t, 125 - 110 * (1 - exp(-24 * t)) ** 0.72 + 18 * t * t + 6 * t], blue);
        ball(86, 18, 4, orange);
        label("Fe", 86, 38);
        break;
      case "fission-chain-reaction":
        nucleus(62, 76, 18);
        for (const y of [41, 112]) {
          arrow(83, 76, 135, y, soft);
          nucleus(150, y, 13);
          for (const offset of [-20, 20]) {
            arrow(166, y, 222, y + offset, soft);
            nucleus(234, y + offset, 9);
          }
        }
        break;
      case "radiation-shielding":
        for (const [x, w] of [
          [99, 4],
          [152, 13],
          [208, 34],
        ])
          box(x, 21, w, 111, "#cbd7e8", soft, 1);
        for (const [y, end, tag, c] of [
          [43, 99, "α", orange],
          [78, 152, "β", blue],
          [113, 263, "γ", green],
        ]) {
          label(tag, 33, y);
          arrow(48, y, end, y, c, 2.5);
        }
        break;
      default:
        axes(32, 80);
        wave(32, 253, 80, 36, 2);
    }
  }
  window.drawPhysicsPreview = draw;
})();
