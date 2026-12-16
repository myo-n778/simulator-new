// Electrostatics in vacuum, except for the specified dielectric.
// Distances and charge controls are in cm / nC. Equations and results use SI.
// The electroscope is a separate dimensionless induction model.
(function (root, factory) {
  "use strict";
  const model = factory();
  if (typeof module === "object" && module.exports) module.exports = model;
  else root.Electrostatics = model;
})(globalThis, () => {
  "use strict";
  const eps = 8.8541878128e-12, k = 1 / (4 * Math.PI * eps);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const defaults = {
    "coulomb-force": { a: 4, b: 4, r: 20 },
    "electric-field-lines": { a: 3, b: -3, x: 0, y: 12, test: 1, components: true, lines: true },
    "gauss-law": { shape: "point", density: 3, r: 20, length: 50, area: 20 },
    "electric-potential-work": { source: 4, test: 2, a: 15, b: 35, path: "line", position: 100 },
    "parallel-plate-capacitor": { area: 100, gap: 4, er: 1, supply: 6, connected: true, stored: 0 },
    "leaf-electroscope": { rod: 1, near: 0, ground: false, total: 0, show: true }
  };
  const initial = id => ({ ...defaults[id] });

  function coulomb(s) {
    const r = s.r / 100, qa = s.a * 1e-9, qb = s.b * 1e-9;
    const signed = k * qa * qb / (r * r);
    // Positive x points to the right. A is at the left of B.
    return { r, qa, qb, left: -signed, right: signed, force: Math.abs(signed) };
  }

  // Positions in metres. A source with q=0 is absent, even at its own location.
  function vector(q, x, y) {
    if (!q) return { x: 0, y: 0 };
    const r = Math.hypot(x, y);
    if (r < 1e-12) return null;
    const factor = k * q / (r * r * r);
    return { x: factor * x, y: factor * y };
  }
  function field(s) {
    const x = s.x / 100, y = s.y / 100;
    const A = vector(s.a * 1e-9, x + .2, y);
    const B = vector(s.b * 1e-9, x - .2, y);
    if (!A || !B) return { singular: true, A, B, x, y };
    const ex = A.x + B.x, ey = A.y + B.y;
    const E = Math.hypot(ex, ey), q = s.test * 1e-9;
    return { singular: false, A, B, x, y, ex, ey, E, fx: ex*q, fy: ey*q, F: E*Math.abs(q) };
  }

  // Follow the calculated field in either direction. Integration uses cm here;
  // the uniform conversion factor cancels in E/|E|. End before a singularity.
  function fieldLines(s) {
    const sources = [[-20, s.a], [20, s.b]].filter(([, q]) => q);
    const paths = [];
    function direction(x, y, sign) {
      let u = 0, v = 0;
      for (const [x0, q] of sources) {
        const r = Math.hypot(x - x0, y);
        if (r < 1.75) return null;
        u += q * (x - x0) / r**3;
        v += q * y / r**3;
      }
      const m = Math.hypot(u, v);
      return m < 1e-10 ? null : [sign * u / m, sign * v / m];
    }
    // Seed at the larger source in a dipole. For like signs seed both.
    // The number of curves in this plane is not a measure of electric flux.
    const seeds = s.a * s.b < 0 ? [Math.abs(s.a) >= Math.abs(s.b) ? sources[0] : sources[1]] : sources;
    for (const [x0, q] of seeds) {
      const count = Math.max(10, Math.round(18 * Math.sqrt(Math.abs(q) / 3)));
      const sign = Math.sign(q);
      for (let i = 0; i < count; i++) {
        const a = i * 2 * Math.PI / count;
        let x = x0 + 2.1 * Math.cos(a), y = 2.1 * Math.sin(a);
        const path = [[x, y]];
        for (let n = 0; n < 320; n++) {
          const h = .42, d = direction(x, y, sign);
          if (!d) break;
          const m = direction(x + h/2*d[0], y + h/2*d[1], sign);
          // A fixed step can cross a zero and turn around within one segment.
          // End the curve before that happens; a null has no arrow direction.
          if (!m || d[0]*m[0]+d[1]*m[1]<.8) break;
          const end = direction(x+h*m[0],y+h*m[1],sign);
          if(!end || end[0]*m[0]+end[1]*m[1]<.8) break;
          x += h*m[0]; y += h*m[1];
          path.push([x, y]);
          if (Math.abs(x) > 65 || Math.abs(y) > 45) break;
          if (n > 4 && Math.hypot(x - path.at(-3)[0], y - path.at(-3)[1]) < h) break;
        }
        if (path.length > 4) paths.push(sign > 0 ? path : path.reverse());
      }
    }
    return paths;
  }

  function gauss(s) {
    const r = s.r/100, length = s.length/100, area = s.area/100;
    const point = s.shape === "point", line = s.shape === "line";
    const density = s.density*1e-9; // Q, lambda or sigma
    const enclosed = density * (point ? 1 : line ? length : area);
    const effective = point ? 4*Math.PI*r*r : line ? 2*Math.PI*r*length : 2*area;
    const flux = enclosed / eps, normal = flux / effective;
    return { r, area, length, enclosed, effective, flux, normal, E: Math.abs(normal),
      sideFlux: line ? flux : 0, faceFlux: point || line ? 0 : flux/2,
      exponent: point ? 2 : line ? 1 : 0 };
  }

  // A=(a,0), B=(0,b). The second path turns through 90° at r=a,
  // then follows a radius. Parameter here is progress, not elapsed time.
  function route(s, t) {
    const a = s.a/100, b = s.b/100;
    if (s.path === "line") return [a*(1-t), b*t];
    const arc = a * Math.PI/2, length = arc + Math.abs(b-a);
    const d = t*length;
    if (t >= 1) return [0, b];
    if (d < arc) return [a * Math.cos(d/a), a * Math.sin(d/a)];
    return [0, a + Math.sign(b-a)*(d-arc)];
  }
  function potential(s) {
    const Q = s.source*1e-9, q = s.test*1e-9;
    const va = k*Q/(s.a/100), vb = k*Q/(s.b/100);
    const [x,y] = route(s, s.position/100);
    const vp = k*Q/Math.hypot(x,y);
    const ua = q*va, ub = q*vb, up = q*vp;
    const change = ub-ua, work = -change;
    return { x,y,va,vb,vp,ua,ub,up,change,work,external:change,
      partialWork:ua-up, force:vector(Q*q,x,y) };
  }

  function capacitor(s) {
    const S = s.area*1e-4, d = s.gap*1e-3;
    const C = eps * s.er * S / d;
    const Q = s.connected ? s.supply * C : s.stored;
    const V = s.connected ? s.supply : Q/C;
    const E = V/d, U = .5*Q*V;
    return { S,d,C,Q,V,E,U, sigma:Q/S, bound:eps*(s.er-1)*E };
  }

  // Ideal, two-region electrostatic induction. The nearby rod changes
  // distribution, not total charge. Only an earth connection changes total.
  // At earth potential the charge resides near the rod and the leaves close.
  const influence = s => s.rod * (s.near/100)**1.65;
  function scope(s) {
    const bias = influence(s), total = s.ground ? -bias : s.total;
    const leaves = .56*(total + bias), top = total - leaves;
    // Opening is illustrative, not a force balance or a charge scale.
    const angle = Math.min(53, 44 * Math.abs(leaves/.56)**.68);
    return { bias, total, top, leaves, each: leaves/2, angle };
  }

  // Apply physical switching before changing the remaining parameters.
  // 'discharge' disconnects the source AND shorts the plates momentarily.
  function update(id, state, changes) {
    const s = { ...state, ...changes };
    if (id === "parallel-plate-capacitor") {
      if (state.connected && !s.connected) s.stored = capacitor(state).Q;
      if (s.discharge) { s.connected = false; s.stored = 0; delete s.discharge; }
    }
    if (id === "leaf-electroscope") {
      s.total = s.ground ? -influence(s) : scope(state).total;
    }
    return s;
  }
  // Signed electron transfer for two paths. Positive: leaves -> cap and
  // earth -> cap. A negative result reverses the corresponding path.
  function transfers(previous, next) {
    const a = scope(previous), b = scope(next);
    return { up: b.leaves - a.leaves, inward: a.total - b.total };
  }
  const solvers = {
    "coulomb-force": coulomb, "electric-field-lines": field, "gauss-law": gauss,
    "electric-potential-work": potential, "parallel-plate-capacitor": capacitor,
    "leaf-electroscope": scope
  };
  return { eps,k,clamp,initial,update,coulomb,field,vector,fieldLines,gauss,route,
    potential,capacitor,scope,transfers,solve:(id,s) => solvers[id](s) };
});
