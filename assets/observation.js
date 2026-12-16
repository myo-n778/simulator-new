// A comparison is kept only in memory, per lesson. Only the lesson drawing
// and its numerical/choice controls are read; no browser capture or storage.
(() => {
  "use strict";
  const element = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const visible = n => !n.closest("[hidden],details:not([open])") && n.getClientRects().length && n.getBoundingClientRect().width>0;
  const byId = key => document.getElementById(key);
  const clean = value => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 76);

  function parameters() {
    const map = new Map();
    const fields = document.querySelectorAll("input[type=range],input[type=number],select,input[type=checkbox],input[type=radio]");
    fields.forEach((field, i) => {
      // Gravity parameters stay active when their settings group is folded.
      const gravityRange=field.type==="range" && byId("nowVOut") && field.closest("details");
      if ((!visible(field) && !gravityRange) || field.closest(".sim-shell-header,[data-remake-settings]")) return;
      const id = field.id || field.dataset.key || field.dataset.color || "control-" + i;
      if (field.type==="number") {
        const stem=id.replace(/(Number|_num|Num|Val|n)$/,"");
        if ([stem,stem+"Range",stem+"Sec"].some(key=>byId(key)?.type==="range")) return;
      }
      const label = field.labels?.[0]?.cloneNode(true);
      label?.querySelectorAll("output,input,select,strong[data-output],span[id$=Val],span[id$=Text]").forEach(n=>n.remove());
      const adjacent=field.previousElementSibling;
      const name = clean(field.getAttribute("aria-label") || label?.textContent ||
        (adjacent?.matches("label") && adjacent.textContent) || field.title).replace(/\s*=\s*$/,"");
      if (!name || field.type==="radio" && !field.checked) return;
      let value = field.value;
      if (field.tagName==="SELECT") value=field.selectedOptions[0]?.textContent;
      if (field.type==="checkbox") value=field.checked?"オン":"オフ";
      if (field.type==="radio") value=name;
      if (field.type==="range") {
        const out=field.closest(".field,.interference-field")?.querySelector("output");
        if (out?.textContent) value=out.textContent;
        if (/^(one|two)V/.test(id)) value+=" m/s";
        if (/^(one|two)X/.test(id)) value+=" m";
      }
      if (id==="timeScale" && byId("timeScaleVal")) value="×"+value;
      if (id==="volts") value+=" V";
      if (id==="ohms") value+=" Ω";
      const key = field.type==="radio"?field.name:id;
      const groups={absP:"圧力の設定",absV:"体積の設定",absT:"温度の設定",stepProc:"状態変化"};
      map.set(key,{name:field.type==="radio"?(groups[key]||"選択"):name,value:clean(value)});
    });
    for(const row of document.querySelectorAll(".choice[data-key]")) {
      const name=clean(row.getAttribute("aria-label"));
      const option=row.querySelector("[aria-pressed=true]");
      if(name && visible(row)) map.set("choice-"+row.dataset.key, {name,value:clean(option?.textContent || "単独")});
    }
    if (byId("board")?.matches("svg")) {
      for (const [kind,title] of [["part","部品"],["wire","導線"]]) {
        map.set("bench-"+kind,{name:title,value:String(document.querySelectorAll("#board [data-"+kind+"]").length)});
      }
    }
    return map;
  }

  function measures() {
    const readings = [
      ["voltage","電源の電圧"],["current","全体の電流"],["lampPower","電力"],
      ["oneRelReadout","相対速度"],["twoSpeedReadout","相対速度の大きさ"],
      ["observedY",""],["timeReadout","時刻"],["totalRolls","試行回数"],
      ["nowROut","軌道半径"],["nowVOut","速さ"],["currentState",""],
      ["x0Echo","参照点 x₀ ="],["fx0","f(x₀) ="],
    ];
    const facts = readings.map(([id,name])=>{
      const node = byId(id);
      // The meter exercise uses “current” and “voltage” for task buttons.
      // Never take their text, or any student input, as a measured value.
      if (!node || !visible(node) || node.matches("input,select,button,textarea")) return "";
      const value=node.textContent.replace(/^現在\s*[:：]\s*/,"");
      return clean(name+" "+value);
    });
    if (byId("simDate") && byId("heliocanvas")) facts.push(clean(byId("simDate").textContent));
    if (byId("viewNote") && byId("meters")) {
      if (coilView()!=="立体図") facts.push(clean(byId("viewNote").textContent));
      facts.push("時刻 "+clean(byId("clock").textContent));
      for (const row of document.querySelectorAll("#meters > div")) {
        if (row.querySelector("span")?.textContent.match(/I₁|I₂/))
          facts.push(clean(row.firstElementChild.textContent+" "+row.lastElementChild.textContent));
      }
    }
    for(const row of document.querySelectorAll("html[data-electro] #metrics > div")) {
      facts.push(clean(row.firstElementChild.textContent+" "+row.lastElementChild.textContent));
    }
    const note=document.querySelector(".interference-readout");
    if (note) facts.push(clean(note.innerText));
    if (byId("diceCanvas")) {
      const counts=Array.from({length:6},(_,i)=>byId("count"+(i+1))?.textContent || "0");
      facts.push("1～6 の出た回数　"+counts.join("・"));
    }
    return facts.filter(Boolean).slice(0,4).join("　");
  }

  // Use a bounded, independent bitmap. Redraw WebGL immediately before
  // copying, since the default back buffer need not survive a composite.
  function canvasCopy(source) {
    if (source.parentElement.id==="renderer") source.dispatchEvent(new Event("physics-before-copy"));
    const rect = source.getBoundingClientRect();
    const ratio = Math.min(2,1600/rect.width,1100/rect.height);
    const copy = element("canvas");
    copy.width = Math.max(1,Math.round(rect.width*ratio));
    copy.height = Math.max(1,Math.round(rect.height*ratio));
    const context = copy.getContext("2d");
    let bg = source;
    while (bg) {
      const color = getComputedStyle(bg).backgroundColor;
      if (color!=="rgba(0, 0, 0, 0)" && color!=="transparent") {
        context.fillStyle=color;
        context.fillRect(0,0,copy.width,copy.height);
        break;
      }
      bg=bg.parentElement;
    }
    context.drawImage(source,0,0,copy.width,copy.height);
    return copy;
  }

  // The two circuit lessons render their diagrams as inline SVG. Preserve
  // paint, layout and gradients, with an isolated ID space for each copy.
  function circuitCopy(source) {
    const copy=source.cloneNode(true);
    const properties=["color","fill","fill-opacity","opacity","stroke","stroke-width","stroke-linecap",
      "stroke-linejoin","stroke-dasharray","stroke-dashoffset","font-family","font-size","font-weight",
      "text-anchor","dominant-baseline","visibility","display","stop-color","stop-opacity"];
    const nodes=[...source.querySelectorAll("*")];
    copy.querySelectorAll("*").forEach((node,i)=>{
      const style = getComputedStyle(nodes[i]);
      for (const property of properties) {
        const value=style.getPropertyValue(property);
        if (!value.includes("url(")) node.style.setProperty(property,value);
      }
      node.removeAttribute("tabindex");
    });
    copy.removeAttribute("id");
    copy.setAttribute("width","100%");
    copy.style.cssText="display:block;width:100%;height:auto;pointer-events:none";
    const host=element("div","drawing");
    host.style.backgroundColor=source.id==="board" ? "#183346" : source.id==="water" ? "#0c2034" : "#071a2c";
    host.attachShadow({mode:"open"}).append(copy);
    return host;
  }

  function coilView() {
    const view=document.querySelector('#views [data-view][aria-pressed="true"]')?.dataset.view;
    if (!view || view==="3d") return "立体図";
    return view+(byId("projection")?.checked?" 投影図":" 断面");
  }

  function sourceName(n, index) {
    if (n.id==="world") return coilView();
    const names={sim:"運動", scene:"様子", graph:"グラフ", view:"運動", spdHist:"速度分布",
      heliocanvas:"太陽中心の上面図", geocanvas:"地球から見た軌跡",plot:"グラフ",
      gx:"位置", gy:"位置", gv:"速度", gp:"運動量", gk:"運動エネルギー", qGraph:"変位", vGraph:"速度",
      oneParty:"当事者",twoParty:"当事者",oneThird:"第3者",twoThird:"第3者",oneTop:"上空",twoTop:"上空",
      pv:"p–V 図",tv:"T–V 図",water:"水流",circuit:"回路",board:"配線台",diceCanvas:"サイコロ"};
    return names[n.id] || clean(n.getAttribute("aria-label")) || "図 "+(index+1);
  }

  function diceChart() {
    const totals=Array.from({length:6}, (_,i)=>Number(byId("count"+(i+1)).textContent.replace(/[^0-9]/g,"")));
    const sum=totals.reduce((a,b)=>a+b,0);
    const image=element("canvas");
    image.width=1120;image.height=598;
    image.setAttribute("aria-label","各目の相対度数。出た回数は "+totals.join("、"));
    image.setAttribute("role","img");
    const ctx=image.getContext("2d");
    ctx.scale(2,2);
    ctx.fillStyle="#102238";ctx.fillRect(0,0,560,299);
    ctx.textAlign="center";
    ctx.fillStyle="white";ctx.font="bold 16px system-ui";
    ctx.fillText("出た割合（全 "+sum+" 回）",280,26);
    for (const fraction of [0,.5,1]) {
      const y=256-180*fraction;
      ctx.strokeStyle="#5b7794";ctx.beginPath();ctx.moveTo(65,y);ctx.lineTo(542,y);ctx.stroke();
      ctx.fillText(fraction*100+"%",33,y+5);
    }
    totals.forEach((n,index)=>{
      const x=105+79*index, rate=sum?n/sum:0, height=rate*180;
      ctx.fillStyle="#60d5e6";ctx.fillRect(x-23,256-height,46,height);
      ctx.fillStyle="white";
      ctx.fillText(String(index+1),x,281);
      ctx.fillText(sum?(rate*100).toFixed(1)+"%":"—",x,246-height);
    });
    return image;
  }

  async function record() {
    const values=parameters(), result=measures(), images=[];
    const plot = document.querySelector("#plot.js-plotly-plot");
    if (byId("diceCanvas")) {
      images.push({name:"出た目の分布",image:diceChart()});
    } else if (plot && window.Plotly) {
      const img=element("img");
      img.alt="グラフ";
      img.src=await Plotly.toImage(plot,{format:"png",scale:1.5});
      await img.decode();
      images.push({name:"グラフ",image:img});
    } else {
      const sources=[...document.querySelectorAll("canvas,svg#board,svg#water,svg#circuit")]
        .filter(n=>visible(n) && !n.closest("dialog,.lab-comparison") && n.clientWidth>=90 && n.clientHeight>=42);
      const primary = sources.find(n=>/^(oneParty|twoParty)$/.test(n.id));
      if (primary) {sources.splice(sources.indexOf(primary),1);sources.unshift(primary);}
      for (const source of sources.slice(0,5)) {
        const image=source instanceof HTMLCanvasElement ? canvasCopy(source) : circuitCopy(source);
        const name=sourceName(source,images.length);
        image.setAttribute("role","img");
        image.setAttribute("aria-label",name);
        images.push({name,image});
      }
    }
    if (!images.length) throw Error("drawing unavailable");
    return {values,result,images};
  }

  const styles=`
    .observe-open { min-width:46px; font-size:14px; font-weight:650; white-space:nowrap; }
    .observe-open[aria-pressed=true] { color:white; background:#164e95; border-color:#164e95; }
    .observe-popup { width:min(1350px,96vw); max-width:96vw; padding:0; max-height:94dvh;
      background:#f5f8fc; overflow:auto; overscroll-behavior:contain; color:#152947; }
    .observe-popup .observe-head { position:sticky; top:0; padding:10px 16px; display:flex; flex-wrap:wrap;
      align-items:center; justify-content:space-between; background:white; gap:8px; border-bottom:1px solid #cbd6e5; z-index:2; }
    .observe-head strong { font-size:18px; }
    .observe-popup button, .observe-popup select { font:600 15px/1.4 system-ui,sans-serif; padding:7px 12px;
      min-height:42px; color:#164d8a; border:1px solid #8daac9; background:white; border-radius:6px; }
    .observe-popup button.confirm { background:#174f94; color:white; border-color:#174f94; }
    .observe-popup button:hover { outline:2px solid #427ecc; outline-offset:1px; }
    .observe-tools { display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
    .observe-popup select { max-width:100%; }
    .observe-popup p { margin:0; padding:10px 16px; line-height:1.55; }
    .observe-tools, .observe-pair { padding:0 16px 12px; }
    .observe-pair { display:grid; gap:14px; grid-template-columns:repeat(2,minmax(0,1fr)); align-items:start; }
    .observe-pair figure { margin:0; min-width:0; background:white; border-radius:6px; overflow:clip; }
    .observe-pair figure:only-child { grid-column:1/-1; width:100%; max-width:1040px; margin:auto; }
    .observe-pair figcaption { padding:8px 12px; background:#e4ecf7; color:#153e72; font-size:16px;
       line-height:1.5; overflow-wrap:anywhere; font-variant-numeric:tabular-nums; }
    .observe-pair strong { display:block; font-size:17px; }
    .observe-pair figure:first-child:not(:only-child) figcaption { color:#324861; background:#e8edf2; }
    .observe-pair :is(canvas,img) { display:block; max-width:100%; width:100%; height:auto; }
    .observe-popup [hidden] { display:none; }
    .observe-status { color:#20446b; font-size:15px; }
    @media(max-width:760px){
      .observe-pair { grid-template-columns:minmax(0,1fr); }
      .observe-pair, .observe-tools { padding:0 8px 8px; gap:8px; }
      .observe-popup p,.observe-popup .observe-head { padding:8px; }
      .observe-popup button, .observe-popup select { font-size:14px; padding:6px 8px; }
      .observe-head strong { font-size:16px; }
      .observe-open .long { display:none; }
    }
  `;

  function install(root) {
    const button=(label, cls)=>{
      const btn=element("button",cls,label);
      btn.type="button";
      return btn;
    };
    const open=button("","observe-open");
    open.append(element("span","long","図を"),document.createTextNode("比較"));
    open.title="図を比較する";
    open.setAttribute("aria-label",open.title);
    const style=element("style","",styles);
    root.append(style);
    root.insertBefore(open,root.querySelector(".save"));
    const lab=document.querySelector(".lab-comparison");
    if (lab) {
      // The lab can recompute both states from the model at the same time.
      open.onclick=()=>{
        const details=lab.querySelector("details");
        details.open=true;
        const summary=details.querySelector("summary");
        summary.focus({preventScroll:true});
        summary.scrollIntoView({block:"start"});
      };
      return;
    }
    const dialog=element("dialog","observe-popup");
    dialog.setAttribute("aria-label","図の比較");
    open.setAttribute("aria-haspopup","dialog");
    const close=button("閉じる");
    const headline=element("strong");
    const head=element("div","observe-head");
    head.append(headline,close);
    const status=element("p","observe-status");
    status.setAttribute("role","status");
    const toolbar=element("div","observe-tools");
    const save=button("この図を基準にする","confirm");
    const clear=button("基準を解除","forget");
    const view=element("select","view");
    view.setAttribute("aria-label","比べる図");
    const mode=element("select","arrange");
    mode.setAttribute("aria-label","比較方法");
    for (const [value,label] of [["pair","並べる"],["before","基準を拡大"],["after","現在を拡大"]])
      mode.add(new Option(label,value));
    const pair=element("div","observe-pair");
    toolbar.append(save,view,mode,clear);
    dialog.append(head,status,toolbar,pair);
    root.append(dialog);
    let reference=null, current=null, generation=0;
    function show() {
      const index=Number(view.value) || 0;
      const changes=[];
      if (reference) {
        for (const [key,item] of current.values) {
          const prior=reference.values.get(key);
          if (prior && (prior.value!==item.value || prior.name!==item.name)) changes.push({prior,item});
        }
      }
      const draw=(snap,before)=>{
        const figure=element("figure"),label=element("figcaption");
        const names=changes.map(change=>{
          const c=before?change.prior:change.item;
          return c.name+" "+c.value;
        });
        const frame=snap.images.find(x=>x.name===current.images[index].name) || snap.images[index] || snap.images[0];
        const prefix=before?"基準":"現在";
        label.append(element("strong","",prefix+"　"+(names.join(" ・ ") || frame.name)));
        if (snap.result) {
          const parts=snap.result.split("　");
          parts.forEach((value,i)=>{
            if (i) label.append(document.createTextNode("　"));
            const fact=element("span","",value);
            fact.style.display="inline-block";
            fact.style.maxWidth="100%";
            label.append(fact);
          });
        }
        figure.append(label,frame.image);
        pair.append(figure);
      };
      pair.replaceChildren();
      if(reference && mode.value!=="after") draw(reference,true);
      if(!reference || mode.value!=="before") draw(current,false);
      headline.textContent=reference?"基準と現在の図":"図を記録して比べる";
      status.textContent=reference
        ? "記録した瞬間の図です。再生中は時刻も異なります。"+(changes.length?changes.map(({prior,item})=>item.name+"　"+prior.value+" → "+item.value).join(" ／ "):"図の位置や向き、形を見比べてください。")
        : "今の図を基準にしてから条件を変え、もう一度「比較」を押してください。";
      save.textContent=reference?"現在を新しい基準にする":"この図を基準にする";
      clear.hidden=mode.hidden=!reference;
      view.hidden=current.images.length===1;
      save.hidden=false;
    }
    function release() {
      reference=null;
      open.setAttribute("aria-pressed","false");
      open.title="図を比較する";
      mode.value="pair";
    }
    release();
    open.onclick=async()=>{
      const token=++generation;
      const selected=view.value;
      headline.textContent="図の比較";
      status.textContent="図を読み込んでいます。";
      toolbar.hidden=true;
      pair.replaceChildren();
      dialog.showModal();
      dialog.scrollTop=0;
      try {
        const snap=await record();
        if (token!==generation || !dialog.open) return;
        current=snap;
        view.replaceChildren();
        snap.images.forEach((img,i)=>view.add(new Option(img.name,String(i))));
        if (snap.images[selected]) view.value=selected;
        mode.value="pair";
        toolbar.hidden=false;
        show();
      } catch {
        if (token===generation) status.textContent="図の表示が終わってから、もう一度「比較」を押してください。";
      }
    };
    save.onclick=()=>{
      reference=current;
      open.setAttribute("aria-pressed","true");
      open.title="記録した図と現在の図を比較する";
      dialog.close();
    };
    clear.onclick=()=>{release();show();save.focus();};
    close.onclick=()=>dialog.close();
    view.onchange=mode.onchange=show;
    dialog.addEventListener("keydown",event=>event.stopPropagation());
    dialog.onclose=()=>{
      if (dialog.open) return;
      generation++;
      current=null;
      pair.replaceChildren();
      open.focus({preventScroll:true});
    };
    if (byId("world")) window.addEventListener("hashchange",()=>{
      if(dialog.open) dialog.close();
      release();
      view.replaceChildren();
    });
  }

  if (document.currentScript?.hasAttribute("data-archive")) {
    const host=element("span","archive-comparison");
    const title=document.querySelector("h1,.title");
    if (title) title.after(host);
    else document.body.prepend(host);
    const root=host.attachShadow({mode:"open"});
    root.append(element("style","","button{color:#164d8a;background:#fff;border:1px solid #9aabc0;border-radius:6px;padding:8px 12px;min-height:40px;cursor:pointer}dialog{font:16px/1.5 system-ui;border:1px solid #cbd6e5;border-radius:12px}dialog::backdrop{background:#10224265}*{box-sizing:border-box}"));
    install(root);
  } else {
    window.PhysicsObservation={install};
  }
})();
