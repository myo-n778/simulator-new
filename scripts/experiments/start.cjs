// A short, fully local introduction for the portable classroom folder.
'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const out=process.argv[2];
assert(out&&path.isAbsolute(out)&&fs.existsSync(path.join(out,'授業用索引.html')));
const catalog=require(path.join(out,'data/simulators.json'));
const {Lab}=require('./models.cjs');
const groups=[
 ['力学','M01〜M30','#185ea8',[
  ['M02','横向きの速さで、床に着く時刻は変わる？','「ゆっくり投射」で着地まで待ってから「図を比較」を押し、「速く投射」で再び着地まで待ちます。横の移動距離と落下時間を別々に見ます。'],
  ['M04','水中でさらに深く沈めると、浮力は増える？','「一部が水中」「全体が水中」「さらに深く」の順に切り替えます。図を回転し、上面と底面の水圧の差に注目します。']
 ]],
 ['熱力学','T01〜T20','#a34413',[
  ['T02','加熱中に温度が止まるのはいつ？','「融解の途中」と「沸騰の途中」で試料の状態を比べます。「全過程」で、温度が一定の間にも熱が加わることを確かめます。'],
  ['T09','どんな横軸なら圧力と比例する？','「実験・記録」で温度を300 Kに保ち、体積を1、1.5、2、3、4 Lにしてその都度「記録する」を押します。横軸を「気体の体積」と「体積の逆数」で切り替えます。']
 ]],
 ['波動','W01〜W28','#006d68',[
  ['W04','管の口で空気は止まる？','「85 cm・補正なし」で黄色い粒と変位の矢印を見ます。「図を比較」を押して「85 cm・補正あり」にすると、基本振動数は100 Hzから約98.24 Hzに変わります。内半径2.5 cm、音速340 m/sで、右の開口端だけを補正します。'],
  ['W03','すき間の幅で波の広がり方はどう変わる？','「回折」を選び、上から見てすき間の幅を変えます。「斜め」に戻し、波面と水面の上下動を見比べます。']
 ]],
 ['電磁気','E01〜E34','#6341a2',[
  ['E02','充電の途中で電池を外したら？','①で放電し、②で充電の途中に③を押します。④でつないで「平衡まで進む」を押し、2つの電圧と電荷の合計を比べます。発熱の表示は切り替えるたびに0から始まります。'],
  ['E09','球の内部に電場はある？','「金属の内部」を選び「図を比較」を押してから「絶縁体の内部」に替えます。ガウス球の半径を変え、包まれる電荷と内部の電場を比べます。']
 ]],
 ['原子','A01〜A22','#8d315e',[
  ['A11','粒子を一つずつ送っても縞になる？','「一粒から」を選び、「1個だけ検出」「100個追加」「6000個」と増やします。「片側を閉じる」「両方開く」で検出数をそろえて比べます。'],
  ['A04','霧箱に残った跡はどの粒子のもの？','「α線の例」「β⁻線の例」「二次電子の例」を比べ、「見分ける」に挑戦します。γ線の例では、γ線がつくった二次電子の飛跡を見ています。']
 ]]
];
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let html=`<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>物理実験室｜授業で試す10の実験</title><link rel="icon" href="assets/favicon.svg">
<style>
*{box-sizing:border-box}body{font:16px/1.8 "Hiragino Sans","Yu Gothic",sans-serif;background:#f1f5f9;color:#142c44;margin:0}
main{margin:0 auto;max-width:1130px;padding:30px clamp(12px,3vw,38px)}header{border-top:5px solid #155bb1}
h1,h2,h3,p{margin:0}h1{font-size:clamp(24px,3.4vw,38px);line-height:1.35;margin:0 0 14px}
header>p:first-child{color:#14559b;font-weight:bold;font-size:15px;margin:13px 0;letter-spacing:.06em}
nav{display:flex;gap:8px 16px;flex-wrap:wrap;margin:20px 0 24px}a{color:#164a91;font-weight:bold;text-underline-offset:4px}
nav a{background:white;border:1px solid #adc6e3;padding:8px 13px;border-radius:7px;text-decoration:none}
nav a:first-child{background:#1154a4;color:white;border-color:#1154a4}a:focus-visible{outline:3px solid #ee8d16;outline-offset:2px}
h2{font-size:21px;margin:26px 0 10px;border-bottom:2px solid var(--c,#0c4579)}
section h2 a{color:var(--c);text-decoration:none}h2 small{font-size:14px;color:#425871;margin-left:16px;font-weight:500}
.row{display:grid;grid-template-columns:1fr 1fr;gap:16px}article{background:white;padding:16px 19px;border-radius:9px;border:1px solid #d8e2eb}
h3{font-size:18px;line-height:1.6;margin-bottom:10px}h3 a{color:var(--c)}
article p{line-height:1.7;font-size:15px}article b{font-size:16px;display:block;margin-bottom:3px}article small{color:var(--c);margin-left:7px}
footer{margin-top:25px;color:#375772;font-size:14px}li{margin-block:5px}ul{padding-left:1.3em}
@media(max-width:770px){.row{grid-template-columns:1fr;gap:8px}article{padding:14px}nav{gap:9px}nav a{font-size:15px}}
@media print{body{background:white;font-size:11pt}article,section{break-inside:avoid}main{padding:0}nav{display:none}}
</style></head><body><main><header><p>高校物理　／　物理実験室</p>
<h1>授業で試す10の実験</h1>
<p>実験名を押すと教材が開きます。ほかの実験は、分野名から一覧へ進むか、索引で授業の問いを探してください。</p>
<nav><a href="index.html#tab=labs">実験室 134題</a><a href="授業用索引.html">授業用索引</a><a href="実験室134題_早見表.pdf">印刷用早見表</a><a href="index.html">全246教材</a></nav>
</header>`;
for(const [section,range,color,examples] of groups){
 html+='<section style="--c:'+color+'"><h2><a href="index.html#tab=labs&amp;subject='+encodeURIComponent(section)+'">'+section+' ›</a><small>'+range+'</small></h2><div class="row">';
 for(const [id,question,how] of examples){
  const item=catalog.find(m=>m.labId===id);assert(item&&Lab.defs[id]);
  html+='<article><h3><a href="'+esc(item.route)+'">'+id+'　'+esc(item.title)+'</a>'+(item.standalone3D?'<small>3D</small>':'')+'</h3><b>'+esc(question)+'</b><p>'+esc(how)+'</p></article>';
 }
 html+='</div></section>'
}
html+=`<h2>授業中の操作</h2><ul>
<li><b>番号で探す</b>　一覧で「/」を押すと検索欄に移ります。「E02」「e2」「Ｅ－０２」のどれでも同じ実験が先頭に出ます。Enterで開けます。</li>
<li><b>問いや器具から探す</b>　「単元別の目次」から単元を一つ選ぶと授業の問いが並びます。「コイル 検流計」のように複数の語も使えます。教材を開いたまま「教材を選ぶ」でも探せます。</li>
<li><b>変更の前後を比べる</b>　「図を比較」でその瞬間の図と測定値を残します。現在の測定値で変化したものは黄色になります。動く実験を比べるときは、両方の図に表示される時刻も確かめてください。</li>
<li><b>考えてから確かめる</b>　「予想」は二択、「入試演習」は表示中の条件で解く計算問題です。観察中は「測定値」を外すと答えを伏せられます。</li>
<li><b>記録を残す</b>　「実験・記録」で測定を繰り返し、下の実験ノートで表とグラフを確認します。初期化しても記録は残りますが、別の教材への移動やページの再読み込みで消えます。必要な記録は先に「CSV保存」で取り出してください。</li>
</ul>
<footer>このフォルダ内の教材は展開した状態で使います。ブラウザーの保存設定によっては、ファイルを直接開いたときにお気に入りや履歴を引き継げないことがあります。実験ごとの簡略化や時間の扱いは「見方・原理とモデルの条件」にあります。<p><a href="assets/vendor/third-party.html">使用ライブラリとライセンス</a></p></footer></main></body></html>`;
fs.writeFileSync(path.join(out,'授業で試す10の実験.html'),html,{flag:'wx'});
console.log('Teaching guide',groups.length,'subjects',groups.flatMap(g=>g[3]).length,'lesson links');
