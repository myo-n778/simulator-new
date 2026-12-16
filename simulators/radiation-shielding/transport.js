// Classroom model. The finite charged-particle ranges are illustrative, not safety data.
// For photons and neutrons we follow only the unscattered primary beam.
(function (global) {
  "use strict";
  // Thickness, slider bounds and ranges are in millimetres. mu is in cm^-1.
  const materials = {
    paper: { name: "紙", preset: 0.1, max: 2, step: 0.01, density: 0.8, color: "#f3e7c6" },
    aluminum: { name: "アルミ板", preset: 4, max: 50, step: 0.1, density: 2.7, color: "#b6d2e4" },
    lead: { name: "鉛", preset: 50, max: 500, step: 0.5, density: 11.3, color: "#8d9caf" },
    concrete: { name: "コンクリート", preset: 100, max: 500, step: 0.5, density: 2.3, color: "#c2bfb9" },
    polyethylene: { name: "ポリエチレン", preset: 50, max: 500, step: 0.5, density: 0.94, color: "#9cd8c4" },
  };
  const kinds = {
    alpha: { name: "α線", what: "ヘリウム原子核", color: "#ffad50", range: [0.03, 0.044] },
    beta: { name: "β線", what: "電子（β⁻線）", color: "#61cfed", range: [0.27, 9.18] },
    gamma: {
      name: "γ線",
      what: "電磁波",
      color: "#7de4b5",
      mu: { paper: 0.06, lead: 1.25, concrete: 0.12, aluminum: 0.15, polyethylene: 0.08 },
    },
    xray: {
      name: "X線",
      what: "電磁波",
      color: "#cab5ff",
      mu: { paper: 0.1, lead: 5, concrete: 0.35, aluminum: 0.5, polyethylene: 0.12 },
    },
    neutron: {
      name: "中性子線",
      what: "中性子",
      color: "#e4d48b",
      mu: { paper: 0.08, lead: 0.02, concrete: 0.08, aluminum: 0.03, polyethylene: 0.12 },
    },
  };
  const triad = ["alpha", "beta", "gamma"];
  const rays = (s) => (s.radiation === "all" ? triad : [s.radiation]);
  const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(x, hi));
  const round = (n, d = 2) => String(Number(n.toFixed(d)));
  const percent = (t) =>
    t === 0
      ? "0%"
      : t === 1
        ? "100%"
        : t < 0.0001
          ? "0.01%未満"
          : t > 0.9999
            ? "99.99%超"
            : round(t * 100, 2) + "%";
  const thicknessLabel = (s) =>
    s.thickness ? materials[s.material].name + " " + round(s.thickness) + " mm" : "遮蔽材なし";

  // The survival function and its inverse describe the SAME distribution.
  function model(type, material) {
    const kind = kinds[type];
    if (kind.range) {
      const [min, max] = kind.range.map((a) => a / materials[material].density);
      return {
        min,
        max,
        transmission: (x) => clamp((max - x) / (max - min)),
        depth: (u) => min + u * (max - min),
      };
    }
    const mu = kind.mu[material];
    return {
      mu,
      half: (10 * Math.LN2) / mu,
      transmission: (x) => Math.exp((-mu * x) / 10),
      depth: (u) => (-10 * Math.log1p(-u)) / mu,
    };
  }

  function metrics(s) {
    const x = s.thickness;
    const data = (label, value) => ({ label, value });
    if (s.radiation === "all") {
      return [
        data("厚さ", round(x) + " mm"),
        ...triad.map((t) => data(kinds[t].name + "の透過率", percent(model(t, s.material).transmission(x)))),
      ];
    }
    const m = model(s.radiation, s.material);
    const t = m.transmission(x);
    const firstTwo = m.mu
      ? [data("線減弱係数 μ", round(m.mu, 3) + " cm⁻¹"), data("半価層", round(m.half, 2) + " mm")]
      : [data("粒子", kinds[s.radiation].what), data("最大飛程の例", round(m.max, 4) + " mm")];
    return [...firstTwo, data("透過率", percent(t)), data(m.mu ? "減弱率" : "止まる割合", percent(1 - t))];
  }

  function draw(ctx, w, h, s, t) {
    if (w < 1 || h < 1) return;
    ctx.save();
    const small = w < 490,
      m = materials[s.material],
      x = s.thickness;
    const list = rays(s),
      single = list.length === 1;
    const em = clamp(w / 44, small ? 11.5 : 12.5, 17);
    const fg = "#ecf5ff",
      muted = "#b6cadf";
    const lineColor = "#38526c";
    const from = w * 0.155,
      to = w * 0.928,
      left = 0.422 * w;
    const span = x ? w * (0.022 + (0.2 * Math.log1p(x / 0.17)) / Math.log1p(500 / 0.17)) : 0;
    const right = left + span;
    const top = 2.5 * em,
      bottom = single ? h * 0.54 : h - em * 2.45;
    const center = (left + right) / 2,
      row = (bottom - top) / list.length;
    function gradient(x1, y1, x2, y2, colors) {
      const g = ctx.createLinearGradient(x1, y1, x2, y2);
      colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
      return g;
    }
    function text(str, px, py, c = fg, size = em, align = "center", weight = 600, max = w) {
      ctx.fillStyle = c;
      ctx.font = weight + " " + size + "px system-ui, sans-serif";
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.fillText(str, px, py, max);
    }
    function path(pts, paint, width = 1, fill = false) {
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      if (fill) {
        ctx.closePath();
        ctx.fillStyle = paint;
        ctx.fill();
      } else {
        ctx.lineWidth = width;
        ctx.strokeStyle = paint;
        ctx.stroke();
      }
    }
    function circle(px, py, r, color, solid = true) {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      if (solid) {
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
    function sphere(px, py, r, color) {
      const g = ctx.createRadialGradient(px - r * 0.35, py - r * 0.42, r * 0.06, px, py, r);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.4, color);
      g.addColorStop(0.76, color);
      g.addColorStop(1, "#355165");
      circle(px, py, r, g);
    }
    ctx.fillStyle = gradient(0, 0, 0, h, ["#132638", "#203c54", "#0e2234"]);
    ctx.fillRect(0, 0, w, h);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 1; i < list.length; i++) {
      const y = top + i * row;
      path(
        [
          [w * 0.025, y],
          [w * 0.97, y],
        ],
        lineColor,
      );
    }
    text("入射", from + 0.05 * w, 1.22 * em, muted);
    text(thicknessLabel(s), center, 1.22 * em, fg, em, "center", 700, 0.4 * w);
    text("透過", w * 0.85, 1.22 * em, muted);
    if (span) {
      const dx = Math.min(em, w * 0.032),
        dy = dx * 0.55;
      {
        path(
          [
            [left, top],
            [left + dx, top - dy],
            [right + dx, top - dy],
            [right, top],
          ],
          gradient(left, 0, right, 0, [m.color, "#ffffff", m.color]),
          1,
          true,
        );
        path(
          [
            [right, top],
            [right + dx, top - dy],
            [right + dx, bottom - dy],
            [right, bottom],
          ],
          gradient(right, 0, right + dx, 0, [m.color + "b8", m.color + "52"]),
          1,
          true,
        );
        ctx.fillStyle = gradient(left, 0, right, 0, [
          m.color + "be",
          m.color + "60",
          m.color + "35",
          m.color + "80",
        ]);
      }
      ctx.fillRect(left, top, span, bottom - top);
      if (s.material === "concrete") {
        for (let j = 1; j < 150; j++) {
          ctx.fillStyle = "#38475242";
          ctx.fillRect(
            left + ((j * 0.618) % 1) * span,
            top + ((j * 0.473) % 1) * (bottom - top),
            1 + (j % 2),
            1 + (j % 3),
          );
        }
      }
      if (s.material === "paper") {
        const count = Math.min(20, Math.floor(x / 0.1 + 0.00001));
        for (let j = 1; j < count; j++)
          path(
            [
              [left + (span * j) / count, top],
              [left + (span * j) / count, bottom],
            ],
            "#92795377",
            0.8,
          );
      }
      ctx.strokeStyle = m.color;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(left, top, span, bottom - top);
    }
    list.forEach((type, i) => {
      const kind = kinds[type],
        color = kind.color,
        y = top + row * (i + 0.5);
      const medium = model(type, s.material),
        trans = medium.transmission(x);
      const rows = single ? 7 : 4,
        slots = single ? 9 : 7,
        n = slots * rows;
      const r = clamp(Math.min(row / 21, w / 133), 2, 5.6);
      const band = Math.max(row * 0.34, Math.min(row * 0.53, row - em * 4.1));
      const alpha = type === "alpha",
        beta = type === "beta";
      text(kind.name, w * 0.071, y, color, Math.min(em * 1.35, row * 0.34), "center", 800, 0.137 * w);
      const message = trans === 0 ? "停止" : trans === 1 ? "通過" : percent(trans);
      text(message, 0.856 * w, y - row * 0.5 + em * 0.88, color, em * 0.99, "center", 750, w * 0.23);
      for (let j = 0; j < rows; j++) {
        const yy = y + band * (j / (rows - 1) - 0.5);
        path(
          [
            [from, yy],
            [to, yy],
          ],
          lineColor,
          0.8,
        );
      }
      // Stratified samples keep the moving packet count stable on pause and in A/B views.
      for (let j = 0; j < n; j++) {
        const yy = y + band * ((j % rows) / (rows - 1) - 0.5);
        const clock = t / 4.1 + (Math.floor(j / rows) + 0.137 * (j % rows)) / slots;
        // Only resample when a new particle ENTERS. Rare transmissions must
        // remain possible even below the resolution of a single frame.
        const offset = (0.5 + Math.floor(clock) * 0.61803398875) % 1;
        const u = (((j * 17) % n) + offset) / n;
        const dist = medium.depth(u);
        const limit = x > 0 && dist <= x ? left + (span * dist) / x : to;
        const progress = clock % 1;
        const px = from + progress * (to - from);
        if (px > limit) {
          const f = (px - limit) / (0.068 * w);
          if (f < 1 && limit < to) {
            ctx.globalAlpha = 1 - f;
            circle(limit, yy, r * (1.25 + 1.6 * f), color, false);
            ctx.globalAlpha = 1;
          }
          continue;
        }
        const tail = clamp(w * 0.05, 10, 44);
        const a = Math.max(from, px - tail);
        const trail = gradient(a, 0, Math.max(a + 0.01, px), 0, [color + "00", color]);
        if (kind.mu && type !== "neutron") {
          const wave = [];
          for (let k = 0; k <= 24; k++)
            wave.push([a + ((px - a) * k) / 24, yy + 0.82 * r * Math.sin((k * Math.PI) / 6)]);
          path(wave, trail, Math.max(1.6, r * 0.48));
        } else
          path(
            [
              [a, yy],
              [px, yy],
            ],
            trail,
            r * 0.8,
          );
        if (alpha) {
          for (const [dx, dy] of [
            [-0.56, -0.56],
            [0.56, -0.56],
            [-0.56, 0.56],
            [0.56, 0.56],
          ])
            sphere(px + dx * r, yy + dy * r, 0.71 * r, dx * dy > 0 ? color : "#ffda99");
        } else sphere(px, yy, beta ? r : 0.82 * r, color);
      }
      if (!trans) {
        const stop = left + span * Math.min(1, medium.max / x);
        path(
          [
            [stop, y - band * 0.63],
            [stop, y + band * 0.63],
          ],
          color,
          2,
        );
      }
    });
    if (single) {
      const type = list[0],
        m1 = model(type, s.material),
        c = kinds[type].color;
      const a = 0.15 * w,
        b = 0.935 * w,
        y = bottom + em * 2.1,
        z = h - em * 2.75;
      const xEnd = Math.max(x, m1.half ? m1.half * 2 : m1.max * 1.5);
      const at = (depth) => a + ((b - a) * depth) / xEnd;
      const yAt = (depth) => z - (z - y) * m1.transmission(depth);
      text("透過率", a, bottom + em, muted, em * 0.91, "left");
      text("厚さ  " + round(xEnd, xEnd < 0.1 ? 4 : 2) + " mm", b, z + em, muted, em * 0.91, "right");
      text("100%", a - em * 0.5, y, muted, em * 0.85, "right");
      text("0", a - em * 0.5, z, muted, em * 0.85, "right");
      path(
        [
          [a, y],
          [a, z],
          [b, z],
        ],
        lineColor,
        1.6,
      );
      if (m1.half) {
        ctx.setLineDash([4, 4]);
        path(
          [
            [a, (y + z) / 2],
            [at(m1.half), (y + z) / 2],
            [at(m1.half), z],
          ],
          muted,
        );
        ctx.setLineDash([]);
        text("半価層", Math.max(a + em * 1.8, at(m1.half)), z + em, muted, em * 0.85);
      }
      const points = m1.mu ? Array.from({ length: 161 }, (_, i) => (i * xEnd) / 160) : [0, m1.min, m1.max, xEnd];
      path(
        points.map((depth) => [at(depth), yAt(depth)]),
        c,
        2.6,
      );
      path(
        [
          [at(x), z],
          [at(x), yAt(x)],
        ],
        c,
        1.4,
      );
      circle(at(x), yAt(x), em * 0.35, c);
    }
    const footer = single
      ? "● は選んだ厚さでの透過率"
      : x
        ? "○ は粒子が止まる位置、または直進する束から外れる位置"
        : "厚さが 0 mm のときは、すべて通過します";
    text(footer, w * 0.5, h - em * 0.86, muted, em * 0.89, "center", 500, w * 0.96);
    ctx.restore();
  }

  const select = (key, label, value, options) => ({ type: "select", key, label, value, options });
  let rate = 1;
  function sync({ root, inputs, state }, key) {
    const material = materials[state.material];
    const input = inputs.get("thickness").input;
    if (key === "material" || key === "reset") {
      input.max = material.max;
      input.step = material.step;
      input.value = material.preset;
      state.thickness = Number(input.value);
    }
    root.querySelectorAll("[data-plate]").forEach((btn) => {
      const preset = btn.dataset.plate;
      btn.setAttribute(
        "aria-pressed",
        String(
          preset === "none" ? !state.thickness : state.material === preset && state.thickness === material.preset,
        ),
      );
    });
    const type = state.radiation,
      kind = kinds[type];
    const lead =
      type === "all"
        ? "紙をアルミ板に替えると、通り抜けるのはどの放射線ですか。"
        : kind.name +
          "は" +
          kind.what +
          "です。" +
          (kind.mu
            ? "厚さを半価層の値に近づけ、直進する束の強さを確かめましょう。"
            : "厚さを変えて、粒子が届く距離を見てみましょう。");
    root.querySelector(".lab-lead").textContent = lead;
    root.querySelector("#stage-title").textContent =
      type === "all" ? "３種類の放射線を比べる" : kind.name + "の透過率と厚さ";
    root.querySelector(".lab-canvas").setAttribute(
      "aria-label",
      thicknessLabel(state) +
        "。" +
        rays(state)
          .map((t) => kinds[t].name + "の透過率 " + percent(model(t, state.material).transmission(state.thickness)))
          .join("、") +
        "。授業用モデル。",
    );
  }

  function mount(api) {
    const { root, inputs } = api;
    const style = document.createElement("style");
    style.textContent =
      ".rad-options{display:flex;gap:5px;align-items:center;flex-wrap:wrap}" +
      ".rad-options button{cursor:pointer;border-radius:6px;background:#fff;border:1px solid #b6c7d9;color:#27425e;font-weight:650;font-size:13px;min-height:36px;padding:5px 9px}" +
      ".rad-options button[aria-pressed=true]{background:#195891;color:white;border-color:#195891}" +
      ".rad-options button:focus-visible{outline:3px solid #df8114}" +
      ".rad-options[data-plates]{display:grid;grid-template-columns:repeat(2,1fr)}" +
      "@media(min-width:1040px){.lab-readouts{grid-template-columns:repeat(4,minmax(0,1fr))}}" +
      ".rad-extra{margin-top:10px}.lab-controls .lab-field:has(select) output{display:none}" +
      ".lab-stage-head{align-items:center}.lab-panel .lab-status{margin-top:6px}" +
      "@media(max-width:760px){.lab-panel .lab-controls{gap:10px;grid-template-columns:repeat(2,minmax(0,1fr))}.lab-panel .lab-controls>*{min-width:0}" +
      ".lab-panel .lab-controls>*:nth-child(n+3){grid-column:1/-1}.lab-panel .lab-controls select{width:100%;min-width:0}" +
      ".lab-panel .lab-lead{display:block;font-size:12px}.lab-panel .lab-status{min-height:0}.lab-stage-note{font-size:12px}}";
    root.prepend(style);
    const plates = document.createElement("div");
    plates.className = "rad-options";
    plates.dataset.plates = "";
    const button = (el, name, action) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = name;
      b.addEventListener("click", action);
      el.append(b);
      return b;
    };
    for (const [value, label] of [
      ["none", "遮蔽材なし"],
      ["paper", "紙 0.1 mm"],
      ["aluminum", "アルミ板 4 mm"],
      ["lead", "鉛 50 mm"],
    ]) {
      button(plates, label, () => {
        const input = inputs.get(value === "none" ? "thickness" : "material").input;
        input.value = value === "none" ? "0" : value;
        input.dispatchEvent(new Event("input"));
      }).dataset.plate = value;
    }
    root.querySelector(".lab-controls").append(plates);
    const extra = document.createElement("div");
    extra.className = "rad-options rad-extra";
    const slow = button(extra, "ゆっくり", () => {
      rate = rate === 1 ? 0.35 : 1;
      slow.setAttribute("aria-pressed", String(rate !== 1));
    });
    slow.setAttribute("aria-pressed", "false");
    root.querySelector(".lab-actions").after(extra);
    root.querySelector("[data-action=step]").textContent = "コマ送り";
    root.querySelector("[data-action=reset]").addEventListener("click", () => {
      rate = 1;
      slow.setAttribute("aria-pressed", "false");
    });
  }

  const lab = {
    title: "放射線の透過と遮蔽",
    subtitle: "時間と板の幅は観察用に調整しています。",
    lead: "遮蔽材を替えて透過の違いを確かめます。",
    timeRelevant: true,
    autoplay: true,
    rate: () => rate,
    stepLabel: "コマ送りで停止中",
    formula:
      "α線とβ線　物質中でエネルギーを失い、やがて止まります。粒子ごとに飛程が異なる例を示しています。\nγ線・X線・中性子線　直進する束の強さを I = I₀ exp(−μx) で表します。強さが半分になる厚さは ln 2 / μ です。μ が cm⁻¹ のときは x を cm に直して計算します。",
    focus:
      "粒子の個数は模式的に描いています。透過率は計算値です。飛程や係数は授業用の例で、実際にはエネルギーや材質により変わります。防護の設計には使えません。",
    controls: [
      select("radiation", "放射線", "all", [
        ["all", "α線・β線・γ線"],
        ...Object.entries(kinds).map(([k, v]) => [k, v.name]),
      ]),
      select(
        "material",
        "遮蔽材",
        "paper",
        Object.entries(materials).map(([k, v]) => [k, v.name]),
      ),
      { type: "range", key: "thickness", label: "厚さ x", min: 0, max: 2, step: 0.01, value: 0.1, unit: " mm" },
    ],
    mount,
    change: sync,
    compareTitle(s) {
      const type = s.radiation === "all" ? "" : kinds[s.radiation].name + "　";
      return type + thicknessLabel(s);
    },
    compareReading(s, focus) {
      const rows = metrics(s);
      return rows.find(item => item.label === focus)
        || rows.find(item => item.label === "透過率")
        || rows.find(item => item.label === "β線の透過率");
    },
    compareFocus(s, before, after) {
      if (s.radiation !== "all") return kinds[s.radiation].name + "の透過率";
      const diff = after.filter(item => item.label.includes("透過率")
        && before.some(old => old.label === item.label && old.value !== item.value));
      return diff.find(item => item.label.includes("β"))?.label || diff[0]?.label || "β線の透過率";
    },
    calc(s, t) {
      return {
        metrics: metrics(s),
        visual: {
          draw(ctx, w, h) {
            draw(ctx, w, h, s, t);
          },
        },
      };
    },
  };
  if (typeof module === "object" && module.exports)
    module.exports = { lab, model, materials, kinds, metrics, percent };
  else global.RadiationLab = lab;
})(globalThis);
