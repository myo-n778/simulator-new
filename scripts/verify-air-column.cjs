// NODE_PATH=... node scripts/verify-air-column.cjs <base-url> <label>
"use strict";
const assert = require("node:assert/strict");
const { launch, versions, base, label, dump } = require("./lesson-checks.cjs");
const { solve, profile, position } = require("../simulators/air-column-resonance/model.js");
const near = (a, b, tol = 1e-9) => assert(Math.abs(a - b) < tol, a + " differs from " + b);
let cases = 0;
for (const tube of ["closed-open", "open-open"])
  for (let mode = 1; mode <= 5; mode++)
    for (const length of [0.3, 0.85, 1.6])
      for (const radius of [0.005, 0.025, 0.05])
        for (const correction of [false, true]) {
          const p = solve({ tube, mode, length, radius, correction, soundSpeed: 340 });
          const d = correction ? 0.61 * radius : 0,
            closed = tube === "closed-open";
          near(p.effective, length + (closed ? 1 : 2) * d);
          near(p.frequency, (340 * (closed ? 2 * mode - 1 : 2 * mode)) / (4 * p.effective));
          near(p.wavelength * p.frequency, 340);
          near(p.right, length + d);
          near(p.left, closed ? 0 : -d);
          for (const x of p.nodes) {
            near(profile(x, p).u, 0);
            near(Math.abs(profile(x, p).rho), 1);
          }
          for (const x of p.antinodes) {
            near(Math.abs(profile(x, p).u), 1);
            near(profile(x, p).rho, 0);
          }
          for (const x of closed ? [length] : [0, length]) {
            const a = position(x, p, 1.4, 0),
              b = position(x, p, 1.4, 0.5);
            assert((a.x - x) * (b.x - x) < 0);
            near(a.x + b.x, 2 * x);
            near(position(x, p, 1.4, 0.25).x, x);
            if (!d) near(Math.abs(profile(x, p).u), 1);
          }
          for (const cycle of [0, 0.125, 0.25, 0.5, 0.75]) {
            if (closed) near(position(0, p, 1.4, cycle).x, 0);
            let prev = -Infinity;
            for (let i = 0; i <= 80; i++) {
              const x = (i * length) / 80;
              const a = position(x, p, 1.4, cycle);
              const eps = 1e-7;
              near(
                a.compression,
                (position(x - eps, p, 1.4, cycle).dx - position(x + eps, p, 1.4, cycle).dx) / (2 * eps),
                1e-7,
              );
              assert(a.x > prev);
              prev = a.x;
            }
          }
          cases++;
        }
const main = async () => {
  const browser = await launch();
  const rows = [];
  try {
    for (const v of versions.filter((v) => v.id === "air-column-resonance")) {
      const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1300, height: 860 } });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.setDefaultTimeout(6000);
      await page.goto(new URL(v.route, base).href);
      const el = (sel) => page.locator(sel);
      const set = (id, value) =>
        el("#" + id).evaluate((e, v) => {
          e.value = v;
          e.dispatchEvent(new Event("input", { bubbles: true }));
        }, value);
      const read = (id) => el("#" + id).innerText();
      const hash = () => el("#scene").evaluate((c) => c.toDataURL());
      // Isolate gold pixels on the particle's row. The vertical dashed guide and
      // the thin travel range contribute a symmetric, constant background.
      async function pin(phase, side) {
        await set("phase", phase);
        return el("#scene").evaluate((c, side) => {
          const w = c.width,
            h = c.height;
          const d = c.getContext("2d").getImageData(0, 0, w, h).data;
          let sum = 0,
            count = 0;
          const a = side === "left" ? 0 : Math.floor(w * 0.7),
            b = side === "left" ? Math.floor(w * 0.3) : w;
          for (let y = Math.floor(h * 0.23); y < h * 0.435; y++)
            for (let x = a; x < b; x++) {
              const i = 4 * (y * w + x);
              if (d[i] > 230 && d[i + 1] > 168 && d[i + 2] < 130) {
                count++;
                sum += x;
              }
            }
          if (!count) throw Error("No gold mouth particle");
          return +(sum / count / w).toFixed(5);
        }, side);
      }
      assert.equal(await read("frequencyReadout"), "100.0 Hz");
      assert(await el("#radius").isDisabled());
      await page.setViewportSize({ width: 1024, height: 768 });
      for (const expanded of [false, true]) {
        if (expanded) await el(".extras summary").click();
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await page.waitForTimeout(90);
        const gap = await page.evaluate(() =>
          document.querySelector(".explain").getBoundingClientRect().top -
          document.querySelector(".stage").getBoundingClientRect().bottom,
        );
        assert(gap >= 0, "observation area covers explanation");
      }
      await el(".extras summary").click();
      await page.evaluate(() => window.scrollTo(0, 0));
      const positions = [];
      for (const [width, height] of [
        [1300, 860],
        [820, 1080],
        [390, 844],
        [320, 700],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(110);
        for (const mode of [1, 2]) {
          await set("mode", mode);
          for (const tube of ["closed-open", "open-open"]) {
            await el('[data-tube="' + tube + '"]').click();
            for (const on of [false, true]) {
              if ((await el("#correction").isChecked()) !== on) await el("#correction").click();
              assert.equal(await el("#mouthInset").isVisible(), on);
              const p = solve({ tube, mode, length: 0.85, radius: 0.025, soundSpeed: 340, correction: on });
              assert.equal(await read("frequencyReadout"), p.frequency.toFixed(1) + " Hz");
              for (const side of tube === "closed-open" ? ["right"] : ["left", "right"]) {
                const a = await pin(0, side),
                  ref = await pin(0.25, side),
                  b = await pin(0.5, side);
                assert(
                  (a - ref) * (b - ref) < 0 && Math.abs(a - b) > 0.021,
                  JSON.stringify({ width, mode, tube, on, side, a, ref, b }),
                );
                positions.push({ width, mode, tube, on, side, a, ref, b });
              }
            }
          }
        }
        await set("mode", 5);
        await set("length", 0.3);
        await set("radius", 5);
        assert(await el("#limitText").isVisible());
        assert(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
          "overflow at " + width,
        );
        await el("#initial").click();
      }
      await el("#reset").click();
      const initial = await hash();
      await el("#stepForward").click();
      assert((await hash()) !== initial);
      near(+(await el("#phase").inputValue()), 0.03125, 0.0006);
      await el("#playPause").click();
      await page.waitForTimeout(190);
      await el("#playPause").click();
      const paused = await hash();
      await page.waitForTimeout(120);
      assert((await hash()) === paused);
      assert(paused !== initial);
      assert.deepEqual(errors, []);
      rows.push({ key: v.key, positions });
      await page.close();
    }
    assert.equal(rows.length, 2);
    dump(label + "-air-column", { cases, rows });
    console.log(
      "air",
      cases,
      "model cases,",
      rows.reduce((a, r) => a + r.positions.length, 0),
      "pixel triplets, both versions, play/step/pause OK",
    );
  } finally {
    await browser.close();
  }
};
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
