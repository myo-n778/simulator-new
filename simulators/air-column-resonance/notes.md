# 気柱の共鳴 Notes

## Purpose

- 気柱の共鳴を、筒内の空気分子を表す球体の縦波運動として可視化する。
- 分子の軸方向変位によって球体の間隔が変わり、疎と密が生じることを確認できるようにする。
- 片端閉管と両端開管で、変位の節・腹と圧力/密度の節・腹の対応が変わることを示す。

## Implementation

- Route: `simulators/air-column-resonance/index.html` and `Remake-air-column-resonance.html`
- Both versions use `model.js`, `resonance.js` and `resonance.css` without third-party dependencies.
- Uses the common simulator shell and `PhysicsSimClock.FixedStepClock`.
- Canvas rendering draws the tube, molecule spheres, density bands, node/antinode markers, displacement arrows, and a lower transverse displacement graph aligned to the tube axis.
- The density-change graph is intentionally not drawn; density is shown through particle spacing, particle color, labels, and density bands.
- The equations below use zero end correction. With the option on, replace L by the effective length. For two open ends, replace x in the mode shape by x + ΔL.
- 片端閉管:
  - Displacement shape: `u(x) = sin(kx)`
  - `kL = (2m - 1)π/2`
  - `λ = 4L / (2m - 1)`
- 両端開管:
  - Displacement shape: `u(x) = cos(kx)`
  - `kL = nπ`
  - `λ = 2L / n`
- Density variation is shown as proportional to `-∂u/∂x`.

## 管口と開口端補正

- 白い輪は物理的な管口でのつり合いの位置。黄色の粒子は他の粒子と同じ変位を与え、管口で位置を切り詰めない。閉口端だけは変位を0に保つ。
- 開口端1か所につき ΔL ≈ 0.61r を使う。つばのない薄い円管で波長が半径より十分に長い場合の近似。λ ≤ 8πr の条件では目安と表示する。[音響学の資料 §184、式184.2](https://tildesites.geneseo.edu/~mclean/Sound/SP/PartI%28Ch176-187%29.pdf#page=11)
- 片端閉管の実効長は L + ΔL、両端開管では L + 2ΔL。補正ありの変位の腹は実際の管口より外側にある。
- 長さ85.0 cm、半径2.50 cm、音速340 m/s の片端閉管の基本振動は、補正なしで100.0 Hz、補正ありで約98.2 Hz。右の管口を拡大した目盛りで実際の端と腹の距離を確認する。
- 周期を1とするスロー表示。振幅と疎密の色は強調する。粒子が互いを追い越さないように、変位の振幅 A と波数 k の積を0.76以下に保つ。
- 検査は `node scripts/verify-air-column.cjs <base-url> <label>` で行う。計算と画面上の粒子の位置の両方を確認する。

## Checks

- Tube type switches between 片端閉管 and 両端開管.
- Resonance mode changes node/antinode positions and frequency/wavelength readouts.
- Molecule spheres move only along the tube axis and form visible sparse/dense regions.
- Dense/sparse bands can be toggled without stopping the particle animation.
- Node/antinode markers and the lower transverse displacement graph can be toggled.
- Higher modes such as 5倍振動 show multiple dense/sparse labels at all pressure/density extrema.
- Open and closed ends are labeled on the tube drawing.
- Playback, pause, frame-step, reset, molecule count, amplitude, density emphasis, sound speed, and length controls update the canvas and readouts.
- Playback, frame-step, and reset controls are placed next to the diagram.
