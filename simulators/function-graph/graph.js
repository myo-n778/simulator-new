(() => {
  // ====== Debug flag ======
  const DEBUG = new URLSearchParams(location.search).get('debug') === '1';
  const log = (...a) => {
    if (DEBUG) console.log('[sim]', ...a);
  };
  const time = (label, fn) => {
    const t0 = performance.now();
    const r = fn();
    const t1 = performance.now();
    if (DEBUG) console.log(label + ':', (t1 - t0).toFixed(1) + 'ms');
    return r;
  };

  // ====== DOM util ======
  const $ = (id) => document.getElementById(id);
  // === SAFE HELPERS ===
  // nullでも落ちないchecked読み取り（既定はfalse）
  function $checked(id, fallback = false) {
    const el = document.getElementById(id);
    return el ? !!el.checked : fallback;
  }
  const modeRadios = [...document.querySelectorAll('input[name="mode"]')];

  // プライベートブラウズや手元版で保存を許可していない場合も描画できるようにする。
  const settings = {
    getItem(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    setItem(key, val) {
      try {
        localStorage.setItem(key, val);
      } catch {}
    },
  };
  // fold state persist
  const persistDetails = (id, el) => {
    const k = 'sec-' + id;
    const saved = settings.getItem(k);
    if (saved !== null) {
      el.open = saved === '1';
    } else {
      // 初期は sec-int を閉じる
      if (id === 'sec-int') el.open = false;
    }
    el.addEventListener('toggle', () => settings.setItem(k, el.open ? '1' : '0'));
  };
  ['sec-input', 'sec-range', 'sec-ref', 'sec-int', 'sec-tex'].forEach((id) => {
    const el = $(id);
    if (el) persistDetails(id, el);
  });

  // example toggle (初期は非表示)
  $('toggleExample').addEventListener('click', () => {
    const box = $('exampleBox');
    box.style.display = box.style.display === 'none' || box.style.display === '' ? 'block' : 'none';
  });

  // UI scale & plot height (保存/復元)
  const savedScale = settings.getItem('uiScale');
  if ([...$('uiScale').options].some((o) => o.value === savedScale)) {
    $('uiScale').value = savedScale;
    document.documentElement.style.setProperty('--ui-scale', savedScale);
  }
  $('uiScale').addEventListener('change', () => {
    const s = $('uiScale').value;
    document.documentElement.style.setProperty('--ui-scale', s);
    settings.setItem('uiScale', s);
  });
  const savedH = settings.getItem('plotH');
  if ([...$('plotH').options].some((o) => o.value === savedH)) {
    $('plotH').value = savedH;
    document.documentElement.style.setProperty('--plot-h', savedH + 'px');
  }
  $('plotH').addEventListener('change', () => {
    const h = Number($('plotH').value) || 360;
    document.documentElement.style.setProperty('--plot-h', h + 'px');
    settings.setItem('plotH', String(h));
  });

  // xtick mode persist
  const savedTick = settings.getItem('xtickMode');
  if (savedTick) {
    $('xtickMode').value = savedTick;
  }
  $('xtickMode').addEventListener('change', () => {
    settings.setItem('xtickMode', $('xtickMode').value);
    scheduleRedraw();
  });

  // π quick buttons (0 含む)
  const addPiQuickRow = (container) => {
    const buttons = [
      { label: '0', val: '0' },
      { label: 'π/6', val: 'pi/6' },
      { label: 'π/4', val: 'pi/4' },
      { label: 'π/3', val: 'pi/3' },
      { label: 'π/2', val: 'pi/2' },
      { label: 'π', val: 'pi' },
      { label: '2π', val: '2*pi' },
    ];
    container.innerHTML = '';
    buttons.forEach((b) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = b.label;
      btn.title = b.val;
      btn.addEventListener('click', () => {
        const forId = container.getAttribute('data-for');
        const el = $(forId);
        if (el.disabled) return;
        el.value = $('piStep').checked ? b.label : b.val;
        triggerInput(el);
      });
      container.appendChild(btn);
    });
  };
  document.querySelectorAll('.pi-quick').forEach(addPiQuickRow);

  function triggerInput(el) {
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function setError(msg) {
    const box = $('errorBox'),
      t = $('errText');
    if (!msg) {
      box.style.display = 'none';
      t.textContent = '';
      return;
    }
    box.style.display = 'block';
    t.textContent = msg;
  }

  // ====== State ======
  const state = {
    mode: 'plain',
    exprText: '',
    xmin: -Math.PI,
    xmax: Math.PI,
    x0: 1,
    quad: 'simpson',
    shade: true,
    showTangent: true,
    markZeros: true,
    markExtrema: true,
    markInflect: true,
    showF: true,
    showF1: true,
    showF2: true,
    snapEnable: true,
    fitToTangent: false,
    candidates: [],
    plotted: false,
    plotBound: false,
    xtickMode: 'auto',
  };

  // ====== Parse helpers ======
  function latexToPlain(src) {
    let s = src.trim();
    s = s.replaceAll('\\,', '');
    s = s.replaceAll('\\left', '').replaceAll('\\right', '');
    s = s.replace(/\\pi/g, 'pi');
    s = s.replace(/\\sin\s*\(?\s*x\s*\)?/g, 'sin(x)');
    s = s.replace(/\\cos\s*\(?\s*x\s*\)?/g, 'cos(x)');
    s = s.replace(/\\tan\s*\(?\s*x\s*\)?/g, 'tan(x)');
    s = s.replace(/\\ln\s*\(?\s*x\s*\)?/g, 'ln(x)');
    s = s.replace(/\\exp\s*\(?\s*x\s*\)?/g, 'exp(x)');
    s = s.replace(/\\sqrt\{([^}]+)\}/g, 'sqrt($1)');
    s = s.replace(/e\^\{([^}]+)\}/g, 'exp($1)');
    s = s.replace(/([a-zA-Z0-9\)\]])\^\{([^}]+)\}/g, '($1)^($2)');
    s = s.replace(/([a-zA-Z0-9\)\]])\^([0-9]+)/g, '($1)^($2)');
    s = s.replace(/(\d)(x)/g, '$1*$2');
    s = s.replace(/(\))\s*(x)/g, '$1*$2');
    return s;
  }
  // 授業の初期例は解析式を直接評価する。曲線・接線・積分・候補検出は任意の式と同じ経路を使う。
  const example = {
    expression: 'sin(x)+x^2',
    f: (x) => Math.sin(x) + x ** 2,
    d1: (x) => Math.cos(x) + 2 * x,
    d2: (x) => 2 - Math.sin(x),
    formulas: [
      '\\sin\\left( x\\right)+{ x}^{2}',
      '\\cos\\left( x\\right)+2\\cdot x',
      '2-\\sin\\left( x\\right)',
    ],
    stable: true,
  };

  // 同時に複数欄を編集しても、任意式用の解析ライブラリを一度だけ取得する。
  let mathPending = null;
  let mathRequested = false;
  function loadMath() {
    if (window.math) return Promise.resolve();
    if (mathPending) return mathPending;
    mathRequested = true;
    mathPending = new Promise((resolve, reject) => {
      const el = document.createElement('script');
      const failed = () => {
        el.remove();
        mathPending = null;
        reject(new Error('式の計算に必要なファイルを読み込めません。「再描画」で再試行できます。'));
      };
      el.src = '../../assets/vendor/mathjs-12.4.1.js';
      el.onload = () => (window.math ? resolve() : failed());
      el.onerror = failed;
      document.head.append(el);
    });
    return mathPending;
  }

  // 入力欄では π の係数を分数のまま加減する。数値の出発点（1 など）も保つ。
  function parsePiInput(text) {
    const s = text.trim().replaceAll('−', '-');
    const match = /^(?:([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?=[+-]))?([+-]?)(?:(\d+)\*?)?(?:pi|π)(?:\/(\d+))?$/i.exec(s);
    if (!match) return null;
    const base = Number(match[1] ?? 0);
    const p = (match[2] === '-' ? -1 : 1) * Number(match[3] ?? 1);
    const q = Number(match[4] ?? 1);
    if (!Number.isFinite(base) || !Number.isSafeInteger(p) || !Number.isSafeInteger(q) || !q) return null;
    return { base, p, q };
  }

  function piText({ base = 0, p, q }) {
    if (!p) return String(base);
    const divisor = gcd(p, q);
    const n = Math.abs(p) / divisor;
    const d = q / divisor;
    const sign = p < 0 ? '-' : base ? '+' : '';
    return (base ? String(base) : '') + sign + (n === 1 ? '' : n) + 'π' + (d === 1 ? '' : '/' + d);
  }

  function exactPi(x) {
    // スナップ用の近似値で、手入力した値を丸めない。
    if (!Number.isFinite(x) || Math.abs(x) > 1e8) return null;
    return nearestPiRational(x, 4 * Number.EPSILON * Math.abs(x / Math.PI));
  }

  function stepPi(text, value, direction) {
    const { base = 0, p, q } = parsePiInput(text) ?? exactPi(value) ?? { base: value, p: 0, q: 1 };
    const common = gcd(q, 12);
    const denominator = q * (12 / common);
    const numerator = p * (12 / common) + direction * (q / common);
    if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) {
      return String(value + direction * Math.PI / 12);
    }
    return piText({ base, p: numerator, q: denominator });
  }

  function literal(text) {
    const s = text.trim().replaceAll('−', '-');
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) return Number(s);
    const parts = parsePiInput(s);
    return parts ? parts.base + (parts.p * Math.PI) / parts.q : NaN;
  }
  function evalExprToNumber(text) {
    const n = literal(text);
    if (Number.isFinite(n)) return n;
    try {
      const value = math.evaluate(text.replaceAll('π', 'pi').replaceAll('−', '-'), { pi: Math.PI, e: Math.E });
      if (Number.isFinite(value)) return value;
    } catch (_) {}
    return NaN;
  }

  const expression = (id) => {
    const raw = $(id).value.trim();
    return modeRadios[1].checked ? latexToPlain(raw) : raw;
  };
  function needsMath() {
    return (
      expression('fnInput') !== example.expression ||
      ($('showG').checked && !!$('fn2Input').value.trim()) ||
      ['xmin', 'xmax', 'x0', 'intA', 'intB'].some((id) => !Number.isFinite(literal($(id).value)))
    );
  }
  function evaluator(node) {
    const code = node.compile();
    return (x) => {
      try {
        return code.evaluate({ x, pi: Math.PI, e: Math.E });
      } catch (_) {
        return NaN;
      }
    };
  }
  function derivative(node) {
    if (!node) return null;
    try {
      return math.derivative(node, 'x');
    } catch (_) {
      return null;
    }
  }
  function derivativeTex(node) {
    if (!node) return '\\text{（記号微分なし）}';
    try {
      const tex = math.rationalize(math.simplify(node), 'x').toTex({ parenthesis: 'auto', implicit: 'hide' });
      return texNormalizeCoeffOrder(texRationalizeDecimals(tex));
    } catch (_) {
      return toTex(node);
    }
  }
  const reusable = (expr) => !/\b(?:random\w*|pickRandom|now)\b|[=;]/i.test(expr);
  let primary = example,
    secondary = null;
  function compileAll() {
    const expr = expression('fnInput');
    try {
      if (!expr) throw new Error('式を入力してください。');
      if (expr === example.expression) primary = example;
      else if (primary.expression !== expr) {
        const node = math.parse(expr);
        const one = derivative(node),
          two = derivative(one);
        primary = {
          expression: expr,
          stable: reusable(expr),
          f: evaluator(node),
          d1: one && evaluator(one),
          d2: two && evaluator(two),
          formulas: [toTex(node), derivativeTex(one), derivativeTex(two)],
        };
      }
      state.exprText = expr;
      setError(null);
      return true;
    } catch (e) {
      setError('関数の解析に失敗しました。' + e.message);
      return false;
    }
  }
  function secondValues(xs) {
    const expr = expression('fn2Input');
    if (!expr) return null;
    try {
      if (!secondary || secondary.expression !== expr) {
        secondary = { expression: expr, f: evaluator(math.parse(expr)) };
      }
      if (secondary.grid !== xs || !reusable(expr)) {
        secondary.grid = xs;
        secondary.values = xs.map((x) => {
          const y = secondary.f(x);
          return Number.isFinite(y) ? y : NaN;
        });
      }
      return secondary.values;
    } catch (e) {
      setError('g(x) の式を確認してください。' + e.message);
      return null;
    }
  }
  // 直前の関数・範囲のみ保持。接点や表示項目だけの変更では900点を再評価しない。
  let sampled, areaCache;
  function samples(fn, lo, hi) {
    if (fn.stable && sampled?.fn === fn && sampled.lo === lo && sampled.hi === hi) return sampled;
    const n = 900,
      dx = (hi - lo) / (n - 1);
    const xs = Array.from({ length: n }, (_, i) => lo + i * dx);
    const raw = xs.map(fn.f);
    const ys = raw.map((y) => (Number.isFinite(y) && Math.abs(y) < 1e10 ? y : NaN));
    const candidates = detectCandidates(fn.f, fn.d1, fn.d2, xs, lo, hi, raw);
    sampled = { fn, lo, hi, xs, ys, candidates };
    return sampled;
  }
  function areas(fn, a, b, method) {
    if (
      fn.stable &&
      areaCache?.fn === fn &&
      areaCache.a === a &&
      areaCache.b === b &&
      areaCache.method === method
    )
      return areaCache;
    const n = 600,
      h = (b - a) / n;
    let sum = 0,
      absSum = 0;
    const trap = method === 'trapezoid';
    for (let i = 0; i <= n; i++) {
      const y = fn.f(i === n ? b : a + i * h);
      const w = i === 0 || i === n ? 1 : trap ? 2 : i % 2 ? 4 : 2;
      sum += w * y;
      absSum += w * Math.abs(y);
    }
    const scale = h / (trap ? 2 : 3);
    areaCache = { fn, a, b, method, value: scale * sum, absolute: scale * absSum };
    return areaCache;
  }
  function updateFormulas() {
    const ids = ['texFx', 'texFdx', 'texFd2x'];
    const visible = [state.showF, state.showF1, state.showF2];
    const names = ['f(x)', "f'(x)", "f''(x)"];
    ids.forEach((id, i) => {
      const box = $(id);
      const tex = visible[i] ? '\\displaystyle ' + names[i] + ' = ' + primary.formulas[i] : '';
      if (box.dataset.formula === tex) return;
      box.dataset.formula = tex;
      if (tex) renderTex(box, tex);
      else box.replaceChildren();
    });
  }

  const numDiff = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);

  // ====== 近似と整形 ======
  function nearestPiRational(x, tol = 1e-8) {
    const r = x / Math.PI;
    let best = null;
    for (let q = 1; q <= 12; q++) {
      const p = Math.round(r * q);
      const err = Math.abs(r - p / q);
      if (best === null || err < best.err) {
        best = { p, q, err };
      }
    }
    if (!best || best.err > tol) return null;
    return best;
  }
  function piApproxText(x) {
    const best = nearestPiRational(x, 1e-3);
    if (!best) return '';
    const { p, q } = best;
    if (p === 0) return ' (≈0)';
    const sgn = p < 0 ? '-' : '';
    const ap = Math.abs(p);
    if (q === 1) return ` (≈${sgn}${ap === 1 ? 'π' : `${ap}π`})`;
    return ` (≈${sgn}${ap === 1 ? 'π' : `${ap}π`}/${q})`;
  }
  function rationalApprox(x, tol = 1e-4) {
    let best = null;
    for (let q = 1; q <= 12; q++) {
      const p = Math.round(x * q);
      const err = Math.abs(x - p / q);
      if (best === null || err < best?.err) {
        best = { p, q, err };
      }
    }
    if (!best || best.err > tol) return null;
    return best;
  }
  function fmt(v) {
    if (!Number.isFinite(v)) return '-';
    const a = Math.abs(v);
    if (a < 1e-8) return '0';
    if (a >= 1e6 || (a > 0 && a < 1e-4)) return v.toExponential(3);
    return Math.round(v * 1e3) / 1e3;
  }

  // 表示モードに合わせたx表示
  function fmtXByMode(x) {
    let mode = $('xtickMode').value;
    if (mode === 'auto') {
      mode = /\b(sin|cos|tan)\s*\(/i.test(state.exprText) ? 'pi' : 'num';
    }
    if (mode === 'pi') {
      const pr = nearestPiRational(x, 1e-3);
      if (pr) {
        const { p, q } = pr;
        if (p === 0) return '0';
        const sgn = p < 0 ? '-' : '';
        const ap = Math.abs(p);
        if (q === 1) return `${sgn}${ap === 1 ? 'π' : `${ap}π`}`;
        return `${sgn}${ap === 1 ? 'π' : `${ap}π`}/${q}`;
      }
      const r = rationalApprox(x / Math.PI, 1e-3);
      if (r) {
        const { p, q } = r;
        if (p === 0) return '0';
        const sgn = p < 0 ? '-' : '';
        const ap = Math.abs(p);
        if (q === 1) return `${sgn}${ap === 1 ? 'π' : `${ap}π`}`;
        return `${sgn}${ap === 1 ? 'π' : `${ap}π`}/${q}`;
      }
      return String(fmt(x));
    } else if (mode === 'frac') {
      const r = rationalApprox(x, 1e-4);
      if (r) {
        const { p, q } = r;
        if (p === 0) return '0';
        const sgn = p < 0 ? '-' : '';
        const ap = Math.abs(p);
        if (q === 1) return `${sgn}${ap}`;
        return `${sgn}${ap}/${q}`;
      }
      return String(fmt(x));
    }
    // num
    return String(fmt(x));
  }

  // ====== Integral ======
  function integrate(f, a, b, method = 'simpson', n = 600) {
    if (!isFinite(a) || !isFinite(b) || a === b) return 0;
    if (n % 2 === 1) n++;
    const h = (b - a) / n;
    if (method === 'trapezoid') {
      let sum = 0,
        prev = f(a);
      for (let i = 1; i <= n; i++) {
        const x = a + i * h;
        const cur = f(x);
        sum += 0.5 * (prev + cur) * h;
        prev = cur;
      }
      return sum;
    } else {
      let s1 = 0,
        s2 = 0;
      for (let i = 1; i < n; i += 2) s1 += f(a + i * h);
      for (let i = 2; i < n; i += 2) s2 += f(a + i * h);
      return (h / 3) * (f(a) + f(b) + 4 * s1 + 2 * s2);
    }
  }

  // ====== 候補検出（零点・極値・変曲） ======
  function bracketZeros(f, xs, raw) {
    const segs = [];
    let prevX = xs[0],
      prevY = raw ? raw[0] : f(prevX);
    for (let i = 1; i < xs.length; i++) {
      const x = xs[i],
        y = raw ? raw[i] : f(x);
      if (Number.isFinite(prevY) && Number.isFinite(y)) {
        if (prevY === 0 && y !== 0) segs.push([prevX, prevX]);
        else if (prevY * y < 0) segs.push([prevX, x]);
      }
      prevX = x;
      prevY = y;
    }
    return segs;
  }
  function bisectRoot(f, a, b, iter = 60) {
    let fa = f(a),
      fb = f(b);
    if (!isFinite(fa) || !isFinite(fb)) return NaN;
    if (fa === 0) return a;
    if (fb === 0) return b;
    if (fa * fb > 0) return NaN;
    let lo = a,
      hi = b;
    for (let k = 0; k < iter; k++) {
      const m = 0.5 * (lo + hi);
      const fm = f(m);
      if (!isFinite(fm)) break;
      if (Math.abs(fm) < 1e-12) {
        lo = hi = m;
        break;
      }
      if (fa * fm < 0) {
        hi = m;
        fb = fm;
      } else {
        lo = m;
        fa = fm;
      }
    }
    return 0.5 * (lo + hi);
  }

  function classifyExtremum(f, d2f, r, xmin, xmax) {
    const eps2 = 1e-6; // f''(r)
    const width = Math.max(1e-6, xmax - xmin);
    const delta = 1e-3 * width;
    let s = NaN;
    try {
      s = d2f ? d2f(r) : NaN;
    } catch (_) {
      s = NaN;
    }
    if (Number.isFinite(s) && Math.abs(s) >= eps2) {
      return s < 0 ? '極大' : '極小';
    }
    const fm = f(r),
      fl = f(r - delta),
      fr = f(r + delta);
    if ([fm, fl, fr].every(Number.isFinite)) {
      if (fm < fl && fm < fr) return '極小';
      if (fm > fl && fm > fr) return '極大';
      return '水平変曲';
    }
    return '極値';
  }

  function detectCandidates(f, d1f, d2f, xs, xmin, xmax, raw) {
    const cands = [];
    try {
      const zSegs = bracketZeros(f, xs, raw);
      zSegs.forEach(([a, b]) => {
        const r = bisectRoot(f, a, b);
        if (Number.isFinite(r)) cands.push({ x: r, kind: 'zero', label: '0点' });
      });
    } catch (e) {
      log('zero detect error', e);
    }

    try {
      if (d1f) {
        const s1 = bracketZeros(d1f, xs);
        s1.forEach(([a, b]) => {
          const r = bisectRoot(d1f, a, b);
          if (!Number.isFinite(r)) return;
          const f1 = Math.abs(d1f(r));
          if (!(f1 <= 1e-7)) return;
          const label = classifyExtremum(f, d2f, r, xmin, xmax);
          cands.push({ x: r, kind: label === '水平変曲' ? 'infl' : 'ext', label });
        });
      } else {
        const dfAt = (x) => numDiff(f, x);
        let prev = dfAt(xs[0]);
        for (let i = 1; i < xs.length; i++) {
          const cur = dfAt(xs[i]);
          if (!isFinite(prev) || !isFinite(cur)) {
            prev = cur;
            continue;
          }
          if (prev === 0) {
            cands.push({ x: xs[i - 1], kind: 'ext', label: '極値' });
          } else if (prev * cur < 0) {
            const r = 0.5 * (xs[i - 1] + xs[i]);
            const label = classifyExtremum(f, null, r, xmin, xmax);
            cands.push({ x: r, kind: label === '水平変曲' ? 'infl' : 'ext', label });
          }
          prev = cur;
        }
      }
    } catch (e) {
      log('ext detect error', e);
    }

    try {
      if (d2f) {
        const s2 = bracketZeros(d2f, xs);
        s2.forEach(([a, b]) => {
          const r = bisectRoot(d2f, a, b);
          if (Number.isFinite(r)) cands.push({ x: r, kind: 'infl', label: '変曲' });
        });
      } else {
        const d2At = (x) => {
          const h = 1e-3;
          return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
        };
        let prev = d2At(xs[1]);
        for (let i = 2; i < xs.length; i++) {
          const cur = d2At(xs[i]);
          if (!isFinite(prev) || !isFinite(cur)) {
            prev = cur;
            continue;
          }
          if (prev * cur < 0) {
            const r = xs[i - 1];
            cands.push({ x: r, kind: 'infl', label: '変曲' });
          }
          prev = cur;
        }
      }
    } catch (e) {
      log('infl detect error', e);
    }

    cands.sort((a, b) => a.x - b.x);
    const out = [];
    for (const c of cands) {
      if (out.length === 0 || Math.abs(c.x - out[out.length - 1].x) > 1e-3) out.push(c);
    }
    return out;
  }

  // ====== x軸: πベースtick と p/q ベースtick ======
  function trigInExpr() {
    const s = state.exprText.toLowerCase();
    return /\b(sin|cos|tan)\s*\(/.test(s);
  }
  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a;
  }
  // 数直線の範囲が大きくても横幅に見合う本数だけを生成する。
  function axisTicks(lo, hi, width, pi) {
    const unit = pi ? Math.PI : 1;
    const divisions = pi ? [1, 2, 3, 4, 6, 8, 12] : [1, 2, 3, 4, 5, 6, 8, 10, 12];
    const limit = Math.max(2, Math.min(64, Math.floor((width - 48) / 70)));
    const span = (hi - lo) / unit;
    const q = divisions.filter((d) => span * d <= limit).pop() || 1;
    const stride = Math.max(1, Math.ceil((span * q) / limit));
    const step = (unit * stride) / q;
    const first = Math.ceil(lo / step - 1e-10),
      last = Math.floor(hi / step + 1e-10);
    const vals = [],
      texts = [];
    for (let k = first; k <= last; k++) {
      const p = k * stride,
        divisor = gcd(p, q);
      const num = Math.abs(p) / divisor,
        den = q / divisor;
      const sign = p < 0 ? '-' : '',
        symbol = pi ? 'π' : '';
      const label = (num === 1 && pi ? '' : String(num)) + symbol + (den === 1 ? '' : '/' + den);
      vals.push(k * step);
      texts.push(p === 0 ? '0' : sign + label);
    }
    return vals.length > 1 ? { vals, texts } : { vals: [lo, hi], texts: [String(fmt(lo)), String(fmt(hi))] };
  }

  // ====== 表示 ======
  function toTex(node) {
    try {
      return node.toTex({ parenthesis: 'auto', implicit: 'hide' });
    } catch (_) {
      return '\\text{（表示不可）}';
    }
  }
  function renderTex(el, tex) {
    if (!el) return;
    try {
      katex.render(tex, el, { throwOnError: false });
    } catch (_) {
      if (el) el.textContent = tex;
    }
  }
  function currentNumeric(id) {
    const el = $(id);
    const v = evalExprToNumber(el.value);
    el.classList.toggle('bad', !Number.isFinite(v));
    return v;
  }

  // 小数を分数に置換（q<=12, tol<=1e-9）
  function decimalToFracTeX(numStr) {
    const v = Number(numStr);
    if (!Number.isFinite(v)) return numStr;
    const r = rationalApprox(v, 1e-9);
    if (!r) return numStr;
    let { p, q } = r;
    if (p === 0) return '0';
    const sgn = p < 0 ? '-' : '';
    p = Math.abs(p);
    if (q === 1) return sgn + p;
    return sgn + '\\frac{' + p + '}{' + q + '}';
  }
  function texRationalizeDecimals(tex) {
    // すでに \frac{..}{..} の中の数字は残す想定のゆるい置換（基本的に小数だけ対象）
    return tex.replace(/-?\d+\.\d+(?:e[+\-]?\d+)?/gi, (m) => decimalToFracTeX(m));
  }
  function texNormalizeCoeffOrder(s) {
    // x^{n} の後ろに "a/b" または \frac{a}{b} が付いたら前へ
    s = s.replace(/(x(?:\^\{[^}]+\})?)\s*(\d+)\s*\/\s*(\d+)/g, '\\frac{$2}{$3} $1');
    s = s.replace(/(x(?:\^\{[^}]+\})?)\s*\\frac\{(\d+)\}\{(\d+)\}/g, '\\frac{$2}{$3} $1');
    // \cdot を挟む場合
    s = s.replace(/(x(?:\^\{[^}]+\})?)\s*\\cdot\s*(\d+)\s*\/\s*(\d+)/g, '\\frac{$2}{$3} \\cdot $1');
    s = s.replace(/(x(?:\^\{[^}]+\})?)\s*\\cdot\s*\\frac\{(\d+)\}\{(\d+)\}/g, '\\frac{$2}{$3} \\cdot $1');
    // 一般の変数（べき/下付き含む）にも適用（簡易）
    s = s.replace(/([a-zA-Z](?:_\{[^}]+\})?(?:\^\{[^}]+\})?)\s*(\d+)\s*\/\s*(\d+)/g, '\\frac{$2}{$3} $1');
    s = s.replace(
      /([a-zA-Z](?:_\{[^}]+\})?(?:\^\{[^}]+\})?)\s*\\frac\{(\d+)\}\{(\d+)\}/g,
      '\\frac{$2}{$3} $1',
    );
    return s;
  }

  // ====== Redraw ======
  function tickOptions(width) {
    const mode = state.xtickMode === 'auto' ? (trigInExpr() ? 'pi' : 'num') : state.xtickMode;
    if (mode !== 'pi' && mode !== 'frac') return { tickmode: 'auto' };
    const ticks = axisTicks(state.xmin, state.xmax, width, mode === 'pi');
    return { tickmode: 'array', tickvals: ticks.vals, ticktext: ticks.texts };
  }
  function legendOptions(width) {
    const narrow = width < 540;
    return {
      font: { color: '#e0e8f2', size: narrow ? 11 : 13 },
      orientation: narrow ? 'h' : 'v',
      x: narrow ? 0 : 1.08,
      y: narrow ? -0.17 : 1,
      xanchor: 'left',
      yanchor: 'top',
    };
  }
  // Plotly の自動リサイズは高さ指定後やパネルの開閉を拾えない。
  // 描画枠だけを追跡し、表示倍率を掛ける前の寸法でレイアウトを更新する。
  function observePlot(gd) {
    let frame = 0;
    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const width = gd.clientWidth,
          height = gd.clientHeight;
        if (!width || !height || (width === gd.layout.width && height === gd.layout.height)) return;
        const changes = { width, height, legend: legendOptions(width) };
        for (const [key, value] of Object.entries(tickOptions(width))) changes['xaxis.' + key] = value;
        Plotly.relayout(gd, changes).catch((e) => setError(e.message));
      });
    };
    if (window.ResizeObserver) new ResizeObserver(fit).observe(gd);
    else {
      window.addEventListener('resize', fit);
      for (const id of ['plotH', 'uiScale', 'fitToggle'])
        $(id).addEventListener(id === 'fitToggle' ? 'click' : 'change', fit);
    }
  }
  // 文字入力中だけ短く待つ。ボタンとグラフ上の選択は次のフレームへまとめる。
  let revision = 0,
    timer = 0,
    frameId = 0;
  async function paint(version) {
    try {
      if (!window.math && needsMath()) {
        $('plot').setAttribute('aria-busy', 'true');
        $('calcStatus').textContent = '式の計算を準備中…';
        await loadMath();
      }
      if (version !== revision) return;
      redraw();
    } catch (error) {
      if (version === revision) setError('描画できませんでした。' + error.message);
      log('redraw error', error);
    } finally {
      if (version === revision) {
        $('plot').removeAttribute('aria-busy');
        $('calcStatus').textContent = '';
      }
    }
  }
  function scheduleRedraw(event) {
    const version = ++revision;
    clearTimeout(timer);
    cancelAnimationFrame(frameId);
    const submit = () => {
      frameId = requestAnimationFrame(() => paint(version));
    };
    const numericPoint = event?.target?.id === 'x0' && Number.isFinite(literal(event.target.value));
    if (event?.type === 'input' && event.isTrusted && event.target.type === 'text' && !numericPoint) {
      if (needsMath()) prepareMath();
      // 貼り付け・式全体の一括入力は次のフレームへ。手入力と変換中は続きの入力を待つ。
      const formula = event.target.id === 'fnInput' || event.target.id === 'fn2Input';
      const pasted =
        event.inputType === 'insertFromPaste' ||
        (event.inputType === 'insertText' && event.data?.length > 1 && event.data === event.target.value);
      if (!formula || !pasted || event.isComposing) {
        timer = setTimeout(submit, 75);
        return;
      }
    }
    submit();
  }
  // 先読みの失敗は初期式に影響させない。再取得とエラー表示は式が必要な操作に任せる。
  function prepareMath() {
    if (!mathRequested) loadMath().catch(() => {});
  }
  const mathInputs = ['fnInput', 'fn2Input', 'targetArea', 'areaMaxSpan'];
  for (const id of mathInputs) $(id).addEventListener('focus', prepareMath);
  function prepareMathAfterPlot() {
    const whenIdle = () => {
      if (mathRequested) return;
      if (window.requestIdleCallback) window.requestIdleCallback(prepareMath, { timeout: 350 });
      else setTimeout(prepareMath, 0);
    };
    // newPlot の完了直後はまだ描画前。フレームをまたいで初期曲線の表示を優先する。
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (mathRequested) return;
        for (const id of mathInputs) $(id).addEventListener('pointerenter', prepareMath, { once: true });
        // ページ内のフォントなどと競合したり、load イベントを遅らせたりしない。
        if (document.readyState === 'complete') whenIdle();
        else window.addEventListener('load', whenIdle, { once: true });
      });
    });
  }

  function redraw() {
    time('redraw', () => {
      // mode & compile
      state.mode = modeRadios.find((r) => r.checked).value;
      if (!compileAll()) return;

      // inputs
      const xmin = currentNumeric('xmin');
      const xmax = currentNumeric('xmax');
      let x0_in = currentNumeric('x0');
      if (Math.abs(x0_in) < 1e-8) x0_in = 0; // 参照点 実質0

      if (
        !(
          xmax > xmin &&
          Number.isFinite(xmax - xmin) &&
          Math.max(Math.abs(xmin), Math.abs(xmax)) < Number.MAX_SAFE_INTEGER / 12
        )
      ) {
        setError('x 範囲の入力を確認してください');
        return;
      }

      state.xmin = xmin;
      state.xmax = xmax;
      state.xtickMode = $('xtickMode').value;
      // 表示中の端点をそのまま使う。ロック時も数式の表記を維持する。
      const locked = $('lockIntRange').checked;
      if (locked) {
        $('intA').value = $('xmin').value;
        $('intB').value = $('xmax').value;
      }
      const a = locked ? xmin : currentNumeric('intA');
      const b = locked ? xmax : currentNumeric('intB');

      state.x0 = Number.isFinite(x0_in) ? x0_in : (xmin + xmax) / 2;
      state.quad = $('quadRule').value;
      state.shade = $('shadeArea').checked;
      state.showTangent = $('showTangent').checked;
      state.snapEnable = $('snapEnable').checked;
      state.fitToTangent = document.getElementById('fitToTangent')
        ? document.getElementById('fitToTangent').checked
        : false;
      state.markZeros = $('markZeros').checked;
      state.markExtrema = $('markExtrema').checked;
      state.markInflect = $('markInflect').checked;
      state.showF = $checked('showF', true);
      state.showF1 = $checked('showF1', true);
      state.showF2 = $checked('showF2', true);
      state.showG = $checked('showG', false);

      const { f, d1, d2 } = primary;
      // x0 を π有理倍に正規化（評価用）
      let x0_eff = state.x0;
      const rat = nearestPiRational(state.x0, 1e-8);
      if (rat) {
        x0_eff = (rat.p * Math.PI) / rat.q;
      }

      const { xs, ys, candidates: cands } = samples(primary, xmin, xmax);
      // values at x0 (ゼロ丸め)
      const fx0 = f(x0_eff);
      const slope = d1?.(x0_eff);
      const fpx0 = Number.isFinite(slope) ? slope : numDiff(f, state.x0);
      $('x0Echo').textContent = fmt(state.x0);
      $('x0PiEcho').textContent = piApproxText(state.x0);
      $('fx0').textContent = fmt(fx0);
      $('fdx0').textContent = fmt(fpx0);

      // traces
      const data = [];
      // area shading（塗りつぶしはセクション開時のみ）
      const intOpen = $('sec-int').open;
      // 区間の向きは定積分の符号だけに反映する。面積と塗りつぶしは左右共通。
      const A = Math.min(a, b), B = Math.max(a, b);
      let intVal = NaN, intAbs = NaN;
      let intNote = state.quad === 'simpson' ? 'Simpson' : '台形則';
      if (!Number.isFinite(A) || !Number.isFinite(B)) {
        intNote = 'a・b を確認';
      } else if (a === b) {
        intVal = intAbs = 0;
        intNote = 'a = b';
      } else {
        const result = areas(primary, A, B, state.quad);
        intVal = a < b ? result.value : -result.value;
        intAbs = result.absolute;
        if (intOpen && state.shade) {
          if (!result.shading) {
            const n = 360;
            const ax = Array.from({ length: n + 1 }, (_, i) => (i === n ? B : A + ((B - A) * i) / n));
            const ay = ax.map(f);
            ax.push(B, A);
            ay.push(0, 0);
            result.shading = { x: ax, y: ay };
          }
          data.push({
            ...result.shading,
            fillcolor: 'rgba(91,188,248,.20)',
            type: 'scatter',
            mode: 'lines',
            fill: 'toself',
            line: { width: 0 },
            name: '積分区間',
          });
        }
      }
      const endpoint = (id, v) => {
        if (!Number.isFinite(v)) return '—';
        const parts = parsePiInput($(id).value) ?? exactPi(v);
        return parts ? piText(parts) : String(fmt(v));
      };
      $('intBounds').textContent = endpoint('intA', a) + ' → ' + endpoint('intB', b);
      $('intVal').textContent = Number.isFinite(intVal) ? fmt(intVal) : '—';
      $('intNote').textContent = intNote;
      $('intAbsVal').textContent = Number.isFinite(intAbs) ? fmt(intAbs) : '—';

      data.push({
        x: xs,
        y: ys,
        mode: 'lines',
        type: 'scatter',
        name: 'f(x)',
        line: { width: 2.4, color: '#64beff' },
      });
      if (state.showG) {
        const yg = secondValues(xs);
        if (yg)
          data.push({
            x: xs,
            y: yg,
            mode: 'lines',
            type: 'scatter',
            name: 'g(x)',
            line: { width: 2.2, color: '#f1a158' },
          });
      }

      const useY2 = state.showTangent && !state.fitToTangent;
      let yRangeOverride = null;
      if (state.showTangent) {
        const ty = xs.map((x) => fpx0 * (x - x0_eff) + fx0);
        if (!useY2) {
          const finite = ty.filter((v) => Number.isFinite(v));
          if (finite.length) {
            let tmin = Math.min.apply(null, finite);
            let tmax = Math.max.apply(null, finite);
            const span = tmax - tmin;
            const pad = 0.08 * (span || 1);
            yRangeOverride = [tmin - pad, tmax + pad];
          }
        }
        const tanTrace = {
          x: xs,
          y: ty,
          mode: 'lines',
          type: 'scatter',
          name: '接線',
          legendgroup: 'tangent',
          line: { width: 2, dash: 'dot', color: '#ffdc74' },
        };
        if (useY2) {
          tanTrace.yaxis = 'y2';
        }
        data.push(tanTrace);
      }

      // candidates & markers
      state.candidates = cands;

      const zeroXs = state.markZeros ? cands.filter((c) => c.kind === 'zero').map((c) => c.x) : [];
      const extC = state.markExtrema ? cands.filter((c) => c.kind === 'ext') : [];
      const infC = state.markInflect ? cands.filter((c) => c.kind === 'infl') : [];
      if (zeroXs.length)
        data.push({
          x: zeroXs,
          y: zeroXs.map((_) => 0),
          mode: 'markers',
          type: 'scatter',
          name: '0点',
          marker: { size: 8, symbol: 'x', color: '#53d4a7' },
        });
      if (extC.length)
        data.push({
          x: extC.map((c) => c.x),
          y: extC.map((c) => f(c.x)),
          mode: 'markers',
          type: 'scatter',
          name: '極値',
          marker: { size: 8, color: '#ff7886' },
        });
      if (infC.length)
        data.push({
          x: infC.map((c) => c.x),
          y: infC.map((c) => f(c.x)),
          mode: 'markers',
          type: 'scatter',
          name: '変曲',
          marker: { size: 8, symbol: 'circle-open', color: '#d3a3ff' },
        });

      if (
        state.showTangent &&
        Number.isFinite(fx0) &&
        Number.isFinite(fpx0) &&
        x0_eff >= xmin &&
        x0_eff <= xmax
      ) {
        data.push({
          x: [x0_eff],
          y: [fx0],
          name: '接点',
          type: 'scatter',
          mode: 'markers',
          showlegend: false,
          legendgroup: 'tangent',
          marker: { size: 10, color: '#ffdc74', line: { color: '#161a22', width: 1.5 } },
        });
      }

      // x軸 tick
      const width = $('plot').clientWidth,
        height = $('plot').clientHeight;
      const layout = {
        margin: { l: 34, r: 10, t: 6, b: 28 },
        paper_bgcolor: '#161a22',
        plot_bgcolor: '#161a22',
        xaxis: {
          range: [state.xmin, state.xmax],
          gridcolor: '#222838',
          zerolinecolor: '#394058',
          color: '#a0a7b4',
        },
        yaxis: { gridcolor: '#222838', zerolinecolor: '#394058', color: '#a0a7b4' },
        showlegend: true,
        legend: legendOptions(width),
        width,
        height,
      };
      Object.assign(layout.xaxis, tickOptions(width));

      if (useY2) {
        layout.yaxis2 = {
          overlaying: 'y',
          side: 'right',
          matches: 'y',
          showgrid: false,
          zeroline: false,
          color: '#a0a7b4',
        };
      } else if (yRangeOverride) {
        layout.yaxis.autorange = false;
        layout.yaxis.range = yRangeOverride;
      }
      if (!state.gd) {
        const gd = document.getElementById('plot');
        Plotly.newPlot(gd, data, layout, { responsive: false, displaylogo: false })
          .then((g) => {
            state.gd = g;
            state.plotted = true;
            bindPlotEvents(); // 初回だけ
            observePlot(g);
            prepareMathAfterPlot();
          })
          .catch((e) => {
            setError('グラフ初期化に失敗: ' + e.message);
          });
      } else {
        Plotly.react(state.gd, data, layout, { responsive: false, displaylogo: false });
      }

      updateFormulas();

      // 候補一覧（分数優先・選択モード反映）
      const enabledKinds = new Set(
        [
          state.markExtrema ? 'ext' : null,
          state.markInflect ? 'infl' : null,
          state.markZeros ? 'zero' : null,
        ].filter(Boolean),
      );
      const list = state.candidates
        .filter((c) => enabledKinds.has(c.kind))
        .map((c, i) => `${i + 1}. ${c.label}: x≈${fmtXByMode(c.x)}`)
        .join(' ／ ');
      $('candidatesList').textContent = list || '（検出OFF または検出なし）';
      for (const [kind, id] of [
        ['ext', 'extList'],
        ['infl', 'inflList'],
      ]) {
        const line =
          cands
            .filter((c) => c.kind === kind)
            .map((c) => 'x≈' + fmtXByMode(c.x) + ', f≈' + fmt(f(c.x)))
            .join(' ／ ') || 'なし';
        if ($(id).textContent !== line) $(id).textContent = line;
        $(id).classList.remove('muted');
      }
    });
  }

  // スナップ候補はポインタに近い整数とπ分数だけを求め、範囲幅に比例する列挙を避ける。
  function nearbyPoints(x) {
    return [1, ...[1, 2, 3, 4, 6, 8, 12].map((q) => Math.PI / q)]
      .map((step) => Math.round(x / step) * step)
      .filter((v) => v >= state.xmin && v <= state.xmax);
  }

  function bindPlotEvents() {
    if (state.plotBound) return;
    const plotEl = state.gd || $('plot');
    if (!plotEl || typeof plotEl.on !== 'function') return; // 初期化未完了なら何もしない
    state.plotBound = true;

    plotEl.on('plotly_hover', (ev) => {
      if (!state.snapEnable) return;
      const pt = ev.points?.[0];
      if (!pt) return;
      const snap = nearestSnap(pt.x);
      $('snapBadge').textContent = snap ? `snap: ${snap.label}` : '';
      $('snapHint').textContent = snap ? `${snap.label} 近傍にスナップ中（x≈${fmtXByMode(snap.x)}）` : '';
    });

    plotEl.on('plotly_click', (ev) => {
      const pt = ev.points?.[0];
      if (!pt) return;
      const snap = state.snapEnable ? nearestSnap(pt.x) : null;
      const xPick = snap ? snap.x : pt.x;
      const parts = $('piStep').checked && exactPi(xPick);
      $('x0').value = parts ? piText(parts) : String(xPick);
      triggerInput($('x0'));
    });
  }

  function nearestSnap(xHover) {
    const w = state.xmax - state.xmin;
    const pxPerX = ($('plot').getBoundingClientRect().width || 800) / w;
    const baseThresh = window.innerWidth < 640 ? 16 : 12;
    let best = null,
      bestKey = 1e12;
    function consider(arr, label, kpri) {
      for (const x of arr) {
        const dxPx = Math.abs(x - xHover) * pxPerX;
        if (dxPx > baseThresh) continue;
        const key = kpri * 1e6 + dxPx;
        if (key < bestKey) {
          best = { x, label };
          bestKey = key;
        }
      }
    }
    // S 最優先
    consider(nearbyPoints(xHover), '特別点', 0);
    // 極値・変曲・0点
    consider(
      state.candidates.filter((c) => c.kind === 'ext').map((c) => c.x),
      '極値',
      1,
    );
    consider(
      state.candidates.filter((c) => c.kind === 'infl').map((c) => c.x),
      '変曲',
      2,
    );
    consider(
      state.candidates.filter((c) => c.kind === 'zero').map((c) => c.x),
      '0点',
      3,
    );
    return best;
  }

  // ====== Area inverse solve ======
  for (const id of ['fnInput', 'intA', 'intB', 'targetArea', 'areaMaxSpan', 'areaDir', 'areaAbs']) {
    $(id).addEventListener('input', () => { $('areaSolveMsg').textContent = ''; });
  }
  $('solveArea').addEventListener('click', async () => {
    if (!window.math) {
      try {
        await loadMath();
      } catch (e) {
        $('areaSolveMsg').textContent = e.message;
        return;
      }
    }
    if ($('lockIntRange').checked) return;
    const A = evalExprToNumber($('targetArea').value);
    const a = currentNumeric('intA');
    if (!Number.isFinite(A) || !Number.isFinite(a)) {
      $('areaSolveMsg').textContent = '目標Aまたはaが不正です';
      return;
    }
    const dir = $('areaDir').value;
    const abs = $('areaAbs').checked;
    if (abs && A < 0) {
      $('areaSolveMsg').textContent = '面積には0以上の値を指定してください。';
      return;
    }
    const maxSpan = evalExprToNumber($('areaMaxSpan').value);
    if (!(Number.isFinite(maxSpan) && maxSpan > 0)) {
      $('areaSolveMsg').textContent = '上限 |b−a| を確認してください';
      return;
    }
    if (!compileAll()) return;
    const f = primary.f;
    function F(b) {
      if (abs) return integrate((x) => Math.abs(f(x)), Math.min(a, b), Math.max(a, b), 'simpson', 800);
      return integrate(f, a, b, 'simpson', 800);
    }
    // 左向きでも面積は非負。目標0なら端点は同じで、探索の上限も検査する。
    let span = 0, lo = a, hi = a, found = A === 0;
    for (let k = 0; !found && k < 200 && span < maxSpan; k++) {
      span = Math.min(maxSpan, span + 0.25 * Math.pow(1.15, k));
      const bv = a + (dir === 'right' ? span : -span);
      const Fb = F(bv);
      if (!Number.isFinite(Fb)) break;
      if ((A > 0 && Fb >= A) || (A < 0 && Fb <= A)) {
        lo = Math.min(a, bv);
        hi = Math.max(a, bv);
        found = true;
      }
    }
    if (!found) {
      $('areaSolveMsg').textContent =
        '所定の上限内で目標面積に到達しませんでした。単調でない可能性があります。';
      return;
    }
    function G(x) {
      return F(x) - A;
    }
    let L = lo, H = hi;
    let GL = G(L);
    const GH = G(H);
    if (!Number.isFinite(GL) || !Number.isFinite(GH) || GL * GH > 0) {
      $('areaSolveMsg').textContent = '収束のための区間が確保できません（関数形を確認）';
      return;
    }
    if (GL === 0) H = L;
    if (GH === 0) L = H;
    for (let i = 0; i < 60 && L < H; i++) {
      const M = 0.5 * (L + H);
      const GM = G(M);
      if (!Number.isFinite(GM)) {
        $('areaSolveMsg').textContent = 'この区間では積分値を求められません。';
        return;
      }
      if (Math.abs(GM) < 1e-8) {
        L = H = M;
        break;
      }
      if (GL * GM < 0) {
        H = M;
      } else {
        L = M;
        GL = GM;
      }
    }
    const bsol = 0.5 * (L + H);
    $('intB').value = String(bsol);
    triggerInput($('intB'));
    const answer = document.createElement('span');
    answer.className = 'ok';
    answer.textContent = 'b ≈ ' + fmt(bsol);
    $('areaSolveMsg').replaceChildren(answer, ' で' + (abs ? '面積' : '定積分') + ' ≈ ' + fmt(A) + '（Simpson近似）');
  });

  function syncIntegralLock() {
    const locked = $('lockIntRange').checked;
    for (const id of ['intA', 'intB']) {
      const field = $(id);
      field.disabled = locked;
      if (locked) field.classList.remove('bad');
      field.closest('.vblock').querySelectorAll('button').forEach((btn) => (btn.disabled = locked));
    }
    $('solveArea').disabled = locked;
    $('areaSolveMsg').textContent = '';
  }
  $('lockIntRange').addEventListener('change', syncIntegralLock);
  syncIntegralLock();

  // 操作欄の値を初期値に戻し、表示設定と記録済みの比較画像は保持する。
  function resetGraph() {
    document.querySelectorAll('.wrap input').forEach((el) => {
      if (el.type === 'radio' || el.type === 'checkbox') el.checked = el.defaultChecked;
      else if (el.type === 'text') el.value = el.defaultValue;
    });
    $('quadRule').selectedIndex = $('areaDir').selectedIndex = 0;
    $('latexHint').style.display = 'none';
    syncIntegralLock();
    $('snapHint').textContent = $('snapBadge').textContent = '';
    scheduleRedraw();
  }
  $('drawBtn').addEventListener('click', scheduleRedraw);
  $('resetBtn').addEventListener('click', resetGraph);
  const schedule = (id) => $(id).addEventListener('input', scheduleRedraw);
  ['fnInput', 'fn2Input', 'xmin', 'xmax', 'x0', 'intA', 'intB'].forEach(schedule);
  [
    'quadRule',
    'shadeArea',
    'showTangent',
    'fitToTangent',
    'markZeros',
    'markExtrema',
    'markInflect',
    'showF',
    'showF1',
    'showF2',
    'showG',
    'snapEnable',
    'lockIntRange',
  ].forEach((id) => $(id)?.addEventListener('change', scheduleRedraw));
  modeRadios.forEach((r) =>
    r.addEventListener('change', () => {
      $('latexHint').style.display = modeRadios[1].checked ? 'block' : 'none';
      scheduleRedraw();
    }),
  );
  $('sec-int').addEventListener('toggle', scheduleRedraw);
  document.addEventListener('keydown', (event) => {
    if (
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.isComposing ||
      event.target.closest('input,select,textarea,[contenteditable]')
    )
      return;
    if (event.key.toLowerCase() === 'f') toggleFit();
    if (event.key.toLowerCase() === 'z') resetGraph();
  });

  $('piStep').addEventListener('change', () => {
    if (!$('piStep').checked) return;
    for (const el of document.querySelectorAll('input.spin')) {
      const parts = parsePiInput(el.value);
      if (parts) el.value = piText(parts);
    }
    scheduleRedraw();
  });

  async function adjustSpin(id, dir) {
    const el = $(id);
    if (!window.math && !Number.isFinite(literal(el.value))) {
      try {
        await loadMath();
      } catch (e) {
        setError(e.message);
        return;
      }
    }
    const v = evalExprToNumber(el.value);
    if (!Number.isFinite(v) || el.disabled) return;
    el.value = $('piStep').checked ? stepPi(el.value, v, dir) : String(v + dir * 0.1);
    triggerInput(el);
  }
  document.querySelectorAll('[data-spin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-spin');
      const d = parseInt(btn.getAttribute('data-d'), 10);
      adjustSpin(id, d);
    });
  });
  ['xmin', 'xmax', 'x0', 'intA', 'intB'].forEach((id) => {
    const el = $(id);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        adjustSpin(id, e.key === 'ArrowUp' ? +1 : -1);
      }
    });
  });

  function toggleFit() {
    document.body.classList.toggle('folded');
  }
  $('fitToggle').addEventListener('click', toggleFit);

  // 初期描画
  paint(++revision);
})();
