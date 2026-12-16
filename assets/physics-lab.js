(function () {
  "use strict";

  const TAU = Math.PI * 2;
  const G = 9.80665;
  const E_CHARGE = 1.602176634e-19;
  const PLANCK = 6.62607015e-34;
  const LIGHT = 299792458;
  const COULOMB = 8.9875517923e9;

  const range = (key, label, min, max, step, value, unit = "") => ({ type: "range", key, label, min, max, step, value, unit });
  const select = (key, label, value, options) => ({ type: "select", key, label, value, options });

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const rad = (degrees) => degrees * Math.PI / 180;
  const fmt = (value, digits = 3) => {
    if (!Number.isFinite(value)) return "—";
    const absolute = Math.abs(value);
    if ((absolute > 0 && absolute < 0.001) || absolute >= 100000) return value.toExponential(2);
    return value.toFixed(digits).replace(/\.0+$|(?<=\.[0-9]*?)0+$/g, "");
  };
  const metric = (label, value) => ({ label, value });

  function clearStage(ctx, width, height, tint = "#ffffff") {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#edf1f6";
    ctx.lineWidth = 1;
    for (let x = 20; x < width; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
    }
    for (let y = 20; y < height; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }
  }

  function arrow(ctx, x1, y1, x2, y2, color = "#2364aa", width = 2) {
    if(Math.hypot(x2-x1,y2-y1)<1e-7) return;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const size = 8 + width;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(angle - Math.PI / 6), y2 - size * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function label(ctx, text, x, y, color = "#344054", size = 13, align = "left") {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = `600 ${size}px system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function dot(ctx, x, y, radius, color, stroke = "#ffffff") {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU);
    ctx.fillStyle = color; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
  }

  function plot(ctx, points, color = "#2364aa", width = 2) {
    if (!points.length) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach((point, index) => index ? ctx.lineTo(point[0], point[1]) : ctx.moveTo(point[0], point[1]));
    ctx.stroke();
    ctx.restore();
  }

  function axes(ctx, left, top, width, height, xText = "x", yText = "y") {
    ctx.save();
    ctx.strokeStyle = "#98a2b3";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(left, top); ctx.lineTo(left, top + height); ctx.lineTo(left + width, top + height);
    ctx.stroke();
    label(ctx, xText, left + width, top + height + 18, "#667085", 11, "right");
    label(ctx, yText, left - 7, top - 8, "#667085", 11, "right");
    ctx.restore();
  }

  function electricFieldScenario() {
    return {
      title: "電場・電位",
      subtitle: "点電荷がつくる電場ベクトルと等電位の対応",
      lead: "2つの点電荷と観測点を動かし、電場はベクトル、電位はスカラーとして加わることを確かめます。",
      formula: "E = kq/r²\nV = kq/r\n重ね合わせ：E = ΣEᵢ,  V = ΣVᵢ",
      focus: "電場が0でも電位が0とは限らない位置を探します。",
      controls: [
        range("q1", "左の電荷 q₁", -5, 5, 0.5, 3, " μC"),
        range("q2", "右の電荷 q₂", -5, 5, 0.5, -3, " μC"),
        range("distance", "電荷間距離 d", 0.4, 2, 0.1, 1.2, " m"),
        range("probeX", "観測点 x", -1.2, 1.2, 0.05, 0, " m"),
        range("probeY", "観測点 y", -0.8, 0.8, 0.05, 0.45, " m")
      ],
      calc(s) {
        const charges = [{ q: s.q1 * 1e-6, x: -s.distance / 2 }, { q: s.q2 * 1e-6, x: s.distance / 2 }];
        let ex = 0, ey = 0, potential = 0;
        charges.forEach(({ q, x }) => {
          const dx = s.probeX - x, dy = s.probeY;
          const r = Math.max(0.04, Math.hypot(dx, dy));
          ex += COULOMB * q * dx / (r ** 3);
          ey += COULOMB * q * dy / (r ** 3);
          potential += COULOMB * q / r;
        });
        return { ex, ey, potential, magnitude: Math.hypot(ex, ey), metrics: [
          metric("電場の大きさ |E|", `${fmt(Math.hypot(ex, ey))} N/C`),
          metric("Eₓ", `${fmt(ex)} N/C`),
          metric("Eᵧ", `${fmt(ey)} N/C`),
          metric("電位 V", `${fmt(potential)} V`)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h, "#fbfdff");
        const cx = w / 2, cy = h / 2;
        const scale = Math.min(w / 3.1, h / 2.25);
        const chargeData = [{ q: s.q1, x: -s.distance / 2 }, { q: s.q2, x: s.distance / 2 }];
        for (let gx = -1.35; gx <= 1.35; gx += 0.23) {
          for (let gy = -0.85; gy <= 0.85; gy += 0.2) {
            let ex = 0, ey = 0;
            chargeData.forEach(ch => {
              const dx = gx - ch.x, dy = gy;
              const rr = Math.max(0.08, Math.hypot(dx, dy));
              ex += ch.q * dx / rr ** 3; ey += ch.q * dy / rr ** 3;
            });
            const mag = Math.hypot(ex, ey);
            if (mag > 0.02) {
              const length = 3 + 13*mag/(mag+4);
              const px = cx + gx * scale, py = cy - gy * scale;
              arrow(ctx, px, py, px + ex / mag * length, py - ey / mag * length, "rgba(35,100,170,.48)", 1);
            }
          }
        }
        chargeData.forEach((ch, index) => {
          const x = cx + ch.x * scale;
          dot(ctx, x, cy, 18, ch.q >= 0 ? "#dc4c45" : "#2f6fbd");
          label(ctx, `${ch.q >= 0 ? "+" : "−"}${fmt(Math.abs(ch.q), 1)} μC`, x, cy + 32, "#344054", 12, "center");
          label(ctx, index ? "q₂" : "q₁", x, cy - 29, "#344054", 12, "center");
        });
        const px = cx + s.probeX * scale, py = cy - s.probeY * scale;
        dot(ctx, px, py, 7, "#111827");
        const visual = 85*r.magnitude/(r.magnitude+40000);
        if (r.magnitude > 0) arrow(ctx, px, py, px + r.ex / r.magnitude * visual, py - r.ey / r.magnitude * visual, "#7c3aed", 3);
        label(ctx, "観測点 P", px + 10, py - 12, "#111827", 12);
        label(ctx, "電場ベクトル E", 20, 24, "#7c3aed", 13);
      }
    };
  }

  function dcCircuitScenario() {
    return {
      title: "直流回路・キルヒホッフの法則",
      subtitle: "直列・並列回路の電流、電圧、電力",
      lead: "同じ電池と2つの抵抗を直列・並列につなぎ替え、電流保存と電圧降下を比較します。",
      formula: "直列：R = R₁ + R₂\n並列：1/R = 1/R₁ + 1/R₂\nI = V/R,  P = VI",
      focus: "分岐点では電流の和、閉回路では電圧変化の和が0になることを確認します。",
      controls: [
        select("mode", "接続", "series", [["series", "直列"], ["parallel", "並列"]]),
        range("voltage", "電池電圧 V", 1, 24, 0.5, 12, " V"),
        range("r1", "抵抗 R₁", 1, 50, 1, 10, " Ω"),
        range("r2", "抵抗 R₂", 1, 50, 1, 20, " Ω")
      ],
      calc(s) {
        const series = s.mode === "series";
        const req = series ? s.r1 + s.r2 : 1 / (1 / s.r1 + 1 / s.r2);
        const total = s.voltage / req;
        const i1 = series ? total : s.voltage / s.r1;
        const i2 = series ? total : s.voltage / s.r2;
        const v1 = i1 * s.r1, v2 = i2 * s.r2;
        return { req, total, i1, i2, v1, v2, metrics: [
          metric("合成抵抗", `${fmt(req)} Ω`), metric("電池電流", `${fmt(total)} A`),
          metric("R₁の電流", `${fmt(i1)} A`), metric("R₂の電流", `${fmt(i2)} A`),
          metric("R₁の電圧", `${fmt(v1)} V`), metric("全消費電力", `${fmt(s.voltage * total)} W`)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h);
        drawCircuitPair(ctx,w,h,s,r,false);
      }
    };
  }

  function capacitorScenario() {
    return {
      title: "コンデンサーの接続と蓄積エネルギー",
      subtitle: "直列・並列の合成容量、電荷、電圧分配",
      lead: "2つのコンデンサーをつなぎ替え、同じになる量が電荷か電圧かを比較します。",
      formula: "並列：C = C₁ + C₂\n直列：1/C = 1/C₁ + 1/C₂\nQ = CV,  U = ½CV²",
      focus: "直列では各コンデンサーの電荷の大きさが等しくなることを確認します。",
      controls: [
        select("mode", "接続", "series", [["series", "直列"], ["parallel", "並列"]]),
        range("voltage", "電源電圧", 1, 24, 0.5, 12, " V"),
        range("c1", "電気容量 C₁", 1, 100, 1, 20, " μF"),
        range("c2", "電気容量 C₂", 1, 100, 1, 40, " μF")
      ],
      calc(s) {
        const series = s.mode === "series";
        const cEq = series ? s.c1 * s.c2 / (s.c1 + s.c2) : s.c1 + s.c2;
        const qTotal = cEq * s.voltage;
        const v1 = series ? qTotal / s.c1 : s.voltage;
        const v2 = series ? qTotal / s.c2 : s.voltage;
        const q1 = s.c1 * v1, q2 = s.c2 * v2;
        const energy = 0.5 * cEq * 1e-6 * s.voltage ** 2 * 1000;
        return { cEq, qTotal, v1, v2, q1, q2, energy, metrics: [
          metric("合成容量", `${fmt(cEq)} μF`), metric("電源からの電荷", `${fmt(qTotal)} μC`),
          metric("C₁の電圧", `${fmt(v1)} V`), metric("C₂の電圧", `${fmt(v2)} V`),
          metric("C₁の電荷", `${fmt(q1)} μC`), metric("全エネルギー", `${fmt(energy)} mJ`)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h, "#fbfdff");
        drawCircuitPair(ctx,w,h,s,r,true);
      }
    };
  }

  function magneticScenario() {
    return {
      timeRelevant: true,
      title: "磁場とローレンツ力",
      subtitle: "荷電粒子の速度、磁場、円運動",
      lead: "速度と磁場のなす角を変え、ローレンツ力の向きと円運動の半径を確かめます。",
      formula: "F = qvB sinθ\nr = mv⊥/(|q|B)\nT = 2πm/(|q|B)",
      focus: "磁場は速さを変えず、速度の向きだけを変えることを確認します。",
      controls: [
        range("charge", "電荷 q", -5, 5, 0.5, 2, " μC"),
        range("mass", "質量 m", 0.5, 10, 0.5, 2, " g"),
        range("speed", "速さ v", 1, 30, 1, 12, " m/s"),
        range("field", "磁束密度 B", 0.05, 1, 0.05, 0.4, " T"),
        range("angle", "vとBの角度", 0, 90, 5, 90, "°")
      ],
      calc(s) {
        const q = s.charge * 1e-6, m = s.mass / 1000;
        const vPerp = s.speed * Math.sin(rad(s.angle));
        const force = q * s.speed * s.field * Math.sin(rad(s.angle));
        const radius = Math.abs(q) < 1e-12 ? Infinity : m * vPerp / (Math.abs(q) * s.field);
        const period = Math.abs(q) < 1e-12 ? Infinity : TAU * m / (Math.abs(q) * s.field);
        return { force, radius, period, vPerp, metrics: [
          metric("ローレンツ力", `${fmt(force)} N`), metric("垂直速度 v⊥", `${fmt(vPerp)} m/s`),
          metric("円運動半径", Number.isFinite(radius) ? `${fmt(radius)} m` : "直進"),
          metric("周期", Number.isFinite(period) ? `${fmt(period)} s` : "—"),
          metric("仕事率 F・v", "0 W")
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h, "#f8fbff");
        for (let x = 35; x < w; x += 52) for (let y = 55; y < h; y += 52) {
          ctx.strokeStyle = "#7aa7d8"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.stroke();
          dot(ctx, x, y, 1.5, "#7aa7d8", null);
        }
        const cx = w / 2, cy = h / 2;
        if (Math.abs(s.charge) < 1e-9 || r.vPerp < 1e-9) {
          const x = r.vPerp===0 ? cx : 55+(t*45*r.vPerp/s.speed % Math.max(1,w-110));
          dot(ctx, x, cy, 13, s.charge >= 0 ? "#dc4c45" : "#2f6fbd");
          if(r.vPerp>0) arrow(ctx,x,cy,Math.min(w-25,x+72*r.vPerp/s.speed),cy,"#087f5b",3);
          if(r.vPerp>0) label(ctx, "v⊥", Math.min(w - 18, x + 82), cy, "#087f5b", 14, "center");
          label(ctx, r.vPerp===0?"磁場に沿って直進・投影位置は一定":"合力はゼロ・等速直線運動", w / 2, 49, "#344054", 16, "center");
          label(ctx, "磁場は手前向き・紙面への投影", 20, 25, "#667085", 12);
          return;
        }
        const radius = Math.min(w,h)*.38*r.radius/(r.radius+10000);
        ctx.strokeStyle = "#98a2b3"; ctx.setLineDash([7, 6]); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, radius, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        const direction = s.charge >= 0 ? 1 : -1;
        const phase=direction*t*TAU/r.period*1000;
        const x = cx + radius * Math.cos(phase), y = cy + radius * Math.sin(phase);
        dot(ctx, x, y, 13, s.charge >= 0 ? "#dc4c45" : "#2f6fbd");
        const tangent = phase + direction * Math.PI / 2;
        arrow(ctx, x, y, x + 65 * Math.cos(tangent), y + 65 * Math.sin(tangent), "#087f5b", 3);
        arrow(ctx, x, y, x + 52 * Math.cos(phase + Math.PI), y + 52 * Math.sin(phase + Math.PI), "#7c3aed", 3);
        label(ctx, "v", x + 72 * Math.cos(tangent), y + 72 * Math.sin(tangent), "#087f5b", 14, "center");
        label(ctx, "F", x + 61 * Math.cos(phase + Math.PI), y + 61 * Math.sin(phase + Math.PI), "#7c3aed", 14, "center");
        label(ctx, "磁場は手前向き　表示1秒＝実時間1000秒", 16, 25, "#667085", 12);
      }
    };
  }

  // Keep the two time axes in step. A large frequency ratio still needs
  // enough pixels per cycle for the faster wave to be legible.
  function commonWaveSeconds(a,b) {
    return Math.min(2 / Math.min(a,b), 8 / Math.max(a,b));
  }

  function inductionScenario() {
    return {
      timeRelevant: true,
      compareFocus: () => "最大起電力",
      shareScale(a,b) {
        a.limit=b.limit=Math.max(a.limit,b.limit);
        a.seconds=b.seconds=commonWaveSeconds(a.frequency,b.frequency);
      },
      title: "電磁誘導と発電機",
      subtitle: "磁束の時間変化、誘導起電力、レンツの法則",
      lead: "回転コイルの磁束と誘導起電力を同じ時刻で追い、変化率が最大のとき起電力が最大になることを確認します。",
      formula: "Φ = BA cos(ωt)\nNΦ = NBA cos(ωt)\ne = −d(NΦ)/dt = NBAω sin(ωt)",
      focus: "磁束そのものではなく、磁束の時間変化が起電力を生む点に注目します。",
      controls: [
        range("turns", "巻数 N", 10, 300, 10, 100, " 回"),
        range("area", "コイル面積 A", 20, 300, 10, 120, " cm²"),
        range("field", "磁束密度 B", 0.05, 1, 0.05, 0.4, " T"),
        range("frequency", "回転周波数 f", 0.1, 5, 0.1, 1, " Hz")
      ],
      calc(s, t) {
        const area = s.area * 1e-4, omega = TAU * s.frequency;
        const flux = s.turns * s.field * area * Math.cos(omega * t);
        const emf = s.turns * s.field * area * omega * Math.sin(omega * t);
        const max = s.turns * s.field * area * omega;
        // Leave room above the default peak for a doubling of turns on the main graph.
        const visual={limit:Math.max(8,2**Math.ceil(Math.log2(max*1.05))),seconds:2/s.frequency,frequency:s.frequency};
        return { flux, emf, max, omega, visual, metrics: [
          metric("鎖交磁束 NΦ", `${fmt(flux)} Wb`), metric("誘導起電力 e", `${fmt(emf)} V`),
          metric("最大起電力", `${fmt(max)} V`), metric("角速度 ω", `${fmt(omega)} rad/s`)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h);
        const split = w * .48;
        ctx.fillStyle = "#e7f0fb"; ctx.fillRect(30, 70, split - 50, h - 130);
        label(ctx, "N", 58, 94, "#2f6fbd", 24, "center");
        label(ctx, "S", split - 58, 94, "#dc4c45", 24, "center");
        const cx = split / 2, cy = h / 2;
        const angle = r.omega * t;
        const size=Math.min(split*.29,h*.18)*Math.sqrt(s.area/300);
        // z is the vertical rotation axis. The horizontal depth direction projects down.
        const edgeX=-size*Math.sin(angle), edgeY=.35*size*Math.cos(angle);
        const halfHeight=size*.85;
        ctx.strokeStyle="#94a3b8";ctx.setLineDash([4,3]);
        ctx.beginPath();ctx.moveTo(cx,cy-halfHeight-18);ctx.lineTo(cx,cy+halfHeight+18);ctx.stroke();ctx.setLineDash([]);
        ctx.strokeStyle="#b45309";ctx.lineWidth=2+4*s.turns/300;
        ctx.beginPath();ctx.moveTo(cx-edgeX,cy-edgeY-halfHeight);ctx.lineTo(cx+edgeX,cy+edgeY-halfHeight);
        ctx.lineTo(cx+edgeX,cy+edgeY+halfHeight);ctx.lineTo(cx-edgeX,cy-edgeY+halfHeight);ctx.closePath();ctx.stroke();
        arrow(ctx,cx,cy,cx+size*Math.cos(angle),cy+.35*size*Math.sin(angle),"#7c3aed",3);
        const fieldY=cy+halfHeight+24, fieldLength=split*.29*s.field;
        arrow(ctx,cx-fieldLength,fieldY,cx+fieldLength,fieldY,"#2364aa",3);
        label(ctx,"B",cx+fieldLength+9,fieldY,"#2364aa",12,"center");
        const left = split + 50, top = 80, pw = w - left - 35, ph = h - 150;
        const {limit:axisMax,seconds}=r.visual;
        const start=Math.floor(t/seconds)*seconds;
        axes(ctx,left,top,pw,ph,fmt(start+seconds)+" s","e");
        label(ctx,fmt(start)+" s",left,top+ph+18,"#667085",11);
        label(ctx,"縦軸 ±"+fmt(axisMax)+" V",left,top-26,"#475467",13);
        ctx.strokeStyle="#94a3b8";ctx.beginPath();ctx.moveTo(left,top+ph/2);ctx.lineTo(left+pw,top+ph/2);ctx.stroke();
        const pts = [];
        for (let i = 0; i <= 320; i++) {
          const phase = r.omega*(start+seconds*i/320);
          pts.push([left + i / 320 * pw, top + ph / 2 - Math.sin(phase) * ph * .5*r.max/axisMax]);
        }
        plot(ctx, pts, "#7c3aed", 3);
        const markerX = left + (t-start)/seconds*pw;
        ctx.strokeStyle = "#dc4c45"; ctx.beginPath(); ctx.moveTo(markerX, top); ctx.lineTo(markerX, top + ph); ctx.stroke();
        dot(ctx,markerX,top+ph/2-ph*.5*r.emf/axisMax,5,"#dc4c45");
        label(ctx, "紫はコイル面の法線", cx, h - 40, "#344054", 14, "center");
      }
    };
  }

  function acScenario() {
    return {
      compareFocus: () => "実効電流 I",
      shareScale(a,b) {
        a.ohms=b.ohms=Math.max(a.ohms,b.ohms);
        a.amps=b.amps=Math.max(a.amps,b.amps);
        a.seconds=b.seconds=commonWaveSeconds(a.frequency,b.frequency);
      },
      title: "交流回路と共振",
      subtitle: "RLC直列回路のリアクタンス、位相、電流",
      lead: "周波数を変えてコイルとコンデンサーのリアクタンスを比較し、共振で電流が最大になることを調べます。",
      formula: "Xᴸ = ωL,  Xᶜ = 1/(ωC)\nZ = √(R² + (Xᴸ−Xᶜ)²)\nI = V/Z",
      focus: "Xᴸ = Xᶜ の共振条件では、回路全体が抵抗だけのように振る舞います。",
      controls: [
        range("voltage", "実効電圧 V", 1, 120, 1, 24, " V"),
        range("resistance", "抵抗 R", 1, 100, 1, 20, " Ω"),
        range("inductance", "自己インダクタンス L", 10, 500, 10, 100, " mH"),
        range("capacitance", "電気容量 C", 1, 200, 1, 50, " μF"),
        range("frequency", "周波数 f", 5, 200, 1, 50, " Hz")
      ],
      calc(s) {
        const omega = TAU * s.frequency, L = s.inductance / 1000, C = s.capacitance * 1e-6;
        const xl = omega * L, xc = 1 / (omega * C);
        const z = Math.hypot(s.resistance, xl - xc);
        const current = s.voltage / z;
        const phase = Math.atan2(xl - xc, s.resistance);
        const resonance = 1 / (TAU * Math.sqrt(L * C));
        const visual={ohms:Math.max(s.resistance,xl,xc,z),amps:Math.max(2,2**Math.ceil(Math.log2(current*1.12))),seconds:2/s.frequency,frequency:s.frequency};
        return { xl, xc, z, current, phase, resonance, visual, metrics: [
          metric("コイル Xᴸ", `${fmt(xl)} Ω`), metric("コンデンサー Xᶜ", `${fmt(xc)} Ω`),
          metric("インピーダンス Z", `${fmt(z)} Ω`), metric("実効電流 I", `${fmt(current)} A`),
          metric("位相差", `${fmt(phase * 180 / Math.PI, 1)}°`), metric("共振周波数", `${fmt(resonance)} Hz`)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h, "#fbfdff");
        const cx = w * .28, cy = h * .5, scale = Math.min(120, w * .17);
        const {ohms,amps,seconds}=r.visual;
        const unit=scale/ohms;
        const dx=unit*s.resistance, dy=unit*(r.xc-r.xl);
        arrow(ctx,cx,cy,cx+dx,cy,"#344054",2);
        arrow(ctx,cx,cy,cx,cy-unit*r.xl,"#dc4c45",2);
        arrow(ctx,cx,cy,cx,cy+unit*r.xc,"#2f6fbd",2);
        arrow(ctx,cx,cy,cx+dx,cy+dy,"#7c3aed",3);
        label(ctx,"R",cx+dx+5,cy+12);label(ctx,"Xᴸ",cx-8,cy-unit*r.xl-10,"#dc4c45");
        label(ctx,"Xᶜ",cx-8,cy+unit*r.xc+12,"#2f6fbd");label(ctx,"Z",cx+dx+5,cy+dy-9,"#7c3aed");
        const left = w * .53, top = 80, pw = w * .42, ph = h - 150;
        axes(ctx, left, top, pw, ph, fmt(1000*seconds,2)+" ms", "V, I");
        ctx.strokeStyle="#94a3b8";ctx.beginPath();ctx.moveTo(left,top+ph/2);ctx.lineTo(left+pw,top+ph/2);ctx.stroke();
        const vPts = [], iPts = [];
        for (let i = 0; i <= 320; i++) {
          const phase = i / 320 * TAU * s.frequency * seconds;
          vPts.push([left + i / 320 * pw, top + ph / 2 - Math.sin(phase) * ph * .5*Math.SQRT2*s.voltage/180]);
          iPts.push([left + i / 320 * pw, top + ph / 2 - Math.sin(phase - r.phase) * ph * .5*r.current/amps]);
        }
        plot(ctx, vPts, "#dc4c45", 3);
        ctx.save();ctx.setLineDash([9,4]);plot(ctx, iPts, "#2364aa", 3);ctx.restore();
        label(ctx, "電圧 ±180 V", left, top - 30, "#b42318", 13);
        label(ctx, "電流 ±"+fmt(Math.SQRT2*amps)+" A", left, top - 12, "#175aac", 13);
      }
    };
  }

  function photoelectricScenario() {
    return {
      title: "光電効果",
      subtitle: "振動数、仕事関数、最大運動エネルギー",
      lead: "光の振動数と強さを独立に変え、電子1個の最大運動エネルギーを決めるのは振動数であることを確認します。",
      formula: "hf = W + Kmax\nKmax = eVₛ\nf₀ = W/h",
      focus: "光を強くしても、限界振動数を下回ると電子は飛び出しません。",
      controls: [
        range("frequency", "光の振動数 f", 3, 12, 0.1, 7, " ×10¹⁴ Hz"),
        range("intensity", "光の強さ", 10, 100, 5, 60, "%"),
        range("work", "仕事関数 W", 1.5, 5, 0.1, 2.3, " eV")
      ],
      calc(s) {
        const photonEV = PLANCK * s.frequency * 1e14 / E_CHARGE;
        const kinetic = Math.max(0, photonEV - s.work);
        const threshold = s.work * E_CHARGE / PLANCK / 1e14;
        const wavelength = LIGHT / (s.frequency * 1e14) * 1e9;
        return { photonEV, kinetic, threshold, wavelength, emitted: kinetic > 0, metrics: [
          metric("光子エネルギー hf", `${fmt(photonEV)} eV`), metric("最大運動エネルギー", `${fmt(kinetic)} eV`),
          metric("停止電圧", `${fmt(kinetic)} V`), metric("限界振動数", `${fmt(threshold)} ×10¹⁴ Hz`),
          metric("波長", `${fmt(wavelength)} nm`), metric("電子放出", kinetic > 0 ? "あり" : "なし")
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h, "#fbfdff");
        const plateX = w * .42;
        const gh = h*.31, gy = h-46, top=gy-gh, gx=plateX+48, gw=w-gx-24;
        ctx.fillStyle = "#7b8794"; ctx.fillRect(plateX, 80, 22, h - 160);
        label(ctx, "金属", plateX + 11, h - 55, "#344054", 13, "center");
        for (let i = 0; i < 9; i++) {
          const y = 105 + i * (h - 210) / 8;
          arrow(ctx, 24, y - 20 * Math.sin(t * 2 + i), plateX - 12, y, wavelengthColor(r.wavelength), 1+s.intensity*.025);
        }
        if (r.emitted) {
          const count = Math.round(s.intensity / 15);
          for (let i = 0; i < count; i++) {
            const phase = (t * (.25 + r.kinetic * .1) + i / count) % 1;
            const x = plateX + 32 + phase * (w - plateX - 60);
            const y = 76 + (i % 6)*Math.max(0,top-126)/5 + Math.sin(phase * TAU + i)*8;
            dot(ctx, x, y, 5, "#2f6fbd");
          }
        }
        axes(ctx,gx,top,gw,gh,"","");
        label(ctx,"最大運動エネルギー (eV)",gx-18,top-14,"#344054",w<440?10:13);
        label(ctx,"4",gx-8,top+4,"#344054",12,"right");
        label(ctx,"0",gx-8,gy+3,"#344054",12,"right");
        label(ctx,"3",gx,gy+14,"#344054",12,"center");
        label(ctx,"12",gx+gw,gy+14,"#344054",12,"center");
        label(ctx,"振動数 (×10¹⁴ Hz)",gx+gw*.5,gy+33,"#344054",12,"center");
        const plotX=f=>gx+(f-3)*gw/9, plotY=e=>gy-e*gh/4;
        if (r.threshold<=12) {
          const endEnergy=PLANCK*12e14/E_CHARGE-s.work;
          ctx.strokeStyle="#7c3aed";ctx.lineWidth=3;
          ctx.beginPath();ctx.moveTo(plotX(r.threshold),gy);ctx.lineTo(plotX(12),plotY(endEnergy));ctx.stroke();
        }
        const px=plotX(s.frequency);
        ctx.save();ctx.setLineDash([4,4]);ctx.strokeStyle="#b42318";ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(px,top);ctx.lineTo(px,gy);ctx.stroke();ctx.restore();
        if(r.emitted)dot(ctx,px,plotY(r.kinetic),6,"#dc4c45");
        label(ctx,r.emitted?"電子が放出される":"限界振動数未満",w*.73,44,r.emitted?"#087f5b":"#c2413b",w<440?14:16,"center");
      }
    };
  }

  function atomicSpectrumScenario() {
    return {
      title: "ボーア模型と水素原子スペクトル",
      subtitle: "エネルギー準位の遷移と光の波長",
      lead: "電子の遷移する準位を選び、準位差が放出光のエネルギーと波長を決めることを確かめます。",
      formula: "Eₙ = −13.6/n² eV\nΔE = hf = hc/λ",
      focus: "連続的な任意の色ではなく、決まった線スペクトルだけが現れます。",
      controls: [
        select("upper", "遷移前 n", "4", [["2", "n=2"], ["3", "n=3"], ["4", "n=4"], ["5", "n=5"], ["6", "n=6"]]),
        select("lower", "遷移後 n", "2", [["1", "n=1"], ["2", "n=2"], ["3", "n=3"], ["4", "n=4"], ["5", "n=5"]])
      ],
      calc(s) {
        const upper = Number(s.upper), lower = Number(s.lower);
        const valid = upper > lower;
        const delta = valid ? 13.6 * (1 / lower ** 2 - 1 / upper ** 2) : 0;
        const wavelength = valid ? PLANCK * LIGHT / (delta * E_CHARGE) * 1e9 : Infinity;
        const series = lower === 1 ? "ライマン系列" : lower === 2 ? "バルマー系列" : lower === 3 ? "パッシェン系列" : "赤外系列";
        return { upper, lower, valid, delta, wavelength, series, metrics: [
          metric("準位差 ΔE", valid ? `${fmt(delta)} eV` : "遷移不可"),
          metric("光の波長 λ", valid ? `${fmt(wavelength)} nm` : "—"),
          metric("系列", valid ? series : "n前 > n後を選択"),
          metric("観測域", !valid ? "—" : wavelength < 380 ? "紫外線" : wavelength <= 780 ? "可視光" : "赤外線")
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h, "#fbfdff");
        const left = 70, right = w * .56, top = 65, bottom = h - 65;
        for (let n = 1; n <= 6; n++) {
          const energy = -13.6 / n ** 2;
          const y = bottom - ((energy + 13.6) / 13.6) * (bottom - top);
          ctx.strokeStyle = n === r.upper || n === r.lower ? "#344054" : "#b8c2cf";
          ctx.lineWidth = n === r.upper || n === r.lower ? 3 : 1.5;
          ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke();
          label(ctx, `n=${n}  ${fmt(energy)} eV`, left + 5, y - 11, "#667085", 11);
        }
        if (r.valid) {
          const yU = bottom - ((-13.6 / r.upper ** 2 + 13.6) / 13.6) * (bottom - top);
          const yL = bottom - ((-13.6 / r.lower ** 2 + 13.6) / 13.6) * (bottom - top);
          arrow(ctx, right - 35, yU, right - 35, yL + 4, "#7c3aed", 4);
        }
        const specLeft = w * .64, specRight = w - 45, specY = h * .54;
        const gradient = ctx.createLinearGradient(specLeft, 0, specRight, 0);
        gradient.addColorStop(0, "#5b21b6"); gradient.addColorStop(.2, "#2563eb"); gradient.addColorStop(.42, "#10b981"); gradient.addColorStop(.68, "#facc15"); gradient.addColorStop(.82, "#f97316"); gradient.addColorStop(1, "#dc2626");
        ctx.fillStyle = "#111827"; ctx.fillRect(specLeft, specY - 42, specRight - specLeft, 84);
        if (r.valid && r.wavelength >= 380 && r.wavelength <= 780) {
          const x = specLeft + (r.wavelength - 380) / 400 * (specRight - specLeft);
          ctx.strokeStyle = wavelengthColor(r.wavelength); ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(x, specY - 36); ctx.lineTo(x, specY + 36); ctx.stroke();
        }
        ctx.fillStyle = gradient; ctx.fillRect(specLeft, specY + 60, specRight - specLeft, 12);
        label(ctx, r.valid ? `${fmt(r.wavelength)} nm` : "遷移条件を確認", (specLeft + specRight) / 2, specY - 65, "#344054", 15, "center");
      }
    };
  }

  function radioactiveScenario() {
    return {
      timeRelevant: true,
      compareFocus:()=> "残存核数",
      shareScale(a,b) {a.seconds=b.seconds=Math.max(a.seconds,b.seconds);},
      title: "放射性崩壊と半減期",
      subtitle: "指数関数的減少、残存核数、放射能",
      lead: "初期核数、半減期、経過時間を変え、確率的崩壊の集団平均が指数関数になることを確認します。",
      formula: "N = N₀(1/2)^(t/T₁/₂)\nA = λN,  λ = ln2/T₁/₂",
      focus: "半減期が何回経過したかで、残る割合を読めるようにします。",
      controls: [
        range("initial", "初期核数 N₀", 50, 1000, 50, 400, " 個"),
        range("halfLife", "半減期 T₁/₂", 1, 30, 1, 8, " s"),
        range("elapsed", "経過時間 t", 0, 100, 1, 24, " s")
      ],
      calc(s, t) {
        const shownTime = s.elapsed + t;
        const lambda = Math.log(2) / s.halfLife;
        const remaining = s.initial * Math.exp(-lambda * shownTime);
        const activity = lambda * remaining;
        const visual={seconds:Math.max(s.elapsed+s.halfLife*4,shownTime)};
        return { shownTime, remaining, activity, lambda, visual, metrics: [
          metric("表示時刻", `${fmt(shownTime)} s`), metric("残存核数", `${fmt(remaining, 1)} 個`),
          metric("残存割合", `${fmt(remaining / s.initial * 100, 1)} %`),
          metric("放射能 A", `${fmt(activity)} Bq`), metric("崩壊定数 λ", `${fmt(lambda)} s⁻¹`)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h);
        const left = 55, top = 55, pw = w * .58, ph = h - 120;
        const maxT = r.visual.seconds;
        axes(ctx, left, top, pw, ph, fmt(maxT)+" s", "N/N₀");
        label(ctx,"0",left,top+ph+18,"#475467",12);
        label(ctx,"経過時間 "+fmt(r.shownTime,2)+" s",left,top-18,"#344054",14);
        const pts = [];
        for (let i = 0; i <= 160; i++) {
          const tt = i / 160 * maxT;
          pts.push([left + i / 160 * pw, top + ph - Math.pow(.5, tt / s.halfLife) * ph]);
        }
        plot(ctx, pts, "#2364aa", 3);
        const mx = left + clamp(r.shownTime / maxT, 0, 1) * pw;
        const my = top + ph - clamp(r.remaining / s.initial, 0, 1) * ph;
        ctx.save();ctx.strokeStyle="#b42318";ctx.lineWidth=1.6;ctx.setLineDash([5,5]);
        ctx.beginPath();ctx.moveTo(mx,top);ctx.lineTo(mx,top+ph);ctx.stroke();ctx.restore();
        dot(ctx, mx, my, 7, "#dc4c45");
        const gridX = w * .69, gridY = 80, cols = 10;
        const count = Math.ceil(s.initial/10), visible = Math.round(r.remaining/10);
        const pitch=Math.min(19,(w-gridX-12)/10);
        for (let i = 0; i < count; i++) {
          const x = gridX + (i % cols) * pitch, y = gridY + Math.floor(i / cols) * pitch;
          dot(ctx, x, y, pitch*.34, i < visible ? "#7c3aed" : "#d0d5dd", null);
        }
        label(ctx, "1点で約10個", gridX + pitch*4, gridY + pitch*10+16, "#667085", 12, "center");
      }
    };
  }

  function nuclearScenario() {
    const reactions = {
      fusion: { name: "D + T → ⁴He + n", q: 17.6, left: ["²H", "³H"], right: ["⁴He", "n"] },
      fission: { name: "²³⁵U + n → 核分裂生成物", q: 200, left: ["²³⁵U", "n"], right: ["¹⁴¹Ba", "⁹²Kr", "3n"] },
      alpha: { name: "²³⁸U → ²³⁴Th + ⁴He", q: 4.27, left: ["²³⁸U"], right: ["²³⁴Th", "⁴He"] }
    };
    return {
      title: "核反応と結合エネルギー",
      subtitle: "質量欠損、放出エネルギー、核分裂・核融合",
      lead: "代表的な核反応を切り替え、わずかな質量差が大きなエネルギーへ変わることを比較します。",
      formula: "Q = Δmc²\n1 u c² = 931.5 MeV",
      focus: "反応前後で電荷数と質量数が保存されることを図で確認します。",
      controls: [
        select("reaction", "核反応", "fusion", [["fusion", "D-T核融合"], ["fission", "ウラン235核分裂"], ["alpha", "α崩壊"]]),
        range("events", "反応回数", 1, 100, 1, 10, " 回")
      ],
      calc(s) {
        const reaction = reactions[s.reaction];
        const total = reaction.q * s.events;
        const joule = total * 1e6 * E_CHARGE;
        const massDefect = reaction.q / 931.5;
        return { reaction, total, joule, massDefect, metrics: [
          metric("1反応のQ値", `${fmt(reaction.q)} MeV`), metric("質量欠損", `${fmt(massDefect)} u`),
          metric("合計エネルギー", `${fmt(total)} MeV`), metric("ジュール換算", `${fmt(joule)} J`)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h, "#fbfdff");
        label(ctx, r.reaction.name, w/2, 27, "#17202a", w<420?15:18, "center");
        const y=h*.41, spread=Math.min(w*.21,130), gap=Math.min(h*.115,53);
        const group=(names,x,color)=>{
          names.forEach((name,i)=>{
            const row=names.length===1 ? 0 : names.length===2 ? 2*i-1 : i===2 ? 0 : 2*i-1;
            const dx=names.length===3 && i===2 ? -.08*w : 0;
            drawNucleus(ctx,x+dx,y+row*gap,name,color,w<470||h<365 ? 20 : 26);
          });
        };
        group(r.reaction.left,w*.2,"#2f6fbd");
        group(r.reaction.right,w*.81,"#bd3535");
        arrow(ctx,w*.5-spread*.55,y,w*.5+spread*.55,y,"#7c3aed",4);
        label(ctx,"1回分",w*.5,y-23,"#5933a5",14,"center");
        label(ctx,fmt(r.reaction.q)+" MeV",w*.5,y+24,"#a24805",14,"center");
        const left=w*.1, width=w*.8;
        label(ctx,s.events+"回の合計　"+fmt(r.total)+" MeV",w*.5,h-64,"#96420b",15,"center");
        ctx.fillStyle="#e3e9f1"; ctx.fillRect(left,h-48,width,12);
        ctx.fillStyle="#c9610b"; ctx.fillRect(left,h-48,width*s.events/100,12);
        label(ctx,"0",left,h-18,"#475467",12);
        label(ctx,fmt(r.reaction.q*100)+" MeV（100回）",left+width,h-18,"#475467",12,"right");
      }
    };
  }

  function calorimetryScenario() {
    return {
      title: "熱量保存・比熱・相変化",
      subtitle: "混合後の温度、氷の融解、潜熱",
      lead: "温水と冷水の混合、または温水と氷の熱交換を切り替え、熱量保存から最終状態を求めます。",
      formula: "Q = mcΔT\n融解熱：Q = mL\n外部との熱交換なし：ΣQ = 0",
      focus: "相変化中は熱を受け取っても温度が0℃に保たれる場合があります。",
      controls: [
        select("mode", "実験", "mix", [["mix", "温水と冷水"], ["ice", "温水と氷"]]),
        range("m1", "温水の質量", 50, 500, 10, 200, " g"),
        range("t1", "温水の温度", 10, 90, 1, 60, " ℃"),
        range("m2", "冷水／氷の質量", 20, 300, 10, 100, " g"),
        range("waterT", "冷水の初期温度", 0, 30, 1, 10, " ℃"),
        range("iceT", "氷の初期温度", -20, 0, 1, -10, " ℃")
      ],
      available(s,key) {
        return key==="iceT" ? s.mode==="ice" : key!=="waterT" || s.mode==="mix";
      },
      calc(s) {
        const cw = 4.18, ci = 2.1, latent = 334;
        let finalT = 0, melted = 0, frozenWater = 0, stateText = "液体の水", qTransfer = 0;
        if (s.mode === "mix") {
          finalT = (s.m1 * cw * s.t1 + s.m2 * cw * s.waterT) / ((s.m1 + s.m2) * cw);
          qTransfer = Math.abs(s.m1 * cw * (s.t1 - finalT));
        } else {
          const iceT = s.iceT;
          const available = s.m1 * cw * s.t1;
          const warmIce = s.m2 * ci * (0 - iceT);
          const balanceAtZero = available - warmIce;
          if (balanceAtZero < 0) {
            const freezingNeeded = -balanceAtZero;
            if (freezingNeeded <= s.m1 * latent) {
              frozenWater = freezingNeeded / latent;
              finalT = 0;
              stateText = `水が${fmt(frozenWater)} g凍結`;
            } else {
              frozenWater = s.m1;
              finalT = (balanceAtZero + s.m1 * latent) / ((s.m1 + s.m2) * ci);
              stateText = "すべて氷";
            }
          } else if (balanceAtZero < s.m2 * latent) {
            finalT = 0;
            melted = balanceAtZero / latent;
            stateText = "氷と水が共存";
          } else {
            melted = s.m2;
            finalT = (balanceAtZero - s.m2 * latent) / ((s.m1 + s.m2) * cw);
            stateText = "氷はすべて融解";
          }
          qTransfer = finalT < 0
            ? s.m1 * cw * s.t1 + s.m1 * latent + s.m1 * ci * (0 - finalT)
            : s.m1 * cw * (s.t1 - finalT) + frozenWater * latent;
        }
        return { finalT, melted: Math.max(0, melted), frozenWater, stateText, qTransfer: qTransfer / 1000, metrics: [
          metric("最終温度", `${fmt(finalT)} ℃`), metric("移動した熱量", `${fmt(qTransfer / 1000)} kJ`),
          metric("融けた氷", s.mode === "ice" ? `${fmt(Math.max(0, melted))} g` : "—"),
          metric("最終状態", stateText)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h);
        const icy=s.mode==="ice", total=s.m1+s.m2;
        const samples=[
          ["温水",s.m1,s.t1,0], [icy?"氷":"冷水",s.m2,icy?s.iceT:s.waterT,icy?s.m2:0],
          ["混合後",total,r.finalT,icy?s.m2-r.melted+r.frozenWater:0]
        ];
        for (const [i,[name,mass,temp,ice]] of samples.entries()) {
          const x=w*(.04+i*.325), bw=w*.25, bh=h*.58, bottom=h*.78;
          const level=mass/800*bh, frozen=Math.max(0,ice)/800*bh;
          ctx.fillStyle="hsl("+clamp(205-temp*2.2,5,205)+" 65% 65%)";
          ctx.fillRect(x,bottom-level,bw,level);
          ctx.fillStyle="#d0ecff";ctx.fillRect(x,bottom-level,bw,frozen);
          ctx.strokeStyle="#667085";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,bottom-bh);ctx.lineTo(x,bottom);ctx.lineTo(x+bw,bottom);ctx.lineTo(x+bw,bottom-bh);ctx.stroke();
          label(ctx,name,x+bw/2,bottom+23,"#344054",13,"center");
          label(ctx,fmt(temp,1)+" ℃",x+bw/2,bottom-level-15,"#344054",13,"center");
        }
        label(ctx,"色は温度、高さは質量、薄い水色は氷",w/2,28,"#475467",13,"center");
      }
    };
  }

  function heatEngineScenario() {
    return {
      title: "熱機関とカルノー効率",
      subtitle: "吸熱、仕事、放熱、熱効率",
      lead: "高温熱源と低温熱源の温度を変え、どんな熱機関にも越えられないカルノー効率を確認します。",
      formula: "η = W/QH\nカルノー効率：ηmax = 1 − TC/TH\nQH = W + QC",
      focus: "受け取った熱をすべて仕事へ変換できない理由をエネルギー流で捉えます。",
      controls: [
        range("hot", "高温熱源 TH", 350, 1000, 10, 700, " K"),
        range("cold", "低温熱源 TC", 200, 340, 10, 300, " K"),
        range("heat", "吸収熱 QH", 100, 2000, 50, 1000, " J"),
        range("fraction", "カルノー効率に対する達成率", 20, 100, 5, 70, "%")
      ],
      calc(s) {
        const etaMax = Math.max(0, 1 - s.cold / s.hot);
        const eta = etaMax * s.fraction / 100;
        const work = s.heat * eta, rejected = s.heat - work;
        return { etaMax, eta, work, rejected, metrics: [
          metric("カルノー効率", `${fmt(etaMax * 100, 1)} %`), metric("実際の効率", `${fmt(eta * 100, 1)} %`),
          metric("仕事 W", `${fmt(work)} J`), metric("放出熱 QC", `${fmt(rejected)} J`),
          metric("エネルギー収支", `${fmt(s.heat)} = ${fmt(work)} + ${fmt(rejected)} J`)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h, "#fbfdff");
        const x=w*.23, bw=w*.55, rows=[["吸収熱",s.heat,"#c2413b"],["仕事",r.work,"#087f5b"],["放出熱",r.rejected,"#2364aa"]];
        rows.forEach(([name,value,color],i)=>{
          const y=h*(.29+.19*i);
          label(ctx,name,x-12,y,color,14,"right");ctx.fillStyle=color;ctx.fillRect(x,y-10,bw*value/2000,20);
          label(ctx,fmt(value,1)+" J",x,y+23,color,12);
        });
        label(ctx,"吸収熱が仕事と放出熱に分かれる",w/2,30,"#344054",15,"center");
      }
    };
  }

  function standingWaveScenario() {
    return {
      timeRelevant: true,
      title: "弦の定常波",
      subtitle: "両端固定弦の固有振動、節、腹",
      lead: "弦長、張力、線密度、振動モードを変え、固有振動数と節・腹の位置を確認します。",
      formula: "v = √(T/μ)\nfₙ = nv/(2L)\ny = A sin(nπx/L) cos(2πfₙt)",
      focus: "弦長の中に半波長が整数個入るときだけ定常波が成立します。",
      controls: [
        range("length", "弦長 L", 0.5, 3, 0.1, 1.5, " m"),
        range("tension", "張力 T", 10, 200, 5, 80, " N"),
        range("density", "線密度 μ", 1, 20, 1, 5, " g/m"),
        range("mode", "振動モード n", 1, 6, 1, 3, "")
      ],
      calc(s) {
        const speed = Math.sqrt(s.tension / (s.density / 1000));
        const frequency = s.mode * speed / (2 * s.length);
        const wavelength = 2 * s.length / s.mode;
        return { speed, frequency, wavelength, metrics: [
          metric("波の速さ", `${fmt(speed)} m/s`), metric("固有振動数", `${fmt(frequency)} Hz`),
          metric("波長", `${fmt(wavelength)} m`), metric("節の数", `${s.mode + 1}`), metric("腹の数", `${s.mode}`)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h);
        // The endpoints share a 0–3 m scale, including both comparison views.
        const px = (w - 64) / 3, left = 32, right = left + s.length * px;
        const cy = h * .47, amplitude = h * .215, narrow = w < 475;
        const phase = Math.cos(TAU * r.frequency * t * .08);
        label(ctx, "L = " + fmt(s.length) + " m　　n = " + s.mode, w/2, 24, "#174b85", 17, "center");
        label(ctx, "λ = " + fmt(r.wavelength) + " m　　f = " + fmt(r.frequency) + " Hz", w/2, 48, "#345574", 14, "center");
        plot(ctx, [[left,cy],[right,cy]], "#94a3b8", 1.5);
        const curve = (scale) => Array.from({length:261}, (_,i) => {
          const u = i / 260;
          return [left + u*(right-left), cy - amplitude * Math.sin(s.mode*Math.PI*u) * scale];
        });
        ctx.save(); ctx.setLineDash([5,5]);
        for (const side of [1,-1]) plot(ctx,curve(side),"#93b5da",1.5);
        ctx.restore();
        plot(ctx,curve(phase),"#155aa8",3);
        for (const x of [left,right]) {
          ctx.fillStyle="#344054"; ctx.fillRect(x === left ? x-8 : x,cy-29,8,58);
        }
        for (let n=0;n<=s.mode;n++) {
          const x=left+n/s.mode*(right-left);
          dot(ctx,x,cy,Math.min(5,(right-left)/s.mode*.27),"#ce392c");
        }
        const base = h-55;
        plot(ctx, [[left,base],[left+3*px,base]],"#64748b",1);
        plot(ctx, [[left,base-8],[right,base-8]],"#2364aa",4);
        for (let i=0;i<=6;i++) {
          const x=left+px*i/2;
          plot(ctx,[[x,base],[x,base+7]],"#64748b",1.5);
          if (!narrow || i%2===0) label(ctx,String(i/2),x,base+18,"#344054",13,"center");
        }
        label(ctx,"距離 (m)　　赤い点は節　　破線は最大変位",w/2,h-13,"#344054",narrow?12:14,"center");
      }
    };
  }

  function dopplerScenario() {
    return {
      timeRelevant: true,
      title: "ドップラー効果",
      subtitle: "斜め見下ろしの疑似球面波・独立した速度",
      lead: "左の音源と右の観測者を、それぞれ右向き正の速度で動かします。波面は教材用にゆっくり発生しますが、前後の縮み・広がりの比は物理量のままです。",
      formula: "右側の観測者：f′ = f(c−vO)/(c−vS)\n右側波長 λR = (c−vS)/f、左側波長 λL = (c+vS)/f",
      focus: "楕円の疑似球面波を追います。音源が右へ動けば右側の波面は密に、左側は疎になります。緑の輪は観測者が代表波面を受信した瞬間です。",
      controls: [
        range("frequency", "音源振動数", 200, 1000, 10, 440, " Hz"),
        range("sound", "音速", 300, 360, 1, 340, " m/s"),
        range("sourceSpeed", "音源速度 vS（右を＋）", -80, 80, 2, 30, " m/s"),
        range("observerSpeed", "観測者速度 vO（右を＋）", -80, 80, 2, -10, " m/s"),
        range("visualRate", "教材用の波面発生", .8, 3.5, .1, 1.8, " 回/s")
      ],
      calc(s) {
        const observed = s.frequency * (s.sound - s.observerSpeed) / (s.sound - s.sourceSpeed);
        const rightWave = (s.sound - s.sourceSpeed) / s.frequency;
        const leftWave = (s.sound + s.sourceSpeed) / s.frequency;
        return { observed, rightWave, leftWave, metrics: [
          metric("観測振動数", `${fmt(observed)} Hz`), metric("変化率", `${fmt((observed / s.frequency - 1) * 100, 1)} %`),
          metric("右側波長", `${fmt(rightWave)} m`), metric("左側波長", `${fmt(leftWave)} m`), metric("表示用波面", `${fmt(s.visualRate, 1)} 回/s`)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h, "#fbfdff");
        const left=30, scale=(w-2*left)/20, baseY=h*.73;
        const originS=5.1, originO=14.8, period=1/s.visualRate;
        // A displayed cycle represents many acoustic cycles. Use one spatial
        // conversion for all three velocities so that spacing also responds to f.
        const c=4.6*(s.sound/340)*(440/s.frequency);
        const vs=c*s.sourceSpeed/s.sound, vo=c*s.observerSpeed/s.sound;
        const untilEdge=(origin,velocity) => velocity>0 ? (19-origin)/velocity :
          velocity<0 ? (1-origin)/velocity : Infinity;
        const duration=Math.min(12,untilEdge(originS,vs),untilEdge(originO,vo),
          (originO-originS-2)/Math.max(.001,vs-vo,vs,-vo));
        const time=t%duration;
        const xPos=m=>left+m*scale;
        const source=originS+vs*time, observer=originO+vo*time;
        const sx=xPos(source), ox=xPos(observer);
        const blue="#2364aa", green="#087f5b", red="#c2413b";
        const spacingR=(c-vs)*period;
        const phase=time%period;
        function comparison(y, name, sourceV, observerV) {
          const src=originS+sourceV*time, obs=originO+observerV*time;
          const lineY=y+18, rightSpacing=(c-sourceV)*period;
          label(ctx,name,left,y,"#344054",12,"left");
          const frequency=s.frequency*(c-observerV)/(c-sourceV);
          label(ctx,fmt(frequency,1)+" Hz",w-left,y,green,12,"right");
          ctx.strokeStyle="#cbd5e1";ctx.beginPath();ctx.moveTo(left,lineY);ctx.lineTo(w-left,lineY);ctx.stroke();
          for(const side of [-1,1]) {
            const step=(c-side*sourceV)*period;
            for(let dist=(phase/period)*step;dist<=20;dist+=step) {
              const m=src+side*dist;
              if(m<0 || m>20) break;
              const px=xPos(m);
              ctx.strokeStyle=blue;ctx.beginPath();ctx.moveTo(px,lineY-5);ctx.lineTo(px,lineY+5);ctx.stroke();
            }
          }
          const gap=(obs-src)/rightSpacing-phase/period;
          const hit=Math.abs(gap-Math.round(gap))<.15;
          dot(ctx,xPos(src),lineY,5,red); dot(ctx,xPos(obs),lineY,hit?8:5,green);
        }
        comparison(20,"音源だけ動かす",vs,0);
        comparison(66,"観測者だけ動かす",0,vo);
        label(ctx,"設定した両者の運動",w/2,125,"#344054",15,"center");
        label(ctx,"左 λ "+fmt(r.leftWave)+" m　｜　右 λ "+fmt(r.rightWave)+" m",w/2,149,blue,13,"center");
        ctx.save();
        ctx.beginPath();ctx.rect(0,166,w,h-166);ctx.clip();
        ctx.strokeStyle="#d5dde8";ctx.lineWidth=1;
        for(let m=0;m<=20;m+=2) {
          ctx.beginPath();ctx.moveTo(xPos(m)-16,baseY+27);ctx.lineTo(xPos(m)+16,baseY-27);ctx.stroke();
        }
        for(let row=-2;row<=2;row++) {
          ctx.beginPath();ctx.moveTo(left+row*8,baseY-row*13.5);ctx.lineTo(w-left+row*8,baseY-row*13.5);ctx.stroke();
        }
        // Include waves emitted before t=0 so spacing is visible even while paused.
        const maxAge=23/(c-Math.abs(vs));
        for(let wave=Math.floor((time-maxAge)/period);wave<=Math.floor(time/period);wave++) {
          const emitted=wave*period, radius=c*(time-emitted)*scale;
          if(radius<1) continue;
          ctx.strokeStyle="rgba(35,100,170,.55)";ctx.lineWidth=2;ctx.beginPath();
          ctx.ellipse(xPos(originS+vs*emitted),baseY,radius,.32*radius,0,0,TAU);ctx.stroke();
        }
        const gap=(observer-source)/spacingR-phase/period;
        if(Math.abs(gap-Math.round(gap))<.14) {
          ctx.strokeStyle=green;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(ox,baseY,20,9,0,0,TAU);ctx.stroke();
          label(ctx,"受信",ox,baseY-63,green,13,"center");
        }
        dot(ctx,sx,baseY,13,red);dot(ctx,sx,baseY,4,"#fff");
        ctx.fillStyle=green;ctx.fillRect(ox-6,baseY-13,12,23);dot(ctx,ox,baseY-19,7,green);
        for (const [x,speed,name,color] of [[sx,s.sourceSpeed,"音源",red],[ox,s.observerSpeed,"観測者",green]]) {
          if(speed) arrow(ctx,x,baseY-39,x+Math.sign(speed)*(12+.23*Math.abs(speed)),baseY-39,color,2);
          label(ctx,name+(speed===0?"（静止）":speed>0?" →":" ←"),x,baseY+27,color,12,"center");
        }
        ctx.restore();
        label(ctx,"青の波面が緑の観測者に届くと点灯",w/2,h-16,green,12,"center");
      }
    };
  }

  function beatsScenario() {
    return {
      timeRelevant: true,
      title: "うなり",
      subtitle: "近い2振動数の重ね合わせと振幅包絡線",
      lead: "2つの純音の振動数を近づけたり離したりして、うなりの回数が振動数差に一致することを確かめます。",
      formula: "y = A sin(2πf₁t) + A sin(2πf₂t)\nうなり振動数 fbeat = |f₁−f₂|",
      focus: "速い振動と、ゆっくり変わる包絡線を区別して読みます。",
      controls: [
        range("f1", "振動数 f₁", 200, 600, 1, 440, " Hz"),
        range("f2", "振動数 f₂", 200, 600, 1, 444, " Hz"),
        range("amplitude", "各波の振幅", 0.2, 1, 0.1, 0.7, "")
      ],
      calc(s) {
        const beat = Math.abs(s.f1 - s.f2), carrier = (s.f1 + s.f2) / 2;
        return { beat, carrier, metrics: [
          metric("うなり振動数", `${fmt(beat)} Hz`), metric("1秒間のうなり", `${fmt(beat)} 回`),
          metric("平均振動数", `${fmt(carrier)} Hz`), metric("うなり周期", beat ? `${fmt(1 / beat)} s` : "∞")
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h);
        const left = 55, right = w - 35, cy = h / 2;
        ctx.strokeStyle = "#98a2b3"; ctx.beginPath(); ctx.moveTo(left, cy); ctx.lineTo(right, cy); ctx.stroke();
        const wave = [], upper = [], lower = [];
        for (let i = 0; i <= 420; i++) {
          const tt = i / 420 * 1.2;
          const fast = Math.sin(TAU * s.f1 * tt + t) + Math.sin(TAU * s.f2 * tt + t);
          const envelope = 2 * s.amplitude * Math.abs(Math.cos(Math.PI * (s.f1 - s.f2) * tt));
          const x = left + i / 420 * (right - left);
          wave.push([x, cy - fast * s.amplitude * h * .14]);
          upper.push([x, cy - envelope * h * .14]); lower.push([x, cy + envelope * h * .14]);
        }
        plot(ctx, upper, "#dc4c45", 2); plot(ctx, lower, "#dc4c45", 2); plot(ctx, wave, "#2364aa", 2);
        label(ctx, `|f₁−f₂| = ${fmt(r.beat)} Hz`, w / 2, 45, "#17202a", 17, "center");
      }
    };
  }

  function refractionScenario() {
    return {
      title: "光の屈折と全反射",
      subtitle: "スネルの法則、臨界角、光路",
      lead: "2つの媒質の屈折率と入射角を変え、屈折角または全反射への切り替わりを観察します。",
      formula: "n₁ sinθ₁ = n₂ sinθ₂\n臨界角：sinθc = n₂/n₁  (n₁>n₂)",
      focus: "屈折率の大きい媒質から小さい媒質へ進む場合だけ全反射が起こります。",
      controls: [
        range("n1", "上側媒質 n₁", 1, 2.5, 0.05, 1.5, ""),
        range("n2", "下側媒質 n₂", 1, 2.5, 0.05, 1, ""),
        range("angle", "入射角 θ₁", 0, 85, 1, 50, "°")
      ],
      calc(s) {
        const ratio = s.n1 / s.n2 * Math.sin(rad(s.angle));
        const tir = ratio > 1;
        const theta2 = tir ? NaN : Math.asin(ratio) * 180 / Math.PI;
        const critical = s.n1 > s.n2 ? Math.asin(s.n2 / s.n1) * 180 / Math.PI : NaN;
        return { tir, theta2, critical, metrics: [
          metric("屈折角 θ₂", tir ? "全反射" : `${fmt(theta2, 1)}°`),
          metric("臨界角 θc", Number.isFinite(critical) ? `${fmt(critical, 1)}°` : "なし"),
          metric("状態", tir ? "全反射" : s.angle === 0 ? "垂直入射" : "屈折"),
          metric("sinθ₂", tir ? "> 1（屈折不可）" : fmt(Math.sin(rad(theta2))))
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h);
        const boundary = h / 2, cx = w / 2;
        ctx.fillStyle = "rgba(107,182,232,.16)"; ctx.fillRect(0, boundary, w, h - boundary);
        ctx.strokeStyle = "#344054"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, boundary); ctx.lineTo(w, boundary); ctx.stroke();
        ctx.setLineDash([6, 6]); ctx.strokeStyle = "#98a2b3"; ctx.beginPath(); ctx.moveTo(cx, 45); ctx.lineTo(cx, h - 45); ctx.stroke(); ctx.setLineDash([]);
        const length = Math.min(w, h) * .38;
        const inc = rad(s.angle);
        const sx = cx - Math.sin(inc) * length, sy = boundary - Math.cos(inc) * length;
        arrow(ctx, sx, sy, cx, boundary, "#dc4c45", 4);
        if (r.tir) {
          const ex = cx + Math.sin(inc) * length, ey = boundary - Math.cos(inc) * length;
          arrow(ctx, cx, boundary, ex, ey, "#7c3aed", 4);
        } else {
          const out = rad(r.theta2);
          const ex = cx + Math.sin(out) * length, ey = boundary + Math.cos(out) * length;
          arrow(ctx, cx, boundary, ex, ey, "#2364aa", 4);
          const rx = cx + Math.sin(inc) * length * .65, ry = boundary - Math.cos(inc) * length * .65;
          arrow(ctx, cx, boundary, rx, ry, "rgba(124,58,237,.55)", 2);
        }
        label(ctx, `n₁ = ${fmt(s.n1, 2)}`, 28, 35, "#344054", 14);
        label(ctx, `n₂ = ${fmt(s.n2, 2)}`, 28, boundary + 28, "#344054", 14);
        label(ctx, r.tir ? "全反射" : `θ₂ = ${fmt(r.theta2, 1)}°`, w - 35, 35, r.tir ? "#c2413b" : "#2364aa", 17, "right");
      }
    };
  }

  function forceMotionScenario() {
    return {
      timeRelevant: true,
      title: "力と運動方程式",
      subtitle: "自由物体図、合力、加速度、速度・位置",
      lead: "台車に働く力を変え、自由物体図と運動グラフを同じ時間軸で読みます。",
      formula: "ΣF = ma\nf = μmg\nv = v₀ + at,  x = x₀ + v₀t + ½at²",
      focus: "物体の進行方向ではなく、合力の方向が加速度の方向になります。",
      controls: [
        range("mass", "台車の質量", 0.5, 10, 0.5, 3, " kg"),
        range("force", "加える力", -50, 50, 1, 20, " N"),
        range("friction", "動摩擦係数", 0, 0.8, 0.05, 0.2, ""),
        range("v0", "初速度", -10, 10, 0.5, 0, " m/s")
      ],
      calc(s, t) {
        const frictionMag = s.friction * s.mass * G;
        const time = t % 8;
        const steps = Math.max(1, Math.ceil(time / .01));
        const dt = time / steps;
        let velocity = s.v0, position = 0;
        for (let i = 0; i < steps; i++) {
          const friction = Math.abs(velocity) < 1e-7
            ? -clamp(s.force, -frictionMag, frictionMag)
            : -Math.sign(velocity) * frictionMag;
          const acceleration = (s.force + friction) / s.mass;
          const nextVelocity = velocity + acceleration * dt;
          position += velocity * dt + .5 * acceleration * dt ** 2;
          if (velocity * nextVelocity < 0 && Math.abs(s.force) <= frictionMag) velocity = 0;
          else velocity = nextVelocity;
        }
        const friction = Math.abs(velocity) < 1e-7
          ? -clamp(s.force, -frictionMag, frictionMag)
          : -Math.sign(velocity) * frictionMag;
        const net = s.force + friction;
        const acceleration = net / s.mass;
        return { frictionMag, friction, net, acceleration, time, velocity, position, metrics: [
          metric("合力 ΣF", `${fmt(net)} N`), metric("加速度 a", `${fmt(acceleration)} m/s²`),
          metric("時刻", `${fmt(time)} s`), metric("速度", `${fmt(velocity)} m/s`),
          metric("位置変化", `${fmt(position)} m`), metric("摩擦力（符号付き）", `${fmt(friction)} N`)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h, "#fbfdff");
        const ground = h * .62;
        ctx.strokeStyle = "#667085"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(30, ground); ctx.lineTo(w - 30, ground); ctx.stroke();
        const x = w * .5 + clamp(r.position, -30, 30) / 30 * Math.max(0,w*.5-92);
        ctx.fillStyle = "#2364aa"; ctx.fillRect(x - 65, ground - 70, 130, 52);
        dot(ctx, x - 42, ground - 10, 14, "#344054"); dot(ctx, x + 42, ground - 10, 14, "#344054");
        const forceScale = Math.min(120,x-24,w-x-24,Math.abs(s.force)*3);
        arrow(ctx, x, ground - 85, x + Math.sign(s.force || 1) * forceScale, ground - 85, "#dc4c45", 4);
        const frictionScale = Math.min(100,x-20,w-x-20,Math.abs(r.friction)*3);
        if (frictionScale > 0) arrow(ctx, x, ground - 35, x + Math.sign(r.friction) * frictionScale, ground - 35, "#b45309", 3);
        arrow(ctx, x, ground - 70, x, ground - 150, "#087f5b", 3);
        arrow(ctx, x, ground - 20, x, ground + 60, "#7c3aed", 3);
        label(ctx, "F", x + Math.sign(s.force || 1) * (forceScale + 15), ground - 85, "#dc4c45", 14, "center");
        label(ctx, "N", x + 14, ground - 150, "#087f5b", 14); label(ctx, "mg", x + 14, ground + 58, "#7c3aed", 14);
        label(ctx, `a = ${fmt(r.acceleration)} m/s²`, w / 2, 24, "#17202a", 16, "center");
        const vLen=w*.36*Math.tanh(r.velocity/12);
        arrow(ctx,w*.5,h-41,w*.5+vLen,h-41,"#007797",4);
        dot(ctx,w*.5,h-41,4,"#007797");
        label(ctx,"速度  "+fmt(r.velocity)+" m/s",w/2,h-17,"#095d77",14,"center");
      }
    };
  }

  function mechanicalEnergyScenario() {
    return {
      timeRelevant: true,
      title: "力学的エネルギーと摩擦",
      subtitle: "位置・運動エネルギー、仕事、散逸",
      lead: "斜面を下る物体について、位置エネルギーが運動エネルギーと摩擦による熱へ移る様子を追います。",
      formula: "E = K + U = ½mv² + mgh\n摩擦の仕事 Wf = −ΔEmechanical",
      focus: "摩擦がある場合も、熱を含めた全エネルギーは保存されます。",
      controls: [
        range("mass", "質量 m", 0.5, 10, 0.5, 2, " kg"),
        range("height", "初期高さ h", 0.5, 10, 0.5, 5, " m"),
        range("speed", "初速度 v₀", 0, 10, 0.5, 1, " m/s"),
        range("loss", "摩擦による損失率", 0, 80, 5, 20, "%")
      ],
      calc(s, t) {
        const initialK = .5 * s.mass * s.speed ** 2;
        const initialU = s.mass * G * s.height;
        const total = initialK + initialU;
        const lost = total * s.loss / 100;
        const bottomK = total - lost;
        const bottomV = Math.sqrt(Math.max(0, 2 * bottomK / s.mass));
        const progress = (1 - Math.cos((t % 6) / 6 * Math.PI)) / 2;
        const currentU = initialU * (1 - progress);
        const thermal = lost * progress;
        const currentK = total - currentU - thermal;
        return { initialK, initialU, total, lost, bottomK, bottomV, progress, currentU, currentK, thermal, metrics: [
          metric("初期全エネルギー", `${fmt(total)} J`), metric("現在の位置E", `${fmt(currentU)} J`),
          metric("現在の運動E", `${fmt(currentK)} J`), metric("熱への変換", `${fmt(thermal)} J`),
          metric("最下点の速さ", `${fmt(bottomV)} m/s`)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h);
        const x1=w*.10,y1=h*(.68-.05*s.height),x2=w*.65,y2=h*.68;
        ctx.strokeStyle = "#667085"; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(w - 40, y2); ctx.stroke();
        const x = x1 + (x2 - x1) * r.progress, y = y1 + (y2 - y1) * r.progress;
        ctx.save(); ctx.translate(x, y - 18); ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
        const half=12+5*Math.sqrt(s.mass); ctx.fillStyle = "#2364aa"; ctx.fillRect(-half, -18, half*2, 36); ctx.restore();
        const barX=w*.71, slot=w*.091, base=h*.78, maxH=h*.5, total=Math.max(r.total,1);
        const values = [["位置", r.currentU, "#2f6fbd"], ["運動", r.currentK, "#087f5b"], ["熱", r.thermal, "#dc4c45"]];
        values.forEach(([name, value, color], i) => {
          const bh = value / total * maxH;
          ctx.fillStyle = color; ctx.fillRect(barX + i * slot, base - bh, slot*.65, bh);
          label(ctx, name, barX + i * slot+slot*.33, base + 20, "#344054", 12, "center");
        });
        label(ctx,w<510?"現在":"現在のエネルギー", w*.82, h*.15, "#17202a", 15, "center");
        label(ctx,"最下点で熱になる割合  "+s.loss+"%",w*.06,h*.82,"#9f362c",w<440?12:14);
        ctx.fillStyle="#e2e8f0";ctx.fillRect(w*.06,h*.86,w*.53,10);
        ctx.fillStyle="#c23f36";ctx.fillRect(w*.06,h*.86,w*.53*s.loss/100,10);
        label(ctx,"熱 "+fmt(r.lost)+" J",w*.06,h*.94,"#9f362c",13);
      }
    };
  }

  function rigidRotationScenario() {
    const factors = { disk: ["円板", .5], ring: ["輪", 1], sphere: ["球", .4], rod: ["棒（中心軸）", 1 / 12] };
    return {
      timeRelevant: true,
      title: "剛体の回転運動",
      subtitle: "慣性モーメント、トルク、角加速度",
      lead: "同じ質量と大きさでも、質量分布によって回転しにくさが変わることを比較します。",
      formula: "τ = Iα\nI = kMR²\nω = ω₀ + αt",
      focus: "紫の矢印はトルク、棒は角加速度の向きと大きさです。棒の長さは大きな値ほど縮めて表示します。",
      controls: [
        select("shape", "剛体", "disk", [["disk", "一様円板"], ["ring", "薄い輪"], ["sphere", "一様球"], ["rod", "棒（中心軸）"]]),
        range("mass", "質量 M", 0.5, 10, 0.5, 3, " kg"),
        range("radius", "半径／棒の長さ R", 0.2, 2, 0.1, 0.8, " m"),
        range("torque", "トルク τ", -20, 20, 1, 8, " N·m")
      ],
      calc(s, t) {
        const factor = factors[s.shape][1];
        const inertia = factor * s.mass * s.radius ** 2;
        const alpha = s.torque / inertia;
        const time = t % 8;
        const omega = alpha * time;
        const angle = .5 * alpha * time ** 2;
        return { factor, inertia, alpha, omega, angle, shapeName: factors[s.shape][0], metrics: [
          metric("慣性モーメント I", `${fmt(inertia)} kg·m²`), metric("角加速度 α", `${fmt(alpha)} rad/s²`),
          metric("角速度 ω", `${fmt(omega)} rad/s`), metric("回転角", `${fmt(angle)} rad`),
          metric("係数 k", fmt(factor))
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h, "#fbfdff");
        const cx=w/2, cy=h*.48, radius=Math.min(w,h)*(.045+.106*s.radius);
        // A fixed signed scale in the footer shows the response before playback.
        label(ctx, r.shapeName + "　M = " + fmt(s.mass) + " kg", cx, 22, "#344054", 16, "center");
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(-r.angle);
        if (s.shape === "rod") {
          ctx.fillStyle = "#2364aa"; ctx.fillRect(-radius, -18, radius * 2, 36);
        } else {
          ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU);
          ctx.fillStyle = s.shape === "ring" ? "transparent" : "rgba(35,100,170,.22)"; ctx.fill();
          ctx.strokeStyle = "#2364aa"; ctx.lineWidth = s.shape === "ring" ? 16 : 4; ctx.stroke();
          if (s.shape === "sphere") {
            ctx.strokeStyle = "rgba(35,100,170,.55)"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(0, 0, radius, radius * .35, 0, 0, TAU); ctx.stroke();
          }
        }
        ctx.strokeStyle = "#dc4c45"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(radius * .85, 0); ctx.stroke();
        ctx.restore();
        dot(ctx, cx, cy, 8, "#17202a");
        const dir = Math.sign(s.torque);
        if (dir) {
          const length = radius+20, end = -Math.PI/2 - dir * (0.4 + Math.abs(s.torque)*.105);
          ctx.strokeStyle = "#7c3aed"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(cx,cy,length,-Math.PI/2,end,dir>0); ctx.stroke();
          const x=cx+length*Math.cos(end), y=cy+length*Math.sin(end);
          arrow(ctx,x-dir*12*Math.sin(end),y+dir*12*Math.cos(end),x,y,"#7c3aed",3);
        }
        // Preserve direction and sensitivity over the full range of angular accelerations.
        const meter = Math.sign(r.alpha)*Math.log1p(Math.abs(r.alpha))/Math.log1p(12000);
        const lineY = h - 35;
        plot(ctx,[[w*.12,lineY],[w*.88,lineY]],"#cbd5e1",7);
        plot(ctx,[[cx,lineY],[cx+w*.38*meter,lineY]],"#7c3aed",7);
        plot(ctx,[[cx,lineY-7],[cx,lineY+7]],"#334155",2);
        label(ctx,"α = " + fmt(r.alpha) + " rad/s²",cx,h-13,"#5921a4",15,"center");
        label(ctx,"−",w*.07,lineY,"#344054",15,"center");
        label(ctx,"＋",w*.93,lineY,"#344054",15,"center");
      }
    };
  }

  function collision2DScenario() {
    return {
      timeRelevant: true,
      title: "二次元衝突",
      subtitle: "運動量ベクトル、反発係数、衝突後速度",
      lead: "2つの球の質量、速さ、ずれ、反発係数を変え、斜め衝突でも運動量ベクトルが保存されることを確認します。",
      formula: "m₁v₁ + m₂v₂ = m₁v₁′ + m₂v₂′\n法線方向：vrel′ = −e vrel",
      focus: "接触面の法線方向だけが衝撃力で変わり、接線方向は保たれます。",
      controls: [
        range("m1", "球1の質量", 0.5, 5, 0.5, 2, " kg"),
        range("m2", "球2の質量", 0.5, 5, 0.5, 1, " kg"),
        range("v1", "球1の速さ", 1, 10, 0.5, 6, " m/s"),
        range("v2", "球2の速さ", 0, 8, 0.5, 2, " m/s"),
        range("impact", "衝突のずれ", -0.8, 0.8, 0.1, 0.4, " R"),
        range("restitution", "反発係数 e", 0, 1, 0.05, 0.8, "")
      ],
      calc(s, t) {
        const nx = Math.sqrt(Math.max(0.01, 1 - s.impact ** 2)), ny = s.impact;
        const relDot = (s.v1 + s.v2) * nx;
        const impulse = -(1 + s.restitution) * relDot / (1 / s.m1 + 1 / s.m2);
        const a = { x: s.v1 + impulse * nx / s.m1, y: impulse * ny / s.m1 };
        const b = { x: -s.v2 - impulse * nx / s.m2, y: -impulse * ny / s.m2 };
        const pBefore = s.m1 * s.v1 - s.m2 * s.v2;
        const pAfterX = s.m1 * a.x + s.m2 * b.x;
        const pAfterY = s.m1 * a.y + s.m2 * b.y;
        const keBefore = .5 * s.m1 * s.v1 ** 2 + .5 * s.m2 * s.v2 ** 2;
        const keAfter = .5 * s.m1 * (a.x ** 2 + a.y ** 2) + .5 * s.m2 * (b.x ** 2 + b.y ** 2);
        return { nx, ny, impulse, a, b, pBefore, pAfterX, pAfterY, keBefore, keAfter, phase: (t % 8) / 8, metrics: [
          metric("球1の衝突後速度", `(${fmt(a.x)}, ${fmt(a.y)}) m/s`),
          metric("球2の衝突後速度", `(${fmt(b.x)}, ${fmt(b.y)}) m/s`),
          metric("衝突前の全運動量", `${fmt(pBefore)} kg·m/s`),
          metric("衝突後の全運動量", `(${fmt(pAfterX)}, ${fmt(pAfterY)}) kg·m/s`),
          metric("運動E比", `${fmt(keAfter / keBefore * 100, 1)} %`)
        ] };
      },
      draw(ctx, w, h, s, t, r) {
        clearStage(ctx, w, h);
        const cy=h*.5, collisionX=w*.5, radius=Math.min(25,w*.042);
        // Allow for the longest outgoing vector at e=1. The approach stays
        // in exactly the same place as the restitution coefficient changes.
        const exchange=2*(s.v1+s.v2)*r.nx/(s.m1+s.m2);
        const vx=Math.max(9,s.v1,s.v2,Math.abs(s.v1-exchange*s.m2*r.nx),Math.abs(exchange*s.m1*r.nx-s.v2));
        const vy=Math.max(7,exchange*Math.max(s.m1,s.m2)*Math.abs(r.ny));
        const scale=Math.min((w*.45-radius)/(1.5*vx),(h*.32-radius)/(1.5*vy));
        const dt=(r.phase-.5)*2;
        const vaX=dt<0?s.v1:r.a.x, vbX=dt<0?-s.v2:r.b.x;
        const ax=collisionX-radius*r.nx+vaX*dt*scale, bx=collisionX+radius*r.nx+vbX*dt*scale;
        const ay=cy-radius*r.ny+(dt<0?0:r.a.y*dt*scale), by=cy+radius*r.ny+(dt<0?0:r.b.y*dt*scale);
        dot(ctx, ax, ay, radius, "#2f6fbd"); dot(ctx, bx, by, radius, "#dc4c45");
        label(ctx, `● m₁=${fmt(s.m1)} kg`, w*.25, 49, "#235495", 13, "center");
        label(ctx, `● m₂=${fmt(s.m2)} kg`, w*.75, 49, "#a13336", 13, "center");
        const va = r.phase < .5 ? {x:s.v1,y:0} : r.a, vb = r.phase < .5 ? {x:-s.v2,y:0} : r.b;
        arrow(ctx, ax, ay, ax + va.x * scale*.5, ay + va.y * scale*.5, "#087f5b", 3);
        arrow(ctx, bx, by, bx + vb.x * scale*.5, by + vb.y * scale*.5, "#7c3aed", 3);
        ctx.setLineDash([6, 5]); ctx.strokeStyle = "#98a2b3"; ctx.beginPath(); ctx.moveTo(collisionX - r.nx * 80, cy - r.ny * 80); ctx.lineTo(collisionX + r.nx * 80, cy + r.ny * 80); ctx.stroke(); ctx.setLineDash([]);
        label(ctx, r.phase < .5 ? "衝突前" : "衝突後", w/2, 25, "#17202a", 17, "center");
        if (dt<0) {
          ctx.setLineDash([5,4]);
          for (const [sign,velocity,color] of [[-1,r.a,"#2364aa"],[1,r.b,"#bd3535"]]) {
            const x=collisionX+sign*radius*r.nx, y=cy+sign*radius*r.ny;
            arrow(ctx,x,y,x+velocity.x*scale,y+velocity.y*scale,color,2);
          }
          ctx.setLineDash([]);
          label(ctx,"破線は衝突後の進路予測　e = "+fmt(s.restitution),w/2,h-20,"#334761",13,"center");
        }
      }
    };
  }

  function drawCircuitPair(ctx,w,h,s,r,capacitors) {
    const left=w*.1,right=w*.9,top=h*.30,bottom=h*.76,mid=h*.51,series=s.mode==="series";
    const wire=(x,y,xx,yy)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.strokeStyle="#475467";ctx.lineWidth=2;ctx.stroke();};
    wire(left,top,right,top);wire(right,top,right,bottom);wire(right,bottom,left,bottom);
    wire(left,top,left,mid-7);wire(left,mid+7,left,bottom);
    wire(left-16,mid-7,left+16,mid-7);wire(left-8,mid+7,left+8,mid+7);
    label(ctx,"+",left+19,mid-11,"#c2413b");label(ctx,"−",left+19,mid+12,"#2364aa");
    if(!series){wire(w*.29,top,w*.29,mid);wire(w*.29,mid,w*.78,mid);wire(w*.78,mid,w*.78,top);}
    const items=series?[[w*.40,top],[w*.70,top]]:[[w*.54,top],[w*.54,mid]];
    items.forEach(([x,y],i)=>{
      const val=i===0?(capacitors?s.c1:s.r1):(capacitors?s.c2:s.r2);
      const quantity=i===0?(capacitors?r.q1:r.i1):(capacitors?r.q2:r.i2);
      if(capacitors){
        ctx.fillStyle="#fbfdff";ctx.fillRect(x-8,y-22,16,44);
        wire(x-8,y-19,x-8,y+19);wire(x+8,y-19,x+8,y+19);
        const level=quantity/(quantity+150);
        ctx.fillStyle="#dc4c45";ctx.fillRect(x-13,y+19-38*level,5,38*level);
        ctx.fillStyle="#2364aa";ctx.fillRect(x+8,y+19-38*level,5,38*level);
        label(ctx,"+   −",x,y+30,"#344054",12,"center");
      }else{
        const half=Math.min(w*.085,43);
        ctx.fillStyle="#fff4d8";ctx.fillRect(x-half,y-13,2*half,26);ctx.strokeStyle="#b45309";ctx.strokeRect(x-half,y-13,2*half,26);
        const len=w*.19*quantity/(1+quantity);
        arrow(ctx,x-len/2,y-26,x+len/2,y-26,"#087f5b",2);
      }
      label(ctx,(capacitors?"C":"R")+(i+1)+" "+fmt(val)+(capacitors?" μF":" Ω"),x,y+(capacitors?-32:0),"#475467",12,"center");
      label(ctx,fmt(quantity)+(capacitors?" μC":" A"),x,y+(capacitors?47:25),"#087f5b",12,"center");
    });
    label(ctx,capacitors?"極板の色の長さは電荷量の目安":"緑の矢印は各抵抗を流れる電流",w/2,28,"#344054",14,"center");
    label(ctx,(series?"直列　":"並列　")+fmt(s.voltage)+" V",w/2,bottom+28,"#344054",13,"center");
  }

  function drawNucleus(ctx, x, y, name, color, radius) {
    dot(ctx, x, y, radius, color);
    label(ctx, name, x, y, "#ffffff", 13, "center");
  }

  function wavelengthColor(nm) {
    if (nm < 380) return "#7c3aed";
    if (nm < 450) return "#5b21b6";
    if (nm < 495) return "#2563eb";
    if (nm < 570) return "#10b981";
    if (nm < 590) return "#eab308";
    if (nm < 620) return "#f97316";
    return "#dc2626";
  }

  const SCENARIOS = {
    "electric-field": electricFieldScenario(),
    "dc-circuit": dcCircuitScenario(),
    "capacitor": capacitorScenario(),
    "magnetic-lorentz": magneticScenario(),
    "electromagnetic-induction": inductionScenario(),
    "ac-circuit": acScenario(),
    "photoelectric-effect": photoelectricScenario(),
    "atomic-spectrum": atomicSpectrumScenario(),
    "radioactive-decay": radioactiveScenario(),
    "nuclear-reaction": nuclearScenario(),
    "calorimetry": calorimetryScenario(),
    "heat-engine": heatEngineScenario(),
    "string-standing-wave": standingWaveScenario(),
    "doppler-effect": dopplerScenario(),
    "beats": beatsScenario(),
    "refraction": refractionScenario(),
    "force-and-motion": forceMotionScenario(),
    "mechanical-energy": mechanicalEnergyScenario(),
    "rigid-body-rotation": rigidRotationScenario(),
    "collision-2d": collision2DScenario()
  };

  function launch() {
    const scenarioId = window.PHYSICS_LAB_ID;
    const scenario = SCENARIOS[scenarioId];
    const root = document.getElementById("physics-lab-root");
    if (!root || !scenario) {
      if (root) root.textContent = "シミュレータ設定を読み込めませんでした。";
      return;
    }

    const timeRelevant = scenario.timeRelevant === true;
    const actionsMarkup = timeRelevant
      ? `<div class="lab-actions"><button class="primary" type="button" data-action="play">再生</button><button type="button" data-action="step">0.2秒進める</button><button type="button" data-action="reset">初期状態</button></div><div class="lab-status" aria-live="polite">停止中</div>`
      : `<div class="lab-actions"><button type="button" data-action="reset">条件を初期値へ戻す</button></div><div class="lab-status" aria-live="polite">条件を変えると、図と結果が連動します。</div>`;

    root.className = "physics-lab";
    root.innerHTML = `
      <div class="lab-layout">
        <section class="lab-panel" aria-labelledby="lab-title">
          <h1 id="lab-title"></h1>
          <p class="lab-lead"></p>
          <div class="lab-controls" aria-label="物理条件"></div>
          ${actionsMarkup}
        </section>
        <section class="lab-stage" aria-labelledby="stage-title">
          <div class="lab-stage-head"><h2 id="stage-title">現象の可視化</h2><div class="lab-stage-note"></div></div>
          <div class="lab-canvas-wrap"><canvas class="lab-canvas" role="img"></canvas></div>
        </section>
      </div>
      <section class="lab-results" aria-label="計算結果"><div class="lab-readouts"></div></section>
      <section class="lab-explanation">
        <h2>考え方と式</h2>
        <div class="lab-formula"></div>
        <p class="lab-focus"></p>
      </section>`;

    root.querySelector("#lab-title").textContent = scenario.title;
    root.querySelector(".lab-lead").textContent = scenario.lead;
    root.querySelector(".lab-stage-note").textContent = scenario.subtitle;
    root.querySelector(".lab-formula").textContent = scenario.formula;
    root.querySelector(".lab-focus").textContent = `観察の焦点：${scenario.focus}`;

    const controlsRoot = root.querySelector(".lab-controls");
    const state = {};
    const inputs = new Map();
    scenario.controls.forEach(control => {
      state[control.key] = control.type === "range" ? Number(control.value) : control.value;
      const field = document.createElement("div");
      field.className = "lab-field";
      const head = document.createElement("span"); head.className = "lab-field-head";
      const caption = document.createElement("label"); caption.textContent = control.label;
      const output = document.createElement("output");
      head.append(caption, output); field.append(head);
      let input;
      if (control.type === "select") {
        input = document.createElement("select");
        control.options.forEach(([value, text]) => {
          const option = document.createElement("option"); option.value = value; option.textContent = text; input.append(option);
        });
        input.value = control.value;
      } else {
        input = document.createElement("input"); input.type = "range";
        input.min = String(control.min); input.max = String(control.max); input.step = String(control.step); input.value = String(control.value);
      }
      window.PhysicsSimShell.bindControl(field, input, caption, output, control);
      controlsRoot.append(field); inputs.set(control.key, { input, output, control });
      const updateControl = () => {
        state[control.key] = control.type === "range" ? Number(input.value) : input.value;
        output.value = control.type === "range" ? `${fmt(Number(input.value), 2)}${control.unit}` : input.options[input.selectedIndex].textContent;
      };
      inputs.get(control.key).updateControl = updateControl;
      const handleControl = () => {
        updateControl();
        status.textContent = !timeRelevant ? "条件を変更しました。図と結果を見比べてください。"
          : running ? "再生中　変更した条件を反映しました。"
          : "条件を変更しました。再生またはコマ送りで動きを確認できます。";
        render();
      };
      input.addEventListener("input", handleControl); input.addEventListener("change", handleControl); updateControl();
    });

    const compareConditions = window.PhysicsSimShell.conditionComparison(root, scenario, state, render);
    const canvas = root.querySelector("canvas");
    canvas.setAttribute("aria-label", `${scenario.title}の可視化キャンバス`);
    const ctx = canvas.getContext("2d");
    const readouts = root.querySelector(".lab-readouts");
    const playButton = root.querySelector('[data-action="play"]');
    const status = root.querySelector(".lab-status");
    let running = false, physicsTime = 0, visualTime = 0, last = performance.now();

    function reset() {
      scenario.controls.forEach(control => {
        const item = inputs.get(control.key);
        item.input.value = String(control.value);
        item.updateControl();
      });
      running = false; physicsTime = 0;
      render();
      if (playButton) playButton.textContent = "再生";
      status.textContent = timeRelevant ? "初期状態に戻しました" : "初期条件に戻しました。";
    }

    if (timeRelevant) {
      playButton.addEventListener("click", () => {
        running = !running;
        playButton.textContent = running ? "一時停止" : "再生";
        status.textContent = running ? "再生中" : "停止中";
      });
      root.querySelector('[data-action="step"]').addEventListener("click", () => {
        running = false;
        physicsTime += .2;
        playButton.textContent = "再生";
        const shownTime = scenarioId==="radioactive-decay" ? state.elapsed+physicsTime : physicsTime;
        status.textContent = `時刻 ${fmt(shownTime)} s`;
        render();
      });
    }
    root.querySelector('[data-action="reset"]').addEventListener("click", reset);

    function fitCanvas() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      const width = Math.max(320, Math.round(rect.width));
      const height = Math.max(320, Math.round(rect.height));
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { width, height };
    }

    function render() {
      const displayTime = timeRelevant ? physicsTime : visualTime;
      const result = scenario.calc(state, displayTime);
      const size = fitCanvas();
      window.PhysicsSimShell.updateReadouts(readouts, result.metrics);
      compareConditions(result,displayTime,size.width,size.height,scenario.draw);
      scenario.draw(ctx, size.width, size.height, state, displayTime, result);
    }

    function animate(now) {
      const delta = Math.min(.05, Math.max(0, (now - last) / 1000));
      last = now;
      visualTime += delta;
      if (running) physicsTime += delta;
      if (!timeRelevant || running) render();
      requestAnimationFrame(animate);
    }

    window.PhysicsSimShell.observeLab?.(root);
    new ResizeObserver(render).observe(canvas);
    reset();
    requestAnimationFrame(animate);
  }

  launch();
})();
