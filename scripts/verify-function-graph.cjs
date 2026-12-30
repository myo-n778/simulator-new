// Regression checks for both presentations. Uses the same Playwright runner as the labs.
'use strict';
const { browser, base, json, assert, write } = require('./experiments/runner.cjs');
const near = (actual, expected, tolerance = 1e-8) =>
  assert(Math.abs(actual - expected) < tolerance, actual + ' != ' + expected);

// Observe the actual script insertion even when Resource Timing is unavailable (file URLs).
function watchStartup() {
  const times = (window.graphStartup = {});
  window.addEventListener('load', () => (times.loaded = performance.now()), { once: true });
  function checkFrame() {
    if (document.querySelector('#plot .js-line') && document.getElementById('fx0').textContent === '1.841') {
      times.curve = performance.now();
    } else requestAnimationFrame(checkFrame);
  }
  requestAnimationFrame(checkFrame);
  const observer = new MutationObserver(() => {
    if (!document.querySelector('script[src*="mathjs-"]')) return;
    times.script = performance.now();
    observer.disconnect();
  });
  observer.observe(document, { childList: true, subtree: true });
}

// Hold or replace only the local parser response. Never inject failures into the live checks.
async function exerciseLoader(page, url, fail) {
  const p = await page();
  p.setDefaultTimeout(15000);
  let release,
    attempts = 0;
  const gate = new Promise((resolve) => (release = resolve));
  try {
    await p.addInitScript(() => {
      Object.defineProperty(window, 'requestIdleCallback', { value: undefined, configurable: true });
    });
    await p.route('**/mathjs-12.4.1.js', async (route) => {
      attempts++;
      if (fail && attempts < 3) {
        return route.fulfill({ contentType: 'text/javascript', body: 'window.missingParser = true' });
      }
      await gate;
      return route.continue();
    });
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    if (fail) {
      await p.waitForFunction(
        () => window.missingParser && !document.querySelector('script[src*="mathjs-"]'),
      );
    } else {
      await p.waitForFunction(() => document.querySelector('script[src*="mathjs-"]'));
    }
    const plot = p.locator('#plot');
    assert(await p.locator('#plot .js-line').first().isVisible());
    assert.equal(await p.textContent('#fx0'), '1.841');
    assert.equal(await p.textContent('#calcStatus'), '');
    assert.equal(await plot.getAttribute('aria-busy'), null);
    assert(await p.locator('#errorBox').isHidden());
    if (fail) {
      await p.fill('#fnInput', 'cos(x)');
      await p.locator('#errorBox').waitFor({ state: 'visible' });
      assert.match(await p.textContent('#errorBox'), /再描画/);
      assert.equal(await p.textContent('#fx0'), '1.841');
      await p.click('#drawBtn');
    } else {
      // Plain π fractions must still be usable while the full parser is in flight.
      await p.check('#piStep');
      await p.click('[data-for="x0"] [title="pi/3"]');
      await p.click('[data-spin="x0"][data-d="-1"]');
      assert.equal(await p.inputValue('#x0'), 'π/4');
      await p.waitForFunction(() => document.getElementById('fdx0').textContent === '2.278');
      assert.equal(await p.evaluate(() => !!window.math), false);
      await p.click('#resetBtn');
      await p.fill('#fnInput', 'x^3-3*x');
      await p.locator('#plot[aria-busy="true"]').waitFor({ state: 'attached' });
      await p.fill('#fnInput', 'cos(x)');
    }
    release();
    await p.waitForFunction(() => document.getElementById('fx0').textContent === '0.54');
    assert.equal(await p.textContent('#fdx0'), '-0.841');
    assert.equal(await p.textContent('#calcStatus'), '');
    assert.equal(await plot.getAttribute('aria-busy'), null);
    assert(await p.locator('#errorBox').isHidden());
    assert.equal(attempts, fail ? 3 : 1);
    return attempts;
  } finally {
    release();
    await p.close();
  }
}

browser(async ({ page, errors }) => {
  const summary = [];
  for (const [name, route] of [
    ['original', 'index.html'],
    ['remake', 'Remake-function-graph.html'],
  ]) {
    const p = await page(1360, 850),
      requests = [];
    p.setDefaultTimeout(20000);
    p.on('request', (r) => {
      if (r.url().includes('mathjs-')) requests.push(r.url());
    });
    const $ = (id) => p.locator('#' + id);
    const stable = () =>
      p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))));
    async function set(id, value) {
      await $(id).evaluate((e, x) => {
        if (e.type === 'checkbox') e.checked = x;
        else e.value = String(x);
        e.dispatchEvent(new Event(e.type === 'text' ? 'input' : 'change', { bubbles: true }));
      }, value);
      await stable();
    }
    const expectText = (id, text) =>
      p.waitForFunction(([id, s]) => document.getElementById(id).textContent === s, [id, text]);
    const data = () => p.evaluate(() => document.getElementById('plot').data.map((v) => v.name));
    const shot = async (label) => {
      if (process.env.SHOTS) write('graph-' + name + '-' + label + '.png', await p.screenshot());
    };
    try {
      const url = new URL('simulators/function-graph/' + route, base);
      await p.addInitScript(watchStartup);
      await p.goto(url.href);
      await p.waitForFunction(
        () => document.getElementById('plot').data?.length > 1 && document.querySelector('#plot .js-line'),
      );
      await p.evaluate(() => document.fonts.ready);
      await p.waitForFunction(() => typeof window.math?.parse === 'function');
      const startup = await p.evaluate(() => window.graphStartup);
      assert(startup.curve < startup.script, 'first plot frame must precede math.js');
      assert(startup.loaded <= startup.script, 'automatic warmup must not delay the page load event');
      assert.deepEqual(requests, [new URL('assets/vendor/mathjs-12.4.1.js', base).href]);
      const a = await p.evaluate(() => {
        const $ = (id) => document.getElementById(id);
        const plots = $('plot').data;
        return {
          f: $('fx0').textContent,
          slope: $('fdx0').textContent,
          integral: $('intVal').textContent,
          area: $('intAbsVal').textContent,
          interval: $('intBounds').textContent,
          tex: [...document.querySelectorAll('.katex annotation')].map((el) => el.textContent),
          n: plots[0].x.length,
          markers: plots.slice(2).map((g) => g.x),
          curveError: Math.max(...plots[0].x.map((x, i) => Math.abs(plots[0].y[i] - Math.sin(x) - x * x))),
          tangentError: Math.max(
            ...plots[1].x.map((x, i) =>
              Math.abs(plots[1].y[i] - (Math.cos(1) + 2) * (x - 1) - Math.sin(1) - 1),
            ),
          ),
        };
      });
      assert.equal(a.n, 900);
      near(a.curveError, 0);
      near(a.tangentError, 0);
      near(a.markers[0][0], -0.8767262154);
      // The odd sine term cancels on [-π, π]. Do not accept a stale integral over [0, π].
      const initialIntegral = (2 * Math.PI ** 3 / 3).toFixed(3);
      assert.deepEqual([a.f, a.slope, a.integral, a.area, a.interval],
        ['1.841', '2.54', initialIntegral, '20.942', '-π → π']);
      await $('drawBtn').click();
      await stable();
      assert.equal(await $('intVal').textContent(), initialIntegral);
      assert.equal(a.tex.length, 3);
      const contact = () =>
        p.evaluate(() => {
          const trace = document.getElementById('plot').data.find((g) => g.name === '接点');
          return trace && [trace.x[0], trace.y[0]];
        });
      near((await contact())[0], 1);
      near((await contact())[1], Math.sin(1) + 1);
      await shot('initial');
      // A normal click on a real curve should move the observation point.
      const [x, y] = await p.evaluate(() => {
        const g = document.getElementById('plot'),
          r = g.getBoundingClientRect(),
          l = g._fullLayout;
        return [r.left + l.xaxis._offset + l.xaxis.l2p(0), r.top + l.yaxis._offset + l.yaxis.l2p(0)];
      });
      await p.mouse.move(x, y);
      await p.mouse.click(x, y);
      await expectText('x0Echo', '0');
      await expectText('fdx0', '1');
      assert.deepEqual(await contact(), [0, 0]);
      await $('x0').press('ArrowUp');
      await expectText('x0Echo', '0.1');
      assert.equal(requests.length, 1);
      await set('piStep', true);
      await $('x0').press('ArrowUp');
      assert.equal(await $('x0').inputValue(), '0.1+π/12');
      await stable();
      near((await contact())[0], 0.1 + Math.PI / 12);
      await $('x0').press('ArrowDown');
      assert.equal(await $('x0').inputValue(), '0.1');
      await set('x0', 'pi/3');
      await $('x0').press('ArrowDown');
      assert.equal(await $('x0').inputValue(), 'π/4');
      await expectText('fdx0', '2.278');
      near((await contact())[0], Math.PI / 4);
      await set('showTangent', false);
      assert(!(await data()).includes('接線'));
      assert.equal(await contact(), undefined);
      await set('showTangent', true);
      await set('fitToTangent', true);
      assert(await p.evaluate(() => !!document.getElementById('plot').layout.yaxis.range));
      await set('fitToTangent', false);
      await set('markExtrema', false);
      assert(!(await data()).includes('極値'));
      await set('markExtrema', true);
      // After warmup, rapid edits must still install only the most recent formula.
      await $('fnInput').fill('cos(x)');
      await $('fnInput').fill('x^3-3*x');
      await $('x0').fill('1');
      await $('drawBtn').click();
      await expectText('fx0', '-2');
      await expectText('fdx0', '0');
      await p.waitForFunction(() => document.querySelectorAll('.katex annotation').length === 3);
      await p.locator('#sec-g summary').click();
      await $('fn2Input').fill('x^2+1');
      await $('showG').check();
      await p.waitForFunction(() => document.getElementById('plot').data.some((x) => x.name === 'g(x)'));
      const maxError = await p.evaluate(() => {
        const g = document.getElementById('plot').data.find((v) => v.name === 'g(x)');
        return Math.max(...g.x.map((x, i) => Math.abs(g.y[i] - x * x - 1)));
      });
      near(maxError, 0);
      await set('xmin', '-2');
      await set('xmax', '2');
      await set('x0', '0');
      await expectText('fx0', '0');
      await expectText('fdx0', '-3');
      await p.locator('#sec-int summary').click();
      // Check a reversed interval, a singleton and a signed integrand in each rule.
      await set('fnInput', 'x');
      for (const rule of ['simpson', 'trapezoid']) {
        await set('quadRule', rule);
        for (const [lo, hi, value, area] of [
          [0, 1, '0.5', '0.5'], [1, 0, '-0.5', '0.5'], [1, 1, '0', '0'],
          [-1, 1, '0', '1'], [0, -1, '0.5', '0.5'], [-1, 0, '-0.5', '0.5'],
        ]) {
          await set('intA', String(lo));
          await set('intB', String(hi));
          assert.equal(await $('intVal').textContent(), value);
          assert.equal(await $('intAbsVal').textContent(), area);
          assert.equal(await $('intBounds').textContent(), lo + ' → ' + hi);
          assert.equal((await data()).includes('積分区間'), lo !== hi);
        }
      }
      await set('intA', '');
      assert.equal(await $('intVal').textContent(), '—');
      assert(!(await data()).includes('積分区間'));
      await set('fnInput', 'x^3-3*x');
      await set('quadRule', 'simpson');
      await set('intA', '0');
      await set('intB', '1');
      await expectText('intVal', '-1.25');
      await expectText('intAbsVal', '1.25');
      assert((await data()).includes('積分区間'));
      await set('quadRule', 'trapezoid');
      await expectText('intNote', '台形則');
      await expectText('intVal', '-1.25');
      await set('lockIntRange', true);
      assert(await $('intB').isDisabled());
      assert(await $('solveArea').isDisabled());
      assert(await p.locator('[data-spin="intA"]').first().isDisabled());
      assert(await p.locator('[data-for="intB"] button').first().isDisabled());
      assert.equal(await $('intBounds').textContent(), '-2 → 2');
      await expectText('intVal', '0');
      await set('lockIntRange', false);
      await set('shadeArea', false);
      assert(!(await data()).includes('積分区間'));
      await set('intA', '0');
      await set('fnInput', '2*x');
      await set('targetArea', '4');
      await $('solveArea').click();
      await p.waitForFunction(() => document.querySelector('#areaSolveMsg .ok'));
      near(+(await $('intB').inputValue()), 2, 1e-4);
      await set('fnInput', '1');
      await set('intA', '1');
      await set('areaDir', 'left');
      await set('areaAbs', true);
      await set('areaMaxSpan', '1');
      await set('targetArea', '1');
      await $('solveArea').click();
      await expectText('intVal', '-1');
      await expectText('intAbsVal', '1');
      near(+(await $('intB').inputValue()), 0, 1e-4);
      await set('targetArea', '0');
      await $('solveArea').click();
      await expectText('intVal', '0');
      assert.equal(await $('intB').inputValue(), '1');
      await set('targetArea', '-1');
      await $('solveArea').click();
      assert.match(await $('areaSolveMsg').textContent(), /0以上/);
      await set('areaAbs', false);
      await $('solveArea').click();
      await expectText('intVal', '-1');
      await expectText('intAbsVal', '1');
      await set('xtickMode', 'frac');
      await set('xtickMode', 'num');
      await set('xtickMode', 'pi');
      await p.locator('input[name=mode][value=latex]').check();
      await set('fnInput', '\\sin x');
      await set('x0', 'pi/2');
      await expectText('fx0', '1');
      await expectText('fdx0', '0');
      await set('fnInput', 'sin(');
      await $('errorBox').waitFor({ state: 'visible' });
      await set('fnInput', 'x^2');
      await $('errorBox').waitFor({ state: 'hidden' });
      await set('xmax', '-3');
      await $('errorBox').waitFor({ state: 'visible' });
      await $('resetBtn').click();
      await expectText('fx0', '1.841');
      await expectText('fdx0', '2.54');
      await expectText('intVal', initialIntegral);
      await expectText('intAbsVal', '20.942');
      await expectText('intBounds', '-π → π');
      await $('errorBox').waitFor({ state: 'hidden' });
      await set('plotH', '420');
      await set('uiScale', '1.1');
      await $('fitToggle').click();
      assert(await p.evaluate(() => document.body.classList.contains('folded')));
      await $('fitToggle').click();
      await $('fnInput').fill('cos(x)');
      await expectText('fx0', '0.54');
      assert.equal(requests.length, 1, 'only one copy of the parser');
      await p.evaluate(() => window.scrollTo(0, 0));
      await shot('edited');
      const widths = [];
      for (const width of [1360, 1024, 820, 390, 320]) {
        await p.setViewportSize({ width, height: 850 });
        await p.waitForFunction(() => {
          const el = document.getElementById('plot');
          return (
            Math.abs(
              el.querySelector('.main-svg').getBoundingClientRect().width - el.getBoundingClientRect().width,
            ) < 3 && el.clientHeight === 420
          );
        });
        const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert(overflow <= 1, 'page overflow at ' + width + ' by ' + overflow);
        if (width < 420) {
          await set('xtickMode', 'frac');
          assert((await p.evaluate(() => document.getElementById('plot').layout.xaxis.tickvals.length)) <= 7);
          await set('xtickMode', 'pi');
        }
        widths.push(width);
      }
      await set('xmin', '-1000000000');
      await set('xmax', '1000000000');
      assert((await p.evaluate(() => document.getElementById('plot').layout.xaxis.tickvals.length)) <= 7);
      await set('uiScale', '0.9');
      await $('resetBtn').click();
      await expectText('fx0', '1.841');
      // Typing still coalesces; a pasted expression can replace a pending single character.
      await $('fnInput').fill('');
      await $('fnInput').pressSequentially('2*x+1');
      await expectText('fx0', '3');
      await expectText('fdx0', '2');
      await $('fnInput').press('Backspace');
      await $('fnInput').fill('cos(x)');
      await expectText('fx0', '0.54');
      await expectText('fdx0', '-0.841');
      assert(await $('errorBox').isHidden());
      assert.equal(requests.length, 1);
      const loader = {};
      if (['localhost', '127.0.0.1'].includes(url.hostname)) {
        loader.slow = await exerciseLoader(page, url.href, false);
        loader.retry = await exerciseLoader(page, url.href, true);
      }
      summary.push({
        name,
        startup,
        loader,
        initial: a,
        second: maxError,
        mathLoads: requests.length,
        widths,
      });
      console.log(
        name,
        'first frame, background load, 900 points, tangent, click, calculus, inverse, LaTeX, errors and widths PASS',
      );
    } finally {
      await p.close();
    }
  }
  json('graph', { rows: summary, errors });
  assert.equal(errors.length, 0);
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
