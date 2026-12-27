"use strict";
const { base, label, versions, courses, labCourses, launch, dump } = require("./lesson-checks.cjs");
const assert = require("node:assert/strict");
async function verify() {
  const browser = await launch();
  const context = await browser.newContext({ viewport: { width: 1360, height: 870 } });
  const p = await context.newPage(),
    errors = [],
    out = { base, errors };
  const byId = (id) => p.locator('[data-simulator-id="' + id + '"]');
  const count = () => p.locator(".sim-card").count();
  const filter = async (input) => {
    await p.locator("#search").fill(input);
    return count();
  };
  const selectTab = (tab) => p.locator('[data-tab="' + tab + '"]').click();
  const selectSubject = (name) => p.locator('[data-subject="' + name + '"]').click();
  const goto = async (url) => {
    await p.goto(new URL(url, base).href, { waitUntil: "load", timeout: 25000 });
  };
  const loaded = () => p.locator(".sim-card,.empty").first().waitFor();
  p.setDefaultTimeout(5500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("requestfailed", (r) => {
    if (!r.failure().errorText.includes("ABORTED")) errors.push(r.url());
  });
  await context.route(/^https?:/, (r) =>
    new URL(r.request().url()).origin === new URL(base).origin ? r.continue() : r.abort(),
  );
  try {
    const watchIcon = (message) => {
      if (message.type() === "error" && /favicon|apple-touch-icon/.test(message.location().url))
        errors.push("catalog icon: " + message.location().url);
    };
    p.on("console", watchIcon);
    await goto("./");
    await loaded();
    // The site may be mounted at / or at /simulator-new/. Check the actual
    // browser resolutions and decoded assets, including the PNG fallback.
    out.icons = await p.locator('link[rel="icon"],link[rel="apple-touch-icon"]').evaluateAll((links) =>
      links.map((link) => [link.rel, link.sizes.value, link.href]),
    );
    const expectedIcons = [
      ["icon", "32x32", "favicon-32.png"],
      ["icon", "any", "favicon.svg"],
      ["apple-touch-icon", "180x180", "apple-touch-icon.png"],
    ];
    assert.deepEqual(out.icons, expectedIcons.map(([rel, size, file]) =>
      [rel, size, new URL("./assets/" + file, base).href]));
    for (const [, size, url] of out.icons) {
      const image = await p.evaluate(async (href) => {
        const img = new Image();
        img.src = href;
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      }, url);
      if (size === "any") assert(image[0] > 0 && image[1] > 0);
      else assert.equal(image.join("x"), size);
    }
    p.off("console", watchIcon);
    out.count = await count();
    assert.equal(out.count, courses.length);
    const urls = await p.evaluate(() => [
      ...new Set([...document.querySelectorAll(".sim-card a")].map((a) => a.href)),
    ]);
    const canonical = (href) => href.replace(/\/index\.html(?=[?#]|$)/, "/");
    const want = versions.concat(labCourses.map(c=>({...c,key:c.id})))
      .filter((v) => !v.key.endsWith("-archive"))
      .map((v) => canonical(new URL(v.route, base).href));
    assert.deepEqual([...new Set(urls.map(canonical))].sort(), [...new Set(want)].sort());
    out.links = urls.length;
    await p.waitForFunction(() => typeof window.drawPhysicsPreview === "function");
    // Render every catalog figure, including those below the fold.
    const blank = await p.evaluate(() =>
      [...document.querySelectorAll(".preview")]
        .filter((el) => {
          window.drawPhysicsPreview(el, el.dataset.preview);
          const data = el.getContext("2d").getImageData(0, 0, el.width, el.height).data;
          return new Set(new Uint32Array(data.buffer)).size < 6;
        })
        .map((el) => el.dataset.preview),
    );
    assert.deepEqual(blank, []);
    out.figures = out.count;
    out.subjects = {};
    for (const name of await p.locator("[data-subject]").allTextContents()) {
      if (name === "すべて") continue;
      await selectSubject(name);
      out.subjects[name] = await count();
      assert(out.subjects[name] > 0);
    }
    assert.equal(
      Object.values(out.subjects).reduce((a, b) => a + b),
      courses.length,
    );
    await selectSubject("すべて");
    for (const [query, id] of [
      ["どっぷらー", "doppler-effect"],
      ["ﾄﾞｯﾌﾟﾗｰ", "doppler-effect"],
      ["ふりこ", "pendulum"],
      ["振子", "pendulum"],
      ["台車 衝突", "momentum"],
      ["レンツ リング", "coil-ring-induction"],
      ["音源 観測者", "doppler-effect"],
      ["気柱共鳴", "air-column-resonance"],
      ["豆電球 水車", "ohm-water"],
      ["すいりゅう", "ohm-water"],
      ["ポンプ 並列", "ohm-water"],
      ["混合回路", "ohm-water"],
      ["電流計 豆電球", "meter-lab"],
      ["でんあつけい", "meter-lab"],
      ["ショート 配線", "meter-lab"],
      ["バネ", "spring-horizontal"],
    ]) {
      await filter(query);
      assert(await byId(id).isVisible(), query + " should include " + id);
    }
    assert.equal(await filter("<img src=x onerror=alert(1)>"), 0);
    assert(!(await p.locator("[data-simulator-list] img").count()));
    await p.getByRole("button", { name: "絞り込みを解除", exact: true }).click();
    await p.locator("#search").blur();
    await p.keyboard.press("/");
    assert(await p.locator("#search").evaluate((e) => e === document.activeElement));
    await p.locator("#version").selectOption("3d");
    out.three = await count();
    assert.equal(out.three, 25);
    assert.equal(await p.locator(".sim-card:not([data-lab-id])").count(),9);
    assert.equal(await p.locator(".sim-card[data-lab-id]").count(),16);
    assert.equal(await p.locator('[data-simulator-id="gauss-law"] .variants a').count(), 2);
    await p.locator("#version").selectOption("original");
    assert(!(await byId("momentum").locator(".lesson").getAttribute("href")).includes("Remake"));
    await p.locator("#version").selectOption("re");
    assert((await byId("momentum").locator(".lesson").getAttribute("href")).includes("Remake"));
    await p.locator("button[data-layout=list]").click();
    await selectSubject("波動");
    await filter("ドップラー");
    await byId("doppler-effect").locator(".save").click();
    await p.reload();
    await loaded();
    assert.deepEqual((await p.locator(".sim-card").evaluateAll(els=>els.map(el=>el.dataset.simulatorId))).sort(),
      ["doppler-effect","exp-w20","exp-w28"]);
    assert.equal(await p.locator("[data-simulator-list]").getAttribute("data-layout"), "list");
    await byId("doppler-effect")
      .getByRole("link", { name: /の3D版/ })
      .click();
    await p.locator("#world").waitFor();
    // Let the dynamically loaded comparison menu finish before navigating again.
    await p.locator(".observe-open").waitFor({ state: "attached" });
    await p.locator(".lesson-menu .jump").waitFor();
    assert.equal(await p.locator(".lesson-menu .save").getAttribute("aria-pressed"), "true");
    // Use an isolated clipboard stub and verify the 3D topic fragment.
    await p.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (url) => {
            window.copied = url;
          },
        },
      }),
    );
    await p.locator(".lesson-menu .jump").click();
    await p.locator(".lesson-menu .copy").click();
    assert.equal(await p.evaluate(() => window.copied), new URL("3d/#doppler-effect", base).href);
    await p.locator(".lesson-menu .head button").click();
    out.copy = true;
    await p.locator("#topic").selectOption("polarization");
    await p.waitForFunction(
      () =>
        location.hash === "#polarization" &&
        JSON.parse(localStorage.getItem("physics.recent"))[0] === "polarization",
    );
    await p.locator("[data-catalog-back]").click();
    await loaded();
    assert.equal(await p.locator("#search").inputValue(), "ドップラー");
    assert.equal(await p.locator('[data-subject="波動"]').getAttribute("aria-pressed"), "true");
    await selectTab("favorites");
    assert.equal(await count(), 1);
    await selectTab("recent");
    assert.equal(await count(), 2);
    await selectTab("all");
    await p.locator("button[data-layout=grid]").click();
    await filter("運動量保存");
    await p.locator("#search").press("Enter");
    await p.locator(".observe-open").waitFor({ state: "attached" });
    await p.locator(".lesson-settings summary").click();
    await p.locator("[data-remake-theme=dark]").click();
    assert(await p.locator("body.remake-dark").count());
    await p.locator("[data-remake-theme=light]").click();
    await p.locator("[data-remake-zoom-select]").selectOption("125");
    assert.equal(await p.locator("body").getAttribute("data-remake-computed-zoom"), "125");
    await p.locator(".remake-global-tools").getByText("表示リセット").click();
    await p.locator(".remake-global-tools").getByText("使い方").click();
    await p.locator("dialog.remake-modal[open]").waitFor();
    await p.keyboard.press("Escape");
    await p.locator("dialog.remake-modal").waitFor({ state: "hidden" });
    if (await p.locator(".lesson-settings[open]").count()) await p.locator(".lesson-settings summary").click();
    await p.locator(".lesson-menu .jump").click();
    await p.locator(".lesson-menu input").fill("金属リング");
    await p.locator(".lesson-menu input").press("Enter");
    await p.locator("#run").waitFor();
    await p.locator(".observe-open").waitFor({ state: "attached" });
    await p.locator(".lesson-menu .save").click();
    await p.locator(".lesson-menu .jump").click();
    await p.locator(".lesson-menu input").fill("ドップラー");
    await p.locator(".lesson-menu input").press("Enter");
    await p.locator("#world").waitFor();
    await p.locator(".observe-open").waitFor({ state: "attached" });
    // The canvas loads before the menu's catalog request. Wait for the destination
    // to be usable before following the return link, including on slower networks.
    await p.locator(".lesson-menu .jump").waitFor();
    assert.equal(await p.locator("#topic").inputValue(), "doppler-effect");
    out.standaloneTo3D = true;
    await p.locator("[data-catalog-back]").click();
    await loaded();
    assert.equal(await p.locator("#search").inputValue(), "運動量保存");
    await selectTab("favorites");
    assert.equal(await count(), 2);
    await selectTab("recent");
    p.once("dialog", (d) => d.accept());
    await p.getByText("履歴を消す").click();
    assert.equal(await count(), 0);
    await selectTab("favorites");
    assert.equal(await count(), 2);
    out.history = true;
    await selectTab("all");
    const late = byId("photoelectric-effect").locator(".lesson");
    await late.scrollIntoViewIfNeeded();
    const scrollY = await p.evaluate(() => window.scrollY);
    await late.click();
    await p.locator(".observe-open").waitFor({ state: "attached" });
    await p.locator(".lesson-menu .jump").waitFor();
    await p.locator(".sim-shell-back").click();
    await loaded();
    await p.waitForFunction((y) => Math.abs(window.scrollY - y) < 12, scrollY);
    out.restore = true;
    out.widths = [];
    for (const w of [1360, 1024, 820, 390, 360, 320]) {
      await p.setViewportSize({ width: w, height: 860 });
      for (const mode of ["list", "grid"]) {
        await p.locator("button[data-layout=" + mode + "]").click();
        const offset = await p.locator("#layout button").evaluateAll((buttons) =>
          Math.max(
            ...buttons.map((button) => {
              const icon = button.querySelector("svg").getBoundingClientRect();
              const box = button.getBoundingClientRect();
              return Math.abs(icon.left + icon.width / 2 - box.left - box.width / 2);
            }),
          ),
        );
        assert(offset < 1, "layout icon off center at " + w);
        const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert(overflow < 2, "catalog " + mode + " overflows at " + w + " by " + overflow);
      }
      out.widths.push(w);
    }
    out.layoutIcons = true;
    await p.locator("footer a").click();
    await p.locator("details").first().waitFor();
    assert.equal(await p.locator("details").count(), 7);
    await p.locator("a").first().click();
    await loaded();
    await p.evaluate(() => {
      localStorage.setItem("physics.favorites", "{");
      localStorage.setItem("physics.recent", "null");
    });
    await p.reload();
    await loaded();
    assert.equal(await count(), courses.length);
    await p.addInitScript(() => {
      for (const storage of ["localStorage", "sessionStorage"])
        Object.defineProperty(window, storage, {
          get() {
            throw new DOMException("Private session", "SecurityError");
          },
        });
    });
    await p.reload();
    await loaded();
    await filter("台車");
    await byId("momentum").locator(".save").click();
    await selectTab("favorites");
    assert.equal(await count(), 1);
    await byId("momentum").locator(".lesson").click();
    await p.locator(".observe-open").waitFor({ state: "attached" });
    await p.locator(".lesson-menu .jump").waitFor();
    out.restrictedStorage = true;
    assert.deepEqual(errors, []);
    console.log(JSON.stringify(out));
  } finally {
    dump(label + "-catalog", out);
    await browser.close();
  }
}
verify().catch((e) => {
  console.error(
    e.message.slice(0, 460),
    e.stack.split("\n").find((l) => l.includes("verify-catalog.cjs")),
  );
  process.exitCode = 1;
});
