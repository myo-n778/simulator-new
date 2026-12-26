// Five subject sheets for quick classroom reference, printable on A4.
// Generate from actual titles, questions, route IDs and capabilities.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const dir=process.argv[2];assert(dir&&path.isAbsolute(dir)&&fs.existsSync(path.join(dir,'index.html')));
const catalog=require(path.join(dir,'data/simulators.json')).filter(x=>x.labId);
const origin=path.join(dir,'授業用索引.html'),pdf=path.join(dir,'実験室134題_早見表.pdf');
assert(!fs.existsSync(origin)&&!fs.existsSync(pdf),'Use a fresh package');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const css=`/* The web sheet and the five-page print sheet have the same source rows. */
:root{font:16px/1.5 "Hiragino Sans","Yu Gothic",system-ui,sans-serif;color:#122841;background:#edf2f7}
*{box-sizing:border-box}body,h1,h2,p{margin:0}
a{color:#14468b;text-decoration:none}a:focus-visible{outline:3px solid #ee9f32;outline-offset:3px}
nav{position:sticky;top:0;background:#fff;z-index:1;border-bottom:1px solid #c5d5e4}
nav div{margin:auto;max-width:1140px;padding:14px 18px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
nav strong{font-size:19px;margin-right:auto}nav img{width:34px}nav a{padding:6px 11px;font-weight:700;border-radius:7px}
nav a:hover{background:#eff5ff}nav a:first-of-type{border:1px solid #b5c7db}
main{max-width:1140px;margin:auto;padding:23px 12px}
section{scroll-margin-top:70px;padding:30px;background:#fff;margin-bottom:20px;border-radius:12px;border:1px solid #d4e1ec}
section header,section .top,footer,.marks{display:flex;align-items:center;justify-content:space-between}
.top{color:var(--theme);font-weight:700;font-size:14px;letter-spacing:.04em;border-top:4px solid;padding-top:8px}
header{padding:15px 0 18px;gap:18px}
h2{font-size:32px;line-height:1.3}h2 small{font-size:17px;margin-left:12px;font-weight:500;color:#52657a}
header p{font-size:15px;color:#344967}
main .row{color:#183551;display:grid;grid-template-columns:6% 36% 48% 10%;align-items:center;min-height:46px;padding:6px 8px;border-bottom:1px solid #dce3eb}
.row.labels{font-size:14px;color:#fff;background:var(--theme);min-height:36px;font-weight:700}
.row:not(.labels):hover{background:#e7f1fa}
.row:nth-child(even):not(.labels){background:#f2f6fa}
.row .code{font-family:Arial,sans-serif;font-weight:800;color:var(--theme);letter-spacing:.025em}
.row strong{font-weight:650;padding-right:6px}
.row em{font-style:normal;color:#364557;font-size:15px}
.marks{gap:3px;justify-content:flex-end;font-size:12px;color:var(--theme)}
.marks b{border:1px solid currentColor;border-radius:4px;padding:1px 3px;white-space:nowrap}
.row.labels span:last-child{text-align:right}
footer{color:#445a73;font-size:14px;padding-top:17px;gap:10px}footer b{letter-spacing:.05em;color:var(--theme)}
@media screen and (max-width:880px){
 nav div{gap:2px;font-size:14px;padding:8px}nav strong{font-size:16px}nav a{padding:5px 8px}
 section{padding:14px;scroll-margin-top:120px}header{flex-wrap:wrap;gap:4px}
 .row.labels{display:none}main .row{grid-template-columns:43px 1fr auto;padding-block:11px}
 .row strong{font-size:15px}.row em{grid-column:2/-1;font-size:14px}
 .marks{grid-row:1;grid-column:3}.marks b{font-size:11px}
 .top,footer{font-size:12px}footer{align-items:flex-start;flex-direction:column}
}
@page{size:A4 portrait;margin:0}
@media print{
 *{print-color-adjust:exact;-webkit-print-color-adjust:exact}
 body{background:white}main{max-width:none;margin:0;padding:0}nav,header .web{display:none}
 section{display:flex;flex-direction:column;break-after:page;break-inside:avoid;margin:0;padding:10mm 10.5mm 9.5mm;height:296.5mm;width:210mm;border:0;border-radius:0}
 section:last-child{break-after:auto}
 .top{border-top-width:3px;font-size:9pt;padding-top:5px}
 header{padding:10px 0 12px}h2{font-size:19pt}h2 small{font-size:10pt}
 header p{font-size:9pt}
 .body{display:grid;grid-template-rows:repeat(var(--n),minmax(0,1fr));min-height:0;flex:1}
 main .row{min-height:0;grid-template-columns:44px 240px minmax(0,1fr) 72px;padding:0 6px;line-height:1.25;font-size:9.2pt}
 .row strong{font-weight:650;letter-spacing:-.01em;font-size:9pt}
 .row.labels{min-height:25px;font-size:8.7pt}
 .row .code{font-size:9.6pt}
 .row em{font-size:8.8pt}
 .row .marks{gap:2px;font-size:7.2pt}.marks b{padding:1px 2px;border-radius:3px}
 .row[data-number="E03"] strong{font-size:8.45pt}
 .roomy .row:not(.labels){font-size:10pt}.roomy .row strong{font-size:9.75pt}.roomy .row em{font-size:9.4pt;padding-right:6px}
 footer{padding-top:12px;font-size:8.2pt}footer b{font-size:9pt}
}`;
const sections=[
 ['M','力学','#165bb1','引き返す瞬間を追うなら M01、糸が緩む瞬間なら M19。'],
 ['T','熱力学','#a64416','加熱で温度が止まる時間は T02、熱の出入りと仕事は T13。'],
 ['W','波動','#006b66','管口の振動は W04、通過する音源と受信音は W20。'],
 ['E','電磁気','#6147a1','電荷の移動は E02、磁束が変化する区間は E24。'],
 ['A','原子','#8e345f','一粒ずつ現れる干渉縞は A11、放射線の曲がり方は A16。']
];
let html='<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>物理実験室　134題の授業用索引</title><link rel="icon" href="assets/favicon.svg"><style>'+css+'</style></head><body><nav><div><img src="assets/favicon.svg" alt=""><strong>物理実験室　134題</strong><a href="index.html#tab=labs">実験室へ</a>';
for(const [key,name] of sections)html+='<a href="#'+key+'">'+name+'</a>';
html+='<a href="./実験室134題_早見表.pdf">印刷用PDF</a></div></nav><main>';
for(const [i,[key,title,color,example]] of sections.entries()){
 const labs=catalog.filter(x=>x.labId[0]===key);
 const range=labs[0].labId+' – '+labs.at(-1).labId;
 html+='<section id="'+key+'" class="'+(labs.length<25?'roomy':'')+'" style="--theme:'+color+';--n:'+labs.length+'"><div class="top"><span>高校物理　実験室 134題　／　授業用索引</span><span>'+range+'</span></div><header><h2>'+title+'<small>'+labs.length+'題</small></h2><p>'+example+'</p></header>';
 html+='<div class="row labels"><span>番号</span><span>実験名</span><span>授業での問い</span><span>操作</span></div><div class="body">';
 for(const l of labs){
   assert(l.route==='./simulators/experiments/index.html?id='+l.labId);
   const marks=[l.hasTime?'再生':'',l.hasMeasure?'操作':'',l.standalone3D?'3D':''].filter(Boolean);
   html+='<a class="row" data-number="'+l.labId+'" href="'+l.route+'" title="'+escape(l.purpose)+'"><span class="code">'+l.labId+'</span><strong>'+escape(l.title)+'</strong><em>'+escape(l.prompt)+'</em><span class="marks">'+marks.map(x=>'<b>'+x+'</b>').join('')+'</span></a>';
 }
 html+='</div><footer><span>一覧の検索欄に番号を入力　　再生＝時間を動かせる　操作＝図を直接操作できる　3D＝視点を回せる</span><b>0'+(i+1)+' / 05</b></footer></section>';
}
html+='</main></body></html>';
fs.writeFileSync(origin,html,{flag:'wx'});
(async()=>{
 const b=await chromium.launch({headless:true,channel:process.env.CHROME_CHANNEL||undefined});
 try{
   const page=await b.newPage();
   await page.goto(pathToFileURL(origin).href);await page.evaluate(()=>document.fonts.ready);
   const links=await page.locator('a.row').evaluateAll(els=>els.map(el=>[el.dataset.number,new URL(el.href).searchParams.get('id')]));
   assert.deepEqual(links,catalog.map(x=>[x.labId,x.labId]));
   for(const width of [1360,820,390,320]){
     await page.setViewportSize({width,height:900});
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'screen width '+width)
   }
   // The printed copy travels independently. Do not embed the local machine's paths in its links.
   await page.emulateMedia({media:'print'});await page.setViewportSize({width:794,height:1123});
   const cut=await page.evaluate(async()=>{
     for(const a of document.links?Array.from(document.links):[])a.removeAttribute('href');
     await document.fonts.ready;
     const cut=[];
     for(const el of document.querySelectorAll('section,.row,.row>*')){
       if(el.clientWidth+1<el.scrollWidth||el.clientHeight+1<el.scrollHeight)cut.push(el.dataset.number||el.className||el.innerText.slice(0,30))
     }
     for(const el of document.querySelectorAll('.body .row')){
       const a=el.getBoundingClientRect();
       if([...el.children].some(x=>x.getBoundingClientRect().height>a.height+.1))cut.push(el.dataset.number);
     }
     return cut
   });
   assert.deepEqual(cut,[]);
   await page.pdf({path:pdf,printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,tagged:true,outline:true});
   console.log('Guide',links.length,'matching links /',sections.length,'subjects. All rows fit.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
