// Exercise the catalog switch, per-lesson image decoding and offline line-art fallback.
"use strict";
const { base, label, courses, launch, dump } = require("./lesson-checks.cjs");
const assert = require("node:assert/strict");
async function main() {
  const browser = await launch(),
    errors = [],
    out = { base };
  try {
    const page = await browser.newPage({ viewport: { width: 1320, height: 876 } });
    page.setDefaultTimeout(10000);
    page.on("pageerror", (err) => errors.push(err.message));
    const el = (q) => page.locator(q);
    const count = () => el(".sim-card").count();
    const toggle = (mode) => el('button[data-figure="' + mode + '"]').click();
    const hrefs = () => el(".sim-card a").evaluateAll((a) => a.map((x) => x.href));
    await page.goto(base);
    await el(".sim-card").first().waitFor();
    assert.equal(await el("canvas.preview").count(), courses.length);
    const before = await hrefs();
    await toggle("cg");
    assert.deepEqual(before, await hrefs());
    assert.equal(await el("img.preview").count(), courses.length);
    await el("img.preview[src]").first().waitFor();
    out.initial = await el("img.preview[src]").count();
    assert(out.initial > 0 && out.initial < courses.length, "expected deferred image loading");
    const checks = await page.evaluate(async () => {
      const images = [...document.querySelectorAll("img.preview")],
        info = [];
      for (let j = 0; j < images.length; j += 4) {
        const batch = images.slice(j, j + 4);
        for (const img of batch) img.scrollIntoView({ block: "center" });
        await Promise.all(
          batch.map(async (img) => {
            const end = performance.now() + 10000;
            while (!img.src && performance.now() < end) await new Promise(requestAnimationFrame);
            if (!img.src) throw Error("No image " + img.dataset.preview);
            await img.decode();
            // A decoded async image may still be waiting for its first paint.
            // Sample on the far side of a paint, not in the decode microtask.
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const c = document.createElement("canvas");
            c.width = 64;
            c.height = 32;
            const ctx = c.getContext("2d");
            ctx.drawImage(img, 0, 0, 64, 32);
            const pixels = ctx.getImageData(0, 0, 64, 32).data;
            let ink = 0,
              opaque = 0,
              key = 0;
            for (let i = 0; i < pixels.length; i += 4) {
              if (pixels[i + 3] === 255) opaque++;
              if (pixels[i] + pixels[i + 1] + pixels[i + 2] < 585) ink++;
              key = (Math.imul(key, 31) + pixels[i] * 5 + pixels[i + 1] * 3 + pixels[i + 2]) | 0;
            }
            if (opaque !== c.width * c.height) throw Error("Unpainted pixels in " + img.dataset.preview);
            info.push([
              img.dataset.preview,
              img.naturalWidth,
              img.naturalHeight,
              ink,
              key,
              new URL(img.src).pathname.split("/").at(-1),
            ]);
          }),
        );
      }
      return info;
    });
    for (const [id, w, h, ink, , file] of checks) {
      assert.equal(file, id + ".webp");
      assert.equal(w, 640);
      assert.equal(h, 320);
      assert(ink > 30, id + " blank");
    }
    const fingerprints = new Map();
    for (const [id, , , , key] of checks) {
      assert(!fingerprints.has(key), "Matching previews: " + id + " and " + fingerprints.get(key));
      fingerprints.set(key, id);
    }
    assert.equal(fingerprints.size, courses.length);
    out.cg = checks.length;
    await page.evaluate(() => scrollTo(0, 0));
    await el("#version").selectOption("3d");
    const count3D = await count();
    assert.equal(count3D, 25);
    await toggle("line");
    assert.equal(await el("canvas.preview").count(), 25);
    await toggle("cg");
    assert.equal(await count(), 25);
    await el("#version").selectOption("re");
    await el("#search").fill("ベータ線 アルミ板");
    assert.equal(await count(), 1);
    assert.equal(await el(".sim-card").getAttribute("data-simulator-id"), "radiation-shielding");
    await el(".sim-card .save").click();
    await page.reload();
    await el("img.preview[src]").first().waitFor();
    assert.equal(await el(".sim-card .save").getAttribute("aria-pressed"), "true");
    await el("#search").fill("開口端補正");
    assert.deepEqual(await el(".sim-card").evaluateAll(els=>els.map(el=>el.dataset.simulatorId)),["air-column-resonance","exp-w04"]);
    await el("#search").fill("");
    for (const w of [1360, 1024, 820, 744, 390, 360, 320]) {
      await page.setViewportSize({ width: w, height: 848 });
      for (const mode of ["list", "grid"]) {
        await el('button[data-layout="' + mode + '"]').click();
        await el("img.preview[src]").first().waitFor();
        const ok = await page.evaluate(() => {
          const img = document.querySelector("img.preview").getBoundingClientRect();
          const buttons = [...document.querySelectorAll("#figure-style button")];
          return (
            img.width > 70 &&
            img.height > 35 &&
            buttons.every((b) => b.offsetWidth >= 40) &&
            document.documentElement.scrollWidth <= innerWidth + 1
          );
        });
        assert(ok, "width " + w + " / " + mode);
      }
    }
    await page.goto(new URL("./?test=share#figure=line", base).href);
    await el("canvas.preview").first().waitFor();
    await page.goto(new URL("./?test=sharecg#figure=cg", base).href);
    await el("img.preview[src]").first().waitFor();
    // Reuse the document so a reload cannot mask a stale hash or history entry.
    const shared = new URL(page.url());
    shared.hash = new URLSearchParams({
      subject: "波動", q: "開口端補正", version: "original", figure: "line",
    }).toString();
    const air = el('[data-simulator-id="air-column-resonance"] canvas.preview');
    await page.goto(shared.href);
    await air.waitFor();
    assert.equal(await count(), 2);
    assert.equal(await el('[data-lab-id="W04"]').count(),1);
    assert.equal(await el("#version").inputValue(), "original");
    assert.equal(await el('[data-subject="波動"]').getAttribute("aria-pressed"), "true");
    await el("a.skip").press("Enter");
    assert.equal(await page.evaluate(() => document.activeElement.id), "results");
    assert.equal(page.url(), shared.href);
    await page.goBack();
    await el("img.preview[src]").first().waitFor();
    assert.equal(await count(), courses.length);
    assert.equal(await el("#search").inputValue(), "");
    assert.equal(await el("#version").inputValue(), "re");
    await page.goForward();
    await air.waitFor();
    assert.equal(await count(), 2);
    assert.equal(await el('[data-lab-id="W04"]').count(),1);
    assert.equal(await el("#search").inputValue(), "開口端補正");
    const fallback = await browser.newPage();
    fallback.on("pageerror", (err) => errors.push(err.message));
    await fallback.route(/\/assets\/cg\/momentum\.webp$/, (route) => route.abort());
    await fallback.goto(new URL("./#figure=cg", base).href);
    // In CG mode the browser creates a canvas before fetching the fallback renderer.
    // Wait for its paint, not the empty 300 x 150 element created by the browser.
    const selector = '[data-simulator-id="momentum"] canvas.preview';
    await fallback.locator(selector).waitFor();
    await fallback.waitForFunction((sel) => {
      const canvas = document.querySelector(sel);
      if (!canvas || canvas.width !== 600 || canvas.height !== 300) return false;
      const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
      return new Set(new Uint32Array(pixels.data.buffer)).size > 6;
    }, selector, { timeout: 15000 });
    await fallback.close();
    assert.deepEqual(errors, []);
    Object.assign(out, {
      distinct: true,
      linksPreserved: true,
      three: count3D,
      search: true,
      favorites: true,
      storage: true,
      shareLinks: true,
      sameTabHistory: true,
      layouts: 14,
      fallback: true,
    });
    console.log(out);
    dump(label + "-figures", { ...out, checks });
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
