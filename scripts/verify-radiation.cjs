// Check the displayed trajectories as well as the transmission law.
"use strict";
const assert = require("node:assert/strict");
const { launch, base, label, dump } = require("./lesson-checks.cjs");
const { model, kinds, materials, metrics } = require("../simulators/radiation-shielding/transport.js");
const close = (a, b) => assert(Math.abs(a - b) < 1e-8);
const rows = [];
for (const type of Object.keys(kinds))
  for (const [material, m] of Object.entries(materials)) {
    const beam = model(type, material);
    close(beam.transmission(0), 1);
    if (beam.mu) close(beam.transmission(beam.half), 0.5);
    else {
      close(beam.transmission(beam.min), 1);
      close(beam.transmission(beam.max), 0);
    }
    for (const q of [0.0001, 0.025, 0.25, 0.5, 0.8, 0.999]) close(beam.transmission(beam.depth(q)), 1 - q);
    let last = 1;
    for (let i = 0; i <= 200; i++) {
      const x = (m.max * i) / 200,
        t = beam.transmission(x);
      assert(t >= 0 && t <= last);
      last = t;
    }
    rows.push({ type, material, transmission: beam.transmission(m.preset) });
  }
for (const [mat, a, b] of [
  ["paper", 0, 1],
  ["aluminum", 0, 0],
]) {
  const x = materials[mat].preset;
  close(model("alpha", mat).transmission(x), a);
  close(model("beta", mat).transmission(x), b);
  const g = model("gamma", mat).transmission(x);
  assert(g < 1 && g > 0.9);
}
async function main() {
  const browser = await launch(),
    errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1260, height: 820 } });
    page.setDefaultTimeout(7000);
    page.on("pageerror", (e) => errors.push(e.message));
    const el = (s) => page.locator(s);
    const btn = (key) => el('[data-action="' + key + '"]');
    const select = (key) => el('select[aria-label="' + key + '"]');
    const plate = (key) => el('[data-plate="' + key + '"]');
    const canvas = el(".lab-canvas");
    const hash = () => canvas.evaluate((c) => c.toDataURL());
    const values = () => el(".lab-readout strong").allTextContents();
    const setThickness = (v) =>
      el(".lab-controls input").evaluate((e, x) => {
        e.value = x;
        e.dispatchEvent(new Event("input"));
      }, v);
    await page.goto(new URL("simulators/radiation-shielding/", base).href);
    assert.equal(await btn("play").innerText(), "一時停止");
    const before = await hash();
    await page.waitForTimeout(240);
    await btn("play").click();
    const paused = await hash();
    assert(before !== paused);
    await page.waitForTimeout(200);
    assert(paused === (await hash()));
    await btn("step").click();
    assert(paused !== (await hash()));
    assert.equal(await btn("play").innerText(), "再生");
    // Count high-chroma pixels *behind* the slab, excluding the captions.
    const passed = () =>
      canvas.evaluate((c) => {
        const w = c.width,
          h = c.height,
          ctx = c.getContext("2d"),
          data = ctx.getImageData(0, 0, w, h).data;
        const em = Math.max(12.5, Math.min(w / 44, 17)),
          top = em * 2.5,
          row = (h - em * 4.95) / 3;
        const counts = [0, 0, 0];
        for (let i = 0; i < 3; i++) {
          const y0 = top + row * (i + 0.5);
          for (let y = Math.ceil(y0 - row * 0.31); y <= y0 + row * 0.31; y++)
            for (let x = Math.floor(0.7 * w); x < w * 0.94; x++) {
              const j = 4 * (y * w + x),
                [r, g, b] = [data[j], data[j + 1], data[j + 2]];
              if (i === 0 ? r > 176 && r > b + 50 : i === 1 ? b > 158 && b > r + 50 : g > 153 && g > b + 16)
                counts[i]++;
            }
        }
        return counts;
      });
    const plates = [];
    for (const [key, expected] of [
      ["none", [true, true, true]],
      ["paper", [false, true, true]],
      ["aluminum", [false, false, true]],
    ]) {
      await plate(key).click();
      const count = await passed();
      assert.deepEqual(
        count.map((x) => x > 8),
        expected,
        JSON.stringify({ key, count }),
      );
      plates.push({ key, count });
    }
    await el(".lab-comparison button").click();
    await plate("paper").click();
    assert((await el(".lab-compare-row").count()) >= 2);
    await el(".lab-comparison summary").click();
    await page.waitForTimeout(110);
    const pair = await el(".lab-compare-pair canvas").evaluateAll((cs) => cs.map((c) => c.toDataURL()));
    assert(pair.length === 2 && pair[0] !== pair[1]);
    await el(".lab-comparison summary").click();
    for (const radiation of ["all", ...Object.keys(kinds)]) {
      await select("放射線").selectOption(radiation);
      for (const [material, m] of Object.entries(materials)) {
        await select("遮蔽材").selectOption(material);
        for (const x of [m.preset, 0, m.max]) {
          if (x !== m.preset) await setThickness(x);
          const expected = metrics({ radiation, material, thickness: x }).map((o) => o.value);
          assert.deepEqual(await values(), expected, JSON.stringify({ radiation, material, x }));
        }
      }
    }
    await btn("reset").click();
    assert.deepEqual(await values(), ["0.1 mm", "0%", "100%", "99.94%"]);
    await page.getByRole("button", { name: "ゆっくり", exact: true }).click();
    assert.equal(
      await page.getByRole("button", { name: "ゆっくり", exact: true }).getAttribute("aria-pressed"),
      "true",
    );
    for (const [width, height] of [
      [1024, 768],
      [820, 1080],
      [390, 844],
      [320, 668],
    ]) {
      await page.setViewportSize({ width, height });
      await select("放射線").selectOption("beta");
      await plate("aluminum").click();
      await page.waitForTimeout(95);
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        "overflow " + width,
      );
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    assert.equal(await btn("play").innerText(), "再生");
    assert.deepEqual(errors, []);
    dump(label + "-radiation", { rows, plates });
    console.log(
      "radiation",
      rows.length,
      "models, 90 display conditions, play/pause, motion preference, A/B comparison, passing tracks",
      JSON.stringify(plates),
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
