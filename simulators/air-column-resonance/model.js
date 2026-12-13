// Longitudinal displacement in metres. Only the open ends get an acoustic extension.
(function (root) {
  "use strict";
  const TAU = Math.PI * 2;

  function solve({ tube, mode, length, soundSpeed, radius, correction }) {
    const closed = tube === "closed-open";
    const ends = closed ? 1 : 2;
    const delta = correction ? 0.61 * radius : 0;
    const left = closed ? 0 : -delta;
    const right = length + delta;
    const effective = right - left;
    const harmonic = closed ? 2 * mode - 1 : mode;
    const units = closed ? 4 : 2;
    const wavelength = (units * effective) / harmonic;
    const frequency = soundSpeed / wavelength;
    const idealFrequency = (soundSpeed * harmonic) / (units * length);
    const k = TAU / wavelength;
    const nodes = [],
      antinodes = [];
    // Use integer quarter-waves. Avoid deciding at a rounded end position.
    const quarters = closed ? harmonic : 2 * harmonic;
    for (let i = 0; i <= quarters; i++) {
      const x = left + (effective * i) / quarters;
      const isNode = closed ? i % 2 === 0 : i % 2 === 1;
      (isNode ? nodes : antinodes).push(x);
    }
    return {
      closed,
      ends,
      mode,
      harmonic,
      length,
      soundSpeed,
      radius,
      correction,
      left,
      right,
      delta,
      effective,
      frequency,
      idealFrequency,
      wavelength,
      k,
      nodes,
      antinodes,
      longWave: wavelength > 8 * Math.PI * radius,
    };
  }

  function profile(x, p) {
    const phase = p.k * (x - p.left);
    // Relative density is proportional to the negative displacement gradient.
    return p.closed ? { u: Math.sin(phase), rho: -Math.cos(phase) } : { u: Math.cos(phase), rho: Math.sin(phase) };
  }

  function excursion(p, amplitude) {
    // A*k < 1 preserves the ordering of material points, also next to a closed wall.
    return (Math.min(0.062 * p.length, 0.76 / p.k) * amplitude) / 1.4;
  }

  function position(x0, p, amplitude, cycles) {
    const shape = profile(x0, p);
    const osc = Math.cos(TAU * cycles);
    const dx = excursion(p, amplitude) * shape.u * osc;
    return { x: x0 + dx, dx, compression: p.k * excursion(p, amplitude) * shape.rho * osc };
  }

  const api = Object.freeze({ solve, profile, excursion, position });
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AirColumnModel = api;
})(globalThis);
