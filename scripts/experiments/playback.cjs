// Exercise the end of each real animation using its own RAF loop, not a mocked timer.
// SITE_URL, WEBKIT, PREFIX and SIM_RESULTS use runner.cjs conventions. SAMPLE filters by ID.
'use strict';
const { browser, base, json, labPage, assert } = require('./runner.cjs');
const { Lab } = require('./models.cjs');
const sample = new RegExp(process.env.SAMPLE || '.');
const periodic = new Set(
  'M17 M18 M25 M28 T14 T20 W01 W03 W04 W06 W07 W08 W10 W27 E05 E26 E27 E29 E30 E31 E32 A01 A03'.split(' '),
);
const three = {
  'doppler-effect': false,
  'magnetic-lorentz': false,
  'conical-pendulum': true,
  'electromagnetic-induction': true,
  polarization: true,
  'magnetic-field-current': null,
  'xray-bragg': null,
};
async function testLab([id, loop]) {
  const b = window.Bench,
    $ = (key) => document.getElementById(key),
    click = (k) => $(k).click();
  const ok = (v, msg) => {
    if (!v) throw Error(id + ' ' + msg + ' t=' + b.time + ' / ' + b.u.duration);
  };
  const next = () => new Promise((done) => requestAnimationFrame(done));
  const until = async (condition, label, ms = 6000) => {
    const start = performance.now();
    while (!condition()) {
      ok(performance.now() - start < ms, label);
      await next();
    }
  };
  const initial = () =>
    ok(
      b.time === 0 && !b.u.playing && parseFloat($('time').textContent) === 0 && +$('seek').value === 0,
      'start',
    );
  initial();
  ok(!$('clock').hidden && b.u.continuous === loop, 'mode');
  const example = $('sampleTime');
  ok(example.hidden === !(b.def.start > 0), 'sample button');
  if (!example.hidden) {
    click('sampleTime');
    ok(b.time === Math.min(b.def.start, b.u.duration) && !b.u.playing, 'sample');
    click('rewind');
    initial();
  }
  click('step');
  ok(b.time > 0 && !b.u.playing, 'step');
  click('rewind');
  initial();
  $('speed').value = '4';
  $('speed').dispatchEvent(new Event('change'));
  const check = async (continuous) => {
    const end = b.u.duration;
    b.u.at(end * 0.9999);
    click('play');
    await until(() => (continuous ? b.time > end * 1.002 : !b.u.playing), 'pass end');
    const result = {
      end,
      time: b.time,
      label: $('time').textContent,
      span: b.u.span,
      mode: $('runMode').textContent,
    };
    ok($('seek').getAttribute('aria-valuetext') === result.label, 'clock label');
    if (continuous) {
      ok(b.u.playing && b.u.span > end && +$('seek').value < 1000 && result.mode === '連続', 'extend');
      click('play');
      await next();
      await next();
      ok(!b.u.playing && b.time === result.time, 'pause');
      click('step');
      ok(b.time > result.time, 'step after end');
      b.u.at(end * 2.35);
      ok(
        b.time === end * 2.35 && b.u.span >= b.time && parseFloat($('time').textContent) > end,
        'second extension',
      );
      if ($('quick')) {
        click('quick');
        ok(b.rows.at(-1)?.includes(b.time), 'record the elapsed time');
      }
      $('seek').value = '250';
      $('seek').dispatchEvent(new Event('input'));
      ok(b.time === b.u.span * 0.25 && !b.u.playing, 'extended seek');
    } else {
      await next();
      await next();
      ok(b.time === end && +$('seek').value === 1000 && result.mode === '終了', 'hold');
      ok($('step').disabled && $('play').textContent === '再実験', 'controls at end');
      click('play');
      ok(b.time === 0 && b.u.playing, 'replay');
      click('play');
    }
    click('rewind');
    initial();
    ok(b.u.span === end, 'reset span');
    return result;
  };
  const row = { id, loop, ...(await check(loop)) };
  if (id === 'W03') {
    // Several direction changes force the solver to use the nearest cached pair of time steps.
    b.u.at(7.9);
    const reference = b.u.data.ripple.y.slice();
    b.u.at(26);
    ok(b.u.data.ripple.saved.length <= 16, 'bounded wave cache');
    b.u.at(3.05);
    b.u.at(7.9);
    ok(
      reference.every((v, i) => v === b.u.data.ripple.y[i]),
      'wave surface after reverse seek',
    );
    row.reproduced = reference.length;
  }
  if (id === 'M19') {
    b.apply({ v: 7.5, rod: 0, R: 1 }, 0, false);
    row.taut = await check(true);
    b.apply({ v: 6.5, rod: 1, R: 1 }, 0, false);
    row.rod = await check(true);
  }
  if (id === 'M17') {
    b.apply({ l: 0.2 }, 0, false);
    const measure = [...$('examples').children].find((x) => x.textContent === '10往復を測る');
    measure.click();
    ok($('runMode').textContent === '10往復で停止', 'measurement mode');
    await until(() => !b.u.playing, 'ten swings', 18000);
    ok(b.time === b.u.duration, 'exactly ten swings');
    row.measured = b.time;
  }
  click('reset');
  initial();
  return row;
}

browser(async ({ page, errors }) => {
  const p = await page(),
    rows = [],
    failures = [];
  const go = async (url) => {
    const response = await p.goto(url);
    if (response) assert(response.ok(), url);
  };
  const check = async (id, run) => {
    if (!sample.test(id)) return;
    try {
      rows.push(await run());
      if (rows.length % 15 === 0) console.log('checked', rows.length, id);
    } catch (e) {
      failures.push([id, String(e).slice(0, 380)]);
      console.error(failures.at(-1));
    }
  };
  const click = (k) => p.locator('#' + k).click(),
    text = (k) => p.locator('#' + k).textContent();
  const seek = async (value, key = 'time') =>
    p.locator('#' + key).evaluate((el, v) => {
      el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
  for (const [id, d] of Object.entries(Lab.defs)) {
    if (!d.len) continue;
    await check(id, async () => {
      await go(labPage(id));
      await p.waitForFunction((k) => window.Bench?.id === k, id);
      return p.evaluate(testLab, [id, periodic.has(id)]);
    });
  }
  for (const [id, loop] of Object.entries(three)) {
    await check(id, async () => {
      await go(new URL('3d/index.html#' + id, base).href);
      await p.waitForFunction((k) => document.getElementById('topic')?.value === k, id);
      if (loop === null) {
        assert(await p.locator('#transport').isHidden());
        return { id, static: true };
      }
      assert.equal(await text('clock'), '0.00 s');
      assert.equal(await text('play'), '再生');
      if (await p.locator('#sampleTime').isVisible()) {
        await click('sampleTime');
        assert(parseFloat(await text('clock')) > 0);
        await click('rewind');
      }
      const end = Number(await p.locator('#time').getAttribute('max'));
      await seek(end - 0.04);
      await click('play');
      await p.waitForFunction(
        ([c, t]) =>
          c
            ? parseFloat(document.querySelector('#clock').textContent) > t + 0.03
            : document.querySelector('#timeKind').textContent === '終了',
        [loop, end],
      );
      if (loop) {
        assert.equal(await text('play'), '一時停止');
        await click('play');
        assert(Number(await p.locator('#time').getAttribute('max')) > end);
      } else {
        assert.equal(await text('play'), '最初から再生');
        assert(await p.locator('#step').isDisabled());
      }
      const label = await text('clock');
      if (!loop) assert(Math.abs(parseFloat(label) - end) < 0.006);
      await click('rewind');
      assert.equal(await text('clock'), '0.00 s');
      await click('step');
      assert.equal(await text('clock'), '0.10 s');
      await click('reset');
      assert.equal(await text('clock'), '0.00 s');
      return { id, loop, end, label };
    });
  }
  await check('wave-reflection', async () => {
    await go(new URL('simulators/wave-reflection/index.html', base).href);
    assert.equal(await text('timeOut'), '0.00 s');
    await seek(99.99);
    await click('play');
    await p.waitForFunction(() => parseFloat(document.querySelector('#timeOut').textContent) > 100);
    await click('play');
    const label = await text('timeOut');
    await p.selectOption('#mode', 'pulse');
    assert.equal(await text('timeOut'), '0.00 s');
    await seek(99.99);
    await click('play');
    await p.waitForFunction(() => document.querySelector('#play').textContent === '再実験');
    assert.equal(await text('timeOut'), '100.00 s');
    assert(await p.locator('#step').isDisabled());
    await click('reset');
    assert.equal(await text('timeOut'), '0.00 s');
    return { id: 'wave-reflection', label, pulse: 100 };
  });
  for (const file of ['index', 'Remake-venus'])
    await check('venus-' + file, async () => {
      await go(new URL('simulators/venus/' + file + '.html', base).href);
      assert.equal(await text('timeVal'), '0 d');
      await seek(10, 'speed');
      await seek(3650);
      await click('playBtn');
      await p.waitForFunction(() => parseFloat(document.querySelector('#timeVal').textContent) > 3653);
      await click('pauseBtn');
      const label = await text('timeVal');
      assert(Number(await p.locator('#time').getAttribute('max')) > 3652.5);
      await click('resetBtn');
      assert.equal(await text('timeVal'), '0 d');
      return { id: 'venus-' + file, label };
    });
  await p.close();
  json('playback', { rows, failures, errors });
  console.log('playback', rows.length, 'failed', failures.length, 'browser errors', errors.length);
  assert(rows.length);
  assert.equal(failures.length + errors.length, 0);
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
