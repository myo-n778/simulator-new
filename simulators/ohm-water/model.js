// SI units. Every cell has the same emf and every lamp the same constant R.
(function (root) {
  "use strict";
  const initial = Object.freeze({
    cells: 2, cellMode: "series", volts: 1.5,
    lamps: 2, lampMode: "parallel", ohms: 6, closed: true,
  });
  function solve(input) {
    const { cells, lamps, cellMode, lampMode, volts, ohms, closed } = input;
    for (const n of [cells, lamps]) {
      if (!Number.isInteger(n) || n < 1 || n > 3) throw new RangeError("個数の範囲外");
    }
    const uniform = (mode) => mode === "series" || mode === "parallel";
    const mixed = lampMode === "mixed" && lamps === 3;
    if (!uniform(cellMode) || (!mixed && !uniform(lampMode))) throw new RangeError("接続の種類が不正");
    if (!Number.isFinite(volts) || volts < 1 || volts > 1.5 ||
        !Number.isFinite(ohms) || ohms < 3 || ohms > 15 || typeof closed !== "boolean") {
      throw new RangeError("設定の範囲外");
    }
    const lifts = cellMode === "series" ? cells : 1;
    const sources = cells / lifts;
    const voltage = volts * lifts;
    // Each entry counts lamps in series in ONE branch between the two rails.
    const counts = mixed ? [2, 1] : lampMode === "parallel" ? Array(lamps).fill(1) : [lamps];
    const conductance = counts.reduce((g, count) => g + 1 / (count * ohms), 0);
    const resistance = 1 / conductance;
    const current = closed ? voltage * conductance : 0;
    const loads = counts.map((count) => {
      const branchR = count * ohms;
      const fraction = resistance / branchR;
      const lampVoltage = closed ? voltage / count : 0;
      const lampCurrent = lampVoltage / ohms;
      return Object.freeze({
        count, branchR, fraction, lampVoltage, lampCurrent, lampPower: lampVoltage * lampCurrent,
      });
    });
    // Symmetric current sharing is an assumption for identical parallel sources.
    return Object.freeze({
      cells, lamps, cellMode, lampMode, volts, ohms, closed, lifts, sources, mixed,
      branches: counts.length, drops: Math.max(...counts), loads: Object.freeze(loads),
      voltage, resistance, current, cellCurrent: current / sources,
      power: voltage * current, switchVoltage: closed ? 0 : voltage,
    });
  }

  // Use a compressed scale for speed and light, not calibrated rpm or photometry.
  // Dots of equal spacing travel at a speed proportional to the local current.
  function motion(s) {
    const loads = s.loads.map((load) => {
      const response = Math.asinh(Math.sqrt(load.lampPower) * 1.8) / Math.asinh(Math.sqrt(6.75) * 1.8);
      return { wheelRps: 0.86 * response, light: response };
    });
    return { mainSpeed: 84 * s.current, pumpRps: 0.58 * Math.sqrt(s.volts * s.cellCurrent), loads };
  }
  const model = Object.freeze({ initial, solve, motion });
  if (typeof module !== "undefined" && module.exports) module.exports = model;
  else root.OhmWater = model;
})(globalThis);
