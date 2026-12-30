# Function Graph Simulator Notes

## 2026-12-30　積分と入力

初期化とリセットにはHTMLの端点の既定値を使う。積分の計算結果は左端・右端の順で保持し、定積分の表示時にだけ方向を反映する。積分区間が逆でも、塗りつぶしと面積は同じ。面積の逆算も同様に非負とする。

数値欄のπステップは係数を通分してから約分する。定数入力に使う数・π分数・数とπ分数の和は同梱の math.js が準備中でも計算できる。別の数式は従来の式処理に渡す。入力文字列をサーバーに送信しない。表示と計算は `node scripts/verify-function-graph.cjs`、配置と操作は `node scripts/verify-graph-controls.cjs` で確認する。

## 2026-12-27　初期表示と先読み

通常版とリメイク版は同じフォルダの `graph.js` を読み込む。Plotly、KaTeX、math.js、フォントは `assets/vendor` にある。初期式は math.js を待たずに計算する。初期曲線の表示とページ本体の読み込みが済んでから、math.js を一度だけ読み込む。読み込み中に式を編集した場合は、そのまま同じ処理の完了を待つ。先読みが失敗しても初期式の操作は続けられる。式の計算時にも取得できなかったときは「再描画」で再試行できる。

数値・クリック操作・UIの両版の比較は `node scripts/verify-function-graph.cjs` で行う。下記は当時の実装の記録。

## Source

- Route: `public/simulators/function-graph/index.html`
- Original top-level source: `function_graph1.10.html`
- Original source file was not modified.

## Review 2026-05-05

Checked fourteenth.

### Issues Fixed

- KaTeX was loaded with `defer`, while the main inline script can call `katex.render`.
- The KaTeX script now loads before the inline simulator script, matching the existing Plotly and math.js loading style.

### Notes

- At the time of the review the page loaded Plotly, math.js, and KaTeX from CDNs. App/offline packaging should later vendor or bundle these dependencies.

### Not Changed

- Function parsing, derivative calculation, and graphing logic were not redesigned.
- Visual design was not redesigned.
- The original source HTML in the source folder was not changed.

### Checks

- Extracted inline JavaScript passed `node --check`.

## Standardization 2026-05-06

- Added the common simulator shell for the "一覧へ" header.
- Did not apply the shared clock because this simulator is event-driven rather than continuously animated.
- Function parsing, graph rendering, and UI controls were not otherwise changed.
