(() => {
  "use strict";
  const M=window.Electrostatics, D=window.ElectroDraw;
  const id=document.documentElement.dataset.electro;
  const [force,field,gauss,work,cap,scope]=["coulomb-force","electric-field-lines","gauss-law",
    "electric-potential-work","parallel-plate-capacitor","leaf-electroscope"];
  const $=key=>document.getElementById(key), canvas=$("experiment");
  const initial=M.initial(id);
  const controls=$("controls"),actions=$("actions");
  const watchers=[];
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let s={...initial},m=M.solve(id,s), visual={}, motion=0, walk=0, drag=null;
  let lastFlow="", lastTransfers=null, guideStep=0, repeatOrder="finger";
  const number=(a,n=3,plus=false)=>{
    if(Math.abs(a)<1e-10)return "0";
    const result=String(+a.toPrecision(n)).replace(/-/g,"−");
    return (plus&&a>0?"+":"")+result;
  };
  const qty=(v,unit,scale=1,plus=false)=>number(v*scale,3,plus)+" "+unit;
  const nc=v=>qty(v,"nC",1,true);
  const sign=q=>q>0?"正":q<0?"負":"中性";
  const charged=q=>q===0?"中性":sign(q)+"に帯電";
  const eq=(a,b)=>Math.abs(a-b)<1e-14;
  const add=(parent,tag,cls,t)=>{
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(t!==undefined)n.textContent=t;
    parent.append(n);
    return n;
  };
  function button(parent,key,title,fn) {
    const b=add(parent,"button","",title);
    b.type="button"; b.id=key; b.onclick=fn;
    return b;
  }
  function range(key,title,min,max,step,unit,format=null,show=()=>true){
    const wrap=add(controls,"div","field");
    const caption=add(wrap,"label","",title);
    const output=add(wrap,"output");
    const el=add(wrap,"input");
    el.id=key;el.type="range";el.min=min;el.max=max;el.step=step;
    caption.htmlFor=key;output.htmlFor.add(key);
    el.oninput=()=>apply({[key]:el.valueAsNumber});
    watchers.push(()=>{
      wrap.hidden=!show();
      el.value=String(s[key]);
      el.disabled=key==="supply"&&!s.connected;
      const t=format?format(s[key]):s[key]+(unit?" "+unit:"");
      output.textContent=t;
      el.setAttribute("aria-valuetext",t);
      el.style.setProperty("--pct",100*(s[key]-min)/(max-min)+"%");
    });
    return caption;
  }
  function choice(key,title,entries,fn=null) {
    const wrap=add(controls,"div","options");
    add(wrap,"span","",title);
    const group=add(wrap,"div","choice");
    group.dataset.key=key;
    group.setAttribute("role","group");group.setAttribute("aria-label",title);
    for(const [value,label] of entries){
      const b=button(group,key+"-"+value,label,()=>fn?fn(value):apply({[key]:value}));
      if(key==="rod"||key==="test")b.className=value>0?"pos":"neg";
      watchers.push(()=>b.setAttribute("aria-pressed",s[key]===value?"true":"false"));
    }
  }
  function check(key,title) {
    const wrap=add(controls,"label","check");
    const el=add(wrap,"input");el.type="checkbox";el.id=key;wrap.htmlFor=key;
    add(wrap,"span","",title);
    el.onchange=()=>apply({[key]:el.checked});
    watchers.push(()=>{el.checked=s[key];});
  }
  function group(text="試してみよう"){
    add(actions,"h3","",text);
    return add(actions,"div","presets");
  }
  function preset(g,key,label,change){
    return button(g,key,label,()=>apply(typeof change==="function"?change():change));
  }
  function configure(question,legend,hint,relation,notes,reference) {
    $("question").textContent=question;
    for(const [label,css] of legend)add($("legend"),"span",css,label);
    $("hint").textContent=hint;
    $("relation").textContent=relation;
    for(const t of notes)add($("explanation"),"p","",t);
    if(reference){
      const a=add($("explanation"),"a","",reference[0]);
      a.href=reference[1];a.target="_blank";a.rel="noopener noreferrer";
    }
  }
  let densityLabel;
  function build(){
    if(id===force){
      configure("距離を2倍にすると、力はどう変わる？",
        [["正の電荷","hot"],["負の電荷","cold"],["力の向き","yellow"],["力と距離","green"]],
        "AかBを左右にドラッグすると、2つの電荷の間隔が変わります。",
        "クーロンの法則　F = k |qₐ qᵦ| / r²",[
          "電荷を点とみなし、真空中の静電気力を求めます。k ≈ 8.99 × 10⁹ N·m²/C²。1 nC = 10⁻⁹ C、1 µN = 10⁻⁶ N です。",
          "2つの力は別々の電荷に働き、大きさは等しく向きは反対です。矢印の長さは見やすく調整しています。大きさは下の共通目盛りのグラフで比較してください。"]);
      range("r","電荷の間隔 r",10,60,1,"cm");
      for(const [key,label] of [["a","A の電荷"],["b","B の電荷"]])range(key,label,-4,4,1,"nC",nc);
      const g=group();
      preset(g,"near20","20 cm にする",{r:20});
      preset(g,"far40","40 cm にする",{r:40});
      preset(g,"flipB","B の正負を逆に",()=>({b:-s.b||-4}));
      preset(g,"neutral","B を 0 に",{b:0});
    }else if(id===field){
      configure("点 P の電場はどちら向き？",
        [["合成電場 E","green"],["A の電場","yellow"],["B の電場","lilac"],["電気力線","cold"]],
        "図を押すか、点 P をドラッグします。力 F の向きは小さな枠で見比べてください。",
        "電場の重ね合わせ　E = Eₐ + Eᵦ",[
          "点電荷の電場の強さは k |Q| / r² です。電場はベクトルなので、同じ点で x 方向と y 方向に分けて足し合わせます。A は (−20, 0) cm、B は (20, 0) cm に置きます。",
          "電気力線は合成電場の向きに沿って計算した曲線です。図に描いた本数や密度から電荷の量を読み取ることはできません。同じ図の電場の矢印は共通の倍率で描きます。長すぎるときや短すぎるときは一緒に伸縮し、図の下に倍率を示します。",
          "試験電荷は元の電場を変えないと仮定します。正なら電場と同じ向き、負なら反対向きに力を受けます。図中の F は向きだけを示します。水色は合成電場、薄い青の曲線は電気力線です。"]);
      const g=group("配置を選ぶ");
      preset(g,"single","点電荷 1 個",{a:3,b:0,x:0,y:0});
      preset(g,"pair","正と負",{a:3,b:-3,x:0,y:0});
      preset(g,"same","正と正",{a:3,b:3,x:0,y:0});
      preset(g,"center","P を中央に",{x:0,y:0});
      for(const [k,n] of [["a","A の電荷"],["b","B の電荷"]])range(k,n,-4,4,1,"nC",nc);
      range("x","P の x 座標",-40,40,1,"cm");
      range("y","P の y 座標",-23,23,1,"cm");
      choice("test","試験電荷 q",[[1,"+1 nC"],[-1,"−1 nC"]]);
      check("components","各電場の矢印");check("lines","電気力線");
    }else if(id===gauss){
      configure("電場が貫くのはガウス面のどこ？",
        [["ガウス面","cold"],["電場の向き","yellow"],["電荷の符号は ＋ / −","plain"]],
        "距離を変えても面を貫く電束はどうなるか、数値で確かめてみましょう。",
        "ガウスの法則　∮ E・dS = Q内 / ε₀",[
          "真空中の静電場です。閉曲面の外向きを正とした電場の垂直成分を Eₙ とします。この教材では電場 E の面積分を電束と呼び、単位を N·m²/C とします。面が囲む電荷を真空の誘電率 ε₀ で割った値に等しくなります。",
          "点電荷では中心からの距離 r の球面を使います。無限に長い一様な線電荷では、線を軸とする半径 r、長さ ℓ の円筒を使います。底面には電場が平行で、面積分に寄与しません。",
          "無限に広い一様な面電荷は薄い非導体のシートです。片側ずつ距離 r に面積 S の底面をとります。電場は両側にあり、側面を貫きません。導体表面の電場とは区別してください。",
          "青い面は計算のための仮想面です。図では線とシートの一部を描き、矢印は向き、棒グラフは同じ電荷分布での距離による比を表します。Q、λ、σ の単位は異なります。"],
        ["参考　OpenStax · Applying Gauss’s Law","https://openstax.org/books/university-physics-volume-2/pages/6-3-applying-gausss-law"]);
      choice("shape","電荷の分布",[["point","点電荷"],["line","線電荷"],["sheet","面電荷"]]);
      range("r","電荷からの距離 r",10,60,1,"cm");
      densityLabel=range("density","電荷 Q",-6,6,1,"",v=>qty(v,({point:"nC",line:"nC/m",sheet:"nC/m²"})[s.shape],1,true));
      range("length","円筒の長さ ℓ",20,100,5,"cm",null,()=>s.shape==="line");
      range("area","底面1枚の面積 S",5,50,5,"",a=>number(a/100)+" m²",()=>s.shape==="sheet");
      const g=group();
      preset(g,"near20","20 cm にする",{r:20});
      preset(g,"far40","40 cm にする",{r:40});
      preset(g,"flip","正負を逆に",()=>({density:-s.density||-3}));
      preset(g,"neutral","電荷を 0 に",{density:0});
    }
    else if(id===work){
      configure("A から B へ、道のりを変えたら？",
        [["選んだ経路","yellow"],["力の向き","green"],["同心円は等電位線","plain"]],
        "A は左右に、B は上下に動かせます。途中の位置エネルギーと、A から B までの仕事を比べましょう。",
        "U = qV　　電場の仕事 W = Uₐ − Uᵦ",[
          "無限遠を電位 0 とします。固定した電荷 Q から距離 r にある点の電位は V = kQ / r です。試験電荷 q の正負を変えても電位は変わりません。",
          "電場がする仕事は始点と終点の電位差で決まります。外力でゆっくり運び、運動エネルギーが変化しない場合は、外力のする仕事が ΔU に等しくなります。",
          "円弧の区間は半径が一定です。直線は途中で電荷 Q に近づきます。黄色の線に沿って運ぶ操作は経路の確認用で、自由に運動させたときの軌跡や速さは表しません。"]);
      choice("path","A から B までの経路",[["line","直線"],["arc","円弧 → 半径方向"]]);
      range("position","経路の進み具合",0,100,1,"％");
      const trip=add(controls,"div","trip");
      button(trip,"start","A に戻す",()=>apply({position:0}));
      button(trip,"travel","A から動かす",travel);
      range("source","中心の電荷 Q",-4,4,1,"nC",nc);
      range("test","運ぶ電荷 q",-3,3,1,"nC",nc);
      range("a","Q から A まで",10,40,1,"cm");
      range("b","Q から B まで",10,40,1,"cm");
      const g=group();
      preset(g,"equal","同じ電位の2点",()=>({b:s.a,path:"arc",position:0}));
      preset(g,"reverse","q の正負を逆に",()=>({test:-s.test||-2}));
    }else if(id===cap){
      configure("電池を外して極板を離すと？",
        [["正極板","hot"],["負極板","cold"],["電場の向き","yellow"],["青い粒は電子","plain"]],
        "極板とスイッチは図からも動かせます。8 mm の2例は初期条件（6 V・4 mm）から比べます。",
        "電気容量 C = ε₀ εᵣ S / d　　Q = CV",[
          "極板間の電場を一様とし、端の効果や漏電を無視しています。電場の強さは E = V / d、蓄えられたエネルギーは U = QV / 2 です。Q は正極板の電気量です。",
          "電池に接続中は電池の電圧が極板間の電圧になります。電池の変更もこのときだけ行えます。切断すると、その瞬間の電気量を保ちます。「放電」は電池を外し、極板同士を一時的につないで電荷をなくす操作です。",
          "誘電体は極板間全体を満たします。内側の逆符号は分極による電荷です。図では極板の高さ、電荷の記号、電場の矢印の本数を見やすく調整し、電池との電子のやり取りをゆっくり示します。"],
        ["参考　OpenStax · Capacitor with a Dielectric","https://openstax.org/books/university-physics-volume-2/pages/8-4-capacitor-with-a-dielectric"]);
      choice("connected","電池との接続",[[true,"つなぐ"],[false,"外す"]]);
      range("gap","極板間隔 d",1,10,1,"mm");
      range("area","極板の面積 S",20,200,10,"cm²");
      range("er","比誘電率 εᵣ",1,5,.5,"",a=>a===1?"1（真空）":a);
      range("supply","電池の電圧",0,12,1,"V");
      const g=group();
      button(g,"join","接続して 8 mm",()=>apply({gap:8},{baseline:true}));
      button(g,"detach","外して 8 mm",()=>apply({connected:false,gap:8},{baseline:true}));
      preset(g,"fill","誘電体を出し入れ",()=>({er:s.er===1?3:1}));
      preset(g,"empty","放電",{discharge:true});
    }else if(id===scope){
      configure("どちらを先に離すと、箔が開く？",
        [["正の電荷","hot"],["電子・負の電荷","cold"],["箔の反発","yellow"]],
        "棒は金属板に触れません。順番を選ぶと、棒の符号を保って中性からやり直せます。",
        "静電誘導と帯電　動くのは電子",[
          "帯電棒を近づけると検電器内の電子の分布が変わります。全体が中性でも、2枚の箔が同じ符号の電荷を帯びると反発して開きます。金属中の正イオンは移動しません。",
          "指を触れている間は電子が大地と行き来できます。先に指を離すと、その時点の全電荷が残ります。先に棒を遠ざけると大地との間で電子が移動し、全体は中性に戻ります。",
          "棒の影響と、金属板側・箔側への電荷の分かれ方を表す定性的なモデルです。接地中は箔側を中性とみなします。開き角、電子の数や移動時間は実測値を表しません。「遠い」では棒の影響を 0 とします。"],
        ["実験例　コロラド大学ボルダー校 · Induced Charge on Electroscope","https://physicslabs.colorado.edu/demos/electricity-and-magnetism/electrostatics/induced-charge/induced-charge-on-electroscope/"]);
      choice("rod","帯電棒の符号",[[1,"＋ 正"],[-1,"− 負"]]);
      range("near","棒と金属板",0,100,1,"",v=>v===0?"遠い":v===100?"近い":v+"％ 接近");
      const row=add(controls,"div","trip");
      preset(row,"away","遠ざける",{near:0});
      preset(row,"approach","近づける",{near:100});
      choice("ground","指（アース）",[[false,"離す"],[true,"触れる"]]);
      check("show","電荷と電子の動き");
      const g=group("順番を試す");
      for(const [key,l] of [["finger","指を先に離す"],["rod","棒を先に離す"]]){
        const b=button(g,"order-"+key,l,()=>beginSequence(key));
        watchers.push(()=>b.setAttribute("aria-pressed",repeatOrder===key?"true":"false"));
      }
      button(actions,"step","",step);
      add(actions,"div","flow").id="flow";
      const replay=button(actions,"replay","電子の移動をゆっくり再生",()=>{
        if(!lastTransfers)return;
        settle();
        animate(pose(),lastTransfers,true,3400,true);
      });
      replay.title="電荷の分布はそのままで、直前の電子の通り道をもう一度示します";
      watchers.push(()=>{replay.disabled=!lastTransfers||!s.show;});
    }
  }

  function sequence(){
    const off=["指を離す",{ground:false}],far=["棒を遠ざける",{near:0}];
    return [["棒を近づける",{near:100}],["指を触れる",{ground:true}],
      ...(repeatOrder==="finger"?[off,far]:[far,off])];
  }
  function beginSequence(order) {
    repeatOrder=order;
    reset(true);
  }
  function step(){
    if(guideStep<0||guideStep>=4){beginSequence(repeatOrder);return;}
    const [,patch]=sequence()[guideStep++];
    apply(patch,{guided:true});
  }

  function readings(entries,state,note){
    const data=$("metrics");
    entries.forEach(([label,value],i)=>{
      const row=data.children[i]||add(data,"div","");
      if(!row.children.length){add(row,"span");add(row,"strong");}
      row.firstElementChild.textContent=label;
      row.lastElementChild.textContent=value;
    });
    if($("reading").textContent!==state)$("reading").textContent=state;
    $("insight").textContent=note;
  }
  function describe(){
    if(id===force) {
      const action=m.right>0?"同符号なので反発します。":m.right<0?"異符号なので引き合います。":"電荷が 0 の物体には静電気力が働きません。";
      const f=qty(m.force,"µN",1e6),other=qty(m.force/4,"µN",1e6);
      readings([["力の大きさ F",f],["A に働く力",m.left?(m.left>0?"右向き →":"← 左向き"):"なし"],
        ["B に働く力",m.right?(m.right>0?"右向き →":"← 左向き"):"なし"],["距離が2倍のとき",other]],
        action+(m.force?" 2つの力の大きさは等しく、向きは反対です。":""),
        m.force?"電荷を変えずに "+s.r+" cm から "+s.r*2+" cm に広げると、力は "+f+" から "+other+" へ、1/4 になります。":"A と B の両方に電荷を与えると、力が働きます。");
    }
    if(id===field){
      const E=(x,plus)=>qty(x,"N/C",1,plus);
      const state=m.singular?"P が点電荷と重なっています。P を別の位置へ動かしてください。":
        m.E<1e-8?s.a||s.b?"2つの電場が打ち消し合います。試験電荷には力が働きません。":"電荷がないので電場も力も 0 です。":
        s.test>0?"正の試験電荷には、合成電場と同じ向きに力が働きます。":"負の試験電荷には、合成電場と反対向きに力が働きます。";
      readings([["電場の強さ",m.singular?"定義なし":E(m.E)],["x 成分 Eₓ",m.singular?"—":E(m.ex,true)],
        ["y 成分 Eᵧ",m.singular?"—":E(m.ey,true)],["力の大きさ",m.singular?"—":qty(m.F,"µN",1e6)]],
        state,m.singular?"点電荷自身の位置では、電場を有限な値として計算できません。":
        "右を x 軸の正、上を y 軸の正とします。A の電場は ("+number(m.A.x)+", "+number(m.A.y)+")、B の電場は ("+number(m.B.x)+", "+number(m.B.y)+") N/C です。");
    }
    if(id===gauss){
      const info={
        point:["電荷 Q","球面の面積は距離の2乗に比例します。","E = k |Q| / r²","1/4"],
        line:["線電荷密度 λ","側面積と内部の電荷がともに長さ ℓ に比例するため、長さを変えても電場は同じです。","E = |λ| / (2πε₀ r)","1/2"],
        sheet:["面電荷密度 σ","上と下の底面を合わせた面積は 2S です。各底面の電束は "+qty(m.faceFlux,"N·m²/C",1,true)+" です。","E = |σ| / (2ε₀)","同じ"]
      }[s.shape];
      densityLabel.textContent=info[0];
      readings([["電場の強さ E",qty(m.E,"N/C")],["内部の電荷",qty(m.enclosed,"nC",1e9,true)],
        ["電束",qty(m.flux,"N·m²/C",1,true)],["2倍の距離で",qty(m.E/(2**m.exponent),"N/C")]],
        !m.E?"電荷がないので、電場も電束も 0 です。":
        (s.shape==="sheet"?"距離が変わっても電場の強さは同じです。":"距離を2倍にすると、電場の強さは "+info[3]+" です。")+(m.normal>0?" 電場は外向きです。":" 電場は内向きです。"),
        info[2]+"　"+info[1]);
    }
    if(id===work){
      const V=a=>qty(a,"V",1,true),U=a=>qty(a,"µJ",1e6,true);
      readings([["A の電位",V(m.va)],["B の電位",V(m.vb)],["現在の U",U(m.up)],["仕事 W（A→B）",U(m.work)]],
        !s.test?"運ぶ電荷が 0 なので、位置エネルギーも仕事も 0 です。":
        !s.source?"中心の電荷が 0 なので、どの点でも電位は 0 です。":
        eq(m.va,m.vb)?"A と B は同電位です。どちらの経路を通っても、電場のする仕事の合計は 0 です。":
        (m.work>0?"B の位置エネルギーは A より低く、電場が正の仕事をします。":"B の位置エネルギーは A より高く、電場のする仕事は負です。")+" 経路を変えても合計は同じです。",
        "A から現在地までの仕事は "+U(m.partialWork)+"。B までの位置エネルギーの変化 ΔU は "+U(m.change)+"、ゆっくり運ぶ外力の仕事は "+U(m.external)+" です。");
    }
    if(id===cap){
      readings([["電気容量 C",qty(m.C,"pF",1e12)],["電気量 Q",qty(m.Q,"pC",1e12)],
        ["極板間の電圧 V",qty(m.V,"V")],["電場の強さ E",qty(m.E,"V/m")]],
        s.connected?(s.supply?"電池と接続中。間隔を広げると電圧は一定で、電気量が減ります。":"電池が 0 V なので、極板間の電場も電気量も 0 です。"):
        m.Q?"電池を外しました。間隔を広げると電気量は一定で、電圧が上がります。":"電池を外し、両極板の電荷は 0 です。",
        "蓄えられたエネルギー U = QV / 2 = "+qty(m.U,"nJ",1e9)+"。"+
        (s.connected&&s.supply?"電圧が一定なら、誘電体を入れると電気容量と電気量が増えます。":
        "面積と誘電率が一定なら、電場の強さ E = Q / (ε₀ εᵣ S) は間隔によりません。"));
    }
    if(id===scope) {
      const opened=m.angle>.001,far=!s.near;
      const text=s.ground?(far?"棒が遠く、指が触れているので、中性に戻り箔は閉じます。":"指を通して電子が移動し、箔の電荷がなくなります。"):
        !m.total?(far?(guideStep===4?"先に棒を遠ざけたので、指を離した後も全体は中性で、箔は閉じたままです。":"検電器は中性です。棒を近づけて、2枚の箔に注目しましょう。"):"全体は中性のまま、2枚の箔がともに"+sign(m.leaves)+"に帯電し、反発します。"):
          !opened?"指を離しても全体の電荷は残ります。棒を遠ざけてみましょう。":
          far?"棒を遠ざけても、検電器に"+sign(m.total)+"の電荷が残り、箔が開きます。":"指を離している間は、全体の電荷を保ったまま分布が変わります。";
      readings([["検電器全体",charged(m.total)],["金属板側",sign(m.top)],["2枚の箔",sign(m.leaves)],
        ["箔の様子",opened?"開く":"閉じる"]],text,
        s.ground?"指で触れている間に棒を遠ざけると、大地と電子をやり取りして中性に戻ります。":
        m.total?"棒が遠い状態で指を触れると、再び中性に戻せます。":"棒を近づけたまま指を触れてみましょう。次に離すのは、指と棒のどちらでしょうか。");
      const action=$("step");
      action.textContent=guideStep<0?"手順の最初に戻す":guideStep<4?(guideStep+1)+" / 4　"+sequence()[guideStep][0]:"もう一度、最初から";
      $("flow").textContent=lastFlow||"電子の移動をここに表示します。";
    }
  }

  function draw(){D.draw(canvas,id,s,m,visual);}
  function redraw(){
    const width=Math.max(800,Math.min(2400,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,2))));
    if(canvas.width!==width){canvas.width=width;canvas.height=Math.round(width*.57);}
    draw();
  }
  function refresh(){
    for(const sync of watchers)sync();
    describe();
    draw();
  }
  function pose(){
    return id===scope?{near:s.near,hand:+s.ground,angle:m.angle,top:m.top,leaves:m.leaves}:{};
  }
  function settle(){
    cancelAnimationFrame(motion); motion=0;
    visual={...pose(),pulse:0}; draw();
  }
  function animate(from,flow,instant=false,period=1450,replay=false) {
    const to=pose(), begin=performance.now();
    const delay=id===scope&&s.ground&&!from.hand?245:0;
    const moving=flow.inward||flow.up||flow.exchange;
    const duration=instant?0:id===cap?0:470;
    const total=Math.max(duration+delay,moving?period+delay:0);
    if((reduced.matches&&!replay)||!total){settle();return;}
    const ease=t=>1-(1-M.clamp(t,0,1))**3;
    function tick(t) {
      const elapsed=t-begin;
      if(elapsed>=total){settle();return;}
      visual={...flow,pulse:moving?M.clamp((elapsed-delay)/period,0,1):0};
      for(const key of Object.keys(to)){
        const start=key==="hand"?0:delay;
        const f=duration?ease((elapsed-start)/(key==="hand"?260:duration)):1;
        visual[key]=from[key]+f*(to[key]-from[key]);
      }
      draw();motion=requestAnimationFrame(tick);
    }
    tick(begin);
  }
  function stopWalk(){
    if(id!==work)return;
    cancelAnimationFrame(walk);walk=0;
    $("travel").textContent=s.position===0?"動かす":s.position===100?"A から動かす":"続ける";
  }
  function travel(){
    if(walk){stopWalk();return;}
    const start=s.position===100?0:s.position;
    const begin=performance.now();
    $("travel").textContent="一時停止";
    function frame(t) {
      const value=Math.min(100,start+Math.floor((t-begin)/42));
      if(value!==s.position)apply({position:value},{walking:true});
      if(value<100)walk=requestAnimationFrame(frame);else stopWalk();
    }
    frame(begin);
  }
  function apply(patch,opts={}){
    if(!opts.walking)stopWalk();
    const old=s, oldResult=m, from={...visual};
    s=M.update(id,opts.baseline?initial:s,patch);
    m=M.solve(id,s);
    if(id===work&&!opts.walking)stopWalk();
    if(id===scope||id===cap){
      cancelAnimationFrame(motion);
      let flow={};
      if(id===scope){
        if(!opts.guided && !("show" in patch)){
          const manual=Object.keys(patch).some(k=>patch[k]!==old[k]);
          if(manual)guideStep=!s.ground&&!s.near&&!m.total?0:-1;
        }
        flow=M.transfers(old,s);
        if(!("show" in patch)){
          const moves=[];
          if(flow.inward)moves.push(flow.inward>0?"大地 → 金属板":"金属板 → 大地");
          if(flow.up)moves.push(flow.up>0?"箔 → 金属板":"金属板 → 箔");
          lastTransfers=moves.length?flow:null;
          lastFlow=moves.length?"電子の移動　"+moves.join(" ／ "):"この操作では電子の移動はありません。";
        }
      }else flow={exchange:s.connected?m.Q-oldResult.Q:0};
      animate(from,flow,opts.dragging);
    }
    refresh();
  }
  function reset(keepOrder=false){
    s=keepOrder&&id===scope?{...initial,rod:s.rod,show:s.show}:{...initial};
    m=M.solve(id,s);stopWalk();
    guideStep=0;if(!keepOrder)repeatOrder="finger";lastFlow="";lastTransfers=null;
    settle();refresh();
  }

  function coordinates(e){
    const r=canvas.getBoundingClientRect();
    return [(e.clientX-r.left)*800/r.width,(e.clientY-r.top)*456/r.height];
  }
  function pointer(e) {
    if(!drag||drag.pointer!==e.pointerId)return;
    const [x,y]=coordinates(e);
    const patch=D.position(drag.key,drag.s,x,y,x-drag.x);
    if(Object.keys(patch).some(k=>s[k]!==patch[k]))apply(patch,{dragging:true});
  }
  canvas.addEventListener("pointerdown",e=>{
    if(drag||e.button!==0||!e.isPrimary)return;
    const [x,y]=coordinates(e),key=D.hit(id,s,x,y);
    if(!key)return;
    if(key==="switch"){apply({connected:!s.connected});return;}
    if(key==="finger"){apply({ground:!s.ground});return;}
    canvas.setPointerCapture(e.pointerId);
    drag={key,s:{...s},x,pointer:e.pointerId};
    if(key==="P")pointer(e);
    canvas.style.cursor="grabbing";
  });
  canvas.addEventListener("pointermove",e=>{
    if(drag)pointer(e);
    else if(e.pointerType==="mouse"){
      const key=D.hit(id,s,...coordinates(e));
      canvas.style.cursor=!key?"default":["finger","switch"].includes(key)?"pointer":"grab";
    }
  });
  for(const name of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(name,e=>{
    if(e.pointerId!==drag?.pointer)return;
    drag=null;canvas.style.cursor="";
  });
  function expand(on){
    document.body.classList.toggle("enlarged",on);
    const label=on?"元の大きさに戻す":"図を拡大";
    $("expand").title=label;
    $("expand").setAttribute("aria-label",label);
    for(const element of document.querySelectorAll(".panel,.series,.guide,.sim-shell-header"))element.inert=on;
    $("expand").focus({preventScroll:true});
    redraw();
  }
  $("expand").onclick=()=>expand(!document.body.classList.contains("enlarged"));
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&document.body.classList.contains("enlarged"))expand(false);
  });
  $("reset").onclick=()=>reset();
  if(location.protocol==="file:"){
    const home=document.querySelector(".sim-shell-back");
    home.href="../../index.html";
    const host=add(document.querySelector(".sim-shell-inner"),"span","lesson-menu");
    const root=host.attachShadow({mode:"open"});
    const style=add(root,"style");
    style.textContent="button{background:white;color:#174b78;border:1px solid #9eb3c6;border-radius:7px;min-height:36px;font:inherit;cursor:pointer}";
    const loader=add(document.head,"script");
    loader.onload=()=>window.PhysicsObservation.install(root);
    loader.src="../../assets/observation.js";
  }
  // A snapshot must represent its labelled end state, including after a rapid
  // tap. The animated motion is a visual aid, not a separate physical state.
  document.addEventListener("click",e=>{
    if(motion && e.composedPath().some(n=>n.classList?.contains("observe-open")))settle();
  },true);
  build(); reset();
  new ResizeObserver(redraw).observe(canvas);
  window.addEventListener("resize",redraw);
})();
