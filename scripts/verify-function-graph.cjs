// Regression checks for both presentations. Uses the same Playwright runner as the labs.
'use strict';
const { browser, base, json, assert, write } = require('./experiments/runner.cjs');
const near = (actual, expected, tolerance = 1e-8) =>
  assert(Math.abs(actual - expected) < tolerance, actual + ' != ' + expected);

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
      await p.goto(new URL('simulators/function-graph/' + route, base).href);
      await p.waitForFunction(
        () => document.getElementById('plot').data?.length > 1 && document.querySelector('#plot .js-line'),
      );
      await p.evaluate(() => document.fonts.ready);
      assert.equal(requests.length, 0, 'math.js fetched before editing');
      const a = await p.evaluate(() => {
        const $ = (id) => document.getElementById(id);
        const plots = $('plot').data;
        return {
          f: $('fx0').textContent,
          slope: $('fdx0').textContent,
          integral: $('intVal').textContent,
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
      assert.deepEqual([a.f, a.slope, a.integral], ['1.841', '2.54', '12.335']);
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
      assert.equal(requests.length, 0);
      await set('piStep', true);
      await $('x0').press('ArrowUp');
      near(+(await $('x0').inputValue()), 0.1 + Math.PI / 12);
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
      // Repeated input while the library is starting must only install the most recent formula.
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
      summary.push({ name, initial: a, second: maxError, mathLoads: requests.length, widths });
      console.log(
        name,
        '900 points, tangent, click, calculus, inverse, LaTeX, reloadable errors and widths PASS',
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
