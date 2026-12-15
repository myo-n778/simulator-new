(function () {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const { initial: defaults, solve } = window.OhmWater;
  const initial = new URLSearchParams(location.search).get("mode") === "mixed"
    ? { ...defaults, lamps: 3, lampMode: "mixed" } : defaults;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const phase = { travel: 0, pump: 0, wheels: [0, 0, 0] };
  const metrics = (mixed) => [
    ["voltage", "電源の電圧", "V"],
    ["resistance", "合成抵抗", "Ω"],
    ["current", "全体の電流", "A"],
    mixed ? ["power", "電力の合計", "W"] : ["lampPower", "豆電球1個の電力", "W"],
  ];
  const reading = (s, key) => key === "lampPower" ? s.loads[0].lampPower : s[key];
  const num = (v) => String(+v.toFixed(3));
  const quantity = (v, unit) => num(v) + " " + unit;
  const config = { ...initial };
  let paused = reduced.matches, slow = false, symbols = false;
  let frame = 0, lastTime = 0, paint, baseline;
  const mode = (count, series) => count + "個" + (count === 1 ? "" : series ? "直列" : "並列");
  const text = (id, value) => { byId(id).textContent = value; };
  function setPressed(id, on) { byId(id).setAttribute("aria-pressed", on); }

  function tick(time) {
    const dt = lastTime ? Math.min(.08, (time - lastTime) / 1000) : 0;
    lastTime = time;
    paint(phase, slow ? dt * .3 : dt);
    frame = requestAnimationFrame(tick);
  }
  function syncClock() {
    cancelAnimationFrame(frame);
    lastTime = 0;
    if (config.closed && !paused && !document.hidden) frame = requestAnimationFrame(tick);
    byId("playIcon").setAttribute("d", paused ? "M4 2L18 10 4 18Z" : "M4 3h4v14H4ZM12 3h4v14h-4Z");
    text("playText", paused ? "再生" : "一時停止");
    byId("play").disabled = byId("slow").disabled = !config.closed;
    setPressed("slow", slow);
  }
  document.addEventListener("visibilitychange", syncClock);
  reduced.addEventListener("change", () => { paused = reduced.matches; syncClock(); });

  function observation(s, changed) {
    if (!s.closed) return "弁を閉じると水は止まります。スイッチの両端には " +
      quantity(s.voltage, "V") + " の電圧がかかり、豆電球には電流が流れません。";
    if (s.mixed) return "AとBは直列で、Cだけの枝と並列です。Cを流れる電流はAの2倍、Cの電力はAの4倍です。";
    if (changed === "cells" || changed === "cellMode" || changed === "volts") {
      if (s.sources > 1) return "並列のポンプは同じ高さまで水を上げます。電圧は " + quantity(s.volts, "V") +
        " のまま、電池1個が " + quantity(s.cellCurrent, "A") + " ずつ分担します。";
      if (s.cells > 1) return "ポンプを直列につなぐと、上げる高さが足し合わされます。電圧は " +
        quantity(s.volts, "V") + " × " + s.cells + " ＝ " + quantity(s.voltage, "V") + " です。";
      return "ポンプ1台で水を上げます。電池1個の電圧が、そのまま電源の電圧になります。";
    }
    if (changed === "ohms") return "同じ電圧なら、抵抗が大きいほど流量は減ります。水車はゆっくり回り、豆電球は暗くなります。";
    if (s.drops > 1) return "直列では、どの水車にも同じ量の水が流れます。電圧は分かれ、豆電球1個には " +
      quantity(s.loads[0].lampVoltage, "V") + " ずつかかります。";
    if (s.branches > 1) return "並列では、どの水車も落差は同じです。全体の電流 " +
      quantity(s.current, "A") + " が、豆電球に " + quantity(s.loads[0].lampCurrent, "A") + " ずつ分かれます。";
    return "水位差が大きいほど、同じ抵抗に流れる電流は大きくなります。電池の個数や電圧を変えてみましょう。";
  }
  function comparison(s) {
    const show = !!baseline;
    byId("comparison").hidden = !show;
    byId("compare").setAttribute("aria-expanded", show);
    text("compare", show ? "比較を終える" : "今の条件と比べる");
    const pairs = byId("pairs");
    pairs.replaceChildren();
    if (!show) return;
    const b = baseline;
    text("baseline", "基準　電池 " + mode(b.cells, b.lifts > 1) + "（各" + quantity(b.volts, "V") +
      "）　豆電球 " + (b.mixed ? "混合（A・B直列とC）" : mode(b.lamps, b.drops > 1)) + "（各" + quantity(b.ohms, "Ω") +
      "）　スイッチ " + (b.closed ? "入" : "切"));
    for (const [name, title, unit] of metrics(b.mixed || s.mixed)) {
      const pair = document.createElement("div");
      const header = document.createElement("p");
      header.textContent = title;
      pair.append(header);
      const scale = Math.max(reading(s, name), reading(b, name)) || 1;
      for (const [desc, val] of [["基準", reading(b, name)], ["現在", reading(s, name)]]) {
        const value = document.createElement("span"), bar = document.createElement("i");
        value.textContent = desc + "　" + quantity(val, unit);
        bar.style.width = 100 * val / scale + "%";
        pair.append(value, bar);
      }
      pairs.append(pair);
    }
  }

  function render(changed) {
    const s = solve(config);
    for (const group of document.querySelectorAll(".choice")) {
      const key = group.dataset.key;
      const single = (key === "cellMode" && s.cells === 1) || (key === "lampMode" && s.lamps === 1);
      for (const button of group.querySelectorAll("button")) {
        button.disabled = single && button.value !== "mixed";
        button.setAttribute("aria-pressed", !single && String(s[key]) === button.value);
      }
    }
    for (const key of ["volts", "ohms"]) byId(key).value = s[key];
    text("vText", s.volts.toFixed(1) + " V");
    text("rText", quantity(s.ohms, "Ω"));
    byId("power").setAttribute("aria-checked", s.closed);
    text("onOff", s.closed ? "入" : "切");
    setPressed("symbols", symbols);
    text("powerLabel", s.mixed ? "電力の合計" : "豆電球1個の電力");
    for (const [name, , unit] of metrics(s.mixed)) {
      const el = byId(name === "power" ? "lampPower" : name), suffix = document.createElement("small");
      suffix.textContent = " " + unit;
      el.replaceChildren(num(reading(s, name)), suffix);
    }
    text("lift", "＋" + quantity(s.volts, "V"));
    text("sourceI", quantity(s.cellCurrent, "A"));
    byId("dropBox").hidden = byId("branchBox").hidden = s.mixed;
    byId("mixedReadings").hidden = !s.mixed;
    byId("stage").classList.toggle("mixed", s.mixed);
    const [a, c] = s.loads;
    if (s.mixed) {
      for (const [key, load, each] of [["pair", a, "各"], ["solo", c, ""]]) {
        text(key + "Flow", quantity(load.lampCurrent, "A"));
        text(key + "V", each + quantity(load.lampVoltage, "V"));
        text(key + "P", each + quantity(load.lampPower, "W"));
      }
    } else {
      text("drop", (s.closed ? "−" : "") + quantity(a.lampVoltage, "V"));
      text("branchI", quantity(a.lampCurrent, "A"));
    }
    text("observation", observation(s, changed));
    const rOp = s.lampMode === "series" ? " × " : " ÷ ";
    const resistance = s.mixed
      ? "合成抵抗　1 / R = 1 / (" + quantity(a.branchR, "Ω") + ") ＋ 1 / (" + quantity(c.branchR, "Ω") +
        ")\nR = " + quantity(s.resistance, "Ω")
      : "合成抵抗　" + quantity(s.ohms, "Ω") + (s.lamps > 1 ? rOp + s.lamps + " → " + quantity(s.resistance, "Ω") : "");
    const product = (load) => quantity(load.lampVoltage, "V") + " × " + quantity(load.lampCurrent, "A") +
      " → " + quantity(load.lampPower, "W");
    text("math", [
      resistance,
      s.closed ? "全体の電流　" + quantity(s.voltage, "V") + " ÷ " + quantity(s.resistance, "Ω") +
        " → " + quantity(s.current, "A") : "スイッチが切れているので、電流は 0 A",
      "豆電球1個の電力　P = VI",
      s.mixed ? "A・B 各　" + product(a) + "\nC　" + product(c) : product(a),
      "電力の合計　" + quantity(s.power, "W") + "（表示値は小数第3位まで）",
    ].join("\n"));
    comparison(s);
    paint = window.drawOhmWater(s, symbols);
    paint(phase, 0);
    syncClock();
  }

  for (const button of document.querySelectorAll(".choice button")) {
    button.addEventListener("click", () => {
      const key = button.parentElement.dataset.key;
      config[key] = typeof config[key] === "number" ? Number(button.value) : button.value;
      if (key === "lampMode" && config.lampMode === "mixed") config.lamps = 3;
      if (key === "lamps" && config.lamps < 3 && config.lampMode === "mixed") config.lampMode = "parallel";
      render(key);
    });
  }
  for (const key of ["volts", "ohms"]) {
    byId(key).addEventListener("input", (e) => {
      config[key] = e.target.valueAsNumber;
      render(key);
    });
  }
  byId("power").onclick = () => { config.closed = !config.closed; render(); };
  byId("symbols").onclick = () => { symbols = !symbols; render(); };
  byId("play").onclick = () => { paused = !paused; syncClock(); };
  byId("slow").onclick = () => { slow = !slow; syncClock(); };
  byId("compare").onclick = () => {
    baseline = baseline ? null : solve(config);
    comparison(solve(config));
    if (baseline) byId("comparison").scrollIntoView({ block: "nearest" });
  };
  byId("replace").onclick = () => { baseline = solve(config); comparison(baseline); };
  byId("restore").onclick = () => {
    for (const key of Object.keys(config)) config[key] = baseline[key];
    render();
  };
  byId("reset").onclick = () => {
    Object.assign(config, initial);
    Object.assign(phase, { travel: 0, pump: 0, wheels: [0, 0, 0] });
    baseline = null;
    paused = reduced.matches;
    symbols = slow = false;
    render();
  };
  render();
})();
