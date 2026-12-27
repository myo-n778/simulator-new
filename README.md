# 物理シミュレーター

高校物理の条件を変え、図の違いと時間変化を確かめるブラウザー教材です。

- [Cloudflare Pages](https://kawalabo-physics.pages.dev/)
- [GitHub Pages](https://myo-n778.github.io/simulator-new/)
- [GitHubリポジトリ](https://github.com/myo-n778/simulator-new)

## 教材を探す

手元版の一覧には従来112教材と実験室134題を合わせた246教材があります。上記サイトの配信内容は更新時点により異なります。分野やキーワードで絞り込み、カードの教材名から開けます。キーボードでは `/` で検索欄に移動し、Enter キーで先頭の教材を開きます。スペースで区切った語をすべて含む教材を検索します。

「元版」「リメイク版」「3D版」の各リンクで版を選べます。一覧の「3D版のみ」は25教材を表示します。授業中は「教材を選ぶ」から別の教材に移ったり、開いている教材のURLをコピーしたりできます。「一覧へ」で元の検索結果に戻れます。

お気に入りと最近見た20件はサイト別・ブラウザー別に保存されます。履歴は「最近見た」から消せます。別の端末や公開先との同期はありません。

## 関数グラフを描く

[関数グラフ](./simulators/function-graph/index.html) と[リメイク版](./simulators/function-graph/Remake-function-graph.html) は、開くとすぐに sin(x) + x² を表示します。曲線上をクリックするか x₀ を変えると、黄色の接点と点線の接線が動きます。「第2関数」を開いて「グラフに表示」を選ぶと、橙の曲線と見比べられます。初めの曲線が表示されると、別の式を計算するためのファイルを裏で読み込みます。準備中でも式を入力できます。読み込みが終わると最後に入力した式が描かれます。

## 物理実験室で授業を始める

[実験室を開く](./index.html#tab=labs) と追加した134題だけを表示します。「単元別の目次」で分野と単元を選ぶと、実験名と問いが並びます。「実験室だけ」を外すと従来の教材も並びます。全体の検索でも `E02`、`e2`、`Ｅ－０２` は同じ実験を指します。

| 分野 | 番号 | 試してみること |
| --- | --- | --- |
| 力学 | M01〜M30 | [M02 水平投射と同時落下](./simulators/experiments/index.html?id=M02) で横向きの速さを変え、床に着く時刻を比べます。 |
| 熱力学 | T01〜T20 | [T09 ボイル・シャルルの法則](./simulators/experiments/index.html?id=T09) で温度を保ち、圧力を体積の逆数に対してプロットします。 |
| 波動 | W01〜W28 | [W04 気柱共鳴管](./simulators/experiments/index.html?id=W04) で「85 cm・補正なし」「図を比較」「85 cm・補正あり」の順に押します。 |
| 電磁気 | E01〜E34 | [E02 コンデンサーのつなぎ替え](./simulators/experiments/index.html?id=E02) で充電の途中で電池を外し、2つをつないだときの上側極板の電荷の和を見ます。 |
| 原子 | A01〜A22 | [A11 一粒ずつ届く二重スリット](./simulators/experiments/index.html?id=A11) で着弾が積み重なる様子を見ます。 |

時間のある実験は、初めは時刻0で止まっています。「再生」で最初から観察できます。「見本の時刻」を押すと現象の途中に移り、止めたまま図を説明できます。条件を保って最初に戻るには再生の右隣のボタンを使います。

- [W03 水面の波](./simulators/experiments/index.html?id=W03) では、8秒を過ぎても波と時刻が進み、時間バーが扱える範囲が広がります。
- [M02 水平投射と同時落下](./simulators/experiments/index.html?id=M02) は着地で止まります。「再実験」で同じ条件を繰り返せます。
- [M17 単振り子](./simulators/experiments/index.html?id=M17) は通常の再生では振れ続けます。「10往復を測る」を押すと、10往復したところで止まります。

「観察」で図を比較すると、変えた条件が表示され、変わった測定値が黄色になります。「実験・記録」で複数回記録し、実験ノートで横軸と縦軸を選べます。ページを移動する前に必要な記録は「CSV保存」で取り出してください。「予想」は二択、「入試演習」はその条件での計算です。画面下の「見方・原理とモデルの条件」に近似や単位を記載しています。

実験番号は初回の提案と共通です。新規78題、従来の教材から広げた発展実験56題のほか、第1群・第2群・第3群や、時間を動かすもの、図を直接操作できるものに絞れます。

## 静電気の実験

一覧で [静電気実験](https://kawalabo-physics.pages.dev/#q=%E9%9D%99%E9%9B%BB%E6%B0%97%E5%AE%9F%E9%A8%93) を検索すると、次の6教材が並びます。条件を変える前に「図を比較」で基準を記録すると、元の図と数値を残して比較できます。

| 教材 | 最初に試す操作 |
| --- | --- |
| [静電気力](./simulators/coulomb-force/) | 20 cmと40 cmの力を比べ、Bの符号を変えます。 |
| [電場](./simulators/electric-field-lines/) | 「正と正」「正と負」で中央の電場を比べ、試験電荷だけを負にします。 |
| [ガウスの法則](./simulators/gauss-law/)・[3D版](./simulators/gauss-law-3d/) | 点・線・面の3通りで、距離を2倍にしたときの電場を比べます。 |
| [電位と仕事](./simulators/electric-potential-work/) | 「同じ電位の2点」で、円弧と直線の途中の位置エネルギーを見比べます。 |
| [コンデンサ](./simulators/parallel-plate-capacitor/) | 6 V・4 mmから、電池の接続を変えて8 mmまで広げた2例を比べます。 |
| [箔検電器](./simulators/leaf-electroscope/) | 「指を先に離す」「棒を先に離す」を選び、それぞれ4手進めます。棒の正負も替えてみましょう。 |

### ガウスの法則を立体で見る

[3D版](./simulators/gauss-law-3d/) はドラッグか矢印キーで回転し、電気力線がガウス面を貫く白い交点を選べます。「1本を追う」を押し、黄色い輪を線上で動かしてください。電荷の正負を変えると、たどる向きが逆になります。

- 点電荷では、球面のどこでも電場が面に垂直です。
- 線電荷では、円筒の側面を貫きます。「上面」を選ぶと電場が面に沿う様子が分かります。
- 面電荷では、上面と下面を貫きます。真上からは2面が重なるので、見たい面を選んで ⊙ と ⊗ を比べます。

線電荷と面電荷では、円筒を貫かない電気力線も表示できます。図の電気力線は代表例です。電束は各面での電場の垂直成分を面積分した値です。

## 電流計と電圧計のつなぎ方

[配線から](./simulators/meter-lab/)　／　[配線済み](./simulators/meter-lab/?start=wired)　／　[自由制作](./simulators/meter-lab/?circuit=free)　／　[電流計の目盛り練習](./simulators/meter-lab/?mode=practice)　／　[電圧計の目盛り練習](./simulators/meter-lab/?mode=practice&measure=voltage)

初めは導線がありません。「配線済み」に切り替えると電池と豆電球がつながった課題を選べます。[並列の豆電球Bの電流](./simulators/meter-lab/?start=wired&circuit=parallel&lamp=B)や[直列の豆電球Aの電圧](./simulators/meter-lab/?start=wired&circuit=series&lamp=A&measure=voltage)からも始められます。

計器を押すか、配線台へドラッグします。導線を外すときは線を押します。つなぐときは丸い端子を2つ押すか、端子から端子までドラッグします。「配線一覧」からも操作できます。スイッチを入れると、指定された豆電球を測れているか確認できます。

配線に正解すると、約0.8秒間、大きな赤い丸が出ます。目盛りを読む問題では、段と数値の両方が合ったときに出ます。丸が消える前でも次の問題に進めます。

導線の途中をドラッグすると、両端をつないだまま通り道を変えられます。黄色い点をドラッグするとその位置を変更でき、点を押すとその曲がり角だけ消せます。「導線を調整」を選んでから線を押すと、線を外さずに両端を確認できます。重なった線は「配線一覧」の「たどる」で選んでください。「自動に戻す」は選択した線にだけ効きます。

電池・豆電球・計器は本体をドラッグして動かします。つないだ導線は部品を追い、スイッチは入れたままにできます。計器の大きさは小・中・大から選べます。小さくするときは、計器の本体を押して目盛りを拡大すると便利です。部品が混み合ったら「配置を整える」で配線を残したまま並べ直せます。

各計器の＋端子は共通です。電流計は5 A・500 mA・50 mA、電圧計は300 V・15 V・3 Vの−端子を1つ選びます。導線の色は計器の端子の縁と同じです。別の−端子を押すと導線が移り、色が変わってスイッチが切れます。警告のあとは、配線を残してやり直せます。

「測定値を表示」のチェックを外し、通電してから「目盛りを拡大」を押します。−端子の値と各段の右端の値を見比べ、外側・中央・内側のどれを読むか選んで数値を入れます。授業の最初から[測定値を隠す](./simulators/meter-lab/?values=hide)こともできます。「目盛り練習」は配線の状態に関係なく、6つの測定範囲を練習できます。

## オームの法則と水流

[通常の条件で開く](./simulators/ohm-water/)　／　[混合回路で開く](./simulators/ohm-water/?mode=mixed)

電池と豆電球をそれぞれ1～3個にし、直列と並列を試せます。水位差は電圧、流量は電流、水車の回転と明るさは豆電球1個の電力に対応します。「混合」では、AとBが直列の枝とCだけの枝を並列につなぎます。抵抗が等しいとき、Cに流れる電流はAの2倍、電力は4倍です。

「一時停止」は動きだけを止めます。「スイッチ」を切ると電流が止まります。「今の条件と比べる」を押してから接続や抵抗を変えると、基準と変更後の値を比較できます。

## 構成と追加方法

- `data/simulators.json` に教材ID、タイトル、分野、説明と経路を登録します。元版は `simulators/<id>/index.html`、リメイク版は `simulators/<id>/Remake-<id>.html` に置きます。
- `assets/catalog-data.js` は検索語、版、履歴、教材間の移動を扱います。`assets/index.js` は一覧を、`assets/previews.js` は教材の線図を描きます。
- 元版とリメイク版には `assets/sim-shell.js` の共通ヘッダーを使います。条件だけで決まる現象には再生操作を付けません。
- 共通の3D表示は `3d/topics.js` と `3d/scenes.js` に登録します。円形コイルと金属リングの専用画面は `simulators/coil-ring-induction/` にあります。
- 284通りの入口と、従来のURLで開ける保管版4画面を検査します。教材数に版の違いは含めません。
- [使用ライブラリとライセンス](assets/vendor/third-party.html)に記載したブラウザー用ファイル、数式フォントは同一サイトから読み込みます。

## ローカルでの確認

リポジトリ直下でサーバーを起動して [教材一覧](http://127.0.0.1:8765/) を開きます。

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

操作試験にはNode.jsとPlaywrightを使用します。以下は別のターミナルで、テスト用のパッケージと結果をリポジトリの外に置く例です。

```sh
qa_dir="$(mktemp -d)"
npm install --prefix "$qa_dir" --no-audit --no-fund playwright
"$qa_dir/node_modules/.bin/playwright" install chromium webkit
export NODE_PATH="$qa_dir/node_modules"
export SIM_RESULTS="$qa_dir/results"
node scripts/verify-catalog.cjs http://127.0.0.1:8765/ local
SITE_URL=http://127.0.0.1:8765/ PREFIX=local- node scripts/verify-startup.cjs
node scripts/check-electrostatics.cjs
node scripts/check-gauss-3d.cjs
node scripts/verify-gauss-3d.cjs http://127.0.0.1:8765/ local
SIM_BROWSER=webkit node scripts/verify-gauss-3d.cjs http://127.0.0.1:8765/ local-webkit
node scripts/verify-electrostatics.cjs http://127.0.0.1:8765/ local
SIM_BROWSER=webkit node scripts/verify-electrostatics.cjs http://127.0.0.1:8765/ local-webkit
node scripts/verify-meter-lab.cjs --model
node scripts/verify-meter-lab.cjs http://127.0.0.1:8765/ local
node scripts/verify-meter-wires.cjs http://127.0.0.1:8765/ local
node scripts/verify-meter-circle.cjs http://127.0.0.1:8765/ local
node scripts/verify-ohm-water.cjs --model
node scripts/verify-ohm-water.cjs http://127.0.0.1:8765/ local
node scripts/verify-lessons.cjs http://127.0.0.1:8765/ local
SIM_BROWSER=webkit node scripts/verify-lessons.cjs http://127.0.0.1:8765/ webkit
```

公開後はURLを上の公開先に置き換え、結果の名前を分けて両方で実行します。インストール済みChromeを使うときは `CHROME_CHANNEL=chrome` を指定します。各画面で代表的な条件を変え、描画、数値、操作、画面幅を検査します。具体的な物理条件の確認項目は [回帰チェックリスト](regression-checklist.md) を参照してください。

### 実験室の再生成と検査

実験番号と分類は `simulators/experiments/catalog.js`、条件と式は同じフォルダの分野別ファイルにあります。変更後に `node scripts/experiments/build.cjs` で一覧のデータと3Dの選択肢を再生成します。CGを更新するときは `node scripts/render-catalog.cjs --experiments` を使います。

```sh
mkdir -p "$SIM_RESULTS"
export SITE_URL=http://127.0.0.1:8765/
node scripts/experiments/build.cjs --check
node scripts/verify-function-graph.cjs
for check in models physics-checks geometry sweep navigation verify playback gestures camera classroom routes
do
  node "scripts/experiments/$check.cjs" || break
done
TOUCH=1 PREFIX=touch- node scripts/experiments/gestures.cjs
WEBKIT=1 PREFIX=webkit- node scripts/experiments/verify.cjs
```

### オフラインの配布用フォルダ

サーバーを使わずに開く場合は、次の手順で新しいフォルダを作ります。既存の出力には上書きしません。

```sh
pack="$(mktemp -d)/物理実験室"
node scripts/experiments/offline-pack.cjs "$pack"
node scripts/experiments/guide.cjs "$pack"
node scripts/experiments/start.cjs "$pack"
SITE_URL="file://$pack/" PREFIX=file- node scripts/experiments/routes.cjs
```

フォルダ全体を渡し、「実験室を開く.html」「授業用索引.html」「授業で試す10の実験.html」のいずれかをブラウザーで開きます。番号で検索できるA4早見表は5ページです。ファイルから開いた場合のお気に入りや履歴の共有はブラウザーの保存設定に依存します。

## 公開

GitHub の `main` への push から両サイトが更新されます。Cloudflare Pages（`kawalabo-physics`）は GitHub 連携を使い、追跡中の配布ファイルだけを `public/` へコピーします。直下の `favicon.ico` はアイコンを自動で探すブラウザー用です。ビルドの最後でこのファイルが空でないことを確認します。設定を復元するときは次のコマンドを使います。

```sh
mkdir -p public && git ls-files -z -- index.html 404.html favicon.ico assets 3d data simulators | grep -zE '\.(html|css|js|json|png|webp|jpg|svg|woff2|mp3|ogg|wav|ico)$' | xargs -0 cp --parents -t public && test -s public/favicon.ico
```

GitHub Pages は既存のプロジェクト配信設定を使います。旧版からもサイト内のアイコンを参照し、別のサイトになるホスト直下へのアクセスを防ぎます。公開後は `SITE_URL` を各サイトの一覧URL（末尾に `/` を付ける）にして `node scripts/verify-startup.cjs` を実行します。ページごとに新しいブラウザー環境で開き、アイコン、分野別の読み込み、ばねの数式、以前のURLを確認します。通信時間と転送量は参考値として結果に残します。

教材の元写真、個人情報、検査ログ、秘密情報はリポジトリに入れません。配信先のURLは相対パスで指定し、公開後は両サイトで直接開いたときと一覧から開いたときの両方を確かめます。
