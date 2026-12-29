// The shared button height used to push ▼ across the π/3 key in the remake.
'use strict';
const { browser, base, json, assert } = require('./experiments/runner.cjs');
const ids = ['xmin', 'xmax', 'x0', 'intA', 'intB'];
const url = new URL('simulators/function-graph/Remake-function-graph.html', base).href;

// Inspect the actual hit targets, including the two ends of the row, after scaling.
function inspectRows(ids) {
  const problems = [];
  for (const id of ids) {
    const input = document.getElementById(id);
    const row = input.closest('.vblock');
    row.scrollIntoView({ block: 'center' });
    const keys = [...row.querySelectorAll('button')];
    const bounds = row.getBoundingClientRect();
    const controls = [input, ...keys];
    const rects = controls.map((el) => el.getBoundingClientRect());
    if (keys.map((key) => key.textContent).join(' ') !== '▲ ▼ 0 π/6 π/4 π/3 π/2 π 2π') {
      problems.push(id + ' missing keys');
    }
    for (const [i, el] of controls.entries()) {
      const r = rects[i], name = id + ' ' + (el.textContent || 'input');
      if (!r.width || !r.height || r.left < bounds.left - 1 || r.right > bounds.right + 1 ||
          r.left < -1 || r.right > innerWidth + 1 || (i && el.scrollWidth > el.clientWidth + 1)) {
        problems.push(name + ' clipped');
      }
      if (document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) !== el) {
        problems.push(name + ' unreachable');
      }
      for (const other of rects.slice(0, i)) {
        if (Math.min(r.right, other.right) > Math.max(r.left, other.left) + 0.1 &&
            Math.min(r.bottom, other.bottom) > Math.max(r.top, other.top) + 0.1) {
          problems.push(name + ' overlap');
        }
      }
    }
  }
  return problems;
}

async function exercise(p, action) {
  const use = (selector) => p.locator(selector)[action]();
  const near = async (id, value) =>
    assert(Math.abs(Number(await p.inputValue('#' + id)) - value) < 1e-8, id + ' ' + action + ' ' + value);
  const marker = (value) => p.waitForFunction((value) => {
    const point = document.getElementById('plot').data.find((g) => g.name === '接点');
    return point && Math.abs(point.x[0] - value) < 1e-8;
  }, value);
  await use('#resetBtn');
  await use('#piStep');
  for (const id of ids) {
    // Keep the range valid even when testing the same value on both endpoints.
    if (id === 'xmax') await p.fill('#xmin', '-pi');
    const others = () => p.locator('.spin:not(#' + id + ')').evaluateAll((els) => els.map((el) => el.value));
    const before = await others();
    await use('[data-for="' + id + '"] [title="pi/3"]');
    assert.equal(await p.inputValue('#' + id), 'pi/3');
    if (id === 'x0') await marker(Math.PI / 3);
    await use('[data-spin="' + id + '"][data-d="-1"]');
    await near(id, Math.PI / 4);
    if (id === 'x0') await marker(Math.PI / 4);
    await use('[data-spin="' + id + '"][data-d="+1"]');
    await near(id, Math.PI / 3);
    assert.deepEqual(await others(), before);
    if (id === 'xmax') await p.fill('#xmax', 'pi');
  }
  await use('#piStep');
  await use('[data-for="x0"] [title="2*pi"]');
  assert.equal(await p.inputValue('#x0'), '2*pi');
  await use('[data-for="x0"] [title="0"]');
  await use('[data-spin="x0"][data-d="+1"]');
  await near('x0', 0.1);
  await p.press('#x0', 'ArrowDown');
  await near('x0', 0);
  await marker(0);
  assert(await p.locator('#errorBox').isHidden());
}

browser(async ({ page, errors }) => {
  const p = await page(1360, 850, { hasTouch: true });
  const layouts = [];
  await p.goto(url);
  await p.waitForFunction(() => !!window.math?.parse && document.querySelector('#plot .js-line'), null, { timeout: 30000 });
  await p.evaluate(() => document.fonts.ready);
  await p.click('#sec-int summary');
  for (const width of [1360, 1101, 1100, 1024, 820, 768, 660, 390, 320]) {
    await p.setViewportSize({ width, height: 850 });
    for (const scale of ['1', '1.1', '0.9', '0.75', '0.6']) {
      await p.selectOption('#uiScale', scale);
      const problems = await p.evaluate(inspectRows, ids);
      assert.deepEqual(problems, [], width + 'px × ' + scale + ' ' + problems.join(', '));
      layouts.push({ width, scale });
    }
    await p.selectOption('#uiScale', '1');
    if (width === 1360) await exercise(p, 'click');
    if (width === 320) await exercise(p, 'tap');
  }
  // The page zoom is independent of the graph's own scale. Test them together.
  await p.selectOption('#uiScale', '1.1');
  for (const zoom of ['150', '200']) {
    await p.evaluate((value) => {
      const select = document.querySelector('[data-remake-zoom-select]');
      select.value = value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }, zoom);
    const problems = await p.evaluate(inspectRows, ids);
    assert.deepEqual(problems, [], zoom + '% page zoom ' + problems.join(', '));
    layouts.push({ width: 320, scale: '1.1', zoom });
  }
  json('graph-controls', { url: p.url(), layouts, ids, actions: ['click', 'tap', 'ArrowDown'], errors });
  console.log('Graph controls:', layouts.length, 'layouts, all five fields, click, tap and keyboard');
});
