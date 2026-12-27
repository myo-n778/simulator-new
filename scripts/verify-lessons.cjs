// Exercise a material control and compare rendered pixels, plot paths or dice counts.
"use strict";
const { base, label, versions, launch, dump, each } = require("./lesson-checks.cjs");
const assert = require("node:assert/strict"),
  crypto = require("node:crypto");
const choices = {
  momentum: "x1",
  restitution: "dropHeight",
  "relative-velocity": "oneVA",
  "uniform-circular-motion": "radius",
  "ellipse-string": "focusDistance",
  "car-vertical-throw": "throwSpeed",
  projectile: "ang",
  pendulum: "th0",
  "spring-oscillation": "q0",
  "galton-board": "rowCount",
  bowling: "handOffset",
  "spring-horizontal": "x0",
  "spring-vertical": "y0",
  "double-spring": "x0",
  ladder: "thetaRange",
  "inclined-block": "height",
  "center-of-mass-disk": "holeRatio",
  "rod-tension": "angle",
  "pulley-work": "liftHeight",
  "resultant-velocity": "boatSpeed",
  "loop-coaster": "radius",
  wave: "A",
  "wave-reflection": "amplitude",
  "circular-wave": "amplitude",
  "air-column-resonance": "length",
  "ohm-water": "volts",
  "light-rgb": "red",
  "gas-molecule": "tSlider",
  "ideal-gas-process": "sampleN",
  gravitation: "zoomMul",
  "planet-retrograde": "zoom",
  venus: "time",
  "reverse-belt": "start-rank",
};
const wait = (p, n = 90) => p.waitForTimeout(n);
async function checkLabScroll(p) {
  const viewport = p.viewportSize();
  await p.setViewportSize({ width: 1280, height: 720 });
  await p.evaluate(() => window.scrollTo(0, 250));
  await wait(p);
  const result = await p.evaluate(() => {
    const drawing = document.querySelector(".lab-canvas").getBoundingClientRect();
    const readings = document.querySelector(".lab-readouts").getBoundingClientRect();
    const target = document.querySelector(".lab-comparison > button");
    const zoom = document.querySelector("[data-zoom-label]");
    const field = document.querySelector(".lab-controls :is(input,select)");
    const browserZoom = !zoom || ["metaKey", "ctrlKey"].every((modifier) =>
      ["+", "-", "0"].every((key) => {
        const event = new KeyboardEvent("keydown", { key, [modifier]: true, bubbles: true, cancelable: true });
        return field.dispatchEvent(event) && zoom.textContent === "100%";
      }),
    );
    const hit = (el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    };
    return {
      scroll: scrollY,
      drawingHeight: drawing.height,
      gap: readings.top - drawing.bottom,
      readable: [...document.querySelectorAll(".lab-readout")].every(hit),
      comparison: target ? hit(target) : null,
      browserZoom,
      controlHeight: Math.min(...[...document.querySelectorAll(".lab-panel :is(input[type=range],select,button)")]
        .map((n) => n.getBoundingClientRect().height).filter(Boolean)),
    };
  });
  assert(result.scroll > 0 && result.drawingHeight >= 390, "missing full-size diagram");
  assert(result.gap >= 0 && result.readable && result.comparison !== false, "diagram covers results or comparison");
  assert(result.controlHeight >= 42, "small desktop controls");
  assert(result.browserZoom, "diagram intercepted browser zoom");
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.setViewportSize(viewport);
  await wait(p);
  return result;
}
async function clickIf(p, sel) {
  const b = p.locator(sel).first();
  if ((await b.isVisible()) && (await b.isEnabled())) {
    await b.click({ timeout: 2200 });
    return true;
  }
  return false;
}
async function snapshot(p, which) {
  // Sample geometry and illumination, excluding moving dashes and rotor phase.
  if (which === "meter-lab")
    return p.locator("#board [data-part],#board [data-wire] .under").evaluateAll(items =>
      items.map(e => e.dataset.part || e.getAttribute("d")).join("/"));
  if (which === "ohm-water") {
    return p.evaluate(() => {
      const supply = document.querySelector("#water .feed");
      const bulb = document.querySelector("#circuit .bulb");
      return supply && bulb ? supply.getAttribute("d") + "/" + bulb.dataset.light : "";
    });
  }
  if (which === "dice-roll") return p.locator("#totalRolls").innerText();
  if (which === "wave" || which === "function-graph") {
    return p.evaluate(() =>
      [...document.querySelectorAll(".js-plotly-plot .scatterlayer path.js-line")]
        .map((e) => e.getAttribute("d") || "")
        .join("")
        .split("")
        .reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 0),
    );
  }
  if (which === "gas-molecule")
    return crypto
      .createHash("sha256")
      .update(await p.locator("#view").screenshot({ timeout: 3000 }))
      .digest("hex")
      .slice(0, 14);
  return p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 208;
    c.height = 130;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    return [...document.querySelectorAll("canvas")]
      .filter((n) => n.getBoundingClientRect().width > 35 && n.height && !n.closest(".lab-comparison"))
      .map((n) => {
        ctx.clearRect(0, 0, 208, 130);
        ctx.drawImage(n, 0, 0, 208, 130);
        const arr = new Uint32Array(ctx.getImageData(0, 0, 208, 130).data.buffer);
        let hash = 7;
        for (const x of arr) hash = (Math.imul(hash, 31) + x) | 0;
        return new Set(arr).size > 4 ? hash : null;
      })
      .filter(Boolean)
      .join("/");
  });
}
async function adjust(loc) {
  return loc.evaluate((e) => {
    const old = e.value;
    if (e.tagName === "SELECT") {
      e.selectedIndex = e.selectedIndex === 0 ? 1 : 0;
    } else if (e.type === "checkbox") e.checked = !e.checked;
    else {
      let lo = e.min !== "" ? Number(e.min) : 0;
      let hi = e.max !== "" ? Number(e.max) : Math.max(Number(e.value) * 1.5, 100);
      const val = Number(old) > lo + (hi - lo) * 0.5 ? lo + (hi - lo) * 0.23 : lo + (hi - lo) * 0.77;
      e.value = String(e.type === "number" ? Math.round(val) : val);
      if (e.value === old) e.value = String(Number(old) === lo ? hi : lo);
    }
    for (const name of ["input", "change"]) e.dispatchEvent(new Event(name, { bubbles: true }));
    return {
      id: e.id || e.name || e.closest("label")?.textContent.trim().slice(0, 19) || e.type,
      old,
      value: e.value,
    };
  });
}
async function physicsChecks(p, id) {
  if (id === "doppler-effect") {
    const read = () =>
      p
        .locator(".lab-readout strong")
        .allTextContents()
        .then((values) => values.map(parseFloat));
    const [f, , right, left] = await read();
    assert(
      Math.abs(f - (440 * 350) / 310) < 0.01 &&
        Math.abs(right - 310 / 440) < 0.002 &&
        Math.abs(left - 370 / 440) < 0.002,
      "Doppler signs",
    );
    await p.locator(".lab-controls input").nth(2).fill("-30");
    const [away, , r, l] = await read();
    assert(away < 440 && r > l, "source moving left");
    await p.locator("[data-action=reset]").click();
    return { f, right, left, away };
  }
  if (id !== "coil-ring-induction") return;
  return p.evaluate(() => {
    const F = window.RingField,
      P = window.RingPhysics;
    const origin = F.loop(0, 0, 0);
    if (Math.abs(origin[1] - 1) > 1e-9 || Math.abs(origin[0]) + Math.abs(origin[2]) > 1e-9)
      throw Error("coil orientation");
    const inside = F.unitFlux([0, 0, 0]),
      outside = F.unitFlux([1.65, 0, 0]);
    if (!(inside > 0 && outside < 0)) throw Error("signed flux");
    const combined = { pos: [0.35, 0.5, -0.3], i1: 0.8, i2: -0.5 };
    for (const point of [
      [0, 0, 0],
      [1.5, 0.25, 0.2],
      [-0.4, 0.2, 1],
    ]) {
      const a = F.field(point, combined, "coil"),
        b = F.field(point, combined, "ring"),
        c = F.field(point, combined, "sum");
      if (!c.every((v, i) => Math.abs(v - a[i] - b[i]) < 1e-10)) throw Error("vector sum");
    }
    const peaks = P.presets.map((_, k) => {
      const s = P.preset(k, { set: 1, rampTime: 1.5 });
      let peak = 0;
      for (let i = 0; i < 900; i++) {
        const prev = s.i2;
        P.tick(s);
        if (!Number.isFinite(s.i2) || Math.abs(s.emf + s.rate) > 1e-9) throw Error("Faraday");
        if (
          !s.emf &&
          Math.abs(prev) > 0.00001 &&
          Math.abs(s.i2 - prev * Math.exp((-P.dt * P.resistance) / P.inductance)) > 1e-9
        )
          throw Error("RL decay");
        if (Math.abs(s.i2) > Math.abs(peak)) peak = s.i2;
      }
      if (!(Math.abs(peak) > 0.001 && Math.abs(s.i2) < 1e-6)) throw Error("preset " + k);
      if (k < 4 && Math.sign(peak) !== [-1, 1, -1, 1][k]) throw Error("Lenz sign");
      return peak;
    });
    return { origin, inside, outside, peaks };
  });
}
async function check(v, context) {
  const p = await context.newPage(),
    errors = [],
    warnings = [];
  const s = { key: v.key, id: v.id, route: v.route, errors, warnings };
  p.setDefaultTimeout(4500);
  // Deliberately refuse remote CDNs. A complete lesson must load on its own origin.
  await p.route(/^https?:/, (route) => {
    const url = new URL(route.request().url());
    if (url.origin === new URL(base).origin) return route.continue();
    errors.push("external dependency " + url.origin);
    return route.abort();
  });
  p.on("pageerror", (e) => errors.push("JS " + e.message.slice(0, 160)));
  p.on("requestfailed", (r) => {
    let e = r.failure().errorText;
    if (!e.includes("ABORTED")) errors.push(e + " " + r.url().split("?")[0]);
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url().split("?")[0]);
  });
  p.on("console", (m) => {
    if (m.type() === "error" && !m.location().url.includes("favicon")) warnings.push(m.text().slice(0, 130));
  });
  const archive = v.key.endsWith("-archive"),
    three = v.key.endsWith("-3d"),
    coil = v.id === "coil-ring-induction";
  try {
    const resp = await p.goto(new URL(v.route, base).href, { timeout: 25000, waitUntil: "load" });
    s.http = resp.status();
    assert.equal(s.http, 200);
    await wait(p, v.key.endsWith("-re") ? 430 : 170);
    s.title = await p.title();
    s.desktopWidth = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const tiny = await p.evaluate(() =>
      [...document.querySelectorAll("input[type=range]:enabled")]
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return r.height > 0 && r.height < 38 && r.width < 36 && !e.closest("details:not([open])");
        })
        .map((e) => e.id),
    );
    assert(!tiny.length, "unusable range " + tiny.join());
    if (!archive) {
      await p.locator(".lesson-menu").waitFor({ state: "attached", timeout: 6000 });
      const thicknesses = await p.locator("input[type=range]:visible").evaluateAll((items) =>
        items.map((el) => {
          const bounds = el.getBoundingClientRect();
          return Math.min(bounds.width, bounds.height);
        }),
      );
      if (thicknesses.length) {
        s.shortestRange = Math.min(...thicknesses);
        assert(s.shortestRange >= 35.5, "short desktop slider " + s.shortestRange);
      }
      s.nav = await p.evaluate(() => ({
        recent: JSON.parse(localStorage.getItem("physics.recent") || "[]").includes(
          document.documentElement.dataset.sim ||
            document.querySelector("[data-catalog-back]")?.dataset.catalogBack ||
            location.hash.slice(1),
        ),
        version: localStorage.getItem(
          "physics.last." +
            (document.documentElement.dataset.sim ||
              document.querySelector("[data-catalog-back]")?.dataset.catalogBack ||
              location.hash.slice(1)),
        ),
        home: document.querySelector(".sim-shell-back,[data-catalog-back]")?.href,
        menu: !!document.querySelector(".lesson-menu")?.shadowRoot?.querySelector(".jump")?.offsetWidth,
      }));
      assert(s.nav.recent && s.nav.menu && s.nav.home.startsWith(base), "menu or recent not available");
      assert.equal(s.nav.version, three || coil ? "3d" : v.key.endsWith("-re") ? "re" : "original", "version");
    }
    s.lab = !!(await p.locator(".physics-lab").count());
    if (s.lab) s.labScroll = await checkLabScroll(p);
    const metric = () =>
      p
        .locator(".lab-readouts,#metrics,#meters")
        .first()
        .textContent({ timeout: 1000 })
        .catch(() => "");
    if (!three) s.physics = await physicsChecks(p, v.id);
    const beforeMetric = s.lab || three || coil ? await metric() : "";
    const acquire = () => snapshot(p, v.id);
    if (["double-spring", "spring-horizontal"].includes(v.id)) {
      const period = p.locator(".period-equations math").last();
      await period.waitFor({ state: "visible" });
      const fraction = await period.locator("msqrt mfrac").evaluate(frac => {
        const [n,d] = frac.children;
        return {
          numerator: n.textContent, denominator: d.textContent,
          stacked: n.getBoundingClientRect().bottom <= d.getBoundingClientRect().top + 1,
        };
      });
      assert.deepEqual(fraction, {
        numerator: "m", denominator: v.id === "double-spring" ? "kL+kR" : "k", stacked: true,
      });
      assert((await period.textContent()).includes("2π"));
      assert.equal(await p.locator("script[src*='mathjax']").count(), 0);
      s.formulas = "MathML";
    }
    if (v.id === "function-graph") {
      await p.locator(".katex .katex-html").first().waitFor();
      await p.evaluate(() => document.fonts.ready);
      assert(
        await p.evaluate(() =>
          [...document.fonts].some((f) => f.family.startsWith("KaTeX") && f.status === "loaded"),
        ),
        "math font",
      );
      s.formulas = "KaTeX";
    }
    if (v.id === "wave-reflection") {
      assert.equal(await p.locator("#time").inputValue(), "0");
      // At zero the wave has not yet entered the string.
      await p.locator("#time").fill("0.75");
      await wait(p, 90);
    }
    s.before = await acquire();
    assert(s.before, "blank before change");
    if (v.id === "meter-lab") {
      assert.equal(await p.locator("#board [data-wire]").count(),0);
      await p.locator("#parallel").click();
      assert.equal(await p.locator("#board [data-wire]").count(),0);
      await p.locator("#wired").click();
      assert.equal(await p.locator("#board [data-wire]").count(),6);
      s.action = "bare single to bare parallel to wired parallel";
    } else if (v.id === "dice-roll") {
      assert.equal(await p.locator("#viewScale").textContent(), "100%");
      await p.locator("#zoomIn").click();
      assert.equal(await p.locator("#viewScale").textContent(), "105%");
      await p.locator("#zoomOut").click();
      await p.locator("#fitView").click();
      assert.equal(await p.locator("#viewScale").textContent(), "100%");
      await p.locator("#rollOnce").click();
      s.action = "rollOnce";
    } else if (v.id === "function-graph") {
      await p.locator("#fnInput").fill("cos(x)");
      await p.locator("#drawBtn").click();
      s.action = "cos(x)";
    } else if (coil) {
      await p.locator("#run").click();
      await wait(p, 350);
      await p.locator('[data-view="xy"]').click();
      s.action = "preset + xy";
    } else {
      if (v.id === "gravitation") await p.locator("details:has(#zoomMul) > summary").click();
      let sel = three
        ? "#controls input[type=range]"
        : s.lab
          ? ".lab-controls input[type=range]"
          : choices[v.id]
            ? "#" + choices[v.id]
            : "input[type=range]";
      let input = p.locator(sel + ":visible").first();
      if (!(await input.count()) || !(await input.isEnabled()))
        input = p
          .locator(
            "input[type=range]:enabled:visible, .lab-controls select:enabled:visible, input[type=number]:enabled:visible",
          )
          .first();
      s.action = await adjust(input);
      assert.notEqual(s.action.old, s.action.value, "input did not change");
      if (v.id === "projectile") await clickIf(p, "#apply");
      if (v.id === "momentum") await clickIf(p, "#initStart");
      if (v.id === "ideal-gas-process") await clickIf(p, "#execStep");
    }
    await wait(p, ["wave", "function-graph", "gas-molecule"].includes(v.id) ? 510 : 110);
    s.after = await acquire();
    s.direct = s.before !== s.after;
    if (s.lab || three || coil) {
      s.metricChange = beforeMetric !== (await metric());
    }
    if (s.lab) {
      s.time = await p.locator("[data-action=step]").isVisible();
      if (s.time) {
        await p.locator("[data-action=step]").click();
        s.step = await p.locator(".lab-status").innerText();
        await p.locator("[data-action=play]").click();
        await wait(p, 120);
        await p.locator("[data-action=play]").click();
        s.play = await p.locator(".lab-status").innerText();
        s.advanced = await acquire();
        assert(s.step !== s.play, "no progress after play");
      } else assert.equal(await p.locator("[data-action=play]").count(), 0);
      if (!s.direct && (!s.advanced || s.before === s.advanced)) {
        const options = await p.locator(".lab-controls :is(input[type=range],select):enabled").all();
        for (const option of options.slice(1)) {
          s.also = await adjust(option);
          await wait(p);
          const h = await acquire();
          if (h !== s.before) {
            s.other = h;
            break;
          }
        }
      }
      assert.equal(await p.locator(".lab-comparison summary").count(), 1, "missing lab comparison");
      {
        await p.locator(".lab-comparison summary").click();
        await wait(p, 100);
        s.compare = await p
          .locator(".lab-compare-pair canvas")
          .evaluateAll(
            (cs) => cs.length === 2 && cs.every((c) => c.offsetWidth > 15 && c.width > 15 && c.height > 15),
          );
        assert(s.compare, "comparison pair failed");
        await p.locator(".lab-comparison > button").click();
        await wait(p);
        const pair = await p.locator(".lab-compare-pair canvas").evaluateAll((cs) => cs.map((c) => c.toDataURL()));
        s.match = pair[0] === pair[1] && pair[0].length > 800;
        assert(s.match, "saved condition should match current diagram");
        await p.locator(".lab-comparison summary").click();
        assert(!(await p.locator(".lab-comparison details").evaluate((e) => e.open)), "comparison did not close");
      }
      await p.locator("[data-action=reset]").click();
      await wait(p, 45);
      s.reset = (await metric()) === beforeMetric;
    } else if (three || coil) {
      const cameras = three ? "[data-camera]" : "[data-view]";
      const hashes = new Set();
      for (const b of await p.locator(cameras).all()) {
        await b.click();
        await wait(p, 60);
        hashes.add(await acquire());
      }
      s.views = hashes.size;
      assert(s.views >= 2, "camera");
      if (await clickIf(p, "#step")) s.stepped = true;
      await p.locator("#reset").click();
    } else if (!s.direct) {
      for (const sel of [
        "#step",
        "#stepButton",
        "#stepOnce",
        "#stepBtn",
        "#btnStep",
        "#runBtn",
        "#toggleRun",
        "#play",
        "#start",
        "#playBtn",
        "#toggle-play",
        "#btnToggle",
        "#animate",
        "#playTop",
        "#playToggle",
        "#dropTen",
        "#stepProc",
        "#btnStart",
        "button[data-action=step]",
      ]) {
        if (await clickIf(p, sel)) {
          s.extra = sel;
          await wait(p, 240);
          s.advanced = await acquire();
          break;
        }
      }
    }
    s.changed = !!((s.after && s.direct) || (s.advanced && s.before !== s.advanced) || s.other);
    if (!s.changed) warnings.push("no visual change");
    s.badNumbers = await p.evaluate(
      () => document.body.innerText.match(/(?:NaN|undefined|\[object Object\])/g)?.length || 0,
    );
    if (s.badNumbers) errors.push("bad output");
    await p.setViewportSize({ width: 1024, height: 768 });
    await wait(p, 110);
    if (v.id === "function-graph") {
      await p.waitForFunction(() => {
        const plot = document.querySelector("#plot");
        const svg = plot.querySelector("svg.main-svg");
        return svg && Math.abs(plot.clientWidth - svg.getBoundingClientRect().width) <= 2;
      }, undefined, { timeout: 3000 });
    }
    s.landscapeWidth = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await p.setViewportSize({ width: 820, height: 1110 });
    await wait(p, 110);
    s.tabletWidth = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await p.setViewportSize({ width: 390, height: 844 });
    await wait(p, 135);
    s.phoneWidth = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await p.setViewportSize({ width: 360, height: 800 });
    await wait(p, 120);
    s.smallWidth = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert(
      ![s.desktopWidth, s.landscapeWidth, s.tabletWidth, s.phoneWidth, s.smallWidth].some((w) => w > 1),
      "page overflows",
    );
    assert(s.direct, "representative change required additional playback");
    assert(s.changed, "no detected visual change");
    assert(s.reset !== false, "reset did not restore readings");
  } catch (e) {
    errors.push(e.message.slice(0, 250));
  } finally {
    await p.close();
  }
  return s;
}
(async () => {
  const browser = await launch();
  // Separate storage per page; a real visit should add exactly the open lesson.
  const subset = process.argv[4] ? versions.filter((v) => new RegExp(process.argv[4]).test(v.key)) : versions;
  const rows = await each(
    subset,
    async (v) => {
      let c = await browser.newContext({
        viewport: { width: 1360, height: 870 },
        hasTouch: process.env.SIM_BROWSER === "webkit",
      });
      try {
        return await check(v, c);
      } finally {
        await c.close();
      }
    },
    Number(process.argv[5]) || 4,
  );
  dump(label + "-check", rows);
  for (const r of rows.filter((x) => x.error || x.errors?.length || !x.changed || x.reset === false))
    console.log(
      r.key,
      r.error || r.errors?.[0] || r.warnings?.[0] || "reset differs",
      JSON.stringify(r.action)?.slice(0, 68),
    );
  console.log(
    "count",
    rows.length,
    "errors",
    rows.filter((r) => r.error || r.errors?.length).length,
    "visual changes",
    rows.filter((r) => r.changed).length,
    "compare",
    rows.filter((r) => r.compare).length,
    "stepped",
    rows.filter((r) => r.step).length,
  );
  for (let prop of ["desktopWidth", "landscapeWidth", "tabletWidth", "phoneWidth", "smallWidth"])
    console.log(
      prop,
      rows
        .filter((r) => r[prop] > 1)
        .map((r) => r.key + ":" + r[prop])
        .join(" "),
    );
  await browser.close();
  if (!rows.length || rows.some((r) => r.error || r.errors.length)) process.exitCode = 1;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
