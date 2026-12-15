// node scripts/verify-ohm-water.cjs --model   (no Playwright required)
// node scripts/verify-ohm-water.cjs http://127.0.0.1:8765/ local
"use strict";
const assert = require("node:assert/strict");
const { solve, initial, motion } = require("../simulators/ohm-water/model.js");
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, a + " != " + b);
const modes = ["series", "parallel"];

function testModel() {
  let cases = 0;
  const levels = new Map();
  for (const cells of [1, 2, 3])
    for (const lamps of [1, 2, 3])
      for (const cellMode of modes)
        for (const lampMode of lamps === 3 ? [...modes, "mixed"] : modes)
          for (let v = 10; v <= 15; v++)
            for (let r = 3; r <= 15; r++)
              for (const closed of [true, false]) {
                const volts = v / 10;
                const s = solve({ cells, lamps, cellMode, lampMode, closed, volts, ohms: r });
                const m = motion(s);
                const e = cellMode === "parallel" ? volts : volts * cells;
                const mixed = lampMode === "mixed";
                const series = lampMode === "series";
                const u = !closed ? 0 : e / (mixed ? 2 : series ? lamps : 1);
                const i = u / r;
                const total = mixed ? 3 * i : series ? i : i * lamps;
                near(s.voltage, e);
                near(s.current, total);
                near(s.resistance, mixed ? (2 * r) / 3 : series ? r * lamps : r / lamps);
                near(s.cellCurrent, cellMode === "parallel" ? total / cells : total);
                near(s.power, volts * s.cellCurrent * cells);
                near(s.power, s.loads.reduce((sum, b) => sum + b.count * b.lampPower, 0));
                near(s.current, s.loads.reduce((sum, b) => sum + b.lampCurrent, 0));
                near(m.mainSpeed, 84 * total);
                assert.equal(s.branches, mixed ? 2 : series ? 1 : lamps);
                near(s.loads.reduce((sum, b) => sum + b.count, 0), lamps);
                s.loads.forEach((b, j) => {
                  const gain = mixed && j === 1 ? 2 : 1;
                  near(b.lampCurrent, gain * i);
                  near(b.lampPower, gain ** 2 * u ** 2 / r);
                  near(b.lampVoltage * b.count + s.switchVoltage, e);
                  near(b.fraction * m.mainSpeed, 84 * b.lampCurrent);
                  const visual = m.loads[j];
                  for (const value of [visual.light, visual.wheelRps, m.mainSpeed, m.pumpRps]) {
                    assert.ok(closed ? value > 0 : value === 0);
                  }
                  assert.ok(visual.light >= 0 && visual.light <= 1);
                  levels.set(+b.lampPower.toPrecision(10), visual);
                });
                cases++;
              }
  let last = -1;
  for (const [, m] of [...levels].sort((a, b) => a[0] - b[0])) {
    assert.ok(m.light > last);
    near(m.light, m.wheelRps / 0.86);
    last = m.light;
  }
  for (const bad of [{ cells: 4 }, { lamps: -1 }, { ohms: 0 }, { volts: NaN }, { closed: "true" },
                     { ohms: Infinity }, { cellMode: "unknown" }, { lampMode: null }, { lampMode: "mixed", lamps: 2 }, { cellMode: "mixed", cells: 3 }]) {
    assert.throws(() => solve({ ...initial, ...bad }), RangeError);
  }
  console.log("Ohm model OK", { cases, powerLevels: levels.size, rejected: 10 });
}
testModel();

// The public page is tested through its controls. Model assertions above are an
// independent calculation path, not a substitute for checking SVG geometry.
async function browserTest() {
  const { base, label, launch, dump } = require("./lesson-checks.cjs");
  const url = new URL("simulators/ohm-water/", base).href;
  const browser = await launch(), errors = [];
  const report = { url, engine: browser.browserType().name(), errors };
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, hasTouch: true });
    const p = await context.newPage();
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error" && !m.location().url.endsWith("/favicon.ico")) errors.push(m.text());
    });
    p.on("request", (r) => {
      if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== new URL(base).origin) errors.push("external " + r.url());
    });
    const loc = (sel) => p.locator(sel);
    const act = (key, val) => loc('[data-key="' + key + '"] button[value="' + val + '"]').click();
    const read = async () => loc("#metrics strong").allTextContents();
    const motionSample = () => p.evaluate(() => {
      const get = (css, name) => [...document.querySelectorAll(css)].map(el => el.getAttribute(name));
      return {
        wheels: get("#water .wheel .rotor", "transform"),
        pumps: get("#water .pump .rotor", "transform"),
        flow: get("#water .flow.load", "stroke-dashoffset"),
        charge: get("#circuit .charge.load", "stroke-dashoffset"),
        light: get("#circuit .bulb", "data-light").map(Number),
      };
    });
    const go = async (to) => {
      const r = await p.goto(to, { waitUntil: "load", timeout: 30000 });
      assert.equal(r.status(), 200);
      await loc("#water .wheel").first().waitFor();
      assert.match(await p.title(), /オームの法則と水流/);
    };
    await go(url);
    await loc(".lesson-menu").waitFor({ state: "attached" });
    assert.deepEqual(await read(), ["3 V", "3 Ω", "1 A", "1.5 W"]);
    await loc("#compare").click();
    await act("lampMode", "mixed");
    const mix = ["3 V", "4 Ω", "0.75 A", "2.25 W"];
    assert.deepEqual(await read(), mix);
    assert.deepEqual(await loc("#mixedReadings span").allTextContents(),
      ["0.25 A", "各1.5 V", "各0.375 W", "0.5 A", "3 V", "1.5 W"]);
    assert.match(await loc("#pairs").textContent(), /電力の合計基準　3 W現在　2.25 W/);
    const before = await motionSample();
    assert.ok(before.light[0] > 0 && before.light[0] === before.light[1] && before.light[2] > before.light[1]);
    await p.waitForFunction(start => {
      const wheels = [...document.querySelectorAll(".wheel .rotor")];
      return wheels.every((e, i) => e.getAttribute("transform") !== start[i]);
    }, before.wheels);
    const moving = await motionSample();
    assert.notDeepEqual(before.pumps, moving.pumps);
    assert.notDeepEqual(before.flow, moving.flow);
    assert.deepEqual(moving.flow, moving.charge);
    near(+moving.flow[0], +moving.flow[1]);
    near(2 * +moving.flow[0], +moving.flow[2]);
    assert.equal(moving.wheels[0], moving.wheels[1]);
    assert.notEqual(moving.wheels[0], moving.wheels[2]);
    await loc("#play").click();
    const still = await motionSample();
    await p.waitForTimeout(160);
    assert.deepEqual(await motionSample(), still);
    await loc("#symbols").click();
    assert.equal(await loc("#circuit .bulb").count(), 3);
    assert.deepEqual(await motionSample(), still);
    await loc("#power").tap();
    assert.deepEqual(await read(), ["3 V", "4 Ω", "0 A", "0 W"]);
    const off = await motionSample();
    assert.equal(off.flow.length + off.charge.length, 0);
    assert.deepEqual(off.light, [0, 0, 0]);
    assert.equal(await loc("#play").isDisabled(), true);
    assert.match(await loc("#circuit").textContent(), /切　3 V/);
    await loc("#power").press("Space");
    assert.deepEqual(await read(), mix);
    await loc("#restore").click();
    assert.deepEqual(await read(), ["3 V", "3 Ω", "1 A", "1.5 W"]);
    await act("lamps", 1);
    await act("lampMode", "mixed");
    await loc("#replace").click();
    await act("lamps", 2);
    assert.equal(await loc("#mixedReadings").isVisible(), false);
    await loc("#restore").click();
    assert.deepEqual(await read(), mix);
    await loc("#compare").click();
    await loc("#symbols").click();
    await loc("#volts").press("Home");
    await loc("#ohms").press("End");
    assert.deepEqual(await read(), ["2 V", "10 Ω", "0.2 A", "0.4 W"]);
    assert.match(await loc("#math").textContent(), /A・B 各/);
    report.example = mix;
    report.playPauseSwitchCompare = true;

    // Cover each distinct topology without counting a one-cell "parallel" as a separate picture.
    report.topologies = await p.evaluate(() => {
      const find = (selector) => document.querySelector(selector);
      const list = (selector) => [...document.querySelectorAll(selector)];
      const set = (k, v) => find('[data-key="' + k + '"] button[value="' + v + '"]').click();
      const verify = (ok, what) => { if (!ok) throw Error("Topology " + count + ": " + what); };
      let count = 0;
      const kinds = [[1, ""], [2, "series"], [2, "parallel"], [3, "series"], [3, "parallel"]];
      for (const [cells, source] of kinds) {
        set("cells", cells);
        if (source) set("cellMode", source);
        for (const [lamps, mode] of [...kinds, [3, "mixed"]]) {
          set("lamps", lamps);
          if (mode) set("lampMode", mode);
          const e = source === "series" ? cells : 1;
          const r = mode === "mixed" ? 10 : mode === "parallel" ? 15 / lamps : 15 * lamps;
          const V = find("#water .feed").getPointAtLength(0).y;
          verify(Math.abs(288 - V - 52 * e) < .01, "head");
          verify(Math.abs(parseFloat(find("#current").textContent) - e / r) < .00051, "total current");
          verify(list(".wheel").length === lamps && list(".bulb").length === lamps, "loads");
          verify(list(".pump").length === cells && list(".cell").length === cells, "sources");
          for (const css of [".flow", ".charge"]) {
            const paths = list(css + ".load");
            const shares = paths.map(el => Number(el.dataset.rate));
            const down = paths.map(el => el.getPointAtLength(el.getTotalLength()).y - el.getPointAtLength(0).y);
            const totalDrop = css === ".flow" ? 52 * e : 236;
            for (let j = 0; j < lamps; j++) {
              const k = mode === "mixed" ? (j === 2 ? 2 : 1) / 3 : mode === "parallel" ? 1 / lamps : 1;
              const steps = mode === "mixed" ? (j === 2 ? 1 : 2) : mode === "series" ? lamps : 1;
              verify(Math.abs(shares[j] - k) < 1e-9, "current fraction");
              verify(Math.abs(down[j] * steps - totalDrop) < .01, "drop direction or size");
            }
            for (const q of list(css + ".source")) {
              verify(q.getPointAtLength(0).y > q.getPointAtLength(q.getTotalLength()).y, "source direction");
              verify(Math.abs(+q.dataset.rate - (source === "parallel" ? 1 / cells : 1)) < 1e-9, "source fraction");
            }
          }
          count++;
        }
      }
      return count;
    });
    assert.equal(report.topologies, 30);

    await loc("#reset").click();
    assert.deepEqual(await read(), ["3 V", "3 Ω", "1 A", "1.5 W"]);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await go(url + "?mode=mixed");
    assert.deepEqual(await read(), mix);
    assert.equal(await loc("#playText").textContent(), "再生");
    const quiet = await motionSample();
    await p.waitForTimeout(130);
    assert.deepEqual(quiet, await motionSample());
    await loc("#slow").click();
    await loc("#play").click();
    await p.waitForFunction(() => Number(document.querySelector(".flow.load").getAttribute("stroke-dashoffset")) < 0);
    await loc("#play").click();
    assert.equal(await loc("#slow").getAttribute("aria-pressed"), "true");
    report.slowAndReduced = true;
    // Check rendered geometry including the narrow widths on either side of layout changes.
    const widths = [1600, 1366, 1280, 1191, 1120, 1071, 1024, 961, 960, 820, 768, 761, 700, 561, 480, 400, 390, 360, 320];
    report.sizes = {};
    for (const width of widths) {
      await p.setViewportSize({ width, height: width > 1000 ? 720 : 844 });
      const issues = await p.evaluate(() => {
        const issues = [];
        if (document.documentElement.scrollWidth > innerWidth + 1) issues.push("page width");
        const findAll = (selector) => [...document.querySelectorAll(selector)];
        for (const el of findAll("main button:not([hidden]), main input")) {
          const box = el.getBoundingClientRect();
          if (!box.width) continue;
          if (box.height < 36 || box.width < 35 || box.right > innerWidth + 1 || box.left < 0) issues.push(el.outerHTML.slice(0, 82));
          const bank = el.closest(".bank");
          if (bank && box.right > bank.getBoundingClientRect().right + 1) issues.push("out of " + bank.className);
        }
        for (const el of findAll(".diagram text, #mixedReadings span, #mixedReadings strong")) {
          const box = el.getBoundingClientRect(), bounds = el.closest("figure,#mixedReadings").getBoundingClientRect();
          if (box.left < bounds.left - 1 || box.right > bounds.right + 1 ||
              box.top < bounds.top - 1 || box.bottom > bounds.bottom + 1) issues.push(el.textContent);
        }
        return issues;
      });
      report.sizes[width] = issues;
    }
    await loc("#volts").press("ArrowLeft");
    assert.equal(await loc("#vText").textContent(), "1.4 V");
    await loc("#reset").click();
    assert.deepEqual(await read(), mix);
    await go(url + "?mode=invalid");
    assert.deepEqual(await read(), ["3 V", "3 Ω", "1 A", "1.5 W"]);
    assert.deepEqual(Object.values(report.sizes).flat(), [], JSON.stringify(report.sizes));
    assert.deepEqual(errors, []);
    report.pass = true;
    console.log("Ohm water UI OK", report.engine, report.topologies, "connections,", widths.length, "widths");
  } finally {
    dump(label + "-ohm-water", report);
    await browser.close();
  }
}
if (process.argv[2] !== "--model") browserTest().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
