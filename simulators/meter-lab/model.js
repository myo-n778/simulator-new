/* One ideal DC source. Meters have one positive L and three negative range sockets (1, 2, 3).
   The board coordinates never enter the electrical calculation. */
(function (root) {
  "use strict";
  const values = {
    battery: [1.5, 3, 4.5], lamp: [5, 10, 15, 20, 30],
    amp: [5, 0.5, 0.05], volt: [300, 15, 3]
  };
  const types = { J: "junction", K: "junction", P: "battery", A: "lamp", B: "lamp", C: "lamp", D: "lamp", M: "amp", V: "volt" };
  const defaults = { P: 3, A: 10, B: 15, C: 10, D: 15, M: 5, V: 300 };
  const circuits = {
    single:   { bulbs: "A",   leads: ["PL AL", "AR PR"] },
    series:   { bulbs: "AB",  leads: ["PL AL", "AR BL", "BR PR"] },
    parallel: { bulbs: "AB",  leads: ["PL JL", "JL AL", "AR KL", "JL BL", "BR KL", "KL PR"] },
    mixed:    { bulbs: "ABC", leads: ["PL JL", "JL AL", "AR BL", "BR KL", "JL CL", "CR KL", "KL PR"] },
    free:     { bulbs: "",    leads: [] }
  };
  function part(id, x, y) {
    return { id, kind: types[id], x, y, value: defaults[id] };
  }
  function preset(name) {
    const setup = circuits[name];
    const parts = name === "free" ? [] : [part("P", 450, 418)];
    for (const id of setup.bulbs) {
      const [x, y] = ({
        single: { A: [450, 110] },
        series: { A: [310, 110], B: [590, 110] },
        parallel: { A: [450, 92], B: [450, 255] },
        mixed: { A: [334, 92], B: [566, 92], C: [450, 255] }
      })[name][id];
      parts.push(part(id, x, y));
    }
    if (name === "parallel" || name === "mixed") parts.push(part("J", 252, 267), part("K", 648, 267));
    return { name, parts, wires: setup.leads.map(s => s.split(" ")) };
  }
  const sides = id => id === "M" || id === "V" ? ["L","1","2","3"] :
    types[id] === "junction" ? ["L"] : ["L","R"];
  const contacts = parts => parts.flatMap(p => sides(p.id).map(s => p.id+s));
  const negative = pin => /^[MV][123]$/.test(pin);
  const jackValue = pin => values[types[pin[0]]][Number(pin[1])-1];
  const usedJacks = (board, id) => sides(id).slice(1).map(s => id+s)
    .filter(pin => includesPin(board.wires, pin));
  const socket = (board, id) => usedJacks(board, id)[0];
  const range = (board, id) => jackValue(socket(board,id)||id+"1");
  const effective = pin => negative(pin) ? pin[0]+"R" : pin;
  const includesPin = (wires, pin) => wires.some(pair => pair.includes(pin));
  // An ideal ammeter contracts two nodes. A voltmeter never joins them.
  function nodes(pins, links) {
    const net = Object.fromEntries(pins.map(p => [p, p]));
    for (const [a, b] of links) {
      const old = net[b];
      for (const p of pins) if (net[p] === old) net[p] = net[a];
    }
    return net;
  }
  // Find a conducting path, keeping each wire index for the fault overlay.
  function path(links, from, to, skip = -1) {
    const seen = new Set([from]), queue = [[from, []]];
    for (const [here, via] of queue) {
      if (here === to) return via;
      links.forEach(([a, b], i) => {
        if (i === skip || (a !== here && b !== here)) return;
        const next = a === here ? b : a;
        if (!seen.has(next)) {
          seen.add(next);
          queue.push([next, via.concat(i)]);
        }
      });
    }
    return null;
  }
  function canWire(board, a, b) {
    const pins = contacts(board.parts);
    for (const id of ["M","V"]) {
      const chosen = [socket(board,id),a,b].filter(t => t && t[0] === id && negative(t));
      if (new Set(chosen).size > 1) return false;
    }
    return pins.includes(a) && pins.includes(b) && a !== b &&
      !board.wires.some(pair => pair.includes(a) && pair.includes(b));
  }
  // Solve the reduced conductance matrix. Fixed and floating nodes have
  // already been taken out, so every remaining component has a reference.
  function eliminate(rows) {
    for (let k = 0; k < rows.length; k++) {
      let pivot = k;
      for (let j = k + 1; j < rows.length; j++)
        if (Math.abs(rows[j][k]) > Math.abs(rows[pivot][k])) pivot = j;
      [rows[k], rows[pivot]] = [rows[pivot], rows[k]];
      const d = rows[k][k];
      if (Math.abs(d) < 1e-12) throw new Error("電位の基準がありません");
      for (let i = k; i <= rows.length; i++) rows[k][i] /= d;
      rows.forEach((r, j) => {
        if (j === k) return;
        const f = r[k];
        for (let i = k; i <= rows.length; i++) r[i] -= rows[k][i] * f;
      });
    }
    return rows.map(r => r.at(-1));
  }
  function potentials(net, lamps, emf) {
    const edges = lamps.map(({ id, value }) => [net[id+"L"], net[id+"R"], 1 / value]);
    const v = { [net.PL]: emf, [net.PR]: 0 };
    const reached = new Set(Object.keys(v));
    for (const pin of reached) {
      for (const [a, b] of edges) {
        if (a === pin) reached.add(b);
        if (b === pin) reached.add(a);
      }
    }
    const unknown = [...reached].filter(k => !(k in v));
    const matrix = unknown.map(key => {
      const r = Array(unknown.length + 1).fill(0);
      for (const [a, b, g] of edges) {
        if (a === b || (key !== a && key !== b)) continue;
        const far = key === a ? b : a;
        r[unknown.indexOf(key)] += g;
        if (far in v) r[unknown.length] += g * v[far];
        else r[unknown.indexOf(far)] -= g;
      }
      return r;
    });
    eliminate(matrix).forEach((u, i) => { v[unknown[i]] = u; });
    return v;
  }

  // All simple paths from the + pole to the − pole. Path membership,
  // not just equal numbers on two dials, identifies a branch measurement.
  function branches(net, resistors) {
    const result = [];
    function walk(start, visited, ids) {
      if (start === net.PR) { result.push(ids); return; }
      for (const {id} of resistors) {
        const a = net[id + "L"], b = net[id + "R"];
        if (start !== a && start !== b) continue;
        const next = start === a ? b : a;
        if (!visited.includes(next)) walk(next, [...visited, next], [...ids, id]);
      }
    }
    walk(net.PL, [net.PL], []);
    return result;
  }
  const signature = paths => paths.map(ids => ids.filter(id => id !== "M").sort().join("")).sort().join("|");
  const design = Object.fromEntries(["single", "series", "parallel", "mixed"].map(key => {
    const { parts, wires } = preset(key);
    return [key, signature(branches(nodes(contacts(parts), wires), parts.filter(p => p.kind === "lamp")))];
  }));
  const clean = x => Math.abs(x) < 1e-10 ? 0 : x;
  // A bridge wire's signed current follows by KCL on either side of the cut.
  // Current sharing in a redundant loop of ideal wires is undetermined.
  function cutCurrent(links, start, injections, skip) {
    const reached = new Set([start]);
    for (const p of reached) {
      links.forEach(([a, b], i) => {
        if (i === skip) return;
        if (a === p) reached.add(b);
        if (b === p) reached.add(a);
      });
    }
    return clean([...reached].reduce((sum, p) => sum + (injections[p] || 0), 0));
  }
  function solve(board) {
    // Map only the occupied black socket to the electrical R terminal.
    // Empty sockets are separate physical contacts and do not join any nets.
    const { parts } = board;
    const wires = board.wires.map(w => w.map(effective));
    const pins = [...new Set(contacts(parts).map(effective))];
    const net0 = nodes(pins, wires);
    const byId = Object.fromEntries(parts.map(p => [p.id, p]));
    const lamps = parts.filter(p => p.kind === "lamp");
    const links = byId.M ? [...wires, ["ML", "MR"]] : wires;
    const net = nodes(pins, links);
    const out = { net, net0, power: 0, supply: 0, bulbs: {}, meters: {}, paths: [],
      flows: wires.map(() => 0), fault: null };
    for (const id of ["M", "V"]) {
      if (usedJacks(board,id).length > 1) {
        out.fault = { type:"jack", id };
        return out;
      }
    }
    if (!byId.P) return out;
    if (net.PL === net.PR) {
      const route = path(links, "PL", "PR");
      out.fault = { type: "short", id: route.includes(wires.length) ? "M" : "P", route };
      return out;
    }
    const v = potentials(net, lamps, byId.P.value);
    const injections = {};
    for (const {id, value} of lamps) {
      const l = net[id + "L"], r = net[id + "R"];
      const volts = clean((v[l] || 0) - (v[r] || 0));
      const amps = clean(volts / value);
      if (l === net.PL) out.supply += amps;
      if (r === net.PL) out.supply -= amps;
      out.bulbs[id] = { volts, amps, watts: amps * volts };
      out.power += amps * volts;
      injections[id+"L"] = -amps;
      injections[id+"R"] = amps;
    }
    injections.PL = out.supply;
    injections.PR = -out.supply;
    // A local bypass is distinct from a short across the entire source.
    for (const {id} of lamps) {
      const k = net[id + "L"];
      if (k === net[id + "R"] && k in v) {
        out.fault = { type: "bypass", id, route: path(links, id+"L", id+"R") };
        return out;
      }
    }
    const complete = id => ["L","R"].every(s => includesPin(wires, id+s));
    if (byId.M) {
      const bridged = net0.ML === net0.MR;
      const reading = bridged ? null : cutCurrent(wires, "ML", injections);
      out.meters.M = { reading, bridged, connected: complete("M") && net.ML in v };
      injections.ML = -reading;
      injections.MR = reading;
    }
    if (byId.V) {
      const connected = complete("V") && net.VL in v && net.VR in v;
      const reading = connected ? clean(v[net.VL] - v[net.VR]) : null;
      out.meters.V = { reading, connected, bridged: net.VL === net.VR };
    }
    out.flows = wires.map(([a, b], i) =>
      path(wires, a, b, i) ? null : cutCurrent(wires, a, injections, i));
    out.paths = branches(net0, parts.filter(p => p.kind === "lamp" || p.kind === "amp"));
    for (const [id, m] of Object.entries(out.meters)) {
      m.max = range(board,id);
      if (!m.connected || m.reading === null) continue;
      if (Math.abs(m.reading) > m.max + 1e-9) {
        out.fault = { type: "over", id, value: m.reading, max: m.max };
        break;
      }
      if (m.reading < -1e-9) out.fault = { type: "reverse", id };
    }
    return out;
  }

  // Assessment is independent of visual placement, wire order and lamp polarity.
  function assess(board, answer, target, meter) {
    const { net, supply, paths, meters, bulbs, fault } = answer;
    if (!board.parts.some(p => p.id === "P")) return "noBattery";
    if (fault) return fault.type;
    const free = board.name === "free";
    const probe = meters[meter], need = id => !!meters[id] && !meters[id].connected;
    if (meters.M?.bridged) return "bridgeA";
    if (meters.V?.connected && meters.V.bridged) return "bridgeV";
    const flowsThroughV = meters.V?.connected && meters.V.reading !== 0 && Object.entries(bulbs)
      .some(([id, b]) => !b.amps && (net[id+"L"] === net.VL || net[id+"R"] === net.VL ||
        net[id+"L"] === net.VR || net[id+"R"] === net.VR));
    if (!free && !probe) return "pick";
    if (!free && !probe.connected) return completeBoth(board.wires, meter) ? "floating" : "connect";
    if (free && (need("M") || need("V"))) return "partial";
    if (flowsThroughV && (!supply || (!free && signature(paths) !== design[board.name]))) return "seriesV";
    if (free && !supply && meters.V?.reading && !Object.keys(bulbs).length) return "sourceV";
    if (!supply) return "open";
    if (free) {
      if (meters.M?.reading === 0 || Object.values(bulbs).some(b => !b.amps)) return "inactive";
      return "live";
    }
    if (signature(paths) !== design[board.name]) return "changed";
    if (meter === "M") {
      if (!probe.reading) return "noAmps";
      const same = paths.every(p => p.includes("M") === p.includes(target));
      if (!same) return paths.every(p => p.includes("M")) ? "trunk" : "branch";
    } else {
      const ends = [net[target+"L"], net[target+"R"]];
      if (!ends.includes(net.VL) || !ends.includes(net.VR)) return "ends";
    }
    return "ok";
  }
  function completeBoth(wires, id) {
    return includesPin(wires, id+"L") && !!socket({wires},id);
  }
  const api = { circuits, values, types, defaults, part, preset, contacts, sides, negative, jackValue, socket, range, canWire, solve, assess };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MeterModel = api;
})(globalThis);
