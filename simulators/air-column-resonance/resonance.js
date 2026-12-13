(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const model = window.AirColumnModel;
  const canvas = $("scene"),
    ctx = canvas.getContext("2d");
  const val = (id) => Number($(id).value);
  const checked = (id) => $(id).checked;
  const put = (id, value) => {
    if ($(id).textContent !== value) $(id).textContent = value;
  };
  const PI = Math.PI,
    tau = 2 * PI;
  const light = "#dbeaff",
    warm = "#ffcc64",
    green = "#55e3bc",
    aqua = "#8eddff";
  const dim = "#a4bdd9",
    guide = "#435c74";
  const noMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let tube = "closed-open",
    phase = 0,
    playing = !noMotion,
    p;
  let particles = [],
    width = 0,
    height = 0;
  const selection = (key, value) =>
    document.querySelectorAll("[data-" + key + "]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset[key] === value));
    });
  function conditions() {
    return model.solve({
      tube,
      mode: val("mode"),
      length: val("length"),
      soundSpeed: val("soundSpeed"),
      radius: val("radius") / 100,
      correction: checked("correction"),
    });
  }
  function makeParticles() {
    const count = val("molecules");
    let seed = 314159;
    const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
    // The marked particles start exactly on the physical mouths. Their positions
    // are integrated with the same mode as all the other air elements.
    particles = [{ x0: 1, row: 0.5, pin: true, z: 1 }];
    if (!p.closed) particles.push({ x0: 0, row: 0.5, pin: true, z: 1 });
    const n = count - particles.length;
    const rows = Math.max(4, Math.round(Math.sqrt(n / 2.8)));
    for (let row = 0; row < rows; row++) {
      const cols = Math.floor(n / rows) + (row < n % rows ? 1 : 0);
      for (let col = 0; col < cols; col++) {
        particles.push({
          x0: (col + 0.22 + rand() * 0.56) / cols,
          row: (row + 0.25 + rand() * 0.5) / rows,
          z: rand(),
          pin: false,
        });
      }
    }
    particles.sort((a, b) => a.z - b.z);
  }
  function line(x1, y1, x2, y2, color, weight = 1, dash = []) {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function text(s, x, y, color = light, size = 14, align = "center", max = width - 6) {
    ctx.font = "600 " + size + "px system-ui, 'Hiragino Sans', sans-serif";
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(s, x, y, max);
  }
  function circle(x, y, r, fill, stroke, w = 1) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = w;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
  function arrow(x, y, dx, color) {
    if (Math.abs(dx) < 1.5) return;
    const d = Math.sign(dx) * Math.min(5, Math.abs(dx) / 2);
    line(x, y, x + dx, y, color, 1.7);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + dx, y);
    ctx.lineTo(x + dx - d, y - 3);
    ctx.lineTo(x + dx - d, y + 3);
    ctx.fill();
  }
  function gradient(y, h, stops) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    for (const [t, c] of stops) g.addColorStop(t, c);
    return g;
  }
  function walls(x0, x1, y, h) {
    ctx.fillStyle = gradient(y, h, [
      [0, "#567790"],
      [0.04, "#28475b"],
      [0.21, "#28485c"],
      [0.55, "#0f2336"],
      [0.91, "#162e41"],
      [1, "#52748d"],
    ]);
    ctx.fillRect(x0, y, x1 - x0, h);
    {
      ctx.fillStyle = "#091525";
      ctx.beginPath();
      ctx.ellipse(x1, y + h / 2, Math.min(12, h * 0.085), h / 2, 0, 0, tau);
      ctx.fill();
      if (p.closed) {
        ctx.beginPath();
        ctx.ellipse(x0, y + h / 2, 9, h / 2, 0, 0, tau);
        ctx.fillStyle = "#426780";
        ctx.fill();
      }
    }
    for (const x of p.closed ? [x1] : [x0, x1]) {
      ctx.beginPath();
      ctx.ellipse(x, y + h / 2, Math.min(12, h * 0.085), h / 2, 0, 0, tau);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#9abfcf";
      ctx.stroke();
    }
    const edge = gradient(0, height, [
      [0, "#fff"],
      [1, "#7a9cb1"],
    ]);
    line(x0, y, x1, y, edge, 3);
    line(x0, y + h, x1, y + h, edge, 3);
    if (p.closed) line(x0, y, x0, y + h, edge, 5);
  }
  function draw() {
    if (!p) return;
    const box = canvas.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    // A transformed remake can be zoomed. Keep all coordinates in CSS pixels.
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const w = Math.round(width * dpr),
      h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
    const small = width < 520,
      fs = small ? 12 : 14;
    const amp = val("amplitude"),
      osc = Math.cos(phase * tau);
    // Allow space outside BOTH mouths, even at the largest correction/length ratio.
    // Keep a short pipe legible at high harmonics while showing the change in L.
    const available = width - 2 * Math.max(small ? 32 : 45, width * 0.078);
    const lengthFraction = 0.66 + (0.34 * Math.log(p.length / 0.3)) / Math.log(1.6 / 0.3);
    const span = available * lengthFraction;
    const x0 = (width - span) / 2,
      x1 = x0 + span,
      scale = span / p.length;
    const X = (x) => x0 + x * scale,
      left = X(p.left),
      right = X(p.right);
    const curves = checked("showCurves"),
      markers = checked("showMarkers");
    const y = small ? 66 : 72,
      tubeH = Math.min(curves ? height * 0.29 : height * 0.44, 200);
    const floor = y + tubeH,
      mid = y + tubeH / 2,
      graphTop = floor + (small ? 69 : 81);
    const graphBottom = height - 24,
      zero = (graphTop + graphBottom) * 0.5;
    const density = val("density"),
      band = checked("showDensity");
    ctx.fillStyle = gradient(0, height, [
      [0, "#193952"],
      [0.55, "#091929"],
      [1, "#091321"],
    ]);
    ctx.fillRect(0, 0, width, height);
    text("L = " + p.length.toFixed(2) + " m", width / 2, 17, light, fs);
    line(x0, 31, x1, 31, dim);
    for (const x of [x0, x1]) line(x, 26, x, 36, dim);
    text(p.closed ? "閉口端" : "開口端", x0, y - 17, light, fs);
    text("開口端", x1, y - 17, light, fs);
    if (p.correction) {
      for (const [mouth, end] of p.closed
        ? [[x1, right]]
        : [
            [x0, left],
            [x1, right],
          ]) {
        ctx.fillStyle = "#fabe4529";
        ctx.fillRect(Math.min(mouth, end), y, Math.abs(end - mouth), tubeH);
        line(mouth, 31, end, 31, warm, 2);
        line(end, 24, end, 37, warm, 1.8);
        line(end, 37, end, curves ? graphBottom : floor + 8, warm, 1.6, [4, 4]);
      }
    }
    walls(x0, x1, y, tubeH);
    if (band && amp > 0) {
      for (let i = 0; i < x1 - x0; i += 2) {
        const d = model.profile(i / scale, p).rho * osc;
        ctx.globalAlpha = Math.min(0.38, Math.abs(d) * amp * density * 0.34);
        ctx.fillStyle = d > 0 ? "#ff6631" : "#1e9eff";
        ctx.fillRect(x0 + i, y + 2, Math.min(2, x1 - x0 - i), tubeH - 4);
      }
      ctx.globalAlpha = 1;
    }
    if (markers) {
      for (const [coords, color] of [
        [p.nodes, green],
        [p.antinodes, warm],
      ]) {
        for (const at of coords) {
          const px = X(at);
          line(px, y - 5, px, floor + 5, color, 1.5, [4, 4]);
          if (curves) line(px, graphTop - 4, px, graphBottom, color + "99", 1, [4, 4]);
          text(color === green ? "節" : "腹", px, floor + 15, color, fs);
        }
      }
    }
    if (checked("showArrows")) {
      const n = small ? 8 : 14;
      for (let j = 1; j < n; j++) {
        const at = (p.length * j) / n,
          dx = scale * model.position(at, p, amp, phase).dx;
        arrow(X(at), y + 10, dx, "#d9eeff");
      }
    }
    const maxR = Math.max(2.05, Math.min(6.3, tubeH / 20, (x1 - x0) / Math.sqrt(particles.length) / 5.6));
    for (const particle of particles) {
      const rest = particle.x0 * p.length;
      const a = model.position(rest, p, amp, phase);
      const px = X(a.x),
        py = particle.pin ? mid : y + 14 + particle.row * (tubeH - 27);
      const d = Math.min(1, (Math.abs(model.profile(rest, p).rho * osc) * density * amp) / 0.95);
      let r = particle.pin ? (small ? 5.1 : 6.6) : maxR * (0.69 + 0.5 * particle.z);
      const tint = a.compression > 0 ? [255, 106, 55] : [48, 169, 255];
      const color = particle.pin
        ? "#ffd35a"
        : "rgb(" + [199, 228, 242].map((v, i) => Math.round(v + (tint[i] - v) * d)).join(",") + ")";
      if (particle.pin) {
        const center = X(rest),
          reach = Math.abs(model.profile(rest, p).u) * model.excursion(p, amp) * scale;
        line(center - reach, py, center + reach, py, warm, 2);
        circle(center, py, r + 3, null, "#fffaf3aa", 1.3);
        circle(px, py, r + 2, "#162433", "#ffcc45", 1.8);
        if (checked("showArrows")) arrow(center, py - 16, px - center, warm);
      }
      const g = ctx.createRadialGradient(px - r * 0.37, py - r * 0.43, 0, px, py, r * 1.08);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.32, color);
      g.addColorStop(0.74, color);
      g.addColorStop(1, "#274263");
      circle(px, py, r, g);
    }
    if (band && Math.abs(osc) * amp * density > 0.1) {
      for (const node of p.nodes) {
        const dense = model.profile(node, p).rho * osc > 0;
        const px = Math.max(x0 + 14, Math.min(x1 - 14, X(node))),
          py = floor - 15;
        if (px < x0 - 1 || px > x1 + 1) continue;
        ctx.fillStyle = dense ? "#85391b" : "#0c5179";
        ctx.fillRect(px - 10, py - 9, 20, 18);
        text(dense ? "密" : "疎", px, py, "#fff", 12);
      }
    }
    {
      ctx.fillStyle = gradient(y, tubeH, [
        [0, "#ecfaff19"],
        [0.09, "#f0feff32"],
        [0.16, "#ffffff03"],
        [0.8, "#a5d2ea03"],
        [0.94, "#d8efff22"],
        [1, "#a5d2ea00"],
      ]);
      ctx.fillRect(x0, y, x1 - x0, tubeH);
    }
    const off = p.correction ? "ΔL = " + (p.delta * 100).toFixed(3) + " cm" + (p.closed ? "" : " × 2") : "補正なし";
    text(curves ? "変位 u" : "管の実効長", 12, floor + 42, aqua, fs, "left");
    text(
      off + "　L′ = " + p.effective.toFixed(3) + " m",
      width - 12,
      floor + 42,
      warm,
      fs,
      "right",
      width - (curves ? 82 : 106),
    );
    if (!curves) return;
    const radius = Math.max(8, (graphBottom - graphTop) * 0.44);
    line(left, zero, right, zero, "#91a8bd", 1.5);
    line(x0, graphTop - 4, x0, graphBottom, guide);
    line(x1, graphTop - 4, x1, graphBottom, guide);
    text("+", x0 - 16, graphTop + 3, dim, 13);
    text("−", x0 - 16, graphBottom - 5, dim, 13);
    text("管に沿った位置 x →", width - 12, height - 12, dim, fs, "right");
    const factor = amp / 1.4;
    function curve(q, color, weight, dash) {
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.setLineDash(dash);
      ctx.beginPath();
      const points = Math.max(230, Math.ceil(right - left));
      for (let i = 0; i <= points; i++) {
        const x = p.left + (p.effective * i) / points;
        const cy = zero - q * radius * model.profile(x, p).u * factor;
        if (i === 0) ctx.moveTo(X(x), cy);
        else ctx.lineTo(X(x), cy);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
    curve(1, "#718da5", 1.3, [5, 4]);
    curve(-1, "#718da5", 1.3, [5, 4]);
    curve(osc, aqua, 2.7, []);
    for (const x of p.closed ? [p.length] : [0, p.length]) {
      const v = model.profile(x, p).u * factor * osc;
      circle(X(x), zero - radius * v, 4, warm, "#152632", 1.2);
    }
    if (markers) for (const x of p.nodes) circle(X(x), zero, 3.7, green);
    if (p.correction && markers)
      for (const x of p.closed ? [p.right] : [p.left, p.right]) {
        circle(X(x), zero - model.profile(x, p).u * radius * factor * osc, 5.6, null, warm, 1.3);
      }
  }
  function phaseUI() {
    $("phase").value = phase;
    put("phaseReadout", phase.toFixed(2) + " T");
  }
  function playback() {
    put("playPause", playing ? "一時停止" : "再生");
    put("statusText", (playing ? "再生中" : "停止中") + "　スロー表示。白い輪が管口の粒子のつり合いの位置です。");
  }
  function update() {
    p = conditions();
    const name = p.harmonic === 1 ? "基本振動" : p.harmonic + "倍振動";
    const pipe = p.closed ? "片端閉管" : "両端開管";
    selection("tube", tube);
    $("radius").disabled = !p.correction;
    $("mouthInset").hidden = !p.correction;
    $("shift").style.width = (p.delta / 0.0305) * 68 + "%";
    document.querySelector(".drawing").classList.toggle("short", !checked("showCurves"));
    $("limitText").hidden = !p.correction || p.longWave;
    put("modeTitle", pipe + "の" + name);
    put("modeText", name);
    put("lengthText", p.length.toFixed(2) + " m");
    put("radiusText", (p.radius * 100).toFixed(1) + " cm");
    put("deltaText", (p.delta * 100).toFixed(3) + " cm");
    put("speedText", val("speed").toFixed(1) + "倍");
    put("moleculeText", val("molecules") + " 個");
    put("soundSpeedText", p.soundSpeed + " m/s");
    for (const key of ["amplitude", "density"]) put(key + "Text", Math.round(val(key) * 100) + "%");
    put("frequencyReadout", p.frequency.toFixed(1) + " Hz");
    put("wavelengthReadout", p.wavelength.toFixed(3) + " m");
    put("effectiveReadout", p.effective.toFixed(3) + " m");
    put(
      "compareText",
      p.correction
        ? "補正なし " +
            p.idealFrequency.toFixed(1) +
            " Hz → 補正あり " +
            p.frequency.toFixed(1) +
            " Hz（" +
            (100 * (1 - p.frequency / p.idealFrequency)).toFixed(1) +
            "% 低下）"
        : "管口に変位の腹があります。補正を入れると腹が外側に移ります。",
    );
    put(
      "boundaryReadout",
      (p.closed ? "閉じた左端は変位の節・圧力の腹です。" : "両方の管口で空気が出入りします。") +
        (p.correction
          ? "管口の外側 " + (p.delta * 100).toFixed(3) + " cm に変位の腹・圧力の節があるとみなします。"
          : "開いた端は変位の腹・圧力の節です。"),
    );
    put(
      "formulaText",
      "L′ = L" +
        (p.correction ? (p.closed ? " + ΔL" : " + 2ΔL") : "") +
        "　　λ = " +
        (p.closed ? "4" : "2") +
        "L′/" +
        p.harmonic +
        "　　f = v/λ",
    );
    phaseUI();
    playback();
    draw();
  }
  for (const b of document.querySelectorAll("[data-tube]"))
    b.onclick = () => {
      tube = b.dataset.tube;
      p = conditions();
      makeParticles();
      update();
    };
  document.querySelectorAll(".air input").forEach(
    (input) =>
      (input.oninput = () => {
        if (input.id === "phase") {
          playing = false;
          phase = val("phase");
        }
        if (input.id === "molecules") makeParticles();
        update();
      }),
  );
  $("stepForward").onclick = () => {
    playing = false;
    phase = (phase + 1 / 32) % 1;
    update();
  };
  $("reset").onclick = () => {
    phase = 0;
    update();
  };
  $("initial").onclick = () => {
    for (const el of document.querySelectorAll(".air input")) {
      if (el.type === "checkbox") el.checked = el.defaultChecked;
      else el.value = el.defaultValue;
    }
    tube = "closed-open";
    phase = 0;
    p = conditions();
    makeParticles();
    update();
  };
  $("playPause").onclick = () => {
    playing = !playing;
    playback();
  };
  p = conditions();
  makeParticles();
  update();
  new ResizeObserver(draw).observe(canvas);
  const clock = new PhysicsSimClock.FixedStepClock({
    step: 1 / 120,
    onStep(dt) {
      if (playing) phase = (phase + dt * val("speed") * 0.45) % 1;
    },
    onRender() {
      if (playing) {
        phaseUI();
        draw();
      }
    },
  });
  clock.start();
})();
