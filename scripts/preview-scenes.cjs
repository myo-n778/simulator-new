// Catalog stills. Authored 3D meshes only. Never loaded by the published web app.
window.createLessonScene = function (id, T) {
  "use strict";
  const group = new T.Group(),
    V = (a) => new T.Vector3(...a);
  const { PI, sin, cos, sqrt, abs } = Math,
    TAU = 2 * PI;
  const blue = "#1460ba",
    orange = "#ee6b18",
    gold = "#e8a629",
    red = "#d6312f",
    teal = "#008988",
    cyan = "#32a4cf",
    purple = "#7455b1",
    copper = "#cd6429",
    iron = "#5d728d",
    ink = "#182f4a",
    silver = "#abc0d4",
    chalk = "#eff4fa",
    rubber = "#172138";
  let eye = [3, 3.4, 10],
    space = false;
  const mat = (color, props = {}) =>
    new T.MeshStandardMaterial({
      color,
      roughness: 0.3,
      metalness: [silver, iron, gold, copper].includes(color) ? 0.71 : 0.18,
      envMapIntensity: 0.34,
      ...props,
    });
  const glass = (c = cyan, a = 0.24) =>
    mat(c, {
      opacity: a,
      roughness: 0.1,
      transparent: true,
      metalness: 0.1,
      depthWrite: false,
      side: T.DoubleSide,
    });
  const shine = (color) => mat(color, { emissive: color, emissiveIntensity: 0.43, roughness: 0.16 });
  function mesh(geo, p, c) {
    const obj = new T.Mesh(geo, c.isMaterial ? c : mat(c));
    obj.castShadow = !obj.material.transparent;
    obj.receiveShadow = true;
    obj.position.set(...p);
    group.add(obj);
    return obj;
  }
  function box(x, y, z, w, h, d, c, round = 0.035) {
    const r = Math.min(w * 0.48, h * 0.48, d * 0.48, round);
    const geo = new T.BoxGeometry(w, h, d, 7, 7, 7);
    if (r > 0) {
      const pos = geo.attributes.position,
        norm = geo.attributes.normal;
      const a = new T.Vector3(),
        b = new T.Vector3();
      const max = V([w / 2 - r, h / 2 - r, d / 2 - r]),
        min = max.clone().negate();
      for (let i = 0; i < pos.count; i++) {
        a.fromBufferAttribute(pos, i);
        b.copy(a).clamp(min, max);
        a.sub(b).normalize();
        norm.setXYZ(i, a.x, a.y, a.z);
        b.addScaledVector(a, r);
        pos.setXYZ(i, b.x, b.y, b.z);
      }
    }
    return mesh(geo, [x, y, z], c);
  }
  const ball = (x, y, z, r, c) => mesh(new T.SphereGeometry(r, 32, 24), [x, y, z], c);
  function rod(a, b, r, c, end = r, open = false) {
    const u = V(a),
      v = V(b),
      dir = v.clone().sub(u);
    const o = mesh(
      new T.CylinderGeometry(end, r, dir.length(), r < 0.05 ? 12 : 48, 1, open),
      u.lerp(v, 0.5).toArray(),
      c,
    );
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    return o;
  }
  const curve = (f, n = 100) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
  function tube(points, r, c, closed = false) {
    const spline = new T.CatmullRomCurve3(points.map(V), closed);
    return mesh(new T.TubeGeometry(spline, Math.max(32, points.length), r, 10, closed), [0, 0, 0], c);
  }
  function ring(x, y, z, r, d, c, axis = "y", arc = TAU) {
    const o = mesh(new T.TorusGeometry(r, d, 12, 100, arc), [x, y, z], c);
    if (axis === "y") o.rotation.x = PI / 2;
    if (axis === "x") o.rotation.y = PI / 2;
    return o;
  }
  function arrow(a, b, c = orange, r = 0.036) {
    const v = V(b).sub(V(a)),
      start = V(b)
        .addScaledVector(v, -Math.min(0.45, (r * 6) / v.length()))
        .toArray();
    rod(a, start, r, c);
    rod(start, b, 2.65 * r, c, 0);
  }
  function dash(points, r, c) {
    for (let j = 1; j < points.length; j += 2) rod(points[j - 1], points[j], r, c);
  }
  function rotate(fn, p = [0, 0, 0], angle = [0, 0, 0], scale = 1) {
    const sub = new T.Group(),
      from = group.children.length;
    fn();
    for (const child of group.children.slice(from)) sub.add(child);
    sub.position.set(...p);
    sub.scale.setScalar(scale);
    sub.rotation.set(...angle);
    group.add(sub);
    return sub;
  }
  function coil(x, y, z, length, r, c, turns = 8, axis = "x", gauge = 0.04) {
    return tube(
      curve((t) => {
        const a = turns * TAU * t,
          q = cos(a) * r,
          v = sin(a) * r,
          l = length * t;
        return axis === "x" ? [x + l, y + q, z + v] : [x + q, y + l, z + v];
      }, turns * 26),
      gauge,
      c,
    );
  }
  function platform(w = 5.8, d = 1.65) {
    box(0, -0.095, 0, w, 0.19, d, silver);
    box(0, -0.112, 0, w + 0.012, 0.08, d + 0.012, ink);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) box(x * (w / 2 - 0.3), -0.23, z * (d / 2 - 0.2), 0.32, 0.14, 0.28, rubber);
  }
  function trolley(x, c, car = false) {
    box(x, 0.38, 0, 1.62, 0.28, 0.84, c, 0.08);
    box(x, 0.23, 0, 1.74, 0.1, 0.7, iron);
    box(x, 0.51, 0, 1.39, 0.06, 0.77, silver);
    if (car) {
      box(x - 0.12, 0.672, 0, 0.88, 0.35, 0.74, c, 0.14);
      box(x - 0.12, 0.686, 0, 0.9, 0.18, 0.76, ink);
      box(x + 0.785, 0.385, 0.28, 0.1, 0.096, 0.17, gold);
      box(x - 0.12, 0.79, 0, 0.16, 0.1, 0.77, c);
    } else {
      box(x, 0.621, 0, 1.11, 0.19, 0.67, c);
      box(x, 0.55, 0, 1.15, 0.06, 0.685, ink);
      for (const u of [-1, 1]) rod([x + u * 0.39, 0.7, 0], [x + u * 0.39, 0.75, 0], 0.051, silver);
    }
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        const a = x + u * 0.54;
        rod([a, 0.215, v * 0.31], [a, 0.215, v * 0.487], 0.215, rubber);
        rod([a, 0.215, v * 0.488], [a, 0.215, v * 0.49], 0.135, silver);
        rod([a, 0.215, v * 0.491], [a, 0.215, v * 0.52], 0.053, iron);
      }
  }
  function tracks() {
    platform(6.3, 1.64);
    for (let i = -14; i <= 14; i++) box(i * 0.2, 0.005, 0.74, 0.016, 0.014, i % 5 ? 0.085 : 0.16, ink, 0);
  }
  function section(x, y, z, r, c) {
    rod([x, y - 0.045, z], [x, y + 0.045, z], r, c);
    ring(x, y + 0.05, z, r * 0.84, 0.022, silver);
  }
  function rail(a, b, c = ink, r = 0.035) {
    rod(a, b, r, c);
    ball(...a, r, c);
    ball(...b, r, c);
  }
  function wave(x, y, z, w, h, n, c, phase = 0, r = 0.04) {
    tube(
      curve((t) => [x + t * w, y + h * sin(n * t * TAU + phase), z], Math.ceil(60 * n)),
      r,
      c,
    );
  }
  function atom(x, y, z, r = 1, count = 18) {
    for (let i = 0; i < count; i++) {
      const t = i * 2.39996,
        u = ((i + 0.5) * 2) / count - 1;
      const d = r * 0.72 * sqrt(1 - u * u);
      ball(x + cos(t) * d, y + r * 0.72 * u, z + sin(t) * d, r * (count < 7 ? 0.6 : 0.365), i % 2 ? red : blue);
    }
    ball(x, y, z, r * 0.5, iron);
  }
  function pulse(x, y, z, w, c = orange, tilt = 0) {
    rotate(
      () => {
        wave(0, 0, 0, w, 0.09, 4, c, 0, 0.031);
        arrow([w, 0, 0], [w + 0.21, 0, 0], c, 0.028);
      },
      [x, y, z],
      [0, 0, tilt],
    );
  }
  function wire(pts, c = iron, r = 0.039) {
    for (let i = 1; i < pts.length; i++) rail(pts[i - 1], pts[i], c, r);
  }
  function pulley(x, y, z, r) {
    rod([x, y, z - 0.14], [x, y, z + 0.14], r, blue);
    for (const k of [-1, 1]) ring(x, y, z + k * 0.145, r * 0.91, r * 0.11, silver, "z");
    rod([x, y, z - 0.2], [x, y, z + 0.2], r * 0.23, ink);
  }
  function bob(x, y, z, h, c = orange) {
    rod([x, y, z], [x, y + h, z], 0.35, c);
    ring(x, y + h * 0.8, z, 0.35, 0.028, silver);
    rod([x, y + h, z], [x, y + h + 0.11, z], 0.09, iron);
  }
  function cell(x, y, z = 0) {
    rod([x - 0.73, y, z], [x + 0.48, y, z], 0.313, ink);
    rod([x + 0.48, y, z], [x + 0.73, y, z], 0.313, copper);
    rod([x + 0.73, y, z], [x + 0.826, y, z], 0.13, silver);
    for (const q of [-0.66, 0.44]) ring(x + q, y, z, 0.314, 0.026, silver, "x");
    box(x + 0.24, y, z + 0.31, 0.22, 0.043, 0.025, chalk);
    box(x + 0.24, y, z + 0.31, 0.043, 0.22, 0.025, chalk);
    box(x - 0.44, y, z + 0.31, 0.18, 0.043, 0.025, chalk);
  }
  function resistor(x, y, c = "#c49552", a = 0) {
    rotate(
      () => {
        rod([-0.83, 0, 0], [0.83, 0, 0], 0.045, silver);
        rod([-0.56, 0, 0], [0.56, 0, 0], 0.18, c);
        for (const x of [-0.52, 0.52]) rod([x - 0.096, 0, 0], [x + 0.096, 0, 0], 0.215, c);
        for (const [x, b] of [
          [-0.31, red],
          [-0.12, rubber],
          [0.07, orange],
          [0.35, gold],
        ])
          rod([x - 0.039, 0, 0], [x + 0.039, 0, 0], 0.184, b);
      },
      [x, y, 0],
      [0, 0, a],
    );
  }
  function plates(x, y, c = blue) {
    for (const k of [-1, 1]) {
      box(x + k * 0.174, y, 0, 0.087, 1.05, 0.92, k === 1 ? orange : c);
      rod([x + k * 0.174, y, 0], [x + k * 0.83, y, 0], 0.042, iron);
      for (let j = -1; j < 2; j++) ball(x + k * 0.176, y + j * 0.356, 0.48, 0.065, k === 1 ? red : blue);
    }
  }
  function inductor(x, y) {
    coil(x - 0.66, y, 0, 1.32, 0.284, copper, 8, "x", 0.066);
    rod([x - 0.83, y, 0], [x - 0.66, y + 0.284, 0], 0.049, copper);
    rod([x + 0.66, y + 0.284, 0], [x + 0.83, y, 0], 0.049, copper);
  }
  switch (id) {
    case "momentum":
    case "relative-velocity": {
      const car = id === "relative-velocity";
      tracks();
      trolley(-1.22, blue, car);
      trolley(1.22, orange, car);
      arrow([-2.36, 1.12, 0], [-0.36, 1.12, 0], blue, 0.058);
      arrow([car ? 0.63 : 1.99, 1.12, 0], [car ? 1.99 : 0.63, 1.12, 0], orange, 0.058);
      if (car) arrow([-0.55, 1.55, 0], [0.49, 1.55, 0], teal, 0.041);
      break;
    }
    case "restitution": {
      eye = [2, 1.6, 10];
      platform(5.45, 1.7);
      const q = curve(
        (t) => [-2.34 + 4.8 * t, 0.33 + (t < 0.5 ? 2.1 * (1 - 4 * t * t) : 1.41 * (1 - (4 * t - 3) ** 2)), 0],
        70,
      );
      dash(q, 0.027, blue);
      ball(...q[35], 0.31, orange);
      ball(...q[53], 0.31, blue);
      arrow(q[24], q[29], blue);
      arrow(q[39], q[44], teal);
      break;
    }
    case "uniform-circular-motion": {
      eye = [1.2, 7, 10];
      section(0, 0, 0, 2.1, silver);
      ring(0, 0.07, 0, 1.62, 0.038, blue);
      rod([0, 0, 0], [0, 0.39, 0], 0.12, iron);
      rod([0, 0.32, 0], [0, 0.32, 1.62], 0.04, ink);
      ball(0, 0.33, 1.62, 0.31, orange);
      arrow([0.38, 0.38, 1.62], [1.94, 0.38, 1.62], blue, 0.06);
      arrow([0, 0.47, 1.3], [0, 0.47, 0.16], orange, 0.052);
      break;
    }
    case "ellipse-string": {
      eye = [1.4, 9, 9];
      box(0, -0.1, 0, 5.76, 0.18, 3.2, chalk);
      const a = 2.46,
        b = 1.25,
        f = sqrt(a * a - b * b);
      tube(curve((t) => [a * cos(TAU * t), 0.017, b * sin(TAU * t)], 150).slice(0, -1), 0.031, blue, true);
      for (const x of [-f, f]) rod([x, -0.02, 0], [x, 0.31, 0], 0.083, ink);
      const u = a * cos(1.3),
        v = b * sin(1.3);
      wire(
        [
          [-f, 0.15, 0],
          [u, 0.15, v],
          [f, 0.15, 0],
          [-f, 0.15, 0],
        ],
        orange,
        0.022,
      );
      rod([u, 0, v], [u + 0.23, 1.68, v + 0.25], 0.066, gold, 0.094);
      break;
    }
    case "projectile":
    case "car-vertical-throw": {
      const car = id !== "projectile";
      eye = [1, 1.9, 10];
      tracks();
      const pts = curve((t) => [-2.44 + t * 4.88, (car ? 1.03 : 0.18) + t * (1 - t) * (car ? 6 : 8.5), 0], 52);
      dash(pts, 0.024, blue);
      for (let i = 0; i <= 52; i += 13) ball(...pts[i], 0.175, i === 13 ? orange : glass(blue, 0.54));
      arrow(pts[13], [-0.44, pts[13][1] + (car ? 0.49 : 0.68), 0], teal, 0.041);
      if (car) trolley(-1.22, blue, true);
      else arrow(pts[13], [-1.22, pts[13][1] - 0.9, 0], orange);
      break;
    }
    case "pendulum":
    case "conical-pendulum": {
      const cone = id === "conical-pendulum";
      eye = cone ? [3, 4, 10] : [2, 1.4, 10];
      platform(4.1, 1.7);
      rod([-1.85, 0, -0.47], [-1.85, 2.9, -0.47], 0.073, iron);
      box(-0.79, 2.83, -0.47, 2.36, 0.16, 0.24, blue);
      rod([0, 2.79, -0.52], [0, 2.79, 0.12], 0.105, ink);
      const pose = (t) =>
        cone
          ? [1.26 * cos(t * TAU), 0.54, 1.26 * sin(t * TAU)]
          : [2.38 * sin(t * 1.42 - 0.71), 2.79 - 2.38 * cos(t * 1.42 - 0.71), 0];
      const end = pose(cone ? 0.115 : 0.92);
      dash(curve(pose, cone ? 70 : 44), 0.025, blue);
      dash(
        curve((t) => [0, 2.79 - t * 2.25, 0], 26),
        0.018,
        iron,
      );
      rod([0, 2.79, 0], end, 0.028, ink);
      ball(...end, 0.335, orange);
      if (!cone) ball(...pose(0.08), 0.33, glass(blue, 0.33));
      break;
    }
    case "double-spring":
    case "spring-horizontal": {
      tracks();
      box(-2.82, 0.62, 0, 0.26, 1.39, 1.28, iron);
      const dual = id === "double-spring";
      coil(-2.7, 0.55, 0, dual ? 2 : 2.86, 0.24, silver, dual ? 7 : 10, "x", 0.054);
      if (dual) {
        box(2.8, 0.62, 0, 0.26, 1.39, 1.28, iron);
        coil(0.63, 0.55, 0, 2.08, 0.24, silver, 7, "x", 0.054);
        box(0, 0.55, 0, 1.35, 1.1, 1, blue, 0.1);
        arrow([-0.98, 1.55, 0], [0.98, 1.55, 0], orange, 0.055);
      } else {
        trolley(0.97, blue);
        arrow([1, 1.05, 0], [2.57, 1.05, 0], orange, 0.06);
      }
      break;
    }
    case "spring-vertical":
    case "spring-oscillation": {
      const dual = id === "spring-oscillation";
      eye = [3, 1.6, 10];
      box(0, 2.98, 0, dual ? 3.46 : 2.4, 0.2, 0.81, ink);
      for (const x of dual ? [-0.86, 0.86] : [0]) {
        section(x, 2.86, 0, 0.18, iron);
        const lo = 1.05;
        coil(x, lo, 0, 2.85 - lo, 0.237, x < 0 ? copper : iron, 8, "y", 0.046);
        rod([x, lo, 0], [x, lo - 0.22, 0], 0.045, ink);
        if (!dual) bob(x, lo - 0.92, 0, 0.7, orange);
      }
      if (dual) {
        box(0, 0.5, 0, 2.39, 0.7, 0.88, blue);
        arrow([0, 0.78, 0.49], [0, 0.08, 0.49], orange, 0.045);
      } else arrow([0.76, 1.58, 0], [0.76, 0.34, 0], blue, 0.046);
      break;
    }
    case "galton-board": {
      eye = [2, 1.2, 10];
      box(0, 1.52, -0.26, 4.5, 3.26, 0.22, ink);
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < i + 2; j++) {
          const x = (j - (i + 1) / 2) * 0.472,
            y = 2.77 - i * 0.3;
          rod([x, y, -0.19], [x, y, 0.19], 0.049, silver);
        }
      for (let i = -4; i <= 4; i++) {
        box(0.47 * i, 0.29, 0, 0.039, 0.84, 0.45, silver);
        for (let j = 0; j < Math.round(4 * Math.exp(-((i + 0.5) ** 2) / 5)); j++) {
          ball(0.47 * i + 0.14, -0.009 + j * 0.174, 0, 0.091, orange);
          ball(0.47 * i + 0.33, -0.009 + j * 0.174, 0, 0.091, cyan);
        }
      }
      for (const [x, y] of [
        [0, 3.02],
        [0.24, 2.48],
        [-0.61, 1.67],
        [0.79, 1.35],
      ])
        ball(x, y, 0, 0.106, orange);
      break;
    }
    case "dice-roll": {
      function die(x, c, z, turn, spots) {
        rotate(
          () => {
            box(0, 0.72, 0, 1.44, 1.44, 1.44, c, 0.19);
            function face(n, position, rotation) {
              rotate(
                () => {
                  const coords =
                    n === 6
                      ? [
                          [-1, 0],
                          [1, 0],
                        ]
                      : n % 2
                        ? [[0, 0]]
                        : [];
                  if (n >= 2) coords.push([-1, 1], [1, -1]);
                  if (n >= 4) coords.push([-1, -1], [1, 1]);
                  for (const [u, v] of coords)
                    rod([u * 0.36, v * 0.36, -0.02], [u * 0.36, v * 0.36, 0.015], 0.096, c === chalk ? ink : chalk);
                },
                position,
                rotation,
              );
            }
            face(spots, [0, 0.72, 0.72], [0, 0, 0]);
            face(1, [0, 1.44, 0], [-PI / 2, 0, 0]);
            face(spots === 5 ? 3 : 2, [0.72, 0.72, 0], [0, PI / 2, 0]);
          },
          [x, 0, z],
          [0, turn, 0],
        );
      }
      die(-1.07, blue, -0.05, -0.25, 5);
      die(1.07, chalk, 0.08, 0.13, 3);
      break;
    }
    case "bowling": {
      eye = [4, 3.8, 10];
      box(0, -0.1, 0, 6, 0.19, 2.95, "#c78c56");
      for (let i = -1; i <= 1; i += 2) box(0, 0.02, i * 1.41, 6, 0.11, 0.14, ink);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j <= i; j++) {
          const x = 0.67 + 0.57 * i,
            z = (j - i / 2) * 0.65;
          const profile = [
            [0, 0],
            [0.18, 0],
            [0.24, 0.2],
            [0.195, 0.38],
            [0.101, 0.63],
            [0.095, 0.72],
            [0.135, 0.9],
            [0.085, 1],
            [0, 1.03],
          ].map((p) => new T.Vector2(...p));
          mesh(new T.LatheGeometry(profile, 32), [x, 0, z], chalk);
          ring(x, 0.675, z, 0.101, 0.026, red);
        }
      ball(-1.66, 0.52, 0.04, 0.52, blue);
      for (const [x, z] of [
        [-0.12, 0],
        [0.13, 0],
        [0, 0.21],
      ])
        ball(-1.66 + x, 0.993, z, 0.07, ink);
      break;
    }
    case "ladder": {
      eye = [3, 2.6, 10];
      platform(4.1, 1.76);
      box(-1.51, 1.42, 0, 0.2, 2.96, 1.75, silver);
      for (const z of [-0.38, 0.38]) rod([1.41, 0.07, z], [-1.34, 2.51, z], 0.066, blue);
      for (let j = 1; j <= 8; j++)
        rod([1.41 - j * 0.305, 0.07 + j * 0.271, -0.38], [1.41 - j * 0.305, 0.07 + j * 0.271, 0.38], 0.061, ink);
      arrow([0, 1.37, 0.44], [0, 0.34, 0.44], orange, 0.047);
      break;
    }
    case "inclined-block":
    case "rolling-motion":
    case "mechanical-energy": {
      const roll = id === "rolling-motion",
        energy = id === "mechanical-energy";
      const a = -0.39;
      eye = [3, 2.7, 10];
      platform(5.9, 1.75);
      rod([-2.41, 0, 0], [-2.41, 2, 0], 0.105, iron);
      rotate(
        () => {
          box(0, -0.09, 0, 5.38, 0.18, 1.54, iron);
          if (roll) {
            rod([-0.57, 0.63, -0.44], [-0.57, 0.63, 0.44], 0.63, blue);
            rod([-0.57, 0.63, 0.438], [-0.57, 0.63, 0.465], 0.53, silver);
            box(-0.57, 0.88, 0.47, 0.068, 0.57, 0.043, orange);
            rod([-0.57, 0.63, 0.466], [-0.57, 0.63, 0.49], 0.076, ink);
          } else if (energy) {
            for (const x of [-2.08, 0, 2.08]) ball(x, 0.33, 0, 0.33, x === 0 ? orange : glass(blue, 0.52));
          } else box(-0.52, 0.45, 0, 1.28, 0.9, 1.04, blue, 0.07);
          arrow([0.32, 0.55, 0], [1.96, 0.55, 0], orange, 0.052);
        },
        [0, 1.12, 0],
        [0, 0, a],
      );
      if (!roll && !energy) arrow([-0.33, 1.78, 0.57], [-0.33, 0.54, 0.57], teal, 0.052);
      break;
    }
    case "center-of-mass-disk": {
      eye = [2.9, 2.4, 10];
      const disk = new T.Shape(),
        hole = new T.Path();
      disk.absarc(0, 0, 1.55, 0, TAU, false);
      hole.absarc(0.75, 0, 0.665, 0, TAU, true);
      disk.holes.push(hole);
      mesh(
        new T.ExtrudeGeometry(disk, {
          depth: 0.19,
          curveSegments: 80,
          bevelThickness: 0.02,
          bevelSize: 0.02,
          bevelSegments: 3,
        }),
        [0, 1.69, 0],
        blue,
      );
      const x = (-0.75 * 0.665 ** 2) / (1.55 ** 2 - 0.665 ** 2);
      wire(
        [
          [-1.46, 1.69, 0.24],
          [0.08, 1.69, 0.24],
        ],
        silver,
        0.015,
      );
      ball(x, 1.69, 0.25, 0.105, orange);
      arrow([x, 1.54, 0.25], [x, 0.38, 0.25], orange, 0.054);
      break;
    }
    case "rod-tension": {
      box(-2, 1.33, 0, 0.25, 2.94, 0.84, silver);
      box(0.05, 0.91, 0, 3.97, 0.14, 0.28, blue);
      rod([-1.86, 2.65, 0], [1.96, 0.98, 0], 0.026, ink);
      for (const [x, y] of [
        [-1.85, 2.65],
        [-1.85, 0.91],
        [1.97, 0.91],
      ])
        rod([x, y, -0.2], [x, y, 0.2], 0.113, iron);
      rod([0.78, 0.94, 0], [0.78, 0.34, 0], 0.026, ink);
      bob(0.78, -0.19, 0, 0.45);
      arrow([1.65, 1.28, 0.03], [0.36, 1.84, 0.03], teal, 0.045);
      break;
    }
    case "pulley-work":
    case "coupled-pulley-dynamics": {
      eye = [2, 1, 10];
      const coupled = id === "coupled-pulley-dynamics";
      box(0, 3.91, 0, 3.3, 0.19, 0.9, ink);
      if (!coupled) {
        pulley(0.51, 3.01, 0, 0.56);
        pulley(-0.61, 1.73, 0, 0.56);
        rod([0.51, 3.88, -0.22], [0.51, 3.03, -0.22], 0.075, silver);
        wire(
          [
            [-1.17, 3.91, 0],
            [-1.17, 1.73, 0],
          ],
          gold,
        );
        wire(
          [
            [-0.05, 1.73, 0],
            [-0.05, 3.01, 0],
          ],
          gold,
        );
        rod([1.07, 3, 0], [1.07, 1.18, 0], 0.048, gold);
        ring(0.51, 3.01, 0, 0.56, 0.049, gold, "z", PI);
        ring(-0.61, 1.73, 0, 0.56, 0.049, gold, "z", PI).rotation.z = PI;
        rod([-0.61, 1.73, 0.21], [-0.61, 0.78, 0.21], 0.065, iron);
        bob(-0.61, 0.08, 0.2, 0.64);
        arrow([1.07, 1.2, 0], [1.07, 0.28, 0], orange, 0.087);
      } else {
        box(0, 3.4, -0.22, 0.23, 1.28, 0.19, silver);
        pulley(0, 2.66, 0, 0.84);
        ring(0, 2.66, 0, 0.84, 0.05, gold, "z", PI);
        for (const k of [-1, 1]) {
          const y = k === 1 ? 0.06 : 0.84;
          rod([0.84 * k, 2.67, 0], [0.84 * k, y + 0.65, 0], 0.045, gold);
          bob(0.84 * k, y, 0, k > 0 ? 0.86 : 0.53, k > 0 ? orange : blue);
          arrow([1.43 * k, y + 0.66 + 0.49 * k, 0], [1.43 * k, y + 0.66 - 0.49 * k, 0], teal, 0.052);
        }
      }
      break;
    }
    case "resultant-velocity": {
      eye = [1, 9, 7];
      box(0, -0.13, 0, 5.6, 0.17, 3.14, "#428caf");
      for (const k of [-1, 1]) box(0, 0, k * 1.63, 5.63, 0.24, 0.19, ink);
      for (const z of [-0.8, 0.08, 1.05]) arrow([-2.49, 0.04, z], [-1.32, 0.04, z], chalk, 0.04);
      const hull = new T.Shape();
      hull.moveTo(-0.45, -0.67);
      hull.lineTo(0.45, -0.67);
      hull.lineTo(0.45, 0.38);
      hull.lineTo(0, 0.97);
      hull.lineTo(-0.45, 0.38);
      mesh(
        new T.ExtrudeGeometry(hull, { depth: 0.26, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 }),
        [-0.47, 0, 0.48],
        orange,
      ).rotation.x = -PI / 2;
      box(-0.47, 0.33, 0.59, 0.62, 0.16, 0.7, chalk);
      box(-0.47, 0.44, 0.52, 0.55, 0.1, 0.39, ink);
      arrow([-0.47, 0.5, 0.53], [1.65, 0.5, 0.53], red, 0.046);
      arrow([-0.47, 0.5, 0.53], [-0.47, 0.5, -1.29], blue, 0.046);
      arrow([-0.47, 0.5, 0.53], [1.65, 0.5, -1.29], gold, 0.057);
      break;
    }
    case "loop-coaster": {
      eye = [3, 2.3, 10];
      platform(6.7, 1.83);
      for (const z of [-0.27, 0.27]) {
        const pts = [
          [-3.17, 2.67, z - 0.44],
          [-2.58, 1.23, z - 0.44],
          [-1.64, 0.38, z - 0.44],
          [-0.61, 0.28, z - 0.44],
        ];
        for (const [i, p] of curve(
          (t) => [0.79 + 1.13 * sin(TAU * t), 1.41 - 1.13 * cos(TAU * t), z - 0.44 + t * 0.88],
          100,
        ).entries())
          pts.push(p);
        pts.push([2.21, 0.32, z + 0.44], [3.13, 0.55, z + 0.44]);
        tube(pts, 0.069, blue);
      }
      for (const [x, y, z] of [
        [-3.15, 2.64, -0.44],
        [-1.6, 0.35, -0.44],
        [2.78, 0.39, 0.44],
      ])
        rod([x, 0, z], [x, y, z], 0.09, iron);
      ball(0.79, 2.3, 0, 0.316, orange);
      arrow([1.31, 2.95, 0], [0.1, 2.95, 0], orange, 0.048);
      break;
    }
    case "reverse-belt": {
      eye = [3.75, 4.8, 10];
      box(0, 0.38, 0, 5, 0.6, 1.85, rubber);
      for (let i = -1; i <= 1; i += 2) {
        rod([2.42 * i, 0.38, -0.96], [2.42 * i, 0.38, 0.96], 0.3, iron);
        rod([2.42 * i, 0.38, 0.96], [2.42 * i, 0.38, 1.01], 0.15, silver);
      }
      for (let j = -7; j <= 7; j++) box(j * 0.329, 0.69, 0, 0.3, 0.052, 1.82, iron);
      for (const [x, z, c] of [
        [-0.78, 0.39, orange],
        [0.67, -0.34, cyan],
        [1.65, 0.32, blue],
      ]) {
        rod([x, 0.73, z], [x, 1.19, z], 0.22, c, 0.13);
        ball(x, 1.38, z, 0.214, c);
      }
      arrow([-0.72, 1.9, 0], [1.07, 1.9, 0], orange, 0.056);
      arrow([0.93, 0.31, 0.96], [-1.26, 0.31, 0.96], chalk, 0.051);
      break;
    }
    case "force-and-motion":
    case "non-inertial-frame": {
      tracks();
      if (id === "non-inertial-frame") {
        trolley(0, blue, true);
        box(0, 1.61, 0, 1.28, 0.1, 0.24, iron);
        rod([0.58, 0.46, -0.29], [0.58, 1.63, 0], 0.05, iron);
        rod([0, 1.6, 0], [-0.46, 0.97, 0.26], 0.026, ink);
        ball(-0.46, 0.97, 0.26, 0.154, orange);
        arrow([-1, 1.1, 0], [-2.3, 1.1, 0], teal, 0.06);
      } else {
        box(-0.65, 0.63, 0, 1.42, 1.26, 1.16, blue, 0.07);
        arrow([-0.79, 0.49, 0.65], [-2.24, 0.49, 0.65], teal, 0.05);
        arrow([-0.65, 0.88, 0.65], [-0.65, 1.94, 0.65], gold, 0.05);
      }
      arrow([0.5, 0.71, 0], [2.44, 0.71, 0], orange, 0.068);
      break;
    }
    case "rigid-body-rotation":
    case "rigid-equilibrium":
    case "angular-momentum": {
      const turn = id !== "rigid-equilibrium";
      if (turn) {
        eye = [2, 6.2, 10];
        section(0, 0.03, 0, 1.2, ink);
        rod([0, 0.05, 0], [0, 1.09, 0], 0.145, silver);
        section(0, 1.05, 0, 1.79, blue);
        ring(0, 1.24, 0, 2.03, 0.044, teal, "y", PI * 1.41);
        arrow([2.03, 1.24, 0], [2.03, 1.24, -0.58], teal, 0.058);
        if (id === "angular-momentum") {
          box(0, 1.28, 0, 4.9, 0.2, 0.33, iron);
          for (const k of [-1, 1]) ball(k * 2, 1.33, 0, 0.39, orange);
        } else arrow([1.41, 1.3, 1.18], [2.1, 1.3, 0.35], orange, 0.076);
      } else {
        platform(6, 1.47);
        rod([0, 0, 0], [0, 1.21, 0], 0.52, iron, 0.09);
        box(0, 1.29, 0, 5.67, 0.18, 0.64, blue);
        rod([0, 1.27, -0.4], [0, 1.27, 0.4], 0.17, silver);
        for (const [x, h] of [
          [-2.14, 0.48],
          [1.07, 0.96],
        ]) {
          box(x, 1.4 + h / 2, 0, 0.67, h, 0.63, orange);
          arrow([x, 1.42, 0.5], [x, 1.42 - h * 1.3, 0.5], red, 0.041);
        }
      }
      break;
    }
    case "collision-2d": {
      eye = [1, 9, 7];
      box(0, -0.16, 0, 5.77, 0.24, 3.5, "#27786c");
      for (const x of [-2.85, 2.85]) box(x, 0.01, 0, 0.17, 0.28, 3.7, ink);
      for (const z of [-1.77, 1.77]) box(0, 0.01, z, 5.72, 0.28, 0.16, ink);
      ball(-0.41, 0.385, 0.17, 0.42, chalk);
      ball(0.36, 0.385, -0.18, 0.42, orange);
      arrow([-2.37, 0.47, 0.17], [-0.94, 0.47, 0.17], silver, 0.054);
      arrow([0.78, 0.43, -0.36], [2.16, 0.43, -1.03], orange, 0.056);
      arrow([-0.17, 0.43, 0.63], [0.31, 0.43, 1.43], chalk, 0.047);
      break;
    }
    case "air-resistance": {
      eye = [3, 2.3, 10];
      ball(-0.25, 0.77, 0, 0.68, blue);
      for (let i = -3; i <= 3; i++) {
        if (!i) continue;
        const z = (i % 2) * 0.12;
        tube(
          curve((t) => [-0.25 + i * (0.47 + (0.53 * Math.exp(-((t - 0.5) ** 2) * 20)) / abs(i)), t * 3.4 - 0.9, z]),
          0.024,
          silver,
        );
      }
      arrow([-0.25, 0.77, 0.7], [-0.25, -0.87, 0.7], orange, 0.054);
      arrow([-0.25, 0.77, 0.7], [-0.25, 2.04, 0.7], teal, 0.054);
      break;
    }
    case "banked-curve": {
      eye = [4, 6, 10];
      for (let i = 0; i <= 46; i++) {
        const a = (i / 46 - 0.5) * 1.69;
        rotate(
          () => {
            box(0, 0, 0, 0.22, 0.18, 1.78, iron);
            if (i % 6 < 4) box(0, 0.102, 0, 0.22, 0.022, 0.05, chalk);
          },
          [3.15 * sin(a), 0, 3.15 * cos(a) - 2.37],
          [-0.32, a, 0],
        );
      }
      rotate(() => trolley(0, blue, true), [0, 0.098, 0.78], [-0.32, 0, 0]);
      arrow([0, 0.85, 0.78], [0, 1.95, -0.06], orange, 0.058);
      break;
    }
    case "wave":
    case "string-standing-wave":
    case "wave-reflection":
    case "wave-transmission":
    case "beats":
    case "wave-packet": {
      eye = [0.68, 1.6, 10];
      rail([-2.9, 0, 0], [2.9, 0, 0], silver, 0.022);
      if (id === "string-standing-wave") {
        for (const k of [-1, 1]) {
          box(k * 2.86, 0, 0, 0.19, 2.14, 0.56, ink);
          ball(k * 2.79, 0, 0, 0.12, orange);
          wave(-2.77, 0, 0, 5.54, k * 0.94, 1.5, k === 1 ? blue : glass(cyan, 0.52), 0, 0.05);
        }
        ball(-0.923, 0, 0, 0.102, orange);
        ball(0.923, 0, 0, 0.102, orange);
      } else if (id === "wave-reflection") {
        box(2.76, 0, 0, 0.27, 2.56, 0.68, iron);
        tube(
          curve((t) => [
            -2.76 + 5.38 * t,
            1.21 * (Math.exp(-((t - 0.68) ** 2) * 153) - Math.exp(-((t - 0.26) ** 2) * 153)),
            0,
          ]),
          0.058,
          blue,
        );
        arrow([0.23, 1.37, 0], [1.94, 1.37, 0], orange, 0.053);
        arrow([-0.65, -1.36, 0], [-2.31, -1.36, 0], teal, 0.053);
      } else if (id === "wave-transmission") {
        wave(-2.89, 0, 0, 2.89, 0.88, 1, blue, 0, 0.041);
        wave(0, 0, 0, 2.89, 0.46, 2, orange, 0, 0.089);
        ball(0, 0, 0, 0.129, ink);
        dash(
          curve((t) => [0, -1.12 + t * 2.26, 0], 15),
          0.023,
          ink,
        );
        arrow([0.32, 0.87, 0], [1.64, 0.87, 0], orange);
        arrow([-2.54, 1.17, 0], [-0.39, 1.17, 0], blue);
      } else if (id === "wave") {
        wave(-2.83, 0, 0, 5.66, 0.88, 2, blue, 0, 0.061);
        for (let i = 1; i < 16; i += 2) {
          const x = -2.83 + (5.66 * i) / 16,
            y = 0.88 * sin((i * PI) / 4);
          rod([x, 0, 0], [x, y, 0], 0.019, silver);
          ball(x, y, 0, 0.082, cyan);
        }
        ball(0.707, 0.88, 0, 0.157, orange);
        arrow([0.13, 1.31, 0], [2.16, 1.31, 0], orange, 0.051);
      } else {
        const beats = id === "beats";
        const envelope = (t) => (beats ? Math.cos(TAU * t) : Math.exp(-((t - 0.48) ** 2) * 15));
        tube(
          curve((t) => [-2.95 + t * 5.9, envelope(t) * sin(TAU * t * (beats ? 8 : 6)), 0], 430),
          0.047,
          blue,
        );
        for (const k of [-1, 1])
          tube(
            curve((t) => [-2.95 + 5.9 * t, k * envelope(t), 0]),
            0.022,
            orange,
          );
        if (!beats) {
          arrow([-0.86, 1.27, 0], [1.56, 1.27, 0], teal);
          arrow([0.04, -1.21, 0], [1.19, -1.21, 0], blue);
        }
      }
      break;
    }
    case "circular-wave": {
      eye = [0.7, 2, 10];
      ring(-1.91, 0, 0, 1.025, 0.041, blue, "z");
      rail([-3, 0, 0], [3, 0, 0], silver, 0.025);
      rail([-0.51, -1.31, 0], [-0.51, 1.31, 0], iron);
      const x = -1.91 + 1.025 * cos(0.91),
        y = 1.025 * sin(0.91);
      wave(-0.51, 0, 0, 3.6, 1.025, 1.48, teal, 0.91, 0.05);
      rod([-1.91, 0, 0], [x, y, 0], 0.043, orange);
      ball(x, y, 0, 0.141, orange);
      ball(-0.51, y, 0, 0.14, orange);
      dash(
        curve((t) => [x + (-0.51 - x) * t, y, 0], 8),
        0.026,
        ink,
      );
      break;
    }
    case "air-column-resonance": {
      eye = [5, 2, 10];
      rod([-2.54, 0, 0], [2.45, 0, 0], 0.87, glass(cyan, 0.19), 0.87, true);
      rod([-2.61, 0, 0], [-2.47, 0, 0], 0.89, iron);
      for (const x of [-2.48, 2.45]) ring(x, 0, 0, 0.87, 0.054, silver, "x");
      for (let i = 0; i < 13; i++)
        for (let j = 0; j < 9; j++) {
          const u = (i + 0.3 + 0.24 * sin(i * 2 + j * 1.61)) / 12.8,
            f = 0.78 * j + i * 0.3;
          const r = 0.54 * (0.7 + 0.38 * sin(i * 7 + j * 11));
          ball(-2.37 + u * 4.9 - 0.36 * sin(1.5 * PI * u), r * cos(f), r * sin(f), 0.091, i < 4 ? orange : blue);
        }
      arrow([2.52, 0, 0], [3.64, 0, 0], orange, 0.062);
      tube(
        curve((t) => [-2.5 + 4.95 * t, -1.42 - 0.4 * sin(1.5 * PI * t), 0]),
        0.039,
        blue,
      );
      rod([-2.5, -1.42, 0], [2.45, -1.42, 0], 0.018, iron);
      break;
    }
    case "interference-general":
    case "doppler-effect": {
      const moving = id === "doppler-effect";
      eye = moving ? [2, 7, 10] : [1, 12, 9];
      if (moving) {
        for (let i = 1; i <= 5; i++) {
          ring(0.52 - i * 0.293, 0, 0, i * 0.494, 0.036, blue);
          const o = ring(0.52 - i * 0.293, 0, 0, i * 0.494, 0.018, glass(cyan, 0.59), "z", PI);
          o.scale.y = 0.72;
        }
        ball(0.52, 0, 0, 0.27, orange);
        arrow([0.54, 0.47, 0], [1.87, 0.47, 0], orange, 0.056);
        section(2.58, 0, 0, 0.3, iron);
        rod([2.58, 0, 0], [2.58, 0.7, 0], 0.073, ink);
        ball(2.58, 0.85, 0, 0.24, teal);
      } else {
        for (const k of [-1, 1]) {
          ball(1.22 * k, 0, 0, 0.21, k > 0 ? orange : blue);
          for (let j = 1; j <= 5; j++) ring(1.22 * k, k * 0.045, 0, j * 0.413, 0.041, k > 0 ? orange : blue);
        }
      }
      break;
    }
    case "huygens-diffraction":
    case "young-experiment":
    case "diffraction-grating": {
      eye = [3, 10, 8];
      const single = id === "huygens-diffraction",
        n = single ? 1 : id === "young-experiment" ? 2 : 6;
      const x = -0.99;
      for (let i = 0; i < 4; i++) rod([-3.01 + i * 0.51, 0.2, -1.54], [-3.01 + i * 0.51, 0.2, 1.54], 0.033, cyan);
      for (let j = 0; j <= n; j++) {
        const a = j === 0 ? -1.77 : (j - 1 - (n - 1) * 0.5) * (2 / n) + 0.118;
        const b = j === n ? 1.77 : (j - (n - 1) * 0.5) * (2 / n) - 0.118;
        box(x, 0.25, (a + b) / 2, 0.15, 0.74, b - a, ink);
      }
      for (let j = 0; j < n; j++) {
        const z = (j - (n - 1) * 0.5) * (2 / n);
        ball(x, 0.28, z, 0.089, orange);
        if (n <= 2) {
          for (let k = 1; k <= 6; k++) {
            const a = Math.min(1.41, Math.asin(Math.min(1, 1.82 / (0.55 * k))));
            tube(
              curve((t) => [
                x + 0.55 * k * cos((2 * t - 1) * a),
                0.24 + j * 0.071,
                z + 0.55 * k * sin((2 * t - 1) * a),
              ]),
              0.026,
              j ? blue : teal,
            );
          }
        } else {
          for (const dz of [0, 0.88, -0.88])
            rod([x, 0.22, z], [2.68, 0.22, z + dz], 0.014, dz === 0 ? blue : orange);
        }
      }
      if (n > 1) {
        box(2.71, 0.36, 0, 0.12, 0.86, 4.04, ink);
        for (let i = -4; i <= 4; i++)
          box(2.745, 0.799, i * 0.464, 0.11, 0.065, 0.108, shine(n > 2 ? orange : cyan));
      }
      break;
    }
    case "light-rgb": {
      eye = [0, 1, 10];
      space = true;
      for (let i = 0; i < 3; i++) {
        const a = PI / 2 + (i * TAU) / 3;
        const c = [0xff0000, 0x00ff00, 0x0000ff][i];
        mesh(
          new T.CircleGeometry(1.17, 72),
          [0.85 * cos(a), 0.85 * sin(a), 0],
          new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
        );
        const x = i === 1 ? -2.34 : i === 2 ? 2.34 : 0;
        const y = i === 0 ? 2.28 : -0.93;
        rod([x, y, 0], [x, y, 0.52], 0.34, iron);
        ring(x, y, 0.52, 0.305, 0.042, silver, "z");
        rod([x, y, 0.52], [x, y, 0.54], 0.271, shine(c));
      }
      break;
    }
    case "air-wedge-interference":
    case "thin-film-interference":
    case "newton-rings": {
      const rings = id === "newton-rings",
        wedge = id === "air-wedge-interference";
      eye = rings ? [2, 8.4, 10] : [4, 5, 10];
      const w = rings ? 4.72 : 5.43,
        depth = rings ? 3.73 : 2.62;
      box(0, -0.123, 0, w, 0.24, depth, glass(blue, 0.55));
      if (rings) {
        box(0, 0.02, 0, w, 0.09, depth, ink);
        for (let j = 1; j < 12; j++) ring(0, 0.078, 0, 0.472 * sqrt(j), 0.031, shine("#49cf86"));
        const dome = ball(0, 0.76, 0, 1.68, glass(cyan, 0.18));
        dome.scale.y = 0.408;
        ring(0, 0.76, 0, 1.68, 0.041, silver);
      } else if (wedge) {
        box(0, 0.47, 0, w, 0.17, depth, glass(cyan, 0.34)).rotation.z = 0.136;
        rod([2.33, 0.39, -1.28], [2.33, 0.39, 1.28], 0.35, copper);
        for (let j = -5; j <= 5; j++) box(0.413 * j, 0.04, 0, 0.178, 0.053, depth, j % 2 ? ink : teal);
        for (const x of [-1.5, -0.29, 1]) arrow([x, 1.97, 0], [x, 1.03, 0], orange, 0.036);
      } else {
        box(0, 0.19, 0, w, 0.39, depth, glass(teal, 0.3));
        wire(
          [
            [-2.49, 2.16, 0],
            [-0.96, 0.39, 0],
            [0.57, 2.16, 0],
          ],
          orange,
          0.044,
        );
        wire(
          [
            [-0.96, 0.39, 0],
            [-0.72, 0, 0],
            [-0.48, 0.39, 0],
            [1.05, 2.16, 0],
          ],
          blue,
          0.044,
        );
        arrow([0.2, 1.74, 0], [0.57, 2.16, 0], orange);
        arrow([0.68, 1.74, 0], [1.05, 2.16, 0], blue);
      }
      break;
    }
    case "refraction": {
      eye = [2, 2.5, 10];
      box(0, -0.66, 0, 5.1, 1.32, 1.99, glass(blue, 0.35));
      dash(
        curve((t) => [0, -1.48 + 3.36 * t, 0], 24),
        0.021,
        iron,
      );
      wire(
        [
          [-2.27, 1.51, 0],
          [0, 0, 0],
          [0.92, -1.25, 0],
        ],
        orange,
        0.048,
      );
      arrow([-0.86, 0.57, 0], [0, 0, 0], orange, 0.05);
      arrow([0.44, -0.6, 0], [0.92, -1.25, 0], orange, 0.05);
      arrow([0, 0, 0], [2.27, 1.51, 0], teal, 0.034);
      break;
    }
    case "convex-lens":
    case "spherical-mirror": {
      const lens = id === "convex-lens";
      eye = [2.9, 1.03, 10];
      const x = lens ? 0 : 2;
      rail([-3, 0, 0], [2.78, 0, 0], silver, 0.018);
      if (lens) {
        const optic = ball(0, 0, 0, 1.24, glass(cyan, 0.34));
        optic.scale.x = 0.255;
        ring(0, 0, 0, 1.24, 0.037, blue, "x");
      } else {
        const a = 0.54;
        const geo = new T.SphereGeometry(2.52, 72, 30, 0, TAU, 0, a);
        mesh(geo, [-0.52, 0, 0], mat(silver, { side: T.DoubleSide, metalness: 0.88 })).rotation.z = -PI / 2;
        ring(-0.52 + 2.52 * cos(a), 0, 0, 2.52 * sin(a), 0.046, blue, "x");
      }
      const from = lens ? -2.48 : -2.64,
        h = 0.91;
      const u = x - from,
        F = lens ? 1.18 : 1.26,
        v = (u * F) / (u - F);
      const to = lens ? x + v : x - v,
        y = (-h * v) / u;
      arrow([from, 0, 0], [from, h, 0], blue, 0.062);
      arrow([to, 0, 0], [to, y, 0], orange, 0.052);
      wire(
        [
          [from, h, 0],
          [lens ? x : 1.83, h, 0],
          [to, y, 0],
        ],
        orange,
        0.024,
      );
      wire(
        [
          [from, h, 0],
          [x, 0, 0],
          [to, y, 0],
        ],
        teal,
        0.024,
      );
      ball(x - F, 0, 0, 0.071, red);
      if (lens) ball(F, 0, 0, 0.071, red);
      break;
    }
    case "prism-dispersion": {
      eye = [2.8, 3.5, 10];
      space = true;
      const shape = new T.Shape();
      shape.moveTo(-1.17, -0.95);
      shape.lineTo(0, 1.15);
      shape.lineTo(1.17, -0.95);
      shape.closePath();
      mesh(
        new T.ExtrudeGeometry(shape, { depth: 1.64, bevelThickness: 0.02, bevelSize: 0.025, bevelSegments: 2 }),
        [0, 0, -0.82],
        glass(cyan, 0.28),
      );
      for (const z of [-0.83, 0.83])
        wire(
          [
            [-1.17, -0.95, z],
            [0, 1.15, z],
            [1.17, -0.95, z],
            [-1.17, -0.95, z],
          ],
          silver,
          0.025,
        );
      for (const [x, y] of [
        [-1.17, -0.95],
        [0, 1.15],
        [1.17, -0.95],
      ])
        rod([x, y, -0.84], [x, y, 0.84], 0.025, silver);
      wire(
        [
          [-3.46, -0.72, 0],
          [-0.61, 0.05, 0],
          [0.61, 0.05, 0],
        ],
        shine(chalk),
        0.054,
      );
      ["#ff4435", "#f78d13", "#f2c715", "#1acc67", "#30b8ff", "#5872ff", "#a75ce3"].forEach((c, i) => {
        rod([0.61, 0.05, 0], [3.52, -0.39 - i * 0.223, 0], 0.038, shine(c));
      });
      break;
    }
    case "polarization": {
      eye = [5, 3, 10];
      for (const x of [-1, 1]) {
        rotate(
          () => {
            ring(0, 0, 0, 1.03, 0.066, iron, "x");
            for (let i = -4; i <= 4; i++) {
              const z = 0.21 * i,
                h = sqrt(1.06 - z * z);
              rod([0, -h, z], [0, h, z], 0.031, ink);
            }
          },
          [x, 0, 0],
          [x < 0 ? 0 : PI / 4, 0, 0],
        );
      }
      wave(-3.46, 0, 0, 4.46, 0.72, 3, blue, 0, 0.054);
      rotate(() => wave(0, 0, 0, 2.46, 0.72 / sqrt(2), 1.65, orange, 0, 0.053), [1, 0, 0], [PI / 4, 0, 0]);
      break;
    }
    case "sound-intensity": {
      eye = [4, 2.23, 10];
      box(-2.08, 0, 0, 0.78, 1.92, 1.63, ink, 0.08);
      rod([-1.69, 0, 0], [-1.32, 0, 0], 0.68, iron, 0.29);
      ring(-1.63, 0, 0, 0.72, 0.078, rubber, "x");
      ball(-1.34, 0, 0, 0.33, blue);
      for (let i = 1; i <= 4; i++) {
        for (const a of [0, PI / 3, (2 * PI) / 3]) {
          rotate(
            () =>
              tube(
                curve((t) => [i * 0.97 * cos((t - 0.5) * 0.98), i * 0.97 * sin((t - 0.5) * 0.98), 0]),
                0.027,
                cyan,
              ),
            [-1.33, 0, 0],
            [a, 0, 0],
          );
        }
        ring(i * 0.97 * cos(0.49) - 1.33, 0, 0, i * 0.97 * sin(0.49), 0.036, blue, "x");
      }
      arrow([-1, 0, 0], [3.21, 0, 0], orange, 0.051);
      break;
    }
    case "forced-resonance": {
      eye = [4, 3, 10];
      platform(5.5, 1.4);
      for (let i = -2; i <= 2; i++) {
        const height = 0.55 + 1.33 * Math.exp(-i * i * 1.26);
        rod([i, 0, 0], [i, 0.17, 0], 0.322, iron);
        coil(i, 0.15, 0, height, 0.17, silver, 5, "y", 0.033);
        ball(i, 0.32 + height, 0, 0.282, i ? blue : orange);
      }
      tube(
        curve((t) => [-2.3 + 4.6 * t, 1.32 + 1.34 * Math.exp(-((t - 0.5) ** 2) * 26), 0]),
        0.034,
        orange,
      );
      break;
    }
    case "gas-molecule":
    case "ideal-gas-process":
    case "brownian-diffusion":
    case "entropy-process": {
      const piston = id === "ideal-gas-process",
        walk = id === "brownian-diffusion",
        mix = id === "entropy-process";
      const hw = piston ? 1.33 : 2.31,
        depth = 1.03,
        ht = piston ? 1.98 : 1.84;
      box(0, -0.089, 0, hw * 2 + 0.13, 0.18, 2 * depth + 0.14, iron);
      for (const z of [-depth, depth]) {
        box(0, ht * 0.5, z, hw * 2, ht, 0.04, glass(cyan, 0.12));
        rod([-hw, ht, z], [hw, ht, z], 0.035, silver);
        for (const x of [-hw, hw]) rod([x, 0, z], [x, ht, z], 0.036, iron);
      }
      for (const x of [-hw, hw]) {
        box(x, ht * 0.5, 0, 0.035, ht, depth * 2, glass(cyan, 0.15));
        rod([x, ht, -depth], [x, ht, depth], 0.036, iron);
      }
      if (piston) {
        box(0, ht, 0, hw * 2 + 0.06, 0.18, depth * 2 + 0.06, blue);
        rod([0, ht, 0], [0, ht + 0.55, 0], 0.261, silver);
        box(0, ht + 0.57, 0, 1.33, 0.16, 1.23, iron);
        arrow([1.87, ht + 0.58, 0], [1.87, ht - 0.57, 0], orange, 0.065);
      }
      if (mix) {
        box(0, ht * 0.96, 0, 0.08, ht, 2 * depth, glass(iron, 0.48));
        arrow([0, ht + 0.44, 0], [0, ht + 1.41, 0], teal, 0.05);
      }
      let seed = 127;
      const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      const locations = [];
      for (let i = 1; i < (walk ? 86 : piston ? 24 : 37); i++) {
        let x, y, z;
        for (let j = 0; j < 120; j++) {
          x = (2 * random() - 1) * (hw - 0.19);
          y = 0.16 + random() * (ht - 0.35);
          z = (2 * random() - 1) * (depth - 0.16);
          if (locations.every((p) => Math.hypot(p[0] - x, p[1] - y, p[2] - z) > (walk ? 0.18 : 0.38))) break;
        }
        locations.push([x, y, z]);
        const c = mix ? (x > 0.14 || i % 7 === 0 ? orange : blue) : i % 4 === 0 && !walk ? orange : blue;
        ball(x, y, z, walk ? 0.063 : 0.135, c);
        if (!walk && !mix && !piston && i % 8 === 1)
          arrow([x, y, z], [x - 0.29, y + (i % 3 ? 0.32 : -0.28), z + 0.21], c, 0.025);
      }
      if (walk) {
        const pts = [
          [-1.98, 0.52, 0.63],
          [-1.33, 0.84, 0.26],
          [-1.63, 1.52, 0.51],
          [-0.94, 1.28, 0.38],
          [-0.6, 0.35, 0.64],
          [0.07, 0.64, 0.17],
          [-0.17, 1.29, 0.47],
          [0.49, 1.17, 0.15],
          [0.67, 0.74, 0.68],
          [1.46, 1.32, 0.32],
        ];
        wire(pts, orange, 0.034);
        ball(...pts.at(-1), 0.318, orange);
      }
      break;
    }
    case "heat-engine": {
      eye = [3, 2, 10];
      for (const k of [-1, 1]) box(-0.61, k * 1.43, 0, 3.56, 0.37, 1.04, k === 1 ? red : blue);
      pulley(-0.61, 0, 0, 0.64);
      rod([-0.61, 0, 0.22], [-0.61, 0, 0.48], 0.16, silver);
      arrow([-0.61, 1.25, 0], [-0.61, 0.62, 0], red, 0.11);
      arrow([-0.61, -0.62, 0], [-0.61, -1.25, 0], blue, 0.084);
      arrow([0.1, 0, 0], [2.34, 0, 0], orange, 0.105);
      break;
    }
    case "calorimetry":
    case "newton-cooling": {
      const mix = id === "calorimetry";
      const vessel = (x, c, level) => {
        rod([x, 0.04, 0], [x, 1.68, 0], 0.701, glass(cyan, 0.16), 0.701, true);
        rod([x, 0.05, 0], [x, level, 0], 0.667, glass(c, 0.72));
        ring(x, level, 0, 0.661, 0.02, c);
        for (const y of [0.061, 1.67]) ring(x, y, 0, 0.69, 0.036, silver);
        for (let i = 1; i <= 5; i++) rod([x - 0.135, i * 0.27, 0.69], [x + 0.095, i * 0.27, 0.69], 0.016, ink);
        const u = x + 0.29;
        rod([u, 0.26, 0.17], [u, 2.53, 0.17], 0.085, silver);
        rod([u, 0.26, 0.237], [u, c === blue ? 1.03 : 2.06, 0.237], 0.045, red);
        ball(u, 0.31, 0.22, 0.134, red);
      };
      if (mix) {
        vessel(-1.37, orange, 1.31);
        vessel(1.37, blue, 0.91);
        arrow([-0.64, 0.99, 0], [0.57, 0.99, 0], orange, 0.058);
      } else {
        vessel(-1.52, orange, 1.21);
        wire(
          [
            [-0.34, 2.33, 0],
            [-0.34, 0.19, 0],
            [2.92, 0.19, 0],
          ],
          iron,
          0.029,
        );
        dash(
          curve((t) => [-0.34 + 3.26 * t, 0.53, 0], 30),
          0.016,
          blue,
        );
        tube(
          curve((t) => [-0.34 + 3.26 * t, 0.53 + 1.71 * Math.exp(-3.29 * t), 0]),
          0.055,
          orange,
        );
      }
      break;
    }
    case "thermal-conduction": {
      eye = [3.2, 3.4, 10];
      box(-2.38, 0.77, 0, 0.83, 1.56, 1.53, red);
      box(2.38, 0.77, 0, 0.83, 1.56, 1.53, blue);
      for (let i = 0; i < 18; i++) {
        const x = -2 + (4 * i) / 18;
        rod([x, 0.81, 0], [x + 0.224, 0.81, 0], 0.378, new T.Color(red).lerp(new T.Color(blue), i / 17));
      }
      for (let i = -1; i <= 1; i++) arrow([i * 1.16 - 0.48, 1.63, 0], [i * 1.16 + 0.48, 1.63, 0], orange, 0.059);
      break;
    }
    case "thermal-expansion": {
      eye = [2.24, 2.94, 10];
      box(-2.49, 0.08, 0, 0.33, 2.34, 1.37, ink);
      for (const k of [-1, 1]) {
        box(-0.12, 1.0 + 0.075 * k, 0, 4.5, 0.144, 0.71, k === 1 ? copper : silver);
        const r = 6.3 + k * 0.075;
        for (let i = 0; i < 50; i++) {
          const a = (i + 0.5) * 0.014;
          box(
            -2.33 + r * sin(a),
            -6.4 + r * cos(a),
            0,
            0.0145 * r,
            0.15,
            0.69,
            k === 1 ? copper : silver,
            0,
          ).rotation.z = -a;
        }
      }
      arrow([2.39, 0.92, 0], [2.39, -1.36, 0], orange, 0.067);
      break;
    }
    case "phase-diagram":
    case "function-graph":
    case "binding-energy-curve": {
      eye = [1.1, 1.3, 10];
      const fx = id === "function-graph",
        phaseDiagram = id === "phase-diagram";
      const x0 = fx ? 0 : -2.63,
        y0 = fx ? 0 : -1.21;
      arrow([-2.63, y0, 0], [2.89, y0, 0], ink, 0.033);
      arrow([x0, -1.21, 0], [x0, 1.41, 0], ink, 0.033);
      if (fx) {
        tube(
          curve((t) => [(t - 0.5) * 3.9, ((t - 0.5) * 3.9) ** 2 * 0.53 - 0.92, 0]),
          0.043,
          blue,
        );
        wave(-2.54, 0, 0, 5.08, 0.76, 1.15, orange, -1.15 * PI, 0.045);
      } else if (phaseDiagram) {
        tube(
          curve((t) => [-2.46 + 1.58 * t, -1.12 + 0.79 * t * t, 0]),
          0.046,
          cyan,
        );
        rod([-0.88, -0.33, 0], [-0.55, 1.22, 0], 0.048, blue);
        tube(
          curve((t) => [-0.88 + 3.29 * t, -0.33 + 1.37 * t ** 1.49, 0]),
          0.046,
          orange,
        );
        ball(-0.88, -0.33, 0, 0.122, ink);
        ball(2.41, 1.04, 0, 0.134, red);
      } else {
        tube(
          curve((t) => [-2.63 + 5.36 * t, -1.19 + 2.38 * (1 - Math.exp(-22 * t)) - 0.43 * t, 0]),
          0.052,
          teal,
        );
        atom(-1.4, 1.069, 0, 0.257, 10);
        atom(1.48, 0.19, 0, 0.57, 22);
      }
      break;
    }
    case "meter-lab": {
      eye = [2.25, 2.8, 12];
      // Two unconnected moving-pointer instruments flanking the sample lamp.
      for (const side of [-1, 1]) {
        const x = 1.84 * side, trim = side < 0 ? teal : purple;
        box(x, 0, 0, 1.94, 2.05, .79, ink, .14);
        box(x, .015, .4, 1.86, 1.94, .12, trim, .06);
        box(x, .265, .48, 1.68, 1.18, .1, chalk, .06);
        box(x, -.62, .48, 1.68, .48, .1, rubber);
        const point = (a, r) => [x + r * sin(a), -.13 + r * cos(a), .55];
        for (let j = -10; j <= 10; j++)
          rod(point(.093*j, j%5===0?.63:.714), point(.093*j,.81), j%5===0?.026:.012, j>8?red:ink);
        rod([x,-.13,.59], point(side===1?.57:-.39,.75),.027,red);
        ball(x,-.13,.59,.085,iron);
        for (const offset of [-.62,-.15,.23,.61]) {
          const xx = x + offset;
          rod([xx,-.6,.53],[xx,-.6,.72],.136,offset < -.5?red:rubber);
          ring(xx,-.6,.72,.087,.022,silver,"z");
          rod([xx,-.6,.72],[xx,-.6,.737],.067,ink);
        }
        const mark=x-side*.405;
        for (const sign of [-1,1])
          rod([mark,.042-side*.135,.565],[mark+sign*.123,.042+side*.135,.565],.023,ink);
        if (side<0) rod([mark-.08,0,.566],[mark+.08,0,.566],.02,ink);
      }
      box(0,-.748,.28,1.38,.37,1.12,iron,.09);
      for(const sign of [-1,1]) rod([.54*sign,-.56,.58],[.54*sign,-.36,.58],.098,copper);
      rod([0,-.57,.29],[0,-.4,.29],.41,rubber);
      for(let j=0;j<4;j++) ring(0,-.39+.068*j,.29,.267,.052,gold);
      ball(0,.355,.29,.58,glass("#edaa26",.35));
      for (const sign of [-1,1]) rod([sign*.12,-.16,.29],[sign*.25,.38,.29],.027,iron);
      tube(curve(t=>[-.245+.49*t,.38+.058*sin(t*7*PI),.29+.018*cos(t*7*PI)]),.035,shine(orange));
      break;
    }
    case "ohm-water": {
      eye = [2.2, 2.35, 11];
      // Paired hydraulic and electrical loops as in the simulator.
      function frame(x1, x2, c, radius) {
        const corners = [[x1, 1, 0], [x2, 1, 0], [x2, -1, 0], [x1, -1, 0]];
        corners.forEach((p, i) => {
          rod(p, corners[(i + 1) % 4], radius, c);
          ball(...p, radius, c);
        });
      }
      frame(-2.5, -.28, cyan, .105);
      frame(.59, 2.46, ink, .05);
      const wheel = (x, r, paddles, c) => {
        ring(x, 0, .25, r, .049, c, "z");
        for (let i = 0; i < paddles; i++) {
          const a = i * TAU / paddles;
          const xx = x + r * cos(a), yy = r * sin(a);
          rod([x, 0, .25], [xx, yy, .25], .034, c);
          box(xx, yy, .19, .12, .21, .25, c, .02).rotation.z = a - .24;
        }
        rod([x, 0, .03], [x, 0, .41], .115, silver);
      };
      rod([-2.5, 0, -.18], [-2.5, 0, .14], .42, teal);
      ring(-2.5, 0, .13, .42, .05, silver, "z");
      wheel(-2.5, .26, 6, chalk);
      wheel(-.86, .59, 10, copper);
      arrow([-1.9, 1.24, 0], [-1.07, 1.24, 0], blue);
      rod([.59, -.59, 0], [.59, .29, 0], .251, teal);
      rod([.59, .29, 0], [.59, .56, 0], .253, orange);
      rod([.59, .56, 0], [.59, .64, 0], .134, silver);
      rod([.59, -.63, 0], [.59, -.58, 0], .25, silver);
      box(.59, .43, .255, .16, .038, .03, chalk);
      box(.59, .43, .255, .038, .16, .03, chalk);
      box(.59, -.42, .255, .16, .038, .03, chalk);
      const glow = shine("#ffbf29");
      ball(2.46, .15, 0, .482, glow);
      rod([2.46, -.41, 0], [2.46, -.1, 0], .22, glow, .36);
      for (let i = 0; i < 4; i++) ring(2.46, -.4 - i * .08, 0, .20, .056, silver);
      for (const a of [.2, 1, 2.1, 3.04]) {
        rod([2.46 + .63 * cos(a), .15 + .63 * sin(a), 0],
          [2.46 + .82 * cos(a), .15 + .82 * sin(a), 0], .033, orange);
      }
      break;
    }
    case "dc-circuit":
    case "capacitor":
    case "ac-circuit":
    case "rc-circuit":
    case "lr-circuit":
    case "internal-resistance": {
      eye = [3, 3.45, 10];
      const dc = id === "dc-circuit",
        capacitor = id === "capacitor",
        ac = id === "ac-circuit",
        inside = id === "internal-resistance";
      const both = !dc && !inside;
      const h = dc ? 1.31 : 1.06;
      const xl = both ? -2.56 : -1.91,
        xr = -xl;
      if (ac) {
        ring(0, -h, 0, 0.48, 0.074, ink, "z");
        wave(-0.34, -h, 0, 0.68, 0.19, 1, blue, 0, 0.044);
      } else cell(inside ? -0.88 : 0, -h);
      if (inside) {
        resistor(0.82, -h, cyan);
        box(0, -h, -0.43, 3.63, 1.04, 0.158, glass(blue, 0.35));
        wire(
          [
            [-0.08, -h, 0],
            [0, -h, 0],
          ],
          iron,
        );
      }
      const len = inside ? 1.64 : ac ? 0.48 : 0.78;
      wire(
        [
          [-len, -h, 0],
          [xl, -h, 0],
          [xl, h, 0],
          [both ? -1.79 : -0.81, h, 0],
        ],
        iron,
        0.052,
      );
      if (ac) {
        wire(
          [
            [len, -h, 0],
            [xr, -h, 0],
            [xr, -0.81, 0],
          ],
          iron,
          0.052,
        );
        wire(
          [
            [xr, 0.81, 0],
            [xr, h, 0],
            [1.79, h, 0],
          ],
          iron,
          0.052,
        );
      } else
        wire(
          [
            [len, -h, 0],
            [xr, -h, 0],
            [xr, h, 0],
            [both ? 1.79 : 0.81, h, 0],
          ],
          iron,
          0.052,
        );
      if (both) {
        if (capacitor) plates(-0.99, h);
        else resistor(-0.99, h);
        if (ac || id === "lr-circuit") inductor(0.99, h);
        else plates(0.99, h);
        wire(
          [
            [-0.19, h, 0],
            [0.19, h, 0],
          ],
          iron,
        );
        if (ac) {
          rotate(() => plates(0, 0), [xr, 0, 0], [0, 0, PI / 2]);
        }
      } else resistor(0, h);
      if (dc) {
        wire(
          [
            [xl, 0.24, 0],
            [-0.8, 0.24, 0],
          ],
          iron,
        );
        wire(
          [
            [0.8, 0.24, 0],
            [xr, 0.24, 0],
          ],
          iron,
        );
        for (const x of [xl, xr]) ball(x, 0.24, 0, 0.112, ink);
        resistor(0, 0.24, "#85c1cf");
      }
      arrow([xl + 0.24, -0.12, 0], [xl + 0.24, -0.87, 0], blue, 0.042);
      if (ac) arrow([xl + 0.48, -0.87, 0], [xl + 0.48, -0.12, 0], orange, 0.042);
      break;
    }
    case "wheatstone-bridge": {
      eye = [2, 2.7, 10];
      const a = 2.22,
        b = 1.04;
      for (const k of [-1, 1])
        for (const s of [-1, 1]) {
          rotate(
            () => {
              resistor(0, 0, k * s === 1 ? cyan : "#d6a86b");
              wire(
                [
                  [-1.23, 0, 0],
                  [-0.81, 0, 0],
                ],
                iron,
              );
              wire(
                [
                  [0.81, 0, 0],
                  [1.23, 0, 0],
                ],
                iron,
              );
            },
            [(a * k) / 2, 0.36 + (b * s) / 2, 0],
            [0, 0, -k * s * Math.atan2(b, a)],
          );
        }
      for (const k of [-1, 1]) {
        ball(0, 0.36 + b * k, 0, 0.123, ink);
        ball(a * k, 0.36, 0, 0.123, ink);
        wire(
          [
            [a * k, 0.36, 0],
            [2.7 * k, 0.36, 0],
            [2.7 * k, -1.54, 0],
            [0.73 * k, -1.54, 0],
          ],
          iron,
        );
        wire(
          [
            [0, 0.36 + b * k, 0],
            [0, 0.36 + 0.37 * k, 0],
          ],
          iron,
        );
      }
      rod([0, 0.36, -0.15], [0, 0.36, 0.1], 0.416, blue);
      rod([0, 0.36, 0.1], [0, 0.36, 0.13], 0.34, chalk);
      arrow([0, 0.23, 0.16], [0.146, 0.6, 0.16], red, 0.045);
      cell(0, -1.54);
      break;
    }
    case "transformer": {
      eye = [3.9, 3.5, 10];
      for (const k of [-1, 1]) {
        box(k * 1.54, 0, 0, 0.62, 2.82, 0.77, iron);
        box(0, 1.33 * k, 0, 3.71, 0.44, 0.77, ink);
        coil(k * 1.54, -0.97, 0, 1.94, 0.562, k === 1 ? copper : blue, k === 1 ? 12 : 6, "y", 0.075);
        for (const j of [-1, 1])
          wire(
            [
              [1.54 * k + 0.562, j * 0.97, 0],
              [1.54 * k + 0.562, j * 0.97, 0.82],
              [k * 2.76, j * 0.97, 0.82],
            ],
            k > 0 ? copper : blue,
          );
      }
      arrow([-0.79, 1.35, 0.47], [0.83, 1.35, 0.47], orange, 0.053);
      break;
    }
    case "coulomb-force": {
      eye=[0.7,2.2,10];
      for(const d of [-1,1]){
        const x=d*1.06;
        ball(x,0,0,.57,red);
        box(x,.06,.556,.58,.105,.068,chalk);
        box(x,.06,.556,.105,.58,.068,chalk);
        arrow([x+.63*d,0,0],[x+1.93*d,0,0],blue,.086);
        rod([x,-.87,-.12],[x,-.87,.25],.028,iron);
      }
      rod([-1.06,-.87,.045],[1.06,-.87,.045],.025,iron);
      break;
    }
    case "electric-field-lines": {
      eye=[1.4,2.35,10];
      for(let i=0;i<12;i++){
        const a=i*TAU/12;
        arrow([.48*cos(a),.48*sin(a),0],[1.69*cos(a),1.69*sin(a),0],blue,.039);
      }
      ball(0,0,0,.47,red);
      box(0,.07,.463,.47,.082,.05,chalk);
      box(0,.07,.463,.082,.47,.05,chalk);
      ball(2.24,0,0,.19,gold);
      arrow([2.37,0,0],[3.71,0,0],teal,.076);
      break;
    }
    case "gauss-law": {
      eye=[2.2,2.6,10];
      ball(0,0,0,1.37,glass(cyan,.15));
      for(const axis of ["x","y","z"])ring(0,0,0,1.375,.016,blue,axis);
      ball(0,0,0,.36,red);
      box(0,.045,.357,.36,.06,.042,chalk);
      box(0,.045,.357,.06,.36,.042,chalk);
      for(let i=0;i<8;i++){
        const a=i*TAU/8;
        arrow([cos(a)*.74,sin(a)*.74,0],[cos(a)*1.94,sin(a)*1.94,0],orange,.047);
      }
      for(const d of [-1,1])arrow([0,0,.8*d],[0,0,1.9*d],orange,.046);
      break;
    }
    case "electric-potential-work": {
      eye=[1.8,7.3,8];
      for(const r of [.69,1.16,1.65,2.11])ring(0,0,0,r,.024,blue);
      ball(0,.05,0,.33,red);
      rotate(()=>{
        box(0,0,0,.36,.062,.052,chalk);
        box(0,0,0,.062,.36,.052,chalk);
      },[.051,.266,.246],[-.733,.17,0]);
      tube(curve(t=>[1.65*cos(t*PI/2),.10,-1.65*sin(t*PI/2)]),.048,gold);
      dash(curve(t=>[1.65*(1-t),.085,-1.65*t],18),.026,teal);
      for(const [x,z] of [[1.65,0],[0,-1.65]])ball(x,.105,z,.165,teal);
      arrow([1.85,.11,0],[3.09,.11,0],orange,.055);
      break;
    }
    case "parallel-plate-capacitor": {
      eye=[4.3,3.3,10];
      for(const d of [-1,1]){
        const x=1.28*d;
        box(x,.09,0,.124,2.42,1.6,d===-1?copper:blue);
        rod([x,0,0],[2.62*d,0,0],.06,silver);
        ball(2.62*d,0,0,.116,iron);
        for(const y of [-.74,.09,.92]){
          box(x,y,.813,.20,.043,.048,chalk);
          if(d<0)box(x,y,.813,.043,.2,.048,chalk);
        }
      }
      for(const y of [-.76,0,.76])for(const z of [-.49,.49])
        arrow([-1.14,y,z],[1.12,y,z],teal,.052);
      break;
    }
    case "leaf-electroscope": {
      eye=[2.7,2.7,10];
      rod([.55,-1.38,0],[.55,-1.23,0],1.43,ink);
      rod([.55,-1.23,0],[.55,.81,0],1.27,glass(cyan,.13),1.27,true);
      ring(.55,.81,0,1.27,.032,silver);
      rod([.55,.77,0],[.55,.84,0],1.27,glass(cyan,.32));
      rod([.55,.74,0],[.55,1,0],.24,iron);
      rod([.55,.06,0],[.55,1.4,0],.062,gold);
      rod([.55,1.36,0],[.55,1.47,0],.585,gold);
      for(const d of [-1,1]){
        const strip=box(.55+d*.36,-.387,0,.118,1.18,.28,gold);
        strip.rotation.z=d*.665;
      }
      rod([-3.29,1.14,.18],[-.41,1.39,.18],.197,red);
      for(let i=0;i<4;i++){
        const x=-.77-i*.55,y=1.36-i*.048;
        box(x,y,.376,.202,.049,.041,chalk);
        box(x,y,.376,.049,.20,.041,chalk);
      }
      break;
    }
    case "electric-field": {
      eye = [1.1, 2.6, 10];
      for (const k of [-1, 1]) {
        ball(k * 1.5, 0, 0, 0.469, k < 0 ? red : blue);
        box(k * 1.5, 0, 0.469, 0.51, 0.091, 0.052, chalk);
        if (k < 0) box(k * 1.5, 0, 0.469, 0.091, 0.51, 0.052, chalk);
      }
      for (const s of [-1, 1])
        for (const h of [0.55, 1.27]) {
          tube(
            curve((t) => [-1.5 * cos(t * PI), s * h * sin(t * PI), 0]),
            0.031,
            teal,
          );
          arrow([-0.16, s * h, 0], [0.16, s * h, 0], teal, 0.045);
        }
      arrow([-1.04, 0, 0], [0.96, 0, 0], teal, 0.04);
      break;
    }
    case "magnetic-field-current":
    case "parallel-current-force": {
      const pair = id === "parallel-current-force";
      eye = [2.6, 4.1, 10];
      for (const x of pair ? [-1.56, 1.56] : [0]) {
        rod([x, -1.48, 0], [x, 1.23, 0], 0.109, copper);
        arrow([x, 1.17, 0], [x, 1.86, 0], orange, 0.096);
        for (const k of pair ? [0.68, 1.11] : [0.73, 1.26, 1.84, 2.41]) {
          ring(x, 0, 0, k, 0.034, blue);
          arrow([x - 0.137, 0, k], [x + 0.19, 0, k], blue, 0.054);
        }
        if (pair) arrow([x, 0.7, 0], [x * 0.17, 0.7, 0], teal, 0.062);
      }
      break;
    }
    case "coil-ring-induction": {
      eye = [2, 4.4, 10];
      const F = window.RingField;
      ring(0, 0, 0, 1, 0.059, orange);
      ring(0, 0, 0, F.radius, 0.034, gold);
      for (const meridian of F.single.slice(1, 3))
        for (let i = 0; i < 6; i++) {
          const a = (TAU * i) / 6;
          const points = meridian.slice(0, -1).map(([x, y]) => [x * cos(a), y, x * sin(a)]);
          tube(points, 0.013, blue, true);
        }
      arrow([0, 0.09, 0], [0, 0.84, 0], teal, 0.043);
      arrow([-0.16, 0, 1], [0.21, 0, 1], orange, 0.061);
      break;
    }
    case "magnetic-lorentz": {
      eye = [6.8, 3.7, 10];
      for (const y of [-1.22, 0, 1.22]) arrow([-2.87, y, -0.83], [2.87, y, -0.83], teal, 0.037);
      tube(
        curve((t) => [-2.51 + t * 5.01, cos(TAU * 2.34 * t), sin(TAU * 2.34 * t)], 170),
        0.054,
        blue,
      );
      ball(2.5, cos(TAU * 2.34), sin(TAU * 2.34), 0.235, orange);
      break;
    }
    case "electromagnetic-induction": {
      eye = [4, 4, 10];
      platform(5.9, 2.05);
      for (const k of [-1, 1]) {
        box(k * 2.13, 1.19, 0, 0.97, 2.31, 1.74, k === 1 ? blue : red);
        box(k * 2.13, 1.19, 0, 1.01, 0.121, 1.76, silver);
      }
      for (const y of [0.77, 1.37, 1.97]) arrow([-1.66, y, 0], [1.66, y, 0], cyan, 0.023);
      rotate(
        () => {
          for (let i = 0; i < 4; i++) {
            const z = 0.081 * i;
            wire(
              [
                [-1.14, -0.83, z],
                [1.14, -0.83, z],
                [1.14, 0.83, z],
                [-1.14, 0.83, z],
                [-1.14, -0.83, z],
              ],
              copper,
              0.048,
            );
          }
        },
        [0, 1.3, 0],
        [0, 0, 0.46],
      );
      rod([0, 1.3, -0.99], [0, 1.3, 1.81], 0.067, iron);
      for (const z of [1.15, 1.53]) rod([0, 1.3, z], [0, 1.3, z + 0.124], 0.223, gold);
      break;
    }
    case "motional-emf": {
      eye = [3.5, 8, 10];
      wire(
        [
          [2.51, 0, -1.26],
          [-2.43, 0, -1.26],
          [-2.43, 0, 1.26],
          [2.51, 0, 1.26],
        ],
        iron,
        0.074,
      );
      rod([0.45, 0.185, -1.53], [0.45, 0.185, 1.53], 0.13, copper);
      for (const x of [-1.71, -0.58, 1.64])
        for (const z of [-0.64, 0.64]) arrow([x, -0.33, z], [x, 1.05, z], blue, 0.036);
      arrow([0.51, 0.25, 0.02], [2.27, 0.25, 0.02], teal, 0.068);
      arrow([-0.74, 0.13, 1.26], [-1.66, 0.13, 1.26], orange, 0.06);
      break;
    }
    case "velocity-selector":
    case "hall-effect": {
      eye = [2.8, 2.7, 10];
      const hall = id === "hall-effect";
      if (hall) box(0, 0, 0, 4.96, 1.45, 1.33, glass(teal, 0.34));
      for (const k of [-1, 1]) {
        if (!hall) box(0, k * 0.99, 0, 4.68, 0.17, 1.69, k < 0 ? red : blue);
        for (let j = -3; j <= 3; j++) {
          const x = j * 0.656;
          if (hall) ball(x, k * 0.66, 0.56, 0.118, k > 0 ? red : blue);
          else {
            box(x, k * 0.993, 0.87, 0.22, 0.041, 0.03, chalk);
            if (k < 0) box(x, k * 0.993, 0.87, 0.041, 0.14, 0.03, chalk);
          }
        }
      }
      for (const x of [-1.62, 0, 1.62]) {
        ring(x, 0.21, -0.71, 0.17, 0.021, blue, "z");
        ball(x, 0.21, -0.71, 0.05, blue);
      }
      arrow([-2.97, 0, 0], [2.97, 0, 0], orange, 0.05);
      if (!hall) {
        ball(-0.77, 0, 0, 0.17, orange);
        for (const k of [-1, 1]) arrow([-0.77, 0, 0.16], [-0.77, k * 0.79, 0.16], k === 1 ? teal : purple, 0.044);
      }
      break;
    }
    case "mass-spectrometer": {
      eye = [1.53, 1.46, 10];
      box(0, -1.21, 0, 5.83, 0.142, 1.47, iron);
      for (const x of [-2.06, -0.87, 0.32, 1.51]) {
        for (const y of [-0.57, 0.44, 1.45]) {
          ring(x, y, -0.64, 0.115, 0.019, silver, "z");
          ball(x, y, -0.64, 0.035, blue);
        }
      }
      arrow([-2.33, -1.67, 0], [-2.33, -0.72, 0], ink, 0.041);
      for (const [r, c] of [
        [1.23, orange],
        [1.82, teal],
        [2.37, blue],
      ]) {
        const points = curve((t) => [-2.33 + r - r * cos(PI * t), -1.06 + r * sin(PI * t), 0]);
        tube(points, 0.041, c);
        ball(...points.at(-1), 0.105, c);
      }
      break;
    }
    case "cyclotron": {
      eye = [3.45, 8, 10];
      for (const k of [-1, 1]) {
        const shape = new T.Shape();
        shape.absarc(0, 0, 1.86, -PI / 2, PI / 2, false);
        const d = mesh(
          new T.ExtrudeGeometry(shape, {
            depth: 0.27,
            bevelSize: 0.033,
            bevelThickness: 0.033,
            bevelSegments: 4,
            curveSegments: 58,
          }),
          [0.101 * k, -0.22, 0],
          k < 0 ? blue : iron,
        );
        d.rotation.x = -PI / 2;
        if (k < 0) d.rotation.z = PI;
      }
      let x = 0,
        z = 0;
      const pts = [[x, 0.166, z]];
      for (let i = 1; i <= 7; i++) {
        const r = sqrt(i) * 0.632,
          side = i % 2 ? 1 : -1;
        const center = z + r * side;
        for (let j = 1; j <= 55; j++) {
          const a = (j / 55) * PI;
          x = 0.106 * side + side * r * sin(a);
          z = center - side * r * cos(a);
          pts.push([x, 0.166, z]);
        }
      }
      tube(pts, 0.032, shine(gold));
      ball(...pts.at(-1), 0.109, orange);
      arrow([x, 0.19, z], [x - 2.18, 0.19, z], orange, 0.051);
      break;
    }
    case "planet-retrograde":
    case "gravitation":
    case "venus":
    case "kepler-orbit": {
      space = true;
      eye = [2, 6, 10];
      const venus = id === "venus",
        retro = id === "planet-retrograde",
        sat = id === "kepler-orbit";
      if (venus || retro) {
        const a = 1.36,
          b = 2.61;
        ball(0, 0, 0, 0.48, shine("#ffaa26"));
        for (const r of [a, b]) ring(0, 0, 0, r, 0.018, silver);
        if (venus) {
          ball(2.61, 0, 0, 0.36, blue);
          for (const t of [0, 0.95, 1.91, 3.14, 4.51, 5.4]) {
            const p = [a * cos(t), 0, a * sin(t)];
            const o = mesh(new T.SphereGeometry(0.224, 36, 23, 0, PI), p, mat(gold));
            o.quaternion.setFromUnitVectors(V([0, 0, 1]), V(p).negate().normalize());
            ball(...p, 0.215, "#1b2939");
          }
        } else {
          for (let i = -1; i <= 1; i++) {
            const u = i * 0.75 + 0.12,
              v = i * 0.29 + 0.12;
            const e = [a * cos(u), 0, a * sin(u)],
              m = [b * cos(v), 0, b * sin(v)];
            ball(...e, i ? 0.13 : 0.23, blue);
            ball(...m, i ? 0.145 : 0.24, orange);
            rod(e, V(m).lerp(V(e), -0.47).toArray(), 0.017, gold);
          }
        }
      } else {
        const a = 2.83,
          b = sat ? 2.22 : 2.61,
          f = sqrt(a * a - b * b);
        tube(curve((t) => [a * cos(TAU * t), 0, b * sin(TAU * t)], 160).slice(0, -1), 0.024, silver, true);
        ball(-f, 0, 0, sat ? 0.73 : 0.66, sat ? blue : shine("#ffab32"));
        const body = [a * cos(0.94), 0, b * sin(0.94)];
        if (sat) {
          rotate(
            () => {
              box(0, 0, 0, 0.54, 0.56, 0.61, copper);
              for (const k of [-1, 1]) {
                box(k * 0.76, 0, 0, 0.92, 0.095, 0.66, blue);
                for (let i = -1; i <= 1; i++) box(k * 0.76 + i * 0.22, 0.05, 0, 0.019, 0.02, 0.67, silver);
              }
            },
            body,
            [0.41, 0.38, 0.13],
          );
          for (let i = -1; i <= 1; i++) ring(-f, 0.27 * i, 0, sqrt(0.73 ** 2 - (0.27 * i) ** 2), 0.014, cyan);
        } else ball(...body, 0.34, blue);
        arrow(
          body,
          V(body)
            .lerp(V([-f, 0, 0]), 0.65)
            .toArray(),
          gold,
          0.054,
        );
        arrow(body, [body[0] - 1.49 * sin(0.94), 0, body[2] + ((1.49 * b) / a) * cos(0.94)], teal, 0.049);
      }
      break;
    }
    case "photoelectric-effect": {
      eye = [3.4, 2.27, 10];
      box(-0.35, -0.69, 0, 4.12, 0.39, 2.03, iron);
      for (let i = -2; i <= 1; i++) for (let j = -1; j <= 1; j++) ball(i + 0.12, -0.42, j * 0.64, 0.19, silver);
      pulse(-2.61, 1.74, 0, 2.19, orange, -0.89);
      for (const [dx, z] of [
        [0.62, -0.5],
        [1.1, 0.09],
        [1.59, 0.7],
      ]) {
        const end = [-0.4 + dx, 1.81 - 0.59 * dx, z];
        arrow([-0.68, -0.37, 0], end, blue, 0.034);
        ball(...end, 0.151, blue);
      }
      break;
    }
    case "atomic-spectrum": {
      eye = [1, 4, 10];
      space = true;
      ball(-1.41, 0, 0, 0.246, red);
      for (let i = 0; i < 3; i++) ring(-1.41, 0, 0, [0.42, 0.96, 1.56][i], 0.024, cyan, "z");
      ball(-0.49, 0.32, 0, 0.139, blue);
      arrow([0.12, 0.54, 0], [-0.38, 0.37, 0], gold, 0.047);
      pulse(0.1, 0.27, 0, 1.2, cyan);
      for (const [x, c] of [
        [1.94, "#9b52ff"],
        [2.16, "#434af4"],
        [2.58, "#28bdf3"],
        [3.26, "#ed3323"],
      ]) {
        box(x, 0, 0, 0.079, 2.59, 0.05, shine(c));
      }
      break;
    }
    case "radioactive-decay": {
      eye = [2, 5, 10];
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * 2.2;
        box(x, -0.09, 0, 1.8, 0.17, 1.8, iron);
        for (let i = 0; i < 16; i++)
          ball(
            x + ((i % 4) - 1.5) * 0.426,
            0.19,
            (Math.floor(i / 4) - 1.5) * 0.426,
            0.184,
            (i * 7) % 16 < 16 / 2 ** j ? orange : silver,
          );
        if (j < 2) arrow([x + 0.84, 0.47, 0], [x + 1.37, 0.47, 0], teal, 0.057);
      }
      break;
    }
    case "nuclear-reaction": {
      eye = [2, 1.73, 10];
      atom(-2, 0.44, 0, 0.46, 3);
      atom(-2, -0.64, 0, 0.348, 2);
      arrow([-1.28, 0, 0], [0.16, 0, 0], teal, 0.073);
      atom(1.24, 0, 0, 0.75, 4);
      ball(2.28, 0.79, 0, 0.213, blue);
      pulse(1.57, -0.44, 0, 0.93, orange, -0.64);
      break;
    }
    case "rutherford-scattering": {
      eye = [2.4, 1.1, 10];
      atom(0.26, 0, 0, 0.653, 23);
      for (let i = -1; i <= 1; i += 2) {
        const points = curve((t) => [
          -2.76 + 5.26 * t,
          i * (0.71 + (1.01 * Math.log1p(Math.exp(8 * (t - 0.6)))) / 5.3),
          0,
        ]);
        tube(points, 0.038, teal);
        ball(...points[92], 0.116, orange);
        arrow(points[74], points[86], teal);
      }
      wire(
        [
          [-2.78, 0.14, 0],
          [-0.74, 0.14, 0],
          [-1.13, 0.36, 0],
        ],
        orange,
      );
      arrow([-1.13, 0.36, 0], [-2.73, 0.92, 0], orange, 0.052);
      break;
    }
    case "electron-diffraction": {
      eye = [5, 3, 10];
      wave(-3.41, 0, 0, 2.56, 0.19, 4, blue, 0, 0.035);
      ball(-0.91, 0, 0, 0.139, orange);
      box(-0.58, 0, 0, 0.081, 1.52, 1.41, iron);
      for (let i = 0; i < 8; i++)
        rod([-0.56, 0, 0], [2.24, sin((i * PI) / 4) * 1.08, cos((i * PI) / 4) * 1.08], 0.016, teal);
      rod([2.26, 0, 0], [2.42, 0, 0], 1.44, ink);
      for (const r of [0.42, 0.71, 1.08, 1.23]) ring(2.44, 0, 0, r, 0.036, shine("#5acdb6"), "x");
      ball(2.46, 0, 0, 0.09, cyan);
      break;
    }
    case "xray-bragg": {
      eye = [2.5, 2.8, 10];
      for (let i = -2; i <= 2; i++)
        for (let k = -1; k <= 1; k++)
          for (let j = 0; j <= 2; j++) ball(i * 0.93, -0.661 * k, j * 0.68 - 0.78, 0.168, blue);
      for (const [x, y, c] of [
        [-0.57, 0.66, orange],
        [0.36, 0, teal],
      ]) {
        wire(
          [
            [x - 1.95, y + 1.43, 0.77],
            [x, y, 0.77],
            [x + 1.95, y + 1.43, 0.77],
          ],
          c,
          0.039,
        );
        arrow([x + 1.18, y + 0.86, 0.77], [x + 1.95, y + 1.43, 0.77], c, 0.049);
      }
      break;
    }
    case "compton-scattering": {
      eye = [1, 1.5, 10];
      pulse(-3.01, 0, 0, 2.45, orange);
      ball(0, 0, 0, 0.284, blue);
      pulse(0.21, 0.09, 0, 2.87, teal, 0.54);
      arrow([0.18, -0.16, 0], [1.63, -1.33, 0], blue, 0.054);
      ball(1.74, -1.41, 0, 0.191, blue);
      break;
    }
    case "fission-chain-reaction": {
      eye = [1.8, 2.8, 10];
      atom(-1.4, 0, 0, 0.67, 23);
      ball(-2.92, 0, 0, 0.14, silver);
      arrow([-2.78, 0, 0], [-2.14, 0, 0], teal, 0.036);
      for (const s of [-1, 1]) {
        atom(0.13, s * 0.74, 0, 0.389, 9);
        atom(2.37, s * 0.97, 0, 0.529, 21);
        arrow([-0.91, s * 0.403, 0], [-0.38, s * 0.609, 0], orange, 0.032);
        arrow([0.54, s * 0.79, 0], [1.7, s * 0.91, 0], teal, 0.035);
        ball(1.12, s * 0.86, 0, 0.106, silver);
      }
      break;
    }
    case "radiation-shielding": {
      eye = [3.6, 2.51, 10];
      for (const [x, d, c] of [
        [-0.99, 0.06, "#f3dfac"],
        [0.38, 0.26, silver],
        [1.84, 0.72, iron],
      ])
        box(x, 0, 0, d, 2.93, 1.07, c);
      for (let j = 0; j < 3; j++) {
        const y = (1 - j) * 0.885,
          z = 0.65;
        const x = [-1, 0.39, 3.02][j],
          c = [orange, blue, teal][j];
        if (j === 2) pulse(-3, y, z, 5.81, c);
        else {
          for (let i = 0; i <= 6; i++) {
            const t = -3 + ((x + 2.63) * i) / 6;
            if (j === 0)
              for (const dx of [-1, 1]) for (const dy of [-1, 1]) ball(t + 0.055 * dx, y + 0.055 * dy, z, 0.062, c);
            else ball(t, y, z, 0.084, c);
          }
          arrow([x - 0.33, y, z], [x, y, z], c, 0.04);
        }
      }
      break;
    }
    default:
      throw Error("No original scene for " + id);
  }
  return { group, eye, space };
};
